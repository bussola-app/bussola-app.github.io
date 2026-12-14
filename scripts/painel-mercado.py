#!/usr/bin/env python3
"""Coleta cotações e manchetes para o painel do app (index.html deste repositório).

Uso:  python3 scripts/painel-mercado.py [--saida arquivo.json] [--sql arquivo.sql]

Fontes públicas, sem chave:
  - Câmbio e bitcoin: AwesomeAPI (economia.awesomeapi.com.br)
  - Ibovespa e ações: Yahoo Finance (query1.finance.yahoo.com, gráfico diário)
  - Manchetes (só título, fonte, data e link): RSS de Receita Federal, Agência Senado,
    Agência Câmara, Conjur, InfoMoney e buscas do Google Notícias (reforma tributária; STF/STJ/CARF)

Saída: um JSON {atualizado, cotacoes:[...], noticias:[...]} que o Claude grava no banco
do app (coleção "painel"). O app não busca dados de fora: o navegador bloqueia.
Com --sql, grava também o comando que põe o painel na tabela public.app_painel do Supabase
(versão do app no GitHub Pages); o Claude roda esse arquivo com execute_sql.
"""
from __future__ import annotations

import argparse
import datetime as dt
import email.utils
import html
import json
import re
import secrets
import sys
import urllib.request
import xml.etree.ElementTree as ET

UA = {"User-Agent": "Mozilla/5.0 (painel-mercado; uso interno)"}
ACOES = [("^BVSP", "Ibovespa", "pts"), ("PETR4.SA", "Petrobras PN", "R$"), ("VALE3.SA", "Vale ON", "R$"),
         ("ITUB4.SA", "Itaú PN", "R$"), ("BBAS3.SA", "Banco do Brasil ON", "R$"), ("WEGE3.SA", "WEG ON", "R$"),
         ("GGBR4.SA", "Gerdau PN", "R$"), ("USIM5.SA", "Usiminas PNA", "R$"), ("^GSPC", "S&P 500", "pts")]
FEEDS = [
    ("Receita Federal", "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/RSS", "fiscal"),
    ("Agência Senado", "https://www12.senado.leg.br/noticias/feed/todasnoticias/RSS", "legislativo"),
    ("Agência Câmara", "https://www.camara.leg.br/noticias/rss/ultimas-noticias", "legislativo"),
    ("Conjur", "https://www.conjur.com.br/feed/", "juridico"),
    ("Google Notícias", "https://news.google.com/rss/search?q=%22reforma+tribut%C3%A1ria%22+when:7d&hl=pt-BR&gl=BR&ceid=BR:pt-419", "reforma"),
    ("Google Notícias", "https://news.google.com/rss/search?q=(STF+OR+STJ+OR+CARF)+tribut%C3%A1rio+when:7d&hl=pt-BR&gl=BR&ceid=BR:pt-419", "juridico"),
    ("InfoMoney", "https://www.infomoney.com.br/feed/", "mercado"),
    ("Google Notícias", "https://news.google.com/rss/search?q=(Ibovespa+OR+d%C3%B3lar+OR+Copom+OR+Selic)+when:2d&hl=pt-BR&gl=BR&ceid=BR:pt-419", "mercado"),
]
REFORMA = re.compile(r"reforma tribut|\bCBS\b|\bIBS\b|imposto seletivo|split payment|LC 214|lei complementar 214|"
                     r"comit[eê] gestor|PLP 108|cashback", re.I)
JURIDICO = re.compile(r"\bSTF\b|\bSTJ\b|\bTST\b|\bCARF\b|lei |decreto|medida provis|portaria|instru[cç][aã]o normativa|"
                      r"julgamento|tese|tema \d+|tribunal|san[cç][aã]o|trabalhist|LGPD|CVM", re.I)


def get(url: str, t: int = 20) -> bytes:
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=t) as r:
        return r.read()


def cambio() -> list[dict]:
    j = json.loads(get("https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,GBP-BRL,CNY-BRL,BTC-BRL,BTC-USD"))
    nomes = {"USDBRL": ("Dólar comercial", "USD", "R$"), "EURBRL": ("Euro", "EUR", "R$"), "GBPBRL": ("Libra esterlina", "GBP", "R$"),
             "CNYBRL": ("Yuan chinês", "CNY", "R$"), "BTCBRL": ("Bitcoin em reais", "BTC", "R$"), "BTCUSD": ("Bitcoin em dólar", "BTCUSD", "US$")}
    out = []
    for k, (n, s, un) in nomes.items():
        v = j.get(k)
        if v:
            out.append({"id": s, "nome": n, "grupo": "moedas", "valor": float(v["bid"]), "var": float(v["pctChange"]),
                        "un": un, "hora": dt.datetime.fromtimestamp(int(v["timestamp"])).strftime("%d/%m %H:%M")})
    return out


def acao(sim: str, nome: str, un: str) -> dict | None:
    j = json.loads(get(f"https://query1.finance.yahoo.com/v8/finance/chart/{urllib.request.quote(sim)}?range=1mo&interval=1d"))
    r = j["chart"]["result"][0]
    m = r["meta"]
    fech = [c for c in r["indicators"]["quote"][0]["close"] if c is not None]
    while len(fech) >= 2 and abs(fech[-1] - fech[-2]) < 1e-9:  # o Yahoo repete o último pregão
        fech.pop()
    preco, ant = m.get("regularMarketPrice"), m.get("chartPreviousClose")
    if len(fech) >= 2:
        ant = fech[-2] if abs(fech[-1] / preco - 1) < 1e-4 else fech[-1]
    return {"id": sim.replace(".SA", "").replace("^", ""), "nome": nome, "grupo": "bolsa", "valor": preco,
            "var": m["regularMarketChangePercent"] if "regularMarketChangePercent" in m else ((preco / ant - 1) * 100 if ant else 0.0), "un": un, "serie": [round(x, 2) for x in fech[-22:]],
            "hora": dt.datetime.fromtimestamp(m.get("regularMarketTime", 0)).strftime("%d/%m %H:%M")}


def limpa(s: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s or ""))).strip()


def feed(fonte: str, url: str, tipo: str) -> list[dict]:
    raiz = ET.fromstring(get(url))
    itens = raiz.findall(".//item") or raiz.findall(".//{http://www.w3.org/2005/Atom}entry")
    out = []
    for it in itens[:40]:
        t = limpa(it.findtext("title") or it.findtext("{http://www.w3.org/2005/Atom}title") or "")
        link = (it.findtext("link") or "").strip()
        if not link:
            a = it.find("{http://www.w3.org/2005/Atom}link")
            link = a.get("href", "") if a is not None else ""
        d = it.findtext("pubDate") or it.findtext("{http://purl.org/dc/elements/1.1/}date") or \
            it.findtext("{http://www.w3.org/2005/Atom}updated") or ""
        try:
            quando = email.utils.parsedate_to_datetime(d)
        except Exception:
            try:
                quando = dt.datetime.fromisoformat(d.replace("Z", "+00:00"))
            except Exception:
                quando = None
        if not t or not link.startswith("https://"):
            continue
        desc = limpa(it.findtext("description") or "")
        orig = fonte
        if fonte == "Google Notícias":
            src = it.findtext("source")
            if src:
                orig = limpa(src)
                t = re.sub(r"\s+-\s+" + re.escape(orig) + r"$", "", t)
        cat = "reforma" if tipo == "reforma" or REFORMA.search(t + " " + desc) else ("juridico" if tipo == "juridico" or (
            tipo in ("fiscal", "legislativo") and JURIDICO.search(t)) else tipo)
        if fonte == "InfoMoney" and cat == "mercado" and not re.search(r"/(mercados|economia|business|onde-investir|minhas-financas|brasil)/", link):
            continue  # do InfoMoney, só economia, mercados e empresas
        if tipo == "legislativo" and cat == "legislativo":
            continue  # do Senado e da Câmara, só o que for reforma ou norma
        out.append({"titulo": t[:220], "link": link, "fonte": orig, "cat": cat,
                    "quando": quando.astimezone(dt.timezone(dt.timedelta(hours=-3))).strftime("%Y-%m-%d %H:%M") if quando else ""})
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--saida")
    ap.add_argument("--sql", help="arquivo .sql com o upsert em public.app_painel (Supabase)")
    a = ap.parse_args()
    cot, nots, falhas = [], [], []
    try:
        cot += cambio()
    except Exception as e:
        falhas.append(f"câmbio: {e}")
    for s in ACOES:
        try:
            x = acao(*s)
            if x:
                cot.append(x)
        except Exception as e:
            falhas.append(f"{s[0]}: {e}")
    for f in FEEDS:
        try:
            nots += feed(*f)
        except Exception as e:
            falhas.append(f"{f[0]}: {e}")
    vistos, uni = set(), []
    for n in sorted(nots, key=lambda n: n["quando"], reverse=True):
        k = n["titulo"].lower()[:80]
        if k not in vistos:
            vistos.add(k)
            uni.append(n)
    por_cat: dict[str, int] = {}
    final = []
    for n in uni:
        if por_cat.get(n["cat"], 0) < 12:
            por_cat[n["cat"]] = por_cat.get(n["cat"], 0) + 1
            final.append(n)
    agora = dt.datetime.now(dt.timezone(dt.timedelta(hours=-3))).strftime("%d/%m/%Y %H:%M")
    out = {"atualizado": agora, "cotacoes": cot, "noticias": final, "falhas": falhas}
    txt = json.dumps(out, ensure_ascii=False)
    if a.saida:
        open(a.saida, "w", encoding="utf-8", newline="\n").write(txt)
    if a.sql and (cot or final):
        dados = json.dumps({k: out[k] for k in ("atualizado", "cotacoes", "noticias")}, ensure_ascii=False)
        tag = "$p" + secrets.token_hex(8) + "$"  # delimitador aleatório: o texto de terceiros não fecha a string
        while tag in dados:
            tag = "$p" + secrets.token_hex(8) + "$"
        open(a.sql, "w", encoding="utf-8", newline="\n").write(
            f"insert into public.app_painel (id, dados, atualizado_em) values ('atual', {tag}{dados}{tag}::jsonb, now()) "
            "on conflict (id) do update set dados = excluded.dados, atualizado_em = excluded.atualizado_em;\n")
    print(txt if not a.saida else f"{len(cot)} cotações, {len(final)} manchetes {por_cat}, falhas: {falhas}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
