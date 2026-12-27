/**
 * cloud.js — Colección de cartas + sincronización con Supabase
 * Author: Sangar Studio
 * Version: 2.2.0
 * Modo demo (sin config): colección y mazos en localStorage.
 * Modo nube (config.js rellenado): el dueño inicia sesión y edita; los visitantes ven la colección en solo lectura.
 * Depende de: config.js, stats.js (esc), deckbuilder.js (allDecks, saveDecks, showDeckToast), app.js (juegoActual)
 */

const COLLECTION_KEY = "snaptcg_collection";
const SUPABASE_JS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js";
const SUPABASE_JS_SRI = "sha384-WmjsOVSSw3JNqIKfmDU35+uddOzBdP9PlYIWCg7xdnVOesjWVGpRcooOVheFFwH4";

let collection = [];          // [{ card, qty }]
let sbClient = null;
let sbSession = null;
let collectionFilter = { game: "all", finish: "all", lang: "all", sort: "value-desc", text: "" };

/** Clave de una fila de colección: la misma carta en otra variante, estado o idioma es otra fila. */
const entryKey = (c) => [c.id, c.selectedVariant || "normal", c.condition || "NM", (c.lang || "en").toLowerCase()].join("~");
/**
 * Devuelve a la carta el acabado, estado e idioma de la clave con la que se guardó.
 * Repara filas que versiones anteriores a la 3.17 cambiaron al consultarlas o al actualizar precios.
 */
function repararDesdeClave(card, key) {
  const partes = String(key || "").split("~");
  if (partes.length === 4 && partes[0] === card.id) [, card.selectedVariant, card.condition, card.lang] = partes;
  return card;
}
/** Codifica una clave para usarla dentro de un atributo onclick sin poder romper la cadena JS. */
const encKey = (k) => encodeURIComponent(k).replace(/'/g, "%27");

const demoForced = () => new URLSearchParams(location.search).has("demo");
const cloudConfigured = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY) && !demoForced();
const cloudReady = () => cloudConfigured() && !!sbClient;
const canEditCollection = () => !cloudConfigured() || !!sbSession;
const collectionOwner = () => (sbSession ? sbSession.user.id : PUBLIC_OWNER_ID);

/* ───────────── Inicialización ───────────── */

function loadScript(src, integrity) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    if (integrity) { s.integrity = integrity; s.crossOrigin = "anonymous"; }
    s.src = src; s.onload = resolve; s.onerror = () => reject(new Error("No se pudo cargar " + src));
    document.head.appendChild(s);
  });
}

async function initCloud() {
  if (cloudConfigured()) {
    try {
      await loadScript(SUPABASE_JS, SUPABASE_JS_SRI);
      sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      const { data } = await sbClient.auth.getSession();
      sbSession = data.session;
      sbClient.auth.onAuthStateChange((event, session) => {
        const was = !!sbSession;
        sbSession = session;
        if (!!session !== was) onAuthChanged();
      });
    } catch (e) {
      console.error(e);
      sbClient = null;
      showDeckToast("No se pudo conectar con la nube", "warn");
    }
  }
  await onAuthChanged();
  // El tipo de cambio llega después: al tenerlo, se repinta el valor total
  initFx().then(f => { if (f) { renderCollection(); if (typeof renderHome === "function") renderHome(); } });
  // Tras el enlace mágico Supabase devuelve los tokens en el fragmento (#access_token=...)
  if (location.hash.includes("access_token")) switchTab("collection");
}

async function onAuthChanged() {
  if (sbSession && cloudReady()) await cloudSyncDecks();
  await loadCollection();
  if (typeof loadWatchlist === "function") await loadWatchlist();
  renderCollection();
  updateCollectionButton();
  if (typeof renderHome === "function") renderHome();
  setSyncStatus();
}

function setSyncStatus() {
  const el = document.getElementById("sync-status");
  if (!el) return;
  el.textContent = !cloudConfigured() ? "Modo demo · datos en este navegador"
    : sbSession ? "Sesión iniciada · colección publicada" : "Colección pública · solo lectura";
}

/* ───────────── Colección: datos ───────────── */

function loadLocalCollection() {
  try {
    return (JSON.parse(localStorage.getItem(COLLECTION_KEY)) || []).map(e => {
      const card = repararDesdeClave(e.card, e.key);
      return { ...e, card, key: entryKey(card) };
    });
  } catch { return []; }
}

/**
 * Lee todas las filas de una consulta. Supabase devuelve como mucho 1.000 por petición y no avisa de que faltan.
 * @param {(desde:number, hasta:number)=>PromiseLike} pagina consulta con `.order()` y `.range(desde, hasta)`
 */
async function selectAll(pagina, tam = 1000) {
  const out = [];
  for (;;) {
    const { data, error } = await pagina(out.length, out.length + tam - 1);
    if (error) return { data: null, error };
    out.push(...data);
    if (data.length < tam) return { data: out, error: null };
  }
}

async function loadCollection() {
  if (!cloudReady()) { collection = loadLocalCollection(); return; }
  const owner = collectionOwner();
  if (!owner) { collection = []; return; }
  const { data, error } = await selectAll((a, b) =>
    sbClient.from("collection").select("card_id,card,qty").eq("owner", owner).order("card_id").range(a, b));
  if (error) { console.error(error); showDeckToast("Error al cargar la colección", "warn"); collection = []; return; }
  collection = data.map(r => ({ key: r.card_id, card: repararDesdeClave(r.card, r.card_id), qty: r.qty }));
  await migrateLegacyKeys();
  await loadCosts();
}

/* ───────────── Precio de compra: tabla privada (la colección es de lectura pública) ───────────── */

/** Copia de la carta sin el coste: lo único que se publica en `collection`. */
const publicCard = (card) => { const { coste, ...rest } = card; return rest; };

async function loadCosts() {
  if (!sbSession) return;   // solo el dueño ve sus costes
  const { data, error } = await selectAll((a, b) =>
    sbClient.from("collection_cost").select("card_id,coste").eq("owner", sbSession.user.id).order("card_id").range(a, b));
  if (error) { console.error(error); return; }
  const byKey = new Map(data.map(r => [r.card_id, Number(r.coste)]));
  collection.forEach(e => { if (byKey.has(e.key)) e.card.coste = byKey.get(e.key); });
}

async function persistCost(entry, removed) {
  if (!cloudReady() || !sbSession) return;
  const owner = sbSession.user.id;
  const has = !removed && entry.card.coste != null && entry.card.coste >= 0;
  const { error } = has
    ? await sbClient.from("collection_cost").upsert({ owner, card_id: entry.key, coste: entry.card.coste, updated_at: new Date().toISOString() }, { onConflict: "owner,card_id" })
    : await sbClient.from("collection_cost").delete().eq("owner", owner).eq("card_id", entry.key);
  if (error) { console.error(error); showDeckToast("Error al guardar el precio de compra", "warn"); }
}

/** Filas antiguas (card_id = id de carta): se reescriben con la clave id+variante+estado+idioma. */
async function migrateLegacyKeys() {
  if (!sbSession) return;
  const legacy = collection.filter(e => e.key === e.card.id && entryKey(e.card) !== e.key);
  for (const e of legacy) {
    const owner = sbSession.user.id, newKey = entryKey(e.card);
    const { error } = await sbClient.from("collection").upsert({
      owner, card_id: newKey, game: e.card.tipo, qty: e.qty, card: publicCard(e.card), updated_at: new Date().toISOString()
    }, { onConflict: "owner,card_id" });
    if (error) { console.error(error); continue; }
    const del = await sbClient.from("collection").delete().eq("owner", owner).eq("card_id", e.key);
    if (del.error) { console.error(del.error); continue; }
    e.key = newKey;
  }
}

async function persistCollectionEntry(entry, removed) {
  if (!cloudReady()) {
    localStorage.setItem(COLLECTION_KEY, JSON.stringify(collection));
    return;
  }
  const owner = sbSession.user.id;
  const q = removed
    ? sbClient.from("collection").delete().eq("owner", owner).eq("card_id", entry.key)
    : sbClient.from("collection").upsert({
        owner, card_id: entry.key, game: entry.card.tipo, qty: entry.qty,
        card: publicCard(entry.card), updated_at: new Date().toISOString()
      }, { onConflict: "owner,card_id" });
  const { error } = await q;
  if (error) { console.error(error); showDeckToast("Error al guardar en la nube", "warn"); }
  await persistCost(entry, removed);
}

async function collectionAdd(card, variant = null, condition = null) {
  if (!canEditCollection()) return;
  if (!cloudReady()) recordPriceSnapshot(card);

  const chosenVariant = variant || card.selectedVariant || "normal";
  const chosenCondition = condition || card.condition || "NM";
  const chosenLang = card.lang || "en";

  const cardToSave = {
    ...card,
    selectedVariant: chosenVariant,
    condition: chosenCondition,
    lang: chosenLang
  };

  // Coste por carta (€): al sumar copias a otro precio se guarda la media ponderada
  const coste = card.coste == null || card.coste === "" ? NaN : parseFloat(card.coste);
  if (coste >= 0) cardToSave.coste = coste; else delete cardToSave.coste;

  const key = entryKey(cardToSave);
  let entry = collection.find(e => e.key === key);
  if (entry) {
    if (coste >= 0) {
      const previo = parseFloat(entry.card.coste);
      entry.card.coste = previo >= 0 ? (previo * entry.qty + coste) / (entry.qty + 1) : coste;
    }
    entry.qty++;
  } else {
    entry = { key, card: cardToSave, qty: 1 };
    collection.push(entry);
  }
  await persistCollectionEntry(entry, false);
  renderCollection();
}

async function collectionRemove(encodedKey) {
  if (!canEditCollection()) return;
  const key = decodeURIComponent(encodedKey);
  const i = collection.findIndex(e => e.key === key);
  if (i < 0) return;
  const entry = collection[i];
  const removed = entry.qty <= 1;
  if (removed) collection.splice(i, 1); else entry.qty--;
  await persistCollectionEntry(entry, removed);
  renderCollection();
  if (removed) showDeckToast(`${entry.card.nombre} fuera de tu colección`, "warn", () => recuperarEntrada(entry, i));
}

/** Deshace el borrado de una fila, con su coste. */
async function recuperarEntrada(entry, i) {
  if (!canEditCollection()) return;
  let fila = collection.find(e => e.key === entry.key);
  if (fila) fila.qty += entry.qty;
  else collection.splice(i, 0, fila = entry);
  await persistCollectionEntry(fila, false);
  renderCollection();
}

/** Fija el coste por carta (€) de una fila de la colección; null lo borra. */
async function collectionSetCost(key, coste) {
  if (!canEditCollection()) return false;
  const entry = collection.find(e => e.key === key);
  if (!entry) return false;
  if (coste != null && coste >= 0) entry.card.coste = coste; else delete entry.card.coste;
  await persistCollectionEntry(entry, false);
  renderCollection();
  if (typeof renderHome === "function") renderHome();
  return true;
}

async function persistAllCollection() {
  if (!cloudReady()) { localStorage.setItem(COLLECTION_KEY, JSON.stringify(collection)); return; }
  if (!sbSession || collection.length === 0) return;
  const owner = sbSession.user.id;
  const rows = collection.map(e => ({
    owner, card_id: e.key, game: e.card.tipo, qty: e.qty, card: publicCard(e.card), updated_at: new Date().toISOString()
  }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await sbClient.from("collection").upsert(rows.slice(i, i + 500), { onConflict: "owner,card_id" });
    if (error) { console.error(error); showDeckToast("Error al guardar en la nube", "warn"); return; }
  }
}

let refreshingCollection = false;
async function refreshCollectionPrices() {
  if (!canEditCollection() || refreshingCollection || collection.length === 0) return;
  refreshingCollection = true;
  const btn = document.getElementById("btn-refresh-collection");
  const setLabel = (d, t) => { if (btn) btn.textContent = `Actualizando… ${d}/${t}`; };
  if (btn) btn.disabled = true;
  try {
    const r = await refreshCardPrices(collection.map(e => e.card), setLabel);
    await persistAllCollection();
    showDeckToast(r.failed ? `Actualizadas ${r.ok}; ${r.failed} sin respuesta` : `${r.ok} precios actualizados`, r.failed ? "warn" : "success");
  } catch (e) {
    console.error(e);
    showDeckToast("No se pudieron actualizar los precios", "warn");
  } finally {
    refreshingCollection = false;
    renderCollection();
  }
}

async function addCurrentCardToCollection() {
  const card = window._currentCard;
  if (!card) return;
  const variant = card.selectedVariant || "normal";
  const cond = (typeof cardCondition !== "undefined" ? cardCondition : "NM");
  const langName = typeof formatLanguageName === "function" ? formatLanguageName(card.lang || "en") : (card.lang || "en").toUpperCase();
  await collectionAdd(card, variant, cond);
  pintarPoseidaModal(card);
  showDeckToast(`${card.nombre} (${formatVariantName(variant)} · ${cond} · ${langName}) añadida a tu colección`, "success");
}

/* ───────────── Histórico de precios ───────────── */

const sinceDay = (days) => new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);

/** Serie diaria [{day, v}] del acabado elegido de una carta (nube: price_history; demo: snapshots locales). */
async function loadCardHistory(card, days = 365) {
  if (!cloudReady()) return localCardHistory(card, days);
  const col = columnaPrecio(card);
  if (!col) return [];
  const { data, error } = await sbClient.from("price_history").select("day,eur,usd,eur_foil,usd_foil")
    .eq("card_id", card.id).gte("day", sinceDay(days)).order("day");
  if (error) throw error;
  const key = (card.moneda === "usd" ? "usd" : "eur") + (col === "foil" ? "_foil" : "");
  return data.filter(r => r[key] != null).map(r => ({ day: r.day, v: Number(r[key]) }));
}

/** Valor de la colección por día: [{day, eur, usd, cards}]. */
async function loadValueHistory(days = 365) {
  if (!cloudReady()) return localValueHistory(days);
  const owner = collectionOwner();
  if (!owner) return [];
  const { data, error } = await sbClient.from("collection_value_history").select("day,eur,usd,cards,eur_all")
    .eq("owner", owner).gte("day", sinceDay(days)).order("day");
  if (error) throw error;
  return data.map(r => ({ day: r.day, eur: Number(r.eur), usd: Number(r.usd), cards: r.cards, eur_all: r.eur_all == null ? null : Number(r.eur_all) }));
}

/** Abre el detalle de una carta guardada en la colección (sin registrarla en el historial de búsqueda). */
function abrirCartaGuardada(encodedKey) {
  const key = decodeURIComponent(encodedKey);
  const e = collection.find(x => x.key === key);
  if (!e) return;
  // La ficha trabaja sobre una copia: probar otro acabado, idioma o estado no debe cambiar la carta guardada
  abrirDetalle({ ...e.card }, false);
  if (e.card.preciosCargados === false && e.card.tipo === "pokemon") {   // se guardó antes de que llegara su precio
    hidratarPrecioPokemon(e.card)
      .then(() => { renderCollection(); if (canEditCollection()) return persistCollectionEntry(e, false); })
      .catch(err => console.warn(err));
  }
}

let valueRange = 90;
let valueRows = null, valueRowsOwner = null, valueRowsAt = 0;

function setValueRange(days) { valueRange = days; paintValueChart(); }

/** Serie del valor de la colección en una sola moneda (EUR salvo que solo haya USD). */
function valueSeries(rows, days) {
  // Una sola serie en €: el job diario guarda eur_all (con el cambio de ese día); si falta, se convierte con el cambio actual
  const fx = readFx();
  const toAll = r => r.eur_all != null ? r.eur_all : !(r.usd > 0) ? r.eur : fx ? r.eur + r.usd * fx.rate : null;
  const converted = rows.map(r => ({ day: r.day, v: toAll(r) }));
  const useUsd = converted.every(p => p.v == null) && rows.some(r => r.usd > 0);
  const all = useUsd ? rows.map(r => ({ day: r.day, v: r.usd })) : converted.filter(p => p.v != null);
  const since = sinceDay(days);
  return { moneda: useUsd ? "usd" : "eur", all, pts: all.filter(p => p.day >= since) };
}

function paintValueChart() {
  const box = document.getElementById("value-chart");
  if (!box || !valueRows) return;
  const { moneda, pts, all } = valueSeries(valueRows, valueRange);
  const useUsd = moneda === "usd";
  if (valueRows.length < 2 || pts.length < 2) {
    box.innerHTML = `<div class="an-muted">${cloudReady()
      ? "El histórico se registra cada día (tarea diaria a las 10:30 UTC). Vuelve mañana para ver la evolución."
      : "Cada día que abras la app se guarda el valor de tu colección. Vuelve mañana para ver la evolución."}</div>`;
    return;
  }
  const t = trendFromHistory(all);
  box.innerHTML = `${rangePills(valueRange, [30, 90, 365], "setValueRange")}
    ${lineChart(pts, { moneda, label: "Valor de la colección", width: box.clientWidth })}
    <div class="an-muted">Hoy <strong>${esc(formatMoney(pts[pts.length - 1].v, moneda))}</strong>
      ${t && t.d7 != null ? ` · 7 d ${trendBadge(t.d7) || "<span class='trend'>= estable</span>"}` : ""}
      ${t && t.d30 != null ? ` · 30 d ${trendBadge(t.d30) || "<span class='trend'>= estable</span>"}` : ""}</div>`;
}

async function renderValueChart() {
  if (!cloudReady() && collection.length) recordValueSnapshot(collection);   // también sin la gráfica a la vista
  const box = document.getElementById("value-chart");
  if (!box) return;
  // En la nube el histórico lo escribe el trabajo diario: basta con pedirlo cada 5 min por dueño
  const owner = cloudReady() ? collectionOwner() : "local";
  if (cloudReady() && valueRows && valueRowsOwner === owner && Date.now() - valueRowsAt < 300e3) { paintValueChart(); return; }
  try { valueRows = await loadValueHistory(365); valueRowsOwner = owner; valueRowsAt = Date.now(); }
  catch (e) { console.error(e); box.innerHTML = `<div class="an-muted">No se pudo cargar el histórico.</div>`; return; }
  paintValueChart();
}

/* ───────────── Mazos: copia de seguridad en la nube ───────────── */

/*
 * Cada mazo local lleva `updatedAt` (cuándo se guardó aquí) y `syncedAt` (versión de la nube de la que parte), en ms.
 * Si coinciden, no hay cambios pendientes. Al sincronizar se lee primero la nube y solo se sube lo cambiado aquí;
 * si el mismo mazo cambió en los dos sitios, se conservan las dos versiones.
 */

const DECK_DELETES_KEY = "snaptcg_deck_deletes";   // mazos borrados aquí y aún no en la nube
const deckDirty = (d) => d.syncedAt == null || d.updatedAt !== d.syncedAt;

function deckToRow(deck) {
  return {
    owner: sbSession.user.id, deck_id: String(deck.id), nombre: deck.nombre, juego: deck.juego,
    formato: deck.formato || "standard", cards: deck.cards, total: deck.total || 0,
    value: parseFloat(deck.value) || 0, updated_at: new Date(deck.updatedAt).toISOString()
  };
}

function rowToDeck(r) {
  const t = Date.parse(r.updated_at);
  return {
    id: isNaN(Number(r.deck_id)) ? r.deck_id : Number(r.deck_id), nombre: r.nombre, juego: r.juego,
    formato: r.formato, cards: r.cards, total: r.total, value: String(r.value),
    date: new Date(t).toLocaleDateString(), updatedAt: t, syncedAt: t
  };
}

/** Mismo nombre, formato y cartas (sin mirar precios ni fechas). */
function sameDeck(a, b) {
  const firma = (d) => JSON.stringify([d.nombre, d.juego, d.formato || "standard", (d.cards || []).map(e => `${e.card.id}x${e.qty}${e.commander ? "c" : ""}`).sort()]);
  return firma(a) === firma(b);
}

/**
 * Combina los mazos locales con los de la nube sin perder ninguna versión. Función pura.
 * @returns {{decks:object[], conflicts:number}} los que sigan pendientes (deckDirty) hay que subirlos
 */
function mergeDecks(local, remote, deletedIds = [], newId = (i) => Date.now() + i) {
  const byId = new Map(remote.map(d => [String(d.id), d]));
  const deleted = new Set(deletedIds.map(String));
  const decks = [], extra = [];
  local.forEach(l => {
    const r = byId.get(String(l.id));
    byId.delete(String(l.id));
    if (!r) {
      // Ya estaba en la nube y no se ha tocado aquí: se borró en otro dispositivo
      if (deckDirty(l)) decks.push({ ...l, updatedAt: l.updatedAt ?? Date.now(), syncedAt: null });
    } else if (!deckDirty(l) || sameDeck(l, r)) {
      decks.push(r);
    } else {
      decks.push({ ...l, updatedAt: l.updatedAt ?? Date.now(), syncedAt: r.syncedAt });
      // La nube cambió desde la versión de la que partía este mazo: se guarda también la otra
      if (l.syncedAt !== r.syncedAt) extra.push({ ...r, id: newId(extra.length), nombre: `${r.nombre} (otra versión)`, syncedAt: null });
    }
  });
  byId.forEach((r, id) => { if (!deleted.has(id)) decks.push(r); });
  return { decks: [...decks, ...extra], conflicts: extra.length };
}

let deckSyncQueue = Promise.resolve();
/** Sincroniza los mazos; las llamadas se encolan para que dos guardados seguidos no se pisen. */
function cloudSyncDecks() {
  deckSyncQueue = deckSyncQueue.then(syncDecks).catch(e => { console.error(e); showDeckToast("Error al sincronizar mazos", "warn"); });
  return deckSyncQueue;
}

async function syncDecks() {
  if (!cloudReady() || !sbSession) return;
  const owner = sbSession.user.id;
  const table = () => sbClient.from("decks");

  for (const id of readJSON(DECK_DELETES_KEY, [])) {
    const { error } = await table().delete().eq("owner", owner).eq("deck_id", String(id));
    if (error) throw error;
    localStorage.setItem(DECK_DELETES_KEY, JSON.stringify(readJSON(DECK_DELETES_KEY, []).filter(x => x !== id)));
  }

  const { data, error } = await selectAll((a, b) => table().select("*").eq("owner", owner).order("deck_id").range(a, b));
  if (error) throw error;
  const { decks, conflicts } = mergeDecks(allDecks, data.map(rowToDeck), readJSON(DECK_DELETES_KEY, []), (i) => newDeckId() + i);
  // Si el mazo abierto en el editor es el mismo que hay en la nube, se edita ya sobre esa versión
  const antes = allDecks.find(d => d.id === editingDeckId), ahora = decks.find(d => d.id === editingDeckId);
  if (antes && ahora && sameDeck(antes, ahora)) editingDeckBase = ahora.syncedAt;
  allDecks = decks;
  saveDecks();
  if (typeof renderDeckLibrary === "function") renderDeckLibrary();
  if (conflicts) showDeckToast("Un mazo cambió en otro dispositivo: se guardan las dos versiones", "warn");

  const pending = allDecks.filter(deckDirty);
  if (!pending.length) return;
  const up = await table().upsert(pending.map(deckToRow), { onConflict: "owner,deck_id" });
  if (up.error) throw up.error;
  pending.forEach(p => {
    const d = allDecks.find(x => x.id === p.id);   // puede haberse vuelto a guardar mientras se subía
    if (d) d.syncedAt = p.updatedAt;
    if (editingDeckId === p.id) editingDeckBase = p.updatedAt;
  });
  saveDecks();
}

/** Apunta el borrado (por si ahora no hay sesión o red) y sincroniza. */
function cloudDeleteDeck(deck) {
  if (deck.syncedAt == null && !(cloudReady() && sbSession)) return;   // nunca llegó a la nube
  try { localStorage.setItem(DECK_DELETES_KEY, JSON.stringify([...new Set([...readJSON(DECK_DELETES_KEY, []), String(deck.id)])])); } catch { /* sin espacio */ }
  return cloudSyncDecks();
}

/* ───────────── Sesión ───────────── */

async function cloudLogin() {
  const input = document.getElementById("collection-email");
  const email = input.value.trim();
  if (!email) return;
  const { error } = await sbClient.auth.signInWithOtp({
    email, options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname }
  });
  showDeckToast(error ? "No se pudo enviar el enlace" : "Revisa tu correo: enlace enviado", error ? "warn" : "success");
  if (error) console.error(error);
}

async function cloudLogout() {
  await sbClient.auth.signOut();
}

/* ───────────── UI ───────────── */

function updateCollectionButton() {
  const btn = document.getElementById("btn-add-to-collection");
  if (btn) btn.style.display = canEditCollection() ? "" : "none";
}

function copyCollectionLink() {
  const url = location.href.split("#")[0].split("?")[0] + "#coleccion";
  navigator.clipboard?.writeText(url).then(() => showDeckToast("Enlace copiado", "success"));
}

let collectionTab = "cards", collectionPanel = null;   // pestaña y desplegable abiertos

function showCollectionTab(tab) {
  collectionTab = tab;
  renderCollection();
  document.getElementById("col-tab-" + tab)?.focus();
}

/** Abre un desplegable (filtros u opciones) y cierra el otro. */
function toggleCollectionPanel(panel) {
  collectionPanel = collectionPanel === panel ? null : panel;
  for (const p of ["filtros", "opciones"]) {
    document.getElementById("col-panel-" + p).hidden = collectionPanel !== p;
    document.getElementById("col-btn-" + p).setAttribute("aria-expanded", collectionPanel === p);
  }
}

function setCollectionFilter(key, value) {
  collectionFilter[key] = value;
  renderCollection();
}

function renderCollection() {
  const root = document.getElementById("collection-body");
  if (!root) return;

  const editable = canEditCollection();
  const mode = sbSession ? "Sesión iniciada · los cambios se publican"
    : "Colección pública · solo lectura";

  let auth = "";
  if (cloudConfigured()) {
    auth = sbSession
      ? `<button class="dab-btn" onclick="cloudLogout()">Cerrar sesión</button>`
      : `<div class="col-login"><input type="email" id="collection-email" class="deck-name-input" placeholder="Tu email (solo el dueño)">
         <button class="dab-btn primary" onclick="cloudLogin()">Entrar</button></div>`;
  }

  const total = collection.reduce((s, e) => s + e.qty, 0);
  const value = sumValue(collection);
  const pnl = sumPnL(collection);
  const holosCount = collection.filter(e => e.card.selectedVariant === "holo" || e.card.selectedVariant === "reverse").reduce((s, e) => s + e.qty, 0);
  const langsCount = new Set(collection.map(e => (e.card.lang || "en").toLowerCase())).size;

  const fechas = collection.map(e => priceDate(e.card)).filter(Boolean).map(f => new Date(f).getTime()).filter(t => !isNaN(t));
  const masAntiguo = fechas.length ? new Date(Math.min(...fechas)).toISOString() : null;
  const viejo = masAntiguo && Date.now() - new Date(masAntiguo).getTime() > 3 * 86400e3;
  const text = (collectionFilter.text || "").toLowerCase();

  let list = collection
    .filter(e => collectionFilter.game === "all" || e.card.tipo === collectionFilter.game)
    .filter(e => {
      if (collectionFilter.finish === "all") return true;
      const v = e.card.selectedVariant;
      if (collectionFilter.finish === "holo") return v === "holo" || e.card.variants?.holo;
      if (collectionFilter.finish === "normal") return v === "normal" || e.card.variants?.normal !== false;
      if (collectionFilter.finish === "reverse") return v === "reverse" || e.card.variants?.reverse;
      return true;
    })
    .filter(e => {
      if (collectionFilter.lang === "all") return true;
      return typeof matchCardLang === "function" 
        ? matchCardLang(e.card.lang, collectionFilter.lang)
        : (e.card.lang || "en").toLowerCase() === collectionFilter.lang.toLowerCase();
    })
    .filter(e => !text || e.card.nombre.toLowerCase().includes(text));

  // Ordenación
  if (collectionFilter.sort === "value-desc") {
    list.sort((a, b) => ((getCardActivePrice(b.card) || 0) * b.qty) - ((getCardActivePrice(a.card) || 0) * a.qty));
  } else if (collectionFilter.sort === "value-asc") {
    list.sort((a, b) => ((getCardActivePrice(a.card) || 0) * a.qty) - ((getCardActivePrice(b.card) || 0) * b.qty));
  } else if (collectionFilter.sort === "name-asc") {
    list.sort((a, b) => a.card.nombre.localeCompare(b.card.nombre));
  } else if (collectionFilter.sort === "qty-desc") {
    list.sort((a, b) => b.qty - a.qty);
  }

  const gamePills = [["all", "Todas"], ["pokemon", "Pokémon"], ["magic", "Magic"]]
    .map(([k, l]) => `<button class="filter-pill ${collectionFilter.game === k ? "active" : ""}" onclick="setCollectionFilter('game','${k}')">${l}</button>`).join("");

  const finishPills = [["all", "Todos"], ["holo", "Holofoil"], ["normal", "Normal"], ["reverse", "Reverse"]]
    .map(([k, l]) => `<button class="filter-pill ${collectionFilter.finish === k ? "active" : ""}" onclick="setCollectionFilter('finish','${k}')">${l}</button>`).join("");

  const langPills = [
    ["all", "Todos"],
    ["en", "EN"],
    ["es", "ES"],
    ["ja", "JA"],
    ["zh", "ZH (Chino)"],
    ["zh-cn", "ZH-CN"],
    ["zh-tw", "ZH-TW"],
    ["ko", "KO"],
    ["fr", "FR"],
    ["de", "DE"],
    ["it", "IT"]
  ].map(([k, l]) => `<button class="filter-pill ${collectionFilter.lang === k ? "active" : ""}" onclick="setCollectionFilter('lang','${k}')">${l}</button>`).join("");

  const analisis = collectionTab === "analysis" && collection.length > 0;
  const filtrosActivos = ["game", "finish", "lang"].filter(k => collectionFilter[k] !== "all").length;

  root.innerHTML = `
    ${cloudConfigured() ? `<div class="col-mode">${esc(mode)}</div>` : "" /* en modo demo ya lo dice la cabecera */}
    ${auth}
    
    <!-- Hero Portfolio Card estilo Collectr -->
    <div class="portfolio-hero-card">
      <div class="phc-header">
        <span class="eyebrow">Mi Portfolio</span>
        <h2 class="phc-total">${esc(formatValue(value))}</h2>
        ${pnl.conCoste > 0
          ? `<p class="phc-pl ${pnl.ganancia >= 0 ? "pl-up" : "pl-down"}">Invertido ${esc(formatMoney(pnl.invertido, "eur"))} · ${pnl.ganancia >= 0 ? "Ganancia" : "Pérdida"} ${esc(formatPnL(pnl.ganancia, pnl.pct))}${pnl.sinCoste ? ` · ${pnl.sinCoste} sin precio de compra` : ""}</p>`
          : `<p class="phc-pl pl-none">Añade el precio de compra en la ficha de cada carta para ver tu ganancia o pérdida.</p>`}
        ${value.missing ? `<p class="phc-pl pl-none">${value.missing} carta(s) sin precio no están incluidas en el total.</p>` : ""}
        ${collection.length ? `<p class="phc-fecha ${viejo ? "stale" : ""}">Precios${masAntiguo ? ` de ${timeAgo(masAntiguo)}` : " sin fecha"}${fxNote(value) ? " · " + esc(fxNote(value)) : ""}</p>` : ""}
      </div>
      <div class="phc-stats-grid">
        <div class="phc-stat"><span class="phc-num">${total}</span><span class="phc-lbl">Cartas</span></div>
        <div class="phc-stat"><span class="phc-num">${collection.length}</span><span class="phc-lbl">Únicas</span></div>
        <div class="phc-stat"><span class="phc-num">${holosCount}</span><span class="phc-lbl">Holos / Foils</span></div>
        <div class="phc-stat"><span class="phc-num">${langsCount}</span><span class="phc-lbl">Idiomas</span></div>
      </div>
    </div>

    ${collection.length ? `<div class="pill-switcher" role="group" aria-label="Vista de la colección">
      <button class="pill-btn ${analisis ? "" : "active"}" id="col-tab-cards" aria-pressed="${!analisis}" onclick="showCollectionTab('cards')">Cartas</button>
      <button class="pill-btn ${analisis ? "active" : ""}" id="col-tab-analysis" aria-pressed="${analisis}" onclick="showCollectionTab('analysis')">Análisis</button>
    </div>` : ""}

    ${analisis ? `
    <div class="an-card"><h3>Evolución del Portfolio</h3><div id="value-chart" class="value-chart"><div class="an-muted">Cargando histórico…</div></div></div>
    <div class="an-card"><h3>Dónde está tu valor</h3>${analysisHtml()}</div>` : `
    <div class="col-bar">
      <div class="search-bar">
        <input type="search" class="search-input" id="collection-search" placeholder="Buscar en tu colección" aria-label="Buscar en tu colección" value="${esc(collectionFilter.text)}"
          oninput="collectionFilter.text=this.value; renderCollection(); const i=document.getElementById('collection-search'); i.focus(); i.setSelectionRange(i.value.length,i.value.length);">
      </div>
      <button class="dab-btn" id="col-btn-filtros" aria-expanded="${collectionPanel === "filtros"}" aria-controls="col-panel-filtros" onclick="toggleCollectionPanel('filtros')">Filtros${filtrosActivos ? ` (${filtrosActivos})` : ""}</button>
      <button class="dab-btn" id="col-btn-opciones" aria-expanded="${collectionPanel === "opciones"}" aria-controls="col-panel-opciones" onclick="toggleCollectionPanel('opciones')">Opciones</button>
    </div>

    <div class="collectr-filter-bar" id="col-panel-filtros" ${collectionPanel === "filtros" ? "" : "hidden"}>
      <div class="filter-group">
        <span class="filter-group-label">Juego:</span>
        ${gamePills}
      </div>
      <div class="filter-divider"></div>
      <div class="filter-group">
        <span class="filter-group-label">Estilo:</span>
        ${finishPills}
      </div>
      <div class="filter-divider"></div>
      <div class="filter-group">
        <span class="filter-group-label">Idioma:</span>
        ${langPills}
      </div>
      <div class="filter-divider"></div>
      <div class="filter-group">
        <span class="filter-group-label">Orden:</span>
        <select class="filter-select" onchange="setCollectionFilter('sort', this.value)">
          <option value="value-desc" ${collectionFilter.sort === "value-desc" ? "selected" : ""}>Mayor valor</option>
          <option value="value-asc" ${collectionFilter.sort === "value-asc" ? "selected" : ""}>Menor valor</option>
          <option value="name-asc" ${collectionFilter.sort === "name-asc" ? "selected" : ""}>Nombre (A-Z)</option>
          <option value="qty-desc" ${collectionFilter.sort === "qty-desc" ? "selected" : ""}>Mayor cantidad</option>
        </select>
      </div>
    </div>

    <div class="col-tools" id="col-panel-opciones" ${collectionPanel === "opciones" ? "" : "hidden"}>
      ${editable && collection.length ? `<button class="dab-btn" id="btn-refresh-collection" onclick="refreshCollectionPrices()">${HEROICONS.arrowPath} Actualizar precios</button>` : ""}
      <button class="dab-btn" onclick="copyCollectionLink()">${HEROICONS.link} Compartir enlace público</button>
      <button class="dab-btn" onclick="exportCollectionCsv()">Exportar CSV</button>
      ${editable ? `<button class="dab-btn" id="btn-import-csv" onclick="document.getElementById('csv-file').click()">Importar CSV</button>
      <input type="file" id="csv-file" accept=".csv,text/csv" style="display:none" onchange="importCollectionCsv(this.files[0]); this.value=''">` : ""}
    </div>

    ${list.length === 0 ? `<div class="an-empty">${collection.length ? "No hay cartas que coincidan con los filtros aplicados." : (editable ? "Aún no tienes cartas en tu colección. Búscalas o escanéalas y pulsa «Añadir a colección»." : "Esta colección está vacía.")}</div>` : ""}

    <div class="results-grid" style="display:grid">
      ${list.map(e => {
        const c = e.card;
        const variant = c.selectedVariant || "normal";
        const cond = c.condition || "NM";
        const isHolo = variant === "holo";
        const isReverse = variant === "reverse";
        const langBadge = typeof formatLanguageBadge === "function" ? formatLanguageBadge(c.lang) : (c.lang || "en").toUpperCase();
        const langName = typeof formatLanguageName === "function" ? formatLanguageName(c.lang) : (c.lang || "en").toUpperCase();

        let finishBadge = "";
        if (isHolo) {
          finishBadge = `<span class="badge-finish holo">Holo</span>`;
        } else if (isReverse) {
          finishBadge = `<span class="badge-finish reverse">Rev Holo</span>`;
        } else if (variant === "firstEdition") {
          finishBadge = `<span class="badge-finish first-ed">1st Ed</span>`;
        }

        return `<article class="card-item ${isHolo ? 'is-holo-card' : ''}" tabindex="0" role="button" aria-label="Ver ${esc(c.nombre)}"
          onclick="abrirCartaGuardada('${encKey(e.key)}')">
          <div class="card-artwork-wrapper">
            <div class="possession-badge">x${e.qty}</div>
            <div class="card-badges-overlay">
              <span class="badge-lang" title="${esc(langName)}">${esc(langBadge)}</span>
              ${finishBadge}
              <span class="badge-condition">${esc(cond)}</span>
            </div>
            <img src="${esc(c.imagenThumb || c.imagen || "")}" alt="${esc(c.nombre)}" class="card-thumb" loading="lazy">
            ${isHolo ? '<div class="card-holo-sheen" aria-hidden="true"></div>' : ''}
          </div>
          <div class="card-info">
            <h3 class="card-name">${esc(c.nombre)}</h3>
            <p class="card-meta">${esc(c.set || "Desconocido")}${c.localId ? ' · #' + esc(c.localId) : ''}</p>
            <p class="card-price">${precioHtml(c)}</p>
            ${(() => { const pl = pnlOf(c, e.qty); return pl ? `<p class="card-pl ${pl.ganancia >= 0 ? "pl-up" : "pl-down"}">${esc(formatPnL(pl.ganancia, pl.pct))}</p>` : ""; })()}
            ${editable ? `<div class="dcr-controls" style="margin-top:4px;">
              <button class="dcr-btn remove" aria-label="Quitar una copia" onclick="event.stopPropagation(); collectionRemove('${encKey(e.key)}')">${HEROICONS.minus}</button>
              <button class="dcr-btn" aria-label="Añadir una copia" onclick="event.stopPropagation(); collectionAdd(collection.find(x=>x.key===decodeURIComponent('${encKey(e.key)}')).card)">${HEROICONS.plus}</button>
            </div>` : ""}
          </div>
        </article>`;
      }).join("")}
    </div>`}`;
  renderValueChart();
}
