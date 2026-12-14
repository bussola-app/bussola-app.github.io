#!/usr/bin/env python3
"""Monta dados-comex.json (raiz do repositório) a partir das tabelas oficiais (baixadas à parte).

Uso:
    python3 scripts/tabelas-comex.py --ncm ncm.json --tec anexos-gecex-272.xlsx --tipi tipi.xlsx [--ex ex.xlsx]

Fontes (baixe os arquivos e passe os caminhos; o script não acessa a internet):
  --ncm   Portal Único Siscomex, tabela NCM em JSON:
          https://portalunico.siscomex.gov.br/classif/api/publico/nomenclatura/download/json
  --tec   MDIC, anexos I a XI da Resolução Gecex 272/2021 (TEC, alíquotas aplicadas e listas de exceção):
          https://www.gov.br/mdic/pt-br/assuntos/camex/se-camex/strat/tarifas/vigentes
  --tipi  Receita Federal, TIPI em Excel:
          https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/legislacao/documentos-e-arquivos/tipi.xlsx
  --ex    (opcional) planilha de Ex-tarifários de BK/BIT vigentes com colunas NCM, Nº Ex, Descrição,
          Alíquota (%), Ato, Início, Término (primeira linha = cabeçalho)

Saída: um JSON com a data de cada fonte, a árvore de descrições da NCM e, por NCM de 8 dígitos,
TEC, marca BK/BIT, alíquota aplicada no Brasil, IPI e as exceções (LETEC, LEBITBK, desabastecimento,
elevações, Ex-tarifários).

Depois: commit e push do dados-comex.json e, no Supabase, `select privado.comex_carregar();`
(supabase/carregar-comex.sql), que baixa o arquivo do GitHub e refaz as tabelas ncm_arvore, ncm_itens e comex_fontes.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path

import openpyxl

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "dados-comex.json"
NCM8 = re.compile(r"^\d{4}\.\d{2}\.\d{2}$")
ANEXOS = {  # aba (início do nome) -> rótulo
    "Anexo IV ": "Desabastecimento",
    "Anexo V ": "LETEC",
    "Anexo VI ": "LEBITBK",
    "Anexo VIII ": "Concessões OMC",
    "Anexo IX ": "Elevação (DCC)",
    "Anexo X ": "Automotivos ACE-14",
    "Anexo XI ": "LETEC temporária",
}


def txt(v) -> str:
    return "" if v is None else str(v).strip()


def num(v) -> float | None:
    if v is None:
        return None
    s = str(v).strip().replace(",", ".")
    m = re.match(r"^-?\d+(\.\d+)?", s)
    return float(m.group()) if m else None


def data(v) -> str:
    if isinstance(v, dt.datetime):
        return v.strftime("%d/%m/%Y")
    s = str(v or "").strip()
    return "" if s in ("-", "None") else s


def limpa(v) -> str:
    return re.sub(r"\s+", " ", str(v or "")).strip().lstrip("-").strip()


def ler_ncm(p: Path) -> tuple[dict, dict]:
    j = json.loads(p.read_text(encoding="utf-8"))
    arv = {}
    for n in j["Nomenclaturas"]:
        if n.get("Data_Fim", "31/12/9999") != "31/12/9999":
            continue
        arv[n["Codigo"]] = limpa(n["Descricao"])
    return arv, {"fonte": "Portal Único Siscomex", "versao": j.get("Data_Ultima_Atualizacao_NCM", ""), "ato": j.get("Ato", "")}


def cabecalho(rows, *nomes):
    for i, r in enumerate(rows[:12]):
        if r and str(r[0] or "").strip().upper() == "NCM":
            return i
    return None


def ler_tec(p: Path, itens: dict) -> dict:
    wb = openpyxl.load_workbook(p, read_only=True, data_only=True)
    meta = {"fonte": "MDIC, Res. Gecex 272/2021, anexos I a XI"}
    for ws in wb.worksheets:
        rows = [r for r in ws.iter_rows(values_only=True)]
        nota = next((str(r[0]) for r in rows[:4] if r and r[0] and "Atualizad" in str(r[0])), "")
        t = ws.title
        if t.startswith("Anexo I -"):
            meta["tec"] = nota.strip("* ")
            for r in rows:
                c = str(r[0] or "").strip()
                if NCM8.match(c):
                    tec = txt(r[2])
                    it = itens.setdefault(c, {})
                    it["t"] = num(tec)
                    tag = re.sub(r"[\d.,\s]", "", tec)
                    if tag:
                        it["k"] = tag
        elif t.startswith("Anexo II -"):
            meta["aplicada"] = nota.strip("* ")
            for r in rows:
                c = str(r[0] or "").strip()
                if NCM8.match(c):
                    it = itens.setdefault(c, {})
                    it["a"] = num(r[5])
                    f = limpa(r[6])
                    if f:
                        it["f"] = f
        else:
            rot = next((v for k, v in ANEXOS.items() if (t + " ").startswith(k)), None)
            if not rot:
                continue
            h = cabecalho(rows)
            if h is None:
                continue
            cab = [limpa(x).lower() for x in rows[h]]
            col = lambda *ks: next((i for i, x in enumerate(cab) if any(k in x for k in ks)), None)
            ce, cd, ca = col("ex"), col("descri"), col("alíquota", "aliquota")
            cq = next((i for i, x in enumerate(cab) if x.startswith("quota")), None)
            ci, cf, cato = col("início", "inicio"), col("término", "termino"), col("ato")
            for r in rows[h + 1:]:
                c = str(r[0] or "").strip()
                if not NCM8.match(c):
                    continue
                g = lambda i: r[i] if i is not None and i < len(r) else None
                ex = limpa(g(ce))
                itens.setdefault(c, {}).setdefault("x", []).append({
                    "l": rot, "ex": "" if ex in ("", "-") else ex, "d": limpa(g(cd))[:400],
                    "a": num(g(ca)), "q": limpa(g(cq)) if limpa(g(cq)) not in ("-", "") else "",
                    "i": data(g(ci)), "fim": data(g(cf)), "ato": limpa(g(cato)),
                })
            meta[rot] = nota.strip("* ")
    return meta


def ler_tipi(p: Path, itens: dict) -> dict:
    wb = openpyxl.load_workbook(p, read_only=True, data_only=True)
    ws = wb.worksheets[0]
    ult = None
    for r in ws.iter_rows(values_only=True):
        c = str(r[0] or "").strip()
        ex = limpa(r[1])
        if NCM8.match(c):
            ult = c
            it = itens.setdefault(c, {})
            if ex:
                it.setdefault("ie", []).append({"ex": ex, "d": limpa(r[2])[:300], "a": txt(r[3])})
            else:
                it["i"] = txt(r[3])
        elif not c and ex and ult:  # Ex da TIPI na linha de baixo
            itens[ult].setdefault("ie", []).append({"ex": ex, "d": limpa(r[2])[:300], "a": txt(r[3])})
    return {"fonte": "Receita Federal, TIPI (Decreto 11.158/2022 e alterações)"}


def ler_ex(p: Path, itens: dict) -> dict:
    wb = openpyxl.load_workbook(p, read_only=True, data_only=True)
    rows = [r for r in wb.worksheets[0].iter_rows(values_only=True)]
    cab = [limpa(x).lower() for x in rows[0]]
    col = lambda *ks: next((i for i, x in enumerate(cab) if any(k in x for k in ks)), None)
    cn, ce, cd, ca = col("ncm"), col("ex"), col("descri"), col("alíquota", "aliquota")
    cato, ci, cf = col("ato", "resolu"), col("início", "inicio"), col("término", "termino", "vencimento", "validade")
    n = 0
    for r in rows[1:]:
        c = str(r[cn] or "").strip()
        if re.fullmatch(r"\d{8}", c):
            c = f"{c[:4]}.{c[4:6]}.{c[6:]}"
        if not NCM8.match(c):
            continue
        g = lambda i: r[i] if i is not None else None
        itens.setdefault(c, {}).setdefault("x", []).append({
            "l": "Ex-tarifário", "ex": limpa(g(ce)), "d": limpa(g(cd))[:400], "a": num(g(ca)),
            "q": "", "i": data(g(ci)), "fim": data(g(cf)), "ato": limpa(g(cato))})
        n += 1
    return {"fonte": str(p.name), "itens": n}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--ncm", required=True)
    ap.add_argument("--tec", required=True)
    ap.add_argument("--tipi", required=True)
    ap.add_argument("--ex")
    a = ap.parse_args()
    itens: dict = {}
    arv, m_ncm = ler_ncm(Path(a.ncm))
    m_tec = ler_tec(Path(a.tec), itens)
    m_tipi = ler_tipi(Path(a.tipi), itens)
    m_ex = ler_ex(Path(a.ex), itens) if a.ex else None
    vivos = {k for k in arv if NCM8.match(k)}
    itens = {k: v for k, v in sorted(itens.items()) if k in vivos}
    saida = {
        "gerado": dt.date.today().strftime("%d/%m/%Y"),
        "fontes": {"ncm": m_ncm, "tec": m_tec, "tipi": m_tipi, "ex": m_ex},
        "arvore": arv,
        "itens": itens,
    }
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    sem_tec = sum(1 for v in itens.values() if v.get("t") is None)
    print(f"{SAIDA.relative_to(RAIZ)}: {len(itens)} NCMs de 8 dígitos, {len(arv)} códigos na árvore, "
          f"{sum(len(v.get('x', [])) for v in itens.values())} exceções, sem TEC: {sem_tec}, "
          f"{SAIDA.stat().st_size // 1024} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
