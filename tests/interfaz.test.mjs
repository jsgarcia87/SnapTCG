import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cargarApp } from "./cargar-app.mjs";

const leer = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("todas las clases de la ficha de carta tienen estilos", () => {
  const html = leer("index.html"), css = leer("css/style.css");
  const ficha = html.slice(html.indexOf('id="card-detail-modal"'), html.indexOf("<!-- Modal Export"));
  const clases = new Set([...ficha.matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].split(/\s+/)).concat("chip", "detail-variant"));
  const sinEstilo = [...clases].filter(c => !new RegExp(`\\.${c}(?![\\w-])`).test(css));
  // cajas que solo agrupan: heredan del contenedor
  assert.deepEqual(sinEstilo.filter(c => !["detail-price", "lang-section", "market-stat-box"].includes(c)), []);
});

test("Enter y Espacio abren una vez y no llegan al botón que recibe el foco", async () => {
  const r = await cargarApp().run(`
    const pulsar = (key, rol, tag = "DIV", extra = {}) => { const s = { clics: 0, frenada: false };
      pulsarConTeclado({ key, repeat: false, preventDefault() { s.frenada = true; }, target: { tagName: tag, id: "", getAttribute: () => rol, click() { s.clics++; } }, ...extra }); return s; };
    return [pulsar("Enter", "button"), pulsar(" ", "button"), pulsar("Enter", "button", "DIV", { repeat: true }), pulsar("Enter", null, "BUTTON"), pulsar("a", "button")]`);
  assert.deepEqual(r, [{ clics: 1, frenada: true }, { clics: 1, frenada: true }, { clics: 0, frenada: true }, { clics: 0, frenada: false }, { clics: 0, frenada: false }]);
});

test("los colores y los tamaños de letra salen de las variables", () => {
  const css = leer("css/style.css");
  const fuera = css.slice(css.indexOf("\n}", css.indexOf(":root {"))).replace(/\/\*[\s\S]*?\*\//g, "");
  const valores = [...fuera.matchAll(/[\w-]+\s*:\s*[^;{}]+(?=[;}])/g)].map(m => m[0]);
  assert.deepEqual(valores.filter(v => /#[0-9a-f]{3,8}\b|rgba?\(\s*\d/i.test(v)), []);
  // el logotipo es la única excepción
  assert.deepEqual(valores.filter(v => /^font-size/.test(v) && !/var\(--fs-|inherit/.test(v)), ["font-size: 24px"]);
});

test("los porcentajes y los plurales se escriben en español", async () => {
  const r = await cargarApp().run(`return [formatPct(11.84), formatPct(-3.2, { signo: true }), formatPct(0.04, { signo: true }), formatPct(12.5, { dec: 0 }),
    plural(1, "carta"), plural(3, "carta"), plural(0, "fila importada", "filas importadas")]`);
  assert.deepEqual(r, ["11,8\u00a0%", "−3,2\u00a0%", "0\u00a0%", "13\u00a0%", "1 carta", "3 cartas", "0 filas importadas"]);
  const js = fs.readdirSync(new URL("../js/", import.meta.url)).map(f => leer(`js/${f}`)).join("");
  assert.doesNotMatch(js, /(carta|copia|fila|edición)\((s|es)\)/);
});

test("la primera visita ofrece escanear y buscar, y espera a que cargue la colección", async () => {
  const r = await cargarApp().run(`coleccionLista = false; const antes = bienvenidaHtml(); coleccionLista = true; const lista = bienvenidaHtml();
    await renderHome(); return { antes, lista, inicio: document.getElementById("home-body").innerHTML }`);
  assert.match(r.antes, /Cargando/);
  assert.match(r.lista, /irAEscanear\(\)[\s\S]*Escanea tu primera carta[\s\S]*irABuscar\(\)[\s\S]*Buscar por nombre/);
});

test("las tarjetas de la colección no meten un botón dentro de otro y todo desplegable tiene nombre", async () => {
  const carta = { id: "a-1", nombre: "Pikachu", tipo: "pokemon", set: "Set", lang: "es", moneda: "eur", precio: 1, preciosCargados: true };
  const html = await cargarApp().run(`await collectionAdd(carta); renderCollection(); return document.getElementById("collection-body").innerHTML`, { carta });
  assert.match(html, /<article class="card-item[^"]*">/);
  // encogido al pulsar, el toque sobre la imagen no llegaría al botón
  assert.match(leer("css/style.css"), /\.card-open:active \{ transform: none; \}/);
  let abiertos = 0;
  for (const [etiqueta] of html.matchAll(/<\/?button\b/g)) { abiertos += etiqueta[1] === "/" ? -1 : 1; assert.ok(abiertos <= 1); }
  for (const [select] of (leer("index.html") + html).replace(/<label[\s\S]*?<\/label>/g, "").matchAll(/<select[^>]*>/g)) assert.match(select, /aria-label/);
});

test("cambiar de juego cambia los listados de Inicio, Colección, Mazos y escaneadas", async () => {
  const r = await cargarApp().run(`
    const c = (id, tipo) => ({ key: id, qty: 1, card: { id, nombre: id, tipo, set: "", moneda: "eur", precio: 5, tendencia: { d7: 20 } } });
    collection = [c("Pika", "pokemon"), c("Bolt", "magic")]; sesionCartas = collection.map(e => e.card);
    allDecks = collection.map((e, i) => ({ id: i, nombre: "Mazo " + e.key, juego: e.card.tipo, formato: "standard", cards: [e], total: 1 }));
    renderHome = () => {};
    const ver = () => { const textos = [recentCardsHtml(), alertsHtml(), activeDeckHtml(), document.getElementById("collection-body").innerHTML, sesionVisible().map(x => x.nombre).join()];
      return textos.map(t => (t.includes("Pika") ? "P" : "") + (t.includes("Bolt") ? "M" : "")).join(" "); };
    renderCollection(); const pokemon = ver();
    elegirJuego("magic"); const magic = ver();
    setCollectionFilter("game", "all"); const los2 = ver().split(" ")[3];
    elegirJuego("magic"); const vuelta = ver();
    collection = collection.slice(0, 1);
    return { pokemon, magic, los2, vuelta, sinMagic: recentCardsHtml().includes("Ver las de Pokémon") };`);
  assert.deepEqual(r, { pokemon: "P P P P P", magic: "M M M M M", los2: "PM", vuelta: "M M M M M", sinMagic: true });
});
