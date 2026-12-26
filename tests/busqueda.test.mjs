import test from "node:test";
import assert from "node:assert/strict";
import { cargarApp } from "./cargar-app.mjs";

const CATALOGO = [["base1-1", "Alakazam"], ["base1-2", "Blastoise"], ["sv01-007", "Pikachu"], ["sv01-107", "Pikachu ex"], ["sv02-7", "Flabébé"]];
const breve = ([id, name]) => ({ id, name, localId: id.split("-")[1] });

/** TCGdex simulado. `ignoraFiltro` reproduce un servidor (o SDK) que devuelve el catálogo entero. */
const tcgdex = ({ ignoraFiltro = false } = {}) => (u, opts) => {
  if (u.hostname !== "api.tcgdex.net") return undefined;
  const [, , lang, , id] = u.pathname.split("/");
  if (lang === "graphql") return { data: { cards: [] } };
  if (id) return { ...breve(CATALOGO.find(c => c[0] === id)), name: `${CATALOGO.find(c => c[0] === id)[1]} [${lang}]`, category: "Pokemon", set: { id: "s", name: "S" }, pricing: null };
  const q = [...u.searchParams][0];
  return CATALOGO.map(breve).filter(c => ignoraFiltro || !q || String(c[q[0]]).toLowerCase().includes(q[1].toLowerCase()));
};
const ids = "return (await buscarPokemon(q, lang)).map(c => c.id).sort()";

test("buscar en español devuelve solo cartas con ese nombre", async () => {
  const app = cargarApp(tcgdex());
  assert.deepEqual(await app.run(ids, { q: "Pikachu", lang: "es" }), ["sv01-007", "sv01-107"]);
  assert.ok(app.peticiones.some(u => u.pathname === "/v2/es/cards" && u.searchParams.get("name") === "Pikachu"));
});

test("aunque llegue el catálogo entero, no se cuelan cartas ajenas", async () => {
  const app = cargarApp(tcgdex({ ignoraFiltro: true }));
  assert.deepEqual(await app.run(ids, { q: "flabebe", lang: "es" }), ["sv02-7"]);
});

test("un nombre que no existe da «sin resultados»", async () => {
  const app = cargarApp(tcgdex({ ignoraFiltro: true }));
  const r = await app.run("try { return (await buscarPokemon('Xyzzy', 'all')).length } catch (e) { return e.code }");
  assert.equal(r, "notfound");
});

test("el SDK no interviene en las búsquedas aunque esté cargado", async () => {
  const app = cargarApp(tcgdex());
  const llamadas = await app.run(`let n = 0; const malo = async () => { n++; return [{ id: "base1-1", name: "Alakazam" }]; };
    window.tcgdexClient = { setLang() {}, card: { list: malo, get: malo } };
    await buscarPokemon("Pikachu", "es"); return n`);
  assert.equal(llamadas, 0);
});

test("chino: cada ficha se pide en el idioma de su lista", async () => {
  const app = cargarApp(tcgdex());
  const r = await app.run("return (await Promise.all(['zh-cn', 'zh-tw'].map(l => pokemonTCGdexLang('Pikachu', l)))).map(cs => cs.map(c => c.nombre + '|' + c.lang).sort())");
  assert.deepEqual(r, ["zh-cn", "zh-tw"].map(l => [`Pikachu [${l}]|${l}`, `Pikachu ex [${l}]|${l}`]));
});

test("por número de coleccionista: 7 encuentra 007 y no 107", async () => {
  const app = cargarApp(tcgdex());
  assert.deepEqual(await app.run("return (await pokemonTCGdexLocalId('7', 'en')).map(c => c.id).sort()"), ["sv01-007", "sv02-7"]);
});

const sinRed = async () => { throw new TypeError("Failed to fetch"); };

test("sin conexión no se dice que la carta no existe", async () => {
  for (const juego of ["pokemon", "magic"]) {
    const r = await cargarApp(sinRed).run(`navigator.onLine = false; try { await buscarCartas("Pikachu", juego, lang); return "ok" } catch (e) { return e.code }`, { juego, lang: "all" });
    assert.equal(r, "network", juego);
  }
});

test("una búsqueda lenta no pisa a la siguiente", async () => {
  const app = cargarApp(async (u, opts) => {
    if (u.hostname !== "api.tcgdex.net") return undefined;
    if (!u.pathname.endsWith("graphql")) return { id: u.pathname.split("/").pop(), localId: "1", name: "X", set: {}, pricing: null };
    const n = JSON.parse(opts.body).variables.n;
    await new Promise(r => setTimeout(r, n === "lento" ? 60 : 5));
    return { data: { cards: ["1", "2"].map(i => ({ id: `${n}-${i}`, localId: i, name: n, set: { id: "s", name: "S" } })) } };
  });
  const r = await app.run(`const i = document.getElementById("search-input"); i.value = "lento"; const a = ejecutarBusqueda(); i.value = "rapido"; const b = ejecutarBusqueda();
    return [await a, await b, ultimosResultados.map(c => c.nombre)]`);
  assert.deepEqual(r, [null, "elegir", ["rapido", "rapido"]]);
});

test("Pokémon: ordenar por precio espera a que lleguen los precios", async () => {
  const app = cargarApp((u) => {
    if (u.hostname !== "api.tcgdex.net") return undefined;
    if (u.pathname.endsWith("graphql")) return { data: { cards: ["1", "9", "5"].map(i => ({ id: `x-${i}`, localId: i, name: "Mew", variants: { normal: true }, set: { id: "s", name: "S" } })) } };
    const id = u.pathname.split("/").pop();
    return { id, localId: "1", name: "Mew", variants: { normal: true }, set: {}, pricing: { cardmarket: { avg: Number(id.split("-")[1]) } } };
  });
  const r = await app.run(`document.getElementById("search-input").value = "Mew"; searchFilters.sort = "price-desc"; await ejecutarBusqueda();
    await new Promise(r => setTimeout(r, 50)); return ultimosResultados.map(c => c.precio)`);
  assert.deepEqual(r, [9, 5, 1]);
});

test("Magic: encuentra una carta por su nombre en español", async () => {
  const c = (id, lang, x) => ({ object: "card", id, name: "Lightning Bolt", lang, set: "a", set_name: "A", collector_number: "1", finishes: ["nonfoil"], prices: { eur: "1" }, type_line: "Instant", ...x });
  const es = c("es", "es", { printed_name: "Relámpago" }), en = c("en", "en");
  // Como Scryfall: sin `lang:` solo mira los nombres en inglés
  const app = cargarApp((u) => {
    if (u.hostname !== "api.scryfall.com" || u.pathname !== "/cards/search") return { object: "error" };
    const q = u.searchParams.get("q");
    if (/Relámpago/.test(q)) return /lang:(any|es)/.test(q) ? { data: [es] } : undefined;
    return /Lightning Bolt/.test(q) ? { data: /lang:en/.test(q) ? [en, es] : [es] } : undefined;
  });
  assert.deepEqual(await app.run(`return (await buscarMagic("Relámpago", "all")).map(c => c.id)`), ["es", "en"]);
  assert.deepEqual(await app.run(`return (await buscarMagic("Relámpago", "es")).map(c => c.id)`), ["es"]);
});
