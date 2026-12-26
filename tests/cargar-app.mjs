/**
 * Carga los scripts clásicos de js/ en un contexto aislado, con un DOM mínimo y la red simulada.
 * Sin dependencias: se ejecuta con `node --test`.
 */
import fs from "node:fs";
import vm from "node:vm";

const SCRIPTS = ["icons", "config", "prices", "charts", "api", "cardmatch", "scanner", "deckbuilder", "stats", "cloud", "alerts", "portfolio", "home", "app"];

function elemento() {
  const el = {
    style: { setProperty() {} }, dataset: {}, value: "", textContent: "", innerHTML: "", children: [],
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {}, removeAttribute() {}, appendChild() {}, remove() {}, focus() {}, addEventListener() {}, contains: () => false,
    querySelector: () => elemento(), querySelectorAll: () => []
  };
  return el;
}

/**
 * @param {(url:URL, opts:object)=>any} responder cuerpo JSON de cada petición (undefined → 404)
 * @param {object} guardado contenido inicial de localStorage
 */
export function cargarApp(responder = () => undefined, guardado = {}) {
  const store = new Map(Object.entries(guardado).map(([k, v]) => [k, JSON.stringify(v)]));
  const els = new Map();
  const peticiones = [];
  const ctx = {
    console: { ...console, warn() {}, error() {} }, URL, URLSearchParams, AbortController, Intl, setTimeout, clearTimeout,
    CSS: { escape: s => s }, navigator: {}, location: { search: "?demo", hash: "", pathname: "/" }, history: { replaceState() {} },
    confirm: () => true, addEventListener() {}, scrollTo() {},
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); } },
    document: {
      getElementById: id => els.get(id) || els.set(id, elemento()).get(id), createElement: elemento, addEventListener() {},
      querySelector: () => null, querySelectorAll: () => [], head: elemento(), body: elemento(), documentElement: elemento(), activeElement: null
    },
    fetch: async (url, opts = {}) => {
      const u = new URL(url);
      peticiones.push(u);
      const cuerpo = await responder(u, opts);
      return { ok: cuerpo !== undefined, status: cuerpo === undefined ? 404 : 200, json: async () => cuerpo ?? {} };
    }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const s of SCRIPTS) vm.runInContext(fs.readFileSync(new URL(`../js/${s}.js`, import.meta.url), "utf8"), ctx, { filename: `js/${s}.js` });
  return {
    ctx, peticiones,
    /** Ejecuta código dentro de la app y devuelve el resultado como datos simples. */
    async run(codigo, args = {}) {
      Object.assign(ctx, args);
      const r = await vm.runInContext(`(async () => { ${codigo} })()`, ctx);
      return r === undefined ? undefined : JSON.parse(JSON.stringify(r));
    },
    guardado: k => JSON.parse(store.get(k) ?? "null")
  };
}
