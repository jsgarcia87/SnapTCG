import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cargarApp } from "./cargar-app.mjs";

const leer = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("todas las clases de la ficha de carta tienen estilos", () => {
  const html = leer("index.html"), css = leer("css/style.css") + leer("css/design.css");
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
