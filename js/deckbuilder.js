/**
 * deckbuilder.js — Premium Deck Builder Logic
 * Author: Sangar Studio
 * Version: 2.0.0
 * Actualizado con reglas competitivas y análisis de composición
 */

const DECK_RULES = {
  pokemon: {
    standard: { min: 60, max: 60, maxCopies: 4, label: "Pokémon Estándar", icon: HEROICONS.bolt }
  },
  magic: {
    standard:  { min: 60, max: null, maxCopies: 4, label: "Magic Estándar", icon: HEROICONS.rectangleStack },
    commander: { min: 100, max: 100, maxCopies: 1, label: "Magic Commander", icon: HEROICONS.trophy }
  }
};

const BASIC_LANDS = ["Plains","Island","Swamp","Mountain","Forest","Wastes"];
const BASIC_ENERGIES = ["Grass","Fire","Water","Lightning","Psychic","Fighting","Darkness","Metal","Fairy"]
  .map(t => `${t} Energy`);

let currentDeck = [];
let allDecks = [];
let editingDeckId = null;     // id (no posición) del mazo abierto: borrar otro mazo no lo desplaza
let editingDeckBase = null;   // versión de la nube sobre la que se está editando (ver syncDecks en cloud.js)
let currentFormat = "standard";
let deckGame = null;          // juego del mazo abierto: lo fija su primera carta, no el selector de búsqueda
const GAME_NAMES = { pokemon: "Pokémon", magic: "Magic" };

function saveDecks() {
  localStorage.setItem("snaptcg_decks", JSON.stringify(allDecks));
}
function loadDecks() {
  try {
    const raw = localStorage.getItem("snaptcg_decks");
    allDecks = raw ? JSON.parse(raw) : [];
  } catch { allDecks = []; }
}

/** Id único para un mazo nuevo. */
function newDeckId() {
  let id = Date.now();
  while (allDecks.some(d => String(d.id) === String(id))) id++;
  return id;
}

function isUnlimited(card, juego) {
  const nombre = (card.nombre || "").replace(/^(Basic|Snow-Covered) /, "");
  if (juego === "magic") {
    return /\bBasic\b.*\bLand\b/.test(card.typeLine || "") || BASIC_LANDS.includes(nombre);
  }
  if (juego === "pokemon") {
    if (clasePokemon(card) === "Energy" && subtiposPokemon(card).includes("Basic")) return true;
    return BASIC_ENERGIES.includes(nombre); // Mazos guardados antes de añadir supertype
  }
  return false;
}

/** Juego del mazo abierto; con el mazo vacío, el que esté elegido en la app. */
function juegoDelMazo() {
  if (!currentDeck.length) return juegoActual;
  return deckGame || currentDeck[0].card.tipo || juegoActual;
}

function rulesOf(juego, formato) { return DECK_RULES[juego][formato] || DECK_RULES[juego].standard; }
function getRules() { return rulesOf(juegoDelMazo(), currentFormat); }

/** «42 / 60 cartas», o «72 cartas (mínimo 60)» si el formato no tiene máximo. */
function deckCountText(total, rules) {
  return rules.max || total < rules.min ? `${total} / ${rules.max || rules.min} cartas` : `${total} cartas (mínimo ${rules.min})`;
}

const nombreRegla = (card) => (card.nombre || "").trim().toLowerCase();
const LEGAL_CADUCA = 30 * 86400e3;   // las rotaciones cambian la legalidad: un dato más viejo no se da por bueno

/**
 * Comprueba un mazo contra las reglas de su formato.
 * @returns {{errores:string[], avisos:string[], sinDatos:number}} errores: incumple una regla; avisos: hay que mirarlo a mano;
 *          sinDatos: cartas cuya legalidad no se conoce
 */
function checkDeck(cards, juego, formato) {
  const rules = rulesOf(juego, formato);
  const errores = [], avisos = [];
  let sinDatos = 0;
  const total = cards.reduce((s, e) => s + e.qty, 0);
  if (total < rules.min) errores.push(`${rules.min - total === 1 ? "Falta" : "Faltan"} ${plural(rules.min - total, "carta")} para llegar a ${rules.min}.`);
  if (rules.max && total > rules.max) errores.push(`${total - rules.max === 1 ? "Sobra" : "Sobran"} ${plural(total - rules.max, "carta")}: el máximo es ${rules.max}.`);

  const ajenas = cards.filter(e => e.card.tipo && e.card.tipo !== juego);
  if (ajenas.length) errores.push(`Hay cartas de otro juego: ${ajenas.map(e => e.card.nombre).join(", ")}.`);
  const propias = cards.filter(e => !ajenas.includes(e));

  const copias = new Map();
  propias.filter(e => !isUnlimited(e.card, juego)).forEach(({ card, qty }) => {
    const c = copias.get(nombreRegla(card)) || { nombre: card.nombre, qty: 0, max: card.maxCopias ?? rules.maxCopies };
    c.qty += qty;
    copias.set(nombreRegla(card), c);
  });
  copias.forEach(c => { if (c.qty > c.max) errores.push(`${c.nombre}: ${c.qty} copias, el máximo es ${c.max}.`); });

  // Legalidad. En Magic es por carta; en Pokémon el dato es de esa edición y una reimpresión reciente la hace válida
  propias.forEach(({ card, qty }) => {
    if (juego === "pokemon" && isUnlimited(card, juego)) return;
    const estado = card.legal?.[formato];
    const reciente = card.consultado && Date.now() - new Date(card.consultado).getTime() < LEGAL_CADUCA;
    if (estado == null || !reciente) { sinDatos += qty; return; }
    if (juego === "pokemon") {
      if (estado === false) avisos.push(`${card.nombre} (${card.set || "edición desconocida"}): esta edición está fuera de Estándar. Solo vale si la carta se ha reimpreso en una edición actual.`);
    } else if (estado === "banned") errores.push(`${card.nombre} está prohibida en ${rules.label}.`);
    else if (estado === "not_legal") errores.push(`${card.nombre} no es legal en ${rules.label}.`);
    else if (estado === "restricted" && qty > 1) errores.push(`${card.nombre} está restringida a 1 copia.`);
  });

  // Un Pokémon guardado sin su fase podría ser el Básico que falta: solo se avisa si se conocen todas
  const pokemons = propias.filter(e => clasePokemon(e.card) === "Pokémon").map(e => subtiposPokemon(e.card));
  if (juego === "pokemon" && total >= rules.min && propias.every(e => e.card.supertype) && pokemons.every(s => s.length && !s.includes("Basic")))
    errores.push("No tiene ningún Pokémon Básico.");

  if (formato === "commander" && juego === "magic") {
    const jefes = propias.filter(e => e.commander).map(e => e.card);
    if (!jefes.length) errores.push("Elige tu comandante con el botón del trofeo.");
    jefes.filter(c => c.comandante === false).forEach(c => errores.push(`${c.nombre} no puede ser comandante.`));
    if (jefes.length === 1 && /Background/.test(jefes[0].typeLine || "")) errores.push(`${jefes[0].nombre} solo puede acompañar a otro comandante.`);
    if (jefes.length > 2 || (jefes.length === 2 && jefes.some(c => c.companero === false))) errores.push("Esos comandantes no pueden ir juntos.");
    if (jefes.length && jefes.every(c => c.colorIdentity)) {
      const identidad = new Set(jefes.flatMap(c => c.colorIdentity));
      const fuera = propias.filter(e => (e.card.colorIdentity || []).some(c => !identidad.has(c)));
      if (fuera.length) errores.push(`Fuera de la identidad de color del comandante: ${fuera.map(e => e.card.nombre).join(", ")}.`);
    }
  }
  return { errores, avisos, sinDatos };
}

/** Valor de un mazo guardado, calculado desde sus cartas (el campo `value` antiguo contaba 0 € si los precios eran en dólares). */
function deckValueText(deck) { return formatValue(sumValue(deck.cards || [])); }

function totalCards() { return currentDeck.reduce((s, e) => s + e.qty, 0); }

function updateFormat() {
  currentFormat = document.getElementById("deck-format-selector").value;
  renderDeckStats();
  renderDeckList();
}

function addCardToDeck(card, juego) {
  cerrarDeshacer();
  juego = card.tipo || (currentDeck.length ? juegoDelMazo() : juego);
  abrirEditorDe(juego);   // cada juego tiene su mazo: nunca se mezclan
  const rules = rulesOf(juego, currentFormat);
  const total = totalCards();
  
  if (rules.max && total >= rules.max) {
    showDeckToast(`Mazo lleno (${rules.max})`, "warn");
    return;
  }
  
  if (!isUnlimited(card, juego)) {
    // La regla de copias es por nombre: distintas impresiones de la misma carta cuentan juntas
    const copias = currentDeck.filter(e => nombreRegla(e.card) === nombreRegla(card)).reduce((n, e) => n + e.qty, 0);
    const maximo = card.maxCopias ?? rules.maxCopies;
    if (copias >= maximo) {
      showDeckToast(`Máximo ${plural(maximo, "copia")} en ${rules.label}`, "warn");
      return;
    }
  }

  const idx = currentDeck.findIndex(e => e.card.id === card.id);
  if (idx > -1) { currentDeck[idx].qty++; }
  else { currentDeck.push({ card: { ...card }, qty: 1 }); deckGame = juego; }   // copia: la ficha abierta puede seguir cambiando

  renderDeckList();
  renderDeckStats();
  showDeckToast(`${card.nombre} añadido`, "success");
}

function removeCardFromDeck(cardId, all = false) {
  const idx = currentDeck.findIndex(e => e.card.id === cardId);
  if (idx === -1) return;
  
  const ultima = all || currentDeck[idx].qty <= 1, entrada = currentDeck[idx];
  cerrarDeshacer();
  if (ultima) currentDeck.splice(idx, 1);
  else entrada.qty--;
  
  renderDeckList();
  renderDeckStats();
  if (ultima) showDeckToast(`${entrada.card.nombre} fuera del mazo`, "warn", () => {
    currentDeck.splice(idx, 0, entrada);
    deckGame = entrada.card.tipo;
    renderDeckList();
    renderDeckStats();
  });
}

/** Marca o desmarca una carta como comandante (dos solo si ambas admiten compañero). */
function toggleCommander(cardId) {
  const e = currentDeck.find(x => x.card.id === cardId);
  if (!e) return;
  cerrarDeshacer();
  if (e.commander) delete e.commander;
  else {
    const otros = currentDeck.filter(x => x.commander);
    if (!(otros.length === 1 && otros[0].card.companero && e.card.companero)) otros.forEach(x => delete x.commander);
    e.commander = true;
  }
  renderDeckList();
  renderDeckStats();
}

const editoresPorJuego = {};   // juego → función que recupera el mazo que quedó abierto en ese juego

/** Deja en el editor el mazo de un juego. El del otro, guardado o no, se aparta tal cual y vuelve al volver a su juego. */
function abrirEditorDe(juego) {
  const guardado = allDecks.find(d => d.id === editingDeckId);
  if (currentDeck.length ? juegoDelMazo() !== juego : guardado && guardado.juego !== juego) {
    cerrarDeshacer();
    if (currentDeck.length) editoresPorJuego[juegoDelMazo()] = fotoDelEditor();
    vaciarEditor();
  }
  if (!currentDeck.length && editoresPorJuego[juego]) { cerrarDeshacer(); editoresPorJuego[juego](false); }
  delete editoresPorJuego[juego];
}

/** Cambia de juego la app y el editor de mazos. */
function setDeckGame(juego) {
  cerrarDeshacer();
  setGame(juego);
  abrirEditorDe(juego);
  syncFormatSelector();
  renderDeckList();
  renderDeckStats();
  renderDeckLibrary();
}

/** Commander solo existe en Magic. */
function syncFormatSelector() {
  const sel = document.getElementById("deck-format-selector");
  const opt = sel.querySelector('option[value="commander"]');
  const magic = juegoDelMazo() === "magic";
  opt.disabled = !magic;
  opt.style.display = magic ? "block" : "none";
  if (!magic && currentFormat === "commander") { currentFormat = "standard"; sel.value = "standard"; }
  const estandar = sel.querySelector('option[value="standard"]');
  estandar.textContent = magic ? "Formato: Estándar (mínimo 60 cartas)" : "Formato: Estándar (60 cartas)";
}

function renderDeckStats() {
  const rules = getRules();
  const total = totalCards();
  const value = sumValue(currentDeck);

  document.getElementById("deck-stat-total").textContent = total;
  document.getElementById("deck-stat-uniq").textContent = currentDeck.length;
  document.getElementById("deck-stat-value").textContent = formatValue(value);

  const pct = Math.min(100, (total / (rules.max || rules.min)) * 100);
  const { errores, avisos, sinDatos } = checkDeck(currentDeck, juegoDelMazo(), currentFormat);
  const completo = total >= rules.min;
  const fill = document.getElementById("deck-progress-fill");
  fill.style.width = pct + "%";
  
  // Verde solo si cumple todas las reglas comprobadas; ámbar si queda algo por confirmar
  if (!completo) fill.style.background = "var(--accent-color)";
  else if (errores.length) fill.style.background = "var(--down-on-dark)";
  else if (avisos.length || sinDatos) fill.style.background = "var(--warn)";
  else fill.style.background = "var(--up-on-dark)";

  document.getElementById("deck-problems").innerHTML = !total ? "" : [
    ...errores.map(t => `<li class="dp-error">${esc(t)}</li>`),
    ...avisos.map(t => `<li class="dp-warn">${esc(t)}</li>`),
    sinDatos ? `<li class="dp-warn">No se sabe si ${sinDatos === 1 ? "1 carta es legal" : `${sinDatos} cartas son legales`}. <button type="button" class="link-btn" onclick="refreshDeckPrices()">Comprobar ahora</button></li>` : "",
    !errores.length && !avisos.length && !sinDatos ? `<li class="dp-ok">Cumple las reglas de ${esc(rules.label)}.</li>` : ""
  ].join("");

  document.getElementById("deck-progress-label").textContent = deckCountText(total, rules);
  document.getElementById("deck-format-badge").textContent = rules.label;
  
  renderDeckMetrics();
  if (typeof renderDeckAnalysis === "function") renderDeckAnalysis();
}

function renderDeckMetrics() {
  const metricsContainer = document.getElementById("deck-metrics");
  if (currentDeck.length === 0) {
    metricsContainer.style.display = "none";
    return;
  }
  
  metricsContainer.style.display = "grid";
  let html = "";
  
  if (juegoDelMazo() === "pokemon") {
    let pkm = 0, tra = 0, ene = 0;
    currentDeck.forEach(e => {
      const clase = clasePokemon(e.card);
      if (clase === "Pokémon") pkm += e.qty;
      else if (clase === "Trainer") tra += e.qty;
      else if (clase === "Energy") ene += e.qty;
    });
    html = `
      <div><strong>Pokémon</strong> ${pkm}</div>
      <div><strong>Entrenador</strong> ${tra}</div>
      <div><strong>Energía</strong> ${ene}</div>
    `;
  } else {
    let cre = 0, lan = 0, spe = 0;
    currentDeck.forEach(e => {
      const type = (e.card.typeLine || "").toLowerCase();
      if (type.includes("creature")) cre += e.qty;
      else if (type.includes("land")) lan += e.qty;
      else spe += e.qty;
    });
    html = `
      <div><strong>Criaturas</strong> ${cre}</div>
      <div><strong>Tierras</strong> ${lan}</div>
      <div><strong>Otras</strong> ${spe}</div>
    `;
  }
  metricsContainer.innerHTML = html;
}

function renderDeckList() {
  const container = document.getElementById("deck-card-list");
  container.innerHTML = "";

  if (currentDeck.length === 0) {
    container.innerHTML = `<div class="deck-list-empty">Tu mazo está vacío. Empieza añadiendo cartas.</div>`;
    return;
  }

  // Ordenar: Criaturas/Pokémon primero
  const conComandante = currentFormat === "commander" && juegoDelMazo() === "magic";
  const sorted = [...currentDeck].sort((a, b) => {
    if (conComandante && !!a.commander !== !!b.commander) return a.commander ? -1 : 1;
    const typeA = (a.card.supertype || a.card.typeLine || "");
    const typeB = (b.card.supertype || b.card.typeLine || "");
    return typeA.localeCompare(typeB);
  });

  sorted.forEach(entry => {
    const row = document.createElement("div");
    row.className = "deck-card-row";
    row.innerHTML = `
      <img src="${esc(entry.card.imagenThumb)}" alt="">
      <div class="dcr-info">
        <p class="dcr-name">${esc(entry.card.nombre)}</p>
        <p class="dcr-set">${conComandante && entry.commander ? "Comandante · " : ""}${esc(entry.card.set)}</p>
      </div>
      <div class="dcr-controls">
        ${conComandante && (entry.commander || entry.card.comandante !== false) ? `<button class="dcr-btn dcr-commander ${entry.commander ? "active" : ""}" onclick="toggleCommander('${esc(entry.card.id)}')"
          aria-pressed="${!!entry.commander}" aria-label="Comandante" title="Usar como comandante">${HEROICONS.trophy}</button>` : ""}
        <button class="dcr-btn remove" onclick="removeCardFromDeck('${esc(entry.card.id)}')" aria-label="Quitar una copia">−</button>
        <span class="dcr-qty">${entry.qty}</span>
        <button class="dcr-btn" onclick="addCardToDeck(currentDeck.find(e=>e.card.id==='${esc(entry.card.id)}').card, juegoDelMazo())" aria-label="Añadir una copia">+</button>
      </div>
    `;
    container.appendChild(row);
  });
}

function saveDeck() {
  const nombre = document.getElementById("deck-name-input").value.trim() || "Nuevo Mazo";
  if (currentDeck.length === 0) return;

  const idx = allDecks.findIndex(d => d.id === editingDeckId);
  const deck = {
    id: idx > -1 ? editingDeckId : newDeckId(),
    nombre, juego: juegoDelMazo(), formato: currentFormat, cards: currentDeck.map(e => ({ ...e })),
    total: totalCards(),
    value: (totalEur(sumValue(currentDeck)) ?? sumValue(currentDeck).eur).toFixed(2),
    date: new Date().toLocaleDateString(),
    updatedAt: Date.now(),
    syncedAt: idx > -1 ? editingDeckBase : null
  };

  if (idx > -1) { allDecks[idx] = deck; }
  else { allDecks.push(deck); editingDeckBase = null; }
  editingDeckId = deck.id;   // el siguiente «Guardar» actualiza este mazo en vez de duplicarlo

  saveDecks();
  if (typeof cloudSyncDecks === "function") cloudSyncDecks();
  showDeckToast("¡Mazo guardado!", "success");
  renderDeckLibrary();
}

function renderDeckLibrary() {
  const el = document.getElementById("deck-library-list");
  el.innerHTML = "";

  if (!allDecks.some(d => d.juego === juegoActual)) {
    el.innerHTML = `<div class="deck-list-empty">No tienes mazos de ${GAME_NAMES[juegoActual]} guardados.</div>`;
    return;
  }

  allDecks.forEach((deck, idx) => {
    if (deck.juego !== juegoActual) return;
    const item = document.createElement("div");
    item.className = "saved-deck-item";
    item.onclick = (e) => { if(e.target.tagName !== 'BUTTON') loadDeck(idx); };
    
    const rules = DECK_RULES[deck.juego][deck.formato] || DECK_RULES[deck.juego]["standard"];
    
    item.innerHTML = `
      <div class="sdi-icon">${rules.icon}</div>
      <div class="sdi-info">
        <p class="sdi-name">${esc(deck.nombre)}</p>
        <p class="sdi-meta">${plural(deck.total, "carta")} · ${esc(deckValueText(deck))} · ${rules.label}</p>
      </div>
      <div class="sdi-actions">
        <button class="sdi-btn danger" onclick="event.stopPropagation(); deleteDeck(${idx})" aria-label="Borrar mazo">${HEROICONS.trash}</button>
      </div>
    `;
    el.appendChild(item);
  });
}

function loadDeck(idx) {
  const deck = allDecks[idx];
  const deshacer = mazoSinGuardar() ? fotoDelEditor() : null;
  currentDeck = deck.cards.map(e => ({ ...e }));   // copia: editar no debe tocar el mazo guardado
  deckGame = deck.juego;
  editingDeckId = deck.id;
  editingDeckBase = deck.syncedAt ?? null;
  currentFormat = deck.formato || "standard";
  
  document.getElementById("deck-name-input").value = deck.nombre;
  document.getElementById("deck-format-selector").value = currentFormat;
  
  setGame(deck.juego);
  showDeckTab('editor');
  renderDeckList();
  renderDeckStats();
  if (deshacer) showDeckToast("Mazo cargado. El anterior tenía cambios sin guardar", "warn", deshacer);
  else showDeckToast("Mazo cargado", "success");
}

function deleteDeck(idx) {
  if (confirm("¿Borrar este mazo?")) {
    const removed = allDecks.splice(idx, 1)[0];
    if (removed.id === editingDeckId) { editingDeckId = null; editingDeckBase = null; }   // lo que haya en el editor pasa a ser un mazo nuevo
    saveDecks();
    if (typeof cloudDeleteDeck === "function") cloudDeleteDeck(removed);
    renderDeckLibrary();
  }
}

/** ¿Hay en el editor algo que no esté guardado? */
function mazoSinGuardar() {
  if (!currentDeck.length) return false;
  const guardado = allDecks.find(d => d.id === editingDeckId);
  const firma = cards => cards.map(e => `${e.card.id}×${e.qty}${e.commander ? "*" : ""}`).sort().join("|");
  return !guardado || guardado.nombre !== (document.getElementById("deck-name-input").value.trim() || "Nuevo Mazo")
    || guardado.formato !== currentFormat || firma(guardado.cards) !== firma(currentDeck);
}

/** Guarda el estado del editor y devuelve la función que lo recupera. */
function fotoDelEditor() {
  const f = { cards: currentDeck, game: deckGame, id: editingDeckId, base: editingDeckBase, formato: currentFormat,
    nombre: document.getElementById("deck-name-input").value, juego: juegoDelMazo(), guardado: allDecks.find(d => d.id === editingDeckId) };
  return (irAlEditor = true) => {
    currentDeck = f.cards; deckGame = f.game; editingDeckBase = f.base; currentFormat = f.formato;
    const ahora = allDecks.find(d => d.id === f.id);
    editingDeckId = ahora ? f.id : null;
    if (ahora && f.guardado && sameDeck(f.guardado, ahora)) editingDeckBase = ahora.syncedAt;   // se sincronizó entretanto, sin cambios
    document.getElementById("deck-name-input").value = f.nombre;
    document.getElementById("deck-format-selector").value = f.formato;
    if (juegoActual !== f.juego) setGame(f.juego);
    if (irAlEditor) showDeckTab("editor");
    renderDeckList();
    renderDeckStats();
  };
}

function vaciarEditor() {
  currentDeck = [];
  deckGame = null;
  editingDeckId = null;
  editingDeckBase = null;
  document.getElementById("deck-name-input").value = "";
}

function newDeck() {
  const deshacer = currentDeck.length ? fotoDelEditor() : null;
  vaciarEditor();
  renderDeckList();
  renderDeckStats();
  if (deshacer) showDeckToast("Mazo nuevo. El anterior se ha quitado del editor", "warn", deshacer);
}

function showDeckTab(tab) {
  const isEditor = tab === 'editor';
  const isAnalysis = tab === 'analysis';
  const isLibrary = tab === 'library';
  document.getElementById('deck-editor-section').style.display = isEditor ? 'flex' : 'none';
  document.getElementById('deck-analysis-section').style.display = isAnalysis ? 'block' : 'none';
  document.getElementById('deck-library-section').style.display = isLibrary ? 'block' : 'none';
  document.getElementById('deck-tab-editor').classList.toggle('active', isEditor);
  document.getElementById('deck-tab-analysis').classList.toggle('active', isAnalysis);
  document.getElementById('deck-tab-library').classList.toggle('active', isLibrary);
  
  syncFormatSelector();
  
  if (isLibrary) renderDeckLibrary();
  if (isAnalysis) renderDeckAnalysis();
}

/** Aviso breve. Con `deshacer` (función) lleva un botón y dura 7 s. */
function showDeckToast(msg, type, deshacer) {
  cerrarDeshacer();
  const toast = document.createElement("div");
  toast.setAttribute("role", "status");
  toast.className = "app-toast";
  toast.style.background = type === "success" ? "var(--up-on-dark)" : "var(--warn)";
  toast.textContent = msg;
  if (deshacer) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toast-undo";
    btn.textContent = "Deshacer";
    btn.onclick = () => { cerrarDeshacer(); deshacer(); };
    toast.appendChild(btn);
    toastDeshacer = toast;
  }
  document.body.appendChild(toast);
  
  setTimeout(() => {
    if (toastDeshacer === toast) toastDeshacer = null;
    toast.style.animation = "toastOut 0.3s forwards";
    setTimeout(() => toast.remove(), 300);
  }, deshacer ? 7000 : type === "warn" ? 4000 : 2000);
}

let toastDeshacer = null;
/** Retira el «Deshacer» pendiente: tras otro cambio, volver atrás borraría ese cambio. */
function cerrarDeshacer() {
  if (toastDeshacer) toastDeshacer.remove();
  toastDeshacer = null;
}

const style = document.createElement('style');
style.textContent = `
  @keyframes toastIn { from { opacity: 0; transform: translate(-50%, -20px); } to { opacity: 1; transform: translate(-50%, 0); } }
  @keyframes toastOut { from { opacity: 1; transform: translate(-50%, 0); } to { opacity: 0; transform: translate(-50%, -20px); } }
`;
document.head.appendChild(style);

function addCurrentCardToDeck() {
  if (window._currentCard) {
    addCardToDeck(window._currentCard, window._currentCard.tipo || juegoActual);
    pintarPoseidaModal(window._currentCard);
  }
}

function exportCurrentDeck() {
  if (currentDeck.length === 0) return;
  let txt = `DECK: ${document.getElementById("deck-name-input").value || "Nuevo Mazo"}\n`;
  txt += `FORMAT: ${getRules().label}\n\n`;
  const jefes = currentFormat === "commander" ? currentDeck.filter(e => e.commander) : [];
  if (jefes.length) txt += `COMMANDER\n${jefes.map(e => `${e.qty} ${e.card.nombre}\n`).join("")}\nDECK\n`;
  currentDeck.filter(e => !jefes.includes(e)).forEach(e => txt += `${e.qty} ${e.card.nombre}\n`);
  document.getElementById("modal-export-content").value = txt;
  abrirModal("modal-overlay", "modal-export-content");
}

function copyExport() {
  const area = document.getElementById("modal-export-content");
  area.select();
  document.execCommand("copy");
  showDeckToast("¡Copiado!", "success");
}

loadDecks();   // la biblioteca se pinta al abrirla: aquí aún no se ha cargado stats.js (esc)
