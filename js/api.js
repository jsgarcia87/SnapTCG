/**
 * api.js — Capa de llamadas a APIs externas
 * Author: Sangar Studio
 * Version: 3.7.0
 * TCGdex (Pokémon, SDK oficial @tcgdex/sdk@2 + GraphQL/REST resiliente) | Scryfall API (Magic)
 */

const POKEMON_API_KEY = ""; // Opcional

const TCGDEX = "https://api.tcgdex.net/v2";
const TCGDEX_LIMIT = 60;
const NO_IMAGE = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="245" height="342" viewBox="0 0 245 342"><rect width="245" height="342" rx="14" fill="#1a1e2a"/>' +
  '<text x="122" y="176" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#6b7280">Sin imagen</text></svg>');

/* ───────────── Inicialización del SDK oficial TCGdex ───────────── */

/**
 * Instancia global del SDK oficial de TCGdex (@tcgdex/sdk@2).
 * Coexiste con la capa directa REST y GraphQL para máxima resiliencia y tipado.
 */
let tcgdexClient = null;
try {
  if (typeof TCGdex !== "undefined") {
    tcgdexClient = new TCGdex("es");
    if (typeof tcgdexClient.setCacheTTL === "function") {
      tcgdexClient.setCacheTTL(3600); // 1 hora de caché en memoria/almacenamiento
    }
  }
} catch (err) {
  console.warn("No se pudo instanciar TCGdex SDK, usando capa REST directa:", err);
}
if (typeof window !== "undefined") {
  window.tcgdexClient = tcgdexClient;
}

/**
 * Normaliza el código de idioma para el SDK de TCGdex.
 * Idiomas soportados por TCGdex SDK: en, fr, es, it, pt, de, nl, pl, ru, ja, ko, zh-cn, zh-tw.
 */
function normalizeTCGdexSDKLang(lang) {
  if (!lang || lang === "all") return "en";
  const l = lang.toLowerCase();
  if (l === "zh" || l === "zh-cn" || l === "zhs" || l === "zh-hans") return "zh-cn";
  if (l === "zh-tw" || l === "zht" || l === "zh-hant") return "zh-tw";
  if (l === "pt-br" || l === "pt-pt") return "pt";
  return l;
}

/**
 * Sincroniza el idioma activo en el SDK oficial de TCGdex.
 */
function sincIdiomaTCGdexSDK(lang) {
  if (!window.tcgdexClient || typeof window.tcgdexClient.setLang !== "function") return;
  try {
    window.tcgdexClient.setLang(normalizeTCGdexSDKLang(lang));
  } catch (err) {
    console.warn("Error al sincronizar idioma en TCGdex SDK:", err);
  }
}

const SUPPORTED_LANGUAGES = [
  { code: "all",   label: "Todos",  name: "Todos los idiomas" },
  { code: "en",    label: "EN",     name: "Inglés" },
  { code: "es",    label: "ES",     name: "Español" },
  { code: "ja",    label: "JA",     name: "Japonés" },
  { code: "zh",    label: "ZH",     name: "Chino (Simpl. y Trad.)" },
  { code: "zh-cn", label: "ZH-CN",  name: "Chino Simplificado" },
  { code: "zh-tw", label: "ZH-TW",  name: "Chino Tradicional" },
  { code: "ko",    label: "KO",     name: "Coreano" },
  { code: "fr",    label: "FR",     name: "Francés" },
  { code: "de",    label: "DE",     name: "Alemán" },
  { code: "it",    label: "IT",     name: "Italiano" },
  { code: "pt",    label: "PT",     name: "Portugués" }
];

function formatLanguageBadge(code) {
  if (!code) return "EN";
  const c = code.toLowerCase();
  if (c === "zh-cn" || c === "zhs" || c === "zh-hans") return "ZH-CN";
  if (c === "zh-tw" || c === "zht" || c === "zh-hant") return "ZH-TW";
  if (c === "zh") return "ZH";
  return c.toUpperCase();
}

function formatLanguageName(code) {
  if (!code) return "Inglés";
  const c = code.toLowerCase();
  switch (c) {
    case "en": return "Inglés";
    case "es": return "Español";
    case "ja": return "Japonés";
    case "zh": return "Chino";
    case "zh-cn":
    case "zhs":
    case "zh-hans": return "Chino Simplificado";
    case "zh-tw":
    case "zht":
    case "zh-hant": return "Chino Tradicional";
    case "ko": return "Coreano";
    case "fr": return "Francés";
    case "de": return "Alemán";
    case "it": return "Italiano";
    case "pt":
    case "pt-br":
    case "pt-pt": return "Portugués";
    case "ru": return "Ruso";
    default: return c.toUpperCase();
  }
}

function matchCardLang(cardLang, filterLang) {
  if (!filterLang || filterLang === "all") return true;
  const c = (cardLang || "en").toLowerCase();
  const f = filterLang.toLowerCase();
  if (f === "zh") {
    return c === "zh" || c.startsWith("zh-") || c === "zhs" || c === "zht";
  }
  if (f === "zh-cn" || f === "zhs") {
    return c === "zh-cn" || c === "zhs" || c === "zh-hans";
  }
  if (f === "zh-tw" || f === "zht") {
    return c === "zh-tw" || c === "zht" || c === "zh-hant";
  }
  return c === f;
}

/* TCGdex traduce el tipo de carta («Entrenador», «Dresseur», «Fase 1»…): dentro de la app se usa siempre el nombre en inglés */
const CLASES_POKEMON = [["Pokémon", /^pok/], ["Trainer", /^(trainer|entrenador|dresseur|allenatore|treinador)/], ["Energy", /^energ/]];
const SUBTIPOS_POKEMON = [
  ["Basic", /^(basic|basico|basis|base|de base|normal|baby|bebe)$/],
  ["Stage 1", /^(stage|fase|rang|niveau|livello|estagio) ?1$/],
  ["Stage 2", /^(stage|fase|rang|niveau|livello|estagio) ?2$/],
  ["Supporter", /^(supporter|partidario|unterstutzerkarte|aiuto|apoiador)$/],
  ["Item", /^(item|objeto|objet|itemkarte|strumento)$/],
  ["Stadium", /^(stadium|estadio|stadionkarte|stade|stadio)$/],
  ["Pokémon Tool", /^(tool|pokemon tool|herramienta|pokemon-ausrustung|outil|oggetto|ferramenta)$/]
];
const traducirTipo = (tabla, t) => (tabla.find(([, re]) => re.test(sinAcentos(t).trim())) || [t || ""])[0];
/** "Pokémon", "Trainer", "Energy" o "" si no se sabe. Vale también para cartas guardadas con el tipo traducido. */
const clasePokemon = (card) => traducirTipo(CLASES_POKEMON, card.supertype);
const subtiposPokemon = (card) => (card.subtypes || []).map(t => traducirTipo(SUBTIPOS_POKEMON, t));
/** Tipo y subtipos de una ficha de TCGdex en cualquier idioma. */
const tipoTcgdex = (c) => ({
  supertype: traducirTipo(CLASES_POKEMON, c.category),
  subtypes: [c.stage, c.trainerType, c.energyType].filter(Boolean).map(t => traducirTipo(SUBTIPOS_POKEMON, t))
});
/** Lo mismo, en español para enseñarlo. */
const TIPO_ES = { Trainer: "Entrenador", Energy: "Energía", Basic: "Básico", "Stage 1": "Fase 1", "Stage 2": "Fase 2", Supporter: "Partidario",
  Item: "Objeto", Stadium: "Estadio", "Pokémon Tool": "Herramienta", Special: "Especial" };

/** Carta de TCGdex (lista GraphQL, ficha REST o instancia de SDK) → CardResult sin precio. */
function tcgdexToCard(c, lang = "en") {
  const variants = c.variants || { normal: true };
  const selectedVariant = variants.normal ? "normal" : (variants.holo ? "holo" : (variants.reverse ? "reverse" : "normal"));

  const imgBase = typeof c.image === "function" ? c.image() : c.image;
  const imagenThumb = imgBase ? (imgBase.endsWith(".webp") || imgBase.endsWith(".png") ? imgBase : `${imgBase}/low.webp`) : NO_IMAGE;
  const imagen      = imgBase ? (imgBase.endsWith(".webp") || imgBase.endsWith(".png") ? imgBase : `${imgBase}/high.webp`) : NO_IMAGE;

  return {
    id:          c.id,
    localId:     c.localId ?? "",
    imagenThumb,
    imagen,
    nombre:      c.name,
    set:         c.set?.name ?? "Desconocido",
    setCode:     c.set?.id   ?? "",
    precio:      null,
    precioFoil:  null,
    moneda:      "eur",
    tipo:        "pokemon",
    lang:        lang,
    ...tipoTcgdex(c),
    rarity:      c.rarity ?? "",
    variants,
    selectedVariant,
    ...(c.legal ? { legal: { standard: c.legal.standard, expanded: c.legal.expanded } } : {}),
    preciosCargados: false
  };
}

/** Coincidencias exactas primero; el resto en el orden de la API. */
function ordenarPorRelevancia(cards, nombre, collectorNum = null) {
  const n = nombre.trim().toLowerCase();
  const rank = c => {
    let score = (c.nombre.toLowerCase() === n ? 0 : 2) + (c.imagen === NO_IMAGE ? 1 : 0);
    if (collectorNum && String(c.localId).toLowerCase() === String(collectorNum).toLowerCase()) {
      score -= 2;
    }
    return score;
  };
  return cards.map((c, i) => [rank(c), i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}

/** Extrae el número local de coleccionista si está presente en formato 025/165 o 25/102. */
function extraerNumeroColeccionista(nombre) {
  if (!nombre) return null;
  const m = nombre.match(/(?:^|\s)(\d{1,3})\s*\/\s*\d{2,3}(?:\s|$)/);
  if (m) {
    return m[1].replace(/^0+/, "") || m[1];
  }
  return null;
}

/** Elimina sufijos de mecánicas (VSTAR, ex, etc.), tokens de salud (HP, PS, PV, KP) y números para búsqueda por nombre base. */
function normalizarNombrePokemon(nombre) {
  if (!nombre) return "";
  return nombre
    .replace(/(?:^|\s)\d{1,3}\s*\/\s*\d{2,3}(?:\s|$)/g, " ")
    .replace(/\b(\d{2,4}\s*(HP|PS|PV|KP)|(HP|PS|PV|KP)\s*\d{2,4})\b/gi, " ")
    .replace(/\b(HP|PS|PV|KP)\b/gi, " ")
    .replace(/\s+(VSTAR|V-ASTRO|VMAX|V-MAX|V|ex|EX|GX|BREAK|Prime|LV\.X|Tag Team|TAG TEAM)\b/gi, "")
    .replace(/(VSTAR|V-ASTRO|VMAX|ex|EX|GX)\b/gi, "")
    .replace(/^\d{1,4}\s+/, " ")
    .replace(/\s+\d{1,4}$/, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Texto en minúsculas y sin acentos, para comparar nombres. */
const sinAcentos = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Lista breve de TCGdex filtrada por un campo (`name` o `localId`).
 * Va por REST y no por el SDK: `card.list()` solo acepta un objeto Query y, con un objeto normal, ignora el filtro
 * y devuelve el catálogo entero. El resultado se vuelve a comprobar aquí para no mostrar nunca cartas ajenas.
 */
async function tcgdexListar(campo, valor, lang) {
  const brief = await fetchJSON(`${TCGDEX}/${lang}/cards?${campo}=${encodeURIComponent(valor)}`, { okStatuses: [404] });
  if (!Array.isArray(brief)) return [];
  if (campo === "localId") {
    const n = (v) => String(v ?? "").replace(/^0+(?=.)/, "").toLowerCase();
    return brief.filter(b => n(b.localId) === n(valor));
  }
  return brief.filter(b => sinAcentos(b.name).includes(sinAcentos(valor)));
}

/** Fichas completas (con precio) de una lista breve. El idioma va en cada URL: varias búsquedas a la vez no se mezclan. */
async function tcgdexFichas(brief, lang) {
  const cards = [];
  let fallo = null;
  await runPool(brief, 6, async (b) => {
    try {
      const d = await fetchJSON(`${TCGDEX}/${lang}/cards/${encodeURIComponent(b.id)}`, { retries: 1 });
      const card = tcgdexToCard(d, lang);
      applyPokemonPricing(card, d.pricing);
      cards.push(card);
    } catch (e) { fallo = e; }   // se omite la carta que falle
  });
  if (!cards.length && fallo) throw fallo;   // había resultados y no se pudo cargar ninguno: no es «no encontrada»
  return cards;
}

/** Busca cartas Pokémon por número local de coleccionista (localId) en TCGdex. */
async function pokemonTCGdexLocalId(localId, lang = "en") {
  const l = normalizeTCGdexSDKLang(lang);
  return tcgdexFichas((await tcgdexListar("localId", localId, l)).slice(0, 30), l);
}

/** Inglés: lista completa en una sola llamada GraphQL (precios después, por ficha). */
async function pokemonTCGdexEn(nombre) {
  const query = `query($n:String){ cards(filters:{name:$n}, pagination:{page:1,itemsPerPage:100}){
    id localId name image category rarity stage trainerType energyType variants{ normal reverse holo firstEdition } set{ id name } } }`;
  const data = await fetchJSON(`${TCGDEX}/graphql`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { n: nombre } })
  });
  if (data.errors) { const e = new Error("TCGdex rechazó la consulta."); e.code = "http"; throw e; }
  return (data.data?.cards || []).map(c => tcgdexToCard(c, "en"));
}

/**
 * Otros idiomas (p. ej. español, japonés o chino): lista breve + fichas completas (incluyen precio).
 */
async function pokemonTCGdexLang(nombre, lang = "es") {
  const l = normalizeTCGdexSDKLang(lang);
  return tcgdexFichas((await tcgdexListar("name", nombre, l)).slice(0, 24), l);
}

/* ───────────── Métodos de conveniencia del SDK oficial TCGdex ───────────── */

/**
 * Obtiene los detalles completos de una carta mediante el SDK oficial de TCGdex (con fallback REST).
 * @param {string} cardId
 * @param {string} [lang="en"]
 * @returns {Promise<CardResult|null>}
 */
async function obtenerCartaTCGdexSDK(cardId, lang = "en") {
  const targetLang = normalizeTCGdexSDKLang(lang);
  let rawCard = null;

  if (typeof window !== "undefined" && window.tcgdexClient && typeof window.tcgdexClient.card?.get === "function") {
    try {
      if (typeof window.tcgdexClient.setLang === "function") {
        window.tcgdexClient.setLang(targetLang);
      }
      rawCard = await window.tcgdexClient.card.get(cardId);
    } catch (err) {
      console.warn("Fallo en tcgdexClient.card.get, usando fallback REST:", err.message);
    }
  }

  if (!rawCard) {
    try {
      rawCard = await fetchJSON(`${TCGDEX}/${targetLang}/cards/${encodeURIComponent(cardId)}`, { retries: 1, okStatuses: [404] });
    } catch {
      rawCard = null;
    }
  }

  if (!rawCard || !rawCard.id) return null;

  const card = tcgdexToCard(rawCard, targetLang);
  if (rawCard.pricing) {
    applyPokemonPricing(card, rawCard.pricing);
  }
  return card;
}

/**
 * Obtiene una carta aleatoria mediante el SDK oficial de TCGdex (endpoint /random/card).
 * @param {string} [lang="es"]
 * @returns {Promise<CardResult|null>}
 */
async function obtenerCartaAleatoriaSDK(lang = "es") {
  const targetLang = normalizeTCGdexSDKLang(lang);
  let rawCard = null;

  if (typeof window !== "undefined" && window.tcgdexClient && typeof window.tcgdexClient.random?.card === "function") {
    try {
      if (typeof window.tcgdexClient.setLang === "function") {
        window.tcgdexClient.setLang(targetLang);
      }
      rawCard = await window.tcgdexClient.random.card();
    } catch (err) {
      console.warn("Fallo en tcgdexClient.random.card, usando fallback REST:", err.message);
    }
  }

  if (!rawCard) {
    try {
      rawCard = await fetchJSON(`${TCGDEX}/${targetLang}/random/card`, { retries: 1 });
    } catch {
      rawCard = null;
    }
  }

  if (!rawCard || !rawCard.id) return null;

  const card = tcgdexToCard(rawCard, targetLang);
  if (rawCard.pricing) {
    applyPokemonPricing(card, rawCard.pricing);
  }
  return card;
}

/**
 * Obtiene la información completa de una colección o expansión (Set) usando el SDK oficial de TCGdex.
 * @param {string} setId
 * @param {string} [lang="es"]
 * @returns {Promise<Object|null>}
 */
async function obtenerSetTCGdexSDK(setId, lang = "es") {
  const targetLang = normalizeTCGdexSDKLang(lang);
  if (typeof window !== "undefined" && window.tcgdexClient && typeof window.tcgdexClient.set?.get === "function") {
    try {
      if (typeof window.tcgdexClient.setLang === "function") {
        window.tcgdexClient.setLang(targetLang);
      }
      return await window.tcgdexClient.set.get(setId);
    } catch (err) {
      console.warn("Fallo en tcgdexClient.set.get, usando fallback REST:", err.message);
    }
  }
  try {
    return await fetchJSON(`${TCGDEX}/${targetLang}/sets/${encodeURIComponent(setId)}`, { retries: 1, okStatuses: [404] });
  } catch {
    return null;
  }
}

/** Respaldo: Pokémon TCG API (pokemontcg.io), menos estable. */
async function pokemonLegacy(nombre) {
  const headers = POKEMON_API_KEY ? { "X-Api-Key": POKEMON_API_KEY } : {};
  const url = `https://api.pokemontcg.io/v2/cards?q=${encodeURIComponent(`name:"${nombre}"`)}&orderBy=-set.releaseDate`;
  const data = await fetchJSON(url, { headers, retries: 1, timeout: 12000 });
  return (data.data || []).map(c => {
    const cm = c.cardmarket?.prices;
    const card = {
      id: c.id, localId: c.number || "", imagenThumb: c.images.small, imagen: c.images.large, nombre: c.name,
      set: c.set?.name ?? "Desconocido", setCode: c.set?.id ?? "", moneda: "eur", tipo: "pokemon",
      lang: "en", supertype: c.supertype ?? "", subtypes: c.subtypes ?? [], rarity: c.rarity ?? "",
      ...(c.legalities ? { legal: { standard: c.legalities.standard === "Legal", expanded: c.legalities.expanded === "Legal" } } : {}),
      variants: { normal: !!c.tcgplayer?.prices?.normal || !c.tcgplayer?.prices?.holofoil,
        holo: !!c.tcgplayer?.prices?.holofoil, reverse: !!cm?.reverseHoloSell }
    };
    return applyPokemonPricing(card, {
      cardmarket: cm && { trend: cm.trendPrice, avg: cm.averageSellPrice, avg1: cm.avg1, avg7: cm.avg7, avg30: cm.avg30,
        "avg-holo": cm.reverseHoloSell, "trend-holo": cm.reverseHoloTrend, updated: c.cardmarket.updatedAt?.replace(/\//g, "-") },
      tcgplayer: c.tcgplayer && { updated: c.tcgplayer.updatedAt?.replace(/\//g, "-"), ...c.tcgplayer.prices }
    });
  });
}

/* ───────────── Nombres parecidos, para lecturas de la cámara con alguna letra mal ───────────── */

const PARECIDO_MIN = 0.7;        // parte del nombre que tiene que coincidir
const PARECIDO_MARGEN = 0.04;    // nombres casi empatados con el mejor: se ofrecen también
const listasNombres = {};        // idioma → promesa con [{ nombre, clave }]

/** Letras que la cámara confunde (I, l y 1; O y 0…), igualadas para comparar. */
const claveLectura = (s) => sinAcentos(s).replace(/[l1|!]/g, "i").replace(/0/g, "o").replace(/5/g, "s").replace(/8/g, "b").replace(/rn/g, "m").replace(/[\s'’.\-:]/g, "");

/** Los nombres de las cartas en un idioma (data/nombres, se cargan al primer uso). */
function listaNombres(lang) {
  return listasNombres[lang] ||= fetchJSON(new URL(`data/nombres/${lang}.json`, document.baseURI).href, { retries: 1 })
    .then(ns => ns.map(nombre => ({ nombre, clave: claveLectura(nombre) })))
    .catch(() => { delete listasNombres[lang]; return []; });
}

/** Errores mínimos para encontrar `nombre` dentro de `texto`: lo que sobre delante o detrás no cuenta. */
function erroresDentro(nombre, texto) {
  let previa = new Array(texto.length + 1).fill(0);
  for (let i = 1; i <= nombre.length; i++) {
    const fila = [i];
    for (let j = 1; j <= texto.length; j++)
      fila[j] = Math.min(previa[j] + 1, fila[j - 1] + 1, previa[j - 1] + (nombre[i - 1] === texto[j - 1] ? 0 : 1));
    previa = fila;
  }
  return Math.min(...previa);
}

/** Hasta tres nombres de carta parecidos a un texto leído con la cámara, el mejor primero. */
async function nombresParecidos(texto, lang = "all") {
  const leido = claveLectura(texto);
  const idiomas = /[\uAC00-\uD7AF]/.test(texto) ? ["ko"] : /[\u3040-\u30FF]/.test(texto) ? ["ja"]
    : /[\u4E00-\u9FFF\u3400-\u4DBF]/.test(texto) ? ["zh-cn", "zh-tw", "ja"] : ["es", "en"].includes(lang) ? [lang] : ["en", "es"];
  const cjk = hasCJK(texto), minimo = cjk ? 2 : 3;
  if (leido.length < minimo) return [];

  const vistos = new Set(), puntuados = [];
  for (const l of idiomas) for (const { nombre, clave } of await listaNombres(l)) {
    if (clave.length < minimo || vistos.has(nombre)) continue;
    vistos.add(nombre);
    const errores = erroresDentro(clave, leido), parecido = 1 - errores / clave.length;
    const cubierto = Math.min(1, (clave.length - errores) / leido.length);
    // Un nombre corto aparece por casualidad en cualquier texto: tiene que ser casi todo lo leído y sin errores
    if (parecido < PARECIDO_MIN || (!cjk && clave.length <= 4 && (errores || cubierto < 0.75))) continue;
    // Entre nombres igual de parecidos gana el que explica más texto: «Charizard ex» antes que «Charizard»
    puntuados.push({ nombre, lang: l, puntos: parecido * 0.6 + cubierto * 0.4 });
  }
  puntuados.sort((a, b) => b.puntos - a.puntos);
  return puntuados.filter(p => p.puntos >= puntuados[0].puntos - PARECIDO_MARGEN && p.puntos >= PARECIDO_MIN).slice(0, 3);
}

/**
 * Busca cartas Pokémon por nombre con soporte de filtro de idioma y tolerancia a fallos.
 * @param {string} nombre
 * @param {string} lang "all" | "en" | "es" | "ja" | "zh" | "zh-cn" | "zh-tw" | "ko" | "fr" | "de" | "it" | "pt"
 * @returns {Promise<CardResult[]>}
 */
async function buscarPokemon(nombre, lang = "all", { parecidas = false } = {}) {
  const cleanQuery = nombre.trim();
  const collectorNum = extraerNumeroColeccionista(cleanQuery);
  const baseName = normalizarNombrePokemon(cleanQuery);
  const l = (lang || "all").toLowerCase();

  // Los fallos de red no cortan la escalera de intentos, pero se recuerdan: «sin conexión» no es «no existe»
  let fallo = null;
  const intento = (p) => p.catch(e => { fallo = fallo || e; return []; });

  // Función interna para consultar un término en un idioma específico
  async function consultarTermino(termino, idioma) {
    if (!termino || termino.length < 2) return [];
    if (idioma === "en") {
      return await pokemonTCGdexEn(termino);
    }
    if (idioma === "zh") {
      const [cnCards, twCards] = await Promise.all([
        intento(pokemonTCGdexLang(termino, "zh-cn")),
        intento(pokemonTCGdexLang(termino, "zh-tw"))
      ]);
      const map = new Map();
      [...cnCards, ...twCards].forEach(c => map.set(c.id, c));
      return Array.from(map.values());
    }
    if (idioma === "zh-cn" || idioma === "zhs") {
      return await pokemonTCGdexLang(termino, "zh-cn");
    }
    if (idioma === "zh-tw" || idioma === "zht") {
      return await pokemonTCGdexLang(termino, "zh-tw");
    }
    if (["es", "ja", "ko", "fr", "de", "it", "pt"].includes(idioma)) {
      return await pokemonTCGdexLang(termino, idioma);
    }
    // Modo "all": detección inteligente por familia de caracteres
    if (/[\u4E00-\u9FFF\u3400-\u4DBF]/.test(termino)) {
      const [cnCards, twCards] = await Promise.all([
        intento(pokemonTCGdexLang(termino, "zh-cn")),
        intento(pokemonTCGdexLang(termino, "zh-tw"))
      ]);
      const map = new Map();
      [...cnCards, ...twCards].forEach(c => map.set(c.id, c));
      let results = Array.from(map.values());
      if (results.length === 0) {
        results = await intento(pokemonTCGdexLang(termino, "ja"));
      }
      return results;
    }
    if (/[\u3040-\u309F\u30A0-\u30FF]/.test(termino)) {
      return await intento(pokemonTCGdexLang(termino, "ja"));
    }
    if (/[\uAC00-\uD7AF]/.test(termino)) {
      return await intento(pokemonTCGdexLang(termino, "ko"));
    }
    // Alfabeto latino: primero en inglés, luego en español
    let res = await intento(pokemonTCGdexEn(termino));
    if (res.length === 0) {
      res = await intento(pokemonTCGdexLang(termino, "es"));
    }
    return res;
  }

  let cards = [];
  try {
    // 1. Búsqueda directa del término tal cual
    cards = await consultarTermino(cleanQuery, l);

    // 2. Si no hay resultados y el nombre tenía sufijos (p. ej. "Charizard VSTAR" -> "Charizard")
    if (cards.length === 0 && baseName && baseName.toLowerCase() !== cleanQuery.toLowerCase()) {
      cards = await consultarTermino(baseName, l);
    }

    // 3. Si se detectó número de coleccionista (p. ej. "025/165") y aún no hay cartas
    const isExplicitCollectorQuery = /^\d{1,4}\s*\/\s*\d{1,4}$/.test(cleanQuery);
    if (cards.length === 0 && collectorNum && (baseName.length >= 2 || isExplicitCollectorQuery)) {
      cards = await intento(pokemonTCGdexLocalId(collectorNum, l !== "all" ? l : "en"));
      if (cards.length === 0 && l !== "en") {
        cards = await intento(pokemonTCGdexLocalId(collectorNum, "en"));
      }
    }

    // Lectura con la cámara: si ningún nombre coincide del todo, se buscan los más parecidos
    if (parecidas && !cards.some(c => sinAcentos(c.nombre) === sinAcentos(cleanQuery))) {
      const listas = await Promise.all((await nombresParecidos(cleanQuery, l)).map(p => intento(consultarTermino(p.nombre, p.lang).then(r => r.filter(c => c.nombre === p.nombre)))));
      const vistas = new Set();
      cards = [...listas.flat(), ...cards].filter(c => { const k = `${c.id}~${c.lang}`; return !vistas.has(k) && vistas.add(k); });
      if (cards.length) return cards.slice(0, TCGDEX_LIMIT);
    }

    // 4. Fallback internacional a inglés si se buscaba en un idioma específico sin resultados
    if (cards.length === 0 && l !== "en" && l !== "all") {
      cards = await intento(consultarTermino(cleanQuery, "en"));
      if (cards.length === 0 && baseName && baseName.toLowerCase() !== cleanQuery.toLowerCase()) {
        cards = await intento(consultarTermino(baseName, "en"));
      }
    }
  } catch (err) {
    fallo = fallo || err;
    console.warn("TCGdex no disponible, usando respaldo:", err.message);
  }

  // 5. Respaldo final con pokemontcg.io si TCGdex no arrojó resultados
  if (cards.length === 0) {
    try {
      cards = await pokemonLegacy(cleanQuery).catch(() => []);
      if (cards.length === 0 && baseName && baseName.toLowerCase() !== cleanQuery.toLowerCase()) {
        cards = await pokemonLegacy(baseName).catch(() => []);
      }
    } catch { /* omite error de respaldo */ }
  }

  if (cards.length === 0 && fallo) throw fallo;
  if (cards.length === 0) {
    const e = new Error(l !== "all" 
      ? `No se encontró ninguna carta en ${formatLanguageName(l)}.` 
      : "No se encontró ninguna carta.");
    e.code = "notfound";
    throw e;
  }

  return ordenarPorRelevancia(cards, cleanQuery, collectorNum).slice(0, TCGDEX_LIMIT);
}

/** Obtiene la sintaxis Scryfall para filtrar por idioma. */
function getScryfallLangFilter(lang) {
  if (!lang || lang === "all") return "";
  const l = lang.toLowerCase();
  if (l === "zh") return " (lang:zhs or lang:zht)";
  if (l === "zh-cn" || l === "zhs") return " lang:zhs";
  if (l === "zh-tw" || l === "zht") return " lang:zht";
  return ` lang:${l}`;
}

/**
 * Busca cartas Magic por nombre (fuzzy + todas las ediciones, con soporte de idioma).
 * @param {string} nombre
 * @param {string} lang "all" | "en" | "es" | "ja" | "zh" | "zh-cn" | "zh-tw" | "ko" | "fr" | "de" | "it" | "pt"
 * @returns {Promise<CardResult[]>}
 */
async function buscarMagic(nombre, lang = "all") {
  const opts = { okStatuses: [404], headers: { Accept: "application/json" } };
  // Con 400 Scryfall avisa de una consulta que no entiende: cuenta como «sin resultados»
  const buscar = async (q) => {
    const d = await fetchJSON(`https://api.scryfall.com/cards/search?q=${encodeURIComponent(q)}`, { ...opts, okStatuses: [400, 404] });
    return d.object !== "error" && Array.isArray(d.data) ? d.data : [];
  };
  // Si no puede, intentar limpiando palabras de tipo o mecánicas
  const cleanMtg = nombre.replace(/\b(Creature|Instant|Sorcery|Enchantment|Artifact|Planeswalker|Land|Legendary|Tribal|Battle)\b/gi, '').trim();
  const term = (cleanMtg || nombre).replace(/"/g, "");

  /** Por el nombre impreso en otro idioma: Scryfall solo mira el inglés salvo que se pida `lang:`. */
  const porNombreImpreso = async (filtro) => {
    for (const q of [`!"${term}" ${filtro}`, `"${term}" ${filtro}`]) {
      const r = await buscar(q);
      if (r.length) return r.find(c => sinAcentos(c.printed_name) === sinAcentos(term)) || r[0];
    }
    return null;
  };

  // 1. Resolver el nombre oficial. Si se pide un idioma concreto, primero por el nombre impreso en ese idioma
  const error = { object: "error" };
  const otroIdioma = lang && lang !== "all" && lang !== "en";
  let fuzzyData = (otroIdioma && await porNombreImpreso(getScryfallLangFilter(lang).trim())) || error;
  for (const n of [nombre, cleanMtg]) {
    if (fuzzyData.object !== "error" || !n) break;
    fuzzyData = await fetchJSON(`https://api.scryfall.com/cards/named?fuzzy=${encodeURIComponent(n)}`, opts);
    if (cleanMtg === nombre) break;
  }
  if (fuzzyData.object === "error") fuzzyData = (await porNombreImpreso("lang:any")) || error;

  // Búsqueda general como último recurso antes de lanzar error
  if (fuzzyData.object === "error") fuzzyData = (await buscar(term))[0] || error;

  if (fuzzyData.object === "error") { const e = new Error("Carta no encontrada en Magic."); e.code = "notfound"; throw e; }

  // 2. Ediciones del nombre oficial (filtradas por idioma si se especifica)
  // Sin filtro, si se encontró por su nombre en otro idioma se muestran las de ese idioma y las inglesas
  const encontradaEn = fuzzyData.lang && fuzzyData.lang !== "en" ? fuzzyData.lang : null;
  const langFilter = getScryfallLangFilter(lang) || (encontradaEn ? ` (lang:${encontradaEn} or lang:en)` : "");
  let query = encodeURIComponent(`!"${fuzzyData.name}"${langFilter}`);
  let [data, bulk] = await Promise.all([
    fetchJSON(`https://api.scryfall.com/cards/search?q=${query}&unique=prints`, { okStatuses: [404], headers: { Accept: "application/json" } }),
    scryfallPricesDate()
  ]);

  // Si no hay impresiones en el idioma exacto, cargar todas las impresiones
  let fallbackSinIdioma = false;
  if (data.object === "error" && langFilter) {
    query = encodeURIComponent(`!"${fuzzyData.name}"`);
    data = await fetchJSON(`https://api.scryfall.com/cards/search?q=${query}&unique=prints`, { okStatuses: [404], headers: { Accept: "application/json" } });
    fallbackSinIdioma = true;
  }

  if (data.object === "error") throw new Error("No se pudieron cargar las versiones.");

  if (fallbackSinIdioma && typeof showDeckToast === "function") {
    showDeckToast(`No hay impresiones en ${formatLanguageName(lang)}, mostrando todas`, "warn");
  }

  const cards = data.data.map(c => scryfallToCard(c, bulk));
  // Las del idioma en que se leyó la carta, primero
  return encontradaEn ? [...cards.filter(c => c.lang !== "en"), ...cards.filter(c => c.lang === "en")] : cards;
}

/** Carta de Scryfall → CardResult con precio. */
function scryfallToCard(c, bulk) {
  const faces = c.card_faces?.[0]?.image_uris;
  const uris  = c.image_uris ?? faces ?? null;
  let cardLang = (c.lang || "en").toLowerCase();
  if (cardLang === "zhs") cardLang = "zh-cn";
  if (cardLang === "zht") cardLang = "zh-tw";

  const card = {
    id:          c.id,
    localId:     c.collector_number || "",
    imagenThumb: uris?.small  ?? NO_IMAGE,
    imagen:      uris?.large  ?? uris?.normal ?? NO_IMAGE,
    nombre:      c.name,
    printedName: c.printed_name || null,
    set:         c.set_name,
    setCode:     c.set,
    tipo:        "magic",
    lang:        cardLang,
    rarity:      c.rarity || "",
    manaCost:    c.mana_cost || c.card_faces?.[0]?.mana_cost || "",
    typeLine:    c.type_line ?? "",
    cmc:         c.cmc ?? null
  };
  return applyScryfallPricing(card, c, bulk);
}

/** Carga una carta concreta por su id (importación de CSV). Devuelve null si no existe. */
async function obtenerCartaPorId(juego, id, lang = "en") {
  if (juego === "magic") {
    const c = await fetchJSON(`https://api.scryfall.com/cards/${encodeURIComponent(id)}`, { okStatuses: [404], headers: { Accept: "application/json" } });
    if (!c || c.object === "error") return null;
    return scryfallToCard(c, await scryfallPricesDate());
  }
  return obtenerCartaTCGdexSDK(id, lang);
}

/**
 * Dispatcher: decide qué API usar según el juego activo y el idioma.
 * @param {string} nombre
 * @param {"pokemon"|"magic"} juego
 * @param {string} lang "all" | "en" | "es" | "ja"
 * @returns {Promise<CardResult[]>}
 */
async function buscarCartas(nombre, juego, lang = "all", { parecidas = false } = {}) {
  const key = `search:${juego}:${lang}:${nombre.trim().toLowerCase()}${parecidas ? ":parecidas" : ""}`;
  const fresh = cacheGet(key, TTL_SEARCH);
  if (fresh) return fresh.data;
  try {
    const cards = await (juego === "magic" ? buscarMagic(nombre, lang) : buscarPokemon(nombre, lang, { parecidas }));
    cacheSet(key, cards);   // en Pokémon los precios se completan después, por ficha (caché propia)
    return cards;
  } catch (err) {
    const stale = cacheGet(key);
    if (stale && err.code === "network") { stale.data.forEach(c => { c.enCache = true; }); return stale.data; }
    throw err;
  }
}
