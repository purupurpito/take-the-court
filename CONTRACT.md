# TAKE THE COURT — Contrato de arquitectura

Juego de voley 2 contra 2 en 3D (Three.js r149), navegador, escritorio + móvil.
Proyecto personal. Este documento es la ley para los 7 especialistas (el 7.º, `net`, desde el online) que trabajan en paralelo.

## 1. Propiedad de ficheros (exacta)

```json
{"sim":"js/sim.js and js/ai.js (gameplay simulation, rules, AI, hit quality/timing, serve types, difficulty) and tools/simtest.js","players":"js/players.js and js/doll.js (athlete models, chibi doll geometry and atlas, look rendering and wardrobe preview, materials, procedural animation state machine, celebrations)","arena":"js/arena.js, js/venues.js, js/venue-*.js and js/fx.js (venue registry and maps, pavilion, floor, lines, net, antennas, posts, lighting, shadows, stands, crowd, LED boards, hanging scoreboard, ball mesh+shadow+trail, particles/impact FX)","camera_input":"js/camera.js and js/input.js (third-person camera rig, transitions, shake, slow-mo hook, camera-relative input mapping, keyboard, gamepad, touch controls overlay)","audio":"js/audio.js (procedural WebAudio: hit sounds per touch type, spike crack, net, block, whistle, crowd ambience and reactions, UI clicks, music sting)","ui_main":"index.html, css (inline in index.html), js/ui.js, js/main.js, js/look.js, js/splat.js, js/menu-jugador.js and js/resume.js (SPLAT design system and home menu, notes/splat.md; resume a match after the browser closes, notes/resume.md; wardrobe catalog and save; boot, loop, renderer setup, adaptive quality, menus, HUD, scoreboard overlay, pause, end screen, settings, tutorial/onboarding, debug scenes, tools/shot.sh, tools/console.sh)","net":"js/net*.js (online mode: session, rollback, transport, rooms, mirror view js/netview.js) and tools/mptest.js, tools/net*.js, tools/viewtest.js, tools/roomtest.js; notes in notes/net.md"}
```

`js/prog.js` (estadísticas y progresión de tus jugadores: `VB.Prog`, guardado en `make-the-cut.squad`) también es de **ui_main**; sim lo recibe ya convertido en `createGame({attrs: [[st7, st11], [st3, st9]]})` (atributos 1-99 con las claves `VB.ATTR_KEYS`; 50 = neutro; sin `attrs` la sim no cambia), que deja `p.st`, `p.prof` (perfil de IA, `Sim.statProf`) y `p.ak` (multiplicadores del humano, `Sim.attrK`; constantes en `VB.ATTR_K`). Integración (10-nov-2026): `p.ak` añade `eRecv/eDig/eSet/eAtk` (precisión del toque: dispersión ×1,5-0,6 y calidad del pase/colocación) y `rRecv/rDig` (alcance del 1r toque ×0,94-1,05); con Velocidad < 50 frenar y girar es al momento (la rampa `accT` solo al arrancar).
`tools/drive.js`, `tools/eval.js`, `tools/shot.js`, `tools/cdp.js`, `tools/chrome.js`, `tools/chrome-env.sh`, `tools/perf.js`, `tools/touchplay.js` y `tools/padplay.js` también son de **ui_main**.
`tools/kittest.js` (equipaciones: líbero de club y 2ª equipación del rival en la Carrera de pista; node puro) es de **players**. Equipaciones de club (12-nov-2026): `Players.setKit(st)` acepta `st.kitLibero` y `st.rival.kitLibero` (color del líbero del club; se usa si se distingue de las dos camisetas) y, con `kitLibero` en `st.rival` (solo la Carrera de pista), viste al rival con su 2ª (camiseta = `kitAccent`) cuando su 1ª se parece a la tuya. `Players.rivalKit(st)` (sin aplicar nada) dice qué vestirá: `{kind:'1a'|'2a'|'cpu', …}`; el hub de pista enseña con él la 2ª.
Vida en la pista (12-nov-2026): los textos de decisiones guardados en `c.life.log` y los logros de `sum.life.ach` salen con el nombre de pabellón; el reto «tidy» de la playa (L0, n = 1) dice ahora «Gana con un error como mucho» (antes «Gana con 1 errores o menos»), único texto de playa que cambia; el objetivo de patrocinio de pista cuenta las jornadas que juegas (sin descansos de una liga impar).
`tools/audiotest.js` es de **audio**; `tools/touchtest.js`, `tools/padtest.js` y `tools/courttest.js` son de **camera_input**.
`js/badges.js` (`VB.Badges`, insignias), `js/career.js` (`VB.Career`, datos y lógica de la Carrera, sin DOM), `js/career-ui.js` (`VB.CareerUI`, pantallas de la Carrera: crea su propio DOM `#career` y su `<style>` desde JS), `js/career-life.js` (`VB.CareerLife`, «vida» de la Carrera: retos, fama, patrocinios, decisiones, rival, tienda, premios, logros y legado; sin DOM) y `js/career-life-ui.js` (`VB.CareerLifeUI`, pestaña «Fama») son de **ui_main**, igual que `js/leagues.js` (`VB.Leagues`, datos de las ligas de pista; GENERADO por `tools/build-leagues.js` desde `notes/clubes/*.json`, no se edita a mano), `tools/build-leagues.js`, `tools/leagues-fixture.js`, `tools/badgetest.js` y `tools/careertest.js`. Guardados: `make-the-cut.squad` (v3: escuadrón inicial a media 50; los v1/v2 suben +10 cada atributo una vez), `make-the-cut.career` (playa, con `c.life`), `make-the-cut.career6` (pista, también con `c.life` desde el 12-nov-2026; un guardado sin él lo crea al cargar), `make-the-cut.career.mode` (cuál está activa) y `make-the-cut.legends` (Salón de la Fama).

**Sprint 5 (12-nov-2026).** Nuevos de **ui_main**: `js/version.js` (`VB.VERSION/VERSION_DATE/CHANGELOG/CREDITS`), `js/gym.js` (`VB.Gym`,
guardado `make-the-cut.gym`), `js/career-world.js` (`VB.CareerWorld`: Faro el mentor, noticias de la liga, anales y fichas de club; sin DOM) y
`js/career-world-ui.js` (`VB.CareerWorldUI`), y las herramientas `tools/og-image.js` (→ `pages/og.png`), `tools/abouttest.js`,
`tools/gymtest.js` y `tools/settest.js`. `tools/keytest.js` es de **camera_input**; `tools/animtest.js` de **players**;
`tools/fp-mastery.json` (huella de la maestría, `node tools/fingerprint6.js --variant mastery`) de **sim**. Guardados nuevos:
`make-the-cut.gym` (v1 `{v, d:{id:{b,m,n,t}}, free:{rally}, xp:{id:nivel}}`; va a `DOCS` desde que Ferran desplegó las reglas con `'gym'` el
12-nov-2026: `GYM_SYNC = true` en account.js), `make-the-cut.device` (ajustes del aparato: `resScale, fpsCap, showFps, touchSize,
padDead`, y desde 1.22.0 `touchLayout, touchMirror`), `make-the-cut.seen` (`{v}`: última versión cuyas Novedades se vieron), `make-the-cut.retoauto` (AAAAMMDD: día en que Retos › Hoy ya se abrió solo
al entrar; ui.js `retoAuto`, 16-nov-2026) y `make-the-cut.e1tips` (consejos de maestría vistos); estos NUNCA van a `DOCS`. Dentro de `make-the-cut.career` (sin subir VER): `c.world` (`mentor{on,seen,last,q[≤3]}`, `h2h`, `since`, `news[≤60]`, `newsN`,
`newsSeen`, `annals[≤40]`, `lead`, `tpl`; ≈ 13 KB a 12 temporadas) y `c.life.celeb` / `c.life.celebAnn`.

**Vestuario (rama personaliza, 13-nov-2026).** `js/look.js` (`VB.Look`: catálogo, compatibilidades, saneado, resolución del aspecto,
inventario y guardado; puro, sin THREE ni DOM) es de **ui_main**, igual que `tools/looktest.js`. `js/doll.js` (el muñeco: geometría,
atlas, ranuras del Vestuario y `VB.Doll.preview`) es de **players** (ya lo era en la práctica; ahora consta en el JSON). Guardado nuevo
`make-the-cut.look` (perfil global, < 8 KB): `{v:1, fits:[fitN1, fitN2], own:{id:{s:'carrera'|'tienda'|'gym'|'record', t:ms}}, seen:{id:1}}`;
no se escribe hasta la primera edición o el primer desbloqueo. Va a `DOCS` (`LOOK_SYNC = true` en account.js;
reglas con `'look'` desplegadas el 15-nov-2026). Dentro de la Carrera
(sin subir VER): `c.life.look` (fit de tu jugador o `null` en los guardados de antes: cara de siempre hasta guardar), `c.life.lookAnn` y
`c.life.spentLook`. Detalle en «Vestuario» al final, en notes/ui_main.md y en notes/players.md.

**Sprint 2-4 (15-nov-2026, v1.2.0: «Tu carrera», «Partidos que se recuerdan», «Volver mañana»).** Nuevos de **ui_main**:
`js/recap.js` (`VB.Recap`: el único módulo narrativo; previa, titular, frase de la jugada y modelo de la hoja final; puro),
`js/retos.js` (`VB.Retos`: 18 retos de maestría y el reto del día), `js/senas.js` (`VB.Senas`: señas del árbitro como pegatina y Cuaderno del árbitro), `js/profile.js` (`VB.Profile`: nivel de perfil, hitos y álbum),
`js/replay.js` (`VB.Replay`: repeticiones por resimulación, sin guardado; `REPLAY6` (false) y `K6` {KF_N 3, BEST_N 2}: 6v6 preparado y
apagado, `reset(g, {six: true})` lo enciende solo para las pruebas) y las pruebas `tools/recaptest.js`, `tools/retotest.js`,
`tools/proftest.js`, `tools/synctest.js`, `tools/replaytest.js`, `tools/lifetest.js`, `tools/worldtest.js`, `tools/bondtest.js` y `tools/studytest.js` (carrera, 21-nov). De **players**:
`tools/contacttest.js` (contactos mano-balón por CDP). `firebase/firestore.rules` (ui_main) admite ya las 11 claves de `DOCS`, **desplegadas el 16-nov-2026** (comprobado: lo publicado en make-the-cut-vb es igual que el fichero).
Guardados nuevos: `make-the-cut.retos` (v1) y `make-the-cut.profile` (v1) sincronizan con `S4_SYNC = true` en account.js (encendido el 21-nov-2026;
con `false` ellos, `make-the-cut.career6`, `make-the-cut.career.mode` (`cmode`) y `make-the-cut.legends` irían a `TRACK`, hora sin subir).
`make-the-cut.semana` (El mismo 22-24), `make-the-cut.role6`, `make-the-cut.nick`, `make-the-cut.nickv`, `make-the-cut.netlogexp` y `make-the-cut.anon` (número del nombre anónimo, 24-nov-2026) son del aparato y tampoco van a `DOCS` ni a `TRACK`. `make-the-cut.retostab` (pestaña de Retos),
`make-the-cut.devid` (contador del perfil por aparato), `<clave>.bak` (copia de un guardado dañado) y `make-the-cut.career(6).prev` (la Carrera local
que pierde ante la de la cuenta) NUNCA van a `DOCS` ni a `TRACK`. `record.byD` (`{easy|normal|hard|expert:[g,p]}`) va dentro de
`make-the-cut.record` y `settings.replays` ('auto'|'end'|'off', por defecto 'auto') dentro de `make-the-cut.settings`. Dentro de las Carreras (sin
subir VER): `c.life.boss` (`{b0..b4: {k, name, nick, style, num, club, w, l, beat, seen}}`), `c.life.bossW`, `c.life.rival.style`, `chemLv`
(en `c.mate`/`c.squad[i]` en la playa y `c` en la pista: último nivel de química avisado), `l.jN`, `l.rareJ`, `l.rareN`, `l.chemEv`, `l.sign`
y `c.ts.md`. Interruptores de account.js: `GYM_SYNC = true` (12-nov-2026; donde una nota diga `false`, es errata), `LOOK_SYNC = true` (15-nov-2026) y
`S4_SYNC = true` (21-nov-2026; reglas desplegadas el 16-nov-2026; `VB.Account.S4_SYNC` lo refleja).
**Contrato de guardados (D4):** un guardado ilegible se copia en `<clave>.bak` y el módulo devuelve `lost()` (la interfaz avisa una vez);
uno con `v` mayor que el del código se lee en memoria, `readOnly()` es true, no se escribe y `mergeRaw` nunca lo rebaja. Lo cumplen
`VB.Prog`, `VB.Gym`, `VB.Look`, `VB.Profile` y `VB.Retos`. Las bajadas de la cuenta solo se aplican en el menú (`VB.Account.menuReady()`).
Detalle por tarea en `notes/s234/T*.md` (se conservan tal cual); el resumen por dueño, en `notes/<dueño>.md` («Sprint 2-4»).

**Extensiones de la Carrera (rama carrera-ea2k, 20-nov-2026).** Ficheros nuevos y su dueño (detalle en «Extensiones de la Carrera», al final):
`js/career-natl.js` + `tools/natltest.js` (**seleccion**), `js/career-injury.js` + `tools/injurytest.js` (**lesiones**), `js/contest.js` +
`js/career-allstar.js` + `tools/allstartest.js` (**estrellas**), `js/career-loan.js` + `tools/loantest.js` (**cesiones**), `js/career-race.js` +
`tools/racetest.js` (**premios**), `js/career-dev.js` + `tools/devtest.js` (**puesto**), `js/career-prologue.js` + `tools/prologuetest.js`
(**prologo**) y `tools/zonetest.js` (**sim**: la zona y el saque de firma viven en js/sim.js). Los registros comunes (`VB.CareerExt`,
`VB.CareerUIExt`) y sus llamadas en career.js, career-ui.js, main.js y ui.js siguen siendo de **ui_main**. Guardados: todo va dentro de
`make-the-cut.career(6)` sin subir VER/VER6 (`c.natl`, `c.inj`, `c.allstar`, `c.loan`, `c.race`, `c.dev`, `c.pro`, `c.sig`); ajustes nuevos
`zone`, `serveSig` y `serveGest` dentro de `make-the-cut.settings`.

**Sugerencias y bugs (rama feedback, 23-nov-2026, numerada 1.22.1 sin publicar; sale en la 1.24.0 del 25-nov-2026).** Nuevos de **ui_main**: `js/feedback.js` (`VB.Feedback`: formulario del panel
'fb', contexto sin datos personales, búfer de errores, envío a Firestore `feedback/{id}`, cola y límites; se carga justo después de
`js/version.js`), `pages/feedback.html` (visor, solo la cuenta de Ferran) y `tools/feedbacktest.js`; casos de feedback en `tools/roomtest.js`
(net). Guardados del aparato que NUNCA van a `DOCS` ni a `TRACK`: `make-the-cut.feedbackq` (cola, ≤ 20) y `make-the-cut.feedbackl`
(límites). Reglas del bloque FEEDBACK en firebase/firestore.rules **ya desplegadas** (con online-multi v3 y playstore); `admin()` pasa a nivel global. Detalle en notes/feedback.md.

**Reglas**
- Cada especialista edita SOLO sus ficheros. Nada de tocar ficheros ajenos "solo una línea".
- Si necesitas algo en un fichero ajeno, escríbelo en `notes/<owner>.md` (p. ej. `notes/ui_main.md`)
  con: qué, por qué, firma exacta propuesta. El integrador lo aplica.
- Nuevas capacidades se exponen como funciones OPCIONALES en tu propio módulo (main.js llama a todo
  con guarda: si la función no existe, no pasa nada). Lee de otros módulos solo con guarda
  (`VB.Players && VB.Players.rigOf && ...`).
- Nunca romper las interfaces de la sección 4. Puedes AÑADIR campos a eventos/estado (sim) o funciones (todos).
- Sin `alert/confirm/prompt`, sin `window.print`, `localStorage` solo dentro de try/catch.
- No crear ficheros nuevos de JS sin pasar por `notes/ui_main.md` (index.html carga la lista fija).

## 2. Restricciones técnicas

- Scripts clásicos (`<script src>`), SIN módulos ES, sin import/export, sin bundler. Un único espacio global `window.VB`.
- Orden de carga (index.html, sprint 2-4): `vendor/three/three.min.js` (0.149.0; antes de cdnjs) → `js/version.js` → `js/splat.js` (SPLAT, 17-nov-2026) → (`js/update.js` → `js/sw-reg.js`) → `js/account.js` → `js/sim.js` → `js/ai.js` →
  `js/ai6.js` → `js/prog.js` → `js/gym.js` → `js/badges.js` → `js/retos.js` → `js/look.js` → `js/senas.js` → `js/profile.js` → `js/venues.js` → `js/arena.js` → `js/venue-*.js` (sedes: `venue-fanals.js`, `venue-moll.js`, `venue-canrebot.js`, `venue-cupula.js`) → `js/fx.js` → `js/players.js` → `js/doll.js` → `js/camera.js` →
  `js/input.js` → `js/audio.js` → `js/leagues.js` → `js/career.js` → `js/career-life.js` → `js/career-life-ui.js` → `js/career-world.js` →
  `js/career-world-ui.js` → `js/career-ui.js` → `js/recap.js` → `js/replay.js` → `js/matchstats.js` → `js/ui.js` → `js/menu-jugador.js` (portada SPLAT) → `js/install.js` → `js/resume.js` (retomar el partido) → `js/main.js` (main arranca).
  recap.js, retos.js, profile.js, replay.js, matchstats.js y resume.js son puros (sin DOM ni THREE) y se cargan también en node para las pruebas. gym.js lee `VB.DRILL` (sim) de forma
  perezosa. Favicon como data URI en index.html (build-pages lo quita en Pages y pone el suyo).
- **Versión:** cada publicación visible sube `VB.VERSION` (semver) y añade su entrada al principio de `VB.CHANGELOG` (js/version.js);
  `tools/build-pages.js` falla si `CHANGELOG[0].v !== VERSION`, si falta `pages/og.png` o si no hay exactamente un `rel="icon"`.
- **Páginas legales (Google Play, 24-nov-2026):** `pages/privacidad.html` y `pages/borrar-cuenta.html` (es + en en `#en`) se publican
  junto al juego. Con `STRICT_POLICY=1`, build-pages falla si faltan o si quedan huecos `Ferran Sanchís Armesto` / `help@takethecourt.com`.
  borrar-cuenta.html repite las llamadas de `deleteAccount()` (js/account.js): si cambian `DOCS` o el borrado, cambia también la
  página (`tools/policytest.js` las compara). Orden del borrado (24-nov-2026): entrada de 5 min como mucho (auth_time) antes de
  borrar nada; si falla la lista o algún DELETE (partidas y sala propia), no se borra la cuenta (error 'partial'). account.js deja de
  subir si otra pestaña quita la sesión (evento `storage` y comprobación en push()). Lo que diga el código sobre datos (netlog, online, cuenta) tiene que cuadrar con la
  política: ver notes/playstore/privacidad.md. Ajustes › Info › «Privacidad» (`data-go="priv"`) la abre en otra pestaña.
- **App de Android (TWA, 24-nov-2026):** `android/` es el proyecto de Bubblewrap que abre https://takethecourt.com a pantalla completa
  (paquete `com.takethecourt.app`). Solo se edita `android/twa-manifest.json` (luego `bubblewrap update`); `display`, `orientation` y
  colores tienen que ser los del manifest de build-pages. `pages/.well-known/assetlinks.json` lleva el mismo paquete y las huellas
  SHA-256 (huecos hasta que existan las claves). Las claves nunca en el repo. Prueba: `node tools/twatest.js`; pasos: notes/playstore/android.md.
  Icono adaptable: `pages/icon-maskable.png` = `notes/playstore/graficos/icono-512.png`, en el manifest de la web con `purpose: 'maskable'`.
- **Nombres y caducidad de los informes (Google Play, 24-nov-2026; notes/net.md «Caducidad de los informes» y «Nombres»):**
  `js/namefilter.js` (`VB.NameFilter`, de **net**, puro; index.html lo carga tras account.js): nombre por defecto «Jugador NNNN»
  (`make-the-cut.anon`, del aparato) en vez del personaje o el usuario; filtro básico de palabras `bad()` al elegir tu nombre y
  `shown(nombre, uid)` al enseñar los de otros (netroom `room()` con las plazas `seats.<uid>.n` de las salas de varios, `cleanName`
  de net.js/netfluid.js/nethost.js/career-coop.js/netrec.js/semana.js y `theirName` del lobby para todo nombre que llega de otro:
  sala, «pre», plazas, `lb-hi`, `lb`, `go`, vuelta; tu nombre al mandarlo, `myName()`/`ownName()`: apodo válido o «Jugador NNNN»). Prueba: `node tools/nametest.js`. `js/netlog.js` manda `exp` = ahora + 90 días (TTL de Firestore que
  activa el responsable); con las reglas de antes, 403 y reintento sin `exp`; al cerrar la pestaña solo con `exp` si se sabe que se
  acepta (`EXP_RULES`, true desde 1.23.0, o `make-the-cut.netlogexp`, del aparato). El prefail (fallo antes del partido) lleva
  `exp` igual. Reglas: `exp` opcional, en el futuro y como mucho +100 días (desplegadas el 24-nov-2026). Los informes los baja cada
  día una tarea programada al PC del responsable y los borra de Firestore; las copias locales se borran a los 90 días. `VB.NameFilter.migrateNick()`: un apodo guardado igual al personaje o al usuario de la cuenta (lo dejaba «Guardar» en
  1.22.0 sin tocar nada) se borra una vez (marca `make-the-cut.nickv`, del aparato). Prueba: `node tools/netlogtest.js` (emulador con las reglas de origin/main y las de este árbol).
- Three.js: `vendor/three/three.min.js` (npm `three@0.149.0`, byte a byte el que servía cdnjs; vendor/README.md). r149 es el último sin aviso de deprecación del build UMD.
- **Sin red (Google Play, 24-nov-2026; notes/offline.md):** three.js y las fuentes en `vendor/` (fuentes: `vendor/fonts/fonts.css`, los woff2 de Google
  Fonts con sus OFL). build-pages copia `vendor/` y escribe `_site/sw.js` desde la plantilla `sw.js` con la lista de archivos y su sha-256
  (caché `ttc-<VERSION>-<hash>`); `js/sw-reg.js` lo registra solo en https://takethecourt.com y localhost (nunca file://, ni el puente).
  Sin skipWaiting al instalar: «Reiniciar» de js/update.js pasa por `VB.SW.apply()`; si el que espera es el de la versión que ya corre
  la página (`window.__vbBuild.sw` = su hash, se lo pregunta con `{type:'hash'}`), sw-reg.js lo activa sin recargar. El hash del index
  se calcula sin el `<script>window.__vbBuild=…</script>` (sha/fecha): mismos archivos → mismo sw.js. Los archivos no se pueden
  reescribir por el camino (Cloudflare en solo DNS). El service worker solo contesta GET del mismo origen
  que están en la lista (páginas: red primero; resto: caché); version.json, Firebase/Google, netlogs y otros orígenes pasan sin tocar.
  Un archivo nuevo que el juego cargue fuera del index (fetch, img, script dinámico) NO entra en la lista solo: añadirlo en build-pages.
  Prueba: `node tools/offlinetest.js`.
  API r149: `outputEncoding`/`sRGBEncoding`, `CapsuleGeometry` disponible, `THREE.ColorManagement.legacyMode = false` (lo pone main.js:
  los hex de materiales son sRGB; **toda textura de color de canvas debe llevar `tex.encoding = THREE.sRGBEncoding`**).
- Cero peticiones a otras webs para arrancar (three.js y las fuentes salen de `vendor/` desde el 24-nov-2026). Texturas procedurales (canvas) o data URIs.
- `index.html` sin `<!doctype>/<html>/<head>/<body>`; empieza por `<title>Take the Court</title>`. Debe funcionar en `file://` y como Artifact.
- Sim (`sim.js`, `ai.js`) pura: sin DOM, sin THREE, sin `window` salvo vía el objeto VB
  (`var root = (typeof window!=='undefined')?window:globalThis; var VB = root.VB = root.VB || {}`).
- Rendimiento: 60 fps objetivo en móvil medio. Sin asignaciones por frame en bucles calientes (reutiliza Vector3/objetos),
  instancing para multitudes, respeta `ctx.quality`.
- Campos numéricos de objetos de larga vida (partido, jugadores, rigs, pools): si un campo nace entero (`0`, `-1`, `-99`) y luego recibe
  doubles, generalizarlo al crear el objeto (`dblFields(o)` en sim.js/players.js/fx.js; camera.js usa `0.5` y reasigna). Si no, V8 depreca el
  mapa en mitad del peloteo y desoptimiza a la vez el código caliente de todos los módulos.

## 3. Coordenadas

**Simulación (metros, z arriba):**
- `x` = largo. Red en `x = 0`. Equipo 0 (humano, rojo/naranja) en `x > 0`; equipo 1 (CPU, azul) en `x < 0`. Fondos en `x = ±9`.
- `y` = ancho. Laterales en `y = ±4.5`. Antenas en `y = ±4.5`, postes en `y = ±5.5`.
- `z` = altura. Suelo `z = 0`, borde superior de la red `z = 2.43` (`VB.C.NET_H`).
- `VB.Sim.side(team)` = `+1` (equipo 0) / `-1` (equipo 1).

**Three.js (y arriba):** `three.x = sim.x`, `three.y = sim.z`, `three.z = -sim.y` (base dextrógira).
Usar SIEMPRE `VB.toThree(x, y, z, out)` (acepta un `THREE.Vector3` o `{x,y,z}`; sin `out` devuelve un objeto nuevo: no usar así en bucles)
y `VB.fromThree(tx, ty, tz, out)`.
- Un modelo construido mirando a `+X` local con `rotation.y = atan2(simDy, simDx)` mira hacia la dirección de simulación `(simDx, simDy)`.
- Plano en el suelo: `PlaneGeometry` + `rotation.x = -PI/2`; luego `position.x = sim.x`, `position.z = -sim.y`.

**Pantalla/cámara (entrada):** `mx` derecha +, `my` hacia la red (arriba en pantalla) +.
main.js convierte con `VB.CameraRig.getBasis()` = `{fx, fy, rx, ry}` (adelante y derecha de la cámara en el suelo, coords de sim):
`world = (rx*mx + fx*my, ry*mx + fy*my)`. Con la cámara detrás del equipo humano: adelante = `(-1,0)`, derecha = `(0,1)`.

## 4. Interfaces

### 4.1 Contexto compartido `VB.ctx` (lo crea main.js)
| campo | descripción |
|---|---|
| `THREE, renderer, scene, camera` | motor; `camera` es `PerspectiveCamera` (la mueve camera.js) |
| `canvas, container` | `#stage` contiene el canvas WebGL |
| `width, height` | tamaño CSS actual del contenedor |
| `quality` | `{level:'high'|'medium'|'low', rank:2|1|0, pixelRatio, shadowSize:2048|1024|512, shadows, antialias, crowdDensity:1|0.7|0.4}` |
| `isTouch, isMobile` | detección (forzado con `?debug=mobile`) |
| `state` | `'menu' | 'playing' | 'paused' | 'over'` |
| `game` | partido actual (`VB.Sim.createGame`); en el menú es un partido demo CPU vs CPU |
| `timeScale` | escala del tiempo de juego; la gestiona camera.js (cámara lenta). main.js la aplica |
| `realDt, gameDt, time, frame, fps` | tiempos del frame (`time` real acumulado) |
| `debug, params, frozen` | escena de depuración, parámetros de URL, simulación congelada |
| `portraitBlock` | móvil en vertical en partido: la sim se detiene y UI muestra "Gira el móvil" |
| `renderFn` | si no es null, main.js llama `renderFn(ctx)` en vez de `renderer.render(scene,camera)` (post-proceso de arena) |
| `settings` | `{muted, difficulty, quality:'auto'|'high'|'medium'|'low', showHelp (avisos «¡Golpea!»/«¡Salta!»), setPoints (11 | 15 | 21 | 25, por defecto 25: Partido rápido; main.js lo pasa a Sim.createGame como `points`, set decisivo a min(15, points), ver `Sim.setTarget`), ctrlMode ('both' \| 'one', por defecto 'both': fila «Controlar» de la preparación del Partido rápido (en la Carrera siempre 'one'), «A los dos jugadores» / «Un jugador»; main.js lo pasa a Sim.createGame como `ctrl`), format ('2v2' \| '6v6', por defecto '2v2': fila «Formato» de la preparación del Partido rápido y tarjeta «6 contra 6» de Jugar (sprint 3 del 6v6); con '6v6' main.js crea `createGame({format:'6v6', ctrl:'one', ctrlRole:'OH'})` en el pabellón (forceVenue) sin atributos ni insignias del escuadrón; Escenario y Controlar quedan fijos), ctrlPlayer (en desuso: loadSettings lo fuerza a 0; la fila se lee «Controlar ‹ a los dos jugadores ›» / «Controlar ‹ un jugador ›» —en filas estrechas «a los dos»— y en modo Uno llevas siempre al n.º 1), coachTips (true: consejos del partido; ui.js lo pone a false al ganar el 1r partido), camStable (false: con true el temblor de cámara es 0), rumble (true), hudScale (1 \| 1.15 \| 1.3), softFlash (false: destellos de luz y flashes suaves; arena/fx leen `ctx.settings.softFlash === true` cada frame), arena ('hall' \| 'beach', por defecto 'beach' desde el 10-nov —'hall' en `?debug`—: fila «Escenario» de la preparación del Partido rápido (menús v2; ya no está en Ajustes), Palau del Mar / Platja Llarga; `?map=beach` lo fuerza en pruebas; arena.js lo aplica con `onSettings(s, 'arena')`)}` persistido en localStorage (validado en `loadSettings`) |
| `introLeft`, `introSkipReq` | tarjeta de presentación del partido (UI-14): s reales que quedan (> 0 mientras se ve; la sim está PARADA y los eventos iniciales salvo `newMatch` se retienen hasta que acaba) / petición de saltarla |
| `uiDock` | `{side:'left', frac}` con la hoja final acoplada (pantallas ≥ 1000 px; `frac` = borde derecho / ancho) o `null`; lo publica ui.js cada 8 frames y lo lee camera.js (CAM-10) |
| `actions` | `startMatch(opts), toMenu(), pause(), resume(), togglePause(), restart(), setSetting(k,v), toggleMute()`. Un `startMatch` HUMANO pedido mientras el arranque aún ensaya estilos (`VB.UI.bootBusy()`) espera a que acabe (`startWait`, tope 9 s); los de autopilot empiezan al momento |
| `shake(amount, dur)`, `slowmo(scale, realSeconds)` | atajos hacia camera.js |
| `simMove` | `[wx, wy]` entrada de MUNDO del frame (la misma matriz que recibe `Sim.step`; FX la lee para la retícula de apuntado) |
| `endHold` | lo escribe ui.js: celebración de victoria en curso antes de la tarjeta final (main.js pinta a ritmo completo) |
| `canvasAA`, `prewarm(mode)`, `prewarmMs` | MSAA del lienzo; precalentado de texturas al arrancar/empezar partido (ver notes/ui_main.md) |
| `prewarmInfo()` | `{n, total, issueMs, waitMs, pending, drawMs}`: programas precompilados en paralelo bajo el telón (`KHR_parallel_shader_compile` con `VB.Arena.prewarmList()`; sin la extensión, `VB.Arena.prewarmCompile()`) y el render de calentamiento (`warmDraw`). `&warmdraw=0`, `&prewarm=sync`, `&bootwait=0` (pruebas) |
| `frameMs`, `frameMsAvg` | coste JS del último frame / media de la ventana de 2 s (calidad adaptativa y `tools/perf.js`) |
| `qLog` | cambios de calidad adaptativa `{t, rt, level, scale, pr, fps, js, why}` (`rt` = s reales desde el arranque; `t` = `ctx.time`, que va por detrás con frames recortados). `why` incluye `'escala deshecha (xN)'` |
| `cpuBusy` | fracción ocupada del hilo principal en la ventana: máx.(JS del juego / intervalo, suma de tareas largas / 2 s; PerformanceObserver `longtask`). Decide si la escala de render ayuda |
| `fixShadowDepth()` | pone un `customDepthMaterial` compartido por variante a `SkinnedMesh`/`InstancedMesh` (evita recompilar el material de profundidad 4 veces por frame). Llamarlo si se crean casters nuevos después de `onGameStart`/`setQuality` |
| `bootInfo` | tiempos del arranque por módulo en ms (`{t0, renderer, yield, Arena, FX, …, quality, end}`; UI-07) |
| `window.__vbFontFaces` | lo deja el script en línea de index.html: número de caras de `vendor/fonts` (antes Google Fonts) cargadas DE VERDAD (0 si fallan). Para comprobar fuentes, usar esto o buscar en `document.fonts` una cara con `status === 'loaded'`; nunca `document.fonts.check()` (da true sin ninguna cara) |

**Sprint 5 en `VB.ctx`** (main.js): `reduceMotion` (booleano, propiedad PROPIA de ctx: `settings.lessMotion` 'on'/'off', o con 'auto'
`prefers-reduced-motion`; lo leen ui.js `rm()`, camera.js y fx.js), `renderScale` (escala de render vigente), `actions.resetSettings(keys[])`
(restablece un apartado de Ajustes), `bootInfo.version`. `actions.startMatch({drill, autopilot})`: con `drill` = 'serve'|'recv'|'set'|'atk'|
'block'|'free' arranca el Entrenamiento (2v2 siempre; Normal y control 'one' salvo en 'free'; `g.gym` = id, marca de main.js);
`drillEnd` → `state 'over'`; `restart()` repite el ejercicio. URL `&drill=<id>`, `&gymauto=1` (la IA juega por ti), `&nonews=1` (sin
Novedades automáticas), escenas `debug=drill_serve|drill_recv|drill_set|drill_atk|drill_block|drill_free|drill_end` (`&n=` repetición,
`&t=` s). startMatch pasa `mastery: !6v6 && !autopilot` y `aimSet` a createGame, y en cada partido humano llama
`VB.Players.setSignature(VB.CareerLife.signatureNow())` y `setRival(rivalNum | -1)` (en el duelo de la Carrera `nums[1] = [rivalNum, null]`).
`settings` añade (validadas en `loadSettings`, por defecto en `DEFAULTS()`): `volume`, `crowdVol` (migración única: 0,85 × `sfxVol`), `xarVol` (0..1, 0,6: la charanga de la grada, audio.js), `toonSfx` y `onoma` (booleanos, true: capas de dibujo y «¡PAM!» de audio.js; Ajustes › Audio, desde 1.22.0),
`resScale` (0 = auto, 1, .85, .7, .5: fija la escala y para la escala adaptativa), `fpsCap` (0 \| 30; con 30 la calidad adaptativa baja
por debajo de 26 fps y no sube), `showFps`, `camDist` ('near' \| 'normal' \| 'far'), `camCuts` ('all' \| 'less'), `lessMotion` ('auto' \|
'on' \| 'off'), `cbColors`, `ballStyle` ('clasico' \| 'contraste'), `keys` / `padKeys` (objeto plano con solo las diferencias; ≤ 12
acciones), `padDead` (0,1-0,3, por defecto 0,18), `touchSize` (1 \| 1,15 \| 1,3), `touchLayout` (null = de fábrica, o `{hit|jump|set|sw: {x, y, s, o}, joy: {o}}`
con todo opcional: centro en fracciones 0-1 de la pantalla sin zonas seguras y sin espejo, tamaño 0,7-1,5, opacidad 0,3-1; input.js `cleanLayout`
lo sanea campo a campo; desde 1.22.0, informe 4.2), `touchMirror` (false; zurdos: joystick en la mitad derecha y botones reflejados), `aimSet` (true: colocación dirigida de E1), `msTiming`
(false: sello en ms), `ctrlMark` ('small' \| 'normal' \| 'large', por defecto 'normal'), `ctrlMarkCol` ('auto' \| 'contraste') y
`landAid` ('auto' \| 'siempre' \| 'retira' \| 'no', por defecto 'auto') (desde 1.22.0, informe 4.6 / 4.7; solo visuales, Ajustes › Accesibilidad).
`DEVICE_KEYS` van a `make-the-cut.device`, no a `make-the-cut.settings`.

**Vestuario en `VB.ctx`** (main.js, 13-nov-2026): `noteHitch()` (la ventana de fps en curso no cuenta para la calidad adaptativa:
`aq.skip = 1`), `actions.showroom(on, L, o)` (vista previa del Vestuario en el menú; ver «Vestuario» al final) y `actions.looksChanged()`
(el Vestuario guardó: la demo del menú se viste con los looks nuevos).

**Sprint 2-4 en `VB.ctx`** (main.js, 15-nov-2026):
- `replay`: `{phase:'prep'|'in'|'play'|'out', kind:'set'|'match'|'best', i, n}` o null. Lo escribe SOLO `VB.Replay` (objeto reutilizado);
  ui.js, input.js y main.js lo leen (input.js oculta los mandos táctiles; ui.js tapa la hoja final y el HUD).
- `replaySkipReq`: petición de ui.js (toque o «Salir»): `true` = saltar la jugada; `'all'` = salir de todas. main.js (`rpInput`) la consume.
- `actions.portrait(req)` → `{key, url}` (cola de retratos: `url` al momento si está en la caché LRU de 12 URL `blob:`; si no, encola y
  avisa con el evento DOM `vb-portrait` `{key, url}`), `actions.portraitDrop(key)`, `portraitInfo()` (pruebas: `{queue, cached, n, ms, warm,
  freed}`). Los retratos solo se pintan en `'menu'`/`'over'`, nunca en `'playing'` (R8: la previa usa los ya precargados).
- **(22-nov-2026, 4.3 «Jugar ya»)** `actions.playNow(via)` (via `'ya'` \| `'jugar'`): `startMatch({format:'2v2', introKind:'mini', sets:1,
  points:15, playNow: via})`; quien no ha jugado nunca (récord a 0) pasa antes el ajuste `difficulty` al más fácil (salvo `?diff=`).
  `startMatch` acepta `opts.playNow` y lo deja en `g.playNow` (fuera de la sim: ni huella ni g.rng). `?jugar` arranca `playNow('jugar')` tras
  el telón (con un traspaso #mig pendiente, al acabar si no recarga) y se quita del enlace. `VB.UI.firstPoint()` → `{ms, m, via, d}` | null
  (clave del aparato `make-the-cut.firstpt`, no la sube account.js). Pruebas: `debug=menu&now=1` (portada con «¡Jugar ya!»),
  `debug=over&first=1` (hoja con «Y ahora»), `&fp=1` (apunta el primer punto en depuración). Detalle en notes/ui_main.md «Jugar ya».
- **(22-nov-2026, 4.5 «Partidos cortos»)** Ajuste nuevo `matchLen` (`'full'` por defecto \| `'one'` \| `'clutch'`) y `setPoints` acepta 7.
  `startMatch` (solo Partido rápido: sin `career`, `autopilot`, `reto`, `sit`, `start`, `playNow`, `sets` ni `points` en opts) llama a
  `quickShort` → `sets:1` (un set), `start:{setNo:1, score:[p-5,p-5], bo1:true}` («Final apretado»: 20-20 a 25, 10-10 a 15, 16-16 en la
  playa; saca quien diga la semilla) y `quick:true`; deja `g.short = {len, pts, from}` (fuera de la sim). Con `g.short`: sin récord, retos
  (`VB.Retos` counts), insignias, XP del escuadrón ni XP de perfil. `?len=one|clutch` manda (pruebas). Sim: `createGame` acepta
  `points: 7` solo con `opts.quick === true` (no está en `SET_POINTS`; el online sigue en 11-25). Detalle en notes/ui_main.md «Partidos cortos».
- **(22-nov-2026, 4.9 «Retomar el partido»)** `js/resume.js` (`VB.Resume`, ui_main, sin DOM ni THREE): guarda el partido al acabar cada
  punto en la clave del aparato `make-the-cut.resume` (no la sube account.js): `{f:1, v: VB.VERSION, t, kind:quick|career, opts (las
  de startMatch sin career/kit), gOpts (las de Sim.createGame tal cual), map (sede), qs (partido corto), cm (firma del partido de Carrera),
  sc:{score, sets, setNo, one, size}, h: Sim.stateHash, snap: Sim.serialize(g), mods:{ui, ms, bd, rt}}`. Otra versión → se descarta;
  huella distinta al rehacer → se descarta. API: `arm(g, meta)`, `disarm()`, `armed()`, `onFrame(g, events)` (main.js tras
  `UI.update`: guarda en `point` / `challengeResult` / `serveReady` si ya hay algún punto; `gameOver` borra), `save(g)`, `load()`,
  `peek()` → `{kind, score, sets, setNo, one, size, label, sub}` | null, `apply(rec, g)` → bool, `mods(rec, g)`, `clear()`,
  `setLabel(n)` → «1r set» / «2º set» / «3r set», `CAREER` (interruptor de la Carrera: `false`; `?resumecareer=1` lo enciende).
  `actions.resumeMatch()` → bool (Partido rápido: `startMatch(rec.opts + {resume: rec})`; Carrera, solo con el interruptor:
  `startCareerMatch({resume: rec})` si la jornada es la misma). `startMatch(opts)` acepta `opts.resume` (crea con `rec.gOpts`, aplica la
  foto, sin previa, misma sede, devuelve `false` si no cuadra) y `startCareerMatch(o)` acepta `o.resume` (devuelve `false` si falla).
  Se arma en Partido rápido (no autopilot, online, espectador, Entrenamiento, situación de la semana; la Carrera solo con `CAREER` y nunca
  pruebas de fichaje ni extensiones). `setGame` de un partido de verdad nuevo lo borra; `toMenu` a mitad, también. Módulos con
  `resumeGet(g)` / `resumeSet(o, g)` (datos planos; VB.Resume pasa los jugadores a `{$pid}` y la partida a `{$g}`): `VB.UI` (hoja
  final: `stats` y lo sin ver del Vestuario), `VB.MatchStats` (`cur.r` como índice), `VB.Badges` y `VB.Retos` (sus contadores del
  partido). `VB.UI.resumed(g)`: cinta «Seguimos · 18-15 | 2º set». Portada: `#btnSeguir` (billete SPLAT dorado en el sitio de «Jugar ya» /
  «Continuar carrera», que tapa mientras hay algo guardado; `debug=menu&seguir=1` lo deja salir en depuración). Prueba:
  `tools/resumetest.js`. Detalle en notes/resume.md.
- `actions.playBest(i?)`: mejores jugadas desde la hoja final (`VB.Replay.playBest(i, VB.UI.replayDone)`); solo en `'over'`.
- `actions.startMatch(opts)` admite además `map` (id de sede fuera de la Carrera; 6v6 solo sedes de pabellón), `noAttrs`, `noBadges`,
  `reto` (→ `g.reto` y `g.retoOpts`, copia de opts para «Otra vez») e `introKind` ('mini'|'short'|'long'). Los partidos humanos crean la
  partida con `stats: true` (R21: escritura sola; comprobado que no cambia la sim). `restart()` (R16): ejercicio de la Carrera →
  `startCareerDrill`; reto → `startMatch(retoOpts + {introKind:'mini'})`; Carrera → la previa normal; Partido rápido → las mismas opciones
  con previa mini.
- `settings.replays` ('auto' = automáticas en los puntos de set y de partido y la pestaña «Jugadas»; 'end' = solo la pestaña; 'off' = nada).
- `&slow=0.5` (depuración): ritmo fijo de la sim en vivo.

### 4.2 Simulación `VB.Sim` (sim.js) + `VB.AI` (ai.js) + `VB.C` (constantes)
- `createGame(opts)` → `game`. `opts = {demo, autopilot, seed, difficulty ('easy'|'normal'|'hard'|'expert' = Fácil/Normal/Difícil/Experto, alias castellanos; orden en `VB.DIFF_ORDER`, nombre visible `VB.DIFF[k].name`), serveClock (false = sin regla de 8 s), stats, rookie (primer partido: la CPU saca más suave; sin efecto en Difícil/Experto), present (pausas de presentación del punto, SIM-03: main.js lo pone en partidos humanos sin autopilot), ctrl ('both' por defecto: el control pasa a quien da el siguiente toque; 'one': el humano lleva siempre a `teams[0][0]` y la IA al compañero en todo, saque incluido, sin eventos `switch`; queda en `g.ctrlMode`; main.js lo toma de `ctx.settings.ctrlMode`), ctrlIdx (0 \| 1, solo con ctrl 'one': 0 = `teams[0][0]` n.º 1, 1 = `teams[0][1]` n.º 2; queda en `g.ctrlIdx`; con 1 el orden de saque del equipo 0 va en espejo; el juego pasa siempre 0, el 1 solo con `&ctrlidx=1` o `opts.ctrlIdx` en pruebas), ctrlRole ('OH': 6v6, sprint 3; puesto del jugador del humano, el primero de ese puesto = OH1, n.º 2; v1 solo el receptor, `CTRL_ROLES6` en sim.js; queda en `g.ctrlRole`, '' en 2v2. En 6v6 sin `demo` `ctrlMode` es siempre 'one')}`.
  `demo`: CPU vs CPU (menú). `autopilot`: partido "humano" pero el equipo 0 lo juega la IA (escenas de depuración).
- `step(game, dt, input)` — paso fijo `1/120`. `input` en coords de MUNDO: `{move:[wx,wy] (|v|≤1), hit, jump, jset, switchPlayer}`;
  `hit/jump/jset/switchPlayer` son flancos (pulsado en este paso). En saque humano: `move` desplaza al sacador a lo ancho y apunta.
  `jset` (COLOCAR, opcional): en el suelo y en el saque = `jump`; en el aire = **colocación en salto** (ver «Colocación en salto» abajo).
  `aim` (opcional, controles PC 25-nov-2026): `[x, y]` = PUNTO del mundo bajo el cursor (m, mundo canónico, cuantizado en origen: 0,1 m en
  x y 0,05 m en y) o ausente / `null`. Sin `aim` la sim es la de siempre bit a bit. Con él, `move` SOLO mueve y el punto apunta: dianas
  del saque (también en 'ready'), del remate y de la colocación en salto (solo con el punto en el campo propio) hacia él con su velocidad
  de siempre (`aimCarry` a 0); en la ventana de colocación (`setWin`) `g.setDirA` = el ángulo cuyo destino de `setAim` queda más cerca
  del punto (2v2; fuera del campo propio NaN) o el sector cuyo atacante (`VB.AI6.previewSet`) tiene el destino más cerca del punto
  (6v6, a los dos lados de la red), sin arrastre; dejada, balón libre y remate sin mira libre con `pointToAim`: la dirección UNITARIA
  hacia el punto (como teclado y stick; `null` en el centro exacto = sin dirección). Con el ratón, main.js congela la cámara del despegue
  mientras hay diana de remate o de colocación en salto (el punto no se mueve con la mano quieta). El 1r toque y el bloqueo no apuntan. Funciones: `Sim.aimPt(input)`,
  `Sim.pointToAim(g, p, pt, shot)`, `Sim.setAngPt(g, p, pt, w)`, `Sim.attackTarget`; `aimPoint(g, out, move, pt)` acepta el punto.
- `drainEvents(game, outArray)` — mueve los eventos pendientes a `outArray`.
- `predict(game, zt, out)`, `predictLanding(game, out)`, `focusPoint(game)` (pr1 o pr3 según toque), `canReach(game, p)`, `other(game, p)`, `side(team)`, `isHuman(game,p)`.
- **Estado de `game`** (lectura para todos): `mode ('serve'|'rally'|'point'|'over')`, `demo`, `autopilot`, `time`,
  `players[4]`, `teams[2][2]`, `ball {x,y,z,vx,vy,vz,held,spin,speed}`, `score[2]`, `sets[2]`, `setNo`, `setScores[[a,b]...]`,
  `serving`, `serverIdx`, `touchTeam`, `touches`, `lastPlayer`, `lastTeam`, `lastKind`, `ctrl` (jugador humano), `jobs[2]`,
  `pr1`/`pr3` (`{x,y,z,t}` cruce a 1 m / 3 m bajando), `setPoint`/`matchPoint` (equipo o -1), `finished`, `lastPoint`, `rally {t, hits}`.
- **Jugador**: `{id, team, idx, num, x,y,z, vx,vy (velocidad real), vz, anim, cool, onGround, lastAction, actionT}`
  `lastAction ∈ '' | 'pass' | 'set' | 'spike' | 'free' | 'serve' | 'block' | 'swing' | 'jump' | 'toss' | 'dive'`, `actionT` = segundos desde entonces.
  Añadidos: `down` (>0 = en el suelo tras plancha), `shot` (subtipo del último toque; dejada = `lastAction 'spike'` + `shot 'tip'`), `grade`,
  `jvx/jvy` (deriva en el aire), `lvx/lvy` (impulso de plancha).
- **Añadidos al estado** (ver notes/sim.md §2): `difficulty`, `prof[team]`; saque: `server`, `serveState ('ready'|'toss')`, `serveJump`,
  `serveAuth` (ya pitó el árbitro), `serveClock` (s que quedan de los 8), `serveT`, `tossT`, `jumpAt`; gesto humano: `hitBuf`, `swingLive`, `swingShot`, `swingAim/swingHasAim`;
  `digMargin` (s; margen de defensa del último remate: >0 el defensor llega con tiempo, <0 al hueco); `lastLand` (`{x,y,inside,t}` primer bote del rally, `null` desde `serveReady`);
  `jobMem/jobMemT/jobSwT/jobHop` (memoria interna de la IA para quién va al balón);
  `lastGrade`, `lastShot`, `lastTouchT`, `netSince`; balón: `ball.dip`, `ball.wobA/wobF/wobP` (baile del flotante).
- **Revisión 2**: `g.tm` (`{assist, swing, lock}` ayuda de timing del humano por nivel, `VB.TIMING[nivel]`); `g.defRole` (`''|'dig'|'block'`:
  al colocar la CPU el humano defiende y su compañero bloquea; CAMBIAR durante la colocación = bloquear tú); `g.recvRisk` (dificultad del
  último saque para el receptor); `g.blockBy` (último bloqueador); `g.courtSwap3` (ya se cambió de campo a los 8 del 3r set);
  `p.shot` admite `'body'` (el balón le da en el cuerpo: cuenta como toque).
- **R4 (verificación de reglas)**: `g.atkServe` (`{team, player}`: ataque del saque rival por encima de la red en zona de ataque pendiente; solo es falta si el balón cruza entero el plano de la red o lo toca el bloqueo rival; se borra en cada toque y en `serveReady`); `rookie` tiene efecto real en Fácil/Normal (`rookieProf(pr, on, diff)`: en Fácil solo saque suave y `srvErr` ×0,65; en Normal además remate un 10 % más lento, `atkErr` ×1,4, `aimNoise` ×1,25, `dig` ×0,8, `block` ×0,5).
- **R5 (verificación 2)**: criterio único de remate `isAttackContact(p, b)` (interno: `p.z > 0,25 && |b.x| < 3,8 && b.z > NET_H + 0,1`) que usan `hit()` y `aimPoint()` (la retícula promete el mismo tipo de golpe que sale). Un saque/remate que roza la cinta y cae dentro sin que nadie lo toque es `how:'ace'|'kill'` (ya no `'error'`).
- **Revisión 3**: `g.antennaHit` (`{x,y,z}` del contacto con la antena en este punto, o null; se borra en `serveReady`); `g.aimIn`/`g.aimOn`
  (dirección de apuntado de la entrada del último paso); `VB.DIFF.demo` (perfil de la demo del menú, fuera de `VB.DIFF_ORDER`).
- **Pulido ola 1 (SIM-01/02/03)**: estado nuevo `present` (bool), `hold` (s de la pausa en curso; `g.timer` arranca con él), `streakTeam/streakN`, `rally.digs`,
  `atkHuman/atkGrade`. `g.lastPoint` copia `team, reason, text, how, highlight, digs, streak, savedSetPoint, signal, touchedOut, landSide, hold, setWon, matchWon`.
  Funciones: `VB.Sim.skipHold(g)` → bool (en `'point'`/`'over'`, tras ≥ 0,8 s de pausa, recorta `g.timer` a 0,3 s como mucho; nunca en `'serve'`/`'rally'` ni con el
  partido terminado), `VB.Sim.highlightOf(o)` (fórmula pura del `highlight`, notes/sim.md §P1); constantes `VB.HOLD` (`{routine 1.9, big 2.4, bigAt 0.55, set 4.0, match 4.2, eight 1.4, skipAfter 0.8, skipTo 0.3}`).
  Con `present` las pausas son 1,9 s (normal) / 2,4 s (`highlight ≥ 0,55`) / 4,0 s (set, con el cambio de campo; antes 3,4, cambiado por CAM-09) / 4,2 s en `'over'` antes de `gameOver`; sin él, como antes
  (1,9 / 3,6 / 2,2). `setupServe` coloca el balón en la mano del sacador ya en el paso del `serveReady`.
- **Pulido ola 2 (SIM-04, ritual del sacador CPU)**: estado nuevo `seed` (int), `serveNo` (saques puestos), `cpuTossIn` (s de juego hasta el lanzamiento
  programado de la CPU; decrece de forma monótona desde el `serveReady`, 0 en el paso del `toss` y hasta que acaba el saque; -1 con sacador humano y fuera
  de `'serve'`; `g.timer` vale lo mismo en el saque de la CPU), `ritual` (objeto persistente, solo lectura: `{on, phase:'none'|'wait'|'pre'|'dribble'|'juggle'|'post'|'done',
  t (s desde el silbato), dur (0,8-1,6), bounces (1-3), n, u (0..1 del bote en curso), player, rx, ry, cyc, td, tu, v0, vu, vc, vi, pre, post, still, press}`).
  `serveClock` corre también para la CPU tras el silbato (lanza siempre con ≥ 6,3 s; UI y audio solo lo muestran al humano). Durante el ritual `ball.held`
  sigue siendo el sacador, pero en `'dribble'` el balón bota delante de él con velocidad real: una regla que mire `b.z`/`b.vz` en `'serve'` debe usar
  `g.ritual.on` o la mano. En la PLAYA (`g.beach`, 12-nov-2026) no hay bote: la fase central es `'juggle'` (toquecitos hacia arriba con la mano
  delante del pecho, `VB.RITUAL_BEACH`), con los MISMOS tiempos (silbato → lanzamiento idéntico, sin g.rng) y eventos `juggle` en vez de `dribble`.
  `VB.Sim._holdPos(g, p, out)` = punto de la MANO izquierda (con el balón salvo en los botes). `VB.Sim.ritualAt(g, t, out?)` →
  balón del ritual en el instante `t` sin tocar nada (o null). `VB.RITUAL` (constantes; `tossBy` 4,5 s; demo del menú: `demoBounces` 1, `demoMax` 0,8 s, `demoWhistle` 0,2 s = silbato de la demo, `demoHold` 1,65 s = pausa rutinaria de la demo; solo con `g.demo`: partido humano y autopilot no cambian). `createGame({ritual:false})` = flujo anterior
  byte a byte (pruebas). El estilo (botes, tempo) sale de un hash de `seed` + `player.id`: no gasta `g.rng`, pero desplaza los resultados de cada semilla.
  Lanzamiento de la CPU 1,5-2,3 s tras `serveReady` en partido (demo 1,2-1,5). `VB.HOLD.set` = 4,0 s (antes 3,4: órbita del cierre + grúa, CAM-09).
- **Pulido ola 3 (SIM-05, highlight calibrado)**: `point` añade `clutch` (bool: final apretado — con el marcador de ANTES del punto, el que va delante está en los últimos 8 puntos del
  set, ≥ 17 de 25 o ≥ 7 de 15, y la diferencia es de 2 o menos); `g.lastPoint` también lo copia. `highlight` usa los pesos de `VB.HL` (solo lectura; notes/sim.md §P3:
  tope conjunto peloteo + defensas 0,4, bloqueo directo +0,4, ace +0,25, remate perfecto humano +0,1, punto de set +0,15 o final apretado +0,28 (el mayor), punto de partido +0,45).
  Función nueva: `VB.Sim.clutchOf(s0, s1, target)`. Umbrales para los demás: `VB.HOLD.bigAt` (0,55, «punto grande»: cinta grande, pausa larga) y 0,8 («enorme»: casi solo en
  punto de set/partido). CPU vs CPU: ~20 % de los puntos ≥ 0,55 y < 5 % ≥ 0,8 fuera de punto de set/partido (simtest lo comprueba en 20 partidos completos).
- **Constantes nuevas en `VB.C`**: `IN_TOL` (0,21 m = `C.BR` desde el 12-nov-2026: dentro si cualquier parte de la huella del balón dibujado toca la línea, FIVB 8.3; úsese también para pintar dentro/fuera), `WINDUP` (0,07 s de armado del brazo),
  `ASSIST` (0,16 s), `SWING` (0,30 s), `HOLD_Z/HOLD_FWD/HOLD_SIDE` (balón en la mano izquierda del sacador antes del lanzamiento).
- **Funciones añadidas**: `hitWindow(g, p?, out?)` → `{t (s hasta el contacto ideal; <0 ya pasó), press (s hasta el momento ideal de PULSAR = t − WINDUP), d, dz, reach, kind, zc, x,y,z, active, canReach, attack, jumpT}`
  (reutiliza un objeto interno si no se pasa `out`), `aimPoint(g, out?, move?)` → `{x,y,kind:'serve'|'spike'|'tip'|'free', mode:1|2, aimed, spread, spreadPoor}`
  o null (destino previsto del golpe del humano sin el error de ejecución; `move` = `ctx.simMove`; lo usa fx.js para la retícula), `predictKind(g,p)`, `canDive(g,p)`, `timingQ(te)`, `gradeOf(q)`, `normDiff(d)`; `VB.DIFF`;
  `VB.AI.serveTarget(g, sv)`, `VB.AI.openSpot(g, p, minDepth, out, atk, mem?)` (`mem` desde 1.22.0: 'atk' | 'srv' | omitido = lo de siempre), `VB.AI.remember(g, p, kind, x, y)` y `VB.AI.MEM` (1.22.0, IA variada; abajo); `VB.DIFF_ORDER`, `VB.TIMING`; internos de test `_inBlockVol`, `_serveRisk`, `_recvFail`, `_refreshPred`.
- **IA variada (1.22.0, informe 4.8; notes/ia-variada.md)**: `g.aiMem` (en el literal de `createGame`, vaciada en `newGame`; datos planos que
  `copyGame` copia; netview la clasifica 'as') = `{atk, srv: [[c, c, c] × 2], lane: [[l, l] × 2], rcv, set: [[id, id] × 2]}` por equipo: casillas de
  openSpot (4 profundidades × 5 laterales, relativas al lado; −1 = nada) de los 3 últimos remates y saques de la IA, carriles de los 2 últimos
  remates (1 diagonal, 2 línea), receptores (id) de los 2 últimos saques y atacantes (id) de las 2 últimas colocaciones 6v6. `openSpot(…, mem)`
  resta `VB.AI.MEM.rep/lane/rcv` a lo repetido pero solo elige entre casillas a ≤ `MEM.tol` de la mejor; `serveTarget` no va a por el mismo
  receptor 3 veces seguidas; `VB.AI6.chooseSet`/`previewSet` dan peso × `MEM.set` al atacante de la IA (nunca al humano) que recibió las 2
  últimas. NUNCA gasta `g.rng` (mismas llamadas por decisión); sin `g.aiMem` (p. ej. una partida creada a mano sin la clave) todo es lo de
  antes. Mueve las huellas a propósito: `fp-2v2.json`, `fp-mastery.json` y `fp-salto.json` regeneradas el 22-nov-2026; medidor y
  comprobaciones en `tools/variedadtest.js` (variedad de destinos con y sin memoria, determinismo, rollback con copyGame y que Experto no se ablande).
- **Sprint Carrera (9-nov-2026; detalle en notes/sim.md «Sprint Carrera»)**:
  - `opts.badges = [[b7, b11], [b3, b9]]` (misma forma que `attrs`), `b = {idInsignia: nivel 1-3}` o null → `p.badges = {id: nivel}` (o null). Sin `badges` la sim es idéntica
    (no gasta azar). `VB.Sim.BADGE_IDS` = `['canon','mira','rompemanos','seda','bombardero','flotador','muro','ancla','red','motor','sangrefria','lider']`; tablas por nivel en
    `VB.BADGE` (solo lectura); `VB.Sim.badgeLevel(p, id)`, `VB.Sim.aiReact(g, p, pr)`, `VB.Sim.aiTiming(g, p, pr)`, `VB.Sim.reachOf(g, p)`. Valen para humano e IA.
  - **Saque dirigible**: `g.aim3 = {on, x, y, kind:'spike'|'serve'}`. Con sacador humano `on = true`, `kind 'serve'` desde el `serveReady` (en `'ready'` el stick mueve al
    sacador y la diana queda quieta; durante el lanzamiento el stick la mueve a 12 m/s por el campo rival, |x| 1-9, |y| ≤ 4,5; empieza en (−7, 0)). `doServe` apunta a la diana
    con `VB.Sim.serveSpread(q, jump)` de dispersión (perfecto ≈ exacto; el flotante sigue bailando, conserva un 25 % del desvío). `aimPoint` en saque → `kind 'serve'`,
    `spread`, `spreadPoor`, `spreadNow` (null antes del silbato). `hit.target` del saque = la diana. `attrK().srvSpread`. La CPU no cambia.
  - `g.atkSet` (colocador del último ataque).
  - `opts.ref = {p1, p2, p3, d1?, d2?, d3?, chal}` (Carrera: error arbitral y challenge por competición, `VB.Career.matchSetup().ref`): sustituye a `VB.REF_ERR` en ese partido
    (`g.refErr`) y `chal` = challenges por set (`g.chalPerSet`; 0 = sin challenge, la UI oculta el contador). Sin `ref`, idéntico (`VB.Sim.refErrP(dist, g?)`).
  - `opts.nums = [[n1, n2], [n3, n9]]` (cada hueco o equipo puede ser null): dorsal propio (`p.num`); players.js y ui.js ya leen `p.num`.
  - **N jugadores (sprint 1 del 6v6, 10-nov-2026)**: `opts.format = '2v2' | '6v6'` (por defecto '2v2', idéntico byte a byte; '6v6' solo con
    `?format=6v6`; reglas, líbero e IA propia desde el sprint 2, ver §4.3). Estado: `g.format`, `g.size` (2 | 6), `g.rot[t][z-1]` (jugador en la zona z; `rot[t][0]` saca) y
    `g.lineup` (rotación de inicio de set), ambos `null` en 2v2. Jugador: `role` ('S'|'OH'|'MB'|'OPP'|'L', '' en 2v2), `zone` (1-6), `front`;
    `id = team·2 + idx` en 2v2 y `team·16 + idx` en 6v6 (claves dispersas: nadie debe suponer ids contiguos). Ningún módulo debe suponer 4
    jugadores: bucles con `g.players.length` / `g.teams[t].length`; «el compañero» = `VB.Sim.other(g, p)` (2v2: el otro; con más, el más
    cercano). Helpers puros (sin azar, sin asignar por frame): `mates(g, p)` (array cacheado, no modificar), `nearestMate(g, p, x?, y?)`,
    `mateBadge(g, p, id)`, `zoneOf(g, p)`, `zonePos(t, z, out?)`, `isFront(g, p)`, `ZONE`, `rotate(g, t)`, `serverOf(g, t)`,
    `refreshTeams(g)` (tras cambiar quién está en pista). Ganchos: si existe `VB.AI6`, `AI.computeJob` y `AI.pos` le delegan con `g.size !== 2`.
    Huella del 2v2: `tools/fingerprint6.js` + `tools/fp-2v2.json` (simtest la exige).
- **Vóley playa (10-nov-2026)**: `opts.venue = 'beach'` (solo 2v2; main.js lo pasa con `VB.Arena.venue()`, también a la demo del menú y a
  las escenas de depuración) → `g.beach = true`, `g.venue = 'beach'`. Sin `venue` (o `'hall'`), el pabellón byte a byte (huella idéntica).
  Pista POR PARTIDA: `g.HL` / `g.HW` (9 / 4,5 en el pabellón; **8 / 4** en la playa, `VB.C.BEACH`) y `g.cs` (escala respecto a 18×9: 1 / 8⁄9).
  `VB.Sim.court(g | 'beach' | 'hall')` → `{HL, HW, cs, beach}` (cacheado, no modificar): quien pinte o encuadre la pista debe usarlo, no
  `C.HL/C.HW`. `lineDist(x, y, g)` (sin g, la de 18×9). Reglas de playa (`VB.BEACH`, solo lectura): sets a 21 y el 3r a 15 (`g.points = 21`
  aunque se pida otro), cambio de campo cada 7 puntos jugados (cada 5 en el 3r; sin el de los 8), el toque de bloqueo cuenta como toque
  (`g.touches = 1` tras él; el bloqueador puede dar el siguiente), la dejada se juega de nudillos («pokey»: más tensa; `hit.pokey = true`,
  `shot` sigue `'tip'`; textos «Pokey fuera»), y una colocación de dedos «poor» puede ser **dobles** (`point reason 'double'`, texto
  «Dobles en la colocación de dedos»; humano: según el timing, también en salto, `VB.Sim.dblSetP(te, grade, jset)` y
  `VB.BEACH.dblA0/dblA1/dblP0/dblP1/dblJump/dblMax`, azar por `hash01`, no `g.rng`). Sin rotación (el saque alterna en el equipo como en 2v2). `newMatch.venue`. Evento `courtChange`
  con `why: 'swap'` (+ `every` 7|5, `pause` = `VB.BEACH.swapHold`). Cambiar el escenario en mitad de un partido espera al siguiente (main.js).
- **Saque**: `serveReady` → silbato a los 0,7 s (antes no se puede lanzar) → GOLPEAR lanza flotante / SALTAR lanza en salto (`toss`)
  → GOLPEAR en el momento justo golpea (`hit kind:'serve'`). Si el balón cae sin golpearlo o pasan 8 s → falta de saque (`point reason:'serve'`).
- Solo sim escribe en `game`. Los demás módulos lo leen y NUNCA lo modifican.

**Sprint 5 · Maestría (E1; detalle en notes/sim.md «E1 (sprint 5)»).** Todo detrás de `createGame({mastery:true})` →
`g.mastery = !!opts.mastery && !demo && !autopilot && !rot` (2v2 humano). Finta (1.17.0): `g.feintOn = (g.mastery || opts.feint) && !demo && !autopilot` (también 6v6, sin el resto de la maestría); su timing sale del cambio a SALTAR/COLOCAR. El azar nuevo sale de `VB.Sim.hk(g, salt)` (hash de semilla,
set, marcador y toques), nunca de `g.rng`: la huella 2v2 no cambia. Opciones `opts.mastery`, `opts.aimSet` (colocación dirigida; false =
neutra). Mecánicas: **finta** (GOLPEAR y, ≥ 0,06 s después y antes del contacto, SALTAR o COLOCAR → dejada o colocado; con el bloqueador
CPU en el aire la defensa puede quedar «batida», `DIFF.feintBeat`), **golpe colocado** (COLOCAR en el 3r toque: `kind 'spike'`,
`shot 'roll'`), **al filo** (apuntar hasta 0,05 m de la línea: `VB.Sim.edgeOf`, más dispersión y más manos fuera), **colocación
dirigida 2v2** (stick ↑ rápida, ←/→ carril, ↓ alta; zona muerta 0,6) y **jugada perfecta** (`g.chain`/`g.chainH`: remate perfecto con
cadena 3 y ≥ 2 toques humanos). Estado: `g.mastery, g.aimSet, g.atkMove ('' \| 'feint' \| 'roll' \| 'edge' \| 'quick'), g.atkEdge,
g.lastTempo, g.feintT, g.chain, g.chainH, g.stats.mastery {feint, roll, edge, quick: [usos, puntos], tool, lane, high, cpu:{roll, lane}}`.
Funciones: `VB.Sim.altReady(g)` → '' \| 'jset' \| 'roll' (qué hace COLOCAR ahora), `VB.Sim.setPreview(g, out)` → null \| `{x, y, tempo}`,
`VB.Sim.setWin(g)` / `VB.Sim.setTurn(g)` (C2: ventana de colocación del humano; `setTurn` sin la opción `aimSet`, la que usa COLOCAR en el suelo),
`VB.Sim.edgeOf`, `VB.Sim.hk`; `VB.MASTERY` (constantes); `aimPoint` añade `out.edge` y `kind 'roll'`. `VB.DIFF[k]` añade `feintRead,
tipRead, roll, zoneSet, feintBeat`. Sin acciones de entrada nuevas. Si un lote cambia a propósito la maestría, regenerar
`tools/fp-mastery.json` con `node tools/fingerprint6.js --variant mastery --write` y decirlo.

**Sprint 5 · Entrenamiento (E6; detalle en notes/sim.md «E6 (sprint 5)»).** `createGame({drill})` con 'serve' \| 'recv' \| 'set' \| 'atk' \|
'block' \| 'free' (id desconocido o demo → sin ejercicio; `format '6v6'` + drill → 2v2). `g.drill` está SIEMPRE en el partido: `null` fuera del
modo, si no `{kind, n (0-based), of, total, pts, last, target {x,y,r,r2} | null (mundo, ya × g.cs), idle[2], cpu, mateIdle, best, done,
srvJump, reps[], jumped}`. Con `g.drill` (salvo 'free') control 'one' en el n.º 1, sin `present`, sin `rookie` ni reloj de 8 s; ningún
ejercicio tiene error arbitral ni challenges. `VB.DRILL {hold, order, text, kinds{…medals}}` (solo lectura; `medals` = umbrales de
bronce/plata/oro que usa `VB.Gym.medalsOf`), `VB.Sim.drillStage(g)`, `VB.Sim.drillScore(kind, ctx)` (pura → `{pts 0..3, res, text, d}`),
`VB.AI.leaving(g, team)` (la IA ha decidido dejar botar el saque: lectura pura de `g._lv`).

**Sprint 2-4 (sim, 15-nov-2026; notes/s234/T1.md).** Solo añadidos, sin azar nuevo ni eventos nuevos (huellas idénticas):
- `g.rng.get()` → uint32 / `g.rng.set(v)`: estado del generador sin gastar azar (misma secuencia de siempre).
- `VB.Sim.copyGame(dst, src)` → dst: copia profunda y estructural de `src` sobre una partida `dst` creada con las mismas opts (las sombras de
  `VB.Replay`). Jugadores emparejados por `p.id` (toda referencia a un jugador acaba en los de `dst`, también los campos de banquillo y
  cambios de carrera-pista); sin tabla de campos que mantener. Excepciones: `rng` (get/set), `events` (vacío), `stats`, `replay` y `opts`
  (los de `dst`). Coste: 28 µs en 2v2, 108 µs en 6v6 con banquillo; asigna ~2,8 KB por copia en régimen.
- `VB.Sim.stateHash(g)` → uint32: FNV-1a del balón, posiciones, marcador, sets, `setNo`, modo, `rng.get()` y tiempo. Puro.
- `g.replay = false` en `createGame` (las sombras lo ponen a true; la sim no lo lee). Lo que muta `g` fuera de `Sim.step` (`requestSub`,
  `setCtrlRole`, `skipHold`, `challenge`) no se graba: hoy solo actúa en pausas, fuera del tramo que se repite.

**Online, fase 0 (net, 16-nov-2026; detalle en notes/net.md).** Cambios en `js/sim.js` / `js/ai.js` hechos por la fase del online, todos detrás
de `opts.online` (huellas `fp-2v2.json` y `fp-mastery.json` idénticas; pruebas en `tools/mptest.js`):
- `createGame({online: true, humans: [h0, h1], even, venue, points, bestOf: 1|3, timeouts, seed, present, stats})`, `h = {idx, aimSet, attrs, badges}`.
  Hueco s = equipo s (anfitrión = equipo 0). Fuerza 2v2, control 'one' (cada humano lleva a UN jugador), maestría, nivel 'normal',
  `g.prof = [DIFF.mate, DIFF.mate]` y `g.tm = VB.TIMING.online` (= Normal). A 21 y 1 set por defecto (`g.bo1`); `even` = «Igualado».
- `Sim.step(g, dt, [in0, in1])`: cada entrada con los bits `chal`, `tmo`, `skip` (flancos) y `ai` (nivel). Tiempo muerto APAGADO por
  defecto (sin pausas en juego; solo con `timeouts: true`: 30 s, 1 por set y equipo, en balón muerto cuando ya no queda ventana de
  challenge, nunca entre sets); pausa de 10 s entre sets; «Continuar» (`skip`) solo salta una pausa cuando lo han pulsado los dos.
- Estado: `g.online`, `g.hum[s]` (gesto de cada humano), `g.hT` (hueco activo: sus campos están en los de siempre de `g`; tras cada paso, el
  0), `g.skipReq`, `g.tmoReq`, `g.tmoLeft`, `g.tmoPer`, `g.tmo`, `g.bo1`. Eventos nuevos: `timeoutReq`, `timeout`, `timeoutEnd`, `timeoutCancel`,
  `skipReq`, `slotAI`; el evento `point` online lleva `text1` (texto visto desde el invitado; `text` es el del anfitrión).
- Funciones: `Sim.useSlot(g, t)` (solo sim/IA: la interfaz lee con `slotGet`), `Sim.slotGet(g, t, k)`, `Sim.humOn(g, t)`, `Sim.humSlot(g, p)`, `Sim.setSlotAI(g, s, on)`, `Sim.jsetHum(g, t)` /
  `Sim.jsetHumSw` (lectura de la IA), `Sim.ONLINE {setPause, tmoDur, tmoMin, tmoPerSet}`, `Sim.serialize(g)` → objeto JSON-able y
  `Sim.deserialize(obj, dst)` → dst idéntica bit a bit (o null si `obj.v !== Sim.SER_V`, hoy 2). `serialize` deja
  antes el hueco 0 activo (foto canónica).

**Online, fase 1 (net, 16-nov-2026; detalle en notes/net.md).** Ficheros nuevos del especialista `net`, sin DOM ni THREE (se prueban en Node):
- `js/net.js` → `VB.Net`: `new Session({slot: 0|1, link, opts (createGame; el invitado puede pasar null y adopta las del anfitrión), delay
  (2 tics), name})`. `session.advance(now ms, entrada) → {g (partida predicha), events (para presentar, sin repetir tras un rollback;
  gameOver solo confirmado), confirmed, status ('connecting'|'starting'|'playing'|'waiting'|'over'|'ended'), tick, gcTick, ping,
  waitMs, unstable, canAI, startIn, solo, valid, result, rivalSolo, gone}`; `request('chal'|'skip'|'tmo')`, `setAway(bool)` (bit `ai`),
  `vsAI()` (el rival puede volver hasta 60 s después de perderse), `quit()` (tras el final no cambia el resultado),
  `confirmedGame()` (lo que deja huella sale de AHÍ), `predictedGame()`, `initEvents`, `rivalName` (nombre, nunca correo ni IP).
  Fase 6: `stepInputs()` = las dos entradas del último paso confirmado (`[hueco 0, hueco 1]`, decodificadas, objeto reutilizado); solo
  vale dentro de `onTick(tic, gc)` (opción de la sesión, tras cada `Sim.step` de gc que no sea la resimulación de una reparación).
  Entrada = `{move (mundo canónico), hit, jump, jset, chal, skip, tmo, ai, aim?}`, cuantizada (int16 + bits) antes de usarla en local.
  Controles PC: la palabra de botones del anillo es de 32 bits (bits 0-7 los de siempre, bit 24 = hay punto `aim`, bits 8-15 / 16-23 =
  el punto en int8); en el cable, tipo 1 sin punto (como siempre) y tipo 5 con él (ver notes/net.md). `bot(slot, seed, prof, {aimPt})`.
  Transportes `{send(ch, data), poll(now), close()}` (`'in'` no fiable, `'ctl'` fiable y en orden): `memPair({lag (RTT), jit, loss, seed,
  clock})` y `BcLink({room, slot, lag, jit, loss})` (BroadcastChannel). `bot(team, seed)`: bot de solo entrada para pruebas.
- `js/netview.js` → `VB.NetView`: `mirror(view, g, slot)` (copyGame y, para el invitado, `flip`: giro de 180°, parejas por equipo
  intercambiadas, equipos 0 ↔ 1 y su hueco como activo: `view.ctrl` = su jugador), `mapEvents(evs, view, slot, out)` (copias remapeadas;
  el punto con `text1`), `inputToWorld(inp, slot)`. Clasificación cerrada `FIELDS` / `PLAYER` / `NESTED` / `EVENT`: un campo nuevo en `g`,
  en un jugador o en un evento hace fallar `tools/viewtest.js` hasta que se clasifica allí (girar, intercambiar, equipo o tal cual).
- `js/main.js` (rama online, hecha por net): `ctx.actions.startOnline({slot, link, opts, name})`, `ctx.net` (sesión y vista), `ctx.netBot`
  (depuración), `ctx.actions.netVsAI()` / `netQuit()`. Con `ctx.net` el frame no usa `acc`/`MAX_STEPS`/`timeScale`, ni pausa (Esc enseña
  «Abandonar»), ni intro ni repetición; `ctx.game` es la vista. HUD propio `#netHud` (rival, ping, esperas) y `#netTag` (nombre del rival
  con flechita encima de su jugador). Prueba: `?net=bc&slot=0|1&lag=&jit=&loss=` (implica `ctx.debug = 'net'`: sin récord ni XP).

**Online, fase 2 (net, 16-nov-2026; detalle en notes/net.md «Fase 2»).** Transporte real y lobby. Ficheros nuevos de `net` (entran en
`js/net*.js`) y prueba nueva `tools/roomtest.js` (también de **net**):
- `js/netroom.js` → `VB.NetRoom.create({base, auth, ver})`: salas y señalización en Firestore por REST (sin DOM; Node y navegador).
  `list()`, `open(cfg)`, `beat(patch)`, `get(id)`, `byCode(code)`, `join(id, nombre)`, `leave(id)`, `close()`, `putSig/getSig/delSig`,
  `sweep()`, `bye(role, id)` (al cerrar la pestaña, keepalive); la oferta lleva `to` (uid del invitado) y la respuesta `uid` (quien la
  escribe), y cada una solo la lee su destinatario y el anfitrión; errores con `.code` `'off'` (reglas sin desplegar), `'denied'`, `'auth'`, `'net'`, `'full'`, `'gone'`, `'version'`.
  Además `cleanName` (nombre visible de 2-16 unidades UTF-16 como las reglas, nunca con @), `newCode/codeOk/normCode` (6 de `23456789ABCDEFGHJKMNPQRSTUVWXYZ`).
- `js/netrtc.js` → `VB.NetRtc.Link`: enlace WebRTC (`'in'` no fiable id 1, `'ctl'` fiable id 2, negociados), mismo contrato que
  memPair/BcLink más `offer()/answer(sdp)/accept(sdp)`, `state`, `onstate`, `onclose`, `info()` (solo el TIPO de par, nunca la IP).
- `js/netlobby.js` → `VB.NetLobby`: la página Online (`open(host)`, `leave()`, `back()`, `side(el, d)`, `focus()`, `menuOn()`), la
  conexión (señalización, «pre» con nombre y atributos del invitado, `ctx.actions.startOnline`) y la renegociación si la conexión se cae
  en pleno partido; en `pagehide` suelta la sala o el hueco. Guardados por aparato (nunca a `DOCS`): `make-the-cut.nick` (tu nombre en el online, solo si lo escribes), `make-the-cut.anon` (número de «Jugador NNNN», js/namefilter.js) y `make-the-cut.netroom` (última
  configuración de sala). `MENU_ON` (`true` desde la fase 4: la tarjeta Online de Jugar sale para todo el mundo; con `false` solo con `?online=1`).
- Toques en ficheros de **ui_main** hechos por esta fase (pedidos por el orquestador; mínimos): `index.html` (scripts nuevos, tarjeta
  `#btnOnline` oculta en Jugar, página `#mpOnline` con `.ol-body`), `js/ui.js` (página `'online'` en `pageEl/pageFocus/setPage/menuGo`,
  `menuBack` pregunta antes a `NetLobby.back()`, ←/→ con `NetLobby.side`, y **sin récord, XP, perfil, insignias, retos ni Vestuario en
  un partido online**: `online = ctx.game.online || ctx.net` en `showEnd` y en el `gameOver` de los retos), `js/account.js`
  (`VB.Account.netAuth()` → `{uid, token}`, `netInfo()` → `{uid, kind, user}` sin correo, `FS_BASE`) y `firebase/firestore.rules`
  (bloque ONLINE: `rooms/{uid}` y `rooms/{uid}/sig/{offer|answer}`, **desplegado el 16-nov-2026**; comprobado en la revisión de la fase 3:
  lo publicado es igual que el fichero del árbol, sin contar comentarios).

**Online, fase 3 (net, 16-nov-2026; detalle en notes/net.md «Fase 3»).** Partido completo. Fichero nuevo de `net`: `js/netrec.js`
(`VB.NetRec`, sin DOM; `index.html` lo carga tras `js/look.js`) y prueba nueva `tools/net3test.js`; `tools/netdrive.js --guion`.
- `js/net.js`: `new Session({…, epoch})` (revancha n.º k sobre el MISMO enlace: el byte 0 del paquete de entradas es `1 | época << 4` y
  los mensajes de control llevan `ep`; lo de otra época se ignora; época 0 = el formato de antes), `sendApp(obj)` → llega en `r.app` del
  otro lado (revancha), `r.rivalLeft` (el rival se fue tras el final: no hay revancha), `session.maxCatch` (tics por llamada; pestaña oculta).
  Revisión: `Session({rivalName})` (manda sobre el saludo; `VB.Net.cleanName`), `CONNECT_MS` (20 s sin el rival antes de empezar →
  `result {why:'noShow'}`; también su adiós de la época anterior), `quit()` antes de empezar → `{why:'cancel'}`, `r.goneIn` (ms que le
  quedan al rival para volver) y los pongs de antes de un corte no cuentan en el ping.
- `js/netrec.js` → `VB.NetRec`: récord online aparte en `make-the-cut.online` (`{played, wins, losses, quits, nc, streak, best, last[10]}`;
  abandonar o tardar más de 60 s en volver = derrota; caída del anfitrión, otra versión o partido no válido = «no cuenta»), marca
  `make-the-cut.online.pend` (lista, una marca por página; cerrar la pestaña en pleno partido = abandono al barrer: al cargar o al empezar,
  latir o acabar otro partido, cuando la marca lleva 90 s sin latido),
  `begin/beat/end/boot/get/line/outcome`. `end` concede la gorra `gorraMTC` (`VB.Look.grant(id, 'online')`) si terminaste el partido.
- `js/look.js` (ui_main; toque de esta fase): objeto `gorraMTC` «Online Beta Tester» (cabeza, pista y playa, rareza 2, desbloqueo
  `{online: 1}` → «Online: termina tu primer partido»; `checkGlobal` nunca lo concede), origen `'online'` en `SRCS` y en `HIDE_HAIR`.
  `tools/looktest.js` actualizado (clave `online`, id en la especificación de cabeza, 6 objetos nuevos desde 928ac39).
- `js/doll.js` (players; toque): `gorraMTC` en `ITEMS.head` y `HIDE_HAIR`; se dibuja como la gorra y una tira de la copa de 13 × 5 caras
  pintadas por vértice con «TTC» desde 1.20.0, antes «MTC» (`mtcPanel`, id `gorraMTC` sin cambiar, 130 triángulos fijos; letra clara u oscura según cA).
- `js/players.js` (players; toque): `setKit(st)` acepta `st.kit1` (equipación del equipo 1 ya decidida, sin comparar) y `st.looks1`
  (looks del rival, n.º 1 y n.º 2 del equipo 1: `LOOK_OVR[2..3]`, `lookSlot`); fuera del online no vienen y se quitan.
  `VB.Players.onlineKits(a, b)` → `[k0, k1]` con las reglas de setKit (la del equipo 1 si se distingue; si no, la de la CPU más distinta).
- `js/netlobby.js`: el «pre» lleva `look = myLook()` (`{fits: [n.º 1, n.º 2] del Vestuario, kit: equipación de Ajustes}`, saneado al
  mandar y al recibir con `saneLook`: `VB.Look.sane`, 8 KB por fit, colores de 24 bits); `startOnline({…, rivalName, look: {mine, theirs}})`.
  En la lista sale «Tu récord online».
- `js/main.js` (rama online): equipaciones (`onlineKits` con las de los dos; el equipo 0 de la vista es siempre el tuyo) y looks
  (`calcLooks({fits})`), `view.netCr` (nombres; ui.js lo trata como `g.career`), revancha (`ctx.actions.netRematch`; el anfitrión manda
  `{t:'go', e}` y los dos abren una sesión de la época siguiente), «Continuar» (`ctx.actions.netSkip`, botón del HUD en la pausa de
  10 s entre sets), pestaña oculta (`visibilitychange` → `setAway` + un Worker de Blob que avanza la sesión sin pintar), récord y gorra
  (`VB.NetRec`; en `?net=` solo con `&netrec=1`), `VB.NetRec.boot()` al arrancar. Pruebas de `?net=bc`: `&netcap=1`, `&kitshirt=`, `&botprof=flojo`.
- `js/ui.js` (toque): `cpuTxt` y el marcador miran `g.netCr`; `endData.cpu` = nombre del rival; hoja final online con «Revancha»
  (`data-act 'rematch'`, rótulo al día en `onlineEndSync`) y «Volver al menú», y «Tu récord online» al pie del resumen (`onlineEndRec`).

**Online, fase 4 (net, 16-nov-2026; detalle en notes/net.md «Fase 4» y «Para Ferran»).** Publicación. `js/netlobby.js`: `MENU_ON = true`, Revisión: el lobby solo reacciona a la cuenta cuando cambia el uid (`accKey`), no en cada sincronización; vista `nortc` sin «Volver a probar» y `noRtc()` antes de abrir u ocupar sala; `netHud` pinta el nombre del rival desde una marca `\u0001`, nunca con replace().
vista `'help'` («Cómo funciona el online»: sale sola la primera vez que se entra con sesión, guardado por aparato `make-the-cut.nethelp`; luego
desde la fila «Cómo funciona» bajo «Actualizar»; Esc/B o «Entendido» vuelven a la lista), consejo corto en la sala de espera, en teléfono
apaisado la página toma el ancho de las demás (560) y las filas de sala enseñan sede y partido; una sala sin sede no repite «Playa | Playa».
`index.html` (toque): pastilla «Beta» (`.md-soon`) en la tarjeta `#btnOnline`. `js/main.js` (rama online): el HUD online separa los datos
con « | » (guía de estilo) y baja de línea en pantallas estrechas (`flex-wrap`, ancho máximo de la pantalla). `tools/netdrive.js`: comprueba
«Cómo funciona» en `--rtc`; `NDW`/`NDH`/`NDTOUCH=1` en el modo básico (teléfono apaisado con un corte: el aviso de espera cabe). Sin reglas
nuevas: el bloque ONLINE de `firebase/firestore.rules` ya está desplegado.

### 4.3 Eventos (cada frame main.js pasa el mismo array `events` a todos los módulos)
Todos llevan `type` y `t` (tiempo de juego). `player` es la referencia al objeto jugador de `game.players`.
| type | payload | cuándo |
|---|---|---|
| `newMatch` | `{demo, difficulty}` | partido creado |
| `serveReady` | `{team, player, setPoint, matchPoint}` | sacador con el balón |
| `whistle` | `{reason:'serve'|'point'}` | autorización del saque / fin de jugada (el 1r árbitro de arena señala con el brazo) |
| `hit` | `{kind:'serve'|'pass'|'set'|'spike'|'free', player, team, touch (0 saque,1..3), quality 0..1, x,y,z, speed, human, grade:'perfect'|'good'|'poor', timing (s, <0 pronto), power 0..1, shot, dive (bool), aim [x,y]|null, target [x,y]|null, jset (bool)}` | toque válido. `shot`: saque `'float'|'jump'`; recepción `'forearm'|'dig'|'shank'|'dive'`; colocación `'overhead'`, **colocación en salto `'jump'` (`kind 'set'`, `jset: true`, también con `touch 1`)**; ataque `'power'|'tip'`; 3er toque desde el suelo `'overhead'|'forearm'`. **La dejada es `kind:'free', shot:'tip'`**. `shot:'body'` = el balón da en el cuerpo sin gesto (`grade:'poor'`, `kind` según el toque) |
| `swing` | `{player, shot:''|'tip'}` | el humano pulsa golpear (gesto aunque no llegue) |
| `toss` | `{player, team, jump, human}` | el sacador lanza el balón (flotante / en salto) |
| `miss` | `{player, reason:'early'|'late'|'far', t2}` | gesto humano sin contacto con el balón cerca (UI: ¡Pronto! / ¡Tarde! / No llegas) |
| `dive` | `{player, x,y,z, dir:[dx,dy], miss?}` | plancha. `miss:true` = plancha de la IA que no llega (sin `hit` después) |
| `netTouch` | `{player, x,y,z}` | un jugador toca la red (justo antes del `point` con `reason:'net'`) |
| `jump` | `{player}` | despega |
| `landPlayer` | `{player}` | aterriza |
| `block` | `{player, team, x,y,z, result:'stuff'|'soft'|'tool'|'touch', quality, human}` | bloqueo efectivo (no cuenta como toque). `stuff` = al campo del atacante, `soft` = toque jugable, `tool` = block-out, `touch` = roce que sigue a su campo frenado |
| `net` | `{x,y,z, tape}` | el balón toca la red (`tape`: en la cinta) |
| `land` | `{x,y, inside, team (campo donde cae), speed}` | primer bote en rally |
| `bounce` | `{x,y,speed}` | botes de balón muerto |
| `point` | `{team, reason:'in'|'out'|'antenna'|'double'|'four'|'net'|'serve'|'under'|'block'|'attackServe', text, score, sideout, rallyTime, rallyHits, setWon, matchWon, how:'ace'|'kill'|'tip'|'block'|'free'|'error', player (falta personal o null), lastKind, lastShot, antenna ([x,y,z] del contacto con la antena \| null = cruzó por fuera; solo con reason 'antenna'), highlight (0..1: lo grande que ha sido el punto; ≥ 0,55 «grande», ≥ 0,8 «clímax»), digs (int: defensas de remate del peloteo), streak (int ≥ 1: puntos seguidos del que puntúa en el set), savedSetPoint (bool: tenía en contra punto de set/partido), signal ('in'\|'out'\|'touched'\|'four'\|'double'\|'net'\|'under'\|'antenna'\|'attackFault'\|'delay8'\|'serveFault': señal oficial del árbitro), touchedOut (bool ⇔ signal 'touched'), landSide (0 = x > 0, 1 = x < 0, -1 sin bote), hold (s de juego hasta el siguiente saque o `gameOver`), clutch (bool: final apretado, SIM-05)}` | punto. `antenna` = toca la antena (aunque no cruce la red, 8.4.3) o cruza en todo o en parte por fuera del espacio de paso (8.4.4). `text` es la frase del árbitro (lista cerrada en simtest `POINT_TEXTS`; 'out' según el último toque: "Saque fuera", "Remate fuera", "Recepción fuera", "Defensa fuera"…; balón que toca la red y cae en el propio campo: "Saque a la red"/"Balón a la red" con `reason 'in'` (dentro) o `'out'` (fuera)). `attackServe` llega unos instantes DESPUÉS del `hit` (al cruzar el balón la red), no en el mismo paso. `net` = toque de red, `serve` = falta de saque (8 s / no golpea el lanzamiento), `under` = por debajo de la red, `block` = bloqueo del saque, `attackServe` = ataque del saque rival por encima de la red en zona de ataque (13.3.4) |
| `sideout` | `{team}` | cambio de saque (rota el sacador) |
| `set` | `{team, setNo, score, sets}` | set ganado |
| `match` | `{team, sets, setScores}` | partido ganado (al caer el balón) |
| `gameOver` | `{team, sets, setScores}` | fin de partido humano tras la pausa (UI muestra pantalla final) |
| `newSet` | `{setNo}` | empieza el set siguiente |
| `switch` | `{from, to, auto, reset?, reason?}` | cambia el jugador controlado (auto = lo decide el juego; `reason:'defense'` = al colocar la CPU, ~1,5 s antes del remate) |
| `dribble` | `{player, team, x, y, n (1..of), of (botes de este ritual), speed (m/s contra el suelo), last (bool)}` | cada bote del ritual del sacador CPU (SIM-04); en ese paso `ball.z === BR`. Audio: bote controlado. Solo en el pabellón |
| `juggle` | `{player, team, x, y, z, n (1..of), of, last (bool)}` | playa: cada recogida de un toquecito del ritual del sacador CPU (en vez del bote; el balón no baja del pecho). Audio: palmada suave |
| `courtChange` | `{setNo, why:'set'|'eight'|'swap', score, sets, pause, every?}` | cambio de campo (18.2.1 / 18.2.2): al acabar un set que no cierra el partido y a los 8 del 3r set; en la playa (`'swap'`), cada `every` puntos jugados (7; 5 en el 3r). Solo presentación (el humano sigue en x > 0) |
| `fx:highfive` / `fx:fistbump` / `fx:chestbump` / `fx:clap` | `{team, x, y, z (sim), strength 0..1}` | NO los emite sim: main.js vacía `VB.Players.drainFx()` justo después de `Players.update` y los añade al array del frame (contactos cosméticos de la celebración; FX, cámara, audio y UI los ven). Audio: `highfive` → choque, `fistbump` → puños, `chestbump` → pecho (PLY-15, victoria del partido, strength 1), `clap` → palmada de ánimo; `fx:catch` (players, cada recogida del bote en el ritual del sacador CPU, strength 0,6) → recogida blanda; `fx:call` (players, PLY-20: «¡mía!» del que va a por el balón, un evento por balón, `z` = cabeza, strength 0,6; audio lo ignora por ahora) |

**Añadidos del sprint Carrera a los eventos**: `hit.dig` (bool, defensa controlada de un remate rival), `hit.recv` (bool, 1r toque tras un saque);
`point.assist` (jugador de la colocación del remate que gana el punto, solo con `how 'kill'`, o null) y `point.tool` (bool, remate que toca el bloqueo rival y sale fuera);
`g.lastPoint` copia los dos. Los cuenta `VB.Badges.ingest` (insignias) y `VB.Career.ingest` (nota del partido).

**6v6 (sprint 2, solo con `createGame({format:'6v6'})`; el 2v2 no cambia y no emite nada de esto)**:
- Estado: `g.roster[t]` = los 7 del equipo (6 de la rotación + líbero); `g.libero[t]` (rol `'L'`, dorsal 13/14, id `team·16 + 6`);
  `g.liberoFor[t]` = central al que sustituye ahora (o null); `g.setPlan[t]` = decisión del colocador `{to, tempo:'high'|'shoot'|'quick', d, yl, apex, t, sys}`
  (válida mientras `t === g.lastTouchT`); `g.overlap = [n0, n1]` (pares solapados en el último saque; la IA siempre 0).
  Jugador 6v6: `p.bench` (true = en el banquillo, NO está en `g.players`), `p.fx/fy` (sitio de su formación de recepción), `p.toX`.
- **`g.players` y `g.teams[t]` = solo los que están en pista** (12). El líbero ocupa el hueco (índice) del central que sale. Quien
  dibuje a los atletas (players.js) debe crear rigs para **`g.roster`** (14) y ocultar/teletransportar a los `p.bench` al recibir `libero`.
- Eventos nuevos: `rotation` `{team, rot: [dorsales de zona 1..6], server}` (justo después de `sideout`, el equipo ha rotado);
  `libero` `{team, inP, outP}` (al preparar el saque, en `setupServe`, antes de `serveReady`: entra o sale el líbero; sin contar como cambio).
- Motivos nuevos de `point` (solo 6v6): `'backAttack'` («Ataque de zaguero» / «Ataque del líbero», como `attackServe`: se pita al cruzar la red
  o tocarlo el rival) y `'backBlock'` («Bloqueo de zaguero» / «Bloqueo del líbero»); `signal 'attackFault'`. La IA no los comete nunca.
- `VB.Sim`: `applyLibero(g)`, `overlapCount(g, t)`, `onCourt(g, t, zona)`, `ROLES6`; `VB.SIX` (afinado del 6v6). `VB.AI6` (js/ai6.js, cargado
  tras ai.js): `computeJob, pos, placeServe, passTarget, chooseSet, blockPlan, digK, canAttack, setterOf, FORM`.
- Revisión del sprint 2 (10-nov-2026, solo 6v6, detrás de `g.rot`): el defensor «perdido» (dado `g.digOk` en contra) lee 0,4 s tarde y va
  al 30 % (`BEAT6` en ai.js; en 2v2 0,12 s y 60 %, como siempre); el central zaguero cubre la colocación en el sitio del líbero.
  **Sustituido el 18-nov-2026 por el modelo de esfuerzo (`VB.EFFORT`, sim.js):** ya no hay «perdido» ni `BEAT6`; `g.digOk` queda siempre
  `true` (se sigue enviando online). Estado nuevo: `g.digK` (dificultad del balón para el dado de contacto, la pone el que golpea) y
  `g.feintFool` (finta que engaña: lectura tardía); los dos viajan en `flMeta`. `VB.Sim`: `accTOf, aiReactEff, effortFail, canDiveMiss, missROf, diveROf`
  (alcance de la plancha: el humano `C.DIVE`, la IA según su Velocidad; calibrado con `tools/effortstat.js`, ver notes/sim.md). Revisión del
  mismo día: en `VB.AI` el compañero IA que tiene al alcance un balón al que el elegido (`g.jobs`) no llega lo juega él (rescate, solo en defensa).
  Afinado (18-nov-2026, 2ª ronda): `VB.Sim` también `blkTouchIn, preROf, preLate, missLands`; jugador nuevo `p.aiRk` (lectura del balón rival
  de este toque, ×reacción; la IA lo muestrea con `S.hk`, sin `g.rng`; va en el mapa de netview). Ver notes/sim.md («Afinado»).
  Revisión 2 del afinado (18-nov-2026): `VB.Sim` también `landT` (s que le faltan al balón para botar; pura). Ver notes/sim.md.
  Pendiente (sprint 3): humano en 6v6 (control Uno por rol, «¡Pídela!», `AI6.decide`), sin eventos `switch` en 6v6, faltas de posición pitadas.
- **6v6 con humano (sprint 3, 11-nov-2026; solo con `g.rot`, el 2v2 no cambia: huella idéntica)**: `g.ctrl` = el primer jugador del puesto
  `g.ctrlRole` ('OH': el receptor n.º 2, siempre en pista), control fijo sin eventos `switch`. Estado nuevo: `g.ctrlRole`, `g.assist6` (Fácil/Normal:
  posición asistida también al balón propio), `g.ask6` (g.time del último «¡Pídela!»: `input.switchPlayer` en el peloteo con control 'one' en 6v6).
  Posición asistida (sim `assist6`): sin stick el humano va a `VB.AI6.pos`. `VB.AI6`: el humano es un candidato más en `computeJob` (área de
  responsabilidad del 1r toque y «¡mía!» si pulsa GOLPEAR cerca del punto de toque) y en `chooseSet` (×1,3; ×2,5 más con «¡Pídela!» en los
  últimos 3 s); `VB.AI6.HUM` (constantes). La colocación en salto del humano en 6v6 (2º toque) va al carril que elige `chooseSet` (deja
  `g.setPlan`). `updateDefense` en 6v6: `g.defRole` = 'block' si el humano está en el `blockPlan`, si no 'dig'.
  main.js: `?format=6v6` = espectador (como en el sprint 2); `?format=6v6&human=1` o `ctx.settings.format === '6v6'` o
  `startMatch({format:'6v6'})` = humano (`{format:'2v2'}` fuerza el 2v2 sin mirar el ajuste). Escenas `?debug=serve6h|rally6h`. input.js: el
  botón ⇄ se queda en 6v6 («¡Pídela!», con icono de mano). `VB.Sim.askOk(g)`: ¿vale ahora «¡Pídela!»? (peloteo, humano delantero, antes de
  la colocación de su equipo; el colocador humano solo delantero y tras dar él el 1r toque —17-nov-2026—, y entonces el colocador de emergencia
  le acepta como atacante en `chooseSet`, tempo 'shoot', ×`HUM.askS`); `g.ask6` solo se guarda si vale. Evento nuevo `{type:'ask', player, ok}` en cada pulsación de CAMBIAR en
  6v6 (ui.js: sello «¡Aquí!» / «Ahora no»; audio.js). fx.js: en 6v6 el aro amarillo solo sale con el balón del humano. El 6v6 humano no
  cuenta en el récord del Partido rápido.

**Sprint 5 en los eventos.**
- `hit` añade `feint` (bool), `tempo` ('' \| 'quick' \| 'lane' \| 'high', en la colocación), `edge` (0..1) y `chain` (int; 3 = jugada
  perfecta); `shot` puede ser `'roll'` (golpe colocado, `kind 'spike'`). El saque los lleva con valores neutros. `point` y `g.lastPoint`
  añaden `move` ('' \| 'feint' \| 'roll' \| 'edge' \| 'quick').
- Nuevos: `feint {player, team, shot:'tip'|'roll'}` (finta), `drillStage {kind, n, of, target:[x,y,r] | null}` (montaje de cada repetición:
  los jugadores se teletransportan; players lo trata como `serveReady` y la cámara corta con `lastCut.kind 'drill'`), `drillRep {kind, n, of,
  pts, total, res, text, x, y, d, grade, hits, best, isBest}` (`text` = sello en castellano de `VB.DRILL.text`; en 'free' `hits/best/isBest`
  son el peloteo y `pts` 0), `drillEnd {kind, total, reps, best}`.
- **Con `g.drill` NO hay `point`, `whistle` (tampoco el de autorización del saque), `gameOver`, `set`, `match` ni `sideout`**; marcador y
  estadísticas quedan a 0, y entre repeticiones `g.lastPoint.how === 'drill'` (no pintar rótulos de punto con él).
- `fx:floor {team, x, y, z, strength}` (players, por `drainFx`): palmada al suelo de `digHero` (0,6) y puñetazo de la plancha fallida (0,4).
  Audio: golpe sordo en el pabellón, «puf» de arena en la playa.

**Sprint 2-4 (15-nov-2026).** `e.replay = true` en los eventos que emite la repetición (`VB.Replay.tick` rellena dos arrays propios: el de
Players con `point` y el de FX/Audio sin él). **No hay eventos de sim nuevos.** Los eventos con `e.replay` nunca llegan a `UI.ingest`,
`careerEvents`, `Badges`, `Retos`, `Profile` ni `Career`; audio.js no lanza grada ni ráfagas con ellos.

**Salto con impulso (v1.12.0, sim; detalle en notes/sim.md «Salto con impulso»).** Opciones `createGame({djump, jsetAim})`: `g.djump`
(salto con dirección del humano; main.js/netlobby.js pasan `djump: true`, las huellas no) y `g.jsetAim` (colocación en salto con diana,
ajuste; online por hueco `humans[i].jsetAim`); nunca en la demo ni con autopilot. La CPU no usa nada nuevo.
- `jump` añade `dir:[x,y]` (unitario de la deriva, mundo) y `jv` (m/s) cuando el salto es con dirección (si no, sin esos campos).
- `landPlayer` añade `hard: true` tras un salto con dirección de deriva > `VB.DJ.landJ` (si no, sin el campo).
- `hit` añade siempre `mom` (0..1: bonus del remate con impulso del humano; 0 si no hay), `pipe` (bool: 6v6, zaguero que despegó detrás de la
  línea de 3 m, golpee donde golpee; etiqueta sin azar, para todos) y `jaim` (bool: colocación en salto a la diana movida); con `jaim`, `tempo` es
  el de la diana ('quick' \| 'lane' \| 'high').
- **(22-nov-2026, 4.4 «por qué falló el toque»)** `hit` (no el saque) añade siempre `strK` (0..1, estirón del 1r toque del humano; 0 si
  no hay), `reachK` (distancia al balón / `C.REACH`), `inSp` (m/s del remate o saque fuerte que llegaba; 0 si no era `hardIn`) y `prevQ`
  (calidad del toque anterior del propio equipo; 1 si no hay). Solo datos que hit ya calculaba: ni g.rng ni estado. netview: los cuatro `'as'`.
  `VB.Sim.hitWhy(e)` (pura, solo lee el evento) → `'' | 'early' | 'late' | 'far' | 'fast' | 'weak' | 'dive'`; `VB.Sim.HIT_WHY = {min}`.
  Sin los campos (saque, partidas viejas) solo mira el timing. UI: rótulo del sello en el toque flojo propio (notes/ui_main.md).
- `g.aim3.kind` puede ser `'jset'` (diana de la colocación en salto, con `g.jsetAim`): no es la del remate (`kind === 'spike'`).
- Jugador: `avx, avy` (media de la carrera), `dj` (salto con dirección en curso), `jF` (deriva hacia la red del despegue), `tkX, tkY` (punto
  de despegue), `landT`. `g`: `djump, jsetAim, djLast` y, en el hueco (SLOT_S), `jdF, jdS, jdM, jdT, aimCarry, jsMv, jsAimD, jsetAim`.
  `g.stats.dj = {mom:[usos, puntos], pipe:[usos, puntos], jaim}` (solo con `djump` y `stats`).
- `VB.Sim.landingOf(g, p, out)` → `{x, y, t, net}`; `VB.Sim.jsetAimInfo(g, out)` → `{on, x, y (destino real: en 6v6 la diana metida en
  la caja del atacante), ax, ay (la diana tal cual), tempo, apex, moved, bx, by, ok}` o null; `VB.DJ`, `VB.MOM`, `VB.JD` (constantes);
  `VB.AI6.dianaPlan(g, p, x, y, out)` → `{lane, pref, apexD, to, d, yl}` (`dianaLane` = alias), `VB.AI6.planAt(g, t, d, yl, apex)`.
  `p.dj` NO viaja en Fluida (no está en `FL_POSE`): es solo presentación del rival y la sim no la lee para él.

### 4.4 Módulos de presentación (todas las funciones son opcionales; main.js las llama con guarda y try/catch)
Objetos: `VB.Arena`, `VB.FX`, `VB.Players`, `VB.CameraRig`, `VB.Input`, `VB.Audio`, `VB.UI`.
| función | quién la llama / cuándo |
|---|---|
| `init(ctx)` | una vez al arrancar, en el orden Arena, FX, Players, CameraRig, Input, Audio, UI |
| `onGameStart(game)` | al crear un partido (menú demo, partido, escena de depuración). Players reconstruye rigs aquí |
| `onState(state, prev)` | al cambiar `ctx.state` |
| `onSettings(settings, changedKey)` | al cambiar un ajuste |
| `setQuality(q)` | al arrancar y cuando la calidad adaptativa baja |
| `resize(w, h)` | al cambiar el tamaño |
| `update(game, dt, events)` | cada frame. **Arena, Players, FX, UI** reciben `dt` = tiempo de JUEGO (0 en pausa/congelado: deben pintar la pose actual igualmente). **CameraRig** recibe `dt` real |
| `VB.Audio.handle(events, game)` / `VB.Audio.update(game, realDt)` | cada frame |
| `VB.Audio.unlock()` | primer gesto del usuario y al empezar partido |
| `VB.Audio.setMuted(b)`, `isMuted()`, `click()` | ajustes / botones de la UI |
| `VB.Input.poll(realDt)` → `{mx,my,hit,jump,switchPlayer,pause,mute,any,device}` | al principio de cada frame. `isTouchActive()` |
| `VB.CameraRig.getBasis()`, `snap(game)`, `shake(a,dur)`, `slowmo(scale,realSec)` | main.js / ctx |
| `VB.Players.rigOf(player)` | para que cámara/FX sigan partes del cuerpo |
| `VB.FX.burst(x,y,z,n,power)` | partículas (coords de sim) |
| `VB.UI.banner(t1,t2,t3,cls,dur)` | banner central |

**Añadidos opcionales** (detalle en `notes/<owner>.md`): `VB.Players.handWorld(p, right?, out?)`, `VB.Players.rigs` (cada rig: `lodFrac`, `lodBig`, `upT0`, `upDiveT` solo lectura; un atleta > 58 % del alto de pantalla usa la malla alta en media/baja); `VB.Arena.bounds`, `message(text, team, dur)`, `cheer(team, sec)`, `wave(sec)`, `postActive()`;
`courtChangeT()` (s que quedan del momento del cambio de campo; 0 = no hay), `landmarks` (`{scoreHung, screenPos, screenNeg}`, coords de sim);
`VB.FX.confetti(team, n)`, `ballObject()`, `dust(x, y, n, dirx, diry)`; `VB.CameraRig.slowmo(scale, realSec, easeOut?)`, `kick(deg)`, `getShot()` (incluye `'court'`), `getDebug()` (`.pf` = plan del plano del punto, `.ccU` = avance de la grúa del cambio de campo 0..1 o -1, `.mateLo` = NDC y de los hombros del compañero entre cámara y jugador (-9 = no aplica), `.mateUp` = m que sube la cámara en táctil para sacarlo del cuadro), `_setOrbit(a)` (pruebas); `VB.Input.rumble(s, ms)`, `poll()` añade `confirm, hitHeld, jumpHeld, padEvent (''|'connected'|'disconnected', un frame)`, `VB.Input.padInfo()` → `{connected, id, mapping}`, `VB.Input._debug()` (pruebas; `.pad.rest` = reposo aprendido del stick: la zona muerta se mide desde ahí, mando con deriva);
`VB.UI.nav(it, realDt)`, `back()`, `ingest(events, g)`, `callout(text, team)`, `isPanelOpen()`, `tabs(host, items, opts)` (pestañas reutilizables; ver notes/ui_main.md «Menús v2»), `padTabDir()`, `menuPage()` / `menuGo(p)` / `menuBack()` (páginas del menú `'main'` \| `'play'` \| `'quick'`), `padEvent(kind)` (main.js con `it.padEvent`: "Mando desconectado" en la pausa); `VB.Audio.hover()`, `ui(kind)`, `setVolume/getVolume`, `play(name, gain?, x?, y?)`, `sting(name)`, `ready()`, `VARIANTS`, `LOOPS`, `LEVELS` (plan de mezcla en dB, solo lectura), `synthSteps(name, variant, rate)` (pruebas); `stats` añade `deferred`, `lateDrop`, `lateMax` (ms): sonidos críticos sin buffer aún que se aplazan / se descartan por llegar tarde.

**Añadidos opcionales, pulido ola 1**: `VB.Players.drainFx(out)` (ver eventos `fx:*`), `VB.Players.heroShotAware` (true: la convergencia sigue `CameraRig.heroShot()`), `VB.Players._marker()` (pruebas),
rig de solo lectura `aMode/aw0/aw1, hipYaw, fk[].lock, pdW, diveTc, vh` (`offX/offY` incluye la convergencia del punto: hasta 4 m de la sim; `rigOf`/`handWorld` son la verdad visual);
`VB.Arena.prewarmList()` (copias que comparten geometría/material, sin tocar la escena), `VB.Arena.prewarmCompile()` (→ ms; compila contra el destino real del post), `VB.FX.prewarmList()`, `VB.FX._dbg()`,
`VB.Arena._dbg().crowdU` (uniform `uCrowdLight` de la grada);
`VB.CameraRig.heroShot()` → null o `{heroId, mateId, team, camX, camY, hx, hy, heroYaw, conv, mx, my, mateYaw, t}` (solo en `'point'`; objeto reutilizado, no modificar), `hitStop(ms, grade)`, `punch(deg)`, `clinchLeft()`,
`getDebug()` añade `cutN` (sube en cada corte deliberado), `lastCut {from, to, kind:'point'|'serve'|'court'|'over', t}`, `nextCutIn` (s reales al próximo corte; -1 ninguno), `timeScale, hitStop, punch, shake, fb`, `pf.mode/.how/.both/.team/.heroX/.backCut`;
`VB.Input.rumbleSig(name, k)` (firmas perfect/good/poor/body/won/lost/match/kill/block), `ctx.settings.rumble === false` apaga la vibración, sin gesto previo no se llama a `navigator.vibrate`, `_debug().sigs/.dead`;
`VB.Audio.stats.ticks`, `VB.Audio._debug()` (pruebas), sonidos `spikeHero, blockHero, sub, slamSub, tick, slap, fist`;
`VB.UI.bannerRect()` (px CSS o null), `VB.UI.onHoldSkip()` (main.js al recortar la pausa), `VB.UI.bootReady(bootEl)`, `VB.UI._gym()` (pruebas).

**Añadidos opcionales, pulido ola 2**: audio: la síntesis del banco va en un Worker creado desde el propio audio.js (función `VBAudioModule`, Blob, sin ficheros ni red; respaldo: cola troceada con una variante de cada sonido de juego primero); `VB.Audio.stats.worker` (`'none'|'starting'|'on'|'off'|'failed:<motivo>'`), `stats.workerMs`, `stats.workerHi` (ms hasta el saludo), `stats.bumped`, `stats.missed` (nombre → veces pedido sin buffer), `VB.Audio._bank(name)` (pruebas), `window.__vbAudioNoWorker = true` (pruebas: sin Worker).
ui_main: en táctil no hay consejo arriba durante el saque (los dos saques van en el aviso anclado `#prompt.two`, 2×2; `#promptKey` sigue visible para bots y herramientas); cintas grandes del punto como mucho 1 de cada 3 puntos (salvo `highlight ≥ 0,8`, punto de set/partido leído de `serveReady`, o punto de set salvado); durante el plano de héroe con el héroe a la izquierda (`getDebug().pf.heroX < -0,5`) el marcador `#sb` se atenúa.
camera.js: temblor del bote también tras un bloqueo (0,045 / 0,2 s); el plano de héroe lee `#sb`/`#pbug` (una vez por punto), predice el balón y los rivales. players.js: el que anota sigue de cara a la cámara del héroe (`c.hyaw`) hasta que acaba la pausa; colocación con los dos pies plantados (`layerG(P,T,w,plant)`, `SET_PLANT`, `SET_UP = 0,12`).

**Añadidos opcionales, pulido ola 2 (segunda tanda)**:
players: `VB.Players.faceOf(p)` (en `'point'`/`'over'` la orientación objetivo de la celebración; si no, `rig.yaw`); rig de solo lectura `celV`, `celId`,
`apOn`/`apS`/`apWarp` (carrera de ataque), `standW`, `yawV`, `lieW`. Durante ~1 s antes del salto de ataque de la CPU `offX/offY` puede valer hasta ~2,5 m
(carrera visual; 0 en el despegue): usar la posición VISUAL (`rigOf`, `visPos`) para sombras y encuadres. Las excepciones de `Players.onEvent` se registran
una vez como `[VB][ERROR] Players.onEvent`.
arena/fx: `VB.Arena._dbg().mood` (luz de tensión; `mood.force` 0..1 la fuerza en pruebas, -1 = automático), `_dbg().led` (`w` cortina del mensaje, `GLOW`);
mallas `hallShell` (cascarón del pabellón, sin luces) y `contactBlobs` (fx: manchas de contacto de balón + 4 atletas en un `InstancedMesh`; sustituye a la
sombra del balón); el material de los halos es `ShaderMaterial` (`halos.material.uniforms.opacity`); los mensajes LED entran con cortina de 0,38 s
(`led.msgOn` = pedido o visible); confeti dentro del plano en la victoria.
camera: `getShot()` añade `'clinch'`, `'cutaway'`, `'intro'`; `lastCut.kind` añade `'clinch'` (los dos cortes del cierre de set/partido, secos), `'cutaway'`
(vuelta seca del plano corto del sacador rival a la recepción; la ENTRADA a ese plano es un corte `'serve'`) e `'intro'` (entrada de la presentación;
sale con `'serve'`); `VB.CameraRig.playIntro(s)` (main.js al mostrar la tarjeta; 0 = cortar); `clinchLeft()` real; `getDebug()` añade `ft`,
`clinch {phase:''|...|'hero', left, team, why}`, `fovWant`, `fovBoost`, `tfBack`, `defW`, `defF` (`x` con `&camdbg=1`). Lee `ctx.uiDock` y
`ctx.settings.camStable` (temblor 0; `prefers-reduced-motion` lo deja al 30 %).
audio: `VB.Audio.ui('wipe'|'intro'|'introEnd'|'introSkip')`, `sting('intro')`, `introInfo()` → `{active, t}`, `voices()`; `stats.fxIn/fxOut/dribIn/dribOut/
pooled/poolFull/voicesMax/intro/wipe/react`; `ui(kind)` con un nombre desconocido no suena (sin argumento = clic). Sonidos `handclap`, `chest`, `dribble`,
`wipe`, `introSwell`, `introSting`.
ui_main: `VB.UI.introStart(g)`, `introEnd(skipped)`, `wipe(team, cb)` (cortinilla de marca; cortes punto → saque/cambio de campo armados con `nextCutIn`,
transiciones de pantalla de 450 ms), `resize(w,h)`, pruebas `_stamp()`, `_offArrow()`, `_wipe()`, `_wipeLog(on)`, `_endStats()`. El rótulo de set/partido
va en el hueco de ARRIBA durante la órbita del cierre (`getDebug().clinch.phase === 'hero'`) y el indicador de borde (UI-10) solo se ve en planos de juego
(oculto con `getShot()` `'clinch'|'cutaway'|'intro'|'point'|'court'|'over'`).

**Añadidos, arreglos tras la verificación de la ola 2 (8-nov-2026)**:
camera: `getDebug().clinch.x` (pruebas: `[aHd, aHn, pitch, handT, headN, hz0, hz1, vl, anc, ang]`). La órbita del PARTIDO filma a los ganadores desde la grada a la que
miran (de perfil mientras están de cara el uno al otro; de frente cuando players los abre hacia la cámara, frentes a < 60°); el seguimiento lento del cierre
mantiene en cuadro un SUJETO (el defensor más cercano a la marca o, si no, el atacante); en el cierre la mano más alta queda ~3,5 % del alto bajo
`VB.UI.bannerRect()`. En el peloteo, si el balón va a botar a > 0,4 m por fuera en ≤ 1,2 s, la cámara de juego sigue al balón, no al jugador (`lostBall`).
players: en la victoria del partido, 0,5 s después del choque de pecho los dos ganadores se giran hacia la cámara (`VB.ctx.camera.position`), como mucho
35° vueltos hacia el compañero. `sepOffset`: los compañeros nunca quedan a < 0,5 m (offset visual de la raíz, la sim no cambia; 0 en `serveReady`).
arena/fx: mallas fusionadas (para herramientas): `poles` (antenas + postes + protecciones, sustituye a `antennas`/`posts`/`pads`), los filos de luz de las
pantallas van en la malla emisiva (sin `screenStrip`), `focusRing` (un plano con `ShaderMaterial`; sin `focusTarget`/`focusFill`), `floorDecals`
(InstancedMesh: marcas del bote y filos, ondas, marcador de caída, retícula de apuntado, línea de altura; `landMarker`, `aimRet`, `ripple`, `mark`,
`markRim`, `dropLine` siguen como estado fuera de la escena), `impactBills` (destellos y ondas de choque). Nombres de objetos: `floor`, `outerFloor`,
`netFront/netBack`, `endScreen`, `hallName`, `halos`, `camFlashes`, `sparks`, `dust`, `confetti`, `ball`, `ballOutline`, `trail`, `aimArc`.
`VB.FX._dbg()` añade `ringD, ringOp, decals, decOrder, bills, billOrder, dropLine`; `VB.Arena._dbg().screens`; tabla de luz `LT[i].floor` (tinte de la
tarima por nivel). En pantallas de ≤ 560 px CSS de alto, durante saque/peloteo, los marcadores del pabellón que caen en el 40 % superior del cuadro se atenúan al 22 %.
ui_main: `VB.UI.preboot(ctx)` (main.js, con el contexto WebGL creado, antes de montar el pabellón), `VB.UI.bootBusy()`, `VB.UI._boot()` (pruebas);
fuente embebida «VB Marca» en index.html (recortes OFL de Barlow Condensed; solo `.logo` y el rótulo del telón; comprobar con `document.fonts` y una cara
`VB Marca` 900 italic en `status === 'loaded'`); `window.__vbFonts` avisa al momento si la hoja de Google no carga. Relevo del arranque en dos tiempos
(menú pulsable con la escena pintada o a 2,6 s; luego se funde el fondo del telón). Texto del ace con la recepción a la red: «La recepción de la CPU va a
la red» / «Tu recepción va a la red».

**Añadidos opcionales, pulido ola 3 (9-nov-2026)**:
players: `VB.Players._face(p, 'shout'|'effort'|'joy'|'sad'|'neutral'|'', sec)` (pruebas); rig de solo lectura: huesos `eyes, mouth, teeth, brow[2], hair` (27 huesos por
atleta, antes 21; misma textura de huesos y mismo programa), pesos de expresión `fxS/fxE/fxJ/fxD`, `hairAng` (coleta con muelle), `ritOn`, `tgtW`. Proporciones: cadera 1,042 m
(antes 1,0); hombros, cabeza y altura total iguales. Emite `fx:catch` y `fx:call` por `drainFx` (ver §4.3).
arena/fx: `VB.Arena.landmarks.benches[2]` (equipo 0 en x > 0, centro del banco a la altura de las cabezas), `.photographers[4]`, `.tvCamera` (coords de sim, fuera de la zona
libre: objetivos de plano, no posiciones de cámara); `_dbg().crew`, `_dbg().crewReact(team, big, 'point'|'set'|'match')`, `_dbg().POSE`; la malla `officials` incluye ahora
el entorno de pista (banquillos, fotógrafos, cámara de TV; `userData.lowIdx` = recorte de baja con `setDrawRange`); `ledRefl` tipo 3 (vidrio de la barandilla, uniforme
`glassK`); `Builder.cbox()` (caja achaflanada); programa de la grada `vb-crowd-6` (asientos de prensa sin ola ni saltos). `finishLedRefl()` cierra `ledRefl` tras la grada.
camera: `lastCut.kind` añade `'attract'` (cortes de la realización del menú; la UI no los tapa con cortinilla). `playIntro(s)` acaba en el encuadre del primer saque y cede
SIN corte (`nextCutIn` = -1 mientras dura; saltarla con `playIntro(0)` sigue cortando con `'serve'`). `getDebug()` añade `menu`, `menuT`, `blk`, `board`, `pbNar`, `pbW`, `pbD`;
pruebas `VB.CameraRig._serveDbg()`, `_boardGuard()`; URL `&camBreak=clinch|serve|board|menu|block|clutter|hitstop|intro|cut` (solo pruebas). El saque propio usa `ctx.isTouch`.
Lee (con guarda) `VB.Arena._dbg()` refs/judges, `VB.UI.bannerRect()` y `VB.Arena.landmarks.scoreHung`. input.js: degradados más oscuros en GOLPEAR/SACAR y SALTAR (≥ 4,5:1).
audio: `VB.Audio.ui('count', u, ts)`, `ui('countEnd')`, `ui('mvp', win)`, `ui('arrowHover', dir)`, `ui('arrow', dir, nivel, n)`, `ui('arrowEdge', dir)`, `ui('optHover')`,
`ui('toggle', on)`, `ui('select', i, n)`, `ui('slide', v)` (`ui()` acepta hasta 3 argumentos tras el nombre); `stats.count/countAt/countEnd/countEndAt/mvp`; `_debug()` añade
`crowd`, `endFocus`, `count`, `stingTeam`; sonidos `cntTick, cntLock, arwHover, optHover, stepUp, stepDown, arwEdge, tglOn, tglOff, optSel, mvpWin, mvpLose`. Con la hoja
final a la vista (state `over`) la grada baja 6 dB. ui.js lo cablea: tics en cada frame de la cuenta con cambio y «clac» en el último, MVP al empezar la cuenta, flechas
de dificultad (paso/tope/hover) y filas de Ajustes (hover, Sí/No, varios valores, deslizador).
ui_main: `VB.UI.callout(text, team, cls, dur, o)` (`cls` `'neg'|'good'|'tip'` = respuesta personal; `o.html`, `o.gauge` −1..1 medidor pronto/tarde), `VB.UI._prompt()` (pruebas);
Ajustes sin fila de dificultad (está en el menú), agrupados Audio · Imagen · Juego · Accesibilidad; glifos PlayStation (✕ ○ □ △) si `padInfo().id` es de Sony; `#srLive`
(aria-live) con el tanteo hablado y `lang="es"`. La cinta grande del punto sigue a `highlight ≥ VB.HOLD.bigAt` (+ ace y punto de set salvado; subtítulo «Final apretado» con `clutch`).

**Añadidos opcionales, arreglos tras la verificación de la ola 3 (9-nov-2026)**:
sim: `checkBody` no da toque de cuerpo de su propio equipo a un jugador de IA (no `isHuman`) cuando sería falta (`g.lastPlayer === p` o `g.touches >= 3`) o el
compañero soltó el balón hace < 0,3 s (el humano sigue expuesto a la regla); ai.js `TEAM_GAP` 0,2 s y `dodgeOwnBall` (`DODGE_R` 0,9 m). `VB.HOLD.set` = 4,0 (antes 3,4; CAM-09).
players: con la sim parada en una escena de depuración (`ctx.frozen && ctx.debug && dt <= 0 && g.mode === 'point'`) la celebración se representa como cuadro vivo
en bucle (re-emite el `point`, así que `fx:highfive` y familia llegan a FX/audio/UI también en `debug=point|ace`); pruebas `VB.Players._tab()` → `{t, max}`.
arena: la señal `antenna` del 1r árbitro es «balón fuera» (`POSE.outFa`); señalar la antena es del juez de línea (`judgeSignal`). `POSE.antenna` desaparece.
camera: `getDebug()` añade `svcEval`, `svcOff` (candidatos del saque y proyecciones de oficiales de este frame) y `bgP` (desvío de cabeceo del plano final, °);
en el plano `over`, `board` vale `'baja'|'fuera'` (marcador colgado y pantallas LED de los fondos siempre fuera por arriba). Hit-stop con tope nominal + 2 frames.
ui_main: chip de la jugada «JUGADA · N» y subtítulo «¡Jugada de N toques!» (visible: «Jugada», no «Peloteo»); `.rl.fade` (animación `rlFade` 0,25 s) al salir el rótulo de
set/partido; `placeT3` coloca `#banner` fuera del marcador entero, `.hud-btns` y la pausa táctil (mueve el centro con `style.left`; `&uidbg=1` registra candidatos);
`#coach.thru` (0,28) y `#guide.thru` (0,22) en todas las pantallas; `tryReveal` no empieza relevo en escenas `debug=`.

**Insignias y Carrera (ui_main)**:
- `VB.Badges` (js/badges.js, sin DOM): `LIST` (`{id, name, icon (SVG), desc, fx[3], cond, unit, th [bronce, plata, oro]}`), `IDS`, `BY`, `TIERS`, `ingest(e, g)` (ui.js la llama con
  cada evento; solo cuenta partidos humanos del equipo 0: no demo, autopilot ni depuración), `endMatch(g, win, athletes?)` → `[{slot, num, id, name, lvl, prev, tier, eq}]`
  (por defecto el escuadrón de Partido rápido, que guarda; con atletas propios —Carrera— guarda quien llama), `forPlayer(a)` → `{id: nivel}` de las EQUIPADAS,
  `forSquad()` → `[[b7, b11], null]` o null, `slots(a)` = mín(6, 2 + floor(nivel/5)), `toggle/equip/unequip(a, id)`, `progress`, `level`, `label(u)`.
  Progreso en cada atleta de `VB.Prog`: `a.bp` (contadores), `a.bd` (`{id: nivel}`), `a.beq` (equipadas).
- `VB.Prog` (js/prog.js) añade funciones sobre un atleta cualquiera (no guardan): `newAthlete(o)`, `saneAthlete(a)`, `athleteAddXP(a, xp)`, `athleteBump(a, k)`, `athleteAttrs(a)`, `squad()`.
  `attrs()` → `[[n.º 1, n.º 2], cpu]`: la CPU de Partido rápido juega sin atributos (`null`) mientras la media del escuadrón sea ≤ 50 y, por encima, con
  `cpuSt(m)` = 50 + `CPU_K` (0,6) × (m − 50) en todo (integración 10-nov-2026: con 90 ya no se gana el 75 % al Experto).
- `VB.Career` (js/career.js, sin DOM; guardado `make-the-cut.career`): `exists/get/create/abandon/save`, `next(c)`, `matchSetup(c)` → `{attrs, badges, points, difficulty, ctrl,
  ctrlIdx, ref, kit, rivalKit, career}`, `ingest(evs, g)`, `matchDone(r, st, g)` → resumen `{nota, xp, lvlUp, lvl, ptsGained, badges}`, `simulateNext(c)`, `abortMatch()`,
  `table(c, lvl)`, `bump(k)`, `toggleBadge(id)`, `acceptOffer(i, años)`, `stay(años)`, `lost()` (había un guardado que no se pudo reparar; copia en `make-the-cut.career.bak`).
  Gestión (v2, notes/carrera.md §Gestión): fase `'pick'` sin club al crear (`rejectAll()`, `moreTime()`), `negotiate(i)`, `setTraining(k)`, `requestTransfer(on)`,
  `changeMate(i)`, `clubInfo(c, k)`, `unread/readMsg/readAll`; `matchSetup().ctrl` siempre `'one'` (la Carrera no ofrece «Los dos»).
  Integración (10-nov-2026): `earlyExit(c)` (fichar ahora sería salir con contrato en vigor: el entrenador nuevo empieza con `EARLY_COACH` menos),
  `STYLE_TRAIN`/`STYLE_PROG` (el estilo del club suma progreso de entreno a un grupo), `ROLE_COACH`, `NEG_COACH` (negociación rechazada → `oferta.negNo`);
  la fatiga vuelve a 0 en verano y Equilibrado no cansa; la petición de traspaso caduca con la temporada.
  Ofertas: `{club, lvl, ovr, mate, interest, role, years}` (`lvl`/`ovr`: liga y media de la temporada en la que jugarías).
- Pruebas, entrenos y nota en directo (1.8.0; notes/carrera.md §Pruebas, entrenos y nota en directo; specs notes/pruebas-entrenos-spec.md y
  notes/nota-en-directo-spec.md): `VB.Career.trialSetup(i)` (opciones del partidillo: `sets: 1`, `points`, `scrim`, `career.trial`, `career.offer`,
  `career.goals`), `trialDone(mode, i, res, g)`, `trialSim(i)`, `trialForfeit(mode, i, why)`, `trialStale()`, `trialPending()`, `trialGoals`,
  `trialGrade`, `trialLetter(nota, hall)`, `trialAIOf(c, ai)`, constantes `TRIAL_*` (`TRIAL_CUT_D`, `TRIAL_UP`, `TRIAL_WIN`, `TRIAL_GAP`). La oferta de
  prueba vale al elegir club (`c.pick.trial/res`) y a mitad o fin de temporada (`c.tst.trial/res`). sim: `createGame({sets: 1})` = a un set
  (`g.toWin`; el online usa `g.bo1`). `VB.Rating` (js/rating.js): nota en directo (`create/feed/undo/bonus/close/value`); `VB.Career.liveRating(g)`.
- `VB.CareerUI` (js/career-ui.js): `open(view?, o?)`, `isOpen()`, `back()`, `nav(it, dt)` (mando; main.js la llama en lugar de `VB.UI.nav` mientras está abierta).
  Sus dos barras (apartados u ofertas, y sub-pestañas) son `VB.UI.tabs` (ids `#crTabs`, `#crSub`): Q/E y LB/RB (o Y) el primer nivel, RePág/AvPág y LT/RT el
  segundo, ←/→ con el foco en una pestaña, deslizar el dedo sobre `#crBody`. «‹ Jugar» vuelve a la página Jugar del menú.
- main.js: `ctx.actions.startCareerMatch()` arranca el partido de Carrera con `createGame({attrs, badges, points, difficulty, ctrl, ctrlIdx, ref, nums})`, marca `g.career`
  (`{season, week, label, me, rival, meName, rivalName, player, num, mate, mateNum, …}`) y viste los dos equipos (`Players.setKit({...kit, rival: rivalKit})`). Con `g.career`
  ui.js no reparte XP ni insignias al escuadrón (lo hace `VB.Career.matchDone`, que main.js llama al llegar `gameOver`) y el marcador muestra las abreviaturas de los clubes.
  Partido rápido: `badges: VB.Badges.forSquad()` (salvo autopilot y depuración; `&nobadges=1` las quita).
- players: `setKit(st, g)` acepta `st.rival = {kitShirt, kitAccent, kitShorts, kitPattern}` para el equipo 1 (si se parece demasiado a la tuya, la CPU de siempre).
- fx: diana del saque (`g.mode === 'serve' && g.aim3.on && g.aim3.kind === 'serve'`), turquesa (dorada con `spreadNow` < ~0,45 m); notes/arena.md.
- main.js: en `g.mode === 'serve'` la entrada se pasa a mundo con los ejes de la PISTA (el más cercano de la base de la cámara), no con la
  base girada: ↑ lleva la diana recta al fondo y ←/→ solo a lo ancho.
- ai.js: la IA deja botar el saque rival que se va fuera (`leaveServe`, una decisión por saque y equipo en `g._lv`).
- ui.js: en un partido de Carrera los textos con «CPU» (cintas, avisos, consejo, lector de pantalla, rótulo del challenge) pasan por
  `cpuTxt` («Remate del rival», «Tú 3, PUE 1»), y el partido no cuenta para el récord de Partido rápido (`make-the-cut.record`).

**Cámara (convención)**: los cambios de jugador SIEMPRE deslizan (nunca corte). El plano de reacción del punto (camera.js `planPoint`) usa
cortes deliberados de retransmisión (a ~0,45 s del bote y de vuelta al saque si cruza la red o está a > 11 m); no son cambios de control.
**Señal de golpeo (una sola ventana)**: el brillo de GOLPEAR/SACAR (input.js `CUE_OFF/CUE_ON`), el aro que se cierra sobre el botón (`.vt-ring`, clase `.cue`),
el aro amarillo de la pista (fx.js) y el aviso "¡Golpea!" de ui.js (`HINT_OFF/HINT_ON`) usan `hitWindow().press` en (−0,15, 0,24). Si cambia, cambiar input.js, ui.js y simtest a la vez.
input.js escucha `pointerdown` en captura sobre `window` (1r toque tras jugar con mando); un control de UI se excluye con `data-ui`.
El plano de héroe dicta la coreografía de la celebración: el que anota, de cara a la cámara; el compañero llega por detrás y a un lado (`heroShot`). El plano de reacción entra siempre por corte a los 0,45 s;
la vuelta al saque se anuncia en `nextCutIn` y casi siempre es corte.
El cierre del set/partido (CAM-09) entra por corte al seguimiento del balón a cámara lenta y corta otra vez a la órbita de los ganadores (`'clinch'`). Antes de cada saque rival hay un plano corto del sacador (CAM-14, 0,95-1,4 s) que vuelve a la recepción ≥ 0,55 s antes del lanzamiento. Tras nuestro ataque la cámara sigue el balón hasta el bote (CAM-08), sin corte.
El cambio de campo (`courtChange`, plano `'court'`) usa un corte deliberado (reacción → grúa alta por la banda de la mesa) y baja SIN corte al plano del saque; la base de control queda congelada durante la grúa.

**Sprint 5 en los módulos de presentación** (todo opcional y con guarda):
- **Input** (E3): `OPTS`, `DEFAULT_KEYS` (11 acciones × 2 teclas), `DEFAULT_PAD {hit:[0], jump:[1], jset:[2], sw:[3], chal:[6]}`,
  `onSettings(s, k)`, `bindings()` → `{keys, pad, padStd, padFam, acts, padActs, fixed}`, `rebind(kind, act, slot, code)` → `{keys|pad, swap,
  err: '' | 'reserved' | 'empty' | 'primary' | 'bad'}`, `captureNext(kind, cb)` → cancel (cb(v, why) con why 'key' \| 'pad' \| 'clear' \|
  'cancel' \| 'timeout'; 6 s; Esc / Start cancelan; escucha en fase de captura, sin fugas), `capturing()`, `keyName(code)`, `padName(i, fam)`.
  `poll()` añade `navOk / navBack / navTab` (botones fijos 0, 1 y 4/5 del mando); `confirm` del mando = navOk o Start. `glyph()` cubre
  hit/jump. Fijas: Esc, Enter; reservadas: Tab, F1-F24, F, modificadores, ContextMenu, Backspace/Delete. El botón táctil COLOCAR usa
  `Sim.altReady` y lee «COLOCADO» con 'roll'. `--vts` (CSS) = `touchSize`.
  1.22.0 (informe 4.2, disposición táctil): `editLayout({onClose})` → bool (editor a pantalla completa, `.vte`; guarda al momento
  `touchLayout` / `touchMirror` con `setSetting`; Esc, «Listo» o B del mando lo cierran y mientras está abierto `poll()` no da navOk / navBack /
  navTab / confirm / pause), `editing()`, `closeEditor()`, `cleanLayout(v)`, `_editState()` (pruebas). `onSettings` atiende `touchLayout` y
  `touchMirror`; `OPTS` no cambia. Sin disposición ni espejo, el overlay es el CSS de siempre (sin estilos en línea). `_debug()` añade
  `mirror, lay, layDirty`.
- **CameraRig** (E3/E6): `OPTS = ['camDist','camCuts','lessMotion']`; `distK` 0,86 / 1 / 1,18; con `camCuts 'less'` o `g.drill` el punto
  no tiene plano de reacción, de héroe ni del sacador rival (`heroShot()` null) y la vuelta al saque es un corte 'serve' sin `nextCutIn`;
  `drillStage` → corte seco `lastCut.kind 'drill'` (sin cámara lenta, hit-stop ni seguimiento del remate). Intro, cierre de set/partido y
  grúa del cambio de campo, igual. El 6v6 no cambia.
- **FX** (E3/E6/E1): `OPTS = ['cbColors','ballStyle','landAid']`, `onSettings(s, k)`; `landAidOf(val, diff)` → 'siempre' \| 'retira' \| 'no'
  (informe 4.7: 'auto' = 'siempre' en easy/normal y 'retira' en hard/expert; gradúa solo el aro de caída y la línea de altura, nunca el
  aro amarillo `focusRing`; la demo del menú va siempre en 'siempre'); paleta para daltónicos (bote dentro azul / fuera naranja,
  retícula ámbar → azul perfecta, aro al filo magenta) y balón de contraste (textura rehecha una vez). Diana del ejercicio desde
  `g.drill.target` en el lote de calcomanías (0 dibujos más), pulso apagado con `ctx.reduceMotion`, destello con `drillRep.pts >= 3`.
  Retícula `kind 'roll'` verde, aro coral con `edge > 0,5`, marcador `Sim.setPreview` por tempo, sin estela con `shot 'roll'`, estela
  dorada con `chain >= 3`.
- **Audio**: `preview(kind)` ('crowd' \| 'sfx' \| 'music' \| 'master' \| 'volume' \| 'xaranga'; false antes del 1r gesto o en silencio), `stats.chain`;
  xaranga (21-nov-2026): `setVolume('xaranga', v)`, `xarState()`, `xarPrep()`, `XAR_SOUNDS`, `XAR_WHEN` (dónde suena; notes/audio.md «Xaranga»);
  maneja `fx:floor`, `feint`, `drillRep`, `drillEnd`, `hit.shot 'roll'`, `hit.style 'jfloat'` y `hit.chain`.
- **Players** (informe 4.6): `OPTS = ['ctrlMark','ctrlMarkCol']` (lee `ctx.settings` cada frame: halo y galón ×0,8 / ×1 / ×1,4; alto contraste
  = textura del halo y geometría del galón alternativas, creadas una vez); `_marker()` añade `halo`, `hc` y `k`.
- **Players** (E2): `CELEBS [{id, name, tier}]` (mismos ids que `CareerLife.CELEB_DEF`), `setSignature(id)` → id aceptado \| '',
  `setRival(num)` (vale para el partido que se crea con la llamada; -1 o ninguna llamada lo limpia). Rig de solo lectura: `persona, cvar,
  dvar, lvar, idle`. Pruebas: `_anim(p)` → `{persona, cvar, dvar, lvar, idle, celId, celV, leave, evG, blk, sig, rival}`, `_celeb(p, id)`,
  `_idle(p, id, u)`. `rigOf` puede ir hasta 10 cm por debajo de la sim 70 ms al despegar sin carrera y hasta 0,55 m por delante tras un
  saque en salto (pasitos que se recuperan como el desfase de la plancha). Con `g.drill`: sin celebración, convergencia, piña ni idle.
- **UI**: `openAbout(tab)`, `_about()` → `{seen, returning, auto}`, `_settings()` (prueba), `menuGo('gym')` y `menuPage()` → 'gym';
  `openPanel(name, {from, tab, focus})` con una sola pila de vuelta (Atrás / Esc / B vuelven a la pestaña y fila de origen). Ajustes con 7
  pestañas (audio, image, cam, game, a11y, kit, info; modo compacto de solo iconos si no caben) y filas con `data-need` (se esconden si el
  módulo no publica la opción en su `OPTS`).
- **VB.Gym** (js/gym.js, sin DOM): `DRILLS [{id, name, short, help}]` (6), `IDS` (5 con medalla), `MEDALS` (reserva = los de `VB.DRILL`),
  `medalsOf(id)`, `XP [30, 50, 80]`, `MAX 30`, `MEDAL_NAMES`, `load/save/clean/get/drill/medalOf/record/recordRally/count/nextOf/bestRally/
  reset`. `record(id, total)` → `{best, prev, isBest, medal, newMedal, xp, n}` y da la XP con `VB.Prog.addXP(0/1)` una vez por nivel (ui.js
  no la da por su cuenta). `VB.Account._mergeGym/_gymSync` (fusión por máximo, apagada).
- **Versión** (js/version.js): `VB.VERSION`, `VB.VERSION_DATE`, `VB.CHANGELOG [{v, d, t, items}]`, `VB.CREDITS {by, tools, fonts,
  licenses:{three, threeLine, ofl}, note}`; en Pages, `window.__vbBuild = {v, sha, date}`.
- **Carrera** (E2/E4/E5): `VB.CareerLife.celebs/setCeleb/signatureNow/CELEB_DEF`; `m.career.rivalNum` (solo en los duelos, lo pone
  `setup()`). `VB.CareerWorld`: `hook, ensure, MENTOR, BEATS, BEAT_ORDER, LINE_MAX, Q_MAX, mentorScene(c), mentorDone(), mentorSkip(),
  mentorSkipAll(), setMentor(on), mentorOn(c), news(c, n), newsUnseen(c), markNewsSeen(), newsWhen(x), lore(c, k), clubRows(c, lvl),
  clubCard(c, id), leaguesOf(c), TPL, NEWS_MAX, ANNALS_MAX, W_SUMMER, W_END, MKT`. `VB.CareerWorldUI`: `mentorCard, optsHTML, headlines,
  newsHTML, clubsHTML, act, back, reset, focusSel, isCard, css, FACE`. career.js `life()` llama a CareerLife y después a CareerWorld, y
  `life(c, 'join', o)` al final de `joinClub`. Bandeja: tipo nuevo `k 'mentor'` (solo escenas no vistas).
- **Titularidad y cambios** (13-nov-2026, notes/titularidad-y-cambios.md; contrato Carrera ↔ partido en su §I). Arreglos tras la revisión:
  `canSub/requestSub` del humano devuelven `'role'` si no es del mismo puesto u OH↔OPP (ui.js lo desactiva en el menú «Cambios»); un
  challenge anulado deshace también `perf`, `onR` y `tired` del punto (`g._subU`); el evento `'lineup'` del equipo 0 sale también sin cambio
  de alineación si tu atleta pasa de pista a banquillo o al revés al empezar el set (`meIn` / `meOut` = cambio de estado); los pares de
  `g.subs[t].pairs` llevan `src` (regla que lo decidió: tu entrada con el partido roto es `why 'meIn', src 'garbage'` y no te deja de
  inicio el set siguiente). ai6 `COACH.garbageShort/garbageLate`: en sets de menos de 25, partido roto = diferencia ≥ 7 a 4 puntos o menos
  del final; tu entrada así solo en el set que decide el partido y nunca tras sacarte en ese set; doble cambio solo con 2 cambios hechos
  como mucho. career.js: las ofertas llevan `depth` (con su rol: Titular +3, Indiscutible siempre de inicio, y la confianza de llegada) y
  `dm` (solo nivel: decide el tope del rol y la negociación); `c.sq6.outC` (la jornada anterior te dejó fuera el entrenador: no dos
  seguidas; el Titular va al banquillo, nunca fuera, por confianza baja); migrar un guardado sin `c.sq6` no te hace recién llegado.

**Sprint 2-4 (15-nov-2026).** Todo opcional y con guarda; detalle en `notes/s234/T*.md` y en `notes/<dueño>.md`.
- **players** (players.js): `bindReplay(g|null)` (los rigs pasan a los jugadores de la sombra por id y vuelven; con null re-emite el último
  `point` en vivo), `baseLook({team, idx, num, role, beach})` (L sin el Vestuario, para el retrato), `setMate(o|null)` con `o = {num,
  pers|persona, sig, rage}` → `{persona, sig, rage}|null` (tu n.º 2 del 2v2), `setBoss(o|null)` con `o = {idx, num, fit, style, pers, sig,
  rage}` → dorsal|-1 (con `fit` = `VB.Look.bossFit`, clave de caché `':boss' + sig`), `setPairChem(lv 0-3)`, `_pair(type)` (pruebas),
  `NPC_SIGS` (6 firmas), `RAGES` (6 rabias); `_anim(p)` añade `mate, boss, sigId, rageId, pair, cvType`. Convergencia tipo 6 (saludo de
  pareja, `fx:highfive`×2 + `fx:fistbump`), celId del cierre `'matchSig'`/`'matchRage'`, `celV` nuevos `'grito'`/`'manotazo'`. Las
  celebraciones eligen con `hash32(g.seed, setNo, marcador, id)` (R12), nunca con `Math.random`. No existe `CEL_IDS`. Ancla de bloqueo `blk`
  (modo 9), plataforma a la bisectriz y marcador oculto con `g.replay`. Con los ganchos a null todo queda como antes (salvo que tu n.º 1
  con firma la hace también en el cierre).
- **players** (doll.js): `VB.Doll.portrait.{key(req), draw(ctx, req, out2d) → ms|-1, free(), warm(ctx) → {scene, camera}, stats(), info()}`,
  `req = {L|fit, tc, num, beach, pose:'stand', face:'neutra'|'alegria', yaw:0.35, bg, size, zoom?}` (escena propia, tijera abajo a la
  izquierda, sin segundo renderer). Encuadre según el tamaño (`ptZoom`: cara a ≤ 44 CSS px, busto a ≥ 88). Los 5 objetos de jefe dibujados
  en `ITEMS` (`munhCanon`, `dedosMuro`, `manguitoMazo`, `rodiPulpo`, `tobiPulpo`) con el hook `G.vc` (color por triángulo).
- **camera_input:** `VB.CameraRig.replay(on, {kind, slowFrom, slowTo, fx, fy, fz})` (tiempos en `R.time`; `tvShot` + acercamiento ×0,85
  sin «Menos movimiento»); `getShot()` → 'replay'; `getDebug().replay = {on, k, kind}`; `shake`/`punch`/`hitStop`/`slowmo`/`heroShot`
  callan durante la repetición. input.js oculta los mandos táctiles con `ctx.replay`.
- **arena:** `VB.FX.replay(on)` (guarda y oculta marcas, huellas y la línea del challenge; apaga partículas; al salir lo restaura). Con
  `g.replay`: sin aro, retícula, guías ni `setPreview`.
- **audio:** `VB.Audio.UI_KINDS` (26 tipos), `ui('tab'|'panelIn'|'panelOut'|'beat', i|'rank', d|'unlock'|'medal', m|'rotulo', tipo, equipo,
  retraso)`, `introStart(dur)` (la grada a medias en la previa larga), `replay(on)` (grada −6 dB). `stats.rot`, `stats.ui2`, `stats.rplCut`.
- **ui_main** — `VB.UI`: `portraitHTML(req, cls, alt)`, `portraitReqMatch(team, idx, px)` (null para el rival), `introPlan(g, o)`,
  `introStart(g, plan)`, `endCareer(sum, g, x)` (sustituye a `careerEndSheet`; `x = {tbl, myId, short, pos, next, bar, ses}`),
  `replayWipe(cb)` (false si ya hay cortinilla), `replayDone()`, `openRetos(tab)`, `openProfile({tab})`, `refreshMenu()` (también limpia el
  chip del perfil), `menuGo('prof')`; pruebas `_recap()`, `_intro()`, `_hero()`, `_rot()`, `_retoEnd()`, `_profEnd()`, `_prof()`.
- **ui_main** — `VB.Recap.{ord, move, trait, introPlan, history, stake, headline, playPhrase, tableSlice, endModel, DUR:{mini:2.5,
  short:4.5, long:6}, END_CELEB:3, TRAITS, STAKES}` (más `h01`, `RULES`, `ordw`, `partParts`). Ordinales «1r» «2º»; «Punto de set».
- **ui_main** — `VB.Replay.{reset(g, o), enabled, onStep(simIn, g), onEvents(g, evs), autoReady(g), start(kind, j, onEnd), playBest(i,
  onEnd), tick(realDt, outP, outF), skip(all), abort, active, runner, info, list, bestCount, desync, prepMs, cut}`, `K` (con `TAIL = 156`),
  `PASS`, `TXT`. Solo 2v2 humano (no 6v6, ejercicios, demo ni espectador).
  Online (fase 6): `reset(gc, {dual: true, slot})` graba la partida CONFIRMADA: `onStep(ins, gc)` con `ins = [hueco 0, hueco 1]` (las de
  `Session.stepInputs()`, con los bits chal/skip/tmo/ai) y `onEvents(gc, r.confirmed)` (canónicos). La repetición resimula con las dos.
  Con `slot: 1`, `runner()` devuelve una copia GIRADA de la sombra (`VB.NetView.mirror`) y los eventos de `tick` salen girados
  (`NetView.mapEvent`); `list()` / `info()` dan el marcador y el equipo desde tu lado y la puntuación extra va a TU equipo. `cut()` = el
  peloteo en curso no se repite (reparación con foto o vuelta). El modo offline (sin `dual`) no cambia de formato ni de resultado.
- **ui_main** — `VB.UI.netTally(evs | null)` (fase 6): estadísticas de la hoja final online con los eventos CONFIRMADOS ya girados para
  el invitado (main.js `netConfirmed`); null = vaciar. En el online, lo presentado (predicho) solo cuenta para los banners (`pstats`).
  Auditoría (17-nov-2026): `VB.UI.netStatsSet(stats)` (main.js vuelve a una copia de la hoja tras un resync con la IA de por medio).
- **ui_main** — `VB.Retos.{LIST, ingest(e, g), endMatch(g, info, dry), daily(k?), summary, clean, mergeRaw, profileXP, album, chainOk(e,
  n?)}` y `level`, `progress`, `count`, `unseen`, `markSeen`, `today`, `dayState`, `lookData`, `lost`, `readOnly`.
- **ui_main** — `VB.Profile.{need, levelOf, level, xp, stats, noteMatch(o) (= addMatch), noteGym(id), check() → {lvlUp, hitos, grants},
  album() → {tabs, have, total}, vitrina, pin, unpin, unseenCount, markSeen, nextPrize, footText, load, pack, lost, readOnly, mergeRaw,
  clean}`, `HITOS` (16), `LVL_XP`.
- **ui_main** — `VB.Look` añade los desbloqueos `{boss}`, `{reto:{id, m}}`, `{retoN}`, `{dias}`, `{semana}` (sin usar), `{lvl}` y `{chem}`;
  orígenes `'retos'`, `'hito'`, `'boss'`; `bossFit(style, seed)`, `bossItems(style)`, `BOSS_STYLES`, `BOSS_NAME`, `LVL_PRIZES` (8),
  `lvlPrize(n)`, `unlockText(u, hall)`, `drawId(slot, id)`, `lost()`, `readOnly()`.
- **ui_main** — `VB.Account.menuReady()` y los interruptores `S4_SYNC`/`LOOK_SYNC`/`GYM_SYNC` (§1); cola de conflictos de Carrera (playa y
  pista), tope de 390 000 caracteres por documento.
- **ui_main** — Carrera: `VB.CareerUI.open(v, {from:'main'|'play', fresh, focus:'play'|'train'|'bench', res})` (R15), `from()`,
  `heroData(c)` (puro), `syncHero()`, `portraitReq(c, who, px, face)`, `crest(k, px, c)`; `VB.CareerWorld.crestOf(k, mode)`,
  `trophyCase(c)`, `newsBoss(c, boss, wk?)`, `BEATS.ses1`; `VB.CareerWorldUI.crestSVG(k, px, o)`, `trophyCaseHTML(c, H)`;
  `VB.CareerLife.boss(c)`, `bossFor`, `bossInfo`, `bossBeaten`, `mateAnim`, `bossAnim`, `chemLevel`, `chemName`, `chemInfo`, `chemCheck`,
  `ACH_INFO` (32 logros; `boss3` solo playa), y en `setup`: `m.career.boss`, `bossNum`, `bossAnim`, `mateAnim`, `chemLv`, `chemName`,
  `pairSign`, `rivalP`, `rivalStyle`. Jefes de pista (21-nov-2026): `VB.CareerLife.BOSS_HALL` (true), `BOSS_POS6` ({estilo: puesto 6v6}),
  `bossKey(c)` = `'h' + lid` en la pista, `bossSt(o, estilo, r, base?)` (base = puesto 6v6 para genSt; sin él, el del estilo); en el 6v6
  `m.career.boss.pos`, `m.career.bossAnim.idx` = hueco del seis rival, `m.badges[1]` de 6 con las insignias solo en ese hueco, y
  `m.nums[1]`/`m.names[1]`/`acta.capt[1]` con el jefe (dorsales intercambiados si chocaban). `VB.Gym.ATTR`, `VB.Gym.lost/readOnly`, `VB.Prog.lost/readOnly`.

## 5. Orden por frame (main.js)
1. `realDt = min(maxdt, Δ)`; `resize` si cambió el contenedor.
2. `it = Input.poll(realDt)`; `it.pause` → `togglePause`; `it.mute` → `toggleMute`; `it.any` → `Audio.unlock`.
3. Si no está en pausa/congelado/vertical: entrada → mundo con `CameraRig.getBasis()`; acumula `realDt*timeScale` y
   ejecuta `Sim.step(game, 1/120, input)` N veces (flancos solo en el primer subpaso); `drainEvents` → `events`.
   Si llega `gameOver` en partido → `state = 'over'`. Con la tarjeta de presentación (`ctx.introLeft > 0`) la sim no avanza y los eventos iniciales salvo `newMatch` llegan al acabarla; cualquier botón la salta (sin golpear ni pausar). Antes del bucle de pasos: en `'point'`/`'over'` jugando, GOLPEAR, SALTAR, CAMBIAR o ACEPTAR llama a `Sim.skipHold(g)`; si recorta, se consume
   el flanco y se avisa a `UI.onHoldSkip()`.
4. `Arena.update(g, gdt, ev)` → `Players.update` → (main.js añade a `ev` los `fx:*` de `Players.drainFx`) → `FX.update` → `CameraRig.update(g, realDt, ev)` →
   `Audio.handle(ev, g)` → `Audio.update(g, realDt)` → `UI.update(g, gdt, ev)` → (`AmbienteUI.update`) → `Resume.onFrame(g, ev)` (1.22.0: guarda tras cada punto).
5. `renderFn(ctx)` o `renderer.render(scene, camera)`.
6. Calidad adaptativa (ventanas de 2 s): baja un nivel (`setQuality`) tras 2 ventanas < 45 fps o 3 seguidas < 52; en "baja" reduce la escala de render solo si
   el cuello es la GPU (`ctx.cpuBusy` < 0,40); tras cada escalón de escala mira 2 ventanas y, si los fps no suben ≥ 15 %, lo deshace y no vuelve a escalar en la
   sesión (cambiar Calidad en Ajustes lo reinicia); sube tras 5 ventanas > 58 fps; ignora la ventana que sigue a un cambio de calidad/estado/pausa
   y los primeros 8 s reales tras el arranque (`&aqwarm=s`).
   Desactivada con `?quality=` o en depuración (salvo `&aq=1`). En el móvil, bajar de calidad no cambia el tipo de sombra ni el número de luces
   (sin recompilar materiales). En el escritorio todos los niveles usan sombra PCF suave y "baja" usa mapa de 1024 (móvil: 512, PCF).

**Sprint 2-4 (15-nov-2026):**
- **Paso 4b (retratos):** con `PQ.length && (state 'menu' | 'over') && drawn ≥ 3 && !progWarm.gate`, `portraitStep()` (uno por frame) justo
  antes de `renderer.info.reset()` y del render. Cola vacía = cero asignaciones; vacía 1 s → `VB.Doll.portrait.free()`.
- **Repetición:** tras cada `Sim.step` en vivo, `Replay.onStep(simIn, g)`; tras `drainEvents`, `Replay.onEvents(g, events)` y
  `if (Replay.autoReady(g)) Replay.start('auto')`. Con `Replay.active()`, `rpInput(it)` consume los flancos (saltar / salir). Si
  `R = Replay.runner()` (fases 'play'/'out'), la sim en vivo NO avanza y se pinta R: `Arena.update(g, dt, EMPTY)` → `Players.update(R, gdtR,
  evP)` → `drainFx` (`replay = true`) → `FX.update(R, gdtR, evF)` → `CameraRig.update(R, dt, EMPTY)` → `Audio.handle(evF, R)` →
  `Audio.update(g, dt)` → `UI.update(g, 0, EMPTY)` → render. En 'prep'/'in' se pinta el vivo. `idleT` no corre con una repetición activa.
- **Celebración (R11):** con `matchWon`, la hoja final espera `END_CELEB` (3 s de tiempo vivo, sin contar la repetición) también en
  escritorio, y nunca se abre durante `ctx.replay`.

## 6. Depuración y verificación
- `node tools/simtest.js [min] [seed] [minMatriz=20] [semillas=4]` (+ `SIMTEST_ONLY=matrix`, `MATRIX_FILTER=<regex>`; rápido: `node tools/simtest.js 10 12345 0`) — sim headless: CPU vs CPU, autopilot, fuzz aleatorio, humano heurístico, reglas (4 toques, dobles,
  set a 25 con 2 de diferencia, tie-break a 15, punto de set). Sale ≠0 si falla. **Debe pasar siempre.**
- `tools/shot.sh <escena|all|a,b,c> [W] [H] [out.png|carpeta] [params]` — captura (envoltorio de `node tools/shot.js`). Viewport EXACTO
  (DevTools `Emulation.setDeviceMetricsOverride`; `--window-size` en headless de Windows recorta ~16×151 px) y GPU real.
  `WAIT=ms` (o `VTB`) = espera en tiempo real tras cargar (4000); `TOUCH=1` emula pantalla táctil. Con varias escenas reutiliza un Chrome.
- `tools/console.sh <escena|all> [W] [H] [params]` — mensajes de consola de la página; sale 1 si hay excepción, `console.error`, `[VB][ERROR]` o error de WebGL.
- Chrome: `tools/chrome.js` (node) y `tools/chrome-env.sh` (bash) eligen ejecutable y GPU (ANGLE d3d11 en Windows, metal en Mac, gl en Linux;
  `GL=swiftshader` para máquinas sin GPU, `CHROME=/ruta`). `tools/cdp.js` = cliente DevTools común (viewport exacto, errores, capturas).
- `node tools/drive.js [W] [H] [seg] [query]` — juega de verdad con teclado vía DevTools (menú → Intro → saque → peloteo → colocación en salto con K y con rueda + clic derecho, `tools/jsetdrill.js` → pausa); touchplay.js y padplay.js hacen el mismo ejercicio con COLOCAR y con X.
- `node tools/perf.js [WxH=844x390] [s=20] [niveles=auto,high,medium,low] [cpu=4] [dpr=2.75]` — móvil emulado (viewport, dpr, táctil, UA,
  freno de CPU) y partido real con autopilot: fps, p5, coste JS, GC, draw calls, triángulos, sombra, calidad adaptativa. `STRICT=1` (sale con 1 si no se cumplen los objetivos o si la medida no es válida), `ALLOC=1`, `PROFILE=1`, `DESKTOP=1`, `WARM=s`
  (10 por defecto; 45 con `ALLOC/RETAIN`: V8 optimiza por número de llamadas), `HOSTMAX=%` (80 por defecto: si la CPU del PC anfitrión pasa de ahí de media en un nivel,
  la medida no es válida: columna `host%` con `!`; JSON `hostCpu`, `hostCpuMax`, `valid`, `invalid`). La CPU del anfitrión incluye al propio Chrome (~45-55 %).
  `ALLOC=1` (perfil de asignación muestreado) altera la optimización de V8: sus KB/s por fichero dan dirección, no valor absoluto; para GC, contar recolecciones sin `ALLOC`.
- `node tools/touchplay.js [tamaños] [s]` (multitáctil real sobre el overlay), `node tools/padplay.js [W] [H] [s]` (mando falso de mapeo estándar),
  `node tools/touchtest.js [WxH]` (30 casos de táctil), `node tools/padtest.js` (26 casos de mando), `node tools/courttest.js set|eight [WxH] [touch]`
  (plano del cambio de campo jugando hasta el evento), `node tools/audiotest.js` (mezcla medida: LUFS por escenario, partido renderizado en Chrome).
- `node tools/eval.js "<query>" "<expr>" [ms] [WxH]` — evalúa JS en la página (p. ej. `JSON.stringify(VB.ctx.renderer.info.render)`); espera Promises;
  `SHOT=out.png` captura DESPUÉS de evaluar (aislar artefactos, inyectar eventos con `VB.FX._event`, mover la cámara…).
- Escenas `?debug=`: `menu serve hud rally spike block point ace setpoint switch over|end mobile pause tutorial controls settings toss jumpserve dive`
  y, del 6v6 (espectador, sprint 2; no hace falta `&format=6v6`): `serve6` (sacador con el balón lanzado, `&n=N` el N-ésimo saque, 3r por defecto; `&t=s`),
  `rally6` (colocación del equipo 0 tras la recepción) y `point6` (el punto con su plano). Están en `shot.js all` / `console.sh all`.
- **6v6 espectador (sprint 2)**: `?format=6v6` (NO en el menú) hace que «Jugar» empiece CPU contra CPU (`autopilot` + `present`, sin presentación)
  con `g.watch = true` (marca de main.js, la sim no la lee) y `ctrl: 'one'` (sin eventos `switch`): ui.js rotula LOC / VIS (también en la pestaña del punto: «Remate del rival», nunca «de la CPU»), no enseña avisos de mando ni cuenta el partido en el récord;
  input.js no enseña los mandos táctiles; players.js no pinta el halo ni la flecha del controlado y fx.js no pinta el aro amarillo; camera.js usa el plano `tv` (cámara de televisión alta tras el fondo del equipo 0, encuadre de los 12
  jugadores; con `g.size === 6` también en partidos de autopilot) para saque, peloteo y punto (corte al saque siguiente); cambio de campo y final como en 2v2;
  sin plano de reacción, cierre de set ni plano del sacador rival. `node tools/tv6test.js [WxH] [s] [semilla]` lo comprueba (12 en cuadro).
  Rendimiento 6v6: `EXTRA=format=6v6 node tools/perf.js …` (tope provisional de 45 llamadas de dibujo en baja, frente a 35 en 2v2, hasta
  fundir los atletas lejanos en el sprint 4).
- **6v6 con humano: cámara en 3ª persona (11-nov-2026, camera_input)**: `ctx.settings.cam6` = `'3p'` (por defecto) | `'tv'` (main.js `loadSettings`; ui.js: Ajustes · Imagen
  «Cámara en 6 contra 6» y, en la preparación del 6 contra 6, la fila «Cámara» en el sitio de Escenario, que se oculta). `?cam6=tv|3p` manda en pruebas (se lee al cargar).
  camera.js: planos `tp` (juego, detrás y por encima del jugador que llevas; si saca un compañero, detrás del sacador) y `tpPoint` (reacción tras el punto y cierre
  de set; `getShot()` lo da como `'point'`). Solo con `g.size === 6`, sin `g.watch` y con `g.ctrl`; espectador, tv6test y las escenas serve6/rally6/point6 siguen en `tv`.
  Escenas nuevas (`?debug=`): `tserve6 recv6 spike6 block6 point6h` (`&won=1`) `setend6`. `node tools/cam6test.js [WxH] [s] [semilla] [puntos]` (camera_input;
  `TOUCH=1`, `CAM6=tv`, `SHOTS=dir`) juega en vivo y comprueba jugador y balón en cuadro, suavidad, límites y cortes. `perf.js` con `EXTRA=format=6v6` mide ahora la
  3ª persona (autopilot sin `g.watch`); players.js `screenLod` (6v6): fuera de cuadro = lejano siempre; en el punto solo los 4 atletas en cuadro más cercanos llevan
  malla media y trazo (y < 15 % del alto = lejano); en el punto y el saque solo dan sombra los 3 más cercanos (calidad media).
- **Cámara de antes + no perder el balón (17-nov-2026, v1.9.2, camera_input; sustituye al seguimiento de 1.8.1/1.8.2)**: el encuadre automático
  del 2v2 y del 6v6 (`tp`) vuelve a ser el de antes de 1.8.1; encima, `ctUpdate` (contención) solo corrige —gira/cabecea lo justo o
  retrocede— cuando el balón (o, si viene hacia la cámara por detrás de tu jugador, su sitio a 0,3 s y su bote) se va del cuadro;
  `getDebug().ct` = {on, e (m de retroceso), dp, dy (°)} y `getDebug().tp.z` (zoom). `tv` sigue metiendo el balón alto. Medida:
  `node tools/camball.js [2v2|6v6] [WxH] [s] [semilla]` (`VB_ROOT` para comparar copias, `TOUCH=1`, `MAP=beach`, `SHOTS`, `LOG=1`, `JSON`).
  **Zoom**: `ctx.settings.camZoom` 0..4 (2 = el de siempre; sustituye a la fila Distancia: sin `camZoom`, `camDist` near → 1 / far → 3;
  2v2 `distK` 0,76/0,86/1/1,18/1,34, 6v6 distancia y altura). `VB.CameraRig.OPTS` añade `camZoom`. input.js: acciones `zoomIn`/`zoomOut`
  (+ y - de la distribución española, `BracketRight`/`Slash`, y Num + / Num -), rueda girada, stick derecho (eje 3, mapeo estándar) y
  botón táctil de la lupa (`.vt-zoom`, junto a la pausa; sin pellizco); `poll()` añade `zoom` (+1 acercar / -1 alejar) y `zoomCycle`.
  main.js lo aplica jugando (`setSetting('camZoom')`) y llama a `VB.UI.zoomHint(n, cambió)` («Zoom | n/5», `#zmHint`). Medida:
  `node tools/cam6ball.js [WxH] [s] [semilla]` (`BOT=auto|bot`, `ROLE`, `ZOOM`, `TOUCH=1`, `SHOTS`, `LOG=1`; camera_input).
- **6v6 con humano: sin movimientos solos (11-nov-2026, sim)**: el humano solo se mueve, salta y golpea con su entrada (se quitó `assist6`/`g.assist6`); el imán corto
  de `assistMove` solo actúa en 6v6 si el stick ya empuja (`il >= 0,2`; el 2v2 no cambia). `VB.AI6.spot(g, p)` = su sitio en la formación (fx.js lo marca con el aro
  celeste `posMark`); `g.hAct` = momento de su última entrada (`VB.AI6.setReady`: el colocador no le coloca si está quieto o lejos de la red).
  (detalle en notes/ui_main.md). Avanzan la sim (autopilot, semilla fija `&seed=N`)
  hasta el momento y congelan (`ctx.frozen`); `&live=1` sigue jugando. `&guide=1` fuerza los toques guiados del primer partido,
  `&hold=1` la celebración de victoria en depuración, `&prewarm=0|t|c|r` el modo de precalentado, `&diff=` el nivel. `&quality=low|medium|high` fuerza calidad.
  `&aq=1` activa la calidad adaptativa en depuración (`&aqwarm=s` cambia los 8 s de calentamiento); `dive` admite `&team=0|1|any`, `&n=N`, `&t=s` (por defecto plancha PROPIA del
  jugador no controlado delante de la cámara, congelada 0,22 s tras el contacto; sin candidata en 30 min, la primera de la CPU; `&team=` = criterio anterior).
  `&maxdt=0.25` permite dt grande en entornos lentos (SwiftShader va a ~1-5 fps; con GPU real headless va a 100+ fps).
  Las escenas congeladas envejecen los efectos del evento que las dispara (main.js `fxAge`) para que el destello no salga a plena intensidad.
- Los errores de módulos los registra main.js como `console.error('[VB][ERROR] Modulo.funcion: ...')` (máx. 3 por sitio) sin romper el bucle.
- `node tools/camtest.js [s=75] [semillas] [tamaños]` (de camera_input; SPEED=2, PAR=4, LOG=1, ONLY=…, STRICT=0, PAGE_ROOT=carpeta, DIFF=nivel): regresión automática de la cámara
  en vivo (bounds, cuts, cutcount, servecut, nextcut, settle, mono, reverse, hero agregado por tamaño, scorer, bbox, ball, fovrate). Escribe solo en `tools/out/camtest/`.
- Las herramientas de DevTools (`tools/cdp.js`) crean un perfil temporal `vb3c-*` en %TEMP% y lo borran al cerrar (síncrono, 5 reintentos, y otra vez tras el `exit` de Chrome);
  al abrir barren los de más de 1 h (`VB_NOSWEEP=1` lo desactiva). `VB_PROFDEBUG=1` informa.
  `cdp.js` exporta `killOrphans(maxAgeMs, dry)`: cierra (`taskkill /T /F`) los Chrome huérfanos cuyo proceso Y carpeta `vb3c-*` tienen más de 1 h; `sweepProfiles` lo llama si un perfil viejo no se deja borrar o una vez por hora (marca `%TEMP%/vb3-orphans.stamp`).
  `node tools/clean.js` (ui_main; `DRY=1` solo lista, `AGE=min`) lo hace a mano.
  `cdp.js` exporta además `sweepDead(deadMs = 8 min, dry)` (borra las carpetas `vb3c-*` de más de `deadMs` que ningún proceso vivo nombra en su línea de órdenes; si no se puede
  listar, no borra nada; `open()` lo llama como mucho cada 2 min, marca `%TEMP%/vb3-dead.stamp`, al momento con ≥ 4) y `listVbProcs()`; `clean.js` acepta `DEAD=min`.
- Parámetros nuevos (ola 2): `&intro=0|1` (tarjeta de presentación; en depuración solo con `&intro=1`), `&stamp=1` (sello de calidad también con autopilot), `&vig=0` (sin viñeta CSS), `&wipe=0` (sin cortinilla), `&camdbg=1`. `tools/cdp.js` `page.frames(ms, {dir, start})` (fotogramas reales del compositor) y `VB_ROOT=carpeta`; `perf.js` `EXTRA=params`. camtest añade follow, fovpump, wide, spiker y cutaway.
- Parámetros nuevos (arreglos ola 2): `&preboot=0`, `&bootcap=ms`, `&gymintro=0`, `&camyaw=rad` (depuración: gira la cámara tras su update). `node tools/offarrow.js` (UI-10, escena `?debug=spike&camyaw=±1.2`).
  camtest: `fovpump` es la puerta de p95 ≤ 12°/s y balón fuera de cuadro 0; `fovpumpX` (p50 ≤ 2°/s y balón tras el HUD) y `spikerAll` (agregado CAM-13) son informativas salvo con `STRICT2=1`.
  simtest: bandas de la matriz con `MATRIX_STAT` (objetivo ± 3,5·sd/√(semillas × min/20)); las 6 casillas de banda estrecha juegan el doble de semillas. `perf.js` repite `startMatch` cada 0,5 s hasta `'playing'` (arranque lento).
- Ola 3: camtest añade `serve`, `board`, `clutter`, `block` en cada partida y partidas aparte `[menu]` (`menu` + `intro`), `[setend]` (`clinch`) y `[feel]` (hit-stop y punch);
  `EXTRA_JOBS=` las quita, `CAMBREAK=` fuerza una rotura y `node tools/camtest.js selftest` comprueba que cada `&camBreak=` hace fallar su comprobación. `tools/padplay.js` acepta
  `PADID="…"` (p. ej. DualSense → glifos ✕/○). `tools/audiotest.js` añade las partes 2d/2e/6 y `--endui-only`, `--no-endui`, `--w3-only`, `--sweep-only`, `--no-w3`, `--no-sweep`.
  simtest: sección de calibración del highlight (20 partidos completos de demo, también en el modo rápido) y comprobación de determinismo.
- Arreglos ola 3: simtest falla si la IA (equipo CPU, demo, autopilot o compañero IA del humano; no el jugador que controla el humano) comete un punto `double`/`four`.
  camtest: `feel` descuenta un frame lento del PC dentro de la congelación y `wide` ignora los frames a ≤ 0,4 s de un tirón del PC (lo indican); `serve` en pantalla
  baja/táctil admite el sacador en x ≥ −0,02 NDC.
- **Cámara (21-nov-2026, camera_input)**: camtest `fovpump` no cuenta como balón fuera el balón a > 15 m/s ni el que va ya a la grada (a > 3,5 m
  de las líneas; campo nuevo del registro `bfx`), `wide` no cuenta los frames a ≤ 0,3 s de un cambio de `g.ctrl` (campo `ci`), y la caja de los jueces de
  línea en `serve` mide 2,25 m solo con la bandera alzada (`J.seq` con `sig` out/touched/antenna; si no, 1,85 m; camera.js sigue reservando 2,25 m).
  En un PC con poca memoria: `PAR=1` (~12-15 min la pasada entera) u `ONLY=`. 6v6 en 3ª persona con zoom 1-2: `ctPoints` añade la cumbre balística del
  balón que sube (punto `CTK = 2`: solo pide retroceso, ni giro ni cabeceo); con el zoom 3/5 la cámara no cambia. Sin cambios de API.
- **Sprint 2-4 (15-nov-2026):** pruebas nuevas `node tools/recaptest.js`, `retotest.js` (con su parte CDP en el scratchpad de T19),
  `lifetest.js`, `worldtest.js`, `bondtest.js` (rencor, < 1 s), `studytest.js` (scouting), `proftest.js`, `synctest.js`, `contacttest.js [s] [semillas] [mapas] [2v2|6v6]`, `replaytest.js`
  (`--node` | `--cdp`) y `portraittest` (sondas de T14). Escenas: `debug=intro` (`&kind=mini|short|long&career=1&boss=<estilo>&duel=1&t=`),
  `recap` (`&career=1&move=±n&boss=1&chem=1&cup=semi|final&unl=n&tab=sum|stats`), `retos` (`&tab=hoy|maestria`), `reto_end`,
  `replay` (`&rpt=s&match=1&auto=1&career=1`), `best` (`&tab=plays&play=1`), `menupf` y `prof` (`&tab=vestuario|insignias|entreno|carrera|
  retos|sedes|hitos`; `&pfseed=demo` = perfil de prueba en memoria, nada se guarda). En cualquier escena: `&boss=<estilo>`, `&mate=<estilo>`,
  `&retodate=AAAAMMDD`, `&uianim=0`, `&slow=0.5`, `&replay=1` (graba también con autopilot). Todas en `tools/shot.js ALL`.
- **Estadística del partido (ui_main):** `js/matchstats.js` (`VB.MatchStats`: registro ligero por rally desde los eventos que ya recibe ui.js —onEvents,
  ingest, netTally— y, solo al pulsar «Estadística del partido» en la pestaña Estadísticas de la hoja final, el cálculo y el HTML al estilo de
  emPatData; nunca toca la sim ni g.rng). Prueba `node tools/statstest.js [partidos]`. Escena `debug=stats` (`&format=6v6&map=beach&career=1&set=n&team=1&sec=fig|mom|rot|map|err|pl`).
- **Acta del partido (ui_main, 1.7.0):** `js/acta.js` (`VB.Acta.available(data)` / `build(data, meta)`, puro) convierte el registro de
  `VB.MatchStats` de un 6v6 (que además guarda plantilla `sq`, alineación y primer saque por set `lu` y cambios / líbero / tiempos muertos
  `ac`) en un acta de emPat (`"format": "empat/acta"`, v1: roster, toss, lineup, startPeriod, rally, substitution, liberoIn/liberoOut,
  actingCaptain, timeout). Local: en la Carrera `career.atHome` (si no, el equipo 0); competición = `career.label`; capitán = `career.acta.capt`
  (career.js capt6: el de más media del club, sin líberos, entre los convocados; sin él, el colocador) y capitán en juego (el colocador en
  pista) cuando no está; `career.acta.lib` = nombres de los líberos; el resto sin nombre, inventado por semilla. Árbitros: 1r, 2º y
  anotador designados por semilla de `VB.Acta.ARBITROS`. Botón «Acta del partido» (#btnActa, junto a «Estadística del partido»): en purupurpito.github.io la guarda
  en el almacén de emPat (mismo origen: clave `empat/acta/<id>`) y abre `/emPat/?acta=<id>`; fuera de Pages descarga el .json para
  importarlo en la portada de emPat (en takethecourt.com, desde 1.20.0, siempre descarga: ya no comparte origen con emPat). Prueba `node tools/actatest.js [partidos]` (con `../acta-electronica` o `EMPAT_DIR` comprueba cada
  jugada contra el motor de emPat y que sets y puntos coinciden).
- **La situación de la semana (ui_main, 20/21-nov-2026; notes/ui_main.md «La situación de la semana»):** `js/semana.js` (`VB.Semana`, puro:
  `situation(wk)`, `state()`, `peek()` (solo lectura: sello de la portada, js/menu-jugador.js), `left()`, `begin()`, `finish(g, res, dry)`, `abandon(g)`, `better`, `link`/`readLink`/`mergeLink`, `shareText`;
  sedes del sorteo de la lista congelada `MAPS0`) y `js/semana-ui.js` (`VB.SemanaUI`: pintado de Retos › Semana y `share()`), cargados tras
  `js/retos.js`. Sim: `createGame({start: {setNo 1|3, score [a,b], serving, srvIdx, rot [k0,k1], bo1}})` → `g.st0` (y `g.bo1` en el set
  único) SOLO cuando se pasa la opción (nunca demo, online ni Entrenamiento; sin ella las claves no existen y la huella 2v2 no cambia);
  main.js pone `g.sit = {wk, i}` y `g.sitOpts`. `VB.MatchStats.zonesOf(data, team, me)` → `{S, A}` (zonas 0-6 de saque y ataque);
  `VB.Recap.sitModel(x)` (hoja final) e `introPlan` con `info.sit = {i, tries}` («Intento N de 3 de hoy»). Guardado `make-the-cut.semana`
  v1: solo del aparato, NUNCA va a `DOCS` ni a `TRACK`. Pruebas: `node tools/semanatest.js` (node), `SIMTEST_ONLY=semana node tools/simtest.js`
  y `node tools/semanacdp.js` (Chrome, flujo completo: empezar, pausa, hoja final, 0 intentos, ?sem=; ~1-2 min, sola).
- **Señas del árbitro (ui_main, idea «senas»):** `VB.Senas` (js/senas.js, puro; `of(e)`, `svg`, `LIST`, `BY`); `VB.UI._sena(id, lvl, word?)`
  (depuración: pestaña nivel 1 o cinta nivel 2 durante 3 s); `profile.sen` (Cuaderno del árbitro, `noteSena`; nunca en depuración, espectador,
  autopilot ni online: ahí la pegatina sale sin apuntar nada). `node tools/senatest.js`.
- **Auditoría de móvil (ui_main, 18-nov-2026):** `node tools/mobaudit.js [--out dir=tools/out/mobaudit] [--only regex] [--area portada|carrera|online|partido] [--sizes 568x320,…] [--desktop] [--list]`
  abre el juego real (un Chrome; táctil + UA Android; `DPR=2`, `TOUCH=0`, `SIZES`, `DESKTOP=1`) y recorre ~145 pantallas (tabla `SCREENS`: id, área, query, `open` en JS con
  los ayudantes de `tools/mobaudit-page.js` `window.__MA`) en 568x320, 667x375, 740x360, 844x390 y 915x412 (+1280x720, 1920x1080, 1024x768 sin táctil con `--desktop`):
  `<out>/<WxH>/<id>.png`, `metrics.json` (letra en px efectivos, < 12 listadas y < 14 contadas; toques < 44 px, a < 8 px, solapados, tapados o > 35 % de pantalla;
  elipsis / line-clamp / overflow; fuera del viewport; Volver y acción principal dentro y pulsables; scroll; caracteres y objetivos) y `summary.txt`. Carga con
  `&ma_clean=1` (localStorage vacío) y crea en la página la Carrera de muestra. `node tools/mobcompare.js <antes> [después] [--out x.html]` = hoja de contactos HTML lado a lado con
  las diferencias + resumen `.md` (`SHOT=x.png` la captura).
- Capturas y logs en `tools/out/`.

## 7. Terminología (castellano, árbitro FCVB)
saque, recepción, colocación, remate, bloqueo, toque, red, fuera, antena, dobles, 4 toques, set, punto de set,
punto de partido, cambio de saque. El bloqueo no cuenta como toque del equipo. Sets a 25 (3º a 15) con 2 de diferencia.
Arte y nombres originales; marcas de las vallas ficticias (BLOQUIVERN, REMATEX, SAQUESOL, ONDARRED FM, TOQUE VERD, KOLOKA 9, inventadas y buscadas entre comillas el 25-nov-2026; KOLOKA 9 también en la red y el balón; pabellón "PALAU DEL MAR").

### VB.TOON (sprint cartoon, integración 9-nov-2026)
- Lo crea arena.js al cargar: `{ gradientMap (DataTexture de 3 pasos, NEAREST), ink 0x1d1530, shadow 0x2b2547, enabled, rank, px, toonMat(p), outline(mesh, m, opts), drop(o), setQuality(q), frame(cam, h) }`.
- `outline(mesh, m, opts)`: casco invertido hijo de `mesh` (Mesh, SkinnedMesh o InstancedMesh). Grosor = min(opts.max, max(m, px · opts.k de pantalla)); si la
  geometría trae el atributo `ow` (0..1) se usa como peso por vértice. Nunca devuelve null: en calidad baja queda oculto (`userData.inkRank` 1 = desde media,
  2 = solo alta; `userData.inkOn = false` lo apaga). `drop(o)` lo quita de la lista (players, al reconstruir los atletas).
- Un solo gradientMap y una sola tinta para atletas, pabellón y mobiliario. El balón (fx.js) usa el mismo gradientMap y su propio contorno de ~2 px.

### Pulido 10-nov-2026 (controles PC, dorsales, Control, separadores, pantallas grandes, playa)
- **Teclas (input.js; textos de ui.js salen de la tabla `GLYPH`):** moverse WASD/flechas; golpear y sacar **J** o **X** o **clic izquierdo**; saltar (en el
  aire: dejada) **Espacio** o **rueda**; colocar **K** o **clic derecho** (acción `jset`; desde el 16-nov-2026, C2: en el suelo coloca en tu 2º toque y si no salta, ver notes/sim.md «Colocar por destino»); C cambiar jugador; V challenge; P/Esc pausa; M sonido; Intro aceptar;
  F pantalla completa. Espacio ya no golpea. El clic entra en el mismo mapa que las teclas (ids `Mouse0`/`Mouse2`: mantener = hitHeld/jumpHeld), solo con
  `pointerType 'mouse'`, solo en `playing`, nunca sobre `MOUSE_UI` (botones, paneles, overlay táctil) ni con los controles táctiles a la vista.
- **Dorsales:** tu pareja lleva el **1** y el **2** (`createGame`: `mkPlayer(0, 1, 0)`, `mkPlayer(0, 2, 1)`; CPU 3 y 9). `prog.js` renumera escuadrones
  guardados (7/11 → 1/2) sin perder progreso. Carrera: dorsal por defecto 1, compañero 2.
- **Control:** `ctrlMode` de dos valores ('both' \| 'one'); en 'one' siempre el n.º 1. La Carrera solo controla a tu jugador (v2: sin opción «Los dos»).
- **Separadores:** `VB.UI.sep(parts, kind, html)` (= `sepHTML` de ui.js; career-ui.js lo usa vía `sp()`): 'd' rombo (antetítulos), 'v' raya fina (ayudas de
  teclas, parciales, estadísticas), 's' barra inclinada (pares cortos), 'c' pastillas (datos de una opción). `parts` es array o texto con « · »; entre trozos
  va una coma `.sr` para lectores. Las frases van con puntuación normal, no con «·».
- **Escala de UI:** `--vs` en `#app` (ui.js `vpFit`): 1 hasta ~1280×760, 1,34 a 1920×1080, 1,71 a 2560×1440, tope 2; `.vs-up` con --vs > 1,05. Menú, Carrera
  (`.cr-in`) y tarjeta de presentación (`#intro .in-card`) usan `zoom: var(--vs)`; HUD y hojas usan `--hs` = Tamaño del HUD × --vs. Por debajo no cambia nada.
- **Escenario:** ajuste `arena` (arriba). `VB.Arena.venueName(id?)` da el nombre de la sede montada (o la de un id / tipo); ui.js cambia el nombre en los
  textos visibles (los que nombran varias sedes se dejan). La playa se construye al elegirla y se libera al volver (sin fugas); el pabellón solo se oculta. Ver notes/arena.md «Playa».
- **Sedes (mapas, 12-nov-2026).** Registro de datos `VB.VENUES` / `VB.Venues` en `js/venues.js` (sin THREE: `def(id)`, `kindOf(id)`, `list(kind)` = las
  disponibles, `valid(kind, v)`, `resolve(tipoOId, settings, seed)`). Sedes de hoy: pabellón `palau` (Palau del Mar), `canrebot` (Poliesportiu Can Rebot, de día) y `cupula` (Cúpula del Far, de noche); playa `platja` (Platja Llarga),
  `fanals` (Cala dels Fanals, de noche) y `moll` (Moll de la Sorra, en el puerto; día o tarde). Ajustes nuevos `mapHall` ('palau' | 'canrebot' | 'cupula' | 'rand') y `mapBeach` ('platja' | 'moll' | 'fanals' | 'rand'), validados en
  `loadSettings` contra el registro (lo desconocido vuelve a la sede de serie; los guardados viejos siguen valiendo). Ajustes · Imagen: «Pabellón»
  y «Sede de playa» (cada fila sale cuando hay más de una sede de su tipo); «Luz de playa» solo con sedes que la admiten (`lights`). `?map=` acepta un tipo (`hall`, `beach`) o un id
  (`?map=fanals`). **Lo único que va a la sim sigue siendo el tipo** (`VB.Arena.venue()` → 'hall' | 'beach'). Añadidos: `VB.Arena.map()` (id montado),
  `VB.Arena.maps()`, `VB.Arena.registerMap(def)` (lo llaman los `js/venue-<id>.js` al cargar), `VB.Arena.look()` → `{map, kind, night, sand}` (fx.js
  saca de `sand` el color de las partículas de arena), `landmarks.scoreBoard.map`. main.js `forceVenue(v)` acepta tipo o id (`onSettings` de arena con
  la copia de los ajustes y `forceMap`). Detalle en notes/arena.md «Sedes».

### TAJO y playa completa (10-nov-2026)
Identidad propia de los atletas (dirección «TAJO», lo contrario de otros juegos de vóley playa low-poly: cabezones de ~5 cabezas, superficies lisas,
contorno grueso DE COLOR, cara grande dibujada, uniforme de equipo con el «tajo») y la playa «Platja Llarga» como mapa principal.
- **Escenario (venue).** Una sola fuente: `VB.Arena.venue()` → `'hall' | 'beach'` (ajuste `arena` o `?map=beach`). main.js crea el partido con
  `venue: venueNow()`; el 6v6 juega siempre en el pabellón y la **Carrera siempre en la playa** (los dos con `forceVenue`, ver «Muñeco,
  Carrera de playa y compañeros» abajo); players y fx miran
  `VB.Arena.venue()` cada frame. Cambiar el escenario en la pausa se aplica al salir del partido.
- **Pista de la partida (`g.court`).** Todo lo que pinte, mida o encuadre la pista usa `g.HL` / `g.HW` (o `VB.Sim.court(g)`), nunca `C.HL/C.HW`:
  arena (cintas, red, postes, oficiales: `beachLayout(g)`), fx (línea de la revisión del challenge y atenuación del marcador de caída fuera:
  `courtHL(g)`/`courtHW(g)`), cámara (`lostBall`, punto de saque, revisión). `C.HL/C.HW` solo como respaldo sin partida.
- **Personajes por escenario.** `VB.Players.venue()` → escenario con el que están vestidos; `VB.Players.setVenue(v, g?)` lo fuerza (pruebas;
  `''` vuelve a seguir a arena). Al cambiar, players libera los atletas (atlas, material, geometrías, contorno con `VB.TOON.drop` y **textura de
  huesos del esqueleto**) y los reconstruye; la clave de caché incluye el escenario. Pabellón: manga, tajo en zigzag, rodilleras, calcetines de
  acento y zapatillas; playa: camiseta de tirantes, malla corta del mismo color, descalzos y visera/gorra hacia atrás (sin gafas de sol).
- **Cara dibujada.** Los huesos `eyes, mouth, teeth, brow[2]` siguen existiendo (27 huesos) pero **vacíos**: la cara va en dos láminas que
  muestrean la hoja de caras del atlas de cada atleta (8 celdas de ojos × 8 de boca, uniformes `uEyeOff`/`uMouthOff`). `VB.Players._face(p, x)`
  acepta además `'c<ojos>/<boca>'` (p. ej. `'c5/2'`). Pieles oscuras: halo claro en ojos, cejas y boca (legibilidad).
- **Tinta de color.** `VB.TOON.outline(mesh, m, { color })` acepta un color de contorno (un material por color, el mismo programa). Los
  atletas usan `mixHex(tc.dark, INK, 0.35)`; pabellón y mobiliario siguen con `INK`.
- **Oficiales.** arena escala el hueso de la cabeza de árbitros, jueces y anotadores (`OFF_HEAD_K` 1,32) y les da ojos de dibujo, para que no
  queden realistas al lado de los atletas.
- **Cambio de campo de playa** (`courtChange why:'swap'`): videomarcadores «CAMBIO DE CAMPO · CADA 7 PUNTOS», silbato corto pegado al del punto.
- Sim y `g.rng` no cambian: huella 2v2 idéntica (simtest).

### Colocación en salto (10-nov-2026)
- **Controles, el mismo concepto en todo**: en el aire, GOLPEAR = remate (o el toque que toque) y **COLOCAR = colocación en salto**; SALTAR otra
  vez sigue siendo la dejada. COLOCAR en el suelo (y en el saque) salta, así que pulsarlo dos veces = salta y coloca.
  Teclado **K** (antes alias oculto de saltar) · ratón **clic derecho** (`Mouse2`; desde C2, 16-nov-2026: la rueda, `Mouse1`, salta) · mando **X** (PS □; antes 2º botón de
  saltar, B sigue saltando) · táctil: botón contextual **COLOCAR** (verde, 64 px; 56/52 px en pantallas bajas) encima de SALTAR, solo en el aire con
  el balón jugable (`VB.Sim.jsetReady(g)`), se va al caer; deslizar de SALTAR a COLOCAR vale. `VB.Input.poll()` añade `jset` (flanco; con él
  `jump` también es true), `_debug().setOn`, `stats.press.set`, `stats.out.jset`, `stats.mouse.jset`; `glyphs().jset`. main.js pasa `simIn.jset`.
- **Sim**: `hit(..., shot 'jset')` (gesto del humano) en el 2º toque, o en el 1r con el balón alto en la red (`isAttackContact`): `kind 'set'`,
  `shot 'jump'`, `hit.jset`. Más tensa que la de suelo (cima = contacto + 0,75 m, mín. 4,1; 1r toque + 1,15), ventana ÷1,2 y `p.ak.wSet`;
  con mal timing (q < 0,45) a veces sale pegada a la red o larga. El remate que sigue a una buena tiene la defensa rival ×0,8 (`VB.JSET`).
  Donde no cabe (3r toque) COLOCAR es dejada en la red o el toque normal. Tras una colocación en salto en el 1r toque se ataca en el 2º:
  `VB.Sim.atkPhase(g, t)` sustituye a «touchTeam === t && touches === 2» (ai.js, hitWindow.attack, assistMove, aim3, aimPoint, focusPoint,
  updateDefense, players.js approachTime, fx.js retícula). `point.assist`/Manos de seda cuentan la colocación en salto. La IA no la usa: CPU contra
  CPU idéntico. Funciones nuevas: `VB.Sim.atkPhase`, `canJset(g,p,count)`, `jsetReady(g)`, `jsetVoid(g,p)`, `VB.JSET`; `stats.jsets`.
- **Arreglos tras la revisión (10-nov-2026)**: (1) el bloqueador CPU **lee** la colocación en salto: con `jsetReady` (humano en el aire en un
  toque donde puede colocar) va ya a la red frente al compañero del humano, sin saltar; si el humano arma GOLPEAR o dejada, salta a por él
  (ai.js `pos`; nunca en CPU contra CPU). (2) `JSET.dig` (×0,8) solo tras la del 2º toque. (3) `jsetReady` mira el contacto previsto
  (`hitWindow`): jugador aún > 0,25 m y, en el 1r toque, balón > NET_H + 0,1, lo mismo que pide `canJset`; caché por `g.time`.
  (4) `jsetVoid(g,p)`: con un remate rival en camino COLOCAR en el aire no hace nada (se bloquea) ni se ofrece. (5) COLOCAR pulsado
  justo al despegar se guarda `JSET.buf` (0,2 s, `g.jsetQ`): la doble pulsación rápida = salta y coloca.
- **UI**: aviso en el aire en rejilla 2×2 (`#prompt.two`): «[GOLPEAR] Rematar / [COLOCAR] Colocar» (táctil «… / [COLOCAR] en salto»,
  sin la línea de consejo repetida; teclado: J naranja y K verde); `GLYPH.*.jset/jsetT` (K, X/□, Colocar);
  `.key.tch.s` (verde); panel Controles, tutorial (paso 3) y consejos en los 3 dispositivos. Detalle en notes/sim.md, notes/camera_input.md y notes/ui_main.md.

### Muñeco, Carrera de playa y compañeros (10/11-nov-2026)
- **players.js con el muñeco.** El muñeco chibi de `js/doll.js` (`VB.Doll`, cargado justo después de players.js; players lo lee en init) es el ÚNICO modelo de personaje:
  `VB.Players.body()` → `'doll'` (los presets `?body=` ya no existen; `setBody` devuelve false). players.js monta el esqueleto de siempre
  (27 huesos) con `VB.Doll.dims()` / `VB.Doll.boneLayout()` y pide la geometría (`VB.Doll.geometry(r, lod)`, 3 niveles) y el material
  (`VB.Doll.material(tc, L, num, beach, px)`: atlas con equipación, dorsal y hoja de caras; caras con `VB.Doll.faceCells`). Las poses siguen
  en el espacio del atleta antiguo y `applyPose` las reproyecta (`ARM_K`, `ARM_UPK`, `LEG_K`); estirón cartoon del brazo en la IK hasta
  `ARM_STRETCH` 1,405 (`VB.Players.dims()`: `reach` 1,935 de reposo, `reachMax` 2,192 como antes). Aspecto por jugador (`lookOf`: tus n.º 1
  y 2 fijos, el resto determinista por dorsal/equipo/club rival), equipaciones de `setKit`, playa con tirantes, malla y descalzo. La sim no
  cambia: huella 2v2 idéntica. Los oficiales y el público (arena.js) siguen con su estilo propio. Detalle en notes/players.md «Muñeco».
- **Escenario forzado** (main.js): `forceVenue(v)` monta el escenario `v` como si fuera el ajuste (`onSettings(copia con arena v, 'arena')` a
  todos los módulos, sin tocar `ctx.settings`) y `unforceVenue()` (en `toMenu`) vuelve al del ajuste (si se cambió en la pausa, manda el ajuste).
  La **Carrera** (`startMatch` con `opts.career`) fuerza `'beach'`; el **6v6** (`?format=6v6`: partido, demo del menú y escenas serve6/rally6/
  point6) fuerza `'hall'`, porque la sim juega en su pista 18×9.
- **Carrera de vóley playa** (`make-the-cut.career` v3; v1/v2 migran sin perder nada): `matchSetup()` → `venue: 'beach'`, `points: 21` (3r a 15),
  clubes de playa con `club.beach` (sede), circuitos Regional / Nacional / Superliga de Playa / Continental / Mundial y el Open. `quickSim` también
  a 21/15. Detalle en notes/carrera.md «Sprint playa».
- **Compañeros**: media = media del club + desvío propio (`VB.Career.MATE_OFF` −9..+5, media −2), rol complementario, `mateProfile(m)`, forma
  `m.form` −3..+3; las ofertas traen su compañero (`o.mateP`); la plantilla (`c.squad`, `genSquad`) da 2 alternativas dentro de `MATE_OFF`, a ≥ 3
  del titular y distintas entre sí; `changeMate(i)`. El club renueva al compañero si queda a `MATE_RENEW` (7) o más bajo el club.
- **Precompilado asíncrono** (main.js `prewarmPrograms`): al devolver `getUniforms` a los programas recién compilados, los materiales afectados se
  marcan con `currentProgram = undefined`, `uniformsList = null` **y `__version = -1`** (sin esto, three r149 reutilizaba el programa
  indefinido tras cambiar la calidad y el partido se pintaba vacío con «reading 'getUniforms'» en cada frame).
- `tools/perf.js` sin `EXTRA` mide el escenario por defecto (la PLAYA); el pabellón se mide con `EXTRA=map=hall`.

### Carrera de pista 6v6 y ligas reales (lote C, 11-nov-2026)
- **Dos Carreras guardadas aparte.** `VB.Career` es una fachada sobre dos motores con las mismas claves (`VB.Career.beach`, `VB.Career.hall`):
  `create({mode:'beach'|'hall', name, num, pos, country, points, seed})`, `mode()`, `setMode(m)`, `has(m)`; el resto de claves van a la activa.
  `matchDone(r, st, g)` va al motor de `g.career.mode`. La de playa no cambia (guardado, migración y API). Pista: `make-the-cut.career6` (v1,
  `mode:'hall'`); dañado → `make-the-cut.career6.bak` y la activa vuelve a la playa.
- **`matchSetup()` de pista** → `{format:'6v6', venue:'hall', ctrlRole, ctrlIdx, nums, attrs, difficulty, ref, kit, rivalKit, career}`; `kit` y
  `rivalKit` llevan `kitLibero` (color del líbero del club, que usa `Players.setKit`). main.js `startCareerMatch`
  pasa `format`, `ctrlRole` y `nums`, y el escenario sale de `m.venue`.
- **`VB.Leagues`** (js/leagues.js, se carga antes de career.js en index.html, careertest y simtest): `{provisional:false, regions:[{region,
  countries:[{country, code, tier, divisions:[{lvl, name, short, strength, clubs:[{name, short, city, gender, colors:{shirt, shirt2, libero},
  liberoEstimated, ovr}]}]}], competitions:[{name, short, kind:'intl'|'cup'|'skip', rank?, zone?, country?}]}], add(region)}`. 28 países, 37 ligas,
  390 clubes; nombres y abreviaturas únicos en todo el juego; sin nombres reales ni oficiales (están en notes/clubes/*.json y en la lista de
  revisión notes/clubes-reales.md). `gender` es un dato interno: ningún texto del juego lo enseña.
- **IA de la pista** por la media del club rival (`VB.Career.hall.DIFF_AT` / `SOFT`): < 56 Fácil, 56-61 Normal suave, 62-75 Normal, 76-87
  Difícil, ≥ 88 Experto. Es la base Normal: la dificultad de la Carrera (15-nov-2026) la mueve con `hall.rivalAI(c, k)`.
- **Dificultad de la Carrera de pista** (15-nov-2026): mismas claves que la playa en `VB.Career.hall` (`CDIFF, CDIFF_KEYS, STEPS, DIFF_MSG,
  diffOf, rivalAI, attrOf, baseStep, seasonDiff, midNota, setDifficulty`) y `GATE6`, `TOP6` (87), `top(c, k)`. `create({mode:'hall', diff})`;
  `next()` añade `ovrClub`, `ovrSim`, `cdiff`; `matchSetup()` añade `cdiff` (también en `career.cdiff`) y sube los atributos del seis y del
  banquillo rival con `attr`. Guardado `make-the-cut.career6` sin subir VER6 (`saneDiff6`: lo que falta es Normal). Detalle en notes/carrera.md.
- Regla de datos: para cambiar un club o una competición se corrige el JSON de `notes/clubes/` y se ejecuta `node tools/build-leagues.js`
  (comprueba unicidad, colores, patrocinadores conocidos y «masculino/femenino» antes de escribir). `tools/careertest.js` falla si js/leagues.js
  no está al día con los JSON.

### Vestuario: personalización del aspecto (rama personaliza, 13-nov-2026)
Todo es estético: nada entra en la sim, en `attrs`, en `badges` ni en `g.rng` (huella 2v2 idéntica); cero programas y cero llamadas de
dibujo nuevas en partido (todo va en la malla y el atlas del muñeco). Detalle en notes/players.md (muñeco) y notes/ui_main.md (resto).
- **`VB.Look`** (js/look.js, ui_main): `V, SLOTS, CATALOG [{id, name, slot, venue:'P'|'Y'|'A', rarity:0..3, unlock:[…], geo, tris, hint}],
  CLASH, STYLES, SKINS, HAIRS, PALETTE`, `item(id), name(id), stars(id), lockText(id, hall)`, `defaults(i), sane(fit, i), fix(fit, venue,
  slot) → {fit, removed}, ok(fit, venue)`, `resolve(fit, venue, tc)` → L congelado (sin `h`: la altura la pone players), `geoSig, atlasSig,
  sig`, `fromSeed(n)`, `random(seed, ownedOnly)` (semilla de la UI = `Date.now()`, nunca `g.rng`), `load(), fit(i), setFit(i, fit),
  owned(id), grant(id, src), wearable(fit, saved), unseen(), markSeen(ids), checkGlobal({gym, gymN, rec})`, `matchLooks(o)` y
  `mergeRaw(Lraw, Rraw)`. Fit: `{v:1, skin, hair (hex o id de tinte), style, hall:{ranura:id}, beach:{ranura:id}, colors:{acc, acc2,
  sock, shoe, glass}}`.
- **`VB.Look.matchLooks(o)`** → `[fit0|null, fit1|null]`, con `o = {career, hall, look, mate, watch}`: Partido rápido 2v2, Entrenamiento y
  demo `{}` → `[fits[0], fits[1]]`; 6v6 rápido `{}` (players solo viste a tu atleta, el de `ctrlBase`); 6v6 espectador `{watch:true}` →
  `[null, null]`; Carrera de playa → `[o.look || fits[0], fromSeed(hash del compañero)]`; Carrera de pista → `[o.look, null]` (`null` en
  guardados antiguos: la cara de siempre).
- **main.js**: guarda `curLooks` (= `matchLooks` del partido en curso) en `setGame(g, kit, lookOpts)` y lo pasa a
  `Players.setKit(Object.assign({}, kit || settings, {looks: curLooks}))`; también en Ajustes › Equipación. En la Carrera,
  `lookOpts = {career:true, hall, look: VB.CareerLife.lookNow(), mate: m.career.mate}`. `ctx.actions.showroom(on, L, o)`: con `on` llama a
  `VB.Doll.preview.start(ctx, L, o)` (o a `set` si ya estaba encendida), a `Players.showroom(true)` y para la sim de la demo; sin `on`,
  `stop()` y `Players.showroom(false)`; `ctx.noteHitch()` al empezar, al acabar y cuando `set` devuelve `'geo'`. Solo en el estado
  `'menu'` (setState la apaga fuera de él). En el bucle, `VB.Doll.preview.update(realDt)` va DESPUÉS de `CameraRig.update` (coloca
  `ctx.camera`). `o.px` por defecto: 1 en táctil, 2 en escritorio con calidad alta (como los atletas).
- **players** (js/players.js): `setKit(st, g)` con `st.looks = [fit|null, fit|null]` (aplica), `null` (borra) o `undefined` (conserva lo
  que había); la firma de los looks entra en la de `setKit` (pasa por `flushCache`). `kit(team)`, `kitFrom(st)` (tc desde un objeto de
  ajustes), `showroom(on)`, `lookOf6Id()`. Tu look solo lo lleva quien tiene `meSlot(p) >= 0` (equipo 0: idx 0/1 sin rol; con rol, el
  `ctrlBase` del 6v6 humano; nunca el líbero que entra por ti ni nadie en espectador); al cambiar `ctrlBase`, `swapMe` rehace solo los 2 rigs.
- **doll** (js/doll.js): `VB.Doll.material(tc, L, num, beach, px)` y `geometry(r, lod)` con `r.look` = L; lo que falte en L vale lo de hoy.
  `VB.Doll.preview = {start(ctx, L, o), set(L, o) → 'atlas'|'geo'|'', pose(name), face(expr), spin(dRad), yaw(rad), frame(name),
  place(cx, half) (centro del muñeco en fracción del ancho y, opcional, medio hueco libre; ui.js lo pone en el hueco libre), update(dt), stop(), active(), info()}`, `VB.Doll.HIDE_HAIR`, `VB.Doll.lookSelfTest()` (navegador).
- **ui** (js/ui.js, index.html): página `#mpLook` (`menuGo('look', o)`; `VB.UI.openLook(o)` con `{who, hall, tc, back}` o, para
  `?debug=look`, `{tab, venue, item, pick}`). Guarda con `VB.Look.setFit` o `VB.CareerLife.setLook` y llama a `ctx.actions.looksChanged()`.
- **Carrera** (career-life.js): `initLook(c), lookCheck(c, quiet), lookShop(c), buyLook(id) → 'ok'|'money'|'owned'|'', setLook(fit),
  lookNow(), achName(id, hall)`. La tienda del Vestuario no toca `GEAR`, `gearBonus`, `attrs`, `l.spent` ni el logro `gear`.
- **account.js**: `LOOK_SYNC = true` (15-nov-2026): `DOCS['make-the-cut.look'] = 'look'` y `merge()` une con `mergeLook` (own y seen con
  `VB.Look.mergeRaw`; fits del lado más reciente por la hora de meta; sin look.js gana entero el más reciente). Ya apunta la hora de cada
  escritura de `make-the-cut.look` aunque no suba. `VB.Account._mergeLook` y `_lookSync` (pruebas).
- **Depuración**: `?debug=look&tab=pelo|cabeza|cara|cuerpo|brazos|piernas|colores&venue=hall|beach&item=<id>&pick=1|2|career` (main.js
  abre el menú y llama a `VB.UI.openLook({tab, venue, item, pick})`; `pick` llega como 1, 2 o `'career'`, `venue` también acepta
  pista/playa); `&looktest=1` para `node tools/looktest.js --gl`.
### Sesiones de entrenamiento de la Carrera (13-nov-2026; playa y pista)
- **API (VB.Career, en los dos motores; la fachada va a la activa):** `trainInfo(c?)` → `{max:3, used, left, can, why:''|'none'|'done'|'fatiga',
  fat, fatMax:80, nextFat, fatK, imp, last, drills:[{id, name, short, help, attr, attrName, group, medals, v, prog}], need:100}`;
  `trainSession(id, 'quick'|'play', total?)` → `{ok, id, how, total, medal, q, gain, attr, prog, need, up, v, fat0, fat, imp0, imp, coach0, coach,
  n, max, s, wk}` (pista: `stat0, stat, sel, gap` del seis tras la sesión) o `{ok:false, why}`; `drillSetup(id)` → `{id, mode, n, max, attrs:
  [[tú, compañero], null], badges, kit, attrName}` o null; `drillDone(mode, id, total)` (fachada: a la Carrera del ejercicio). Constantes
  `TRAIN_SESS, SESS_NEED, SESS_MAX, SESS_EFF, SESS_FAT, SESS_FAT_MAX, SESS_QUICK, SESS_IMP_A, SESS_IMP_DECAY, SESS_COACH, SESS_DRILL, SESS_BY`;
  pista: `hall.meEdge(c, season?)`, `ME_EDGE` (12), `ME_EDGE_STEP` (2), `ME_EDGE_MIN` (4), `SEL_IMP` (4); `lineup(c)` añade `imp` y `edge`.
- **main.js:** `ctx.actions.startCareerDrill(id, auto)` (career-ui «Jugar») → `startMatch({drill, careerDrill: drillSetup})`: el ejercicio con tu
  jugador de Carrera y la equipación del club, `g.careerDrill = {id, mode, n, max, attrName, done, res}`; en `drillEnd`, `careerDrillDone(g)` apunta
  la sesión una vez; `toMenu()` vuelve al hub (`CareerUI.open('hub', {train:true, res})`). Abandonar o reiniciar a medias no gasta la sesión.
- **ui.js:** con `g.careerDrill` la hoja final no llama a `VB.Gym.record` (ni `make-the-cut.gym` ni XP del escuadrón), enseña progreso, fatiga e
  impresión, oculta «Repetir» y «Siguiente» y «Entrenamiento» pasa a «Volver a la Carrera» (también en la pausa).
- **Guardado:** `c.ts = {n, wk, imp, cf, tot, p:{serve, recv, set, spike, block}, last}` en `make-the-cut.career` y `make-the-cut.career6` (sin subir VER ni
  VER6; un guardado sin él o dañado se sanea al cargar con `sessSane`).
- **Sprint 2-4 (fusión 15-nov-2026):** `c.ts.md = [sin, bronce, plata, oro]` (sesiones por medalla, `sessSane` lo crea; logros `ses10` y
  `sesg5` de career-life.js) y gancho de vida `life(c, 'sess', res)` en la PRIMERA sesión de la carrera (`c.ts.tot === 1`): career-world.js
  dispara la escena `ses1` de Faro («El primer entreno»). Sustituye al módulo aparte del sprint (career-train.js), que se quitó.

**Online, 1.5.x (net, 16-nov-2026; detalle en notes/net.md «Lobby rediseñado…», «Fase 5», «Robustez y privacidad» y «Revisión final»).**
- `js/netconfig.js` (nuevo; `index.html` lo carga antes de `js/netrtc.js`) → `VB.NET_ICE = null` por defecto. Con servidores TURN
  (`{turn:[{urls, username, credential}], relayOnly}`; credenciales temporales servidas desde fuera, nunca fijas en el repositorio) `js/netrtc.js` negocia en
  `iceTransportPolicy: 'relay'`. `VB.NetRtc.relayOn()` (¿se usará TURN en la próxima conexión?), `VB.NetRtc._pcConfig()` (pruebas)
  y `_relayReset()`; si una conexión por TURN no abre, la siguiente va en directo.
  **TURN de respaldo (1.22.0, informe 4.1; notes/turn.md, Worker en `turn-worker/`):** `VB.NET_TURN_URL` (netconfig, `''` = apagado,
  sin peticiones). `VB.NetRtc.turnPrep(auth) → Promise<bool>` (nunca rechaza; como mucho `VB.NetRtc.TURN_WAIT_MS` = 2000 ms): con URL, POST
  con `Authorization: Bearer <ID token>` (`auth() → Promise<token>`) y, si llega, `VB.NET_ICE = {turn, relayOnly:false, exp}` (policy 'all':
  TURN + STUN, lo directo primero); caché hasta 10 min antes de `exp`, sin reintentar en 60 s tras un fallo. `VB.NetRtc.turnUrl()` (URL
  válida o `''`: https, o http solo a localhost), `_turnParse`, `_turnReset` (pruebas). `VB.NET_ICE.exp` (opcional, ms): caducadas = sin TURN.
  `Link.offer()/answer()` de un enlace cerrado rechazan sin abrir conexión. netlobby.js llama a `turnPrep` antes de cada offer/answer
  (también al renegociar) y al abrir/entrar en la sala; nunca con `?netemu`, `?olmock` ni `?netice=none`; `?netturn=URL` (solo file:// o
  localhost) la pone a mano. Worker: `POST /ice` → `{iceServers:[{urls, username, credential}], ttl, exp}` (solo TURN), 401/403/429/502.
  Prueba: `node tools/turntest.js`.
- `js/net.js`: `session.result.unverified = true` cuando al final ninguna huella cuadró o hay una distinta sin reparar.
- `js/netrec.js`: `outcome` → `{kind:'unverified'}` («no válido», no suma ni a ganados ni a perdidos); `VB.NetRec.resume()` hereda
  la marca de partido de la página anterior (vuelta tras recargar). `end()` devuelve `{rec, entry, cap, outcome}`.
- `js/netlobby.js`: vuelta del INVITADO tras recargar (`sessionStorage` `make-the-cut.online.back`, < 50 s, misma cuenta, sala en
  'full'/'play' con ese invitado; sin direcciones de red); si se apunta la vuelta, `pagehide` no suelta el hueco. Lobby rediseñado
  (barra de acciones + cartelera) y teclado en pantalla con mando.
- `js/main.js`: `view.netCr.col` (colores de camiseta de los dos lados para el marcador colgado de `js/arena.js`, que pone «TÚ» y el
  nombre del rival) y `netMastery` (maestría de la hoja online, solo de los eventos confirmados de tu jugador). `ctx.net.recRes` =
  lo que devolvió `NetRec.end`.
- `js/ui.js` (toques): pista «↑↓←→ elegir» en la página Online y aviso «No válido…» en el resumen de la hoja final online.

- Auditoría (17-nov-2026), `js/net.js`: `Session({expect: {even, bestOf, points, venue}})` (invitado: si el saludo trae otras opciones →
  `result.why = 'mismatch'`); `resync` con `id`, repetido cada 1,5 s hasta el `rsok` del otro; `stats.rsIn` / `rsT` (resync aplicado y su
  tic); `CONNECT_CAP_MS` = 60 s de tope en 'connecting'. `js/netroom.js`: `list()` por latido (`orderBy seen`), `byCode` rechaza con
  `.code 'dup'` si hay más de una sala viva con ese código.

**Online, fase 6 (net, 17-nov-2026; notes/net.md «Fase 6»): vuelta del ANFITRIÓN tras recargar.**
- `js/net.js`: `new Session({slot: 0, opts: null})` = anfitrión que vuelve (`session.adopt`): saluda con `{k:'hello', back:1}`, toma
  las opciones del invitado, mide el reloj y, tras su `ready`, ADOPTA la partida confirmada que le manda el invitado (`resync` del
  invitado: la autoridad de la instantánea pasa al invitado solo en este caso). Plazo `ADOPT_MS` = 40 s sin noticias → `noShow`.
  Invitado ya juzgado (`goneFlag`, más de 60 s) → contesta `bye 'gone'`. `session.back` (lo pone el lobby en las dos vueltas;
  se borra al empezar o al aplicar el resync) y `session.hostBack` (invitado: el anfitrión ha vuelto). El mensaje `resync` lleva
  además `se` (época de «seguir contra la IA» de quien lo manda). Invitado que siguió contra la IA y ve volver al anfitrión a
  tiempo: vuelve a contar (`valid`), salvo `invalid` de reparaciones.
- `js/netroom.js`: `rooms.resume()` → `Promise<sala|null>`: la página nueva del anfitrión retoma SU sala (latido y señalización).
- `js/netlobby.js`: `pagehide` del anfitrión en partido (`playing`/`waiting`, con invitado) NO borra la sala y apunta la vuelta
  (`make-the-cut.online.back` con `role:'host'`, `guest`); al volver en < 50 s: `rooms.resume`, latido, sesión adoptante y `relink()`
  (oferta gen+1 al mismo invitado). Fuera de plazo: borra su sala. `ctx.net.base` se rellena con las opciones adoptadas (revancha).
- `js/main.js` (una línea del HUD): «Volviendo al partido…» mientras `session.back` y la sesión se conecta.
- `firebase/firestore.rules`: sin cambios.

**Online, fase 6 (net, 17-nov-2026; notes/net.md «Fase 6 — lobby terminado»): «Crear sala», vertical y ayuda.** Solo `js/netlobby.js`.
- `VB.NetLobby` no cambia de API. `make-the-cut.netroom` (última configuración de sala, por aparato) guarda además `pts` (11|15|21|25;
  por defecto 21) y la sala se abre con ese `pts` en Pabellón (en la playa, siempre 21). Las reglas ya lo admitían: sin cambios.
- Clases nuevas del lobby (CSS en la cadena del propio fichero): `.ol-mk` (rótulo de «Crear sala»), `.mk-prev` + `.ol-fx.fx-prev`
  (vista previa, no enfocable), `.ol-sel` (selector compacto con `data-ol`; ←→ por `NetLobby.side`), `dl.hp-box` («Cómo funciona»).
- (arreglos de la revisión) Sin cambios de API. `?net=bc` sin `&map=`: el anfitrión manda ya un `mapId` concreto (de
  `VB.Venues.list(venue)` con la semilla). La lista `d.pl` que ui.js pasa a `VB.Recap.endModel` va con tu equipo primero (orden estable),
  así un empate a puntos da el MVP a tu equipo también en el invitado.

**Informe de red (net, 17-nov-2026; detalle en notes/net.md «Informe de red»).** Fichero nuevo de `net`: `js/netlog.js` → `VB.NetLog`
(`begin(net)`, `frame(net, r)`, `end(net, why)`), cargado tras `js/netlobby.js`. main.js lo llama en `netSession` (cierra el anterior),
`netFrame` (tras `advance`) y `netStop`. Solo lee la sesión y el enlace; guarda UNA vez al acabar en Firestore `netlogs/{uid}_{id}`
(reglas: crear/actualizar el propio, leer solo la cuenta de Ferran por el SHA-256 del correo). Visor `pages/netlogs.html`
(→ `netlogs.html` en Pages). Ganchos de solo lectura: `Session.rttLast/rttSeq` y `stats.depth` (js/net.js), `RtcLink.info()` con
`rtype/proto/relayProto` (js/netrtc.js, nunca direcciones). Prueba: `node tools/netlogtest.js`; `NDLOG=1 node tools/netdrive.js 45 80
"quality=low&netlog=1"` enseña el informe de una partida de prueba.

### Sistema de diseño SPLAT (17-nov-2026, ui_main)
Todo menú o pantalla se diseña con el sistema SPLAT («materiales del vóley + toque Splatoon»; pedido de Ferran: «Diseña todos así»):
tokens y componentes en el bloque «SPLAT: SISTEMA DE DISEÑO» de index.html, dibujo en `js/splat.js` (`VB.Splat.decorate / watch / sync`) y
guía con ejemplos y recetas de capturas en **notes/splat.md**. Clases `.sp-btn` `.sp-patch` `.sp-stamp` `.sp-ticket` `.sp-tab`/`.sp-tabs`
`.sp-seg` `.sp-select` `.sp-slider` `.sp-toggle` `.sp-chip` `.sp-panel` `.sp-h` `.sp-k` `.sp-back` `.sp-hints` `.sp-page` (con `data-sp-full`
y `data-sp-row`). Cada pantalla, su propio bloque «SPLAT · <PANTALLA>» al final del `<style>`. La portada sale con el sistema por defecto
(`?menu=old` = la de antes); Jugar y Partido rápido también.

**Online V2 «Fluida» (net, 17-nov-2026; notes/net.md «Online V2» y notes/online-v2-spec.md).** Fichero nuevo de `net`: `js/netfluid.js`
→ `VB.NetFluid.{Session, PROTO 'F1', codec, C}`, cargado justo después de `js/net.js`; misma fachada que `VB.Net.Session` (main.js elige
con `net.model`, que llega de la sala por `startOnline({model})`). En sim.js, bloque FLUIDA: `stepFluid` y `VB.Sim.flInit, flTake,
flFly, flOwnerCheck, flBundle, flApplyTc, flApplyPt, flServe, flSkip, flPose, flDigest, flMatch, flCatchUp` (estado solo en `g.fl`,
creado por `flInit`; toda línea nueva dentro de funciones viejas va tras `if (g.fl`; `tools/fluidsimtest.js` lo comprueba con SIM_BASE).
netview.js: `fl: 'as'`. Salas: campo opcional `net` ('fluida') y versión `PROTO|VERSION|L2`.

**Ambiente de Carrera (rama carrera-ambiente, 18-nov-2026; notes/ambiente.md, §9 = estado final).** Solo partidos JUGADOS de Carrera
(`g.career && !g.demo && !g.autopilot && !g.career._debug`) con Ajustes · Juego · «Ambiente de Carrera» (`ctx.settings.ambient`
'full' | 'calm' | 'off'); con 'off' la Carrera queda como antes (sin `cs.amb`/`cs.atHome`, sin mensajes de la semana, sin `c.world.riv`).
Ficheros nuevos: `js/arbitro.js` (`VB.Arbitro`, dueño sim) y `js/ambiente.js` (`VB.Ambiente`, director puro, dueño ui_main/carrera),
cargados justo después de `js/consignas.js`; `js/ambiente-ui.js` (`VB.AmbienteUI`, bocadillos y subtítulos, dueño ui_main) justo después
de `js/ui.js`. La sim solo se entera por 3 puertas detrás de `createGame({amb:true})` (main.js, solo Carrera): `Sim.holdFor(g, s, lock)`,
`Sim.canPenalty(g, team)`, `Sim.penalty(g, team, {card, pid})` (team = equipo SANCIONADO; emite `whistle{reason:'penalty'}` y
`point{reason:'penalty', penalty:true}`); ninguna toca `g.rng` (huella 2v2 intacta; bloque «Castigo» en simtest). El director emite
eventos `amb:*` (start, hush, whistles, chant, wave, boo, roar, led, say, protest, refTalk, card, taunt, choice, choiceEnd, handshake)
que main.js añade al array del frame DESPUÉS del grabador de repeticiones; los leen arena, audio, players, ui y AmbienteUI (todo con
guarda). Quien consume `point` mira `e.penalty` (`how:'penalty'`): badges, rating y replay lo ignoran; la hoja de ui.js lo cuenta como error del
rival (los puntos cuadran con el marcador) y matchstats/acta como sanción.
`VB.Ambiente.crowdOf(g)` → estado de la grada (null fuera de la Carrera o con 'off'). Pruebas: `tools/ambientetest.js`,
`tools/arbitrotest.js` (solo node); escena `?debug=amb&k=lines|choice|yellow|red|derby|boo|chant` y `?debug=intro&kind=long&career=1&derby=1`.

**Sprint «único» en la Carrera (21-nov-2026, rama pendientes; notes/carrera.md, notes/ambiente.md, notes/pendientes-ferran.md).**
- **Rencor y cariño de los clubes** (`c.life.bond`, js/career-life.js; opcional, se crea en `ensure`, sin subir VER/VER6):
  `VB.CareerLife.bondOf(c, id)` → `{v, t −2..2, why, last, txt, s}` | null; `bondOffer(c, id)` → `{t, adj, k, roleCut, why}` | null;
  `bondLine(c, o)` (texto de la ficha de la oferta, SOLO con lo guardado en la oferta: `o.bond`, `o.bondK`, `o.bondRole`, `o.bondWhy`).
  career.js `bondMark` marca las ofertas (`bond`, `bondK`, `bondRole`, `bondWhy`); al negociar con éxito `bondRole` vuelve a 0 (el
  descuento de sueldo se queda). `ambCtx` devuelve `bond` y sube el calor con rencor en su pista. Aviso del próximo partido (`bondWeek`):
  en la final (campo neutral, `ambCtx` home −1) dice «Final contra …». Prueba `node tools/bondtest.js` (< 1 s).
- **Árbitros con nombre** (js/career-world.js, `c.world.arb`): gancho `life(c, 'setup', out, n)` — el 4º argumento es el partido que ya
  calculó `matchSetup`/`matchSetup6` (en pista, `next6` rehace la convocatoria en c y no se vuelve a llamar); `onSetup(c, out, n)` pone
  `out.career.arb` y, solo en la Carrera, lince ×0,6 / nervioso en derbi ×1,3 sobre `out.ref` p1-p3. `VB.Arbitro.unbrake(st, D)`: la
  ficha «Frenar» que no llega a abrirse (ambiente.js) devuelve la oportunidad (`offers`, `lastOffer`; sin azar). El contador de fichas
  ofrecidas de arbitro.js es `st.brakeOffers` (`st.brakes` de ambiente.js = frenadas de verdad, el de `sum.brk`).
- **«Te tienen estudiado»** (scouting): `Sim.createGame({scout: {me, mk, riv, rk, ad}})` → `g.scout` SOLO con la opción (main.js, Carrera
  jugada; nunca demo, online ni Entrenamiento; sin ella la clave no existe y la huella 2v2 no cambia). me/riv = 'diag' | 'line' | '';
  mk/rk 0..1; ad = el rival cambia el plan en el partido (`SC_ADAPT` puntos de remate por el carril abierto → lo cierra con fuerza ≥
  `SC_ADAPT_MK`). Evento `{type: 'study', team: 1, lane, n}` (ui.js aviso «Cambian el plan…»; career.js consignas `avoid`; replay.js no lo
  pasa: no está en PASS). `scEv`/`scUndo` (challenge) y `Sim.laneOf(y, ty, cs)`; `copyGame` copia `g.scout` a fondo (resim idéntica,
  studytest §7). `VB.AI.studyShift(g, t)` / `studyLean` / `studyLean6` (bloqueo y defensa; no gastan `g.rng`). `VB.Career.studyNext(c)`
  (informe del hub, sobre una copia), `studyMe`, `rivalNums2`, `STUDY`. `VB.Consignas.create({avoid})`; `snap`/`restore` guardan `avoid`
  (un challenge que anula el punto del cambio de plan devuelve también la consigna). Guardado: `c.study` (opcional). Prueba
  `node tools/studytest.js` (completa > 10 min; `STUDYTEST_N=k` más corta, pero §5 necesita la muestra entera).

### Extensiones de la Carrera (20-nov-2026, rama carrera-ea2k; integrador de ficheros comunes)
Registro abierto para los subsistemas de la Carrera que viven en su propio fichero: `js/career-natl.js` (selección; owner `seleccion`),
`js/career-injury.js` (lesiones; `lesiones`), `js/contest.js` + `js/career-allstar.js` (Partido de las Estrellas y concursos;
`estrellas`), `js/career-loan.js` (cesiones y traspaso; `cesiones`), `js/career-race.js` (carrera por los premios; `premios`),
`js/career-dev.js` (cambio de puesto y plan; `puesto`), `js/career-prologue.js` (prólogo juvenil; `prologo`) y `js/career-capt.js` (capitanía de la
pista, 1-dic-2026: requisitos, votación del vestuario, capitán en el acta con la raya bajo el número del pecho (Players.setKit st.capt), logros 'capt'/'capt3' y hito de perfil 'capitania'; `carrera`), con sus pruebas
`tools/natltest.js`, `injurytest.js`, `allstartest.js`, `loantest.js`, `racetest.js`, `devtest.js`, `prologuetest.js` y `capttest.js`. index.html
los carga entre `career-story-season.js` y `career-story-ui.js`, en este orden: injury, natl, contest, allstar, loan, race, dev,
prologue y capt. Sin entradas en los registros, la Carrera es idéntica (careertest con y sin `NOWORLD`, fingerprint6 en los 3 modos).
Cada fichero:
- no tiene DOM al cargar (se carga en node con vm);
- guarda su estado en su subobjeto de `c`, con `ensure(c)` idempotente y sin tiradas (sin subir VER/VER6);
- tira el azar solo por hash de la semilla (`K(c)._rng(K(c)._hash(c.seed, '<tag>', …))`), nunca con `Math.random` ni `g.rng`;
- usa como motor `K(c) = VB.Career.ext.engine(c)` (= `c.mode === 'hall' ? VB.Career.hall : VB.Career.beach`).

**1. Núcleo: `VB.CareerExt`.** Es un array; cada fichero hace `(VB.CareerExt = VB.CareerExt || []).push(X)`. `X = {id, …}` y todo
lo demás es opcional.

`hook(c, kind, a, b)` recibe los eventos de `life()` de career.js. Orden: CareerLife, CareerWorld, extensiones (en orden de
registro) y CareerStory. Valores de `kind`:
- `'create'`: al crear, antes de guardar. `a` = opciones de `create/create6` (p. ej. `a.prologue`).
- `'join'`: al fichar (`joinClub`/`joinClub6`, también en verano). `a` = la oferta.
- `'setup'`: al preparar el partido. `a` = opciones de `matchSetup`/`matchSetup6`, que se pueden cambiar (atributos, `career`, `serveSig`…).
- `'match'`: tras cada jornada tuya, antes de `c.last = sum` y de guardar. Es el evento «semana». `a` = `sum` del partido (jugado,
  simulado, banquillo, fuera o de baja: `sum.out` = id de la baja); `b` = fixture.
- `'sess'`: solo con la PRIMERA sesión jugada de la carrera. `a` = el resultado.
- `'season'`: al cerrar la temporada, con `c.review` hecho y `c.phase = 'off'`. `'newSeason'`: al empezar la siguiente.

Métodos con nombre. career.js los llama con `extCall`, cada uno con try/catch:
- `blocked(c, f)` → `null` o `{id, why, head?, tail?, act?, actT?}`: baja de la jornada. Tiene que ser pura (se llama a menudo y `f`
  puede ser null). Efectos:
  - `next/next6` devuelven `n.bench = true` y `n.out = {…}`, y la jornada va por `benchNext/benchNext6`, sin promesa incumplida ni
    mensaje del entrenador. En la pista, `lineup6` te deja fuera con `why 'x'`.
  - Sesiones: `trainInfo().why = 'baja'` (solo descansar), plan `['rest'×3]`, enfoque recomendado 'rest'. `trainWeek` cuenta como descanso.
- `sessClose(c, rests, n, bye)`: al cerrar la jornada, antes de vaciar el contador de sesiones.
- Entreno:
  - `trainProg(c, prog)` cambia en el sitio `prog`, el progreso del entreno semanal.
  - `trainPick(c, grupo, ks)` → orden de mejora (del mismo largo) o null.
  - `sessMul(c, id, D)` → multiplicador de la sesión (0 < m < 3).
- Ofertas:
  - `offerBonus(c)` → suma al interés de las ofertas (`offerScore`).
  - `midOffers(c)` → `true` cierra la ventana de mitad de temporada.
  - `holdOffers(c)` → `true` retrasa las ofertas de fin de temporada. La extensión las suelta después con `K(c)._endOffers(c)`
    (ofertas, renovación y mensaje, leyendo `c.review`).
  - `postSeason(c)`: se llama tras `life('season')`.
- Partido suelto:
  - `setup(arg, auto)` → opciones como las de `matchSetup`: attrs, badges, points, sets, difficulty, rookie, ref, venue, venueMap o
    fixture, format '6v6', ctrlRole, ctrlIdx, meSlot, meBench, names, kit, rivalKit, scrim, nums, bench, coach, serveSig y `career`
    (con `noAmb`, `noZone` y `pause: {restart, quit, warn}`). Tiene que poder llamarse otra vez: Reiniciar lo repite.
  - `done(res, g)` cierra el partido; `res = {sets, setScores, win}` y `g.autopilot` = «Mirar». Lo que devuelve decide la hoja final:
    - con `html` (ya escapado), `title`, `kicker` (texto o lista) y `back` → hoja propia (`#endExt` dentro de `#endSum`);
    - sin `html` → el Resumen de la jornada de siempre (`VB.UI.endCareer`, p. ej. `{nota, xp, …}`).
  - `sheet(g, s, {en, title, kicker, box})`, opcional, retoca esa hoja.
  - `quit(cs, why, g)`: al abandonar (`why 'quit'`).
  - Las estadísticas del partido están en `K._M()`: ingest corre igual que siempre.
- Ejercicio (concursos):
  - `drillSetup(arg)` → como `VB.Career.drillSetup`, más `{id: ejercicio de VB.DRILL, label, n, max, pause}`.
  - `drillDone(arg, total, reps, g)` → `{kick: [textos], meds: HTML, html: HTML, again: {label, arg}|null, next: {label, arg}|null,
    say}`. Lo pinta la hoja `gymEndShow` de ui.js.
  - `drillQuit(arg, why, g)`: `why 'restart'` (devolver `false` = no se puede repetir) o `'quit'`.
- Legado y vitrina:
  - `legacyOf(c, t)` → puntos del trofeo `t`, o null si no es suyo. `legacyExtra(c)` → puntos extra.
  - `retireRec(c, rec)` completa la ficha del Salón de la Fama. career-life ya pone `rec.caps` (desde `c.natl.car.caps`), y
    `titles` cuenta también `kind 'sel'`.
  - `caseSlots(c)` → huecos `[{id, group, kind, name, need}]`; el grupo 'Selección' va antes de 'Premios'.
  - `caseAwards(c)` → premios `[{id, name, only?, need?}]`.
- Pruebas y capturas:
  - `_demo(c, tipo)` deja la pantalla lista y guarda (filas de mobaudit).
  - `_endDemo(tipo)` → hoja de muestra (`?debug=over&cr=1&ext=<id>&k=<tipo>`).
  - `_drillDemo(tipo)` → `{res, n, max, label, kit}` (`?debug=drill_end&career=1&ext=<id>&k=<tipo>`).

Ayudas en la fachada:
- `VB.Career.ext = {list, call(name, args), any, sum, blocked(c, f), get(id), engine(c)}`, más `setSig(c|null, serve, gest)` y `sigOf(c, venue)`.
- Exports nuevos de la playa: `_joinClub, _newSeason, _salaryOf, _endOffers, _startOffers, _startOffer, _extBlocked, _sigOf, _isHall`.
- Exports nuevos de la pista: `_joinClub, _newSeason, _endOffers, _startOffers, _startOffer, _setPos(c, k, quiet)` (cambio de puesto
  sin guardar), `_myClub, _club, _lg, _labelOf`.
- `c.review.club` = id de tu club al cerrar la temporada.

Prólogo:
- `create/create6({prologue: true})` con `VB.CareerPrologue.start(c, o)` no genera ofertas, ni el mensaje del agente, ni aplica `autoClub`.
- `sane/sane6` no rehacen las ofertas mientras `VB.CareerPrologue.active(c)` sea true. En la playa, las ofertas de inicio admiten nivel ≤ 2.
- En `trialResolve`, `o.up` (0, 1 o 2) cambia el texto «una categoría por encima».

**2. Interfaz: `VB.CareerUIExt`.** Es un array; cada fichero hace `(VB.CareerUIExt = VB.CareerUIExt || []).push(U)`. Todo es
opcional y va con try/catch.

Sub-pestañas y acciones:
- `id` y `prefix` (sus `data-act` empiezan por él).
- `subs: [{tab, id, label, labelPh?, has?(c)}]`: sub-pestañas nuevas, también en la tira del móvil.
- `page(c, subId, HLP)` → HTML de su sub-pestaña.

Huecos, cada uno `(c, HLP) → HTML`. También se aceptan dentro de `U.ui`.
- `matchTop`: encima de Faro.
- `match`: justo bajo Faro y antes del ticket. Sale también en `phase 'off'`: el propio hueco decide si pinta.
- `seasonEnd`: tras la tarjeta del fin de temporada.
- `state`: Jugador › Estado, encima de todo.
- `opts`: Palmarés › Opciones.
- `honors`: Palmarés, tras los totales (también en Vida › Vitrina del móvil).
- `offers`: antes de Club › Ofertas.
- `last`: dentro de la tarjeta del último partido.
- `offerLine(c, o, HLP)`: en cada oferta.
- `replace.transfer(c, HLP)` sustituye la tarjeta «Traspaso». `hide: ['setpos']` quita el selector de puesto de Opciones.

Avisos, rótulos y CSS:
- `dot(c, where)` → punto de aviso. `where` = un apartado ('match', 'club'…) o una sub-pestaña.
- `msgK: {k: 'Rótulo'}`: remitentes de la bandeja. Ya están `natl` (Selección), `med` (Médico), `loan` (Cesión), `allstar` (Estrellas) y `race` (Premios).
- `trophyLabel(t)`: rótulo del trofeo. Ya están `sel` (Selección), `selm` (Medalla) y `selp` (Premio).
- `css()` → CSS que se inyecta una vez (`#cr-ext-css`).
- Ojo con los prefijos de las clases CSS: los `data-act` llevan el prefijo de la extensión, pero una clase no puede empezar por un
  prefijo que ya use index.html. Por ejemplo, `.rc-tr`, `.rc-nm` o `.rc-b` son del resumen del partido, así que la carrera por los
  premios usa `data-act="rc-…"` y clases `cpr-…`.
- `replace.transfer`: si su HTML empieza por `<div class="card x-top`, la tarjeta va ANTES de la de Contrato (cesiones: «Cedido» a la
  vista en el móvil). Con `c.contract.loan === 1`, la tarjeta de Contrato dice «Cesión: hasta final de temporada» y no habla de renovar.
- `act` puede devolver además `setter: true` (con `render`): has pasado a colocador y sale el aviso de la diana (`setterNoteSoon`).
- Jugador › Estado sale siempre en la tira del móvil si alguna extensión pinta el hueco `state`.
- Hueco `match` en PC (sin `html.ph`): va DESPUÉS del ticket y de «Jugar partido» (a 1280×720 lo empujaba bajo el pliegue). En el móvil,
  antes del ticket, como siempre.

`act(act, btn, {form, view})` devuelve una de estas cosas:
- `null`: nada. `false`: sonido «atrás».
- `{render, focus?, snd?}` o `{tab, s?, focus?}`.
- `{play: {id, arg, auto}}`: cierra el hub y llama a `VB.ctx.actions.startCareerExt(id, arg, auto)`.
- `{drill: {id, arg, auto}}`: lo mismo con `startCareerExtDrill`.
- `{view: 'create'}`.

Tomar el hub entero (prólogo):
- `takeover(c)` → true.
- `render(c, HLP, {tab, ph})` → `{head, tabs: [[id, texto, punto?]], tab, body, view}`. En el móvil, `.card.x-go>.acts` va a la
  barra de abajo; el foco va a `.x-go .pri`.
- `hero(c)` → `{title, chip, line, aria}` para la portada.
- Pantalla de crear: `createRow(form, hall, HLP)`, `createLabel(form)` y `createOpts(form)` (se mezcla en `C().create({…})`).

**3. main.js y ui.js.**
- `ctx.actions.startCareerExt(id, arg, auto)` y `ctx.actions.startCareerExtDrill(id, arg, auto)`. Dejan `g.career.ext/extArg` y
  `g.careerExtDrill = {ext, arg, id, mode, n, max, label, pause, done, res}` (`pause` = el de `drillSetup`, que lee la pausa).
- `careerEvents` llama a `X.done` en vez de `matchDone`.
- `toMenu` llama a `X.quit`/`X.drillQuit` si se deja a medias y vuelve al hub (`CareerUI.open('hub', {fresh, extRes})`). Reiniciar repite el setup.
- `cs.noAmb` = sin ambiente; `cs.noZone` = sin zona.
- ui.js: rótulos de la pausa con `pause` y hoja de ejercicio genérica.

**Zona y saque de firma:**
- Ajustes nuevos: `zone` ('career' | 'all' | 'off'), `serveSig` y `serveGest`.
- `createGame({zone, serveSig})`:
  - Carrera: `zone = {cpu: true}` salvo con 'off', y `serveSig = m.serveSig`, que pone `matchSetup/trialSetup` con `sigOf(c)`.
  - Partido rápido: zona solo con 'all', y el saque de `Sim.sigSane({id, gest}, venue)`.
- Escenas: `&zone=1|2` y `&sig=<id>&gest=<g>` (llaman a `Sim.znDebug(g, t)`).
- `c.sig = {serve, gest}`; sin él, el saque clásico.
- career-ui: tarjeta «Saque de firma» en Jugador › Insignias si existe `VB.SERVE_SIG`.
- API de la zona (js/sim.js; sin `g.zn` devuelven 0 / false / null y no hacen nada): `VB.Sim.znOn(g, t)`, `znMeter`, `znEnergy`, `znWho`,
  `znDebug(g, t)` (zona llena, para escenas y capturas) y la tabla `VB.ZONE` (= `VB.Sim.ZN`). `createGame({zone: {cpu?, th?}})`; nunca
  en la demo, el online ni el Entrenamiento. El medidor no gasta `g.rng`: lee los eventos, los puntos y el tiempo.
- Saque de firma: `VB.Sim.sigSane(o, venue)` → `{id, gest, sun, roof}` o undefined (clásico) y `sigLabels(g)`; `VB.SERVE_SIG = {ids,
  byId: {id: {name, short, desc, need, key: 'hit'|'jump'|'both', venue?, pro, con}}, gest: {ids, labels}, roofTxt}`. El estilo
  'potente' se llama «Bomba» («Cañón» ya era una insignia). `sun` (0-1, Globo): en Partido rápido, 0,4 con la luz de playa 'tarde'
  y 1 si no; en la Carrera, 1.
- Eventos (§4.3): `'zone'` `{team, player, on, why: fill|time|error|streak|sub|timeout|set|bench|end|undo, n}`; `hit.sig` en el saque
  de firma. Estadísticas: `g.stats.zn = {n: [t0, t1], t: [s0, s1], pts: [p0, p1]}` y `g.stats.sig = {id, n, aces, faults}`. La hoja
  final (ui.js `zoneLines`) dice «Zona: N veces | S s | P puntos» y «Saque de firma: A aces | F fallos» si los has usado.
- La zona no guarda nada en la Carrera: vale solo dentro del partido (también en el de las Estrellas, que no lleva `noZone`).
- Prueba: `node tools/zonetest.js`. `SIM_BASE` de tools/fluidsimtest.js = afb5ebee (rama pendientes, 21-nov: opts.start y g.scout).

**4. Las funciones.** Una ficha por fichero; el detalle de cada una, en su cabecera y en notes/carrera.md.

**Selección nacional (js/career-natl.js, owner seleccion; prueba tools/natltest.js).** VB.CareerNatl, registrada en VB.CareerExt (id
'natl': hook, setup, done, quit, legacyOf, legacyExtra, caseSlots, _demo) y en VB.CareerUIExt (prefijo 'nt-': sub-pestaña Club ›
Selección, huecos match y honors, dot y act). Estado en c.natl = {v, cc, lock, st, stS, trust, chem, rk, win, hist, q, qS, car{caps,
starts, w, l, kills, aces, blocks, digs, nS, nN, debut}, med{g, s, b}, seen, youth, n, cyc, lastN, fin}, con ensure idempotente.
- Un torneo por verano en ciclo de 4 (vbn, cont, wc, games; el inicio sale de la semilla). Se abre en 'season'; lo que falta se
  simula en 'newSeason' (los trofeos llevan la temporada anterior).
- Pista: repesca de 2 partidos a mitad de liga si tu país está en ella (se cierra en el 'match' siguiente).
- Trofeos: 'sel' (oro, nombre del torneo), 'selm' (plata o bronce, med 2|1) y 'selp' (MVP o mejor del puesto), todos con {season,
  club: país, d: clave de dificultad, med, ev}.
- Legado: oro 12/18/30/40 (vbn/cont/wc/games), plata 60 %, bronce 40 %, MVP 10, puesto 5, y +1 por cada 5 partidos.
- Solo los partidos jugados dan XP y no cuentan en player.matches. Tras cada partido de selección avisa a las demás extensiones con
  hook(c, 'natl', sum).
- VB.CareerNatl.OFF = true la apaga (pruebas). Prólogo: c.natl.youth = 1 suma +1 a la nota del seleccionador.

**Lesiones (js/career-injury.js, VB.CareerInjury; ext id 'inj', prefijo de UI 'inj-'; prueba tools/injurytest.js).** Estado en c.inj =
{on, n, run, rw, rf, sh, cur:{id, left, tot, s, at, early, intens, reh, rl}|null, back, rust, re, reZ, warn, mid, hist, cnt, miss}.
- Usa los ganchos blocked, sessClose y hook ('create', 'setup', 'match', 'newSeason') y los huecos de UI state y last.
- En el 'match' del partido en que te lesionas deja `sum.inj = {id, name, zone, sev, n, rl}`; ui.js lo pasa a la hoja final como
  `d.inj = {name, n, rl}` (la pastilla la pinta recap.js).
- Para otras funciones: VB.CareerInjury.out(c) → {id, name, zone, sev, left, tot}|null (puro; null en fase 'off').
  - Selección: no convocar con out(c); tras un partido de selección se puede llamar roll(c, 1, 'sel') para tener el mismo riesgo.
  - Estrellas: sin concursos si out(c). Cesiones: no pedir ni aceptar una cesión de baja.
  - Si el bloqueo es de otra extensión (n.out.id !== 'inj'), la lesión no tira ese partido.
- Ajuste de riesgo: P_SEASON (0,80). Rehabilitación: cada 6 descansos (REH_N), un partido menos de baja.
- careertest NO carga este fichero (cambiaría sus progresiones fijadas). Si se carga, `c.inj.on = 0` tras `create()` deja la carrera
  idéntica (injurytest §1).

**Partido de las Estrellas y concursos (js/contest.js + js/career-allstar.js, owner estrellas; prueba tools/allstartest.js).**
- `VB.Contest` (puro, sin Carrera): reglas, marcas de los rivales, simulación de tu marca y ranking de los concursos (saques,
  recepción, remate).
- `VB.CareerAllstar`, registrada en VB.CareerExt (id 'allstar': hook, setup/done/quit del partido, drillSetup/drillDone/drillQuit de los
  concursos, _demo, _endDemo, _drillDemo) y en VB.CareerUIExt (prefijo 'as-': huecos match y honors, act, css, dot).
- Estado en `c.allstar = {v: 1, cur, log ≤ 40, got, skip}`. El partido lleva `g.career.allstar = true`; ni XP, ni trofeos, ni legado.

**Cesiones y traspaso (js/career-loan.js, VB.CareerLoan; prefijo 'ln-'; prueba tools/loantest.js).**
- Estado en c.loan: mood, seg, ask, want, opts/optAt/optBy, on {club, len 'half'|'season', s, home {club, contract, coach, chem|mate/squad,
  sq6}, n0, b0}, last, log y bonusS.
- c.contract.loan = 1 mientras estás cedido; c.review.loan y c.history[].loan = {from, name} al volver.
- Usa holdOffers, midOffers, postSeason, offerBonus (+2 tras una A) y replace.transfer (tarjeta «Cedido» con `x-top`).
- La vieja «Pedir el traspaso» inmediata solo queda en la API (requestTransfer).
- career-ui: «(cedido)» en Palmarés › Temporadas, y las copas del fin de temporada se comparan con el club de `c.review.club`.

**Carrera por los premios (js/career-race.js, VB.CareerRace; acciones 'rc-', clases 'cpr-'; prueba tools/racetest.js).**
- Estado en `c.race`. Ganchos: hook 'match' (flechas, avisos y corte de mitad), 'season' (premios nuevos y gala), 'newSeason' y 'join';
  caseAwards.
- UI: sub-pestaña Liga › Premios, tarjeta en Partido, Gala en el fin de temporada y punto de aviso.
- Premios nuevos: young, rec y opp. El espejo de umbrales con career-life AWARDS lo vigila racetest §2.
- API para otras funciones: `rankOf(c, cat)` y `leaders(c, cat, n)`.

**Cambio de puesto y plan de desarrollo (js/career-dev.js, VB.CareerDev; prefijo 'dv-'; prueba tools/devtest.js).**
- Estado en `c.dev` (ensure sin tiradas). Usa hook, trainProg, trainPick y sessMul.
- UI: huecos match, state y opts; `hide: ['setpos']` quita el selector de puesto de Opciones. Al pasar a colocador, `act` devuelve
  `setter: true`.

**Prólogo juvenil (js/career-prologue.js; prefijo 'pro-'; prueba tools/prologuetest.js).**
- Flujo de c.pro.st: intro → season → scout → done, y skip. Campos de c.pro: v, st, pg, pers, cast, m, ot, i, live, h2h, chat,
  score, tier, perk, lead.
- API: VB.CareerPrologue (ensure, active, start, setup, done, sim, skipRest, skip, finish, score, tierOf, offers, kidRival, setPers,
  page, hero) y VB.CareerPrologueUI.
- Registros: VB.CareerExt id 'pro' (hook 'join'; setup/done/quit con arg 'beach:i' | 'hall:i'; sheet, _demo, _endDemo) y VB.CareerUIExt
  (prefijo 'pro-': takeover, render, act, hero, createRow/Label/Opts, offerLine, msgK {pro: 'Juvenil'}).
- Niveles: ≥85 Joya, ≥70 Promesa, ≥50 Interesante, ≥25 Del montón, con 0/=/1/2/3 pruebas. Bono de probabilidad +0,05/0,10/0,15 (tope
  0,8) y seguidores +60/120/200.
- NOTA_D por modalidad: playa −0,3, pista +0,5.
- El rival kid: club −1 hasta tu primer club; te persigue con 0,6 + 0,5.

### Take the Court: nombre, dominio y traspaso de partidas (1.20.0, 20-nov-2026)
- **Nombre:** todo lo que ve el jugador dice «Take the Court» (título de la pestaña `T` en ui.js, logotipo, metadatos y manifest de
  build-pages, textos de instalar, compartir sala, acta). Los identificadores internos NO cambian: claves `make-the-cut.*`, proyecto
  de Firebase `make-the-cut-vb`, colecciones de Firestore, `gorraMTC`, semilla `'mtc-dia-'` de los retos, ids SVG `mtc*`,
  `'mtc-net-'`, `'demo-mtc'`, `NET_MTC` / `MTC_ROWS`. Lista completa y motivo en notes/nombre.md. Cabeceras de fichero:
  `TAKE THE COURT — js/<fichero>`.
- **Dominio:** https://takethecourt.com/ en la raíz; el juego solo usa rutas relativas y sigue funcionando en /make-the-cut/
  durante el cambio. `tools/build-pages.js` deja `CNAME` (takethecourt.com) en `_site` y canonical/og:url en https://takethecourt.com/
  sin `PAGES_URL` (abouttest lo comprueba). El acta de emPat solo se guarda directa en purupurpito.github.io; en el dominio nuevo
  se descarga. Publicación paso a paso en notes/dominio.md; el puente de la dirección vieja en bridge/README.md.
- **`js/migrate.js`** (traspaso; se carga antes de account.js): lee `#mig=` (y la alternativa de código/archivo) que manda el puente
  y mete en localStorage solo claves `make-the-cut.*` validadas, guardando copia en `make-the-cut.migbak.*` si ya había datos.
  `VB.Migrate` (primer script tras el bloque voley3d): `run()` · `manual(kind)` (hoja de código/archivo desde Ajustes › Info › «Traer tu partida») · `decode(texto, {max, file}) → Promise<{keys, at, sha, verified, id, fmt, count}>`
  (rechaza con `e.code`: format|big|base64|inflate|nodecomp|utf8|sha|json|shape|keys) · `plan(claves, foto, {trusted, mergeKey, now, id, first, choose}) →
  {writes, report}` (pura; report.ask = Carreras que chocan, report.skipped = borradas aquí después) · `parseHash(h)` · `pending()` · `whenDone(fn)` · `version: 1` · `LIM` · `_lastReport`. Paquete
  `#mig=1.<z|j>.<sha16|0>.<base64url>`; plan B `#migcode` / `#migfile`. Escribe con el setItem original, copia lo pisado en
  `make-the-cut.migbak.<id>.*`, apunta lo traído en `make-the-cut.mig.done`, deja `make-the-cut.mig.first` (account.js: la siguiente
  sincronización une como primera entrada) y avisa con `make-the-cut.account.toast`. account.js `signOut` apunta `make-the-cut.account.out`
  (un traspaso posterior ya no mete la sesión). Reglas en notes/dominio.md § Fusión.
- **`VB.Account.mergeKey`** (account.js, traspaso): fusión de una clave importada con la local usando las reglas de la cuenta
  (mergeGym, mergeLook, mergeLegends, modMerge…). `VB.Account.mergeKey(k, L, R, incomingNewer) → texto`: la fusión de MERGE de esa
  clave (gym, look, legends, profile, retos); sin fusión propia o si falla, gana la más reciente. Mientras `VB.Migrate.pending()`,
  account.js no sincroniza ni escribe meta.

### Online de varios: 2v2 × 4, 6v6 × 12 y Carrera cooperativa (1.23.0, sprint online-multi, 21/22-nov-2026)
Versión **1.23.0** (estaba numerada 1.22.0; la rama investigacion salió antes como 1.22.0 y se fusionó aquí el 24-nov, así que esta sube a 1.23.0: el online solo mira el número: salas `v = PROTO|VB.VERSION`,
saludo de las sesiones con `VB.VERSION`; dos versiones distintas con el mismo número se tomarían por compatibles).
Diseño en notes/online-multi-brief.md; protocolo, medidas y despliegue en notes/net.md «Online de varios»; quién pidió qué en
notes/online-multi-requests.md. El 1 contra 1 (Precisa y Fluida) no cambia de API ni de camino.

**Ficheros nuevos** (owner entre paréntesis; index.html los carga donde se dice):
- `js/nethost.js` (**net**) → `VB.NetHost.{Session, C, PROTO 'H2'}`, tras js/netfluid.js. Modelo anfitrión del 6v6 (y 2v2 × 4 como
  opción): misma fachada que `VB.Net.Session` (`advance(now, inp) → r {status, g, events, confirmed, app, ping, pings[s], waitFor[s],
  canAI, startIn, waitMs, result, unstable}`, `predictedGame()`, `confirmedGame()`, `request('skip'|'chal'|'tmo')`, `setAway`, `quit`,
  `sendApp`, `vsAI` (false), `initEvents`, `stats`, `hstats`, `seatGone(s)`, `repaired`). `result.why` 'end'|'quit'|'hostGone'|
  'noShow'|'cancel'; `result.win` por equipo. El balón PINTADO (invitado y, desde P8, también el anfitrión: `_hostPaint`) se escribe
  en `r.g.ball` y se deshace al empezar el siguiente `advance`; desde L1 es CONTINUO (horizonte de lo sabido por fuente, reparto de
  la IA y «voy» de los invitados en el paquete de 30 Hz de 279 B; ver notes/net.md «Modelo anfitrión del 6v6»). Sin grabador de
  repeticiones (`Replay.reset(v, {fluida: true})`).
- `js/career-coop.js` (**carrera**) → `VB.CareerCoop`, extensión `VB.CareerExt` id `'coop'` (gancho `coopMatch(c, m, res, rallies, g)`
  que `matchDone` de playa llama con `g.career.coop`) y `VB.CareerUIExt` prefijo `'co-'` (tarjeta «Cooperativo» en Partido y fila al
  crear); script tras js/career-prologue.js. API (cabecera del fichero): `guest()`, `host()`, `paired()`, `ready()`, `startHost()`,
  `join(code)`, `onJoinLink(code)`, `leave()`, `setReady(on)`, `intent(act, btn)` (puerta del invitado en career-ui onClick),
  `hostPlay()`, `matchOpts()`, `matchLink()`, `matchStarted(seat, net, mo)`, datos puros para pruebas (`ensure`, `adopt`, `newP2`,
  `applySetup`, `creditMate`, `feed`, `pack`/`unpack`, `memStore`, `P2_KEY` = `'make-the-cut.coop.p2'`) y, desde L4, `guestSum`,
  `endX`, `showSum`, `sheet`, `hostState`, `p2Rec`, `matchWatch`, `_demo`, `_tick`; mensajes de la coop `st` (qué hace el anfitrión)
  y `sum` (Resumen del invitado). Las insignias del coop las cuenta `feed` con lo CONFIRMADO (ui.js no, con `ctx.net.coopCareer`). Guardado: `c.coop` dentro de
  `make-the-cut.career` sin subir VER, solo si se ha usado; el invitado nunca escribe la Carrera (solo `make-the-cut.coop.p2`).
- `js/nettest-links.js` (**net**, solo pruebas; index.html NO lo carga) → `VB.Net.memMesh` / `VB.Net.memStar` (N pares con un Shaper
  por pareja dirigida).
- Pruebas: `tools/net4test.js`, `tools/net12test.js` (bancos de N pares; adaptadores `precisa2`, `fluida2`, `precisaN`, `mixA/B`,
  `host4`, `host6`), `tools/hosttest.js` (6v6 entero, 12 plazas), `tools/lobbytest.js` (lobby de varios contra el emulador),
  `tools/cooptest.js`, `tools/simbench.js`, `tools/fp-6v6.json` (`node tools/fingerprint6.js --variant 6v6`; regenerada el 24-nov-2026 al fusionar main 1.22.0, solo por la IA variada de ai6.js).

**APIs nuevas en ficheros que ya existían:**
- `js/sim.js` (**sim**, bloque `/* ==== MULTI ==== */`): `createGame({online, humans: [{team, idx | role, aimSet, jsetAim, attrs,
  badges}…], format: '2v2'|'6v6', coop, teamLv: [{prof, tm, rookie}×2], attrs, badges})`, `VB.Sim.isMulti(opts)`, `g.mh`, `g.skipS`,
  `g.hum[s] = {team, idx, p, ai, tm, …}`; `useSlot/slotGet` por PLAZA; `humSlot(g, p)`, `seatOf`, `humOn(g, t)`, `humansOf(g, t)`,
  `seatRep(g, t)`, `seatGet(g, p, k)`; eventos `skipReq`, `timeoutReq`, `slotAI`, `ask`, `libero` con `seat` (solo con `g.mh`).
  Ganchos del modelo host en MULTI/FLUIDA: `nhInit`, `nhApplyTc`, `nhToss`, `nhPose`, `nhMine`, `nhFrozen`, `nhStep`, `nhRemServe`.
  Sin `g.mh` todo es como antes (4 huellas idénticas, SIM_BASE `afb5ebee`).
- `js/net.js` (**net**): `new Session(o)` da una `SessionN` (Precisa-N) si `o` trae `seats`, más de un enlace o `n > 2`:
  `{slot (TU plaza), links | link, linkSeats?, seats, names, opts, delay, adaptive, aiSeats, …}`; además de lo de Session:
  `r.waitFor`, `r.pings[s]`, `r.aiSeats`, `r.meAI`, `r.canAI`, `sess.seatGone(s)`, `sess.seatAI(s)`, `sess.addLink(link)`, `sess.n`,
  `sess.team`, `sess.delay`. `VB.Net.{SessionN, packN, unpackN, adaptDelay, SEAT_AI_MS, MAXPRED_N (60), SEND_HZ (60), Shaper}`.
  Opciones de pruebas `maxPred`, `delayK`, `pace` (false = un paquete por frame); `stats.paced`, `stats.copies`. Conexión lenta
  (anfitrión, > 2 plazas): `SLOW_MS` 2,5 s de espera acumulada (media de ~10 s) → IA y espectador; cuenta las esperas, ir más de
  `PRED_SOFT` (30) tics por detrás y lo que CRECE el retraso contra el reloj por encima de 1 tic (no el redondeo por frame ni el frenado
  de la ventaja de frames: revisión 2). `bot(slot, seed, prof, {team})` por
  plaza. **`BcLink({room, slot, to, lag, jit, loss})`** (P8): con `to`, enlace de UNA pareja (canal `mtc-net-<room>-a-b` y Shaper propios).
  Predicción INCREMENTAL de la SessionN (P8, lag en móvil): la partida predicha del frame anterior sigue valiendo si las entradas que
  usó son las que se saben ahora; solo se rehace desde gc si alguna cambió (misma partida, menos CPU). `stats.depth` = tics por
  delante de gc (como antes); `stats.resim` = tics rehechos en el último frame. El 1 contra 1 (Session) no cambia.
- `js/nethost.js`, robustez (revisión y lane B): `C.GONE` = `C.HOST_GONE` = 60 s, `C.REHELLO` 1 s (el invitado que no oye repite
  `hello`; el anfitrión lo readmite con foto tele y `{k:'back', s}` a los demás), `result.why 'lost'` (la parada fue la página del
  invitado), `sess.addLink(link)` (vuelta por otro enlace; el viejo, callado > SILENT_AI, se retira), `{k:'bye', why:'reload'}` +
  `hello` = readmisión tras recargar. Envío por tics (paquete de 30 Hz, pose de 60 Hz): tras un parón solo sale el último del frame.
- `js/netrtc.js` (**net**, P8): `Link` con simulador de red para pruebas: `?netlag=&netjit=&netloss=` (solo file:// o localhost) o
  `new Link({shape: {lag, jit, loss}})`; retrasa y pierde lo que llega, como el Shaper de memPair/BcLink. Sin la query, igual que antes.
- `js/netroom.js` (**net**): esquema v3 (salas de varios): `rooms.open({…, mode: 'vs'|'coop', cap: 2|4|12, fmt: '2v2'|'6v6',
  lineup})`, `join` / `joinMulti` / `leaveMulti`, `kick(uid)`, `beat({cnt, state, lineup, seats})`, `putSig/getSig/delSig(id, kind,
  uidInvitado)` (docs `sig/o_<uid>` y `sig/a_<uid>`), `VB.NetRoom.CAPS`, `multiCfg(cfg)` (devuelve además `net` y `state`),
  `joinable(room)`, `seatPath(uid)`; `beat(patch, {lite: true})` (1 escritura sin releer); coop esperando = `state: 'coop'`;
  `net: 'host'` en 6v6; constantes `PLAY_BEAT_MS`, `HID_POLL_MS`, `MX_STALE_MS`, `MX_OFFER_MAX`. Reglas en
  firebase/firestore.rules (`roomOkMulti`), NO desplegadas: notes/net.md «Despliegue de las reglas».
- `js/netlobby.js` (**net**): `LOBBY = 3`; salas de varios (bloque «ONLINE DE VARIOS», protocolo en su cabecera) y
  `VB.NetLobby.coop = {host(cfg), join(cfg), close(), send(obj), onMessage(fn) → quitar, state()}` (bloque «CARRERA COOPERATIVA»;
  `cfg.onReady({link, seat, names, looks, room})`, `cfg.onClose(why)`); pruebas: `_act(a, v)`, `_state().mx`, `_state().bk` (vuelta en
  marcha), `_mx()`, `?netconnms=`.
  **Vuelta del invitado tras recargar** (lane A): marca BACK en sessionStorage (clave `make-the-cut.online.back`, `multi: 1`) en el
  pagehide y al ocultarse; `VB.NetLobby.backAlive()` (main.js `netBgTick`, cada ~3 s con la pestaña oculta) la reapunta con la hora de
  ahora. Plazos `MX_BACK_MS` 55 s (Precisa-N y coop), `MX_BACK_HOST_MS` 120 s (modelo anfitrión), `MX_BACK_WAIT` 70 s. `mxRelinkHost`
  reofrece a los 0,6 s, cada 10 s el primer minuto y luego cada 20 s, hasta el plazo + `RELINK_PAD` (15 s) desde la primera caída.
  Coop emparejada entre partidos: una caída se renegocia (`COOP_DOWN_MS` 60 s). El anfitrión no vuelve: app `{t:'hostLeft'}` /
  `{t:'hostAway', a}`.
  **Telemetría** (lane A): `VB.NetLog.{prefail(o), linkDiag(link), _pf()}`: un enlace del lobby de varios / coop que no abre antes del
  partido deja un documento `netlogs/{uid}_pf…` (kind 'prefail'; tipos de candidato sin direcciones). Nunca jugando; el 1v1 no lo lleva.
- `js/netroom.js` (revisión): `create({…, store})` (pares o_/a_ apuntados para barrerlos), `kick(uid)` escribe también `ban.<uid>`,
  join de alguien vetado → error `'kicked'`, `list()` barre caducadas de cualquier estado. Reglas con `ban` (SIN desplegar).
- `js/netrec.js` / `js/netlog.js` (**net**): NetRec guarda `m` (compañeros) y `f` (formato) en cada entrada y cuenta 'mateQuit' /
  'mateGone' como «no cuenta»; NetLog añade `pe`/`ps` (ping por plaza) y `multi`.
- `js/netview.js` (**net**): `mirror(view, g, me)`, `mapEvents(evs, view, me, out)`, `inputToWorld(inp, me)` con `me` = hueco (0|1)
  del 1v1 o `{team, seat}`; gira si `team === 1`; nuevos `seatView`, `teamOf`, `seatOf`.
- `js/main.js` (rama online): `ctx.actions.startOnline({humans: [{team, idx | role, name, look}…], seat, links, linkSeats?, aiSeats?,
  opts, name, model: 'precisa'|'host', format, coop, expect})` (de varios si `VB.Sim.isMulti` o más de un enlace; si no, el 1v1 de
  siempre); `ctx.net.{multi, humans, seat, team, me, links, coopCareer}`; `#netTags` (hasta 11 etiquetas, solo `translate3d`, «IA»
  cuando la plaza la lleva la IA); HUD «Esperando a: …», ping propio y el peor, «Tu conexión va lenta: te lleva la IA un rato»
  (`r.meAI`). `ctx.actions.startCoopCareerMatch({seat, humans})` (P7). `ctx.actions.netHostLeft()` (lane A: el anfitrión se ha ido;
  `result = {why: 'hostGone', left: true}`). `&back=1` en `startNetTestN` (pruebas: vuelta de una página de BcLink). `netBallSmooth` (P8): en Precisa-N el salto del balón de un
  rollback se reparte en 80 ms (solo la vista); `netPlayersSmooth` (L2): ídem con los jugadores que no lleva esta máquina
  (80-150 ms; Precisa-N de varios y, en el modelo host, la vista del anfitrión y la de los invitados salvo el que va con el reloj
  del balón de L1, `pDel` / `_capBind`). `netBallSmooth` deshace como mucho 15 m/s (≤ 0,25 m por frame) y reparte saltos de hasta 4 m. Pruebas de N páginas: `?net=bc&n=N&slot=k&fmt=2v2|6v6&coop=1&model=precisa|host
  &lag= (o &lags=a,b,c)&jit=&loss=&bot=1&norender=1&delay=` (`startNetTestN`; `&norender=1` también con `?netemu=`).
- `js/career.js` (**carrera**, P7): almacén intercambiable `VB.Career._useStore(store|null)` / `_memStore()`; `closeMine` con
  `extra.coop` no toca química ni forma del compañero de la IA; `B().endMatch(g, win, [c.player, c.coop.p2])`. Con almacén en memoria,
  main.js `careerLockFix` no hace nada (la foto de VB.Resume es de la Carrera propia del invitado) y `guestView` quita `c.lock`.
- `js/ui.js` (**ui_main**, hoja final online): compañeros y rivales aparte, revancha «Esperando a los demás (k/n)»; en la Carrera
  cooperativa (`ctx.net.coopCareer`) sin «Revancha» y con «Volver a la Carrera».

**Control de regresión** (además del de siempre): las 4 huellas (`node tools/fingerprint6.js`, `--variant mastery`, `--variant salto`,
`--variant 6v6`), `node tools/mptest.js`, `net4test`, `net12test`, `hosttest` (con la sección (d), 0 saltos del balón), `cooptest`
(~60-80 s), `lobbytest` (emulador; (h) tarda ~2 min), `roomtest` (con «Ciclo de vida»), `netlogtest`, `stresstest` (banco de medida:
`node tools/stresstest.js --nets r60,r150,r250,burst,asym,cpu4,asym165,asym240,r250h240`, mirar IA 0, desync 0 y puntos iguales), y en
Chrome (una cada vez): `node tools/netdrive.js` (1v1), `node tools/netdrive.js 60 120 "quality=low&model=fluida"`,
`node tools/netdrive.js --multi 4 90 80`, `NDFMT=6v6 node tools/netdrive.js --multi 12 90 80`, `NDRTC=1 node tools/netdrive.js --multi 4`,
`node tools/netdrive.js --coop`, `node tools/netdrive.js --rtc 40 80 "quality=low&netlag=80&netjit=15&netloss=2"` (y con
`NDRTCMODEL=fluida`), `node tools/mobaudit.js --area online`.
