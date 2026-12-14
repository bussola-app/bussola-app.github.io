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
    const url = URL.createObjectURL(fl);
    try { const r = await ocr(url, 1); r.L.ocr = { paginas: 1, conf: r.conf }; return r.L; } finally { URL.revokeObjectURL(url); }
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
    return { campos: out, unidade: u, nota, linhas: ls.length, conferencia: confs, ocr: ocrInfo };
  }
  window.DEM = { ler, extrair, _numero: numero, _linha: linha, CAMPOS };
})();
