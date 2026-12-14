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
    "5 Cs do crédito": "Critérios clássicos de análise: caráter (pontualidade e restrições), capacidade (gerar caixa para pagar), capital (patrimônio), condições (setor e economia) e colateral (garantias).",
    "Rating de crédito": "Nota de A (risco baixo) a E (risco muito alto) que resume os 5 Cs e define limite, prazo e garantias.",
    "Limite de crédito": "Valor máximo que o cliente pode dever à empresa ao mesmo tempo (pedidos faturados e não pagos).",
    "Exposição": "Quanto o cliente fica devendo no pico: compras do mês vezes o prazo de pagamento.",
    "Perda esperada": "PD × LGD × exposição: quanto se espera perder com o cliente. Base da provisão para perdas pelo CPC 48.",
    "PD": "Probabilidade de inadimplência (probability of default) no ano, pelo rating. Os valores do app são indicativos.",
    "LGD": "Perda dado o calote (loss given default): parte da dívida que não se recupera. Cai com boas garantias.",
    "Score de bureau": "Pontuação de 0 a 1000 dos birôs de crédito (Serasa, Boa Vista, Quod e outros), com base no Cadastro Positivo e em restrições.",
    "Concentração": "Quanto um cliente pesa no faturamento. Acima de 10% a 15%, a perda dele afeta o caixa da empresa.",
    "Ciclo de caixa": "Dias entre pagar o fornecedor e receber do cliente: prazo de recebimento + prazo de estoque − prazo de pagamento. Quanto maior, mais capital de giro a empresa precisa.",
    "Qualidade do lucro": "Caixa gerado pela operação dividido pelo lucro líquido. Perto ou acima de 1, o lucro virou dinheiro; muito abaixo, o lucro ficou preso em clientes e estoques.",
    "Cobertura de juros": "EBITDA dividido pelas despesas financeiras: quantas vezes a geração de caixa paga os juros. Abaixo de 1,5x é sinal de aperto.",
    "Bureau de crédito": "Empresa que reúne o histórico de pagamento e as restrições (Serasa, Boa Vista, Quod): score, pendências, protestos, ações e cheques sem fundo.",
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
      const h6 = [220, 210, 200].map(dv => [dv, r.b / dv]);
      $("fo").innerHTML = `<div class="kpi"><div><span>Salário líquido</span><b>${brl(r.liq)}</b></div><div><span>Custo total por mês</span><b>${brl(r.total)}</b></div><div><span>Custo por hora</span><b>${brl(r.total / r.h)}</b></div><div><span>Custo sobre o salário</span><b>${pc(r.total / r.b - 1, 1)}</b></div></div>${T3(t[0], t.slice(1))}
        <h4 style="margin:14px 0 6px">Fim da escala 6x1 (EC 141/2026): o salário não muda, a hora fica mais cara</h4>${T3(this.seis(r)[0], this.seis(r).slice(1))}
        <p class="note">Até 42h por semana a partir de 16/12/2026 e até 40h cerca de um ano depois [VERIFICAR as datas no DOU]. <button type="button" class="g" id="f6x1" style="padding:2px 10px;min-height:0">Simular escalas e folgas</button></p>`;
      const b6 = $("f6x1"); if (b6) b6.onclick = () => { const x = document.querySelector('[data-t="escalas"]'); if (x) x.click(); };
    },
    seis(r) { return [["Jornada semanal", "Divisor", "Salário-hora", "Hora extra 50%", "Hora extra 100%", "Variação da hora"], ...[[44, 220, "hoje"], [42, 210, "1ª etapa da EC 141 (16/12/2026)"], [40, 200, "2ª etapa (cerca de 16/12/2027)"]].map(([h, dv, q]) => [`${h}h · ${q}`, String(dv), brl(r.b / dv), brl(r.b / dv * 1.5), brl(r.b / dv * 2), dv === 220 ? "—" : "+" + pc(220 / dv - 1, 1)])]; },
    rel() {
      const r = this.calc(), t = this.tabela(r), s6 = this.seis(r);
      const exec = [`- Salário de ${brl(r.b)}: o empregado recebe ${brl(r.liq)} líquidos (INSS de ${brl(r.i)} e IRRF de ${brl(r.ir)}).`,
        `- Custo para a empresa: ${brl(r.total)} por mês, ${pc(r.total / r.b - 1, 1)} acima do salário, ou ${brl(r.total * 12)} por ano.`,
        `- Custo por hora contratada: ${brl(r.total / r.h)} (${num(r.h, 0)} horas por mês).`,
        `- Fim da 6x1 (EC 141/2026): o salário não muda, mas a hora fica 4,8% mais cara com 42h (divisor 210) e 10% com 40h (divisor 200). A hora extra de 50% passa de ${brl(r.b / 220 * 1.5)} para ${brl(r.b / 210 * 1.5)} e depois ${brl(r.b / 200 * 1.5)}.`,
        `- Próximo passo: simular as escalas e folgas da equipe em "Escalas e folgas: fim da 6x1".`].join("\n");
      return { secoes: [{ titulo: "Resumo executivo", texto: exec }, { titulo: "Fim da escala 6x1 (EC 141/2026)", texto: "- Duas folgas remuneradas por semana, uma de preferência no domingo.\n- Até 42h por semana a partir de 16/12/2026 e até 40h e 8h por dia cerca de um ano depois [VERIFICAR as datas no DOU].\n- Proibida a redução do salário. O divisor menor aumenta horas extras, adicional noturno e DSR sobre variáveis." }],
        tabelas: [{ titulo: "Salário-hora com a nova jornada", colunas: s6[0], linhas: s6.slice(1) }],
        titulo: `Salário e custo do empregado (${brl(r.b)})`, resumo: `Para um salário de ${brl(r.b)}, o empregado recebe ${brl(r.liq)} líquidos e a empresa gasta ${brl(r.total)} por mês, ${pc(r.total / r.b - 1, 1)} acima do salário, ou ${brl(r.total / r.h)} por hora.`,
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


  /* ================= 6. análise de crédito de cliente (Tiago · Tesouraria e Recebíveis) =================
     Política sugerida e ajustável: 5 Cs do crédito com pesos, rating A a E, limite pelo menor entre a
     necessidade (compras no prazo) e a capacidade (PL e faturamento do cliente), mais as garantias líquidas.
     Perda esperada = PD x LGD x exposição (CPC 48, modelo de perda esperada). Parâmetros indicativos [VERIFICAR]. */
  const RAT = [ // nota mínima, rating, leitura, PD indicativa ao ano, % do PL, meses de faturamento
    [80, "A", "Risco baixo", 0.01, 0.20, 1.00], [65, "B", "Risco moderado", 0.025, 0.15, 0.75], [50, "C", "Risco médio", 0.06, 0.10, 0.50],
    [35, "D", "Risco alto", 0.15, 0.05, 0.25], [0, "E", "Risco muito alto", 0.35, 0, 0]];
  const GAR = { nenhuma: ["Sem garantia", 0, 0], aval: ["Aval ou fiança dos sócios", 0, 0.15], duplicatas: ["Cessão de duplicatas ou recebíveis", 0.70, 0.30],
    seguro: ["Seguro de crédito", 0.90, 0.45], fianca: ["Fiança bancária ou carta de crédito", 1.00, 0.60] }; // [rótulo, aproveitamento do valor, redução da LGD]
  const POL0 = { pesos: [30, 25, 20, 10, 15], rat: RAT.map(x => [x[0], x[3], x[4], x[5]]), gar: Object.fromEntries(Object.entries(GAR).map(([k, v]) => [k, v[1]])), folga: 7, atraso: 30, piso: "D" };
  const polSalva = () => { try { const p = JSON.parse(localStorage.getItem("credito.politica")); return p && p.pesos ? p : null; } catch (e) { return null; } };
  const NOMES = ["Caráter", "Capacidade", "Capital", "Condições", "Colateral"];
  function polHtml(p) {
    const n = (id, v, extra = "") => `<input id="${id}" type="number" step="any" value="${v}" style="min-width:70px"${extra}>`;
    return `<details id="cpol" style="margin-top:14px"><summary><b>Política de crédito (editável)</b> <small id="cpolst">${polSalva() ? "· usando a política salva da empresa" : "· padrão do app"}</small></summary>
      <div class="f w3" style="margin-top:10px">${NOMES.map((nm, i) => `<label><span>Peso de ${nm}</span>${n("pw" + i, p.pesos[i], ' min="0"')}</label>`).join("")}<p class="note" id="pwm" style="align-self:end"></p></div>
      <div class="scroll"><table class="mem"><thead><tr><th>Rating</th><th>Nota mínima</th><th>${dica("PD")} ao ano (%)</th><th>Limite até % do PL</th><th>Limite até meses de faturamento</th></tr></thead><tbody>
      ${RAT.map((x, i) => `<tr><td><b>${x[1]}</b> · ${x[2]}</td><td>${i < 4 ? n("rn" + i, p.rat[i][0]) : "abaixo de D"}</td><td>${n("rp" + i, +(p.rat[i][1] * 100).toFixed(2))}</td><td>${n("rl" + i, +(p.rat[i][2] * 100).toFixed(2))}</td><td>${n("rm" + i, p.rat[i][3])}</td></tr>`).join("")}</tbody></table></div>
      <div class="f w3" style="margin-top:10px">${Object.entries(GAR).filter(([k]) => k !== "nenhuma" && k !== "aval").map(([k, v]) => `<label><span>${v[0]}: quanto do valor conta (%)</span>${n("ga_" + k, +(p.gar[k] * 100).toFixed(1))}</label>`).join("")}
        <label><span>Folga na necessidade (dias de compras)</span>${n("pfo", p.folga)}</label><label><span>Atraso médio que trava o rating (dias)</span>${n("pat", p.atraso)}</label>
        <label><span>Com trava, o rating fica no máximo</span><select id="pps">${["C", "D", "E"].map(r => `<option${r === p.piso ? " selected" : ""}>${r}</option>`).join("")}</select></label></div>
      <div class="relbar" style="margin:10px 0 0"><button type="button" id="psv">Salvar como política da empresa</button><button type="button" class="g" id="prs">Voltar ao padrão do app</button><small id="pm"></small></div>
      <p class="note">Fica guardada neste navegador e vale para as próximas análises. Calibre com o histórico de perdas da carteira.</p></details>`;
  }
  function polTela() {
    const v = (id, d) => P(id, d), p = { pesos: [0, 1, 2, 3, 4].map(i => Math.max(0, v("pw" + i, POL0.pesos[i]))),
      rat: RAT.map((x, i) => [i < 4 ? v("rn" + i, x[0]) : 0, v("rp" + i, x[3] * 100) / 100, v("rl" + i, x[4] * 100) / 100, v("rm" + i, x[5])]),
      gar: Object.fromEntries(Object.entries(GAR).map(([k, g]) => [k, k === "nenhuma" || k === "aval" ? g[1] : Math.min(1, Math.max(0, v("ga_" + k, g[1] * 100) / 100))])),
      folga: Math.max(0, v("pfo", 7)), atraso: Math.max(0, v("pat", 30)), piso: ($("pps") || {}).value || "D" };
    return p;
  }
  const SEL = (id, rot, ops, v) => `<label><span>${rot}</span><select id="${id}">${ops.map(([k, t]) => `<option value="${k}"${k === v ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
  let EXT = { AB: null, NOT: null, BUR: null, arq: "", bur: "" }; // análise de balanço, notas explicativas e bureau lidos dos anexos
  const NIV = { alto: ["Alto", "var(--hot)"], medio: ["Médio", "var(--ouro, #c9a227)"], baixo: ["Baixo", "inherit"], forte: ["Ponto forte", "var(--ok, #3fb68b)"] };
  const fmtI = (v, f) => v == null || !isFinite(v) ? "—" : f === "R$" ? brl(Math.round(v)) : f === "%" ? pc(v, 1) : f === "d" ? num(v, 0) + " dias" : num(v, 2) + "x";
  const varI = (a, b, f) => a == null || b == null || !isFinite(a) || !isFinite(b) ? "—" : f === "%" ? (a - b >= 0 ? "+" : "") + num((a - b) * 100, 1) + " p.p." : f === "d" ? (a - b >= 0 ? "+" : "") + num(a - b, 0) + " dias" : b === 0 ? "—" : (a - b >= 0 ? "+" : "") + num((a - b) / Math.abs(b) * 100, 1) + "%";
  const cre = {
    id: "credito", rotulo: "Análise de crédito de cliente: rating e limite · Tiago",
    html: () => { EXT = { AB: null, NOT: null, BUR: null, arq: "", bur: "" }; return `<section class="p"><h3>Análise de crédito de cliente</h3>
      <div class="f"><label><span>Cliente</span><input id="cn" type="text" value="Cliente Exemplo S.A."></label>${inp("cs", "Limite solicitado (R$)", 600000)}${inp("cp", "Prazo de pagamento (dias)", 60)}${inp("cv", "Compras previstas por mês (R$)", 250000)}</div>
      <fieldset><legend>Demonstrações do cliente (último ano)</legend>
        <div class="f" data-nohist><label><span>Anexar balanço e DRE (Excel, CSV, PDF ou foto; PDF escaneado e foto passam por OCR)</span><input id="cdf" type="file" accept=".xlsx,.xls,.csv,.txt,.pdf,.png,.jpg,.jpeg,.webp,image/*" multiple></label>
          <label><span>Coluna de valores</span><select id="cdcol"><option value="0">1ª coluna (em geral, o ano mais recente)</option><option value="1">2ª coluna (ano anterior)</option></select></label>
          <label><span>Unidade dos valores</span><select id="cdun"><option value="auto">Detectar no arquivo</option><option value="1">Reais</option><option value="1000">Milhares de reais (R$ mil)</option><option value="1000000">Milhões de reais</option></select></label></div>
        <div class="relbar" style="margin:6px 0 10px"><button type="button" class="g" id="cbal">Usar a Análise do balancete</button><small id="cdm">Nada é enviado: o arquivo é lido só no navegador.</small></div><div id="cdr"></div><div id="cab"></div>
        <div class="f w3">
        ${inp("cr", "Receita líquida anual (R$)", 24000000)}${inp("ce", "EBITDA anual (R$)", 3200000)}${inp("cl", "Lucro líquido anual (R$)", 1300000)}
        ${inp("cpl", "Patrimônio líquido (R$)", 7000000)}${inp("cac", "Ativo circulante (R$)", 9000000)}${inp("cpc", "Passivo circulante (R$)", 5500000)}
        ${inp("cd", "Dívida bancária total (R$)", 4500000)}${inp("cx", "Caixa e aplicações (R$)", 900000)}${inp("cat", "Ativo total (R$)", 16000000)}</div></fieldset>
      <fieldset><legend>Cadastro e comportamento</legend>
        <div class="f" data-nohist><label><span>Anexar relatório do bureau (Serasa, Boa Vista, Quod; PDF, foto ou texto)</span><input id="cbf" type="file" accept=".pdf,.txt,.csv,.xlsx,.png,.jpg,.jpeg,.webp,image/*"></label></div>
        <p class="note" id="cbm">Preenche o score e as restrições a partir das pendências, protestos, ações e cheques sem fundo.</p><div id="cbr"></div>
        <div class="f w3">
        ${inp("ca", "Anos de atividade", 12)}${inp("cb", "Score de bureau (0 a 1000; vazio se não tiver)", 720)}${inp("cat2", "Atraso médio conosco (dias; vazio se cliente novo)", 3)}
        ${SEL("cre", "Restrições (protestos, negativação, ações)", [["nao", "Nenhuma"], ["poucas", "Poucas e pequenas"], ["relevantes", "Relevantes"]], "nao")}
        ${SEL("cse", "Risco do setor do cliente", [["baixo", "Baixo"], ["medio", "Médio"], ["alto", "Alto"]], "medio")}
        ${inp("cco", "Peso do cliente no nosso faturamento (%)", 8)}</div></fieldset>
      <fieldset><legend>Garantias</legend><div class="f">${SEL("cg", "Tipo", Object.entries(GAR).map(([k, v]) => [k, v[0]]), "nenhuma")}${inp("cgv", "Valor coberto (R$)", 0)}</div></fieldset>
      ${polHtml(polSalva() || POL0)}</section>
      <section class="p" style="margin-top:16px" aria-live="polite"><h3>Parecer</h3><div id="co"></div>${barra("c")}${glossario(["5 Cs do crédito", "Rating de crédito", "Limite de crédito", "Exposição", "Perda esperada", "PD", "LGD", "Dívida líquida / EBITDA", "Score de bureau", "Concentração", "Ciclo de caixa", "Qualidade do lucro", "Cobertura de juros", "Bureau de crédito"])}</section>${caixa("c")}`; },
    calc() {
      const V = id => P(id, 0), vazio = id => String($(id).value).trim() === "";
      const r = { nome: ($("cn").value || "").trim() || "Cliente", sol: V("cs"), prazo: Math.max(0, V("cp")), compras: V("cv"), rec: V("cr"), ebitda: V("ce"), ll: V("cl"), pl: V("cpl"),
        ac: V("cac"), pcir: V("cpc"), div: V("cd"), cx: V("cx"), at: V("cat"), anos: V("ca"), score: vazio("cb") ? null : V("cb"), atraso: vazio("cat2") ? null : V("cat2"),
        restr: $("cre").value, setor: $("cse").value, conc: V("cco") / 100, gar: $("cg").value, garv: V("cgv") };
      const lim = (v, a, b) => Math.max(a, Math.min(b, v)), esc01 = (v, ruim, bom) => v == null || !isFinite(v) ? null : lim((v - ruim) / (bom - ruim), 0, 1);
      r.lc = r.pcir > 0 ? r.ac / r.pcir : null; r.dl = r.div - r.cx; r.dle = r.ebitda > 0 ? r.dl / r.ebitda : null; r.mg = r.rec > 0 ? r.ebitda / r.rec : null;
      r.ml = r.rec > 0 ? r.ll / r.rec : null; r.pla = r.at > 0 ? r.pl / r.at : null;
      const media = L => { const v = L.filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0.5; };
      // Caráter: histórico de pagamento, restrições e bureau
      const car = media([r.atraso == null ? null : esc01(r.atraso, 30, 0), { nao: 1, poucas: 0.45, relevantes: 0 }[r.restr], r.score == null ? null : esc01(r.score, 300, 900)]);
      // Capacidade: geração de caixa e peso da dívida
      const cap = r.ebitda <= 0 ? 0 : media([esc01(r.dle, 4.5, 1), esc01(r.mg, 0, 0.18), esc01(r.ml, -0.02, 0.08)]);
      // Capital: patrimônio e liquidez
      const cpt = r.pl <= 0 ? 0 : media([esc01(r.pla, 0.10, 0.50), esc01(r.lc, 0.8, 1.8)]);
      // Condições: setor, tempo de atividade e concentração
      const cnd = media([{ baixo: 1, medio: 0.6, alto: 0.2 }[r.setor], esc01(r.anos, 1, 10), esc01(r.conc, 0.25, 0.05)]);
      // Colateral: garantia e quanto cobre do pedido
      const pol = r.pol = polTela(), ga = pol.gar[r.gar], g = GAR[r.gar], cob = r.sol > 0 ? lim(r.garv * ga / r.sol, 0, 1) : 0, col = r.gar === "nenhuma" ? 0 : r.gar === "aval" ? 0.35 : 0.3 + 0.7 * cob;
      const somaP = pol.pesos.reduce((a, b) => a + b, 0) || 1; r.somaPesos = somaP;
      r.cs = [car, cap, cpt, cnd, col].map((v, i) => [NOMES[i], v, pol.pesos[i]]);
      r.nota = Math.round(r.cs.reduce((s, [, v, p]) => s + v * p, 0) * 100 / somaP); // pesos normalizados para 100
      r.travas = [];
      if (r.restr === "relevantes") r.travas.push("restrições relevantes");
      if (r.pl <= 0) r.travas.push("patrimônio líquido negativo ou zero");
      if (r.ebitda <= 0) r.travas.push("EBITDA negativo ou zero");
      if (r.atraso != null && r.atraso > pol.atraso) r.travas.push(`atraso médio acima de ${num(pol.atraso, 0)} dias`);
      for (const t of ["Continuidade operacional", "Opinião do auditor", "Recuperação judicial"]) if ((EXT.NOT || []).some(n => n.tema === t && n.nivel === "alto")) r.travas.push(t.toLowerCase() + " (notas explicativas)");
      if (EXT.BUR && EXT.BUR.itens.some(i => i.id === "falencia" && (i.qtd > 0 || i.valor > 0))) r.travas.push("falência ou recuperação no bureau");
      let ix = pol.rat.findIndex((x, i) => i === 4 || r.nota >= x[0]); if (r.travas.length) ix = Math.max(ix, "ABCDE".indexOf(pol.piso)); // trava: no máximo o piso
      const [, rat, leit] = RAT[ix], [, pd, fpl, fmes] = pol.rat[ix]; Object.assign(r, { rat, leit, pd });
      r.necessidade = r.compras * (r.prazo / 30 + pol.folga / 30); // compras no prazo + folga
      r.capacidade = Math.min(r.pl * fpl, r.rec / 12 * fmes);
      r.garLiq = r.garv * ga;
      r.semGar = Math.max(0, Math.min(r.necessidade, r.capacidade));
      r.sugerido = Math.min(r.necessidade, r.semGar + r.garLiq);
      r.aprovado = Math.min(r.sol, r.sugerido);
      r.exp = r.aprovado; r.lgd = Math.max(0.1, 0.6 - g[2] * cob * (r.gar === "aval" ? 0 : 1) - (r.gar === "aval" ? 0.05 : 0));
      r.pe = r.exp * r.pd * r.lgd * (r.prazo / 365 + 0.25); // perda esperada no horizonte do prazo (+3 meses de renovação)
      r.cdi = cdiAtual; r.custo = r.cdi != null ? r.aprovado * ((1 + r.cdi / 100) ** (r.prazo / 365) - 1) : null;
      r.decisao = rat === "E" ? "Negar crédito a prazo: vender só à vista ou com garantia integral" : r.aprovado >= r.sol ? "Aprovar o limite solicitado" : r.aprovado > 0 ? "Aprovar com limite menor que o solicitado" : "Negar crédito a prazo";
      return r;
    },
    tabela(r) { return [["Item", "Valor"], ["Rating", `${r.rat} · ${r.leit} (nota ${r.nota}/100)`], ["Decisão", r.decisao], ["Limite solicitado", brl(r.sol)], ["Necessidade (compras no prazo + folga)", brl(r.necessidade)],
      ["Capacidade (PL e faturamento do cliente)", brl(r.capacidade)], ["Garantias aproveitadas", brl(r.garLiq)], ["Limite sugerido", brl(r.sugerido)], ["Limite aprovado", brl(r.aprovado)],
      ["Perda esperada no período", brl(r.pe)], ["PD indicativa do rating", pc(r.pd, 2)], ["Custo de financiar o prazo (CDI)", r.custo == null ? "—" : brl(r.custo)],
      ...r.cs.map(([n, v, p]) => [`${n} (peso ${p})`, `${Math.round(v * 100)}/100`]),
      ["Liquidez corrente", r.lc == null ? "—" : num(r.lc, 2)], ["Dívida líquida / EBITDA", r.dle == null ? "—" : num(r.dle, 2) + "x"], ["Margem EBITDA", pc(r.mg, 1)], ["Margem líquida", pc(r.ml, 1)], ["PL / ativo total", pc(r.pla, 1)]]; },
    pintar() {
      const r = this.calc(), t = this.tabela(r), cor = { A: "inherit", B: "inherit", C: "inherit", D: "var(--hot)", E: "var(--hot)" }[r.rat];
      $("co").innerHTML = `<p class="big" style="color:${cor}">Rating ${r.rat} · ${brl(r.aprovado)}</p><p class="sub">${esc(r.decisao)}. ${esc(r.leit)}, nota ${r.nota} de 100.${r.travas.length ? ` Travado em ${r.pol.piso} ou pior por: ${esc(r.travas.join(", "))}.` : ""}${polSalva() ? " Política da empresa." : ""}</p>
        <div class="kpi"><div><span>${dica("Limite de crédito", "Limite sugerido")}</span><b>${brl(r.sugerido)}</b></div><div><span>${dica("Exposição", "Necessidade")}</span><b>${brl(r.necessidade)}</b></div><div><span>${dica("Perda esperada")}</span><b>${brl(r.pe)}</b></div><div><span>${dica("Dívida líquida / EBITDA")}</span><b>${r.dle == null ? "—" : num(r.dle, 2) + "x"}</b></div></div>${T3(t[0], t.slice(1))}`;
    },
    rel() { const base = this.relCredito(); return EXT.AB || EXT.BUR || (EXT.NOT && EXT.NOT.length) ? this.relExecutivo(base) : base; },
    relExecutivo(o) {
      const r = this.calc(), AB = EXT.AB, NOT = EXT.NOT || [], B = EXT.BUR, ord = { alto: 0, medio: 1, baixo: 2, forte: 3 };
      const ap = [...(AB ? AB.apontamentos.map(a => ({ ...a, origem: "Balanço" })) : []), ...NOT.filter(n => n.nivel !== "baixo").map(n => ({ nivel: n.nivel, tema: n.tema, texto: `nota explicativa (pág. ${n.pagina}): ${n.trecho}`, origem: "Notas" }))];
      if (B) { if (B.total > 0 || B.qtd > 0) ap.push({ nivel: $("cre").value === "relevantes" ? "alto" : "medio", tema: "Bureau", texto: `${B.qtd} restrição(ões) somando ${brl(B.total)} (${B.itens.filter(i => i.qtd || i.valor).map(i => i.nome.toLowerCase()).join(", ")}).`, origem: "Bureau" });
        else ap.push({ nivel: "forte", tema: "Bureau", texto: "Nada consta no bureau (pendências, protestos, ações e cheques sem fundo).", origem: "Bureau" });
        if (B.score != null && B.score < 400) ap.push({ nivel: "alto", tema: "Bureau", texto: `Score baixo (${B.score}).`, origem: "Bureau" }); }
      for (const t of r.travas) ap.push({ nivel: "alto", tema: "Trava do rating", texto: `O rating foi limitado por ${t}.`, origem: "Crédito" });
      ap.sort((x, y) => ord[x.nivel] - ord[y.nivel]);
      const riscos = ap.filter(a => a.nivel !== "forte"), top = riscos.slice(0, 5), fortes = ap.filter(a => a.nivel === "forte");
      const nAlto = ap.filter(a => a.nivel === "alto").length, nMed = ap.filter(a => a.nivel === "medio").length;
      const lin = a => `- ${NIV[a.nivel][0]} · ${a.tema}: ${a.texto}`;
      const secoes = [{ titulo: "Principais apontamentos", texto: (top.length ? top.map(lin).join("\n") : "- Nenhum apontamento de risco.") + (fortes.length ? "\n\nPontos fortes:\n\n" + fortes.slice(0, 4).map(lin).join("\n") : "") }];
      if (AB) { const A = AB.A, Bb = AB.B, [ra, rb] = AB.rotulos, f = (k, fm) => fmtI(A[k], fm);
        secoes.push({ titulo: "Análise de balanço", texto: `Em ${ra}, receita líquida de ${f("rl", "R$")}${Bb ? ` (${varI(A.rl, Bb.rl, "R$")} sobre ${rb})` : ""}, EBITDA de ${f("ebitda", "R$")} (margem ${f("me", "%")}) e lucro líquido de ${f("ll", "R$")} (margem ${f("ml", "%")}).\n\nLiquidez corrente de ${f("lc", "x")}, endividamento geral de ${f("endiv", "%")} e dívida líquida de ${f("dle", "x")} o EBITDA${A.cob != null ? `; o EBITDA cobre ${f("cob", "x")} as despesas financeiras` : ""}.${A.ciclo != null ? ` Ciclo de caixa de ${f("ciclo", "d")} (recebimento ${f("pmr", "d")}, estoques ${f("pme", "d")}, pagamento ${f("pmp", "d")}).` : ""}${A.fco != null ? ` A operação gerou ${f("fco", "R$")} de caixa, ${f("qual", "x")} o lucro.` : ""}` }); }
      secoes.push({ titulo: "Análise de crédito", texto: o.analise });
      if (B) secoes.push({ titulo: "Bureau de crédito", texto: `Relatório ${EXT.bur}: score ${B.score ?? "não informado"}${B.pinad != null ? `, probabilidade de inadimplência de ${pc(B.pinad, 1)}` : ""}. ${B.total > 0 || B.qtd > 0 ? `${B.qtd} restrição(ões) somando ${brl(B.total)}.` : "Nada consta."} Na análise de crédito, as restrições entraram como "${{ nao: "nenhuma", poucas: "poucas e pequenas", relevantes: "relevantes" }[$("cre").value]}".` });
      if (EXT.NOT) secoes.push({ titulo: "Notas explicativas e parecer do auditor", texto: NOT.length ? NOT.map(n => `- ${NIV[n.nivel][0]} · ${n.tema} (pág. ${n.pagina}): ${n.trecho}`).join("\n") : "Nenhum ponto de risco encontrado nas notas explicativas lidas." });
      const graf = [o.graficos[0]];
      if (AB && AB.B) graf.push({ tipo: "colunas", titulo: `Evolução: ${AB.rotulos[1]} x ${AB.rotulos[0]}`, unidade: "R$", rotulos: ["Receita líquida", "EBITDA", "Lucro líquido", "Dívida bancária"], series: [{ nome: AB.rotulos[1], valores: ["rl", "ebitda", "ll", "div"].map(k => AB.B[k]) }, { nome: AB.rotulos[0], valores: ["rl", "ebitda", "ll", "div"].map(k => AB.A[k]) }] });
      if (AB && AB.A.ciclo != null) graf.push({ tipo: "barras", titulo: "Prazos médios e ciclo de caixa (dias)", unidade: "dias", rotulos: ["Recebimento", "Estoques", "Pagamento", "Ciclo de caixa"], series: [...(AB.B && AB.B.ciclo != null ? [{ nome: AB.rotulos[1], valores: ["pmr", "pme", "pmp", "ciclo"].map(k => Math.round(AB.B[k])) }] : []), { nome: AB.rotulos[0], valores: ["pmr", "pme", "pmp", "ciclo"].map(k => Math.round(AB.A[k])) }] });
      graf.push(o.graficos[1]);
      const tabelas = [o.tabela];
      if (AB) tabelas.push({ titulo: "Indicadores do balanço", colunas: ["Indicador", ...(AB.B ? [AB.rotulos[1]] : []), AB.rotulos[0], ...(AB.B ? ["Variação"] : [])],
        linhas: AB.IND.filter(([k]) => AB.A[k] != null || (AB.B && AB.B[k] != null)).map(([k, n, f]) => [n, ...(AB.B ? [fmtI(AB.B[k], f)] : []), fmtI(AB.A[k], f), ...(AB.B ? [varI(AB.A[k], AB.B[k], f)] : [])]) });
      tabelas.push({ titulo: "Apontamentos", colunas: ["Nível", "Origem", "Tema", "Apontamento"], linhas: ap.map(a => [NIV[a.nivel][0], a.origem, a.tema, a.texto]) });
      if (B) tabelas.push({ titulo: "Bureau de crédito", colunas: ["Item", "Quantidade", "Valor"], linhas: [...(B.score != null ? [["Score", String(B.score), B.pinad != null ? "inadimplência " + pc(B.pinad, 1) : ""]] : []), ...B.itens.map(i => [i.nome, String(i.qtd || 0), i.valor ? brl(i.valor) : "nada consta"]), ["Total", String(B.qtd), brl(B.total)]] });
      return { ...o, analise: "", titulo: `Relatório executivo de crédito: ${r.nome}`,
        resumo: `${o.resumo} ${nAlto + nMed ? `A análise encontrou ${nAlto} apontamento(s) de risco alto e ${nMed} de risco médio${top.length ? `; os principais: ${top.slice(0, 3).map(a => a.tema.toLowerCase() + " (" + NIV[a.nivel][0].toLowerCase() + ")").join(", ")}` : ""}.` : "A análise não encontrou apontamentos de risco alto ou médio."}`,
        secoes, graficos: graf, tabela: null, tabelas,
        verificar: [...o.verificar, ...(EXT.AB ? ["Números lidos dos anexos: confira com o documento (a tabela da tela mostra a linha usada)"] : []), ...(NOT.length ? ["Ler as notas explicativas completas citadas nos apontamentos"] : []), ...(B ? ["Bureau: confira a data da consulta e se as restrições já foram baixadas"] : [])],
        glossario: [...o.glossario, ...["Ciclo de caixa", "Qualidade do lucro", "Cobertura de juros", "Bureau de crédito"].map(G)],
        fontes: [...o.fontes, { nome: "Análise de balanço (Rafael · Controladoria; Henrique · Riscos): indicadores de liquidez, endividamento, rentabilidade, prazos e DFC (CPC 03 e CPC 26); notas explicativas e relatório do auditor (NBC TA 700, 705, 706 e 570)" }] };
    },
    relCredito() {
      const r = this.calc(), t = this.tabela(r), fr = r.cs.filter(x => x[1] < 0.5).map(x => x[0].toLowerCase()), fo = r.cs.filter(x => x[1] >= 0.75).map(x => x[0].toLowerCase());
      const cond = { A: ["Limite revisto a cada 12 meses ou se o atraso passar de 15 dias."], B: ["Revisão semestral do limite e das demonstrações.", "Bloqueio de novos pedidos com atraso acima de 15 dias."],
        C: ["Revisão trimestral; pedir balancete atualizado.", "Considerar garantia (duplicatas ou seguro de crédito) para passar do limite.", "Bloqueio com atraso acima de 10 dias."],
        D: ["Vender a prazo só dentro do limite garantido; acima disso, à vista ou antecipado.", "Prazo menor (até 30 dias) e acompanhamento semanal."], E: ["Vender à vista ou com pagamento antecipado.", "Reavaliar só com novas demonstrações ou garantia integral."] }[r.rat];
      return { titulo: `Análise de crédito: ${r.nome}`, resumo: `${r.nome} recebe rating ${r.rat} (${r.leit.toLowerCase()}, nota ${r.nota} de 100). ${r.decisao}: limite de ${brl(r.aprovado)} para ${brl(r.sol)} pedidos, com prazo de ${r.prazo} dias. Perda esperada de ${brl(r.pe)} no período.`,
        destaques: [{ rotulo: "Rating", valor: `${r.rat} (${r.nota}/100)` }, { rotulo: "Limite aprovado", valor: brl(r.aprovado) }, { rotulo: "Perda esperada", valor: brl(r.pe) }, { rotulo: "Dívida líquida / EBITDA", valor: r.dle == null ? "—" : num(r.dle, 2) + "x" }],
        analise: `A nota combina os 5 Cs do crédito: caráter (histórico de pagamento, restrições e bureau), capacidade (geração de caixa e peso da dívida), capital (patrimônio e liquidez), condições (setor, tempo de atividade e concentração) e colateral (garantias).${fo.length ? ` Pontos fortes: ${fo.join(", ")}.` : ""}${fr.length ? ` Pontos fracos: ${fr.join(", ")}.` : ""}${r.travas.length ? ` O rating foi limitado a ${r.pol.piso} por: ${r.travas.join(", ")}.` : ""}\n\nPolítica ${polSalva() ? "da empresa (salva neste navegador)" : "padrão do app"}: pesos ${r.cs.map(([n, , p]) => `${n.toLowerCase()} ${num(p, 0)}`).join(", ")}; ratings A a D a partir das notas ${r.pol.rat.slice(0, 4).map(x => num(x[0], 0)).join(", ")}.\n\nO limite é o menor entre a necessidade (compras de ${brl(r.compras)} por mês no prazo de ${r.prazo} dias, mais ${num(r.pol.folga, 0)} dias de folga: ${brl(r.necessidade)}) e a capacidade do cliente pelo rating (parte do PL e meses de faturamento: ${brl(r.capacidade)}), somado às garantias aproveitadas (${brl(r.garLiq)}).\n\nNa ponta financeira: dívida líquida de ${brl(r.dl)}${r.dle != null ? ` (${num(r.dle, 2)}x o EBITDA)` : ""}, liquidez corrente de ${r.lc == null ? "—" : num(r.lc, 2)} e margem EBITDA de ${pc(r.mg, 1)}.${r.custo != null ? ` Financiar ${r.prazo} dias de prazo sobre o limite custa cerca de ${brl(r.custo)} pelo CDI de ${num(r.cdi)}% ao ano.` : ""}`,
        graficos: [{ tipo: "barras", titulo: "Nota por critério (0 a 100)", unidade: "pontos", rotulos: r.cs.map(x => x[0]), series: [{ nome: "Nota", valores: r.cs.map(x => Math.round(x[1] * 100)) }] },
          { tipo: "colunas", titulo: "Limite: pedido, necessidade, capacidade e aprovado", unidade: "R$", rotulos: ["Solicitado", "Necessidade", "Capacidade", "Aprovado"], series: [{ nome: "R$", valores: [r.sol, r.necessidade, r.capacidade, r.aprovado].map(Math.round) }] }],
        tabela: { titulo: "Parecer de crédito", colunas: t[0], linhas: t.slice(1) },
        recomendacoes: [...cond, ...(r.conc > 0.15 ? ["Concentração alta: o cliente pesa mais de 15% do faturamento; avaliar seguro de crédito."] : []), "Registrar o parecer e a aprovação conforme a alçada da política de crédito."],
        verificar: ["Demonstrações recentes e assinadas pelo contador (de preferência auditadas)", "Consulta ao bureau e ao Cadastro Positivo (Lei 12.414/2011) e certidões de protesto", "Pesos, faixas de rating e PD da política interna: os do app são indicativos", "Garantia formalizada (contrato de cessão, apólice ou carta de fiança)"],
        glossario: ["5 Cs do crédito", "Rating de crédito", "Limite de crédito", "Exposição", "Perda esperada", "PD", "LGD", "Score de bureau"].map(G),
        fontes: [{ nome: "Método da equipe (Tiago · Tesouraria e Recebíveis): 5 Cs do crédito; CPC 48 (perda esperada); Lei 12.414/2011 (Cadastro Positivo); Lei 5.474/1968 (duplicatas)" }] };
    },
    on() {
      const go = () => this.pintar();
      lerPainelDados().then(d => { if (!$("co")) return; const c = d && d.indicadores && (d.indicadores.itens || []).find(x => x.id === "CDI"); if (c) cdiAtual = c.valor; go(); });
      let demRows = null, demNome = "";
      const aplicarDem = () => {
        if (!demRows) return;
        const r = DEM.extrair(demRows, +$("cdcol").value), un = $("cdun").value, fator = un === "auto" ? 1 : +un / r.unidade, C = r.campos;
        const nomes = { cr: "Receita líquida", ce: "EBITDA", cl: "Lucro líquido", cpl: "Patrimônio líquido", cac: "Ativo circulante", cpc: "Passivo circulante", cd: "Dívida bancária", cx: "Caixa", cat: "Ativo total" };
        const linhas = Object.entries(nomes).map(([id, n]) => { const c = C[id]; if (c) $(id).value = Math.round(c.v * fator);
          if (r.ocr && c) $(id).style.outline = "2px dashed var(--ouro, #c9a227)"; else $(id).style.outline = "";
          return `<tr><td>${n}</td><td>${c ? esc(c.de) + (r.ocr ? " <small>(OCR: conferir)</small>" : "") : "<i>não encontrada: digite</i>"}</td><td>${c ? brl(Math.round(c.v * fator)) : "—"}</td></tr>`; });
        const conf = (r.conferencia || []).map(([t, okk, a, b]) => `<tr><td>${okk ? "✓" : "✗"} ${esc(t)}</td><td>${brl(Math.round(a * fator))}</td><td>${brl(Math.round(b * fator))}</td><td>${okk ? "bate" : "<b>não bate: diferença " + brl(Math.round((a - b) * fator)) + "</b>"}</td></tr>`).join("");
        const ach = Object.keys(C).length, uTxt = { 1: "reais", 1000: "milhares de reais", 1000000: "milhões de reais" }[un === "auto" ? r.unidade : +un];
        $("cdr").innerHTML = `<div class="scroll"><table class="mem"><thead><tr><th>Campo</th><th>Linha usada no arquivo</th><th>Valor</th></tr></thead><tbody>${linhas.join("")}</tbody></table></div>
          ${conf ? `<div class="scroll"><table class="mem" id="cdconf"><thead><tr><th>Conferência pelos totais</th><th>Soma</th><th>Total no arquivo</th><th>Resultado</th></tr></thead><tbody>${conf}</tbody></table></div>` : ""}
          <p class="note">${ach} de 9 campos preenchidos a partir de ${esc(demNome)} · valores em ${uTxt}${un === "auto" ? " (detectado)" : ""}. Confira cada linha; os campos continuam editáveis abaixo.${r.nota.map(n => " " + esc(n)).join("")}</p>`;
        try {
          const D = DEM.anos(demRows), esc2 = t => { if (!t) return t; const o = {}; for (const k in t) o[k] = t[k] == null ? null : t[k] * fator; return o; };
          D.atual.todos = esc2(D.atual.todos); if (D.anterior) D.anterior.todos = esc2(D.anterior.todos);
          EXT.AB = DEM.analise(D); EXT.NOT = DEM.notas(demRows); EXT.arq = demNome; pintarAB();
          const emp = demRows.slice(0, 15).map(c => c.join(" ").trim()).find(t => /\b(S\.?\s?A\.?|Ltda\.?|EIRELI|Sociedade Anônima)(\s|$)/i.test(t) && t.length < 90);
          if (emp && /^Cliente Exemplo/.test($("cn").value)) $("cn").value = emp.replace(/\s*[·|-]\s*CNPJ.*$/i, "").trim();
        } catch (e) { EXT.AB = null; EXT.NOT = null; $("cab").innerHTML = `<p class="note">Não deu para montar a análise de balanço: ${esc(e.message || "")}</p>`; }
        $("cdm").textContent = ach ? "Demonstrações lidas." : "Não reconheci as linhas. Confira se o arquivo tem os nomes das contas (ex.: Receita líquida, Patrimônio líquido).";
        go();
      };
      const pintarAB = () => {
        const AB = EXT.AB, NOT = EXT.NOT || []; if (!AB) { $("cab").innerHTML = ""; return; }
        const [ra, rb] = AB.rotulos, lin = AB.IND.filter(([k]) => AB.A[k] != null || (AB.B && AB.B[k] != null));
        const badge = n => `<b style="color:${NIV[n][1]}">${NIV[n][0]}</b>`;
        $("cab").innerHTML = `<h4 style="margin:14px 0 6px">Análise de balanço</h4>
          <div class="scroll"><table class="mem" id="cabt"><thead><tr><th>Indicador</th>${AB.B ? `<th>${esc(rb)}</th>` : ""}<th>${esc(ra)}</th>${AB.B ? "<th>Variação</th>" : ""}</tr></thead><tbody>
          ${lin.map(([k, n, f]) => `<tr><td>${esc(n)}</td>${AB.B ? `<td>${fmtI(AB.B[k], f)}</td>` : ""}<td>${fmtI(AB.A[k], f)}</td>${AB.B ? `<td>${varI(AB.A[k], AB.B[k], f)}</td>` : ""}</tr>`).join("")}</tbody></table></div>
          <h4 style="margin:12px 0 6px">Apontamentos</h4><ul id="caap">${AB.apontamentos.map(a => `<li>${badge(a.nivel)} · ${esc(a.tema)}: ${esc(a.texto)}</li>`).join("") || "<li>Nenhum apontamento.</li>"}</ul>
          <h4 style="margin:12px 0 6px">Notas explicativas e parecer do auditor</h4>${NOT.length ? `<ul id="canot">${NOT.map(n => `<li>${badge(n.nivel)} · <b>${esc(n.tema)}</b> (pág. ${n.pagina}): ${esc(n.trecho)}</li>`).join("")}</ul>` : `<p class="note" id="canot">Nenhum ponto de risco encontrado nas notas (ou o arquivo não tem notas explicativas).</p>`}
          <p class="note">Apontamentos por régua indicativa da equipe; leia o trecho completo da nota antes de decidir.</p>`;
      };
      $("cbf").addEventListener("change", async e => {
        const f = e.target.files[0]; if (!f) return; $("cbm").textContent = "Lendo " + f.name + "…";
        try {
          const L = await DEM.ler(f, t => { $("cbm") && ($("cbm").textContent = t); }), b = DEM.bureau(L);
          if (!b.achou) { EXT.BUR = null; $("cbr").innerHTML = ""; $("cbm").textContent = "Não reconheci o relatório do bureau: confira se tem score e pendências."; e.target.value = ""; return; }
          EXT.BUR = b; EXT.bur = f.name;
          if (b.score != null) $("cb").value = b.score;
          const rs = DEM.restricoes(b, P("cr", 0)); if (rs) $("cre").value = rs;
          $("cbr").innerHTML = `<div class="scroll"><table class="mem" id="cbt"><thead><tr><th>Item do bureau</th><th>Quantidade</th><th>Valor</th></tr></thead><tbody>
            ${b.score != null ? `<tr><td>Score</td><td>${b.score}</td><td>${b.pinad != null ? "inadimplência " + pc(b.pinad, 1) : ""}</td></tr>` : ""}
            ${b.itens.map(i => `<tr><td>${esc(i.nome)}</td><td>${i.qtd || (i.valor ? "—" : "0")}</td><td>${i.valor ? brl(i.valor) : "nada consta"}</td></tr>`).join("")}
            <tr><td><b>Total de restrições</b></td><td>${b.qtd}</td><td><b>${brl(b.total)}</b></td></tr></tbody></table></div>`;
          $("cbm").textContent = `${f.name}: score ${b.score ?? "não encontrado"}; restrições classificadas como "${{ nao: "nenhuma", poucas: "poucas e pequenas", relevantes: "relevantes" }[rs] || "—"}" (régua: relevantes se houver falência, recuperação ou cheque sem fundo, ou soma acima de R$ 50 mil ou 2% da receita). Confira e ajuste.`;
          go();
        } catch (err) { $("cbm").textContent = (err && err.message) || "Não deu para abrir o arquivo."; }
        e.target.value = "";
      });
      $("cdf").addEventListener("change", async e => {
        const fs = [...e.target.files]; if (!fs.length) return; $("cdm").textContent = "Lendo " + (fs.length > 1 ? fs.length + " arquivos" : fs[0].name) + "…";
        try { demRows = []; let oc = null; for (const f of fs) { const L = await DEM.ler(f, t => { $("cdm") && ($("cdm").textContent = t); }); demRows.push(...L); if (L.ocr) oc = oc ? { paginas: oc.paginas + L.ocr.paginas, conf: (oc.conf + L.ocr.conf) / 2 } : L.ocr; } demRows.ocr = oc; demNome = fs.map(f => f.name).join(", "); aplicarDem(); }
        catch (err) { demRows = null; $("cdm").textContent = (err && err.message) || "Não deu para abrir o arquivo."; }
        e.target.value = "";
      });
      $("cdcol").addEventListener("change", aplicarDem); $("cdun").addEventListener("change", aplicarDem);
      $("cbal").onclick = () => { const u = window.BAL && BAL.ultimo && BAL.ultimo();
        if (!u) { $("cdm").textContent = "Abra antes a Análise do balancete com o balancete do cliente."; return; }
        const { G, T, R, an } = u.m, set = (id, v) => { $(id).value = Math.round(v); };
        set("cr", R.RL * an); set("ce", R.EBITDA * an); set("cl", R.LL * an); set("cpl", R.PLf); set("cac", G.AC); set("cpc", G.PC); set("cd", T.divida); set("cx", T.caixa); set("cat", R.AT);
        if (u.empresa) $("cn").value = u.empresa.split(" · ")[0];
        $("cdm").textContent = `Números trazidos da Análise do balancete${u.empresa ? " (" + u.empresa + ")" : ""}${an !== 1 ? ", anualizados" : ""}.`; go(); };
      for (const e of document.querySelectorAll("#tw input, #tw select")) e.addEventListener("input", go);
      const pesos = () => { const t = [0, 1, 2, 3, 4].reduce((a, i) => a + Math.max(0, P("pw" + i, 0)), 0); $("pwm").textContent = Math.round(t) === 100 ? "Pesos somam 100." : `Pesos somam ${num(t, 0)}: a nota é ajustada para a escala de 0 a 100.`; };
      $("cpol").addEventListener("input", pesos); pesos();
      $("psv").onclick = () => { try { localStorage.setItem("credito.politica", JSON.stringify(polTela())); $("pm").textContent = "Política salva."; $("cpolst").textContent = "· usando a política salva da empresa"; go(); } catch (e) { $("pm").textContent = "Não deu para salvar aqui."; } };
      $("prs").onclick = () => { try { localStorage.removeItem("credito.politica"); } catch (e) {} const d = $("cpol"); d.outerHTML = polHtml(POL0); $("cpol").open = true; this.on(); $("pm").textContent = "Política padrão restaurada."; };
      ligar("c", () => this.rel(), { tipo: "Análise de crédito", especialista: "Tiago · Tesouraria e Recebíveis" }, () => this.tabela(this.calc())); go();
    },
  };
  const lista = [emp, inv, pre, fol, res, cre];
  window.CALC = {
    ferramentas: lista.map(f => ({ id: f.id, rotulo: f.rotulo, html: () => f.html(), on: () => f.on() })),
    usar: u => { ({ esc, brl, num, dica, glossario, q, lerPainelDados } = u); $ = id => { const w = document.getElementById("tw"); return w ? w.querySelector("#" + id) : null; }; }, GLOSS,
    kit: { P, pc, inp, T3, barra, caixa, ligar, SEL, G, r2, TAB, h: () => ({ $, esc, brl, num, dica, glossario }) }, // para outros módulos de ferramenta (ex.: escalas.js)
    _t: { inss, irrf, avos13, avos13Ano, avosFerias, res, emp, inv, pre, fol, cre, POL0 },
  };
})();
