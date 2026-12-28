import test from "node:test";
import assert from "node:assert/strict";
import { cargarApp } from "./cargar-app.mjs";

const cardmarket = { avg: 0.07, trend: 0.07, avg1: 0.08, avg7: 0.07, avg30: 0.07, "avg-holo": 0.25, "avg1-holo": 0.24, "avg7-holo": 0.13, "avg30-holo": 0.13, updated: "2026-12-25" };
const pokemon = (variants) => ({ id: "x-1", nombre: "X", tipo: "pokemon", variants });
const precios = `applyPokemonPricing(c, { cardmarket: cm }); return ["normal", "holo", "reverse"].map(v => getCardActivePrice(c, v))`;

test("Pokémon: holo y reverse no comparten precio", async () => {
  const app = cargarApp();
  const de = v => app.run(precios, { c: pokemon(v), cm: cardmarket });
  assert.deepEqual((await de({ normal: false, holo: true, reverse: true })).slice(1), [0.07, 0.25], "rara holo: el precio base es el de la holo");
  assert.deepEqual(await de({ normal: true, holo: false, reverse: true }), [0.07, null, 0.25], "sin acabado holo no hay precio holo");
  assert.equal((await de({ normal: true, holo: true, reverse: true }))[1], null, "si la fuente no distingue la holo, no se inventa");
});

test("Pokémon: una carta guardada con el precio antiguo compartido se corrige sin refrescarla", async () => {
  const app = cargarApp();
  const c = { ...pokemon({ normal: false, holo: true, reverse: true }), moneda: "eur", precio: 0.07, precioFoil: 0.25, variantPrices: { normal: 0.07, holo: 0.25, reverse: 0.25 } };
  assert.deepEqual(await app.run(`return [getCardActivePrice(c, "holo"), getCardActivePrice(c, "reverse")]`, { c }), [0.07, 0.25]);
});

test("la gráfica usa el histórico del acabado elegido (local)", async () => {
  const hoy = new Date().toISOString().slice(0, 10);
  const app = cargarApp(undefined, { snaptcg_history_v1: { m: [["2026-01-01", 9, "eur"], [hoy, 1, "eur", 40]] } });
  const c = v => ({ id: "m", tipo: "magic", moneda: "eur", variants: { normal: true, holo: true }, selectedVariant: v });
  assert.deepEqual(await app.run("return localCardHistory(c, 5)", { c: c("holo") }), [{ day: hoy, v: 40 }]);
  assert.deepEqual(await app.run("return localCardHistory(c, 5)", { c: c("normal") }), [{ day: hoy, v: 1 }]);
  assert.deepEqual(await app.run("return localCardHistory(c, 9999)", { c: c("holo") }), [{ day: hoy, v: 40 }], "las filas antiguas no tienen foil");
});

test("la gráfica usa el histórico del acabado elegido (nube)", async () => {
  const app = cargarApp();
  app.ctx.location.search = "";
  const filas = [{ day: "2026-12-01", eur: "1", usd: null, eur_foil: "40", usd_foil: null }, { day: "2026-12-02", eur: "2", usd: null, eur_foil: null, usd_foil: null }];
  const q = { select: () => q, eq: () => q, gte: () => q, order: async () => ({ data: filas, error: null }) };
  const serie = v => app.run("sbClient = cliente; return (await loadCardHistory(c)).map(p => p.v)", {
    cliente: { from: () => q }, c: { id: "m", tipo: "magic", moneda: "eur", variants: { normal: true, holo: true }, selectedVariant: v } });
  assert.deepEqual(await serie("holo"), [40]);
  assert.deepEqual(await serie("normal"), [1, 2]);
});

test("el rango del Inicio cambia la gráfica y la variación", async () => {
  const app = cargarApp();
  const dia = n => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
  const rows = [[100, 50], [31, 80], [8, 100], [1, 110], [0, 120]].map(([n, eur]) => ({ day: dia(n), eur, usd: 0, eur_all: eur }));
  const r = await app.run(`return ["all", "30d", "7d"].map(k => { const d = homeRangeData(rows, k); return [d.pts.length, Math.round(d.pct)]; })`, { rows });
  assert.deepEqual(r, [[5, 140], [3, 50], [2, 20]]);
});

test("«Suben y bajan» separa las cartas por sentido, con signo y de mayor a menor cambio", async () => {
  const r = await cargarApp().run(`setGame("magic");
    const carta = (id, d7, extra = {}) => ({ key: id + (extra.selectedVariant || ""), qty: 1, card: { id, nombre: id, tipo: "magic", moneda: "eur", precio: 1, precioFoil: 2,
      tendencia: d7 == null ? null : { d7 }, variantTrends: { holo: { d7: -60 } }, ...extra } });
    collection = [carta("poco", 12), carta("mucho", 219), carta("baja", -18), carta("quieta", 3), carta("nueva", null), carta("mucho", 219, { selectedVariant: "holo" })];
    watchlist = [{ id: "mucho", card: carta("mucho", 219).card, below: null, above: 1 }, { id: "ajena", card: carta("ajena", -30).card, below: 0.5, above: null }];
    const { objetivos, suben, bajan, quietas, sinDatos } = evaluateAlerts(), html = alertsHtml();
    return { objetivos: objetivos.map(a => a.card.id), suben: suben.map(a => a.card.id), bajan: bajan.map(a => a.card.id + " " + a.pct), quietas, sinDatos,
      signos: html.includes("+219\u00a0%") && html.includes("−18\u00a0%"), orden: html.indexOf("Suben") < html.indexOf("Bajan") };`);
  assert.deepEqual(r, { objetivos: ["mucho"], suben: ["mucho", "poco"], bajan: ["mucho -60", "ajena -30", "baja -18"], quietas: 1, sinDatos: 1, signos: true, orden: true });
});
