/**
 * home.js — Pantalla de Inicio estilo Figma (Kard Lume Dashboard)
 * Author: Sangar Studio
 * Version: 3.7.0
 * Depende de: cloud.js (collection, loadValueHistory, valueSeries), charts.js, prices.js, deckbuilder.js (allDecks)
 */

function irAEscanear() { switchTab("scanner"); iniciarEscaner(); }
function irABuscar() { detenerEscaner(); switchTab("scanner"); document.getElementById("search-input").focus(); }
function irANuevoMazo() { switchTab("deck"); newDeck(); showDeckTab("editor"); }
function abrirMazo(idx) { switchTab("deck"); loadDeck(idx); }

const HOME_RANGES = {
  all: { dias: 365, label: "Todos", corto: "desde el inicio", antes: "al empezar" },
  "30d": { dias: 30, label: "30 días", corto: "30 d", antes: "hace 30 días" },
  "7d": { dias: 7, label: "7 días", corto: "7 d", antes: "hace 7 días" }
};
let activeHomeRange = "all";
let homeValueRows = [];   // histórico ya cargado: cambiar de rango no lo vuelve a pedir

function setHomeRange(range) {
  activeHomeRange = range;
  document.querySelectorAll(".hw-range-pills .range-pill").forEach(b => {
    const act = b.dataset.range === range;
    b.classList.toggle("active", act);
    b.setAttribute("aria-pressed", act);
  });
  pintarRangoHome();
}

/** Puntos y variación del valor de la colección en un rango (pct null si aún no hay datos de esa fecha). */
function homeRangeData(rows, range) {
  const { all, pts } = valueSeries(rows, HOME_RANGES[range].dias);
  const t = trendFromHistory(all);
  const pct = range === "7d" ? t?.d7 : range === "30d" ? t?.d30 : all.length > 1 ? pctChange(all[all.length - 1].v, all[0].v) : null;
  return { pts, pct: pct ?? null };
}

/** Titular del Inicio: lo que ha cambiado el valor, sin adornos. */
function titularHome(pct, antes) {
  if (pct == null) return "Tu colección";
  return Math.abs(pct) < 0.05 ? `Tu colección vale lo mismo que ${antes}` : `Tu colección vale un ${formatPct(pct)} ${pct > 0 ? "más" : "menos"} que ${antes}`;
}

/** Pinta el titular, la variación y la gráfica del Inicio en el rango elegido. */
function pintarRangoHome() {
  const { corto, antes } = HOME_RANGES[activeHomeRange];
  const { pts, pct } = homeRangeData(homeValueRows, activeHomeRange);
  const titular = document.getElementById("home-title");
  if (titular) titular.textContent = titularHome(pct, antes);
  const trend = document.getElementById("home-hero-trend");
  if (trend) {
    trend.hidden = pct == null;
    trend.textContent = pct == null ? "" : `${formatPct(pct, { signo: true })} ${corto}`;
    trend.className = pct >= 0 ? "trend-tag-green" : "trend-tag-red";
  }
  const spark = document.getElementById("home-spark");
  if (spark) spark.innerHTML = pts.length >= 2 ? sparkline(pts, { label: `Evolución del valor, ${corto}` })
    : `<p class="mcl-footer-text">Aún no hay suficientes días guardados para la gráfica.</p>`;
}

function moversHtml() {
  const list = collection;
  const con = list.filter(e => Math.abs(getCardActiveTrend(e.card)?.d7 ?? 0) >= 1);

  if (con.length === 0) {
    return `
      <div class="hpc-empty-state">
        <p class="hpc-empty-title">Precios estables</p>
        <p class="hpc-empty-desc">Ninguna de tus cartas ha cambiado más de un 1 % en 7 días.</p>
      </div>`;
  }

  const sorted = [...con].sort((a, b) => {
    const tB = Math.abs(getCardActiveTrend(b.card)?.d7 ?? 0);   // lo que más se mueve: subidas y bajadas
    const tA = Math.abs(getCardActiveTrend(a.card)?.d7 ?? 0);
    return tB - tA;
  }).slice(0, 3);

  return sorted.map((e, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const precio = getCardActivePrice(e.card), pct = getCardActiveTrend(e.card)?.d7;
    const priceStr = formatMoney(precio, e.card.moneda) || "—";
    return `
      <div class="mover-row" role="button" tabindex="0" onclick="abrirCartaGuardada('${encKey(e.key)}')">
        <span class="mover-rank">${num}</span>
        <div class="mover-thumb-wrapper">
          <img src="${esc(e.card.imagenThumb || '')}" alt="${esc(e.card.nombre)}" loading="lazy">
        </div>
        <div class="mover-details">
          <span class="mover-card-name">${esc(e.card.nombre)}</span>
          <span class="mover-card-set">${esc(e.card.set || 'Edición')}</span>
        </div>
        <div class="mover-price-wrap">
          <span class="mover-price-val">${esc(priceStr)}</span>
          ${trendBadge(pct)}
        </div>
      </div>`;
  }).join("");
}

function recentCardsHtml() {
  const recent = [...collection].slice(-3).reverse();
  return recent.map(e => `
    <div class="recent-card-row" role="button" tabindex="0" onclick="abrirCartaGuardada('${encKey(e.key)}')">
      <img src="${esc(e.card.imagenThumb || '')}" alt="${esc(e.card.nombre)}" class="rc-thumb" loading="lazy">
      <div class="rc-info">
        <span class="rc-name">${esc(e.card.nombre)}</span>
        <span class="rc-set">${esc(e.card.set || '')} · Cantidad: ${e.qty}</span>
      </div>
      <div class="rc-price">
        <span class="rc-val">${esc(formatMoney(getCardActivePrice(e.card), e.card.moneda) || '—')}</span>
        ${trendBadge(getCardActiveTrend(e.card)?.d7) || ''}
      </div>
    </div>
  `).join("");
}

function activeDeckHtml() {
  const hasDeck = allDecks.length > 0;
  if (!hasDeck) {
    return `<div class="hpc-empty-state">
      <p class="hpc-empty-title">Aún no tienes mazos</p>
      <p class="hpc-empty-desc">Crea uno y verás aquí su valor y lo que le falta.</p>
      <button class="btn-primary-sm" onclick="irANuevoMazo()">Crear nuevo mazo</button></div>`;
  }
  const d = allDecks[0];
  const cards = d.cards || [];
  const img0 = cards[0]?.card.imagenThumb || "";
  const img1 = cards[1]?.card.imagenThumb || img0;
  const img2 = cards[2]?.card.imagenThumb || img0;

  const deckName = d.nombre;
  const rules = rulesOf(d.juego, d.formato), objetivo = rules.max || rules.min;
  const deckFormat = d.formato === "commander" ? "Commander" : "Estándar";
  const deckTotal = d.total;
  const deckVal = deckValueText(d);
  const completionPct = Math.min(100, Math.round((deckTotal / objetivo) * 100));

  return `
    <div class="active-deck-widget">
      <div class="fanned-cards-wrapper">
        <div class="fanned-card card-left"><img src="${esc(img0)}" alt="" loading="lazy"></div>
        <div class="fanned-card card-center"><img src="${esc(img1)}" alt="" loading="lazy"></div>
        <div class="fanned-card card-right"><img src="${esc(img2)}" alt="" loading="lazy"></div>
      </div>
      <div class="adw-content">
        <div class="adw-title-row">
          <h4 class="adw-name">${esc(deckName)}</h4>
          <span class="badge-pill-subtle">${esc(deckFormat)}</span>
        </div>
        <div class="adw-prog-track">
          <div class="adw-prog-fill" style="width: ${completionPct}%;"></div>
        </div>
        <div class="adw-metrics">
          <div class="adw-metric-col">
            <span class="adw-lbl">Total</span>
            <span class="adw-val">${deckTotal > objetivo && !rules.max ? deckTotal : `${deckTotal}/${objetivo}`}</span>
          </div>
          <div class="adw-metric-col">
            <span class="adw-lbl">Valor</span>
            <span class="adw-val">${esc(deckVal)}</span>
          </div>
        </div>
        <button class="adw-cta-btn" onclick="${hasDeck ? 'abrirMazo(0)' : 'irANuevoMazo()'}">
          ${hasDeck ? "Ver mazo completo" : "Crear nuevo mazo"}
        </button>
      </div>
    </div>`;
}

/** Aviso si los precios guardados están viejos (p. ej. el job diario ha dejado de funcionar). */
function staleBannerHtml() {
  const fechas = collection.map(e => priceDate(e.card)).filter(Boolean).map(f => new Date(f).getTime()).filter(t => !isNaN(t));
  if (!fechas.length) return "";
  const dias = Math.floor((Date.now() - Math.max(...fechas)) / 86400e3);
  if (dias < 2) return "";
  return `<div class="stale-banner" role="status"><strong>Precios de hace ${dias} días.</strong>
    ${cloudConfigured() ? "El trabajo diario de precios puede haber fallado: revisa la pestaña Actions del repositorio." : "Actualízalos en Colección › Opciones."}</div>`;
}

/** Primera visita: una sola tarjeta con los dos caminos para llegar a la primera carta. */
function bienvenidaHtml() {
  if (!coleccionLista) return `<div class="an-empty" role="status">Cargando tu colección…</div>`;
  const editable = canEditCollection();
  return `
    <section class="bienvenida">
      <h2>${editable ? "Tu colección empieza con una carta" : "Esta colección está vacía"}</h2>
      <p>${editable ? "Escanéala con la cámara o búscala por su nombre. Al guardarla verás cuánto vale y cómo cambia su precio." : "Mientras tanto, puedes mirar el precio de cualquier carta."}</p>
      <div class="bienvenida-acciones">
        <button class="btn-primary" onclick="irAEscanear()"><svg class="cta-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#ico-camara"/></svg> ${editable ? "Escanea tu primera carta" : "Escanear una carta"}</button>
        <button class="btn-secondary" onclick="irABuscar()">Buscar por nombre</button>
      </div>
    </section>`;
}

function mazoActivoHtml() {
  return `
      <div class="home-panel-card">
        <div class="hpc-header">
          <h3 class="hpc-title">Mazo activo</h3>
          <span class="badge-pill-subtle">${allDecks.length ? (allDecks[0].juego === "magic" ? "Magic" : "Pokémon") : "Estándar"}</span>
        </div>
        ${activeDeckHtml()}
      </div>`;
}

function alertasPanelHtml() {
  const n = evaluateAlerts().length;
  return `
      <div class="home-panel-card">
        <div class="hpc-header">
          <h3 class="hpc-title">Alertas ${n ? `<small>${n}</small>` : ""}</h3>
        </div>
        <div class="hpc-alerts-list">${alertsHtml()}</div>
      </div>`;
}

async function renderHome() {
  const root = document.getElementById("home-body");
  const tab = document.getElementById("tab-home");
  if (!root || !tab || !tab.classList.contains("active")) return;

  if (!collection.length) {
    // Los mazos y las cartas seguidas no dependen de la colección: si hay, se ven debajo
    const paneles = (allDecks.length ? mazoActivoHtml() : "") + (watchlist.length ? alertasPanelHtml() : "");
    root.innerHTML = bienvenidaHtml() + (paneles ? `<div class="home-middle-grid">${paneles}</div>` : "");
    return;
  }

  const total = collection.reduce((s, e) => s + e.qty, 0);
  const value = sumValue(collection);
  const pkmCount = collection.filter(e => e.card.tipo === "pokemon").reduce((s, e) => s + e.qty, 0);
  const mtgCount = collection.filter(e => e.card.tipo === "magic").reduce((s, e) => s + e.qty, 0);
  const holoCount = collection.filter(e => e.card.selectedVariant === "holo" || e.card.selectedVariant === "reverse").reduce((s, e) => s + e.qty, 0);

  const pkmPct = total ? Math.round((pkmCount / total) * 100) : 0;
  const mtgPct = total ? Math.round((mtgCount / total) * 100) : 0;

  const pnl = sumPnL(collection);
  const displayTotalValue = formatValue(value);
  const displayCardCount = total;
  const displayPkmCount = pkmCount;
  const displayMtgCount = mtgCount;
  const displayHoloCount = holoCount;
  const nota = [fxNote(value), value.missing ? `${value.missing} sin precio` : ""].filter(Boolean).join(" · ");

  root.innerHTML = `
    <!-- Cabecera de bienvenida estilo Figma -->
    <div class="home-welcome">
      <div class="hw-left">
        <span class="badge-pill-green">MI COLECCIÓN</span>
        <h2 class="hw-title" id="home-title">${titularHome(null)}</h2>
        <p class="hw-sub">Resumen de tu colección. Los precios se actualizan una vez al día.</p>
      </div>
      <div class="hw-range-pills" role="group" aria-label="Rango de tiempo">
        ${Object.entries(HOME_RANGES).map(([k, r]) => `<button class="range-pill ${k === activeHomeRange ? "active" : ""}" data-range="${k}"
          aria-pressed="${k === activeHomeRange}" onclick="setHomeRange('${k}')">${r.label}</button>`).join("")}
      </div>
    </div>

    ${staleBannerHtml()}

    <!-- Fila 1: 3 Tarjetas Métricas Superiores -->
    <div class="home-metrics-grid">
      <!-- Tarjeta 1: Dark Obsidian Hero Card -->
      <div class="metric-card dark-hero-card">
        <div class="mcd-header">
          <span class="mcd-label">VALOR TOTAL</span>
          <span class="trend-tag-green" id="home-hero-trend" hidden></span>
        </div>
        <div class="mcd-value" id="home-total-value">${displayTotalValue}</div>
        <div class="mcd-meta" id="home-meta-info">${plural(displayCardCount, "carta")} · ${plural(collection.length, "única")}${nota ? " · " + esc(nota) : ""}</div>
        <div class="mcl-spark" id="home-spark"></div>
        <button class="mcd-action-bar" onclick="irAEscanear()">
          <span>Escanear</span>
          <svg class="cta-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#ico-camara"/></svg>
        </button>
      </div>

      <!-- Tarjeta 2: Total Cartas con Barra Multi-Segmento -->
      <div class="metric-card light-metric-card">
        <div class="mcl-header">
          <span class="mcl-label">Total cartas</span>
          <span class="mcl-icon">${HEROICONS.bolt}</span>
        </div>
        <div class="mcl-value">${displayCardCount}</div>
        <div class="mcl-multi-progress">
          <div class="prog-seg seg-lime" style="width: ${pkmPct}%;"></div>
          <div class="prog-seg seg-purple" style="width: ${mtgPct}%;"></div>
        </div>
        <div class="mcl-legend">
          <span class="leg-item"><span class="dot dot-lime"></span>${displayPkmCount} Pokémon</span>
          <span class="leg-item"><span class="dot dot-purple"></span>${displayMtgCount} Magic</span>
        </div>
        ${displayHoloCount ? `<div class="mcl-footer-text">De ellas, ${displayHoloCount} holo o reverse</div>` : ""}
      </div>

      <!-- Tarjeta 3: Ganancia o pérdida -->
      <div class="metric-card light-metric-card">
        <div class="mcl-header">
          <span class="mcl-label">Ganancia / pérdida</span>
          ${pnl.conCoste > 0 && pnl.pct != null ? `<span class="${pnl.ganancia >= 0 ? "trend-tag-green" : "trend-tag-red"}" id="home-gain-trend">${formatPct(pnl.pct, { signo: true })}</span>` : ""}
        </div>
        <div class="mcl-value ${pnl.conCoste > 0 ? (pnl.ganancia >= 0 ? "pl-up" : "pl-down") : ""}" id="home-gain-value">${pnl.conCoste > 0 ? esc(formatPnL(pnl.ganancia, null)) : "—"}</div>
        <div class="mcl-footer-text">${pnl.conCoste > 0
          ? `Invertido ${esc(formatMoney(pnl.invertido, "eur"))} en ${plural(pnl.conCoste, "carta")}${pnl.sinCoste ? ` · ${pnl.sinCoste} sin precio de compra` : ""}`
          : "Añade el precio de compra en la ficha de cada carta para ver tu rendimiento."}</div>
      </div>
    </div>

    <!-- Fila 2: Alertas + Últimas cartas -->
    <div class="home-middle-grid">
${alertasPanelHtml()}

      <!-- Últimas Cartas Añadidas -->
      <div class="home-panel-card">
        <div class="hpc-header">
          <h3 class="hpc-title">Últimas cartas añadidas</h3>
          <button class="hpc-link-btn" onclick="switchTab('collection')">Ver todas</button>
        </div>
        <div class="recent-cards-list">
          ${recentCardsHtml()}
        </div>
      </div>
    </div>

    <!-- Fila 3: Lo que más se mueve + Mazo activo -->
    <div class="home-middle-grid">
      <!-- Columna Izquierda: Lo que más se mueve -->
      <div class="home-panel-card">
        <div class="hpc-header">
          <h3 class="hpc-title">Lo que más se mueve <small>7 días</small></h3>
          <button class="hpc-link-btn" onclick="switchTab('collection')">Ver todas</button>
        </div>
        <div class="hpc-movers-list">
          ${moversHtml()}
        </div>
      </div>

${mazoActivoHtml()}
    </div>

`;

  try {
    const rows = await loadValueHistory(365);
    if (!tab.classList.contains("active")) return;
    homeValueRows = rows;
    pintarRangoHome();
  } catch {}
}
