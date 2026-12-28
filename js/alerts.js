/**
 * alerts.js — Seguimiento de cartas y alertas de precio
 * Author: Sangar Studio
 * Version: 1.0.0
 * «Seguir» una carta (la tengas o no) y fijar un precio objetivo de bajada o de subida.
 * Las alertas se calculan al abrir la app con los precios guardados: objetivos alcanzados y
 * movimientos de 7 días mayores que el umbral. No envían notificaciones fuera de la app.
 * Depende de: cloud.js (cloudReady, sbClient, sbSession, collection, entryKey), prices.js, stats.js (esc)
 */

const WATCH_KEY = "snaptcg_watchlist";
const ALERT_PCT_KEY = "snaptcg_alert_pct";
let watchlist = [];   // [{ id, card, below, above }]

const alertPct = () => { const v = parseFloat(localStorage.getItem(ALERT_PCT_KEY)); return v > 0 ? v : 10; };
function setAlertPct(v) {
  const n = parseFloat(v);
  try { if (n > 0) localStorage.setItem(ALERT_PCT_KEY, String(n)); } catch { /* opcional */ }
  if (typeof renderHome === "function") renderHome();
}

const watchOf = (card) => card ? watchlist.find(w => w.id === card.id) : null;

/* ───────────── Datos ───────────── */

function loadLocalWatchlist() {
  try { return JSON.parse(localStorage.getItem(WATCH_KEY)) || []; } catch { return []; }
}

async function loadWatchlist() {
  if (!cloudReady()) { watchlist = loadLocalWatchlist(); refreshWatchlistIfStale(); return; }
  if (!sbSession) { watchlist = []; return; }   // el seguimiento es privado: solo con sesión
  const { data, error } = await selectAll((a, b) =>
    sbClient.from("watchlist").select("card_id,card,below,above").eq("owner", sbSession.user.id).order("card_id").range(a, b));
  if (error) { console.error(error); watchlist = []; return; }
  watchlist = data.map(r => ({ id: r.card_id, card: r.card, below: r.below == null ? null : Number(r.below), above: r.above == null ? null : Number(r.above) }));
}

async function persistWatch(w, removed) {
  if (!cloudReady()) { try { localStorage.setItem(WATCH_KEY, JSON.stringify(watchlist)); } catch { /* sin espacio */ } return; }
  if (!sbSession) return;
  const owner = sbSession.user.id;
  const q = removed
    ? sbClient.from("watchlist").delete().eq("owner", owner).eq("card_id", w.id)
    : sbClient.from("watchlist").upsert({ owner, card_id: w.id, game: w.card.tipo, card: w.card, below: w.below, above: w.above,
        updated_at: new Date().toISOString() }, { onConflict: "owner,card_id" });
  const { error } = await q;
  if (error) { console.error(error); showDeckToast("Error al guardar el seguimiento", "warn"); }
}

/** Modo demo: refresca los precios de las cartas seguidas si tienen más de 6 h (en la nube lo hace el job diario). */
async function refreshWatchlistIfStale() {
  const viejas = watchlist.map(w => w.card).filter(c => !c.consultado || Date.now() - new Date(c.consultado).getTime() > 6 * 3600e3);
  if (!viejas.length) return;
  try { await refreshCardPrices(viejas); await persistWatch(null, false); } catch (e) { console.warn(e); }
  if (typeof renderHome === "function") renderHome();
}

/* ───────────── Acciones desde la ficha de carta ───────────── */

function readTarget(id) {
  const el = document.getElementById(id);
  const v = el && el.value !== "" ? parseFloat(el.value) : NaN;
  return v > 0 ? v : null;
}

async function guardarSeguimiento() {
  const card = window._currentCard;
  if (!card) return;
  if (cloudConfigured() && !sbSession) { showDeckToast("Inicia sesión para seguir cartas", "warn"); return; }
  const below = readTarget("alert-below"), above = readTarget("alert-above");
  if (below != null && above != null && below >= above) { showDeckToast("El precio de bajada debe ser menor que el de subida", "warn"); return; }
  let w = watchOf(card);
  if (w) { w.card = { ...card }; w.below = below; w.above = above; }
  else { w = { id: card.id, card: { ...card }, below, above }; watchlist.push(w); }
  await persistWatch(w, false);
  pintarSeguimientoModal(card);
  if (typeof renderHome === "function") renderHome();
  showDeckToast(below == null && above == null ? "Carta en seguimiento (sin objetivos)" : "Seguimiento guardado", "success");
}

async function dejarDeSeguir() {
  const card = window._currentCard;
  const w = watchOf(card);
  if (!w) return;
  watchlist = watchlist.filter(x => x !== w);
  await persistWatch(w, true);
  pintarSeguimientoModal(card);
  if (typeof renderHome === "function") renderHome();
  showDeckToast("Carta fuera del seguimiento", "success");
}

function pintarSeguimientoModal(card) {
  const w = watchOf(card);
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v == null ? "" : v; };
  set("alert-below", w ? w.below : null);
  set("alert-above", w ? w.above : null);
  const un = document.getElementById("btn-unfollow");
  if (un) un.style.display = w ? "" : "none";
  const save = document.getElementById("btn-follow");
  if (save) save.textContent = w ? "Actualizar" : "Seguir";
  const cur = document.getElementById("alert-currency");
  if (cur) cur.textContent = card.moneda === "usd" ? "$" : "€";
}

function abrirSeguida(encodedId) {
  const id = decodeURIComponent(encodedId);
  const w = watchlist.find(x => x.id === id);
  if (w) abrirDetalle({ ...w.card }, false);   // copia: consultar la ficha no cambia la carta seguida
}

/* ───────────── Evaluación de alertas ───────────── */

/**
 * Lo que enseña el panel «Suben y bajan», con los precios guardados: cartas tuyas y seguidas.
 * `objetivos`: precio objetivo alcanzado. `suben`/`bajan`: cambio de 7 días ≥ umbral, el mayor primero.
 * Suben y bajan son del juego elegido; un objetivo alcanzado avisa siempre, sea del juego que sea.
 * `quietas`: cuántas han cambiado menos. `sinDatos`: cuántas no tienen precio de hace 7 días.
 */
function evaluateAlerts() {
  const out = { objetivos: [], suben: [], bajan: [], quietas: 0, sinDatos: 0, hay: false };
  const umbral = alertPct();
  const seguida = c => `abrirSeguida('${encodeURIComponent(c.id).replace(/'/g, "%27")}')`;

  watchlist.forEach(({ card, below, above }) => {
    const p = getCardActivePrice(card);
    if (p == null) return;
    const m = v => formatMoney(v, card.moneda);
    if (below != null && p <= below) out.objetivos.push({ card, texto: `Ha bajado a ${m(p)}. Tu objetivo: ${m(below)} o menos`, open: seguida(card) });
    if (above != null && p >= above) out.objetivos.push({ card, texto: `Ha subido a ${m(p)}. Tu objetivo: ${m(above)} o más`, open: seguida(card) });
  });

  // Normal, holo y reverse de una misma carta tienen precios distintos: cada acabado cuenta aparte
  const vistas = new Set();
  const candidatas = [...collection.map(e => ({ card: e.card, open: `abrirCartaGuardada('${encKey(e.key)}')` })),
    ...watchlist.map(w => ({ card: w.card, open: seguida(w.card), seguida: true }))].filter(c => c.card.tipo === juegoActual);
  candidatas.forEach(c => {
    const id = [c.card.id, c.card.lang, c.card.selectedVariant || "normal"].join("~");
    if (vistas.has(id)) return;
    vistas.add(id);
    out.hay = true;
    const pct = getCardActiveTrend(c.card)?.d7;
    if (pct == null) out.sinDatos++;
    else if (Math.abs(pct) < umbral) out.quietas++;
    else (pct > 0 ? out.suben : out.bajan).push({ ...c, pct });
  });
  [out.suben, out.bajan].forEach(l => l.sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)));
  return out;
}

const MOVERS_VISIBLES = 5;

function moverRowHtml({ card, open, pct, seguida }) {
  const v = card.selectedVariant;
  const detalle = [card.set, v && v !== "normal" ? formatVariantName(v) : "", seguida ? "La sigues" : ""].filter(Boolean).join(" · ");
  return `
      <div class="mover-row" role="button" tabindex="0" onclick="${open}">
        <img src="${esc(card.imagenThumb || "")}" alt="" class="rc-thumb" loading="lazy">
        <div class="rc-info"><span class="rc-name">${esc(card.nombre)}</span><span class="rc-set">${esc(detalle)}</span></div>
        <div class="rc-price"><span class="mover-pct">${formatPct(pct, { dec: 0, signo: true })}</span>
          <span class="mover-precio">${esc(formatMoney(getCardActivePrice(card), card.moneda) || "—")}</span></div>
      </div>`;
}

function moversGrupoHtml(tipo, lista) {
  const sube = tipo === "suben", resto = lista.slice(MOVERS_VISIBLES);
  return `
    <section class="movers-grupo movers-${tipo}">
      <h4 class="movers-titulo">${sube ? HEROICONS.arrowTrendingUp : HEROICONS.arrowTrendingDown}<span>${sube ? "Suben" : "Bajan"}</span><span class="movers-n">${lista.length}</span></h4>
      ${lista.length ? lista.slice(0, MOVERS_VISIBLES).map(moverRowHtml).join("")
        : `<p class="movers-nada">Ninguna carta ${sube ? "sube" : "baja"} un ${formatPct(alertPct())} o más.</p>`}
      ${resto.length ? `<details class="movers-mas"><summary><span class="mas-ver">Ver ${resto.length} más</span><span class="mas-ocultar">Ver menos</span></summary>${resto.map(moverRowHtml).join("")}</details>` : ""}
    </section>`;
}

function alertsHtml() {
  const { objetivos, suben, bajan, quietas, sinDatos, hay } = evaluateAlerts();
  const notas = [
    quietas ? `${plural(quietas, "carta")} con un cambio menor.` : "",
    sinDatos ? `${plural(sinDatos, "carta")} sin datos de 7 días.` : "",
    [...suben, ...bajan].some(m => m.card.tipo === "pokemon") ? "En Pokémon se compara el último día de ventas con la media de 7 días." : ""
  ].filter(Boolean).join(" ");
  return `
    ${objetivos.map(a => `
    <div class="objetivo-row" onclick="${a.open}" role="button" tabindex="0">
      <img src="${esc(a.card.imagenThumb || "")}" alt="" class="rc-thumb" loading="lazy">
      <div class="rc-info"><span class="rc-name">${esc(a.card.nombre)}</span><span class="rc-set">${esc(a.texto)}</span></div>
    </div>`).join("")}
    ${!hay ? `<div class="hpc-empty-state">${sinCartasHtml()}</div>` : `<div class="movers-grid">${moversGrupoHtml("suben", suben)}${moversGrupoHtml("bajan", bajan)}</div>
    <div class="movers-pie">
      <label class="alert-threshold">Mostrar cambios desde
        <input type="number" min="1" max="100" step="1" value="${alertPct()}" onchange="setAlertPct(this.value)" aria-label="Cambio mínimo en porcentaje"> %</label>
      ${notas ? `<p>${notas}</p>` : ""}
    </div>`}`;
}
