/* Bússola: Agenda (vencimentos fiscais e trabalhistas, lembretes, alertas do painel) e histórico de cálculos.
   Tudo fica no navegador (localStorage). Recebe os utilitários do index.html por AGENDA.usar(). */
(function () {
  "use strict";
  let esc, brl, num, dica, glossario, store, lerPainelDados, irPara;
  const $ = id => document.getElementById(id);
  const DIA = 864e5;
  const U = (a, m, d) => new Date(Date.UTC(a, m, d));
  const hojeU = () => { const h = new Date(); return U(h.getFullYear(), h.getMonth(), h.getDate()); };
  const iso = d => d.toISOString().slice(0, 10);
  const deIso = s => { const [a, m, d] = String(s).split("-").map(Number); return U(a, m - 1, d); };
  const br = d => iso(d).split("-").reverse().join("/");
  const SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* ---------- feriados nacionais e dias sem expediente bancário ---------- */
  function pascoa(Y) { // algoritmo de Meeus/Jones/Butcher (calendário gregoriano)
    const a = Y % 19, b = Math.floor(Y / 100), c = Y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      x = h + l - 7 * m + 114;
    return U(Y, Math.floor(x / 31) - 1, (x % 31) + 1);
  }
  const cacheF = {};
  function feriados(a) {
    if (cacheF[a]) return cacheF[a];
    const p = pascoa(a), mv = n => iso(new Date(p.getTime() + n * DIA));
    const L = { [`${a}-01-01`]: "Confraternização Universal", [`${a}-04-21`]: "Tiradentes", [`${a}-05-01`]: "Dia do Trabalho", [`${a}-09-07`]: "Independência",
      [`${a}-10-12`]: "Nossa Senhora Aparecida", [`${a}-11-02`]: "Finados", [`${a}-11-15`]: "Proclamação da República", [`${a}-11-20`]: "Consciência Negra", [`${a}-12-25`]: "Natal",
      [mv(-48)]: "Carnaval (sem expediente bancário)", [mv(-47)]: "Carnaval (sem expediente bancário)", [mv(-2)]: "Sexta-feira Santa", [mv(60)]: "Corpus Christi (sem expediente bancário)" };
    return cacheF[a] = L;
  }
  const feriado = d => feriados(d.getUTCFullYear())[iso(d)];
  const util = d => { const w = d.getUTCDay(); return w !== 0 && w !== 6 && !feriado(d); };
  const antes = d => { while (!util(d)) d = new Date(d.getTime() - DIA); return d; };
  const depois = d => { while (!util(d)) d = new Date(d.getTime() + DIA); return d; };
  const ultimoUtil = (a, m) => antes(U(a, m + 1, 0));
  function nUtil(a, m, n, sabado) { let d = U(a, m, 1), k = 0; for (;;) { const w = d.getUTCDay(); if (w !== 0 && (sabado || w !== 6) && !feriado(d)) { k++; if (k === n) return d; } d = new Date(d.getTime() + DIA); } }

  /* ---------- obrigações: vencimento no mês m (0-11) do ano a; competência = mês anterior ---------- */
  const OBR = [
    { id: "salario", nome: "Salário do mês anterior", quem: "emp", fonte: "CLT, art. 459, §1º", regra: "até o 5º dia útil (sábado conta como dia útil) [VERIFICAR convenção coletiva]", data: (a, m) => nUtil(a, m, 5, true) },
    { id: "fgts", nome: "FGTS (FGTS Digital)", quem: "emp", fonte: "Lei 8.036/1990, art. 15 (Lei 14.438/2022)", regra: "dia 20; em dia não útil, antecipa [VERIFICAR]", data: (a, m) => antes(U(a, m, 20)) },
    { id: "inss", nome: "INSS e contribuições (DCTFWeb)", quem: "emp", fonte: "Lei 8.212/1991, art. 30, I, b, e §2º, II", regra: "dia 20; em dia não útil, antecipa", data: (a, m) => antes(U(a, m, 20)) },
    { id: "irrf", nome: "IRRF sobre salários e serviços", quem: "emp", fonte: "Lei 11.196/2005, art. 70, I, d (Lei 11.933/2009)", regra: "último dia útil do 2º decêndio (até o dia 20)", data: (a, m) => antes(U(a, m, 20)) },
    { id: "das", nome: "DAS do Simples Nacional", quem: "simples", fonte: "LC 123/2006, art. 21, III; Resolução CGSN 140/2018, art. 40", regra: "dia 20; em dia não útil, prorroga [VERIFICAR]", data: (a, m) => depois(U(a, m, 20)) },
    { id: "reinf", nome: "EFD-Reinf (entrega)", quem: "lucro", fonte: "IN RFB 2.043/2021", regra: "dia 15; em dia não útil, antecipa [VERIFICAR]", data: (a, m) => antes(U(a, m, 15)) },
    { id: "piscofins", nome: "PIS e COFINS", quem: "lucro", fonte: "Lei 10.637/2002, art. 10, e Lei 10.833/2003, art. 11 (Lei 11.933/2009)", regra: "dia 25; em dia não útil, antecipa", data: (a, m) => antes(U(a, m, 25)) },
    { id: "irpjm", nome: "IRPJ e CSLL por estimativa mensal", quem: "real", fonte: "Lei 9.430/1996, art. 6º", regra: "último dia útil do mês seguinte", data: (a, m) => ultimoUtil(a, m) },
    { id: "irpjt", nome: "IRPJ e CSLL do trimestre (quota única ou 1ª quota)", quem: "lucro", fonte: "Lei 9.430/1996, art. 5º", regra: "último dia útil do mês seguinte ao trimestre", meses: [0, 3, 6, 9], competencia: (a, m) => `${m / 3 || 4}º trimestre de ${m ? a : a - 1}`, data: (a, m) => ultimoUtil(a, m) },
    { id: "13a", nome: "13º salário: 1ª parcela", quem: "emp", fonte: "Lei 4.749/1965, art. 2º", regra: "entre fevereiro e novembro (prática: até 30/11); em dia não útil, antecipa [VERIFICAR]", meses: [10], competencia: a => `${a}`, data: a => antes(U(a, 10, 30)) },
    { id: "13b", nome: "13º salário: 2ª parcela", quem: "emp", fonte: "Lei 4.749/1965, art. 1º", regra: "até 20/12; em dia não útil, antecipa [VERIFICAR]", meses: [11], competencia: a => `${a}`, data: a => antes(U(a, 11, 20)) },
  ];
  const cfg = () => Object.assign({ regime: "presumido", emp: true }, store.get("agenda.cfg") || {});
  const vale = (o, c) => o.quem === "emp" ? c.emp : o.quem === "simples" ? c.regime === "simples" : o.quem === "lucro" ? c.regime !== "simples" : o.quem === "real" ? c.regime === "real" : true;
  function vencimentos(dias = 60) {
    const c = cfg(), h = hojeU(), fim = new Date(h.getTime() + dias * DIA), L = [];
    for (let k = -1; k <= Math.ceil(dias / 28) + 1; k++) {
      const ref = U(h.getUTCFullYear(), h.getUTCMonth() + k, 1), a = ref.getUTCFullYear(), m = ref.getUTCMonth();
      for (const o of OBR) {
        if (!vale(o, c) || (o.meses && !o.meses.includes(m))) continue;
        const d = o.data(a, m); if (d < h || d > fim) continue;
        const cp = o.competencia ? o.competencia(a, m) : (() => { const p = U(a, m - 1, 1); return `${MES[p.getUTCMonth()]}/${p.getUTCFullYear()}`; })();
        L.push({ tipo: "obr", id: o.id + iso(d), d, nome: o.nome, comp: cp, regra: o.regra, fonte: o.fonte });
      }
    }
    for (const l of lembretes()) { const d = proxima(l, h); if (d && d <= fim) L.push({ tipo: "lem", id: l.id, d, nome: l.titulo, comp: "", regra: l.rep === "mensal" ? "todo mês" : l.rep === "anual" ? "todo ano" : "uma vez", ant: l.ant }); }
    return L.sort((x, y) => x.d - y.d);
  }

  /* ---------- lembretes ---------- */
  const lembretes = () => store.get("agenda.lembretes") || [];
  function proxima(l, h) {
    let d = deIso(l.data); if (isNaN(d)) return null;
    if (l.rep === "nao") return d >= h ? d : null;
    const dia = d.getUTCDate();
    for (let i = 0; i < 400 && d < h; i++) {
      d = l.rep === "mensal" ? U(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) : U(d.getUTCFullYear() + 1, d.getUTCMonth(), 1);
      d = U(d.getUTCFullYear(), d.getUTCMonth(), Math.min(dia, U(d.getUTCFullYear(), d.getUTCMonth() + 1, 0).getUTCDate()));
    }
    return d;
  }

  /* ---------- alertas do painel ---------- */
  const alertas = () => store.get("agenda.alertas") || [];
  function opcoes(p) {
    const O = [];
    for (const c of (p && p.cotacoes) || []) O.push({ k: "cot:" + c.id, nome: `${c.nome} (${c.id})`, valor: +c.valor, un: c.un || "" });
    for (const c of (p && p.indicadores && p.indicadores.itens) || []) O.push({ k: "ind:" + c.id, nome: c.nome, valor: +c.valor, un: c.un || "" });
    for (const c of (p && p.indicadores && p.indicadores.ptax) || []) O.push({ k: "ptax:" + c.id, nome: `PTAX ${c.nome || c.id} (venda)`, valor: +c.venda, un: "R$" });
    return O;
  }
  const disparou = (a, O) => { const o = O.find(x => x.k === a.k); return o && isFinite(o.valor) ? (a.cond === ">" ? o.valor >= a.valor : o.valor <= a.valor) : null; };

  /* ---------- histórico de cálculos ---------- */
  const hist = () => store.get("historico") || [];
  const salvarHist = L => store.set("historico", L.slice(0, 100));
  const txt = e => (e ? e.textContent : "").replace(/\s+/g, " ").trim();
  function capturar(t) {
    const tw = $("tw"), campos = {}, rot = {};
    for (const e of tw.querySelectorAll("input[id], select[id], textarea[id]")) {
      if (e.type === "file" || e.closest("[data-nohist]")) continue;
      campos[e.id] = e.type === "checkbox" ? e.checked : e.value;
      const lb = e.closest("label"); const s = lb && (lb.querySelector("span") || lb); rot[e.id] = s ? txt(s).replace(/\?$/, "").slice(0, 60) : e.getAttribute("aria-label") || e.id;
    }
    const res = [];
    for (const b of tw.querySelectorAll(".big")) { const h = b.closest("section"); res.push([txt(h && h.querySelector("h3")) || "Resultado", txt(b)]); }
    for (const k of tw.querySelectorAll(".kpi > div")) res.push([txt(k.querySelector("span")), txt(k.querySelector("b"))]);
    for (const tb of tw.querySelectorAll("table")) {
      const th = [...tb.querySelectorAll("thead th")].map(txt), j = th.findIndex(x => /^valor$/i.test(x));
      if (j < 1 || !/^(linha|grupo|indicador|item|verba)$/i.test(th[0])) continue;
      for (const tr of tb.querySelectorAll("tbody tr")) { const td = tr.querySelectorAll("td"); if (td.length > j) res.push([txt(td[0]), txt(td[j])]); }
    }
    const vistos = new Set(), resumo = res.filter(([r, v]) => r && v && !vistos.has(r) && vistos.add(r)).slice(0, 60);
    const bt = document.querySelector(`[data-t="${t}"]`);
    return { id: uid(), t, ferramenta: bt ? txt(bt) : t, quando: new Date().toISOString(), campos, rot, resumo, restaura: t !== "balancete" };
  }
  function barraHist(t) {
    const tw = $("tw"); if (!tw || $("hsv")) return;
    tw.insertAdjacentHTML("beforeend", `<section class="p" data-nohist style="margin-top:16px"><h3>Guardar no histórico</h3>
      <div class="f"><label><span>Nome do cálculo (opcional)</span><input id="hnm" type="text" placeholder="Ex.: Proposta Banco A, dez/2026"></label></div>
      <div class="relbar" style="margin:10px 0 0"><button type="button" id="hsv">Salvar no histórico</button><a href="#agenda" class="g" style="align-self:center">Ver histórico</a><small id="hmsg"></small></div>
      <p class="note">Fica guardado só neste navegador.${t === "balancete" ? " Do balancete guardamos os resultados para comparar períodos; o arquivo não é guardado." : ""}</p></section>`);
    $("hsv").onclick = () => { const it = capturar(t); it.nome = ($("hnm").value || "").trim() || `${it.ferramenta.split(" · ")[0]} · ${new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}`;
      if (!it.resumo.length) { $("hmsg").textContent = "Ainda não há resultado para guardar."; return; }
      salvarHist([it, ...hist()]); $("hmsg").textContent = "Guardado no histórico."; badge(); };
  }
  function aposAbrir(t) {
    barraHist(t);
    const r = window.__restaurar; if (!r || r.t !== t) return; window.__restaurar = null;
    const tw = $("tw");
    for (const [id, v] of Object.entries(r.campos)) {
      const e = tw.querySelector("#" + CSS.escape(id)); if (!e) continue;
      if (e.type === "checkbox") e.checked = !!v; else e.value = v;
      e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true }));
    }
    const m = $("hmsg"); if (m) m.textContent = `Reaberto: ${r.nome}.`;
  }
  const valorNum = s => { const t = String(s).replace(/[R$\s%x]|dias?|períodos?/g, "").replace(/\((.*)\)/, "-$1"); if (!/^-?[\d.]+(,\d+)?$/.test(t)) return null; return parseFloat(t.replace(/\./g, "").replace(",", ".")); };

  /* ---------- tela ---------- */
  const T3 = (cols, rows) => `<div class="scroll"><table class="mem agt"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  const quando = d => { const n = Math.round((d - hojeU()) / DIA); return n === 0 ? "hoje" : n === 1 ? "amanhã" : `em ${n} dias`; };
  function html() {
    const c = cfg();
    return `<style>table.mem.agt th,table.mem.agt td{text-align:left;vertical-align:top}</style><main><div class="head"><h2>Agenda</h2><p>Vencimentos fiscais e trabalhistas, seus lembretes, alertas do painel e o histórico dos cálculos. Tudo fica guardado só neste navegador.</p></div>
    <section class="p"><h3>Próximos vencimentos (60 dias)</h3>
      <div class="f"><label><span>Regime</span><select id="ag-reg"><option value="simples"${c.regime === "simples" ? " selected" : ""}>Simples Nacional</option><option value="presumido"${c.regime === "presumido" ? " selected" : ""}>Lucro Presumido</option><option value="real"${c.regime === "real" ? " selected" : ""}>Lucro Real</option></select></label>
        <div class="chk" style="align-self:end"><label><input id="ag-emp" type="checkbox"${c.emp ? " checked" : ""}>Tem empregados</label></div></div>
      <div id="ag-venc"></div>
      <div class="relbar" style="margin:12px 0 0"><button type="button" id="ag-ics">Baixar para o calendário (.ics)</button><small id="ag-icsm"></small></div>
      <p class="note">Datas pela regra federal e pelos feriados nacionais (Carnaval e Corpus Christi sem expediente bancário). Feriados estaduais e municipais, ICMS e ISS não entram: confira na sua cidade e no seu estado. Itens com [VERIFICAR] ainda dependem de conferência na norma.</p></section>
    <div class="grid" style="margin-top:16px">
    <section class="p"><h3>Meus lembretes</h3>
      <div class="f"><label><span>O quê</span><input id="lm-t" type="text" placeholder="Ex.: renovar seguro da frota"></label><label><span>Data</span><input id="lm-d" type="date"></label></div>
      <div class="f"><label><span>Repetir</span><select id="lm-r"><option value="nao">Não repete</option><option value="mensal">Todo mês</option><option value="anual">Todo ano</option></select></label><label><span>Avisar com antecedência (dias)</span><input id="lm-a" type="number" min="0" value="5"></label></div>
      <div class="relbar" style="margin:10px 0 0"><button type="button" id="lm-ok">Adicionar lembrete</button><small id="lm-m"></small></div><div id="lm-l"></div></section>
    <section class="p"><h3>Alertas do painel</h3>
      <div class="f"><label><span>Indicador</span><select id="al-k"><option value="">Carregando…</option></select></label><label><span>Condição</span><select id="al-c"><option value=">">chegar a ou passar de</option><option value="<">chegar a ou cair abaixo de</option></select></label><label><span>Valor</span><input id="al-v" type="number" step="any"></label></div>
      <div class="relbar" style="margin:10px 0 0"><button type="button" id="al-ok">Criar alerta</button><small id="al-m"></small></div><div id="al-l"></div>
      <p class="note">Conferido com os últimos dados do painel sempre que o app abre.</p></section></div>
    <section class="p" style="margin-top:16px"><h3>Histórico de cálculos</h3><div id="hs-l"></div>
      <div class="relbar" style="margin:12px 0 0"><button type="button" id="hs-cmp">Comparar os 2 marcados</button><button type="button" class="g" id="hs-csv">Copiar histórico (Excel)</button><small id="hs-m"></small></div><div id="hs-c"></div>
      ${glossario(["Dia útil", "Antecipa", "Prorroga", "Competência"])}</section></main>`;
  }
  function pintarVenc() {
    const L = vencimentos(60), h = hojeU();
    $("ag-venc").innerHTML = L.length ? T3(["Data", "Quando", "Obrigação", "Competência", "Regra e fonte"], L.map(v => {
      const n = Math.round((v.d - h) / DIA), urg = v.tipo === "lem" ? n <= (+v.ant || 0) : n <= 5;
      return `<tr${urg ? ' style="font-weight:600"' : ""}><td>${br(v.d)} (${SEM[v.d.getUTCDay()]})</td><td>${urg ? "⚠ " : ""}${quando(v.d)}</td><td>${esc(v.nome)}${v.tipo === "lem" ? " <small>(lembrete)</small>" : ""}</td><td>${esc(v.comp)}</td><td><small>${esc(v.regra)}${v.fonte ? " · " + esc(v.fonte) : ""}</small></td></tr>`;
    })) : `<p class="sub">Nada vence nos próximos 60 dias.</p>`;
  }
  function pintarLem() {
    const L = lembretes(), h = hojeU();
    $("lm-l").innerHTML = L.length ? T3(["Lembrete", "Próxima data", "Repete", ""], L.map(l => { const d = proxima(l, h);
      return `<tr><td>${esc(l.titulo)}</td><td>${d ? br(d) : "já passou"}</td><td>${l.rep === "nao" ? "não" : l.rep === "mensal" ? "todo mês" : "todo ano"}</td><td><button type="button" class="g" data-lx="${l.id}">Excluir</button></td></tr>`; })) : `<p class="sub" style="margin-top:10px">Nenhum lembrete ainda.</p>`;
  }
  async function pintarAl() {
    const p = await lerPainelDados(), O = opcoes(p), sel = $("al-k"); if (!sel) return;
    sel.innerHTML = O.length ? O.map(o => `<option value="${esc(o.k)}">${esc(o.nome)}: ${esc(o.un === "R$" || o.un === "US$" ? o.un + " " : "")}${num(o.valor, o.valor < 20 ? 4 : 2)}${/%/.test(o.un) ? " " + esc(o.un) : ""}</option>`).join("") : `<option value="">Painel indisponível</option>`;
    const L = alertas();
    $("al-l").innerHTML = L.length ? T3(["Alerta", "Agora", "Situação", ""], L.map(a => { const o = O.find(x => x.k === a.k), s = disparou(a, O);
      return `<tr${s ? ' style="font-weight:600"' : ""}><td>${esc(a.nome)} ${a.cond === ">" ? "≥" : "≤"} ${num(a.valor, a.valor < 20 ? 4 : 2)}</td><td>${o ? num(o.valor, o.valor < 20 ? 4 : 2) : "—"}</td><td>${s == null ? "sem dado" : s ? "⚠ Disparado" : "Aguardando"}</td><td><button type="button" class="g" data-ax="${a.id}">Excluir</button></td></tr>`; })) : `<p class="sub" style="margin-top:10px">Nenhum alerta ainda.</p>`;
  }
  function pintarHist() {
    const L = hist();
    $("hs-l").innerHTML = L.length ? T3(["", "Cálculo", "Ferramenta", "Quando", "Resultado principal", ""], L.map(h => `<tr><td><input type="checkbox" data-hc="${h.id}" aria-label="Marcar para comparar"></td><td>${esc(h.nome)}</td><td>${esc(h.ferramenta.split(" · ")[0])}</td><td>${new Date(h.quando).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</td><td>${esc(h.resumo[0] ? h.resumo[0][0] + ": " + h.resumo[0][1] : "")}</td><td style="white-space:nowrap">${h.restaura ? `<button type="button" data-ho="${h.id}">Abrir</button> ` : ""}<button type="button" class="g" data-hx="${h.id}">Excluir</button></td></tr>`))
      : `<p class="sub">Nenhum cálculo guardado. Em Ferramentas, use "Salvar no histórico" no fim de cada calculadora.</p>`;
  }
  function comparar() {
    const ids = [...document.querySelectorAll("[data-hc]:checked")].map(e => e.dataset.hc), L = hist(), [a, b] = ids.map(i => L.find(h => h.id === i));
    if (ids.length !== 2) { $("hs-m").textContent = "Marque exatamente 2 cálculos."; return; }
    if (a.t !== b.t) { $("hs-m").textContent = "Compare cálculos da mesma ferramenta."; return; }
    $("hs-m").textContent = "";
    const [x, y] = new Date(a.quando) < new Date(b.quando) ? [a, b] : [b, a];
    const linhas = [], campos = [...new Set([...Object.keys(x.campos), ...Object.keys(y.campos)])].filter(k => String(x.campos[k]) !== String(y.campos[k]));
    for (const k of campos) linhas.push(`<tr><td>${esc(x.rot[k] || y.rot[k] || k)} <small>(premissa)</small></td><td>${esc(x.campos[k] ?? "")}</td><td>${esc(y.campos[k] ?? "")}</td><td></td></tr>`);
    const R = new Map(x.resumo); for (const [r] of y.resumo) if (!R.has(r)) R.set(r, "");
    for (const [r, vx] of R) { const vy = (y.resumo.find(z => z[0] === r) || [, ""])[1], nx = valorNum(vx), ny = valorNum(vy);
      let d = ""; if (nx != null && ny != null && nx !== ny) { const df = ny - nx; d = /%/.test(vy) ? `${df >= 0 ? "+" : ""}${num(df, 2)} p.p.` : (/R\$/.test(vy) ? brl(df) : num(df, 2)) + (nx ? ` (${df >= 0 ? "+" : ""}${num(df / Math.abs(nx) * 100, 1)}%)` : ""); }
      linhas.push(`<tr><td>${esc(r)}</td><td>${esc(vx)}</td><td>${esc(vy)}</td><td>${esc(d)}</td></tr>`); }
    $("hs-c").innerHTML = `<h4 style="margin:16px 0 6px">${esc(x.nome)} → ${esc(y.nome)}</h4>` + T3(["Item", "Antes", "Depois", "Diferença"], linhas);
  }
  function ics() {
    const L = vencimentos(365), f = s => String(s).replace(/[,;\\]/g, m => "\\" + m).replace(/\n/g, "\\n"), st = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const ev = L.map(v => { const d = iso(v.d).replace(/-/g, ""), d2 = iso(new Date(v.d.getTime() + DIA)).replace(/-/g, "");
      return ["BEGIN:VEVENT", `UID:${v.id}-${d}@bussola`, `DTSTAMP:${st}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${d2}`, `SUMMARY:${f(v.nome)}`, `DESCRIPTION:${f([v.comp && "Competência: " + v.comp, v.regra, v.fonte].filter(Boolean).join(" · "))}`,
        "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${f(v.nome)}`, `TRIGGER:-P${v.tipo === "lem" ? Math.max(1, +v.ant || 1) : 3}D`, "END:VALARM", "END:VEVENT"].join("\r\n"); });
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Bussola//Agenda//PT-BR", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR"].join("\r\n");
  }
  function on() {
    const salvarCfg = () => { store.set("agenda.cfg", { regime: $("ag-reg").value, emp: $("ag-emp").checked }); pintarVenc(); badge(); };
    $("ag-reg").onchange = salvarCfg; $("ag-emp").onchange = salvarCfg;
    $("ag-ics").onclick = async () => { try { await Rel.baixar("agenda-bussola.ics", new Blob([ics()], { type: "text/calendar" })); $("ag-icsm").textContent = "Arquivo gerado: abra no Outlook ou Google Agenda (próximos 12 meses, aviso 3 dias antes)."; } catch (e) { $("ag-icsm").textContent = "Baixar não está disponível aqui."; } };
    $("lm-ok").onclick = () => { const t = $("lm-t").value.trim(), d = $("lm-d").value; if (!t || !d) { $("lm-m").textContent = "Informe o quê e a data."; return; }
      store.set("agenda.lembretes", [...lembretes(), { id: uid(), titulo: t.slice(0, 120), data: d, rep: $("lm-r").value, ant: Math.max(0, parseInt($("lm-a").value) || 0) }]);
      $("lm-t").value = ""; $("lm-m").textContent = "Lembrete criado."; pintarLem(); pintarVenc(); badge(); };
    $("al-ok").onclick = () => { const k = $("al-k").value, v = parseFloat($("al-v").value); if (!k || !isFinite(v)) { $("al-m").textContent = "Escolha o indicador e o valor."; return; }
      const nome = $("al-k").selectedOptions[0].textContent.split(":")[0];
      store.set("agenda.alertas", [...alertas(), { id: uid(), k, nome, cond: $("al-c").value, valor: v }]); $("al-v").value = ""; $("al-m").textContent = "Alerta criado."; pintarAl().then(badge); };
    $("view").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
      if (d.lx) { store.set("agenda.lembretes", lembretes().filter(l => l.id !== d.lx)); pintarLem(); pintarVenc(); badge(); }
      if (d.ax) { store.set("agenda.alertas", alertas().filter(a => a.id !== d.ax)); pintarAl().then(badge); }
      if (d.hx) { salvarHist(hist().filter(h => h.id !== d.hx)); pintarHist(); $("hs-c").innerHTML = ""; }
      if (d.ho) { const h = hist().find(x => x.id === d.ho); if (h) { window.__restaurar = h; store.set("ferramenta", h.t); irPara("ferramentas"); } }
    });
    $("hs-cmp").onclick = comparar;
    $("hs-csv").onclick = async () => { const L = hist(), linhas = [["Cálculo", "Ferramenta", "Quando", "Item", "Valor"]];
      for (const h of L) for (const [r, v] of h.resumo) linhas.push([h.nome, h.ferramenta.split(" · ")[0], new Date(h.quando).toLocaleString("pt-BR"), r, v]);
      try { await navigator.clipboard.writeText(linhas.map(l => l.join("\t")).join("\n")); $("hs-m").textContent = "Histórico copiado: cole no Excel."; } catch (e) { $("hs-m").textContent = "Não deu para copiar aqui."; } };
    pintarVenc(); pintarLem(); pintarHist(); pintarAl();
  }

  /* ---------- aviso no menu ---------- */
  async function badge() {
    const a = $("n-agenda"); if (!a) return;
    const h = hojeU(); let n = vencimentos(10).filter(v => { const k = Math.round((v.d - h) / DIA); return v.tipo === "lem" ? k <= (+v.ant || 0) : k <= 5; }).length;
    try { const O = opcoes(await lerPainelDados()); n += alertas().filter(x => disparou(x, O)).length; } catch (e) {}
    let s = a.querySelector(".ag-b"); if (!s) { s = document.createElement("span"); s.className = "ag-b"; s.style.cssText = "display:inline-block;min-width:18px;margin-left:6px;padding:0 5px;border-radius:9px;background:#f4b41a;color:#0b2239;font-size:11px;font-weight:700;text-align:center;line-height:18px"; a.appendChild(s); }
    s.textContent = n; s.hidden = !n; a.title = n ? `${n} aviso${n > 1 ? "s" : ""}: vencimentos próximos, lembretes ou alertas disparados` : "";
  }

  const GLOSS = {
    "Dia útil": "Dia com expediente: segunda a sexta, fora feriados nacionais (e, para bancos, Carnaval e Corpus Christi). Para o salário, o sábado conta como dia útil.",
    "Antecipa": "Se o vencimento cai em dia sem expediente, o pagamento passa para o dia útil anterior.",
    "Prorroga": "Se o vencimento cai em dia sem expediente, o pagamento passa para o dia útil seguinte.",
    "Competência": "Mês (ou trimestre) a que o tributo ou a folha se refere. Em geral vence no mês seguinte.",
  };
  window.AGENDA = { html, on, aposAbrir, badge, GLOSS, IC: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="5" y="8" width="30" height="27" rx="3"/><path d="M5 16h30M13 4v8M27 4v8"/><rect x="21" y="22" width="8" height="7" rx="1.5" fill="#f4b41a" stroke="none"/></svg>',
    usar: u => ({ esc, brl, num, dica, glossario, store, lerPainelDados, irPara } = u), _t: { vencimentos, feriados, pascoa, proxima, capturar, valorNum, ics, OBR } };
})();
