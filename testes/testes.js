/* Testes do Bússola: rodam no navegador (testes/index.html) e no GitHub Actions (Chrome sem tela).
   Valores esperados conferidos com os scripts das skills: cfo-br (cfo.py), custos-br (custos.py),
   folha-br (folha.py, tabelas de 2026) e com o cálculo manual do balancete de exemplo. */
(async function () {
  "use strict";
  const tb = document.getElementById("tb"), res = document.getElementById("res"), fr = document.getElementById("app");
  const L = [], erros = [];
  const W = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  function ok(grupo, nome, cond, det = "") { L.push([grupo, nome, !!cond, det]); tb.insertAdjacentHTML("beforeend", `<tr><td>${esc(grupo)}</td><td>${esc(nome)}</td><td class="${cond ? "ok" : "f"}">${cond ? "ok" : "FALHOU"}</td><td><small>${esc(det)}</small></td></tr>`); }
  const igual = (g, n, v, e, tol = 0.005) => ok(g, n, typeof v === "number" ? Math.abs(v - e) <= tol : v === e, `obtido ${v} · esperado ${e}`);
  const contem = (g, n, txt, trecho) => ok(g, n, String(txt).includes(trecho), `procurado "${trecho}"`);
  async function teste(g, n, f) { try { await f(); } catch (e) { ok(g, n, false, "erro: " + (e && e.message || e)); } }

  // espera o app carregar no quadro (até 60 s)
  for (let i = 0; i < 600; i++) { try { const w = fr.contentWindow; if (w.location.pathname.endsWith("index.html") && w.AGENDA && w.document.getElementById("view")?.textContent.trim()) break; } catch (e) {} await W(100); }
  const A = fr.contentWindow, D = A.document;
  A.addEventListener("error", e => erros.push(e.message));
  A.addEventListener("unhandledrejection", e => erros.push("promessa: " + (e.reason && e.reason.message || e.reason) + " em " + String(e.reason && e.reason.stack || "").split("\n").slice(1, 3).join(" ").trim()));
  await W(500);
  const tw = () => D.getElementById("tw");
  const campo = (id, v) => { const e = tw().querySelector("#" + id); if (e.type === "checkbox") e.checked = v; else e.value = v; e.dispatchEvent(new A.Event("input", { bubbles: true })); e.dispatchEvent(new A.Event("change", { bubbles: true })); };
  async function ferramenta(t) { if (A.location.hash !== "#ferramentas") { A.location.hash = "ferramentas"; await W(400); } D.querySelector(`[data-t="${t}"]`).click(); await W(300); return tw(); }

  /* ---------- módulos carregados ---------- */
  for (const m of ["Rel", "BAL", "CALC", "AGENDA"]) ok("Módulos", m + " carregado", !!A[m]);

  /* ---------- folha (folha-br, tabelas de 2026) ---------- */
  await teste("Folha", "INSS e IRRF", () => {
    const { inss, irrf } = A.CALC._t;
    igual("Folha", "INSS de R$ 8.000", inss(8000), 921.51);
    igual("Folha", "IRRF de R$ 8.000, 1 dependente", irrf(8000, 921.51, 1)[0], 985.72);
    igual("Folha", "INSS no teto (R$ 20.000)", inss(20000), inss(8475.55));
    igual("Folha", "IRRF isento até R$ 5.000 (Lei 15.270/2025)", irrf(5000, inss(5000), 0)[0], 0);
  });
  await teste("Folha", "Tela de salário e custo", async () => {
    const t = await ferramenta("folha");
    contem("Folha", "Líquido de R$ 8.000", t.textContent, "R$ 6.092,77");
    contem("Folha", "Custo mensal (benefícios R$ 1.200)", t.textContent, "R$ 14.176,44");
  });

  /* ---------- cfo-br ---------- */
  await teste("CFO", "Empréstimo pelo CET", async () => {
    const t = await ferramenta("emprestimo"); await W(300);
    const linha = [...t.querySelectorAll("#eo tr")].map(r => r.textContent).find(x => x.includes("Banco A")) || "";
    contem("CFO", "Banco A: IOF", linha, "R$ 33.253,27"); contem("CFO", "Banco A: CET 1,77% a.m.", linha, "1,77%"); contem("CFO", "Banco A: CET 23,50% a.a.", linha, "23,50%");
  });
  await teste("CFO", "VPL e TIR", async () => {
    const t = await ferramenta("investimento");
    contem("CFO", "VPL", t.textContent, "-78.643,57"); contem("CFO", "TIR", t.textContent, "13,44%"); contem("CFO", "Payback simples", t.textContent, "3,62 períodos");
  });

  /* ---------- custos-br ---------- */
  await teste("Custos", "Preço pelo markup", async () => {
    const t = await ferramenta("preco");
    contem("Custos", "Preço com ICMS 18%, PIS/COFINS sem ICMS, despesas e margem", t.textContent, "R$ 210,90");
    contem("Custos", "Multiplicador", t.textContent, "2,1090");
  });

  /* ---------- rescisão ---------- */
  await teste("Rescisão", "Dispensa sem justa causa com projeção do aviso", async () => {
    await ferramenta("rescisao");
    campo("rt", "sjc"); campo("rs", 5000); campo("ra", "2022-03-15"); campo("rd", "2026-08-20"); campo("rv", "ind"); campo("rf", 0); campo("rg", ""); campo("r13", 0);
    const x = tw().querySelector("#ro").textContent;
    contem("Rescisão", "Aviso de 42 dias", x, "42 dias"); contem("Rescisão", "13º 9/12 com projeção", x, "9/12 avos");
    contem("Rescisão", "Férias 7/12 com projeção", x, "7/12 avos"); contem("Rescisão", "Total bruto", x, "R$ 17.972,22"); contem("Rescisão", "Líquido", x, "R$ 17.345,02");
    campo("rt", "ped"); const y = tw().querySelector("#ro").textContent;
    contem("Rescisão", "Pedido: desconta aviso não cumprido", y, "Aviso prévio não cumprido"); contem("Rescisão", "Pedido: sem multa do FGTS", y, "não devida");
  });

  /* ---------- balancete ---------- */
  await teste("Balancete", "Exemplo (DRE e balanço)", () => {
    const B = A.BAL, m = B._montar(B._interpretar(B._exemplo), {}, 12), R = m.R;
    igual("Balancete", "Receita líquida", R.RL, 23600000); igual("Balancete", "EBITDA", R.EBITDA, 3920000); igual("Balancete", "Lucro líquido", R.LL, 1707000);
    igual("Balancete", "Ativo total", R.AT, 18255000); igual("Balancete", "Balancete fecha (diferença zero)", Math.round(R.dif), 0);
    igual("Balancete", "Liquidez corrente", Math.round(m.I.lc * 100) / 100, 1.89);
  });
  await teste("Balancete", "Formato D/C com códigos sem ponto", () => {
    const rows = [["Conta", "Nome da conta", "Saldo atual", "D/C"], ["11101", "Banco", "200,00", "D"], ["11201", "Clientes", "500,00", "D"], ["12301", "Imobilizado", "400,00", "D"], ["12302", "Depreciação acumulada", "100,00", "C"],
      ["21101", "Fornecedores", "250,00", "C"], ["21201", "Empréstimos bancários", "150,00", "C"], ["23101", "Capital social", "500,00", "C"], ["31101", "Receita de vendas", "900,00", "C"],
      ["31201", "ICMS sobre vendas", "100,00", "D"], ["32101", "Custo das mercadorias vendidas", "500,00", "D"], ["33101", "Despesas administrativas", "200,00", "D"]];
    const m = A.BAL._montar(A.BAL._interpretar(rows), {}, 12);
    igual("Balancete", "Lê saldos D/C", m.modo, "D/C"); igual("Balancete", "Receita líquida (D/C)", m.R.RL, 800); igual("Balancete", "Lucro líquido (D/C)", m.R.LL, 100); igual("Balancete", "Fecha (D/C)", Math.round(m.R.dif), 0);
  });
  await teste("Balancete", "Tela com o exemplo", async () => {
    const t = await ferramenta("balancete"); t.querySelector("#bex").click(); await W(300);
    contem("Balancete", "Mostra o balancete fechado", t.textContent, "Balancete fechado");
  });

  /* ---------- análise de crédito ---------- */
  await teste("Crédito", "Rating, limite e travas", async () => {
    await ferramenta("credito"); await W(200);
    const big = () => tw().querySelector("#co .big").textContent, lim = () => { const m = big().match(/R\$ ([\d.]+),(\d\d)/); return m ? +m[1].replace(/\./g, "") + m[2] / 100 : NaN; };
    const r0 = big(), l0 = lim();
    ok("Crédito", "Cliente do exemplo recebe rating A ou B", /Rating [AB]/.test(r0), r0);
    ok("Crédito", "Limite não passa do solicitado", l0 <= 600000 && l0 > 0, r0);
    campo("cre", "relevantes"); const r1 = big(), l1 = lim();
    ok("Crédito", "Restrições relevantes travam em D ou E", /Rating [DE]/.test(r1), r1);
    campo("cg", "fianca"); campo("cgv", 300000); const l2 = lim();
    ok("Crédito", "Fiança bancária aumenta o limite", l2 > l1, `${l1} → ${l2}`);
    campo("cre", "nao"); campo("cg", "nenhuma"); campo("cgv", 0); campo("cv", 50000); const l3 = lim();
    igual("Crédito", "Limite pela necessidade: R$ 50 mil x (60 + 7 dias de folga)/30", l3, 111666.67, 0.01);
  });
  await teste("Crédito", "Política editável", async () => {
    const antes = A.localStorage.getItem("credito.politica"); A.localStorage.removeItem("credito.politica");
    await ferramenta("credito"); await W(200);
    const nota = () => +(tw().querySelector("#co .sub").textContent.match(/nota (\d+)/) || [])[1];
    const n0 = nota(); campo("pw4", 0); const n1 = nota();
    ok("Crédito", "Sem peso para colateral, a nota sobe (cliente sem garantia)", n1 > n0, `${n0} → ${n1}`);
    campo("rn1", 95); campo("rn0", 99); const r = tw().querySelector("#co .big").textContent;
    ok("Crédito", "Faixas mais duras rebaixam o rating", /Rating [CDE]/.test(r), r);
    campo("pfo", 0); campo("cv", 100000); campo("cs", 9e6); campo("rl2", 100); campo("rm2", 12);
    contem("Crédito", "Folga zero: necessidade = compras x prazo/30", tw().querySelector("#co").textContent, "R$ 200.000,00");
    tw().querySelector("#psv").click(); const salvo = JSON.parse(A.localStorage.getItem("credito.politica") || "null");
    ok("Crédito", "Salva a política", salvo && salvo.pesos[4] === 0 && salvo.folga === 0);
    await ferramenta("investimento"); await ferramenta("credito");
    igual("Crédito", "Política salva volta ao reabrir", +tw().querySelector("#pw4").value, 0);
    tw().querySelector("#prs").click(); await W(100);
    igual("Crédito", "Voltar ao padrão", +tw().querySelector("#pw4").value, 15);
    if (antes === null) A.localStorage.removeItem("credito.politica"); else A.localStorage.setItem("credito.politica", antes);
  });
  await teste("Demonstrações", "Ler balanço e DRE (Excel e PDF)", async () => {
    const arq = async n => new A.File([await (await fetch("arquivos/" + n)).blob()], n);
    const X = A.DEM.extrair(await A.DEM.ler(await arq("demonstracoes-exemplo.xlsx")), 0).campos;
    igual("Demonstrações", "Excel: receita líquida", X.cr && X.cr.v, 12000000); igual("Demonstrações", "Excel: patrimônio líquido", X.cpl && X.cpl.v, 4000000);
    igual("Demonstrações", "Excel: dívida (circulante + não circulante)", X.cd && X.cd.v, 2000000); igual("Demonstrações", "Excel: ativo total", X.cat && X.cat.v, 9000000);
    const X2 = A.DEM.extrair(await A.DEM.ler(await arq("demonstracoes-exemplo.xlsx")), 1).campos;
    igual("Demonstrações", "Excel, 2ª coluna: receita de 2024", X2.cr && X2.cr.v, 10000000);
    const Pd = A.DEM.extrair(await A.DEM.ler(await arq("demonstracoes-exemplo.pdf")), 0), C = Pd.campos;
    igual("Demonstrações", "PDF: unidade em milhares detectada", Pd.unidade, 1000);
    igual("Demonstrações", "PDF: receita líquida", C.cr && C.cr.v, 30000000); igual("Demonstrações", "PDF: EBITDA = EBIT + depreciação (coluna de nota ignorada)", C.ce && C.ce.v, 4750000);
    igual("Demonstrações", "PDF: lucro líquido", C.cl && C.cl.v, 2150000); igual("Demonstrações", "PDF: PL (sem confundir com passivo + PL)", C.cpl && C.cpl.v, 10700000);
    igual("Demonstrações", "PDF: passivo circulante", C.cpc && C.cpc.v, 6100000); igual("Demonstrações", "PDF: caixa", C.cx && C.cx.v, 1200000);
    igual("Demonstrações", "PDF: dívida bancária", C.cd && C.cd.v, 5200000);
    // pela tela: anexar o PDF na análise de crédito
    await ferramenta("credito"); const inp = tw().querySelector("#cdf"), dt = new A.DataTransfer(); dt.items.add(await arq("demonstracoes-exemplo.pdf")); inp.files = dt.files;
    inp.dispatchEvent(new A.Event("change", { bubbles: true }));
    for (let i = 0; i < 50 && !/lidas/.test(tw().querySelector("#cdm").textContent); i++) await W(100);
    igual("Demonstrações", "Tela: anexo preenche a receita", +tw().querySelector("#cr").value, 30000000);
    contem("Demonstrações", "Tela: mostra a linha usada", tw().querySelector("#cdr").textContent, "Total do patrimônio líquido");
  });
  await teste("Demonstrações", "Conferência pelos totais", async () => {
    const base = [["Total do ativo circulante", "500"], ["Total do ativo não circulante", "400"], ["Total do ativo", "900"], ["Total do passivo circulante", "300"],
      ["Total do passivo não circulante", "200"], ["Total do patrimônio líquido", "400"], ["Total do passivo e patrimônio líquido", "900"]];
    const c1 = A.DEM.extrair(base, 0).conferencia;
    ok("Demonstrações", "Totais certos: as 3 conferências batem", c1.length === 3 && c1.every(c => c[1]), JSON.stringify(c1));
    const troca = base.map(r => r[0] === "Total do ativo circulante" ? [r[0], "800"] : r); // dígito trocado (5 → 8)
    const c2 = A.DEM.extrair(troca, 0);
    ok("Demonstrações", "Dígito trocado: conferência acusa e avisa", c2.conferencia.some(c => !c[1]) && c2.nota.some(n => /não bate/.test(n)));
  });
  await teste("Demonstrações", "OCR: PDF escaneado e foto", async () => {
    const arq = async (n, t) => new A.File([await (await fetch("arquivos/" + n)).blob()], n, { type: t });
    let L; try { L = await A.DEM.ler(await arq("demonstracoes-escaneado.pdf", "application/pdf"), () => {}); }
    catch (e) { ok("Demonstrações", "OCR carregou (precisa de internet)", false, e.message); return; }
    const r = A.DEM.extrair(L, 0), C = r.campos;
    ok("Demonstrações", "PDF escaneado passa pelo OCR", !!r.ocr && r.ocr.paginas === 2, JSON.stringify(r.ocr));
    igual("Demonstrações", "OCR: receita líquida", C.cr && C.cr.v, 30000000); igual("Demonstrações", "OCR: patrimônio líquido", C.cpl && C.cpl.v, 10700000);
    igual("Demonstrações", "OCR: ativo total", C.cat && C.cat.v, 21000000); igual("Demonstrações", "OCR: dívida bancária", C.cd && C.cd.v, 5200000);
    igual("Demonstrações", "OCR: EBITDA (EBIT + depreciação)", C.ce && C.ce.v, 4750000);
    ok("Demonstrações", "OCR: totais conferidos e batendo", r.conferencia.length >= 2 && r.conferencia.every(c => c[1]), JSON.stringify(r.conferencia));
    const F = A.DEM.extrair(await A.DEM.ler(await arq("dre-foto.jpg", "image/jpeg"), () => {}), 0).campos;
    igual("Demonstrações", "Foto da DRE: receita líquida (em mil, sem cabeçalho de unidade)", F.cr && F.cr.v, 30000);
    igual("Demonstrações", "Foto da DRE: lucro líquido", F.cl && F.cl.v, 2150);
  });
  await teste("Executivo", "Análise de balanço, bureau, notas e relatório", async () => {
    const arq = async n => new A.File([await (await fetch("arquivos/" + n)).blob()], n, { type: "application/pdf" });
    const L = await A.DEM.ler(await arq("dfs-completas-exemplo.pdf")), D = A.DEM.anos(L), AB = A.DEM.analise(D), X = AB.A;
    igual("Executivo", "Anos lidos do cabeçalho", D.rotulos.join("/"), "2025/2024"); ok("Executivo", "Ano anterior presente", !!AB.B);
    igual("Executivo", "Liquidez corrente 9.500 / 6.100", X.lc, 1.5574, 0.001); igual("Executivo", "Prazo de recebimento 4.800 / 30.000 x 360", X.pmr, 57.6, 0.01);
    igual("Executivo", "Ciclo de caixa (57,6 + 60 − 49,7)", X.ciclo, 67.886, 0.01); igual("Executivo", "Qualidade do lucro 2.600 / 2.150", X.qual, 1.2093, 0.001);
    igual("Executivo", "Cobertura de juros 4.750 / 900", X.cob, 5.2778, 0.001); igual("Executivo", "Receita do ano anterior", AB.B.rl, 26700000);
    const fraco = A.DEM.analise({ rotulos: ["2025", "2024"], atual: { todos: { cr: 8e6, ebitda: -2e5, cl: -9e5, cpl: 1e6, cac: 2e6, cpc: 2.5e6, cat: 6e6, div: 3e6, cx: 1e5, fco: -3e5 } }, anterior: { todos: { cr: 12e6, ebitda: 1e6, cl: 2e5, cpl: 1.9e6, cac: 3e6, cpc: 2e6, cat: 7e6, div: 2e6, cx: 3e5 } } });
    const altos = fraco.apontamentos.filter(a => a.nivel === "alto").map(a => a.tema);
    ok("Executivo", "Empresa fraca: liquidez, prejuízo, receita, EBITDA e caixa como risco alto", ["Liquidez", "Resultado", "Receita", "Geração de caixa", "Caixa"].every(t => altos.includes(t)), altos.join(", "));
    ok("Executivo", "Apontamentos ordenados (alto primeiro)", fraco.apontamentos[0].nivel === "alto");
    const N = A.DEM.notas(L), niv = t => N.filter(n => n.tema === t).map(n => n.nivel);
    ok("Executivo", "Notas: covenant cumprido = baixo", niv("Covenants").includes("baixo"), niv("Covenants").join());
    ok("Executivo", "Notas: contingência possível = médio", niv("Contingências").includes("medio"), niv("Contingências").join());
    ok("Executivo", "Notas: aval a controlada = médio; garantia da própria dívida = baixo", niv("Garantias prestadas").includes("medio") && niv("Garantias prestadas").includes("baixo"), niv("Garantias prestadas").join());
    ok("Executivo", "Notas: 'não houve eventos subsequentes' = baixo", niv("Eventos subsequentes").join() === "baixo");
    const cont = A.DEM.notas([["Existe incerteza relevante que pode levantar dúvida significativa quanto à capacidade de continuidade operacional da Companhia."]]);
    ok("Executivo", "Notas: continuidade operacional = alto", cont.length && cont[0].nivel === "alto");
    const Bu = A.DEM.bureau(await A.DEM.ler(await arq("bureau-exemplo.pdf")));
    igual("Executivo", "Bureau: score", Bu.score, 640); igual("Executivo", "Bureau: probabilidade de inadimplência", Bu.pinad, 0.068, 0.0001);
    igual("Executivo", "Bureau: total das restrições (18.450 + 7.200)", Bu.total, 25650, 0.01); igual("Executivo", "Bureau: quantidade", Bu.qtd, 3);
    igual("Executivo", "Bureau: restrições = poucas", A.DEM.restricoes(Bu, 30e6), "poucas");
    const grave = A.DEM.bureau([["Score: 310"], ["Recuperação judicial", "1", "R$ 0,00"], ["Protestos", "4", "R$ 92.000,00"]]);
    igual("Executivo", "Bureau: recuperação judicial = relevantes", A.DEM.restricoes(grave, 30e6), "relevantes");
    // pela tela
    await ferramenta("credito");
    const up = async (id, n, msg, re) => { const i = tw().querySelector("#" + id), dt = new A.DataTransfer(); dt.items.add(await arq(n)); i.files = dt.files; i.dispatchEvent(new A.Event("change", { bubbles: true }));
      for (let k = 0; k < 60 && !re.test(tw().querySelector("#" + msg).textContent); k++) await W(100); };
    await up("cdf", "dfs-completas-exemplo.pdf", "cdm", /lidas/); await up("cbf", "bureau-exemplo.pdf", "cbm", /score/);
    igual("Executivo", "Tela: score preenchido pelo bureau", +tw().querySelector("#cb").value, 640); igual("Executivo", "Tela: restrições", tw().querySelector("#cre").value, "poucas");
    igual("Executivo", "Tela: nome da empresa vem do arquivo", tw().querySelector("#cn").value, "Metalúrgica Fictícia S.A.");
    ok("Executivo", "Tela: tabela de indicadores com 2 anos", tw().querySelectorAll("#cabt tbody tr").length >= 20 && /2024/.test(tw().querySelector("#cabt thead").textContent));
    const o = A.Rel.normalizar(A.CALC._t.cre.rel());
    ok("Executivo", "Relatório executivo: título", /^Relatório executivo de crédito: Metalúrgica/.test(o.titulo), o.titulo);
    igual("Executivo", "Relatório: apontamentos é a 1ª seção", o.secoes[0].titulo, "Principais apontamentos");
    igual("Executivo", "Relatório: 4 gráficos", o.graficos.length, 4); igual("Executivo", "Relatório: 4 tabelas", o.tabelas.length, 4);
    const pdf = await A.Rel.pdf(o, { tipo: "Relatório executivo de crédito", especialista: "Tiago" }); ok("Executivo", "PDF do relatório executivo gerado", pdf.size > 50000, pdf.size);
    // trava pelo parecer do auditor
    const ant = tw().querySelector("#co .big").textContent;
    ok("Executivo", "Sem trava: rating B com as demonstrações de exemplo", /Rating [AB]/.test(ant), ant);
  });
  await teste("Escalas", "Fim da 6x1: escala, folgas e relatório", async () => {
    await ferramenta("escalas"); await W(200);
    const E = A.ESCALAS, k = [...tw().querySelectorAll("#eo .kpi b")].map(x => x.textContent);
    igual("Escalas", "Exemplo: 7 pessoas hoje → 8 na 5x2 de 42h", k[0], "7 → 8");
    contem("Escalas", "Salário-hora com divisor 210 (2.500 / 210)", k[3], "R$ 11,90");
    const r = E.ler(), C = E.conferir(r, E.grade);
    ok("Escalas", "Escala automática cobre todos os dias", C.falta === 0, JSON.stringify(C.dia.map(d => d.esc)));
    ok("Escalas", "Escala automática: todos com 2 folgas, até 42h e domingo a cada 3 semanas", C.comProb === 0, JSON.stringify(C.pessoas.map(p => p.prob)));
    ok("Escalas", "Avisa jornada diária de 8h24 (acima de 8h)", C.alertas.some(a => /8h24/.test(a)));
    // clicar: P1 trabalha numa folga da semana 1 → fica com 1 folga
    const i = E.grade[0].slice(0, 7).indexOf("F"); tw().querySelector(`.ec[data-p="0"][data-i="${i}"]`).click();
    const pr = E.conferir(E.ler(), E.grade).pessoas[0].prob.join("; ");
    ok("Escalas", "Clique numa folga: a pessoa sai da regra (passa de 42h e fica com 1 folga)", /acima de 42h/.test(pr) && /menos de 2 folga/.test(pr), pr);
    contem("Escalas", "A tela marca a pessoa com ⚠", tw().querySelector("#egt tbody tr").textContent, "⚠");
    tw().querySelector("#egen").click();
    ok("Escalas", "Gerar de novo volta a ficar dentro da regra", E.conferir(E.ler(), E.grade).comProb === 0);
    campo("enw", "6x1-44"); const c6 = E.conferir(E.ler(), E.grade);
    ok("Escalas", "6x1 na 1ª etapa: avisa que deixa de ser permitida e acusa folgas", c6.alertas.some(a => /6x1 deixa/.test(a)) && c6.comProb > 0);
    campo("enw", "12x36"); const c12 = E.conferir(E.ler(), E.grade);
    ok("Escalas", "12x36: sem plantões seguidos e média dentro de 42h", c12.comProb === 0, JSON.stringify(c12.pessoas.map(p => p.prob)));
    campo("enw", "5x2-40"); campo("erg", "e2"); const r40 = E.ler(), c40 = E.conferir(r40, E.grade);
    igual("Escalas", "2ª etapa: divisor 200", r40.divNovo, 200); ok("Escalas", "5x2 de 8h na 2ª etapa: sem aviso de jornada diária", !c40.alertas.some(a => /passa de 8h/.test(a)));
    const o = A.Rel.normalizar(E.rel());
    igual("Escalas", "Relatório: começa pelo resumo executivo", o.secoes[0].titulo, "Resumo executivo");
    ok("Escalas", "Relatório: 2 gráficos e 2 tabelas", o.graficos.length === 2 && o.tabelas.length === 2);
    await ferramenta("folha"); campo("fs", 8000);
    contem("Escalas", "Folha mostra o salário-hora com 42h (8.000 / 210)", tw().querySelector("#fo").textContent, "R$ 38,10");
    const of = A.Rel.normalizar(A.CALC._t.fol.rel());
    igual("Escalas", "Folha: relatório com resumo executivo", of.secoes[0].titulo, "Resumo executivo");
    ok("Escalas", "Folha: tabela do salário-hora com a nova jornada", of.tabelas.some(t => /nova jornada/.test(t.titulo)));
  });
  await teste("Crédito", "Usar a Análise do balancete", async () => {
    const t = await ferramenta("balancete"); t.querySelector("#bex").click(); await W(300);
    await ferramenta("credito"); tw().querySelector("#cbal").click(); await W(100);
    igual("Crédito", "Receita trazida do balancete", +tw().querySelector("#cr").value, 23600000);
    igual("Crédito", "EBITDA trazido do balancete", +tw().querySelector("#ce").value, 3920000);
  });

  /* ---------- agenda ---------- */
  await teste("Agenda", "Feriados e vencimentos", () => {
    const G = A.AGENDA._t, iso = d => d.toISOString().slice(0, 10), O = id => G.OBR.find(o => o.id === id);
    igual("Agenda", "Páscoa 2026", iso(G.pascoa(2026)), "2026-04-05"); igual("Agenda", "Páscoa 2027", iso(G.pascoa(2027)), "2027-03-28");
    ok("Agenda", "Carnaval 2027 sem expediente", !!G.feriados(2027)["2027-02-09"]);
    igual("Agenda", "FGTS de dez/2026 antecipa (20/12 é domingo)", iso(O("fgts").data(2026, 11)), "2026-12-18");
    igual("Agenda", "PIS/COFINS de jul/2026 antecipa (25/07 é sábado)", iso(O("piscofins").data(2026, 6)), "2026-07-24");
    igual("Agenda", "DAS de set/2026 prorroga (20/09 é domingo)", iso(O("das").data(2026, 8)), "2026-09-21");
    igual("Agenda", "Salário de jan/2027: 5º dia útil com sábado", iso(O("salario").data(2027, 0)), "2027-01-07");
    igual("Agenda", "IRPJ estimativa: último dia útil de dez/2026", iso(O("irpjm").data(2026, 11)), "2026-12-31");
    contem("Agenda", "Arquivo de calendário", G.ics(), "BEGIN:VCALENDAR");
  });

  /* ---------- relatórios ---------- */
  await teste("Relatórios", "Word e PDF", async () => {
    const o = A.Rel.normalizar({ titulo: "Teste", resumo: "Resumo de teste.", analise: "Análise.", destaques: [{ rotulo: "Valor", valor: "R$ 1,00" }],
      graficos: [{ tipo: "barras", titulo: "G", unidade: "R$", rotulos: ["a", "b"], series: [{ nome: "s", valores: [1, 2] }] }],
      tabelas: [{ titulo: "T1", colunas: ["a", "b"], linhas: [["1", "2"]] }, { titulo: "T2", colunas: ["c"], linhas: [["3"]] }] });
    igual("Relatórios", "Duas tabelas", o.tabelas.length, 2);
    const meta = { tipo: "Teste", especialista: "Teste", pedido: "", data: A.Rel.dataHoje() };
    const pdf = await A.Rel.pdf(o, meta), cab = new TextDecoder().decode(new Uint8Array(await pdf.slice(0, 5).arrayBuffer()));
    igual("Relatórios", "PDF começa com %PDF", cab, "%PDF-");
    const doc = await A.Rel.docx(o, meta), zip = new Uint8Array(await doc.slice(0, 2).arrayBuffer());
    igual("Relatórios", "Word é um zip (PK)", String.fromCharCode(zip[0], zip[1]), "PK");
  });

  /* ---------- todas as telas e ferramentas abrem sem erro ---------- */
  await teste("Telas", "Abrir telas", async () => {
    for (const v of ["inicio", "atendimento", "ferramentas", "legislacao", "processos", "documentos", "consulta", "especialistas", "agenda"]) {
      const n = erros.length; A.location.hash = v; await W(350);
      ok("Telas", "Tela " + v, D.getElementById("view").textContent.trim().length > 50 && erros.length === n, erros.slice(n).join("; "));
    }
    A.location.hash = "ferramentas"; await W(400);
    for (const b of D.querySelectorAll(".tools [data-t]")) { const n = erros.length; b.click(); await W(300); ok("Telas", "Ferramenta " + b.dataset.t, tw().textContent.trim().length > 50 && erros.length === n, erros.slice(n).join("; ")); }
  });
  await teste("Histórico", "Salvar e reabrir", async () => {
    const antes = A.localStorage.getItem("historico");
    await ferramenta("folha"); campo("fs", 7000); D.getElementById("hnm").value = "teste automático"; D.getElementById("hsv").click();
    const h = JSON.parse(A.localStorage.getItem("historico") || "[]")[0];
    ok("Histórico", "Guarda premissas e resultados", h && h.campos.fs === "7000" && h.resumo.length > 5, h ? `${h.resumo.length} resultados` : "nada guardado");
    if (antes === null) A.localStorage.removeItem("historico"); else A.localStorage.setItem("historico", antes);
  });

  ok("Geral", "Nenhum erro de script no app", erros.length === 0, erros.join("; "));
  const f = L.filter(x => !x[2]).length;
  res.textContent = f ? `FALHOU: ${f} de ${L.length} testes` : `OK: ${L.length} testes passaram`;
  res.className = f ? "f" : "ok"; res.dataset.resultado = f ? "falhou" : "ok";
  document.title = (f ? "FALHOU " : "OK ") + L.length;
  // no GitHub Actions (?ci=1) o resultado vai para o servidor de testes (scripts/servidor-testes.py)
  if (/[?&]ci=1/.test(location.search)) try { await fetch("/resultado.json", { method: "POST", body: JSON.stringify({ ok: !f, total: L.length, falhas: L.filter(x => !x[2]).map(x => x.join(" | ")) }) }); } catch (e) {}
})();
