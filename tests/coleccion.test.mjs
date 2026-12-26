import test from "node:test";
import assert from "node:assert/strict";
import { cargarApp } from "./cargar-app.mjs";

const mtg = (id, finishes, prices) => ({ id, name: id, set: "t", set_name: "T", collector_number: "1", lang: "en", finishes, prices, type_line: "Creature" });
const OSO = mtg("oso", ["nonfoil", "foil"], { eur: "1.00", eur_foil: "40.00" });
const scryfall = (u, o) => u.pathname === "/cards/collection" ? { data: JSON.parse(o.body).identifiers.map(() => OSO) }
  : u.pathname === "/bulk-data" ? { data: [{ type: "default_cards", updated_at: "2026-01-01" }] } : undefined;
const total = "sumValue(collection).eur";
const precio = async (carta, variante) => cargarApp().run("return getCardActivePrice(scryfallToCard(carta, null), v)", { carta, v: variante });

test("actualizar precios conserva el acabado foil", async () => {
  const app = cargarApp(scryfall);
  const r = await app.run(`await collectionAdd(scryfallToCard(OSO, null), "holo", "LP"); const antes = ${total};
    await refreshCollectionPrices(); const e = collection[0];
    return { antes, despues: ${total}, acabado: e.card.selectedVariant, coincide: entryKey(e.card) === e.key }`, { OSO });
  assert.deepEqual(r, { antes: 40, despues: 40, acabado: "holo", coincide: true });
});

test("Magic: cartas solo foil y solo etched tienen precio", async () => {
  assert.equal(await precio(mtg("f", ["foil"], { eur: null, eur_foil: "30.00" })), 30);
  assert.equal(await precio(mtg("e", ["etched"], { eur: null, usd: null, usd_etched: "25.00" })), 25);
});

test("Magic: el precio de un acabado no se hace pasar por el de otro", async () => {
  assert.equal(await precio(mtg("a", ["nonfoil", "foil"], { eur: "1.00", eur_foil: null }), "holo"), null);
  const soloFoil = mtg("b", ["nonfoil", "foil"], { eur: null, usd: null, eur_foil: "9.00" });
  assert.equal(await precio(soloFoil, "normal"), null);
  assert.equal(await precio(soloFoil, "holo"), 9);
});

test("consultar una carta guardada no la modifica", async () => {
  const app = cargarApp(scryfall);
  const r = await app.run(`await collectionAdd(scryfallToCard(OSO, null), "normal", "NM");
    const antes = JSON.stringify(collection);
    abrirCartaGuardada(encKey(collection[0].key)); selectCardVariant("holo"); setCardCondition("HP"); selectCardLanguage("ja"); onCostInput("5"); closeModal();
    return { igual: antes === JSON.stringify(collection), total: ${total} }`, { OSO });
  assert.deepEqual(r, { igual: true, total: 1 });
});

test("desde la ficha se puede añadir la misma carta en otro acabado", async () => {
  const app = cargarApp(scryfall);
  const r = await app.run(`await collectionAdd(scryfallToCard(OSO, null), "normal", "NM");
    abrirCartaGuardada(encKey(collection[0].key)); selectCardVariant("holo"); await addCurrentCardToCollection();
    return { claves: collection.map(e => e.key), total: ${total} }`, { OSO });
  assert.deepEqual(r, { claves: ["oso~normal~NM~en", "oso~holo~NM~en"], total: 41 });
});

test("una fila dañada recupera el acabado con el que se guardó", async () => {
  const app = cargarApp(undefined, { snaptcg_collection: [{ key: "oso~holo~LP~en", qty: 1, card: { id: "oso", selectedVariant: "normal", condition: "NM", lang: "en" } }] });
  const r = await app.run("const [e] = loadLocalCollection(); return [e.key, e.card.selectedVariant, e.card.condition]");
  assert.deepEqual(r, ["oso~holo~LP~en", "holo", "LP"]);
});

test("la nube devuelve como mucho 1.000 filas por petición: se leen todas", async () => {
  const filas = Array.from({ length: 2300 }, (_, i) => ({ card_id: `c${i}~normal~NM~en`, qty: 1, card: { id: `c${i}`, nombre: "C", tipo: "magic", selectedVariant: "normal", condition: "NM", lang: "en" } }));
  const app = cargarApp();
  app.ctx.location.search = "";
  const from = (tabla) => {
    let rango = [0, Infinity];
    const q = { select: () => q, eq: () => q, order: () => q, range: (a, b) => { rango = [a, b]; return q; },
      then: (ok, ko) => Promise.resolve({ data: tabla === "collection" ? filas.slice(rango[0], Math.min(rango[1] + 1, rango[0] + 1000)) : [], error: null }).then(ok, ko) };
    return q;
  };
  const n = await app.run("sbClient = cliente; sbSession = { user: { id: 'yo' } }; await loadCollection(); return new Set(collection.map(e => e.key)).size", { cliente: { from } });
  assert.equal(n, 2300);
});
