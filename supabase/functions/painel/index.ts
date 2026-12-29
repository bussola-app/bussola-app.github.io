// Painel de cotações e manchetes do app Bússola.
// Roda no Supabase (Edge Function), chamado de hora em hora pelo pg_cron do próprio projeto:
// não depende de nenhum computador ou do Claude aberto. Mesma lógica de scripts/painel-mercado.py.
import { XMLParser } from "npm:fast-xml-parser@4.5.0";

const UA = { "User-Agent": "Mozilla/5.0 (painel-mercado; bussola)" };
const ACOES: [string, string, string][] = [["^BVSP", "Ibovespa", "pts"], ["PETR4.SA", "Petrobras PN", "R$"], ["VALE3.SA", "Vale ON", "R$"],
  ["ITUB4.SA", "Itaú PN", "R$"], ["BBAS3.SA", "Banco do Brasil ON", "R$"], ["WEGE3.SA", "WEG ON", "R$"],
  ["GGBR4.SA", "Gerdau PN", "R$"], ["USIM5.SA", "Usiminas PNA", "R$"], ["^GSPC", "S&P 500", "pts"]];
const FEEDS: [string, string, string][] = [
  ["Receita Federal", "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/RSS", "fiscal"],
  ["Agência Senado", "https://www12.senado.leg.br/noticias/feed/todasnoticias/RSS", "legislativo"],
  ["Agência Câmara", "https://www.camara.leg.br/noticias/rss/ultimas-noticias", "legislativo"],
  ["Conjur", "https://www.conjur.com.br/feed/", "juridico"],
  ["Google Notícias", "https://news.google.com/rss/search?q=%22reforma+tribut%C3%A1ria%22+when:7d&hl=pt-BR&gl=BR&ceid=BR:pt-419", "reforma"],
  ["Google Notícias", "https://news.google.com/rss/search?q=(STF+OR+STJ+OR+CARF)+tribut%C3%A1rio+when:7d&hl=pt-BR&gl=BR&ceid=BR:pt-419", "juridico"],
  ["InfoMoney", "https://www.infomoney.com.br/feed/", "mercado"],
  ["Google Notícias", "https://news.google.com/rss/search?q=(Ibovespa+OR+d%C3%B3lar+OR+Copom+OR+Selic)+when:2d&hl=pt-BR&gl=BR&ceid=BR:pt-419", "mercado"],
];
const REFORMA = /reforma tribut|\bCBS\b|\bIBS\b|imposto seletivo|split payment|LC 214|lei complementar 214|comit[eê] gestor|PLP 108|cashback/i;
const JURIDICO = /\bSTF\b|\bSTJ\b|\bTST\b|\bCARF\b|lei |decreto|medida provis|portaria|instru[cç][aã]o normativa|julgamento|tese|tema \d+|tribunal|san[cç][aã]o|trabalhist|LGPD|CVM/i;
// ordem de exibição no painel: [nome, id, unidade]
const MOEDAS: Record<string, [string, string, string]> = { USDBRL: ["Dólar comercial", "USD", "R$"], EURBRL: ["Euro", "EUR", "R$"],
  GBPBRL: ["Libra esterlina", "GBP", "R$"], CNYBRL: ["Yuan chinês", "CNY", "R$"], BTCBRL: ["Bitcoin em reais", "BTC", "R$"], BTCUSD: ["Bitcoin em dólar", "BTCUSD", "US$"] };
const MOEDAS_YAHOO: [string, string, string][] = [["USDBRL=X", "Dólar comercial", "USD"], ["EURBRL=X", "Euro", "EUR"], ["GBPBRL=X", "Libra esterlina", "GBP"], ["CNYBRL=X", "Yuan chinês", "CNY"]];
const INTERVALO_MIN = 10; // chamadas mais próximas que isso não refazem a coleta

const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...o }).format(d);
const hora = (d: Date) => fmt(d, { day: "2-digit", month: "2-digit" }) + " " + fmt(d, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const iso = (d: Date) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
};
async function get(url: string): Promise<string> {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return await r.text();
}

async function cambio() {
  const j = JSON.parse(await get("https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,GBP-BRL,CNY-BRL,BTC-BRL,BTC-USD"));
  return Object.entries(MOEDAS).filter(([k]) => j[k]).map(([k, [n, s, un]]) => ({ id: s, nome: n, grupo: "moedas", valor: +j[k].bid, var: +j[k].pctChange,
    un, hora: hora(new Date(+j[k].timestamp * 1000)) }));
}

async function acao(sim: string, nome: string, un: string) {
  const j = JSON.parse(await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sim)}?range=1mo&interval=1d`));
  const r = j.chart.result[0], m = r.meta;
  const fech: number[] = r.indicators.quote[0].close.filter((c: number | null) => c !== null);
  while (fech.length >= 2 && Math.abs(fech[fech.length - 1] - fech[fech.length - 2]) < 1e-9) fech.pop(); // o Yahoo repete o último pregão
  const preco = m.regularMarketPrice;
  let ant = m.chartPreviousClose;
  if (fech.length >= 2) ant = Math.abs(fech[fech.length - 1] / preco - 1) < 1e-4 ? fech[fech.length - 2] : fech[fech.length - 1];
  return { id: sim.replace(".SA", "").replace("^", ""), nome, grupo: "bolsa", valor: preco,
    var: "regularMarketChangePercent" in m ? m.regularMarketChangePercent : (ant ? (preco / ant - 1) * 100 : 0), un,
    serie: fech.slice(-22).map((x) => Math.round(x * 100) / 100), hora: hora(new Date((m.regularMarketTime || 0) * 1000)) };
}

/* ---------- indicadores do Banco Central (SGS, PTAX e Focus; APIs públicas, sem chave) ---------- */
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const refMes = (d: string) => { const [, m, a] = d.split("/"); return MES[+m - 1] + "/" + a; };
const r2 = (v: number) => Math.round(v * 100) / 100;
type Pt = { d: string; v: number };
// o SGS aceita no máximo 20 em "ultimos": acima disso pede por data inicial
const inicio = (meses: number) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - meses); return `01/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`; };
async function sgs(c: number, n: number): Promise<Pt[]> {
  const q = n <= 20 ? `/ultimos/${n}?formato=json` : `?formato=json&dataInicial=${inicio(n + 2)}`;
  const j = JSON.parse(await get(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${c}/dados${q}`));
  return j.map((x: { data: string; valor: string }) => ({ d: x.data, v: +x.valor })).slice(-n);
}
const acum = (L: Pt[]) => (L.reduce((p, x) => p * (1 + x.v / 100), 1) - 1) * 100;
// juros: [código SGS, id, nome, tipo de referência]
const JUROS: [number, string, string, string][] = [[432, "Selic", "Selic meta", "vigente"], [4389, "CDI", "CDI", "dia"], [256, "TJLP", "TJLP", "mes"]];
// inflação mensal: acumulado de 12 meses calculado aqui; linha com os últimos 13 acumulados
const INFL: [number, string, string][] = [[433, "IPCA", "IPCA"], [189, "IGP-M", "IGP-M"], [192, "INCC", "INCC (construção)"]];
const PTAX: [string, string][] = [["USD", "Dólar PTAX"], ["EUR", "Euro PTAX"], ["GBP", "Libra PTAX"]];
const FOCUS: [string, string, string][] = [["IPCA", "IPCA", "%"], ["Selic", "Selic no fim do ano", "% a.a."], ["Câmbio", "Dólar no fim do ano", "R$"], ["PIB Total", "PIB", "%"], ["IGP-M", "IGP-M", "%"]];
const mdy = (d: Date) => fmt(d, { month: "2-digit" }) + "-" + fmt(d, { day: "2-digit" }) + "-" + fmt(d, { year: "numeric" });
async function indicadores(falhas: string[]) {
  const itens: unknown[] = [], ptax: unknown[] = [];
  await Promise.all([
    ...JUROS.map(async ([c, id, nome, t]) => {
      try { const L = await sgs(c, 1), x = L[L.length - 1];
        itens.push({ id, nome, grupo: "juros", valor: x.v, un: "% a.a.", ref: t === "vigente" ? "meta vigente" : t === "dia" ? x.d.slice(0, 5) : refMes(x.d) });
      } catch (e) { falhas.push(`SGS ${c}: ${e}`); }
    }),
    ...INFL.map(async ([c, id, nome]) => {
      try { const L = await sgs(c, 24), u = L[L.length - 1], serie: number[] = [];
        for (let i = 12; i <= L.length; i++) serie.push(r2(acum(L.slice(i - 12, i))));
        itens.push({ id, nome, grupo: "inflacao", valor: serie[serie.length - 1], un: "% em 12 meses", ref: refMes(u.d), mes: u.v, serie });
      } catch (e) { falhas.push(`SGS ${c}: ${e}`); }
    }),
    ...PTAX.map(async ([m, nome]) => {
      try { const ini = mdy(new Date(Date.now() - 10 * 864e5)), fim = mdy(new Date());
        const j = JSON.parse(await get(`https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoMoedaPeriodo(moeda=@moeda,dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?@moeda='${m}'&@dataInicial='${ini}'&@dataFinalCotacao='${fim}'&$format=json`));
        const f = (j.value as { tipoBoletim: string; cotacaoCompra: number; cotacaoVenda: number; dataHoraCotacao: string }[]).filter((x) => x.tipoBoletim === "Fechamento").pop();
        if (f) { const [a, mm, d] = f.dataHoraCotacao.slice(0, 10).split("-"); ptax.push({ id: m, nome, compra: f.cotacaoCompra, venda: f.cotacaoVenda, ref: `${d}/${mm}/${a}` }); }
      } catch (e) { falhas.push(`PTAX ${m}: ${e}`); }
    }),
  ]);
  const ordem = [...JUROS.map((x) => x[1]), ...INFL.map((x) => x[1])];
  itens.sort((a, b) => ordem.indexOf((a as { id: string }).id) - ordem.indexOf((b as { id: string }).id));
  ptax.sort((a, b) => PTAX.findIndex((x) => x[0] === (a as { id: string }).id) - PTAX.findIndex((x) => x[0] === (b as { id: string }).id));
  // Focus: medianas mais recentes para o ano corrente e o seguinte (a partir de novembro, os dois próximos)
  let focus = null;
  try {
    const hoje = new Date(), y = +fmt(hoje, { year: "numeric" }) + (+fmt(hoje, { month: "numeric" }) >= 11 ? 1 : 0), anos = [String(y), String(y + 1)];
    const filt = `(${FOCUS.map((f) => `Indicador eq '${f[0]}'`).join(" or ")}) and baseCalculo eq 0 and (${anos.map((a) => `DataReferencia eq '${a}'`).join(" or ")})`;
    const j = JSON.parse(await get(`https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais?$top=200&$orderby=Data%20desc&$format=json&$select=Indicador,Data,DataReferencia,Mediana&$filter=${encodeURIComponent(filt)}`));
    const V = j.value as { Indicador: string; Data: string; DataReferencia: string; Mediana: number }[];
    const ult = V.length ? V[0].Data : "";
    const pega = (ind: string, a: string) => { const x = V.find((v) => v.Indicador === ind && v.DataReferencia === a); return x ? r2(x.Mediana) : null; };
    if (ult) { const [a, m, d] = ult.split("-"); focus = { data: `${d}/${m}/${a}`, anos, linhas: FOCUS.map(([ind, nome, un]) => ({ nome, un, v: anos.map((a) => pega(ind, a)) })) }; }
  } catch (e) { falhas.push("Focus: " + e); }
  return { itens, ptax, focus };
}

const ent: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const unesc = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (_, e) => e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ent[e.toLowerCase()] ?? `&${e};`));
const txt = (v: unknown): string => v == null ? "" : typeof v === "object" ? txt((v as Record<string, unknown>)["#text"]) : String(v);
const limpa = (s: string) => unesc(s.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", processEntities: false, htmlEntities: false });

async function feed(fonte: string, url: string, tipo: string) {
  const x = parser.parse(await get(url));
  let itens = x?.rss?.channel?.item ?? x?.feed?.entry ?? x?.["rdf:RDF"]?.item ?? [];
  if (!Array.isArray(itens)) itens = [itens];
  const out = [];
  for (const it of itens.slice(0, 40)) {
    let t = limpa(txt(it.title));
    let link = txt(it.link).trim();
    if (!link && it.link?.["@href"]) link = it.link["@href"];
    const d = txt(it.pubDate) || txt(it["dc:date"]) || txt(it.updated);
    const q = d ? new Date(d) : null;
    if (!t || !link.startsWith("https://")) continue;
    const desc = limpa(txt(it.description));
    let orig = fonte;
    if (fonte === "Google Notícias" && it.source) {
      orig = limpa(txt(it.source));
      const suf = " - " + orig;
      if (t.endsWith(suf)) t = t.slice(0, -suf.length).trim();
    }
    const cat = tipo === "reforma" || REFORMA.test(t + " " + desc) ? "reforma"
      : tipo === "juridico" || ((tipo === "fiscal" || tipo === "legislativo") && JURIDICO.test(t)) ? "juridico" : tipo;
    if (fonte === "InfoMoney" && cat === "mercado" && !/\/(mercados|economia|business|onde-investir|minhas-financas|brasil)\//.test(link)) continue;
    if (tipo === "legislativo" && cat === "legislativo") continue;
    out.push({ titulo: t.slice(0, 220), link, fonte: orig, cat, quando: q && !isNaN(+q) ? iso(q) : "" });
  }
  return out;
}

/* cotações (moedas, cripto e bolsa): usadas na coleta completa e na rápida, de minuto em minuto */
async function cotacoes(falhas: string[]) {
  const cot: unknown[] = [];
  try { cot.push(...await cambio()); } catch (e) {
    falhas.push("câmbio: " + e);
    // a AwesomeAPI limita chamadas vindas de servidores na nuvem: cai para o Yahoo Finance
    const alt = await Promise.allSettled(MOEDAS_YAHOO.map(([sim, n, id]) => acao(sim, n, "R$").then((c) => ({ ...c, id, grupo: "moedas" }))));
    alt.forEach((r, i) => r.status === "fulfilled" ? cot.push(r.value) : falhas.push(`${MOEDAS_YAHOO[i][0]}: ${r.reason}`));
    // bitcoin: em dólar direto do Yahoo; em reais = BTC-USD x dólar (o Yahoo não tem BTC-BRL)
    const usd = alt[0].status === "fulfilled" ? alt[0].value : null;
    try {
      const b = await acao("BTC-USD", "Bitcoin em dólar", "US$");
      if (usd) cot.push({ ...b, id: "BTC", nome: "Bitcoin em reais", un: "R$", grupo: "moedas", serie: undefined, valor: Math.round(b.valor * usd.valor), var: (1 + b.var / 100) * (1 + usd.var / 100) * 100 - 100 });
      cot.push({ ...b, id: "BTCUSD", grupo: "moedas", valor: Math.round(b.valor) });
    } catch (e) { falhas.push("BTC-USD: " + e); }
  }
  const acoes = await Promise.allSettled(ACOES.map((a) => acao(...a)));
  acoes.forEach((r, i) => r.status === "fulfilled" ? cot.push(r.value) : falhas.push(`${ACOES[i][0]}: ${r.reason}`));
  return cot;
}

Deno.serve(async (req) => {
  const U = Deno.env.get("SUPABASE_URL")!, K = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const h = { apikey: K, Authorization: `Bearer ${K}`, "Content-Type": "application/json" };
  const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
  const modo = await req.json().then((b) => b?.modo).catch(() => "");
  if (modo === "cotacoes") return rapida(U, h, resp);
  // não refaz se a última coleta foi há pouco (protege as fontes e a cota se alguém chamar a função em sequência)
  const ult = await fetch(`${U}/rest/v1/app_painel?id=eq.atual&select=atualizado_em`, { headers: h }).then((r) => r.json()).catch(() => []);
  if (ult[0] && Date.now() - +new Date(ult[0].atualizado_em) < INTERVALO_MIN * 60000) return resp({ ok: true, pulou: "atualizado há menos de " + INTERVALO_MIN + " min" });

  const falhas: string[] = [];
  const cot = await cotacoes(falhas);
  const ind = await indicadores(falhas);
  const fs = await Promise.allSettled(FEEDS.map((f) => feed(...f)));
  const nots: { titulo: string; quando: string; cat: string }[] = [];
  fs.forEach((r, i) => r.status === "fulfilled" ? nots.push(...r.value) : falhas.push(`${FEEDS[i][0]}: ${r.reason}`));

  const vistos = new Set<string>(), porCat: Record<string, number> = {}, final = [];
  for (const n of nots.sort((a, b) => b.quando.localeCompare(a.quando))) {
    const k = n.titulo.toLowerCase().slice(0, 80);
    if (vistos.has(k)) continue;
    vistos.add(k);
    if ((porCat[n.cat] ?? 0) < 12) { porCat[n.cat] = (porCat[n.cat] ?? 0) + 1; final.push(n); }
  }
  if (!cot.length && !final.length) return resp({ ok: false, falhas }, 502);
  const dados = { atualizado: fmt(new Date(), { day: "2-digit", month: "2-digit", year: "numeric" }) + " " + fmt(new Date(), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    cotacoes: cot, indicadores: ind, noticias: final, cotacoes_em: hora(new Date()), cotacoes_ts: Date.now() };
  const w = await fetch(`${U}/rest/v1/app_painel?on_conflict=id`, { method: "POST", headers: { ...h, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ id: "atual", dados, atualizado_em: new Date().toISOString() }) });
  if (!w.ok) return resp({ ok: false, gravar: w.status, erro: await w.text() }, 500);
  return resp({ ok: true, cotacoes: cot.length, indicadores: ind.itens.length, ptax: ind.ptax.length, focus: !!ind.focus, noticias: final.length, porCat, falhas });
});

/* coleta rápida: só as cotações, sem mexer em indicadores e manchetes nem em atualizado_em
   (a coleta completa, de hora em hora, continua usando atualizado_em para o intervalo de 10 min) */
const INTERVALO_RAPIDO_S = 45;
async function rapida(U: string, h: Record<string, string>, resp: (o: unknown, s?: number) => Response) {
  const ult = await fetch(`${U}/rest/v1/app_painel?id=eq.atual&select=dados`, { headers: h }).then((r) => r.json()).catch(() => []);
  const dados = ult[0]?.dados;
  if (!dados) return resp({ ok: false, erro: "painel ainda sem coleta completa" }, 409);
  if (dados.cotacoes_ts && Date.now() - dados.cotacoes_ts < INTERVALO_RAPIDO_S * 1000) return resp({ ok: true, pulou: "cotações de menos de " + INTERVALO_RAPIDO_S + " s" });
  const falhas: string[] = [];
  const cot = await cotacoes(falhas);
  if (!cot.length) return resp({ ok: false, falhas }, 502);
  const novo = { ...dados, cotacoes: cot, cotacoes_em: hora(new Date()), cotacoes_ts: Date.now() };
  const w = await fetch(`${U}/rest/v1/app_painel?id=eq.atual`, { method: "PATCH", headers: { ...h, Prefer: "return=minimal" }, body: JSON.stringify({ dados: novo }) });
  if (!w.ok) return resp({ ok: false, gravar: w.status, erro: await w.text() }, 500);
  return resp({ ok: true, modo: "cotacoes", cotacoes: cot.length, falhas });
}
