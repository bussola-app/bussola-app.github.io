/* Bússola: escalas e folgas com o fim da 6x1 (EC 141/2026) · Fernanda · RH
   Compara a escala atual com a nova (pessoas, custo, salário-hora) e monta uma escala de 4 semanas
   que a pessoa edita clicando nas células: a cobertura por dia e as regras são conferidas na hora. */
(function () {
  "use strict";
  if (!window.CALC || !CALC.kit) return;
  const K = CALC.kit, H = () => K.h(), $ = id => H().$(id), P = (id, d) => K.P(id, d);
  const brl = v => H().brl(v), num = (v, c) => H().num(v, c), esc = s => H().esc(s);
  const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"], SEM = 4;

  // Regras da jornada. Datas e limites marcados para conferir no texto da EC 141/2026 publicado no DOU.
  const REG = {
    antiga: { nome: "Regra antiga (até 44h e 1 folga por semana)", teto: 44, folgas: 1, diaria: 8, quando: "até a 1ª etapa" },
    e1: { nome: "1ª etapa da EC 141/2026 (até 42h e 2 folgas por semana)", teto: 42, folgas: 2, diaria: 8, quando: "a partir de 16/12/2026 (dois meses após a publicação de 16/10/2026) [VERIFICAR a contagem: fontes citam 15 a 17/12]", transicao: true },
    e2: { nome: "2ª etapa da EC 141/2026 (até 40h, 8h por dia e 2 folgas)", teto: 40, folgas: 2, diaria: 8, quando: "um ano após a 1ª etapa, por volta de 16/12/2027 [VERIFICAR]" },
  };
  // Escalas: dias por semana e horas por dia (12x36 alterna 36h e 48h, média de 42h)
  const ESC = {
    "6x1-44": { nome: "6x1 · 44h (7h20 por dia)", dias: 6, hd: 44 / 6 },
    "5x2-44": { nome: "5x2 · 44h (8h48 por dia)", dias: 5, hd: 8.8 },
    "5x2-42": { nome: "5x2 · 42h (8h24 por dia)", dias: 5, hd: 8.4 },
    "5x2-40": { nome: "5x2 · 40h (8h por dia)", dias: 5, hd: 8 },
    "4x3-40": { nome: "4x3 · 40h (10h por dia)", dias: 4, hd: 10 },
    "12x36": { nome: "12x36 (média de 42h)", dias: 3.5, hd: 12, alterna: true },
  };
  const semanal = e => e.alterna ? 42 : e.dias * e.hd;
  const hm = h => { const t = Math.round(h * 60); return Math.floor(t / 60) + "h" + String(t % 60).padStart(2, "0"); };
  const custoPessoa = (s, enc, ben) => { const fg = K.TAB.fgts, p13 = s / 12, pfer = s / 12 * 4 / 3; return s + s * fg + s * enc + p13 + pfer + (p13 + pfer) * (enc + fg) + ben; };

  let grade = null; // grade[p][semana*7+dia] = "T" | "F" | "-" (fechado)

  function ler() {
    const abre = DIAS.map((_, d) => !!($("ed" + d) || {}).checked);
    const r = { area: (($("ea") || {}).value || "").trim() || "Equipe", abre, hab: Math.max(0, P("eh", 10)), k: Math.max(1, Math.round(P("ek", 2))),
      atual: ESC[$("eat").value], novo: ESC[$("enw").value], idAtual: $("eat").value, idNovo: $("enw").value, regra: REG[$("erg").value], idRegra: $("erg").value,
      hoje: Math.max(0, Math.round(P("en", 6))), sal: P("es", 2500), enc: P("ee", 27.8) / 100, ben: P("eb", 600), res: P("ers", 10) / 100, comercio: $("eco").checked };
    r.diasAbertos = abre.filter(Boolean).length;
    r.cobertura = r.diasAbertos * r.hab * r.k; // horas de posto por semana
    const precisa = e => { if (!r.diasAbertos) return 0;
      const porHoras = r.cobertura / semanal(e) * (1 + r.res);
      const porDia = r.abre.reduce((s, a) => s + (a ? Math.ceil(r.hab * r.k / e.hd) : 0), 0) / (e.alterna ? 3.5 : e.dias) * (1 + r.res); // turnos por dia ÷ dias que cada um trabalha
      return Math.ceil(Math.max(porHoras, porDia) - 1e-9); };
    r.precAtual = precisa(r.atual); r.precNovo = precisa(r.novo);
    r.cp = custoPessoa(r.sal, r.enc, r.ben);
    r.custoHoje = r.hoje * r.cp; r.custoAtual = r.precAtual * r.cp; r.custoNovo = r.precNovo * r.cp;
    r.div = { "6x1-44": 220, "5x2-44": 220 }[r.idAtual] || Math.round(semanal(r.atual) * 5);
    r.divNovo = Math.round(Math.min(semanal(r.novo), r.regra.teto) * 5);
    r.hora = r.sal / r.div; r.horaNova = r.sal / r.divNovo;
    r.needDia = r.abre.map(a => a ? Math.ceil(r.hab * r.k / r.novo.hd) : 0);
    return r;
  }

  /* ---------- escala automática ---------- */
  function gerar(r, n) {
    const G = [];
    for (let p = 0; p < n; p++) G.push(Array(SEM * 7).fill("T").map((_, i) => r.abre[i % 7] ? "T" : "-"));
    if (r.novo.alterna) { // 12x36: dia sim, dia não, defasado por pessoa
      for (let p = 0; p < n; p++) for (let i = 0; i < SEM * 7; i++) if (G[p][i] !== "-") G[p][i] = (i + p) % 2 === 0 ? "T" : "F";
      return G;
    }
    const fechados = r.abre.filter(a => !a).length, extra = Math.max(0, Math.round(7 - r.novo.dias) - fechados);
        for (let w = 0; w < SEM; w++) {
      const cnt = r.abre.map((a, d) => a ? n : 0);
      const ordem = [...Array(n).keys()].map(i => (i + w) % n);
      for (const p of ordem) {
        const livres = [0, 1, 2, 3, 4, 5, 6].filter(d => r.abre[d]);
        if (!extra || !livres.length) continue;
        const cand = []; // conjuntos de 1 ou 2 dias de folga entre os dias abertos
        if (extra === 1) for (const d of livres) cand.push([d]);
        else for (let i = 0; i < livres.length; i++) for (let j = i + 1; j < livres.length; j++) cand.push([livres[i], livres[j]]);
        const forcaDom = r.comercio && r.abre[6] && ((w - p) % 3 + 3) % 3 === 0; // rodízio: cada pessoa folga um domingo a cada 3 semanas
        let best = null, bs = -Infinity;
        for (const c of cand.length ? cand : [[]]) {
          const set = extra > 2 ? livres.slice(0, extra) : c;
          let sc = set.reduce((s, d) => s + (cnt[d] - r.needDia[d]) * 10 - (cnt[d] - 1 < r.needDia[d] ? 500 : 0), 0); // não deixar o dia descoberto
          const junto = set.length === 2 && (Math.abs(set[0] - set[1]) === 1 || (set.includes(0) && set.includes(6)));
          const comFechado = set.some(d => !r.abre[(d + 1) % 7] || !r.abre[(d + 6) % 7]);
          sc += (junto ? 6 : 0) + (comFechado ? 4 : 0) + ((set[0] + p + w) % 7) * 0.01;
          if (forcaDom) sc += set.includes(6) ? 1000 : 0; else if (r.comercio && set.includes(6)) sc -= 3;
          if (sc > bs) { bs = sc; best = set; }
        }
        for (const d of best) { G[p][w * 7 + d] = "F"; cnt[d]--; }
      }
    }
    return G;
  }

  /* ---------- conferência ---------- */
  function conferir(r, G) {
    const n = G.length, e = r.novo, reg = r.regra, dia = [], pessoas = [], alertas = [];
    for (let i = 0; i < SEM * 7; i++) { const esc_ = G.reduce((s, g) => s + (g[i] === "T" ? 1 : 0), 0); dia.push({ esc: esc_, prec: r.needDia[i % 7], ok: esc_ >= r.needDia[i % 7] }); }
    for (let p = 0; p < n; p++) {
      const g = G[p], sem = [];
      for (let w = 0; w < SEM; w++) { const t = g.slice(w * 7, w * 7 + 7).filter(x => x === "T").length; sem.push({ dias: t, horas: t * e.hd, folgas: 7 - t, domingo: g[w * 7 + 6] !== "T" }); }
      const media = sem.reduce((s, x) => s + x.horas, 0) / SEM, prob = [];
      if (e.alterna) { if (media > reg.teto + 1e-6) prob.push(`média de ${num(media, 1)}h por semana acima de ${reg.teto}h`);
        for (let i = 1; i < SEM * 7; i++) if (g[i] === "T" && g[i - 1] === "T") { prob.push("dois plantões de 12h seguidos (sem as 36h de descanso)"); break; } }
      else { const acima = sem.filter(x => x.horas > reg.teto + 1e-6).length; if (acima) prob.push(`${acima} semana(s) acima de ${reg.teto}h`);
        const poucas = sem.filter(x => x.folgas < reg.folgas).length; if (poucas) prob.push(`${poucas} semana(s) com menos de ${reg.folgas} folga(s)`); }
      if (r.comercio && r.abre[6]) for (let w = 0; w + 3 <= SEM; w++) if (!sem.slice(w, w + 3).some(x => x.domingo)) { prob.push("sem domingo de folga em 3 semanas seguidas"); break; }
      pessoas.push({ sem, media, prob });
    }
    const falta = dia.filter(d => !d.ok).length;
    if (falta) alertas.push(`${falta} dia(s) com menos pessoas do que o necessário para cobrir o horário.`);
    const comProb = pessoas.filter(p => p.prob.length).length;
    if (comProb) alertas.push(`${comProb} pessoa(s) com escala fora da regra escolhida.`);
    if (e.hd > reg.diaria + 1e-6 && !e.alterna) alertas.push(`Jornada de ${hm(e.hd)} por dia passa de ${reg.diaria}h: só com acordo ou convenção coletiva${reg.transicao ? " (a EC 141 permite isso na transição da 1ª etapa)" : ""} [VERIFICAR].`);
    if (e.alterna) alertas.push("12x36 exige acordo individual escrito ou convenção coletiva (CLT, art. 59-A) [VERIFICAR se segue válida com a EC 141].");
    if (r.idNovo === "6x1-44" && reg.folgas >= 2) alertas.push("A 6x1 deixa de ser permitida com a EC 141/2026 (duas folgas por semana).");
    return { dia, pessoas, alertas, falta, comProb };
  }

  /* ---------- tela ---------- */
  const SELx = (id, rot, obj, v) => `<label><span>${rot}</span><select id="${id}">${Object.entries(obj).map(([k, o]) => `<option value="${k}"${k === v ? " selected" : ""}>${esc(o.nome)}</option>`).join("")}</select></label>`;
  function html() {
    grade = null;
    return `<section class="p"><h3>Escalas e folgas: fim da 6x1</h3>
      <div class="note" style="margin-bottom:12px"><b>O que muda (EC 141/2026, publicada em 16/10/2026):</b> fim da escala 6x1, com duas folgas remuneradas por semana, uma de preferência no domingo.
        1ª etapa: até 42h por semana ${esc(REG.e1.quando)}. Na transição, acordo ou convenção coletiva pode ampliar a jornada diária. 2ª etapa: até 40h por semana e 8h por dia, ${esc(REG.e2.quando)}. O salário não pode ser reduzido.</div>
      <div class="f"><label><span>Área ou equipe</span><input id="ea" type="text" value="Loja Centro"></label>${K.inp("eh", "Horas abertas por dia", 12)}${K.inp("ek", "Pessoas ao mesmo tempo", 3, ' step="1" min="1"')}${K.inp("en", "Pessoas na equipe hoje", 7, ' step="1" min="0"')}</div>
      <fieldset><legend>Dias de funcionamento</legend><div class="f" style="gap:10px">${DIAS.map((d, i) => `<label style="flex-direction:row;align-items:center;gap:6px;min-width:0"><input id="ed${i}" type="checkbox" checked> ${d}</label>`).join("")}
        <label style="flex-direction:row;align-items:center;gap:6px;min-width:0"><input id="eco" type="checkbox" checked> Comércio (domingo de folga a cada 3 semanas)</label></div></fieldset>
      <div class="f">${SELx("eat", "Escala atual", ESC, "6x1-44")}${SELx("enw", "Escala nova", ESC, "5x2-42")}${SELx("erg", "Regra a conferir", REG, "e1")}</div>
      <div class="f">${K.inp("es", "Salário médio (R$)", 2500)}${K.inp("ee", "Encargos patronais (%)", 27.8)}${K.inp("eb", "Benefícios por pessoa (R$/mês)", 600)}${K.inp("ers", "Reserva para férias e faltas (%)", 10)}</div></section>
      <section class="p" style="margin-top:16px" aria-live="polite"><h3>Resultado</h3><div id="eo"></div></section>
      <section class="p" style="margin-top:16px"><h3>Simulador da escala (4 semanas)</h3>
        <div class="relbar" style="margin:0 0 10px">${K.inp("ep", "Pessoas na simulação", 6, ' step="1" min="1" max="40" style="max-width:90px"')}<button type="button" id="egen">Gerar escala automática</button><small>Clique numa célula para trocar trabalho (T) e folga (F). A cobertura e as regras são conferidas na hora.</small></div>
        <div id="eg"></div><div id="ev"></div>${K.barra("e")}${H().glossario(["Escala 6x1", "Escala 5x2", "Escala 12x36", "Divisor de horas", "Reserva técnica"])}</section>${K.caixa("e")}`;
  }
  function pintarGrade(r) {
    const G = grade, C = conferir(r, G), cor = x => x === "T" ? "background:var(--accent,#2f6fed);color:#fff" : x === "F" ? "background:transparent;outline:1px dashed var(--line,#666)" : "opacity:.35";
    const cab = `<tr><th>Pessoa</th>${[...Array(SEM)].map((_, w) => DIAS.map(d => `<th style="font-size:11px;padding:2px">${d}${d === "Seg" ? `<br><small>S${w + 1}</small>` : ""}</th>`).join("")).join("")}<th>Horas/sem.</th><th>Situação</th></tr>`;
    const lin = G.map((g, p) => `<tr><td>P${p + 1}</td>${g.map((x, i) => `<td style="padding:1px"><button type="button" class="ec" data-p="${p}" data-i="${i}" ${x === "-" ? "disabled" : ""} style="width:26px;min-height:0;padding:3px 0;font-size:11px;${cor(x)}">${x}</button></td>`).join("")}
      <td>${num(C.pessoas[p].media, 1)}</td><td>${C.pessoas[p].prob.length ? `<span style="color:var(--hot)" title="${esc(C.pessoas[p].prob.join("; "))}">⚠ ${esc(C.pessoas[p].prob[0])}</span>` : "✓"}</td></tr>`).join("");
    const cob = `<tr><td><b>Escalados</b></td>${C.dia.map(d => `<td style="text-align:center;font-size:11px;${d.ok ? "" : "color:var(--hot);font-weight:700"}">${d.prec || d.esc ? d.esc : ""}</td>`).join("")}<td colspan="2"></td></tr>
      <tr><td><b>Necessários</b></td>${C.dia.map(d => `<td style="text-align:center;font-size:11px">${d.prec || ""}</td>`).join("")}<td colspan="2"></td></tr>`;
    $("eg").innerHTML = `<div class="scroll"><table class="mem" id="egt" style="font-size:12px"><thead>${cab}</thead><tbody>${lin}${cob}</tbody></table></div>`;
    $("ev").innerHTML = C.alertas.length ? `<ul id="eal">${C.alertas.map(a => `<li style="color:var(--hot)">${esc(a)}</li>`).join("")}</ul>` : `<p class="note" id="eal">✓ A escala cobre todos os dias e todas as pessoas estão dentro da regra escolhida.</p>`;
    for (const b of $("eg").querySelectorAll(".ec")) b.onclick = () => { const p = +b.dataset.p, i = +b.dataset.i; grade[p][i] = grade[p][i] === "T" ? "F" : "T"; pintarGrade(ler()); };
    return C;
  }
  function pintar(regerar) {
    const r = ler(), d = r.custoNovo - r.custoAtual;
    if (regerar || !grade) { const n = Math.max(1, Math.min(40, Math.round(P("ep", r.precNovo) || r.precNovo))); grade = gerar(r, n); }
    $("eo").innerHTML = `<div class="kpi"><div><span>Pessoas: hoje → necessárias</span><b>${r.hoje} → ${r.precNovo}</b></div><div><span>Custo mensal da escala nova</span><b>${brl(r.custoNovo)}</b></div>
        <div><span>Diferença sobre a escala atual</span><b style="color:${d > 0 ? "var(--hot)" : "inherit"}">${d >= 0 ? "+" : ""}${brl(d)}</b></div><div><span>Salário-hora: atual → novo</span><b>${brl(r.hora)} → ${brl(r.horaNova)}</b></div></div>
      ${K.T3(["", r.atual.nome, r.novo.nome], tabelaComp(r).slice(1).map(l => l))}
      <p class="note">Cobertura de ${num(r.cobertura, 0)} horas de posto por semana (${r.diasAbertos} dias × ${num(r.hab, 1)}h × ${r.k} pessoa(s)), com ${num(r.res * 100, 0)}% de reserva para férias e faltas. O salário mensal não muda; o divisor menor aumenta o salário-hora, as horas extras e o adicional noturno.</p>`;
    return { r, C: pintarGrade(r) };
  }
  function tabelaComp(r) {
    const L = (e, prec, div, hora) => [String(e.alterna ? "alternados" : num(e.dias, 0)), hm(e.hd), num(semanal(e), 1) + "h", String(div), brl(hora), brl(hora * 1.5), String(prec), brl(prec * r.cp)];
    const a = L(r.atual, r.precAtual, r.div, r.hora), b = L(r.novo, r.precNovo, r.divNovo, r.horaNova);
    return [["Item", "Escala atual", "Escala nova"], ...["Dias de trabalho por semana", "Horas por dia", "Horas por semana", "Divisor do salário-hora", "Salário-hora", "Hora extra (50%)", "Pessoas necessárias", "Custo mensal da equipe"].map((n, i) => [n, a[i], b[i]])];
  }

  /* ---------- relatório executivo ---------- */
  function rel() {
    const r = ler(); if (!grade) grade = gerar(r, r.precNovo); const C = conferir(r, grade), d = r.custoNovo - r.custoAtual, dp = r.custoAtual ? d / r.custoAtual : 0, t = tabelaComp(r);
    const contr = r.precNovo - r.hoje;
    const exec = [`- O que muda: ${r.regra.nome}, ${r.regra.quando}.`,
      `- Pessoas: a ${r.area} tem ${r.hoje} hoje; na ${r.novo.nome} precisa de ${r.precNovo} (${contr > 0 ? `contratar ${contr}` : contr < 0 ? `sobram ${-contr}` : "mesmo quadro"}).`,
      `- Custo: ${brl(r.custoNovo)} por mês na escala nova, ${d >= 0 ? "+" : ""}${brl(d)} (${num(dp * 100, 1)}%) sobre o necessário na escala atual.`,
      `- Salário-hora: de ${brl(r.hora)} para ${brl(r.horaNova)} (divisor ${r.div} → ${r.divNovo}); horas extras e adicional noturno sobem na mesma proporção.`,
      `- Escala simulada: ${C.falta ? `${C.falta} dia(s) sem cobertura completa` : "cobre todos os dias"}; ${C.comProb ? `${C.comProb} pessoa(s) fora da regra` : "todas as pessoas dentro da regra"}.`].join("\n");
    const gw = w => (grade || []).map((g, p) => { const s = g.slice(w * 7, w * 7 + 7); return s.map((x, i) => x === "F" ? DIAS[i] : null).filter(Boolean).join(", ") || "—"; });
    return { titulo: `Escalas e folgas com o fim da 6x1: ${r.area}`,
      resumo: `Na ${r.regra.nome.charAt(0).toLowerCase() + r.regra.nome.slice(1)}, a ${r.area} passa da ${r.atual.nome} para a ${r.novo.nome}. Precisa de ${r.precNovo} pessoas (hoje são ${r.hoje}) e o custo mensal fica em ${brl(r.custoNovo)}, ${d >= 0 ? "alta" : "queda"} de ${num(Math.abs(dp) * 100, 1)}%. O salário não pode ser reduzido; o salário-hora sobe de ${brl(r.hora)} para ${brl(r.horaNova)}.`,
      destaques: [{ rotulo: "Pessoas (hoje → nova)", valor: `${r.hoje} → ${r.precNovo}` }, { rotulo: "Custo mensal novo", valor: brl(r.custoNovo) }, { rotulo: "Variação do custo", valor: `${d >= 0 ? "+" : ""}${num(dp * 100, 1)}%` }, { rotulo: "Salário-hora novo", valor: brl(r.horaNova) }],
      secoes: [{ titulo: "Resumo executivo", texto: exec },
        { titulo: "O que muda com a EC 141/2026", texto: `- Fim da escala 6x1: duas folgas remuneradas por semana, uma de preferência no domingo.\n- 1ª etapa: até 42 horas por semana, ${REG.e1.quando}. Na transição, acordo ou convenção coletiva pode ampliar a jornada diária.\n- 2ª etapa: até 40 horas por semana e 8 horas por dia, ${REG.e2.quando}.\n- Proibida a redução do salário por causa da jornada menor.\n- O divisor do salário-hora cai (220 → 210 → 200), o que aumenta horas extras, adicional noturno e DSR sobre variáveis.` },
        { titulo: "Alertas da escala simulada", texto: C.alertas.length ? C.alertas.map(a => "- " + a).join("\n") : "- A escala cobre todos os dias e todas as pessoas estão dentro da regra." },
        { titulo: "Plano de ação", texto: "1. Mapear escalas, jornadas e convenção coletiva por área.\n2. Fechar a nova escala e o número de contratações.\n3. Recalcular salário-hora, horas extras e adicional noturno na folha.\n4. Formalizar: aditivo ou comunicado de jornada, ajuste do ponto e do banco de horas, conversa com o sindicato.\n5. Comunicar à equipe as folgas e os horários, deixando claro que o salário não muda.\n6. Acompanhar horas extras, cobertura dos picos e faltas nos primeiros meses." }],
      graficos: [{ tipo: "colunas", titulo: "Cobertura por dia (semana 1): necessárias × escaladas", unidade: "pessoas", rotulos: DIAS, series: [{ nome: "Necessárias", valores: C.dia.slice(0, 7).map(x => x.prec) }, { nome: "Escaladas", valores: C.dia.slice(0, 7).map(x => x.esc) }] },
        { tipo: "colunas", titulo: "Custo mensal da equipe", unidade: "R$", rotulos: ["Hoje", "Escala atual (necessário)", "Escala nova"], series: [{ nome: "R$", valores: [r.custoHoje, r.custoAtual, r.custoNovo].map(Math.round) }] }],
      tabelas: [{ titulo: "Escala atual × escala nova", colunas: t[0], linhas: t.slice(1) },
        { titulo: "Folgas da escala simulada", colunas: ["Pessoa", ...[...Array(SEM)].map((_, w) => "Semana " + (w + 1)), "Horas/semana", "Situação"], linhas: (grade || []).map((g, p) => [`P${p + 1}`, ...[...Array(SEM)].map((_, w) => gw(w)[p]), num(C.pessoas[p].media, 1), C.pessoas[p].prob.join("; ") || "ok"]) }],
      recomendacoes: ["Validar a escala com o sindicato e registrar em acordo quando a jornada diária passar de 8h.", "Usar o novo salário-hora no cálculo de horas extras a partir da vigência.", "Rever a escala depois de um mês com os dados de ponto (horas extras e faltas)."],
      verificar: ["Data exata da 1ª etapa no DOU (fontes citam 15, 16 ou 17/12/2026) e da 2ª etapa", "Divisor do salário-hora adotado pela convenção coletiva (220, 210, 200)", "Regras de domingos e feriados da categoria (comércio: Lei 10.101/2000, art. 6º)", "Exceções da EC 141 (servidores, diploma superior e salário alto) e regulamentação em lei", "Intervalo de 11h entre jornadas (CLT, art. 66) e intrajornada (art. 71) nos horários reais"],
      glossario: ["Escala 6x1", "Escala 5x2", "Escala 12x36", "Divisor de horas", "Reserva técnica"].map(K.G),
      fontes: [{ nome: "Constituição Federal, art. 7º, XIII e XV, com a EC 141/2026", url: "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm" }, { nome: "CLT: arts. 58, 59-A (12x36), 66, 67 e 71", url: "https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm" },
        { nome: "Lei 10.101/2000, art. 6º (domingos no comércio)", url: "https://www.planalto.gov.br/ccivil_03/leis/l10101.htm" }, { nome: "Método da equipe: Fernanda · RH (skill jornada-ec141-6x1)" }] };
  }

  function on() {
    for (const e of document.querySelectorAll("#tw input, #tw select")) if (e.id !== "ep") e.addEventListener("input", () => { const r = ler(); $("ep").value = r.precNovo; pintar(true); });
    $("ep").addEventListener("input", () => pintar(true));
    $("egen").onclick = () => pintar(true);
    K.ligar("e", rel, { tipo: "Escalas e folgas", especialista: "Fernanda · RH" }, () => tabelaComp(ler()));
    $("ep").value = ler().precNovo; pintar(true);
  }

  Object.assign(CALC.GLOSS, {
    "Escala 6x1": "Seis dias de trabalho e um de folga por semana. Deixa de ser permitida com a EC 141/2026, que exige duas folgas semanais.",
    "Escala 5x2": "Cinco dias de trabalho e duas folgas por semana. É a escala mais comum depois da EC 141/2026.",
    "Escala 12x36": "Doze horas de trabalho e trinta e seis de descanso. Média de 42h por semana; exige acordo ou convenção (CLT, art. 59-A).",
    "Divisor de horas": "Número que divide o salário mensal para achar o salário-hora: jornada semanal × 5 (44h → 220, 42h → 210, 40h → 200).",
    "Reserva técnica": "Folga no quadro de pessoas para cobrir férias, faltas e afastamentos sem deixar o posto descoberto. Costuma ficar entre 8% e 15%.",
  });
  CALC.ferramentas.push({ id: "escalas", rotulo: "Escalas e folgas: fim da 6x1 · Fernanda", html, on });
  window.ESCALAS = { REG, ESC, gerar, conferir, ler, rel, custoPessoa, semanal, get grade() { return grade; }, set grade(g) { grade = g; } };
})();
