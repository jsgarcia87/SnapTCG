/**
 * app.js — Main application logic
 * Author: Sangar Studio
 * Version: 3.0.0
 * Improved feedback, accessibility support, and dynamic theming
 */

let juegoActual = "pokemon";
let ultimosResultados = [];
let sesionCartas = [];

// ─────────────────────────────────────────────
//  DYNAMIC THEMING
// ─────────────────────────────────────────────
/** El color de la app no cambia con el juego: así las ganancias y los botones se leen igual en los dos. */
function updateAppTheme() {
  document.body.className = `mode-${juegoActual} figma-theme`;
}

function setGame(juego) {
  const cambia = juego !== juegoActual;
  juegoActual = juego;
  updateAppTheme();
  try { localStorage.setItem("snaptcg_game", juego); } catch { /* opcional */ }

  const esMagic = juego === "magic";
  document.querySelectorAll(".game-toggle [data-game]").forEach(btn => {
    const activo = btn.dataset.game === juego;
    btn.classList.toggle("active-pokemon", activo && !esMagic);
    btn.classList.toggle("active-magic", activo && esMagic);
    btn.setAttribute("aria-pressed", activo);
  });

  document.getElementById("search-input").placeholder = esMagic
    ? "Ej: Black Lotus, Jace..."
    : "Ej: Pikachu, Charizard...";

  detenerEscaner();
  cancelarBusqueda();
  rawSearchResults = [];
  resetUI();

  if (!cambia) return;
  // Todos los listados son del juego elegido
  actualizarVistaHistorial();
  renderHome();
  if (collectionFilter.game === "elegido") renderCollection();
}

/** Selector de la cabecera, el único: cambia el juego de todos los listados y del editor de mazos. */
function elegirJuego(juego) {
  const todos = collectionFilter.game !== "elegido";
  collectionFilter.game = "elegido";
  if (juego === juegoActual) { if (todos) renderCollection(); return; }
  // Con una búsqueda a la vista, se repite en el otro juego
  const texto = document.getElementById("search-input").value.trim();
  const repetir = texto && !escanerAbierto() && document.getElementById("tab-scanner").classList.contains("active")
    && document.getElementById("placeholder").style.display === "none";
  setDeckGame(juego);
  if (repetir) ejecutarBusqueda();
}

// ─────────────────────────────────────────────
//  NAVIGATION
// ─────────────────────────────────────────────
const TAB_HASH = { home: "", scanner: "#buscar", deck: "#mazos", collection: "#coleccion" };
const HASH_TAB = { "#buscar": "scanner", "#mazos": "deck", "#coleccion": "collection", "#inicio": "home" };

function switchTab(tab) {
  ["home", "scanner", "deck", "collection"].forEach(t => {
    document.getElementById("tab-" + t).classList.toggle("active", t === tab);
    const btn = document.getElementById("main-tab-" + t);
    btn.classList.toggle("active", t === tab);
    if (t === tab) btn.setAttribute("aria-current", "page"); else btn.removeAttribute("aria-current");
  });
  if (tab !== "scanner") detenerEscaner();

  if (tab === "home") renderHome();
  if (tab === "deck") {
    abrirEditorDe(juegoActual);
    syncFormatSelector(); renderDeckStats(); renderDeckList(); renderDeckLibrary();
  }
  if (tab === "collection") renderCollection();

  try { history.replaceState(null, "", location.pathname + location.search + TAB_HASH[tab]); } catch { /* file:// */ }
  window.scrollTo({ top: 0 });
}

// ─────────────────────────────────────────────
//  UI HELPERS
// ─────────────────────────────────────────────
function resetUI() {
  document.getElementById("placeholder").style.display = "flex";
  document.getElementById("spinner-wrap").classList.remove("visible");
  document.getElementById("results-grid").innerHTML = "";
  if (!escanerAbierto()) mostrarEscaner(false);   // escaneo en serie: la cámara sigue a la vista
  document.getElementById("btn-back").style.display = "none";
  document.getElementById("error-box").style.display = "none";
  window._currentCard = null;
  ultimosResultados = [];
}

function mostrarCargando(texto = "Sincronizando...") {
  resetUI();
  document.getElementById("placeholder").style.display = "none";
  document.getElementById("spinner-text").textContent = texto;
  document.getElementById("spinner-wrap").classList.add("visible");
}

function mostrarError(err) {
  resetUI();
  document.getElementById("placeholder").style.display = "none";
  const e = typeof err === "string" ? { message: err } : err;
  const sinResultados = e.code === "notfound";
  const red = e.code === "network";
  document.getElementById("error-title").textContent = sinResultados ? "Sin resultados"
    : red ? (navigator.onLine === false ? "Sin conexión" : "No se pudo conectar") : "No se pudo completar la búsqueda";
  document.getElementById("error-text").textContent = (e.message || "Error de conexión.") +
    (red ? " Revisa tu conexión e inténtalo de nuevo." : sinResultados ? " Prueba con otro nombre o con el nombre en inglés." : "");
  document.getElementById("error-retry").style.display = sinResultados ? "none" : "";
  document.getElementById("error-box").style.display = "flex";
}

// ─────────────────────────────────────────────
//  FILTERS & SORTING (COLLECTR STYLE)
// ─────────────────────────────────────────────
let searchFilters = {
  lang: "all",      // "all" | "en" | "es" | "ja"
  finish: "all",    // "all" | "holo" | "normal" | "reverse"
  sort: "relevance" // "relevance" | "price-desc" | "price-asc" | "name-asc"
};
let rawSearchResults = [];
let cardCondition = "NM";

function setSearchFilter(type, val) {
  searchFilters[type] = val;

  // El idioma también puede llegar desde el escáner
  const select = document.querySelector(`#search-filter-bar [data-filter="${type}"]`);
  if (select) select.value = val;

  // Si cambia el idioma y hay un texto de búsqueda, relanzar búsqueda
  if (type === "lang") {
    if (typeof syncScannerLanguage === "function") {
      syncScannerLanguage(val);
    }
    if (typeof sincIdiomaTCGdexSDK === "function") {
      sincIdiomaTCGdexSDK(val);
    }
    const input = document.getElementById("search-input");
    if (input && input.value.trim()) {
      ejecutarBusqueda();
      return;
    }
  }

  // Filtrado y ordenación sobre los resultados cargados
  if (rawSearchResults.length) {
    const filtrados = filterAndSortCards(rawSearchResults);
    renderizarLista(filtrados);
  }
}

const ordenaPorPrecio = () => searchFilters.sort.startsWith("price");

function filterAndSortCards(cards) {
  let list = [...cards];

  // Filtro de idioma
  if (searchFilters.lang !== "all") {
    const langFiltered = list.filter(c => matchCardLang(c.lang, searchFilters.lang));
    // Si hay coincidencias con el idioma seleccionado, usar ese subconjunto.
    // Si no las hay (p. ej. fallback internacional de la API), conservar las cartas devueltas.
    if (langFiltered.length > 0) {
      list = langFiltered;
    }
  }

  // Filtro de acabado / estilo Holo
  if (searchFilters.finish !== "all") {
    list = list.filter(c => {
      if (searchFilters.finish === "holo") {
        return !!c.variants?.holo;
      }
      if (searchFilters.finish === "normal") {
        return c.variants?.normal !== false;
      }
      if (searchFilters.finish === "reverse") {
        return c.variants?.reverse;
      }
      return true;
    });
  }

  // Ordenación (en euros si hay cambio; las cartas sin precio, al final)
  if (ordenaPorPrecio()) {
    const signo = searchFilters.sort === "price-desc" ? -1 : 1;
    const valor = c => { const p = getCardActivePrice(c); return p == null ? null : toEur(p, c.moneda) ?? p; };
    list = list.map(c => ({ c, v: valor(c) }))
      .sort((a, b) => (a.v == null) - (b.v == null) || (a.v == null ? 0 : signo * (a.v - b.v))).map(x => x.c);
  } else if (searchFilters.sort === "name-asc") {
    list.sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  return list;
}

// ─────────────────────────────────────────────
//  RESULT RENDERING (COLLECTR COLLECTIBLE CARDS)
// ─────────────────────────────────────────────
function getCardCountInDeck(cardId) {
  if (typeof currentDeck === 'undefined') return 0;
  const entry = currentDeck.find(e => e.card.id === cardId);
  return entry ? entry.qty : 0;
}

function precioHtml(carta) {
  if (carta.preciosCargados === false && carta.tipo === "pokemon") return `<span class="price-loading">Cargando…</span>`;
  if (carta.errorPrecio) return `<span class="price-none">No disponible</span>`;
  const p = getCardActivePrice(carta);
  if (p == null) return `<span class="price-none">Sin precio</span>`;
  const t = getCardActiveTrend(carta);
  return `${formatMoney(p, carta.moneda)} ${trendBadge(t?.d7)}`;
}

/** Actualiza en pantalla el precio de una carta cuando termina de cargar. */
function actualizarPrecioEnLista(carta) {
  const el = document.querySelector(`[data-price-id="${CSS.escape(carta.id)}"]`);
  if (el) el.innerHTML = precioHtml(carta);
  if (window._currentCard && window._currentCard.id === carta.id) {
    pintarVariantesModal(carta);
    pintarPrecioModal(carta);
  }
}

/** `abrirUnica`: si la búsqueda da una sola carta, abre su ficha en vez de una lista de una. */
function renderizarLista(resultados, abrirUnica = false) {
  document.getElementById("spinner-wrap").classList.remove("visible");
  document.getElementById("placeholder").style.display = "none";
  document.getElementById("btn-back").style.display = "none";

  ultimosResultados = resultados;
  const grid = document.getElementById("results-grid");
  grid.innerHTML = "";

  if (abrirUnica && resultados.length === 1 && rawSearchResults.length === 1) { 
    seleccionarCarta(0); 
    return; 
  }

  if (resultados.length === 0) {
    grid.innerHTML = `<div class="an-empty" style="grid-column:1/-1;">No hay cartas que coincidan con los filtros seleccionados.</div>`;
    grid.style.display = "grid";
    return;
  }

  resultados.forEach((carta, index) => {
    const inDeckCount = getCardCountInDeck(carta.id);
    const isHolo = !!carta.variants?.holo && !carta.variants?.normal;   // solo si no existe en normal
    const isReverse = carta.variants?.reverse && !carta.variants?.holo;
    const langBadge = formatLanguageBadge(carta.lang);
    const langName = formatLanguageName(carta.lang);
    
    let finishBadge = "";
    if (isHolo) {
      finishBadge = `<span class="badge-finish holo" title="Holo">Holo</span>`;
    } else if (isReverse) {
      finishBadge = `<span class="badge-finish reverse" title="Reverse">Reverse</span>`;
    } else if (carta.variants?.firstEdition) {
      finishBadge = `<span class="badge-finish first-ed" title="1ª edición">1ª ed.</span>`;
    }

    const cardEl = document.createElement("article");
    cardEl.className = `card-item ${isHolo ? 'is-holo-card' : ''}`;
    cardEl.setAttribute("role", "button");
    cardEl.setAttribute("tabindex", "0");
    cardEl.innerHTML = `
      <div class="card-artwork-wrapper">
        ${inDeckCount > 0 ? `<div class="possession-badge">x${inDeckCount}</div>` : ''}
        <div class="card-badges-overlay">
          <span class="badge-lang" title="${esc(langName)}">${esc(langBadge)}</span>
          ${finishBadge}
        </div>
        <img src="${esc(carta.imagenThumb || carta.imagen)}" alt="${esc(carta.nombre)}" class="card-thumb" loading="lazy">
        ${isHolo ? '<div class="card-holo-sheen" aria-hidden="true"></div>' : ''}
      </div>
      <div class="card-info">
        <h3 class="card-name">${esc(carta.nombre)}</h3>
        <p class="card-meta">${esc(carta.set || "Desconocido")}${carta.localId ? ' · #' + esc(carta.localId) : ''}</p>
        <p class="card-price" data-price-id="${esc(carta.id)}">${precioHtml(carta)}</p>
      </div>
    `;
    
    cardEl.onclick = () => seleccionarCarta(index);
    grid.appendChild(cardEl);
  });

  grid.style.display = "grid";
}

// ─────────────────────────────────────────────
//  CARD SELECTION & MODAL (COLLECTR OVERHAUL)
// ─────────────────────────────────────────────
function pintarVariantesModal(carta) {
  const container = document.getElementById("variant-picker");
  if (!container) return;

  const variants = [];
  const vObj = carta.variants || { normal: true };

  if (vObj.normal !== false) {
    variants.push({ key: "normal", label: "Normal", isFoil: false });
  }
  if (vObj.holo || (!carta.variants && carta.precioFoil > 0)) {
    variants.push({ key: "holo", label: "Holo", isFoil: true });
  }
  if (vObj.reverse) {
    variants.push({ key: "reverse", label: "Reverse", isFoil: true });
  }
  if (vObj.firstEdition) {
    variants.push({ key: "firstEdition", label: "1ª edición", isFoil: false });
  }

  // Fallback si no tiene variantes detectadas
  if (variants.length === 0) {
    variants.push({ key: "normal", label: "Normal", isFoil: false });
  }

  if (!carta.selectedVariant || !variants.some(v => v.key === carta.selectedVariant)) {
    carta.selectedVariant = variants[0].key;
  }

  container.innerHTML = variants.map(v => {
    const price = getCardActivePrice(carta, v.key);
    const active = carta.selectedVariant === v.key;
    const priceTxt = price ? formatMoney(price, carta.moneda) : "—";
    return `
      <button type="button" class="variant-pill ${active ? 'active' : ''} ${v.isFoil ? 'foil-pill' : ''}"
              onclick="selectCardVariant('${v.key}')">
        <span class="v-label">${v.label}</span>
        <span class="v-price">${priceTxt}</span>
      </button>
    `;
  }).join("");

  updateDetailHoloState(carta);
}

function selectCardVariant(key) {
  const carta = window._currentCard;
  if (!carta) return;
  carta.selectedVariant = key;
  pintarVariantesModal(carta);
  pintarPrecioModal(carta);
  pintarPoseidaModal(carta);
}

function updateDetailHoloState(carta) {
  const isHolo = carta.selectedVariant === "holo" || carta.selectedVariant === "reverse";
  const glare = document.getElementById("detail-holo-glare");
  const badgeFinish = document.getElementById("detail-badge-finish");

  if (glare) glare.classList.toggle("active", isHolo);
  if (badgeFinish) {
    badgeFinish.className = `badge-finish ${isHolo ? 'holo' : 'normal'}`;
    badgeFinish.innerHTML = formatVariantName(carta.selectedVariant);
  }
}

function setCardCondition(cond) {
  cardCondition = cond;
  document.querySelectorAll("#condition-picker .condition-pill").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.condition === cond);
  });
  if (window._currentCard) {
    window._currentCard.condition = cond;
  }
}

function pintarIdiomaModal(carta) {
  const container = document.getElementById("lang-picker");
  if (!container) return;

  const currentLang = (carta.lang || "en").toLowerCase();

  const modalLangs = [
    { code: "en", label: "EN", title: "Inglés" },
    { code: "es", label: "ES", title: "Español" },
    { code: "ja", label: "JA", title: "Japonés" },
    { code: "zh-cn", label: "ZH-CN", title: "Chino Simplificado" },
    { code: "zh-tw", label: "ZH-TW", title: "Chino Tradicional" },
    { code: "ko", label: "KO", title: "Coreano" },
    { code: "fr", label: "FR", title: "Francés" },
    { code: "de", label: "DE", title: "Alemán" },
    { code: "it", label: "IT", title: "Italiano" },
    { code: "pt", label: "PT", title: "Portugués" },
  ];

  container.innerHTML = modalLangs.map(l => {
    const active = matchCardLang(currentLang, l.code);
    return `
      <button type="button" class="lang-pill ${active ? 'active' : ''}" 
              title="${l.title}"
              onclick="selectCardLanguage('${l.code}')">
        <span>${l.label}</span>
      </button>
    `;
  }).join("");
}

function selectCardLanguage(code) {
  const carta = window._currentCard;
  if (!carta) return;
  carta.lang = code;
  const langEl = document.getElementById("detail-badge-lang");
  if (langEl) {
    langEl.textContent = formatLanguageBadge(code);
    langEl.title = formatLanguageName(code);
  }
  pintarChipsModal(carta);
  pintarIdiomaModal(carta);
  pintarPoseidaModal(carta);
  if (typeof showDeckToast === "function") {
    showDeckToast(`Idioma: ${formatLanguageName(code)}`, "info");
  }
}

function pintarPrecioModal(carta) {
  const main = document.getElementById("price-main");
  const sec = document.getElementById("price-secondary");
  const meta = document.getElementById("price-trend");
  const lowEl = document.getElementById("ms-low");
  const midEl = document.getElementById("ms-mid");
  const highEl = document.getElementById("ms-high");

  const activePrice = getCardActivePrice(carta);
  main.textContent = carta.preciosCargados === false && carta.tipo === "pokemon" ? "…"
    : activePrice != null ? formatMoney(activePrice, carta.moneda) : "Sin precio";

  sec.textContent = (carta.set || "Edición desconocida") + (carta.localId ? ` · #${carta.localId}` : "");
  if (carta.selectedVariant && carta.selectedVariant !== "normal") {
    sec.innerHTML += ` · <span class="detail-variant">${formatVariantName(carta.selectedVariant)}</span>`;
  }

  // Estadísticas Mín / Media / Máx de mercado estilo Collectr
  const esFoil = columnaPrecio(carta) === "foil";   // mínimo, media y máximo del acabado elegido
  const low = esFoil ? carta.marketLowFoil : carta.marketLow;
  if (lowEl) lowEl.textContent = low ? formatMoney(low, carta.moneda) : "—";
  if (midEl) midEl.textContent = carta.marketMid && !esFoil ? formatMoney(carta.marketMid, carta.moneda) : (activePrice ? formatMoney(activePrice, carta.moneda) : "—");
  if (highEl) highEl.textContent = carta.marketHigh && !esFoil ? formatMoney(carta.marketHigh, carta.moneda) : "—";

  let html = "";
  if (carta.errorPrecio) {
    html = `<span class="price-none">No se pudo cargar el precio.</span> <button class="link-btn" onclick="reintentarPrecioModal()">Reintentar</button>`;
  } else if (carta.preciosCargados && activePrice == null) {
    html = `<span class="price-none">${carta.tipo === "pokemon" ? "Sin cotización para esta variante." : "Scryfall no tiene precio para esta variante."}</span>`;
  } else if (activePrice != null) {
    const t = getCardActiveTrend(carta);
    if (t && (t.d7 != null || t.d30 != null)) {
      html += `<div class="trend-row">${t.d7 != null ? `7 d ${trendBadge(t.d7) || "<span class='trend'>= estable</span>"}` : ""}
        ${t.d30 != null ? ` · 30 d ${trendBadge(t.d30) || "<span class='trend'>= estable</span>"}` : ""}
        <small>${carta.tipo === "magic" ? "frente a su precio guardado" : "media de hoy vs. media de ventas"}</small></div>`;
    }
    const fecha = timeAgo(priceDate(carta));
    html += `<small class="price-source">${esc(carta.fuente || "")}${fecha ? ` · actualizado ${fecha}` : ""}${carta.moneda === "usd" ? " · en dólares" : ""}</small>`;
  }
  if (activePrice != null) html += `<small class="price-source">Precio de referencia de mercado: el estado (NM, LP…) que indiques no lo modifica.</small>`;
  if (carta.enCache) html += `<small class="price-source">Resultados guardados (sin conexión)</small>`;
  meta.innerHTML = html;
  pintarEnlacesModal(carta);

  const box = document.getElementById("price-chart");
  if (activePrice != null && box.dataset.cardId !== claveHistorial(carta)) cargarHistorialModal(carta, 90);
  else if (activePrice == null && !(carta.preciosCargados === false)) { box.innerHTML = ""; box.dataset.cardId = ""; }
}

/** Enlaces de búsqueda de la carta en los mercados donde se compra y vende. */
function pintarEnlacesModal(carta) {
  const box = document.getElementById("price-links");
  if (!box) return;
  const q = encodeURIComponent(carta.printedName && carta.lang !== "en" ? carta.nombre : carta.nombre);
  const mtg = carta.tipo === "magic";
  const cm = `https://www.cardmarket.com/es/${mtg ? "Magic" : "Pokemon"}/Products/Search?searchString=${q}`;
  const tp = `https://www.tcgplayer.com/search/${mtg ? "magic" : "pokemon"}/product?q=${q}&view=grid`;
  box.innerHTML = `<a href="${cm}" target="_blank" rel="noopener noreferrer">Ver en Cardmarket</a> · <a href="${tp}" target="_blank" rel="noopener noreferrer">Ver en TCGplayer</a>`;
}

let modalHist = { id: null, pts: [] };

/** Cada acabado tiene su gráfica: normal y foil no comparten histórico. */
const claveHistorial = (carta) => `${carta.id}~${columnaPrecio(carta)}`;

async function cargarHistorialModal(carta, days = 90) {
  const box = document.getElementById("price-chart");
  const clave = claveHistorial(carta), vigente = () => window._currentCard === carta && claveHistorial(carta) === clave;
  box.dataset.cardId = clave;
  box.innerHTML = `<div class="an-muted">Cargando histórico…</div>`;
  let pts;
  try { pts = await loadCardHistory(carta, 365); }
  catch { if (vigente()) box.innerHTML = ""; return; }
  if (!vigente()) return;
  modalHist = { id: clave, pts };
  // Magic no trae tendencia de la API: se calcula con el histórico propio
  if (carta.tipo === "magic") {
    const t = trendFromHistory(pts);
    if (t && (t.d7 != null || t.d30 != null)) {
      const guardar = c => { if (columnaPrecio(carta) === "foil") c.variantTrends = { ...c.variantTrends, holo: t }; else c.tendencia = t; };
      guardar(carta);
      collection.forEach(e => { if (e.card.id === carta.id) guardar(e.card); });   // para «lo que más se mueve» y las alertas
      pintarPrecioModal(carta);
    }
  }
  pintarGraficoModal(carta, days);
}

function pintarGraficoModal(carta, days) {
  const box = document.getElementById("price-chart");
  const pts = modalHist.id === claveHistorial(carta) ? modalHist.pts : [];
  const visibles = pts.filter(p => p.day >= sinceDay(days));
  if (pts.length < 2 || visibles.length < 2) {
    box.innerHTML = `<div class="an-muted">${pts.length < 2
      ? "Aún no hay histórico de esta carta. Se registra cada día para las cartas de tu colección."
      : "No hay datos en este rango."}</div>${pts.length >= 2 ? rangePills(days, [30, 90, 365], "cambiarRangoModal") : ""}`;
    return;
  }
  rangoModal = days;
  box.innerHTML = `${rangePills(days, [30, 90, 365], "cambiarRangoModal")}${lineChart(visibles, { moneda: carta.moneda, label: "Evolución del precio", width: box.clientWidth })}`;
}

// Las gráficas se dibujan al ancho real: si cambia, se vuelven a dibujar
let rangoModal = 90, anchoVentana = window.innerWidth, esperaGraficas = null;
window.addEventListener("resize", () => {
  if (window.innerWidth === anchoVentana) return;   // en móvil, esconder la barra del navegador también avisa
  anchoVentana = window.innerWidth;
  clearTimeout(esperaGraficas);
  esperaGraficas = setTimeout(() => {
    paintValueChart();
    if (window._currentCard && document.querySelector("#price-chart .chart")) pintarGraficoModal(window._currentCard, rangoModal);
  }, 150);
});

function cambiarRangoModal(days) {
  if (window._currentCard) pintarGraficoModal(window._currentCard, days);
}

async function reintentarPrecioModal() {
  const carta = window._currentCard;
  if (!carta) return;
  carta.errorPrecio = false; carta.preciosCargados = false;
  pintarPrecioModal(carta);
  try { await hidratarPrecioPokemon(carta, true); } catch { carta.errorPrecio = true; carta.preciosCargados = true; }
  pintarPrecioModal(carta);
}

let focoPrevio = null;

/** Abre un diálogo: guarda el foco, lo lleva dentro y deja el resto de la página fuera del teclado. */
function abrirModal(id, idFoco) {
  const modal = document.getElementById(id);
  focoPrevio = document.activeElement;
  modal.classList.add("active");
  document.body.classList.add("modal-open");
  for (const el of modal.parentElement?.children || []) if (el !== modal) el.setAttribute("inert", "");
  document.getElementById(idFoco).focus();
}

function seleccionarCarta(index) {
  abrirDetalle(ultimosResultados[index], true);
}

/** Abre el detalle de una carta. `registrar`: añadirla al historial de la sesión (solo si viene de una búsqueda). */
function abrirDetalle(carta, registrar = false) {
  if (!carta) return;
  if (carta.tipo !== juegoActual) setGame(carta.tipo);   // las reglas de mazo dependen del juego
  window._currentCard = carta;

  document.getElementById("card-image").src = carta.imagen;
  document.getElementById("card-image").alt = `Carta ${carta.nombre}`;
  document.getElementById("price-card-name").textContent = carta.nombre;

  const langEl = document.getElementById("detail-badge-lang");
  if (langEl) {
    langEl.textContent = formatLanguageBadge(carta.lang);
    langEl.title = formatLanguageName(carta.lang);
  }

  setCardCondition(carta.condition || "NM");
  pintarChipsModal(carta);
  pintarIdiomaModal(carta);
  pintarVariantesModal(carta);
  pintarPrecioModal(carta);
  pintarPoseidaModal(carta);
  if (typeof pintarSeguimientoModal === "function") pintarSeguimientoModal(carta);
  if (typeof updateCollectionButton === "function") updateCollectionButton();

  if (carta.preciosCargados === false && carta.tipo === "pokemon") {
    hidratarPrecioPokemon(carta)
      .catch(() => { carta.errorPrecio = true; carta.preciosCargados = true; })
      .then(() => {
        if (window._currentCard === carta) {
          pintarVariantesModal(carta);
          pintarPrecioModal(carta);
        }
      });
  }

  document.querySelector("#card-detail-modal .modal-detail")?.scrollTo(0, 0);
  abrirModal("card-detail-modal", "btn-close-detail");
  if (registrar) añadirAHistorial(carta);
}

/** Ficha técnica en chips: rareza, código de edición y tipo. */
function pintarChipsModal(carta) {
  const chips = [];
  if (carta.lang) chips.push(formatLanguageName(carta.lang));
  if (carta.rarity) chips.push(carta.rarity);
  if (carta.setCode) chips.push(carta.setCode.toUpperCase());
  if (carta.tipo === "magic" && carta.typeLine) chips.push(carta.typeLine);
  if (carta.tipo === "pokemon") [clasePokemon(carta), ...subtiposPokemon(carta)].filter(Boolean).forEach(t => chips.push(TIPO_ES[t] || t));
  document.getElementById("card-chips").innerHTML = chips.map(c => `<span class="chip">${esc(c)}</span>`).join("");
}

/** «Tienes ×N en tu colección · ×M en el mazo»: contexto de posesión. */
function pintarPoseidaModal(carta) {
  const enColeccion = (typeof collection !== "undefined" ? collection : []).filter(e => e.card.id === carta.id).reduce((s, e) => s + e.qty, 0);
  const enMazo = typeof getCardCountInDeck === "function" ? getCardCountInDeck(carta.id) : 0;
  const partes = [];
  if (enColeccion) partes.push(`<strong>×${enColeccion}</strong> en tu colección`);
  if (enMazo) partes.push(`<strong>×${enMazo}</strong> en el mazo actual`);
  document.getElementById("card-owned").innerHTML = partes.length ? "Tienes " + partes.join(" · ") : "Aún no la tienes en tu colección";
  pintarCosteModal(carta);
}

/** Entrada de la colección que corresponde a la carta abierta (misma variante, estado e idioma). */
function entradaActual(carta) {
  if (!carta || typeof collection === "undefined" || typeof entryKey !== "function") return null;
  const k = entryKey(carta);
  return collection.find(e => e.key === k) || null;
}

/** Precio de compra y ganancia/pérdida de la carta abierta. */
function pintarCosteModal(carta) {
  const box = document.getElementById("detail-cost");
  if (!box) return;
  const editable = typeof canEditCollection === "function" && canEditCollection();
  box.style.display = editable ? "" : "none";
  const input = document.getElementById("cost-input");
  if (input && document.activeElement !== input) input.value = carta.coste != null && carta.coste !== "" ? carta.coste : "";
  const entrada = entradaActual(carta);
  const btn = document.getElementById("btn-save-cost");
  if (btn) btn.style.display = entrada ? "" : "none";
  pintarGananciaModal(carta, entrada);
}

function pintarGananciaModal(carta, entrada = entradaActual(carta)) {
  const el = document.getElementById("detail-pl");
  if (!el) return;
  const origen = entrada ? entrada.card : carta;
  const pl = pnlOf(origen, entrada ? entrada.qty : 1);
  if (!pl) { el.textContent = ""; el.className = "detail-pl"; return; }
  el.className = "detail-pl " + (pl.ganancia >= 0 ? "pl-up" : "pl-down");
  el.textContent = (entrada ? entrada.qty === 1 ? "Tu carta: " : `Tus ${entrada.qty} cartas: ` : "Por carta: ") + formatPnL(pl.ganancia, pl.pct);
}

function onCostInput(v) {
  const carta = window._currentCard;
  if (!carta) return;
  const n = v === "" ? NaN : parseFloat(v);
  if (n >= 0) carta.coste = n; else delete carta.coste;
  pintarGananciaModal(carta);
}

async function guardarCosteActual() {
  const carta = window._currentCard, entrada = entradaActual(carta);
  if (!carta || !entrada) return;
  const ok = await collectionSetCost(entrada.key, carta.coste != null ? carta.coste : null);
  if (ok) { pintarCosteModal(carta); showDeckToast("Precio de compra guardado", "success"); }
}

function closeModal() {
  if (!document.body.classList.contains("modal-open")) return;
  const ficha = document.getElementById("card-detail-modal"), habiaFicha = ficha.classList.contains("active");
  ficha.classList.remove("active");
  document.getElementById("modal-overlay").classList.remove("active");
  document.body.classList.remove("modal-open");
  document.querySelectorAll("[inert]").forEach(el => el.removeAttribute("inert"));
  if (focoPrevio && focoPrevio !== document.body && document.body.contains(focoPrevio)) focoPrevio.focus();
  else document.getElementById("app-content").focus({ preventScroll: true });   // la lista se repintó con la ficha abierta
  focoPrevio = null;
  if (habiaFicha) reanudarEscaneo();   // en el escaneo en serie, cerrar la ficha pasa a la siguiente carta
}

/** Enter y Espacio activan las tarjetas y filas que hacen de botón. */
function pulsarConTeclado(e) {
  if (e.key !== "Enter" && e.key !== " ") return;
  if (e.repeat && e.target.id === "btn-close-detail") return e.preventDefault();   // Enter mantenido: que no cierre lo que acaba de abrir
  if (e.target.tagName === "BUTTON" || e.target.getAttribute?.("role") !== "button") return;
  e.preventDefault();   // si no, la misma pulsación acabaría en el botón que recibe el foco
  if (!e.repeat) e.target.click();
}

document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); else pulsarConTeclado(e); });

// Aviso si un móvil carga la versión de escritorio ("Sitio para ordenador" activado en el navegador)
function avisarModoEscritorio() {
  try {
    const pequena = Math.min(screen.width, screen.height) <= 500;
    const tactil = matchMedia("(pointer: coarse)").matches;
    if (pequena && tactil && innerWidth >= 900 && !sessionStorage.getItem("snaptcg_hint_escritorio")) {
      document.getElementById("desktop-hint").hidden = false;
    }
  } catch { /* sin sessionStorage o matchMedia */ }
}

function cerrarAvisoEscritorio() {
  document.getElementById("desktop-hint").hidden = true;
  try { sessionStorage.setItem("snaptcg_hint_escritorio", "1"); } catch { /* opcional */ }
}

function volverALista() {
  document.getElementById("btn-back").style.display = "none";
  document.getElementById("results-grid").style.display = "grid";
  window._currentCard = null;
}

// ─────────────────────────────────────────────
//  SESSION HISTORY
// ─────────────────────────────────────────────
function añadirAHistorial(carta) {
  // Only add if not already the last one (avoid duplicates on re-clicks)
  if (sesionCartas.length > 0 && sesionCartas[sesionCartas.length - 1].id === carta.id) return false;
  
  sesionCartas.push(carta);
  actualizarVistaHistorial();
  return true;
}

/** Las cartas escaneadas del juego elegido. */
const sesionVisible = () => sesionCartas.filter(c => c.tipo === juegoActual);

function actualizarVistaHistorial() {
  const contenedor = document.getElementById("session-history-container");
  const lista = document.getElementById("history-list");
  const totalBadge = document.getElementById("total-value-badge");

  const cartas = sesionVisible();
  if (cartas.length === 0) { 
    contenedor.style.display = "none"; 
    return; 
  }
  
  contenedor.style.display = "block";
  lista.innerHTML = "";

  const recientes = [...cartas].reverse().slice(0, 10);
  recientes.forEach(c => {
    
    const item = document.createElement("div");
    item.className = "history-item";
    item.setAttribute("role", "button");
    item.setAttribute("tabindex", "0");
    item.onclick = () => abrirDetalle(c);
    item.innerHTML = `
      <img src="${esc(c.imagenThumb)}" alt="">
      <div class="hi-info">
        <p class="hi-name">${esc(c.nombre)}</p>
        <p class="hi-price">${c.preciosCargados === false ? "Cargando precio…" : formatMoney(getCardActivePrice(c), c.moneda) || "Sin precio"}</p>
      </div>
    `;
    lista.appendChild(item);
  });
  
  totalBadge.textContent = formatValue(sumValue(cartas.map(card => ({ card, qty: 1 }))));
}

function exportarLista() {
  const cartas = sesionVisible();
  if (cartas.length === 0) return;
  const txt = cartas.map(c => `${c.nombre} (${c.set}) — ${formatMoney(getCardActivePrice(c), c.moneda) || "sin precio"}`).join("\n");
  const ok = () => showDeckToast("Lista copiada al portapapeles", "success");
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(ok, () => showDeckToast("No se pudo copiar la lista", "warn"));
  else showDeckToast("Tu navegador no permite copiar", "warn");
}

// ─────────────────────────────────────────────
//  SEARCH EXECUTION
// ─────────────────────────────────────────────
let busquedaActual = 0;   // solo la última búsqueda puede pintar: una lenta no pisa a la siguiente
function cancelarBusqueda() { busquedaActual++; }

/**
 * Busca lo que haya en el buscador.
 * @param {object} [opts]
 * @param {boolean} [opts.escaneo] viene de la cámara: no la cierra, y si reconoce la carta la apunta sin abrir la ficha
 * @param {object} [opts.scanCtx] diseño y número leídos con la cámara, para elegir la edición
 * @returns {Promise<"reconocida"|"elegir"|"notfound"|"error"|null>} null si otra búsqueda la ha sustituido
 */
async function ejecutarBusqueda({ escaneo = false, scanCtx = null } = {}) {
  const nombre = document.getElementById("search-input").value.trim();
  if (!nombre) return null;
  if (!escaneo && escanerAbierto()) detenerEscaner();   // si escribe, ya no está escaneando

  const id = ++busquedaActual, vigente = () => id === busquedaActual;
  mostrarCargando(`Buscando "${nombre}"...`);
  try {
    let resultados = await buscarCartas(nombre, juegoActual, searchFilters.lang, { parecidas: escaneo });
    if (!vigente()) return null;
    // Escaneo con cámara: ordena por parecido de diseño y número de coleccionista
    let reconocida = false;
    if (scanCtx) {
      try {
        mostrarCargando("Comparando con la carta escaneada...");
        const r = await ordenarPorEscaneo(resultados, scanCtx);
        resultados = r.cards; reconocida = r.confident;
      } catch (e) { console.warn("No se pudo comparar el diseño:", e); }
      if (!vigente()) return null;
    }
    rawSearchResults = resultados;
    const alActualizar = (c) => {
      if (sesionCartas.includes(c)) actualizarVistaHistorial();
      if (vigente()) actualizarPrecioEnLista(c);
    };

    if (escaneo && reconocida) {
      resetUI();
      document.getElementById("placeholder").style.display = "none";
      if (añadirAHistorial(resultados[0])) showDeckToast(`Apuntada: ${resultados[0].nombre} · ${resultados[0].set}`, "success");
      // La apuntada y sus otras ediciones, por si no era esa. La cámara sigue leyendo
      const coincidencias = resultados.slice(0, 6);
      renderizarLista(coincidencias);
      hidratarPrecios(coincidencias, alActualizar);
      return "reconocida";
    }

    renderizarLista(filterAndSortCards(resultados), true);
    if (resultados[0]?.enCache) showDeckToast("Sin conexión: resultados guardados", "warn");
    if (searchFilters.lang !== "all" && resultados.length > 0 && resultados.every(c => !matchCardLang(c.lang, searchFilters.lang))) {
      showDeckToast(`Cartas en ${formatLanguageName(searchFilters.lang)} no encontradas, mostrando en ${formatLanguageName(resultados[0].lang)}`, "info");
    }
    const faltaban = resultados.some(c => c.preciosCargados === false);
    hidratarPrecios(resultados, alActualizar).then(() => {
      // En Pokémon los precios llegan después que las cartas: hasta tenerlos todos no se puede ordenar por precio
      if (faltaban && vigente() && resultados.length > 1 && ordenaPorPrecio()) renderizarLista(filterAndSortCards(resultados));
    });
    return "elegir";
  } catch (err) {
    if (!vigente()) return null;
    if (escaneo && err.code === "notfound") { resetUI(); document.getElementById("placeholder").style.display = "none"; return "notfound"; }
    mostrarError(err);
    return "error";
  }
}

// ─────────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  let juego = "pokemon";
  try { juego = localStorage.getItem("snaptcg_game") === "magic" ? "magic" : "pokemon"; } catch { /* opcional */ }
  setGame(juego);
  switchTab(HASH_TAB[location.hash] || "home");
  actualizarVistaHistorial();
  avisarModoEscritorio();
  initCloud();
});

// Atajo de teclado global ⌘K / Ctrl+K para búsqueda rápida
window.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    closeModal();
    if (escanerAbierto()) detenerEscaner();   // con la cámara abierta el buscador no se ve
    switchTab("scanner");
    const input = document.getElementById("search-input");
    if (input) {
      input.focus();
      input.select();
    }
  }
});
