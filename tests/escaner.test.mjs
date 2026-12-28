import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cargarApp } from "./cargar-app.mjs";

/** App con una cámara simulada cuyo permiso se concede cuando se llama a `abrir()`. */
function conCamara(responder) {
  const app = cargarApp(responder);
  const pistas = [];
  let abrir;
  const permiso = new Promise(r => { abrir = r; });
  const pista = () => { const p = { activa: true, stop() { p.activa = false; }, getCapabilities: () => ({}), applyConstraints: async () => {} }; pistas.push(p); return p; };
  app.ctx.navigator.mediaDevices = { getUserMedia: async () => { await permiso; const p = pista(); return { getTracks: () => [p], getVideoTracks: () => [p] }; } };
  app.ctx.document.getElementById("live-video").play = async () => {};
  for (const id of ["results-grid", "scanner-wrap"]) app.ctx.document.getElementById(id).scrollIntoView = () => {};
  app.ctx.setInterval = () => 1; app.ctx.clearInterval = () => {};
  app.ctx.screen = {};
  const worker = { setParameters: async () => {}, terminate: async () => {} };
  app.ctx.Tesseract = { createWorker: async () => worker };
  return { app, pistas, abrir, activas: () => pistas.filter(p => p.activa).length };
}

test("cambiar de pestaña mientras arranca apaga la cámara", async () => {
  const { app, pistas, abrir, activas } = conCamara();
  const listo = app.run("await iniciarEscaner()");
  await app.run(`switchTab("collection")`);
  abrir(); await listo;
  assert.equal(pistas.length, 1);
  assert.equal(activas(), 0);
  assert.equal(await app.run("return escanerAbierto()"), false);
});

test("abrir dos veces seguidas deja una sola cámara encendida", async () => {
  const { app, abrir, activas } = conCamara();
  const a = app.run("await iniciarEscaner()"), b = app.run("await iniciarEscaner()");
  abrir(); await Promise.all([a, b]);
  assert.equal(activas(), 1);
});

const carta = (id) => ({ object: "card", id, name: "Bear " + id, lang: "en", set: "tst", set_name: "T", collector_number: id, finishes: ["nonfoil"], prices: { eur: "1" }, type_line: "Creature" });
const scryfall = u => u.host !== "api.scryfall.com" ? undefined
  : u.pathname === "/cards/named" ? (u.searchParams.get("fuzzy") === "nada" ? { object: "error" } : carta("1"))
  : u.pathname === "/cards/search" && !/nada/.test(u.search) ? { data: [carta("1"), carta("2")] } : undefined;

test("escaneo en serie: apunta la carta, no cierra la cámara y sigue leyendo", async () => {
  const { app, abrir, activas } = conCamara(scryfall);
  abrir();
  await app.run(`setGame("magic"); await iniciarEscaner()`);
  const leer = (nombre, ctx) => app.run(`dispararExitoEscaneo(nombre, ctx); await new Promise(r => setTimeout(r, 1500));
    return { pausado: scanPaused, sesion: sesionCartas.map(c => c.id), lista: ultimosResultados.length }`, { nombre, ctx });
  assert.deepEqual(await leer("Bear", { number: 2 }), { pausado: false, sesion: ["2"], lista: 2 }, "la apunta y enseña las coincidencias");
  assert.equal(activas(), 1);
  assert.deepEqual(await leer("nada", null), { pausado: false, sesion: ["2"], lista: 0 }, "si no existe, sigue escaneando");
  assert.deepEqual(await leer("Bear", null), { pausado: true, sesion: ["2"], lista: 2 }, "si hay dudas, espera a que se elija");
  assert.equal(activas(), 1);
});

test("la misma carta con un error de lectura no se repite", async () => {
  const r = await cargarApp().run(`return [mismaLectura("Charizard ex", "Charizard e"), mismaLectura("Charizard", "Charizord"), mismaLectura("Pikachu", "Raichu"), mismaLectura("噴火龍", "水箭龜"), mismaLectura("Pikachu", "")]`);
  assert.deepEqual(r, [true, true, false, false, false]);
});

/** TCGdex con dos cartas y las listas de nombres del proyecto. */
const tcgdex = (u, opts) => {
  if (u.pathname.includes("/data/nombres/")) return JSON.parse(fs.readFileSync(new URL(`../data/nombres/${u.pathname.split("/").pop()}`, import.meta.url), "utf8"));
  if (!u.pathname.endsWith("/graphql")) return undefined;
  const n = JSON.parse(opts.body).variables.n.toLowerCase();
  return { data: { cards: [["a-1", "Pikachu"], ["a-2", "Charizard ex"], ["a-3", "Charizard"]].filter(c => c[1].toLowerCase().includes(n))
    .map(([id, name]) => ({ id, localId: id.slice(2), name, category: "Pokemon", stage: "Basic", set: { id: "a", name: "A" } })) } };
};
const appNombres = () => { const app = cargarApp(tcgdex); app.ctx.document.baseURI = "https://kardlume.test/app/"; return app; };

test("una letra mal leída encuentra la carta; un texto sin sentido, no", async () => {
  const app = appNombres();
  const primero = async t => (await app.run("return (await nombresParecidos(t)).map(p => p.nombre)", { t }))[0];
  for (const [leido, nombre] of [["Pikochu", "Pikachu"], ["lono", "Iono"], ["Gardevolr", "Gardevoir"], ["Mewtwa", "Mewtwo"], ["UItra Ba11", "Ultra Ball"], ["Investigacion de Profesares", "Investigación de Profesores"], ["ピカチュワ", "ピカチュウ"]])
    assert.equal(await primero(leido), nombre, leido);
  for (const leido of ["ZZZQQ", "ae iS", "Weakness Resistance", ""]) assert.equal(await primero(leido), undefined, leido);
  assert.ok((await app.run(`return nombresParecidos("Charizard ex so")`)).some(p => p.nombre === "Charizard ex"));
});

test("solo la cámara busca nombres parecidos; el buscador no cambia lo que se escribe", async () => {
  const r = await appNombres().run(`const camara = await buscarCartas("Pikochu", "pokemon", "all", { parecidas: true });
    const error = await buscarCartas("Pikochu", "pokemon", "all").catch(e => e.code); return [camara.map(c => c.nombre), error]`);
  assert.deepEqual(r, [["Pikachu"], "notfound"]);
});

test("escanear no hace ningún sonido", () => {
  assert.doesNotMatch(fs.readFileSync(new URL("../js/scanner.js", import.meta.url), "utf8"), /AudioContext|new Audio\(/);
});
