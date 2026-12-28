/**
 * Genera data/nombres/<idioma>.json: los nombres de todas las cartas de Pokémon, sin repetir.
 * El escáner los usa para encontrar la carta cuando la cámara lee alguna letra mal.
 * Uso (al salir una colección nueva): node scripts/nombres-pokemon.mjs
 */
import fs from "node:fs";

const IDIOMAS = ["en", "es", "ja", "ko", "zh-cn", "zh-tw"];
const destino = new URL("../data/nombres/", import.meta.url);
fs.mkdirSync(destino, { recursive: true });

await Promise.all(IDIOMAS.map(async (lang) => {
  const res = await fetch(`https://api.tcgdex.net/v2/${lang}/cards`);
  if (!res.ok) throw new Error(`TCGdex respondió ${res.status} para ${lang}`);
  const nombres = [...new Set((await res.json()).map(c => c.name).filter(Boolean))].sort();
  if (!nombres.length) throw new Error(`Sin nombres para ${lang}`);
  fs.writeFileSync(new URL(`${lang}.json`, destino), JSON.stringify(nombres) + "\n");
  console.log(lang, nombres.length);
}));
