/**
 * prices.js — Capa de precios: red resiliente, caché, formato y refresco
 * Author: Sangar Studio
 * Version: 2.2.0
 * Se carga ANTES de api.js. Fuentes: TCGdex (Pokémon, Cardmarket/TCGplayer) y Scryfall (Magic).
 */

/* ───────────── Red con timeout y reintentos ───────────── */

const RETRY_STATUS = [429, 500, 502, 503, 504];

/**
 * fetch JSON con timeout y reintentos con backoff.
 * Lanza Error con `code`: "network" (reintentable), "http" o "parse".
 * Opciones extra: okStatuses (códigos != 2xx cuyo cuerpo JSON se devuelve), retries, timeout.
 */
async function fetchJSON(url, opts = {}) {
  const { timeout = 10000, okStatuses = [], ...init } = opts;
  const sinRed = typeof navigator !== "undefined" && navigator.onLine === false;
  const retries = sinRed ? 0 : opts.retries ?? 2;   // sin conexión, reintentar solo retrasa el aviso
  delete init.retries;
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok || okStatuses.includes(res.status)) {
        try { return await res.json(); }
        catch { const e = new Error("Respuesta no válida del servidor."); e.code = "parse"; throw e; }
      }
      const e = new Error(`El servicio respondió con error ${res.status}.`);
      e.code = RETRY_STATUS.includes(res.status) ? "network" : "http";
      e.status = res.status;
      if (e.code === "http") throw e;
      lastErr = e;
    } catch (err) {
      clearTimeout(timer);
      if (err.code === "http" || err.code === "parse") throw err;
      if (!err.code) { err.code = "network"; err.message = "No se pudo conectar con el servicio de precios."; }
      lastErr = err;
    }
    if (attempt < retries) await new Promise(r => setTimeout(r, 600 * 2 ** attempt));
  }
  throw lastErr;
}

/* ───────────── Caché en localStorage (con caducidad) ───────────── */

const CACHE_KEY = "snaptcg_cache_v1";
const CACHE_MAX = 40;
const TTL_SEARCH = 12 * 3600e3;
const TTL_PRICE = 6 * 3600e3;

function cacheLoad() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY)) || {}; } catch { return {}; }
}

/** Devuelve { data, age } o null. Con maxAge, ignora entradas más viejas. */
function cacheGet(key, maxAge = Infinity) {
  const hit = cacheLoad()[key];
  if (!hit) return null;
  const age = Date.now() - hit.t;
  return age <= maxAge ? { data: hit.d, age } : null;
}

function cacheSet(key, data) {
  try {
    const all = cacheLoad();
    all[key] = { t: Date.now(), d: data };
    const keys = Object.keys(all);
    if (keys.length > CACHE_MAX) {
      keys.sort((a, b) => all[a].t - all[b].t).slice(0, keys.length - CACHE_MAX).forEach(k => delete all[k]);
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(all));
  } catch { /* sin espacio o bloqueado: la caché es opcional */ }
}

/* ───────────── Formato ───────────── */

function formatMoney(value, moneda = "eur") {
  if (value == null || isNaN(value)) return null;
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: moneda === "usd" ? "USD" : "EUR" }).format(value);
}

/** «11,8 %». `dec`: decimales como mucho; `signo`: antepone + o −. */
function formatPct(p, { dec = 1, signo = false } = {}) {
  const n = new Intl.NumberFormat("es-ES", { maximumFractionDigits: dec }).format(Math.abs(p));
  return `${!signo || n === "0" ? "" : p > 0 ? "+" : "−"}${n}\u00a0%`;
}

/** «1 carta», «3 cartas». */
function plural(n, uno, varios = uno + "s") { return `${n} ${n === 1 ? uno : varios}`; }

function timeAgo(iso) {
  const t = new Date(iso).getTime();
  if (!iso || isNaN(t)) return null;
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 90) return "hace un momento";
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  const d = Math.round(s / 86400);
  return d === 1 ? "hace 1 día" : `hace ${d} días`;
}

/** Variación porcentual de `now` respecto a `ref` (null si no es calculable). */
function pctChange(now, ref) {
  if (now == null || ref == null || !(ref > 0)) return null;
  return ((now - ref) / ref) * 100;
}

function trendBadge(pct) {
  if (pct == null || Math.abs(pct) < 1) return "";
  const up = pct > 0;
  const icon = typeof HEROICONS !== "undefined"
    ? (up ? HEROICONS.arrowTrendingUp : HEROICONS.arrowTrendingDown)
    : (up ? "▲" : "▼");
  return `<span class="trend ${up ? "trend-up" : "trend-down"}">${icon} ${formatPct(pct, { dec: 0, signo: true })}</span>`;
}

/** Fecha de referencia del precio de una carta: la de la fuente o, si no hay, cuándo la consultamos. */
function priceDate(card) { return card.actualizado || card.consultado || null; }

/** Suma el valor de [{card, qty}] separando monedas; usa el precio de la variante elegida (normal, holo…). */
function sumValue(entries) {
  const out = { eur: 0, usd: 0, missing: 0 };
  entries.forEach(({ card, qty }) => {
    const p = parseFloat(getCardActivePrice(card));
    if (!(p > 0)) { out.missing += qty; return; }
    out[card.moneda === "usd" ? "usd" : "eur"] += p * qty;
  });
  return out;
}

/* ───────────── Tipo de cambio USD → EUR (BCE vía Frankfurter, caché 12 h) ───────────── */

const FX_KEY = "snaptcg_fx_v1";
const TTL_FX = 12 * 3600e3;
const FX_URLS = [
  "https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR",
  "https://api.frankfurter.app/latest?from=USD&to=EUR"
];

/** Último tipo de cambio guardado { rate, date, t } o null (síncrono). */
function readFx() {
  try { const v = JSON.parse(localStorage.getItem(FX_KEY)); return v && v.rate > 0 ? v : null; } catch { return null; }
}

/** Descarga el tipo de cambio si la caché caducó. Devuelve { rate, date } o null. */
async function initFx() {
  const c = readFx();
  if (c && Date.now() - c.t < TTL_FX) return c;
  for (const url of FX_URLS) {
    try {
      const d = await fetchJSON(url, { retries: 1 });
      const rate = d && d.rates && d.rates.EUR;
      if (rate > 0) {
        const v = { rate, date: d.date || null, t: Date.now() };
        try { localStorage.setItem(FX_KEY, JSON.stringify(v)); } catch { /* opcional */ }
        return v;
      }
    } catch { /* prueba el siguiente */ }
  }
  return c;   // caché vieja mejor que nada
}

/** Convierte a euros (null si es dólar y no hay tipo de cambio). */
function toEur(value, moneda) {
  if (value == null || isNaN(value)) return null;
  if (moneda !== "usd") return value;
  const f = readFx();
  return f ? value * f.rate : null;
}

/** Total en euros de un resultado de sumValue (null si hay dólares y no hay cambio). */
function totalEur(v) {
  if (!(v.usd > 0)) return v.eur;
  const f = readFx();
  return f ? v.eur + v.usd * f.rate : null;
}

/** Texto del total: un solo importe en € si se puede convertir; si no, euros + dólares por separado. */
function formatValue(v) {
  const t = totalEur(v);
  if (t != null) return formatMoney(t, "eur");
  const parts = [];
  if (v.eur > 0) parts.push(formatMoney(v.eur, "eur"));
  parts.push(formatMoney(v.usd, "usd"));
  return parts.join(" + ");
}

/** Nota sobre la conversión, o "" si no hay dólares. */
function fxNote(v) {
  if (!(v.usd > 0)) return "";
  const f = readFx();
  return f ? `incluye ${formatMoney(v.usd, "usd")} convertidos a € (1 $ = ${new Intl.NumberFormat("es-ES", { minimumFractionDigits: 4 }).format(f.rate)} €${f.date ? ", " + f.date : ""})`
           : `hay ${formatMoney(v.usd, "usd")} sin convertir (sin tipo de cambio)`;
}

/**
 * Inversión y ganancia/pérdida de [{card, qty}] en euros. El coste (`card.coste`) es por carta y en €.
 * Solo cuentan las cartas con coste y con precio convertible; el resto se informa aparte.
 */
function sumPnL(entries) {
  const r = { invertido: 0, valor: 0, ganancia: 0, pct: null, conCoste: 0, sinCoste: 0, sinPrecio: 0 };
  entries.forEach(({ card, qty }) => {
    const coste = card.coste == null || card.coste === "" ? NaN : parseFloat(card.coste);
    if (!(coste >= 0)) { r.sinCoste += qty; return; }
    const precio = toEur(parseFloat(getCardActivePrice(card)), card.moneda);
    if (!(precio > 0)) { r.sinPrecio += qty; return; }
    r.conCoste += qty; r.invertido += coste * qty; r.valor += precio * qty;
  });
  r.ganancia = r.valor - r.invertido;
  r.pct = r.invertido > 0 ? (r.ganancia / r.invertido) * 100 : null;
  return r;
}

/** Ganancia/pérdida de una sola fila (€, %) o null si falta coste o precio. */
function pnlOf(card, qty = 1) {
  const coste = card.coste == null || card.coste === "" ? NaN : parseFloat(card.coste);
  const precio = toEur(parseFloat(getCardActivePrice(card)), card.moneda);
  if (!(coste >= 0) || !(precio > 0)) return null;
  const g = (precio - coste) * qty;
  return { ganancia: g, pct: coste > 0 ? ((precio - coste) / coste) * 100 : null };
}

function formatPnL(g, pct) {
  const sign = g > 0 ? "+" : g < 0 ? "−" : "";
  const abs = formatMoney(Math.abs(g), "eur");
  return `${sign}${abs}${pct != null ? ` (${formatPct(pct, { signo: true })})` : ""}`;
}

/* ───────────── Extracción de precios por fuente ───────────── */

/**
 * De qué precio sale un acabado: "base", "foil" o null si la fuente no lo distingue.
 * Cardmarket da dos precios por carta de Pokémon: el de su versión principal (normal, o holo si no existe en normal)
 * y el «-holo», que es el de la reverse. Por eso holo y reverse no comparten precio.
 */
function columnaPrecio(card, v = card.selectedVariant || "normal") {
  const va = card.variants || {};
  if (card.tipo === "magic") return v === "normal" || va.normal === false ? "base" : "foil";
  if (card.moneda === "usd") return v === "holo" ? "foil" : v === "normal" ? "base" : null;   // TCGplayer
  if (v === "reverse") return "foil";
  if (v === "firstEdition") return va.normal || va.holo ? null : "base";
  if (v === "holo" && va.normal) return va.reverse ? null : "foil";
  return "base";
}

/** `pricing` de TCGdex (o equivalente normalizado) → campos de CardResult. */
function applyPokemonPricing(card, pricing) {
  const cm = pricing?.cardmarket;
  const tp = pricing?.tcgplayer;
  card.consultado = new Date().toISOString();
  card.precio = null; card.precioFoil = null; card.tendencia = null; card.fuente = null; card.actualizado = null;
  card.variantPrices = {};
  card.variantTrends = {};

  if (cm && (cm.avg > 0 || cm.trend > 0)) {
    // Precio = media de ventas (avg); la tendencia compara la media de hoy (avg1) con las de 7 y 30 días
    card.precio = cm.avg > 0 ? cm.avg : cm.trend;
    card.precioFoil = cm["avg-holo"] > 0 ? cm["avg-holo"] : (cm["trend-holo"] > 0 ? cm["trend-holo"] : null);
    card.moneda = "eur";
    card.fuente = "Cardmarket";
    card.actualizado = cm.updated || null;
    const hoy = cm.avg1 > 0 ? cm.avg1 : cm.avg;
    card.tendencia = { d7: pctChange(hoy, cm.avg7), d30: pctChange(hoy, cm.avg30) };

    const hoyHolo = cm["avg1-holo"] > 0 ? cm["avg1-holo"] : (cm["avg-holo"] || cm["trend-holo"]);
    const trendReverse = { d7: pctChange(hoyHolo, cm["avg7-holo"]), d30: pctChange(hoyHolo, cm["avg30-holo"]) };

    const porAcabado = (base, foil) => Object.fromEntries(["normal", "holo", "reverse"].map(v => {
      const col = columnaPrecio(card, v);
      return [v, col === "base" ? base : col === "foil" ? foil : null];
    }));
    card.variantPrices = porAcabado(card.precio, card.precioFoil);
    card.variantTrends = porAcabado(card.tendencia, trendReverse);

    card.marketLow = cm.low > 0 ? cm.low : null;
    card.marketLowFoil = cm["low-holo"] > 0 ? cm["low-holo"] : null;
    card.marketHigh = null;   // Cardmarket no publica máximo: no se inventa
    card.marketMid = card.precio;
  } else if (tp) {
    const variants = ["normal", "holofoil", "reverse-holofoil", "1st-edition", "1st-edition-holofoil"]
      .map(k => ({ k, v: tp[k] })).filter(x => x.v && x.v.marketPrice > 0);
    if (variants.length) {
      card.precio = variants[0].v.marketPrice;
      card.precioFoil = tp.holofoil?.marketPrice > 0 ? tp.holofoil.marketPrice : null;
      card.moneda = "usd";
      card.fuente = "TCGplayer";
      card.actualizado = tp.updated || null;

      card.variantPrices = {
        normal: tp.normal?.marketPrice || null,
        holo: tp.holofoil?.marketPrice || null,
        reverse: tp["reverse-holofoil"]?.marketPrice || null,
        firstEdition: tp["1st-edition"]?.marketPrice || tp["1st-edition-holofoil"]?.marketPrice || null
      };

      const baseV = variants[0].v;
      card.marketLow = baseV.lowPrice || null;
      card.marketMid = baseV.midPrice || baseV.marketPrice || null;
      card.marketHigh = baseV.highPrice || null;
    }
  }

  if (!card.selectedVariant) {
    card.selectedVariant = (card.variants?.normal !== false && card.variantPrices.normal) ? "normal"
      : (card.variantPrices.holo ? "holo" : (card.variantPrices.reverse ? "reverse" : "normal"));
  }

  card.preciosCargados = true;
  return card;
}

/** Objeto `c` de Scryfall → campos de precio de CardResult. */
function applyScryfallPricing(card, c, bulkUpdatedAt) {
  const p = c.prices || {};
  const num = (...vs) => vs.map(parseFloat).find(v => v > 0) ?? null;
  const finishes = c.finishes || ["nonfoil"];
  const hayNormal = finishes.includes("nonfoil");
  const eurFoil = num(p.eur_foil, p.eur_etched), usdFoil = num(p.usd_foil, p.usd_etched);
  // Las cartas que solo existen en foil o etched no traen precio normal: su precio base es el del foil
  const eur = hayNormal ? num(p.eur) : eurFoil, usd = hayNormal ? num(p.usd) : usdFoil;
  card.consultado = new Date().toISOString();
  card.actualizado = bulkUpdatedAt || null;
  card.tendencia = null;
  card.variantPrices = {};
  card.variantTrends = {};

  if (eur > 0) {
    card.precio = eur; card.moneda = "eur"; card.fuente = "Cardmarket (vía Scryfall)";
    card.precioFoil = eurFoil;
  } else if (usd > 0) {
    card.precio = usd; card.moneda = "usd"; card.fuente = "TCGplayer (vía Scryfall)";
    card.precioFoil = usdFoil;
  } else {
    // Sin precio normal; puede que el foil sí lo tenga
    card.precio = null; card.precioFoil = eurFoil ?? usdFoil;
    card.moneda = eurFoil == null && usdFoil != null ? "usd" : "eur";
    card.fuente = eurFoil != null ? "Cardmarket (vía Scryfall)" : usdFoil != null ? "TCGplayer (vía Scryfall)" : null;
  }

  card.variantPrices = {
    normal: hayNormal ? card.precio : null,
    holo: card.precioFoil
  };

  card.marketLow = null;    // Scryfall no da mínimo ni máximo: no se inventan
  card.marketMid = card.precio;
  card.marketHigh = null;

  card.variants = {
    normal: hayNormal,
    holo: finishes.includes("foil") || finishes.includes("etched")
  };
  // Al refrescar una carta guardada se respeta el acabado que eligió el usuario
  if (!card.selectedVariant) card.selectedVariant = hayNormal ? "normal" : "holo";
  applyScryfallRules(card, c);

  card.preciosCargados = true;
  return card;
}

/** Datos de Scryfall que necesitan las reglas de mazo: legalidad, identidad de color, copias y comandante. */
function applyScryfallRules(card, c) {
  if (!c.legalities) return;
  const caras = c.card_faces || [];
  const texto = c.oracle_text ?? caras.map(f => f.oracle_text || "").join("\n");
  const tipo = c.type_line || "", frente = tipo.split("//")[0];
  card.legal = { standard: c.legalities.standard, commander: c.legalities.commander };
  card.colorIdentity = c.color_identity || [];
  const hasta = texto.match(/A deck can have up to (\w+) cards named/i);
  const NUM = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  if (/A deck can have any number of cards named/i.test(texto)) card.maxCopias = 999;
  else if (hasta && NUM[hasta[1].toLowerCase()]) card.maxCopias = NUM[hasta[1].toLowerCase()];
  else delete card.maxCopias;
  const conFuerza = (c.power ?? caras[0]?.power) != null;   // vehículos y naves legendarios con fuerza y resistencia
  card.comandante = (/Legendary/.test(frente) && (/Creature/.test(frente) || (/Vehicle|Spacecraft/.test(frente) && conFuerza)))
    || /isn't on the battlefield, it's a .*creature/i.test(texto) || /can be your commander/i.test(texto) || /Background/.test(frente);
  card.companero = /\bPartner\b|Choose a Background|Friends forever|Doctor's companion/i.test(texto) || /Background|Time Lord Doctor/.test(frente);
}

/** Devuelve el precio activo según la variante elegida o por defecto. */
function getCardActivePrice(card, variantKey) {
  if (!card) return null;
  const v = variantKey || card.selectedVariant || "normal";
  const valido = (p) => (p > 0 ? p : null);
  // Pokémon con precio de Cardmarket: se calcula aquí para que valga también con cartas guardadas antes de separar holo y reverse
  if (card.tipo === "pokemon" && card.moneda !== "usd" && card.variants) {
    const col = columnaPrecio(card, v);
    return col === "base" ? valido(card.precio) : col === "foil" ? valido(card.precioFoil) : null;
  }
  if (card.variantPrices?.[v] > 0) return card.variantPrices[v];
  // Si falta el precio de un acabado que existe, no se hace pasar por él el de otro
  if (card.variantPrices && card.variants?.[v]) return null;
  if (v === "holo" && card.precioFoil > 0) return card.precioFoil;
  if (v === "normal" && card.precio > 0) return card.precio;
  return card.precio != null ? card.precio : card.precioFoil;
}

/** Devuelve la tendencia { d7, d30 } según la variante (null si no se conoce la de ese acabado). */
function getCardActiveTrend(card, variantKey) {
  if (!card) return null;
  const v = variantKey || card.selectedVariant || "normal";
  const col = columnaPrecio(card, v);
  if (col === "base") return card.tendencia || null;
  if (col !== "foil") return null;
  return card.variantTrends?.[card.tipo === "magic" ? "holo" : "reverse"] || null;
}

/** Nombres en español para las variantes de acabado */
const VARIANT_NAMES = {
  normal: "Normal",
  holo: "Holo",
  reverse: "Reverse",
  firstEdition: "1ª edición"
};

function formatVariantName(key) {
  return VARIANT_NAMES[key] || (key ? key.charAt(0).toUpperCase() + key.slice(1) : "Normal");
}

/** Fecha de la última actualización diaria de precios de Scryfall (caché 6 h). */
async function scryfallPricesDate() {
  const hit = cacheGet("scryfall:bulk", TTL_PRICE);
  if (hit) return hit.data;
  try {
    const d = await fetchJSON("https://api.scryfall.com/bulk-data", { retries: 1, headers: { Accept: "application/json" } });
    const iso = d.data.find(b => b.type === "default_cards")?.updated_at || null;
    if (iso) cacheSet("scryfall:bulk", iso);
    return iso;
  } catch { return null; }
}

/* ───────────── Hidratación de precios (Pokémon / TCGdex) ───────────── */

/** Descarga la ficha de TCGdex y rellena el precio. `force` ignora la caché. */
async function hidratarPrecioPokemon(card, force = false) {
  if (card.preciosCargados && !force) return card;
  const key = `tcgdex2:${card.id}`;
  const hit = !force && cacheGet(key, TTL_PRICE);
  let ficha;   // { pricing, variants, legal }
  if (hit) ficha = hit.data;
  else {
    let d = null;
    if (typeof window !== "undefined" && window.tcgdexClient && typeof window.tcgdexClient.card?.get === "function") {
      try {
        const lang = card.lang && card.lang !== "all" ? (card.lang === "zh" ? "zh-cn" : card.lang) : "en";
        if (typeof window.tcgdexClient.setLang === "function") {
          window.tcgdexClient.setLang(lang);
        }
        d = await window.tcgdexClient.card.get(card.id);
      } catch {
        d = null;
      }
    }
    if (!d) {
      d = await fetchJSON(`https://api.tcgdex.net/v2/en/cards/${encodeURIComponent(card.id)}`, { retries: 1, okStatuses: [404] });
    }
    if (!d || !d.id) { const e = new Error("Carta no encontrada en TCGdex."); e.code = "http"; throw e; }
    ficha = { pricing: d.pricing || null, variants: d.variants || null, legal: d.legal || null, tipo: d.category ? tipoTcgdex(d) : null };
    cacheSet(key, ficha);
  }
  if (ficha.variants) card.variants = ficha.variants;
  if (ficha.legal) card.legal = ficha.legal;
  if (ficha.tipo) Object.assign(card, ficha.tipo);
  return applyPokemonPricing(card, ficha.pricing);
}

/** Ejecuta `worker` sobre `items` con concurrencia limitada. */
async function runPool(items, limit, worker) {
  let i = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const item = items[i++]; await worker(item); }
  });
  await Promise.all(runners);
}

/** Carga progresivamente los precios de una lista; llama a onUpdate(card) por cada carta. */
async function hidratarPrecios(cards, onUpdate) {
  const pending = cards.filter(c => c.tipo === "pokemon" && c.preciosCargados === false);
  await runPool(pending, 6, async (card) => {
    try { await hidratarPrecioPokemon(card); }
    catch { card.preciosCargados = true; card.errorPrecio = true; }
    if (onUpdate) onUpdate(card);
  });
}

/* ───────────── Refresco de precios de cartas guardadas ───────────── */

/**
 * Vuelve a consultar el precio de cartas ya guardadas (colección o mazo), modificándolas in situ.
 * Devuelve { ok, failed }.
 */
async function refreshCardPrices(cards, onProgress) {
  const result = { ok: 0, failed: 0 };
  const magic = cards.filter(c => c.tipo === "magic");
  const pokemon = cards.filter(c => c.tipo === "pokemon");
  let done = 0;
  const tick = () => { done++; if (onProgress) onProgress(done, magic.length + pokemon.length); };

  if (magic.length) {
    const bulk = await scryfallPricesDate();
    for (let i = 0; i < magic.length; i += 75) {
      const chunk = magic.slice(i, i + 75);
      try {
        const data = await fetchJSON("https://api.scryfall.com/cards/collection", {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ identifiers: chunk.map(c => ({ id: c.id })) })
        });
        const byId = new Map((data.data || []).map(c => [c.id, c]));
        chunk.forEach(card => {
          const fresh = byId.get(card.id);
          if (fresh) { applyScryfallPricing(card, fresh, bulk); recordPriceSnapshot(card); result.ok++; } else result.failed++;
          tick();
        });
      } catch { result.failed += chunk.length; chunk.forEach(tick); }
    }
  }

  await runPool(pokemon, 6, async (card) => {
    try { await hidratarPrecioPokemon(card, true); recordPriceSnapshot(card); result.ok++; }
    catch { result.failed++; }
    tick();
  });
  return result;
}

/* ───────────── Histórico: tendencia y snapshots locales (modo demo) ───────────── */

/**
 * Tendencia a partir de una serie diaria [{day:"YYYY-MM-DD", v:number}] ordenada.
 * d7/d30 comparan el último valor con el de hace 7/30 días (o el más próximo anterior); null si no hay tanto histórico.
 */
function trendFromHistory(points) {
  if (!points || points.length < 2) return null;
  const last = points[points.length - 1];
  const lastT = Date.parse(last.day);
  const at = (days) => {
    let best = null;
    for (const p of points) { if (Date.parse(p.day) <= lastT - days * 86400e3) best = p; else break; }
    return best;
  };
  const p7 = at(7), p30 = at(30);
  return { d7: p7 ? pctChange(last.v, p7.v) : null, d30: p30 ? pctChange(last.v, p30.v) : null };
}

const HIST_KEY = "snaptcg_history_v1";
const VALUE_HIST_KEY = "snaptcg_value_history_v1";
const todayUTC = () => new Date().toISOString().slice(0, 10);

function readJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}

/** Guarda el precio de hoy de una carta en el navegador (histórico del modo demo). */
function recordPriceSnapshot(card) {
  if (card.precio == null && card.precioFoil == null) return;
  try {
    const all = readJSON(HIST_KEY, {});
    const arr = all[card.id] || (all[card.id] = []);
    const last = arr[arr.length - 1];
    const hoy = [todayUTC(), card.precio, card.moneda, card.precioFoil ?? null];
    if (last && last[0] === todayUTC()) arr[arr.length - 1] = hoy; else arr.push(hoy);
    if (arr.length > 400) arr.splice(0, arr.length - 400);
    localStorage.setItem(HIST_KEY, JSON.stringify(all));
  } catch { /* almacenamiento no disponible */ }
}

function localCardHistory(card, days) {
  const since = new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);
  const col = columnaPrecio(card);   // cada acabado tiene su serie
  return (readJSON(HIST_KEY, {})[card.id] || [])
    .filter(([d, , m]) => d >= since && (m || "eur") === (card.moneda || "eur"))
    .map(([day, base, , foil]) => ({ day, v: col === "base" ? base : col === "foil" ? foil : null }))
    .filter(p => p.v != null);
}

/** Guarda el valor total de la colección de hoy (modo demo). */
function recordValueSnapshot(entries) {
  try {
    const v = sumValue(entries);
    const arr = readJSON(VALUE_HIST_KEY, []);
    const n = entries.reduce((s, e) => s + e.qty, 0);
    const row = [todayUTC(), +v.eur.toFixed(2), +v.usd.toFixed(2), n];
    if (arr.length && arr[arr.length - 1][0] === todayUTC()) arr[arr.length - 1] = row; else arr.push(row);
    if (entries.length === 0 && arr.length === 1) return;
    localStorage.setItem(VALUE_HIST_KEY, JSON.stringify(arr.slice(-800)));
  } catch { /* almacenamiento no disponible */ }
}

function localValueHistory(days) {
  const since = new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);
  return readJSON(VALUE_HIST_KEY, []).filter(r => r[0] >= since).map(([day, eur, usd, cards]) => ({ day, eur, usd, cards }));
}
