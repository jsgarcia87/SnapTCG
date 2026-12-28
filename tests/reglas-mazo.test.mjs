import test from "node:test";
import assert from "node:assert/strict";
import { cargarApp } from "./cargar-app.mjs";

const consultado = new Date().toISOString();
const mtg = (nombre, x = {}) => ({ id: nombre, nombre, tipo: "magic", typeLine: "Creature", legal: { standard: "legal", commander: "legal" }, colorIdentity: [], consultado, ...x });
const isla = { ...mtg("Island", { typeLine: "Basic Land — Island", colorIdentity: ["U"] }) };
const pk = (nombre, x = {}) => ({ id: nombre, nombre, tipo: "pokemon", supertype: "Pokemon", subtypes: ["Basic"], legal: { standard: true }, consultado, ...x });
const energia = pk("Water Energy", { supertype: "Energy", subtypes: ["Basic"], legal: undefined });
const revisar = async (cards, juego, formato = "standard") =>
  cargarApp().run("return checkDeck(cards, juego, formato)", { cards: cards.map(([card, qty, commander]) => ({ card, qty, commander })), juego, formato });

test("60 Black Lotus no es un mazo válido", async () => {
  const r = await revisar([[mtg("Black Lotus", { typeLine: "Artifact", legal: { standard: "not_legal", commander: "banned" } }), 60]], "magic");
  assert.equal(r.errores.length, 2);
  assert.match(r.errores[0], /60 copias, el máximo es 4/);
  assert.match(r.errores[1], /no es legal/);
});

test("Magic Estándar admite más de 60 cartas y no menos", async () => {
  assert.deepEqual(await revisar([[isla, 75]], "magic"), { errores: [], avisos: [], sinDatos: 0 });
  assert.match((await revisar([[isla, 59]], "magic")).errores[0], /Falta 1 carta /);
  const n = await cargarApp().run(`setGame("magic"); currentFormat = "standard"; for (let i = 0; i < 65; i++) addCardToDeck(c, "magic"); return totalCards()`, { c: isla });
  assert.equal(n, 65);
});

test("Pokémon: 60 justas, un Básico y copias por nombre", async () => {
  const bien = [[pk("Pikachu"), 4], [energia, 56]];
  assert.deepEqual(await revisar(bien, "pokemon"), { errores: [], avisos: [], sinDatos: 0 });
  assert.match((await revisar([[energia, 60]], "pokemon")).errores[0], /Básico/);
  assert.match((await revisar([...bien, [energia, 1]], "pokemon")).errores[0], /Sobra 1 carta/);
  assert.match((await revisar([[pk("Pikachu"), 3], [pk("Pikachu", { id: "otra" }), 2], [energia, 55]], "pokemon")).errores[0], /5 copias/);
  assert.equal((await revisar([[pk("Pikachu", { legal: { standard: false } }), 4], [energia, 56]], "pokemon")).avisos.length, 1);
});

test("sin datos de legalidad, o con datos viejos, no se da por válido", async () => {
  assert.equal((await revisar([[mtg("A", { legal: undefined }), 4], [isla, 56]], "magic")).sinDatos, 4);
  assert.equal((await revisar([[mtg("A", { consultado: "2020-01-01" }), 4], [isla, 56]], "magic")).sinDatos, 4);
});

test("Commander: comandante, copia única e identidad de color", async () => {
  const jefe = mtg("Talrand", { colorIdentity: ["U"], comandante: true });
  const r = (cards) => revisar(cards, "magic", "commander");
  assert.deepEqual((await r([[jefe, 1, true], [isla, 99]])).errores, []);
  assert.match((await r([[jefe, 1], [isla, 99]])).errores[0], /Elige tu comandante/);
  assert.match((await r([[jefe, 1, true], [mtg("Lightning Bolt", { colorIdentity: ["R"] }), 1], [isla, 98]])).errores[0], /identidad de color.*Lightning Bolt/);
  assert.match((await r([[jefe, 1, true], [mtg("Sol Ring"), 2], [isla, 97]])).errores[0], /2 copias, el máximo es 1/);
  assert.match((await r([[mtg("Oso", { comandante: false }), 1, true], [isla, 99]])).errores[0], /no puede ser comandante/);
  assert.deepEqual((await r([[jefe, 1, true], [mtg("Rat Colony", { maxCopias: 999 }), 30], [isla, 69]])).errores, []);
});

test("Scryfall: se leen legalidad, identidad, copias y comandante", async () => {
  const leer = c => cargarApp().run("const k = {}; applyScryfallRules(k, c); return k", { c: { legalities: { standard: "legal", commander: "legal" }, color_identity: ["B"], ...c } });
  assert.equal((await leer({ type_line: "Creature — Rat", oracle_text: "A deck can have any number of cards named Rat Colony." })).maxCopias, 999);
  assert.equal((await leer({ type_line: "Creature — Wraith Knight", oracle_text: "A deck can have up to nine cards named Nazgûl." })).maxCopias, 9);
  assert.equal((await leer({ type_line: "Legendary Creature — Elf", oracle_text: "" })).comandante, true);
  assert.equal((await leer({ type_line: "Creature — Elf", oracle_text: "" })).comandante, false);
  assert.equal((await leer({ type_line: "Legendary Planeswalker — Teferi", oracle_text: "Teferi can be your commander." })).comandante, true);
});

test("un mazo no mezcla juegos aunque se cambie de juego al buscar", async () => {
  const r = await cargarApp().run(`addCardToDeck(p, "pokemon"); setGame("magic"); addCardToDeck(m, "magic");
    const magic = [juegoDelMazo(), currentDeck.length]; saveDeck(); setDeckGame("pokemon"); const pokemon = [juegoDelMazo(), currentDeck.length, editingDeckId];
    saveDeck(); setDeckGame("magic"); return { magic, pokemon, guardados: allDecks.map(d => [d.juego, d.total]), abierto: editingDeckId === allDecks[0].id }`, { p: pk("Pikachu"), m: isla });
  assert.deepEqual(r, { magic: ["magic", 1], pokemon: ["pokemon", 1, null], guardados: [["magic", 1], ["pokemon", 1]], abierto: true });
});

test("un mazo con precios en dólares no vale 0 €", async () => {
  const c = { ...isla, precio: 10, moneda: "usd", variants: { normal: true }, variantPrices: { normal: 10 } };
  const fx = { snaptcg_fx_v1: { rate: 0.9, date: "2026-12-25", t: Date.now() } };
  const texto = g => cargarApp(undefined, g).run(`addCardToDeck(c, "magic"); saveDeck(); return deckValueText(allDecks[0])`, { c });
  assert.match(await texto({}), /10/);
  assert.match(await texto(fx), /9|10/);
});

test("las cartas de Pokémon en otro idioma cuentan igual que en inglés", async () => {
  const fichas = [
    { id: "a", category: "Pokémon", stage: "Básico" }, { id: "b", category: "Entrenador", trainerType: "Objeto" }, { id: "c", category: "Energía", energyType: "Básico" },
    { id: "d", category: "Dresseur", trainerType: "Outil" }, { id: "e", category: "Allenatore", trainerType: "Strumento" }, { id: "f", category: "Pokemon", stage: "Stage1" }];
  const r = await cargarApp().run("return fichas.map(f => tcgdexToCard(f, 'es')).map(c => [c.supertype, ...c.subtypes])", { fichas });
  assert.deepEqual(r, [["Pokémon", "Basic"], ["Trainer", "Item"], ["Energy", "Basic"], ["Trainer", "Pokémon Tool"], ["Trainer", "Item"], ["Pokémon", "Stage 1"]]);
  // guardadas por versiones anteriores: tipo traducido y, en los Pokémon, sin fase
  const energiaEs = pk("Energía Agua", { supertype: "Energía", subtypes: ["Básico"], legal: undefined });
  assert.deepEqual((await revisar([[pk("Pikachu", { subtypes: [] }), 4], [energiaEs, 56]], "pokemon")).errores, []);
  assert.match((await revisar([[pk("Raichu", { subtypes: ["Fase 1"] }), 4], [energiaEs, 56]], "pokemon")).errores[0], /Básico/);
  const a = await cargarApp().run("return pokemonCategory(c)", { c: energiaEs });
  assert.equal(a, "Energías");
});
