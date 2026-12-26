# Guía del Agente — SnapTCG (Kard Lume)

Este documento sirve como manual de referencia técnico, arquitectónico y operativo para cualquier **Agente de Inteligencia Artificial** o desarrollador que trabaje, mantenga o expanda el repositorio **SnapTCG** (comercialmente **Kard Lume**).

---

## 1. Visión General del Proyecto

- **Nombre del Producto:** Kard Lume (repositorio SnapTCG)
- **Versión Actual:** 3.18.0
- **Autor / Estudio:** Sangar Studio
- **Propósito:** Herramienta web móvil y de escritorio (multi-dispositivo) de alto rendimiento para jugadores y coleccionistas de Trading Card Games (TCG). Permite escanear cartas físicas mediante la cámara con OCR continuo multilingüe (Chino Simplificado y Tradicional, Japonés, Coreano, Español, Inglés), consultar precios de mercado desde APIs públicas (los de la colección se actualizan una vez al día), gestionar colecciones con estética inspirada en el diseño oficial de Figma (Kard Lume Pro) y Collectr, y construir mazos competitivos con validación estricta de reglas de formato (Pokémon Standard, Magic Standard y Commander).
- **Filosofía Técnica:** **Vanilla Web Stack puro (Zero-Build)**. Sin compiladores, sin bundlers pesados, sin TypeScript o frameworks SPA como React/Vue. Todo se ejecuta directamente en el navegador con HTML5 semántico, CSS3 moderno con variables y JavaScript modular (ES6+).

---

## 2. Stack Tecnológico y Dependencias

| Capa | Tecnología / Servicio | Descripción |
|---|---|---|
| **Frontend** | HTML5 + CSS3 (Variables, Grid, Flexbox) | Interfaz accesible basada en el diseño oficial de Figma (Kard Lume Pro) y Collectr: lienzo limpio (`#F8FAFC`), tarjetas de alto contraste en Obsidian (`#172231`) y blanco (`#FFFFFF`), acento Verde Lima Eléctrico (`#AFF33F`), cabecera con atajo `⌘K`, navegación dual (sidebar lateral en escritorio / barra inferior en móvil), marcos coleccionables con brillo holográfico (`.card-holo-sheen`) y shell responsive hasta 1440px+. |
| **Lógica** | JavaScript Vanilla (ES6+) | Módulos desacoplados en el ámbito global mediante etiquetas `<script>`. |
| **OCR / Visión** | [Tesseract.js v5](https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js) | Worker OCR en el navegador configurado en modo adaptativo con modelos multilingües (chi_sim, chi_tra, jpn, kor, spa, eng). |
| **Tipografía** | Google Fonts | `Inter` (UI/textos principales), `DM Sans` (cuerpo alternativo) y `Cinzel` (títulos/display). |
| **API Pokémon** | [TCGdex Oficial SDK @2](https://tcgdex.dev/es/sdks/javascript) + API REST/GraphQL | Coexistencia híbrida: SDK oficial `@tcgdex/sdk@2` instanciado globalmente (`window.tcgdexClient`), con consultas GraphQL para búsquedas masivas, endpoints REST para idiomas internacionales (`en`, `es`, `ja`, `zh-cn`, `zh-tw`, `ko`, `fr`, `de`, `it`, `pt`), resolución por número de coleccionista (`localId`) e hidratación concurrente con `runPool`. Respaldo secundario en Pokémon TCG API v2 (`pokemontcg.io`). |
| **API Magic** | [Scryfall API](https://scryfall.com/docs/api) | Resolución difusa, listado de ediciones (`/cards/search?q=!&unique=prints`), acabados (`finishes`), filtrado por idioma (`(lang:zhs or lang:zht)`, `lang:zhs`, `lang:zht`, `lang:ko`, etc.) con fallback tolerante y número de coleccionista. |
| **Persistencia** | Web Storage (`localStorage`) y Supabase | Colección y mazos sincronizables con RLS en Postgres o utilizables en modo demo local. |

---

## 3. Estructura de Archivos y Responsabilidades

```bash
SnapTCG/
├── index.html         # Shell principal de la app, navegación, barra de filtros Collectr, modales y carga de scripts
├── img/
│   ├── kardlume-dark.svg   # Logo oficial (fondos claros). Úsalo tal cual
│   ├── kardlume-light.svg  # Misma marca en Bright Snow (#F9F8F8) para fondos oscuros
│   ├── favicon.svg         # Marca en Green Yellow sobre Prussian Blue
│   └── apple-touch-icon.png
├── css/
│   ├── style.css      # Base: tokens OLED, componentes Collectr (filtros, tarjetas 63/88, brillo holo, pickers, portfolio)
│   └── design.css     # Capa v3 (se carga DESPUÉS): layout responsive, navegación, Inicio, detalle de carta, accesibilidad
├── js/
│   ├── icons.js       # Catálogo centralizado de iconos SVG (Heroicons v2, zero-build, cero emojis)
│   ├── charts.js      # Gráficas de línea en SVG (sin librerías) y selector de rango
│   ├── prices.js      # Red resiliente, cálculo de variantes (holo/reverse/normal), market stats (mín/med/máx), caché y refresco
│   ├── api.js         # Normalización multilingüe (EN, ES, JA, ZH, KO), variantes, TCGdex SDK (@tcgdex/sdk@2) + GraphQL/REST y Scryfall
│   ├── scanner.js     # Gestión de WebRTC (getUserMedia), preprocesamiento Canvas y ciclo OCR continuo
│   ├── deckbuilder.js # Motor de reglas de mazos (Standard, Commander), métricas y persistencia
│   ├── config.js      # URL/anon key de Supabase y PUBLIC_OWNER_ID (vacío = modo demo local)
│   ├── home.js        # Pantalla de Inicio: valor de la colección, tendencia, movimientos, mazos recientes y onboarding
│   ├── cloud.js       # Colección de cartas, hero de portfolio Collectr con métricas, login y sincronización
│   ├── stats.js       # Estadísticas del mazo, probabilidades hipergeométricas y simulación Monte Carlo
│   └── app.js         # Orquestación de estado, filtros Collectr (idioma, acabado, orden), modales y tematización
├── supabase/
│   └── schema.sql     # Tablas collection, decks, price_history y collection_value_history con RLS
├── scripts/
│   └── update-prices.mjs  # Trabajo diario (Node 20): guarda el histórico en Supabase; reutiliza js/prices.js
├── .github/workflows/
│   └── update-prices.yml  # Cron diario 10:30 UTC + ejecución manual; usa los secretos SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY
├── .gitignore
├── README.md          # Documentación orientada al usuario final
├── CHANGELOG.md       # Registro histórico de versiones y cambios del producto
└── agent.md           # Guía de contexto, arquitectura y reglas operativas para agentes IA
```

### Detalle de Módulos JavaScript:

1. **`index.html`**:
   - Define el contenedor `.app-shell`.
   - Barra de filtros Collectr (`.collectr-filter-bar`): selector de idioma (`Todos`, `EN`, `ES`, `JA`), acabado (`Todos`, `Holofoil`, `Normal`, `Reverse`) y ordenación (`search-sort-select`).
   - Control de pestañas: `#tab-home` (Inicio), `#tab-scanner` (escáner + buscador + historial), `#tab-deck` (editor de mazos + biblioteca) y `#tab-collection` (portfolio de colección).
   - Modal emergente enriquecido `#card-detail-modal`: marco coleccionable con brillo `.holo-glare`, selector de variante `.variant-picker`, selector de condición `.condition-picker`, estadísticas de mercado `.market-stats-grid` y gráfico histórico.
   - Carga ordenada de scripts al pie:
     ```html
     <script src="js/icons.js"></script>
     <script src="js/config.js"></script>
     <script src="js/prices.js"></script>
     <script src="js/charts.js"></script>
     <script src="js/api.js"></script>
     <script src="js/scanner.js"></script>
     <script src="js/deckbuilder.js"></script>
     <script src="js/stats.js"></script>
     <script src="js/cloud.js"></script>
     <script src="js/home.js"></script>
     <script src="js/app.js"></script>
     ```

2. **`js/icons.js`** (se carga primero):
   - Catálogo `HEROICONS` con iconos SVG vectoriales basados en [Heroicons v2](https://heroicons.com/).
   - **Cero emojis en la interfaz**: `bolt`, `trophy`, `home`, `magnifyingGlass`, `camera`, `rectangleStack`, `archiveBox`, `bookmark`, `arrowUpTray`, `plusCircle`, `trash`, `arrowPath`, `link`, `play`, `xMark`, `plus`, `minus`, `arrowTrendingUp`, `arrowTrendingDown`, `funnel`, `globeAlt`, `check`, `arrowsUpDown`.
   - Clases de soporte CSS: `.heroicon` (18px), `.heroicon-sm` (14px), `.heroicon-lg` (24px), `.btn-icon`, `.trend-icon`.

3. **`js/prices.js`** (se carga antes que `api.js`):
   - `fetchJSON(url, {retries, timeout, okStatuses})`: fetch con timeout y reintentos con backoff (429/5xx/red). Lanza errores con `code` (`network`, `http`, `parse`).
   - Caché: `cacheGet/cacheSet` (clave `snaptcg_cache_v1`, máx. 40 entradas). TTL: búsquedas 12 h, precios por carta 6 h. Sin conexión se sirve la caché caducada (`card.enCache`).
   - `applyPokemonPricing` / `applyScryfallPricing`:
     - Rellenan precios principales (`precio`, `precioFoil`, `moneda`, `fuente`, `actualizado`, `consultado`, `tendencia`).
     - Desglosan cotizaciones específicas por variante en `card.variantPrices`: `normal`, `holo`, `reverse`, `firstEdition`.
     - `columnaPrecio(card, variante)` decide de dónde sale cada acabado: `"base"`, `"foil"` o `null` (la fuente no lo distingue). En Pokémon, el `-holo` de Cardmarket es la **reverse**. Precio, tendencia, histórico y gráfica pasan por ella.
     - `applyScryfallRules` guarda lo que usan las reglas de mazo: `legal`, `colorIdentity`, `maxCopias`, `comandante`, `companero`.
     - Calculan estadísticas de mercado (`marketLow`, `marketLowFoil`, `marketMid`, `marketHigh`).
   - Helpers de precios:
     - `getCardActivePrice(card, variantKey)`: obtiene el precio de la variante seleccionada o activa.
     - `getCardActiveTrend(card, variantKey)`: obtiene la tendencia correspondiente a la variante.
     - `formatVariantName(key)`: traduce claves de variante a etiquetas en español (`Holofoil`, `Reverse Holo`, `1st Edition`, `Normal`).
   - `hidratarPrecios(cards, onUpdate)` (progresivo, concurrencia 6), `hidratarPrecioPokemon`, `refreshCardPrices(cards)` (Scryfall por lotes de 75 en `/cards/collection`; TCGdex por ficha).
   - Utilidades: `formatMoney`, `timeAgo`, `trendBadge`, `sumValue`/`formatValue` (EUR y USD se suman por separado, nunca se convierten).
   - Histórico: `trendFromHistory(points)` (d7/d30 desde una serie diaria), y snapshots locales para el modo demo (`recordPriceSnapshot`, `recordValueSnapshot`, `localCardHistory`, `localValueHistory`).

   **`js/charts.js`**: `lineChart(points, {moneda, label})` devuelve un SVG accesible (`role="img"` + `aria-label` con el resumen; puntos con `<title>` como tooltip) y `rangePills(actual, opciones, fn)` el selector 30 d / 90 d / 1 año.

   **Histórico en la nube** (`cloud.js`): `loadCardHistory(card)` lee `price_history` (lectura pública) o los snapshots locales; `loadValueHistory()` lee `collection_value_history` del dueño.

   **Trabajo diario** (`scripts/update-prices.mjs`): lee `collection` y `decks` con la service key, consulta Scryfall y TCGdex, hace upsert en `price_history`, calcula la tendencia de Magic, actualiza `collection.card` con `PATCH` y guarda el valor por dueño.

   **`js/api.js`**:
   - **Catálogo y utilidades de idioma**:
     - `SUPPORTED_LANGUAGES`: catálogo oficial de idiomas disponibles.
     - `formatLanguageBadge(code)`: devuelve la etiqueta normalizada para badges (`ZH-CN`, `ZH-TW`, `JA`, `KO`, `EN`, etc.).
     - `formatLanguageName(code)`: traduce códigos a nombres legibles en español (`Chino Simplificado`, `Chino Tradicional`, etc.).
     - `matchCardLang(cardLang, filterLang)`: matching tolerante de variantes (ej. `zh` abarca `zh-cn`, `zh-tw`, `zhs`, `zht`).
     - `getScryfallLangFilter(lang)`: genera la sintaxis de búsqueda para Scryfall (`(lang:zhs or lang:zht)`, `lang:zhs`, `lang:zht`, etc.).
   - `extraerNumeroColeccionista(nombre)` / `normalizarNombrePokemon(nombre)`: Detecta patrones de coleccionista tipo `025/165` y aísla el nombre base eliminando sufijos de mecánicas (`VSTAR`, `VMAX`, `ex`, `GX`, `BREAK`, `Tag Team`).
   - `pokemonTCGdexLocalId(localId, lang)`: Consulta directa por número local de coleccionista en TCGdex e hidratación de precios mediante `runPool`.
   - `buscarPokemon(nombre, lang)`: Búsqueda resiliente con escalera de fallbacks multi-nivel (búsqueda exacta, nombre base sin sufijos, consulta por `localId`, fallback internacional a inglés y pokemontcg.io como último respaldo).
   - `buscarMagic(nombre, lang)`: Scryfall con filtro de idioma; si una carta no se imprimió en el idioma solicitado, aplica fallback elegante a todas las ediciones con aviso al usuario.
   - `buscarCartas(nombre, juego, lang)`: enrutador con caché por juego e idioma (`search:${juego}:${lang}:${nombre}`).

3. **`js/scanner.js`**:
   - `iniciarEscaner()` / `detenerEscaner()`: Gestiona `navigator.mediaDevices.getUserMedia` (`facingMode: { ideal: facingMode }`, resolución ideal 1920x1080 con fallback a 1280x720) y conmutación automática de pestaña activa a `#tab-scanner`. `scanSession` cambia al abrir y al cerrar: tras cada `await` hay que comprobar que la sesión sigue vigente o la cámara puede quedarse encendida.
   - Escaneo en serie: `dispararExitoEscaneo()` llama a `ejecutarBusqueda({ escaneo: true, scanCtx })` sin cerrar la cámara y `reanudarEscaneo()` pasa a la siguiente carta (sola si se reconoce o no existe; al cerrar la ficha o con «Seguir escaneando» si hay que elegir).
   - `initOcrWorker(forceLang)`: Carga bajo demanda modelos lingüísticos optimizados (`chi_sim+chi_tra+eng`, `jpn+eng`, `kor+eng`, `spa+eng`) con comprobación de seguridad de carga CDN de Tesseract y modo de segmentación `PSM.AUTO` para separar líneas de título y evoluciones.
   - `setScannerLanguage(lang)` / `syncScannerLanguage(filterLang)`: Control y sincronización bidireccional entre la cámara y la barra de filtros de idioma (`.scanner-lang-bar`).
   - `calculateSharpness(gray, w, h)`: Filtro Laplaciano 3x3 de nitidez calibrado (`MOTION_THRESHOLD = 65`) que detecta desenfoque por movimiento sin descartar cartas con fondos lisos o contraste suave.
   - `extractHeaderRoi(video)`: Proyección matemática exacta de la caja `.scanner-header-roi` sobre las coordenadas nativas del video stream con margen de seguridad dinámico (+12% horizontal, +20% vertical) para evitar recortes si la carta está inclinada.
   - `computeOtsuThreshold(gray)` y `preprocessCanvas(canvas, mode)`: Binarización adaptativa Otsu con auto-inversión de polaridad en fondos oscuros (cartas de tipo Oscuridad, full-art y rarezas secretas) para entregar siempre texto negro sobre fondo blanco a Tesseract.
   - `getBestLine(data, isCJK)`: Pre-filtra y sanitiza cada línea con `cleanOcrText` antes de evaluarla (descartando "Basic", "Básico", "Stage 1", "Fase 2", etc.) y puntúa por longitud útil de texto (`confidence + lenBonus`).
   - `recognizeRoiText(rawCanvas)`: Estrategia multi-pase adaptativa con reescalado a altura mínima de 160px para recortes pequeños, umbrales calibrados (`MIN_CONF_PASS1 = 38`, `MIN_CONF_PASS2 = 30`, `MIN_CONF_CJK = 30`) y persistencia del mejor candidato entre pases.
   - `capturarYProcesar()`: Captura manual con fallback automático al tercio superior del fotograma (35% de altura) si la ROI estrecha no arroja texto.
   - `cleanOcrText(raw)`: Sanitiza tokens de HP (`120 HP`, `血量`), fases evolutivas internacionales (`Basic`, `Básico`, `Basis`, `1阶`, `たね`, etc.), preservando caracteres chinos Hanzi (`\u4E00-\u9FFF`), kana japoneses, hangul, latinos, ampersands (`&`), dos puntos (`:`) y números de coleccionista (`025/165`).
   - `hasCJK(text)` / `hasChinese(text)`: Detectores de caracteres ideográficos para ajustar umbrales de longitud y conmutar automáticamente la búsqueda a chino.
   - `toggleLinterna()`: Conmuta la linterna/torch en dispositivos móviles mediante `track.applyConstraints({ advanced: [{ torch: state }] })`.
   - `cambiarCamara()`: Alterna entre cámara trasera y delantera.
   - `procesarImagenArchivo(file)`: Carga y analiza fotos de cartas desde la galería o disco con normalización de resolución a máx 1200px.
   - `playSuccessChime()` & `triggerHaptic()`: Confirmación instantánea por síntesis Web Audio API (880Hz -> 1320Hz) y vibración háptica (`[45, 30, 45]ms`).

4. **`js/deckbuilder.js`**:
   - Reglas de juego (`DECK_RULES`):
     - **Pokémon Standard**: 60 cartas exactas, máx. 4 copias de la misma carta (excepto energías básicas).
     - **Magic Standard**: mínimo 60 cartas, sin máximo (`max: null`), máx. 4 copias (excepto tierras básicas).
     - **Magic Commander / EDH**: 100 cartas exactas, máx. 1 copia (singleton, excepto tierras básicas).
   - `juegoDelMazo()`: juego del mazo abierto (lo fija su primera carta). En el editor y el análisis se usa este, no `juegoActual`.
   - `getRules()` / `rulesOf(juego, formato)`: regla activa, con fallback a `standard`.
   - `checkDeck(cards, juego, formato)`: función pura que devuelve `{ errores, avisos, sinDatos }`. Verde solo si los tres están vacíos. No comprueba AS TÁCTICO, compañeros de comandante concretos ni banquillo.
   - `isUnlimited(card, juego)`: Identifica tierras y energías básicas permitidas sin límite. Magic: `typeLine` con "Basic ... Land" o nombre exacto en `BASIC_LANDS` (admite prefijo `Snow-Covered`). Pokémon: `supertype === "Energy"` con subtipo `Basic`, o nombre exacto en `BASIC_ENERGIES` (fallback para mazos antiguos sin `supertype`).
   - `addCardToDeck(card, juego)` y `removeCardFromDeck(cardId, all)`: Mutación y control de límites del mazo actual (`currentDeck`).
   - `renderDeckStats()`, `renderDeckList()`, `renderDeckLibrary()`: Pintan estadísticas, lista del mazo y biblioteca guardada.
   - `newDeck()`, `loadDeck(idx)`, `showDeckTab(tab)`, `showDeckToast(msg, type)`, `addCurrentCardToDeck()`, `copyExport()`: Gestión de la UI del editor.
   - `renderDeckMetrics()`: Métricas en vivo por tipo:
     - Pokémon: `PKM` (Pokémon), `TRA` (Trainers), `ENE` (Energías).
     - Magic: `CRE` (Creatures), `LAN` (Lands), `SPE` (Spells).
   - Persistencia: `saveDeck()` (guarda el mazo actual), `saveDecks()` (escribe `allDecks` en `localStorage`), `loadDecks()` (lee y tolera JSON corrupto), `deleteDeck(idx)`, `exportCurrentDeck()`.

5. **`js/stats.js`** (pestaña **Análisis** del editor de mazos, `#deck-analysis-section`):
   - Matemática: `hyperPMF`, `hyperAtLeast`, `hyperBetween` (distribución hipergeométrica con log-factoriales) y `probBothGroups` (≥1 de dos grupos disjuntos, p. ej. Básico + energía).
   - `analyzeDeck(deck, juego)`: composición por tipo, curva de maná (CMC 0–7+), símbolos de color, subtipos Pokémon, valor y cartas más caras. Las cartas sin `typeLine`/`supertype` (mazos antiguos) se avisan y se excluyen.
   - `renderDeckAnalysis()`: pinta el panel solo si la pestaña es visible; `renderDeckStats()` la refresca en cada cambio del mazo.
   - Probabilidades: Magic (mano 2–4 tierras, tierras por turno), Pokémon (mulligan, ≥1/≥2 Básicos, Básico + energía, energías por turno), calculadora por carta (≥1/≥2 copias por turno y riesgo de premio completo en Pokémon).
   - `simulateLandDrops()` / `runDeckSimulation()`: Monte Carlo de 10.000 partidas (Magic) para cumplir la tierra de cada turno hasta T5. Convención: se roba desde el T2 jugando primero.
   - Los gráficos son HTML/CSS (`.bar-row`, `.curve`), sin librerías.

6. **`js/cloud.js`** (pestaña **Colección**, `#tab-collection`):
   - Dos modos: **demo** (sin config o con `?demo`: `localStorage`, clave `snaptcg_collection`) y **nube** (`config.js` rellenado: `supabase-js` se carga por CDN bajo demanda).
   - **Portfolio Hero Card estilo Collectr** (`.portfolio-hero-card`): visualiza valor total (EUR y USD), total de cartas, cartas únicas, conteo de acabados Holo/Foil y distribución por idiomas (`EN`, `ES`, `JA`).
   - **Filtros de Colección**: filtros rápidos por juego (Todos, Pokémon, Magic), acabado (Todos, Holofoil, Normal, Reverse), idioma y ordenación (Mayor valor, Menor valor, Nombre, Cantidad).
   - **Tarjetas de Colección Coleccionables**: marco con relación de aspecto 63/88, controles táctiles de cantidad (`+`/`-`), badge de condición (`NM`, `LP`, etc.) y acabado holo.
   - Modelo: el dueño inicia sesión (`signInWithOtp`, `shouldCreateUser: false`) y edita; los visitantes ven la colección de `PUBLIC_OWNER_ID` en solo lectura (`canEditCollection()`).
   - Colección: `collectionAdd(card, variant, condition)`, `collectionRemove`, `addCurrentCardToCollection`, `renderCollection`. Tabla `collection` (solo la lee su dueño salvo que `profiles.public_collection` sea `true`; escritura solo del dueño; el objeto `card` persiste `selectedVariant` y `condition`).
   - Mazos: `cloudSyncDecks` y `cloudDeleteDeck` (tabla privada `decks`); `deckbuilder.js` los llama tras guardar/borrar. Se lee la nube antes de escribir y solo se sube lo que cambió aquí (`updatedAt !== syncedAt`). `mergeDecks` es pura y conserva las dos versiones si hay conflicto. No subir nunca `allDecks` entero.
   - `abrirCartaGuardada` abre una **copia** de la carta: la ficha cambia variante, estado e idioma del objeto que recibe.
   - `renderCollection` escapa todo con `esc()` (datos de APIs externas). `#coleccion` en la URL abre directamente la pestaña.
   - La *anon key* es pública; la seguridad la dan las políticas RLS de `supabase/schema.sql`. Nunca incluir la `service_role key`.

7. **`js/home.js`** (pestaña **Inicio**, `#tab-home`, destino por defecto):
   - `renderHome()`: se pinta solo si la pestaña está activa; `onAuthChanged()` la refresca al cargar la colección. Muestra `hero-card` (valor total con `formatValue`, tendencia 7 d/30 d y `sparkline` desde `loadValueHistory`), accesos rápidos (`irAEscanear`, `irABuscar`, `irANuevoMazo`), «Lo que más se mueve» (top 3 subidas y bajadas por `tendencia.d7`) y los 3 últimos mazos.
   - Estado vacío = onboarding de 3 pasos; en modo visitante (solo lectura) no se ofrece añadir.

8. **`js/app.js`**:
   - Variables de estado globales: `juegoActual` (`"pokemon"` | `"magic"`), `rawSearchResults`, `searchFilters` (`{ lang: 'all', finish: 'all', sort: 'relevance' }`), `cardCondition` (`"NM"`), `ultimosResultados`, `sesionCartas`.
   - **Filtros y Ordenación estilo Collectr**:
     - `setSearchFilter(tipo, valor)`: actualiza filtros y refresca vista o dispara búsqueda multilingüe si cambia el idioma.
     - `filterAndSortCards(cards)`: aplica filtros de acabado y ordenación (relevancia, precio descendente/ascendente, alfabético).
   - **Detalle de Carta Estilo Collectr**:
     - `pintarVariantesModal(carta)`: renderiza botones interactivos de variante (`.variant-pill`) con el precio de cada acabado detectado.
     - `selectCardVariant(key)`: conmuta la variante activa (`normal`, `holo`, `reverse`, `firstEdition`) recalculando precio, gráfica y brillo holo.
     - `pintarIdiomaModal(carta)`: selector interactivo de idioma (`.lang-picker` / `.lang-pill`) para cambiar y persistir el idioma de la carta (`EN`, `ES`, `JA`, `ZH-CN`, `ZH-TW`, `KO`, `FR`, `DE`, `IT`, `PT`).
     - `selectCardLanguage(code)`: actualiza el idioma activo de la carta, su badge, chips y posesión.
     - `updateDetailHoloState(carta)`: activa o desactiva la capa de brillo `.holo-glare` según el acabado seleccionado.
     - `setCardCondition(cond)`: establece la condición activa (`NM`, `LP`, `MP`, `HP`).
   - `setGame(juego)` y `updateAppTheme()`: Alterna tema visual modificando variables CSS (`--accent-color`, `--accent-rgb`, clases de `body` `.mode-pokemon` o `.mode-magic`).
   - `switchTab(tab)`: Controla la navegación (`'home'`, `'scanner'` = Buscar, `'deck'`, `'collection'`), actualiza `aria-current` y el hash (`#buscar`, `#mazos`, `#coleccion`; `#inicio` o vacío = Inicio). `initCloud()` se llama en `DOMContentLoaded`.
   - `setGame(juego)`: sincroniza selectores de juego en Buscar y en el editor de mazos; recuerda el juego en `localStorage` (`snaptcg_game`).
   - `abrirDetalle(carta, registrar)`: abre el modal (hoja inferior en móvil, diálogo de dos columnas en ≥ 900 px); inicializa variantes, idioma, condición, chips, estadísticas mín/med/máx y gráfica.
   - `renderizarLista(resultados)`: Pinta tarjetas coleccionables en cuadrícula (aspect-ratio 63/88) con badges de acabado, idioma, brillo holo (`.card-holo-sheen`) y estado de posesión en mazo (`possession-badge`).
   - `ejecutarBusqueda()`: Punto de entrada principal de búsqueda (manual o desde OCR) pasando el filtro de idioma activo a `buscarCartas`.
   - `seleccionarCarta(index)` y `añadirAHistorial(carta)`: Despliega el modal y actualiza el historial de escaneos de la sesión.
   - `closeModal()`, `volverALista()`, `exportarLista()`, `mostrarCargando(texto)`, `mostrarError(msg)`, `resetUI()`: Utilidades de UI y modales.


---

## Marca: Kard Lume

- **Nombre**: Kard Lume (en la UI: `Kard` + `Lume` con acento). El repositorio y las claves de `localStorage` (`snaptcg_*`) conservan el nombre antiguo a propósito: renombrarlas borraría los datos de los usuarios.
- **Paleta**: Green Yellow `#AFF33F` (acento principal y CTA), Prussian Blue `#0F172A` (superficies oscuras y texto), Sweet Salmon `#EB9486` (acento de Magic), Lavender Grey `#7E7F9A` (bordes y elementos secundarios), Bright Snow `#F9F8F8` (lienzo). Para texto secundario sobre fondo claro se usa `#5B5C78` (Lavender Grey oscurecido) porque `#7E7F9A` no alcanza contraste AA.
- **Logo**: `img/kardlume-dark.svg` sobre fondos claros y `img/kardlume-light.svg` sobre oscuros. Se muestra junto al texto «KardLume», porque a menos de ~80 px de alto las letras del logo no se leen.

---

## 4. Modelos de Datos Unificados

### Objeto `CardResult` (Normalizado entre Pokémon y Magic):
> La notación TypeScript es solo ilustrativa; el proyecto no usa TypeScript (en el código se documenta con JSDoc).

```typescript
interface CardResult {
  id: string;               // ID único (ej: "swsh4-25" o UUID Scryfall)
  imagenThumb: string;      // URL imagen miniatura (~150-250px)
  imagen: string;           // URL imagen alta resolución
  nombre: string;           // Nombre oficial de la carta
  set: string;              // Nombre de la colección / edición
  setCode: string;          // Código corto del set
  localId?: string;         // Número de coleccionista en el set (ej. "25", "182/198")
  lang?: string;            // Código de idioma ("en", "es", "ja")
  precio: number | null;    // Precio base en EUR/USD (o null si no disponible)
  precioFoil?: number | null; // Precio versión foil
  moneda: "eur" | "usd";    // Moneda base del precio
  tipo: "pokemon" | "magic";// Juego de procedencia
  manaCost?: string;        // (Magic) Coste de maná
  typeLine?: string;        // (Magic) Línea de tipo
  cmc?: number | null;      // (Magic) Coste de maná convertido
  supertype?: string;       // (Pokémon) Pokémon / Trainer / Energy
  subtypes?: string[];      // (Pokémon) ej. ["Basic"], ["Stage 1"]
  
  // Atributos de acabado, variantes y estado estilo Collectr:
  variants?: {
    normal?: boolean;
    reverse?: boolean;
    holo?: boolean;
    firstEdition?: boolean;
  };
  finishes?: string[];      // (Magic) ["nonfoil", "foil", "etched"]
  selectedVariant?: "normal" | "holo" | "reverse" | "firstEdition";
  condition?: "NM" | "LP" | "MP" | "HP";
  variantPrices?: Record<string, number | null>;
  variantTrends?: Record<string, { d7: number | null; d30: number | null }>;
  marketLow?: number | null;
  marketLowFoil?: number | null;
  // Datos para las reglas de mazo:
  legal?: { standard?: string | boolean; commander?: string; expanded?: boolean };  // Magic: texto de Scryfall; Pokémon: booleano por edición
  colorIdentity?: string[]; maxCopias?: number; comandante?: boolean; companero?: boolean;  // (Magic)
  marketMid?: number | null;
  marketHigh?: number | null;
}
```

### Estructura de Mazos (`Deck` en `localStorage`):
```typescript
interface DeckEntry {
  card: CardResult;
  qty: number;
  commander?: true;   // solo en formato commander
}

interface Deck {
  id: number | string;
  nombre: string;
  juego: "pokemon" | "magic";
  formato: "standard" | "commander";
  cards: DeckEntry[];
  total: number;
  value: string;
  date: string;
}
```

---

## 5. Sistema de Diseño y Tokens CSS

El sistema se apoya en una paleta moderna de tokens CSS definidos en `:root`, `.dark` y `@theme inline` en [`css/style.css`](css/style.css) (con extensiones en [`css/design.css`](css/design.css)):

### Tokens Principales del Tema (Figma Kard Lume Pro & Collectr):
- **Fondo base (`--background` / `--bg-color`):** `#F8FAFC` (lienzo blanco roto de alta legibilidad).
- **Superficies y Tarjetas Estándar (`--card` / `--surface-color`):** `#FFFFFF` (blanco puro con bordes de 1px `#E2E8F0`).
- **Superficies Hero / Contraste (`--surface-dark` / `--sidebar-bg`):** `#172231` (Obsidian oscuro / Midnight Slate, RGB `23, 34, 49`).
- **Secundario y Hover (`--secondary` / `--accent`):** `#F1F5F9` / `#E2E8F0` (mapeado a `--surface-hover`).
- **Bordes (`--border` / `--border-color`):** `#E2E8F0` (con `--border-dark: rgba(255, 255, 255, 0.1)` en tarjetas oscuras).
- **Texto y Tipografía:**
  - Primario (`--foreground` / `--text-primary`): `#0F172A` (Slate 900 oscuro para máxima legibilidad).
  - Secundario (`--muted-foreground` / `--text-secondary`): `#64748B` (Slate 500 neutro).
  - Apagado (`--text-muted`): `#94A3B8` (Slate 400).
  - Texto sobre fondo oscuro (`--text-on-dark`): `#FFFFFF` y secundario `#94A3B8`.
  - Fuentes: `--font-sans` (`"Inter", ui-sans-serif, -apple-system, sans-serif`), `--font-mono`, `--font-serif`, y `--font-display` (`'Cinzel', serif`).
- **Color Primario y Acentos:**
  - Primario de marca (`--primary` / `--ring` / `--sidebar-primary`): `#AFF33F` (Verde Lima Eléctrico de alta energía, RGB `175, 243, 63`, texto contrastante `#0F172A`).
  - Destructivo / Peligro (`--destructive`): `#EF4444` (foreground `#FFFFFF`).
  - Acentos dinámicos de juego:
    - Pokémon: `--pk-accent: #AFF33F` (Verde Lima Eléctrico, RGB `175, 243, 63`).
    - Magic: `--mtg-accent: #8B5CF6` (Púrpura Místico, RGB `139, 92, 246`).
    - `--accent-color` y `--accent-rgb` cambian dinámicamente según el juego activo vía `updateAppTheme()`.
- **Escala de Gráficos y Progreso:**
  - `--chart-1: #AFF33F` (Lima), `--chart-2: #8B5CF6` (Púrpura), `--chart-3: #F59E0B` (Ámbar), `--chart-4: #EF4444` (Rojo), `--chart-5: #64748B` (Gris).
- **Geometría y Sombras:**
  - Radio base (`--radius`): `0.375rem` (6px). Derivados: `--radius-sm` (10px), `--radius-md` (16px), `--radius-lg` (20px).
  - Sombras: `--shadow-sm: 0 1px 2px rgba(0,0,0,0.04)`, `--shadow-md: 0 4px 6px -1px rgba(0,0,0,0.06)`, `--shadow-lg: 0 10px 15px -3px rgba(0,0,0,0.07)`.
- **Estructura del Shell y Navegación Dual:**
  - En pantallas de escritorio (`min-width: 900px`): Grid CSS de dos columnas con barra lateral izquierda (`.main-nav`) de 240px fija, cabecera superior (`.app-header`) con barra de búsqueda rápida `⌘K`, conmutador de juego y botón `+ Añadir carta`.
  - En dispositivos móviles (`max-width: 899px`): Navegación inferior fija estilo barra de pestañas que respeta safe-area de iOS (`calc(var(--nav-height) + var(--safe-area-bottom))`).

### Componentes de UI de Figma & Collectr:
- **Cabecera de Escritorio (`.app-header`):**
  - Brand badge con logotipo geométrico Kard Lume.
  - Barra de búsqueda interactiva con placeholder descriptivo e indicador visual de atajo de teclado `⌘K` (`Ctrl+K`).
  - Selector de juego (Pokémon / Magic) y botón verde lima de acción rápida `+ Añadir carta`.
- **Navegación Lateral Izquierda (`.main-nav` en escritorio):**
  - Logo/Header superior `Kard Lume Pro`.
  - Enlaces de navegación con icono SVG, etiqueta y píldora indicadora verde lima cuando están activos.
  - Tarjeta promocional de escáner en obsidian (`#172231`) con retícula de cámara.
  - Tarjeta de usuario con avatar y correo.
- **Dashboard de Inicio Figma (`js/home.js`):**
  - **Tarjetas de Métricas:**
    - Valor Total: Tarjeta Obsidian (`#172231`), cifra principal en negrita, badge de tendencia y barra verde lima inferior.
    - Total Cartas: Conteo total con barra de desglose de 3 segmentos (lima, púrpura, ámbar) y puntos de leyenda.
    - Rendimiento Estimado: Porcentaje y gráfica de línea SVG suavizada en verde lima.
  - **Módulo «Lo que más se mueve»:**
    - Ranking ordenado (`01`, `02`, `03`) con miniaturas de arte, barra de rendimiento lima, precios y badges porcentuales.
  - **Módulo «Mazo activo»:**
    - Visualizador de cartas en abanico 3D (`.fanned-cards` / `.fan-card-1`, `.fan-card-2`, `.fan-card-3`) con perspectiva CSS inclinada (`rotate(-10deg)`, `rotate(0deg)`, `rotate(10deg)`) y animación al pasar el cursor.
    - Barra de progreso de rareza y estadísticas del mazo.
  - **Banner Escáner Hero:**
    - Tarjeta Obsidian (`#172231`) con retícula animada HUD (`.viewfinder-reticle`), titular, descripción y botón circular verde lima con icono de flecha.
- **Barra de Filtros y Ordenación (`.collectr-filter-bar`):**
  - Contenedor con scroll horizontal optimizado para móviles sin romper el layout.
  - Píldoras interactivas (`.filter-pill`): estados activo con acento verde lima y fondo sutil.
  - Desplegable de ordenación (`.filter-select`) para ordenar por relevancia, precio o nombre.
- **Tarjetas Coleccionables en Cuadrícula (`.card-item`):**
  - Contenedor de arte (`.card-artwork-wrapper`) con relación de aspecto coleccionable `63 / 88`.
  - Capa de brillo holográfico (`.card-holo-sheen`) con gradiente angular animado para cartas foil/holo.
  - Badges superpuestos: `.badge-lang` (idioma de la carta), `.badge-finish` (Holo, Reverse, 1st Ed) y `.possession-badge` (cantidad en mazo).
- **Detalle de Carta Coleccionable:**
  - Marco con reflejo dinámico (`.detail-card-wrapper` + `.holo-glare`).
  - Selector de Variante (`.variant-picker` / `.variant-pill`): muestra botones de acabado con precio en vivo por variante.
  - Selector de Idioma (`.lang-picker` / `.lang-pill`): permite conmutar el idioma de la carta (`EN`, `ES`, `JA`, `ZH-CN`, `ZH-TW`, `KO`, etc.) en vivo.
  - Selector de Condición (`.condition-picker` / `.condition-pill`): NM, LP, MP, HP con subtexto descriptivo.
  - Cuadrícula de Mercado (`.market-stats-grid`): tarjetas con Mínimo, Media y Máximo de mercado.
- **Hero Card de Portfolio (`.portfolio-hero-card`):**
  - Resumen visual en la pestaña Colección con valor total en EUR y USD, total de cartas, cartas únicas, acabados holo y desglose de idiomas.

### Iconografía (Heroicons v2):
- **Cero Emojis:** Todos los iconos de la UI provienen de [Heroicons v2](https://heroicons.com/) definidos en `js/icons.js` como SVGs vectoriales inline.
- **Acceso:** Vía `HEROICONS.<nombreIcono>` (ej. `HEROICONS.bolt`, `HEROICONS.magnifyingGlass`, `HEROICONS.camera`).
- **Resiliencia en Node.js:** En archivos compartidos con scripts de servidor (como `js/prices.js`), siempre se comprueba `typeof HEROICONS !== "undefined"`.

---

## 6. Reglas Críticas para Agentes al Modificar el Código

Cuando un agente trabaje en este proyecto, debe acatar estrictamente las siguientes directrices:

1. **Preservar la Arquitectura Zero-Build**:
   - **NO** añadir `npm`, `package.json`, `webpack`, `vite` ni transpiladores a menos que el usuario lo solicite expresamente.
   - Mantener las dependencias externas a través de CDNs estables.
2. **Respetar el Orden y Ámbito de Scripts**:
   - Las funciones y variables se declaran en el ámbito global (window) debido al orden de carga en `index.html`.
   - Si creas nuevas utilidades o módulos, añádelos respetando el flujo de dependencias y regístralos en `index.html`.
3. **Compatibilidad con Dispositivos Móviles**:
   - `getUserMedia` requiere HTTPS o `localhost` para funcionar. Recuerda esto si depuras el escáner.
   - Mantener los tamaños de botones, tap targets (mínimo 44x44px) y soporte para gestos táctiles.
4. **Validación de Reglas de Juego**:
   - Cualquier cambio en formatos de mazo debe reflejarse en `DECK_RULES` en [`js/deckbuilder.js`](js/deckbuilder.js).
   - Comprueba siempre excepciones de copias para tierras básicas (`BASIC_LANDS`) y energías (`BASIC_ENERGIES`).
5. **Idioma y Tono**:
   - La interfaz de usuario, placeholders, toasts y mensajes de error están en **Español** (`es`). Mantén la coherencia idiomática en las cadenas visibles.
6. **Integridad del OCR**:
   - Al ajustar el escáner, ten presente que procesar cada frame consume CPU en dispositivos móviles. Mantener `SCAN_INTERVAL_MS` entre 1000ms y 1500ms y utilizar el filtro Laplaciano de movimiento y la proyección del ROI en el canvas antes de pasar la imagen a Tesseract.
7. **Iconografía Profesional, Sin Emojis ni Adornos Gráficos**:
   - **NO** usar emojis ni adornos gráficos de destellos (como destellos o sus equivalentes vectoriales) en la UI (botones, cabeceras, badges, acciones, mensajes o estados vacíos), ni en la documentación o respuestas del agente. Usar siempre iconos limpios y funcionales de `HEROICONS` en `js/icons.js` estilizados con `.heroicon`, `.heroicon-sm`, etc. Evitar estrictamente destellos y adornos superfluos.

---

## 7. Cómo Ejecutar y Probar Localmente

Dado que es una aplicación estática con Web APIs (cámara y fetch):

```bash
# Opción 1: Python HTTP Server
python3 -m http.server 8000

# Opción 2: Node npx serve
npx serve .

# Opción 3: Abrir directamente en el navegador
open index.html
# (Nota: La cámara requiere servir bajo localhost o https://)
```

---

## 8. Puntos de Extensión Futuros (Backlog Recomendado)

Orden de prioridad sugerido: 1) Tendencias de precio (`avg7`/`avg30` de Cardmarket + histórico en `localStorage`), 2) Importador de mazos, 3) PWA, 4) más TCGs, 5) detección visual.

- **Soporte para más TCGs**: Incorporar **Yu-Gi-Oh!** (vía YGOProDeck API), **Disney Lorcana** (vía Lorcast API) o **One Piece TCG**.
- **Importador de Mazos**: Soporte para pegar listas en formato PTCGL (Pokémon TCG Live) y MTG Arena para poblar automáticamente el mazo.
- **PWA / Modo Offline**: Añadir `manifest.json` y Service Worker para instalación como aplicación nativa en iOS/Android y cacheo de vistas offline.
- **Detección por Coincidencia Visual / Hash**: Integración con algoritmos de comparación perceptual de arte de cartas para mejorar el reconocimiento en condiciones de baja iluminación.

---

## 9. Limitaciones Conocidas

- **Mazos antiguos**: los mazos guardados antes de añadir `supertype`/`subtypes` a las cartas Pokémon muestran métricas PKM/TRA/ENE a 0 hasta volver a añadir las cartas (las energías básicas sí se reconocen por nombre).
- **Histórico solo para cartas seguidas**: el trabajo diario registra únicamente cartas de la colección y los mazos; una carta que solo se busca no tiene gráfica. El histórico empieza el día que se activa el trabajo (no hay backfill).
- **Tendencia de Magic**: necesita ≥ 7 días de histórico (≥ 30 para d30). Pokémon usa las medias de Cardmarket y no depende del histórico propio.
- **Cron de GitHub**: se desactiva tras 60 días sin actividad en el repo; puede retrasarse unos minutos.
- **Dos monedas**: Cardmarket (EUR) y, en su defecto, TCGplayer (USD). No se convierten; los totales las muestran por separado.
- **Orden de resultados de TCGdex**: llega arbitrario (no cronológico), no hay fecha de lanzamiento en la lista.
- **Precio de TCGdex**: `trend` y `avg` de Cardmarket pueden diferir mucho en cartas poco vendidas; se usa `avg`.
- **Responsive verificado en**: 320, 360, 390, 412, 768, 980, 1024 y 1280 px, sin desbordes horizontales en las 7 vistas (Inicio, Buscar, editor, análisis, biblioteca, colección y detalle). Para repetirlo: cargar datos de prueba, redimensionar y comprobar que ningún elemento visible tiene `getBoundingClientRect().right > clientWidth`. Reglas que evitan los desbordes: `min-width: 0` en hijos flex/grid con texto, columnas `minmax(0, …)` y truncado con `text-overflow` en bloques (no en `inline`).
- **Escritorio en móvil**: si Chrome tiene «Sitio para ordenador», el ancho de página es ~980 px y se muestra el diseño de escritorio; `avisarModoEscritorio()` (app.js) lo detecta (táctil + pantalla ≤ 500 px + ancho ≥ 900 px) y muestra un aviso para desactivarlo.
- **Escapado**: todo texto de APIs/usuario que va a `innerHTML` debe pasar por `esc()` (definida en stats.js); ya se aplica en búsqueda, colección, editor y biblioteca de mazos.
- **Dos hojas de estilo**: `design.css` sobrescribe partes de `style.css` (p. ej. `.bottom-nav` quedó sin uso, `.search-container` y varios estilos del modal antiguo). Pendiente consolidarlas en una sola.
- **Pruebas automáticas parciales**: `node --test tests/*.test.mjs` (sin dependencias) cubre búsqueda, precios, colección, mazos, reglas y el ciclo de vida del escáner con una cámara simulada. El OCR y la interfaz se validan a mano en navegador.
- **SDK de TCGdex**: `card.list()` solo filtra con un objeto `Query`; con un objeto normal devuelve el catálogo entero. Las búsquedas van por REST (`tcgdexListar`, `tcgdexFichas`). Tampoco usar `setLang()` seguido de peticiones en paralelo: el idioma es global.
- **`.DS_Store` commiteado**: ya está en `.gitignore`, pero el archivo sigue en el repositorio; elimínalo con `git rm --cached .DS_Store`.
- **Nube sin probar contra Supabase real**: la lógica se probó con un cliente simulado; falta una prueba de extremo a extremo con un proyecto real.
- **Sin caché-busting**: los scripts no llevan versión en la URL; tras desplegar, el navegador puede servir un JS antiguo hasta recargar.
- **`agent.md` aún sin trackear** en git en el momento de esta revisión.
