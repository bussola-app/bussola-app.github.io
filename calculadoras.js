/* Bússola: calculadoras financeiras da equipe (mesmas contas dos scripts das skills).
   - Empréstimo pelo CET com IOF e VPL/TIR (Helena · CFO; cfo-br/scripts/cfo.py)
   - Preço pelo markup divisor (Otávio · Custos; custos-br/scripts/custos.py)
   - Salário líquido e custo do empregado (Fernanda · RH; folha-br/scripts/folha.py, tabelas de 2026)
   - Rescisão (Fernanda · RH; custo-demissao-calculator, com as tabelas de 2026 e as regras abaixo)
   Recebe os utilitários do index.html por CALC.usar(). Tudo roda no navegador. */
(function () {
  "use strict";
  let $, esc, brl, num, dica, glossario, q, lerPainelDados;

  /* ---------- tabelas de 2026 (folha-br/assets/tabelas-2026.json) ---------- */
  const TAB = {
    ano: 2026, salario_minimo: 1621.00,
    inss: [[1621.00, 0.075], [2902.84, 0.09], [4354.27, 0.12], [8475.55, 0.14]],
    irrf: [[2428.80, 0, 0], [2826.65, 0.075, 182.16], [3751.05, 0.15, 394.16], [4664.68, 0.225, 675.49], [null, 0.275, 908.73]],
    irrf_dependente: 189.59, irrf_desconto_simplificado: 607.20,
    irrf_reducao: { isento_ate: 5000.00, reducao_ate: 7350.00, constante: 978.62, fator: 0.133145 }, fgts: 0.08,
    fontes: "Salário mínimo: Decreto 12.797/2025; INSS: Portaria Interministerial MPS/MF 13/2026; IRRF: Lei 15.191/2025 e Lei 15.270/2025 (redução até R$ 7.350)",
  };
  const r2 = v => Math.round(v * 100) / 100;
  function inss(base) { let t = 0, ant = 0; for (const [teto, a] of TAB.inss) { if (base <= ant) break; t += (Math.min(base, teto) - ant) * a; ant = teto; } return r2(t); }
  function irrf(bruto, inssV, dep, reducao = true) {
    const legal = inssV + dep * TAB.irrf_dependente, simp = TAB.irrf_desconto_simplificado;
    const [ded, modo] = simp > legal ? [simp, "simplificado"] : [legal, "INSS e dependentes"];
    const base = Math.max(0, bruto - ded); let imp = 0;
    for (const [teto, a, p] of TAB.irrf) if (teto == null || base <= teto) { imp = Math.max(0, base * a - p); break; }
    if (reducao) { const r = TAB.irrf_reducao; const red = bruto <= r.isento_ate ? imp : bruto <= r.reducao_ate ? Math.max(0, r.constante - r.fator * bruto) : 0; imp = Math.max(0, imp - red); }
    return [r2(imp), modo];
  }

  /* ---------- utilitários da tela ---------- */
  const P = (id, d) => { const e = $(id); if (!e) return d; const v = parseFloat(String(e.value).replace(",", ".")); return isNaN(v) ? d : v; };
  const pc = (v, c = 2) => v == null || !isFinite(v) ? "—" : num(v * 100, c) + "%";
  const inp = (id, rot, val, extra = "") => `<label><span>${rot}</span><input id="${id}" type="number" step="any" value="${val}"${extra}></label>`;
  const T3 = (cols, rows) => `<div class="scroll"><table class="mem"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const barra = x => { const p = "k" + x; return `<div class="relbar" style="margin:12px 0 0"><button type="button" id="${p}v">Ver relatório</button><button type="button" id="${p}w">Relatório em Word</button><button type="button" id="${p}p">Relatório em PDF</button><button type="button" class="g" id="${p}c">Copiar tabela</button><small id="${p}m"></small></div>`; };
  const caixa = x => `<div id="k${x}r" style="margin-top:16px"></div>`;
  function ligar(x, rel, meta, tabela) {
    const p = "k" + x;
    const M = () => Object.assign({ pedido: "", data: Rel.dataHoje() }, meta);
    const gerar = fmt => async () => {
      const b = $(p + (fmt === "docx" ? "w" : "p")), t = b.textContent; b.disabled = true; b.textContent = "Gerando…"; $(p + "m").textContent = "";
      try { const o = Rel.normalizar(rel()); await Rel.baixar(Rel.arquivo(o) + "." + fmt, fmt === "docx" ? await Rel.docx(o, M()) : await Rel.pdf(o, M())); $(p + "m").textContent = fmt === "docx" ? "Word gerado." : "PDF gerado."; }
      catch (e) { $(p + "m").textContent = e && e.code === "indisponivel" ? "Baixar não está disponível aqui; use Copiar tabela." : "Não deu para gerar o arquivo agora."; }
      finally { b.disabled = false; b.textContent = t; }
    };
    $(p + "w").onclick = gerar("docx"); $(p + "p").onclick = gerar("pdf");
    $(p + "v").onclick = () => { const o = Rel.normalizar(rel()), box = $(p + "r"); box.innerHTML = Rel.html(o, M()); Rel.desenhar(box, o); box.scrollIntoView({ block: "start" }); };
    $(p + "c").onclick = async () => { try { await navigator.clipboard.writeText(tabela().map(r => r.join("\t")).join("\n")); $(p + "m").textContent = "Tabela copiada: cole no Excel."; } catch (e) { $(p + "m").textContent = "Não deu para copiar aqui."; } };
  }
  const G = t => ({ termo: t, significado: GLOSS[t] });

  const GLOSS = {
    "CET": "Custo Efetivo Total: a taxa que iguala o dinheiro que entra de fato (valor menos IOF e tarifas) às parcelas pagas. É o número para comparar propostas, não a taxa nominal.",
    "IOF": "Imposto sobre Operações Financeiras. No crédito à empresa: alíquota diária sobre o principal de cada parcela (até 365 dias) mais uma alíquota fixa sobre o valor.",
    "Price": "Sistema de parcelas iguais: no começo paga mais juros, no fim mais amortização.",
    "SAC": "Sistema de Amortização Constante: amortização igual todo mês e parcelas decrescentes; paga menos juros no total.",
    "CDI + spread": "Taxa pós-fixada: o CDI do período mais um adicional do banco. O app usa o CDI atual do painel como estimativa.",
    "VPL": "Valor presente líquido: soma dos fluxos trazidos a valor de hoje pela taxa mínima, menos o investimento. Positivo = o projeto cria valor.",
    "TIR": "Taxa interna de retorno: a taxa em que o VPL é zero. Compare com a taxa mínima de atratividade.",
    "TMA": "Taxa mínima de atratividade: o retorno mínimo exigido (custo de capital ou o que se ganharia na melhor alternativa).",
    "Payback": "Tempo para recuperar o investimento. O descontado usa os fluxos trazidos a valor presente.",
    "Índice de lucratividade": "Valor presente dos fluxos dividido pelo investimento. Acima de 1, o projeto se paga com folga.",
    "Markup divisor": "Preço = custo ÷ (1 − soma dos percentuais sobre o preço). Garante que tributos, despesas e margem saiam do preço final.",
    "Tributo por dentro": "Tributo que faz parte do próprio preço (ICMS, PIS, COFINS, ISS, Simples). Entra no divisor.",
    "Tributo por fora": "Tributo somado ao preço (IPI; a partir de 2027 CBS e IBS). Não entra no divisor.",
    "Tema 69": "Decisão do STF (RE 574.706): o ICMS não compõe a base de PIS e COFINS. Por isso PIS e COFINS incidem sobre o preço sem o ICMS.",
    "Encargos patronais": "Contribuições da empresa sobre a folha: INSS 20%, RAT/FAP (1% a 3%) e terceiros (cerca de 5,8%). No Simples (anexos I a III e V) ficam no DAS.",
    "Desconto simplificado": "Dedução opcional no IRRF mensal (R$ 607,20 em 2026) no lugar de INSS e dependentes; vale a que for maior.",
    "Redução do IRRF": "Lei 15.270/2025: isenção para rendimentos até R$ 5.000 e redução gradual até R$ 7.350 por mês.",
    "Aviso prévio proporcional": "30 dias mais 3 por ano completo de casa, até 90 dias (Lei 12.506/2011). No pedido de demissão, o empregado deve 30 dias.",
    "Projeção do aviso": "O aviso indenizado conta como tempo de serviço (CLT, art. 487, §1º): soma avos de 13º e de férias.",
    "Multa do FGTS": "40% do saldo do FGTS na dispensa sem justa causa (20% no acordo do art. 484-A). Paga pela empresa por guia, direto na conta do FGTS.",
    "Saldo de salário": "Dias trabalhados no mês da saída, pelo salário dividido por 30.",
    "Avos": "Fração de 1/12 por mês trabalhado; conta o mês com 15 dias ou mais.",
  };

  /* ================= 1. empréstimo: CET com IOF ================= */
  function parcelas(valor, n, i, sist) { const out = []; let saldo = valor; const pmt = i ? valor * i / (1 - (1 + i) ** -n) : valor / n;
    for (let k = 0; k < n; k++) { const j = saldo * i, am = sist === "sac" ? valor / n : pmt - j; out.push([am, j]); saldo -= am; } return out; }
  function tirm(liq, pag) { let lo = -0.99, hi = 1; for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2, vp = pag.reduce((s, p, i) => s + p / (1 + m) ** (i + 1), 0); if (vp > liq) lo = m; else hi = m; } return (lo + hi) / 2; }
  let cdiAtual = null;
  const emp = {
    id: "emprestimo", rotulo: "Empréstimo: CET com IOF · Helena",
    html: () => `<section class="p"><h3>Comparar propostas de empréstimo pelo ${dica("CET")}</h3>
      <div class="f">${inp("ev", "Valor contratado (R$)", 1000000)}${inp("eiod", "IOF diário (% ao dia)", 0.0082)}${inp("eioa", "IOF adicional (% sobre o valor)", 0.95)}</div>
      <p class="note" id="ecdi"></p>
      <div class="scroll"><table class="mem"><thead><tr><th>Proposta</th><th>Prazo (meses)</th><th>Taxa</th><th>Tipo da taxa</th><th>Sistema</th><th>Tarifas (R$)</th></tr></thead><tbody>
      ${[["Banco A", 24, 1.45, "pre", "price", 3500], ["Banco B", 24, 4.5, "cdi", "sac", 0], ["", 36, 0, "pre", "price", 0]].map((p, k) => `<tr>
        <td><input id="en${k}" type="text" value="${p[0]}" placeholder="Opcional" aria-label="Nome da proposta ${k + 1}"></td><td><input id="em${k}" type="number" value="${p[1]}" aria-label="Prazo"></td>
        <td><input id="et${k}" type="number" step="any" value="${p[2]}" aria-label="Taxa"></td>
        <td><select id="ek${k}" aria-label="Tipo da taxa"><option value="pre"${p[3] === "pre" ? " selected" : ""}>% ao mês (prefixada)</option><option value="cdi"${p[3] === "cdi" ? " selected" : ""}>CDI + % ao ano</option></select></td>
        <td><select id="es${k}" aria-label="Sistema"><option value="price"${p[4] === "price" ? " selected" : ""}>Price</option><option value="sac"${p[4] === "sac" ? " selected" : ""}>SAC</option></select></td>
        <td><input id="ef${k}" type="number" step="any" value="${p[5]}" aria-label="Tarifas"></td></tr>`).join("")}</tbody></table></div>
      <p class="note">Linha sem nome fica de fora. IOF de crédito para empresa: ${dica("IOF", "0,0082% ao dia + 0,95%")} [VERIFICAR alíquota vigente; pessoa física e Simples têm outras].</p></section>
      <section class="p" style="margin-top:16px" aria-live="polite"><h3>Resultado</h3><div id="eo"></div>${barra("e")}
      ${glossario(["CET", "IOF", "Price", "SAC", "CDI + spread"])}</section>${caixa("e")}`,
    calc() {
      const V = P("ev", 0), iod = P("eiod", 0) / 100, ioa = P("eioa", 0) / 100, L = [];
      for (let k = 0; k < 3; k++) {
        const nome = ($("en" + k).value || "").trim(), n = Math.round(P("em" + k, 0)), tx = P("et" + k, 0), tipo = $("ek" + k).value, sist = $("es" + k).value, tar = P("ef" + k, 0);
        if (!nome || n <= 0 || V <= 0) continue;
        let i, rot;
        if (tipo === "cdi") { const cdi = cdiAtual ?? 0; const aa = (1 + cdi / 100) * (1 + tx / 100) - 1; i = (1 + aa) ** (1 / 12) - 1; rot = `CDI (${num(cdi)}%) + ${num(tx)}% a.a.`; }
        else { i = tx / 100; rot = num(tx) + "% a.m."; }
        const fl = parcelas(V, n, i, sist);
        const iof = fl.reduce((s, [am], k2) => s + am * iod * Math.min(30 * (k2 + 1), 365), 0) + V * ioa;
        const liq = V - iof - tar, pag = fl.map(([a, j]) => a + j), cet = tirm(liq, pag);
        L.push({ nome, rot, sist: sist.toUpperCase(), p1: pag[0], pn: pag[n - 1], juros: fl.reduce((s, [, j]) => s + j, 0), iof, tar, liq, cet, cetA: (1 + cet) ** 12 - 1, total: pag.reduce((a, b) => a + b, 0), i });
      }
      return { V, L };
    },
    tabela(r) { return [["Proposta", "Taxa", "Sistema", "1ª parcela", "Última parcela", "Juros totais", "IOF", "Tarifas", "Líquido recebido", "CET a.m.", "CET a.a."],
      ...r.L.map(l => [l.nome, l.rot, l.sist, brl(l.p1), brl(l.pn), brl(l.juros), brl(l.iof), brl(l.tar), brl(l.liq), pc(l.cet), pc(l.cetA)])]; },
    pintar() {
      const r = this.calc(), t = this.tabela(r);
      if (!r.L.length) { $("eo").innerHTML = `<p class="sub">Preencha valor e ao menos uma proposta com nome.</p>`; return; }
      const best = r.L.reduce((a, b) => b.cet < a.cet ? b : a);
      $("eo").innerHTML = `<p class="big">${esc(best.nome)}: CET ${pc(best.cet)} a.m.</p><p class="sub">${pc(best.cetA)} ao ano. ${r.L.length > 1 ? "Menor custo efetivo entre as propostas." : ""}</p>${T3(t[0], t.slice(1))}`;
    },
    rel() {
      const r = this.calc(), t = this.tabela(r), best = r.L.reduce((a, b) => b.cet < a.cet ? b : a), pior = r.L.reduce((a, b) => b.cet > a.cet ? b : a);
      return { titulo: "Empréstimo: comparação pelo CET", resumo: `Para ${brl(r.V)}, a proposta de menor custo efetivo é ${best.nome}, com CET de ${pc(best.cet)} ao mês (${pc(best.cetA)} ao ano). Do valor contratado, entram de fato ${brl(best.liq)} depois de IOF e tarifas.`,
        destaques: [{ rotulo: "Melhor proposta", valor: best.nome }, { rotulo: "CET a.m.", valor: pc(best.cet) }, { rotulo: "CET a.a.", valor: pc(best.cetA) }, { rotulo: "Líquido recebido", valor: brl(best.liq) }],
        analise: r.L.map(l => `${l.nome}: taxa ${l.rot}, ${l.sist}, parcelas de ${brl(l.p1)}${l.p1 !== l.pn ? " a " + brl(l.pn) : ""}. Juros de ${brl(l.juros)}, IOF de ${brl(l.iof)} e tarifas de ${brl(l.tar)}; CET de ${pc(l.cet)} a.m.`).join("\n\n") + (r.L.length > 1 ? `\n\nA diferença entre a melhor e a pior proposta é de ${num((pior.cet - best.cet) * 100, 2)} ponto percentual ao mês no CET e de ${brl(pior.total - best.total)} no total pago.` : ""),
        graficos: [{ tipo: "colunas", titulo: "CET ao ano por proposta", unidade: "%", rotulos: r.L.map(l => l.nome), series: [{ nome: "CET a.a.", valores: r.L.map(l => r2(l.cetA * 100)) }] }],
        tabela: { titulo: "Propostas", colunas: t[0], linhas: t.slice(1) },
        recomendacoes: ["Negociar pelo CET, não pela taxa nominal: tarifas e IOF mudam a ordem das propostas.", "Em taxa pós-fixada (CDI), simular cenários de juros: o CET usa o CDI de hoje."],
        verificar: ["Alíquotas de IOF vigentes para o tipo de tomador", "Tarifas, seguros e garantias exigidos em cada proposta", "CDI usado na simulação das taxas pós-fixadas"],
        glossario: ["CET", "IOF", "Price", "SAC", "CDI + spread"].map(G), fontes: [{ nome: "Cálculo da cfo-br (Bússola); IOF: Decreto 6.306/2007 e alterações" }] };
    },
    on() {
      const go = () => this.pintar();
      lerPainelDados().then(d => { if (!$("ecdi")) return; const c = d && d.indicadores && (d.indicadores.itens || []).find(x => x.id === "CDI"); cdiAtual = c ? c.valor : null;
        $("ecdi").innerHTML = cdiAtual != null ? `CDI usado nas taxas pós-fixadas: ${num(cdiAtual)}% ao ano (Banco Central, ${esc(c.ref)}).` : `CDI do painel indisponível: as taxas "CDI +" usam 0% de CDI. Prefira a taxa prefixada.`; go(); });
      for (const e of document.querySelectorAll("#tw input, #tw select")) e.addEventListener("input", go);
      ligar("e", () => this.rel(), { tipo: "Empréstimo", especialista: "Helena · CFO" }, () => this.tabela(this.calc())); go();
    },
  };

  /* ================= 2. investimento: VPL, TIR e payback ================= */
  const inv = {
    id: "investimento", rotulo: "Investimento: VPL, TIR e payback · Helena",
    html: () => `<section class="p"><h3>Viabilidade de um investimento</h3>
      <div class="f">${inp("ii", "Investimento inicial (R$)", 2000000)}${inp("it", "Taxa mínima de atratividade (% por período)", 15)}</div>
      <label style="display:block;margin-top:10px"><span>Fluxos de caixa por período (um por linha ou separados por ;)</span><textarea id="if" rows="4" style="width:100%">450000; 550000; 600000; 650000; 700000</textarea></label>
      <p class="note">Use o mesmo período na taxa e nos fluxos (ano com taxa anual, mês com taxa mensal).</p></section>
      <section class="p" style="margin-top:16px" aria-live="polite"><h3>Resultado</h3><div id="io"></div>${barra("i")}${glossario(["VPL", "TIR", "TMA", "Payback", "Índice de lucratividade"])}</section>${caixa("i")}`,
    calc() {
      const I = P("ii", 0), i = P("it", 0) / 100, fl = String($("if").value).split(/[;\n]/).map(x => x.trim()).filter(Boolean).map(x => { const v = parseFloat(x.replace(/\./g, "").replace(",", ".")); return isNaN(v) ? 0 : v; });
      const vp = fl.map((f, k) => f / (1 + i) ** (k + 1)), vpl = vp.reduce((a, b) => a + b, 0) - I;
      let lo = -0.99, hi = 10; for (let k = 0; k < 300; k++) { const m = (lo + hi) / 2, v = fl.reduce((s, f, j) => s + f / (1 + m) ** (j + 1), 0) - I; if (v > 0) lo = m; else hi = m; }
      const tir = fl.reduce((a, b) => a + b, 0) > I ? (lo + hi) / 2 : null;
      const pb = s => { let ac = -I; for (let k = 0; k < s.length; k++) { if (ac + s[k] >= 0) return k + (-ac) / s[k]; ac += s[k]; } return null; };
      const acum = []; let a = -I, ad = -I; fl.forEach((f, k) => { a += f; ad += vp[k]; acum.push([a, ad]); });
      return { I, i, fl, vp, vpl, tir, ps: pb(fl), pd: pb(vp), il: I ? vp.reduce((x, y) => x + y, 0) / I : null, acum };
    },
    tabela(r) { return [["Período", "Fluxo", "Valor presente", "Acumulado", "Acumulado descontado"], ["0", brl(-r.I), brl(-r.I), brl(-r.I), brl(-r.I)], ...r.fl.map((f, k) => [String(k + 1), brl(f), brl(r.vp[k]), brl(r.acum[k][0]), brl(r.acum[k][1])])]; },
    pintar() {
      const r = this.calc(); if (!r.fl.length || r.I <= 0) { $("io").innerHTML = `<p class="sub">Informe o investimento e os fluxos.</p>`; return; }
      const per = v => v == null ? "não se paga no prazo" : num(v, 2) + " períodos", t = this.tabela(r);
      $("io").innerHTML = `<p class="big" style="color:${r.vpl >= 0 ? "inherit" : "var(--hot)"}">VPL ${brl(r.vpl)}</p><p class="sub">${r.vpl > 0 ? "Aceitar: o projeto cria valor acima da taxa mínima." : "Rejeitar: não paga a taxa mínima."}</p>
        <div class="kpi"><div><span>${dica("TIR")}</span><b>${r.tir == null ? "abaixo de 0%" : pc(r.tir)}</b></div><div><span>${dica("Payback")} simples</span><b>${per(r.ps)}</b></div><div><span>Payback descontado</span><b>${per(r.pd)}</b></div><div><span>${dica("Índice de lucratividade")}</span><b>${r.il == null ? "—" : num(r.il, 2)}</b></div></div>${T3(t[0], t.slice(1))}`;
    },
    rel() {
      const r = this.calc(), t = this.tabela(r), per = v => v == null ? "não se paga no prazo" : num(v, 2) + " períodos";
      return { titulo: "Viabilidade do investimento", resumo: `Investimento de ${brl(r.I)} com ${r.fl.length} períodos de fluxo. VPL de ${brl(r.vpl)} a ${pc(r.i)} por período e TIR de ${r.tir == null ? "abaixo de 0%" : pc(r.tir)}: ${r.vpl > 0 ? "o projeto cria valor" : "o projeto não paga a taxa mínima"}.`,
        destaques: [{ rotulo: "VPL", valor: brl(r.vpl) }, { rotulo: "TIR", valor: r.tir == null ? "< 0%" : pc(r.tir) }, { rotulo: "Payback descontado", valor: per(r.pd) }, { rotulo: "Índice de lucratividade", valor: r.il == null ? "—" : num(r.il, 2) }],
        analise: `Trazidos a valor presente pela taxa mínima de ${pc(r.i)}, os fluxos somam ${brl(r.vpl + r.I)}, contra ${brl(r.I)} investidos. ${r.tir != null ? `A TIR de ${pc(r.tir)} ${r.tir > r.i ? "supera" : "fica abaixo d"}a taxa mínima.` : ""}\n\nO investimento volta em ${per(r.ps)} sem desconto e em ${per(r.pd)} considerando o custo do dinheiro.`,
        graficos: [{ tipo: "linha", titulo: "Caixa acumulado", unidade: "R$", rotulos: ["0", ...r.fl.map((_, k) => String(k + 1))], series: [{ nome: "Acumulado", valores: [-r.I, ...r.acum.map(x => Math.round(x[0]))] }, { nome: "Acumulado descontado", valores: [-r.I, ...r.acum.map(x => Math.round(x[1]))] }] }],
        tabela: { titulo: "Fluxo do projeto", colunas: t[0], linhas: t.slice(1) },
        recomendacoes: [r.vpl > 0 ? "Testar a sensibilidade: refazer com fluxos 10% e 20% menores e com taxa maior." : "Rever premissas de receita, custo e prazo antes de descartar; ou buscar alternativa com retorno maior."],
        verificar: ["Fluxos de caixa (não lucro contábil), incluindo impostos e capital de giro", "Taxa mínima no mesmo período dos fluxos", "Valor residual ao fim do horizonte, se houver"],
        glossario: ["VPL", "TIR", "TMA", "Payback", "Índice de lucratividade"].map(G), fontes: [{ nome: "Cálculo da cfo-br (Bússola)" }] };
    },
    on() { const go = () => this.pintar(); for (const e of document.querySelectorAll("#tw input, #tw textarea")) e.addEventListener("input", go); ligar("i", () => this.rel(), { tipo: "Investimento", especialista: "Helena · CFO" }, () => this.tabela(this.calc())); go(); },
  };

  /* ================= 3. preço pelo markup divisor ================= */
  const pre = {
    id: "preco", rotulo: "Preço de venda pelo markup · Otávio",
    html: () => `<section class="p"><h3>Formação de preço pelo ${dica("Markup divisor", "markup divisor")}</h3>
      <div class="f">${inp("pc", "Custo unitário (R$)", 100)}<label><span>Regime</span><select id="pr"><option value="normal">Lucro Real ou Presumido</option><option value="simples">Simples Nacional</option></select></label></div>
      <fieldset><legend>${dica("Tributo por dentro", "Tributos por dentro")} (% sobre o preço)</legend><div class="f w3">
        <span class="pn" style="display:contents">${inp("pi", "ICMS", 18)}${inp("pp", "PIS", 1.65)}${inp("pf", "COFINS", 7.6)}${inp("ps", "ISS", 0)}</span>
        <span class="ps" style="display:contents" hidden>${inp("pd", "Alíquota efetiva do Simples (DAS)", 8)}</span></div>
        <div class="chk pn"><label><input id="pt" type="checkbox" checked>PIS e COFINS sem o ICMS na base (${dica("Tema 69")})</label></div></fieldset>
      <fieldset><legend>Despesas e margem (% sobre o preço)</legend><div class="f w3">${inp("pco", "Comissão", 3)}${inp("pfr", "Frete e despesas de venda", 2)}${inp("pdf", "Despesas fixas rateadas", 10)}${inp("pm", "Margem de lucro desejada", 12)}</div></fieldset>
      <fieldset><legend>${dica("Tributo por fora", "Tributos por fora")} (% somados ao preço)</legend><div class="f w3">${inp("pipi", "IPI", 0)}${inp("pcbs", "CBS (a partir de 2027)", 0)}${inp("pibs", "IBS (a partir de 2027)", 0)}</div>
        <p class="note">Em 2027 a CBS substitui PIS e COFINS: zere PIS e COFINS e informe a CBS e o IBS (0,1%) aqui.</p></fieldset></section>
      <section class="p" style="margin-top:16px" aria-live="polite"><h3>Preço</h3><div id="po"></div>${barra("p")}${glossario(["Markup divisor", "Tributo por dentro", "Tributo por fora", "Tema 69"])}</section>${caixa("p")}`,
    calc() {
      const c = P("pc", 0), simples = $("pr").value === "simples", L = [];
      if (simples) L.push(["DAS (Simples)", P("pd", 0) / 100]);
      else { const icms = P("pi", 0) / 100, f = $("pt").checked ? 1 - icms : 1; if (icms) L.push(["ICMS", icms]); if (P("ps", 0)) L.push(["ISS", P("ps", 0) / 100]);
        if (P("pp", 0)) L.push(["PIS" + (f < 1 ? " (sem ICMS na base)" : ""), P("pp", 0) / 100 * f]); if (P("pf", 0)) L.push(["COFINS" + (f < 1 ? " (sem ICMS na base)" : ""), P("pf", 0) / 100 * f]); }
      for (const [id, n] of [["pco", "Comissão"], ["pfr", "Frete e despesas de venda"], ["pdf", "Despesas fixas rateadas"], ["pm", "Margem de lucro"]]) if (P(id, 0)) L.push([n, P(id, 0) / 100]);
      const soma = L.reduce((s, x) => s + x[1], 0), div = 1 - soma, preco = div > 0 ? c / div : null;
      const fora = [["IPI", P("pipi", 0) / 100], ["CBS", P("pcbs", 0) / 100], ["IBS", P("pibs", 0) / 100]].filter(x => x[1]);
      return { c, L, soma, div, preco, fora, total: preco == null ? null : preco * (1 + fora.reduce((s, x) => s + x[1], 0)), simples };
    },
    tabela(r) { return [["Item", "% do preço", "Valor"], ["Custo", pc(r.c / r.preco), brl(r.c)], ...r.L.map(([n, p]) => [n, pc(p), brl(r.preco * p)]), ["Preço de venda", "100,00%", brl(r.preco)], ...r.fora.map(([n, p]) => [n + " (por fora)", pc(p), brl(r.preco * p)]), ...(r.fora.length ? [["Total ao cliente", "", brl(r.total)]] : [])]; },
    pintar() {
      const simples = $("pr").value === "simples"; for (const e of document.querySelectorAll("#tw .pn")) e.hidden = simples; for (const e of document.querySelectorAll("#tw .ps")) e.hidden = !simples;
      const r = this.calc(); if (!r.preco) { $("po").innerHTML = `<p class="sub" style="color:var(--hot)">A soma dos percentuais (${pc(r.soma)}) chega a 100% ou mais: não existe preço que cubra tudo. Reduza margem ou despesas.</p>`; return; }
      const t = this.tabela(r);
      $("po").innerHTML = `<p class="big">${brl(r.preco)}</p><p class="sub">Divisor ${num(r.div, 4)} · multiplicador ${num(1 / r.div, 4)} sobre o custo${r.fora.length ? ` · com tributos por fora: ${brl(r.total)}` : ""}.</p>${T3(t[0], t.slice(1))}`;
    },
    rel() {
      const r = this.calc(), t = this.tabela(r), trib = r.L.filter(([n]) => /ICMS|ISS|PIS|COFINS|DAS/.test(n)).reduce((s, x) => s + x[1], 0), mg = (r.L.find(([n]) => n === "Margem de lucro") || [0, 0])[1];
      return { titulo: "Formação do preço de venda", resumo: `Com custo de ${brl(r.c)}, o preço que cobre tributos, despesas e a margem desejada é ${brl(r.preco)} (multiplicador ${num(1 / r.div, 4)}).${r.fora.length ? ` Com os tributos por fora, o cliente paga ${brl(r.total)}.` : ""}`,
        destaques: [{ rotulo: "Preço de venda", valor: brl(r.preco) }, { rotulo: "Multiplicador", valor: num(1 / r.div, 4) }, { rotulo: "Tributos por dentro", valor: pc(trib) }, { rotulo: "Margem de lucro", valor: pc(mg) }],
        analise: `Os percentuais sobre o preço somam ${pc(r.soma)}: tributos por dentro de ${pc(trib)}, despesas variáveis e fixas e a margem de ${pc(mg)}. O custo representa ${pc(r.c / r.preco)} do preço.${!r.simples && $("pt").checked ? "\n\nPIS e COFINS foram calculados sem o ICMS na base, conforme o Tema 69 do STF." : ""}\n\nUm desconto de 5% sobre este preço reduz a margem para cerca de ${pc(mg - 0.05 * (1 - trib))}, porque os tributos por dentro caem junto com o preço.`,
        graficos: [{ tipo: "barras", titulo: "Composição do preço", unidade: "R$", rotulos: ["Custo", ...r.L.map(x => x[0])], series: [{ nome: "Valor", valores: [r.c, ...r.L.map(x => r2(r.preco * x[1]))] }] }],
        tabela: { titulo: "Decomposição do preço", colunas: t[0], linhas: t.slice(1) },
        recomendacoes: ["Comparar com o preço de mercado: se ficar acima, atacar custo e despesas fixas antes da margem.", "Refazer o cálculo na mudança para 2027 (CBS e IBS por fora, sem PIS e COFINS)."],
        verificar: ["Alíquotas de ICMS (interna ou interestadual, benefícios) e de ISS do município", "Regime de PIS e COFINS (cumulativo 0,65% + 3% ou não cumulativo 1,65% + 7,6%)", "Base do IPI e das CBS/IBS no caso concreto"],
        glossario: ["Markup divisor", "Tributo por dentro", "Tributo por fora", "Tema 69"].map(G), fontes: [{ nome: "Cálculo da custos-br (Bússola); Tema 69 do STF (RE 574.706)" }] };
    },
    on() { const go = () => this.pintar(); for (const e of document.querySelectorAll("#tw input, #tw select")) e.addEventListener("input", go); ligar("p", () => this.rel(), { tipo: "Formação de preço", especialista: "Otávio · Custos" }, () => this.tabela(this.calc())); go(); },
  };

  /* ================= 4. salário líquido e custo do empregado ================= */
  const fol = {
    id: "folha", rotulo: "Salário líquido e custo do empregado · Fernanda",
    html: () => `<section class="p"><h3>Salário e custo do empregado (tabelas de ${TAB.ano})</h3>
      <div class="f">${inp("fs", "Salário (R$)", 8000)}${inp("fa", "Adicionais do mês (R$)", 0)}${inp("fd", "Dependentes para o IR", 1, ' step="1" min="0"')}</div>
      <div class="f">${inp("fe", "Encargos patronais (%)", 27.8)}${inp("fb", "Benefícios por mês (R$)", 1200)}${inp("fh", "Horas por mês", 220)}</div>
      <p class="note">${dica("Encargos patronais", "Encargos patronais")}: INSS 20% + RAT 2% + terceiros 5,8% = 27,8% (padrão). No Simples (anexos I a III e V), use 0.</p></section>
      <section class="p" style="margin-top:16px" aria-live="polite"><h3>Resultado</h3><div id="fo"></div>${barra("f")}${glossario(["Encargos patronais", "Desconto simplificado", "Redução do IRRF"])}</section>${caixa("f")}`,
    calc() {
      const s = P("fs", 0), ad = P("fa", 0), dep = Math.max(0, Math.round(P("fd", 0))), enc = P("fe", 0) / 100, ben = P("fb", 0), h = P("fh", 220) || 220, b = s + ad;
      const i = inss(b), [ir, modo] = irrf(b, i, dep), liq = b - i - ir;
      const fg = b * TAB.fgts, patr = b * enc, p13 = b / 12, pfer = b / 12 * 4 / 3, encp = (p13 + pfer) * (enc + TAB.fgts), total = b + fg + patr + p13 + pfer + encp + ben;
      return { s, ad, b, dep, i, ir, modo, liq, fg, patr, p13, pfer, encp, ben, total, h, enc };
    },
    tabela(r) { return [["Item", "Valor"], ["Salário bruto", brl(r.b)], ["(−) INSS (progressivo)", brl(-r.i)], [`(−) IRRF (dedução: ${r.modo})`, brl(-r.ir)], ["Salário líquido", brl(r.liq)],
      ["FGTS 8% (empresa)", brl(r.fg)], [`Encargos patronais (${num(r.enc * 100, 1)}%)`, brl(r.patr)], ["Provisão de 13º (1/12)", brl(r.p13)], ["Provisão de férias + 1/3", brl(r.pfer)],
      ["Encargos e FGTS sobre as provisões", brl(r.encp)], ["Benefícios", brl(r.ben)], ["Custo total por mês", brl(r.total)], ["Custo por hora", brl(r.total / r.h)], ["Custo sobre o salário", pc(r.total / r.b - 1, 1)]]; },
    pintar() {
      const r = this.calc(); if (r.b <= 0) { $("fo").innerHTML = `<p class="sub">Informe o salário.</p>`; return; }
      const t = this.tabela(r);
      $("fo").innerHTML = `<div class="kpi"><div><span>Salário líquido</span><b>${brl(r.liq)}</b></div><div><span>Custo total por mês</span><b>${brl(r.total)}</b></div><div><span>Custo por hora</span><b>${brl(r.total / r.h)}</b></div><div><span>Custo sobre o salário</span><b>${pc(r.total / r.b - 1, 1)}</b></div></div>${T3(t[0], t.slice(1))}`;
    },
    rel() {
      const r = this.calc(), t = this.tabela(r);
      return { titulo: `Salário e custo do empregado (${brl(r.b)})`, resumo: `Para um salário de ${brl(r.b)}, o empregado recebe ${brl(r.liq)} líquidos e a empresa gasta ${brl(r.total)} por mês, ${pc(r.total / r.b - 1, 1)} acima do salário, ou ${brl(r.total / r.h)} por hora.`,
        destaques: [{ rotulo: "Salário líquido", valor: brl(r.liq) }, { rotulo: "Custo mensal", valor: brl(r.total) }, { rotulo: "Custo por hora", valor: brl(r.total / r.h) }, { rotulo: "Sobre o salário", valor: pc(r.total / r.b - 1, 1) }],
        analise: `Descontos do empregado: INSS de ${brl(r.i)} (tabela progressiva) e IRRF de ${brl(r.ir)}, com dedução pelo ${r.modo} e a redução da Lei 15.270/2025.\n\nPara a empresa, além do salário entram FGTS de ${brl(r.fg)}, encargos patronais de ${brl(r.patr)}, provisões de 13º e férias de ${brl(r.p13 + r.pfer)} com seus encargos (${brl(r.encp)}) e benefícios de ${brl(r.ben)}.`,
        graficos: [{ tipo: "barras", titulo: "Composição do custo mensal", unidade: "R$", rotulos: ["Salário", "FGTS", "Encargos patronais", "13º e férias", "Encargos das provisões", "Benefícios"], series: [{ nome: "Valor", valores: [r.b, r.fg, r.patr, r.p13 + r.pfer, r.encp, r.ben].map(r2) }] }],
        tabela: { titulo: "Salário e custo", colunas: t[0], linhas: t.slice(1) },
        recomendacoes: ["Usar o custo por hora na formação de preço e no orçamento de mão de obra."],
        verificar: ["RAT/FAP e terceiros da atividade (o padrão é 27,8%)", "Desoneração da folha ou Simples, se a empresa tiver", "Benefícios com natureza salarial (entram na base de INSS e FGTS)"],
        glossario: ["Encargos patronais", "Desconto simplificado", "Redução do IRRF"].map(G), fontes: [{ nome: TAB.fontes }] };
    },
    on() { const go = () => this.pintar(); for (const e of document.querySelectorAll("#tw input")) e.addEventListener("input", go); ligar("f", () => this.rel(), { tipo: "Folha", especialista: "Fernanda · RH" }, () => this.tabela(this.calc())); go(); },
  };

  /* ================= 5. rescisão ================= */
  const D = s => { const [a, m, d] = String(s).split("-").map(Number); return new Date(Date.UTC(a, m - 1, d)); };
  const addDias = (d, n) => new Date(d.getTime() + n * 864e5);
  const fmtD = d => d.toISOString().slice(0, 10).split("-").reverse().join("/");
  function anosCompletos(a, b) { let y = b.getUTCFullYear() - a.getUTCFullYear(); if (b.getUTCMonth() < a.getUTCMonth() || (b.getUTCMonth() === a.getUTCMonth() && b.getUTCDate() < a.getUTCDate())) y--; return Math.max(0, y); }
  function mesesCheios(a, b) { return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth()) - (b.getUTCDate() < a.getUTCDate() ? 1 : 0); }
  // avos do 13º: meses do ano civil com 15 dias ou mais trabalhados, de max(admissão, 1º/jan) até o fim
  function avos13Ano(adm, fim, ano) {
    const ini = Math.max(adm.getTime(), Date.UTC(ano, 0, 1)), ate = Math.min(fim.getTime(), Date.UTC(ano, 11, 31)); let n = 0;
    if (ate < ini) return 0;
    for (let m = new Date(ini).getUTCMonth(); m <= new Date(ate).getUTCMonth(); m++) { const a = Date.UTC(ano, m, 1), z = Date.UTC(ano, m + 1, 0);
      if ((Math.min(z, ate) - Math.max(a, ini)) / 864e5 + 1 >= 15) n++; }
    return n;
  }
  // [[ano, avos], ...] do ano da saída até o fim da projeção do aviso
  function avos13(adm, dem, fim) { const L = []; for (let a = dem.getUTCFullYear(); a <= fim.getUTCFullYear(); a++) L.push([a, avos13Ano(adm, fim, a)]); return L; }
  // avos de férias: meses do período aquisitivo corrente, contando fração de 15 dias ou mais (CLT, art. 146)
  function avosFerias(adm, fim) {
    let ini = new Date(Date.UTC(fim.getUTCFullYear(), adm.getUTCMonth(), adm.getUTCDate())); if (ini > fim) ini = new Date(Date.UTC(fim.getUTCFullYear() - 1, adm.getUTCMonth(), adm.getUTCDate()));
    if (ini < adm) ini = adm;
    let m = mesesCheios(ini, fim); const resto = (fim - new Date(Date.UTC(ini.getUTCFullYear(), ini.getUTCMonth() + m, ini.getUTCDate()))) / 864e5 + 1; if (resto >= 15) m++;
    return Math.min(12, Math.max(0, m));
  }
  const TIPOS = { sjc: "Dispensa sem justa causa", ped: "Pedido de demissão", aco: "Acordo (CLT, art. 484-A)", jc: "Dispensa por justa causa" };
  const res = {
    id: "rescisao", rotulo: "Rescisão: verbas e custo · Fernanda",
    html: () => { const hoje = new Date().toISOString().slice(0, 10);
      return `<section class="p"><h3>Rescisão do contrato de trabalho (tabelas de ${TAB.ano})</h3>
      <div class="f"><label><span>Tipo</span><select id="rt">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
        ${inp("rs", "Salário mensal (R$)", 8000)}<label><span>Admissão</span><input id="ra" type="date" value="2021-03-01"></label><label><span>Último dia de trabalho</span><input id="rd" type="date" value="${hoje}"></label></div>
      <div class="f"><label><span>Aviso prévio</span><select id="rv"><option value="ind">Indenizado</option><option value="trab">Trabalhado</option></select></label>
        ${inp("rf", "Períodos de férias vencidas", 0, ' step="1" min="0" max="2"')}${inp("rg", "Saldo do FGTS (R$, vazio = estimar)", "")}${inp("r13", "13º já adiantado no ano (R$)", 0)}${inp("rp", "Dependentes para o IR", 0, ' step="1" min="0"')}${inp("re", "Encargos patronais (%)", 27.8)}</div>
      <p class="note">No pedido de demissão, "trabalhado" quer dizer aviso cumprido; "indenizado", que o empregado não cumpriu e o aviso é descontado.</p></section>
      <section class="p" style="margin-top:16px" aria-live="polite"><h3>Resultado</h3><div id="ro"></div>${barra("r")}${glossario(["Aviso prévio proporcional", "Projeção do aviso", "Saldo de salário", "Avos", "Multa do FGTS"])}</section>${caixa("r")}`; },
    calc() {
      const tipo = $("rt").value, s = P("rs", 0), adm = D($("ra").value), dem = D($("rd").value), av = $("rv").value, fv = Math.max(0, Math.round(P("rf", 0))), dep = Math.max(0, Math.round(P("rp", 0))), enc = P("re", 0) / 100;
      if (!(s > 0) || isNaN(adm) || isNaN(dem) || dem < adm) return null;
      const anos = anosCompletos(adm, dem), diasAv = tipo === "ped" ? 30 : Math.min(30 + 3 * anos, 90);
      const projeta = tipo === "sjc" && av === "ind", fim = projeta ? addDias(dem, diasAv) : dem;
      const C = [], Dd = [], nota = [];
      const saldo = r2(s / 30 * Math.min(30, dem.getUTCDate())); C.push(["Saldo de salário", `${Math.min(30, dem.getUTCDate())} dias`, saldo]);
      let aviso = 0;
      if (tipo === "sjc" && av === "ind") { aviso = r2(s / 30 * diasAv); C.push(["Aviso prévio indenizado", `${diasAv} dias`, aviso]); }
      if (tipo === "aco") { aviso = r2(s / 30 * diasAv / 2); C.push(["Aviso prévio indenizado (metade, acordo)", `${diasAv} dias × 50%`, aviso]); }
      let d13 = 0, fp = 0;
      if (tipo !== "jc") { const A = avos13(adm, dem, fim).filter(x => x[1] > 0), a13 = A.reduce((t, x) => t + x[1], 0); d13 = r2(s / 12 * a13);
        C.push(["13º proporcional", (A.length > 1 ? A.map(([a, n]) => `${n}/12 de ${a}`).join(" + ") : `${a13}/12 avos`) + (projeta ? " (com projeção do aviso)" : ""), d13]);
        const af = avosFerias(adm, fim); fp = r2(s / 12 * af * 4 / 3); C.push(["Férias proporcionais + 1/3", `${af}/12 avos${projeta ? " (com projeção do aviso)" : ""}`, fp]); }
      const fvv = r2(s * 4 / 3 * fv); if (fv) C.push(["Férias vencidas + 1/3", `${fv} período${fv > 1 ? "s" : ""}`, fvv]);
      if (fv > 1) nota.push("Férias vencidas fora do período concessivo são pagas em dobro (CLT, art. 137): confira as datas.");
      if (tipo === "ped" && av === "ind") Dd.push(["Aviso prévio não cumprido", "30 dias", r2(s)]);
      const adi = tipo === "jc" ? 0 : Math.min(P("r13", 0), d13); if (adi > 0) Dd.push(["Adiantamento do 13º já pago", "1ª parcela", r2(adi)]);
      const iS = inss(saldo), [irS] = irrf(saldo, iS, dep), i13 = inss(d13), [ir13] = irrf(d13, i13, dep);
      Dd.push(["INSS sobre saldo de salário", "", iS]); if (irS) Dd.push(["IRRF sobre saldo de salário", "", irS]);
      if (d13) { Dd.push(["INSS sobre 13º", "", i13]); if (ir13) Dd.push(["IRRF sobre 13º (exclusivo)", "", ir13]); }
      const bruto = C.reduce((a, x) => a + x[2], 0), desc = Dd.reduce((a, x) => a + x[2], 0), liquido = bruto - desc;
      const fgtsSaldo = $("rg").value === "" ? r2(s * TAB.fgts * Math.max(0, mesesCheios(adm, dem))) : P("rg", 0);
      const fgtsRes = r2((saldo + d13 + aviso) * TAB.fgts); // não incide sobre férias indenizadas
      const pm = tipo === "sjc" ? 0.4 : tipo === "aco" ? 0.2 : 0, multa = r2((fgtsSaldo + fgtsRes) * pm);
      const saque = tipo === "sjc" ? fgtsSaldo + fgtsRes + multa : tipo === "aco" ? r2((fgtsSaldo + fgtsRes) * 0.8) + multa : 0;
      const patr = r2((saldo + d13) * enc), custo = bruto - (tipo === "ped" && av === "ind" ? r2(s) : 0) + fgtsRes + multa + patr;
      return { tipo, s, adm, dem, fim, anos, diasAv, C, Dd, bruto, desc, liquido, fgtsSaldo, fgtsRes, multa, saque, patr, custo, nota, estimado: $("rg").value === "", projeta, av };
    },
    tabela(r) { return [["Verba", "Referência", "Valor"], ...r.C.map(x => [x[0], x[1], brl(x[2])]), ["Total bruto", "", brl(r.bruto)], ...r.Dd.map(x => ["(−) " + x[0], x[1], brl(-x[2])]), ["Líquido ao empregado", "", brl(r.liquido)],
      ["FGTS do mês da rescisão", "8% de saldo, 13º e aviso", brl(r.fgtsRes)], ["Multa do FGTS", r.tipo === "sjc" ? "40%" : r.tipo === "aco" ? "20%" : "não devida", brl(r.multa)], ["Encargos patronais", "sobre saldo e 13º", brl(r.patr)], ["Custo total para a empresa", "", brl(r.custo)], ["Saque do FGTS pelo empregado", r.tipo === "aco" ? "80% do saldo + multa" : "", brl(r.saque)]]; },
    pintar() {
      const r = this.calc(); if (!r) { $("ro").innerHTML = `<p class="sub">Confira salário e datas.</p>`; return; }
      const t = this.tabela(r);
      $("ro").innerHTML = `<div class="kpi"><div><span>Líquido ao empregado</span><b>${brl(r.liquido)}</b></div><div><span>Custo para a empresa</span><b>${brl(r.custo)}</b></div><div><span>${dica("Multa do FGTS")}</span><b>${brl(r.multa)}</b></div><div><span>Saque do FGTS</span><b>${brl(r.saque)}</b></div></div>
        <p class="sub">${r.anos} ano${r.anos === 1 ? "" : "s"} completo${r.anos === 1 ? "" : "s"} de casa · aviso de ${r.diasAv} dias${r.projeta ? ` · projeção até ${fmtD(r.fim)}` : ""}${r.estimado ? " · saldo do FGTS estimado (8% do salário atual por mês)" : ""}.</p>${T3(t[0], t.slice(1))}${r.nota.map(n => `<p class="note">${esc(n)}</p>`).join("")}`;
    },
    rel() {
      const r = this.calc(), t = this.tabela(r);
      return { titulo: `Rescisão: ${TIPOS[r.tipo].toLowerCase()}`, resumo: `${TIPOS[r.tipo]} de empregado com salário de ${brl(r.s)}, admitido em ${fmtD(r.adm)} e com último dia em ${fmtD(r.dem)}. O empregado recebe ${brl(r.liquido)} líquidos${r.saque ? ` e pode sacar ${brl(r.saque)} do FGTS` : ""}; a rescisão custa ${brl(r.custo)} à empresa.`,
        destaques: [{ rotulo: "Líquido ao empregado", valor: brl(r.liquido) }, { rotulo: "Custo para a empresa", valor: brl(r.custo) }, { rotulo: "Multa do FGTS", valor: brl(r.multa) }, { rotulo: "Aviso prévio", valor: r.diasAv + " dias" }],
        analise: `Tempo de casa de ${r.anos} ano${r.anos === 1 ? "" : "s"} completo${r.anos === 1 ? "" : "s"}: aviso de ${r.diasAv} dias${r.tipo === "ped" ? " (no pedido de demissão, o empregado deve 30 dias)" : " (Lei 12.506/2011)"}.${r.projeta ? ` O aviso indenizado projeta o contrato até ${fmtD(r.fim)} e soma avos de 13º e férias.` : ""}\n\nVerbas brutas de ${brl(r.bruto)} e descontos de ${brl(r.desc)}. Aviso indenizado e férias indenizadas não têm INSS nem IRRF; o 13º tem tributação exclusiva.\n\nPara a empresa, além das verbas, entram o FGTS do mês da rescisão (${brl(r.fgtsRes)}, sem incidir sobre férias indenizadas), a multa do FGTS (${brl(r.multa)}) e os encargos patronais sobre saldo e 13º (${brl(r.patr)}).`,
        graficos: [{ tipo: "barras", titulo: "Composição do custo da rescisão", unidade: "R$", rotulos: [...r.C.map(x => x[0]), "FGTS do mês", "Multa do FGTS", "Encargos patronais"], series: [{ nome: "Valor", valores: [...r.C.map(x => x[2]), r.fgtsRes, r.multa, r.patr] }] }],
        tabela: { titulo: "Verbas rescisórias", colunas: t[0], linhas: t.slice(1) },
        recomendacoes: ["Pagar em até 10 dias do término do contrato (CLT, art. 477, §6º) para evitar a multa de um salário.", ...(r.nota.length ? r.nota : [])],
        verificar: ["Saldo real do FGTS no extrato (a estimativa usa o salário atual)", "Médias de horas extras, comissões e adicionais nas verbas", "Convenção coletiva (indenizações e prazos adicionais)", "Parcelas do 13º já pagas no ano (1ª parcela até 30/11)", ...(r.tipo === "aco" ? ["Projeção do aviso no acordo do art. 484-A (não aplicada aqui)"] : [])],
        glossario: ["Aviso prévio proporcional", "Projeção do aviso", "Saldo de salário", "Avos", "Multa do FGTS"].map(G), fontes: [{ nome: TAB.fontes + "; CLT, arts. 146, 477, 484-A e 487; Lei 12.506/2011; Lei 8.036/1990 (FGTS)" }] };
    },
    on() { const go = () => this.pintar(); for (const e of document.querySelectorAll("#tw input, #tw select")) e.addEventListener("input", go); ligar("r", () => this.rel(), { tipo: "Rescisão", especialista: "Fernanda · RH" }, () => this.tabela(this.calc())); go(); },
  };

  const lista = [emp, inv, pre, fol, res];
  window.CALC = {
    ferramentas: lista.map(f => ({ id: f.id, rotulo: f.rotulo, html: () => f.html(), on: () => f.on() })),
    usar: u => { ({ esc, brl, num, dica, glossario, q, lerPainelDados } = u); $ = id => { const w = document.getElementById("tw"); return w ? w.querySelector("#" + id) : null; }; }, GLOSS,
    _t: { inss, irrf, avos13, avos13Ano, avosFerias, res, emp, inv, pre, fol },
  };
})();
