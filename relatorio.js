/* Bússola: relatório das respostas na tela, com gráficos, e exportação em Word (.docx) e PDF.
   Sem bibliotecas externas: o .docx é um zip montado aqui e o PDF é escrito à mão (Helvetica, WinAnsi). */
(() => {
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* paleta categórica validada (ordem fixa) e tintas de texto sobre o papel branco */
const COR = ["#257de0", "#f47230", "#00b894", "#f2a600"], INK = "#191919", MUT = "#666666", GRID = "#e6e6e6", NAVY = "#143d59";
const nf = (v, d) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: d ?? (Math.abs(v) >= 1000 ? 0 : 2) });
const curto = v => { const a = Math.abs(v); return a >= 1e9 ? nf(v / 1e9, a < 1e10 ? 2 : 1) + " bi" : a >= 1e6 ? nf(v / 1e6, a < 1e7 ? 2 : 1) + " mi" : a >= 1e4 ? nf(v / 1e3, 0) + " mil" : nf(v) };
const comU = (v, u) => u === "R$" || u === "US$" ? u + " " + nf(v, 2) : u === "%" ? nf(v, 2) + "%" : nf(v) + (u ? " " + u : "");
const dataHoje = () => new Date().toLocaleDateString("pt-BR") + " " + new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const limpaMd = s => String(s ?? "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#{1,6}\s*/gm, "").replace(/\r/g, "").trim();

/* ---------- 1. normaliza a resposta (JSON do especialista ou montada pela calculadora) ---------- */
function normalizar(r) {
  r = r && typeof r === "object" ? r : {};
  const S = v => typeof v === "string" ? limpaMd(v) : v == null ? "" : String(v), A = v => Array.isArray(v) ? v : [];
  const n = v => typeof v === "number" ? v : (() => { let s = String(v ?? "").replace(/[^\d,.\-]/g, ""); if (/,\d+$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); return parseFloat(s) })();
  const o = {
    titulo: S(r.titulo) || "Relatório", resumo: S(r.resumo), analise: S(r.analise),
    destaques: A(r.destaques).filter(d => d && d.rotulo && d.valor != null && d.valor !== "").slice(0, 4).map(d => ({ rotulo: S(d.rotulo), valor: S(d.valor) })),
    secoes: A(r.secoes).filter(s => s && (s.titulo || s.texto)).map(s => ({ titulo: S(s.titulo), texto: S(s.texto) })),
    tabela: null, tabelas: [], graficos: [],
    recomendacoes: A(r.recomendacoes).map(S).filter(Boolean), verificar: A(r.verificar).map(S).filter(Boolean),
    glossario: A(r.glossario).filter(g => g && g.termo && g.significado).slice(0, 15).map(g => ({ termo: S(g.termo), significado: S(g.significado) })),
    fontes: A(r.fontes).map(f => typeof f === "string" ? { nome: f } : f).filter(f => f && (f.nome || f.url)).map(f => ({ nome: S(f.nome) || S(f.url), url: /^https:\/\//.test(S(f.url)) ? S(f.url) : "" }))
  };
  // "tabela" (uma) ou "tabelas" (até 6): todas viram o.tabelas; o.tabela fica com a primeira
  for (const t of [r.tabela, ...A(r.tabelas)].slice(0, 6))
    if (t && A(t.colunas).length && A(t.linhas).length)
      o.tabelas.push({ titulo: S(t.titulo) || "Tabela", colunas: t.colunas.map(S), linhas: t.linhas.filter(Array.isArray).slice(0, 80).map(l => t.colunas.map((_, i) => S(l[i]))) });
  o.tabela = o.tabelas[0] || null;
  for (const g of A(r.graficos)) {
    if (!g || !A(g.rotulos).length || !A(g.series).length) continue;
    const rot = g.rotulos.map(S).slice(0, 24);
    const ser = g.series.filter(s => s && Array.isArray(s.valores)).slice(0, 4)
      .map((s, j) => ({ nome: S(s.nome) || "Série " + (j + 1), valores: rot.map((_, i) => { const v = n(s.valores[i]); return isFinite(v) ? v : null }) }))
      .filter(s => s.valores.some(v => v != null));
    if (!ser.length) continue;
    o.graficos.push({ tipo: ["barras", "colunas", "linha"].includes(g.tipo) ? g.tipo : "barras", titulo: S(g.titulo) || "Gráfico", unidade: S(g.unidade), rotulos: rot, series: ser });
    if (o.graficos.length >= 4) break;
  }
  return o;
}

/* ---------- 2. gráficos em SVG (mesmo desenho na tela, no Word e no PDF) ---------- */
function ticks(a, b, n = 4) {
  if (a === b) { b = a + (a ? Math.abs(a) * .1 : 1) }
  const r = b - a, p = Math.pow(10, Math.floor(Math.log10(r / n))), s = ([1, 2, 2.5, 5, 10].find(x => r / (x * p) <= n) || 10) * p;
  const t = []; let v = Math.floor(a / s) * s; t.push(+v.toFixed(10));
  while (v < b - s * 1e-9) { v += s; t.push(+v.toFixed(10)) }
  return t;
}
const corta = (s, px, fs) => { const m = Math.max(3, Math.floor(px / (fs * .56))); return s.length > m ? s.slice(0, m - 1) + "…" : s };
function svg(g, W) {
  W = Math.max(300, Math.round(W || 640));
  const S = g.series, N = g.rotulos.length, multi = S.length > 1, F = 'font-family="Helvetica,Arial,sans-serif"';
  const vals = S.flatMap(s => s.valores).filter(v => v != null), u = g.unidade;
  const tip = (s, i) => `<title>${esc(g.rotulos[i])}${multi ? " · " + esc(s.nome) : ""}: ${esc(comU(s.valores[i], u))}</title>`;
  let leg = "", top = 6;
  if (multi) { let x = 0; leg = S.map((s, j) => { const w = Math.min(180, s.nome.length * 6.6 + 26), it = `<rect x="${x}" y="4" width="10" height="10" rx="2" fill="${COR[j]}"/><text x="${x + 15}" y="13" font-size="12" fill="${INK}" ${F}>${esc(corta(s.nome, w - 22, 12))}</text>`; x += w; return it }).join(""); top = 26 }
  let corpo = "", H;
  if (g.tipo === "barras") {
    const lw = Math.min(W * .36, 200), vw = Math.min(96, W * .22), bw = W - lw - vw - 6, bh = multi ? 12 : 18, rowH = S.length * (bh + 2) + 12;
    const mn = Math.min(0, ...vals), mx = Math.max(0, ...vals), r = mx - mn || 1, X = v => lw + (v - mn) / r * bw;
    H = top + N * rowH + 6;
    for (let i = 0; i < N; i++) {
      const y = top + i * rowH;
      corpo += `<text x="${lw - 8}" y="${y + rowH / 2 + 4}" text-anchor="end" font-size="12.5" fill="${INK}" ${F}>${esc(corta(g.rotulos[i], lw - 10, 12.5))}</text>`;
      S.forEach((s, j) => {
        const v = s.valores[i]; if (v == null) return;
        const by = y + 6 + j * (bh + 2), x1 = Math.min(X(0), X(v)), w = Math.max(1.5, Math.abs(X(v) - X(0)));
        corpo += `<g><rect x="${x1.toFixed(1)}" y="${by}" width="${w.toFixed(1)}" height="${bh}" rx="3" fill="${COR[j]}"/>${tip(s, i)}</g>`;
        corpo += `<text x="${(Math.max(X(v), X(0)) + 5).toFixed(1)}" y="${by + bh / 2 + 4}" font-size="11.5" fill="${MUT}" ${F}>${esc(u === "%" ? nf(v, 2) + "%" : curto(v))}</text>`;
      });
    }
    if (mn < 0) corpo += `<line x1="${X(0)}" x2="${X(0)}" y1="${top}" y2="${H - 4}" stroke="#999" stroke-width="1"/>`;
  } else {
    H = 290;
    const pl = 58, pr = g.tipo === "linha" ? 64 : 10, pt = top + 10, pb = 42, w = W - pl - pr, h = H - pt - pb;
    const T = ticks(Math.min(g.tipo === "colunas" ? 0 : Infinity, ...vals), Math.max(g.tipo === "colunas" ? 0 : -Infinity, ...vals)), t0 = T[0], tN = T[T.length - 1];
    const Y = v => pt + h - (v - t0) / ((tN - t0) || 1) * h;
    corpo += T.map(t => `<line x1="${pl}" x2="${W - pr}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="${t === 0 ? "#999" : GRID}" stroke-width="1"/><text x="${pl - 6}" y="${(Y(t) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="${MUT}" ${F}>${esc(u === "%" ? nf(t, 1) + "%" : curto(t))}</text>`).join("");
    const k = Math.ceil(N / Math.max(2, Math.floor(w / 70)));
    if (g.tipo === "colunas") {
      const gw = w / N, cw = Math.min(40, gw * .72 / S.length);
      for (let i = 0; i < N; i++) {
        const cx = pl + gw * i + gw / 2;
        if (i % k === 0) corpo += `<text x="${cx.toFixed(1)}" y="${H - pb + 16}" text-anchor="middle" font-size="11.5" fill="${INK}" ${F}>${esc(corta(g.rotulos[i], gw * k - 4, 11.5))}</text>`;
        S.forEach((s, j) => {
          const v = s.valores[i]; if (v == null) return;
          const x = cx - cw * S.length / 2 + j * cw + 1, y1 = Math.min(Y(v), Y(0)), hh = Math.max(1.5, Math.abs(Y(v) - Y(0)));
          corpo += `<g><rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${(cw - 2).toFixed(1)}" height="${hh.toFixed(1)}" rx="3" fill="${COR[j]}"/>${tip(s, i)}</g>`;
          if (N * S.length <= 12) corpo += `<text x="${(x + cw / 2 - 1).toFixed(1)}" y="${(v >= 0 ? y1 - 5 : y1 + hh + 13).toFixed(1)}" text-anchor="middle" font-size="11" fill="${MUT}" ${F}>${esc(u === "%" ? nf(v, 1) + "%" : curto(v))}</text>`;
        });
      }
    } else {
      const X = i => pl + (N === 1 ? w / 2 : i / (N - 1) * w);
      for (let i = 0; i < N; i += k) corpo += `<text x="${X(i).toFixed(1)}" y="${H - pb + 16}" text-anchor="middle" font-size="11.5" fill="${INK}" ${F}>${esc(corta(g.rotulos[i], 70 * k - 6, 11.5))}</text>`;
      S.forEach((s, j) => {
        const pts = s.valores.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean);
        corpo += `<polyline points="${pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ")}" fill="none" stroke="${COR[j]}" stroke-width="2" stroke-linejoin="round"/>`;
        s.valores.forEach((v, i) => { if (v != null) corpo += `<g><circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${N > 16 ? 2.5 : 4}" fill="${COR[j]}" stroke="#fff" stroke-width="1.5"/><circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="10" fill="transparent">${tip(s, i)}</circle></g>` });
        const li = s.valores.map((v, i) => v == null ? -1 : i).filter(i => i >= 0).pop();
        if (li != null) corpo += `<text x="${(X(li) + 7).toFixed(1)}" y="${(Y(s.valores[li]) + 4).toFixed(1)}" font-size="11.5" fill="${INK}" ${F}>${esc(u === "%" ? nf(s.valores[li], 1) + "%" : curto(s.valores[li]))}</text>`;
      });
    }
  }
  return { W, H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(g.titulo)}"><rect width="${W}" height="${H}" fill="#fff"/>${leg}${corpo}</svg>` };
}
function imagem(g, tipo) {
  const { W, H, svg: s } = svg(g, 720);
  return new Promise((ok, er) => {
    const im = new Image();
    im.onload = () => {
      const k = 2, c = document.createElement("canvas"); c.width = W * k; c.height = H * k;
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      c.toBlob(b => b ? b.arrayBuffer().then(a => ok({ dados: new Uint8Array(a), W, H, pw: c.width, ph: c.height })) : er(new Error("imagem")), tipo, .92);
    };
    im.onerror = () => er(new Error("svg"));
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
  });
}

/* tópicos do sumário: os títulos de seção, na ordem em que aparecem (tela, Word e PDF) */
const topicos = o => [o.resumo && "Resumo", o.analise && "Análise", ...o.secoes.map(x => x.titulo), ...o.tabelas.map(t => t.titulo),
  o.recomendacoes.length && "Recomendações", o.verificar.length && "Pontos a verificar", o.glossario.length && "Glossário", o.fontes.length && "Fontes"].filter(Boolean);

/* ---------- 3. relatório na tela ---------- */
function blocos(t) {
  return String(t || "").split(/\n{2,}/).map(b => b.trim()).filter(Boolean).map(b => {
    const L = b.split("\n").map(l => l.trim()).filter(Boolean);
    return L.every(l => /^([-•*]|\d+[.)])\s+/.test(l)) ? { lista: L.map(l => l.replace(/^([-•*]|\d+[.)])\s+/, "")), num: /^\d/.test(L[0]) } : { p: L.join("\n") };
  });
}
const par = t => blocos(t).map(b => b.lista ? `<${b.num ? "ol" : "ul"}>${b.lista.map(i => `<li>${esc(i)}</li>`).join("")}</${b.num ? "ol" : "ul"}>` : `<p>${esc(b.p).replace(/\n/g, "<br>")}</p>`).join("");
const tab = (c, L) => `<div class="rel-t"><table><thead><tr>${c.map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${L.map(l => `<tr>${l.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const dadosG = g => `<details><summary>Ver os dados</summary>${tab(["", ...g.series.map(s => s.nome)], g.rotulos.map((r, i) => [r, ...g.series.map(s => s.valores[i] == null ? "" : comU(s.valores[i], g.unidade))]))}</details>`;
/* legenda de leitura do gráfico: unidade, abreviações e cores */
const notaG = g => {
  const v = g.series.flatMap(s => s.valores).filter(x => x != null), a = Math.max(...v.map(Math.abs)), L = [];
  if (g.unidade) L.push("Valores em " + g.unidade);
  if (a >= 1e9) L.push("bi = bilhões"); if (a >= 1e6) L.push("mi = milhões"); if (a >= 1e4) L.push("mil = milhares");
  if (g.series.length > 1) L.push("cada cor é uma série, como na legenda acima do gráfico");
  if (g.tipo === "linha") L.push("o número no fim de cada linha é o último valor");
  if (v.some(x => x < 0)) L.push("barras à esquerda do eixo são valores negativos");
  return L.length ? L.join("; ") + "." : "";
};
const fig = (g, i) => `<figure class="rel-g"><figcaption>${esc(g.titulo)}${g.unidade ? ` <small>(${esc(g.unidade)})</small>` : ""}</figcaption><div class="rel-svg" data-g="${i}"></div>${notaG(g) ? `<p class="rel-gn">${esc(notaG(g))}</p>` : ""}${dadosG(g)}</figure>`;
function html(o, m) {
  const sec = (t, c) => c ? `<section><h3>${esc(t)}</h3>${c}</section>` : "";
  const lista = L => L.length ? `<ul>${L.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
  return `<article class="rel">
  <header><p class="rel-k">${esc(m.tipo || "Relatório")} · ${esc(m.especialista || "Bússola")} · ${esc(m.data || dataHoje())}</p><h2>${esc(o.titulo)}</h2>
  ${m.pedido ? `<p class="rel-p"><b>Solicitação:</b> ${esc(m.pedido)}</p>` : ""}</header>
  ${topicos(o).length >= 3 ? `<nav class="rel-s" aria-label="Sumário"><h3>Sumário</h3><ol>${topicos(o).map((t, i) => `<li><button type="button" data-s="${i}">${esc(t)}</button></li>`).join("")}</ol></nav>` : ""}
  ${o.resumo ? `<section class="rel-r"><h3>Resumo</h3>${par(o.resumo)}</section>` : ""}
  ${o.destaques.length ? `<div class="rel-d">${o.destaques.map(d => `<div><span>${esc(d.rotulo)}</span><b>${esc(d.valor)}</b></div>`).join("")}</div>` : ""}
  ${o.graficos.length ? fig(o.graficos[0], 0) : ""}
  ${sec("Análise", par(o.analise))}
  ${o.graficos.slice(1).map((g, i) => fig(g, i + 1)).join("")}
  ${o.secoes.map(s => `<section>${s.titulo ? `<h3>${esc(s.titulo)}</h3>` : ""}${par(s.texto)}</section>`).join("")}
  ${o.tabelas.map(t => `<section><h3>${esc(t.titulo)}</h3>${tab(t.colunas, t.linhas)}</section>`).join("")}
  ${sec("Recomendações", lista(o.recomendacoes))}${sec("Pontos a verificar", lista(o.verificar))}
  ${o.glossario.length ? `<section><h3>Glossário</h3><dl>${o.glossario.map(g => `<dt>${esc(g.termo)}</dt><dd>${esc(g.significado)}</dd>`).join("")}</dl></section>` : ""}
  ${o.fontes.length ? `<section class="rel-f"><h3>Fontes</h3><ul>${o.fontes.map(f => `<li>${/^https?:\/\//.test(f.url) ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.nome)}</a>` : esc(f.nome)}</li>`).join("")}</ul></section>` : ""}
  <p class="rel-n">Gerado pela Bússola. Informação de apoio: confira normas, alíquotas e prazos na fonte oficial antes de decidir.</p>
</article>`;
}
function desenhar(raiz, o) {
  for (const art of raiz.querySelectorAll(".rel")) {
    const nav = art.querySelector(".rel-s"); if (!nav) continue;
    nav.addEventListener("click", e => { const b = e.target.closest("[data-s]"); if (!b) return; const h = art.querySelectorAll("section>h3")[+b.dataset.s]; if (h) h.scrollIntoView({ block: "start" }) });
  }
  for (const el of raiz.querySelectorAll(".rel-svg")) {
    const g = o.graficos[+el.dataset.g]; if (!g) continue;
    let w0 = 0; const pinta = () => { const w = el.clientWidth; if (w && Math.abs(w - w0) > 4) { w0 = w; el.innerHTML = svg(g, w).svg } };
    pinta(); const ro = new ResizeObserver(pinta); ro.observe(el);
  }
}
function texto(o, m) {
  const L = [o.titulo, (m.tipo || "Relatório") + " · " + (m.especialista || "Bússola") + " · " + (m.data || dataHoje())];
  if (m.pedido) L.push("Solicitação: " + m.pedido);
  if (topicos(o).length >= 3) L.push("", "SUMÁRIO", ...topicos(o).map((t, i) => (i + 1) + ". " + t));
  if (o.resumo) L.push("", "RESUMO", o.resumo);
  if (o.destaques.length) L.push("", ...o.destaques.map(d => d.rotulo + ": " + d.valor));
  if (o.analise) L.push("", "ANÁLISE", o.analise);
  for (const g of o.graficos) L.push("", g.titulo.toUpperCase() + (g.unidade ? " (" + g.unidade + ")" : ""), ["", ...g.series.map(s => s.nome)].join("\t"), ...g.rotulos.map((r, i) => [r, ...g.series.map(s => s.valores[i] ?? "")].join("\t")));
  for (const s of o.secoes) L.push("", (s.titulo || "").toUpperCase(), s.texto);
  for (const t of o.tabelas) L.push("", t.titulo.toUpperCase(), t.colunas.join("\t"), ...t.linhas.map(l => l.join("\t")));
  if (o.recomendacoes.length) L.push("", "RECOMENDAÇÕES", ...o.recomendacoes.map(x => "- " + x));
  if (o.verificar.length) L.push("", "PONTOS A VERIFICAR", ...o.verificar.map(x => "- " + x));
  if (o.glossario.length) L.push("", "GLOSSÁRIO", ...o.glossario.map(g => g.termo + ": " + g.significado));
  if (o.fontes.length) L.push("", "FONTES", ...o.fontes.map(f => "- " + f.nome + (f.url ? " " + f.url : "")));
  return L.join("\n");
}

/* ---------- 4. Word (.docx) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0 };
function zip(arqs, tipo) {
  const enc = new TextEncoder(), partes = [], dir = []; let off = 0;
  for (const f of arqs) {
    const d = typeof f.dados === "string" ? enc.encode(f.dados) : f.dados, n = enc.encode(f.nome), c = crc32(d);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x21, true);
    h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    partes.push(new Uint8Array(h.buffer), n, d);
    const e = new DataView(new ArrayBuffer(46));
    e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x0800, true); e.setUint16(14, 0x21, true);
    e.setUint32(16, c, true); e.setUint32(20, d.length, true); e.setUint32(24, d.length, true); e.setUint16(28, n.length, true); e.setUint32(42, off, true);
    dir.push(new Uint8Array(e.buffer), n); off += 30 + n.length + d.length;
  }
  const tam = dir.reduce((s, x) => s + x.length, 0), fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arqs.length, true); fim.setUint16(10, arqs.length, true); fim.setUint32(12, tam, true); fim.setUint32(16, off, true);
  return new Blob([...partes, ...dir, new Uint8Array(fim.buffer)], { type: tipo });
}
const X = s => String(s ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const run = (t, o = {}) => String(t).split("\n").map((l, i) => `<w:r><w:rPr>${o.b ? "<w:b/>" : ""}${o.i ? "<w:i/>" : ""}${o.c ? `<w:color w:val="${o.c}"/>` : ""}${o.sz ? `<w:sz w:val="${o.sz}"/>` : ""}</w:rPr>${i ? "<w:br/>" : ""}<w:t xml:space="preserve">${X(l)}</w:t></w:r>`).join("");
const wp = (t, o = {}) => `<w:p><w:pPr>${o.st ? `<w:pStyle w:val="${o.st}"/>` : ""}${o.ind ? '<w:ind w:left="360" w:hanging="220"/>' : ""}${o.sh ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.sh}"/>` : ""}</w:pPr>${run(t, o)}</w:p>`;
function wtab(cols, linhas) {
  const w = Math.floor(9638 / cols.length);
  const cel = (t, h) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${h ? '<w:shd w:val="clear" w:color="auto" w:fill="143D59"/>' : ""}</w:tcPr><w:p><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr>${run(t, h ? { b: 1, c: "FFFFFF", sz: 18 } : { sz: 18 })}</w:p></w:tc>`;
  const B = ["top", "left", "bottom", "right", "insideH", "insideV"].map(b => `<w:${b} w:val="single" w:sz="4" w:space="0" w:color="C8C8C8"/>`).join("");
  return `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${B}</w:tblBorders><w:tblCellMar><w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map(() => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid><w:tr><w:trPr><w:tblHeader/></w:trPr>${cols.map(c => cel(c, 1)).join("")}</w:tr>${linhas.map(l => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${l.map(c => cel(c)).join("")}</w:tr>`).join("")}</w:tbl><w:p/>`;
}
function wimg(i, im) {
  const cx = 5669280, cy = Math.round(cx * im.H / im.W);
  return `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${i + 1}" name="Grafico ${i + 1}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${i + 1}" name="g${i + 1}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdG${i + 1}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}
const wtexto = t => blocos(t).map(b => b.lista ? b.lista.map((x, i) => wp((b.num ? (i + 1) + ". " : "• ") + x, { ind: 1 })).join("") : wp(b.p)).join("");
async function docx(o, m) {
  const imgs = []; for (const g of o.graficos) { try { imgs.push(await imagem(g, "image/png")) } catch (e) { imgs.push(null) } }
  const gW = i => imgs[i] ? wp(o.graficos[i].titulo + (o.graficos[i].unidade ? " (" + o.graficos[i].unidade + ")" : ""), { st: "Legenda" }) + wimg(i, imgs[i]) + (notaG(o.graficos[i]) ? wp(notaG(o.graficos[i]), { i: 1, c: "666666", sz: 17 }) : "") : "";
  let b = wp("BÚSSOLA", { st: "Marca" }) + wp(o.titulo, { st: "Title" }) + wp(`${m.tipo || "Relatório"} · ${m.especialista || "Bússola"} · ${m.data || dataHoje()}`, { st: "Subtitle" });
  if (m.pedido) b += wp("Solicitação: " + m.pedido, { i: 1, c: "555555" });
  const TP = topicos(o);
  if (TP.length >= 3) {
    const ent = (t, i) => `<w:p><w:pPr><w:pStyle w:val="TOC1"/></w:pPr>${i === 0 ? '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-1" \\h \\z \\u </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>' : ""}${run(t)}${i === TP.length - 1 ? '<w:r><w:fldChar w:fldCharType="end"/></w:r>' : ""}</w:p>`;
    b += wp("Sumário", { st: "SumTitulo" }) + TP.map(ent).join("");
  }
  if (o.resumo) b += wp("Resumo", { st: "Heading1" }) + blocos(o.resumo).map(x => x.lista ? x.lista.map(i => wp("• " + i, { ind: 1 })).join("") : wp(x.p, { sh: "FFF6DD" })).join("");
  if (o.destaques.length) b += wtab(o.destaques.map(d => d.rotulo), [o.destaques.map(d => d.valor)]);
  if (o.graficos.length) b += gW(0);
  if (o.analise) b += wp("Análise", { st: "Heading1" }) + wtexto(o.analise);
  o.graficos.slice(1).forEach((_, i) => b += gW(i + 1));
  for (const s of o.secoes) b += (s.titulo ? wp(s.titulo, { st: "Heading1" }) : "") + wtexto(s.texto);
  for (const t of o.tabelas) b += wp(t.titulo, { st: "Heading1" }) + wtab(t.colunas, t.linhas);
  for (const [t, L] of [["Recomendações", o.recomendacoes], ["Pontos a verificar", o.verificar]]) if (L.length) b += wp(t, { st: "Heading1" }) + L.map(x => wp("• " + x, { ind: 1 })).join("");
  if (o.glossario.length) b += wp("Glossário", { st: "Heading1" }) + o.glossario.map(g => `<w:p><w:pPr><w:ind w:left="360" w:hanging="220"/></w:pPr>${run("• " + g.termo + ": ", { b: 1, c: "143D59" })}${run(g.significado)}</w:p>`).join("");
  if (o.fontes.length) b += wp("Fontes", { st: "Heading1" }) + o.fontes.map(f => wp("• " + f.nome + (f.url ? " — " + f.url : ""), { ind: 1, sz: 18 })).join("");
  b += wp("Gerado pela Bússola. Informação de apoio: confira normas, alíquotas e prazos na fonte oficial antes de decidir.", { st: "Legenda" });
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${b}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const st = (id, nome, ppr, rpr, extra = "") => `<w:style w:type="paragraph" w:styleId="${id}"${id === "Normal" ? ' w:default="1"' : ""}><w:name w:val="${nome}"/>${id !== "Normal" ? '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>' : ""}${extra}<w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const estilos = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault></w:docDefaults>`
    + st("Normal", "Normal", '<w:spacing w:after="120" w:line="288" w:lineRule="auto"/>', "")
    + st("Title", "Title", '<w:spacing w:after="60"/>', '<w:b/><w:color w:val="143D59"/><w:sz w:val="44"/>')
    + st("Subtitle", "Subtitle", '<w:spacing w:after="200"/>', '<w:color w:val="666666"/><w:sz w:val="19"/>')
    + st("Marca", "Marca", '<w:spacing w:after="0"/>', '<w:b/><w:color w:val="B7860B"/><w:sz w:val="17"/><w:spacing w:val="20"/>')
    + st("Heading1", "heading 1", '<w:keepNext/><w:spacing w:before="280" w:after="100"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="F4B41A"/></w:pBdr><w:outlineLvl w:val="0"/>', '<w:b/><w:color w:val="143D59"/><w:sz w:val="28"/>', '<w:qFormat/>')
    + st("SumTitulo", "Sumário", '<w:keepNext/><w:spacing w:before="200" w:after="80"/>', '<w:b/><w:color w:val="143D59"/><w:sz w:val="26"/>')
    + st("TOC1", "toc 1", '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9628"/></w:tabs><w:spacing w:after="60"/>', '<w:color w:val="1A5FB4"/>')
    + st("Legenda", "Legenda", '<w:keepNext/><w:spacing w:before="160" w:after="60"/>', '<w:b/><w:color w:val="444444"/><w:sz w:val="19"/>')
    + `</w:styles>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdC" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>${imgs.map((im, i) => im ? `<Relationship Id="rIdG${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/g${i + 1}.png"/>` : "").join("")}</Relationships>`;
  return zip([
    { nome: "[Content_Types].xml", dados: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/></Types>` },
    { nome: "_rels/.rels", dados: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>` },
    { nome: "word/document.xml", dados: doc }, { nome: "word/styles.xml", dados: estilos },
    { nome: "word/settings.xml", dados: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${TP.length >= 3 ? '<w:updateFields w:val="true"/>' : ""}<w:defaultTabStop w:val="708"/></w:settings>` }, { nome: "word/_rels/document.xml.rels", dados: rels },
    ...imgs.map((im, i) => im ? { nome: `word/media/g${i + 1}.png`, dados: im.dados } : null).filter(Boolean)
  ], "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
}

/* ---------- 5. PDF (A4, Helvetica) ---------- */
const WIN = { "€": 128, "‚": 130, "„": 132, "…": 133, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "™": 153 };
const win = s => Array.from(String(s), ch => { const c = ch.codePointAt(0); if (WIN[ch]) return String.fromCharCode(WIN[ch]); if (c < 32) return " "; if (c < 128 || (c >= 160 && c < 256)) return ch;
  const t = { "→": "->", "←": "<-", "≤": "<=", "≥": ">=", "×": "x", "−": "-", "✓": "v", "▲": "+", "▼": "-", " ": " " }[ch]; if (t) return t;
  const d = ch.normalize("NFKD").replace(/[̀-ͯ]/g, ""); return d && d.codePointAt(0) < 256 ? d : "?" }).join("");
let ctx = null; const larg = (s, sz, b) => { ctx = ctx || document.createElement("canvas").getContext("2d"); ctx.font = (b ? "bold " : "") + "100px Helvetica, Arial, sans-serif"; return ctx.measureText(s).width / 100 * sz };
function quebra(s, sz, b, w) {
  const out = [];
  for (const lin of String(s).split("\n")) {
    let cur = "";
    for (const pal of lin.split(/\s+/).filter(Boolean)) {
      const t = cur ? cur + " " + pal : pal;
      if (larg(t, sz, b) <= w) { cur = t; continue }
      if (cur) out.push(cur);
      cur = pal; while (larg(cur, sz, b) > w && cur.length > 1) { let k = cur.length - 1; while (k > 1 && larg(cur.slice(0, k), sz, b) > w) k--; out.push(cur.slice(0, k)); cur = cur.slice(k) }
    }
    out.push(cur);
  }
  return out;
}
async function pdf(o, m) {
  const imgs = []; for (const g of o.graficos) { try { imgs.push(await imagem(g, "image/jpeg")) } catch (e) { imgs.push(null) } }
  const PW = 595.28, PH = 841.89, M = 50, LW = PW - 2 * M, pags = []; let ops, y;
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(v => v.toFixed(3)).join(" ") };
  const ps = s => win(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const novo = () => { ops = []; pags.push(ops); y = PH - M };
  const cabe = h => { if (y - h < M + 22) novo() };
  const T = (s, x, yy, sz, b, c) => ops.push(`BT /${b ? "F2" : "F1"} ${sz} Tf ${rgb(c || INK)} rg ${x.toFixed(2)} ${yy.toFixed(2)} Td (${ps(s)}) Tj ET`);
  const R = (x, yy, w, h, c) => ops.push(`${rgb(c)} rg ${x.toFixed(2)} ${yy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  const Lh = (x1, x2, yy, c, w = .6) => ops.push(`${rgb(c)} RG ${w} w ${x1.toFixed(2)} ${yy.toFixed(2)} m ${x2.toFixed(2)} ${yy.toFixed(2)} l S`);
  const para = (s, { sz = 10.5, b = false, c = INK, ind = 0, lh = 1.45, depois = 5, marca = "" } = {}) => {
    const L = quebra(win(s), sz, b, LW - ind);
    L.forEach((l, i) => { cabe(sz * lh); y -= sz * lh; if (i === 0 && marca) T(marca, M + ind - 11, y + sz * .3, sz, false, c); T(l, M + ind, y + sz * .3, sz, b, c) });
    y -= depois;
  };
  const marcas = [];
  const titulo = t => { cabe(40); marcas.push({ t, p: pags.length - 1, y }); y -= 14; para(t, { sz: 13.5, b: true, c: NAVY, depois: 2 }); Lh(M, M + LW, y + 1, "#f4b41a", 1.2); y -= 8 };
  const texto = t => blocos(t).forEach(b => b.lista ? b.lista.forEach((x, i) => para(x, { ind: 14, marca: b.num ? (i + 1) + "." : "•", depois: 2 })) : para(b.p));
  const tabela = (cols, linhas) => {
    const sz = 8.8, pad = 4;
    /* colunas curtas (números, alíquotas) ganham a largura exata do maior texto; as longas dividem o resto */
    const need = cols.map((c, j) => Math.max(larg(win(c), sz, true), ...linhas.map(l => larg(win(l[j] || ""), sz, false))) + 2 * pad + 2);
    const curta = need.map(n => n <= LW * .2), fixo = need.reduce((s, n, j) => s + (curta[j] ? n : 0), 0);
    const peso = cols.map((c, j) => curta[j] ? 0 : Math.min(45, Math.max(8, c.length, ...linhas.map(l => (l[j] || "").length))));
    const soma = peso.reduce((a, b) => a + b, 0) || 1, resto = Math.max(LW - fixo, LW * .3);
    let W = cols.map((c, j) => curta[j] ? need[j] : peso[j] / soma * resto);
    const tot = W.reduce((a, b) => a + b, 0); W = W.map(w => w * LW / tot);
    const linha = (cel, cab) => {
      const Q = cel.map((t, j) => quebra(win(t), sz, cab, W[j] - 2 * pad)), h = Math.max(...Q.map(q => q.length)) * sz * 1.3 + 2 * pad;
      if (y - h < M + 22) { novo(); if (!cab) linha(cols, true) }
      if (cab) R(M, y - h, LW, h, NAVY);
      let x = M; Q.forEach((q, j) => { q.forEach((l, k) => T(l, x + pad, y - pad - (k + 1) * sz * 1.3 + sz * .32, sz, cab, cab ? "#ffffff" : INK)); x += W[j] });
      y -= h; Lh(M, M + LW, y, "#c8c8c8");
    };
    cabe(30); linha(cols, true); linhas.forEach(l => linha(l, false)); y -= 10;
  };
  const grafico = i => {
    const g = o.graficos[i], im = imgs[i]; if (!im) return;
    const w = LW, h = w * im.H / im.W; cabe(h + 26); y -= 6;
    para(g.titulo + (g.unidade ? " (" + g.unidade + ")" : ""), { sz: 10, b: true, c: "#444444", depois: 4 });
    y -= h; ops.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${M} ${y.toFixed(2)} cm /Im${i} Do Q`); y -= 4;
    if (notaG(g)) para(notaG(g), { sz: 8.5, c: MUT, depois: 2 }); y -= 6;
  };
  novo();
  /* capa: faixa azul com o título */
  const LT = quebra(win(o.titulo), 19, true, LW), hb = 46 + LT.length * 24;
  R(0, PH - hb, PW, hb, NAVY); R(0, PH - hb - 3, PW, 3, "#f4b41a");
  T("BÚSSOLA", M, PH - 30, 8.5, true, "#f4b41a");
  LT.forEach((l, i) => T(l, M, PH - 56 - i * 24, 19, true, "#ffffff"));
  y = PH - hb - 22;
  para(`${m.tipo || "Relatório"} · ${m.especialista || "Bússola"} · ${m.data || dataHoje()}`, { sz: 9.5, c: MUT, depois: 2 });
  if (m.pedido) para("Solicitação: " + m.pedido, { sz: 9.5, c: "#444444", depois: 4 });
  const TP = topicos(o), LH = 16; let sum = null;
  if (TP.length >= 3) {
    cabe(40 + TP.length * LH); y -= 14; para("Sumário", { sz: 12.5, b: true, c: NAVY, depois: 4 });
    sum = { p: pags.length - 1, y }; R(M, y - TP.length * LH - 8, LW, TP.length * LH + 8, "#f1f4f7"); y -= TP.length * LH + 18;
  }
  if (o.resumo) {
    titulo("Resumo");
    const L = blocos(o.resumo).flatMap(b => b.lista ? b.lista.map(x => "• " + x) : [b.p]).join("\n"), Q = quebra(win(L), 11, false, LW - 20), h = Q.length * 11 * 1.45 + 16;
    cabe(h); R(M, y - h, LW, h, "#fff6dd"); R(M, y - h, 3, h, "#f4b41a"); let yy = y - 8; Q.forEach(l => { yy -= 11 * 1.45; T(l, M + 12, yy + 3.3, 11, false, INK) }); y -= h + 8;
  }
  if (o.destaques.length) {
    const n = o.destaques.length, w = (LW - (n - 1) * 8) / n, h = 50; cabe(h + 6);
    o.destaques.forEach((d, i) => { const x = M + i * (w + 8); R(x, y - h, w, h, "#f1f4f7"); T(quebra(win(d.rotulo), 8, false, w - 16)[0], x + 8, y - 15, 8, false, MUT); let fs = 13; while (fs > 8 && larg(win(d.valor), fs, true) > w - 16) fs -= 0.5; T(quebra(win(d.valor), fs, true, w - 16)[0], x + 8, y - 36, fs, true, NAVY) });
    y -= h + 10;
  }
  if (o.graficos.length) grafico(0);
  if (o.analise) { titulo("Análise"); texto(o.analise) }
  o.graficos.slice(1).forEach((_, i) => grafico(i + 1));
  for (const s of o.secoes) { if (s.titulo) titulo(s.titulo); texto(s.texto) }
  for (const t of o.tabelas) { titulo(t.titulo); tabela(t.colunas, t.linhas) }
  for (const [t, L] of [["Recomendações", o.recomendacoes], ["Pontos a verificar", o.verificar]]) if (L.length) { titulo(t); L.forEach(x => para(x, { ind: 14, marca: "•", depois: 2 })) }
  if (o.glossario.length) { titulo("Glossário"); o.glossario.forEach(g => para(g.termo + ": " + g.significado, { sz: 10, ind: 14, marca: "•", depois: 3 })) }
  if (o.fontes.length) { titulo("Fontes"); o.fontes.forEach(f => para(f.nome + (f.url ? " — " + f.url : ""), { sz: 9, ind: 14, marca: "•", depois: 2 })) }
  y -= 6; para("Gerado pela Bússola. Informação de apoio: confira normas, alíquotas e prazos na fonte oficial antes de decidir.", { sz: 8.5, c: MUT });
  const annots = pags.map(() => []), base0 = 5 + imgs.length;
  if (sum) {
    ops = pags[sum.p];
    marcas.forEach((mk, i) => {
      const yy = sum.y - 4 - (i + 1) * LH, n = String(mk.p + 1), t = (i + 1) + ". " + mk.t, wt = larg(win(t), 10.5, false), wn = larg(n, 10.5, false);
      T(t, M + 10, yy + 4, 10.5, false, "#1a5fb4"); T(n, M + LW - 10 - wn, yy + 4, 10.5, false, INK);
      ops.push(`${rgb("#9aa5b1")} RG 0.8 w [0.8 2.4] 0 d ${(M + 16 + wt).toFixed(2)} ${(yy + 5).toFixed(2)} m ${(M + LW - 16 - wn).toFixed(2)} ${(yy + 5).toFixed(2)} l S [] 0 d`);
      annots[sum.p].push(`<< /Type /Annot /Subtype /Link /Rect [${M} ${yy.toFixed(2)} ${M + LW} ${(yy + LH).toFixed(2)}] /Border [0 0 0] /Dest [${base0 + mk.p * 2} 0 R /XYZ 0 ${(mk.y + 6).toFixed(2)} null] >>`);
    });
  }
  pags.forEach((p, i) => { ops = p; Lh(M, PW - M, 36, "#dddddd"); T("Bússola · " + (m.data || dataHoje()), M, 24, 8, false, MUT); const s = `Página ${i + 1} de ${pags.length}`; T(s, PW - M - larg(win(s), 8, false), 24, 8, false, MUT) });
  /* objetos */
  const lat = s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u };
  const obj = [], partes = []; let off = 0; const ofs = [];
  const add = (...xs) => { for (const x of xs) { const u = typeof x === "string" ? lat(x) : x; partes.push(u); off += u.length } };
  const nImg = imgs.length, base = 5 + nImg, kids = pags.map((_, i) => `${base + i * 2} 0 R`).join(" ");
  obj[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  obj[2] = `<< /Type /Pages /Kids [${kids}] /Count ${pags.length} >>`;
  obj[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  obj[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  const xo = imgs.map((im, i) => im ? `/Im${i} ${5 + i} 0 R` : "").join(" ");
  pags.forEach((p, i) => { const c = p.join("\n"); obj[base + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << ${xo} >> >>${annots[i].length ? " /Annots [" + annots[i].join(" ") + "]" : ""} /Contents ${base + i * 2 + 1} 0 R >>`; obj[base + i * 2 + 1] = [`<< /Length ${lat(c).length} >>\nstream\n`, c, "\nendstream"] });
  add("%PDF-1.4\n%âãÏÓ\n");
  const total = base + pags.length * 2 - 1;
  for (let n = 1; n <= total; n++) {
    ofs[n] = off; add(`${n} 0 obj\n`);
    if (n >= 5 && n < 5 + nImg) { const im = imgs[n - 5]; if (im) add(`<< /Type /XObject /Subtype /Image /Width ${im.pw} /Height ${im.ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.dados.length} >>\nstream\n`, im.dados, "\nendstream"); else add("null") }
    else if (Array.isArray(obj[n])) add(...obj[n]); else add(obj[n]);
    add("\nendobj\n");
  }
  const xr = off; add(`xref\n0 ${total + 1}\n0000000000 65535 f \n` + ofs.slice(1).map(v => String(v).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${total + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF\n`);
  return new Blob(partes, { type: "application/pdf" });
}

/* ---------- 6. baixar: no claude.ai pela capacidade downloads; fora dele, link de download ---------- */
let dl = null;
async function baixar(nome, blob) {
  if (window.claude && claude.use) {
    dl = dl || claude.use("downloads");
    const d = await dl; if (!d) throw Object.assign(new Error("Download indisponível nesta visualização"), { code: "indisponivel" });
    await d.save({ filename: nome, data: blob }); return;
  }
  const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
const arquivo = o => ("Bussola - " + o.titulo).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w\s.-]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);

window.Rel = { normalizar, html, desenhar, texto, docx, pdf, baixar, arquivo, svg, dataHoje };
})();
