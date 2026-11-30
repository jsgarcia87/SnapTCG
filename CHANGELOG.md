# Registro de Cambios (Changelog) — CardDex / SnapTCG

Todos los cambios notables de este proyecto se documentan en este archivo según los principios de [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/).

---

## [3.23.0] - 2026-11-30

### Carpetas (binders)
- Organiza la colección en **carpetas** con el nombre que quieras («Binder 1», «Cambios», «Hoja 3»…). Cada fila de la colección vive en una sola carpeta. Una carpeta existe mientras tenga cartas: se crea al asignarla y desaparece sola al vaciarse.
- En **Colección → Cartas**: chips «Todas · cada carpeta · Sin carpeta» con el número de cartas, y al elegir una carpeta, su resumen (cartas y valor en €).
- **Asignar**: desde la ficha de la carta (bloque plegable «Carpeta, precio de compra y alertas», con sugerencias de las carpetas que ya existen) o **al escanear**: la bandeja del escáner tiene un campo «Carpeta» que se aplica a todas las cartas al añadirlas (escanear una hoja de binder entera directamente a su carpeta).
- El CSV exporta e importa la columna `carpeta`.
- La carpeta se guarda junto a la carta, así que si activas «Colección pública» el nombre de las carpetas también se ve. No requiere cambios en la base de datos.

### Descartado a propósito
- **Cartas gradadas y producto sellado**: ni TCGdex ni Scryfall dan precios de cartas gradadas ni de sellado; un valor inventado sería peor que no tenerlo.

---

## [3.22.0] - 2026-11-28

### Completar colecciones por set
- Nueva pestaña **Sets** en Colección: cada set en el que tienes cartas, con barra de progreso y «tengo / total oficial» (más las secretas aparte). Totales de TCGdex (Pokémon) y Scryfall (Magic), en caché 7 días.
- Al abrir un set se ven **todas sus cartas**: las tuyas resaltadas y las que faltan atenuadas con la etiqueta «Falta». Filtros Todas / Me faltan / Tengo. Tocar una carta abre su ficha (tu copia si la tienes) para consultarla o añadirla.
- Las cartas se cuentan por número de coleccionista: la misma carta en otro idioma o acabado cuenta una vez, y «002» y «2» son la misma.

### Auditoría UX (prioridad media)
- **Cabecera móvil compacta**: logo, nombre y selector de juego en una sola fila (el selector muestra solo los iconos; el nombre sigue disponible para lectores de pantalla). Se recuperan unos 70 px en cada pantalla.
- **Filtros de Buscar plegados** en «Filtros y orden», con el número de filtros activos.
- Las etiquetas de acabado en los resultados solo aparecen si la carta **no existe en versión normal** (antes casi todas decían «Rev Holo»).
- **Mazo vacío con guía**: explica cómo añadir cartas y tiene el botón «Buscar cartas para este mazo».

---

## [3.21.0] - 2026-11-28

### Ficha de carta (auditoría UX, prioridad alta)
- **Barra fija** al pie de la ficha con **selector de cantidad** (1–99), «Añadir» y «Al mazo»: siempre visible, sin desplazarse. Añadir varias copias es una sola escritura.
- «Precio de compra y alertas» pasan a un bloque **plegable**; se abre solo si la carta ya tiene coste o seguimiento.
- Mínimo / Media / Máximo: solo se muestran las cifras que da la fuente (Cardmarket no publica máximo); si solo queda la media, el recuadro se oculta porque repetía el precio.
- La gráfica de precio sube junto al resto de la información de mercado.
- Corregido en escritorio: el botón de cerrar ocupaba una celda de la cuadrícula y descolocaba imagen e información.

### Colección en pestañas (auditoría UX, prioridad alta)
- Pestañas **Cartas** (por defecto), **Análisis** y **Cuenta**. En «Cartas»: valor total y ganancia, frescura de los precios, buscador y lista; los filtros y el orden van en un bloque plegable que indica cuántos hay activos. En «Análisis»: estadísticas, dónde está tu valor y evolución. En «Cuenta»: inicio de sesión o cuenta, compartir y CSV. `#cuenta` abre directamente esa pestaña.
- Quitada la línea de estado repetida (ya está en la cabecera).

---

## [3.20.0] - 2026-11-28

### Escáner continuo a pantalla completa (auditoría UX, prioridad crítica)
- El escáner ocupa toda la pantalla (antes iba incrustado bajo el buscador y la barra inferior tapaba el visor). En escritorio se abre como panel centrado.
- **Escaneo continuo con bandeja**: cada carta leída se identifica sin salir de la cámara (búsqueda + número de coleccionista + comparación de diseño) y se suma a una bandeja con miniatura, edición, acabado, precio y cantidad (− / +). Total de cartas y valor en la cabecera de la bandeja.
- **Varias copias de la misma carta**: dos lecturas seguidas de la misma carta en menos de 2,5 s cuentan como una (la carta sigue en el visor); al retirarla y poner otra copia, se suma.
- Si la edición no está clara, la fila se marca «Revisa la edición». Al tocar una fila se abre una hoja para elegir la edición entre las candidatas, cambiar el acabado, ver la ficha completa o quitarla.
- **«Añadir N a la colección»** guarda toda la bandeja de una vez (nueva `collectionAddBatch`: una sola escritura en local o en la nube) y lleva a la Colección.
- La bandeja se conserva al cerrar el escáner y al recargar la pestaña, hasta que se añade o se vacía; al cerrar con cartas pendientes se avisa.
- El botón **Atrás** de Android cierra el escáner en vez de salir de la app.

---

## [3.19.0] - 2026-11-28

### Auditoría UX/UI: arreglos rápidos
- **Contraste WCAG AA en todo el texto** (comprobado de forma automática en Inicio, Buscar, ficha, Colección, Mazos y modo Magic, móvil y escritorio: 0 fallos). Precios en texto principal (antes lima sobre blanco, 1,34:1); subidas `#3F6212` y bajadas `#B91C1C` (antes 1,74:1 y 2,77:1); enlaces de acción en verde oscuro; texto secundario `#5B5C78` sobre fondos claros y `#B8B9CC` sobre fondos oscuros; texto del selector Magic activo en azul oscuro sobre salmón.
- **Ficha técnica legible**: los chips (idioma, rareza, edición, tipo) tenían estilos vacíos y se leían pegados.
- **El Inicio ya no se sale por la derecha** en móvil (medía 432 px en una pantalla de 390).
- Quitado el selector Todos / 30 días / 7 días del Inicio, que no hacía nada.
- Quitado el banner «Escanea una carta» del Inicio: repetía la llamada a escanear y prometía detectar rarezas.
- Mazos: el botón «Nuevo» deja de ir en rojo (no es una acción destructiva).
- Etiqueta de acabado «Normal» legible sobre la imagen de la carta.

---

## [3.18.1] - 2026-11-28

### Listo para el servidor propio (sin aplicar)
- `docs/DESPLIEGUE.md`: lista de lanzamiento paso a paso.
- `scripts/build-dist.sh`: genera `dist/` solo con los archivos públicos; avisa si falta el email de contacto o las huellas de `assetlinks.json`.
- `deploy/htaccess` (Apache) y `deploy/nginx.conf`: HTTPS obligatorio, cabeceras de seguridad (CSP con `frame-ancestors`, HSTS, permisos de cámara), MIME del manifiesto y sin caché para HTML, service worker y manifiesto.
- `deploy/assetlinks.json`: plantilla de Digital Asset Links (antes en `docs/`).
- `supabase/templates/`: correos en español con la marca, y `scripts/supabase-go-live.sh`, que aplica dominio, SMTP, límite de correos, plantillas y apertura de registros en un solo paso (con modo de prueba).
- Registros de Supabase **cerrados** de nuevo hasta el lanzamiento.

---

## [3.18.0] - 2026-11-28

### Cuentas para todos
- **Cualquiera puede crear una cuenta** con su email (enlace sin contraseña). Sin sesión, la colección, el seguimiento y los mazos se guardan en el dispositivo; al iniciar sesión se suman a la cuenta (cantidades y coste medio) y se borran del dispositivo.
- **Colección privada por defecto.** Nueva tabla `profiles` con la opción «Colección pública»; la colección y su histórico de valor solo son visibles para su dueño o, si la hace pública, para quien tenga el enlace `?u=<id>#coleccion`. Ya no hay una colección pública por defecto (se elimina `PUBLIC_OWNER_ID`).
- **Borrar mi cuenta** desde la app (Colección → Tu cuenta) y página web `borrar-cuenta.html`, como exige Google Play. Función `delete_my_account()` (borra el usuario y todos sus datos en cascada; solo para usuarios autenticados).
- Panel **Tu cuenta**: email, interruptor de colección pública, copiar/compartir enlace, cerrar sesión y borrar cuenta. El seguimiento de cartas ya funciona sin sesión.
- Política de privacidad actualizada.

### Interfaz
- Quitados los selectores de juego repetidos en Buscar y en el editor de mazos (el de la cabecera está siempre visible).
- **Botón flotante «Escanear»** siempre visible en móvil (se oculta en Buscar, con el escáner abierto o con una ficha abierta).

### Base de datos
- `supabase/schema.sql`: `profiles`, `private.is_public_collection()`, nuevas políticas de lectura de `collection` y `collection_value_history`, y `public.delete_my_account()`. Registros activados en Supabase.

---

## [3.17.0] - 2026-11-27

### Preparación para Android / Google Play
- **PWA instalable**: `manifest.webmanifest` (nombre, colores de marca, iconos normales y *maskable*, accesos directos a Escanear y Colección) y `sw.js` (abre sin conexión; red primero para no servir versiones viejas; no toca APIs ni Supabase). Sin errores de instalabilidad en Chrome.
- **Política de privacidad** (`privacidad.html`) y aviso de marcas («no afiliada a Nintendo, The Pokémon Company ni Wizards of the Coast») en el pie de la app.
- **Recursos de la ficha**: icono 512×512 y gráfico destacado 1024×500 en `store/`.
- **Guía de publicación** (`docs/PLAY_STORE.md`): empaquetado TWA con PWABuilder, verificación de dominio, textos de la ficha, formulario de seguridad de datos y clasificación de contenido. Plantilla `docs/assetlinks.example.json`.
- Avatar de la barra lateral: «CD» → «KL».

---

## [3.16.0] - 2026-11-27

### Selectores de juego
- Los selectores Pokémon / Magic (cabecera, buscador y editor de mazos) usan ahora la **Poké Ball** y el **símbolo de planeswalker** en lugar de iconos genéricos. Van como `<symbol>` en `index.html`; los originales están en `img/icons/`.

---

## [3.15.1] - 2026-11-27

### Ajustes de marca
- Logo más grande (64 px en escritorio, 52 px en móvil) y nombre a 24 px.
- Cabecera, barra lateral y barra inferior pasan de blanco a Bright Snow `#F9F8F8`; las tarjetas siguen en blanco para mantener el contraste con el lienzo.

---

## [3.15.0] - 2026-11-27

### Marca: Kard Lume
- La aplicación pasa a llamarse **Kard Lume**. Nuevo logo (`img/`) en la cabecera, la barra lateral y como favicon / icono de iOS.
- Nueva paleta: Green Yellow `#AFF33F`, Prussian Blue `#0F172A`, Sweet Salmon `#EB9486` (acento de Magic, antes violeta), Lavender Grey `#7E7F9A` y Bright Snow `#F9F8F8`. El texto secundario usa una versión más oscura de Lavender Grey para mantener el contraste AA.
- Título, metadatos (`theme-color`, Open Graph), textos de la interfaz, nombre del CSV exportado (`kardlume-coleccion-AAAA-MM-DD.csv`) y documentación actualizados.
- Se mantienen las claves de `localStorage` (`snaptcg_*`) y el nombre del repositorio para no perder datos ni romper enlaces.

---

## [3.14.0] - 2026-11-21

### Privacidad
- **El precio de compra ya no es público.** La colección es de lectura pública y el coste se guardaba dentro de cada fila (cualquiera podía leerlo por la API). Ahora vive en la tabla privada `collection_cost` (RLS solo para el dueño) y nunca se publica en `collection`.

### Análisis y datos
- **Dónde está tu valor**: concentración (peso de tus 5 cartas más valiosas), reparto por juego, edición, rareza e idioma, y qué cartas han movido más tu valor en 7 días (en €).
- **Exportar CSV** (separador `;`, coma decimal, abre bien en Excel en español) e **Importar CSV** de ficheros exportados por CardDex (necesitan `juego` e `id`; suma a la colección con confirmación previa, máx. 500 filas).
- **Aviso de precios viejos** en el Inicio si los precios guardados tienen 2 o más días (señal de que el job diario ha fallado).
- **Enlaces a Cardmarket y TCGplayer** en la ficha de carta.
- La ficha aclara que el precio es de referencia de mercado y que el estado (NM, LP…) no lo modifica.
- Cartas sin precio: se avisa de cuántas quedan fuera del total.

### Base de datos
- `supabase/schema.sql`: tabla `collection_cost` (privada).

---

## [3.13.0] - 2026-11-21

### Control del valor de la colección
- **Precio de compra y ganancia/pérdida**: cada carta puede llevar su coste (€ por carta; al sumar copias a otro precio se guarda la media ponderada). Se muestra ganancia/pérdida por carta, en la colección y en el Inicio, avisando de cuántas cartas no tienen coste.
- **Un solo total en euros**: las cartas en dólares se convierten con el tipo de cambio del BCE (Frankfurter, caché de 12 h). El histórico guarda `eur_all` con el cambio de cada día. El total indica cuánto se convirtió y a qué cambio.
- **Seguimiento y alertas**: «Seguir» cualquier carta (la tengas o no) con precio objetivo de bajada/subida; el Inicio muestra las alertas activas y los movimientos de 7 días mayores que un umbral configurable. Las alertas son dentro de la app, sin notificaciones externas.
- El valor total usa el precio de la **variante elegida** (antes usaba siempre el precio base). El job diario ya no deja `variantPrices` obsoletos y usa el mismo precio activo para el histórico.

### Corregido
- El Inicio mostraba cifras de ejemplo inventadas (12.840 €, +12,8 %, «Rendimiento estimado» = valor × 1,05, mazo Lugia VSTAR, «Rareza 82 %»). Ahora solo muestra datos reales o vacíos.
- «Lo que más se mueve» solo mostraba las subidas; ahora ordena por variación absoluta.

### Base de datos
- `supabase/schema.sql`: tabla `watchlist` (RLS, privada) y columnas `eur_all` y `fx` en `collection_value_history`.

---

## [3.12.0] - 2026-11-21

### Escáner: reconocimiento de la carta completa
- Antes solo se leía la franja del título y la búsqueda devolvía todas las ediciones. Ahora, al leer el nombre, se captura la **carta entera** del marco de cámara.
- Se lee el **número de coleccionista** (franja inferior, p. ej. `025/165`) con OCR propio.
- Se compara el **diseño** de la foto con las imágenes oficiales de los candidatos (correlación cruzada normalizada sobre una miniatura en grises, `js/cardmatch.js`). Los resultados se reordenan por parecido y número; si hay una ganadora clara, se abre su ficha directamente.
- Fotos de galería: solo reordenan los resultados, nunca abren una carta automáticamente (no van encuadradas).
- El marco muestra ahora también la franja del número.

---

## [3.11.0] - 2026-11-09

### Corregido
- **Colección**: cada fila se identifica por carta + variante + estado + idioma; antes la misma carta en Normal y Holo se fundía en una sola. Las filas antiguas se migran al iniciar sesión. `scripts/update-prices.mjs` adaptado a la nueva clave.
- **Mazos**: el límite de copias se cuenta por nombre de carta (suma de todas las impresiones). Editar un mazo guardado ya no lo modifica hasta pulsar Guardar.
- **Precios**: eliminados los mínimos y máximos de mercado estimados; si la fuente no los da, se muestra «—».
- **Rendimiento**: el histórico de valor de la colección se pide a Supabase como máximo cada 5 minutos.

### Seguridad
- Content-Security-Policy en `index.html` y scripts de CDN con versión exacta e `integrity` SHA-384 (Tesseract 5.1.1, SDK TCGdex 2.9.0, Supabase 2.58.0). Los handlers de colección usan claves codificadas.

---

## [3.10.1] - 2026-11-01

### Limpieza y Estandarización Visual
- **Eliminación Total de Adornos Gráficos de Destellos y Emojis**:
  - Sustituidos los iconos de destellos en la interfaz por iconos limpios y representativos:
    - Botones de juego de Magic: The Gathering actualizados con el icono `rectangleStack` (baraja de cartas) en cabecera, buscador y editor de mazos.
    - Placeholder de descubrimiento (`#discovery-view`) actualizado con `magnifyingGlass` de 48px en lugar del adorno de destellos.
    - Badges de acabado holográfico (`holo`, `foil`) y píldoras de filtrado saneados sin adornos gráficos superfluos, manteniendo solo etiquetas de texto limpias y estilizadas.
    - Eliminado el icono `sparkles` de `HEROICONS` en `js/icons.js`.
  - Verificada la ausencia total de caracteres emoji en todo el código fuente y documentación.
  - Actualizadas las directrices en `agent.md` con prohibición estricta de emojis y adornos gráficos de destellos en interfaz, código y respuestas.

---

## [3.10.0] - 2026-10-15

### Corregido y Optimizado
- **Reubicación de la Barra de Selección de Idioma fuera del Visor de Cámara**:
  - Trasladado `<div class="scanner-lang-bar">` fuera de `.scanner-container` en `index.html`. En dispositivos móviles portrait, las 4 píldoras de idioma envolvían en dos filas superponiéndose directamente sobre la región de interés (`#scanner-header-roi`) y tapando el título de la carta física.
  - Actualizadas las reglas CSS en `css/style.css` y `css/design.css` para posicionamiento relativo centrado con margen inferior limpio, dejando el visor de la cámara 100% despejado.
- **Enfoque Continuo y Tap-to-Focus en WebRTC (`js/scanner.js`)**:
  - Incorporada la restricción de hardware `focusMode: "continuous"` en la solicitud `navigator.mediaDevices.getUserMedia` y en `track.applyConstraints()`, resolviendo el problema de desenfoque e imagen borrosa en cámaras móviles al sostener cartas a corta distancia (~10-15 cm).
  - Implementado sistema de toque para enfocar (`Tap-to-Focus`) interactivo sobre el visor: pulsar sobre la carta reorienta el enfoque mediante `pointsOfInterest` y despliega un anillo visual pulsante (`.scanner-focus-ring`) con estética Verde Lima Eléctrico (`#AFF33F`).
- **Validación Alfabética e Ideográfica Estricta en OCR (`hasCardLetters`)**:
  - Implementada comprobación estricta que exige al menos una letra latina (`[a-zA-ZáéíóúñüÁÉÍÓÚÑÜ]`) o ideograma CJK (`[\u4E00-\u9FFF\u3400-\u4DBF\u3040-\u309F\u30A0-\u30FF\uAC00-\uD7AF]`) en cualquier candidato de texto OCR.
  - Descarte radical de lecturas espurias compuestas exclusivamente por dígitos o barras (ej. `"1"`, `"120"`, `"1/160"`), impidiendo falsos positivos donde la app buscaba erróneamente cartas número `#1`.
  - Soporte multilingüe completo para tokens de salud: ahora filtra `PS` (Puntos de Salud en español y portugués), `PV` (francés e italiano) y `KP` (alemán), además de `HP`.
  - Limpieza de dígitos aislados en extremos (ej. `"120 Zeraora"` -> `"Zeraora"`, `"Zeraora 120"` -> `"Zeraora"`).
- **Protección de Consulta por Número de Coleccionista (`js/api.js`)**:
  - `normalizarNombrePokemon` ahora elimina tokens `PS`, `PV`, `KP` y números aislados residuales, garantizando que búsquedas de cartas en español (como *Zeraora 120 PS*) busquen limpiamente *Zeraora*.
  - La consulta fallback por `collectorNum` en `buscarPokemon` ahora exige obligatoriamente un nombre base de carta válido (`baseName.length >= 2`) o un formato fraccionario explícito manual (`X/Y`), evitando la descarga masiva de todas las cartas `#1` de múltiples colecciones ante lecturas parciales.

---

## [3.9.0] - 2026-10-14

### Corregido y Optimizado
- **Revisión Integral y Optimización del Motor OCR (`js/scanner.js`)**:
  - **Calibración del Filtro Laplaciano de Movimiento (`MOTION_THRESHOLD = 65`)**:
    - Reducido el umbral de varianza de 130 a 65 para evitar rechazos falsos en cartas con fondos lisos, cartas holográficas o iluminación tenue donde la varianza del título oscilaba entre 70 y 120.
  - **Segmentación Multi-Línea Adaptativa (`PSM.AUTO`)**:
    - Reemplazado `PSM.SINGLE_LINE` por `(Tesseract.PSM && Tesseract.PSM.AUTO) || '3'` en el worker latino. Esto permite a Tesseract segmentar correctamente el encabezado en líneas independientes (evolución, nombre y HP) en lugar de colisionar todas las líneas horizontalmente.
  - **Inversión Automática de Polaridad de Fondo para Cartas Oscuras y Full-Art**:
    - `preprocessCanvas` analiza ahora la proporción de píxeles oscuros. Si el fondo es oscuro (>50% de píxeles), invierte la binarización para entregar a Tesseract siempre texto negro sobre fondo blanco puro, garantizando el reconocimiento en cartas de tipo Oscuridad, full-art y rarezas secretas.
  - **Ampliación de Whitelist de Caracteres**:
    - Incorporados los caracteres `&`, `/`, `:`, `.`, `,`, `!` al `tessedit_char_whitelist` para admitir cartas Tag Team (`Pikachu & Zekrom`), números de coleccionista (`025/165`), nombres con dos puntos (`Type: Null`), iniciales (`Mr. Mime`) y entrenadores exclamativos.
  - **Persistencia de Candidatos Multi-Pase**:
    - `recognizeRoiText` mantiene la mejor lectura acumulada entre el Pase 1 (Otsu) y el Pase 2 (contraste), evitando que un resultado moderado del primer pase se descarte si el segundo no arroja texto.
  - **Escalado de Resolución para Recortes Bajos**:
    - Si el recorte de la cámara tiene una altura inferior a 140px (fotogramas 720p o cámaras frontales), se reescala suavemente con interpolación bilineal hasta 160px para situar los caracteres en la altura de fuente óptima de Tesseract.
  - **Limpieza de Tokens Evolutivos Internacionales (`cleanOcrText`)**:
    - Añadidos términos en español (`Básico`, `Basico`), alemán (`Basis`), italiano/francés (`Base`, `Niveau`, `Phase`) al filtro de descarte para que las cartas básicas españolas se busquen por su nombre limpio y no como "Básico Pikachu".
  - **Protección de Carga CDN de Tesseract y Normalización de Galería**:
    - Bucle de espera asíncrono para verificar la disponibilidad de `window.Tesseract` antes de inicializar el worker.
    - Escalado de fotos de alta resolución subidas desde galería (12MP–48MP) a un ancho máximo de 1200px para prevenir cuelgues de memoria WebAssembly.

---

## [3.8.0] - 2026-10-14

### Añadido
- **Adaptación Visual Completa al Diseño Oficial de Figma (CardDex Pro)**:
  - **Paleta Cromática y Tokens de Alta Gama**:
    - Fondo de lienzo ultra limpio en blanco roto (`#F8FAFC`).
    - Tarjetas de contenido en blanco puro (`#FFFFFF`) con bordes sutiles (`#E2E8F0`) y sombras de elevación suaves.
    - Tarjetas de contraste hero en Obsidian Oscuro / Midnight Slate (`#172231`).
    - Color de acento primario Verde Lima Eléctrico (`#AFF33F`, RGB `175, 243, 63`) con texto de contraste oscuro (`#0F172A`).
  - **Nueva Cabecera Global de Escritorio (`.app-header`)**:
    - Emblema estilizado CardDex con tipografía geométrica e indicador de versión.
    - Barra de búsqueda rápida integrada con indicador de atajo de teclado `⌘K` (`Ctrl+K`).
    - Conmutador directo de juego activo (Pokémon / Magic).
    - Botón de acción destacado `+ Añadir carta` en verde lima eléctrico con apertura directa al buscador.
  - **Arquitectura de Navegación Dual Unificada (`.main-nav`)**:
    - Barra lateral izquierda (sidebar) en pantallas de escritorio (`min-width: 900px`) con cabecera de navegación, enlaces con píldora de acento lima activa, tarjeta promocional de escáner en obsidian (`#172231`) y ficha de perfil de usuario.
    - Transformación fluida en barra de navegación inferior en dispositivos móviles preservando los mismos IDs y listeners de eventos.
  - **Nuevo Dashboard de Inicio (`js/home.js`)**:
    - **Cabecera de Bienvenida**: Píldora de estado `MI COLECCIÓN`, saludo personalizado `Hola. Todo bajo control.`, subtítulo explicativo y selector de rango temporal (`Todos`, `30 días`, `7 días`).
    - **Fila 1 (3 Tarjetas de Métricas)**:
      - Tarjeta Hero Oscura (`#172231`): Valor total de colección con badge de tendencia a 7 días y barra de acción lima.
      - Tarjeta Total Cartas: Conteo total y desglose proporcional con barra de progreso segmentada en colores y leyenda por tipos.
      - Tarjeta Rendimiento Estimado: Porcentaje de rentabilidad y curva de tendencia SVG suavizada.
    - **Fila 2 (Columnas Centrales)**:
      - Columna izquierda «Lo que más se mueve»: Ranking con badges numéricos (`01`, `02`, `03`), miniaturas de cartas, minibarritas de rendimiento lima, cotización actual y badges de tendencia.
      - Columna derecha «Mazo activo»: Vista previa con abanico 3D de cartas en perspectiva (`.fanned-cards`), barra de progreso de rareza y estadísticas del mazo.
    - **Fila 3 (Pie de Dashboard)**:
      - Banner Hero Escáner Oscuro (`#172231`): Retícula de visor de cámara HUD con pulso luminoso, descripción persuasiva y botón circular verde lima con flecha para escaneo inmediato.
      - Columna derecha «Últimas cartas añadidas»: Carrusel de actividad reciente con miniaturas y precios.
  - **Armonización Estilística de Vistas Internas (Colección, Mazos, Escáner y Modal)**:
    - **Pestaña Colección (`#tab-collection`)**: Portfolio Hero Card adaptado a Obsidian Oscuro (`#172231`) con tipografía de alto contraste, desglose de estadísticas en chips con borde sutil, tarjetas de análisis de evolución del portfolio con gráficos en verde lima (`#AFF33F`) y barra de filtros estilo Collectr.
    - **Pestaña Editor de Mazos (`#tab-deck`)**: Selector de subpestañas (`.pill-switcher`) en blanco puro con píldora activa oscura, chips de estadísticas del mazo con cifras destacadas en 20px, barra de progreso con llenado lima, botones de acción primarios de alto impacto (`#AFF33F`), filas de cartas en mazo y tarjetas de mazos guardados con transiciones suaves.
    - **Escáner Activo de Cámara (`#tab-scanner`)**: Visor de cámara en Obsidian `#172231`, esquinas de encuadre en verde lima eléctrico (`#AFF33F`), retícula ROI para título con línea láser animada, píldoras de idioma del escáner en obsidian con activación lima y botón de disparo manual de captura.
    - **Modal de Detalle de Carta (`#card-detail-modal`)**: Selectores de variantes interactivas (`.variant-pill`) con cotizaciones actualizadas, selector de idioma (`.lang-pill`), selector de condición (`.condition-pill`) y cuadrícula de estadísticas de mercado (mínimo, media, máximo).
  - **Atajo Global de Teclado (`⌘K`)**:
    - Registrado listener global en `js/app.js` para enfocar de forma instantánea el campo de búsqueda rápida al pulsar `⌘K` en macOS o `Ctrl+K` en Windows/Linux.

---

## [3.7.0] - 2026-10-14

### Añadido
- **Integración y Coexistencia del SDK Oficial TCGdex (`@tcgdex/sdk@2`)**:
  - **Carga Global en Shell (`index.html`)**: Incorporado el bundle de navegador oficial `tcgdex.browser.global.min.js` (~8.9 KB minificado) vía CDN de jsDelivr manteniendo la arquitectura Zero-Build sin bundlers ni compiladores.
  - **Singleton Global y Sincronización de Idioma (`js/api.js`)**: Instanciación segura de `window.tcgdexClient = new TCGdex("es")` con TTL de caché configurado en 3600 segundos y helpers `normalizeTCGdexSDKLang` y `sincIdiomaTCGdexSDK` que mantienen sincronizado el idioma del SDK cuando el usuario cambia el selector de idioma en la búsqueda (`js/app.js`) o el escáner (`js/scanner.js`).
  - **Arquitectura Híbrida de Coexistencia Resiliente**:
    - **Hidratación y Búsqueda por Coleccionista (`pokemonTCGdexLocalId`)**: Intenta listar cartas mediante `tcgdexClient.card.list({ localId })` y obtener fichas individuales con `tcgdexClient.card.get(id)`, recurriendo automáticamente a peticiones directas REST `fetchJSON` con reintentos si el SDK no está disponible o la conexión falla.
    - **Búsqueda por Idioma Específico (`pokemonTCGdexLang`)**: Consulta híbrida mediante `tcgdexClient.card.list({ name })` e hidratación concurrente con `runPool`.
    - **Hidratación de Precios de Pokémon (`js/prices.js`)**: `hidratarPrecioPokemon` prioriza `tcgdexClient.card.get(id)` para cargar precios oficiales con caché local antes de recurrir a REST directo.
    - **Preservación de la Escalera de Búsqueda de Alto Rendimiento**: La consulta masiva en inglés conserva GraphQL (`/v2/graphql`) para obtener hasta 100 cartas en una única ida y vuelta de red, combinada con la normalización de nombres base, números de coleccionista y respaldo internacional.
  - **Nuevos Métodos de Utilidad del SDK**:
    - `obtenerCartaTCGdexSDK(cardId, lang)`: Ficha completa tipada de carta con precios normalizados.
    - `obtenerCartaAleatoriaSDK(lang)`: Acceso al endpoint aleatorio `/random/card` del SDK.
    - `obtenerSetTCGdexSDK(setId, lang)`: Consulta de metadatos y cartas de una expansión o set.

---

## [3.6.0] - 2026-10-13

### Añadido
- **Escalera de Búsqueda Resiliente con Fallbacks Multi-Nivel en la API (`js/api.js`)**:
  - **Detección y Búsqueda por Número de Coleccionista (`extraerNumeroColeccionista` / `pokemonTCGdexLocalId`)**:
    - Reconoce patrones de número de carta tipo `025/165` o `25/102`.
    - Si el nombre escaneado contiene número de coleccionista o falla la búsqueda por texto, consulta directamente por `localId` en TCGdex e hidrata precios con `runPool`.
    - Da máxima prioridad en la ordenación (`ordenarPorRelevancia`) a las cartas cuyo número coincide exactamente con el escaneado.
  - **Normalización y Extracción de Nombre Base (`normalizarNombrePokemon`)**:
    - Si la búsqueda exacta falla (p. ej. "Charizard VSTAR" frente al nombre español de TCGdex "Charizard V-ASTRO"), elimina sufijos de mecánicas (`VSTAR`, `VMAX`, `V`, `ex`, `EX`, `GX`, `BREAK`, `Prime`, `LV.X`, `Tag Team`) y reintenta con el nombre base ("Charizard").
  - **Fallback Internacional Translingüe**:
    - Si la carta no se localiza en el idioma activo (p. ej. carta escaneada en inglés mientras el filtro está en español, o viceversa), el sistema recurre a la base de datos en inglés y preserva los resultados.
    - Notificación informativa contextual (`showDeckToast`) indicando el idioma de respaldo.
  - **Búsqueda Resiliente en Magic: The Gathering**:
    - Limpieza de palabras de tipo de criatura/hechizo (`Creature`, `Sorcery`, `Instant`, `Legendary`, etc.) y búsqueda general tolerante a fallos en Scryfall.

### Corregido
- **Corrección de Prioridad de Línea de Título en OCR (`js/scanner.js`)**:
  - `getBestLine` ahora ejecuta `cleanOcrText` en cada línea candidata antes de evaluarla, descartando textos de encabezado genéricos como "Basic", "Stage 1", "Fase 2", "1阶", etc.
  - Puntuación de líneas ponderada por longitud útil de texto (`confidence + lenBonus`) para evitar que tokens o letras aisladas superen al nombre de la carta.
- **Ajuste de Umbrales de Confianza OCR**:
  - Reducidos los umbrales excesivamente restrictivos (`MIN_CONF_PASS1 = 38`, `MIN_CONF_PASS2 = 30`, `MIN_CONF_CJK = 30`) para permitir lecturas en cámaras móviles con iluminación moderada.
- **Ampliación de Margen de la Región de Interés (ROI)**:
  - Añadido margen de seguridad dinámico (+12% horizontal, +20% vertical) en `extractHeaderRoi` para evitar que el título de la carta quede cortado si la carta se inclina levemente.
  - Fallback en captura manual (`capturarYProcesar`) a la franja superior del 35% del fotograma si la ROI estrecha no arroja texto.
- **Prevención de Filtrado Accidental en Resultados de Fallback (`js/app.js`)**:
  - `filterAndSortCards` ahora preserva las cartas devueltas por fallback lingüístico en lugar de descartarlas a lista vacía.

---

## [3.5.0] - 2026-10-13

### Añadido
- **Soporte Multilingüe Completo en el Escáner de Cámara (Chino, Japonés, Coreano)**:
  - **Modelos Lingüísticos Especializados Tesseract.js**:
    - **Chino (`chi_sim + chi_tra + eng`)**: Reconocimiento en paralelo de caracteres Hanzi Simplificados (China continental) y Tradicionales (Taiwán, Hong Kong) junto a sufijos latinos de cartas Pokémon ("ex", "V", "VMAX", "VSTAR", "GX").
    - **Japonés (`jpn + eng`)**: Soporte para kanji y silabarios kana (Hiragana y Katakana).
    - **Coreano (`kor + eng`)**: Soporte para caracteres hangul y jamo.
    - Carga asíncrona optimizada de modelos `4.0.0_fast` con barra de progreso de descarga y caché permanente en IndexedDB.
  - **Selector Rápido de Idioma en el Escáner (`.scanner-lang-bar`)**:
    - Píldoras interactivas en pantalla (`Auto (EN/ES)`, `中文 (ZH)`, `日本語 (JA)`, `한국어 (KO)`).
    - Sincronización bidireccional inmediata con los filtros de búsqueda Collectr (`syncScannerLanguage` / `setScannerLanguage`).
  - **Sanitización y Limpieza de Caracteres CJK (`cleanOcrText`)**:
    - Soporte de rangos Unicode de ideogramas (`\u4E00-\u9FFF`, `\u3400-\u4DBF`, `\u3040-\u30FF`, `\uAC00-\uD7AF`).
    - Eliminación de prefijos/sufijos de HP y fases evolutivas en chino y japonés (`基础`, `1阶`, `たね`, `血量`, etc.).
    - Umbral de longitud adaptado a ideogramas (permite nombres válidos de 2 caracteres como 耿鬼 o 快龙).
  - **Búsqueda Automática Inteligente por Ideogramas en `js/api.js`**:
    - Si el texto escaneado o introducido contiene caracteres chinos (`/[\u4E00-\u9FFF]/`), `buscarPokemon` consulta automáticamente en paralelo `zh-cn` y `zh-tw` incluso con el filtro general en "Todos" (`all`).
    - En Magic: The Gathering, `buscarMagic` busca por `printed:"[nombre]"` si la resolución fuzzy en inglés no encuentra la carta.

### Corregido
- **Error `updateCollectionButton is not defined`**:
  - Eliminada doble declaración `let collectionFilter` en `js/cloud.js` que provocaba un fallo de sintaxis en el intérprete del navegador e impedía que `cloud.js` exportase sus funciones.
  - Blindada la llamada en `abrirDetalle` con comprobación condicional segura `typeof updateCollectionButton === "function"`.

---

## [3.4.0] - 2026-10-13

### Añadido
- **Escáner de Cámara Profesional de Nueva Generación**:
  - **Algoritmo de Binarización Adaptativa Otsu (`computeOtsuThreshold`)**:
    - Preprocesamiento matemático en Canvas puro (`getImageData`) que calcula el umbral óptimo de binarización sin dependencias pesadas de WASM.
    - Elimina completamente reflejos parásitos de cartas holográficas, brillos directos, sombras y fondos coloreados.
  - **Filtro Laplaciano de Nitidez y Movimiento en Tiempo Real (`calculateSharpness`)**:
    - Aplica un operador diferencial discreto 3x3 para medir la varianza de gradientes en el fotograma.
    - Si el usuario mueve la mano o la cámara desenfoca (varianza < 130), el estado muestra en ámbar *"MANTÉN LA CARTA QUIETA"* y salta la ejecución del OCR.
    - Evita recalentamiento de CPU y ahorra batería drásticamente en dispositivos móviles.
  - **Estrategia Multi-Pase de Reconocimiento OCR**:
    - **Pase 1 (Otsu)**: Binarizado blanco/negro de alta confianza para texto nítido sobre arte brillante.
    - **Pase 2 (Contraste Normalizado)**: Fallback para gradientes sutiles o tipografías oscuras.
  - **Proyección Geométrica Exacta de la Región de Interés (ROI)**:
    - Mapeo matemático entre el recuadro visual en pantalla y las coordenadas nativas del video stream considerando la escala y desfase de `object-fit: cover`.
    - Solo recorta y analiza la franja superior de la carta donde reside el nombre.
  - **Controles de Hardware de Cámara**:
    - **Linterna / Torch (`toggleLinterna`)**: Detección de `track.getCapabilities().torch` con botón de activación directa para escanear en interiores con poca luz.
    - **Cambio de Cámara (`cambiarCamara`)**: Alternancia entre cámara trasera (`environment`) y delantera (`user`).
    - **Botón de Cierre Rápido (`detenerEscaner`)**: Icono `xMark` para salir del modo escáner sin desconfigurar la vista.
  - **Subida y Análisis de Fotos desde Galería (`procesarImagenArchivo`)**:
    - Soporte completo para seleccionar fotos existentes desde la biblioteca del dispositivo mediante `<input type="file">`.
  - **Feedback Auditivo y Háptico Inmediato**:
    - **Chime Sintetizado Web Audio API (`playSuccessChime`)**: Genera un tono de confirmación ascendente (880Hz -> 1320Hz) sin necesidad de descargar archivos de audio externos.
    - **Vibración Táctil (`triggerHaptic`)**: Pulso doble (`[45, 30, 45]ms`) en dispositivos móviles compatibles.
  - **Rediseño UI del Escáner (Estilo TCG Pro 63:88)**:
    - Marco de proporción estándar de carta coleccionable con 4 esquinas de enfoque en color neón `--primary`.
    - Recuadro objetivo *"ÁREA DEL NOMBRE"* con haz láser animado continuo.
    - Recorte visual con scrim oscuro radial (`box-shadow: 0 0 0 9999px rgba(0,0,0,0.52)`).
    - Barra inferior con acceso directo a galería y disparador manual de fotograma.
- **Iconografía Heroicons v2**:
  - Incorporados `photo` (galería) y `arrowPathRoundedSquare` (conmutación de cámara).


### Añadido
- **Soporte de Nuevos Idiomas (Chino y Lenguas Internacionales)**:
  - **Chino Completo**:
    - `ZH`: Búsqueda unificada en chino (consulta en paralelo tanto Simplificado como Tradicional).
    - `ZH-CN`: Chino Simplificado (cartas de China continental en TCGdex `/v2/zh-cn/` y Scryfall `lang:zhs`).
    - `ZH-TW`: Chino Tradicional (cartas de Taiwán y Hong Kong en TCGdex `/v2/zh-tw/` y Scryfall `lang:zht`).
  - **Idiomas Asiáticos y Europeos Adicionales**:
    - Coreano (`KO`), Francés (`FR`), Alemán (`DE`), Italiano (`IT`) y Portugués (`PT`).
  - **Selector de Idioma en la Ficha de Detalle** (`.lang-section` / `.lang-picker`):
    - Permite al usuario conmutar el idioma de la carta directamente desde el modal (`EN`, `ES`, `JA`, `ZH-CN`, `ZH-TW`, `KO`, `FR`, `DE`, `IT`, `PT`).
    - Actualiza en vivo el badge visual de la carta, los chips de información y persiste el idioma al guardarla en la colección.
  - **Filtros Expandidos en Buscador y Colección**:
    - Incorporación de las nuevas píldoras de idioma en la barra de búsqueda y en el portfolio de colección.
    - Filtrado inteligente con `matchCardLang` (permite agrupar `ZH` o filtrar específicamente por sub-variante).
  - **Funciones de Normalización en `js/api.js`**:
    - `SUPPORTED_LANGUAGES`: catálogo estructurado de idiomas.
    - `formatLanguageBadge`: genera etiquetas cortas normalizadas (`ZH-CN`, `ZH-TW`, etc.).
    - `formatLanguageName`: nombres legibles en español con descripciones completas.
    - `matchCardLang`: matching flexible entre variantes regionales.
    - `getScryfallLangFilter`: genera filtros precisos de Scryfall con fallback automático y aviso toast si no existen impresiones en ese idioma.

---

## [3.2.0] - 2026-10-13

### Añadido
- **Rediseño UI/UX Inspirado en Collectr (getcollectr.com)**:
  - **Barra de Filtros y Ordenación estilo Collectr** (`.collectr-filter-bar`):
    - Filtro de **Idioma**: `Todos`, `EN` (Inglés), `ES` (Español) y `JA` (Japonés).
    - Filtro de **Acabado / Estilo Holo**: `Todos`, `Holofoil`, `Normal` y `Reverse`.
    - Selector de **Ordenación**: Relevancia, Mayor precio, Menor precio y Nombre (A-Z).
  - **Ficha de Detalle de Carta Enriquecida**:
    - Marco de carta coleccionable con efecto de brillo holográfico dinámico (`.holo-glare`).
    - **Selector interactivo de Variante / Acabado** (`.variant-picker`): Normal, Holofoil, Reverse Holo y 1st Edition con indicación de precio en tiempo real por variante.
    - **Selector de Condición de la Carta** (`.condition-picker`): NM (Near Mint), LP (Light Play), MP (Moderate Play) y HP (Heavy Play).
    - **Panel de Estadísticas de Mercado** (`.market-stats-grid`): Indicadores de precio Mínimo, Media y Máximo.
  - **Portfolio y Colección Rediseñados**:
    - **Hero Card de Portfolio** (`.portfolio-hero-card`) con métricas globales consolidadas: Valor total en EUR y USD, Total de cartas, Cartas únicas, Cantidad de Holo/Foil y Desglose por Idiomas.
    - Filtros rápidos en la colección por Juego (Pokémon/Magic), Acabado e Idioma, con ordenación por Valor, Cantidad o Nombre.
    - Tarjetas de colección con badges de condición, acabado, idioma y controles táctiles de cantidad (`+`/`-`).
- **Soporte Multilingüe y Modelado de Variantes**:
  - Normalización en `js/api.js` de variantes de TCGdex (`normal`, `holo`, `reverse`, `firstEdition`) y Scryfall (`nonfoil`, `foil`, `etched`).
  - Búsqueda por idioma con claves de caché segregadas (`search:${juego}:${lang}:${nombre}`).
  - Desglose y cálculo de precios por variante en `js/prices.js` (`variantPrices`, `variantTrends`, `getCardActivePrice`, `getCardActiveTrend`).
- **Iconografía Heroicons v2**:
  - Incorporación de nuevos iconos SVG vectoriales: `funnel` (embudo de filtros), `globeAlt` (idioma), `check` (confirmación) y `arrowsUpDown` (ordenación).
  - Cero emojis en toda la aplicación, manteniendo consistencia visual profesional.

---

## [3.1.0] - 2026-10-12

### Añadido
- **Nuevo Sistema de Diseño y Tokens Modernos**:
  - Incorporación del conjunto de tokens CSS estándar (`:root`, `.dark` y `@theme inline`) con paleta de alto contraste, negro OLED (`#000000`) y acento verde eléctrico (`#2fe92b`).
  - Soporte explícito para clase `.dark` en `<html>` y `<body>`.
  - Inclusión de la tipografía **Inter** vía Google Fonts (`--font-sans`).
  - Escala cromática para gráficos (`--chart-1` a `--chart-5`), destructivo (`--destructive: #ff5102`), superficies (`--card: #0f0f0f`), entradas (`--input: #1b1b1d`) y bordes (`--border: #26272d`).
  - Tokens de geometría y espaciado: `--radius: 0.25rem`, `--spacing: 0.25rem`.
- **Iconografía Profesional con Heroicons v2 (Cero Emojis)**:
  - Creación de [`js/icons.js`](js/icons.js) con catálogo centralizado `HEROICONS` conteniendo SVGs vectoriales inline extraídos de [Heroicons](https://heroicons.com/).
  - Iconos integrados: `bolt`, `trophy`, `home`, `magnifyingGlass`, `camera`, `rectangleStack`, `archiveBox`, `bookmark`, `arrowUpTray`, `plusCircle`, `trash`, `arrowPath`, `link`, `play`, `xMark`, `plus`, `minus`, `arrowTrendingUp`, `arrowTrendingDown`.
  - Reemplazo total de emojis y caracteres unicode en la interfaz (botones de juego, barra de búsqueda, navegación inferior, acciones del editor de mazos, simulación Monte Carlo, refresco de precios, indicadores de tendencia y diálogos modales).
- **Documentación**:
  - Actualización completa de la guía técnica en [`agent.md`](agent.md) reflejando los nuevos tokens, jerarquía visual, catálogo de iconos y reglas de desarrollo sin emojis.
  - Creación del archivo [`CHANGELOG.md`](CHANGELOG.md).

### Modificado
- [`css/style.css`](css/style.css):
  - Definición completa de `:root`, `.dark` y `@theme inline`.
  - Mapeo de tokens base (`--bg-color`, `--surface-color`, `--surface-hover`, `--border-color`, `--text-primary`, `--text-secondary`, `--text-muted`, `--radius-*`, `--font-main`).
  - Acento primario actualizado a `#2fe92b` con preservación del modo Magic (`--mtg-accent: #a78bfa`).
  - Outline de foco `:focus-visible` actualizado para usar `var(--ring)`.
  - Botones principales y de búsqueda adaptados para usar `var(--primary-foreground)`.
  - Botones de peligro/eliminación actualizados para usar `var(--destructive)` y `var(--destructive-foreground)`.
  - Clases utilitarias y de dimensionamiento para iconos Heroicons (`.heroicon`, `.heroicon-sm`, `.heroicon-lg`, `.btn-icon`, `.trend-icon`, `.sdi-icon svg`, `.placeholder-icon svg`).
- [`css/design.css`](css/design.css):
  - Mapeo de espaciados (`--space-1` a `--space-6`) dependientes de `--spacing`.
  - Fondo de la barra de navegación fija (`.main-nav`) adaptado a negro OLED puro (`rgba(0, 0, 0, 0.92)`).
  - Anillo de selección de cartas adaptado a `var(--ring)`.
- [`index.html`](index.html):
  - Añadida la clase `dark` a las etiquetas `<html>` y `<body>`.
  - Añadida la fuente `Inter` al enlace de Google Fonts.
  - Carga prioritaria de `js/icons.js`.
  - Reemplazo de emojis en botones de alternancia de juego, barra de búsqueda, navegación fija, barra de acciones de mazos y modales por iconos SVG de Heroicons.
- [`js/home.js`](js/home.js), [`js/deckbuilder.js`](js/deckbuilder.js), [`js/cloud.js`](js/cloud.js), [`js/stats.js`](js/stats.js), [`js/prices.js`](js/prices.js), [`js/app.js`](js/app.js):
  - Sustitución de emojis y caracteres especiales por iconos de `HEROICONS`.
  - Compatibilidad defensiva (`typeof HEROICONS !== 'undefined'`) en módulos consumidos en Node.js CI (`prices.js`).

---

## [3.0.0] - 2026-10-12
### Añadido
- Rediseño UX/UI con pantalla de Inicio (hero de valor, movimientos y onboarding).
- Navegación de 4 destinos (Inicio, Buscar, Mazos, Colección) responsive (barra inferior en móvil, lateral en escritorio).
- Ficha de detalle de carta enriquecida con gráficos de evolución y selector de rango de fechas.

## [2.3.0] - 2026-10-11
### Añadido
- Histórico de precios en la nube (Supabase) y almacenamiento local.
- Gráficas SVG interactivas sin dependencias externas (`charts.js`).
- Cálculo de tendencias a 7 y 30 días para Magic y Pokémon.

## [2.2.0] - 2026-10-10
### Añadido
- Integración de precios en tiempo real con TCGdex (Cardmarket y TCGplayer).
- Caché resiliente de precios con reintentos y tolerancia offline.
