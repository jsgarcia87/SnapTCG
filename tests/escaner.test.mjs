import test from "node:test";
import assert from "node:assert/strict";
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
  assert.deepEqual(await leer("Bear", { number: 2 }), { pausado: false, sesion: ["2"], lista: 0 });
  assert.equal(activas(), 1);
  assert.deepEqual(await leer("nada", null), { pausado: false, sesion: ["2"], lista: 0 }, "si no existe, sigue escaneando");
  assert.deepEqual(await leer("Bear", null), { pausado: true, sesion: ["2"], lista: 2 }, "si hay dudas, espera a que se elija");
  assert.equal(activas(), 1);
});

test("la misma carta con un error de lectura no se repite", async () => {
  const r = await cargarApp().run(`return [mismaLectura("Charizard ex", "Charizard e"), mismaLectura("Charizard", "Charizord"), mismaLectura("Pikachu", "Raichu"), mismaLectura("噴火龍", "水箭龜"), mismaLectura("Pikachu", "")]`);
  assert.deepEqual(r, [true, true, false, false, false]);
});
