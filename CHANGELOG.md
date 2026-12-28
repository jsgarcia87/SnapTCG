# Registro de Cambios (Changelog) — CardDex / SnapTCG

Todos los cambios notables de este proyecto se documentan en este archivo según los principios de [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/).

---

## [3.23.0] - 2026-12-28

### Pokémon o Magic
- El selector de la cabecera cambia todos los listados: «Suben y bajan», últimas cartas y mazo activo en Inicio; las escaneadas; la colección, y los mazos guardados. Antes solo cambiaba el buscador.
- Con resultados a la vista en Buscar, la búsqueda se repite en el otro juego.
- La colección dice encima de la lista qué juego ves, cuántas cartas son y cuánto valen. En Filtros se pueden ver los dos juegos juntos.
- Cada juego tiene su propio mazo abierto: al cambiar, el otro se guarda aparte tal como estaba. Antes el editor no dejaba cambiar.
- Los totales siguen siendo de toda la colección. En Inicio, debajo del valor total, sale lo que vale la parte del juego elegido.
- Un precio objetivo alcanzado avisa sea del juego que sea.

---

## [3.22.0] - 2026-12-28

### Inicio
- «Suben y bajan» sustituye a «Alertas» y «Lo que más se mueve», que repetían las mismas cartas. Las que suben y las que bajan van en dos grupos separados, con el porcentaje en grande y el precio debajo.
- Los porcentajes de subida y bajada llevan siempre su signo («+219 %», «−18 %»), también en Buscar, Colección y la ficha.
- El panel dice cuántas cartas han cambiado menos del mínimo elegido y de cuántas no hay datos.
- El acabado normal y el reverse de una misma carta cuentan por separado: antes solo se miraba uno.

---

## [3.21.1] - 2026-12-28

### Escáner
- Ya no suena al leer una carta. La vibración se queda, pero solo cuando encuentra la carta: antes avisaba al leer el texto, aunque luego no hubiera nada.
- Si la cámara lee alguna letra mal («Pikochu»), busca el nombre más parecido en vez de no enseñar nada.
- Cuando reconoce una carta y la apunta, enseña también sus otras ediciones, por si no era esa.
- Si no encuentra la carta, lo dice con lo que ha leído.
- «Capturar» ya no se sale de la pantalla cuando aparece «Seguir escaneando».

---

## [3.21.0] - 2026-12-27

Tercera y última tanda de la auditoría de diseño.

### Primera visita
- Con la colección vacía, Inicio y Colección muestran una sola bienvenida con «Escanea tu primera carta» y «Buscar por nombre», en vez de paneles a cero. Mientras la colección carga, se avisa.

### Buscar y Mazos
- Un solo selector de Pokémon o Magic, el de la cabecera. En Mazos cambia también el juego del mazo.
- Idioma, acabado y orden son tres desplegables en una fila, con su nombre a la vista. El chino sale una vez y reúne simplificado y tradicional.
- Los filtros de la colección son iguales, y solo ofrecen los idiomas que tienes.

### Textos
- Cinco tamaños de letra: 12, 14, 16, 20 y 32 px. Nada por debajo de 12.
- Los porcentajes se escriben igual en toda la app («11,8 %»), los plurales concuerdan («1 carta», «3 cartas») y los acabados tienen un solo nombre: Normal, Holo, Reverse y 1ª edición. «Portfolio» pasa a ser «colección».

### Arreglado
- Las cartas de Pokémon en español, francés, alemán, italiano y portugués cuentan bien en los mazos. Antes los Entrenadores y las Energías salían a cero, y las Energías Básicas se limitaban a 4 copias.

### Accesibilidad
- Cada carta de la colección es una tarjeta con un botón para abrirla y otros dos para sumar o quitar copias. Antes iban unos dentro de otros.
- Todos los desplegables tienen nombre para los lectores de pantalla.

### Código
- Las dos hojas de estilo son una. Los colores y tamaños salen de variables, y un test lo comprueba. Se dejan de descargar dos tipografías que no se usaban.

---

## [3.20.0] - 2026-12-26

Segunda tanda de la auditoría de diseño.

### Colección
- Tus cartas salen nada más entrar. El análisis pasa a su propia pestaña.
- Los filtros y las opciones (actualizar precios, compartir, exportar e importar) se abren con un botón cada uno. El de filtros dice cuántos hay activos.

### Inicio
- El titular dice cuánto ha cambiado el valor de tu colección en el periodo elegido, en vez de «Todo bajo control».
- La curva del valor pasa a la tarjeta del valor. Antes salía en la de ganancias, donde no correspondía.
- «Lo que más se mueve» ya no lleva una barra que medía el precio. Si nada ha cambiado más de un 1 %, lo dice en vez de enseñar las cartas más caras.
- La barra de «Total cartas» ya no cuenta dos veces las holo.
- Un solo botón «Escanear». Desaparecen el banner, la tarjeta del menú y «Añadir carta», que abría la cámara sin avisar.

### Deshacer
- «Nuevo», cargar otro mazo con cambios sin guardar, y quitar la última copia de una carta del mazo o de la colección se pueden deshacer durante 7 segundos.

### Gráficas y color
- Las gráficas se dibujan a su ancho real: los números miden siempre lo mismo y la curva no los pisa.
- Elegir Magic ya no cambia el color de botones, gráficas ni ganancias. Solo tiñe el fondo y su selector.

---

## [3.19.0] - 2026-12-26

Primera tanda de la auditoría de diseño.

### Ficha de carta
- Vuelven a verse la carta, el botón de cerrar y las etiquetas: un cambio de octubre había borrado sus estilos. Un test avisa si alguna clase de la ficha se queda sin ellos.
- El precio sube justo debajo del nombre. «Añadir a colección», «Añadir al mazo» y el botón de cerrar están siempre a la vista.

### Escáner
- Al abrirlo se ven el visor entero y el botón «Capturar», en móvil y en escritorio. El buscador se esconde mientras la cámara está abierta y vuelve al cerrarla.
- El visor indica si busca cartas de Pokémon o de Magic.

### Lectura
- Precios, subidas, bajadas y textos grises cumplen el contraste mínimo (WCAG AA). El verde lima deja de usarse como color de texto sobre fondo claro.
- El Inicio ya no se sale de la pantalla en móvil con nombres de edición largos.
- La etiqueta de cantidad vuelve a su tamaño, y los botones de icono ya no salen ovalados ni con el icono aplastado.

### Teclado
- Enter y Espacio abren las cartas sin cerrarlas al instante. Las últimas cartas añadidas también se abren con el teclado.
- El foco no sale de la ficha ni de la exportación mientras están abiertas, y al cerrar vuelve a donde estaba.
- El borde de foco se ve sobre fondo claro.

---

## [3.18.0] - 2026-12-26

### Precios
- **Gráfica por acabado**: la gráfica, la tendencia y el mínimo de una carta foil o reverse ya son los suyos, no los de la normal. También en Inicio, alertas y en la tarea diaria.
- **Holo y reverse de Pokémon** ya no comparten precio. El «-holo» de Cardmarket es el de la reverse; la holo usa el precio principal si la carta no existe en normal. Si existe en normal, holo y reverse, la holo sale sin precio porque la fuente no la distingue. Las cartas guardadas se corrigen solas.
- **Ordenar por precio** funciona en Pokémon: la lista se reordena cuando terminan de llegar los precios. Las cartas sin precio van al final.
- La app y el README dejan de prometer «tiempo real»: los precios de la colección se actualizan una vez al día.

### Mazos
- La barra solo se pone verde si el mazo cumple las reglas comprobadas, y debajo aparece qué falla: total, copias, legalidad, Pokémon Básico, comandante e identidad de color. Lo que no se puede confirmar se avisa en ámbar.
- **Commander**: se elige el comandante con el botón del trofeo.
- **Magic Estándar** admite más de 60 cartas.
- Un mazo ya no mezcla Pokémon y Magic.
- El valor de los mazos guardados se calcula desde sus cartas: con precios en dólares ya no sale 0 €.

### Escáner
- **Escaneo en serie**: la cámara sigue abierta. Si reconoce la edición, apunta la carta en «Escaneadas hoy» y pasa a la siguiente; si hay dudas, espera a que elijas. El total de la sesión cuenta todas las cartas, no solo las últimas.
- Cambiar de pestaña mientras la cámara arranca ya no la deja encendida.

### Búsqueda
- Sin conexión se avisa de la conexión, en vez de decir que la carta no existe.
- Una búsqueda lenta ya no pisa a la siguiente.
- **Magic**: se buscan los nombres impresos en otros idiomas (`lang:any`) y se muestran sus ediciones en ese idioma y en inglés.

### Interfaz
- La cabecera de escritorio ya no se sale por abajo.
- En móvil, los botones de buscar y cámara miden al menos 44 px y el filtro de idioma «Todos» vuelve a estar a la vista.
- Los botones «Todos», «30 días» y «7 días» del Inicio cambian la gráfica y la variación.

### Nube
- Colección, costes, mazos y seguimiento se leen enteros aunque pasen de 1.000 filas.

---

## [3.17.0] - 2026-12-25

### Corregido
- **Búsqueda de Pokémon**: en idiomas distintos del inglés, y cuando el nombre no existía en inglés, se mostraban cartas del catálogo sin relación con lo buscado (el SDK de TCGdex ignoraba el filtro). Las listas y fichas de búsqueda van ahora por REST y se comprueba que el nombre coincida. Chino simplificado y tradicional ya no mezclan idiomas.
- **Foils de Magic**: «Actualizar precios» convertía las cartas foil en normales. Las cartas que solo existen en foil o etched ya tienen precio. Si falta el precio de un acabado se muestra «Sin precio», en vez del precio del otro.
- **Colección**: consultar una carta guardada y probar otro acabado, estado o idioma ya no la modifica. Las filas dañadas por estos dos fallos se reparan al cargar cuando conservan su clave original.
- **Mazos**: borrar un mazo mientras se edita otro ya no hace que se guarde encima de uno distinto; guardar varias veces un mazo nuevo ya no lo duplica; la app ya no lanza un error al arrancar con mazos guardados.
- **Mazos en la nube**: un dispositivo con datos antiguos ya no sobrescribe los nuevos. Si el mismo mazo cambia en dos sitios se conservan las dos versiones, y los mazos borrados no reaparecen.

### Base de datos
- `supabase/schema.sql` recoge lo que ya había en producción: tabla `profiles`, colecciones privadas por defecto y `delete_my_account()`. La versión anterior del fichero volvía a hacer públicas todas las colecciones al ejecutarla.

### Pruebas
- Primeras pruebas automáticas (`tests/`, sin dependencias) y workflow `tests.yml` que las ejecuta en cada push.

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
