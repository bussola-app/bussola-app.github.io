/* Bússola: análise do balancete (Rafael · Controladoria).
   Lê CSV ou Excel no navegador e monta balanço, DRE e indicadores. O arquivo não sai do computador:
   nada é enviado nem guardado. Recebe os utilitários do index.html por BAL.usar(). */
(function () {
  "use strict";
  // utilitários do index.html (o script principal roda num bloco próprio e os entrega por BAL.usar)
  let $, esc, brl, num, dica, glossario;
  const CL = { AC: "Ativo circulante", ANC: "Ativo não circulante", PC: "Passivo circulante", PNC: "Passivo não circulante", PL: "Patrimônio líquido",
    RB: "Receita bruta", DED: "Deduções da receita", CUS: "Custos", DOP: "Despesas operacionais", RFIN: "Receitas financeiras",
    DFIN: "Despesas financeiras", IR: "IR e CSLL", IGN: "Ignorar" };
  // natureza: devedora (1) ou credora (-1)
  const NAT = { AC: 1, ANC: 1, PC: -1, PNC: -1, PL: -1, RB: -1, DED: 1, CUS: 1, DOP: 1, RFIN: -1, DFIN: 1, IR: 1, IGN: 1 };
  const sa = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

  /* ---------- classificação automática ---------- */
  const RX = {
    ANC: /nao circulante|longo prazo|realizavel a longo|imobilizad|intangivel|investimentos?\b|deposito judicia|diferido/,
    PL: /patrimonio liquido|capital social|capital subscrito|reserva|lucros? acumulad|prejuizos? acumulad|ajuste de avaliacao|acoes em tesouraria|lucros a destinar/,
    PNC: /nao circulante|longo prazo|exigivel a longo/,
    DED: /deduc|devoluc|abatimento|cancelamento|(icms|pis|cofins|iss|ipi|simples|das)\b.*(s\/|sobre|s\.) ?(vendas|faturamento|receita|servico)|impostos? (incidentes )?sobre (as )?(vendas|receita|faturamento)/,
    IR: /\birpj\b|\bcsll\b|imposto de renda|contribuicao social sobre o lucro|provisao (para|de) (o )?(ir|imposto de renda|csll)/,
    RFIN: /receitas? financeir|rendimentos? (de|sobre) aplica|juros (recebidos|ativos)|descontos obtidos|variac(ao|oes) cambia(l|is) ativa|variacao monetaria ativa/,
    DFIN: /despesas? financeir|juros (pagos|passivos|sobre|de)|encargos financeiros|\biof\b|tarifas? bancaria|variac(ao|oes) cambia(l|is) passiva|descontos concedidos|variacao monetaria passiva/,
    CUS: /\bcusto|\bcmv\b|\bcpv\b|\bcsp\b/,
    DOP: /despesa|gastos?\b/,
    RB: /receita|faturamento|\bvendas?\b|prestacao de servic/,
  };
  const CONTRA = /\(-\)|acumulad[ao]|perdas estimadas|\bpdd\b|\bpcld\b|provisao para (creditos|devedores)|acoes em tesouraria|prejuizos? acumulad/;
  const TAG = {
    caixa: [/caixa|bancos?\b|aplicac|equivalentes/, ["AC"]],
    clientes: [/clientes|duplicatas a receber|contas a receber|recebiveis/, ["AC"]],
    estoques: [/estoque|materias?.primas?|mercadorias para revenda|produtos? (acabado|em elaboracao)|em elaboracao|almoxarifado/, ["AC"]],
    fornecedores: [/fornecedor/, ["PC"]],
    divida: [/emprestimo|financiamento|debenture|arrendamento|leasing|capital de giro|notas? comerc/, ["PC", "PNC"]],
    da: [/depreciac|amortizac|exaustao/, ["CUS", "DOP"]],
  };

  function secao(cad) { // cad = [folha, pai, avô, ...]
    const topo = sa(cad[cad.length - 1].d), cod = cad[0].c;
    if (/^ativo/.test(topo)) return "A";
    if (/patrimonio liquido/.test(topo)) return "PL";
    if (/^passivo/.test(topo)) return "P";
    if (/receita|custo|despesa|resultado|deduc|apuracao/.test(topo)) return "R";
    return cod[0] === "1" ? "A" : cod[0] === "2" ? "P" : "R";
  }
  function classificar(cad) {
    const txt = cad.map(x => sa(x.d)).join(" | "), s = secao(cad);
    if (s === "A") return RX.ANC.test(txt) ? "ANC" : "AC";
    if (s === "PL") return "PL";
    if (s === "P") return RX.PL.test(txt) ? "PL" : RX.PNC.test(txt) ? "PNC" : "PC";
    for (const n of cad) { // do mais específico para o mais geral
      const t = sa(n.d);
      for (const k of ["DED", "IR", "RFIN", "DFIN", "CUS", "DOP", "RB"]) if (RX[k].test(t)) return k;
    }
    return "DOP";
  }

  /* ---------- leitura da planilha ---------- */
  function numero(x) {
    let t = String(x ?? "").trim();
    if (!t) return null;
    let dc = null;
    const m = t.match(/\s*([DC])\s*$/i);
    if (m) { dc = m[1].toUpperCase(); t = t.slice(0, m.index).trim(); }
    let neg = false;
    if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1); }
    t = t.replace(/R\$|\s/g, "");
    if (t.startsWith("-")) { neg = !neg; t = t.slice(1); }
    if (!/^[\d.,]+$/.test(t)) return null;
    const lc = t.lastIndexOf(","), lp = t.lastIndexOf(".");
    if (lc > lp) t = t.replace(/\./g, "").replace(",", ".");
    else if (lp > lc && lc >= 0) t = t.replace(/,/g, "");
    else if (lp >= 0 && t.split(".").length > 2) t = t.replace(/\./g, "");
    const v = parseFloat(t);
    if (isNaN(v)) return null;
    return { v: neg ? -v : v, dc };
  }
  const ehCodigo = v => /^\d[\d.\-\/ ]*$/.test(String(v ?? "").trim()) && /\d/.test(String(v));

  function interpretar(rows) {
    rows = rows.map(r => (r || []).map(c => String(c ?? "").trim()));
    const h = rows.findIndex(r => r.some(c => /saldo/.test(sa(c))));
    const cab = h >= 0 ? rows[h].map(sa) : [];
    const corpo = rows.slice(h + 1).filter(r => r.some(Boolean));
    const ncol = Math.max(...corpo.map(r => r.length), cab.length);
    const conta = i => corpo.filter(r => r[i]).length || 1;
    // colunas pelo cabeçalho; se faltar, pelo conteúdo
    let cc = cab.findIndex(c => /^(cod|codigo|classific|conta( contabil)?$|reduzid|n[ºo.]? ?conta)/.test(c) && !/descri|nome/.test(c));
    if (cc < 0 || corpo.filter(r => ehCodigo(r[cc])).length < conta(cc) * 0.6) {
      let best = -1, bs = 0;
      for (let i = 0; i < ncol; i++) { const k = corpo.filter(r => ehCodigo(r[i]) && /[.\-]/.test(r[i])).length || corpo.filter(r => ehCodigo(r[i])).length * 0.5; if (k > bs) { bs = k; best = i; } }
      cc = best;
    }
    let cd = cab.findIndex(c => /descri|nome|titulo|denomina/.test(c));
    if (cd < 0) { let best = -1, bs = 0; for (let i = 0; i < ncol; i++) { if (i === cc) continue; const k = corpo.filter(r => /[a-z]{3}/i.test(r[i] || "") && !numero(r[i])).length; if (k > bs) { bs = k; best = i; } } cd = best; }
    const saldos = cab.map((c, i) => [c, i]).filter(([c]) => /saldo/.test(c) && !/anterior|inicial/.test(c));
    let cs = (saldos.find(([c]) => /final|atual/.test(c)) || saldos[saldos.length - 1] || [null, -1])[1];
    if (cs < 0) { for (let i = ncol - 1; i >= 0; i--) if (i !== cc && corpo.filter(r => numero(r[i])).length > corpo.length * 0.5) { cs = i; break; } }
    let cdc = cab.findIndex((c, i) => i !== cs && /^(d\/c|dc|d c|natureza|nat\.?|sinal)$/.test(c));
    if (cdc < 0 && cs >= 0 && corpo.filter(r => /^[DC]$/i.test(r[cs + 1] || "")).length > corpo.length * 0.3) cdc = cs + 1;
    if (cc < 0 || cd < 0 || cs < 0) throw new Error("Não achei as colunas de código, descrição e saldo.");
    const contas = [];
    for (const r of corpo) {
      if (!ehCodigo(r[cc])) continue;
      const n = numero(r[cs]);
      let dc = n && n.dc;
      if (cdc >= 0 && /^[DC]$/i.test(r[cdc] || "")) dc = r[cdc].toUpperCase();
      contas.push({ c: r[cc].replace(/[\-\/ ]/g, "."), d: r[cd] || "", v: n ? n.v : 0, dc });
    }
    if (contas.length < 3) throw new Error("A planilha tem poucas contas com código.");
    return { contas, colunas: { codigo: rows[h] ? rows[h][cc] : cc + 1, descricao: rows[h] ? rows[h][cd] : cd + 1, saldo: rows[h] ? rows[h][cs] : cs + 1 } };
  }

  /* ---------- montagem: árvore, sinal, totais e indicadores ---------- */
  function montar(base, ajustes, meses) {
    const C = base.contas, cods = C.map(x => x.c), comPonto = cods.some(c => c.includes("."));
    const ehPai = (p, f) => p !== f && (comPonto ? f.startsWith(p + ".") : f.startsWith(p));
    const porCod = new Map(C.map(x => [x.c, x]));
    const folhas = C.filter(x => !cods.some(o => ehPai(x.c, o)));
    const cadeia = x => [x, ...cods.filter(p => ehPai(p, x.c)).sort((a, b) => b.length - a.length).map(p => porCod.get(p))];
    const temDC = C.some(x => x.dc), temNeg = C.some(x => x.v < 0);
    const modo = temDC ? "D/C" : temNeg ? "com sinal" : "sem sinal";
    const G = {}, T = { caixa: 0, clientes: 0, estoques: 0, fornecedores: 0, divida: 0, da: 0 };
    for (const k in CL) G[k] = 0;
    const linhas = folhas.map(x => {
      const cad = cadeia(x), auto = classificar(cad), cl = ajustes[x.c] || auto;
      const contra = CONTRA.test(sa(x.d));
      const sinal = temDC ? (x.dc === "C" ? -Math.abs(x.v) : Math.abs(x.v)) : temNeg ? x.v : Math.abs(x.v) * NAT[cl] * (contra ? -1 : 1);
      const nat = sinal * NAT[cl];
      if (cl !== "IGN") G[cl] += nat;
      const txt = cad.map(n => sa(n.d)).join(" | ");
      for (const k in TAG) if (TAG[k][1].includes(cl) && TAG[k][0].test(k === "da" ? sa(x.d) : txt) && !(k === "da" && contra)) T[k] += nat;
      return { c: x.c, d: x.d, cl, auto, nat, contra };
    });
    const R = {};
    R.AT = G.AC + G.ANC; R.RL = G.RB - G.DED; R.LB = R.RL - G.CUS; R.EBIT = R.LB - G.DOP; R.EBITDA = R.EBIT + T.da;
    R.RF = G.RFIN - G.DFIN; R.LAIR = R.EBIT + R.RF; R.LL = R.LAIR - G.IR;
    R.PLf = G.PL + R.LL; R.dif = R.AT - (G.PC + G.PNC + G.PL + R.LL);
    const an = 12 / (meses || 12), dias = (meses || 12) * 30, d = (a, b) => b ? a / b : null;
    const I = {
      mb: d(R.LB, R.RL), mebitda: d(R.EBITDA, R.RL), ml: d(R.LL, R.RL),
      lc: d(G.AC, G.PC), ls: d(G.AC - T.estoques, G.PC), li: d(T.caixa, G.PC),
      eg: d(G.PC + G.PNC, R.AT), ct: d(G.PC + G.PNC, R.PLf), comp: d(G.PC, G.PC + G.PNC),
      roe: d(R.LL * an, R.PLf), roa: d(R.LL * an, R.AT),
      ccl: G.AC - G.PC, ncg: T.clientes + T.estoques - T.fornecedores,
      pmr: G.RB ? T.clientes / G.RB * dias : null, pme: G.CUS ? T.estoques / G.CUS * dias : null, pmp: G.CUS ? T.fornecedores / G.CUS * dias : null,
      dl: T.divida - T.caixa, dle: R.EBITDA > 0 ? (T.divida - T.caixa) / (R.EBITDA * an) : null,
    };
    I.ciclo = I.pmr != null && I.pme != null && I.pmp != null ? I.pmr + I.pme - I.pmp : null;
    return { G, T, R, I, linhas, modo, an, meses: meses || 12 };
  }

  /* ---------- leitura dos indicadores ---------- */
  const faixa = (v, f) => { for (const [lim, t] of f) if (v >= lim) return t; return f[f.length - 1][1]; };
  function leituras(m) {
    const { I } = m, L = {};
    if (I.lc != null) L.lc = faixa(I.lc, [[1.5, "Confortável"], [1, "Adequada, sem folga"], [-Infinity, "Aperto: o curto prazo deve mais do que tem"]]);
    if (I.ls != null) L.ls = faixa(I.ls, [[1, "Paga o curto prazo sem vender estoque"], [-Infinity, "Depende de vender estoque"]]);
    if (I.eg != null) L.eg = faixa(-I.eg, [[-0.5, "Baixo"], [-0.7, "Moderado"], [-Infinity, "Alto"]]);
    if (I.dle != null) L.dle = faixa(-I.dle, [[-1, "Baixa"], [-2.5, "Moderada"], [-3.5, "Elevada (perto de covenants típicos)"], [-Infinity, "Alta"]]);
    if (m.I.dl <= 0) L.dle = "Caixa maior que a dívida";
    if (I.mebitda != null) L.mebitda = faixa(I.mebitda, [[0.15, "Boa geração de caixa operacional"], [0.08, "Mediana"], [0, "Apertada"], [-Infinity, "Negativa"]]);
    if (I.ml != null) L.ml = I.ml < 0 ? "Prejuízo" : "";
    if (I.ciclo != null) L.ciclo = I.ciclo > 0 ? `${Math.round(I.ciclo)} dias de giro a financiar` : "Fornecedores financiam o giro";
    return L;
  }

  /* ---------- tela ---------- */
  const EXEMPLO = [["Código", "Descrição", "Saldo final"],
    ["1", "ATIVO", ""], ["1.1", "ATIVO CIRCULANTE", ""], ["1.1.01", "Caixa e equivalentes de caixa", ""],
    ["1.1.01.001", "Caixa", "15.000,00"], ["1.1.01.002", "Bancos conta movimento", "420.000,00"], ["1.1.01.003", "Aplicações financeiras", "1.250.000,00"],
    ["1.1.02", "Clientes", ""], ["1.1.02.001", "Duplicatas a receber", "4.800.000,00"], ["1.1.02.002", "(-) Perdas estimadas com créditos", "120.000,00"],
    ["1.1.03", "Estoques", ""], ["1.1.03.001", "Matérias-primas (aço)", "2.600.000,00"], ["1.1.03.002", "Produtos em elaboração", "1.100.000,00"],
    ["1.1.04", "Tributos a recuperar", ""], ["1.1.04.001", "ICMS a recuperar", "380.000,00"], ["1.1.04.002", "PIS e COFINS a recuperar", "260.000,00"],
    ["1.2", "ATIVO NÃO CIRCULANTE", ""], ["1.2.01", "Depósitos judiciais", "300.000,00"], ["1.2.03", "Imobilizado", ""],
    ["1.2.03.001", "Máquinas e equipamentos", "6.500.000,00"], ["1.2.03.002", "Edificações", "3.200.000,00"], ["1.2.03.003", "(-) Depreciação acumulada", "2.900.000,00"],
    ["1.2.04", "Intangível", ""], ["1.2.04.001", "Softwares", "450.000,00"],
    ["2", "PASSIVO", ""], ["2.1", "PASSIVO CIRCULANTE", ""], ["2.1.01", "Fornecedores", "2.300.000,00"], ["2.1.02", "Empréstimos e financiamentos", "1.400.000,00"],
    ["2.1.03", "Salários e encargos a pagar", "650.000,00"], ["2.1.04", "Impostos e contribuições a recolher", "420.000,00"], ["2.1.05", "Adiantamentos de clientes", "900.000,00"],
    ["2.2", "PASSIVO NÃO CIRCULANTE", ""], ["2.2.01", "Empréstimos e financiamentos de longo prazo", "3.800.000,00"], ["2.2.02", "Provisão para contingências", "350.000,00"],
    ["2.3", "PATRIMÔNIO LÍQUIDO", ""], ["2.3.01", "Capital social", "3.000.000,00"], ["2.3.02", "Reservas de lucros", "3.728.000,00"],
    ["3", "RECEITAS", ""], ["3.1", "Receita bruta", ""], ["3.1.01", "Venda de estruturas metálicas", "26.000.000,00"], ["3.1.02", "Prestação de serviços de montagem", "4.000.000,00"],
    ["3.2", "Deduções da receita", ""], ["3.2.01", "ICMS sobre vendas", "3.100.000,00"], ["3.2.02", "PIS e COFINS sobre faturamento", "2.775.000,00"],
    ["3.2.03", "ISS sobre serviços", "200.000,00"], ["3.2.04", "Devoluções de vendas", "325.000,00"],
    ["4", "CUSTOS E DESPESAS", ""], ["4.1", "Custo dos produtos e serviços vendidos", ""], ["4.1.01", "Matéria-prima consumida", "9.800.000,00"],
    ["4.1.02", "Mão de obra direta", "4.200.000,00"], ["4.1.03", "Depreciação fabril", "520.000,00"], ["4.1.04", "Outros custos de produção", "1.480.000,00"],
    ["4.2", "Despesas operacionais", ""], ["4.2.01", "Despesas com vendas", "1.300.000,00"], ["4.2.02", "Despesas administrativas", "2.900.000,00"],
    ["4.2.03", "Depreciação e amortização administrativa", "180.000,00"],
    ["4.3", "Resultado financeiro", ""], ["4.3.01", "Receitas financeiras", "190.000,00"], ["4.3.02", "Despesas financeiras - juros", "860.000,00"],
    ["4.4", "Tributos sobre o lucro", ""], ["4.4.01", "IRPJ", "613.500,00"], ["4.4.02", "CSLL", "229.500,00"]];

  const GLOSS = {
    "Balancete": "Lista de todas as contas contábeis com o saldo numa data. É a base do balanço e da DRE.",
    "Receita líquida": "Receita bruta menos deduções: tributos sobre a venda (ICMS, PIS, COFINS, ISS), devoluções e abatimentos.",
    "Lucro bruto": "Receita líquida menos o custo do que foi vendido.",
    "EBITDA": "Lucro antes de juros, impostos, depreciação e amortização. Aproxima a geração de caixa da operação.",
    "EBIT": "Lucro operacional: antes do resultado financeiro e dos tributos sobre o lucro.",
    "LAIR": "Lucro antes do IR e da CSLL.",
    "Margem": "Quanto de cada R$ 1,00 de receita líquida vira lucro (bruto, EBITDA ou líquido).",
    "Liquidez corrente": "Ativo circulante dividido pelo passivo circulante: quanto há de bens e direitos de curto prazo para cada R$ 1,00 devido no curto prazo.",
    "Liquidez seca": "Como a corrente, mas sem os estoques: mostra se a empresa paga o curto prazo sem precisar vender estoque.",
    "Liquidez imediata": "Caixa e aplicações divididos pelo passivo circulante.",
    "Endividamento": "Passivo total (circulante + não circulante) sobre o ativo total: quanto dos ativos é financiado por terceiros.",
    "Capital de terceiros": "Passivo total dividido pelo patrimônio líquido: quanto de dívida há para cada R$ 1,00 dos sócios.",
    "Capital circulante líquido": "Ativo circulante menos passivo circulante.",
    "NCG": "Necessidade de capital de giro: clientes + estoques − fornecedores. É o dinheiro preso na operação.",
    "PMR": "Prazo médio de recebimento: em quantos dias, em média, os clientes pagam.",
    "PME": "Prazo médio de estocagem: quantos dias o estoque leva para virar venda.",
    "PMP": "Prazo médio de pagamento a fornecedores (aproximado pelo custo, sem o dado de compras).",
    "Ciclo financeiro": "PMR + PME − PMP: dias entre pagar o fornecedor e receber do cliente, que precisam ser financiados.",
    "Dívida líquida": "Empréstimos e financiamentos menos caixa e aplicações.",
    "Dívida líquida / EBITDA": "Quantos anos de EBITDA pagariam a dívida líquida. Métrica comum em covenants de bancos.",
    "ROE": "Retorno sobre o patrimônio líquido: lucro líquido anualizado dividido pelo PL.",
    "ROA": "Retorno sobre o ativo: lucro líquido anualizado dividido pelo ativo total.",
    "Conta redutora": "Conta que diminui o saldo do grupo, como depreciação acumulada e perdas estimadas com clientes (aparece com (-)).",
  };

  let st = null; // { base, ajustes, meses, empresa, m }
  const html = () => `
<div class="grid"><section class="p"><h3>1. Balancete</h3>
  <p class="sub" style="margin-top:0">Carregue o ${dica("Balancete", "balancete")} exportado do ERP (CSV ou Excel) com as colunas de código da conta, descrição e saldo final. Saldos com D/C, com sinal ou sem sinal funcionam.</p>
  <div class="tools"><label class="up"><input id="bup" type="file" accept=".csv,.txt,.xlsx,.xls">Carregar balancete</label><button type="button" id="bex">Usar exemplo</button></div>
  <div class="f" style="margin-top:10px"><label><span>Empresa ou período (título do relatório)</span><input id="bemp" type="text" placeholder="Ex.: Empresa X · jan a dez/2025"></label>
    <label><span>Meses no período</span><input id="bmes" type="number" min="1" max="12" step="1" value="12"></label></div>
  <p class="note" id="bmsg">O arquivo é lido só neste navegador: nada é enviado nem guardado.</p>
</section>
<section class="p" aria-live="polite"><h3>2. Resultado</h3><div id="bres"><p class="sub">Carregue um balancete ou use o exemplo.</p></div></section></div>
<div id="bdet"></div>
<div id="brel" style="margin-top:16px"></div>
<section class="p" style="margin-top:16px"><h3>Glossário do balancete</h3>${glossario(Object.keys(GLOSS)).replace("<details ", "<details open ")}</section>`;

  const pct = v => v == null ? "—" : num(v * 100, 1) + "%";
  const vx = v => v == null ? "—" : num(v, 2);
  const dd = v => v == null ? "—" : Math.round(v) + " dias";
  const sinal = v => (v < 0 ? "(" + brl(-v) + ")" : brl(v));

  function tabelas(m) {
    const { G, R, I } = m, rl = R.RL || 1, L = leituras(m);
    const dre = [["Receita bruta", G.RB], ["(−) Deduções", -G.DED], ["Receita líquida", R.RL], ["(−) Custos", -G.CUS], ["Lucro bruto", R.LB],
      ["(−) Despesas operacionais", -G.DOP], ["EBIT (lucro operacional)", R.EBIT], ["(+) Depreciação e amortização", m.T.da], ["EBITDA", R.EBITDA],
      ["Resultado financeiro", R.RF], ["LAIR", R.LAIR], ["(−) IR e CSLL", -G.IR], ["Lucro líquido", R.LL]].map(([n, v]) => [n, sinal(v), R.RL ? num(v / rl * 100, 1) + "%" : ""]);
    const bal = [["Ativo circulante", G.AC], ["Ativo não circulante", G.ANC], ["Ativo total", R.AT], ["Passivo circulante", G.PC], ["Passivo não circulante", G.PNC],
      ["Patrimônio líquido (com o resultado do período)", R.PLf], ["Passivo + PL", G.PC + G.PNC + R.PLf]].map(([n, v]) => [n, sinal(v), R.AT ? num(v / R.AT * 100, 1) + "%" : ""]);
    const ind = [["Margem bruta", pct(I.mb), ""], ["Margem EBITDA", pct(I.mebitda), L.mebitda || ""], ["Margem líquida", pct(I.ml), L.ml || ""],
      ["Liquidez corrente", vx(I.lc), L.lc || ""], ["Liquidez seca", vx(I.ls), L.ls || ""], ["Liquidez imediata", vx(I.li), ""],
      ["Endividamento", pct(I.eg), L.eg || ""], ["Capital de terceiros / PL", vx(I.ct), ""], ["Dívida de curto prazo", pct(I.comp), ""],
      ["Capital circulante líquido", sinal(I.ccl), ""], ["NCG", sinal(I.ncg), ""], ["PMR", dd(I.pmr), ""], ["PME", dd(I.pme), ""], ["PMP", dd(I.pmp), ""],
      ["Ciclo financeiro", dd(I.ciclo), L.ciclo || ""], ["Dívida líquida", sinal(I.dl), ""], ["Dívida líquida / EBITDA", I.dle == null ? "—" : num(I.dle, 2) + "x", L.dle || ""],
      ["ROE (anualizado)", pct(I.roe), ""], ["ROA (anualizado)", pct(I.roa), ""]];
    return { dre, bal, ind };
  }
  const T3 = (cols, rows, id) => `<div class="scroll"><table class="mem"${id ? ` id="${id}"` : ""}><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const QI = { "Margem bruta": "Margem", "Margem EBITDA": "EBITDA", "Margem líquida": "Margem", "Liquidez corrente": "Liquidez corrente", "Liquidez seca": "Liquidez seca",
    "Liquidez imediata": "Liquidez imediata", "Endividamento": "Endividamento", "Capital de terceiros / PL": "Capital de terceiros", "Capital circulante líquido": "Capital circulante líquido",
    "NCG": "NCG", "PMR": "PMR", "PME": "PME", "PMP": "PMP", "Ciclo financeiro": "Ciclo financeiro", "Dívida líquida": "Dívida líquida", "Dívida líquida / EBITDA": "Dívida líquida / EBITDA",
    "ROE (anualizado)": "ROE", "ROA (anualizado)": "ROA" };

  function pintar() {
    if (!st) return;
    st.meses = Math.min(12, Math.max(1, parseInt($("bmes").value) || 12));
    const m = st.m = montar(st.base, st.ajustes, st.meses), { R, I } = m, tb = tabelas(m); st.ultimaEmpresa = ($("bemp").value || "").trim();
    const aviso = Math.abs(R.dif) > 1 ? `<p class="note" style="color:var(--hot)">Ativo e passivo + PL + resultado diferem em ${brl(Math.abs(R.dif))}. Confira a classificação abaixo, se o resultado já foi levado ao PL (aí as contas de resultado devem estar zeradas) e se o saldo é o final.</p>` : `<p class="note">Balancete fechado: ativo = passivo + PL + resultado do período.</p>`;
    $("bres").innerHTML = `<div class="kpi"><div><span>${dica("Receita líquida")}</span><b>${brl(R.RL)}</b></div><div><span>${dica("EBITDA")}</span><b>${brl(R.EBITDA)}</b></div><div><span>Lucro líquido</span><b>${brl(R.LL)}</b></div><div><span>${dica("Liquidez corrente")}</span><b>${vx(I.lc)}</b></div></div>
      ${aviso}<p class="sub" style="margin:6px 0 0">${m.linhas.length} contas analíticas · saldos ${m.modo} · ${m.meses} ${m.meses > 1 ? "meses" : "mês"}${m.meses < 12 ? " (ROE, ROA e dívida/EBITDA anualizados)" : ""}.</p>
      <div class="relbar" style="margin:12px 0 0"><button type="button" id="bv">Ver relatório</button><button type="button" id="bw">Relatório em Word</button><button type="button" id="bp">Relatório em PDF</button><button type="button" class="g" id="bc">Copiar tabelas</button><small id="bmsg2"></small></div>`;
    const opts = k => Object.entries(CL).map(([c, n]) => `<option value="${c}"${c === k ? " selected" : ""}>${n}</option>`).join("");
    $("bdet").innerHTML = `<div class="grid" style="margin-top:16px"><section class="p"><h3>DRE do período</h3>${T3(["Linha", "Valor", "% da receita líquida"], tb.dre)}</section>
      <section class="p"><h3>Balanço patrimonial</h3>${T3(["Grupo", "Valor", "% do ativo"], tb.bal)}</section></div>
      <section class="p" style="margin-top:16px"><h3>Indicadores</h3>${T3(["Indicador", "Valor", "Leitura"], tb.ind)}
      <p class="note">Leituras são referências gerais e variam por setor. Prazos médios usam ${m.meses * 30} dias; o PMP usa o custo no lugar das compras.</p></section>
      <details class="p" style="margin-top:16px"><summary><b>Classificação das contas</b> (${m.linhas.length} analíticas; ajuste se algo caiu no grupo errado)</summary>
      <div class="scroll" style="margin-top:10px"><table class="mem"><thead><tr><th>Código</th><th>Conta</th><th>Saldo</th><th>Grupo</th></tr></thead><tbody>${m.linhas.map(l => `<tr><td>${esc(l.c)}</td><td>${esc(l.d)}${l.contra ? ` <small>${dica("Conta redutora", "redutora")}</small>` : ""}</td><td>${sinal(l.nat)}</td><td><select data-c="${esc(l.c)}" aria-label="Grupo de ${esc(l.d)}">${opts(l.cl)}</select>${l.cl !== l.auto ? " <small>ajustado</small>" : ""}</td></tr>`).join("")}</tbody></table></div></details>`;
    // dicas nos nomes dos indicadores
    for (const td of document.querySelectorAll("#bdet table.mem tbody tr td:first-child")) { const k = QI[td.textContent]; if (k) td.innerHTML = dica(k, td.textContent); }
    $("bdet").querySelector("details tbody").addEventListener("change", e => { const s = e.target.closest("select[data-c]"); if (s) { st.ajustes[s.dataset.c] = s.value; pintar(); $("bdet").querySelector("details").open = true; } });
    const meta = () => ({ tipo: "Análise do balancete", especialista: "Rafael · Controladoria", pedido: "", data: Rel.dataHoje() });
    const gerar = fmt => async () => {
      const b = fmt === "docx" ? $("bw") : $("bp"), t = b.textContent; b.disabled = true; b.textContent = "Gerando…"; $("bmsg2").textContent = "";
      try { const o = Rel.normalizar(relatorio()); await Rel.baixar(Rel.arquivo(o) + "." + fmt, fmt === "docx" ? await Rel.docx(o, meta()) : await Rel.pdf(o, meta())); $("bmsg2").textContent = fmt === "docx" ? "Word gerado." : "PDF gerado."; }
      catch (e) { $("bmsg2").textContent = e && e.code === "indisponivel" ? "Baixar não está disponível aqui; use Copiar tabelas." : "Não deu para gerar o arquivo agora."; }
      finally { b.disabled = false; b.textContent = t; }
    };
    $("bw").onclick = gerar("docx"); $("bp").onclick = gerar("pdf");
    $("bv").onclick = () => { const o = Rel.normalizar(relatorio()); $("brel").innerHTML = Rel.html(o, meta()); Rel.desenhar($("brel"), o); $("brel").scrollIntoView({ block: "start" }); };
    $("bc").onclick = async () => { const t = [["DRE", "Valor", "% RL"], ...tb.dre, [], ["Balanço", "Valor", "% ativo"], ...tb.bal, [], ["Indicador", "Valor", "Leitura"], ...tb.ind].map(r => r.join("\t")).join("\n");
      try { await navigator.clipboard.writeText(t); $("bmsg2").textContent = "Tabelas copiadas: cole no Excel."; } catch (e) { $("bmsg2").textContent = "Não deu para copiar aqui."; } };
  }

  function relatorio() {
    const m = st.m, { G, R, I, T } = m, tb = tabelas(m), L = leituras(m), emp = ($("bemp").value || "").trim();
    const rec = [], ver = ["Classificação automática das contas (confira a tabela de classificação no app)", "Contas redutoras identificadas pelo nome: depreciação e amortização acumuladas, perdas estimadas, (-)"];
    if (I.lc != null && I.lc < 1) rec.push("Reforçar o capital de giro: alongar dívida de curto prazo ou negociar prazo com fornecedores, porque o passivo circulante supera o ativo circulante.");
    if (I.dle != null && I.dle > 2.5) rec.push(`Acompanhar covenants: dívida líquida de ${num(I.dle, 2)}x o EBITDA anualizado já fica na faixa em que bancos costumam limitar.`);
    if (I.ciclo != null && I.ciclo > 60) rec.push(`Atacar o ciclo financeiro de ${Math.round(I.ciclo)} dias: prazo de recebimento (${Math.round(I.pmr)} dias) e de estocagem (${Math.round(I.pme)} dias) pesam no caixa.`);
    if (I.mebitda != null && I.mebitda < 0.08) rec.push("Revisar preços e custos: a margem EBITDA está baixa para sustentar investimento e dívida.");
    if (R.LL < 0) rec.push("Montar plano de retomada do resultado: o período fechou com prejuízo.");
    if (!rec.length) rec.push("Manter o acompanhamento mensal dos indicadores e comparar com o orçamento e com empresas do setor.");
    if (Math.abs(R.dif) > 1) ver.unshift(`Diferença de ${brl(Math.abs(R.dif))} entre ativo e passivo + PL + resultado`);
    if (m.meses < 12) ver.push(`Período de ${m.meses} meses: ROE, ROA e dívida/EBITDA foram anualizados`);
    ver.push("Prazos médios aproximados (base de 30 dias por mês; PMP pelo custo, sem o dado de compras)");
    const analise = [
      `A receita líquida foi de ${brl(R.RL)}, com margem bruta de ${pct(I.mb)}, margem EBITDA de ${pct(I.mebitda)} e margem líquida de ${pct(I.ml)}. ${L.mebitda ? L.mebitda + "." : ""}`,
      `No balanço, o ativo total é ${brl(R.AT)}. A liquidez corrente é ${vx(I.lc)} (${(L.lc || "").toLowerCase()}) e a seca ${vx(I.ls)}. O endividamento é ${pct(I.eg)} do ativo, com ${pct(I.comp)} da dívida vencendo no curto prazo.`,
      `A dívida líquida é ${sinal(I.dl)}${I.dle != null && I.dl > 0 ? `, ${num(I.dle, 2)}x o EBITDA anualizado (${(L.dle || "").toLowerCase()})` : ""}. O ciclo financeiro é de ${dd(I.ciclo)}: recebe em ${dd(I.pmr)}, estoca por ${dd(I.pme)} e paga em ${dd(I.pmp)}. A necessidade de capital de giro é ${sinal(I.ncg)}.`,
      `O retorno sobre o patrimônio (ROE) é ${pct(I.roe)} e sobre o ativo (ROA) ${pct(I.roa)}${m.meses < 12 ? ", anualizados" : ""}.`].join("\n\n");
    const k = v => Math.round(v);
    return {
      titulo: "Análise do balancete" + (emp ? ": " + emp : ""),
      resumo: `Receita líquida de ${brl(R.RL)}, EBITDA de ${brl(R.EBITDA)} (${pct(I.mebitda)}) e lucro líquido de ${brl(R.LL)} (${pct(I.ml)}). Liquidez corrente de ${vx(I.lc)} e dívida líquida de ${sinal(I.dl)}${I.dle != null && I.dl > 0 ? ` (${num(I.dle, 2)}x o EBITDA)` : ""}.`,
      destaques: [{ rotulo: "Receita líquida", valor: brl(R.RL) }, { rotulo: "EBITDA", valor: brl(R.EBITDA) }, { rotulo: "Lucro líquido", valor: brl(R.LL) }, { rotulo: "Liquidez corrente", valor: vx(I.lc) }],
      analise,
      graficos: [
        { tipo: "barras", titulo: "Da receita ao lucro", unidade: "R$", rotulos: ["Receita líquida", "Lucro bruto", "EBITDA", "EBIT", "LAIR", "Lucro líquido"], series: [{ nome: "Valor", valores: [R.RL, R.LB, R.EBITDA, R.EBIT, R.LAIR, R.LL].map(k) }] },
        { tipo: "barras", titulo: "Estrutura do balanço", unidade: "R$", rotulos: ["Ativo circulante", "Ativo não circulante", "Passivo circulante", "Passivo não circulante", "Patrimônio líquido"], series: [{ nome: "Valor", valores: [G.AC, G.ANC, G.PC, G.PNC, R.PLf].map(k) }] },
        ...(I.pmr != null ? [{ tipo: "colunas", titulo: "Prazos médios", unidade: "dias", rotulos: ["Recebimento", "Estocagem", "Pagamento", "Ciclo financeiro"], series: [{ nome: "Dias", valores: [I.pmr, I.pme, I.pmp, I.ciclo].map(v => Math.round(v || 0)) }] }] : []),
      ],
      tabelas: [{ titulo: "DRE do período", colunas: ["Linha", "Valor", "% da receita líquida"], linhas: tb.dre },
        { titulo: "Balanço patrimonial", colunas: ["Grupo", "Valor", "% do ativo"], linhas: tb.bal },
        { titulo: "Indicadores", colunas: ["Indicador", "Valor", "Leitura"], linhas: tb.ind }],
      recomendacoes: rec, verificar: ver,
      glossario: ["Receita líquida", "EBITDA", "Liquidez corrente", "Liquidez seca", "Endividamento", "NCG", "Ciclo financeiro", "Dívida líquida / EBITDA", "ROE", "ROA", "Conta redutora"].map(t => ({ termo: t, significado: GLOSS[t] })),
      fontes: [{ nome: "Balancete informado pelo usuário, processado no navegador; estrutura do balanço e da DRE pela Lei 6.404/1976 (arts. 178 e 187) e CPC 26" }],
    };
  }

  async function lerArquivo(fl) {
    if (/\.(csv|txt)$/i.test(fl.name)) {
      let tx = await fl.text();
      if (tx.includes("�")) tx = new TextDecoder("windows-1252").decode(await fl.arrayBuffer());
      const l0 = tx.split(/\r?\n/)[0], sep = (l0.match(/;/g) || []).length >= (l0.match(/,/g) || []).length ? ";" : (l0.includes("\t") ? "\t" : ",");
      const sep2 = l0.includes("\t") && !l0.includes(";") ? "\t" : sep;
      return tx.split(/\r?\n/).filter(l => l.trim()).map(l => { const out = []; let cur = "", qd = false;
        for (const ch of l) { if (ch === '"') qd = !qd; else if (ch === sep2 && !qd) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out.map(c => c.trim()); });
    }
    if (!window.XLSX) await new Promise((ok, er) => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; s.integrity = "sha512-r22gChDnGvBylk90+2e/ycr3RVrDi8DIOkIGNhJlKfuyQM4tIRAI062MaV8sfjQKYVGjOBaZBOA87z+IhZE9DA=="; s.crossOrigin = "anonymous"; s.referrerPolicy = "no-referrer"; s.onload = ok; s.onerror = er; document.head.appendChild(s); });
    const wb = XLSX.read(await fl.arrayBuffer());
    return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false });
  }
  function carregar(rows, nome) {
    try { st = { base: interpretar(rows), ajustes: {}, nome }; const c = st.base.colunas;
      $("bmsg").textContent = `${nome}: ${st.base.contas.length} contas lidas (código: "${c.codigo}", descrição: "${c.descricao}", saldo: "${c.saldo}"). Nada foi enviado nem guardado.`;
      pintar(); }
    catch (e) { st = null; $("bmsg").textContent = "Não deu para ler o balancete: " + (e.message || "formato não reconhecido") + " Confira se há colunas de código, descrição e saldo."; }
  }
  function on() {
    st = null;
    $("bup").addEventListener("change", async e => { const fl = e.target.files[0]; if (!fl) return; $("bmsg").textContent = "Lendo o balancete…";
      try { carregar(await lerArquivo(fl), fl.name); } catch (err) { $("bmsg").textContent = "Não deu para abrir o arquivo."; } e.target.value = ""; });
    $("bex").addEventListener("click", () => { $("bemp").value = "Estruturas Exemplo Ltda · jan a dez/2025"; $("bmes").value = 12; carregar(EXEMPLO, "Exemplo"); });
    $("bmes").addEventListener("input", () => pintar());
  }
  const usar = u => ({ $, esc, brl, num, dica, glossario } = u);
  window.BAL = { html, on, usar, GLOSS, _interpretar: interpretar, _montar: montar, _exemplo: EXEMPLO,
    ultimo: () => st && st.m ? { m: st.m, empresa: ($("bemp") && $("bemp").value) || st.ultimaEmpresa || "" } : null };
})();
