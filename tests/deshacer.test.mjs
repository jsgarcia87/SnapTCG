import test from "node:test";
import assert from "node:assert/strict";
import { cargarApp } from "./cargar-app.mjs";

const c = (id, extra = {}) => ({ id, nombre: id, tipo: "pokemon", supertype: "Pokémon", subtypes: ["Basic"], set: "S", precio: 2, moneda: "eur", lang: "es", preciosCargados: true, ...extra });
/** Sustituye los avisos por una lista con su texto y su «Deshacer». */
const ESPIA = `const avisos = []; showDeckToast = (texto, tipo, deshacer) => { avisos.push({ texto, deshacer }); };`;

test("«Nuevo» se puede deshacer; con el editor vacío no molesta", async () => {
  const r = await cargarApp().run(`${ESPIA} newDeck(); const vacio = avisos.length;
    addCardToDeck(a, "pokemon"); addCardToDeck(a, "pokemon"); document.getElementById("deck-name-input").value = "Mío";
    newDeck(); const tras = currentDeck.length; avisos.at(-1).deshacer();
    return { vacio, tras, cartas: currentDeck.map(e => [e.card.id, e.qty]), nombre: document.getElementById("deck-name-input").value, juego: juegoDelMazo() }`, { a: c("a") });
  assert.deepEqual(r, { vacio: 0, tras: 0, cartas: [["a", 2]], nombre: "Mío", juego: "pokemon" });
});

test("cargar otro mazo solo ofrece deshacer si había cambios sin guardar", async () => {
  const r = await cargarApp().run(`${ESPIA} addCardToDeck(a, "pokemon"); saveDeck(); loadDeck(0); const limpio = !!avisos.at(-1).deshacer;
    addCardToDeck(b, "pokemon"); loadDeck(0); const sucio = !!avisos.at(-1).deshacer; avisos.at(-1).deshacer();
    return { limpio, sucio, cartas: currentDeck.map(e => e.card.id), guardado: allDecks[0].cards.length }`, { a: c("a"), b: c("b") });
  assert.deepEqual(r, { limpio: false, sucio: true, cartas: ["a", "b"], guardado: 1 });
});

test("quitar la última copia de la colección se deshace con su coste y su sitio", async () => {
  const app = cargarApp();
  const r = await app.run(`${ESPIA} await collectionAdd(a); await collectionAdd(b); await collectionAdd(b);
    const clave = id => encKey(collection.find(e => e.card.id === id).key);
    await collectionRemove(clave("b")); const conCopias = avisos.length;
    await collectionRemove(clave("a")); const quedan = collection.map(e => e.card.id); await avisos.at(-1).deshacer();
    return { conCopias, quedan, ahora: collection.map(e => [e.card.id, e.qty, e.card.coste ?? null]) }`, { a: c("a", { coste: 7 }), b: c("b") });
  assert.deepEqual(r, { conCopias: 0, quedan: ["b"], ahora: [["a", 1, 7], ["b", 1, null]] });
  assert.equal(app.guardado("snaptcg_collection")?.length ?? 2, 2);
});

test("el titular del Inicio dice lo que ha cambiado el valor", async () => {
  const r = await cargarApp().run(`const vacia = titularHome(null, ""); await collectionAdd(a);
    return [vacia, titularHome(null, ""), titularHome(11.84, "hace 7 días"), titularHome(-2, "hace 30 días"), titularHome(0.01, "al empezar")]`, { a: c("a") });
  assert.deepEqual(r, ["Empieza tu colección", "Tu colección", "Tu colección vale un 11,8 % más que hace 7 días", "Tu colección vale un 2 % menos que hace 30 días", "Tu colección vale lo mismo que al empezar"]);
});

test("marcar otro comandante retira el «Deshacer» pendiente", async () => {
  const r = await cargarApp().run(`let retirado = 0; cerrarDeshacer = () => { retirado++; };
    addCardToDeck(a, "magic"); addCardToDeck(b, "magic"); toggleCommander("a"); removeCardFromDeck("a"); const antes = retirado; toggleCommander("b");
    return retirado > antes`, { a: c("a", { tipo: "magic" }), b: c("b", { tipo: "magic" }) });
  assert.equal(r, true);
});
