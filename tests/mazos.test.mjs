import test from "node:test";
import assert from "node:assert/strict";
import { cargarApp } from "./cargar-app.mjs";

const mazo = (id, extra = {}) => ({ id, nombre: `Mazo ${id}`, juego: "pokemon", formato: "standard", cards: [{ card: { id: "c" + id, nombre: "C", tipo: "pokemon", set: "" }, qty: 1 }], total: 1, value: "0", ...extra });

/** Supabase simulado: una tabla `decks` compartida por varios dispositivos. */
function nube() {
  const filas = new Map();
  const estado = { fallo: false, filas };
  const from = () => {
    const f = {}; let op = "select", cuerpo;
    const q = {
      select() { return q; }, delete() { op = "delete"; return q; }, upsert(rows) { op = "upsert"; cuerpo = rows; return q; },
      eq(k, v) { f[k] = v; return q; }, order() { return q; }, range() { return q; },
      then(ok, ko) {
        return new Promise(r => setTimeout(r, 1)).then(() => {
          if (estado.fallo) return { data: null, error: { message: "sin red" } };
          if (op === "delete") filas.delete(f.deck_id);
          if (op === "upsert") JSON.parse(JSON.stringify(cuerpo)).forEach(r => filas.set(r.deck_id, { ...r, updated_at: r.updated_at.replace("Z", "+00:00") }));
          return { data: JSON.parse(JSON.stringify([...filas.values()])), error: null };
        }).then(ok, ko);
      }
    };
    return q;
  };
  return Object.assign(estado, {
    async dispositivo(decks = []) {
      const app = cargarApp(undefined, { snaptcg_decks: decks });
      app.ctx.location.search = "";
      await app.run("sbClient = cliente; sbSession = { user: { id: 'yo' } }; await cloudSyncDecks()", { cliente: { from } });
      app.editar = (id, nombre) => app.run(`loadDeck(allDecks.findIndex(d => d.id === id)); document.getElementById("deck-name-input").value = nombre;
        await new Promise(r => setTimeout(r, 3)); saveDeck(); await deckSyncQueue`, { id, nombre });
      app.borrar = id => app.run("deleteDeck(allDecks.findIndex(d => d.id === id)); await deckSyncQueue", { id });
      app.sync = () => app.run("await cloudSyncDecks()");
      app.nombres = () => app.run("return allDecks.map(d => d.nombre).sort()");
      return app;
    }
  });
}

test("borrar otro mazo no cambia cuál se está editando", async () => {
  const app = cargarApp(undefined, { snaptcg_decks: [mazo(1), mazo(2), mazo(3)] });
  const r = await app.run(`loadDeck(1); deleteDeck(0); document.getElementById("deck-name-input").value = "Editado"; saveDeck(); return allDecks.map(d => [d.id, d.nombre])`);
  assert.deepEqual(r, [[2, "Editado"], [3, "Mazo 3"]]);
});

test("borrar el mazo abierto y guardar crea uno nuevo sin error", async () => {
  const app = cargarApp(undefined, { snaptcg_decks: [mazo(1), mazo(2)] });
  const r = await app.run("loadDeck(0); deleteDeck(0); saveDeck(); return allDecks.map(d => d.id)");
  assert.equal(r.length, 2);
  assert.equal(r[0], 2);
  assert.notEqual(r[1], 1);
});

test("guardar dos veces un mazo nuevo no lo duplica; «Nuevo» sí crea otro", async () => {
  const app = cargarApp();
  const r = await app.run(`newDeck(); addCardToDeck(c, "pokemon"); saveDeck(); saveDeck(); const uno = allDecks.length;
    newDeck(); addCardToDeck(c, "pokemon"); saveDeck(); return [uno, allDecks.length, new Set(allDecks.map(d => d.id)).size]`, { c: mazo(1).cards[0].card });
  assert.deepEqual(r, [1, 2, 2]);
});

test("nube: un dispositivo atrasado recibe los cambios en vez de pisarlos", async () => {
  const n = nube(), a = await n.dispositivo([mazo(1)]), b = await n.dispositivo();
  await a.editar(1, "Nuevo nombre");
  await b.sync();
  assert.deepEqual(await b.nombres(), ["Nuevo nombre"]);
  assert.equal(n.filas.get("1").nombre, "Nuevo nombre");
});

test("nube: si el mismo mazo cambia en dos sitios se conservan las dos versiones", async () => {
  const n = nube(), a = await n.dispositivo([mazo(1)]), b = await n.dispositivo();
  await a.editar(1, "De A");
  await b.editar(1, "De B");
  await a.sync();
  const esperado = ["De A (otra versión)", "De B"];
  assert.deepEqual(await b.nombres(), esperado);
  assert.deepEqual(await a.nombres(), esperado);
  await a.sync(); await b.sync();
  assert.equal(n.filas.size, 2);
});

test("nube: varios guardados seguidos no crean versiones falsas", async () => {
  const n = nube(), a = await n.dispositivo([mazo(1)]);
  await a.run("loadDeck(0); for (let i = 0; i < 5; i++) { saveDeck(); await new Promise(r => setTimeout(r, i % 3)); } await deckSyncQueue");
  assert.deepEqual(await a.nombres(), ["Mazo 1"]);
  assert.equal(n.filas.size, 1);
});

test("nube: abrir un mazo antiguo antes de sincronizar no crea versiones falsas", async () => {
  const n = nube();
  await n.dispositivo([mazo(1)]);
  const b = await n.dispositivo();
  await b.run("allDecks = [viejo]; loadDeck(0); await cloudSyncDecks(); saveDeck(); await deckSyncQueue", { viejo: mazo(1) });
  assert.deepEqual(await b.nombres(), ["Mazo 1"]);
});

test("nube: un mazo borrado no reaparece desde otro dispositivo", async () => {
  const n = nube(), a = await n.dispositivo([mazo(1), mazo(2)]), b = await n.dispositivo();
  await a.borrar(1);
  await b.sync();
  assert.deepEqual(await b.nombres(), ["Mazo 2"]);
  assert.deepEqual([...n.filas.keys()], ["2"]);
});

test("nube: sin conexión no se pierde nada y se pone al día después", async () => {
  const n = nube(), a = await n.dispositivo([mazo(1), mazo(2)]);
  n.fallo = true;
  await a.editar(1, "Sin red");
  await a.borrar(2);
  assert.deepEqual(await a.nombres(), ["Sin red"]);
  n.fallo = false;
  await a.sync();
  assert.deepEqual(await a.nombres(), ["Sin red"]);
  assert.deepEqual([...n.filas.values()].map(f => f.nombre), ["Sin red"]);
});
