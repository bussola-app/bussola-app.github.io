// Busca online do app Bússola (site público, sem o Claude).
// Consulta na hora fontes públicas e abertas (Câmara, Senado, Wikipédia, agências oficiais e GDELT),
// quebra os textos em frases e ranqueia por relevância (BM25 com bônus de data) para montar a resposta.
// Só lê: não grava nada e só chama os endereços fixos abaixo; a chave do Gemini (opcional) fica no cofre de segredos do Supabase.
import { XMLParser } from "npm:fast-xml-parser@4.5.0";

const UA = { "User-Agent": "Mozilla/5.0 (bussola-busca)", Accept: "application/json, application/xml, text/xml, */*" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "apikey, content-type, authorization", "Access-Control-Allow-Methods": "GET, OPTIONS" };
const FEEDS: [string, string][] = [
  ["Agência Câmara", "https://www.camara.leg.br/noticias/rss/ultimas-noticias"],
  ["Agência Senado", "https://www12.senado.leg.br/noticias/feed/todasnoticias/RSS"],
  ["Receita Federal", "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/RSS"],
];
const STOP = new Set(("a o e é de da do das dos em no na nos nas um uma uns umas para por com sem que qual quais quem como onde quando " +
  "sobre ao aos à às se sua seu suas seus ou mais menos muito pelo pela pelos pelas isso esse essa este esta foi ser são está estão " +
  "tem ter me te lhe nós vocês você eu ele ela eles elas já ainda também só pode deve sobre última ultima últimas ultimas último ultimo " +
  "recente recentes nova novo novas novos atual atuais vigente hoje agora saiu sairam qual quais o que diz fale fala explique quero saber").split(" "));
const SIGLAS: Record<string, string> = { pec: "PEC", pl: "PL", plp: "PLP", mp: "MPV", mpv: "MPV", pdl: "PDL", "medida provisória": "MPV", "medida provisoria": "MPV",
  "projeto de lei complementar": "PLP", "projeto de lei": "PL", "emenda constitucional": "PEC", "proposta de emenda": "PEC" };
const cache = new Map<string, { t: number; v: unknown }>();
const TTL = 15 * 60 * 1000;

const sem = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const limpa = (s: string) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
const termos = (q: string) => [...new Set(sem(q).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w)))];
const https = (u: string) => (/^https:\/\//.test(u) ? u : "");

async function get(url: string, ms = 9000): Promise<string> {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return await r.text();
}
type Item = { fonte: string; titulo: string; texto: string; url: string; data: string; tipo: string };

async function camara(sig: string | null, kw: string[], ano: number): Promise<Item[]> {
  const p = new URLSearchParams({ ordem: "DESC", ordenarPor: "id", itens: "8" });
  if (sig) p.set("siglaTipo", sig);
  if (kw.length) { p.set("keywords", kw.slice(0, 4).join(" ")); p.append("ano", String(ano)); p.append("ano", String(ano - 1)); }
  const j = JSON.parse(await get("https://dadosabertos.camara.leg.br/api/v2/proposicoes?" + p));
  return (j.dados || []).map((x: any) => ({ fonte: "Câmara dos Deputados", tipo: "proposicao", titulo: `${x.siglaTipo} ${x.numero}/${x.ano}`,
    texto: limpa(x.ementa), url: `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${x.id}`, data: String(x.ano) }));
}
async function senado(sig: string | null, kw: string[], ano: number): Promise<Item[]> {
  const p = new URLSearchParams({ ano: String(ano) });
  if (sig) p.set("sigla", sig === "MPV" ? "MPV" : sig);
  if (kw.length) p.set("termo", kw.slice(0, 3).join(" "));
  if (!sig && !kw.length) return [];
  const j = JSON.parse(await get("https://legis.senado.leg.br/dadosabertos/processo?" + p, 12000));
  return (Array.isArray(j) ? j : []).sort((a: any, b: any) => String(b.dataApresentacao).localeCompare(String(a.dataApresentacao))).slice(0, 8)
    .map((x: any) => ({ fonte: "Senado Federal", tipo: "proposicao", titulo: `${x.identificacao}${x.situacaoAtual ? " · " + String(x.situacaoAtual).toLowerCase() : ""}`,
      texto: limpa(x.ementa), url: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${x.codigoMateria}`, data: String(x.dataApresentacao || "") }));
}
async function wikipedia(q: string): Promise<Item[]> {
  const s = JSON.parse(await get("https://pt.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=3&srsearch=" + encodeURIComponent(q)));
  const ids = (s.query?.search || []).map((x: any) => x.pageid).join("|");
  if (!ids) return [];
  const e = JSON.parse(await get(`https://pt.wikipedia.org/w/api.php?action=query&prop=extracts|info&inprop=url&exintro=1&explaintext=1&format=json&pageids=${ids}`));
  return Object.values(e.query?.pages || {}).map((x: any) => ({ fonte: "Wikipédia", tipo: "referencia", titulo: x.title,
    texto: limpa(x.extract).slice(0, 1500), url: https(x.fullurl), data: String(x.touched || "").slice(0, 10) }));
}
async function feeds(kw: string[]): Promise<Item[]> {
  const xp = new XMLParser({ ignoreAttributes: true });
  const out: Item[] = [];
  await Promise.all(FEEDS.map(async ([nome, url]) => {
    try {
      const it = xp.parse(await get(url)).rss?.channel?.item || [];
      for (const x of (Array.isArray(it) ? it : [it])) {
        const t = limpa(x.title), d = limpa(x.description).slice(0, 600), alvo = sem(t + " " + d);
        if (kw.some((w) => alvo.includes(w))) out.push({ fonte: nome, tipo: "noticia", titulo: t, texto: d, url: https(String(x.link || "")), data: new Date(x.pubDate || 0).toISOString().slice(0, 10) });
      }
    } catch (_) { /* fonte fora do ar: segue com as outras */ }
  }));
  return out;
}
async function gdelt(q: string): Promise<Item[]> {
  const t = await get(`https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(q + " sourcelang:por")}&mode=artlist&format=json&maxrecords=10&sort=datedesc&timespan=3months`, 10000);
  if (!t.trim().startsWith("{")) return [];
  return (JSON.parse(t).articles || []).map((x: any) => ({ fonte: limpa(x.domain), tipo: "noticia", titulo: limpa(x.title), texto: limpa(x.title),
    url: https(x.url), data: String(x.seendate || "").replace(/^(\d{4})(\d{2})(\d{2}).*/, "$1-$2-$3") }));
}

/* ranqueamento: BM25 nas frases + bônus para texto mais novo quando a pergunta pede o mais recente */
function ranquear(itens: Item[], kw: string[], recente: boolean) {
  const frases: { f: string; i: number; tk: string[] }[] = [];
  itens.forEach((it, i) => (it.titulo + ". " + it.texto).split(/(?<=[.!?;])\s+/).forEach((f) => { if (f.length > 25) frases.push({ f: f.trim(), i, tk: sem(f).split(/[^a-z0-9]+/) }); }));
  const N = frases.length || 1, med = frases.reduce((s, x) => s + x.tk.length, 0) / N;
  const df = Object.fromEntries(kw.map((w) => [w, frases.filter((x) => x.tk.some((t) => t.startsWith(w))).length]));
  const hoje = Date.now();
  const nota = (x: { tk: string[]; i: number }) => {
    let s = 0;
    for (const w of kw) {
      const tf = x.tk.filter((t) => t.startsWith(w)).length;
      if (tf) s += Math.log(1 + (N - df[w] + 0.5) / (df[w] + 0.5)) * (tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * x.tk.length / med));
    }
    const d = Date.parse(itens[x.i].data);
    if (recente && !isNaN(d)) s *= 1 + Math.max(0, 1 - (hoje - d) / (365 * 864e5));
    return s;
  };
  const notas = frases.map((x) => ({ ...x, s: nota(x) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  const vistos = new Set<string>(), trechos: { texto: string; fonte: string; url: string; data: string }[] = [];
  for (const x of notas) {
    const k = sem(x.f).slice(0, 60);
    if (vistos.has(k)) continue; vistos.add(k);
    trechos.push({ texto: x.f.slice(0, 400), fonte: itens[x.i].fonte, url: itens[x.i].url, data: itens[x.i].data });
    if (trechos.length >= 6) break;
  }
  const relev = itens.map((it, i) => ({ it, s: Math.max(0, ...notas.filter((x) => x.i === i).map((x) => x.s)) }));
  return { trechos, itens: relev.sort((a, b) => b.s - a.s).map((x) => x.it) };
}

/* redação pelo Gemini (opcional): só liga se o segredo GEMINI_API_KEY existir no Supabase.
   O modelo recebe apenas a pergunta e os trechos achados agora, e deve responder só com base neles. */
const chave = () => Deno.env.get("GEMINI_API_KEY") || "";
const MODELOS = [Deno.env.get("GEMINI_MODEL") || "", "gemini-2.5-flash-lite", "gemini-flash-lite-latest", "gemini-2.5-flash", "gemini-flash-latest"].filter(Boolean);
const usos = new Map<string, number[]>();
function limite(ip: string) { // até 30 redações por hora por endereço, para não esgotar a cota gratuita
  const agora = Date.now(), l = (usos.get(ip) || []).filter((t) => agora - t < 3600e3);
  if (l.length >= 30) return false;
  l.push(agora); usos.set(ip, l); if (usos.size > 2000) usos.clear(); return true;
}
// teto geral por endereço (vale para toda busca, não só a redação): protege as fontes externas e o compute
const buscas = new Map<string, number[]>();
function limiteGeral(ip: string) { // até 40 buscas por minuto por endereço
  const agora = Date.now(), l = (buscas.get(ip) || []).filter((t) => agora - t < 60e3);
  if (l.length >= 40) return false;
  l.push(agora); buscas.set(ip, l); if (buscas.size > 5000) buscas.clear(); return true;
}
async function redigir(q: string, esp: string, itens: Item[], trechos: { texto: string; fonte: string; url: string; data: string }[]) {
  const base = itens.slice(0, 12).map((x, i) => `[${i + 1}] ${x.fonte} · ${x.titulo} · ${x.data}\n${x.texto.slice(0, 700)}`).join("\n\n");
  const hoje = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "long" }).format(new Date());
  // com fontes: cita as que tratam do assunto e completa com o conhecimento técnico; sem fontes: responde como especialista
  const regraFontes = itens.length
    ? `Use as fontes abaixo, buscadas agora na internet, quando tratarem do assunto, e cite-as pelo número entre colchetes, ex.: [2]. ` +
      `Se elas não bastarem, complete com seu conhecimento técnico de especialista e deixe claro o que não veio das fontes. `
    : `Nenhuma fonte pública sobre o tema foi achada agora: responda com seu conhecimento técnico de especialista, sem citar fontes numeradas. `;
  const prompt = `Hoje é ${hoje}. Você é ${esp || "o especialista"} da Bússola, que atende gestores de empresas brasileiras. ` +
    `Responda à pergunta em português do Brasil, curto, direto e prático, no padrão brasileiro (CPC/IFRS, CLT, legislação fiscal). ` + regraFontes +
    `Não invente número de lei, artigo, data, alíquota ou valor: quando citar um, marque com [VERIFICAR] se não tiver certeza. ` +
    `Diferencie proposta (PEC, PL em tramitação) de norma já em vigor. Não peça dados pessoais.\n\n` +
    `Exemplo obrigatório: a PRIMEIRA seção se chama "Exemplo prático" e traz um caso concreto de uma empresa brasileira, com números ` +
    `(R$, %, dias), mostrando a conta passo a passo; diga que os números são ilustrativos. ` +
    `A "tabela" é sempre preenchida: se a pergunta envolve algo que mudou (lei nova, reforma tributária, regra, alíquota ou prazo alterado), ` +
    `ela é um quadro de-para com as colunas "Item", "Antes", "Depois" e "Impacto"; se nada mudou, ela mostra o exemplo numérico ` +
    `com as colunas "Etapa", "Cálculo" e "Valor". Quando o exemplo comparar valores (antes x depois, cenários, custos), inclua 1 gráfico.\n\n` +
    `Pergunta: ${q}\n\n` + (itens.length ? `Fontes:\n${base}\n\n` : "") +
    `Responda só com JSON: {"resumo":"2 a 4 frases com a resposta direta","analise":"2 ou 3 parágrafos separados por \\n\\n",` +
    `"secoes":[{"titulo":"Exemplo prático","texto":"caso com números, passo a passo"},{"titulo":"...","texto":"parágrafos; listas com '- ' no início da linha"}],` +
    `"tabela":{"titulo":"De-para ou Exemplo numérico","colunas":["..."],"linhas":[["..."]]},` +
    `"graficos":[{"tipo":"barras|colunas|linha","titulo":"o que o gráfico mostra","unidade":"R$|%|dias","rotulos":["..."],"series":[{"nome":"...","valores":[0]}]}],` +
    `"recomendacoes":["ação objetiva"],"verificar":["o que conferir na fonte oficial"],"glossario":[{"termo":"sigla","significado":"explicação simples"}]}`;
  let ult = "";
  for (const m of MODELOS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: "POST", signal: AbortSignal.timeout(40000),
        headers: { "Content-Type": "application/json", "x-goog-api-key": chave() },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 6144, responseMimeType: "application/json", ...(/2\.5/.test(m) ? { thinkingConfig: { thinkingBudget: 0 } } : {}) } }),
      });
      if (r.status === 404 || r.status >= 500) { ult = "Gemini HTTP " + r.status + " em " + m; continue; } // modelo trocado de nome ou fora do ar: tenta o próximo
      if (!r.ok) return { erro: "Gemini HTTP " + r.status };
      const j = await r.json();
      const t = (j.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || "").join("");
      const tx = t.replace(/^```(json)?|```$/g, "").trim(), i0 = tx.indexOf("{"), i1 = tx.lastIndexOf("}");
      const v = JSON.parse(i0 >= 0 && i1 > i0 ? tx.slice(i0, i1 + 1) : tx); // tolera texto antes/depois do JSON
      return { modelo: m, ...v };
    } catch (e) { ult = String(e).slice(0, 80) + " em " + m; } // demorou demais: tenta o próximo
  }
  return { erro: ult || "modelo do Gemini não encontrado" };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const U = new URL(req.url), q = (U.searchParams.get("q") || "").trim().slice(0, 300);
  const esp = (U.searchParams.get("esp") || "").slice(0, 120), querTexto = U.searchParams.get("redigir") !== "0";
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "?";
  const json = (v: unknown, s = 200) => new Response(JSON.stringify(v), { status: s, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });
  if (!limiteGeral(ip)) return json({ erro: "Muitas buscas seguidas; tente daqui a pouco." }, 429);
  // diagnóstico (lista os nomes dos modelos liberados para a chave, nunca a chave): só com o segredo DIAG_TOKEN e o token certo
  const diagTok = Deno.env.get("DIAG_TOKEN") || "";
  if (U.searchParams.get("diag") === "modelos") {
    if (!diagTok || U.searchParams.get("token") !== diagTok) return json({ erro: "diag indisponível" }, 403);
    if (!chave()) return json({ erro: "sem chave" }, 400);
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": chave() } });
    const j = await r.json().catch(() => ({}));
    return json({ status: r.status, modelos: (j.models || []).filter((x: any) => (x.supportedGenerationMethods || []).includes("generateContent")).map((x: any) => x.name) });
  }
  if (q.length < 3) return json({ erro: "Escreva a pergunta." }, 400);
  const ck = sem(q) + "|" + sem(esp) + "|" + querTexto, c = cache.get(ck);
  if (c && Date.now() - c.t < TTL) return json(c.v);

  const qs = sem(q);
  const sig = Object.entries(SIGLAS).sort((a, b) => b[0].length - a[0].length).find(([k]) => new RegExp(`\\b${sem(k)}s?\\b`).test(qs))?.[1] || null;
  const recente = /ultim|recente|nova|novo|atual|vigente|hoje|saiu|aprovad|promulgad/.test(qs);
  const kw = termos(q).filter((w) => !Object.keys(SIGLAS).includes(w) && !/^(pecs?|pls?|plps?|mps?|mpvs?)$/.test(w));
  const ano = new Date().getFullYear();
  const fontes: [string, Promise<Item[]>][] = [
    ["Câmara dos Deputados", sig || kw.length ? camara(sig, sig && recente ? [] : kw, ano) : Promise.resolve([])],
    ["Senado Federal", senado(sig, sig && recente ? [] : kw, ano)],
    ["Wikipédia", wikipedia(sig === "PEC" && !kw.length ? `Emenda Constitucional ${ano}` : q)],
    ["Agências oficiais", feeds(kw.length ? kw : sig ? [sem(sig)] : [])],
    ["Notícias (GDELT)", gdelt(kw.length ? kw.join(" ") : q)],
  ];
  const res = await Promise.allSettled(fontes.map((f) => f[1]));
  const itens: Item[] = [], status: { fonte: string; ok: boolean; n: number }[] = [];
  res.forEach((r, i) => { const v = r.status === "fulfilled" ? r.value : []; itens.push(...v); status.push({ fonte: fontes[i][0], ok: r.status === "fulfilled", n: v.length }); });
  const vistos = new Set<string>();
  const unicos = itens.filter((x) => x.url && !vistos.has(x.url) && vistos.add(x.url));
  // pergunta sem assunto (ex.: "última PEC"): a resposta é a lista mais nova, por data
  const rk = kw.length ? ranquear(unicos, kw, recente) : (() => {
    const ord = [...unicos].sort((a, b) => (b.tipo === "proposicao" ? 1 : 0) - (a.tipo === "proposicao" ? 1 : 0) || b.data.localeCompare(a.data));
    const sel = [...ord.filter((x) => x.tipo === "proposicao").slice(0, 4), ...ord.filter((x) => x.tipo !== "proposicao").slice(0, 2)];
    return { itens: ord, trechos: sel.map((x) => ({ texto: (x.titulo + ": " + x.texto).slice(0, 400), fonte: x.fonte, url: x.url, data: x.data })) };
  })();
  const its = rk.itens.slice(0, 20);
  let redacao: unknown = null;
  if (querTexto && chave()) redacao = limite(ip) ? await redigir(q, esp, its, rk.trechos) : { erro: "limite de respostas redigidas por hora" };
  const v = { pergunta: q, consultado_em: new Date().toISOString(), sigla: sig, recente, trechos: rk.trechos, itens: its, fontes: status,
    gemini: chave() ? "ligado" : "sem chave", redacao };
  if (!(redacao && (redacao as any).erro)) cache.set(ck, { t: Date.now(), v });
  if (cache.size > 300) cache.delete(cache.keys().next().value!);
  return json(v);
});
