/* Bússola: leitor de balanço patrimonial e DRE já montados (Excel, CSV ou PDF com texto).
   Reconhece as linhas pelo nome (Receita líquida, Patrimônio líquido...), pega o valor da coluna escolhida
   (1ª = mais recente, em geral) e devolve os campos da análise de crédito. Tudo roda no navegador. */
(function () {
  "use strict";
  const XLSX_URL = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
  const PDF_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", PDF_SRI = "sha512-q+4liFwdPC/bNdhUpZx6aXDx/h77yEQtn4I1slHydcbZK34nLaR3cAeYSJshoxIOq3mjEf7xJE8YWIUHMn+oCQ==";
  const WRK_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js", WRK_SRI = "sha512-BbrZ76UNZq5BhH7LL7pn9A4TKQpQeNCHOo65/akfelcIBbcVvYWOFQKPXIrykE3qZxYjmDX573oa4Ywsc7rpTw==";
  const TESS_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js", TESS_SRI = "sha512-mpQLT7yiRJ06RkhNTYhVnvvr3c71il3h+wEI16ICc+fnFHxrBRoJrMmDJ8iBY04+U/FgTj7xah5Vbltq5pg+aQ==";
  let aviso = () => {}; // mensagens de progresso para a tela
  const script = (src, sri) => new Promise((ok, er) => { const s = document.createElement("script"); s.src = src; if (sri) { s.integrity = sri; s.crossOrigin = "anonymous"; } s.referrerPolicy = "no-referrer"; s.onload = ok; s.onerror = () => er(new Error("Não deu para carregar o leitor (" + src.split("/").pop() + ").")); document.head.appendChild(s); });

  /* ---------- leitura dos arquivos em linhas de texto: [[célula, célula, ...], ...] ---------- */
  async function csv(fl) {
    let tx = await fl.text(); if (tx.includes("�")) tx = new TextDecoder("windows-1252").decode(await fl.arrayBuffer());
    const l0 = tx.split(/\r?\n/).find(l => l.trim()) || "", sep = l0.includes("\t") ? "\t" : (l0.match(/;/g) || []).length >= (l0.match(/,/g) || []).length ? ";" : ",";
    return tx.split(/\r?\n/).filter(l => l.trim()).map(l => { const out = []; let cur = "", q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out.map(c => c.trim()); });
  }
  async function xlsx(fl) {
    if (!window.XLSX) { const b = window.BAL; await script(XLSX_URL, "sha512-r22gChDnGvBylk90+2e/ycr3RVrDi8DIOkIGNhJlKfuyQM4tIRAI062MaV8sfjQKYVGjOBaZBOA87z+IhZE9DA=="); void b; }
    const wb = XLSX.read(await fl.arrayBuffer()), L = [];
    for (const n of wb.SheetNames) L.push([n], ...XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, blankrows: false }));
    return L;
  }
  /* ---------- OCR (Tesseract.js, português): para PDF escaneado e fotos ---------- */
  let wk = null;
  async function ocrWorker() {
    if (wk) return wk;
    if (!window.Tesseract) await script(TESS_URL, TESS_SRI);
    aviso("Preparando o OCR (na 1ª vez baixa o modelo de português, cerca de 10 MB)…");
    wk = await Tesseract.createWorker("por", 1, { logger: m => { if (m.status === "recognizing text") aviso(`Lendo a imagem: ${Math.round(m.progress * 100)}%`); } });
    await wk.setParameters({ preserve_interword_spaces: "1", tessedit_pageseg_mode: "6" }); // 6 = bloco único: lê a linha inteira, do rótulo aos valores
    return wk;
  }
  // cada linha do OCR vira uma lista de palavras (o rótulo é refeito juntando as palavras antes do 1º número)
  async function ocr(img, pag) {
    const w = await ocrWorker(), { data } = await w.recognize(img, { rotateAuto: true }), L = [];
    for (const b of data.blocks || []) for (const pa of b.paragraphs || []) for (const ln of pa.lines || []) {
      const ws = (ln.words || []).filter(x => x.text.trim()); if (!ws.length) continue;
      L.push(ws.map(x => x.text.trim().replace(/[|]/g, "")));
    }
    if (!L.length && data.text) for (const t of data.text.split(/\n/)) if (t.trim()) L.push(t.trim().split(/\s+/));
    L.push(["— página " + pag + " (OCR, confiança " + Math.round(data.confidence || 0) + "%) —"]);
    return { L, conf: data.confidence || 0 };
  }
  async function imagem(fl) {
    // o arquivo vai direto ao OCR: um endereço blob: seria barrado pela Content-Security-Policy (connect-src)
    const r = await ocr(fl, 1); r.L.ocr = { paginas: 1, conf: r.conf }; return r.L;
  }
  async function pdf(fl) {
    if (!window.pdfjsLib) await script(PDF_URL, PDF_SRI);
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
      try { const r = await fetch(WRK_URL, { integrity: WRK_SRI, referrerPolicy: "no-referrer" }); pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([await r.text()], { type: "text/javascript" })); }
      catch (e) { pdfjsLib.GlobalWorkerOptions.workerSrc = WRK_URL; }
    }
    const doc = await pdfjsLib.getDocument({ data: new Uint8Array(await fl.arrayBuffer()), isEvalSupported: false }).promise, L = [];
    for (let p = 1; p <= Math.min(doc.numPages, 60); p++) {
      const it = (await (await doc.getPage(p)).getTextContent()).items.filter(i => i.str.trim());
      const linhas = []; // agrupa por altura (y) com tolerância e ordena por x
      for (const i of it) { const y = i.transform[5], x = i.transform[4]; let ln = linhas.find(l => Math.abs(l.y - y) < 3); if (!ln) linhas.push(ln = { y, itens: [] }); ln.itens.push({ x, s: i.str.trim(), w: i.width || 0 }); }
      linhas.sort((a, b) => b.y - a.y);
      for (const ln of linhas) { ln.itens.sort((a, b) => a.x - b.x); const cel = []; let ult = null;
        for (const i of ln.itens) { if (ult && i.x - (ult.x + ult.w) < 4 && !/^[\d.,()-]+$/.test(i.s)) cel[cel.length - 1] += " " + i.s; else cel.push(i.s); ult = i; }
        L.push(cel); }
      L.push(["— página " + p + " —"]);
    }
    if (L.filter(l => l.length > 1).length >= 5) return L;
    // sem texto: PDF escaneado → renderiza cada página e passa o OCR
    const O = [], n = Math.min(doc.numPages, 12); let conf = 0;
    for (let p = 1; p <= n; p++) {
      aviso(`PDF escaneado: OCR da página ${p} de ${n}…`);
      const pg = await doc.getPage(p), vp = pg.getViewport({ scale: 2.5 }), cv = document.createElement("canvas");
      cv.width = vp.width; cv.height = vp.height; const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); await pg.render({ canvasContext: cx, viewport: vp, intent: "print" }).promise; // print: não depende de requestAnimationFrame (aba em segundo plano)
      const r = await ocr(cv, p); O.push(...r.L); conf += r.conf;
    }
    O.ocr = { paginas: n, conf: conf / n };
    return O;
  }
  async function ler(fl, cb) { if (cb) aviso = cb; return /\.pdf$/i.test(fl.name) ? pdf(fl) : /\.(png|jpe?g|webp|bmp|gif)$/i.test(fl.name) || /^image\//.test(fl.type) ? imagem(fl) : /\.(csv|txt)$/i.test(fl.name) ? csv(fl) : xlsx(fl); }

  /* ---------- reconhecimento das linhas ---------- */
  const norm = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9()/ ]+/g, " ").replace(/\s+/g, " ").trim();
  function numero(t) {
    let s = String(t).trim(); if (!s || /[a-z]{2,}/i.test(s.replace(/R\$/i, ""))) return null;
    const neg = /^\(.*\)$/.test(s) || /^-/.test(s) || /-$/.test(s); s = s.replace(/[R$\s()\-]/g, "");
    if (!/^\d[\d.,]*$/.test(s)) return null;
    if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); // 1.234,56
    else if (/\.\d{1,2}$/.test(s) && /,/.test(s)) s = s.replace(/,/g, ""); // 1,234.56
    else s = s.replace(/[.,]/g, ""); // 1.234 ou 1,234 (milhares)
    const v = parseFloat(s); return isNaN(v) ? null : neg ? -v : v;
  }
  // separa rótulo e valores; descarta a coluna de nota explicativa (inteiro pequeno sem separador)
  function linha(cel) {
    const txt = [], vals = [];
    for (const c of cel) { const v = numero(c); if (v == null) { if (!vals.length) txt.push(c); } else vals.push({ v, raw: String(c) }); }
    // nota explicativa: inteiro de 1 ou 2 dígitos na 1ª coluna numérica, seguido de pelo menos 2 valores (ano atual e anterior)
    // ou seguido de valor com separador de milhar
    const nota = vals.length > 1 && /^\d{1,2}$/.test(vals[0].raw.trim()) && (vals.length >= 3 || vals.slice(1).some(x => Math.abs(x.v) >= 1000));
    const limpos = nota ? vals.slice(1) : vals;
    return { rot: txt.join(" ").trim(), n: norm(txt.join(" ")), vals: limpos.map(x => x.v) };
  }
  const CAMPOS = [ // id do campo, nome, regras (testadas na ordem), exclusões
    ["cr", "Receita líquida", [/^(total da )?receita (operacional )?liquida/, /^receita liquida de (vendas|servicos)/, /^vendas liquidas/, /^receitas? liquidas?$/], /(financeira|deducao)/],
    ["ce", "EBITDA", [/\bebitda\b/, /\blajida\b/], null],
    ["_ebit", "Resultado operacional (EBIT)", [/^(lucro|resultado|prejuizo)( \(prejuizo\))? operacional/, /resultado antes do resultado financeiro/, /^(lucro|resultado) antes (das receitas|do resultado) financeir/, /\bebit\b/, /\blajir\b/], /antes do imposto|ebitda/],
    ["_da", "Depreciação e amortização", [/^depreciac(ao|oes)( e amortizac(ao|oes))?$/, /^depreciacao e amortizacao/, /^depreciacoes? (e )?amortizacoes?/], /acumulad/],
    ["cl", "Lucro líquido", [/^(lucro|prejuizo|resultado)( \(prejuizo\))? liquido/, /^lucro \(prejuizo\) do (exercicio|periodo)/, /^(lucro|resultado) do (exercicio|periodo)/], /por acao|atribuivel|antes/],
    ["cpl", "Patrimônio líquido", [/^(total do )?patrimonio liquido$/, /^patrimonio liquido total/, /^total do patrimonio liquido/, /^patrimonio liquido\b/], /passivo|atribuido|acionistas nao|controladores e nao/],
    ["cac", "Ativo circulante", [/^(total do )?ativo circulante$/, /^ativo circulante\b/], /nao circulante/],
    ["cpc", "Passivo circulante", [/^(total do )?passivo circulante$/, /^passivo circulante\b/], /nao circulante/],
    ["cat", "Ativo total", [/^(total do ativo|ativo total|total ativo|ativo)$/], null],
    ["cx", "Caixa e equivalentes", [/^caixa e equivalentes( de caixa)?$/, /^caixa e equivalentes/, /^disponibilidades?$/, /^disponivel$/, /^caixa e bancos/], /variacao|aumento|reducao|liquido (gerado|aplicado)|inicio|fim do/],
    ["_anc", "Ativo não circulante", [/^(total do )?ativo nao circulante$/, /^ativo nao circulante\b/, /^(total do )?realizavel a longo prazo e permanente/], null],
    ["_pnc", "Passivo não circulante", [/^(total do )?passivo nao circulante$/, /^passivo nao circulante\b/, /^exigivel a longo prazo/], null],
    ["_ptot", "Total do passivo e PL", [/^total do passivo e (do )?patrimonio liquido/, /^passivo e patrimonio liquido$/, /^total (geral )?do passivo$/, /^passivo total$/], null],
    ["_rb", "Receita bruta", [/^receita (operacional )?bruta/, /^receita bruta de vendas/, /^faturamento bruto/], null],
    ["_cpv", "Custo das vendas", [/^custos? d(os|as) (produtos|servicos|bens|mercadorias|vendas)/, /^(cpv|cmv|csp)\b/], /despesa/],
    ["_lb", "Lucro bruto", [/^(lucro|resultado|prejuizo)( \(prejuizo\))? bruto/], null],
    ["_desf", "Despesas financeiras", [/^despesas? financeiras?/], /liquid/],
    ["_cli", "Clientes", [/^(contas a receber( de clientes)?|clientes|duplicatas a receber)\b/], /longo prazo|partes relacionadas|nao circulante/],
    ["_est", "Estoques", [/^estoques?\b/], /provisao|perda|variacao|aumento|reducao/],
    ["_forn", "Fornecedores", [/^fornecedores\b/], /adiantamento|aumento|reducao|variacao/],
    ["_imob", "Imobilizado", [/^imobilizado( liquido)?$/, /^imobilizado\b/], /aquisi|adic|baixa|venda|alienac/],
    ["_fco", "Caixa das atividades operacionais", [/(caixa )?(liquido )?(gerado|proveniente|aplicado|consumido|utilizado|gerados)( pelas| nas| das)? atividades operacionais/, /^(fluxo de caixa|total|caixa liquido) (liquido )?das atividades operacionais/], null],
    ["_capex", "Investimento em imobilizado", [/^(aquisicao|aquisicoes|compra|compras) de (ativo )?imobilizado/, /^adicoes ao imobilizado/, /^investimentos? em imobilizado/], null],
    ["_div", "Empréstimos, financiamentos e debêntures", [/^emprestimos( e financiamentos)?\b/, /^financiamentos?\b/, /^debentures\b/, /^emprestimos,? financiamentos e debentures/], /(captac|pagamento|amortizac|juros pagos|partes relacionadas|mutuo|a receber|concedid)/],
  ];
  function unidade(L) {
    const t = norm(L.slice(0, 400).map(r => r.join(" ")).join(" "));
    if (/(em|r\$) (milhoes|mm)\b|em milhoes de reais|valores em milhoes/.test(t)) return 1e6;
    if (/(em )?(milhares|r\$ mil\b|r 000|em mil reais)|valores em milhares|em r mil/.test(t)) return 1000;
    return 1;
  }
  function extrair(L, col = 0) {
    const ls = L.map(linha).filter(l => l.n && l.vals.length), achou = {};
    for (const [id, nome, regras, fora] of CAMPOS) {
      if (id === "_div") { // soma até duas linhas (circulante e não circulante)
        const hits = ls.filter(l => regras.some(r => r.test(l.n)) && !(fora && fora.test(l.n))).slice(0, 2);
        if (hits.length) achou[id] = { nome, v: hits.reduce((s, h) => s + (h.vals[col] ?? h.vals[0]), 0), rot: hits.map(h => h.rot).join(" + ") };
        continue;
      }
      let hit = null; for (const r of regras) { hit = ls.find(l => r.test(l.n) && !(fora && fora.test(l.n))); if (hit) break; }
      if (hit) achou[id] = { nome, v: hit.vals[col] ?? hit.vals[0], rot: hit.rot };
    }
    const u = unidade(L), out = {}, nota = [];
    const V = id => achou[id] ? achou[id].v * u : null;
    for (const id of ["cr", "cl", "cpl", "cac", "cpc", "cat", "cx"]) if (achou[id]) out[id] = { v: V(id), de: achou[id].rot };
    if (achou._div) out.cd = { v: Math.abs(V("_div")), de: achou._div.rot };
    if (achou.ce) out.ce = { v: V("ce"), de: achou.ce.rot };
    else if (achou._ebit) { const da = achou._da ? Math.abs(V("_da")) : 0; out.ce = { v: V("_ebit") + da, de: achou._ebit.rot + (achou._da ? " + " + achou._da.rot : "") };
      if (!achou._da) nota.push("EBITDA = resultado operacional (a depreciação não apareceu nas demonstrações; some-a se tiver a DFC ou as notas)."); }
    if (out.cpc && out.cpc.v < 0) out.cpc.v = -out.cpc.v; // passivo às vezes vem negativo
    if (out.cpl && out.cat && Math.abs(out.cpl.v) > Math.abs(out.cat.v)) nota.push("O PL ficou maior que o ativo total: confira a unidade e as linhas.");
    // conferência pelos totais (pega dígito trocado no OCR ou linha errada)
    const confs = [], A = x => x == null ? null : Math.abs(x), perto = (a, b) => Math.abs(a - b) <= Math.max(2 * u, Math.abs(b) * 0.001);
    const cat = A(V("cat")), cac = A(V("cac")), anc = A(V("_anc")), cpc = A(V("cpc")), pnc = A(V("_pnc")), cpl = V("cpl"), ptot = A(V("_ptot"));
    if (cat != null && cac != null && anc != null) confs.push(["Ativo circulante + não circulante = ativo total", perto(cac + anc, cat), cac + anc, cat]);
    if (cat != null && ptot != null) confs.push(["Ativo total = passivo total + PL", perto(ptot, cat), ptot, cat]);
    if (cat != null && cpc != null && pnc != null && cpl != null) confs.push(["Passivo circulante + não circulante + PL = ativo total", perto(cpc + pnc + cpl, cat), cpc + pnc + cpl, cat]);
    const ocrInfo = L.ocr || null;
    if (ocrInfo) nota.push(`Lido por OCR (${ocrInfo.paginas} página${ocrInfo.paginas > 1 ? "s" : ""}, confiança média ${Math.round(ocrInfo.conf)}%): confira cada número com o documento.`);
    if (confs.some(c => !c[1])) nota.push("Algum total não bate: veja a conferência e corrija o campo com dígito trocado.");
    const todos = {}; for (const id of Object.keys(achou)) todos[id.replace(/^_/, "")] = V(id);
    if (out.ce) todos.ebitda = out.ce.v; if (out.cd) todos.div = out.cd.v;
    return { campos: out, unidade: u, nota, linhas: ls.length, conferencia: confs, ocr: ocrInfo, todos };
  }
  /* ---------- dois anos lado a lado ---------- */
  function anos(L) {
    let rot = ["Ano atual", "Ano anterior"];
    for (const c of L.slice(0, 200)) { const v = c.map(numero).filter(x => x != null && x >= 1990 && x <= 2100 && Number.isInteger(x)); if (v.length >= 2 && v[0] !== v[1]) { rot = [String(v[0]), String(v[1])]; break; } }
    const at = extrair(L, 0), an = extrair(L, 1);
    const temAnt = Object.keys(an.todos).some(k => an.todos[k] != null && an.todos[k] !== at.todos[k]);
    return { rotulos: rot, atual: at, anterior: temAnt ? an : null };
  }

  /* ---------- análise de balanço: indicadores e apontamentos ---------- */
  const DIV = (a, b) => a == null || b == null || !isFinite(a) || !isFinite(b) || b === 0 ? null : a / b;
  function indicadores(t) {
    if (!t) return null;
    const g = k => t[k] == null ? null : t[k], ab = k => g(k) == null ? null : Math.abs(g(k));
    const rl = g("cr"), cpv = ab("cpv"), lb = g("lb") != null ? g("lb") : rl != null && cpv != null ? rl - cpv : null;
    const pt = g("cpc") != null && g("pnc") != null ? ab("cpc") + ab("pnc") : g("cat") != null && g("cpl") != null ? g("cat") - g("cpl") : null;
    const dl = g("div") != null ? g("div") - (g("cx") || 0) : null;
    const I = {
      lc: DIV(g("cac"), ab("cpc")), ls: g("cac") != null && g("est") != null ? DIV(g("cac") - ab("est"), ab("cpc")) : null, li: DIV(g("cx"), ab("cpc")),
      endiv: DIV(pt, g("cat")), plat: DIV(g("cpl"), g("cat")), compCP: pt ? DIV(ab("cpc"), pt) : null, imobPL: DIV(ab("imob"), g("cpl")),
      dle: g("ebitda") > 0 && dl != null ? dl / g("ebitda") : null, dl,
      mb: DIV(lb, rl), me: DIV(g("ebitda"), rl), ml: DIV(g("cl"), rl), roe: DIV(g("cl"), g("cpl")), roa: DIV(g("cl"), g("cat")), giro: DIV(rl, g("cat")),
      cob: g("desf") ? DIV(g("ebitda"), ab("desf")) : null,
      pmr: g("cli") != null && rl ? ab("cli") / rl * 360 : null, pme: g("est") != null && cpv ? ab("est") / cpv * 360 : null, pmp: g("forn") != null && cpv ? ab("forn") / cpv * 360 : null,
      fco: g("fco"), qual: g("fco") != null && g("cl") ? g("fco") / g("cl") : null, capex: ab("capex"),
      rl, ebitda: g("ebitda"), ll: g("cl"), pl: g("cpl"), at: g("cat"), div: g("div")
    };
    I.ciclo = I.pmr != null && I.pme != null && I.pmp != null ? I.pmr + I.pme - I.pmp : null;
    return I;
  }
  const IND = [ // chave, nome, formato (x, %, d = dias, R$), maior é melhor?
    ["rl", "Receita líquida", "R$", true], ["ebitda", "EBITDA", "R$", true], ["ll", "Lucro líquido", "R$", true], ["pl", "Patrimônio líquido", "R$", true], ["div", "Dívida bancária", "R$", false],
    ["lc", "Liquidez corrente", "x", true], ["ls", "Liquidez seca", "x", true], ["li", "Liquidez imediata", "x", true],
    ["endiv", "Endividamento geral (passivo / ativo)", "%", false], ["plat", "PL / ativo total", "%", true], ["compCP", "Dívidas de curto prazo / total", "%", false], ["imobPL", "Imobilização do PL", "%", false],
    ["dle", "Dívida líquida / EBITDA", "x", false], ["cob", "Cobertura de juros (EBITDA / despesas financeiras)", "x", true],
    ["mb", "Margem bruta", "%", true], ["me", "Margem EBITDA", "%", true], ["ml", "Margem líquida", "%", true], ["roe", "ROE (lucro / PL)", "%", true], ["roa", "ROA (lucro / ativo)", "%", true], ["giro", "Giro do ativo", "x", true],
    ["pmr", "Prazo médio de recebimento", "d", false], ["pme", "Prazo médio de estoques", "d", false], ["pmp", "Prazo médio de pagamento", "d", true], ["ciclo", "Ciclo de caixa", "d", false],
    ["fco", "Caixa das atividades operacionais", "R$", true], ["qual", "Qualidade do lucro (caixa operacional / lucro)", "x", true], ["capex", "Investimento em imobilizado", "R$", null]];
  function analise(D) {
    const A = indicadores(D.atual.todos), B = D.anterior ? indicadores(D.anterior.todos) : null, P = [];
    const ap = (nivel, tema, texto) => P.push({ nivel, tema, texto });
    const f1 = v => v == null ? "—" : v.toFixed(2).replace(".", ","), pc = v => v == null ? "—" : (v * 100).toFixed(1).replace(".", ",") + "%";
    const varp = k => B && A[k] != null && B[k] ? (A[k] - B[k]) / Math.abs(B[k]) : null;
    // liquidez
    if (A.lc != null) { if (A.lc < 1) ap("alto", "Liquidez", `Liquidez corrente de ${f1(A.lc)}: o ativo circulante não cobre o passivo de curto prazo.`);
      else if (A.lc < 1.2) ap("medio", "Liquidez", `Liquidez corrente de ${f1(A.lc)}: folga pequena para pagar o curto prazo.`);
      else if (A.lc >= 1.5) ap("forte", "Liquidez", `Liquidez corrente confortável (${f1(A.lc)}).`); }
    // endividamento
    if (A.pl != null && A.pl <= 0) ap("alto", "Patrimônio", "Patrimônio líquido negativo (passivo a descoberto).");
    if (A.dle != null) { if (A.dle > 3.5) ap("alto", "Endividamento", `Dívida líquida de ${f1(A.dle)}x o EBITDA: acima de 3,5x, nível de covenant comum.`);
      else if (A.dle > 2.5) ap("medio", "Endividamento", `Dívida líquida de ${f1(A.dle)}x o EBITDA: atenção acima de 2,5x.`);
      else if (A.dle < 1.5) ap("forte", "Endividamento", `Dívida líquida baixa (${f1(A.dle)}x o EBITDA).`); }
    else if (A.ebitda != null && A.ebitda <= 0) ap("alto", "Geração de caixa", "EBITDA negativo ou zero: a operação não gera caixa para pagar dívidas.");
    if (A.cob != null) { if (A.cob < 1.5) ap("alto", "Juros", `EBITDA cobre só ${f1(A.cob)}x as despesas financeiras.`); else if (A.cob < 3) ap("medio", "Juros", `Cobertura de juros de ${f1(A.cob)}x: abaixo de 3x.`); }
    if (A.compCP != null && A.compCP > 0.7 && A.lc != null && A.lc < 1.3) ap("medio", "Perfil da dívida", `${pc(A.compCP)} das obrigações vencem no curto prazo.`);
    // resultado
    if (A.ll != null && A.ll < 0) ap("alto", "Resultado", "Prejuízo no último exercício.");
    const vr = varp("rl"); if (vr != null) { if (vr < -0.25) ap("alto", "Receita", `Receita caiu ${pc(-vr)} no ano.`); else if (vr < -0.10) ap("medio", "Receita", `Receita caiu ${pc(-vr)} no ano.`); else if (vr > 0.08) ap("forte", "Receita", `Receita cresceu ${pc(vr)} no ano.`); }
    if (B && A.ml != null && B.ml != null && A.ml - B.ml < -0.03) ap("medio", "Margem", `Margem líquida caiu de ${pc(B.ml)} para ${pc(A.ml)}.`);
    if (B && A.me != null && B.me != null && A.me - B.me < -0.03) ap("medio", "Margem", `Margem EBITDA caiu de ${pc(B.me)} para ${pc(A.me)}.`);
    const vpl = varp("pl"); if (vpl != null && vpl < -0.10 && A.pl > 0) ap("medio", "Patrimônio", `Patrimônio líquido caiu ${pc(-vpl)} no ano.`);
    const vd = varp("div"), ve = varp("ebitda"); if (vd != null && vd > 0.15 && (ve == null || vd - ve > 0.20)) ap("medio", "Endividamento", `Dívida cresceu ${pc(vd)}, mais que o EBITDA (${ve == null ? "—" : pc(ve)}).`);
    // prazos
    if (B && A.pmr != null && B.pmr != null && A.pmr - B.pmr > 15) ap("medio", "Prazos", `Prazo de recebimento esticou de ${Math.round(B.pmr)} para ${Math.round(A.pmr)} dias.`);
    if (A.ciclo != null && A.ciclo > 90) ap("medio", "Capital de giro", `Ciclo de caixa de ${Math.round(A.ciclo)} dias: alta necessidade de capital de giro.`);
    if (B && A.pmp != null && B.pmp != null && A.pmp - B.pmp > 20) ap("medio", "Prazos", `Prazo de pagamento a fornecedores subiu de ${Math.round(B.pmp)} para ${Math.round(A.pmp)} dias: pode indicar aperto de caixa.`);
    // caixa
    if (A.fco != null) { if (A.fco < 0) ap("alto", "Caixa", "Caixa das atividades operacionais negativo: a operação consumiu caixa.");
      else if (A.qual != null && A.ll > 0 && A.qual < 0.5) ap("medio", "Qualidade do lucro", `Só ${pc(A.qual)} do lucro virou caixa operacional.`);
      else if (A.qual != null && A.qual >= 1) ap("forte", "Qualidade do lucro", "O caixa operacional supera o lucro: lucro de boa qualidade."); }
    else ap("baixo", "Caixa", "DFC não encontrada: não foi possível medir a conversão do lucro em caixa.");
    const ord = { alto: 0, medio: 1, baixo: 2, forte: 3 }; P.sort((x, y) => ord[x.nivel] - ord[y.nivel]);
    return { A, B, rotulos: D.rotulos, apontamentos: P, IND };
  }

  /* ---------- relatório de bureau (Serasa, Boa Vista, Quod...) ---------- */
  const BUR = [ // ordem importa: mais específico primeiro
    ["falencia", "Falência ou recuperação judicial", /falencia|recuperacao (judicial|extrajudicial)|concordata/],
    ["ccf", "Cheques sem fundo", /cheques? sem fundos?|\bccf\b/],
    ["refin", "Pendências bancárias (REFIN)", /\brefin\b|pendencias? bancarias?/],
    ["pefin", "Pendências financeiras e comerciais (PEFIN)", /\bpefin\b|pendencias? (financeiras|comerciais)/],
    ["protesto", "Protestos", /protestos?/],
    ["acao", "Ações judiciais", /\bacoes? judicia(is|l)|\bacao judicial|\bacoes civeis|\bexecuc(ao|oes)/],
    ["vencida", "Dívidas vencidas", /dividas? vencidas?/]];
  function bureau(L) {
    const linhas = L.map(c => ({ c, t: c.join(" "), n: norm(c.join(" ")) })), out = { score: null, pinad: null, itens: [], total: 0, qtd: 0 };
    const txt = linhas.map(l => l.n).join(" \n ");
    let m = txt.match(/score[^0-9\n]{0,40}(\d{1,4})\b/) || txt.match(/pontuacao[^0-9\n]{0,30}(\d{1,4})\b/);
    if (m && +m[1] <= 1000) out.score = +m[1];
    const orig = linhas.map(l => l.t).join(" \n ");
    m = orig.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().match(/probabilidade de (inadimplencia|calote|nao pagamento)[^%\n]{0,60}?(\d{1,2}(?:[.,]\d+)?)\s?%/);
    if (m) out.pinad = parseFloat(m[2].replace(",", ".")) / 100;
    for (const [id, nome, re] of BUR) {
      const l = linhas.find(x => re.test(x.n) && !out.itens.some(i => i.linha === x)); if (!l) continue;
      const nada = /nada consta|nao (constam|ha|existem)|sem (registros?|ocorrencias?)|nenhum/.test(l.n);
      const v = l.c.map(c => ({ v: numero(c), r: String(c) })).filter(x => x.v != null);
      const qtd = nada ? 0 : (v.find(x => /^\d{1,4}$/.test(x.r.trim())) || {}).v || 0;
      const val = nada ? 0 : Math.max(0, ...v.filter(x => /,\d{2}$|r\$/i.test(x.r) || x.v >= 1000).map(x => Math.abs(x.v)));
      out.itens.push({ id, nome, qtd, valor: val, linha: l }); out.total += val; out.qtd += qtd;
    }
    out.itens.forEach(i => delete i.linha);
    out.achou = out.score != null || out.itens.length > 0;
    return out;
  }
  // traduz o bureau para o campo "Restrições" da análise de crédito (régua indicativa)
  function restricoes(b, receita) {
    if (!b || !b.achou) return null;
    const grave = b.itens.some(i => (i.id === "falencia" || i.id === "ccf") && (i.qtd > 0 || i.valor > 0));
    if (grave || b.total > Math.max(50000, (receita || 0) * 0.02)) return "relevantes";
    return b.total > 0 || b.qtd > 0 ? "poucas" : "nao";
  }

  /* ---------- notas explicativas e parecer do auditor ---------- */
  const TEMAS = [
    ["Continuidade operacional", "alto", /continuidade operacional|incerteza (relevante|significativa)|going concern/],
    ["Opinião do auditor", "alto", /opiniao (adversa|com ressalvas?)|abstencao de opiniao|base para (opiniao|abstencao)|nao expressamos (uma )?opiniao/],
    ["Recuperação judicial", "alto", /recuperacao (judicial|extrajudicial)|pedido de falencia/],
    ["Covenants", "medio", /covenants?|clausulas? restritivas?|vencimento antecipado|indices financeiros (exigidos|requeridos|minimos)/],
    ["Ênfase do auditor", "medio", /paragrafo de enfase|\benfase\b/],
    ["Contingências", "medio", /passivos? contingentes?|perdas? (possive(l|is)|provave(l|is))|contingencias (trabalhistas|tributarias|civeis)|processos? (trabalhistas|tributarios|civeis|judiciais)/],
    ["Garantias prestadas", "medio", /\bava(l|is)\b|fiancas? (prestadas|concedidas)|garantias (prestadas|concedidas|oferecidas)|alienacao fiduciaria|hipoteca|penhor/],
    ["Parcelamentos fiscais", "medio", /parcelamentos?( de tributos| fiscais| especiais)?|\brefis\b|\bpert\b|transacao tributaria/],
    ["Partes relacionadas", "baixo", /partes relacionadas|mutuos? com (socios|controladores|coligadas|controladas)/],
    ["Concentração de clientes", "medio", /concentracao de (clientes|receitas?|vendas)|principais clientes|um unico cliente|maior cliente/],
    ["Eventos subsequentes", "medio", /eventos? subsequentes?/],
    ["Reapresentação ou erro", "medio", /reapresenta(cao|das|dos)|retificacao|erro de periodos? anteriores?|correcao de erro/]];
  function notas(L) {
    const pags = []; let pg = 1, buf = [];
    for (const c of L) { const t = c.join(" ").trim(), m = t.match(/^— página (\d+)/); if (m) { pags.push([pg, buf.join(" ")]); buf = []; pg = +m[1] + 1; continue; }
      const palavras = (t.match(/[A-Za-zÀ-ÿ]{2,}/g) || []).length; if (palavras >= 4) buf.push(t); }
    if (buf.length) pags.push([pg, buf.join(" ")]);
    const achados = [];
    for (const [p, texto] of pags) {
      const frases = texto.replace(/\s+/g, " ").split(/(?<=[.;:])\s+(?=[A-ZÀ-Ý0-9(])/);
      for (const f of frases) {
        if (f.length < 40 || (f.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).length < 7) continue;
        const n = norm(f);
        for (const [tema, nivel0, re] of TEMAS) {
          if (!re.test(n)) continue;
          let nivel = nivel0;
          if (/nao (houve|ocorreram|ha|existem|identificamos|foram identificad)|inexistem|nenhum(a)? (evento|processo|garantia)/.test(n)) nivel = "baixo";
          else if (tema === "Covenants" && /descumpri|nao atendid|nao cumprid|quebra|waiver|anuencia|reclassifica/.test(n)) nivel = "alto";
          else if (tema === "Covenants" && /(^| )(cumpriu|cumpriram|cumprimos|atendeu|atenderam)\b|foram (atendidos|cumpridos)|em conformidade/.test(n)) nivel = "baixo";
          else if (tema === "Garantias prestadas" && /garantid(o|a|os|as) por|em garantia (de|dos|das) (seus|suas|emprestimos|financiamentos)/.test(n) && !/\bava(l|is)\b|em favor de (terceiros|controlad|coligad|partes|socios)/.test(n)) nivel = "baixo"; // garantia da própria dívida
          else if (tema === "Contingências" && /provave(l|is)/.test(n) && !/possive/.test(n)) nivel = "baixo"; // provável já está provisionado
          if (achados.filter(a => a.tema === tema).length >= 2) continue;
          achados.push({ tema, nivel, trecho: f.length > 320 ? f.slice(0, 317) + "…" : f, pagina: p });
        }
      }
    }
    const ord = { alto: 0, medio: 1, baixo: 2 }; achados.sort((a, b) => ord[a.nivel] - ord[b.nivel]);
    return achados;
  }

  window.DEM = { ler, extrair, anos, analise, indicadores, bureau, restricoes, notas, IND, _numero: numero, _linha: linha, CAMPOS };
})();
