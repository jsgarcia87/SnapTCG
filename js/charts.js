/**
 * charts.js — Gráficas de línea en SVG (sin librerías)
 * Author: Sangar Studio
 * Version: 2.3.0
 * Depende de: prices.js (formatMoney), stats.js (esc)
 */

const CHART_H = 160;
const CHART_LETRA = 7.2;   // ancho medio de un carácter a 12 px

function shortDate(day) {
  const d = new Date(day + "T00:00:00Z");
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: "UTC" });
}

/**
 * Gráfica de línea con área, mínimo/máximo y fechas extremas.
 * @param {{day:string, v:number}[]} points ordenados por día (≥ 2)
 * @param {{moneda?:string, label?:string, width?:number}} opts width: ancho en px del hueco (1 unidad = 1 px)
 */
function lineChart(points, { moneda = "eur", label = "Evolución", width = 0 } = {}) {
  const W = Math.max(240, width || 320);
  const vals = points.map(p => p.v);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min *= 0.95; max = max * 1.05 || 1; }
  const t0 = Date.parse(points[0].day), t1 = Date.parse(points[points.length - 1].day);
  // Los importes van en su propia columna, a la izquierda, para que la curva no los pise
  const ejes = [formatMoney(max, moneda), formatMoney(min, moneda)];
  const pad = { l: Math.ceil(Math.max(...ejes.map(e => e.length)) * CHART_LETRA) + 10, r: 8, t: 10, b: 26 };
  const iw = W - pad.l - pad.r, ih = CHART_H - pad.t - pad.b;
  const x = p => pad.l + (t1 === t0 ? iw : ((Date.parse(p.day) - t0) / (t1 - t0)) * iw);
  const y = v => pad.t + ih - ((v - min) / (max - min)) * ih;

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(p).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const base = pad.t + ih;
  const area = `${line} L${x(points[points.length - 1]).toFixed(1)},${base} L${x(points[0]).toFixed(1)},${base} Z`;
  const last = points[points.length - 1], first = points[0];
  const delta = first.v > 0 ? ((last.v - first.v) / first.v) * 100 : null;
  const aria = `${label}: de ${formatMoney(first.v, moneda)} (${shortDate(first.day)}) a ${formatMoney(last.v, moneda)} (${shortDate(last.day)})` +
    (delta != null ? `, ${formatPct(delta, { dec: 0, signo: true })}` : "");

  const dots = points.length <= 120 ? points.map(p =>
    `<circle class="chart-hit" cx="${x(p).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="7"><title>${esc(shortDate(p.day))}: ${esc(formatMoney(p.v, moneda))}</title></circle>`).join("") : "";

  return `<svg class="chart" viewBox="0 0 ${W} ${CHART_H}" height="${CHART_H}" role="img" aria-label="${esc(aria)}">
    <line class="chart-grid" x1="${pad.l}" x2="${W - pad.r}" y1="${y(max).toFixed(1)}" y2="${y(max).toFixed(1)}"/>
    <line class="chart-grid" x1="${pad.l}" x2="${W - pad.r}" y1="${y(min).toFixed(1)}" y2="${y(min).toFixed(1)}"/>
    <path class="chart-area" d="${area}"/>
    <path class="chart-line" d="${line}"/>
    <circle class="chart-end" cx="${x(last).toFixed(1)}" cy="${y(last.v).toFixed(1)}" r="3.5"/>
    ${dots}
    <text class="chart-label" x="0" y="${(y(max) + 4).toFixed(1)}">${esc(ejes[0])}</text>
    <text class="chart-label" x="0" y="${(y(min) + 4).toFixed(1)}">${esc(ejes[1])}</text>
    <text class="chart-label" x="${pad.l}" y="${CHART_H - 6}">${esc(shortDate(first.day))}</text>
    <text class="chart-label" x="${W - pad.r}" y="${CHART_H - 6}" text-anchor="end">${esc(shortDate(last.day))}</text>
  </svg>`;
}

/** Selector de rango: `fn` es el nombre de la función global que recibe el nº de días. */
function rangePills(current, options, fn) {
  return `<div class="range-pills" role="group" aria-label="Rango de fechas">${options.map(d =>
    `<button class="range-pill ${d === current ? "active" : ""}" aria-pressed="${d === current}" onclick="${fn}(${d})">${d === 365 ? "1 año" : d + " d"}</button>`).join("")}</div>`;
}

/** Mini gráfica sin ejes para tarjetas de resumen. */
function sparkline(points, { width = 240, height = 64, label = "Evolución" } = {}) {
  if (!points || points.length < 2) return "";
  const vals = points.map(p => p.v);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min *= 0.95; max = max * 1.05 || 1; }
  const t0 = Date.parse(points[0].day), t1 = Date.parse(points[points.length - 1].day);
  const x = p => (t1 === t0 ? width : ((Date.parse(p.day) - t0) / (t1 - t0)) * width);
  const y = v => 4 + (height - 8) - ((v - min) / (max - min)) * (height - 8);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(p).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  return `<svg class="spark" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="${esc(label)}">
    <path class="chart-area" d="${line} L${width},${height} L0,${height} Z"/><path class="chart-line" d="${line}"/></svg>`;
}

