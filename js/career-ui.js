/* TAKE THE COURT — js/career-ui.js (owner: ui_main)
 * Pantallas del modo Carrera de VÓLEY PLAYA (VB.CareerUI): crear carrera, hub (Partido · Mensajes · Jugador · Club · Liga ·
 * Palmarés), fin de temporada y ofertas. Sprint playa (10-nov-2026): textos de playa (circuitos, arena, sets a 21), sin selector
 * de puntos, ficha del compañero con media respecto al club, puntos fuertes y flojos y forma (mateLine). Crea su propio DOM (#career) y su propio <style> desde aquí para no chocar con index.html, con las
 * variables del estilo cartoon del menú (--tk, --tp, --tp2, --cel-a, --t0, --gold, --display, --ui, --ring1, --ring2).
 * Dificultad de la Carrera (12-nov-2026): fila «Dificultad» al crear, «Dificultad · Cambiar» en Partido, tarjeta en Palmarés ›
 * Opciones y el nivel en Palmarés, Temporadas y fin de temporada (solo si se ha usado algo que no sea Normal; notes/carrera.md §Dificultad).
 * Datos y reglas: js/career.js (VB.Career). Los partidos los arranca main.js (ctx.actions.startCareerMatch).
 * Vestuario (sprint «personaliza», spec §6.1 y §7): Jugador › Vestuario (resumen y «Abrir el vestuario», que cierra la Carrera y abre
 * la página del menú con VB.UI.openLook({who:'career', hall, tc, back}) y el kit de tu club; al volver se reabre aquí), punto en la
 * pestaña con novedades sin ver (VB.Look.unseen) y la fila «Aspecto» al crear. Sin js/look.js o sin VB.UI.openLook no sale nada.
 * Sprint 2-4 (T16, notes/s234/T16.md): retrato en la cabecera, Jugador y Compañero (ptReq → VB.UI.portraitHTML), escudos paródicos
 * (crest → VB.CareerWorldUI.crestSVG; sin él kitSw), vitrina en Palmarés, «Continuar carrera» de la portada (heroData/syncHero), open con
 * {from, fresh, focus} (R15) y «‹ Menú», química con nombre de nivel (chemTxt, marcas del medidor) y la etiqueta «Jefe».
 *
 * Entrada: botón #btnCareer del menú (index.html). Ratón, táctil (botones ≥ 44 px) y teclado/mando: ↑/↓ (y ←/→) mueven el foco,
 * Intro acepta, Esc vuelve; con mando main.js llama a VB.CareerUI.nav(it, dt) mientras está abierta (en lugar de VB.UI.nav).
 * Mientras está abierta, las teclas no llegan a ui.js ni a input.js (escucha en captura sobre window): así escribir el nombre no
 * silencia el juego con la M ni el menú se mueve por detrás.
 */
(function () {
  'use strict';
  /** Ordinal corto: 1r, 2º, 3r, 4º… Nunca «1.er». */
  function ordn(n) { return n + (n === 1 || n === 3 ? 'r' : 'º'); }
  var VB = window.VB = window.VB || {};
  var root = null, body = null, head = null, tabsEl = null, subEl = null, dock = null, styleEl = null;
  var view = 'hub', tab = 'match', open = false, lastFocus = null, from = 'play', focusReq = '', ptDone = false, tblLvl = -1, armT = 0, armTo = 0, confirmStep = 0, freshLast = false;
  // (sin «Controlar»: en la Carrera solo se controla a tu jugador)
  var form = { name: '', num: 1, role: 'atk', mode: '', country: 'ES', pos: 'OH', pts6: 15, diff: 'normal' }, badgeMsg = '', note = '', dnote = '', yrs = {};   // (playa: sin puntos por set, siempre a 21; pista: 15/21/25)
  var tblLid = '';   // Carrera de pista: liga que se ve en Clasificación ('' = la tuya)
  // Pestañas (móvil primero): 6 apartados y, dentro, sub-pestañas. Las dos barras son el componente común de ui.js
  // (VB.UI.tabs, como Jugadores y Ajustes; drawBar): Q/E y LB/RB cambian de apartado, RePág/AvPág y LT/RT de sub-pestaña, ←/→
  // con el foco en una pestaña, tocar y deslizar el dedo sobre el contenido. Sin ui.js (pruebas): botones sueltos (tabsBar).
  // «Fama» (career-life-ui.js): seguidores, patrocinio, rival, tienda, logros y legado
  var TABS = [['match', 'Partido'], ['inbox', 'Mensajes'], ['player', 'Jugador'], ['club', 'Club'], ['life', 'Vida'], ['league', 'Liga'], ['honors', 'Palmarés']];
  var SUBS = {   // (Jugador: el mismo orden que Jugadores del menú, Físico · Defensa · Ataque, que sale de VB.Prog.GROUPS)
    player: [['phys', 'Físico'], ['def', 'Defensa'], ['atk', 'Ataque'], ['badges', 'Insignias'], ['train', 'Estado'], ['look', 'Vestuario']],   // (Vestuario: solo con js/look.js; «Estado» = Entreno + ánimo y forma de career-story; sin él, «Entreno»)
    club: [['info', 'Ficha'], ['mate', 'Compañero'], ['people', 'Gente'], ['contract', 'Contrato'], ['offers', 'Ofertas']],
    league: [['table', 'Clasificación'], ['cal', 'Calendario'], ['news', 'Noticias'], ['clubs', 'Clubes']],   // (Noticias y Clubes: career-world-ui.js; sin él no salen)
    honors: [['titles', 'Palmarés'], ['stats', 'Estadísticas'], ['seasons', 'Temporadas'], ['opts', 'Opciones']],
    life: [['fame', 'Fama'], ['pass', 'Camino'], ['shop', 'Tienda'], ['goals', 'Logros'], ['legacy', 'Legado']],
    // «Carrera con vida» (career-story-ui.js): Bandeja (el feed mezclado con los mensajes) y Redes. Sin career-story, sin barra
    inbox: [['box', 'Bandeja'], ['wall', 'Redes']]
  };
  // Carrera de pista (6v6, lote C): Club › Equipo en vez de Compañero y Liga › Copas (nacional e internacionales); Noticias y Clubes
  // como en la playa (career-world-ui.js; sin él no salen)
  var SUBS6 = {
    club: [['info', 'Ficha'], ['team', 'Equipo'], ['people', 'Gente'], ['contract', 'Contrato'], ['offers', 'Ofertas']],
    league: [['table', 'Clasificación'], ['cal', 'Calendario'], ['cups', 'Copas'], ['news', 'Noticias'], ['clubs', 'Clubes']]
  };
  // Móvil (html.ph; notes/splat.md §9, notes/carrera.md «Móvil»): columna de 6 apartados a la izquierda (Fama y Palmarés juntos en
  // «Vida»: 7 pestañas y Volver no caben en 320 de alto) y las sub-pestañas en tira arriba. Por dentro tab/sub siguen siendo los de
  // siempre ('life' / 'honors'): la columna solo los agrupa. Jugador › Entreno no sale en la tira (el plan está en Partido).
  // (ronda 2, movil-aire §8.2) PH() = móvil en cualquier orientación (html.ph o html.pv): QUÉ SE DICE (textos y nombres cortos, apartados
  // fundidos con Mensajes en el sobre y Palmarés dentro de Vida, rótulos Firma/Ropa/Jornadas/Ajustes, phDedupe, la decisión en la barra de
  // abajo, una sola salida). PHL() = solo el apaisado (html.ph): DÓNDE VA (raíl, medidas, la tira en la cabecera, encajar el dock en una línea).
  // En horizontal PH() == PHL(): la salida apaisada no cambia.
  function PH() { var de = typeof document !== 'undefined' && document.documentElement; return !!(de && de.classList && (de.classList.contains('ph') || de.classList.contains('pv'))); }
  /** dónde están las opciones de la Carrera: en el móvil, Vida › Ajustes; en PC, Palmarés › Opciones */
  function optsPath() { return PH() ? 'Vida › Ajustes' : 'Palmarés › Opciones'; }
  function PHL() { var de = typeof document !== 'undefined' && document.documentElement; return !!(de && de.classList && de.classList.contains('ph')); }
  /** (ronda 2, carrera-marco-v) VERT() = solo el vertical (html.pv; PV es el prefijo CSS): DÓNDE VA en vertical (cabecera de dos niveles, barra de abajo, Faro en hoja). */
  function VERT() { var de = typeof document !== 'undefined' && document.documentElement; return !!(de && de.classList && de.classList.contains('pv')); }
  var ICO = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var TAB_IC = {
    match: ICO('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5c-2 3-2 6 0 8.5s2 5.5 0 8.5M4.2 9c3 1.2 6.5 1.6 7.8 3s4.8 1.8 7.8 3"/>'),
    player: ICO('<circle cx="12" cy="7.5" r="3.6"/><path d="M4.8 20.5c.6-4.2 3.4-6.6 7.2-6.6s6.6 2.4 7.2 6.6"/>'),
    club: ICO('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6z"/>'),
    inbox: ICO('<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.5 7 7.5 6 7.5-6"/>'),
    league: ICO('<path d="M7 4h10v4.5a5 5 0 0 1-10 0zM7 6H4v1.5A3 3 0 0 0 7 10.5M17 6h3v1.5a3 3 0 0 1-3 3M12 13.5V17M8.5 20.5h7M9.5 17h5v3.5h-5z"/>'),
    life: ICO('<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>')
  };
  // (movil-aire §3.6, 24-nov-2026: 5 apartados en el raíl fino —Partido siempre arriba— y Mensajes como sobre en la cabecera, junto al
  //  sello de la media: 5×44 + 4×6 = 244 px caben a 568×320 sin desplazar)
  var TABS_PH = [['match', 'Partido'], ['player', 'Jugador'], ['club', 'Club'], ['league', 'Liga'], ['life', 'Vida']];
  var LIFE_PH = [['fame', 'Fama'], ['pass', 'Camino'], ['shop', 'Tienda'], ['goals', 'Logros'], ['h:titles', 'Vitrina'], ['h:stats', 'Cifras'], ['h:opts', 'Ajustes']];
  var SUB_PH = { table: 'Tabla', badges: 'Firma', look: 'Ropa', cal: 'Jornadas' };   // (rótulos más cortos en la tira del móvil)
  /** Móvil: nombre corto de un club (sin el patrocinador: las 2 últimas palabras con chicha, «Voley Sanroqueño»). */
  function shortClub(k) {
    if (!k) return '';
    var n = String(k.name || ''), w = n.split(/\s+/).filter(Boolean);
    if (n.length <= 18 || w.length < 3) return n;
    var stop = /^(de|del|la|las|el|los|y|i|d'|l')$/i, out = [], nn = 0;
    for (var i = w.length - 1; i >= 0 && nn < 2; i--) { out.unshift(w[i]); if (!stop.test(w[i])) nn++; }
    while (out.length && stop.test(out[0])) out.shift();
    return out.join(' ') || n;
  }
  function isHall(c) { return !!(c && c.mode === 'hall'); }
  /** Pie de la tabla de liga. Móvil (ronda 2): los marcadores sin partir por el guion («1-» / «2.»). */
  function PTS_LINE() { var n = function (x) { return PH() ? '<span class="nw">' + x + '</span>' : x; }; return 'Puntos: 3 por ganar ' + n('2-0') + ', 2 por ganar ' + n('2-1') + ' y 1 por perder ' + n('1-2') + '.'; }
  function subsOf(t) {
    var c = C() && C().get(), base = (isHall(c) && SUBS6[t]) || SUBS[t], ex = c ? xSubs(t, c) : [];
    return ex.length ? (base || []).concat(ex.map(function (s) { return [s.id, s.label]; })) : base;   // (+ las sub-pestañas de las extensiones)
  }
  var sub = { player: 'phys', club: 'info', league: 'table', honors: 'titles', life: 'fame', inbox: 'box', pick: 0 };
  function LUI() { return VB.CareerLife && VB.CareerLifeUI || null; }
  /** «Carrera con vida» (career-story.js + career-story-ui.js, notes/carrera-vida.md): avisos, Bandeja con respuestas, Redes, Gente,
   *  Camino, Estadísticas y «Cuánta vida». Sin los dos ficheros, null y todo como antes. */
  function SUI() { return VB.CareerStory && VB.CareerStoryUI || null; }
  /** Sub-pestañas que solo salen si algún sistema de career-story las pinta. */
  var STORY_SUBS = { wall: 1, people: 1, pass: 1, stats: 1 };
  /** Mundo de la Carrera (career-world-ui.js, sprint 5): Faro; noticias y clubes en C2. Sin los dos ficheros, null. */
  function WUI() { return VB.CareerWorld && VB.CareerWorldUI || null; }
  /** Vestuario (js/look.js, VB.Look): sin él no hay sub-pestaña, ni punto, ni fila «Aspecto». */
  function LOOK() { var X = VB.Look; return X && Array.isArray(X.CATALOG) && X.SLOTS ? X : null; }
  /** Hay objetos del vestuario que aún no has visto (punto en Jugador y en Vestuario). */
  function lookNew() { var X = LOOK(); if (!X || !X.unseen) return false; try { var u = X.unseen(); return !!(u && u.length); } catch (e) { return false; } }
  // ---- extensiones de la Carrera en la interfaz (VB.CareerUIExt, 20-nov-2026; API en CONTRACT.md «Extensiones de la Carrera»)
  // Cada entrada (la registra su fichero js/career-*.js con (VB.CareerUIExt = VB.CareerUIExt || []).push({...})):
  //   id, prefix ('nt-': sus data-act), subs [{tab, id, label, labelPh?, has?(c)}], page(c, subId, HLP), huecos (matchTop, match,
  //   seasonEnd, state, opts, honors, offers, last, offerLine(c, o, HLP)), replace {transfer}, hide ['setpos'], dot(c, where),
  //   act(act, btn, ctx), css(), msgK {k: 'Rótulo'}, trophyLabel(t), y para tomar el hub entero (prólogo): takeover(c), render(c, HLP,
  //   {tab, ph}), hero(c), createRow(form, hall, HLP), createLabel(form), createOpts(form). Todo opcional; los errores no rompen nada.
  function XUI() { return Array.isArray(VB.CareerUIExt) ? VB.CareerUIExt.filter(function (x) { return x && typeof x === 'object'; }) : []; }
  function xFn(x, k) { return !x ? null : typeof x[k] === 'function' ? x[k] : x.ui && typeof x.ui[k] === 'function' ? x.ui[k] : null; }
  function xTry(x, k, args, def) {
    var f = xFn(x, k); if (!f) return def;
    try { var v = f.apply(x, args || []); return v == null ? def : v; } catch (e) { try { console.error('CareerUIExt ' + (x.id || '?') + '.' + k, e); } catch (e2) { } return def; }
  }
  /** HTML de un hueco (todas las extensiones, en orden de registro). */
  function xSlot(k, c, more) { xCss(); return XUI().map(function (x) { return String(xTry(x, k, more ? [c, more, HLP] : [c, HLP], '') || ''); }).join(''); }
  /** Sustituto de una tarjeta del núcleo (x.replace[k](c, HLP)): el primero que no esté vacío, o ''. */
  function xReplace(k, c) {
    xCss(); var out = '';
    XUI().some(function (x) { var f = x.replace && typeof x.replace[k] === 'function' ? x.replace[k] : null; if (!f) return false; try { out = String(f.call(x, c, HLP) || ''); } catch (e) { out = ''; } return !!out; });
    return out;
  }
  function xHide(k) { return XUI().some(function (x) { return Array.isArray(x.hide) && x.hide.indexOf(k) >= 0; }); }
  /** Sub-pestañas de las extensiones para el apartado t: [{id, label, labelPh, x}] (has(c) decide si salen). */
  function xSubs(t, c) {
    var out = [];
    XUI().forEach(function (x) {
      (Array.isArray(x.subs) ? x.subs : []).forEach(function (s) {
        if (!s || s.tab !== t || !s.id) return;
        var on = true; if (typeof s.has === 'function') { try { on = !!s.has(c); } catch (e) { on = false; } }
        if (on) out.push({ id: String(s.id), label: esc(s.label || s.id), labelPh: s.labelPh ? esc(s.labelPh) : '', x: x });
      });
    });
    return out;
  }
  function xSubOwner(t, id, c) { var l = xSubs(t, c); for (var i = 0; i < l.length; i++) if (l[i].id === String(id)) return l[i]; return null; }
  /** Punto de aviso: where = id de un apartado ('match', 'club'…) o de una sub-pestaña ('natl', 'offers'…). */
  function xDot(c, where) { return XUI().some(function (x) { return !!xTry(x, 'dot', [c, where], false); }); }
  /** Extensión que toma el hub entero (prólogo juvenil): la primera cuyo takeover(c) sea true. */
  function xTake(c) { if (!c || view === 'create') return null; var l = XUI(); for (var i = 0; i < l.length; i++) if (xTry(l[i], 'takeover', [c], false)) return l[i]; return null; }
  var xTab = '', xCssN = -1;
  function xCss() {
    if (typeof document === 'undefined' || !document.head) return;
    var l = XUI(); if (l.length === xCssN) return; xCssN = l.length;
    var s = ''; l.forEach(function (x) { if (typeof x.css === 'function') { try { s += '\n' + (x.css() || ''); } catch (e) { } } });
    var st = document.getElementById('cr-ext-css'); if (!st) { st = document.createElement('style'); st.id = 'cr-ext-css'; document.head.appendChild(st); }
    st.textContent = s;
  }
  /** Hub de una extensión que lo toma entero (render → {head, tabs:[[id, texto, punto?]], tab, body, view}). */
  function renderTake(c, X) {
    xCss();
    var r = xTry(X, 'render', [c, HLP, { tab: xTab, ph: PH() }], null) || {};
    if (r.tab) xTab = String(r.tab);
    head.innerHTML = backBtn() + ptHTML(c, 'me', 44, 'cr-pt', 'Retrato de ' + c.player.name) + (r.head || '');
    if (r.tabs && r.tabs.length) { tabsEl.hidden = false; tabsEl.setAttribute('data-ph-tabs', 'strip'); drawBar('tab', r.tabs, xTab); } else tabsEl.hidden = true;
    subEl.hidden = true;
    body.setAttribute('data-cv', 'x-' + (X.id || '') + '-' + (r.view || ''));
    body.innerHTML = r.body || '';
  }
  /** Lanza un partido o ejercicio de una extensión (main.js: startCareerExt / startCareerExtDrill) tras cerrar el hub. */
  function xGo(kind, p) {
    var go = function () { var A = VB.ctx && VB.ctx.actions; if (!A) return; if (kind === 'drill') { if (A.startCareerExtDrill) A.startCareerExtDrill(p.id, p.arg, !!p.auto); } else if (A.startCareerExt) A.startCareerExt(p.id, p.arg, !!p.auto); };
    close(true);
    var w = false; try { w = !!(VB.UI && VB.UI.wipe && VB.UI.wipe(2, go)); } catch (e) { w = false; }
    if (!w) go();
  }
  var HLP = { esc: function (s) { return esc(s); }, sp: function (a, k) { return sp(a, k); }, kitSw: function (k, big) { return kitSw(k, big); },
    // B2: escudo paródico (career-world-ui.js); sin él, la muestra de equipación de siempre
    crest: function (k, px, o) { var W = WUI(); return W && W.crestSVG ? W.crestSVG(k, px, o) : k && k.kit ? kitSw(k.kit, px >= 48) : ''; },
    ph: function () { return PH(); }, q: function (t, x) { return qBtn(t, x); }, shortClub: function (k) { return shortClub(k); } };
  /** Móvil: explicación detrás de «?» (.sp-q → hoja VB.Splat; el «?» va en la esquina de la pegatina del título de la tarjeta). */
  function qBtn(title, text) { return '<button type="button" class="sp-q cr-q" aria-label="' + esc('Qué es: ' + title) + '" data-q-title="' + esc(title) + '" data-q-html="' + esc('<p>' + esc(text) + '</p>') + '">?</button>'; }
  /** Química de la Carrera (career-life.js S3 C5: chemInfo/chemName/chemLevel/bossFor); sin ella, null y la cifra de siempre. */
  function LIFE() { var L = VB.CareerLife; return L && L.chemInfo ? L : null; }
  /** Escudo del club k a px (≤ 28: mini, para tablas y calendarios). Sin career-world: kitSw (en mini, kit-mini). */
  function crest(k, px, c) {
    if (!k) return '';
    var W = WUI();
    if (W && W.crestSVG) { try { return W.crestSVG(k, px, { c: c || (C() && C().get()) || undefined }); } catch (e) { } }
    if (!k.kit) return '';
    return px <= 28 ? kitSw(k.kit).replace('cr-kit', 'cr-kit kit-mini') : kitSw(k.kit, px >= 48);
  }
  /** Línea de química con nombre de nivel (S3 C5): «Química: Buena sintonía (+1)» / pista «Química del equipo: Buen ambiente (+1)»;
   *  con +0 sin paréntesis. v = química (por defecto la de la carrera); bonus = el +n que enseñar (0/omitido: sin paréntesis).
   *  Sin career-life: «Química 47 (+1)» como siempre. */
  function chemTxt(c, v, bonus) {
    var hall = isHall(c), L = LIFE();
    if (v == null) v = hall ? c.chem : c.mate ? c.mate.chem : 0;
    v = v | 0; bonus = bonus | 0;
    var b = bonus ? ' (+' + bonus + ')' : '';
    if (L && L.chemName && L.chemLevel) { try { return (hall ? 'Química del equipo: ' : 'Química: ') + L.chemName(L.chemLevel(v), c) + b; } catch (e) { } }
    return (hall ? 'Química del equipo ' : 'Química ') + v + b;
  }
  // ---------------------------------------------------------------- B2: retratos (VB.Doll.portrait → main.js → VB.UI.portraitHTML)
  function mixHex(a, b, t) {
    var r = ((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t, g = ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t, bl = (a & 255) * (1 - t) + (b & 255) * t;
    return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
  }
  /** --vs de #app (pantallas grandes: el retrato se pinta a CSS × 2 × --vs, con tope de 384 px). */
  function vsc() {
    try { var a = document.getElementById('app'), v = a && window.getComputedStyle ? parseFloat(getComputedStyle(a).getPropertyValue('--vs')) : 1; return v > 0 ? v : 1; } catch (e) { return 1; }
  }
  /** Petición de retrato (S2-B2B3 §2.1) de tu atleta (who 'me') o del compañero de playa ('mate'): tu aspecto del Vestuario (o el de
   *  serie, VB.Players.baseLook), la equipación de tu club y tu dorsal, fondo = color oscuro del club. px = tamaño CSS. null si falta algo. */
  function ptReq(c, who, px, face) {
    if (!c || !c.player) return null;
    var hall = isHall(c), mate = who === 'mate';
    if (mate && (hall || !c.mate)) return null;
    var k = c.myClub != null && C().myClub ? C().myClub(c) : null, kit = (k && k.kit) || {}, tc = null, L = null, num = mate ? c.mate.num | 0 : c.player.num | 0;
    try { tc = VB.Players && VB.Players.kitFrom ? VB.Players.kitFrom({ kitShirt: kit.shirt, kitAccent: kit.accent, kitShorts: kit.shorts, kitPattern: kit.pattern }) : null; } catch (e) { tc = null; }
    var X = LOOK();
    if (X && X.matchLooks && X.resolve) {
      try {
        var look = c.life && c.life.look && typeof c.life.look === 'object' ? c.life.look : null;
        var f = X.matchLooks({ career: true, hall: hall, look: look, mate: c.mate && c.mate.name ? String(c.mate.name) : null }), fi = f && f[mate ? 1 : 0];
        if (fi) L = X.resolve(fi, hall ? 'hall' : 'beach', tc);
      } catch (e) { L = null; }
    }
    if (!L && VB.Players && VB.Players.baseLook) { try { L = VB.Players.baseLook({ team: 0, idx: mate ? 1 : 0, num: num, role: hall ? String(c.player.roleKey || '') : '', beach: !hall }); } catch (e) { L = null; } }
    if (!L) return null;
    return { L: L, tc: tc, num: num, beach: !hall, pose: 'stand', face: face || 'neutra', yaw: 0.35, bg: mixHex(typeof kit.shirt === 'number' ? kit.shirt : 0xff5a2c, 0x1d1530, 0.6),
      size: Math.min(384, Math.round(Math.max(16, +px || 72) * 2 * vsc())) };
  }
  /** HTML del retrato (o el hueco con el dorsal mientras se pinta). Sin ui.js (pruebas) o sin petición: hueco sin imagen. */
  function ptHTML(c, who, px, cls, alt, face) {
    var r = ptReq(c, who, px, face);
    if (r && VB.UI && VB.UI.portraitHTML) { try { return VB.UI.portraitHTML(r, cls, alt); } catch (e) { } }
    var k = c && c.myClub != null && C().myClub ? C().myClub(c) : null, bg = hex(mixHex(k && typeof k.kit.shirt === 'number' ? k.kit.shirt : 0xff5a2c, 0x1d1530, 0.6));
    var n = who === 'mate' ? (c && c.mate ? c.mate.num : '') : (c && c.player ? c.player.num : '');
    return '<span class="pt pt-ph ' + (cls || '') + '" style="--pt-bg:' + bg + '" role="img" aria-label="' + esc(alt || '') + '">' + esc(n) + '</span>';
  }
  /** R8: el hub encola tu retrato y el del compañero a 72 px (para la previa del partido), una vez por apertura. */
  function prePt(c) {
    var A = VB.ctx && VB.ctx.actions; if (!c || !A || typeof A.portrait !== 'function') return;
    ['me', 'mate'].forEach(function (w) { var r = ptReq(c, w, 72); if (r) { try { A.portrait(r); } catch (e) { } } });
  }
  var tabsApi = null, subApi = null, rejArm = 0, stayArm = 0, offArm = -1;   // offArm: oferta de mitad de temporada pendiente de confirmar
  var GROUP_OF = { atk: 'Ataque', def: 'Defensa', phys: 'Físico' };
  var TIER_C = ['var(--tier0,#6b6390)', 'var(--tier1,#e08a45)', 'var(--tier2,#cfdbe9)', 'var(--tier3,#ffd23f)'];   // (los tonos de .bd-t de Jugadores)
  var TIER_N = ['Bloqueada', 'Bronce', 'Plata', 'Oro'];

  function C() { return VB.Career; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }
  /** Separadores con diseño (ui.js VB.UI.sep; trozos YA escapados): 'd' rombo, 'v' raya fina, 's' barra, 'c' pastillas. */
  function sp(parts, kind) {
    parts = parts.filter(function (p) { return p !== '' && p != null; });
    return VB.UI && VB.UI.sep ? VB.UI.sep(parts, kind, true) : parts.join(', ');
  }
  var SV = '<span class="sep sep-v"><span class="sr">, </span></span>'; // raya fina suelta (entre trozos que ya son HTML)
  function hex(n) { return '#' + ('000000' + ((n >>> 0) & 0xffffff).toString(16)).slice(-6); }
  function dec(v) { return v == null ? '—' : (Math.round(v * 10) / 10).toFixed(1).replace('.', ','); }
  function snd(k) { try { if (VB.Audio && VB.Audio.ui) VB.Audio.ui(k || 'click'); } catch (e) { } }
  function diffName(k) { return (VB.DIFF && VB.DIFF[k] && VB.DIFF[k].name) || k; }
  /** Nivel del rival en la ficha del partido, dicho como en la pista (nunca «IA»): Fácil → flojo, Normal → parejo, Difícil → duro. */
  function rivLvl(nm) { nm = String(nm || '').replace(/ suave$/, ''); var m = { 'Fácil': 'flojo', 'Normal': 'parejo', 'Difícil': 'duro', 'Experto': 'muy duro' }[nm]; return m ? 'Rival ' + m : ''; }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  // Dificultad de la Carrera (c.diff; CDIFF en career.js, notes/carrera.md §Dificultad). Sin CDIFF (career.js antiguo) no se pinta nada.
  function CD() { return (C() && C().CDIFF) || null; }
  function DKEYS() { return (C() && C().CDIFF_KEYS) || ['easy', 'normal', 'hard', 'expert']; }
  /** Clave de dificultad de la carrera (o de un sello d de historial/palmarés); 'normal' si falta o no existe. */
  function dkey(c, d) {
    var D = CD(), k = d !== undefined ? d : (C().diffOf ? C().diffOf(c) : c && c.diff);
    return D && D[k] ? k : 'normal';
  }
  function dName(k) { var D = CD(); return D && D[k] ? D[k].name : diffName(k); }
  /** ¿La carrera ha usado alguna vez algo que no sea Normal? (si no, Palmarés y Temporadas se quedan como siempre) */
  function diffUsed(c) {
    if (!CD() || !c) return false;
    if (dkey(c) !== 'normal') return true;
    var o = function (x) { return x && x.d && x.d !== 'normal'; };
    return (c.history || []).some(o) || (c.trophies || []).some(o);
  }
  /** Número con coma y sin «,0» (7 → «7», 6.7 → «6,7»). */
  function num1(v) { var t = dec(v); return t.slice(-2) === ',0' ? t.slice(0, -2) : t; }
  function kitSw(k, big) {
    var s = hex(k.shirt), a = hex(k.accent), sh = hex(k.shorts), bg;
    if (k.pattern === 'franjas') bg = 'linear-gradient(180deg,' + s + ' 0 48%,' + a + ' 48% 62%,' + s + ' 62% 68%,' + a + ' 68% 73%,' + sh + ' 73%)';
    else if (k.pattern === 'rayas') bg = 'repeating-linear-gradient(90deg,' + s + ' 0 6px,' + a + ' 6px 8px),' + s;
    else if (k.pattern === 'liso') bg = 'linear-gradient(180deg,' + s + ' 0 72%,' + sh + ' 72%)';
    else bg = 'linear-gradient(160deg,' + s + ' 0 40%,' + a + ' 40% 52%,' + s + ' 52% 72%,' + sh + ' 72%)';
    return '<i class="cr-kit' + (big ? ' big' : '') + '" style="background:' + bg + '" aria-hidden="true"></i>';
  }
  function notaCls(n) { return n >= 8 ? 'n-top' : n >= 7 ? 'n-good' : n >= 6 ? 'n-ok' : n >= 5 ? 'n-meh' : 'n-bad'; }
  /** «del Circuito Regional» / «de la Hiperliga de Playa». */
  function deL(L) { return (L.art === 'el' ? 'del ' : 'de la ') + L.name; }
  function lab(k) { var LB = VB.Prog && VB.Prog.LABEL; return (LB && LB[k] || k).toLowerCase(); }
  /** «+4 sobre el club» / «−3 bajo el club» / «al nivel del club» (desvío de la media del compañero respecto a la del club). */
  function vsClub(d) { return d >= 2 ? '+' + d + ' sobre el club' : d <= -2 ? '−' + (-d) + ' bajo el club' : 'al nivel del club'; }
  /** Desvío con signo: «+4», «−3», «±0». */
  function sgn(d) { return d > 0 ? '+' + d : d < 0 ? '−' + (-d) : '±0'; }
  /** Objetivo en corto para la tabla de Comparar (la frase entera va en la ficha de la oferta). */
  function objShort(t) {
    t = String(t || '');
    if (!t) return '—';
    if (/^Ganar/.test(t)) return 'Campeón';
    if (/^Subir/.test(t)) return 'Ascenso';
    var m = /entre los (\d+) primeros/.exec(t);
    if (m) return 'Top ' + m[1];
    if (/descenso/.test(t)) return 'Salvarse';
    return t.replace(/\s*\(.*\)$/, '');
  }
  /** Ficha corta de un compañero m del club de media clubOvr: línea de pastillas (rol, media y desvío, estilo[, forma]) y una frase
   *  con sus puntos fuertes y flojos (VB.Career.mateProfile). withForm: enseña la forma (solo compañeros de tu plantilla). */
  function mateLine(m, clubOvr, withForm) {
    var pr = C().mateProfile(m), d = pr.ovr - clubOvr, tag = d >= 3 ? 'g' : d <= -3 ? 'r' : '';
    // (el desvío va en su propia pastilla, verde o roja si se nota: antes era una pastilla dentro de la de la media y se salía
    // de la columna de la oferta)
    var chips = [esc(m.role), 'Media ' + pr.ovr, { h: esc(vsClub(d)), c: tag ? 'dv ' + tag : 'dv' }, esc(m.style || '')];
    if (withForm) chips.push('Forma: ' + esc(C().formText(m.form | 0)));
    var h = '<p class="muted" style="margin:2px 0 0">' + sp(chips, 'c') + '</p>';
    var s = pr.strong.length ? 'Fuerte en ' + pr.strong.map(lab).join(', ').replace(/, ([^,]*)$/, ' y $1') : '', w = pr.weak.length ? 'flojo en ' + pr.weak.map(lab).join(', ').replace(/, ([^,]*)$/, ' y $1') : '';
    if (s || w) h += '<p class="muted" style="margin:2px 0 0">' + esc(s ? s + (w ? '; ' + w : '') : w.charAt(0).toUpperCase() + w.slice(1)) + '.</p>';
    return h;
  }

  // =================================================================== estilos
  var CSS = [
    '#career{position:absolute;inset:0;z-index:16;display:flex;justify-content:center;box-sizing:border-box;',
    ' padding:calc(10px + var(--st,0px)) calc(14px + var(--sr,0px)) calc(10px + var(--sbm,0px)) calc(14px + var(--sl,0px));',
    ' background:linear-gradient(90deg,rgba(29,21,48,.95),rgba(29,21,48,.86) 60%,rgba(29,21,48,.7));color:var(--fg,#f7f2ea);font-family:var(--ui);',
    ' opacity:0;transition:opacity .25s ease}',
    '#career.in{opacity:1}',
    '#career[hidden]{display:none}',
    '#career *{box-sizing:border-box}',
    '#career .cr-in{width:min(1000px,100%);height:100%;display:flex;flex-direction:column;gap:8px;min-height:0}',
    // pantallas grandes (index.html le pone zoom:var(--vs) y height:calc(100% / var(--vs))): en el Chrome actual (zoom estándar) el
    // % ya se resuelve sin zoom y la Carrera se quedaba en la mitad de arriba a 2560×1440 (medido: 825 de 1420 px). Alto completo:
    '#app #career .cr-in{height:100%}',
    // a 2560×1440 la cabecera quedaba pegada al borde de arriba: algo de aire en pantallas grandes
    '@media (min-width:1800px) and (min-height:1000px){#career{padding-top:calc(26px + var(--st,0px))}}',
    '#career button{font:800 17px/1.1 var(--display);letter-spacing:.05em;text-transform:uppercase;color:#fff;border:0;border-radius:12px;min-height:44px;padding:0 16px;cursor:pointer;',
    ' background:var(--cel-a);box-shadow:inset 0 0 0 2.5px var(--tk),3px 4px 0 var(--tk);text-shadow:var(--ring1),1.5px 2px 0 var(--tk);transition:transform .12s,box-shadow .12s,background .15s}',
    '#career button:hover{transform:translateY(-1px)}',
    '#career button:active{transform:translateY(2px);box-shadow:inset 0 0 0 2.5px var(--tk),1px 1px 0 var(--tk)}',
    '#career button:focus{outline:none}',
    '#career button:focus-visible,#career button.kf,#career input:focus-visible{outline:none;box-shadow:inset 0 0 0 2.5px var(--tk),inset 0 0 0 5px #ffb238,3px 4px 0 var(--tk)}',
    '#career button.pri{background:var(--pri);box-shadow:inset 0 0 0 2.5px var(--tk),inset 0 4px 0 rgba(255,255,255,.25),4px 5px 0 var(--tk)}',
    '#career button.pri:focus-visible,#career button.pri.kf{box-shadow:inset 0 0 0 2.5px var(--tk),inset 0 0 0 5px #fff,4px 5px 0 var(--tk)}',
    '#career button.warn{background:linear-gradient(180deg,var(--bad) 0 50%,#e0384f 50% 100%)}',
    '#career button[aria-pressed="true"]{background:linear-gradient(180deg,var(--gold) 0 50%,#f2b51c 50% 100%);color:var(--tk);text-shadow:none}',
    '#career .cr-head{display:flex;align-items:center;gap:12px;flex:none}',
    '#career .cr-title{flex:1;min-width:0}',
    '#career .cr-title small{display:block;font:800 12px var(--display);letter-spacing:.3em;text-transform:uppercase;color:var(--gold);text-shadow:var(--ring1)}',
    '#career .cr-title b{display:block;font:900 26px/1.05 var(--display);letter-spacing:.04em;text-transform:uppercase;text-shadow:var(--ring2),2px 3px 0 var(--tk);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#career .cr-ovr{text-align:center;font:900 30px/1 var(--display);color:var(--gold);text-shadow:var(--ring2),2px 3px 0 var(--tk)}',
    '#career .cr-ovr small{display:block;font:800 10px var(--display);letter-spacing:.24em;color:var(--soft);text-shadow:var(--ring1)}',
    '#career .cr-tabs{display:flex;gap:6px;overflow-x:auto;flex:none;padding:2px 4px 6px 2px;scrollbar-width:none}',
    '#career .cr-tabs[hidden]{display:none}',
    // (aviso de que hay más a los lados: desvanecido en los bordes de la fila que se desplaza, solo si no cabe —clase ovf, la pone fitBar—)
    '#career .ovf:not(.tabs),#career .ovf .tb-row{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 14px,#000 calc(100% - 24px),transparent);mask-image:linear-gradient(90deg,transparent 0,#000 14px,#000 calc(100% - 24px),transparent)}',
    // REV-8: .ovf se mide al pintar (con la Carrera aún oculta puede salir 0); VB.Splat.more lo rehace al cambiar de tamaño → .sp-more-x
    '#career .tabs .tb-row.sp-more-x{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent)}',
    '#career .cr-tabs::-webkit-scrollbar{display:none}',
    // (sin ui.js —pruebas—: botones sueltos; con ui.js las barras son el componente común VB.UI.tabs, estilos más abajo)
    '#career .cr-tabs:not(.tabs) button{flex:none;font-size:16px;padding:0 14px}',
    '#career .cr-tabs:not(.tabs) button[aria-selected="true"]{background:var(--pri)}',
    '#career .cr-tabs .dot,#career .cr-sub .dot{display:inline-block;width:9px;height:9px;margin-left:2px;border-radius:50%;background:#ff8040;box-shadow:0 0 0 1.5px var(--tk);vertical-align:2px}',
    // pestañas con el componente común (index.html «MENÚS v2»: .tabs/.tb-row/.tab/.tb-k); #career button pesa más (id): se rehace aquí
    '#career .tabs{margin:0;padding:0;overflow:visible}',
    '#career .tabs .tab{flex:1 0 auto;min-height:40px;padding:6px 12px;border-radius:11px;font:800 15px/1 var(--display);letter-spacing:.08em;color:var(--soft);background:transparent;box-shadow:none;text-shadow:none;transform:none;gap:6px}',
    '#career .tabs .tab:hover:not(.on){background:rgba(255,255,255,.09);color:#fff}',
    '#career .tabs .tab.on{color:var(--tk);background:linear-gradient(180deg,var(--gold) 0 50%,#ffc21a 50% 100%);box-shadow:inset 0 0 0 2px var(--tk),2px 3px 0 var(--tk)}',
    '#career .tabs .tab.kf,#career .tabs .tab:focus-visible{outline:3px solid #fff;outline-offset:1px}',
    '#career .tabs .tb-k{min-height:0;height:30px;min-width:32px;padding:0 7px;border-radius:9px;font:800 13px/1 var(--display);letter-spacing:.04em;color:var(--tk);background:#fff7e8;box-shadow:inset 0 0 0 1.5px var(--tk),0 3px 0 var(--tk);text-shadow:none}',
    '#career .tabs .tb-k:empty,#career .tabs.tb-touch .tb-k{display:none}',
    // segundo nivel (sub-pestañas): la misma barra, más baja y sin pistas de tecla (Q/E cambian el primer nivel; RePág/AvPág y LT/RT el segundo)
    '#career .cr-sub.tabs .tb-row{flex:0 1 auto;max-width:100%;background:rgba(29,21,48,.85);box-shadow:inset 0 0 0 1.5px rgba(29,21,48,.9)}',
    '#career .cr-sub.tabs .tab{flex:0 1 auto;min-width:120px;min-height:36px;font-size:15px;padding:5px 10px}',
    '#career .cr-sub.tabs .tb-k{display:none}',
    '.is-touch #career .tabs .tab,.is-touch #career .cr-sub.tabs .tab{min-height:44px}',
    '#career .cr-body{flex:1;min-height:0;overflow:auto;padding:4px 6px 28px 2px;overscroll-behavior:contain;-webkit-mask-image:linear-gradient(180deg,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(180deg,#000 calc(100% - 28px),transparent)}',
    '#app.cr-on #menu,#app.cr-on .hud-btns{visibility:hidden}',
    '#career .bd-msg{min-height:1.4em;margin:6px 0 0;font:700 13.5px var(--ui);color:var(--gold)}',
    '#career .card{background:linear-gradient(180deg,rgba(58,49,104,.97),rgba(46,39,86,.97) 90px);border-radius:14px;box-shadow:0 0 0 2.5px var(--tk),4px 5px 0 var(--tk);padding:12px 14px;margin:0 0 12px}',
    '#career h3{margin:0 0 8px;font:800 13px var(--display);letter-spacing:.3em;text-transform:uppercase;color:var(--gold);text-shadow:var(--ring1)}',
    '#career p{margin:4px 0;line-height:1.4;color:var(--fg2)}',
    '#career .muted{color:var(--muted);font-size:13.5px}',
    '#career .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}',
    '#career .grow{flex:1}',
    '#career .vs{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center}',
    '#career .team{display:flex;align-items:center;gap:10px;min-width:0}',
    '#career .team.r{flex-direction:row-reverse;text-align:right}',
    '#career .team b{display:block;font:900 22px/1.05 var(--display);text-transform:uppercase;letter-spacing:.03em;text-shadow:var(--ring1),2px 2px 0 var(--tk);overflow:hidden;text-overflow:ellipsis}',
    '#career .team small{display:block;font:600 13px var(--ui);color:var(--soft)}',
    '#career .vs-mid{font:900 26px var(--display);color:var(--gold);text-shadow:var(--ring2)}',
    '#career .cr-kit{flex:none;display:inline-block;width:34px;height:40px;border-radius:9px 9px 6px 6px;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.35),0 0 0 2px var(--tk),2px 3px 0 var(--tk)}',
    '#career .cr-kit.big{width:48px;height:56px}',
    '#career .kit-mini{width:16px;height:18px;border-radius:5px 5px 3px 3px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),0 0 0 1.5px var(--tk);vertical-align:-3px;margin-right:6px}',
    '#career .acts{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}',
    '#career .acts button{flex:1 1 180px}',
    '#career .nota{flex:none;display:grid;place-items:center;width:64px;height:64px;border-radius:50%;font:900 28px var(--display);color:#fff;text-shadow:var(--ring2);box-shadow:0 0 0 2.5px var(--tk),3px 4px 0 var(--tk)}',
    '#career .nota span{display:block;text-align:center;line-height:.9}',
    '#career .nota small{display:block;font:800 11px var(--display);letter-spacing:.1em;margin-top:3px}',
    '#career .n-top{background:#2fbf71}#career .n-good{background:#6cc24a}#career .n-ok{background:#d9a520}#career .n-meh{background:#e07b2b}#career .n-bad{background:#d8364a}',
    '#career .tag{display:inline-block;padding:3px 9px;border-radius:999px;font:800 12px var(--display);letter-spacing:.12em;text-transform:uppercase;background:var(--tp2);box-shadow:0 0 0 1.5px var(--tk);margin:2px 4px 2px 0}',
    // (leyenda de la Liga en contorno, con el mismo tono que el borde de la fila: verde asciende, amarillo Open, rojo desciende)
    '#career .tag.g{background:rgba(75,224,160,.18);box-shadow:inset 0 0 0 2px var(--ok);color:#fff}#career .tag.y{background:rgba(255,210,63,.18);box-shadow:inset 0 0 0 2px var(--gold);color:#fff}#career .tag.r{background:rgba(255,90,110,.18);box-shadow:inset 0 0 0 2px var(--bad);color:#fff}',
    '#career .chip.dv.g{background:#2f8f5a;color:#fff}#career .chip.dv.r{background:var(--bad-d);color:#fff}',
    // pista: colores del club (camiseta, segundo color y líbero)
    '#career .cr-dots{display:inline-flex;gap:4px;vertical-align:-3px}#career .cr-dot{display:inline-block;width:16px;height:16px;border-radius:50%;box-shadow:0 0 0 1.5px var(--tk)}',
    '#career .cf>.card .seg button{min-height:44px}',
    '#career table{width:100%;border-collapse:collapse;font:600 14px var(--ui)}',
    '#career th{font:800 11px var(--display);letter-spacing:.18em;text-transform:uppercase;color:var(--muted);text-align:right;padding:4px 6px}',
    '#career td{padding:7px 6px;text-align:right;border-top:1px solid var(--sep);font-variant-numeric:tabular-nums}',
    '#career th.l,#career td.l{text-align:left}',
    '#career .nw{white-space:nowrap}',
    '#career td.club{text-align:left;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:0;width:50%}',
    '#career button.cw-tl-b{all:unset;cursor:pointer;font:inherit;color:inherit;min-height:32px;line-height:32px;border-radius:6px;padding:0 2px}#career button.cw-tl-b:hover{text-decoration:underline}#career button.cw-tl-b:focus-visible,#career button.cw-tl-b.kf{box-shadow:inset 0 0 0 2px #ffb238}',
    '#career tr.me td{background:rgba(255,128,64,.22)}',
    '#career tr.up td:first-child{box-shadow:inset 4px 0 0 var(--ok)}',
    '#career tr.cup td:first-child{box-shadow:inset 4px 0 0 var(--gold)}',
    '#career tr.down td:first-child{box-shadow:inset 4px 0 0 var(--bad)}',
    '#career td.pts{font:900 17px var(--display);color:var(--gold)}',
    '#career .lg-sw{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}',
    '#career .lg-sw button{font-size:14px;min-height:44px;padding:0 10px}',
    // pista: países por continente al crear; en Clasificación, en el móvil, una sola fila que se desliza
    '#career .cc-reg{margin:6px 0 4px;font:800 11px var(--display);letter-spacing:.16em;text-transform:uppercase}',
    '@media (max-width:900px){#career .cc-row{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}#career .cc-row::-webkit-scrollbar{display:none}#career .cc-row button{flex:0 0 auto}}',
    '#career .cal{display:grid;gap:6px}',
    '#career .cal-r{display:grid;grid-template-columns:3.2em minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 8px;border-radius:10px;background:rgba(0,0,0,.18)}',
    '#career .cal-r.next{background:rgba(255,128,64,.25);box-shadow:inset 0 0 0 2px #ff8040}',
    '#career .cal-r b{font:900 15px var(--display);letter-spacing:.06em;color:var(--muted)}',
    '#career .cal-r .res{font:800 15px var(--display);letter-spacing:.06em}',
    '#career span.w{color:#4be0a0}#career span.l{color:#ff7a8a}',   // (span: th.l / td.l son «alineado a la izquierda», no derrota)
    '#career .grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}',
    '#career .attr{display:grid;grid-template-columns:minmax(0,7.4em) minmax(0,1fr) 2.2em 60px;gap:8px;align-items:center;min-height:44px}',
    '#career .attr .bar{height:10px;border-radius:6px;background:rgba(0,0,0,.4);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);overflow:hidden}',
    '#career .attr .bar i{display:block;height:100%;background:var(--t0)}',
    '#career .attr b{font:900 18px var(--display);text-align:right}',
    '#career .attr button{min-height:44px;padding:0 6px;font:800 18px/1 var(--ui);letter-spacing:0;text-shadow:none;text-transform:uppercase}',
    '#career .xp{height:10px;border-radius:6px;background:rgba(0,0,0,.4);overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);margin:6px 0}',
    '#career .xp i{display:block;height:100%;background:linear-gradient(90deg,var(--gold),#ff8040)}',
    '#career .bdg{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}',
    '#career .bd{display:grid;grid-template-columns:42px minmax(0,1fr);gap:8px;align-items:center;text-align:left;text-transform:none;letter-spacing:0;font:600 13px/1.25 var(--ui);padding:8px 10px;min-height:64px}',
    '#career .bd .ic{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:rgba(0,0,0,.35);box-shadow:0 0 0 2px var(--tk)}',
    '#career .bd .ic svg{width:28px;height:28px}',
    '#career .bd strong{display:block;font:800 16px var(--display);letter-spacing:.04em;text-transform:uppercase}',
    '#career .bd .pg{display:block;height:6px;border-radius:4px;background:rgba(0,0,0,.4);overflow:hidden;margin-top:4px}',
    '#career .bd .pg i{display:block;height:100%;background:var(--gold)}',
    '#career .bd.lock{opacity:.6}',
    '#career .bd[aria-pressed="true"]{background:linear-gradient(180deg,rgba(255,210,63,.32),rgba(255,160,40,.22));color:#fff;text-shadow:var(--ring1)}',
    '#career .bd[aria-pressed="true"] strong::after{content:"equipada";margin-left:6px;padding:1px 6px;border-radius:999px;font:800 10.5px var(--ui);background:var(--gold);color:var(--tk);box-shadow:0 0 0 1.5px var(--tk);vertical-align:.1em}',
    '#career .new{animation:crPop .5s cubic-bezier(.2,1.4,.4,1) both}',
    '@keyframes crPop{from{transform:scale(.85);opacity:0}to{transform:none;opacity:1}}',
    '#career .offer{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--sep)}',
    '#career .offer:first-of-type{border-top:0}',
    '#career .meter{height:12px;border-radius:7px;background:rgba(0,0,0,.4);overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}',
    '#career .meter i{display:block;height:100%}',
    // química con nombre (S3 C5): marcas de nivel a 30, 60 y 90 sobre el medidor
    '#career .meter{position:relative}#career .meter i.mk{position:absolute;top:0;bottom:0;width:2px;height:auto;background:rgba(29,21,48,.85);box-shadow:1px 0 0 rgba(255,255,255,.18)}',
    // B2: retratos (ui.js portraitHTML, clase base .pt de index.html) y escudos (career-world-ui.js crestSVG)
    '#career .cr-head .pt.cr-pt{width:44px;height:44px;border-radius:11px;box-shadow:0 0 0 2px var(--tk),2px 3px 0 var(--tk)}',
    '#career .cr-head .pt-ph.cr-pt{font-size:19px}',
    '#career .cr-hcr{flex:none;display:flex;align-items:center}',
    '#career .cr-ptw{position:relative;flex:none;display:inline-block;margin:0 6px 6px 0}',
    '#career .pt.cr-pt88{width:88px;height:88px;border-radius:16px;box-shadow:0 0 0 2.5px var(--tk),3px 4px 0 var(--tk)}',
    '#career .pt-ph.cr-pt88{font-size:34px}',
    '#career .cr-ptc{position:absolute;right:-9px;bottom:-9px;display:flex}',
    '#career .pt.cr-pt72{width:72px;height:72px;border-radius:14px;box-shadow:0 0 0 2.5px var(--tk),3px 4px 0 var(--tk)}',
    '#career .pt-ph.cr-pt72{font-size:28px}',
    '#career td.club .cw-crest-m,#career .cal-r .cw-crest-m{margin-right:6px;vertical-align:-6px}',
    '#career .team .cw-crest,#career .row>.cw-crest{flex:none}',
    // crear
    '#career .cf{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:12px 18px;align-items:start}',
    '#career .cf>.card{grid-column:1/-1;margin:0}',
    '#career .cf-col{display:grid;gap:12px;min-width:0}',
    '#career .cf label{display:block;font:800 13px var(--display);letter-spacing:.24em;text-transform:uppercase;color:var(--gold);text-shadow:var(--ring1);margin-bottom:6px}',
    '#career .cf input{width:100%;min-height:48px;border-radius:12px;border:0;padding:0 14px;font:700 20px var(--ui);color:#fff;background:rgba(0,0,0,.35);box-shadow:inset 0 0 0 2.5px var(--tk),inset 0 0 0 4px rgba(255,255,255,.08)}',
    '#career .seg{display:flex;gap:8px;flex-wrap:wrap}',
    '#career .seg button{flex:1 1 0;min-width:64px}',
    '#career .roles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}',
    '#career .roles button{display:block;text-align:left;padding:10px 12px;min-height:84px}',
    '#career .roles button small{display:block;margin-top:4px;font:600 12.5px var(--ui);letter-spacing:0;text-transform:none;color:inherit;opacity:.9}',
    '#career .stp{display:flex;align-items:center;gap:10px}',
    '#career .stp b{min-width:2.4em;text-align:center;font:900 32px var(--display);color:var(--gold);text-shadow:var(--ring2)}',
    '#career .stp button{width:52px;padding:0;font-size:26px}',
    // (auto-fill con 128 px por casilla: con 5 columnas fijas, en columnas estrechas quedaba «Colocación25» pegado)
    '#career .prev{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px 14px;font:600 12.5px var(--ui);color:var(--soft)}',
    '#career .prev span{display:flex;justify-content:space-between;gap:10px;min-width:0}',
    '#career .prev b{flex:none}',
    '#career .prev b{color:#fff}',
    '#career .bench{margin-top:8px;padding:8px 10px;border-radius:12px;background:rgba(224,123,43,.18);box-shadow:inset 0 0 0 2px #e07b2b}',
    '#career .bench p{margin:0}',
    '#career .fact b .mline{display:block;margin-top:3px}',
    '#career .confirm{margin-top:10px;padding:10px;border-radius:12px;background:rgba(168,40,58,.25);box-shadow:inset 0 0 0 2px var(--bad)}',
    // gestión (v2): sub-pestañas, fichas de oferta, bandeja, entrenamiento
    '#career .cr-sub{display:flex;gap:6px;overflow-x:auto;flex:none;padding:0 4px 4px 2px;scrollbar-width:none}',
    '#career .cr-sub::-webkit-scrollbar{display:none}',
    '#career .cr-sub[hidden]{display:none}',
    '#career .cr-sub:not(.tabs) button{flex:none;font-size:14px;min-height:44px;padding:0 12px;border-radius:999px;background:rgba(58,49,104,.97);text-shadow:var(--ring1)}',
    '#career .cr-sub:not(.tabs) button[aria-selected="true"]{background:linear-gradient(180deg,var(--gold) 0 50%,#f2b51c 50% 100%);color:var(--tk);text-shadow:none}',
    '#career .stars{color:var(--gold);letter-spacing:.08em;text-shadow:var(--ring1);white-space:nowrap}',
    '#career .stars .off{color:rgba(255,255,255,.22)}',
    '#career .fact{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:8px 0}',
    '#career .fact div{padding:7px 10px;border-radius:10px;background:rgba(0,0,0,.2);min-width:0}',
    '#career .fact small{display:block;font:800 10.5px var(--display);letter-spacing:.2em;text-transform:uppercase;color:var(--muted)}',
    '#career .fact b{display:block;font:700 15px/1.25 var(--ui);color:#fff;overflow-wrap:anywhere}',
    '#career .bigname{font:900 24px/1.05 var(--display);text-transform:uppercase;letter-spacing:.03em;margin:0;text-shadow:var(--ring1),2px 2px 0 var(--tk)}',
    '#career .cr-mn{font:800 17px var(--display);text-transform:uppercase}',
    '#career .msg{padding:9px 10px;border-radius:10px;background:rgba(0,0,0,.18);margin:0 0 8px}',
    '#career .msg.unread{background:rgba(255,128,64,.18);box-shadow:inset 3px 0 0 #ff8040}',
    '#career .msg b{display:block;font:800 15.5px var(--display);letter-spacing:.03em;text-transform:uppercase}',
    '#career .msg p{margin:3px 0 0}',
    '#career .msg small{font:700 11.5px var(--ui);color:var(--muted)}',
    '#career .tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}',
    '#career .tgrid button{display:block;text-align:left;padding:8px 12px;min-height:64px}',
    '#career .tgrid button small{display:block;margin-top:4px;font:600 12.5px var(--ui);letter-spacing:0;text-transform:none;opacity:.9}',
    '#career .pbar{display:grid;grid-template-columns:minmax(0,6.5em) minmax(0,1fr) 3.4em;gap:8px;align-items:center;margin:6px 0}',
    '#career .pbar .bar{height:10px;border-radius:6px;background:rgba(0,0,0,.4);overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}',
    '#career .pbar .bar i{display:block;height:100%;background:#4be0a0}',
    '#career .pbar b{font:800 14px var(--display);text-align:right}',
    // sesiones de entrenamiento (Partido): puntos de sesiones, filas de ejercicio con «Jugar» y «Rápido», última sesión y pelea por el puesto
    '#career .tr-dots{display:inline-flex;gap:5px;vertical-align:-2px}#career .tr-dots i{display:inline-block;width:13px;height:13px;border-radius:50%;background:rgba(0,0,0,.35);box-shadow:inset 0 0 0 2px var(--gold)}#career .tr-dots i.on{background:var(--gold);box-shadow:0 0 0 1.5px var(--tk)}',
    '#career .tr-left{font:800 12px var(--ui);letter-spacing:0;text-transform:none;color:var(--soft)}',
    '#career .tr-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:6px 12px;margin-top:8px}',
    '#career .tr-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px;align-items:center;padding:4px 6px 4px 10px;border-radius:10px;background:rgba(0,0,0,.2)}',
    '#career .tr-n b{display:block;font:800 15px var(--display);letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#career .tr-n small{display:block;font:600 12px var(--ui);color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#career .tr-row button{min-height:40px;padding:0 12px;font-size:14px}',
    '.is-touch #career .tr-row button{min-height:44px}',
    '#career .tr-last{margin-top:8px;font-size:13.5px}#career .tr-up{color:#4be0a0}',
    '#career .tr-fight{margin-top:6px;font-size:13.5px}#career .tr-why{margin-top:6px;font:700 13.5px var(--ui);color:#ffb070}',
    // Plan del entrenador (P6, 15-nov-2026): tira de enfoque (5 botones, «Recomendado»), 3 casillas de sesión (se apilan en el móvil),
    // letras de nota (.gr), barra de fatiga, «Simular jornada» y «Entreno automático»
    '#career .pl-focus{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:4px 0 6px}',
    '#career .pl-focus button{min-height:48px;padding:4px 6px;font-size:14px;letter-spacing:.03em;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}',
    '#career .pl-focus button small{font:800 9.5px var(--ui);letter-spacing:.06em;color:var(--gold);text-shadow:var(--ring1)}',
    '#career .pl-focus button[aria-pressed="true"] small{color:var(--tk);text-shadow:none}',
    '#career .pl-slots{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,232px),1fr));gap:8px;margin-top:8px}',
    '#career .pl-s{position:relative;display:flex;flex-direction:column;gap:6px;padding:10px 10px 10px 12px;border-radius:12px;background:rgba(0,0,0,.24);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.08);min-width:0}',
    '#career .pl-s.cur{background:linear-gradient(160deg,rgba(255,178,56,.2),rgba(0,0,0,.22) 70%);box-shadow:inset 0 0 0 2px var(--gold)}',
    '#career .pl-s.done{opacity:.82}',
    '#career .pl-k{display:flex;align-items:center;gap:8px;font:800 11px var(--display);letter-spacing:.2em;text-transform:uppercase;color:var(--muted)}',
    '#career .pl-s.cur .pl-k{color:var(--gold)}',
    '#career .pl-k .tag{margin:0 0 0 auto;letter-spacing:.08em}',
    '#career .pl-n{display:flex;align-items:center;gap:10px;min-width:0}',
    '#career .pl-n>span:not(.gr){min-width:0;flex:1}',
    '#career .pl-n b{display:block;font:900 18px/1.05 var(--display);letter-spacing:.03em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#career .pl-n small{display:block;font:600 12.5px/1.3 var(--ui);color:var(--soft)}',
    '#career .pl-b{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}',
    '#career .pl-b button{min-height:42px;padding:0 6px;font-size:14px;letter-spacing:.03em}',
    '#career .pl-b.one{grid-template-columns:minmax(0,1fr)}',
    '.is-touch #career .pl-b button{min-height:44px}',
    '#career .gr{flex:none;display:inline-grid;place-items:center;min-width:40px;height:40px;padding:0 4px;border-radius:10px;font:900 20px/1 var(--display);color:#fff;text-shadow:var(--ring1);box-shadow:0 0 0 2px var(--tk),2px 3px 0 var(--tk)}',
    '#career .gr.sm{min-width:28px;height:24px;border-radius:7px;font-size:14px;box-shadow:0 0 0 1.5px var(--tk)}',
    '#career .gr-ap,#career .gr-a{background:#2fbf71}#career .gr-b{background:#7cbf3a}#career .gr-c{background:#d9a520}#career .gr-d{background:#e07b2b}#career .gr-f{background:#d8364a}#career .gr-n{background:rgba(255,255,255,.14);color:var(--soft)}',
    '#career .pl-foot{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;align-items:center;margin-top:10px}',
    '#career .pl-foot .meter{grid-column:1/-1}',
    '#career .pl-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}',
    '#career .pl-acts button{flex:1 1 200px}',
    '#career .pl-acts button[data-act="tr-auto"]::before{content:"";display:inline-block;width:14px;height:14px;margin-right:8px;border-radius:4px;vertical-align:-1px;box-shadow:inset 0 0 0 2px currentColor}',
    '#career .pl-acts button[data-act="tr-auto"][aria-pressed="true"]::before{background:var(--tk);box-shadow:inset 0 0 0 2px var(--tk),inset 0 0 0 4px var(--gold)}',
    '@media (max-width:480px){#career .pl-focus{grid-template-columns:repeat(3,minmax(0,1fr))}}',
    // prueba con partidillo (P4): previa (club, «1 set a 15» con petos, 3 objetivos, «Saltar a la pista» / «Simular») y resultado
    '#career .tp-hero{position:relative;overflow:hidden;display:flex;align-items:center;gap:14px;margin:-12px -14px 10px;padding:16px 14px 14px;border-radius:14px 14px 0 0;',
    ' background:linear-gradient(115deg,var(--tpc,#3a3168) 0 46%,rgba(29,21,48,.0) 46.2%),linear-gradient(180deg,rgba(29,21,48,.55),rgba(29,21,48,.95));box-shadow:inset 0 -2.5px 0 var(--tk)}',
    '#career .tp-hero::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 22px,rgba(255,255,255,.05) 22px 24px);pointer-events:none}',
    '#career .tp-hero>*{position:relative;z-index:1}',
    '#career .tp-hero small{display:block;font:800 11.5px var(--display);letter-spacing:.3em;text-transform:uppercase;color:var(--gold);text-shadow:var(--ring1)}',
    '#career .tp-hero b{display:block;font:900 clamp(26px,6.4vw,38px)/1 var(--display);letter-spacing:.03em;text-transform:uppercase;text-shadow:var(--ring2),3px 3px 0 var(--tk);overflow-wrap:anywhere}',
    '#career .tp-hero span.muted{display:block;margin-top:4px;color:#e8e2f6;text-shadow:var(--ring1)}',   // (con contorno: en el móvil la 2.ª línea cae sobre la cuña del color del club, que puede ser claro)
    '#career .tp-eye{font:800 15px var(--ui);color:#fff;margin:2px 0 8px}',
    '#career .tp-fmt{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:0 0 6px;font:900 20px var(--display);letter-spacing:.04em;text-transform:uppercase}',
    '#career .tp-fmt .sep{opacity:.8}',
    '#career .tp-bibs{display:inline-flex;gap:6px;vertical-align:middle}',
    '#career .tp-bib{display:inline-block;width:26px;height:30px;border-radius:9px 9px 5px 5px;box-shadow:0 0 0 2px var(--tk),2px 2px 0 var(--tk);',
    ' -webkit-mask:radial-gradient(circle at 50% 0,transparent 6px,#000 6.5px);mask:radial-gradient(circle at 50% 0,transparent 6px,#000 6.5px)}',
    '#career .tp-goals{list-style:none;margin:6px 0 4px;padding:0;display:grid;gap:6px}',
    '#career .tp-goals li{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:11px;background:rgba(0,0,0,.24);box-shadow:inset 3px 0 0 var(--gold);font:800 16px var(--display);letter-spacing:.03em;text-transform:uppercase}',
    '#career .tp-goals li i{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;font:900 14px var(--display);font-style:normal;color:var(--tk);background:var(--gold);box-shadow:0 0 0 1.5px var(--tk)}',
    '#career .tp-acts{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:10px;margin-top:12px}',
    '#career .tp-acts button{min-height:56px}',
    '#career .tp-acts button.pri{font-size:21px}',
    '#career .tp-acts small{display:block;font:700 12px var(--ui);letter-spacing:0;text-transform:none;opacity:.9}',
    '@media (max-width:480px){#career .tp-acts{grid-template-columns:minmax(0,1fr)}}',
    // teléfono apaisado: los botones justo bajo la cabecera del club (como .offer-full), el resto debajo
    '@media (max-height:420px) and (max-aspect-ratio:5/4){#career .card.tp{display:flex;flex-direction:column}#career .tp-hero{order:-2;padding:10px 14px 10px;gap:10px}#career .tp-hero b{font-size:24px}#career .tp-acts{order:-1;margin:0 0 8px}#career .tp-acts button{min-height:48px}#career .tp-goals li{padding:5px 10px;font-size:15px}}',
    '#career .tp-res .row{flex-wrap:nowrap;align-items:center}',
    '#career .tp-res .bigname{font-size:26px}',
    '#career .et-l{flex:none;display:grid;place-items:center;align-content:center;width:72px;height:72px;border-radius:18px;color:#fff;box-shadow:0 0 0 2.5px var(--tk),3px 4px 0 var(--tk)}',
    '#career .et-l b{font:900 36px/.9 var(--display);text-shadow:var(--ring2)}#career .et-l small{font:800 11px var(--display);letter-spacing:.12em;margin-top:3px}',
    '#career .l-a{background:linear-gradient(160deg,#3bd47f,#1f9c58)}#career .l-b{background:linear-gradient(160deg,#8fd14a,#5c9e28)}#career .l-c{background:linear-gradient(160deg,#f0bd2e,#c48a12)}#career .l-d{background:linear-gradient(160deg,#ec5a5a,#b52c3e)}',
    '#career .et-goals{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
    '#career .et-goals span{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font:700 13px var(--ui);background:rgba(0,0,0,.25);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.18)}',
    '#career .et-goals span.ok{box-shadow:inset 0 0 0 2px var(--ok)}#career .et-goals span.no{box-shadow:inset 0 0 0 2px var(--bad)}',
    '#career .et-goals i{font-style:normal;font-weight:900}#career .et-goals .ok i{color:#4be0a0}#career .et-goals .no i{color:#ff7a8a}',
    '#career .et-goals .sr,#end .et-goals .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}',
    '#career .mate{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--sep)}',
    '#career .mate:first-of-type{border-top:0}',
    '#career .pick-acts{display:flex;gap:10px;flex-wrap:wrap}',
    '#career .pick-acts button{flex:1 1 200px}',
    '#career .note{min-height:1.4em;margin:6px 0 0;font:700 13.5px var(--ui);color:var(--gold)}',
    '#career td button{min-height:40px;font-size:13px;padding:0 10px}',
    // dificultad: 4 botones en 2 columnas (crear) y el botón pequeño «Cambiar» de Partido
    '#career .roles.diffs{grid-template-columns:repeat(2,minmax(0,1fr))}',
    '#career .roles.diffs button{min-height:64px}',
    '#career .dh{display:none;margin:6px 0 0}',
    '#career button.lnk{min-height:32px;padding:0 10px;font-size:13px;border-radius:9px;margin-left:8px;vertical-align:middle}',
    '#career button.lnk.sp-btn{margin-left:14px}',
    '#career p.cr-dif{display:flex;align-items:center;flex-wrap:wrap;gap:4px 14px;margin-bottom:6px}',
    '#career p.cr-dif>button.lnk{margin-left:0}',
    '.is-touch #career button.lnk{min-height:44px}',
    // pantallas bajas (teléfono apaisado)
    '@media (max-height:520px){',
    ' #career .cr-in{gap:5px}',
    ' #career .cr-title b{font-size:20px}',
    ' #career .cr-title small{font-size:10.5px;letter-spacing:.22em}',
    ' #career .cr-ovr{font-size:24px}',
    ' #career .cr-tabs{padding-bottom:4px}',
    ' #career .cr-tabs button{font-size:14.5px;padding:0 11px}',
    ' #career .card{padding:9px 11px;margin-bottom:9px}',
    ' #career .team b{font-size:18px}',
    ' #career .cr-kit.big{width:38px;height:44px}',
    ' #career .team .cw-crest{width:40px;height:45px}',   // (escudo del VS al tamaño de la muestra de antes: la tarjeta no crece)
    ' #career .nota{width:54px;height:54px;font-size:24px}',
    ' #career .roles button{min-height:70px}',
    ' #career .cr-sub{padding-bottom:3px}',
    ' #career .cr-head button{min-height:44px}',
    ' #career .tabs .tb-row{padding:2px}',
    ' #career .bigname{font-size:20px}',
    ' #career .fact{gap:6px;margin:6px 0}',
    ' #career .fact div{padding:5px 8px}',
    '}',
    // teléfono apaisado (≤ 420 px de alto): «‹ Jugar» y la media a la izquierda de la barra de apartados, en la misma fila (sin el
    // título: el nombre y el club salen en las tarjetas). Antes: cabecera + 2 filas de pestañas dejaban ~210 px de contenido
    // (móvil apaisado 18-nov-2026: lo lleva PH_CSS con html.ph; esto queda para ventanas bajas y estrechas)
    '@media (max-height:420px) and (max-aspect-ratio:5/4){',
    ' #career .cr-in{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);gap:5px 8px}',
    ' #career .cr-head{grid-column:1;grid-row:1;gap:8px}',
    ' #career .cr-head .cr-title{display:none}',
    ' #career .cr-head .cr-ovr{font-size:20px}',
    ' #career .cr-head .pt.cr-pt{width:36px;height:36px;border-radius:9px}',
    ' #career .cr-head .pt-ph.cr-pt{font-size:16px}',
    ' #career .cr-head .cr-hcr{display:none}',
    ' #career .cr-in:has(>.cr-tabs[hidden]) .cr-head .cr-hcr{display:flex}',
    ' #career .pt.cr-pt88{width:72px;height:72px}',
    ' #career .pt.cr-pt72{width:56px;height:56px;border-radius:12px}',
    ' #career .cr-head .cr-ovr small{font-size:11px;letter-spacing:.08em}',
    ' #career .cr-tabs{grid-column:2;grid-row:1;padding:0}',
    ' #career .cr-sub{grid-column:1/-1;grid-row:2;padding:0}',
    ' #career .cr-body{grid-column:1/-1;grid-row:3}',
    ' #career .cr-in:has(>.cr-tabs[hidden]) .cr-head{grid-column:1/-1}',
    ' #career .cr-in:has(>.cr-tabs[hidden]) .cr-head .cr-title{display:block}',
    ' #career .card.offer-full{display:flex;flex-direction:column}',
    ' #career .card.offer-full>.row{order:-2}',
    ' #career .card.offer-full>.acts{order:-1;margin:8px 0 4px}',
    ' #career .offer-x{display:flex;flex-direction:column}',
    ' #career .offer-x>.row{order:-2}',
    ' #career .offer-x>.acts{order:-1;margin:6px 0 4px}',
    // (a 667×375 no caben las cuatro ayudas: se ve la del nivel elegido debajo, en una línea)
    ' #career .roles.diffs button{min-height:48px}',
    ' #career .roles.diffs button small{display:none}',
    ' #career .dh{display:block}',
    '}',
    '.is-touch #career td button{min-height:44px}',
    '@media (max-width:700px){',
    ' #career .grid2,#career .cf{grid-template-columns:minmax(0,1fr)}',
    ' #career .roles{grid-template-columns:minmax(0,1fr)}',
    ' #career .roles button{min-height:56px}',
    ' #career .prev{grid-template-columns:repeat(2,minmax(0,1fr))}',
    ' #career .roles.diffs{grid-template-columns:repeat(2,minmax(0,1fr))}',
    ' #career td.hide-s,#career th.hide-s{display:none}',
    '}',
    '@media (prefers-reduced-motion:reduce){#career,#career *{transition:none!important;animation:none!important}}',
    // Hoja final de un partido de Carrera en teléfonos (≤ 420 px de alto; main.js marca #end.career en careerEndSheet): con la nota,
    // la XP, la subida de nivel y las insignias, «Menú principal» quedaba fuera a 667×375 (hoja de 424 px en 341). Sin «Jugada más
    // larga» (la Carrera ya da la nota) y los dos botones en una fila (el largo en dos líneas): cabe entera (350 en 341, el
    // botón entero a la vista; medido en notes/carrera.md).
    '@media (max-height:420px){',
    ' #end.career .end-rec>span{display:none}',
    ' #end.career .end-xp,#end.career .end-bd{margin-top:2px}',
    ' #end.career .end-sets{margin-top:4px}',
    ' #end.career .row-btn{display:flex;gap:8px;margin-top:8px}',
    ' #end.career .row-btn button{flex:1 1 0;min-width:0;padding:4px 8px;white-space:normal;line-height:1.05;font-size:14px;letter-spacing:.03em}',
    ' #end.career #btnAgain{flex-grow:1.25}',
    // (la hoja queda más baja que la columna de estadísticas: sin este alto mínimo «Ver celebración», abajo a la derecha, pisaba «Mejor racha»; con insignias ya crece sola)
    ' #end.career .sheet{min-height:min(334px,100%)}',
    '}',
    // Hoja final del partidillo de prueba (main.js trialEndSheet, #end.career.trial): letra grande con la nota, veredicto y los 3
    // objetivos con su marca; sin las líneas de récord de Partido rápido
    '#end.trial #endRecord>span,#end.trial #endStats{display:none}',
    '#end .end-trialbox{margin:10px 0 6px}',
    '#end .end-trial{display:flex;align-items:center;gap:14px;width:100%;margin:10px 0 2px;text-align:left}',
    '#end .end-trial .et-l{flex:none;display:grid;place-items:center;align-content:center;width:84px;height:84px;border-radius:20px;color:#fff;box-shadow:0 0 0 3px var(--tk),4px 5px 0 var(--tk);animation:etPop .6s .25s cubic-bezier(.2,1.5,.4,1) both}',
    '#end .end-trial .et-l b{font:900 44px/.9 var(--display);text-shadow:var(--ring2),2px 3px 0 var(--tk)}',
    '#end .end-trial .et-l small{font:800 12px var(--display);letter-spacing:.1em;margin-top:4px}',
    '#end .end-trial .et-t strong{display:block;font:900 22px/1.05 var(--display);letter-spacing:.04em;text-transform:uppercase;text-shadow:var(--ring1)}',
    '#end .end-trial .et-t span{display:block;margin-top:3px;font:600 14px/1.3 var(--ui);color:var(--fg2,#e9e1f4)}',
    '#end .end-trial.pass .et-t strong{color:#4be0a0}#end .end-trial.fail .et-t strong{color:#ff9aa6}',
    '#end .l-a{background:linear-gradient(160deg,#3bd47f,#1f9c58)}#end .l-b{background:linear-gradient(160deg,#8fd14a,#5c9e28)}#end .l-c{background:linear-gradient(160deg,#f0bd2e,#c48a12)}#end .l-d{background:linear-gradient(160deg,#ec5a5a,#b52c3e)}',
    '#end .et-goals{display:flex;flex-wrap:wrap;gap:6px;width:100%;margin-top:8px}',
    '#end .et-goals>span{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font:700 13px var(--ui);text-transform:none;letter-spacing:0;background:rgba(0,0,0,.25);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.18)}',
    '#end .et-goals>span.ok{box-shadow:inset 0 0 0 2px #4be0a0}#end .et-goals>span.no{box-shadow:inset 0 0 0 2px #ff5a6e}',
    '#end .et-goals i{font-style:normal;font-weight:900;margin-right:3px}#end .et-goals small{margin-left:4px}#end .et-goals .ok i{color:#4be0a0}#end .et-goals .no i{color:#ff7a8a}',
    '@keyframes etPop{from{transform:scale(.4) rotate(-12deg);opacity:0}to{transform:none;opacity:1}}',
    '#end .end-trial .et-t{min-width:0}#end .end-trial{align-items:flex-start}',
    '@media (max-height:420px){#end.trial .end-sets{display:none}#end .end-trialbox{margin:4px 0 2px}#end .end-trial{margin:0;gap:10px}#end .end-trial .et-l{width:52px;height:52px;border-radius:14px;box-shadow:0 0 0 2.5px var(--tk),3px 3px 0 var(--tk)}#end .end-trial .et-l b{font-size:28px}#end .end-trial .et-l small{font-size:10px;margin-top:2px}',
    ' #end .end-trial .et-t strong{font-size:16px}#end .end-trial .et-t span{font-size:12px;margin-top:1px}#end .et-goals{margin-top:3px;gap:3px 4px}#end .et-goals>span{padding:1px 7px;font-size:11.5px}}',    // Hoja final de una sesión de entrenamiento de la Carrera (ui.js gymEndShow con g.careerDrill): letra grande (.cdr-g), «Récord:
    // B → A», barra del atributo que se llena de prog0 a prog (+1 si sube), fatiga y «¡Primera vez! +50 %»
    '#gymEnd .cdr-g{display:grid;place-items:center;align-content:center;width:76px;height:76px;border-radius:18px;color:#fff;box-shadow:0 0 0 3px var(--tk),4px 5px 0 var(--tk);animation:etPop .6s .2s cubic-bezier(.2,1.5,.4,1) both}',
    '#gymEnd .cdr-g b{font:900 40px/.9 var(--display);text-shadow:var(--ring2),2px 3px 0 var(--tk)}#gymEnd .cdr-g small{font:800 10.5px var(--display);letter-spacing:.14em;margin-top:3px}',
    '#gymEnd .gr-ap,#gymEnd .gr-a{background:linear-gradient(160deg,#3bd47f,#1f9c58)}#gymEnd .gr-b{background:linear-gradient(160deg,#8fd14a,#5c9e28)}#gymEnd .gr-c{background:linear-gradient(160deg,#f0bd2e,#c48a12)}#gymEnd .gr-d{background:linear-gradient(160deg,#f08a3a,#c25a17)}#gymEnd .gr-f{background:linear-gradient(160deg,#ec5a5a,#b52c3e)}',
    '#gymEnd .cdr-bar{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;margin:2px 0}',
    '#gymEnd .cdr-bar>span:first-child{font:800 14px var(--display);letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}',
    '#gymEnd .cdr-bar .bar{position:relative;height:12px;border-radius:7px;background:rgba(0,0,0,.45);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);overflow:hidden}',
    '#gymEnd .cdr-bar .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:7px}',
    '#gymEnd .cdr-bar .bar i.b0{background:rgba(255,255,255,.35)}',
    '#gymEnd .cdr-bar .bar i.b1{background:linear-gradient(90deg,#ffd23f,#4be0a0);width:var(--to);animation:cdrFill 1.1s .45s cubic-bezier(.3,.8,.3,1) both}',
    '#gymEnd .cdr-bar b{font:900 15px var(--display);color:#4be0a0;white-space:nowrap}',
    '@keyframes cdrFill{from{width:var(--from)}to{width:var(--to)}}',
    '#gymEnd .cdr-tags{display:flex;flex-wrap:wrap;gap:6px}',
    '#gymEnd .cdr-tags>span{padding:3px 9px;border-radius:999px;font:800 12px var(--display);letter-spacing:.1em;text-transform:uppercase;background:rgba(255,210,63,.18);box-shadow:inset 0 0 0 2px var(--gold,#ffd23f);color:#fff}',
    '@media (max-height:420px){#gymEnd .cdr-g{width:54px;height:54px;border-radius:14px}#gymEnd .cdr-g b{font-size:28px}#gymEnd .cdr-bar .bar{height:9px}}',
    '@media (prefers-reduced-motion:reduce){#end .end-trial .et-l,#gymEnd .cdr-g,#gymEnd .cdr-bar .bar i.b1{animation:none!important}}',
    // Nota en directo (notes/nota-en-directo-spec.md §6.3-6.4). Colores por franja, los mismos en la píldora, el aviso y la hoja
    // final: rojo de error (< 5), ámbar (5-5,9), blanco del marcador (6-6,9), verde de «ok» (7-7,9) y el dorado de las insignias
    // (≥ 8). Todos ≥ 3:1 (cifra grande) sobre el morado del marcador; los textos pequeños de los avisos, con los tonos claros.
    ':root{--rt-bad:#ff5a6e;--rt-low:#ffb238;--rt-mid:#f7f2ea;--rt-good:#4be0a0;--rt-top:#ffd23f}',
    '.rt-bad{--rc:var(--rt-bad)}.rt-low{--rc:var(--rt-low)}.rt-mid{--rc:var(--rt-mid)}.rt-good{--rc:var(--rt-good)}.rt-top{--rc:var(--rt-top)}',
    // píldora «NOTA 6,8» bajo el marcador (ui.js rtTick, dentro de #sb: escala con él; 28 px × 0,78 = 22 px de alto a 390 de alto)
    '.rt-row{display:flex;align-items:center;gap:8px;margin-top:9px;pointer-events:none}',
    '.rt-row[hidden]{display:none}',
    '#rtLive{display:inline-flex;align-items:center;gap:7px;height:28px;box-sizing:border-box;padding:0 11px 0 8px;border-radius:9px;border-left:5px solid var(--rc,#f7f2ea);',
    ' background:var(--cel,#2e2756);box-shadow:0 0 0 2px var(--tk,#1d1530),3px 4px 0 2px var(--tk,#1d1530);font-family:var(--display);color:#fff;transition:opacity .3s}',
    '#rtLive .rt-k{font-weight:800;font-size:12px;letter-spacing:.2em;color:var(--muted,#b9b0e6)}',
    '#rtLive b{font-weight:900;font-size:22px;line-height:1;color:var(--rc,#f7f2ea);font-variant-numeric:tabular-nums;text-shadow:var(--ring1),1.5px 1.5px 0 var(--tk,#1d1530)}',
    '#rtLive small{font:800 11px var(--display);letter-spacing:.08em;color:var(--muted,#b9b0e6)}#rtLive small[hidden]{display:none}',
    '#rtLive.dim{opacity:.62}#rtLive.dim b{color:#e8e3fb}',
    // aviso pegado a la píldora: «+0,3 Ace» en verde, «−0,2 Error de saque» en rojo claro; set y partido, algo más grandes
    '.rt-toast{display:none;align-items:center;height:24px;box-sizing:border-box;padding:0 10px 0 8px;border-radius:8px;border-left:4px solid currentColor;',
    ' background:rgba(29,21,48,.94);box-shadow:0 0 0 2px var(--tk,#1d1530);font:800 15px/1 var(--display);letter-spacing:.03em;white-space:nowrap}',
    '.rt-toast.on{display:inline-flex;animation:rtIn .3s cubic-bezier(.2,1.3,.4,1) both}',
    '.rt-toast.pos{color:#5fe8ad}.rt-toast.neg{color:#ff8a98}.rt-toast.big{height:26px;font-size:16.5px}',
    '.rt-toast.still{animation:none}',
    '@keyframes rtIn{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:none}}',
    '@media (prefers-reduced-motion:reduce){.rt-toast.on{animation:none}#rtLive{transition:none}}',
    // consigna del entrenador (ui.js coTick): línea fina bajo la nota; verde al cumplirla, rojo claro al fallarla
    '.co-call{display:flex;align-items:center;gap:7px;width:max-content;max-width:100%;margin-top:6px;height:22px;box-sizing:border-box;padding:0 9px 0 7px;border-radius:7px;',
    ' border-left:4px solid #ffd23f;background:rgba(29,21,48,.94);box-shadow:0 0 0 2px var(--tk,#1d1530);pointer-events:none;color:#f7f2ea;white-space:nowrap}',
    '.co-call[hidden]{display:none}',
    '.co-call .co-k{font:800 10px var(--display);letter-spacing:.16em;color:#ffd23f}',
    '.co-call .co-tx{font:800 13px/1 var(--display);letter-spacing:.02em;overflow:hidden;text-overflow:ellipsis}',
    '.co-call.ok{border-left-color:#5fe8ad}.co-call.ok .co-tx,.co-call.ok .co-k{color:#5fe8ad}',
    '.co-call.miss{border-left-color:#ff8a98;opacity:.85}.co-call.miss .co-tx,.co-call.miss .co-k{color:#ff8a98}',
    '.co-call.in{animation:rtIn .3s cubic-bezier(.2,1.3,.4,1) both}',
    // marcador al 78 % (alto ≤ 560): la consigna y los rótulos de la píldora, a ≥ 11 px reales (antes 8-10 px: no se leían jugando)
    '@media (max-height:560px){.co-call{height:27px;padding:0 10px 0 8px}.co-call .co-k{font-size:14.5px;letter-spacing:.1em}.co-call .co-tx{font-size:16px}' +
      '#rtLive .rt-k{font-size:14.5px;letter-spacing:.14em}#rtLive small{font-size:14.5px;letter-spacing:.04em}}',
    '@media (prefers-reduced-motion:reduce){.co-call.in{animation:none}}',
    // pausa del partidillo de prueba: el aviso en una línea pequeña y «Abandonar la prueba» armado como «Reiniciar»
    '#pause .p-warn{margin:12px 0 -4px;font:700 13.5px/1.25 var(--ui);color:#ffc0a8;text-align:center}#pause .p-warn[hidden]{display:none}',
    '#btnQuit.arm{background:rgba(255,90,44,.22);box-shadow:inset 0 0 0 2px #ff6a2e;color:#ffd9c4;letter-spacing:.04em}',
    // hoja final (main.js rtBlock): la nota grande con su color y «Empezaste en 6,0»; a su lado «Lo mejor» y «A mejorar». Cabe en
    // el sitio de la línea «Nota: 7,4» de antes más «Jugada más larga», que con la nota en directo se quita (como a ≤ 420 de alto):
    // a 1280×720 y a 844×390 «Volver a la Carrera» y «Menú principal» siguen a la vista
    '#end.career .end-rec:has(.end-rt)>span{display:none}',
    '#end .end-rt{display:flex;align-items:center;gap:12px;width:100%;margin:4px 0 2px;text-align:left}',
    '#end .end-rt .er-n{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:84px;height:50px;box-sizing:border-box;padding:0 8px;border-radius:13px;',
    ' border-bottom:4px solid var(--rc);background:var(--cel,#2e2756);box-shadow:0 0 0 2.5px var(--tk,#1d1530),3px 4px 0 var(--tk,#1d1530)}',
    '#end .end-rt .er-n i{display:flex;align-items:baseline;gap:5px;font-style:normal}',
    '#end .end-rt .er-n small{font:800 10px var(--display);letter-spacing:.18em;color:var(--muted,#b9b0e6)}',
    '#end .end-rt .er-n b{font:900 29px/.9 var(--display);color:var(--rc);font-variant-numeric:tabular-nums;text-shadow:var(--ring2),2px 2px 0 var(--tk,#1d1530)}',
    '#end .end-rt .er-n span{font:700 9.5px/1.1 var(--ui);color:var(--muted,#b9b0e6);margin-top:3px;white-space:nowrap}',
    '#end .end-rt .er-l{min-width:0;display:flex;flex-direction:column;gap:5px}',
    '#end .end-rt .er-r{display:flex;align-items:center;gap:6px;min-width:0}',
    '#end .end-rt .er-h{flex:none;min-width:66px;font:800 11px var(--display);letter-spacing:.14em;text-transform:uppercase}',
    '#end .end-rt .up .er-h{color:#5fe8ad}#end .end-rt .dn .er-h{color:#ff8a98}',
    // (una fila por lista: main.js fitChips quita las pastillas del final que no caben, hasta dejar 1)
    '#end .end-rt .er-c{display:flex;gap:4px;min-width:0;overflow:hidden}#end .end-rt .chip{flex:none}',
    '#end .end-rt .chip{margin:0;padding:2px 8px;font:700 12px/1.25 var(--ui);text-transform:none;letter-spacing:0;white-space:nowrap;color:var(--fg2,#e8e3fb);background:rgba(0,0,0,.25);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.18)}',
    '#end .end-rt .up b{color:#5fe8ad}#end .end-rt .dn b{color:#ff8a98}#end .end-rt .chip b{margin-left:3px;font-weight:800}',
    '#end .end-rt .chip i{font-style:normal}#end .end-rt .er-c.fit1 .chip:first-child{flex:0 1 auto;min-width:0;display:flex}',
    '#end .end-rt .er-c.fit1 .chip:first-child i{min-width:0;overflow:hidden;text-overflow:ellipsis}#end .end-rt .er-c.fit1 .chip:first-child b{flex:none}',
    '#end .end-rt.cmp{margin:0 0 12px}#end .end-rt.cmp .er-l{gap:4px;width:100%}',
    // (prueba en teléfonos apaisados: en la columna de la derecha, bajo el MVP; la de la izquierda ya va llena con la letra y los objetivos)
    '@media (max-height:560px) and (min-width:600px){#end.trial .sheet>.end-rt{grid-column:2;grid-row:3/span 4;align-self:start;margin:12px 0 0}}',
    '@media (max-height:420px){#end .end-rt{margin:2px 0 1px;gap:10px}#end .end-rt .er-n{min-width:74px;height:44px;padding:0 6px}#end .end-rt .er-n b{font-size:25px}#end .end-rt .er-n span{font-size:9px;margin-top:2px}',
    ' #end .end-rt .er-l{gap:3px}#end .end-rt .er-h{min-width:58px;font-size:10px}#end .end-rt .chip{padding:1px 7px;font-size:11px}',
    '}',
    // (667×375: si no cabe, se va «A mejorar» antes que la XP)
    '@media (max-height:380px){#end.career:not(.trial) .end-rt .dn{display:none}}'
  ].join('\n');

  // =================================================================== SPLAT · CARRERA (etapa 2, 17-nov-2026; notes/splat.md)
  // Sin velo: el escenario de la Carrera (playa o pabellón) se ve detrás. Las listas y textos largos, en hojas de tinta (.card con
  // la silueta de .sp-panel, cada una con su esquina distinta y su rótulo-pegatina torcido de un color); el próximo partido, en
  // brochazo turquesa con los escudos en pegatina (.sp-ticket); «Jugar partido» y las acciones principales, en parche cosido; el
  // resto, en manchas de pintura (splatify); pestañas en trazos de pincel (la sub-pestaña elegida, del color de tu club); tu media
  // y el puesto final, en sellos dorados. REFUERZO: prefijo Q (3 ids de :root más #career) = gana a las reglas viejas de index.html
  // (#app #career …, 2 ids) y a las de estructura del sistema (3 ids) cuando hace falta retocarlas aquí.
  var Q = ':root:not(#_):not(#_):not(#_) #career', QT = ':root:not(#_):not(#_):not(#_) .is-touch #career';
  var KO = '1.5px 1.5px 0 var(--sp-ink),-1px -1px 0 var(--sp-ink),1px -1px 0 var(--sp-ink),-1px 1px 0 var(--sp-ink)';   // contorno fino de tinta
  var HO = '2.5px 0 0 var(--sp-ink),-2.5px 0 0 var(--sp-ink),0 2.5px 0 var(--sp-ink),0 -2.5px 0 var(--sp-ink),2px 2px 0 var(--sp-ink),-2px -2px 0 var(--sp-ink),2px -2px 0 var(--sp-ink),-2px 2px 0 var(--sp-ink),3px 4px 0 var(--sp-ink)';
  var STK = '0 0 0 2.5px var(--sp-ink),3px 4px 0 2.5px var(--sp-ink)', FOC = '0 0 0 2.5px var(--sp-ink),0 0 0 5.5px var(--sp-gold),3px 4px 0 5.5px var(--sp-ink)';
  var BR = '-webkit-mask:var(--sp-brush) center/100% 100% no-repeat;mask:var(--sp-brush) center/100% 100% no-repeat';
  var NB = ':where(:not(.sp-btn,.sp-patch,.sp-back,.tab,.tb-k,.cw-tl-b))';   // botones que no son del sistema (especificidad 0)
  var SPLAT_CSS = [
    // contenedor sin velo; el contenido deja sitio arriba a los rótulos-pegatina y a las sombras duras
    Q + '{background:none;font-family:var(--sp-ui);color:var(--sp-cream)}',
    Q + ' .cr-body{padding:16px 12px 30px 6px}',
    Q + ' p{color:rgba(255,244,220,.92)}',
    Q + ' .muted{color:rgba(255,244,220,.72);font-family:var(--sp-ui)}',
    // cabecera: Volver (mancha de tinta), retrato en pegatina, nombre en Titan One con contorno, escudo en pegatina redonda y tu media en sello
    Q + ' .cr-head{gap:clamp(8px,1.6vh,14px);padding:2px 2px 0}',
    Q + ' .cr-head .pt.cr-pt{width:clamp(40px,7vh,52px);height:clamp(40px,7vh,52px);border-radius:14px 11px 15px 12px;transform:rotate(-5deg);box-shadow:0 0 0 3px var(--sp-cream),0 0 0 5.5px var(--sp-ink),3px 4px 0 5.5px var(--sp-ink)}',
    Q + ' .cr-title small{font:800 clamp(10px,1.7vh,13px)/1.2 var(--sp-ui);letter-spacing:.12em;text-transform:uppercase;color:var(--sp-gold);text-shadow:' + KO + '}',
    Q + ' .cr-title b{font:400 clamp(19px,4.4vh,34px)/1.12 var(--sp-pop);letter-spacing:.01em;color:var(--sp-cream);text-shadow:' + HO + ';transform:rotate(-1.6deg);transform-origin:0 60%;padding:2px 6px 5px 3px}',
    Q + ' .cr-title b .sep{color:var(--sp-gold)}',
    Q + ' .cr-hcr{--sp-cs:clamp(40px,7.6vh,58px);transform:rotate(7deg);padding:4px}',
    Q + ' .cr-ovr{--sp-stamp:clamp(56px,10.6vh,84px);cursor:default;transform:rotate(-10deg);margin:2px 4px 4px 2px}',
    Q + ' .cr-ovr:hover{transform:rotate(-6deg) scale(1.04)}',
    Q + ' .cr-ovr .sp-sc b{font:400 calc(var(--sp-stamp) * .3)/1 var(--sp-pop);letter-spacing:0;color:var(--sp-gold)}',
    // pestañas: trazos de pincel (VB.UI.tabs con .sp-tabs); la sub-pestaña elegida, del color de tu club
    Q + ' .cr-tabs{padding:4px 2px 6px}',
    Q + ' #crTabs .tab{--sp-tbh:clamp(40px,7.2vh,54px);--sp-tbs:clamp(12px,2.2vh,17px);flex:1 0 auto}',
    Q + ' #crSub .tab{--sp-tbh:38px;--sp-tbs:clamp(11px,1.9vh,14px);flex:0 0 auto;min-width:0}',
    QT + ' #crSub .tab{--sp-tbh:44px}',
    Q + ' #crSub .tb-row{background:none;box-shadow:none;padding:2px 4px}',
    Q + ' #crSub .tab:not(.on):not(.kf):not(:focus-visible)::before{opacity:.5}',
    Q + ' #crSub .tab:is(.on,[aria-selected="true"]){color:var(--sp-kit-ink);text-shadow:var(--sp-kit-ts)}',
    Q + ' #crSub .tab:is(.on,[aria-selected="true"])::before{background:var(--sp-kit)}',
    Q + ' .tabs .tb-k{min-height:0;height:30px;min-width:32px;padding:0 7px;border-radius:6px 8px 6px 7px;background:var(--sp-cream);color:var(--sp-ink);box-shadow:0 0 0 2px var(--sp-ink),2px 2px 0 2px var(--sp-ink);font:800 12px/1 var(--sp-ui);text-shadow:none}',
    Q + ' .tabs .tb-k:empty,' + Q + ' .tabs.tb-touch .tb-k{display:none}',
    Q + ' .tabs .dot{background:#ff3b5c;box-shadow:0 0 0 2px var(--sp-ink);width:10px;height:10px}',
    // hojas de tinta (la silueta de .sp-panel) con su rótulo-pegatina torcido; cada una con su esquina y su color de rótulo
    Q + ' .card{position:relative;background:rgba(21,16,42,.93);color:var(--sp-cream);border-radius:18px 24px 20px 26px/22px 18px 26px 20px;box-shadow:0 0 0 3px var(--sp-ink),inset 0 0 0 2px rgba(255,244,220,.13),5px 7px 0 var(--sp-ink);padding:14px 16px 12px;margin:0 0 22px}',
    Q + ' .card:nth-child(3n+2){border-radius:24px 16px 26px 18px/18px 26px 20px 24px}',
    Q + ' .card:nth-child(3n){border-radius:16px 26px 18px 22px/26px 20px 24px 18px}',
    Q + ' .card>h3:first-child{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px 6px;max-width:100%;margin:-25px 0 8px -8px;padding:4px 10px 5px;border-radius:7px 11px 8px 12px/9px 8px 11px 7px;background:var(--sp-gold);color:var(--sp-ink);' +
      'box-shadow:0 0 0 2.5px var(--sp-ink),3px 3px 0 2.5px var(--sp-ink);font:400 clamp(12px,2vh,15px)/1.15 var(--sp-pop);letter-spacing:.03em;text-transform:uppercase;text-shadow:none;transform:rotate(-2deg);transform-origin:0 100%}',
    Q + ' .card:nth-child(4n+2)>h3:first-child{background:var(--sp-teal);transform:rotate(1.4deg)}',
    Q + ' .card:nth-child(4n+3)>h3:first-child{background:var(--sp-cream);transform:rotate(-1deg)}',
    Q + ' .card:nth-child(4n)>h3:first-child{background:var(--sp-alt);transform:rotate(1.8deg)}',
    Q + ' .card>h3:first-child .muted{color:inherit;opacity:.72;font:inherit}',
    Q + ' .card>h3:first-child .tag{transform:none;margin:0}',
    Q + ' h3{font:400 clamp(12px,2vh,15px)/1.15 var(--sp-pop);letter-spacing:.04em;color:var(--sp-gold);text-shadow:none}',
    Q + ' .card.confirm,' + Q + ' .confirm{background:rgba(70,14,32,.94);box-shadow:0 0 0 3px var(--sp-ink),inset 0 0 0 2.5px var(--sp-danger),5px 7px 0 var(--sp-ink);border-radius:14px 20px 16px 18px}',
    Q + ' .confirm{padding:10px 12px}',
    // próximo partido: brochazo (no se pulsa), parche + Simular y la hoja de detalles
    Q + ' .cr-next{margin:4px 0 24px}',
    // partido de Carrera a medias («Retomar el partido»): el marcador grande y «Seguir el partido»
    Q + ' .cr-lock .cr-lock-sc{font:400 clamp(26px,6vh,40px)/1.1 var(--font-display,inherit);margin:6px 0 10px;letter-spacing:.02em}',
    // (--sp-h es solo el alto mínimo: el brochazo crece con el texto; el relleno de .sp-tk-main lo mete dentro de la pintura)
    Q + ' .cr-tk{--sp-h:clamp(66px,15vh,116px);--sp-cs:clamp(34px,7.2vh,60px);--sp-tilt:-.8deg;cursor:default;margin:0 0 10px}',
    Q + ' .cr-tk:hover{transform:rotate(var(--sp-tilt))}',
    Q + ' .cr-tk .sp-tk-stub{gap:4px;padding-left:calc(3.5% + 12px)}',
    Q + ' .cr-tk .sp-tk-main{padding:18px 22px 16px 10px;gap:2px}',   // (el cuerpo del brochazo deja ~15 % arriba y abajo: la gota y la onda)
    Q + ' .cr-tk .sp-k{display:flex;align-items:center;flex-wrap:wrap;gap:2px 6px}',
    Q + ' .cr-tk .sp-k .sp-chip{font-size:11px;padding:1px 7px}',
    Q + ' .cr-tk .sp-t{font-size:clamp(16px,3.6vh,30px)}',
    Q + ' .cr-tk .sp-s{font-size:clamp(11px,1.75vh,14px)}',
    Q + ' .cr-tk .sp-s+.sp-s{opacity:.72}',
    Q + ' .cr-go{display:flex;align-items:center;gap:clamp(10px,2vh,16px);margin:0 0 16px;flex-wrap:nowrap}',
    Q + ' .cr-go .sp-patch{flex:1.7 1 0;--sp-ph:clamp(52px,11vh,86px)}',
    Q + ' .cr-go .sp-btn{flex:1 1 0;min-width:0}',
    Q + ' .cr-nd{padding:10px 14px 8px;margin-bottom:0}',
    // «Informe del rival» (career.js studyNext): tarjeta bajo «Jugar partido / Simular»; en el móvil, tira de una línea que abre una hoja
    Q + ' .cr-est{padding:10px 14px 8px;margin:0 0 14px}',
    Q + ' .cr-est p{margin:6px 0;line-height:1.3}',
    Q + ' .cr-est p>b:first-child{color:var(--sp-gold);margin-right:4px}',
    Q + ' .cr-est .sp-chip{margin-right:6px;vertical-align:1px}',
    Q + ' .cr-est-b{display:flex;width:100%;--sp-h:44px;min-height:44px;margin:0 0 4px}',
    Q + ' .cr-est-b .sp-l{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-width:0}',
    Q + ' .cr-est-b .sp-t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
    Q + ' .cr-est-b .sp-chip{flex:none;white-space:nowrap}',
    Q + ' .cr-ests dd{line-height:1.3}',
    Q + ' .cr-nd p{margin:3px 0}',
    Q + ' .bench{margin:0 0 12px;padding:8px 12px;border-radius:12px 18px 14px 16px/16px 12px 18px 14px;background:var(--sp-cream);box-shadow:0 0 0 3px var(--sp-ink),4px 5px 0 var(--sp-ink);transform:rotate(.4deg)}',
    Q + ' .bench p{color:var(--sp-ink)}',
    Q + ' .cr-st6{margin:0 0 4px;font:700 clamp(13px,2vh,15px)/1.3 var(--sp-ui);color:var(--sp-cream)}',
    // acciones: parche (una por pantalla) y manchas; filas de acciones con aire para las gotas
    Q + ' .acts{gap:clamp(10px,1.8vh,14px);margin-top:14px}',
    Q + ' .acts>.sp-patch{flex:1 1 260px;width:auto;max-width:560px;--sp-ph:clamp(52px,10vh,80px)}',
    Q + ' .acts>.sp-btn,' + Q + ' .pick-acts>.sp-btn,' + Q + ' .pl-acts>.sp-btn{flex:1 1 170px;max-width:420px}',
    Q + ' .sp-btn.sp-wrap{white-space:normal;text-align:left;--sp-py:8px}',
    Q + ' .sp-btn.sp-wrap .sp-t{white-space:normal;overflow:visible;line-height:1.08}',
    Q + ' .sp-btn.sp-wrap .sp-s{white-space:normal}',
    // saque de firma (Jugador › Insignias): los rótulos se parten en líneas y el gesto, separado de las colas de los bocadillos
    Q + ' .cr-sig-l{margin-bottom:4px}',
    Q + ' .cr-sig-l>.sp-btn.sp-wrap{flex:1 1 calc(33.3% - 12px)}',   // (tres por fila: sola en su fila, la última se estiraba y se comía la letra)
    Q + ' .cr-sig-l>.sp-btn.sp-wrap{--sp-px:clamp(22px,3.2vh,28px);--sp-py:10px}',   // (texto a la izquierda: más aire para que no toque las ondas de la mancha)
    Q + ' .cr-sig-l>.sp-btn.sp-wrap .sp-s{font-size:12px}',
    Q + ' .cr-sig>label{display:block;margin-top:20px}',
    Q + ' .sp-btn.sp-off>.sp-blob{filter:grayscale(.7) brightness(.8) drop-shadow(var(--sp-sh))}',
    // segmentados y filtros (duración, puesto, dificultad, circuito, país…): trazos de pincel; el elegido, dorado
    Q + ' :is(.seg,.lg-sw,.cw-opt){gap:6px 4px}',
    Q + ' #crBody>.card>.lg-sw{background:none;padding:0;width:auto;margin-bottom:8px}',
    Q + ' :is(.seg,.lg-sw,.cw-opt) button{position:relative;isolation:isolate;min-height:44px;min-width:0;padding:0 14px;border:0;border-radius:0;background:none;box-shadow:none;color:var(--sp-cream);transform:none;' +
      'font:400 clamp(12px,2vh,15px)/1.05 var(--sp-pop);letter-spacing:.03em;text-transform:uppercase;text-shadow:2px 2px 0 var(--sp-ink)}',
    Q + ' :is(.seg,.lg-sw,.cw-opt) button::before{content:"";position:absolute;inset:4px -2px;z-index:-1;background:rgba(255,244,220,.17);' + BR + ';transition:background .12s}',
    Q + ' :is(.seg,.lg-sw,.cw-opt) button:hover::before{background:rgba(255,244,220,.28)}',
    Q + ' :is(.seg,.lg-sw,.cw-opt) button[aria-pressed="true"]{color:var(--sp-ink);text-shadow:none;transform:rotate(-1.5deg);filter:drop-shadow(2px 0 0 var(--sp-ink)) drop-shadow(-2px 0 0 var(--sp-ink)) drop-shadow(0 2px 0 var(--sp-ink)) drop-shadow(0 -2px 0 var(--sp-ink)) drop-shadow(2px 3px 0 var(--sp-ink))}',
    Q + ' :is(.seg,.lg-sw,.cw-opt) button[aria-pressed="true"]::before{background:var(--sp-gold)}',
    Q + ' :is(.seg,.lg-sw,.cw-opt) button:is(.kf,:focus-visible){outline:none;box-shadow:none;transform:rotate(-1.5deg) scale(1.05);filter:drop-shadow(3px 0 0 var(--sp-gold)) drop-shadow(-3px 0 0 var(--sp-gold)) drop-shadow(0 3px 0 var(--sp-gold)) drop-shadow(0 -3px 0 var(--sp-gold))}',
    Q + ' :is(.seg,.lg-sw,.cw-opt) button:is(.kf,:focus-visible)::before{background:rgba(255,244,220,.32)}',
    Q + ' :is(.seg,.lg-sw,.cw-opt) button[aria-pressed="true"]:is(.kf,:focus-visible)::before{background:var(--sp-gold)}',
    Q + ' :is(.seg,.lg-sw,.cw-opt) button:disabled{opacity:.45}',
    Q + ' :is(.seg,.lg-sw,.cw-opt) button small{font:600 11px var(--sp-ui)!important;text-transform:none;letter-spacing:0}',
    // botones que no son de acción (rótulos-pegatina sueltos): tinta clara con contorno y sombra dura; foco con aro dorado
    Q + ' button' + NB + '{background:var(--sp-ink2);color:var(--sp-cream);border-radius:12px 16px 13px 15px/14px 12px 16px 13px;box-shadow:' + STK + ';text-shadow:none;' +
      'font:400 clamp(13px,2vh,16px)/1.1 var(--sp-pop);letter-spacing:.02em;transform:none}',
    Q + ' button' + NB + ':hover{background:#3a2f72}',
    Q + ' button' + NB + ':is(.kf,:focus-visible){outline:none;box-shadow:' + FOC + ';transform:scale(1.02)}',
    Q + ' button' + NB + ':disabled{opacity:.5}',
    // elecciones con texto (rol, puesto, dificultad al crear; enfoque del plan; ejercicios): pegatinas; la elegida, dorada y torcida
    Q + ' :is(.roles,.tgrid,.pl-focus) button{background:rgba(255,244,220,.1);border-radius:14px 20px 16px 22px/18px 14px 22px 16px}',
    Q + ' :is(.roles,.tgrid,.pl-focus) button:nth-child(even){border-radius:20px 14px 22px 16px/14px 20px 16px 22px}',
    Q + ' :is(.roles,.tgrid,.pl-focus) button[aria-pressed="true"]{background:var(--sp-gold);color:var(--sp-ink);transform:rotate(-1deg)}',
    Q + ' :is(.roles,.tgrid,.pl-focus) button[aria-pressed="true"]:is(.kf,:focus-visible){transform:rotate(-1deg) scale(1.02)}',
    Q + ' :is(.roles,.tgrid) button small{font:600 12.5px/1.25 var(--sp-ui);text-transform:none;letter-spacing:0;opacity:.85}',
    Q + ' .pl-focus button small{font:800 9.5px var(--sp-ui);letter-spacing:.06em;color:var(--sp-gold);text-shadow:none}',
    Q + ' .pl-focus button[aria-pressed="true"] small{color:var(--sp-ink)}',
    // insignias: pegatinas; la equipada, dorada con su sello «equipada»
    Q + ' .bdg{gap:10px}',
    Q + ' .bd{background:rgba(255,244,220,.08);text-transform:none;font:600 13px/1.25 var(--sp-ui)}',
    Q + ' .bd:nth-child(3n+1){border-radius:16px 22px 14px 20px/20px 14px 22px 16px}',
    Q + ' .bd .ic{background:var(--sp-ink);box-shadow:0 0 0 2px var(--sp-cream),0 0 0 4px var(--sp-ink)}',
    Q + ' .bd strong{font:400 15px var(--sp-pop);letter-spacing:.02em}',
    Q + ' .bd[aria-pressed="true"]{background:var(--sp-gold);color:var(--sp-ink);text-shadow:none;transform:rotate(-.8deg)}',
    Q + ' .bd[aria-pressed="true"] span{color:var(--sp-ink)!important}',
    Q + ' .bd[aria-pressed="true"] strong::after{background:var(--sp-ink);color:var(--sp-gold);box-shadow:none;border-radius:6px 9px 7px 8px}',
    Q + ' .bd .pg{background:rgba(21,16,42,.6);box-shadow:0 0 0 1.5px rgba(255,244,220,.2)}',
    // etiquetas: pegatinas pequeñas (crema, oro, verde, peligro), un poco torcidas
    Q + ' .tag{display:inline-flex;align-items:center;margin:3px 7px 3px 0;padding:3px 8px;border-radius:7px 11px 8px 12px/9px 8px 11px 7px;background:var(--sp-cream);color:var(--sp-ink);box-shadow:0 0 0 2px var(--sp-ink),2px 2px 0 2px var(--sp-ink);' +
      'font:700 12px/1.2 var(--sp-ui);letter-spacing:0;text-transform:none;text-shadow:none;transform:rotate(-1.5deg)}',
    Q + ' .tag:nth-child(even){transform:rotate(1.2deg)}',
    Q + ' .tag.y{background:var(--sp-gold);color:var(--sp-ink)}',
    Q + ' .tag.g{background:#8fe36e;color:var(--sp-ink)}',
    Q + ' .tag.r{background:var(--sp-danger);color:#fff6e4}',
    Q + ' .chip{background:rgba(255,244,220,.12);color:var(--sp-cream);box-shadow:inset 0 0 0 1.5px rgba(255,244,220,.22);font-family:var(--sp-ui)}',
    Q + ' .chip.dv.g{background:#2f8f5a;color:#fff}',
    Q + ' .chip.dv.r{background:#b8324a;color:#fff}',
    Q + ' .stars{color:var(--sp-gold);text-shadow:none}',
    // tablas (clasificación, temporadas, comparar ofertas, salón de la fama): filas-pegatina; la tuya, del color de tu club
    Q + ' table{border-collapse:separate;border-spacing:0 4px;font:600 clamp(13px,1.9vh,15px) var(--sp-ui)}',
    Q + ' th{font:800 10.5px var(--sp-ui);letter-spacing:.12em;color:rgba(255,244,220,.62);padding:2px 6px}',
    Q + ' td{border-top:0;padding:6px;background:rgba(255,244,220,.06)}',
    Q + ' tbody tr:nth-child(even) td{background:rgba(255,244,220,.1)}',
    Q + ' td:first-child{border-radius:9px 0 0 10px}',
    Q + ' td:last-child{border-radius:0 10px 9px 0}',
    Q + ' tr.up td:first-child{box-shadow:inset 5px 0 0 #8fe36e}',
    Q + ' tr.cup td:first-child{box-shadow:inset 5px 0 0 var(--sp-gold)}',
    Q + ' tr.down td:first-child{box-shadow:inset 5px 0 0 var(--sp-danger)}',
    Q + ' tbody tr.me td{background:var(--sp-kit);color:var(--sp-kit-ink);text-shadow:var(--sp-kit-ts);box-shadow:inset 0 2.5px 0 var(--sp-ink),inset 0 -2.5px 0 var(--sp-ink)}',
    Q + ' tbody tr.me td:first-child{box-shadow:inset 0 2.5px 0 var(--sp-ink),inset 0 -2.5px 0 var(--sp-ink),inset 2.5px 0 0 var(--sp-ink)}',
    Q + ' tbody tr.me td:last-child{box-shadow:inset 0 2.5px 0 var(--sp-ink),inset 0 -2.5px 0 var(--sp-ink),inset -2.5px 0 0 var(--sp-ink)}',
    Q + ' tr.me .muted{color:inherit;opacity:.85}',
    Q + ' td.pts{font:400 16px var(--sp-pop);color:var(--sp-gold)}',
    // nombre del club en la tabla (abre su ficha): texto, no pegatina; el escudo en la misma línea
    Q + ' button.cw-tl-b{display:inline;min-height:0;padding:0 2px;border-radius:6px;background:none;box-shadow:none;color:inherit;font:inherit;letter-spacing:0;text-transform:none;text-shadow:inherit;transform:none;line-height:32px}',
    Q + ' button.cw-tl-b:hover{background:none;text-decoration:underline}',
    QT + ' button.cw-tl-b{line-height:44px}',
    Q + ' button.cw-tl-b:is(.kf,:focus-visible){box-shadow:0 0 0 2.5px var(--sp-gold);background:rgba(21,16,42,.5)}',
    Q + ' tr:has(.cw-tl-b) td.club{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    Q + ' tbody tr.me td.pts{color:var(--sp-kit-ink)}',
    // calendario, mensajes y datos: filas con forma (tinta clara); lo próximo y lo no leído, destacados
    Q + ' .cal{gap:7px}',
    Q + ' .cal-r{border-radius:10px 14px 11px 13px/13px 10px 14px 11px;background:rgba(255,244,220,.07)}',
    Q + ' .cal-r:nth-child(even){border-radius:14px 10px 13px 11px/10px 14px 11px 13px;background:rgba(255,244,220,.11)}',
    Q + ' .cal-r b{font:400 14px var(--sp-pop);color:var(--sp-gold)}',
    Q + ' .cal-r.next{background:var(--sp-kit);color:var(--sp-kit-ink);box-shadow:' + STK + ';transform:rotate(-.5deg)}',
    Q + ' .cal-r.next b,' + Q + ' .cal-r.next .muted{color:inherit}',
    Q + ' .cal-r .res{font:400 14px var(--sp-pop)}',
    Q + ' span.w{color:#8fe36e}',
    Q + ' span.l{color:#ff8a98}',
    Q + ' .msg{border-radius:10px 14px 12px 15px/14px 10px 15px 12px;background:rgba(255,244,220,.08);padding:9px 12px;margin:0 0 9px}',
    Q + ' .msg.unread{background:var(--sp-cream);box-shadow:inset 6px 0 0 var(--sp-kit),' + STK + '}',
    Q + ' .msg.unread b,' + Q + ' .msg.unread p{color:var(--sp-ink)}',
    Q + ' .msg.unread small{color:rgba(21,16,42,.62)}',
    Q + ' .msg b{font:400 15px var(--sp-pop);letter-spacing:.02em}',
    Q + ' .fact{gap:8px}',
    Q + ' .fact div{background:rgba(255,244,220,.08);border-radius:10px 14px 11px 13px/13px 10px 14px 11px}',
    Q + ' .fact div:nth-child(even){border-radius:14px 10px 13px 11px/10px 14px 11px 13px}',
    Q + ' .fact small{font:800 10px var(--sp-ui);letter-spacing:.12em;color:var(--sp-gold)}',
    Q + ' .bigname{font:400 clamp(19px,3.4vh,26px)/1.1 var(--sp-pop);letter-spacing:.01em;color:var(--sp-cream);text-shadow:2px 2px 0 var(--sp-ink)}',
    Q + ' .cr-mn{font:400 16px/1.15 var(--sp-pop);letter-spacing:.01em;color:var(--sp-cream)}',   // (REV-12: nombres de Club › Equipo y compañeros, con la letra SPLAT)
    Q + ' .offer-x{border-top:2px dashed rgba(255,244,220,.16)!important}',
    Q + ' .mate{border-top:2px dashed rgba(255,244,220,.14)}',
    // barras (atributos, experiencia, medidores): pista de tinta con filo crema; relleno con su color
    Q + ' :is(.attr .bar,.xp,.meter,.pbar .bar){background:rgba(8,5,20,.7);box-shadow:0 0 0 2px var(--sp-ink),inset 0 0 0 1.5px rgba(255,244,220,.2);border-radius:7px}',
    Q + ' .xp i{background:linear-gradient(90deg,var(--sp-gold),var(--sp-kit))}',
    Q + ' .attr b{font:400 18px var(--sp-pop)}',
    Q + ' .attr button{min-width:48px;padding:0 8px;border-radius:50% 46% 52% 48%/48% 52% 46% 50%;background:var(--sp-cream);color:var(--sp-ink);font:400 16px/1 var(--sp-pop)}',
    // nota del último partido (círculo con contorno de tinta) y letras de nota
    Q + ' .nota{font:400 26px var(--sp-pop);box-shadow:0 0 0 3px var(--sp-ink),inset 0 0 0 5px rgba(255,255,255,.18),3px 4px 0 3px var(--sp-ink);transform:rotate(-6deg);color:#fff;text-shadow:' + KO + '}',
    Q + ' .nota small{font:800 10px var(--sp-ui);letter-spacing:.12em}',
    Q + ' .gr{font:400 19px/1 var(--sp-pop);box-shadow:0 0 0 2.5px var(--sp-ink),2px 3px 0 2.5px var(--sp-ink);border-radius:10px 13px 11px 12px;text-shadow:' + KO + '}',
    Q + ' .gr.sm{font-size:13px;box-shadow:0 0 0 2px var(--sp-ink)}',
    // plan del entrenador: casillas con forma; la de ahora, con filo dorado
    Q + ' .pl-s{background:rgba(255,244,220,.07);border-radius:14px 18px 15px 20px/18px 14px 20px 15px;box-shadow:inset 0 0 0 1.5px rgba(255,244,220,.1)}',
    Q + ' .pl-s:nth-child(2){border-radius:20px 14px 18px 15px/15px 20px 14px 18px}',
    Q + ' .pl-s.cur{background:rgba(255,203,61,.12);box-shadow:0 0 0 3px var(--sp-gold),4px 5px 0 3px var(--sp-ink)}',
    Q + ' .pl-k{font:800 11px var(--sp-ui);letter-spacing:.14em;color:rgba(255,244,220,.62)}',
    Q + ' .pl-n b{font:400 17px/1.08 var(--sp-pop);letter-spacing:.01em}',
    Q + ' .pl-b{gap:8px}',
    Q + ' .pl-b .sp-btn{width:100%;--sp-px:6px}',
    Q + ' .tr-dots i{box-shadow:inset 0 0 0 2px var(--sp-gold)}',
    Q + ' .tr-dots i.on{background:var(--sp-gold);box-shadow:0 0 0 1.5px var(--sp-ink)}',
    Q + ' .pl-acts{gap:12px;margin-top:12px}',
    // crear: cada columna en su hoja; nombre en etiqueta crema; dorsal entre dos pegatinas redondas
    Q + ' .cf{gap:22px 18px}',
    Q + ' .cf-col{grid-template-columns:minmax(0,1fr)}',
    Q + ' .cf-col{background:rgba(21,16,42,.93);border-radius:20px 26px 18px 24px/24px 18px 26px 20px;box-shadow:0 0 0 3px var(--sp-ink),inset 0 0 0 2px rgba(255,244,220,.13),5px 7px 0 var(--sp-ink);padding:14px 16px}',
    Q + ' .cf label{font:800 12px/1.2 var(--sp-ui);letter-spacing:.14em;color:var(--sp-gold);text-shadow:none;margin-bottom:7px}',
    Q + ' .cf input{min-height:50px;border-radius:10px 14px 11px 13px/13px 10px 14px 11px;background:var(--sp-cream);color:var(--sp-ink);box-shadow:0 0 0 3px var(--sp-ink),3px 4px 0 3px var(--sp-ink);font:400 21px var(--sp-pop);letter-spacing:.02em}',
    Q + ' .cf input::placeholder{color:rgba(21,16,42,.45)}',
    Q + ' .cf input:focus-visible{box-shadow:0 0 0 3px var(--sp-ink),0 0 0 6px var(--sp-gold),3px 4px 0 6px var(--sp-ink)}',
    Q + ' .stp b{font:400 34px var(--sp-pop);color:var(--sp-gold);text-shadow:' + HO + '}',
    Q + ' .stp button{width:50px;height:50px;padding:0;border-radius:50%;background:var(--sp-cream);color:var(--sp-ink);font:400 26px/1 var(--sp-pop)}',
    Q + ' .prev{gap:5px 10px}',
    Q + ' .prev span{padding:3px 8px;border-radius:8px 11px 9px 10px;background:rgba(255,244,220,.08);color:rgba(255,244,220,.82)}',
    Q + ' .prev b{color:var(--sp-gold);font:400 14px var(--sp-pop)}',
    Q + ' .card.prev-box{background:none;box-shadow:none;padding:4px 0 0;margin:10px 0 0}',
    Q + ' .card.prev-box>h3:first-child{margin:0 0 8px;transform:rotate(-1deg)}',
    Q + ' .cc-reg{color:var(--sp-gold)}',
    // fin de temporada: el puesto en un sello dorado
    Q + ' .cr-end{padding-right:calc(clamp(64px,13vh,100px) + 18px)}',
    Q + ' .cr-pos{position:absolute;right:8px;top:-16px;--sp-stamp:clamp(64px,13vh,100px);cursor:default;pointer-events:none}',
    Q + ' .cr-pos .sp-sc b{font:400 calc(var(--sp-stamp) * .27)/1 var(--sp-pop);letter-spacing:0;text-transform:none}',
    // previa de la prueba: cabecera del club con su color, objetivos en tiras de papel con su número en pegatina
    Q + ' .tp-hero{border-radius:16px 22px 0 0}',
    Q + ' .tp-hero b{font:400 clamp(24px,6vw,36px)/1.05 var(--sp-pop);text-shadow:' + HO + '}',
    Q + ' .tp-hero small{font:800 11px var(--sp-ui);letter-spacing:.16em;color:var(--sp-gold);text-shadow:' + KO + '}',
    Q + ' .tp-fmt{font:400 18px var(--sp-pop)}',
    Q + ' .tp-goals li{background:var(--sp-cream);color:var(--sp-ink);border-radius:8px 12px 9px 13px/12px 8px 13px 9px;box-shadow:' + STK + ';font:400 15px/1.15 var(--sp-pop);transform:rotate(-.4deg)}',
    Q + ' .tp-goals li:nth-child(even){transform:rotate(-.4deg)}',   // (REV-13: todas igual de torcidas; alternando, las tiras anchas dejaban huecos desiguales)
    // REV-13: la camiseta, con aro crema (sobre la cuña de su mismo color parecía un hueco); objetivos con hueco fijo y la nota separada
    Q + ' .tp-hero .cr-kit{box-shadow:0 0 0 3px var(--sp-cream),3px 4px 0 3px var(--sp-ink)}',
    Q + ' .tp-goals{gap:8px;align-content:start;grid-auto-rows:min-content}',
    Q + ' .tp-goals+.muted{margin-top:10px}',
    Q + ' .tp-goals li i{background:var(--sp-gold);box-shadow:0 0 0 2px var(--sp-ink);font:400 13px var(--sp-pop)}',
    Q + ' .tp-acts{gap:14px}',
    Q + ' .tp-acts .sp-patch{--sp-ph:clamp(54px,10vh,80px)}',
    Q + ' .et-l{border-radius:20px 16px 22px 14px;box-shadow:0 0 0 3px var(--sp-ink),3px 4px 0 3px var(--sp-ink);transform:rotate(-5deg)}',
    Q + ' .et-l b{font:400 34px/.9 var(--sp-pop);text-shadow:' + HO + '}',
    Q + ' .note,' + Q + ' .bd-msg{color:var(--sp-gold);text-shadow:' + KO + '}',
    // teléfono apaisado: cabecera y apartados en una fila (como antes), sellos y entrada más bajos
    '@media (max-height:520px){',
    ' ' + Q + ' .card>h3:first-child{margin-top:-22px}',
    ' ' + Q + ' .cr-body{padding-top:14px}',
    ' ' + Q + ' .card{margin-bottom:20px}',
    '}',
    '@media (max-height:420px) and (max-aspect-ratio:5/4){',   // (móvil apaisado: PH_CSS)
    ' ' + Q + ' .cr-head{gap:8px}',
    ' ' + Q + ' .cr-head .pt.cr-pt{width:34px;height:34px;box-shadow:0 0 0 2.5px var(--sp-cream),0 0 0 4.5px var(--sp-ink),2px 3px 0 4.5px var(--sp-ink)}',
    ' ' + Q + ' .cr-ovr{--sp-stamp:46px;margin:0 2px}',
    ' ' + Q + ' .cr-ovr .sp-st .st2{display:none}',
    ' ' + Q + ' #crTabs .tab{--sp-tbh:44px;--sp-tbs:13px;padding:0 10px}',
    ' ' + Q + ' .cr-body{padding-top:10px}',
    ' ' + Q + ' .card{margin-bottom:16px;padding:10px 12px}',
    ' ' + Q + ' .card>h3:first-child{margin-top:-20px}',
    ' ' + Q + ' .cr-next{margin:0 0 16px}',
    ' ' + Q + ' .cr-tk{--sp-h:54px;--sp-cs:32px;margin-bottom:8px}',
    ' ' + Q + ' .cr-tk .sp-tk-main{padding-top:14px;padding-bottom:12px}',
    ' ' + Q + ' .cr-tk .sp-t{font-size:17px}',
    ' ' + Q + ' .cr-tk .sp-s+.sp-s{display:none}',
    ' ' + Q + ' .cr-go{margin-bottom:10px}',
    ' ' + Q + ' .cr-go .sp-patch,' + Q + ' .acts>.sp-patch{--sp-ph:50px}',
    ' ' + Q + ' .cr-pos{--sp-stamp:60px;top:-12px}',
    ' ' + Q + ' .cr-end{padding-right:80px}',
    '}',
    // filtros de Clasificación y Clubes en una sola fila que se desliza (antes, 2 filas de circuitos a 568×320)
    '@media (max-width:900px){',
    ' ' + Q + ' #crBody>.card>.lg-sw{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:2px 28px 4px 2px;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent)}',
    ' ' + Q + ' #crBody>.card>.lg-sw::-webkit-scrollbar{display:none}',
    ' ' + Q + ' #crBody>.card>.lg-sw button{flex:0 0 auto;padding:0 11px}',
    '}',
    '@media (max-width:560px){',
    ' ' + Q + ' .cr-go{flex-wrap:wrap}',
    ' ' + Q + ' .cr-go .sp-patch,' + Q + ' .cr-go .sp-btn{flex:1 1 100%}',
    // teléfono en vertical: Volver, retrato, escudo y sello en la primera fila; el título debajo, a lo ancho (hasta 2 líneas)
    ' ' + Q + ' tr:has(.cw-tl-b) td.club{white-space:normal;max-width:none;width:auto;line-height:1.2}',
    ' ' + Q + ' tr:has(.cw-tl-b) td.club button.cw-tl-b{line-height:1.25}',
    ' ' + Q + ' .cr-head{flex-wrap:wrap;row-gap:4px}',
    ' ' + Q + ' .cr-head .cr-title{order:5;flex:1 1 100%;min-width:0;position:relative;z-index:1;margin-top:4px}',
    ' ' + Q + ' .cr-head .cr-hcr{margin-left:auto}',
    ' ' + Q + ' .cr-head>.sp-back+.cr-title{order:0;flex:1 1 0}',
    ' ' + Q + ' .cr-title b{font-size:clamp(17px,5.2vw,22px)}',
    ' ' + Q + ' .cr-title small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:.08em}',
    ' ' + Q + ' .cr-ovr{--sp-stamp:52px}',
    ' ' + Q + ' .cr-tk{--sp-cs:30px;--sp-h:auto}',
    ' ' + Q + ' .cr-tk .sp-tk-stub{padding-left:16px}',
    ' ' + Q + ' .cr-tk .sp-t{font-size:18px;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
    ' ' + Q + ' .cr-tk .sp-s{white-space:normal}',
    ' ' + Q + ' .cr-tk .sp-s+.sp-s{display:none}',
    // el antetítulo en 2 líneas como mucho, dentro del brochazo (en 3 líneas salía por arriba, en tinta sobre el fondo 3D)
    ' ' + Q + ' .cr-tk .sp-tk-main{padding-top:12px;padding-bottom:10px}',
    ' ' + Q + ' .cr-tk .sp-k{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;overflow:hidden;text-overflow:ellipsis;letter-spacing:.04em}',
    ' ' + Q + ' .cr-tk{margin-bottom:8px}',
    ' ' + Q + ' .cr-body{padding-top:10px}',
    ' ' + Q + ' .card{margin-bottom:16px}',
    ' ' + Q + ' .card>h3:first-child{margin-top:-22px}',
    ' ' + Q + ' .cr-next{margin-bottom:16px}',
    ' ' + Q + ' .cr-tabs{padding:2px 2px 4px}',
    ' ' + Q + ' .cr-go .sp-patch,' + Q + ' .acts>.sp-patch{--sp-ph:58px;--sp-pt:23px}',
    '}',
    // crear (todos los tamaños, 18-nov-2026): «Crear y ver ofertas» pegado abajo del contenido (a 1280×720 quedaba por debajo, sin verse)
    Q + ' .cf .acts:has(>[data-act="create"]){position:sticky;bottom:0;z-index:3;margin-top:4px;padding:14px 0 4px;background:linear-gradient(rgba(21,16,42,0),rgba(21,16,42,.96) 14px)}',
    Q + ' .cf .acts>[data-act="create"] .sp-t{white-space:normal;overflow:visible;text-overflow:clip;line-height:1}',
    Q + ' .cr-body:has(.cf [data-act="create"]){-webkit-mask:none;mask:none}',
    // barra de abajo (#crDock, phDock): en PC/tableta solo «Crear y ver ofertas», a la derecha bajo el contenido
    '#career .cr-dock{flex:none;grid-column:1/-1;display:flex;justify-content:flex-end;align-items:center;gap:12px;margin:0;padding:2px 6px 4px}',
    '#career .cr-dock[hidden]{display:none}',
    Q + ' .cr-dock .sp-patch{flex:0 1 auto;width:auto;min-width:min(340px,60%);--sp-ph:clamp(56px,8vh,72px)}',
    Q + ' .cr-dock [data-act="create"] .sp-t{white-space:nowrap;overflow:visible;text-overflow:clip}',
    // teléfono en vertical (no es .ph): el parche a lo ancho y el rótulo en 2 líneas si no cabe (se cortaba en «Crear y ver ofe»)
    '@media (max-width:560px){' + Q + ' .cr-dock{justify-content:stretch}' + Q + ' .cr-dock .sp-patch{flex:1 1 100%;min-width:0;--sp-pt:clamp(18px,5.6vw,24px)}' +
      Q + ' .cr-dock [data-act="create"] .sp-t{white-space:normal;line-height:1}}',
    '.rm #career .card.new{animation:none}',
    // hojas del final de un partido de la Carrera (#end.career, prueba #end.trial, sesión #gymEnd): cifras en Titan One con contorno,
    // letras en pegatina torcida con sombra dura (el resto de la hoja es de ui.js y de su bloque SPLAT)
    '#end .end-trial .et-l,#gymEnd .cdr-g{border-radius:22px 16px 24px 15px;box-shadow:0 0 0 3px var(--sp-ink),4px 5px 0 3px var(--sp-ink)}',
    '#end .end-trial .et-l b,#gymEnd .cdr-g b{font:400 40px/.9 var(--sp-pop);text-shadow:' + HO + '}',
    '#end .end-trial .et-t strong{font:400 21px/1.1 var(--sp-pop);letter-spacing:.01em}',
    '#end .et-goals>span{border-radius:8px 12px 9px 13px;font-family:var(--sp-ui)}',
    '#end .end-rt .er-n{border-radius:14px 18px 13px 17px;border-bottom:0;box-shadow:inset 0 -5px 0 var(--rc),0 0 0 3px var(--sp-ink),3px 4px 0 3px var(--sp-ink);background:var(--sp-ink)}',
    '#end .end-rt .er-n b{font:400 28px/.95 var(--sp-pop);text-shadow:' + KO + '}',
    '#end .end-rt .er-n small,#end .end-rt .er-h{font-family:var(--sp-ui);font-weight:800}',
    '#end .end-rt .chip{border-radius:7px 10px 8px 11px;font-family:var(--sp-ui)}',
    '#gymEnd .cdr-bar .bar{box-shadow:0 0 0 2px var(--sp-ink),inset 0 0 0 1.5px rgba(255,244,220,.2)}',
    '#gymEnd .cdr-bar>span:first-child,#gymEnd .cdr-bar b{font-family:var(--sp-pop);font-weight:400}',
    '#gymEnd .cdr-tags>span{border-radius:7px 11px 8px 12px;background:var(--sp-gold);color:var(--sp-ink);box-shadow:0 0 0 2px var(--sp-ink),2px 2px 0 2px var(--sp-ink);font:700 12px var(--sp-ui);letter-spacing:0;text-transform:none}',
    '#rtLive b{font-family:var(--sp-pop);font-weight:400}'
  ].join('\n');

  // =================================================================== MÓVIL (html.ph; 18-nov-2026, «se ve todo muy cramped»)
  // notes/splat.md §9 y notes/carrera.md «Móvil». Prefijo PQ (:root.ph + 3 ids + #career) = gana a Q y a las reglas viejas de
  // teléfono. Marco: columna de 6 apartados a la izquierda con «‹ Menú» arriba; a su derecha la tira de sub-pestañas (o el título)
  // con el sello de tu media en la esquina y, debajo, el ÚNICO contenido que se desplaza (≥ 250 px de alto a 568×320). Letra con los
  // tokens del sistema (crece con el ancho; nada por debajo de 12 px, lectura ≥ 14). Sin .ph, nada de esto se aplica.
  var PQ = Q.replace(':root', ':root.ph'), PS = Q.replace(':root', ':root.ph.ph-s');
  var RL = PQ + ' .cr-in:has(>.cr-tabs.sp-vtabs:not([hidden]))';   // (movil-aire: la rejilla con el raíl fino de apartados)
  // (paquete carrera-liga-vida: LV = el contenido de una vista concreta, #crBody[data-cv="…"]; PX = un id más, para ganar a las reglas
  //  de career-story-msgs.js, que llevan 4 :not(#_))
  var LV = function (cv) { return PQ + ' #crBody[data-cv' + (cv.slice(-1) === '-' ? '^="' : '="') + cv + '"]'; }, PX = PQ.replace(':root.ph', ':root.ph:not(#_)');
  var NT = ['.cr-dock>.sp-btn:not(.sp-patch)', '.st-chips .sp-btn', '.cr-tk .cr-est-b', '.cr-next .cr-go>.sp-btn:not(.sp-patch)', '.card.ph-dec>.acts>.sp-btn',
    // (paquete carrera-liga-vida: tonos de Redes, botones de fila de la Tienda / Fama, concursos de las Estrellas, «Ver tabla completa», Opciones)
    '.st-wph .st-acts>.sp-btn', '#crBody[data-cv^="life-"] .lf-item>.sp-btn:not(.sp-patch)', '.as-event .as-row .as-acts>.sp-btn', '.ss-stph .sp-tbl-all', '.cr-opts .seg>.sp-btn'];   // (manchas sin cola en el móvil)
  var PH_CSS = [
    // ---- marco
    PQ + '{padding:var(--ph-gt) var(--ph-g) var(--ph-gb);--cr-rw:clamp(86px,11.5vw,108px)}',
    PQ + ' .cr-in{width:100%;max-width:none;height:100%;zoom:1;display:grid;grid-template-columns:var(--cr-rw) minmax(0,1fr);grid-template-rows:var(--ph-hh) minmax(0,1fr);grid-template-areas:"hd sb" "tb bd";gap:6px 12px}',
    // sin columna (crear, elegir club, previa de la prueba): «Volver» y el título (o la tira de ofertas) arriba, el contenido a lo ancho
    PQ + ' .cr-in:has(>.cr-tabs[hidden]),' + PQ + ' .cr-in:has(>.cr-tabs.sp-tabs-strip){grid-template-columns:auto minmax(0,1fr);grid-template-areas:"hd sb" "bd bd"}',
    PQ + ' .cr-head{display:contents}',
    PQ + ' .cr-head>.sp-back{grid-area:hd;align-self:center;justify-self:stretch;margin:0;min-width:0}',
    PQ + ' .cr-head>.pt,' + PQ + ' .cr-head>.cr-hcr{display:none}',
    PQ + ' .cr-head>.cr-title{grid-area:sb;align-self:center;min-width:0;padding:0 60px 0 2px}',
    PQ + ' .cr-in:has(>.cr-sub:not([hidden])) .cr-head>.cr-title,' + PQ + ' .cr-in:has(>.cr-tabs.sp-tabs-strip:not([hidden])) .cr-head>.cr-title{display:none}',
    PQ + ' .cr-title small{display:none}',
    PQ + ' .cr-title b{font-size:var(--ph-head);line-height:1.1;white-space:normal;overflow:visible;text-overflow:clip;transform:rotate(-1deg);padding:0 4px 2px 2px}',
    PQ + ' .cr-head>.cr-ovr{grid-area:sb;justify-self:end;align-self:center;--sp-stamp:44px;margin:4px 4px 0 0;transform:rotate(-8deg)}',
    PQ + ' .cr-ovr .sp-sc b{font-size:19px}',
    PQ + ' .cr-sub{grid-area:sb;align-self:center;min-width:0;margin:0 calc(var(--sp-stamp,44px) + 26px) 0 0;padding:0}',
    PQ + ' .cr-tabs{grid-area:tb;min-height:0;padding:0;overflow:visible}',
    PQ + ' .cr-tabs.sp-tabs-strip{grid-area:sb;align-self:center;margin-right:calc(var(--sp-stamp,44px) + 26px)}',
    PQ + ' .cr-body{grid-area:bd;min-height:0;padding:16px 8px 20px 4px;scroll-padding:12px}',
    // ---- columna de apartados: icono encima del rótulo, 44 px de alto (a 375 de alto caben los 6; a 320 se desliza con desvanecido)
    PQ + ' #crTabs.sp-vtabs{width:100%;height:100%}',
    PQ + ' #crTabs.sp-vtabs .tb-row{gap:var(--ph-hit-gap);padding:2px 4px 8px 2px}',
    PQ + ' #crTabs.sp-vtabs .tab{flex:none;flex-direction:column;justify-content:center;align-items:center;gap:1px;min-height:44px;height:44px;padding:2px 2px 3px;text-align:center;--sp-tbs:var(--ph-label);letter-spacing:0}',
    PQ + ' #crTabs.sp-vtabs .tab svg{width:19px;height:19px;flex:none;fill:none!important;stroke:currentColor}',
    PQ + ' #crTabs.sp-vtabs .tab .tb-t{white-space:nowrap;line-height:1;overflow-wrap:normal}',
    PQ + ' #crTabs.sp-vtabs .tab:is(.on,[aria-selected="true"]){transform:rotate(-2deg)}',
    PQ + ' .tabs .tab .dot{position:absolute;top:3px;right:5px;margin:0;width:11px;height:11px}',
    PQ + ' #crTabs .tab .tb-b{position:absolute;top:0;right:1px;min-width:20px;padding:1px 5px;border-radius:7px 9px 7px 8px;background:var(--sp-danger);color:#fff6e4;box-shadow:0 0 0 2px var(--sp-ink);font:700 var(--ph-cap)/1.2 var(--sp-ui);letter-spacing:0;text-shadow:none;font-style:normal}',
    // ---- tira de sub-pestañas (y de ofertas): 44 px, opacas; la elegida, del color de tu club
    PQ + ' #crTabs.sp-tabs-strip .tab{flex:0 0 auto!important;max-width:none}',
    PQ + ' :is(#crSub,#crTabs.sp-tabs-strip) .tab{--sp-tbh:44px;--sp-tbs:var(--ph-label);flex:1 0 auto;min-width:0;padding:0 12px;letter-spacing:.02em}',
    PQ + ' :is(#crSub,#crTabs.sp-tabs-strip) .tab:not(.on):not(.kf):not(:focus-visible)::before{opacity:1;background:var(--sp-ink2)}',
    PQ + ' #crTabs.sp-tabs-strip .tab:is(.on,[aria-selected="true"]){color:var(--sp-kit-ink);text-shadow:var(--sp-kit-ts)}',
    PQ + ' #crTabs.sp-tabs-strip .tab:is(.on,[aria-selected="true"])::before{background:var(--sp-kit)}',
    PQ + ' #crSub .tb-row,' + PQ + ' #crTabs.sp-tabs-strip .tb-row{background:none;box-shadow:none;padding:3px 4px 5px}',
    // (la tira se desliza en horizontal y se desvanece por la derecha cuando queda más; el sello de la media va aparte, sin taparla)
    PQ + ' #crSub .tb-row,' + PQ + ' #crTabs.sp-tabs-strip .tb-row{display:flex;gap:var(--ph-strip-gap);min-width:0;overflow-x:auto;overflow-y:hidden;overscroll-behavior:contain;scrollbar-width:none}',
    PQ + ' #crSub .tb-row.sp-more-x,' + PQ + ' #crTabs.sp-tabs-strip .tb-row.sp-more-x{-webkit-mask:linear-gradient(to right,#000 calc(100% - 28px),transparent);mask:linear-gradient(to right,#000 calc(100% - 28px),transparent)}',
    // ---- letra (tokens): lectura ≥ 14, filas 15-17, rótulos dorados 13-14,5, nada < 12
    PQ + ' p{font-size:var(--ph-body);line-height:1.4}',
    PQ + ' .muted{font-size:var(--ph-body)}',
    PQ + ' :is(td,th,.tag,.chip,h3,.fact small,.msg small,.cal-r) .muted{font-size:inherit}',
    PQ + ' h3{font-size:var(--ph-label);letter-spacing:.03em}',
    PQ + ' .card{padding:12px 14px;margin:0 0 20px}',
    PQ + ' .card>h3:first-child{margin:-25px 0 8px -6px;font-size:var(--ph-label);letter-spacing:.03em;padding:4px 10px 5px}',
    PQ + ' .tag{font-size:var(--ph-cap);padding:3px 8px}',
    PQ + ' .chip{font-size:var(--ph-cap)}',
    PQ + ' .note,' + PQ + ' .bd-msg{font-size:var(--ph-body)}',
    PQ + ' .bigname{font-size:var(--ph-head)!important;line-height:1.12}',
    PQ + ' .stars{font-size:var(--ph-row)}',
    PQ + ' button.lnk{min-height:44px;font-size:var(--ph-row)}',
    PQ + ' button' + NB + '{font-size:var(--ph-row);min-height:44px}',
    // tablas: filas de 44, cifras grandes y tabulares; cabecera a --ph-cap sin versalitas espaciadas
    PQ + ' table{font-size:var(--ph-row);border-spacing:0 5px}',
    PQ + ' th{font-size:var(--ph-cap);letter-spacing:.02em;text-transform:none;padding:2px 6px;color:rgba(255,244,220,.78)}',
    PQ + ' td{padding:8px 6px;height:44px}',
    PQ + ' td.pts{font-size:var(--ph-num)}',
    PQ + ' td:not(.club):not(.l){font-variant-numeric:tabular-nums}',
    PQ + ' button.cw-tl-b{line-height:44px}',
    // selector de liga del móvil: ‹ nombre › (las flechas, pegatinas redondas de 44; el nombre, brochazo dorado que abre la hoja)
    Q + ' .cr-lgp{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:10px;align-items:center;max-width:520px;margin:0 0 12px}',
    Q + ' .cr-lgp button.cr-lgp-a{width:44px;height:44px;min-height:44px;padding:0;border-radius:50%;background:var(--sp-cream);color:var(--sp-ink);font:700 24px/1 var(--sp-ui);box-shadow:0 0 0 2.5px var(--sp-ink)}',
    Q + ' .cr-lgp button.cr-lgp-v{min-height:44px;padding:0 14px;border-radius:22px;background:var(--sp-gold);color:var(--sp-ink);font:800 17px/1.15 var(--sp-ui);text-transform:none;letter-spacing:0;box-shadow:0 0 0 2.5px var(--sp-ink);transform:none}',
    PQ + ' .cr-lgp{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:10px;align-items:center;margin:0 0 12px}',
    PQ + ' .cr-lgp button.cr-lgp-a{width:44px;height:44px;min-height:44px;padding:0;border-radius:50% 46% 52% 48%/48% 52% 46% 50%;background:var(--sp-cream);color:var(--sp-ink);font:400 26px/1 var(--sp-pop)}',
    PQ + ' .cr-lgp button.cr-lgp-v{position:relative;isolation:isolate;min-height:44px;padding:0 12px;background:none;box-shadow:none;color:var(--sp-ink);font:400 var(--ph-btn)/1.1 var(--sp-pop);text-transform:none;white-space:normal;transform:rotate(-1deg)}',
    PQ + ' .cr-lgp button.cr-lgp-v::before{content:"";position:absolute;inset:2px -4px;z-index:-1;background:var(--sp-gold);' + BR + ';filter:drop-shadow(2px 0 0 var(--sp-ink)) drop-shadow(-2px 0 0 var(--sp-ink)) drop-shadow(0 2px 0 var(--sp-ink)) drop-shadow(0 -2px 0 var(--sp-ink)) drop-shadow(2px 3px 0 var(--sp-ink))}',
    PQ + ' .cr-lgp button.cr-lgp-v:is(.kf,:focus-visible){box-shadow:none;transform:rotate(-1deg) scale(1.03)}',
    // calendario, mensajes, datos
    PQ + ' .cal{gap:8px}',
    PQ + ' .cal-r{min-height:48px;padding:6px 10px;font-size:var(--ph-row);grid-template-columns:3em minmax(0,1fr) auto}',
    PQ + ' .cal-r b,' + PQ + ' .cal-r .res{font-size:var(--ph-row)}',
    PQ + ' .msg{padding:10px 12px;margin:0 0 10px}',
    PQ + ' .msg small{font-size:var(--ph-cap)}',
    PQ + ' .msg b{font-size:var(--ph-row);margin-top:2px}',
    PQ + ' .msg p{font-size:var(--ph-body)}',
    PQ + ' .fact{grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));gap:10px;margin:10px 0}',
    PQ + ' .fact div{padding:8px 12px}',
    PQ + ' .fact small{font-size:var(--ph-label);letter-spacing:.03em}',
    PQ + ' .fact b{font-size:var(--ph-row);font-weight:700}',
    PQ + ' .mline .chip{font-size:var(--ph-cap)}',
    // atributos: nombre, barra, cifra grande y «+n» redondo de 44
    PQ + ' .attr{grid-template-columns:minmax(0,8em) minmax(40px,1fr) 2.2em 48px;gap:10px;min-height:48px;font-size:var(--ph-row)}',
    PQ + ' .attr>span:first-child{font:400 var(--ph-row)/1.1 var(--sp-pop);letter-spacing:.01em}',
    PQ + ' .attr b{font-size:var(--ph-num)}',
    PQ + ' .attr button{width:48px;min-width:44px;height:44px;min-height:44px;padding:0;font-size:var(--ph-row)}',
    PQ + ' .attr .bar,' + PQ + ' .pbar .bar,' + PQ + ' .xp{height:12px}',
    PQ + ' .pbar{grid-template-columns:minmax(0,7em) minmax(0,1fr) 3em;min-height:40px}',
    PQ + ' .pbar span:first-child{font-size:var(--ph-row)}',
    PQ + ' .pbar b{font-size:var(--ph-row)}',
    // insignias
    PQ + ' .bdg{grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:12px}',
    PQ + ' .bd{font-size:var(--ph-label);min-height:72px;padding:10px 12px}',
    PQ + ' .bd strong{font-size:var(--ph-row)}',
    PQ + ' .bd .muted{font-size:var(--ph-cap)}',
    PQ + ' .bd[aria-pressed="true"] strong::after{font-size:var(--ph-cap)}',
    // saque de firma (encima de la rejilla): tres por fila y el gesto en una fila de 44
    PQ + ' .cr-sig-l>.sp-btn.sp-wrap{flex:1 1 min(100%,200px);min-height:52px}',
    PQ + ' .cr-sig-l>.sp-btn.sp-wrap .sp-s{font-size:var(--ph-cap)}',
    // plan del entrenador (en Partido)
    PQ + ' .pl-focus{grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}',
    PQ + ' .pl-focus button{min-height:52px;font-size:var(--ph-label)}',
    PQ + ' .pl-focus button small{font-size:var(--ph-cap);letter-spacing:0}',
    PQ + ' .pl-slots{grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px}',
    PQ + ' .pl-k{font-size:var(--ph-cap);letter-spacing:.04em}',
    PQ + ' .pl-n b{font-size:var(--ph-row);white-space:normal}',
    PQ + ' .pl-n small{font-size:var(--ph-label)}',
    PQ + ' .pl-b{gap:10px}',
    PQ + ' .pl-b button{min-height:44px;font-size:var(--ph-row)}',
    PQ + ' .gr{min-width:44px;height:44px;font-size:22px}',
    PQ + ' .gr.sm{min-width:32px;height:28px;font-size:var(--ph-row)}',
    PQ + ' :is(.tr-left,.tr-last,.tr-fight,.tr-why){font-size:var(--ph-body)}',
    PQ + ' .tr-dots i{width:14px;height:14px}',
    PQ + ' .tr-n b{font-size:var(--ph-row)}',
    PQ + ' .tr-n small{font-size:var(--ph-label)}',
    // compañeros, bandeja, ofertas
    PQ + ' .mate{gap:12px;padding:10px 0}',
    PQ + ' .mate b{font-size:var(--ph-row)!important}',
    PQ + ' .offer-x{padding:12px 0!important}',
    PQ + ' .confirm{padding:12px 14px}',
    PQ + ' .bench p{font-size:var(--ph-body)}',
    PQ + ' .cr-st6{font-size:var(--ph-body)}',
    PQ + ' :is(.seg,.lg-sw,.cw-opt) button{font-size:var(--ph-label);min-height:44px;padding:0 14px}',
    PQ + ' :is(.seg,.lg-sw,.cw-opt) button small{font-size:var(--ph-cap)!important}',
    PQ + ' :is(.roles,.tgrid) button small{font-size:var(--ph-label)}',
    PQ + ' .tgrid button{font-size:var(--ph-row)}',
    PQ + ' .cr-dot{width:24px;height:24px}',
    // parches (acción principal): el rótulo parte en 2 líneas antes que cortarse
    PQ + ' .sp-patch .sp-t{white-space:normal;overflow:visible;text-overflow:clip;line-height:1}',
    // ---- Partido: el brochazo y «Jugar partido» se ven sin desplazar (Faro y el resultado de la prueba van debajo)
    PQ + ' #crBody[data-cv^="match"]{display:flex;flex-direction:column}',
    PQ + ' #crBody[data-cv^="match"]>*{flex:none}',
    PQ + ' #crBody[data-cv^="match"]>.cr-next{order:-2}',
    // (con avisos, el ticket va dentro de .cr-two: también delante de Faro)
    PQ + ' #crBody[data-cv^="match"]>.cr-two{order:-2}',
    // .cr-two: por debajo de 700 px de ancho, una columna (el ticket a lo ancho y los avisos debajo, de 2 en 2); más ancho, el ticket con más sitio
    PQ + ' .cr-two{grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)}',
    // (Faro, si hay escena, va en .cr-two tras el ticket: en dos columnas, bajo el ticket y con los avisos al lado)
    PQ + ' .cr-two{grid-template-areas:"nx sd" "fa sd" "nd sd"}' + PQ + ' .cr-two>.cw-mentor{grid-area:fa;margin-bottom:8px}' +
      PQ + ' .cr-two:has(>.cw-mentor){grid-template-rows:auto auto 1fr}',   // (1fr: los avisos, más altos, no estiran la fila del ticket y Faro sigue a la vista)
    '@media (max-width:699.98px){' + PQ + ' .cr-two{display:block}' + PQ + ' .cr-two .st-chips :is(button,.sp-btn){flex-basis:calc(50% - 8px)}}',
    // (en la columna del ticket, el antetítulo hasta 2 líneas: en una, la jornada quedaba tras los puntos suspensivos)
    '@media (min-width:700px){' + PQ + ' .cr-two .cr-tk .sp-k{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}}',
    PQ + ' .cr-next{margin:0 0 22px}',
    PQ + ' .cr-tk{--sp-h:clamp(92px,70px + 3.5vw,104px);--sp-cs:clamp(36px,2.6vw + 21px,44px);margin:0 0 12px}',
    PQ + ' .cr-tk .sp-tk-main{white-space:normal}',
    PQ + ' .cr-tk .sp-tk-main{padding:16px 22px 14px 8px}',
    PQ + ' .cr-tk .sp-k{display:block;font-size:var(--ph-cap);letter-spacing:.02em;text-transform:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-tk .sp-k .sp-chip{font-size:var(--ph-cap)}',
    PQ + ' .cr-tk .sp-t{font-size:var(--ph-head);line-height:1.08;white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}',
    PQ + ' .cr-tk .sp-s{font-size:var(--ph-label);white-space:normal}',
    PQ + ' .cr-tk .sp-s+.sp-s{display:none}',
    PQ + ' .cr-go{gap:14px;margin:0 0 14px;flex-wrap:nowrap}',
    PQ + ' .cr-go .sp-patch{flex:1.6 1 0;--sp-ph:clamp(56px,40px + 2.9vw,68px)}',
    PQ + ' .cr-go .sp-btn{flex:0 1 auto;min-width:0;white-space:normal;--sp-px:14px}',
    PQ + ' .cr-go .sp-btn .sp-t{white-space:nowrap}',
    PQ + ' .cr-go .sp-btn .sp-s{font-size:var(--ph-cap)}',
    PQ + ' .cr-nd p{margin:6px 0}',
    PQ + ' .cr-nd .lnk{margin:4px 0 0;display:inline-flex}',
    PQ + ' .cr-est-b{--sp-fs:var(--ph-row);margin:0 0 10px}',
    PQ + ' .cr-ests dd{font-size:var(--ph-row)}',
    // ---- Jugador: la ficha en una línea (retrato pequeño) y los atributos a la vista
    PQ + ' .cr-ptw{margin:0 4px 4px 0}',
    PQ + ' .cr-pcard{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));column-gap:26px;align-items:center;padding-top:10px}',
    PQ + ' .cr-pcard>:not(.attr){grid-column:1/-1}',
    PQ + ' .cr-pid{display:flex;align-items:center;flex-wrap:wrap;gap:2px 10px;min-width:0}',
    PQ + ' .cr-pid>b{font:400 var(--ph-row)/1.1 var(--sp-pop);color:var(--sp-cream);letter-spacing:.01em;text-shadow:2px 2px 0 var(--sp-ink)}',
    PQ + ' .cr-pid>.muted{font-size:var(--ph-label)}',
    PQ + ' .cr-pts{margin-left:auto;display:inline-flex;align-items:baseline;gap:4px;padding:3px 10px 4px;border-radius:8px 12px 9px 13px/12px 8px 13px 9px;background:var(--sp-gold);color:var(--sp-ink);box-shadow:0 0 0 2.5px var(--sp-ink),2px 3px 0 2.5px var(--sp-ink);font:700 var(--ph-label)/1 var(--sp-ui);transform:rotate(-2deg)}',
    PQ + ' .cr-pts b{font:400 var(--ph-num)/1 var(--sp-pop)}',
    PQ + ' .cr-pts.off{background:var(--sp-ink2);color:var(--sp-cream)}',
    PQ + ' .cr-pcard>.xp{margin:6px 0 4px;height:8px}',
    PQ + ' .cr-pcard>p.muted:last-child{font-size:var(--ph-label)}',
    PQ + ' .pt.cr-pt88{width:56px;height:56px;border-radius:12px}',
    PQ + ' .pt.cr-pt72{width:64px;height:64px;border-radius:13px}',
    PQ + ' .cr-ptc{transform:scale(.8);right:-10px;bottom:-10px}',
    // ---- crear: dos columnas que se desplazan juntas; «Crear y ver ofertas» siempre a la vista (pegado abajo)
    PQ + ' .cf{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:20px 16px}',
    PQ + ' .cf label{font-size:var(--ph-label);letter-spacing:.04em}',
    PQ + ' .cf input{min-height:48px;font-size:18px}',
    PQ + ' .stp b{font-size:30px}',
    PQ + ' .stp button{width:48px;height:48px}',
    PQ + ' .roles button{min-height:56px;font-size:var(--ph-row)}',
    PQ + ' .roles.diffs button{min-height:52px}',
    PQ + ' .roles.diffs button small{display:none}',
    PQ + ' .dh{display:block}',
    PQ + ' .prev{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px 10px;font-size:var(--ph-label)}',
    PQ + ' .prev b{font-size:var(--ph-row)}',
    PQ + ' .cc-reg{font-size:var(--ph-cap);letter-spacing:.06em}',
    PQ + ' .cf>.card:not(.confirm):not(:first-child){order:5}',
    PQ + ' .cr-body:has(>.cf){padding-top:24px}',
    // ---- elegir club: la ficha con «Firmar» justo debajo del nombre
    PQ + ' .card.offer-full{display:flex;flex-direction:column}',
    PQ + ' .card.offer-full>.row{order:-2}',
    PQ + ' .card.offer-full>.acts{order:-1;margin:12px 0 6px}',
    PQ + ' .offer-x{display:flex;flex-direction:column}',
    PQ + ' .offer-x>.row{order:-2}',
    PQ + ' .offer-x>.acts{order:-1;margin:10px 0 6px}',
    // ---- previa de la prueba: club, botones y objetivos
    PQ + ' .card.tp{display:flex;flex-direction:column}',
    PQ + ' .tp-hero{order:-2;padding:12px 14px;gap:12px}',
    PQ + ' .tp-hero b{font-size:var(--ph-title)}',
    PQ + ' .tp-hero small{font-size:var(--ph-cap);letter-spacing:.06em}',
    PQ + ' .tp-acts{order:-1;margin:0 0 10px;gap:14px}',
    PQ + ' .tp-goals{order:-1;display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}',
    PQ + ' .tp-gh{display:none}',
    // ---- barra de abajo (#crDock): la acción principal de una ficha larga, fuera del desplazamiento (phDock)
    PQ + ' .cr-dock[hidden]{display:none!important}',
    PQ + ' .cr-in:has(>.cr-dock:not([hidden])){grid-template-rows:var(--ph-hh) minmax(0,1fr) auto;grid-template-areas:"hd sb" "tb bd" "tb dk"}',
    PQ + ' .cr-in:has(>.cr-tabs[hidden]):has(>.cr-dock:not([hidden])),' + PQ + ' .cr-in:has(>.cr-tabs.sp-tabs-strip):has(>.cr-dock:not([hidden])){grid-template-areas:"hd sb" "bd bd" "dk dk"}',
    PQ + ' .cr-dock{grid-area:dk;margin:0;padding:0 2px 2px;gap:14px;align-items:center}',
    PQ + ' .cr-dock .sp-patch{--sp-ph:clamp(54px,38px + 2.9vw,66px);flex:0 1 auto;min-width:min(200px,50%)}',
    PQ + ' .cr-dock [data-act="plan-go"]{--sp-pt:min(var(--ph-patch),20px)}',
    PQ + ' .cr-dock [data-act="plan-go"] .sp-t{white-space:nowrap}',
    PQ + ' .cr-dock .sp-btn{flex:0 1 auto;min-width:0;white-space:normal}',
    PQ + ' .cr-dock .sp-btn .sp-t{white-space:nowrap}',
    PQ + ' .cr-dock small,' + PQ + ' .cr-dock .sp-s{display:block;font-size:var(--ph-cap)}',
    PQ + ' .tp-acts .sp-patch{--sp-ph:clamp(56px,40px + 2.9vw,68px)}',
    PQ + ' .tp-acts small,' + PQ + ' .tp-acts .sp-s{font-size:var(--ph-cap)}',
    PQ + ' .tp-eye{font-size:var(--ph-body)}',
    PQ + ' .tp-fmt{font-size:var(--ph-row)}',
    PQ + ' .tp-goals li{font-size:var(--ph-label);line-height:1.15;padding:6px 12px 6px 6px;min-height:40px;flex:1 1 auto;max-width:100%}',
    PQ + ' .tp-goals li i{width:24px;height:24px}',
    // 568×320: los 3 objetivos en una fila de 3 fichas (antes el 3º asomaba cortado bajo la barra de abajo)
    PS + ' .tp-goals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}',
    PS + ' .tp-goals li{font-size:13px;line-height:1.1;padding:5px 7px 5px 5px;gap:6px;min-height:44px;max-width:none;overflow-wrap:anywhere;hyphens:auto}',
    PS + ' .tp-goals li i{width:20px;height:20px;font-size:12px}',
    PQ + ' .et-l small{font-size:var(--ph-cap)}',
    PQ + ' .et-goals span{font-size:var(--ph-label)}',
    // ---- fin de temporada: el sello del puesto
    PQ + ' .cr-pos{--sp-stamp:64px;top:-14px}',
    PQ + ' .cr-end{padding-right:82px}',
    // hojas del final de la Carrera (contenido de career-ui; la hoja es del partido): suelos de letra del móvil
    ':root.ph:not(#_):not(#_):not(#_) #end .end-trial .et-t strong{font-size:var(--ph-head)}',
    ':root.ph:not(#_):not(#_):not(#_) #end .end-trial .et-t span{font-size:var(--ph-body);line-height:1.35}',
    ':root.ph:not(#_):not(#_):not(#_) #end .end-trial .et-l small{font-size:var(--ph-cap)}',
    ':root.ph:not(#_):not(#_):not(#_) #end .et-goals>span{font-size:var(--ph-label);padding:3px 10px}',
    ':root.ph:not(#_):not(#_):not(#_) #end .et-goals small{font-size:var(--ph-cap)}',
    ':root.ph:not(#_):not(#_):not(#_) #end .end-rt .er-n small,:root.ph:not(#_):not(#_):not(#_) #end .end-rt .er-n span{font-size:var(--ph-cap)}',
    ':root.ph:not(#_):not(#_):not(#_) #end .end-rt .er-h{font-size:var(--ph-label);letter-spacing:.03em;min-width:0}',
    ':root.ph:not(#_):not(#_):not(#_) #end .end-rt .chip{font-size:var(--ph-cap)}',
    ':root.ph:not(#_):not(#_):not(#_) #gymEnd .cdr-g small{font-size:var(--ph-cap)}',
    ':root.ph:not(#_):not(#_):not(#_) #gymEnd .cdr-bar>span:first-child,:root.ph:not(#_):not(#_):not(#_) #gymEnd .cdr-bar b{font-size:var(--ph-label)}',
    ':root.ph:not(#_):not(#_):not(#_) #gymEnd .cdr-tags>span{font-size:var(--ph-cap)}',
    // ---- repaso móvil (18-nov-2026, 2.ª pasada)
    // columna de apartados: el brochazo cubre icono + rótulo enteros (antes 44 px: el rótulo colgaba por debajo de la tinta)
    // (48 px: a 844×390 caben los 6 sin desplazar; a 568×320 se desliza con desvanecido)
    // (separación ≥ --ph-hit-gap también con la elegida inclinada (-2°): --ph-tab-gap = 10 + 2 px)
    PQ + ' #crTabs.sp-vtabs .tb-row{gap:var(--ph-tab-gap);padding-bottom:6px}',
    PQ + ' #crTabs.sp-vtabs .tab{min-height:48px;height:auto;padding:5px 4px 6px;gap:1px;box-sizing:border-box}',
    PQ + ' #crTabs.sp-vtabs .tab::before{inset:0 -3px}',
    PQ + ' #crTabs.sp-vtabs .tab svg{width:18px;height:18px}',
    PQ + ' .tabs .tab .dot{top:-3px;right:-3px}',
    // tablas (Clasificación, Clubes, Temporadas…): la cabecera pegada arriba al desplazar (phReveal deja tu fila debajo)
    PQ + ' #crBody table thead th{position:sticky;top:0;z-index:2;height:30px;padding-top:0;padding-bottom:0;background:var(--sp-ink);color:var(--sp-gold)}',
    PQ + ' #crBody table thead th:first-child{border-radius:9px 0 0 10px}',
    PQ + ' #crBody table thead th:last-child{border-radius:0 10px 9px 0}',
    // Partido: «Jugar partido» + «Simular» en la barra de abajo (phDock), fuera del desplazamiento
    PQ + ' .cr-dock .sp-patch[data-act="play"],' + PQ + ' .cr-dock .sp-patch[data-act="bench"]{--sp-ph:clamp(50px,36px + 2.4vw,58px);min-width:min(260px,58%)}',
    PS + ' .cr-dock .sp-patch[data-act="play"],' + PS + ' .cr-dock .sp-patch[data-act="bench"]{--sp-ph:50px}',
    PQ + ' .cr-dock [data-act="sim"]{--sp-h:48px}',
    // tira de sub-pestañas: menos relleno (a 667 y 568 sobraban 4 px escondidos sin desvanecido; 9 px desde que el hueco es --ph-strip-gap)
    PQ + ' #crSub.sp-tabs .tab{padding:0 9px}',
    PS + ' #crSub.sp-tabs .tab{padding:0 9px}',   // (.sp-tabs: la de :is(#crSub,#crTabs.sp-tabs-strip) pesa id + clase)
    // explicaciones detrás de «?» (Insignias, Ahorros, Seguidores): el «?» en la esquina de la pegatina del título
    PQ + ' .card:has(>.cr-q){position:relative}',
    // (tarjeta que solo tenía la explicación, Ahorros: queda la pegatina del título, sin caja vacía debajo)
    PQ + ' .card:has(>h3:first-child+.cr-q:last-child){min-height:0;padding:0 14px;margin-bottom:34px;background:none;box-shadow:none;border:0}',
    PQ + ' .card:has(>h3:first-child+.cr-q:last-child){display:flex;align-items:center;gap:12px}',
    PQ + ' #crBody>.card:has(>h3:first-child+.cr-q:last-child){margin:0 0 18px}',
    PQ + ' .card:has(>h3:first-child+.cr-q:last-child)>h3:first-child{margin:0}',
    PQ + ' .card:has(>h3:first-child+.cr-q:last-child)>.cr-q{position:relative;top:auto;right:auto}',
    PQ + ' #crBody>.card:first-child:has(>.cr-q){margin-top:10px}',   // (el «?» asoma por encima de la tarjeta: que no lo corte el borde)
    PQ + ' .card>.cr-q{position:absolute;top:-26px;right:10px;z-index:2;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;border:0;border-radius:50%;background:var(--sp-ink);color:var(--sp-cream);' +
      'box-shadow:0 0 0 2.5px var(--sp-cream),2px 3px 0 2.5px var(--sp-ink);font:400 var(--ph-row)/1 var(--sp-pop);letter-spacing:0;text-transform:none;text-shadow:none;transform:rotate(6deg)}',
    PQ + ' .card>.cr-q:is(.kf,:focus-visible){outline:none;background:var(--sp-gold);color:var(--sp-ink)}',
    // (en la 1ª tarjeta, más abajo: a -26 px rozaba el sello de la media de la cabecera)
    PQ + ' #crBody>.card:first-child:not(:has(>h3:first-child+.cr-q:last-child))>.cr-q{top:-21px}',
    // (ronda final: el «?» dentro de la esquina de su tarjeta, no a caballo del borde: se montaba sobre la tarjeta de arriba y su «?»)
    PQ + ' #crBody .card:not(:has(>h3:first-child+.cr-q:last-child))>.cr-q{top:6px;right:6px;transform:none}',
    PQ + ' #crBody .card:not(:has(>h3:first-child+.cr-q:last-child)):has(>.cr-q)>h3:first-child{padding-right:52px}',
    // (ronda final) cuando el sello cuelga por encima de la tarjeta (Celebración), lo primero de dentro es una fila con su ficha a la
    // derecha («Elegida»): que la fila deje sitio al «?» en vez de quedar debajo
    PQ + ' #crBody .card:not(:has(>h3:first-child+.cr-q:last-child))>h3:first-child+.cr-q+:is(.lf-item,.bdg,.cr-row){padding-right:52px}',
    // ofertas: nombre en una línea y las 4 cifras del trato a la vista, encima de «Firmar»
    PQ + ' .offer-full .bigname.cr-on{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .offer-full>.row{align-items:center}',
    PQ + ' .offer-full>.row .muted{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .sp-heros.cr-oh{margin:10px 0 12px;transform:rotate(-.6deg)}',
    PQ + ' .sp-heros.cr-oh>*{padding:4px 6px}',
    PQ + ' .sp-heros.cr-oh .sp-hn{font-size:var(--ph-row);white-space:normal;line-height:1.05;overflow-wrap:anywhere}',
    PQ + ' .sp-heros.cr-oh .sp-hn.n{font-size:var(--ph-num)}',
    // ==== movil-aire, paquete carrera-marco (24-nov-2026; notes/movil-aire.md §3.5-§3.7 y §5.2). Solo html.ph (PQ); PC igual.
    // marco: raíl fino de 64 px con 5 apartados; arriba una franja de --ph-bar: pin «‹ Menú» 44 · tira de sub-pestañas · sobre de
    // Mensajes 44 · sello de la media reducido. RL = la rejilla cuando hay raíl (crear, elegir club y la previa siguen como estaban).
    PQ + '{--cr-rw:64px;--cr-st:40px}',
    RL + '{grid-template-rows:var(--ph-bar) minmax(0,1fr);gap:8px 10px}',
    RL + ':has(>.cr-dock:not([hidden])){grid-template-rows:var(--ph-bar) minmax(0,1fr) auto}',
    RL + '>.cr-head>.sp-back{justify-self:center;align-self:center;display:inline-grid;place-items:center;width:44px;height:44px;min-width:44px;min-height:44px;margin:0;padding:0;border:0;border-radius:50%;' +
      'background:var(--sp-ink);color:var(--sp-cream);box-shadow:0 0 0 2.5px var(--sp-cream),2px 3px 0 2.5px var(--sp-ink);transform:none;filter:none}',
    RL + '>.cr-head>.sp-back>:not(svg),' + RL + '>.cr-head>.sp-back>.sp-blob{display:none}',
    RL + '>.cr-head>.sp-back>svg:not(.sp-blob){width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}',
    RL + '>.cr-head>.sp-back:is(.kf,:focus-visible){outline:none;background:var(--sp-gold);color:var(--sp-ink)}',
    RL + '>.cr-head>.sp-back:active{transform:scale(.92)}',
    RL + '>.cr-head>.cr-title{display:none}',   // (fuera «JUGADOR / CLUB»: lo dicen el sello y el ticket)
    RL + '>.cr-head>.cr-ovr{--sp-stamp:var(--cr-st);margin:0 2px 0 0;transform:rotate(-8deg)}',
    RL + '>.cr-head>.cr-ovr .sp-sc b{font-size:16px}',
    PQ + ' .cr-mail{grid-area:sb;justify-self:end;align-self:center;position:relative;display:inline-grid;place-items:center;width:44px;height:44px;min-width:44px;min-height:44px;margin:0 calc(var(--cr-st) + 22px) 0 0;padding:0;border:0;' +
      'border-radius:12px 15px 11px 16px/14px 11px 16px 12px;background:var(--sp-ink2);color:var(--sp-cream);box-shadow:0 0 0 2.5px var(--sp-ink),2px 3px 0 2.5px var(--sp-ink);transform:rotate(-3deg);cursor:pointer;-webkit-tap-highlight-color:transparent}',
    PQ + ' .cr-mail svg{width:22px;height:22px;fill:none;stroke:currentColor}',
    PQ + ' .cr-mail.on{background:var(--sp-gold);color:var(--sp-ink)}',
    PQ + ' .cr-mail:is(.kf,:focus-visible){outline:none;box-shadow:0 0 0 2.5px var(--sp-ink),0 0 0 5px var(--sp-gold)}',
    PQ + ' .cr-mail:active{transform:rotate(-3deg) scale(.92)}',
    PQ + ' .cr-mail .tb-b{position:absolute;top:-7px;right:-9px;min-width:20px;padding:1px 5px;border-radius:7px 9px 7px 8px;background:var(--sp-danger);color:#fff6e4;box-shadow:0 0 0 2px var(--sp-ink);font:700 12px/1.2 var(--sp-ui);font-style:normal;text-align:center;pointer-events:none}',
    // raíl: ítems de 44 (icono 22 + rótulo de 12 en una línea), 6 px entre ellos
    PQ + ' #crTabs.sp-vtabs .tb-row{gap:var(--ph-gap-min);padding:0}',   // (8 = --ph-gap-min; index.html pone la placa con padding 6px 4px y, a ≤340 de alto, gap 5: 5×44 + 4×5 + 12 = 252, cabe a 568×320)
    PQ + ' #crTabs.sp-vtabs .tab{height:44px;min-height:44px;padding:3px 2px 4px;gap:1px;--sp-tbs:12px}',
    PQ + ' #crTabs.sp-vtabs .tab svg{width:22px;height:22px}',
    PQ + ' #crTabs.sp-vtabs .tab .tb-t{font-size:12px;line-height:1.05}',
    PQ + ' #crTabs.sp-vtabs .tab::before{inset:-3px -3px}',   // (el brochazo tiene bordes rotos: un poco más grande que el toque, cubre el rótulo)
    // tira: 40 px de brochazo (44 de toque), relleno 0 10px; desvanecido de 16 px + chevrón fijo de 28 en el borde que esconde más
    RL + '>.cr-sub{position:relative;margin:0 calc(var(--cr-st) + 44px + 34px) 0 0}',
    PQ + ' #crSub.sp-tabs .tab{--sp-tbh:44px;padding:0 10px}',
    PQ + ' #crSub .tab::before{inset:2px -2px}',
    PQ + ' #crSub .tb-row{padding:0 2px}',
    PQ + ' #crSub.cr-mr .tb-row{-webkit-mask:linear-gradient(to right,#000 calc(100% - 44px),transparent calc(100% - 28px));mask:linear-gradient(to right,#000 calc(100% - 44px),transparent calc(100% - 28px))}',
    PQ + ' #crSub.cr-ml .tb-row{-webkit-mask:linear-gradient(to right,transparent 28px,#000 44px);mask:linear-gradient(to right,transparent 28px,#000 44px)}',
    PQ + ' #crSub.cr-ml.cr-mr .tb-row{-webkit-mask:linear-gradient(to right,transparent 28px,#000 44px,#000 calc(100% - 44px),transparent calc(100% - 28px));mask:linear-gradient(to right,transparent 28px,#000 44px,#000 calc(100% - 44px),transparent calc(100% - 28px))}',
    // (ronda final: bajo los chevrones no se lee ninguna letra suelta —desvanecido hasta 44 opaco y 60— y la tira encaja pestañas enteras)
    PQ + ' #crSub.cr-mr .tb-row{-webkit-mask:linear-gradient(to right,#000 calc(100% - 60px),transparent calc(100% - 42px));mask:linear-gradient(to right,#000 calc(100% - 60px),transparent calc(100% - 42px))}',
    PQ + ' #crSub.cr-ml .tb-row{-webkit-mask:linear-gradient(to right,transparent 42px,#000 60px);mask:linear-gradient(to right,transparent 42px,#000 60px)}',
    PQ + ' #crSub.cr-ml.cr-mr .tb-row{-webkit-mask:linear-gradient(to right,transparent 42px,#000 60px,#000 calc(100% - 60px),transparent calc(100% - 42px));mask:linear-gradient(to right,transparent 42px,#000 60px,#000 calc(100% - 60px),transparent calc(100% - 42px))}',
    PQ + ' #crSub .tb-row{scroll-snap-type:x proximity;scroll-padding-inline:48px}',
    PQ + ' #crSub .tb-row>.tab{scroll-snap-align:start}',
    PQ + ' #crSub.cr-ml::before,' + PQ + ' #crSub.cr-mr::after{content:"‹";position:absolute;top:50%;left:0;z-index:3;width:28px;height:28px;margin-top:-14px;display:grid;place-items:center;border-radius:50%;' +
      'background:var(--sp-ink);color:var(--sp-gold);box-shadow:0 0 0 2px var(--sp-cream);font:400 20px/1 var(--sp-pop);pointer-events:none}',
    PQ + ' #crSub.cr-mr::after{content:"›";left:auto;right:0}',
    // contenido: 10 px arriba, 14 entre tarjetas y el desvanecido de 24 px solo si queda más
    PQ + ' .cr-body{padding:10px 8px 12px 4px;-webkit-mask-image:none;mask-image:none}',
    PQ + ' .cr-body.sp-more{-webkit-mask-image:linear-gradient(180deg,#000 calc(100% - var(--ph-fade)),transparent);mask-image:linear-gradient(180deg,#000 calc(100% - var(--ph-fade)),transparent)}',
    PQ + ' .card{margin:0 0 14px}',
    PQ + ' #crBody:not([data-cv^="match"])>.card:first-child:has(>h3:first-child:not(.ph-dup)){margin-top:4px}',
    PQ + ' .card>h3.ph-dup:first-child,' + PQ + ' .ph-dup,' + PQ + ' .ph-dup-t{display:none}',   // (SP.phDedupe: el sello que repite la sub-pestaña)
    // «?» de ayuda: 44 px en la línea del sello (centrado con él), sin inclinar
    PQ + ' .card>.cr-q,' + PQ + ' #crBody>.card:first-child:not(:has(>h3:first-child+.cr-q:last-child))>.cr-q{top:-20px;right:8px;transform:none}',
    // barra de abajo (§3.7): parche de --ph-cta-h a la derecha, ancho según el texto (máx. 62vw), una línea; el secundario, 44 sin cola
    PQ + ' .cr-dock{gap:var(--ph-btn-gap);justify-content:flex-end;align-items:center;padding:0 0 2px}',
    PQ + ' .cr-dock .sp-patch,' + PQ + ' .cr-dock .sp-patch:is([data-act="play"],[data-act="bench"],[data-act="plan-go"]){--sp-ph:var(--ph-cta-h);--sp-pt:min(var(--ph-patch),21px);flex:0 1 auto;width:auto;min-width:0;max-width:62vw}',
    PQ + ' .cr-dock .sp-patch .sp-t{white-space:nowrap;overflow:visible;text-overflow:clip;line-height:1.12;padding-bottom:1px}',
    PQ + ' .cr-dock .sp-patch .sp-s{display:block;margin-top:1px;font:700 var(--ph-cap)/1.15 var(--sp-ui);letter-spacing:0;text-transform:none;white-space:nowrap}',
    PQ + ' .cr-dock>.sp-btn:not(.sp-patch){--sp-h:var(--ph-btn-h);height:var(--ph-btn-h);min-height:var(--ph-btn-h);flex:0 1 auto;min-width:0}',
    // secundarios sin cola (§3.7, «pastillas»): la mancha se cambia por un parche plano con borde de tinta, del mismo color (--sp-c)
    NT.map(function (x) { return PQ + ' ' + x; }).join(',') + '{background:var(--sp-c);color:var(--sp-tc);border-radius:14px 18px 15px 19px/18px 14px 19px 15px;box-shadow:0 0 0 2.5px var(--sp-ink),2px 3px 0 2.5px var(--sp-ink)}',
    NT.map(function (x) { return PQ + ' ' + x + '>:is(.sp-blob,.sp-drops)'; }).join(',') + '{display:none}',
    NT.map(function (x) { return PQ + ' ' + x + ':is(.kf,:focus-visible)'; }).join(',') + '{outline:none;box-shadow:0 0 0 2.5px var(--sp-ink),0 0 0 5.5px var(--sp-gold),2px 3px 0 5.5px var(--sp-ink)}',
    NT.map(function (x) { return PQ + ' ' + x + ':active'; }).join(',') + '{transform:translate(1px,2px);box-shadow:0 0 0 2.5px var(--sp-ink),1px 1px 0 2.5px var(--sp-ink)}',
    PQ + ' .cr-dock>.sp-btn:not(.sp-patch) .sp-l{display:flex;flex-direction:row;align-items:baseline;gap:6px;white-space:nowrap}',
    PQ + ' .cr-dock>.sp-btn:not(.sp-patch) .sp-s{display:inline;font-size:var(--ph-cap)}',
    PQ + ' .cr-bi{font-style:normal;margin-right:6px}',
    // ---- hub del Partido: ticket compacto (escudos 40, rival a 18, una línea de datos) con el informe del rival dentro
    PQ + ' .cr-next{margin:0 0 12px}',
    PQ + ' .cr-tk{--sp-h:auto;--sp-cs:40px;margin:0 0 10px}',
    PQ + ' .cr-tk .sp-tk-main{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0;padding:14px 18px 10px 6px}',
    PQ + ' .cr-tk .sp-k{max-width:100%;white-space:nowrap;overflow:visible;text-overflow:clip;font-size:var(--ph-cap);line-height:1.2}',
    PQ + ' .cr-tk .sp-t{max-width:100%;font-size:18px;line-height:1.12;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-line-clamp:unset}',
    PQ + ' .cr-tk .cr-est-b{align-self:flex-start;flex:none;width:auto;min-width:0;max-width:100%;margin:4px 0 0;padding:0 12px;--sp-h:44px;height:44px;min-height:44px;--sp-fs:var(--ph-label)}',
    PQ + ' .cr-tk .cr-est-b .sp-l{display:flex;flex-direction:row;align-items:center;gap:8px;white-space:nowrap}',
    PQ + ' .cr-tk .cr-est-b .sp-chip{margin:0;font-size:var(--ph-cap);min-width:0;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-tk .cr-est-b{overflow:hidden}',
    PQ + ' .cr-tk .cr-est-b .sp-t{flex:none;overflow:visible;text-overflow:clip}',
    PQ + ' .cr-next>.card.ph-dec{margin:4px 0 12px}',
    // avisos: pastillas de 44 (icono + una línea + ›), sin cola; la baja una sola vez (con el aviso de «De baja» en el contenido)
    PQ + ' .st-chips{gap:8px 10px;margin:0 0 12px}',
    PQ + ' .st-chips .sp-btn{--sp-h:44px;height:auto;min-height:44px;padding:4px 12px}',
    PQ + ' .st-chips .sp-btn .sp-l{display:flex;flex-direction:row;align-items:center;width:100%;min-width:0}',
    PQ + ' .st-chips .sp-btn .sp-t{flex:1 1 auto;min-width:0;white-space:normal;overflow:hidden;line-height:1.12;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}',
    // (≥ 700: ticket y avisos en dos columnas; si la línea de datos no cabe en la del ticket, parte en dos, nunca con puntos suspensivos)
    // (ronda final: columna izquierda al 60 % —ticket, selección y propuesta no se parten— y la línea meta en UNA línea con «…», sin subir sobre la tarjeta)
    '@media (min-width:700px){' + PQ + ' .cr-two{grid-template-columns:minmax(0,3fr) minmax(0,2fr)}' + PQ + ' .cr-two .cr-tk .sp-k{display:block;white-space:nowrap;-webkit-line-clamp:unset;overflow:hidden;text-overflow:ellipsis}}',
    PQ + ' .st-chips .sp-btn .sp-s{display:none}',
    PQ + ' .st-chips .sp-btn .sp-l::after{content:"›";flex:none;margin-left:8px;font:400 20px/1 var(--sp-pop)}',
    PQ + ' #crBody:has(.bench) .st-chips .sp-btn[data-tab="player"][data-s="train"]{display:none}',
    PQ + ' #crBody:has(.ph-dec [data-act="nt-go"]) .st-chips .sp-btn[data-tab="club"][data-s="natl"]{display:none}',   // (la selección, una vez: en la franja)
    PQ + ' .st-side>.st-chips{margin-bottom:22px}',   // (la pastilla de 2 líneas no pisa el sello de «Tu semana»)
    PQ + ' .bench p{margin:0}',
    // decisión pendiente: la franja de 56 px bajo el ticket (uno a la vez; su botón a la derecha) y la propuesta, con sus botones abajo
    // (ronda 2, recortes: el rótulo en su propia línea a todo el ancho y debajo los datos —pueden partir en 2 líneas— con el botón a la derecha)
    PQ + ' .card.ph-dec{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"h h" "p a";align-items:center;gap:4px 10px;min-height:56px;margin:0 0 12px;padding:6px 6px 6px 12px}',
    PQ + ' .card.ph-dec>h3:first-child{grid-area:h;justify-self:start;max-width:100%;min-width:0;margin:0;padding:1px 8px 2px;font-size:var(--ph-cap);white-space:normal;overflow:visible;text-overflow:clip;transform:none}',
    PQ + ' .card.ph-dec>h3:first-child>.cr-q{display:none}',
    PQ + ' .card.ph-dec>p{grid-area:p;min-width:0;margin:0;font-size:var(--ph-cap);line-height:1.25;white-space:normal;overflow:visible;text-overflow:clip}',
    PQ + ' .card.ph-dec>p~p{display:none}',
    PQ + ' .card.ph-dec>.acts{grid-area:a;display:flex;margin:0}',
    PQ + ' .card.ph-dec>.acts>:not(:last-child){display:none}',
    // (ronda final) el aviso de que se simula (career-natl.js, p.nt-exp) en una 3ª línea entera; en verano, en rojo y con «Jugar» a la vista
    PQ + ' .card.ph-dec{grid-template-areas:"h h" "p a" "e e"}',
    PQ + ' .card.ph-dec>p.nt-exp{display:block;grid-area:e;color:rgba(255,244,220,.86)}',
    PQ + ' .card.ph-dec>p.nt-exp.nt-warn{color:#ffb4a2;font-weight:700}',
    PQ + ' .card.ph-dec:has(>.acts>.nt-keep){grid-template-areas:"h h" "p p" "e e" "a a"}',
    PQ + ' .card.ph-dec>.acts:has(>.nt-keep){gap:10px;justify-self:end}',
    PQ + ' .card.ph-dec>.acts>.nt-keep{display:inline-flex}',
    PQ + ' .card.ph-dec>.acts>.sp-btn{--sp-h:44px;height:44px;min-height:44px;flex:none;min-width:0;max-width:none}',
    PQ + ' .cr-two:has(>:is(.ph-dec,.ph-decp)){grid-template-areas:"nx sd" "dc sd" "fa sd" "nd sd";grid-template-rows:auto auto auto 1fr}',
    PQ + ' .cr-two>:is(.ph-dec,.ph-decp){grid-area:dc}',
    PQ + ' #crBody[data-cv^="match"]>.card:is(.ph-dec,.ph-decp){order:-2}',
    PQ + ' #crBody[data-cv^="match"]>.card.cdv-off:not(.ph-decp){order:-1}',
    PQ + ' .card.ph-decp{margin:16px 0 12px}',
    // (con una decisión o una baja, «Jugar» / «Ver la jornada» del club quedan en el contenido como manchas de 44, sin parche)
    PQ + ' .cr-next .cr-go{justify-content:flex-start;margin:0 0 12px}',
    PQ + ' .cr-next .cr-go>.sp-btn:not(.sp-patch){flex:0 1 auto;--sp-h:44px;height:44px;min-height:44px}',
    PQ + ' .cr-next .cr-go>.sp-btn:not(.sp-patch) .sp-l{flex-direction:row;align-items:baseline;gap:6px;white-space:nowrap}',
    PQ + ' .cr-dock .sp-patch:is([data-act="nt-play"],[data-act="nt-sim"]){max-width:66vw}',
    // gala: una fila por premio (premio · nombre y club en una línea · nota); tú en dorado
    PQ + ' #crBody .cpr-gi{min-height:48px;padding:5px 12px}',
    PQ + ' #crBody .cpr-gw small:not(.cpr-why){flex:0 1 auto}',
    PQ + ' #crBody .cpr-stamp{width:26px;height:26px}',
    PQ + ' .card.cdv-off .cdv-why{margin:4px 0 8px}',
    PQ + ' .card.cdv-off .cdv-why li:nth-child(n+3){display:none}',
    PQ + ' .card.cdv-off :is(.cdv-cost,.cdv-cost+p.muted){display:inline-block;margin:0 8px 8px 0;padding:5px 10px;border-radius:8px 12px 9px 13px;font:700 var(--ph-cap)/1.3 var(--sp-ui);color:var(--sp-cream)}',
    PQ + ' .card.cdv-off .cdv-cost{background:rgba(143,227,110,.16);box-shadow:inset 4px 0 0 #8fe36e}',
    PQ + ' .card.cdv-off .cdv-cost+p.muted{background:rgba(255,138,152,.16);box-shadow:inset 4px 0 0 #ff8a98}',
    // Estrellas (votación) justo tras el partido; gala de premios arriba del fin de temporada
    PQ + ' #crBody[data-cv^="match"]>.card.as-card{order:-1}',
    PQ + ' #crBody[data-cv^="match"]>.card.cpr-gala{order:-3}',
    PQ + ' #crBody[data-cv^="match"]>.card.ph-dec-top{order:-4}',
    PQ + ' #crBody[data-cv^="match"]>.card.ln-end{order:-5}',   // (ronda 2: el fin de la cesión, la noticia, antes de la gala de premios)   // (ronda final: la selección del verano, encima de la gala)
    // hoja de ligas (fuera de #career: #spSheets)
    '#spSheets .cr-lgs .cr-lgs-g{margin:10px 0 6px;font:400 var(--ph-label,14px)/1.1 var(--sp-pop);letter-spacing:.03em;color:var(--sp-gold);text-shadow:2px 2px 0 var(--sp-ink)}',
    '#spSheets .cr-lgs .cr-lgs-g:first-child{margin-top:0}',
    '#spSheets .cr-lgs .cr-lgs-r{display:flex;flex-wrap:wrap;gap:12px 10px;padding:2px 2px 6px}',
    // ==== movil-aire, paquete carrera-flujo (24-nov-2026; notes/movil-aire.md §5.5). Solo html.ph (PQ / PS); PC igual.
    // ---- crear jugador: cabecera de una franja (‹ 44 · título · Playa | Pista en píldora de 2), campos en tarjetas de 2 columnas
    // (3 a .ph-w) con Nombre y Dificultad arriba, «Crear jugador» de una línea en la barra y, a su izquierda, lo que falta
    PQ + ' .cr-in:has(>.cr-body>.cf){grid-template-columns:44px minmax(0,1fr);grid-template-rows:var(--ph-bar) minmax(0,1fr) auto;gap:8px 12px}',
    PQ + ' .cr-in:has(>.cr-body>.cf)>.cr-head>.sp-back{justify-self:center;align-self:center;display:inline-grid;place-items:center;width:44px;height:44px;min-width:44px;min-height:44px;margin:0;padding:0;border:0;border-radius:50%;' +
      'background:var(--sp-ink);color:var(--sp-cream);box-shadow:0 0 0 2.5px var(--sp-cream),2px 3px 0 2.5px var(--sp-ink);transform:none;filter:none}',
    PQ + ' .cr-in:has(>.cr-body>.cf)>.cr-head>.sp-back>:not(svg),' + PQ + ' .cr-in:has(>.cr-body>.cf)>.cr-head>.sp-back>.sp-blob{display:none}',
    PQ + ' .cr-in:has(>.cr-body>.cf)>.cr-head>.sp-back>svg:not(.sp-blob){width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}',
    PQ + ' .cr-in:has(>.cr-body>.cf)>.cr-head>.sp-back:is(.kf,:focus-visible){outline:none;background:var(--sp-gold);color:var(--sp-ink)}',
    PQ + ' .cr-in:has(>.cr-body>.cf)>.cr-head>.cr-title{--cm-w:min(260px,48vw);padding:0 calc(var(--cm-w) + 12px) 0 2px}',
    PQ + ' .cr-in:has(>.cr-body>.cf)>.cr-head>.cr-title b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-cmode{grid-area:sb;justify-self:end;align-self:center;display:flex;flex-wrap:nowrap;gap:12px;width:min(268px,48vw);margin:0}',
    PQ + ' .cr-cmode>button{position:relative;flex:1 1 0;min-width:0;height:44px;min-height:44px;padding:0 8px;white-space:nowrap;font-size:var(--ph-label)}',
    PQ + ' .cr-cmode .cm-sv{position:absolute;top:-3px;right:-3px;width:12px;height:12px;border-radius:50%;background:var(--sp-lime,#b6f03c);box-shadow:0 0 0 2px var(--sp-ink)}',
    PQ + ' .cr-body:has(>.cf){padding:8px 6px 12px 2px}',
    PQ + ' .cf{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:row dense;gap:8px;align-items:start}',
    ':root.ph.ph-w:not(#_):not(#_):not(#_) #career .cf{grid-template-columns:repeat(3,minmax(0,1fr))}',
    PQ + ' .cf-col{display:contents}',
    PQ + ' .cf-col>div{order:6;min-width:0;padding:10px;border-radius:16px 20px 15px 19px/19px 15px 20px 16px;background:rgba(21,16,42,.93);box-shadow:0 0 0 2.5px var(--sp-ink),inset 0 0 0 2px rgba(255,244,220,.12),3px 4px 0 var(--sp-ink)}',
    PQ + ' .cf-col>div:has(>#crName){order:1}',
    PQ + ' .cf-col>div:has(>.diffs){order:2;grid-row:span 2}',
    PQ + ' .cf-col>div:has(>.stp){order:3}',
    PQ + ' .cf-col>div:has([data-act="pro-start"]){order:4;grid-column:1/-1}',
    PQ + ' .cf-col>div:has(>.cf-cc){order:4}',
    // (.ph-w, 3 columnas: Nombre | Dificultad | Inicio con sus dos opciones en filas; el dorsal bajo el nombre)
    ':root.ph.ph-w:not(#_):not(#_):not(#_) #career .cf-col>div:has([data-act="pro-start"]){order:3;grid-column:auto;grid-row:span 2}',
    ':root.ph.ph-w:not(#_):not(#_):not(#_) #career .cf .roles:has([data-act="pro-start"]){grid-template-columns:minmax(0,1fr)}',
    ':root.ph.ph-w:not(#_):not(#_):not(#_) #career .cf-col>div:has(>.stp){order:4}',
    // dorsal y país: el rótulo en la misma línea que el control (tarjeta de 64)
    PQ + ' .cf-col>div:is(:has(>.stp),:has(>.cf-cc)){display:flex;align-items:center;gap:10px}',
    PQ + ' .cf-col>div:is(:has(>.stp),:has(>.cf-cc))>label{flex:none;margin:0}',
    PQ + ' .cf-col>div:has(>.stp)>.stp{margin-left:auto}',
    PQ + ' .cf-col>div:has(>.cf-cc)>.cf-cc{flex:1 1 auto;min-width:0}',
    PQ + ' .cf-col>div:has(>.roles:not(.diffs)):not(:has([data-act="pro-start"])){order:5;grid-column:1/-1}',
    PQ + ' .cf .roles:not(.diffs):not(:has([data-act="pro-start"])){display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}',
    PQ + ' .cf-col>.card.confirm,' + PQ + ' .cf-col>.acts{order:9;grid-column:1/-1}',
    PQ + ' .cf>.card:not(.confirm){order:10;grid-column:1/-1;margin:4px 0 0;padding:10px 12px}',
    PQ + ' .cf>.card:not(.confirm) p{font-size:var(--ph-cap);line-height:1.35;margin:0}',
    PQ + ' .cf label{display:flex;align-items:center;gap:6px;min-height:18px;margin:0 0 6px;font:800 var(--ph-micro)/1.2 var(--sp-ui);letter-spacing:.1em;text-transform:uppercase;color:var(--sp-gold);text-shadow:none}',
    PQ + ' .cf label:has(>.cr-q){margin-bottom:14px}',
    PQ + ' .cf label .cr-q{position:relative;top:auto;right:auto;width:44px;height:44px;min-width:44px;min-height:44px;margin:-13px -8px -13px auto;font-size:15px;color:var(--sp-cream);transform:none;background:none;box-shadow:none;isolation:isolate}',
    PQ + ' .cf label .cr-q::before{content:"";position:absolute;inset:8px;z-index:-1;border-radius:50%;background:var(--sp-ink);box-shadow:0 0 0 2px var(--sp-cream)}',
    PQ + ' .cf input{min-height:48px;height:48px;font-size:18px}',
    PQ + ' .cf .roles.diffs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px}',
    PQ + ' .cf .roles.diffs button{min-height:44px;height:44px;padding:0 6px;font-size:var(--ph-label);text-align:center}',
    PQ + ' .cf .dh{margin:6px 0 0;font-size:var(--ph-cap);line-height:1.3;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}',
    PQ + ' .cf .dh~p.muted,' + PQ + ' .cf .seg~p.muted,' + PQ + ' .cf .roles~p.muted:not(.dh){display:none}',
    PQ + ' .cf .roles:not(.diffs){gap:10px 12px}',
    PQ + ' .cf .roles:not(.diffs) button{min-height:52px;padding:4px 8px;font-size:var(--ph-row);line-height:1.1}',
    PQ + ' .cf .roles:not(.diffs) button small{display:block;margin-top:2px;font-size:var(--ph-cap)!important;line-height:1.2;white-space:normal;overflow:visible;text-overflow:clip}',   // (ronda 2: hasta 2 líneas, sin «…»)
    PQ + ' .cf .roles:has([data-act="pro-start"]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px}',
    PQ + ' .cf .roles [data-act="pro-start"]{min-height:56px!important}',
    PQ + ' .cf .prev-box{margin:8px 0 0!important;padding:8px 10px}',
    PQ + ' .cf .prev-box>h3{display:none}',
    PQ + ' .cf .prev{grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:2px 10px;font-size:var(--ph-cap)}',
    PQ + ' .cf .prev b{font-size:var(--ph-label)}',
    PQ + ' .cf .stp{justify-content:flex-start;gap:12px}',
    PQ + ' .cf .stp b{font-size:26px;min-width:2ch;text-align:center}',
    PQ + ' .cf .stp button{width:44px;height:44px;min-width:44px;min-height:44px}',
    PQ + ' .cf p.cf-rl{margin:0;font-size:var(--ph-cap);line-height:1.3}',
    PQ + ' .cf .seg{gap:12px}' + PQ + ' .cf .seg button{min-height:44px;height:44px}',
    PQ + ' .cf-cc{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:48px;padding:0 14px;border-radius:12px 15px 11px 16px/14px 11px 16px 12px;background:var(--sp-cream);color:var(--sp-ink);box-shadow:0 0 0 2.5px var(--sp-ink),2px 3px 0 2.5px var(--sp-ink);font:400 var(--ph-row)/1.1 var(--sp-pop);text-transform:none;letter-spacing:.01em}',
    PQ + ' .cf-cc>span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cf-cc>i{flex:none;font-style:normal;font-size:20px}',
    PQ + ' .cf-cc:is(.kf,:focus-visible){outline:none;box-shadow:0 0 0 2.5px var(--sp-ink),0 0 0 5.5px var(--sp-gold)}',
    PQ + ' .cr-dock .cf-cnt{flex:1 1 auto;min-width:0;margin:0 auto 0 4px;font:700 var(--ph-cap)/1.25 var(--sp-ui);color:var(--sp-cream);text-shadow:1px 1px 0 var(--sp-ink);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}',
    PQ + ' .cr-dock .cf-cnt b{color:var(--sp-gold);font-weight:800}',
    PQ + ' .cr-dock .cf-cnt.ok b{color:var(--sp-lime,#b6f03c)}',
    // hoja del país (fuera de #career: #spSheets): continentes en pestañas y chips de 44 con 8 de hueco
    ':root.ph #spSheets .cc-sheet .cc-regs{display:flex;gap:8px;margin:0 0 12px}',
    ':root.ph #spSheets .cc-sheet .cc-regs>button{flex:1 1 0;min-height:44px}',
    ':root.ph #spSheets .cc-sheet .cc-chips{display:flex;flex-wrap:wrap;gap:8px}',
    ':root.ph #spSheets .cc-sheet .cc-chips[hidden]{display:none}',
    ':root.ph #spSheets .cc-sheet .cc-chips>button{min-height:44px;padding:0 14px}',
    // ---- ficha de oferta (también con rencor): club en una línea de 44 (escudo 32), cifras de 52, fichas de resumen y «i»
    PQ + ' .card.offer-full{padding:10px 12px}',
    PQ + ' .card.offer-full>.row{display:flex;flex-wrap:nowrap;align-items:center;gap:10px;min-height:44px;margin:0}',
    PQ + ' .card.offer-full>.row>:is(svg,.cr-kit,.sp-crest){flex:none;width:32px!important;height:32px!important}',
    PQ + ' .card.offer-full>.row>.grow{display:flex;align-items:baseline;gap:10px;min-width:0;flex:1 1 auto}',
    PQ + ' .card.offer-full>.row .bigname.cr-on{flex:0 1 auto;min-width:0;margin:0;font-size:var(--ph-head)!important}',
    PQ + ' .card.offer-full>.row .grow>p.muted{flex:1 1 0;min-width:0;margin:0!important;font-size:var(--ph-cap)}',
    PQ + ' .of-n{flex:none;align-self:center;padding:3px 9px;border-radius:8px 11px 9px 12px;background:var(--sp-ink2);color:var(--sp-cream);box-shadow:0 0 0 2px var(--sp-ink);font:700 var(--ph-micro)/1.2 var(--sp-ui);font-variant-numeric:tabular-nums}',
    PQ + ' .card.offer-full>.sp-heros.cr-oh{min-height:52px;margin:8px 0 10px}',
    PQ + ' .card.offer-full>.sp-heros.cr-oh>*{padding:3px 6px;justify-content:center}',
    PQ + ' .card.offer-full>.sp-heros.cr-oh .sp-hl{font-size:var(--ph-micro);line-height:1.15}',
    PQ + ' .of-chips{display:flex;flex-wrap:nowrap;align-items:center;gap:8px;margin:0 0 8px;min-width:0}',
    PQ + ' .of-chip{flex:0 1 auto;min-width:0}',
    PQ + ' .card.offer-full>.row .grow>p.of-hl{flex:none}',
    PQ + ' .card.offer-full>.row>.of-bond{flex:none}',
    PQ + ' .of-chip{display:inline-flex;align-items:baseline;gap:6px;max-width:100%;min-height:32px;box-sizing:border-box;padding:6px 10px;border-radius:9px 12px 10px 13px;background:rgba(255,244,220,.1);box-shadow:inset 0 0 0 1.5px rgba(255,244,220,.18);' +
      'font:700 var(--ph-label)/1.2 var(--sp-ui);color:var(--sp-cream);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .of-chip small{flex:none;font:800 var(--ph-micro)/1.2 var(--sp-ui);letter-spacing:.06em;text-transform:uppercase;color:var(--sp-gold)}',
    PQ + ' .of-chips>.cr-q{position:relative;top:auto;right:auto;flex:none;width:44px;height:44px;min-width:44px;min-height:44px;transform:none;font:700 17px/1 var(--sp-ui)}',
    PQ + ' :is(.of-chips,.offer-full>.row)>.of-bond{position:relative;display:inline-flex;align-items:center;gap:8px;width:auto;min-width:0;height:44px;min-height:44px;padding:0 8px 0 12px;border:0;border-radius:10px 13px 11px 14px;color:#fff;box-shadow:0 0 0 2px var(--sp-ink),2px 2px 0 2px var(--sp-ink);font:700 var(--ph-label)/1 var(--sp-ui);letter-spacing:0;text-transform:none;cursor:pointer}',
    PQ + ' .of-bond.r{background:var(--sp-danger,#e4572e)!important}' + PQ + ' .of-bond.g{background:#2a9d61!important}',
    PQ + ' .of-bond i{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:rgba(21,16,42,.35);font-style:normal}',
    PQ + ' .of-bond:is(.kf,:focus-visible){outline:none;box-shadow:0 0 0 2px var(--sp-ink),0 0 0 5px var(--sp-gold)}',
    PQ + ' .card.offer-full>p.of-yl{display:inline-block;margin:0 10px 0 0!important;font:800 var(--ph-micro)/1.2 var(--sp-ui);letter-spacing:.06em;text-transform:uppercase;color:var(--sp-gold)}',
    PQ + ' .card.offer-full>p.of-yl+.seg{display:inline-flex;vertical-align:middle;flex-wrap:nowrap;gap:12px}',
    PQ + ' .card.offer-full>p.of-yl+.seg button{min-width:52px;height:44px;min-height:44px;flex:0 0 auto}',
    PQ + ' .card.offer-full>.ph-no,' + PQ + ' .card.tp .ph-no,' + PQ + ' .card.offer-full .ph-no{display:none!important}',
    // ---- partido a medias: el marcador a 22, la nota en una línea de 12; «Seguir el partido» en la barra
    PQ + ' .card.cr-lock .cr-lock-sc b{font-size:22px}',
    PQ + ' .card.cr-lock .cr-lk-n{margin:4px 0 0;font-size:var(--ph-micro)}',
    // ---- previa de la prueba: cabecera de 56 (escudo 36, nombre 22), objetivos en minúscula de 14 en fichas de 40 de una línea,
    // «1 set a 15 · con petos» (con la «i») debajo; fuera la frase del cuerpo técnico. Todo sin desplazar a 568×320
    PQ + ' .card.tp{padding:8px 12px 10px}',
    PQ + ' .card.tp .tp-hero{min-height:56px;padding:4px 10px;gap:10px;margin:0 0 8px}',
    PQ + ' .card.tp .tp-hero :is(svg,.cr-kit){width:36px!important;height:36px!important}',
    PQ + ' .card.tp .tp-hero small{display:none}',
    PQ + ' .card.tp .tp-hero b{font-size:22px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .card.tp .tp-hero .muted{font-size:var(--ph-cap);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .card.tp .tp-eye{display:none}',
    PQ + ' .card.tp .tp-goals,' + PS + ' .card.tp .tp-goals{order:-1;display:flex;flex-wrap:nowrap;gap:8px;margin:0 0 8px;min-width:0}',
    PQ + ' .card.tp .tp-goals li,' + PS + ' .card.tp .tp-goals li{flex:0 1 auto;min-height:40px;max-width:100%;box-sizing:border-box;padding:4px 12px;font:700 14px/1.15 var(--sp-ui);letter-spacing:0;text-transform:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;hyphens:manual}',
    PQ + ' .card.tp .tp-goals li i,' + PS + ' .card.tp .tp-goals li i{display:none}',   // (el orden no importa: tres fichas de una línea)
    PQ + ' .card.tp .tp-fmt{order:0;display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;margin:0;font-size:var(--ph-label)}',
    PQ + ' .card.tp .tp-fmt>.cr-q{position:relative;top:auto;right:auto;width:44px;height:44px;min-width:44px;min-height:44px;margin:-4px 0 -4px auto;transform:none;font:700 17px/1 var(--sp-ui)}',
    // ==== movil-aire, paquete carrera-jugador-club (24-nov-2026; notes/movil-aire.md §5.3). Solo html.ph (PQ); PC igual.
    // «?» en línea (dentro de una fila: cabecera del club, compañero, rol, puesto, vestuario, entreno, selección)
    PQ + ' :is(.cr-chd,.cr-mth,.cr-ctl,.cr-tpos,.cr-lkr,.cr-ptr,.nt-sr)>.cr-q{position:relative;top:auto;right:auto;flex:none;width:44px;height:44px;min-width:44px;min-height:44px;margin:0 0 0 auto;padding:0;border:0;border-radius:50%;' +
      'background:var(--sp-ink);color:var(--sp-cream);box-shadow:0 0 0 2.5px var(--sp-cream),2px 3px 0 2.5px var(--sp-ink);font:400 var(--ph-row)/1 var(--sp-pop);letter-spacing:0;text-transform:none;text-shadow:none;transform:none}',
    PQ + ' :is(.cr-chd,.cr-mth,.cr-ctl,.cr-tpos,.cr-lkr,.cr-ptr,.nt-sr)>.cr-q:is(.kf,:focus-visible){outline:none;background:var(--sp-gold);color:var(--sp-ink)}',
    // ---- Jugador › Físico / Defensa / Ataque: «Nv 2 · 92/152 XP · [4 puntos]» en una línea, barra de 5 y atributos en 2 columnas (también a 568)
    // (se quedan las 3 sub-pestañas: con 3-4 atributos por grupo caben en 2 filas sin desplazar; fundidas serían 5 filas y habría que bajar)
    PQ + ' .cr-pcard{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:18px;row-gap:8px;padding-top:10px}',
    PQ + ' .cr-pcard .cr-pid{flex-wrap:nowrap;gap:10px}',
    PQ + ' .cr-pcard .cr-pid>.muted{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:600 var(--ph-label)/1.2 var(--sp-ui)}',
    PQ + ' .cr-pcard .cr-plv{font:400 var(--ph-row)/1 var(--sp-pop);color:var(--sp-gold)}',
    PQ + ' .cr-pcard>.xp{height:5px;margin:0 0 6px}',
    PQ + ' .cr-pcard .attr{grid-template-columns:minmax(0,1fr) auto 44px;grid-template-areas:"n v u" "b b u";column-gap:10px;row-gap:5px;align-items:center;min-height:52px;margin:0}',
    PQ + ' .cr-pcard .attr>span:first-child{grid-area:n;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-pcard .attr>.bar{grid-area:b;height:6px;align-self:start}',
    PQ + ' .cr-pcard .attr>b{grid-area:v;line-height:1}',
    PQ + ' .cr-pcard .attr>button{grid-area:u;width:44px;height:44px;min-width:44px;border-radius:50%}',
    PQ + ' .cr-pcard>p.cr-ptr{display:flex;align-items:center;gap:10px;margin:4px 0 0;font:600 var(--ph-label)/1.2 var(--sp-ui)}',
    // ---- Jugador › Firma: saques en rejilla de tarjetas de 64 (nombre 16 + 1 dato), sin cola; el detalle y «Elegir», en la hoja
    PQ + ' .cr-sigp .cr-sigg{margin:4px 0 12px}',
    PQ + ' .cr-sigp .cr-sgc{position:relative;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:3px;min-width:0;min-height:64px;margin:0;padding:8px 12px;border:0;' +
      'border-radius:12px 16px 13px 17px/16px 12px 17px 13px;background:var(--sp-cream);color:var(--sp-ink);box-shadow:0 0 0 2.5px var(--sp-ink),2px 3px 0 2.5px var(--sp-ink);text-align:left;text-transform:none;letter-spacing:0;text-shadow:none;transform:none;filter:none}',
    PQ + ' .cr-sigp .cr-sgc>b{max-width:100%;font:400 16px/1.1 var(--sp-pop);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-sigp .cr-sgc>small{max-width:100%;font:700 var(--ph-cap)/1.2 var(--sp-ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-sigp .cr-sgc>small>i{font-style:normal}',
    PQ + ' .cr-sigp .cr-sgc.on{background:var(--sp-gold)}',
    PQ + ' .cr-sigp .cr-sgc.lock{background:var(--sp-ink2);color:var(--sp-cream);opacity:.7}',
    PQ + ' .cr-sigp .cr-sgc:is(.kf,:focus-visible){outline:none;box-shadow:0 0 0 2.5px var(--sp-ink),0 0 0 5.5px var(--sp-gold),2px 3px 0 5.5px var(--sp-ink)}',
    PQ + ' .cr-sigp .cr-sgc:active{transform:translate(1px,2px)}',
    PQ + ' .cr-sigp .cr-sgg{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}',
    PQ + ' .cr-sigp .cr-sgg>label{margin:0;font:700 var(--ph-label)/1.2 var(--sp-ui)}',
    PQ + ' .cr-sigp .cr-sgg>.seg{flex:1 1 auto;gap:8px;margin:0}',
    PQ + ' .cr-sigp .cr-sgg>.seg>button{flex:1 1 0;min-height:44px;padding:0 8px;white-space:nowrap}',
    // insignias: tarjetas de 64 en rejilla de 2 (3 a 844+), la descripción en una línea
    PQ + ' .bdg{grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ph-card-gap)}',
    ':root.ph.ph-w:not(#_):not(#_):not(#_) #career .bdg{grid-template-columns:repeat(3,minmax(0,1fr))}',
    PQ + ' .bd{min-height:64px;padding:8px 10px;gap:8px}',
    PQ + ' .bd.lock{opacity:.7}',
    PQ + ' .card>.cr-q+.bdg{margin-top:28px}',   // (el «?» del sello no pisa la primera fila)
    // ---- Jugador › Estado: «Plan ›» pequeño en la fila del enfoque (nada en la barra de abajo); lesión con el muñeco en el sello
    PQ + ' .cr-trp .cr-trl{display:flex;align-items:center;gap:12px}',
    PQ + ' .cr-trp .cr-trl>p{flex:1 1 auto;min-width:0;margin:0}',
    PQ + ' .cr-trp .cr-trl>.cr-plgo{flex:none;min-height:44px;margin:0}',
    PQ + ' #crBody .inj-ph>h3 .inj-doll{float:none;width:28px;height:40px;margin:-8px 0 -8px -4px;transform:rotate(4deg)}',
    PQ + ' #crBody .inj-ph .inj-pb{grid-template-columns:auto minmax(48px,1fr) auto;gap:10px;margin:6px 0 4px}',
    PQ + ' #crBody .inj-ph .inj-pb>span:first-child{white-space:nowrap}',
    PQ + ' #crBody .inj .acts{margin:8px 0 10px}',
    PQ + ' #crBody .inj .acts>*{min-height:48px}',
    PQ + ' #crBody .inj-optc .inj-opt{margin:2px 0 6px}',
    // ---- Club › Ficha (tu club): cabecera de escudo 56 y nombre corto, datos en .ph-kv, el entrenador en una línea con su barra
    PQ + ' .cr-chd{align-items:center;gap:12px;flex-wrap:nowrap;margin:0 0 8px}',
    PQ + ' .cr-chd>:is(svg,.cr-kit,.sp-crest){flex:none;width:56px!important;height:56px!important}',
    PQ + ' .cr-chn{margin:0;font-size:20px!important;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-chs{margin:2px 0 0;font-size:var(--ph-cap);line-height:1.25;white-space:normal;overflow:visible;text-overflow:clip}',
    PQ + ' .cr-chs>span{display:block}',   // (ronda 2: patrocinador y categoría en 2 líneas si hace falta)
    PQ + ' .ph-kv>.w{grid-column:1/-1}',
    PQ + ' .ph-kv .cr-dots{display:inline-flex;gap:6px}',
    PQ + ' .ph-kv .cr-dot{width:18px;height:18px}',
    PQ + ' .cr-coach{margin:4px 0 0}',
    PQ + ' .cr-coach>.cr-coach-t{margin:0 0 6px;font:600 var(--ph-label)/1.2 var(--sp-ui)}',
    PQ + ' .cr-coach>.muted{margin:6px 0 0;font-size:var(--ph-cap)}',
    // Club › Equipo (pista): filas de 44 de una línea, el puesto como cabecera pegada arriba, tu fila resaltada
    PQ + ' .cr-team6{padding-top:8px}',
    PQ + ' .cr-team6 .cr-tpos{display:flex;align-items:center;gap:10px;margin:0 0 6px}',
    PQ + ' .cr-team6 .cr-tpos>span{padding:5px 12px;border-radius:9px 12px 10px 13px;background:var(--sp-gold);color:var(--sp-ink);box-shadow:0 0 0 2px var(--sp-ink);font:700 var(--ph-label)/1.2 var(--sp-ui)}',
    PQ + ' .cr-team6 .cr-t6h{position:sticky;top:-10px;z-index:2;height:28px;margin:6px 0 2px;padding:0 10px;border-radius:8px 11px 9px 12px;background:var(--sp-ink);color:var(--sp-gold);font:800 var(--ph-micro)/28px var(--sp-ui);letter-spacing:.06em;text-transform:uppercase}',
    PQ + ' .cr-team6 .cr-t6r{display:grid;grid-template-columns:minmax(0,1fr) auto 2.2em 12px 30px;align-items:center;column-gap:10px;min-height:44px;padding:0 10px;border-bottom:1px solid rgba(255,244,220,.1)}',
    PQ + ' .cr-team6 .cr-t6r.me{border-radius:10px;background:var(--sp-kit);color:var(--sp-kit-ink);box-shadow:0 0 0 2px var(--sp-ink)}',
    PQ + ' .cr-team6 .cr-t6n{min-width:0;font:400 var(--ph-row)/1.15 var(--sp-pop);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-team6 .cr-t6n>i{font:600 var(--ph-cap) var(--sp-ui)}',
    PQ + ' .cr-team6 .cr-t6d{font:600 var(--ph-cap)/1 var(--sp-ui);opacity:.8;white-space:nowrap}',
    PQ + ' .cr-team6 .cr-t6o{font:700 var(--ph-row)/1 var(--sp-ui);font-variant-numeric:tabular-nums;text-align:right}',
    PQ + ' .cr-team6 .cr-t6f{width:12px;height:12px;border-radius:50%;background:rgba(255,244,220,.4);box-shadow:0 0 0 1.5px var(--sp-ink)}',
    PQ + ' .cr-team6 .cr-t6f.g{background:#2fbf71}' + PQ + ' .cr-team6 .cr-t6f.g1{background:#9be08a}' + PQ + ' .cr-team6 .cr-t6f.r{background:#e0435a}' + PQ + ' .cr-team6 .cr-t6f.r1{background:#f0a05a}',
    PQ + ' .cr-team6 .cr-t6r>.tag{justify-self:center;min-width:26px;margin:0;padding:3px 0;text-align:center;justify-content:center}',
    // Club › Compañero: sin sello; retrato 48, fichas en una fila y la química (barra de 8) a la vista
    PQ + ' .cr-matep .cr-mth{align-items:center;gap:12px;flex-wrap:nowrap}',
    PQ + ' .pt.cr-pt48{flex:none;width:48px;height:48px;border-radius:11px}',
    PQ + ' .cr-matep .cr-chn{font-size:18px!important}',
    PQ + ' .cr-matep .cr-mtc{margin:4px 0 0!important;white-space:normal;display:flex;flex-wrap:wrap;gap:4px 6px;overflow:visible}',   // (ronda final: las fichas parten de línea; antes se cortaban en seco por la derecha)
    PQ + ' .cr-matep .cr-chem{margin:8px 0 6px}' + PQ + ' .cr-matep .cr-chem>p{font:600 var(--ph-label)/1.2 var(--sp-ui)}',
    PQ + ' .cr-matep .meter{height:8px}',
    // Club › Contrato: la caja de cifras y el rol en una línea con su «?»
    PQ + ' .cr-ctl{display:flex;align-items:center;gap:10px;margin:6px 0 0}',
    PQ + ' .cr-ctl>p{flex:1 1 auto;min-width:0;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:var(--ph-cap)}',
    PQ + ' .cr-ctl>p.cr-ctr{white-space:normal;display:block;text-overflow:clip;overflow:visible;line-height:1.25}',   // (ronda 2: la frase corta del rol, entera; la larga tras el «?»)   // (ronda final: la regla del rol en 2 líneas)
    // Club › Ofertas / cesiones: ofertas de una fila con «Ir cedido» de 48 a la derecha, el bloqueo arriba en rojo, condiciones en una tira
    PQ + ' .ln-ph .ln-why{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;margin:0 0 6px;font-size:var(--ph-cap)}',
    PQ + ' .ln-ph .ln-cond{margin:0 0 4px;display:flex;flex-wrap:wrap;gap:4px 6px;white-space:normal;overflow:visible}',   // (ronda 2: las condiciones con wrap, ninguna cortada)
    PQ + ' .ln-ph .offer-x.ln-o{padding:10px 0!important;border-top:1px solid rgba(255,244,220,.12)}',
    PQ + ' .ln-o>.row{align-items:center;gap:6px 10px;flex-wrap:wrap}',
    PQ + ' .ln-o>.row>.grow{flex:1 1 0}',
    PQ + ' .ln-o .ln-ol{margin:1px 0 0!important;font-size:var(--ph-micro);line-height:1.2;opacity:.85}',
    PQ + ' .ln-o .ln-om .ln-l{display:block}',
    PQ + ' .ln-o .ln-om .tag{margin-left:4px}',
    PQ + ' .ln-o>.row>:is(svg,.cr-kit,.sp-crest){flex:none;width:40px!important;height:40px!important}',
    PQ + ' :is(.ln-o,.ln-on6) .ln-on{margin:0;font-size:var(--ph-row)!important;line-height:1.15;white-space:normal;overflow:visible;text-overflow:clip}',
    PQ + ' :is(.ln-o,.ln-on6) .ln-om{margin:3px 0 0!important;font-size:var(--ph-cap);line-height:1.3;white-space:normal;overflow:visible;text-overflow:clip}',
    PQ + ' .ln-o>.row>.acts{flex:none;margin:0 0 0 auto}',
    PQ.replace('.ph', '.ph.ph-s') + ' .ln-o>.row>.acts{flex:1 0 100%;justify-content:flex-end}',
    PQ.replace('.ph', '.ph.ph-s') + ' .ln-o>.row>.acts>.sp-btn{flex:0 0 auto;width:auto;min-width:140px;max-width:none}',
    PQ + ' .ln-o>.row>.acts>.sp-btn{min-height:48px;--sp-h:48px}',
    PQ + ' .ln-ph>.acts.ln-pass{justify-content:flex-start;margin:10px 0 0}',
    PQ + ' .ln-ph>.acts.ln-pass>.sp-btn{flex:0 0 auto;width:auto}',
    // Club › Contrato: la respuesta del club arriba (renovación con lo que cambia en verde / rojo; el «no»); cedido con su tira
    PQ + ' .ln-ask .ln-ak{margin:0 0 6px;font-size:var(--ph-body)}',
    PQ + ' .ln-ask .ln-ac{margin:4px 0 0;font-size:var(--ph-cap)}',
    PQ + ' .ln-st .ln-up .sp-hn{color:#8be38f}' + PQ + ' .ln-st .ln-dn .sp-hn{color:#ff8a9a}',
    PQ + ' .ln-st .sp-hn{font-size:var(--ph-row)!important;white-space:normal;text-align:center;line-height:1.05}',
    PQ + ' .ln-on6>.row{align-items:center;gap:10px;flex-wrap:nowrap}',
    PQ + ' .cr-dock>.sp-btn:not(.sp-patch)[data-act="ln-ans"]{--sp-c:var(--sp-cream);--sp-tc:var(--sp-ink)}',   // (Prefiero salir / Insistir: neutros)
    // Club › Gente: filas de 56-72 (nombre + papel, cifra grande con «+2 ▲» y barra de 6); la frase y el último cambio al tocar
    PQ + ' .st-peop .st-pl{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}',
    ':root.ph.ph-w:not(#_):not(#_):not(#_) #career .st-peop .st-pl{grid-template-columns:repeat(2,minmax(0,1fr))}',
    PQ + ' .st-peop .st-pp.lf-item{margin:0;padding:0;border:0;background:none;box-shadow:none}',
    PQ + ' .st-pp>summary{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;min-height:56px;padding:6px 10px;border-radius:10px 13px 11px 14px;background:rgba(255,244,220,.07);list-style:none;cursor:pointer}',
    PQ + ' .st-pp>summary::-webkit-details-marker{display:none}',
    // (ronda final) la fila se abre al tocar (frase y último cambio): flecha ▾ que lo dice, ▴ abierta
    PQ + ' .st-pp>summary{grid-template-columns:minmax(0,1fr) auto 14px}',
    PQ + ' .st-pp>summary::after{content:"▾";justify-self:end;font:700 14px/1 var(--sp-ui);color:rgba(255,244,220,.7)}',
    PQ + ' .st-pp[open]>summary::after{content:"▴"}',
    PQ + ' .st-pp>summary:is(.kf,:focus-visible){outline:none;box-shadow:0 0 0 2.5px var(--sp-gold)}',
    PQ + ' .st-pp[open]>summary{background:rgba(255,244,220,.13)}',
    PQ + ' .st-pm{min-width:0}',
    PQ + ' #crBody .st-peop .st-pm>b{display:block;font:400 var(--ph-row)/1.15 var(--sp-pop);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .st-pm>small{display:block;font:600 var(--ph-cap)/1.2 var(--sp-ui);opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .st-pm>.st-bar{height:6px;margin:5px 0 0;color:var(--sp-gold)}',
    PQ + ' .st-pv{text-align:right}',
    PQ + ' #crBody .st-peop .st-pv>b{display:block;font:400 26px/1 var(--sp-pop);color:var(--sp-gold);font-variant-numeric:tabular-nums}',
    PQ + ' #crBody .st-peop .st-pv>small{display:block;margin-top:2px;font:700 var(--ph-cap)/1 var(--sp-ui);white-space:nowrap}',
    PQ + ' .st-pv>small.up{color:#8be38f}' + PQ + ' .st-pv>small.dn{color:#ff8a9a}',
    PQ + ' .st-pp>p{margin:6px 10px 4px;font-size:var(--ph-cap)}',
    // Jugador › Ropa: una fila (colores · «67/155 · 2 nuevos» · «Vestuario ›»)
    PQ + ' .cr-lookp .cr-lkr{display:flex;align-items:center;gap:12px}',
    PQ + ' .cr-lookp .cr-lkn{flex:1 1 auto;min-width:0;margin:0;font-size:var(--ph-body);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-lookp .cr-lkn>b{font:400 var(--ph-num)/1 var(--sp-pop);color:var(--sp-gold)}',
    PQ + ' .cr-lookp .cr-lkn>small{display:block;font-size:var(--ph-cap);opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-lookp .cr-lknu{color:var(--sp-gold);font-weight:700}',
    PQ + ' .cr-lookp .cr-lkn{white-space:normal;overflow:visible;text-overflow:clip}',   // (ronda final: «67/155 · 2 nuevos» entero; la 2.ª línea lleva su propio «…»)
    PQ + ' .cr-lookp .cr-lkr>.acts{flex:none;margin:0}',
    PQ + ' .cr-lookp .cr-lkr>.acts>.sp-patch{--sp-ph:48px;--sp-pt:18px}',
    PQ + ' .cr-lookp .cr-lkr>.acts>.sp-patch .sp-t{white-space:nowrap}',
    // Liga › Clubes › ficha: «‹» de 44, nombre corto, «liga · año · apodo» y «Esta temporada» en la cabecera; rencor en una franja
    PQ + ' .cw-cph .cw-chr{align-items:center;gap:10px;flex-wrap:nowrap;margin:0}',
    PQ + ' .cw-cph .cw-bk{flex:none;width:44px;height:44px;min-width:44px;min-height:44px;margin:0;padding:0;border:0;border-radius:50%;background:var(--sp-ink);color:var(--sp-cream);box-shadow:0 0 0 2.5px var(--sp-cream),2px 3px 0 2.5px var(--sp-ink);transform:none;filter:none}',
    PQ + ' .cw-cph .cw-bk>:is(.sp-blob,.sp-drops){display:none}',
    PQ + ' .cw-cph .cw-bk .sp-t{font:400 26px/1 var(--sp-pop);color:var(--sp-cream);text-shadow:none}',
    PQ + ' .cw-cph .cw-bk:is(.kf,:focus-visible){outline:none;background:var(--sp-gold)}' + PQ + ' .cw-cph .cw-bk:is(.kf,:focus-visible) .sp-t{color:var(--sp-ink)}',
    PQ + ' .cw-cph .cw-chr>:is(svg,.cw-crest,.cr-kit){flex:none;width:56px!important;height:56px!important;margin:0!important}',
    PQ + ' .cw-cph .cw-cn{margin:0;font-size:var(--ph-head)!important;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cw-cph .cw-ck{margin:2px 0 0;font:700 var(--ph-cap)/1.2 var(--sp-ui);color:var(--sp-gold);white-space:normal;overflow:visible;text-overflow:clip}',
    PQ + ' .cw-cph .cw-cs{flex:none;margin:0 2px 0 0;text-align:center}',
    PQ + ' .cw-cph .cw-cs>b{display:block;font:400 26px/1 var(--sp-pop);color:var(--sp-gold)}',
    PQ + ' .cw-cph .cw-cs>small{font:700 var(--ph-cap)/1 var(--sp-ui)}',
    PQ + ' .cw-cph .cw-bond{margin:8px 0 4px;padding:7px 10px;border-radius:9px 12px 10px 13px;font:600 13px/1.25 var(--sp-ui);color:var(--sp-cream);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cw-cph .cw-bond.r{background:rgba(224,67,90,.25);box-shadow:inset 4px 0 0 var(--sp-danger,#e0435a)}',
    PQ + ' .cw-cph .cw-bond.g{background:rgba(47,191,113,.22);box-shadow:inset 4px 0 0 #2fbf71}',
    PQ + ' .cw-cph .cw-chips{margin:6px 0 0!important;display:flex;flex-wrap:wrap;gap:4px;white-space:normal;overflow:visible}',
    PQ + ' .cw-cph .cw-chips>.chip{margin:0}',
    PQ + ' .cw-cph .cw-nick{margin:4px 0 0;font-size:var(--ph-cap);white-space:normal;overflow:visible;text-overflow:clip}',
    // Club › Selección: franja de 44 (bandera · país · estado · confianza), el partido en grande primero, tabla de filas de 36, el torneo como pie
    PQ + ' .card.nt-strip{padding:2px 10px}',
    PQ + ' .nt-strip .nt-sr{display:flex;align-items:center;gap:10px;min-height:44px;margin:0;white-space:nowrap}',
    PQ + ' .nt-strip .nt-sr>:is(.cr-kit,svg){flex:none;width:28px!important;height:28px!important}',
    PQ + ' .nt-strip .nt-sr>b{font:400 var(--ph-row)/1 var(--sp-pop);text-transform:uppercase;letter-spacing:.02em}',
    PQ + ' .nt-strip .nt-sr>.tag{margin:0}',
    PQ + ' .nt-strip .nt-sr>.nt-tr{margin-left:auto;font:700 var(--ph-cap)/1 var(--sp-ui)}',
    PQ + ' .nt-strip .nt-sr>.cr-q{margin-left:0}',
    PQ + ' .card:has(>.nt-foot) .nt-big{margin:0 0 8px}',
    PQ + ' .card:has(>.nt-foot) .nt-big>small{display:block;font:700 var(--ph-cap)/1.2 var(--sp-ui);opacity:.85}',
    PQ + ' .card:has(>.nt-foot) .nt-big>b{display:block;font:400 24px/1.1 var(--sp-pop);color:var(--sp-gold)}',
    PQ + ' #crBody .card:has(>.nt-foot) td{height:36px;padding-top:4px;padding-bottom:4px}',
    PQ + ' #crBody .card:has(>.nt-foot) table{border-spacing:0 3px}',
    PQ + ' .card:has(>.nt-foot) .nt-foot{margin:8px 0 0;font-size:var(--ph-cap)}',
    // Plan y pedir puesto: la lista de filas de 52 (gap 10), la elegida con marco dorado y ✓; la × de 44 cierra la lista
    PQ + ' #crBody .card .cdv-x{flex:none;width:44px;height:44px;min-width:44px;min-height:44px;margin:0;padding:0;border:0;border-radius:50%;background:var(--sp-ink);color:var(--sp-cream);' +
      'box-shadow:0 0 0 2.5px var(--sp-cream),2px 3px 0 2.5px var(--sp-ink);font:400 26px/1 var(--sp-pop);text-shadow:none;transform:none}',
    PQ + ' #crBody .card .cdv-x:is(.kf,:focus-visible){outline:none;background:var(--sp-gold);color:var(--sp-ink)}',
    PQ + ' #crBody .card .cdv-x>:is(.sp-blob,.sp-drops){display:none}' + PQ + ' #crBody .card .cdv-x .sp-t{font:400 26px/1 var(--sp-pop);color:inherit;text-shadow:none}',
    PQ + ' .ph-kv>.w>.v{white-space:normal;text-align:right;line-height:1.2;padding:4px 0}',
    PQ + ' #crBody .cdv-list{gap:10px}',
    PQ + ' #crBody .cdv-row.cdv-phr{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px;width:100%;min-height:52px;margin:0;padding:6px 14px;border:0;' +
      'border-radius:12px 16px 13px 17px/16px 12px 17px 13px;background:var(--sp-ink2);color:var(--sp-cream);box-shadow:0 0 0 2px rgba(255,244,220,.16);text-align:left;text-transform:none;letter-spacing:0;text-shadow:none;transform:none}',
    PQ + ' #crBody .cdv-phr .sp-t{font:400 var(--ph-row)/1.1 var(--sp-pop)}',
    PQ + ' #crBody .cdv-phr .sp-s{font:600 var(--ph-cap)/1.2 var(--sp-ui);white-space:nowrap;overflow:visible;text-overflow:clip;opacity:.9}',
    PQ + ' #crBody .cdv-phr.cdv-on{box-shadow:0 0 0 2px rgba(255,210,63,.55)}',
    PQ + ' #crBody .cdv-phr.cdv-pick{background:#2c2350;box-shadow:0 0 0 3px var(--sp-gold),2px 3px 0 3px var(--sp-ink)}',
    PQ + ' #crBody .cdv-phr:is(.kf,:focus-visible){outline:none;box-shadow:0 0 0 3px var(--sp-cream)}',
    PQ + ' #crBody .cdv-phr .cdv-ck{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--sp-gold);color:var(--sp-ink);font:800 16px/1 var(--sp-ui);font-style:normal}',
    PQ + ' #crBody .cdv-phr .cdv-star{margin-right:6px;color:var(--sp-gold);font-style:normal}',
    PQ + ' #crBody .cdv-phr .cdv-fit{display:flex;align-items:center;gap:8px}',
    PQ + ' #crBody .cdv-phr .cdv-fb{display:block;width:72px;height:6px;border-radius:3px;background:rgba(255,244,220,.2);overflow:hidden}',
    PQ + ' #crBody .cdv-phr .cdv-fb>i{display:block;height:100%;background:var(--sp-teal,#1fb5a8)}',
    PQ + ' #crBody .cdv-now,' + PQ + ' #crBody .cdv-dif{margin:0;font-size:var(--ph-cap)}',
    // ==== movil-aire, paquete carrera-liga-vida (24-nov-2026; notes/movil-aire.md §5.4). Solo html.ph (PQ / PX / LV); PC igual.
    // insignias en la tira: Bandeja = lo que espera respuesta (rojo); Logros = «2/31»
    PQ + ' #crSub .tab .tb-b{position:static;flex:none;margin:0 0 0 6px;min-width:20px;padding:2px 6px;border-radius:8px 10px 8px 9px;background:var(--sp-ink);color:var(--sp-gold);box-shadow:0 0 0 1.5px rgba(255,244,220,.35);' +
      'font:700 var(--ph-micro)/1.15 var(--sp-ui);letter-spacing:0;text-shadow:none;text-transform:none;font-style:normal;text-align:center}',
    PQ + ' #crSub .tab[data-tab="box"] .tb-b{background:var(--sp-danger);color:#fff6e4;box-shadow:0 0 0 1.5px var(--sp-ink)}',
    // ---- Mensajes › Bandeja: sin la cabecera verde (el número va en la pestaña); filas de 56 separadas 4, avatar 38, avance en una línea
    PX + ' .st-phone:has(>.st-clist),' + PX + ' .st-phone:has(>.st-empty){height:auto;max-height:none;overflow:visible;background:none;box-shadow:none;border-radius:0}',
    PX + ' .st-chat:has(.st-clist){padding:2px 2px 6px}',
    PX + ' .st-ctop{display:none}',
    PX + ' .st-clist{display:flex;flex-direction:column;gap:4px;overflow:visible;padding:2px}',
    PX + ' .st-conv{min-height:56px;padding:6px 12px;gap:10px;border-radius:12px 15px 12px 14px/14px 12px 15px 12px;background:#f3ecdf;box-shadow:0 0 0 2px #1d1530}',
    PX + ' .st-conv:is(:hover,:focus-visible,.kf){background:#dff3ef}',
    PX + ' .st-av{width:38px;height:38px}',
    PX + ' .st-cmid b{font-size:var(--ph-row);line-height:1.15}',
    PX + ' .st-cmid small{font-size:var(--ph-body);line-height:1.25}',
    PX + ' .st-cmid small.st-pv{text-align:left;white-space:normal;text-overflow:clip;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}',   // (ronda 2: ya cortada por palabra)
    PX + ' .st-cend small{font-size:var(--ph-micro);opacity:.75}',
    PX + ' .st-empty{background:#f3ecdf;border-radius:12px;color:#1d1530}',
    // ---- Mensajes › Redes: sin sello; la frase como subtítulo de 13; los 3 tonos en una fila de 3 (64-72, sin cola, gap 10)
    PQ + ' .st-wph>.st-wsub{margin:0 0 8px;font:600 13px/1.3 var(--sp-ui);color:rgba(255,244,220,.82)}',
    PQ + ' .st-wph .acts.st-acts{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px!important;margin:0 0 6px}',
    PQ + ' .st-wph .acts.st-acts>.sp-btn{flex:none;width:auto;max-width:none;min-width:0;min-height:64px!important;max-height:72px;height:auto;margin:0;padding:6px 8px;--sp-h:64px;overflow:hidden}',
    PQ + ' .st-wph .acts.st-acts>.sp-btn .sp-l{align-items:center;text-align:center;gap:2px}',
    PQ + ' .st-wph .acts.st-acts>.sp-btn .sp-t{font-size:var(--ph-row);line-height:1.1;white-space:nowrap}',
    PQ + ' .st-wph .acts.st-acts>.sp-btn small{display:block;margin:0;font:700 12px/1.2 var(--sp-ui);letter-spacing:0;text-transform:none;white-space:normal}',
    PQ + ' .st-wph .st-posts li{padding:6px 0!important}',
    PQ + ' .st-wph .st-posts p{font-size:var(--ph-body)}',
    // ---- Liga › Clasificación: filas de 44 (36 a 568x320, para ver 6) sin caja por fila (rayado), cabecera pegada y opaca, zonas como línea de color
    LV('league-table') + '{scroll-padding-top:40px}',
    LV('league-table') + '>.card{padding:10px 8px 10px}',
    LV('league-table') + ' table{border-spacing:0;font-size:var(--ph-body)}',
    LV('league-table') + ' td{height:44px;padding:0 6px;background:none;border-radius:0}',
    LV('league-table') + ' tbody tr:nth-child(even) td{background:rgba(255,244,220,.07)}',
    LV('league-table') + ' tbody tr.me td{background:var(--sp-kit);box-shadow:inset 0 2px 0 var(--sp-ink),inset 0 -2px 0 var(--sp-ink)}',
    LV('league-table') + ' tr.up td:first-child{box-shadow:inset 4px 0 0 #8fe36e}',
    LV('league-table') + ' tr.cup td:first-child{box-shadow:inset 4px 0 0 var(--sp-gold)}',
    LV('league-table') + ' tr.down td:first-child{box-shadow:inset 4px 0 0 var(--sp-danger)}',
    LV('league-table') + ' tbody tr.me td:first-child{box-shadow:inset 0 2px 0 var(--sp-ink),inset 0 -2px 0 var(--sp-ink),inset 4px 0 0 var(--sp-ink)}',
    LV('league-table') + ' td.pts{font-size:var(--ph-row)}',
    LV('league-table') + ' button.cw-tl-b{line-height:44px;min-height:44px}',
    LV('league-table') + ' table thead th{top:-10px;height:30px;box-shadow:0 -10px 0 var(--sp-ink)}',
    PS + ' #crBody[data-cv="league-table"] td{height:36px}',
    // (ronda final: el botón del club mide 44 de alto —toque mínimo— con −4 arriba y abajo: la fila se sigue viendo de 36)
    PS + ' #crBody[data-cv="league-table"] button.cw-tl-b{display:inline-block;line-height:44px;min-height:44px;margin:-4px 0;vertical-align:middle}',
    // ---- Liga › Calendario: filas de 40 separadas 4 y centradas; sin «Pendiente»; desvanecido arriba al desplazar
    LV('league-cal') + '>.card{padding-top:8px}',
    LV('league-cal') + ' .cal{gap:4px}',
    LV('league-cal') + ' .cal-r{min-height:40px;padding:0 10px;align-items:center}',
    LV('league-cal') + ' .cal-r .st-cal-tag{font-size:var(--ph-micro);padding:2px 7px;line-height:1.2}',
    LV('league-cal') + '.sp-less{-webkit-mask-image:linear-gradient(180deg,transparent,#000 16px);mask-image:linear-gradient(180deg,transparent,#000 16px)}',
    LV('league-cal') + '.sp-less.sp-more{-webkit-mask-image:linear-gradient(180deg,transparent,#000 16px,#000 calc(100% - var(--ph-fade)),transparent);mask-image:linear-gradient(180deg,transparent,#000 16px,#000 calc(100% - var(--ph-fade)),transparent)}',
    // ---- Liga › Copas (antes de jugarse): una fila de 48 por copa
    PQ + ' .card.cr-cupsph{padding:8px 12px 6px}',
    PQ + ' .cr-cupt{margin:0 0 2px;font:600 var(--ph-cap)/1.3 var(--sp-ui);opacity:.85}',
    PQ + ' .cr-cup{display:grid;grid-template-columns:24px minmax(0,1fr) auto;align-items:center;gap:10px;min-height:48px;border-top:1px solid rgba(255,244,220,.1)}',
    PQ + ' .cr-cupi{display:grid;place-items:center;color:var(--sp-gold)}' + PQ + ' .cr-cupi svg{width:24px;height:24px}',
    PQ + ' .cr-cupm{min-width:0}',
    PQ + ' .cr-cupm b{display:block;font:400 var(--ph-row)/1.15 var(--sp-pop);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-cupm small{display:block;font:600 var(--ph-cap)/1.2 var(--sp-ui);opacity:.82;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-cups{font:700 var(--ph-cap)/1.1 var(--sp-ui);white-space:nowrap;opacity:.8}' + PQ + ' .cr-cups.ok{color:#8fe36e;opacity:1}',
    // ---- Liga › Noticias: «T1 J4» en columna de 32, titular de 2 líneas, gap 10; las leídas en tinta, las nuevas en crema
    LV('league-news') + ' .cw-list{gap:10px}',
    LV('league-news') + ' :is(button,div).cw-nb{display:grid;grid-template-columns:32px minmax(0,1fr);align-items:center;gap:0 10px;min-height:48px;padding:6px 12px 6px 8px;transform:none;text-align:left}',
    LV('league-news') + ' :is(button,div).cw-nb.me,' + LV('league-news') + ' :is(button,div).cw-nb.rv{padding-left:14px}',
    LV('league-news') + ' .cw-nb small{display:block;white-space:normal;font:800 var(--ph-micro)/1.15 var(--sp-ui);letter-spacing:0;text-align:center}',
    LV('league-news') + ' .cw-nb small .cw-mk{display:none}',
    LV('league-news') + ' .cw-nb.fresh small::after{display:block;margin:3px auto 0}',
    LV('league-news') + ' .cw-nb b{font:600 var(--ph-body)/1.3 var(--sp-ui);display:block;overflow:visible}',   // (ronda 2: el titular entero, en 3 líneas si hace falta)
    LV('league-news') + ' :is(button,div).cw-nb:not(.fresh){background:var(--sp-ink2);color:var(--sp-cream)}',
    LV('league-news') + ' .cw-nb:not(.fresh) b{color:var(--sp-cream)}' + LV('league-news') + ' .cw-nb:not(.fresh) small{color:rgba(255,244,220,.7)}',
    // ---- Liga › Clubes: el número de clubes dentro del selector; filas de 48 en una línea (escudo 28 · nombre corto · «1r · 62» · ›)
    PQ + ' .cr-lgp-v .cr-lgp-n{font:600 var(--ph-cap)/1 var(--sp-ui);opacity:.75;white-space:nowrap}',
    LV('league-clubs') + ' .cw-list{gap:8px}',
    LV('league-clubs') + ' .cr-lgp{margin-bottom:16px}',
    PQ + ' button.cw-row.cw-rph{display:grid;grid-template-columns:28px minmax(0,1fr) auto 14px;align-items:center;gap:10px;min-height:48px;padding:0 12px}',
    PQ + ' .cw-rph>:is(svg,.cw-crest,.cr-kit){width:28px!important;height:28px!important}',
    PQ + ' button.cw-row.cw-rph:has(>.cw-mk){grid-template-columns:28px minmax(0,1fr) auto auto 14px}',
    PQ + ' .cw-rph>.cw-mk{margin:0;padding:2px 7px;white-space:nowrap}',
    PQ.replace('.ph', '.pv') + ' .cw-rph>.cw-mk{font-size:12px}',
    PQ + ' .cw-rph .cw-rnm{min-width:0;font:400 var(--ph-row)/1.15 var(--sp-pop);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left}',
    PQ + ' .cw-rph .cw-rs{font:700 var(--ph-label)/1 var(--sp-ui);font-variant-numeric:tabular-nums;white-space:nowrap;opacity:.9}',
    // ---- Vitrina (Palmarés, selección, Estrellas): el contador como ficha y «Temporadas ↓»; 5 huecos por fila (6-7 a .ph-w), iconos de 48
    // (40 a .ph-s), nombre corto de 2 líneas; las categorías sin nada, en una línea con huecos pequeños; rótulos de categoría pegados arriba
    PQ + ' .cr-anc{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px}',
    PQ + ' .cr-cnt{padding:5px 12px;border-radius:9px 12px 10px 13px;background:var(--sp-gold);color:var(--sp-ink);box-shadow:0 0 0 2px var(--sp-ink);font:600 var(--ph-label)/1.2 var(--sp-ui);white-space:nowrap}',
    PQ + ' .cr-cnt b{font:400 var(--ph-row)/1 var(--sp-pop)}',
    PQ + ' button.cr-anb{flex:none;min-height:44px;height:44px;margin:0 0 0 auto;padding:0 14px;border:0;border-radius:12px 16px 13px 17px/16px 12px 17px 13px;background:var(--sp-ink2);color:var(--sp-cream);' +
      'box-shadow:0 0 0 2px rgba(255,244,220,.28);font:700 var(--ph-label)/1 var(--sp-ui);letter-spacing:0;text-transform:none;text-shadow:none;transform:none;white-space:nowrap}',
    PQ + ' button.cr-anb:is(.kf,:focus-visible){outline:none;box-shadow:0 0 0 2.5px var(--sp-gold)}',
    PQ + ' .cr-ansec>.card:first-child>h3:first-child{position:sticky;top:-10px;z-index:3}',
    PQ + ' .card.tc.tc-ph{padding:6px 10px 10px}',
    PQ + ' .tc-ph .tc-pg{margin:0 0 8px}',
    PQ + ' .tc-ph .tc-pg>h4.tc-g{position:sticky;top:-10px;z-index:2;display:flex;align-items:center;gap:8px;height:24px;margin:0 -10px 4px;padding:0 10px;background:var(--sp-ink);font:400 var(--ph-micro)/24px var(--sp-pop);letter-spacing:.04em;color:var(--sp-gold)}',
    PQ + ' .tc-ph .tc-g small{font:700 var(--ph-micro)/1 var(--sp-ui);letter-spacing:0;color:rgba(255,244,220,.72)}',
    PQ + ' .tc-ph .tc-pr{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px 6px}',
    ':root.ph.ph-w:not(#_):not(#_):not(#_) #career .tc-ph .tc-pr{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}',
    PQ + ' .tc-ph button.tc-slot{min-height:0;padding:2px 0 4px;gap:4px;transform:none}',
    PQ + ' .tc-ph .tc-st{width:48px;height:48px}',
    PS + ' .tc-ph .tc-st{width:40px;height:40px}',
    PQ + ' .tc-ph .tc-n{display:block;-webkit-line-clamp:unset;overflow:visible;font:700 var(--ph-cap)/1.15 var(--sp-ui);text-align:center}',   // (ronda 2: el nombre del trofeo entero, 3 líneas si hace falta)
    PQ + ' .tc-ph .tc-slot.empty .tc-st{border:0;background:rgba(255,244,220,.1);opacity:.4}',
    PQ + ' .tc-ph .tc-slot.empty .tc-n{opacity:.75}',
    PQ + ' .tc-ph .tc-pg.empty{display:grid;grid-template-columns:minmax(92px,28%) minmax(0,1fr);align-items:center;gap:8px;margin:0 0 8px}',
    PQ + ' .tc-ph .tc-pg.empty>h4.tc-g{position:static;height:auto;margin:0;padding:0;background:none;line-height:1.2;flex-wrap:wrap;gap:2px 6px}',
    PQ + ' .tc-ph .tc-pg.empty .tc-pr{display:flex;flex-wrap:wrap;gap:8px}',
    PQ + ' .tc-ph .tc-pg.empty button.tc-slot{width:44px;min-height:44px;padding:0;justify-content:center;transform:none}',
    PQ + ' .tc-ph .tc-pg.empty .tc-st{width:36px;height:36px}',
    PQ + ' .tc-ph .tc-pg.empty .tc-slot.empty .tc-st{opacity:.55}',
    ':root.ph.ph-w:not(#_):not(#_):not(#_) #career .card.tc.tc-ph{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:18px}',   // (a 844+: las vacías, de dos en dos)
    ':root.ph.ph-w:not(#_):not(#_):not(#_) #career .tc-ph .tc-pg:not(.empty){grid-column:1/-1}',
    PQ + ' .tc-ph .tc-pg.empty .tc-n{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    // (ronda final: el nombre del título vuelve bajo cada hueco —12, 2 líneas— y el rótulo del grupo arriba, entero: «Internacional»)
    PQ + ' .tc-ph .tc-pg.empty{align-items:start}',
    PS + ' .tc-ph .tc-pg.empty{grid-template-columns:minmax(0,1fr);gap:4px}',   // (ronda 2: a 568, la categoría como título encima de su fila de trofeos)
    PQ + ' .tc-ph .tc-pg.empty>h4.tc-g{white-space:normal;overflow:visible;text-overflow:clip;padding-top:6px}',
    PQ + ' .tc-ph .tc-pg.empty button.tc-slot{width:76px;min-height:44px;flex-direction:column;justify-content:flex-start;gap:3px}',
    PQ + ' .tc-ph .tc-pg.empty .tc-n{position:static;width:auto;height:auto;margin:0;overflow:visible;clip:auto;white-space:normal;display:block;-webkit-line-clamp:unset;overflow-wrap:normal;hyphens:manual;font:600 var(--ph-micro)/1.12 var(--sp-ui);text-align:center;opacity:.8}',
    // selección (Vitrina): una línea con «Ver selección» de 44 a la derecha
    LV('honors-') + ' .card:has(>.acts>[data-act="nt-go"]){display:flex;align-items:center;gap:12px;flex-wrap:nowrap}',
    LV('honors-') + ' .card:has(>.acts>[data-act="nt-go"])>p{flex:1 1 auto;min-width:0;margin:0;font-size:var(--ph-cap)}',
    LV('honors-') + ' .card:has(>.acts>[data-act="nt-go"])>.acts{flex:none;margin:0}',
    LV('honors-') + ' .card:has(>.acts>[data-act="nt-go"])>.acts>.sp-btn{--sp-h:44px;min-height:44px;flex:0 0 auto}',
    // ---- Vida › Cifras: primero la tira de 4 cifras de la carrera (64); «Ver tabla completa» de 44 junto al encabezado y PG tras «?»
    PQ + ' .ss-car{margin:0 0 16px}',
    PQ + ' #crBody .ss-car .ss-heros{margin:0;min-height:64px}',
    PQ + ' #crBody .ss-car .ss-heros .sp-hn{font-size:var(--ph-num)}',
    PQ + ' #crBody .ss-car .ss-heros .sp-hl{font-size:var(--ph-cap)}',
    PQ + ' .card.ss-stph{position:relative}',
    PQ + ' .ss-stph>.ss-hr{display:flex;align-items:center;gap:10px;min-height:44px;margin:0 0 4px}',
    PQ + ' .ss-stph>.ss-hr>b{flex:1 1 auto;font:400 var(--ph-row)/1.1 var(--sp-pop);color:var(--sp-gold)}',
    PQ + ' .ss-stph>.ss-hr>.cr-q{position:relative;top:auto;right:auto;margin:0;transform:none}',
    PQ + ' #crBody .ss-stph .ss-tbl>.sp-tbl-all{position:absolute;top:12px;right:66px;margin:0;--sp-h:44px;min-height:44px;height:44px}',
    // ---- Vida › Ajustes: una tarjeta con filas de 52 (rótulo · segmentado de 44 con gap 8 · «?»), la frase del nivel en una línea
    PQ + ' .card.cr-opts{padding:4px 12px}',
    PQ + ' .cr-orow{display:grid;grid-template-columns:auto minmax(0,1fr) 44px;grid-template-areas:"l s q" "h h h";align-items:center;column-gap:10px;min-height:52px;padding:6px 0;border-top:1px solid rgba(255,244,220,.12)}',
    PQ + ' .cr-opts>.cr-orow:first-child{border-top:0}',
    PQ + ' .cr-orow>.cr-ol{grid-area:l;font:400 var(--ph-row)/1.1 var(--sp-pop);white-space:nowrap}',
    PQ + ' .cr-orow>.seg{grid-area:s;display:flex;gap:8px;margin:0;min-width:0}',
    PQ + ' .cr-orow>.seg>button{flex:1 1 0;min-width:0;min-height:44px;padding:0 4px;white-space:nowrap;font-size:var(--ph-label)}',
    PQ + ' .cr-orow>.cr-q{grid-area:q;position:relative;top:auto;right:auto;margin:0;transform:none}',
    PQ + ' .cr-orow>.cr-oh{grid-area:h;margin:2px 0 0;font:600 var(--ph-cap)/1.3 var(--sp-ui);color:rgba(255,244,220,.8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .cr-opts>.note:empty{display:none}',
    // ---- Vida › Fama: «113 seguidores · Desconocido» + «Legado ↓» + «?» en una fila, la barra de 8 con lo que falta; ≤ 140 px
    PQ + ' .card.lf-fph{padding:8px 12px 10px}',
    PQ + ' .lf-fph>.lf-fr{display:flex;align-items:center;gap:10px;min-height:44px}',
    PQ + ' .lf-fph .lf-fn{flex:none;font:400 var(--ph-num)/1 var(--sp-pop);color:var(--sp-gold)}',
    PQ + ' .lf-fph .lf-ft{flex:1 1 auto;min-width:0;font:600 var(--ph-label)/1.2 var(--sp-ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .lf-fph .lf-ft b{color:var(--sp-gold)}',
    PQ + ' .lf-fph .lf-fr>.cr-q{position:relative;top:auto;right:auto;margin:0;transform:none}',
    PQ + ' .lf-fph>.lf-fb{display:grid;grid-template-columns:minmax(60px,1fr) auto;align-items:center;gap:10px;margin:4px 0 0}',
    PQ + ' .lf-fph>.lf-fb>.bar{height:8px;margin:0}',
    PQ + ' .lf-fph>.lf-fb>small{font:600 var(--ph-cap)/1.2 var(--sp-ui);white-space:nowrap;opacity:.88}',
    PQ + ' .lf-fph>.lf-fx{margin:4px 0 0;font:600 var(--ph-cap)/1.3 var(--sp-ui);opacity:.75;white-space:normal;overflow-wrap:anywhere}',   // (sin elipsis: las sanciones de la temporada solo se ven aquí)
    LV('life-') + ' .lf-item{min-height:54px;padding:5px 0;gap:10px;align-items:center}',
    LV('life-') + ' .lf-item>div{min-width:0}',
    LV('life-') + ' .lf-item>div>b{font-size:var(--ph-row);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    LV('life-') + ' .lf-item>div>small{display:block;font-size:var(--ph-cap);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    LV('life-') + ' .lf-item>.sp-btn:not(.sp-patch){flex:none;min-width:0!important;min-height:44px;height:44px;--sp-h:44px;padding:0 12px}',
    LV('life-') + ' .lf-item>.sp-btn[aria-disabled="true"]{opacity:.75}',
    // ---- Vida › Tienda: un encabezado «Material · Ahorros 1.000 € · ?», filas de 52 con el precio en un botón de 44 y «Nv 0/3»
    PQ + ' .lf-sph>.lf-shd{display:flex;align-items:center;gap:10px;min-height:44px;margin:0 0 8px}',
    PQ + ' .lf-sph>.lf-shd>h3{margin:0;padding:0;background:none;box-shadow:none;transform:none;font:400 var(--ph-row)/1.1 var(--sp-pop);color:var(--sp-gold);letter-spacing:0;text-transform:none}',
    PQ + ' .lf-sph>.lf-shd>.lf-sav{flex:1 1 auto;min-width:0;font:600 var(--ph-label)/1.2 var(--sp-ui);white-space:nowrap}',
    PQ + ' .lf-sph>.lf-shd>.lf-sav b{color:var(--sp-gold)}',
    PQ + ' .lf-sph>.lf-shd>.cr-q{position:relative;top:auto;right:auto;margin:0;transform:none}',
    // (1.24.0: con los precios en salpis el botón es más ancho y «Gafas de sol polarizadas» salía con «…»: el nombre baja de línea)
    PQ + ' .lf-sph .lf-item>div>b{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px}',
    PQ + ' .lf-sph .lf-nm{min-width:0;white-space:normal;overflow:visible;text-overflow:clip}',
    PQ + ' .lf-nv{flex:none;padding:1px 7px;border-radius:7px 9px 7px 8px;background:var(--sp-ink);color:var(--sp-gold);font:700 var(--ph-micro)/1.3 var(--sp-ui);font-style:normal;letter-spacing:0}',
    PQ + ' .lf-short{color:#ff9aa8}',
    // ---- Vida › Logros: tarjetas de 3 líneas en 2 columnas (3 a .ph-w), barra de 6 con «1/5 · premio»; los conseguidos plegados al final
    PQ + ' .lf-gph .lf-ach{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
    ':root.ph.ph-w:not(#_):not(#_):not(#_) #career .lf-gph .lf-ach{grid-template-columns:repeat(3,minmax(0,1fr))}',
    PQ + ' .lf-gph .lf-a{min-width:0;padding:8px 10px}',
    PQ + ' .lf-gph .lf-a>b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;font-size:var(--ph-row);line-height:1.15;white-space:normal;overflow:hidden;text-overflow:clip}',   // (ronda final: el nombre en 2 líneas, sin «…»)
    PQ + ' .lf-gph .lf-a>small{display:block;margin:1px 0 0;font-size:var(--ph-cap);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .lf-gph .lf-gp{display:grid;grid-template-columns:minmax(28px,1fr) minmax(0,max-content);align-items:center;gap:8px;margin:5px 0 0}',
    PQ + ' .lf-gph .lf-gp>.bar{height:6px;margin:0}',
    PQ + ' .lf-gph .lf-gp>small{font:700 var(--ph-cap)/1.2 var(--sp-ui);white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--sp-gold)}',
    // (1.24.0: «193/2.000 · +1.000 salpis» no cabía en la tarjeta: la cifra y el premio bajan de línea por el «·», sin «…»)
    PQ + ' .lf-gph .lf-gp>small{white-space:normal;overflow:visible;text-overflow:clip}' + PQ + ' .lf-gph .lf-gp>small>:is(.lf-gn,.lf-gr){white-space:nowrap}',
    PQ + ' .lf-gph .lf-gd{margin:10px 0 0}',
    PQ + ' .lf-gph .lf-gd>summary{display:flex;align-items:center;min-height:44px;padding:0 4px;font:700 var(--ph-label)/1.2 var(--sp-ui);cursor:pointer}',
    PQ + ' .lf-gph .lf-gd>summary:is(.kf,:focus-visible){outline:none;box-shadow:0 0 0 2.5px var(--sp-gold);border-radius:10px}',
    // ---- Vida › Camino: resumen en una línea + barra de 8; el camino como tira que se desliza, con tu nivel al centro
    PQ + ' .ss-pph>.ss-sum{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 10px;margin:0 0 6px;font:600 var(--ph-body)/1.3 var(--sp-ui)}',
    PQ + ' .ss-pph>.ss-sum b{font:400 var(--ph-row)/1 var(--sp-pop);color:var(--sp-gold)}',
    PQ + ' #crBody .ss-pph .sp-bar{height:8px;margin:0 3px 8px}',
    PQ + ' #crBody .ss-pph .ss-track.ss-hz{display:flex;align-items:center;gap:8px;margin:0 -6px;padding:8px 10px;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:none;' +
      '-webkit-mask-image:linear-gradient(90deg,transparent,#000 16px,#000 calc(100% - 16px),transparent);mask-image:linear-gradient(90deg,transparent,#000 16px,#000 calc(100% - 16px),transparent)}',
    PQ + ' #crBody .ss-hz .ss-n{flex:none;width:60px;min-height:56px;transform:none}',
    PQ + ' #crBody .ss-hz .ss-n.pz,' + PQ + ' #crBody .ss-hz .ss-n.cur{width:auto;min-width:64px;padding-left:6px;padding-right:6px}',   // (ronda final: «Prenda» entera)
    PQ + ' #crBody .ss-hz .ss-n small{white-space:nowrap;word-break:keep-all;overflow-wrap:normal}',
    PQ + ' #crBody .ss-hz .ss-n:not(.pz):not(.cur){width:20px;height:20px;min-height:20px;padding:0;border-radius:50%}',
    PQ + ' #crBody .ss-hz .ss-n:not(.pz):not(.cur) b{font:700 12px/1 var(--sp-ui)}',
    PQ + ' #crBody .ss-hz .ss-n.nx{outline:2.5px solid var(--sp-gold);outline-offset:1px}',
    // ---- Partido › Fin de semana de las Estrellas: cada concurso en una fila compacta (nombre + estado, marca a 13, podio en 3 fichas
    // de 14) con sus botones de 44 a la derecha
    PQ + ' .as-event .as-row.as-rph{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"t a" "m a" "p p";align-items:center;gap:2px 10px;padding:6px 10px}',
    PQ + ' .as-rph>.as-rt{grid-area:t;display:flex;align-items:center;gap:8px;min-width:0;margin:0}',
    PQ + ' .as-rph>.as-rt>.as-rn{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .as-rph>.as-rt>.as-tag{flex:none;margin:0}',
    PQ + ' .as-rph>.as-rm{grid-area:m;min-width:0;font-size:13px;white-space:normal;overflow:visible;text-overflow:clip}',   // (ronda 2: «Marca a batir: 18 de Hugo Dubois | 1 intento» entera)
    PQ + ' .as-rph>.as-pod{grid-area:p;display:flex;gap:6px;min-width:0;margin:2px 0 0;overflow:hidden}',
    PQ + ' .as-pod>span{flex:0 1 auto;min-width:0;padding:2px 8px;border-radius:8px 10px 8px 11px;background:rgba(21,16,42,.4);font:700 14px/1.25 var(--sp-ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    PQ + ' .as-pod>span.me{background:var(--sp-gold);color:var(--sp-ink)}',
    PQ + ' .as-rph>.acts.as-acts{grid-area:a;flex-direction:row;flex-wrap:nowrap;align-items:center;gap:8px;margin:0}',
    PQ + ' .as-rph>.acts.as-acts>.sp-btn{flex:none;min-height:44px;height:44px;--sp-h:44px;max-width:none;min-width:0;padding:0 12px}',
    PQ + ' .as-rph>.as-pod>span{flex:0 0 auto}',
    PQ + ' .as-rph>ol.as-rank{grid-column:1/-1;grid-row:4}'
  ].join('\n');

  // =================================================================== construcción
  function build() {
    if (root) return;
    ensureCss();
    root = document.createElement('div'); root.id = 'career'; root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Carrera');
    root.innerHTML = '<div class="cr-in"><div class="cr-head"></div><div class="cr-tabs" id="crTabs" role="tablist" aria-label="Secciones de la Carrera"></div>' +
      '<div class="cr-sub" id="crSub" role="tablist" aria-label="Apartados" hidden></div><div class="cr-body" id="crBody"></div>' +
      '<div class="cr-dock sp-dock" id="crDock" hidden></div></div>';
    (document.getElementById('app') || document.body).appendChild(root);
    head = root.querySelector('.cr-head'); tabsEl = root.querySelector('.cr-tabs'); subEl = root.querySelector('.cr-sub'); body = root.querySelector('.cr-body'); dock = root.querySelector('.cr-dock');
    // SPLAT (etapa 2): pestañas en trazos de pincel y el dibujo de manchas, parche y sellos en lo que se repinta (VB.Splat.watch)
    tabsEl.classList.add('sp-tabs'); subEl.classList.add('sp-tabs'); root.classList.add('sp-car');
    if (VB.Splat && VB.Splat.watch) { try { VB.Splat.watch(root); } catch (e) { } }
    if (VB.Splat && VB.Splat.info) { try { VB.Splat.info(root); } catch (e) { } }   // «?» de las explicaciones (móvil) → hoja
    root.addEventListener('click', onClick);
    // móvil (movil-aire §5.2): Faro en una franja de una línea; tocarla enseña la frase entera (los botones van aparte)
    body.addEventListener('click', function (e) {
      if (!PH()) return; var t = e.target, m = t && t.closest ? t.closest('.cw-mentor') : null;
      if (m && VERT() && m.classList.contains('cw-fold') && (!t.closest('button') || t.closest('.cw-pv'))) { pvMentor(m); return; }   // (vertical: la escena, en hoja)
      if (m && !t.closest('button')) m.classList.toggle('ph-open');
    });
    root.addEventListener('input', function (e) { if (e.target && e.target.id === 'crName') { form.name = e.target.value; phCreateCnt(); } });
    root.addEventListener('pointerdown', function () { var k = root.querySelectorAll('.kf'); for (var i = 0; i < k.length; i++) k[i].classList.remove('kf'); }, { passive: true });
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('vb:ph', function () { if (open) render(); });   // (móvil ↔ PC: columna de apartados, tira, nombres cortos)
    // deslizar el dedo sobre el contenido (≥ 56 px en horizontal, como VB.UI.tabs): sub-pestaña si la hay, si no apartado / oferta.
    // Aquí y no en el componente porque las dos barras comparten el mismo contenido (.cr-body)
    var sw0 = null;
    body.classList.add('tab-swipe');
    body.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' || (e.target.closest && e.target.closest('input,table,.lg-sw,.seg'))) { sw0 = null; return; }
      sw0 = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    }, { passive: true });
    body.addEventListener('pointerup', function (e) {
      if (!sw0 || e.pointerId !== sw0.id) return;
      var dx = e.clientX - sw0.x, dy = e.clientY - sw0.y, dt = performance.now() - sw0.t; sw0 = null;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6 && dt < 700) { var tb = barApi('sub'); if (tb) tb.step(dx < 0 ? 1 : -1, 'swipe'); }
    }, { passive: true });
    body.addEventListener('pointercancel', function () { sw0 = null; }, { passive: true });
  }

  // =================================================================== render
  function render() {
    if (!root) return;
    try { root.classList.toggle('cr-coopg', coopGuest()); } catch (e) { }   // (Carrera cooperativa: el invitado ve lo que no puede tocar apagado)
    if (open) { var cc = C() && C().get(); backdrop(cc ? (isHall(cc) ? 'hall' : 'beach') : ''); }   // (cambiar de Carrera playa/pista con el hub abierto)
    try { renderInner(); }
    catch (e) {   // guardado raro que career.js no ha sabido reparar: no dejar el hub vacío y sin salida
      try { if (window.console) console.error('CareerUI.render', e); } catch (e2) { }
      renderBroken();
    }
    try { phFlow(); } catch (e) { }
    try { phDecide(); } catch (e) { }
    try { splatify(); } catch (e) { }
    try { phDock(); } catch (e) { }
    try { pvAfter(); } catch (e) { }
  }
  // ---- (ronda 2, carrera-marco-v) Carrera en VERTICAL (html.pv). notes/movil-aire.md §8.6.3.
  /** El contenido del móvil (PH = mob) en vertical se pinta con el CSS de contenido de horizontal: copia de las reglas «:root.ph … #career»
   *  de TODAS las hojas de la Carrera (career-ui y extensiones, también las que se inyectan más tarde) como «:root.pv.pv …» (una clase más:
   *  gana a las reglas de PC y a las «:root:not(.ph)»), SIN las del marco (cabecera, raíl, tira, barra de abajo, sobre: las pone PV_CSS con
   *  PW, que gana a la copia) ni las de .ph-s / .ph-w. Y las variables de los componentes SPLAT de index.html (:root.ph … .sp-btn{…}), como
   *  «:root.pv … #career .sp-btn{…}» con el mismo peso. Una vez por hoja (se repasa si su texto crece). Sin .pv no hace nada. */
  var pvSeen = typeof WeakMap !== 'undefined' ? new WeakMap() : null, pvEl = null;
  var PV_SKIP = /\.cr-(in|head|tabs|sub|dock|mail|title|ovr|hcr)\b|#cr(Tabs|Sub|Dock)\b|#career$/;
  var PV_SP = /^:root\.ph:not\(#_\):not\(#_\):not\(#_\) ((?:\.sp-|:is\(\.sp-|\[data-sp-s)[^#]*)$/;
  function selSplit(s) {
    var out = [], d = 0, a = 0;
    for (var i = 0; i < s.length; i++) { var ch = s[i]; if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; else if (ch === ',' && !d) { out.push(s.slice(a, i).trim()); a = i + 1; } }
    out.push(s.slice(a).trim()); return out;
  }
  function pvWalk(rules, out) {
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (r.type === 1) {
        var ps = selSplit(r.selectorText || ''), keep = [];
        ps.forEach(function (p) {
          if (/\.ph-[sw]\b/.test(p) || !/:root\.ph(?![\w-])/.test(p)) return;
          var m = PV_SP.exec(p);
          if (m) { keep.push(':root.pv:not(#_):not(#_) #career ' + m[1]); return; }
          if (p.indexOf('#career') < 0 || PV_SKIP.test(p)) return;
          keep.push(p.replace(/:root\.ph(?![\w-])/g, ':root.pv.pv'));
        });
        if (!keep.length || !r.style || !r.style.cssText) continue;
        var ct = r.style.cssText, sel = keep.join(',');
        // (sin recortes, §8.3) lo que en horizontal cabe en una línea con «…», en vertical parte en dos (salvo los nombres data-trunc)
        if (!/data-trunc/.test(sel)) ct = ct.replace(/text-overflow:\s*ellipsis/g, 'text-overflow: clip').replace(/white-space:\s*nowrap/g, /text-overflow/.test(ct) ? 'white-space: normal' : 'white-space: nowrap').replace(/-webkit-line-clamp:\s*\d+/g, '-webkit-line-clamp: unset');
        out.push(sel + '{' + ct + '}');
      } else if (r.type === 4 && r.cssRules) {
        var inn = []; pvWalk(r.cssRules, inn); if (inn.length) out.push('@media ' + r.media.mediaText + '{' + inn.join('\n') + '}');
      } else if (r.type === 12 && r.cssRules) {
        var ins = []; pvWalk(r.cssRules, ins); if (ins.length) out.push('@supports ' + r.conditionText + '{' + ins.join('\n') + '}');
      }
    }
  }
  function pvClone() {
    if (!pvSeen || !VERT() || typeof document === 'undefined') return;
    var L = document.querySelectorAll('style'), add = [];
    for (var i = 0; i < L.length; i++) {
      var st = L[i]; if (st === pvEl) continue;
      var tx = st.textContent || '', n = tx.length; if (pvSeen.get(st) === n) continue; pvSeen.set(st, n);
      if (tx.indexOf(':root.ph') < 0) continue;
      var rs = null; try { rs = st.sheet && st.sheet.cssRules; } catch (e) { rs = null; }
      if (rs) pvWalk(rs, add);
    }
    if (!add.length) return;
    if (!pvEl) { pvEl = document.createElement('style'); pvEl.id = 'careerPvCopy'; }
    pvEl.textContent += add.join('\n') + '\n';
    (document.head || document.body).appendChild(pvEl);
  }
  /** Tras pintar (vertical): Faro plegado en una tira bajo lo que da nombre a la pantalla (la escena entera, en hoja), la tira de
   *  sub-pestañas como segmentado si caben (≤ 4) y la barra de abajo como pie (dock encima). */
  /** (ronda 2, carrera-flujo-v) .pv-sq: marca .pv-nl el dato que empieza una línea nueva (su «|» de delante no se pinta). */
  function pvSq() {
    if (!body || !VERT()) return;
    Array.prototype.forEach.call(body.querySelectorAll('.pv-sq'), function (q) {
      var y = null;
      Array.prototype.forEach.call(q.children, function (k) { k.classList.remove('pv-nl'); });
      Array.prototype.forEach.call(q.children, function (k) { var t = k.offsetTop; if (y != null && t > y + 2) k.classList.add('pv-nl'); y = t; });
    });
  }
  function pvAfter() {
    if (!root || !VERT()) return;
    pvClone();
    // (carrera-flujo-v) datos que parten de línea (.pv-sq, career-prologue spv): el «|» de delante, fuera en el que empieza línea
    try { requestAnimationFrame(pvSq); } catch (e) { pvSq(); }
    var m = body && body.querySelector('.cw-mentor');
    if (m && !m.querySelector('.cw-pv')) {
      var nx = body.querySelector('.cr-next'), dec = body.querySelector('.ph-dec,.ph-decp');
      var at = dec && dec.parentNode === m.parentNode ? dec : nx && nx.parentNode === m.parentNode ? nx : null;
      if (at && (at.compareDocumentPosition(m) & 2)) at.parentNode.insertBefore(m, at.nextSibling);   // (Faro iba antes: pasa detrás)
      var b = document.createElement('button'); b.type = 'button'; b.className = 'cw-pv'; b.setAttribute('aria-label', 'Leer lo que dice Faro'); b.textContent = 'Ver';
      var h3 = m.querySelector('h3'); (h3 && h3.parentNode ? h3.parentNode.parentNode : m).appendChild(b);
      m.classList.add('cw-fold');
    }
    // (carrera-jugador-club-v) el «?» que va dentro del título-sello (Estado físico, Cómo entrar…) sale a la esquina de su tarjeta
    if (body) Array.prototype.forEach.call(body.querySelectorAll('.card>h3:first-child>.cr-q'), function (q) {
      var cd = q.parentNode.parentNode; if (cd.querySelector(':scope>.cr-q')) return;
      q.classList.add('cr-qo'); cd.insertBefore(q, q.parentNode.nextSibling);
    });
    var row = subEl && !subEl.hidden && subEl.querySelector('.tb-row');
    if (row) {
      var nt = row.querySelectorAll('.tab').length;
      subEl.classList.remove('cr-seg');
      if (nt && nt <= 4) { subEl.classList.add('cr-seg'); if (row.scrollWidth > row.clientWidth + 2) subEl.classList.remove('cr-seg'); }
      try { phStrip(); } catch (e) { }
    }
  }
  /** Vertical: la escena de Faro entera en una hoja, con sus botones (que pulsan los de la tarjeta). */
  function pvMentor(m) {
    if (!(VB.Splat && VB.Splat.sheet)) return;
    var h3 = m.querySelector('h3'), who = m.querySelector('.cw-who'), ln = m.querySelector('.cw-line');
    var t = ln ? ln.cloneNode(true) : null; if (t) { var mo = t.querySelector('.cw-more'); if (mo) mo.parentNode.removeChild(mo); }
    var acts = Array.prototype.slice.call(m.querySelectorAll('.acts>button'));
    VB.Splat.sheet({ title: h3 ? h3.textContent : 'Faro', html: (who ? '<p class="muted">' + esc(who.textContent) + '</p>' : '') + '<p>' + esc(t ? t.textContent.replace(/\s+/g, ' ').trim() : '') + '</p>',
      actions: acts.map(function (b, i) {
        return { label: (b.textContent || '').trim(), primary: i === acts.length - 1, cls: i === acts.length - 1 ? 'sp-kit' : 'sp-cream', fn: function () { setTimeout(function () { try { b.click(); } catch (e) { } }, 0); } };
      }) });
  }
  /** Botón «?»/«i» de explicación (VB.Splat.info abre la hoja) con el HTML tal cual (lo que en PC se lee en la ficha). */
  function qNode(title, html, ch) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sp-q cr-q';
    b.setAttribute('aria-label', 'Qué es: ' + title); b.setAttribute('data-q-title', title); b.setAttribute('data-q-html', html); b.textContent = ch || '?';
    return b;
  }
  /** Móvil (movil-aire §5.5, paquete carrera-flujo): retoques de la ficha de oferta, la previa de la prueba, el partido a medias y la
   *  presentación del juvenil, después de pintar y antes de splatify (decide qué botones son manchas). Sin .ph no hace nada. */
  function phFlow() {
    if (!body || !PH()) return;
    var all = function (sel, r) { return Array.prototype.slice.call((r || body).querySelectorAll(sel)); };
    // juvenil, presentación (1ª página): «Ir directo a las pruebas» sube a la cabecera como botón fantasma pequeño
    var sk = body.querySelector('.pro-bar [data-act="pro-skip"]');
    if (sk && head && (PHL() || VERT())) { sk.classList.remove('warn'); sk.classList.add('pro-skiph'); sk.classList.toggle('armed', /^Confirmar/.test(sk.textContent)); head.appendChild(sk); }
    // partido a medias: «Seguir el partido» a la barra de abajo; la nota en una línea
    var lk = body.querySelector('.card.cr-lock');
    if (lk) {
      var la = lk.querySelector(':scope>.acts'); if (la) la.setAttribute('data-ph-dock', '');
      var ln = lk.querySelector(':scope>p.muted'); if (ln && !/punto es para el rival/.test(ln.textContent)) { ln.textContent = 'Se guarda cada punto.'; ln.classList.add('cr-lk-n'); }
      var lh = VERT() && lk.querySelector(':scope>h3');   // (vertical: «Regional · J5/14»)
      if (lh) lh.textContent = lh.textContent.replace(/^Circuito /, '').replace(/Jornada (\d+) de (\d+)/, 'J$1/$2');
    }
    // previa de la prueba: lo que se lee (cómo es y qué nota hace falta) tras la «i» de la línea «1 set a 15 · con petos»
    all('.card.tp').forEach(function (tp) {
      var fm = tp.querySelector('.tp-fmt'), ps = all(':scope>p.muted', tp); if (!fm || !ps.length || fm.querySelector('.cr-q')) return;
      fm.appendChild(qNode('La prueba', ps.map(function (x) { return '<p>' + x.innerHTML + '</p>'; }).join(''), 'i'));
      ps.forEach(function (x) { x.classList.add('ph-no'); });
    });
    // ficha de oferta: club en una línea (escudo 32 · nombre · estrellas) con «1/4»; 3-4 fichas de resumen (Estilo · Compañero · Rol) y
    // lo demás tras la «i»; el rencor o el cariño como ficha con «?» (su efecto, en la hoja)
    all('.card.offer-full').forEach(function (of) {
      if (of.querySelector('.of-chips')) return;
      var rw = of.querySelector(':scope>.row'), tabs = all('.tab', tabsEl).filter(function (t) { return !/Comparar/.test(t.textContent); });
      var on = tabs.filter(function (t) { return t.classList.contains('on') || t.getAttribute('aria-selected') === 'true'; })[0];
      if (rw && tabs.length > 1 && on) rw.insertAdjacentHTML('beforeend', '<span class="of-n" aria-label="' + esc('Oferta ' + (tabs.indexOf(on) + 1) + ' de ' + tabs.length) + '">' + (tabs.indexOf(on) + 1) + '/' + tabs.length + '</span>');
      var fc = of.querySelector(':scope>.fact'), chips = document.createElement('div'); chips.className = 'of-chips';
      var det = '';
      if (fc) {
        det += '<div class="fact">' + fc.innerHTML + '</div>';
        all(':scope>div', fc).forEach(function (d) {
          var l = d.querySelector('small'), v = d.querySelector('b'); if (!l || !v) return;
          var vt = v.cloneNode(true); all('.muted', vt).forEach(function (m) { m.parentNode.removeChild(m); });
          var lt = l.textContent.replace(/ \(ficticio\)$/, '');
          if (/^(Rol prometido|Puesto)$/.test(lt)) return;   // (el rol ya va en las cifras; el puesto es el tuyo: los dos, en la «i»)
          var ch = document.createElement('span'); ch.className = 'of-chip'; ch.innerHTML = '<small>' + esc(lt) + '</small> ' + esc(vt.textContent.trim());
          chips.appendChild(ch);
        });
        fc.classList.add('ph-no');
      }
      var bd = of.querySelector('.off-bond'), bp = null;
      all(':scope>p.muted', of).forEach(function (x) {
        var nx = x.nextElementSibling;
        if (nx && nx.classList && nx.classList.contains('seg')) { x.classList.add('of-yl'); x.textContent = 'Duración'; return; }   // («Duración del contrato:» + años: se queda)
        if (x.classList.contains('off-bp')) bp = x;
        det += '<p>' + x.innerHTML + '</p>'; x.classList.add('ph-no');
      });
      var hl = rw && rw.querySelector('.grow>p.muted');
      if (hl && !hl.querySelector('.of-st')) {   // (la línea del club: solo las estrellas; liga y sede, a la «i»)
        var stS = hl.querySelector('.stars'); det = '<p>' + hl.innerHTML + '</p>' + det;
        if (stS) { var st2 = stS.cloneNode(true); st2.classList.add('of-st'); hl.innerHTML = ''; hl.appendChild(st2); hl.classList.add('of-hl'); }
        else { var pm = hl.textContent.match(/Prestigio \d\/5/); if (pm) { hl.innerHTML = '<span class="of-st">' + pm[0] + '</span>'; hl.classList.add('of-hl'); } }   // (stars() ya es texto: «Prestigio N/5»)
      }
      if (bd) {
        var tg = bd.querySelector('.tag'), bad = tg && tg.classList.contains('r');
        var qb = qNode(bad ? 'Te guardan rencor' : 'Te tienen cariño', bp ? '<p>' + bp.innerHTML + '</p>' : '<p>' + esc(tg ? tg.textContent : '') + '</p>', '?');
        qb.className = 'sp-q of-bond ' + (bad ? 'r' : 'g'); qb.innerHTML = '<span>' + (bad ? 'Rencor' : 'Cariño') + '</span><i aria-hidden="true">?</i>';
        var on2 = rw && rw.querySelector('.of-n');
        if (rw) rw.insertBefore(qb, on2 || null); else chips.insertBefore(qb, chips.firstChild);
        bd.classList.add('ph-no');
      }
      if (det) chips.appendChild(qNode('Detalles de la oferta', det, 'i'));
      var hr = of.querySelector(':scope>.sp-heros'), at = hr || rw;
      if (at && at.parentNode === of) of.insertBefore(chips, at.nextSibling); else of.appendChild(chips);
    });
    if (VERT()) pvFlow(all);
  }
  /** (ronda 2, carrera-flujo-v) VERTICAL (html.pv), tras phFlow: crear → la explicación plegada a una vista previa cortada por palabra con
   *  «Ver más» (el texto entero al tocar); ofertas → el nombre oficial (con patrocinador) pequeño bajo el corto, el rencor / cariño con las
   *  fichas (no pisa el nombre) y la duración en cifra grande + «temporada(s)» (antes «3 te» cortado). notes/movil-aire.md §8.6.6. */
  function pvFlow(all) {
    var ex = body.querySelector('.cf>.card:not(.confirm):not(.cf-ex)'), SP = VB.Splat;
    var ep = ex && ex.querySelector(':scope>p');
    if (ep && SP && SP.cutWords && ep.textContent.length > 130) {
      ex.classList.add('cf-ex');
      ex.innerHTML = '<p class="cf-exs"><span data-trunc="preview">' + esc(SP.cutWords(ep.textContent, 104)) + '</span> <button type="button" class="cf-more" data-act="cf-more" aria-expanded="false">Ver más</button></p>' +
        '<p class="cf-exl" hidden>' + ep.innerHTML + '</p>';
    }
    all('.card.offer-full').forEach(function (of) {
      var bn = of.querySelector(':scope>.row .bigname.cr-on'), tt = bn && String(bn.getAttribute('title') || '').trim();
      if (bn && tt && tt !== bn.textContent.trim() && !of.querySelector('.of-on')) bn.insertAdjacentHTML('afterend', '<p class="of-on">' + esc(tt) + '</p>');
      var bd = of.querySelector(':scope>.row>.of-bond'), ch = of.querySelector(':scope>.of-chips');
      if (bd && ch) ch.insertBefore(bd, ch.firstChild);
      all('.seg>[data-act="yrs"]', of).forEach(function (b) {
        if (b.querySelector('.of-y')) return;
        var n = b.getAttribute('data-y') || '', t = b.textContent.trim();
        b.setAttribute('aria-label', t); b.innerHTML = '<b class="of-y">' + esc(n) + '</b><small>' + (n === '1' ? 'temporada' : 'temporadas') + '</small>';
      });
    });
  }
  /** Móvil (movil-aire §3.7 y §5.2): decisión pendiente en Partido, una a la vez (propuesta de puesto > selección > cesión). Va justo
   *  bajo el ticket; la propuesta (y la selección cuando no hay jornada del club por delante) lleva además sus botones a la barra de
   *  abajo (Rechazar + Aceptar; Simular + «Jugar · ESP contra ROU»); selección y cesión, en franja de 56 px con su botón. Las demás
   *  siguen en su sitio. Va antes de splatify: decide qué botón es el parche. Sin .ph no hace nada. */
  function phDecide() {
    if (!body || !PH() || !/^match/.test(body.getAttribute('data-cv') || '')) return;
    var q = function (sel) { return body.querySelector(sel); };
    var prop = q('.card.cdv-off:not(.cdv-done)'), ntb = q('.card [data-act="nt-play"],.card [data-act="nt-sim"]'), lnb = q('.card [data-act="ln-go"]');
    var nt = ntb && ntb.closest('.card'), ln = lnb && lnb.closest('.card'), nx = q('.cr-next');
    if (prop && !prop.querySelector('[data-act="dv-pos-ok"]')) prop = null;
    // (ronda final: en el fin de temporada «Ver ofertas» / «Seguir en…» se queda en la barra; la selección va de franja con sus botones dentro)
    var endS = q('.card>.acts:has(>.pri:is([data-s="offers"],[data-act="stay"]))');
    var cur = prop || nt || ln, dk = prop || (nt && !nx && !endS ? nt : null), acts = null;
    if (dk === prop && prop) acts = prop.querySelector('.acts:has(>[data-act="dv-pos-ok"])');
    else if (dk) {   // selección sin jornada del club: «Jugar · ESP contra ROU» (o Simular, si no te pone) y Simular; «Ver torneo» se queda
      var play = nt.querySelector('[data-act="nt-play"]'), sim = nt.querySelector('[data-act="nt-sim"]'), vs = nt.querySelector('p b'), main = play || sim;
      acts = document.createElement('div'); acts.className = 'acts';
      if (play && sim) acts.appendChild(sim);
      main.className = 'pri'; main.textContent = (play ? 'Jugar' : 'Simular') + (vs ? ' contra ' + vs.textContent : '');
      main.setAttribute('aria-label', (play ? 'Jugar con la selección' : 'Simular el partido de la selección') + (vs ? ': ' + vs.textContent : ''));
      acts.appendChild(main); nt.appendChild(acts);
    }
    if (acts) {
      acts.setAttribute('data-ph-dock', '');
      var ok = acts.querySelector('[data-act="dv-pos-ok"]'); if (ok) ok.className = 'pri';   // (Aceptar = el parche)
      var ps = body.querySelectorAll('button.pri'); for (var i = 0; i < ps.length; i++) if (!acts.contains(ps[i])) ps[i].classList.remove('pri');
    }
    if (cur) {
      cur.classList.add(cur === prop ? 'ph-decp' : 'ph-dec');
      if (cur !== prop) { var ps2 = cur.querySelectorAll(':scope>h3,:scope>p'); for (var j = 0; j < ps2.length; j++) ps2[j].setAttribute('data-ph-ell', ''); }
      var tk = nx && nx.querySelector(':scope>.cr-tk');   // (justo bajo el ticket, antes de la baja y de «Jugar»)
      if (tk) tk.parentNode.insertBefore(cur, tk.nextSibling);
      else if (endS) cur.classList.add('ph-dec-top');   // (sin ticket: arriba del todo, encima de la gala de premios)
      // (ronda final) selección Y cesiones a la vez: las cesiones caducan al jugar, así que también suben en franja, encima de la selección
      if (ln && ln !== cur) {
        ln.classList.add('ph-dec');
        var ps3 = ln.querySelectorAll(':scope>h3,:scope>p'); for (var k = 0; k < ps3.length; k++) ps3[k].setAttribute('data-ph-ell', '');
        if (tk) tk.parentNode.insertBefore(ln, cur); else if (cur.parentNode) { cur.parentNode.insertBefore(ln, cur); if (endS) ln.classList.add('ph-dec-top'); }
      }
    }
  }
  /** Móvil: la acción principal que vive al pie de una ficha larga (Firmar / Pedir más rol de una oferta, Saltar a la pista /
   *  Simular de la previa de la prueba, Ir al plan del entrenador) sale del desplazamiento a la barra de abajo a la derecha
   *  (#crDock, .sp-dock: la principal, la última). Así sigue a mano después de leer la ficha entera. */
  function phDock() {
    if (!dock) return;
    // (PC/tableta: «Crear y ver ofertas» también va a la barra; pegado dentro del desplazamiento tapaba los países de debajo)
    // (Partido › «Jugar partido» + «Simular» también: se iba con el desplazamiento al leer los detalles de debajo)
    // (fin de temporada: «Ver ofertas» o, sin ofertas, «Seguir en…» / «Renovar con…»; Faro y el resumen la dejaban fuera de la pantalla)
    var src = !body ? null : PH() ? body.querySelector('.acts[data-ph-dock]') || body.querySelector('.card.offer-full>.acts,.card.tp>.tp-acts,.card.x-go>.acts,.card>.acts:has(>[data-act="plan-go"]),.cr-next>.acts.cr-go,.cf .acts:has(>[data-act="create"]),' +
      '#crBody[data-cv^="match"]>.card>.acts:has(>.pri:is([data-s="offers"],[data-act="stay"]))') :
      body.querySelector('.cf .acts:has(>[data-act="create"])');
    dock.innerHTML = '';
    if (!src) { dock.hidden = true; return; }
    var bs = Array.prototype.slice.call(src.children), pri = null;
    bs.forEach(function (b) { if (b.classList.contains('pri') && !pri) pri = b; else dock.appendChild(b); });
    if (pri) dock.appendChild(pri);
    src.parentNode.removeChild(src);
    dock.hidden = false;
    try { if (VB.Splat && VB.Splat.sync) VB.Splat.sync(); } catch (e) { }
    if (PH()) { phCreateCnt(); phFitDock(); try { requestAnimationFrame(phFitDock); } catch (e) { } }
  }
  /** Móvil (movil-aire §3.7): el rótulo del parche de la barra va en UNA línea; si no cabe en su ancho (máx. 62vw), baja la letra de
   *  punto en punto hasta 15 px (nunca se corta ni parte en dos). */
  function phFitDock() {
    var p = dock && !dock.hidden && dock.querySelector('.sp-patch'), t = p && p.querySelector('.sp-t'); if (!t || !PHL()) return;   // (vertical: 2 líneas con clamp, sin encoger)
    t.style.fontSize = '';
    var fs = parseFloat(getComputedStyle(t).fontSize) || 20, i = 0;
    while (i++ < 10 && fs > 15 && t.scrollWidth > t.clientWidth + 1) { fs -= 1; t.style.fontSize = fs + 'px'; }
  }
  /** Móvil: tu fila de la tabla (o la próxima jornada del calendario), a la vista dentro del contenido al cambiar de pestaña. */
  function phReveal() {
    if (!body || !PH() || !(VB.Splat && VB.Splat.reveal)) return;
    if (phWant) { var w0 = phWant; phWant = ''; if (phGo(w0)) return; }   // (Temporadas / Legado: su ancla)
    var me = body.querySelector('tr.me,.cal-r.next'); if (!me) return;
    var th = me.tagName === 'TR' && me.closest('table') && me.closest('table').querySelector('thead');
    if (!th) { try { VB.Splat.reveal(me, { block: 'center' }); } catch (e) { } return; }
    // tabla: la cabecera va pegada arriba (sticky); tu fila, centrada si hay sitio pero nunca debajo de la cabecera
    try {
      var pr = body.getBoundingClientRect(), r = me.getBoundingClientRect(), hh = th.offsetHeight + 8, top = r.top - pr.top + body.scrollTop;
      var t = top - Math.max(hh, (body.clientHeight - r.height) / 2);
      body.scrollTop = Math.max(0, Math.min(body.scrollHeight - body.clientHeight, t));
    } catch (e) { }
  }
  // =================================================================== SPLAT (etapa 2, 17-nov-2026; notes/splat.md)
  // El HTML de siempre (aquí, career-life-ui.js y career-world-ui.js) recibe las clases del sistema tras cada pintado, en el mismo
  // frame (antes de que VB.Splat.watch decore): la acción principal de la pantalla, en parche cosido (.sp-patch, solo una); el resto
  // de botones de acción, en manchas de pintura (.sp-btn) con los colores repartidos; las decisiones, en manchas de colores que
  // contrastan; los botones pequeños de las filas, en manchas .sp-sm. Ids, data-act y manejadores, intactos.
  // colores: en las hojas de tinta, manchas claras (crema, turquesa, contraste); sobre el escenario o el papel, tinta
  var SPC = ['sp-cream', 'sp-teal', 'sp-alt', 'sp-cream'], SPD = ['sp-kit', 'sp-alt', 'sp-teal', 'sp-gold'];
  /** Rótulo del sistema: el texto en .sp-t y el <small> (si lo hay) en .sp-s, dentro de .sp-l. */
  function spLabel(b) {
    if (b.querySelector('.sp-l,.sp-t,svg')) return;
    var sm = null, n; for (n = b.firstElementChild; n; n = n.nextElementSibling) if (n.tagName === 'SMALL') { sm = n; break; }
    var sh = '';
    if (sm) { sm.removeAttribute('style'); sm.className = 'sp-s'; sh = sm.outerHTML; b.removeChild(sm); }
    b.innerHTML = '<span class="sp-l"><span class="sp-t">' + b.innerHTML.trim() + '</span>' + sh + '</span>';
  }
  function spBtn(b, col, size) {
    var k = b.classList;
    if (k.contains('sp-btn') || k.contains('sp-patch') || k.contains('sp-back')) return;
    spLabel(b);
    k.add('sp-btn', size || 'sp-md', k.contains('warn') ? 'sp-danger' : b.getAttribute('aria-pressed') === 'true' ? 'sp-gold' : col);
    if (b.getAttribute('aria-disabled') === 'true') k.add('sp-off');
  }
  function splatify() {
    if (!root || !body) return;
    var q = function (sel) { return Array.prototype.slice.call(body.querySelectorAll(sel)); }, pat = false, gi = 0;
    q('button.pri').forEach(function (b) {
      if (pat || b.closest('.offer-x,.lf-item,.pl-s,td,.tr-row')) return;
      spLabel(b); b.classList.add('sp-patch'); pat = true;
    });
    q('.lf-ev .acts button').forEach(function (b, i) { spBtn(b, SPD[i % SPD.length], 'sp-md'); b.classList.add('sp-wrap'); });
    q('.cr-sig-l>button').forEach(function (b) { b.classList.add('sp-wrap'); });   // (saque de firma: rótulos en varias líneas, sin elipsis)
    q('.cr-go>button,.cw-mentor .acts>button').forEach(function (b, i) { spBtn(b, i && b.closest('.cw-mentor') ? 'sp-teal' : 'sp-ink', 'sp-md'); });
    q('.acts>button,.pick-acts>button,.tp-acts>button,.pl-acts>button').forEach(function (b) {
      spBtn(b, b.classList.contains('pri') ? 'sp-kit' : SPC[gi++ % SPC.length], 'sp-md');
    });
    q('.lf-item button,.pl-b button,button.lnk,button.cw-back,td button:not(.cw-tl-b),.mate button,.card>button.warn').forEach(function (b) {
      spBtn(b, b.classList.contains('pri') ? 'sp-kit' : b.getAttribute('data-act') === 'tr-rest' ? 'sp-teal' : 'sp-cream', 'sp-sm');
    });
    try { if (VB.Splat && VB.Splat.sync) VB.Splat.sync(); } catch (e) { }
  }
  /** «Retomar el partido» en la Carrera (main.js careerLock): el partido a medias con candado {sub, score, lost, label, ext} o null. Si
   *  no había foto que valga, main.js ya lo ha resuelto desde el marcador y devuelve null (el hub enseña el resultado). */
  function lockNow() { var A = VB.ctx && VB.ctx.actions; if (!A || !A.careerLock) return null; try { return A.careerLock(); } catch (e) { return null; } }
  /** Hub bloqueado: solo el partido a medias, con su marcador y «Seguir el partido» (nada se simula ni avanza hasta acabarlo). */
  function renderLock(c, lk) {
    var n = null; try { n = C().next(c); } catch (e) { n = null; }
    var lbl = lk.label || (n && n.label) || '', rv = !lk.ext && n && n.rival ? n.rival.name : '';
    head.innerHTML = backBtn() + '<div class="cr-title"><small>' + sp(['Carrera', 'Temporada ' + (c.season | 0)], 'd') + '</small><b>Partido a medias</b></div>';
    tabsEl.hidden = true; tabsEl.innerHTML = ''; subEl.hidden = true; subEl.innerHTML = '';
    body.innerHTML = '<div class="card cr-lock"><h3>' + (lbl ? sp(esc(lbl).split(' · '), 'v') : 'Partido de Carrera') + '</h3>' + (rv ? '<p>Contra ' + esc(rv) + '</p>' : '') +
      '<p class="cr-lock-sc"><b>' + esc(lk.sub) + '</b></p>' +
      '<p class="muted">' + (lk.lost ? 'Cerraste con el punto en juego: ese punto es para el rival. ' : '') + 'Se guarda al acabar cada punto: la Carrera sigue cuando acabes este partido.</p>' +
      '<div class="acts"><button class="pri" data-act="lock-go">Seguir el partido</button></div></div>';
  }
  function lockGo() {
    var go = function () { var A = VB.ctx && VB.ctx.actions; if (A && A.resumeMatch) A.resumeMatch('career'); };
    close(true);
    var w = false; try { w = !!(VB.UI && VB.UI.wipe && VB.UI.wipe(2, go)); } catch (e) { w = false; }
    if (!w) go();
  }
  function renderBroken() {
    head.innerHTML = backBtn() + '<div class="cr-title"><small>Carrera</small><b>Guardado dañado</b></div>';
    tabsEl.hidden = true; tabsEl.innerHTML = ''; subEl.hidden = true; subEl.innerHTML = '';
    body.innerHTML = '<div class="card"><h3>No se puede abrir la carrera</h3><p>La carrera guardada en este dispositivo está dañada y no se ha podido reparar.</p>' +
      (view === 'create' ? '<div class="acts">' :   // (fallo al pintar la ficha de crear: la Carrera activa puede estar sana, no ofrecer borrarla)
      '<p class="muted">Puedes borrarla y empezar otra.</p><div class="acts"><button class="warn" data-act="broken">' +
      (confirmStep === 2 ? (device() === 'touch' ? 'Toca otra vez para borrar' : 'Pulsa otra vez para borrar') : 'Borrar la carrera dañada') + '</button>') + '<button data-act="close">Volver al menú</button></div></div>';
  }
  function renderInner() {
    if (dbgTrial) { renderTrialPre(dbgTrial); return; }   // (?debug=trial&pre=1: la previa con datos de muestra)
    var c = C() && C().get();
    if (view === 'create' || !c) { renderCreate(c); return; }
    var LK = lockNow(); if (LK) { renderLock(c, LK); return; }   // (partido de Carrera a medias: la Carrera espera a que lo acabes)
    var XT = xTake(c); if (XT) { renderTake(c, XT); return; }   // (una extensión toma el hub entero: prólogo juvenil)
    if (c.phase === 'pick') { renderPick(c); return; }
    if (trialI >= 0) { if (c.offers && c.offers[trialI] && c.offers[trialI].trial) { renderTrialPre(trialInfo(c, trialI)); return; } trialI = -1; }   // previa de una invitación a prueba (mitad o fin de temporada)
    var k = C().myClub(c), L = isHall(c) ? C().league(k.lid) : C().league(k.lvl);
    if (!TABS.some(function (t) { return t[0] === tab; }) || (tab === 'life' && !LUI())) tab = 'match';   // (Fama: playa y pista, 12-nov-2026)
    // B2: retrato (44; 36 a ≤ 420 de alto) delante del título y escudo del club (40, oculto a ≤ 420) antes de «TU MEDIA»
    head.innerHTML = backBtn() + ptHTML(c, 'me', 44, 'cr-pt', 'Retrato de ' + c.player.name) +
      '<div class="cr-title"><small>' + sp(['Carrera', 'Temporada ' + c.season, esc(L.name)], 'd') + '</small><b>' + sp([esc(c.player.name), esc(shortClub(k))], 's') + '</b></div>' +
      '<span class="cr-hcr sp-crest">' + crest(k, 40, c) + '</span>' + ovrStamp(C().playerOvr(c));
    // (ronda 2, carrera-marco-v) vertical: una fila [‹][retrato 40][escudo] … [sobre][sello] y debajo el nombre y «Liga, club corto (T1)»
    if (VERT()) head.innerHTML = backBtn() + ptHTML(c, 'me', 40, 'cr-pt', 'Retrato de ' + c.player.name) + '<span class="cr-hcr sp-crest">' + crest(k, 40, c) + '</span>' + ovrStamp(C().playerOvr(c)) +
      '<div class="cr-title"><b>' + esc(c.player.name) + '</b><small>' + esc(L.name) + ', ' + esc(shortClub(k)) + ' (T' + c.season + ')</small></div>';
    // bandeja: lo no leído se marca como leído ANTES de pintar (el contador ya no sigue en la pestaña mientras la miras); el
    // resaltado de lo nuevo se conserva en este pintado (freshIds)
    var freshIds = {};
    if (tab === 'inbox' && C().readAll) { (c.inbox || []).forEach(function (m) { if (!m.r) freshIds[m.id] = 1; }); if (C().unread(c)) C().readAll(); }
    // career-story: lo del feed que no pide respuesta, igual (fresh['st' + id]); lo que pregunta sigue contando hasta contestar
    if (tab === 'inbox' && SUI() && !(sub.inbox === 'wall' && SUI().has('wall'))) SUI().seen(c, freshIds);
    var un = (C().unread ? C().unread(c) : 0) + (SUI() ? SUI().pending(c) : 0), offN = c.offers && c.offers.length;
    if (PH()) {   // móvil (movil-aire §3.6): Mensajes fuera del raíl, como sobre de 44×44 con su contador junto al sello de la media
      var ov = head.querySelector('.cr-ovr');
      if (ov) ov.insertAdjacentHTML('beforebegin', '<button type="button" class="cr-mail' + (tab === 'inbox' ? ' on' : '') + '" data-tab="inbox" aria-label="' + esc('Mensajes' + (un ? ' (' + plural(un, 'sin leer', 'sin leer') + ')' : '')) + '"' +
        (tab === 'inbox' ? ' aria-current="page"' : '') + '>' + TAB_IC.inbox + (un ? '<em class="tb-b" aria-hidden="true">' + (un > 99 ? '99+' : un) + '</em>' : '') + '</button>');
    }
    // noticias de la liga (career-world.js): se marcan como vistas al abrir Liga › Noticias; las nuevas se resaltan en ese pintado
    var CW = WUI() && VB.CareerWorld, newsSeen0 = c.world ? c.world.newsSeen | 0 : 0;
    if (CW && tab === 'league' && sub.league === 'news' && CW.newsUnseen(c)) CW.markNewsSeen();
    var newsN = CW ? CW.newsUnseen(c) : 0;
    tabsEl.hidden = false;
    var ph = PH(), lifeOn = !!LUI();
    tabsEl.setAttribute('data-ph-tabs', 'rail'); subEl.setAttribute('data-ph-tabs', 'strip');
    var tabDot = function (id) {
      return (id === 'player' && (c.player.pts > 0 || lookNew())) || (id === 'club' && (c.window === 'mid' || c.phase === 'off') && offN) || (id === 'match' && c.phase === 'off') ||
        (id === 'life' && !!(c.life && c.life.spOffers && c.life.spOffers.length)) || (id === 'league' && newsN > 0) ||
        (id === 'match' && !!SUI() && SUI().chips(c).length > 0) ||   // (career-story: hay avisos en Partido)
        xDot(c, id);   // (extensiones de la Carrera)
    };
    if (ph) {   // móvil: 5 apartados con icono (Mensajes va en la cabecera); un solo punto rojo en el raíl (movil-aire §3.6)
      var railDot = '';
      TABS_PH.forEach(function (t) { if (!railDot && t[0] !== tab && !(t[0] === 'life' && tab === 'honors') && tabDot(t[0])) railDot = t[0]; });
      drawBar('tab', TABS_PH.map(function (t) {
        var id = t[0] === 'life' && !lifeOn ? 'honors' : t[0];
        return [id, t[1], t[0] === railDot, TAB_IC[t[0]], ''];
      }), tab === 'honors' && lifeOn ? 'life' : tab);
      if (tab === 'inbox') {   // (en Mensajes ningún apartado del raíl va marcado: lo marca el sobre de la cabecera)
        var tbs = tabsEl.querySelectorAll('.tab.on');
        for (var ti = 0; ti < tbs.length; ti++) { tbs[ti].classList.remove('on'); tbs[ti].setAttribute('aria-selected', 'false'); }
      }
    } else drawBar('tab', TABS.filter(function (t) { return t[0] !== 'life' || lifeOn; }).map(function (t) {
      return [t[0], t[1] + (t[0] === 'inbox' && un ? ' (' + un + ')' : ''), tabDot(t[0])];
    }), tab);
    // Noticias y Clubes (career-world-ui.js), en las dos Carreras; sin career-world no salen
    var sl = subsOf(tab);
    if (sl) sl = sl.filter(function (s) { return (CW || (s[0] !== 'news' && s[0] !== 'clubs')) && (s[0] !== 'look' || !!LOOK()) && (!STORY_SUBS[s[0]] || !!(SUI() && SUI().has(s[0]))); });
    if (sl && tab === 'inbox' && sl.length < 2) sl = null;   // (Mensajes sin Redes: sin barra, como siempre)
    if (sl && tab === 'player' && !(SUI() && SUI().has('state')) && !XUI().some(function (x) { return !!xFn(x, 'state'); })) sl = sl.map(function (s) { return s[0] === 'train' ? ['train', 'Entreno'] : s; });
    if (sl && !sl.some(function (s) { return s[0] === sub[tab]; })) sub[tab] = sl[0][0];   // (p. ej. «Compañero» al pasar a la pista, o Noticias sin career-world)
    var subCur = sub[tab];
    if (ph && sl && (tab === 'life' || tab === 'honors')) {   // móvil: «Vida» = Fama (con Legado) · Tienda · Logros · Vitrina (Palmarés y Temporadas) · Opciones
      sl = LIFE_PH.filter(function (s) { var k = s[0].replace('h:', ''); return (lifeOn || s[0].indexOf('h:') === 0) && (!STORY_SUBS[k] || !!(SUI() && SUI().has(k))); });
      subCur = tab === 'honors' ? 'h:' + (sub.honors === 'seasons' ? 'titles' : sub.honors) : sub.life === 'legacy' ? 'fame' : sub.life;
    } else if (ph && sl && tab === 'player') sl = sl.filter(function (s) { return s[0] !== 'train' || sub.player === 'train' || XUI().some(function (x) { return !!xFn(x, 'state'); }); });   // (con una extensión en Jugador › Estado —plan, puesto, lesión—, Estado sale siempre)
    var subLong = '', subShort = '';
    if (sl) {
      subEl.hidden = false;
      var subDot = false;   // (móvil: un solo punto rojo en la tira, el de la sub-pestaña concreta)
      drawBar('sub', sl.map(function (s) {
        var dot = (s[0] === 'offers' && (offN || c.phase === 'off')) || (tab === 'player' && GROUP_OF[s[0]] && c.player.pts > 0) || (s[0] === 'news' && newsN > 0) || (s[0] === 'look' && lookNew()) ||
          (s[0] === 'fame' && ph && !!(c.life && c.life.spOffers && c.life.spOffers.length)) || xDot(c, s[0]);
        if (ph && dot) { if (subDot) dot = false; else subDot = true; }
        var xs = ph && !SUB_PH[s[0]] ? xSubOwner(tab, s[0], c) : null, lb = (ph && (SUB_PH[s[0]] || (xs && xs.labelPh))) || s[1];
        if (s[0] === subCur) { subLong = s[1]; subShort = lb; }
        return [s[0], lb, dot, '', ph ? subBadge(c, s[0]) : ''];
      }), subCur);
      if (ph) phStrip();
    } else { subEl.hidden = true; }
    var h = '', hall = isHall(c), XS = sl ? xSubOwner(tab, sub[tab], c) : null;
    if (XS) { xCss(); h = String(xTry(XS.x, 'page', [c, XS.id, HLP], '') || ''); }   // sub-pestaña de una extensión
    else if (tab === 'match') h = hall ? renderMatch6(c) : renderMatch(c);
    else if (tab === 'inbox') h = sl && sub.inbox === 'wall' ? SUI().wall(c, HLP) : (SUI() && SUI().inbox(c, HLP, msgHTML, freshIds)) || renderInbox(c, freshIds);
    else if (tab === 'player') h = renderPlayer(c);
    else if (tab === 'club') h = renderClub(c);
    else if (tab === 'league') h = hall ? (sub.league === 'cal' ? renderCal6(c) : sub.league === 'cups' ? renderCups6(c)
      : sub.league === 'news' && CW ? WUI().newsHTML(c, HLP, newsSeen0)
      : sub.league === 'clubs' && CW ? (function () { var lid = tblLid && C().league(tblLid) ? tblLid : k.lid; return WUI().clubsHTML(c, lid, HLP, lgSw6(c, lid)); })() : renderTable6(c))
      : sub.league === 'cal' ? renderCal(c) : sub.league === 'news' && CW ? WUI().newsHTML(c, HLP, newsSeen0)
      : sub.league === 'clubs' && CW ? WUI().clubsHTML(c, tblLvl >= 0 ? tblLvl : k.lvl, HLP, PH() ? lgPick(C().LEAGUES.map(function (x) { return { v: x.lvl, label: x.name, short: x.short }; }), tblLvl >= 0 ? tblLvl : k.lvl, 'lvl', 'Liga') : null) : renderTable(c);
    else if (tab === 'life') h = sub.life === 'pass' && SUI() ? SUI().pass(c, HLP) : LUI() ? (ph && (sub.life === 'fame' || sub.life === 'legacy') ? LUI().render(c, 'fame', HLP) + '<div id="crAnLegacy" class="cr-ansec">' + LUI().render(c, 'legacy', HLP) + '</div>' : LUI().render(c, sub.life, HLP)) : '';
    else if (sub.honors === 'stats' && SUI()) h = SUI().stats(c, HLP);
    else if (ph && (sub.honors === 'titles' || sub.honors === 'seasons')) {   // móvil: Vitrina = palmarés y, debajo, las temporadas (con su ancla «Temporadas ↓»)
      var hs0 = sub.honors; sub.honors = 'titles'; h = phAncBar(c) + renderHonors(c); sub.honors = 'seasons'; h += '<div id="crAnSeasons" class="cr-ansec">' + renderHonors(c) + '</div>'; sub.honors = hs0;
    } else h = renderHonors(c);
    body.innerHTML = h;
    body.setAttribute('data-cv', tab + '-' + (subsOf(tab) ? sub[tab] : ''));   // (móvil: qué pantalla es, para el CSS)
    if (ph && subLong && VB.Splat && VB.Splat.phDedupe) {   // (movil-aire §3.6: fuera el sello que repite la sub-pestaña)
      try { if (!VB.Splat.phDedupe(body, subLong) && subShort !== subLong) VB.Splat.phDedupe(body, subShort); } catch (e) { }
    }
    if (ph && VB.Splat && VB.Splat.more) { try { VB.Splat.more(body); } catch (e) { } }   // (desvanecido de abajo solo si queda más)
    var cv1 = body.getAttribute('data-cv');
    if (ph) phAfter(cv1, cv1 !== phCv);
    phCv = cv1;
  }
  // ---- móvil (movil-aire §5.4, paquete carrera-liga-vida): insignias de la tira, anclas de las vistas fundidas y tiras centradas
  var phCv = '', phWant = '';
  /** Insignia de una sub-pestaña en el móvil: Bandeja = lo que espera respuesta; Logros = «2/31». '' si nada. */
  function subBadge(c, id) {
    try {
      if (id === 'box' && SUI() && SUI().pending) { var n = SUI().pending(c) | 0; return n > 0 ? String(n > 99 ? '99+' : n) : ''; }
      if (id === 'goals' && VB.CareerLife && VB.CareerLife.achList) { var a = VB.CareerLife.achList(c) || []; return a.length ? a.filter(function (x) { return x.done; }).length + '/' + a.length : ''; }
    } catch (e) { }
    return '';
  }
  /** Vitrina del móvil: el contador de títulos como ficha y el ancla «Temporadas ↓» en una línea. */
  function phAncBar(c) {
    var tc = null; try { tc = VB.CareerWorld && VB.CareerWorld.trophyCase ? VB.CareerWorld.trophyCase(c) : null; } catch (e) { tc = null; }
    return '<div class="cr-anc">' + (tc ? '<span class="cr-cnt"><b>' + (tc.got | 0) + '</b> de ' + (tc.total | 0) + ' títulos</span>' : '') +
      '<button type="button" class="cr-anb" data-act="anc" data-to="crAnSeasons">Temporadas ↓</button></div>';
  }
  /** Desplaza el contenido hasta el ancla id (la cabecera pegada queda arriba). */
  function phGo(id, smooth) {
    var t = body && body.querySelector('#' + id); if (!t) return false;
    // (ronda final: 14 de margen, el sello de la sección asoma entero)
    try { var y = body.scrollTop + t.getBoundingClientRect().top - body.getBoundingClientRect().top - 14; if (smooth && body.scrollTo) body.scrollTo({ top: y, behavior: 'smooth' }); else body.scrollTop = y; } catch (e) { return false; }
    return true;
  }
  /** Tras pintar (móvil): Temporadas / Legado piden su ancla al entrar; las tiras [data-ph-center] dejan su elegida al centro. */
  function phAfter(cv, fresh) {
    phWant = fresh && (cv === 'honors-seasons' || cv === 'life-legacy') ? (cv === 'honors-seasons' ? 'crAnSeasons' : 'crAnLegacy') : '';
    if (phWant) phGo(phWant);   // (y otra vez en phReveal: setTab / setSub vuelven arriba después de pintar)
    var L = body.querySelectorAll('[data-ph-center]');
    for (var i = 0; i < L.length; i++) {
      var el = L[i], t = el.querySelector('.cur') || el.querySelector('.nx'); if (!t) continue;
      try { var er = el.getBoundingClientRect(), tr = t.getBoundingClientRect(); el.scrollLeft += (tr.left + tr.width / 2) - (er.left + er.width / 2); } catch (e) { }
    }
  }
  /** Móvil: tira de sub-pestañas: la elegida al centro y desvanecido + chevrón en el borde que esconde más (.cr-ml / .cr-mr). */
  function phStrip() {
    var row = subEl && subEl.querySelector('.tb-row'); if (!row) return;
    var on = row.querySelector('.tab.on');
    if (on && row.scrollWidth > row.clientWidth + 2) { try { var rr = row.getBoundingClientRect(), br = on.getBoundingClientRect(); row.scrollLeft += (br.left + br.width / 2) - (rr.left + rr.width / 2); } catch (e) { } }
    var f = function () {
      var x = row.scrollWidth > row.clientWidth + 2;
      subEl.classList.toggle('cr-ml', x && row.scrollLeft > 4);
      subEl.classList.toggle('cr-mr', x && row.scrollLeft + row.clientWidth < row.scrollWidth - 4);
    };
    if (!row._crM) { row._crM = 1; row.addEventListener('scroll', f, { passive: true }); }
    f();
  }
  /** Barra de pestañas con el componente común (VB.UI.tabs). which = 'tab' (primer nivel: apartados del hub, u ofertas al elegir
   *  club) | 'sub' (sub-pestañas). items = [[id, texto ya escapado, punto?]]. Cada barra se crea una vez y luego se repinta con
   *  refresh (la pestaña elegida la manda career-ui: api.cur). Sin VB.UI.tabs (pruebas sin ui.js): botones sueltos (tabsBar). */
  function drawBar(which, items, sel) {
    var host = which === 'sub' ? subEl : tabsEl;
    if (!(VB.UI && VB.UI.tabs)) { host.innerHTML = tabsBar(items, sel, which === 'sub' || pickView() ? 'sub' : 'tab'); fitBar(host); return; }
    var list = items.map(function (t) { return { id: String(t[0]), label: t[1] + (t[2] ? ' <i class="dot" aria-hidden="true"></i>' : ''), icon: t[3] || '', badge: t[4] || '' }; });
    var api = which === 'sub' ? subApi : tabsApi;
    if (!api) {
      api = VB.UI.tabs(host, list, { value: String(sel), label: which === 'sub' ? 'Apartados' : 'Secciones de la Carrera', wrap: true, sound: false,
        onChange: function (id, dir, how) { snd('click'); if (which === 'tab' && !pickView()) setTab(id); else phSub(id); } });
      if (which === 'sub') subApi = api; else tabsApi = api;
    } else { api.cur = String(sel); api.refresh(list); }
    fitBar(host);
  }
  /** Sub-pestaña elegida en la tira. Móvil, «Vida»: «h:titles» / «h:opts» son de Palmarés y el resto de Fama (cambia de apartado). */
  function phSub(id) {
    if (PH() && !pickView() && (tab === 'life' || tab === 'honors')) {
      if (String(id).indexOf('h:') === 0) { setTab('honors', String(id).slice(2)); return; }
      if (tab === 'honors') { setTab('life', id); return; }
    }
    setSub(id);
  }
  /** Marca la barra con ovf si sus pestañas no caben (para el desvanecido de los bordes). */
  function fitBar(host) { var row = host && (host.querySelector('.tb-row') || host); if (!row) return; host.classList.toggle('ovf', row.scrollWidth > row.clientWidth + 2); if (row !== host && VB.Splat && VB.Splat.more) VB.Splat.more(row); }
  function pickView() { var c = C() && C().get(); return !!(c && c.phase === 'pick' && view !== 'create'); }
  /** Barra visible del nivel pedido ('sub' cae al primer nivel si no hay sub-pestañas), o null. */
  function barApi(which) {
    if (which === 'sub' && subApi && !subEl.hidden) return subApi;
    return tabsApi && !tabsEl.hidden ? tabsApi : null;
  }
  /** Barra de pestañas sin ui.js: items = [[id, texto, punto?]], attr = 'tab' (apartados) | 'sub' (sub-pestañas). */
  function tabsBar(items, sel, attr) {
    return items.map(function (t) {
      return '<button role="tab" data-' + attr + '="' + t[0] + '" aria-selected="' + (String(sel) === String(t[0])) + '">' + t[1] + (t[2] ? '<i class="dot" aria-hidden="true"></i>' : '') + '</button>';
    }).join('');
  }
  function stars(n) { return 'Prestigio ' + (n | 0) + '/5'; }
  function eur(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (Math.round(+v || 0) === 1 ? ' salpi' : ' salpis'); }   // la moneda del juego (24-nov-2026): salpis, no euros
  function money(v) { return eur(v) + ' al mes'; }
  function fact(label, val) { return '<div><small>' + esc(label) + '</small><b>' + val + '</b></div>'; }
  /** Pista (titularidad): «De inicio | 40 de 52 puntos en pista | Te cambiaron en el 2º set» / «Entraste en el 2º set | …» / «No llegaste a entrar». */
  function partLine6(pt) {
    if (pt.status === 'out') return '';
    if (pt.status === 'sub' && !pt.entered) return 'No llegaste a entrar';
    var pts = pt.meR + ' de ' + pt.rallies + ' puntos en pista';
    return sp([pt.status === 'start' ? 'De inicio' : 'Entraste en el ' + ordn(pt.entered) + ' set', pts, pt.pulled ? 'Te cambiaron en el ' + ordn(pt.pulled) + ' set' : ''], 'v');
  }
  /** Último partido + lo que añadan las extensiones dentro de la misma tarjeta (hueco 'last'). */
  function lastCard(c) {
    var h = lastCard0(c); if (!h) return h;
    var xl = xSlot('last', c);
    return xl ? h.replace(/<\/div>$/, xl + '</div>') : h;
  }
  function lastCard0(c) {
    var s = c.last; if (!s) return '';
    var rv = C().club(c, s.rival), sc = s.setScores.map(function (x) { return x[0] + '-' + x[1]; }).join(', ');
    var pt = s.part, ptLine = pt ? partLine6(pt) : '';
    if (s.bench && pt && pt.status !== 'out') {   // pista: en el banquillo sin entrar (o entrando muy poco): sin nota, algo de experiencia
      return '<div class="card' + (freshLast ? ' new' : '') + '"><h3>' + sp(esc(s.label).split(' · '), 'v') + ' <span class="tag r">Banquillo</span>' + (s.sim ? ' <span class="tag">Simulado</span>' : '') + '</h3>' +
        '<p style="font:800 20px var(--display);text-transform:uppercase;letter-spacing:.04em;margin:0"><span class="' + (s.win ? 'w' : 'l') + '">' + (s.win ? 'Victoria' : 'Derrota') + ' ' + s.sets[0] + '-' + s.sets[1] + '</span> contra ' + esc(rv ? rv.name : s.rivalName) + '</p>' +
        '<p class="muted">' + sc + '</p><p>' + ptLine + '. Sin calificar: menos de ' + ((C().hall && C().hall.NOTA_MIN_SUB) || 5) + ' puntos en pista.</p>' +
        '<p><span class="tag y">+' + (s.xp | 0) + ' XP</span></p>' +
        (s.train && s.train.gains && s.train.gains.length ? '<p>' + s.train.gains.map(function (k) { var LB = VB.Prog && VB.Prog.LABEL || {}; return '<span class="tag g">Entreno: +1 ' + esc(LB[k] || k) + '</span>'; }).join('') + '</p>' : '') + '</div>';
    }
    if (s.bench) {   // jornada en el banquillo: sin nota ni experiencia
      return '<div class="card' + (freshLast ? ' new' : '') + '"><h3>' + sp(esc(s.label).split(' · '), 'v') + ' <span class="tag r">' + (s.out ? 'De baja' : pt ? 'Fuera' : 'Banquillo') + '</span></h3>' +
        '<p style="font:800 20px var(--display);text-transform:uppercase;letter-spacing:.04em;margin:0"><span class="' + (s.win ? 'w' : 'l') + '">' + (s.win ? 'Victoria' : 'Derrota') + ' ' + s.sets[0] + '-' + s.sets[1] + '</span> contra ' + esc(rv ? rv.name : s.rivalName) + '</p>' +
        '<p class="muted">' + sc + '</p>' + (s.out ? '<p>Estabas de baja. Sin nota ni experiencia: toca recuperarse.</p>' : '<p>' + (pt ? 'Fuera de la convocatoria. ' + esc(s.why || '') + ' Sin nota ni experiencia, pero descansas, entrenas y cobras.</p>' : '') + (pt ? '' : (c.mate ? 'Jugaron ' + esc(c.mate.name.split(' ')[0]) + (s.sub ? ' y ' + esc(s.sub) : '') : 'Jugó tu equipo con otro ' + esc(String(c.player.role).toLowerCase()) + ' de la plantilla') + '. Tú, al banquillo: sin nota ni experiencia, pero descansas, entrenas y cobras.</p>')) +
        (s.train && s.train.gains && s.train.gains.length ? '<p>' + s.train.gains.map(function (k) { var LB = VB.Prog && VB.Prog.LABEL || {}; return '<span class="tag g">Entreno: +1 ' + esc(LB[k] || k) + '</span>'; }).join('') + '</p>' : '') + '</div>';
    }
    var h = '<div class="card' + (freshLast ? ' new' : '') + '"><h3>' + sp(esc(s.label).split(' · '), 'v') + (s.sim ? ' <span class="tag">Simulado</span>' : '') + '</h3><div class="row">' +
      '<div class="nota ' + notaCls(s.nota) + '" aria-label="Nota ' + dec(s.nota) + '"><span>' + dec(s.nota) + '<small>NOTA</small></span></div>' +
      '<div class="grow"><p style="font:800 20px var(--display);text-transform:uppercase;letter-spacing:.04em;margin:0"><span class="' + (s.win ? 'w' : 'l') + '">' + (s.win ? 'Victoria' : 'Derrota') + ' ' + s.sets[0] + '-' + s.sets[1] + '</span> contra ' + esc(rv ? rv.name : s.rivalName) + '</p>' +
      '<p class="muted">' + sc + '</p>' + (ptLine ? '<p class="muted">' + ptLine + '</p>' : '') +
      '<p>' + plural(s.me.kills + s.me.aces + s.me.blocks, 'punto', 'puntos') + ' (' + s.me.kills + ' de ataque, ' + s.me.blocks + ' de bloqueo, ' + plural(s.me.aces, 'ace', 'aces') + ')' + SV +
      sp([plural(s.me.assists, 'asistencia', 'asistencias'), plural(s.me.errors, 'error', 'errores')], 'v') + '</p></div></div>' +
      '<p><span class="tag y">+' + s.xp + ' XP</span>' + (s.lvlUp ? '<span class="tag g">Nivel ' + s.lvl + ' (+' + s.ptsGained + ' para repartir)</span>' : '') + '</p>';
    if (s.badges && s.badges.length && VB.Badges) h += '<p>' + s.badges.map(function (u) { return '<span class="tag y">' + esc(VB.Badges.label(u)) + '</span>'; }).join('') + '</p>';
    if (LUI()) h += LUI().lastExtra(c, s, HLP);   // reto, seguidores, dinero, duelo y logros
    if (s.scout != null && C().club(c, s.scout)) {   // pista: un ojeador de un club de una liga mejor ha venido a verte
      var sk = C().club(c, s.scout), sl = C().league(sk.lid);
      h += '<p><span class="tag g">Ojeador</span> ' + esc(sk.name) + SV + esc(sl ? sl.name + ', ' + sl.country : '') + '</p>';
    }
    if (s.train && s.train.gains && s.train.gains.length) {   // mejoras gratis del entrenamiento de la semana
      var LB = VB.Prog && VB.Prog.LABEL || {};
      h += '<p>' + s.train.gains.map(function (k) { return '<span class="tag g">Entreno: +1 ' + esc(LB[k] || k) + '</span>'; }).join('') + '</p>';
    }
    if (s.round && s.round.length > 1) {
      h += '<p class="muted" style="margin-top:8px">Resto de la jornada: ' + sp(s.round.filter(function (m) { return m.a !== c.myClub && m.b !== c.myClub; }).map(function (m) {
        var a = C().club(c, m.a), b = C().club(c, m.b); return esc(a.short) + ' ' + m.s[0] + '-' + m.s[1] + ' ' + esc(b.short);
      }), 'v') + '</p>';
    }
    return h + '</div>';
  }
  // ------------------------------------------------------------------ sesiones de entrenamiento (13-nov-2026)
  // Bloque «Plan del entrenador» de la pestaña Partido (playa y pista; P6, 15-nov-2026, al estilo de EA FC / NBA 2K): el enfoque de la
  // semana (c.train, 5 botones con el «Recomendado» del entrenador) guía el plan de las 3 sesiones de la jornada; cada casilla trae el
  // ejercicio del plan (se cambia con «Cambiar»), tu récord jugando en letra y lo que daría el Rápido. Cada sesión: Jugar (el ejercicio
  // de verdad: VB.ctx.actions.startCareerDrill), Rápido (récord sin llegar al oro; sin récord, una D) o Descansar (−8 de fatiga).
  // Debajo: fatiga, impresión (o la pelea por el puesto en la pista), «Simular jornada» y «Entreno automático». Lógica en career.js
  // (trainInfo / trainSession / trainSimDay / setTrainAuto).
  var MEDAL_TXT = ['Sin medalla', 'Bronce', 'Plata', 'Oro'], trainNote = '', trainFocus = false;
  // cambios del plan hechos a mano en esta jornada: { k: clave de la jornada, s: { casilla: id | 'rest' } } (solo en memoria)
  var planOv = { k: '', s: {} };
  function labU(k) { var LB = VB.Prog && VB.Prog.LABEL; return (LB && LB[k]) || k; }
  function trainDots(inf) {
    var h = '<span class="tr-dots" role="img" aria-label="' + plural(inf.left, 'sesión', 'sesiones') + ' de ' + inf.max + ' antes del partido">';
    for (var i = 0; i < inf.max; i++) h += '<i class="' + (i < inf.left ? 'on' : '') + '"></i>';
    return h + '</span>';
  }
  /** Letra de nota (A+ … F) en su color; '' o null → «—». sm = la pequeña. */
  function grTag(L, sm, label) {
    var k = !L ? 'n' : L === 'A+' ? 'ap' : String(L).toLowerCase();
    return '<span class="gr gr-' + esc(k) + (sm ? ' sm' : '') + '"' + (label ? ' aria-label="' + esc(label) + '"' : '') + '>' + esc(L || '—') + '</span>';
  }
  /** Pista: tu sitio en la pelea por el puesto (gap de lineup6, con lo que suman los entrenos). */
  function trainFight6(c) {
    var H6 = C().hall || {}, L = H6.lineup ? H6.lineup(c) : null; if (!L) return '';
    var rv = L.rival && c.sq6 ? c.sq6.list.filter(function (x) { return x.id === L.rival; })[0] : null, nm = rv ? esc(rv.name) : '', g = Math.abs(L.gap), imp = L.imp || 0;
    var t = L.stat === 'start' ? (rv ? 'Sales de inicio: le sacas ' + num1(g) + ' puntos de valoración a ' + nm + ', tu suplente' : 'Sales de inicio')
      : L.stat === 'out' ? 'Fuera de la convocatoria' + (rv ? ': a ' + num1(g) + ' puntos de valoración de ' + nm : '')
        : rv ? 'Empiezas en el banquillo: a ' + num1(g) + ' puntos de valoración de ' + nm : 'Empiezas en el banquillo';
    return '<p class="tr-fight"><b>Pelea por el puesto.</b> ' + sp([t, imp >= 0.05 ? 'los entrenos te suman +' + num1(imp) : 'aún no te has hecho notar en los entrenos', 'tu media vale +' + (L.edge != null ? L.edge : 12) + ' en la elección'].concat(L.last ? ['tu nota del último partido (' + num1(L.lastNota) + ') ' + (L.last > 0 ? 'te suma +' + num1(L.last) : 'te resta ' + num1(-L.last))] : []), 'v') + '</p>';
  }
  /** Clave de la jornada para los cambios del plan (si cambia, se olvidan): la de las sesiones (inf.wk), que no cambia al hacer la
   *  1ª sesión (antes, c.ts.wk pasaba de null a la jornada y los cambios se perdían al jugar la 1ª). */
  function planKey(inf) { return (inf.mode || 'beach') + '|' + inf.wk; }
  /** Plan de la jornada con los cambios a mano: 3 ids ('rest' = descansar). Solo cambia las casillas aún por hacer. (c no se usa:
   *  todo sale de inf, también desde main.js con nextPlanned) */
  function planOf(c, inf) {
    if (planOv.k !== planKey(inf)) planOv = { k: planKey(inf), s: {} };
    var p = (inf.plan || []).slice(), ok = function (id) { return id === 'rest' || inf.drills.some(function (d) { return d.id === id; }); };
    for (var i = inf.used; i < inf.max; i++) { var o = planOv.s[i]; if (o && ok(o)) p[i] = o; if (!p[i]) p[i] = p[0] || 'rest'; }
    return p;
  }
  /** ¿Hay cambios a mano en lo que queda de jornada? (si no, «Simular jornada» es VB.Career.trainSimDay tal cual) */
  function planTouched(c, inf) { var p = planOf(c, inf), q = inf.plan || []; for (var i = inf.used; i < inf.max; i++) if (p[i] !== q[i]) return true; return false; }
  function drillName(id) { return id === 'rest' ? 'Descanso' : ((C().SESS_DRILL && C().SESS_DRILL[id] || {}).short || id); }
  /** Una casilla del plan: hecha (con su nota), la de ahora (Jugar, Rápido, Descansar) o una de después (solo «Cambiar»). */
  function planSlot(c, inf, plan, s) {
    var head = '<span>Sesión ' + (s + 1) + '</span>', h;
    if (s < inf.used) {   // ya hecha: lo que diste (de la bandeja de la jornada; un guardado viejo no la tiene)
      var lg = inf.log && inf.log[s];
      if (!lg) return '<div class="pl-s done" role="listitem"><div class="pl-k">' + head + '<span class="tag">Hecha</span></div></div>';
      if (lg.how === 'rest') return '<div class="pl-s done" role="listitem"><div class="pl-k">' + head + '<span class="tag">Descanso</span></div><div class="pl-n">' + grTag('', false) +
        '<span><b>Descanso</b><small>Fatiga −' + (inf.rest || 8) + '</small></span></div></div>';
      return '<div class="pl-s done" role="listitem"><div class="pl-k">' + head + '<span class="tag">' + (lg.how === 'quick' ? 'Rápido' : 'Jugado') + '</span></div><div class="pl-n">' +
        grTag(lg.grade, false, 'Nota ' + lg.grade) + '<span><b>' + esc(drillName(lg.id)) + '</b><small>' + (lg.up ? '+1 en ' + esc(labU(lg.attr)) : '+' + (lg.gain | 0) + ' de progreso en ' + esc(lab(lg.attr))) + '</small></span></div></div>';
    }
    var id = plan[s], cur = s === inf.used, d = id === 'rest' ? null : inf.drills.filter(function (x) { return x.id === id; })[0];
    var ch = '<button data-act="tr-swap" data-s="' + s + '" aria-label="Cambiar el ejercicio de la sesión ' + (s + 1) + '">Cambiar</button>';
    h = '<div class="pl-s' + (cur ? ' cur' : '') + '" role="listitem"><div class="pl-k">' + head + (cur ? '<span class="tag y">Ahora</span>' : '') + '</div>';
    if (!d) h += '<div class="pl-n">' + grTag('', false) + '<span><b>Descanso</b><small>Fatiga −' + (inf.rest || 8) + ', sin subir atributos</small></span></div>';
    else h += '<div class="pl-n">' + grTag(d.bestGrade, false, d.bestGrade ? 'Tu récord: ' + d.bestGrade : 'Sin récord') + '<span><b>' + esc(d.short) + '</b><small>' +
      sp([esc(labU(d.attr)) + ' ' + d.v, 'Rápido = ' + esc(d.quickGrade) + (d.best != null ? '' : ' (sin récord)')], 'v') + '</small></span></div>' +
      (d.first ? '<p class="muted" style="margin:0">Primera vez jugándolo: <b>+50 %</b></p>' : '');
    if (cur) {
      var dis = inf.can ? '' : ' disabled', rd = inf.canRest ? '' : ' disabled';
      if (d) h += '<div class="pl-b"><button class="pri" data-act="tr-play" data-d="' + d.id + '"' + dis + ' aria-label="Jugar el ejercicio de ' + esc(d.short.toLowerCase()) + '">Jugar</button>' +
        '<button data-act="tr-quick" data-d="' + d.id + '"' + dis + ' aria-label="Entrenar rápido: ' + esc(d.short.toLowerCase()) + ', nota ' + esc(d.quickGrade) + '">Rápido</button>' +
        '<button data-act="tr-rest"' + rd + '>Descansar</button></div><div class="pl-b one">' + ch + '</div>';
      else h += '<div class="pl-b"><button class="pri" data-act="tr-rest"' + rd + ' style="grid-column:span 2">Descansar</button>' + ch + '</div>';
    } else h += '<div class="pl-b one">' + ch + '</div>';
    return h + '</div>';
  }
  function trainCard(c) {
    var K = C(); if (!K.trainInfo) return '';
    var inf = K.trainInfo(c); if (!inf || inf.why === 'none') return '';
    var T = K.TRAIN, plan = planOf(c, inf), f = inf.fat | 0, fc = f > 60 ? '#d8364a' : f > (K.FAT_FREE || 40) ? '#e07b2b' : '#2fbf71';
    var head = '<h3>' + sp(['Plan del entrenador', { h: trainDots(inf) + ' <span class="tr-left">' + inf.left + ' de ' + inf.max + '</span>' }], 'd') + '</h3>';
    var why = inf.why === 'baja' ? 'Estás de baja: no puedes entrenar. Descansar cuenta como rehabilitación (cada 6 descansos, un partido menos).'
      : inf.why === 'done' ? 'Ya has hecho las ' + inf.max + ' sesiones de esta jornada: vuelven tras el partido.'
      : inf.why === 'fatiga' ? 'Con fatiga de ' + inf.fatMax + ' o más el preparador físico no te deja entrenar: descansa (botón Descansar, enfoque Descanso o fisio).' : '';
    var h = '<div class="card cr-train" id="crTrain">' + head +
      // enfoque de la semana = plan del entrenador (también guía el entreno semanal de fondo, trainWeek)
      '<div class="pl-focus" role="group" aria-label="Enfoque de la semana">' + (K.TRAIN_KEYS || Object.keys(T)).map(function (k) {
        return '<button data-act="train" data-t="' + k + '" aria-pressed="' + (c.train === k) + '"' + (inf.rec === k ? ' aria-label="' + esc(T[k].name) + ', lo pide el entrenador"' : '') + '>' + esc(T[k].name) + (inf.rec === k ? '<small>Del míster</small>' : '') + '</button>';
      }).join('') + '</div>' +
      '<p class="muted">' + esc(T[c.train] ? T[c.train].hint : '') + '. ' + (c.train === 'atk' || c.train === 'def' ? 'Los ejercicios de ' + esc(GROUP_OF[c.train]).toLowerCase() + ' rinden un 20 % más. ' : '') +
      'Hasta ' + inf.max + ' sesiones antes de cada partido. Jugar rinde más que el Rápido, que nunca pasa de tu récord ni llega al oro. Cada sesión cansa (+' + K.SESS_FAT.join(', +') + ').' + (inf.fatK < 1 ? ' Con tu fatiga (' + inf.fat + ') rindes menos.' : '') + '</p>';
    h += '<div class="pl-slots" role="list">';
    for (var s = 0; s < inf.max; s++) h += planSlot(c, inf, plan, s);
    h += '</div>';
    if (why) h += '<p class="tr-why">' + esc(why) + '</p>';
    h += '<div class="pl-foot"><span>' + sp(['Fatiga ' + f + ' de 100', f >= inf.fatMax ? 'solo puedes descansar' : 'con ' + inf.fatMax + ' ya no se entrena'], 'v') + '</span><span></span>' + meter(Math.min(100, f), 'Fatiga', fc) + '</div>';
    if (isHall(c)) h += trainFight6(c);
    else h += '<p class="muted">' + sp(['Impresión en los entrenos ' + Math.round(inf.imp) + ' de 100', 'confianza del entrenador ' + (c.coach | 0)], 'v') + '</p>';
    var canDay = inf.left > 0 && (inf.can || (inf.canRest && plan.slice(inf.used).every(function (x) { return x === 'rest'; })));
    h += '<div class="pl-acts"><button data-act="tr-simday"' + (canDay ? '' : ' disabled') + '>Simular jornada <small style="font:600 12px var(--ui);text-transform:none;letter-spacing:0">(' + (inf.left > 0 ? plural(inf.left, 'sesión', 'sesiones') + ' del plan' : 'sin sesiones') + ')</small></button>' +
      '<button data-act="tr-auto" aria-pressed="' + !!inf.auto + '">Entreno automático</button></div>' +
      '<p class="muted">Con el entreno automático, si no entrenas, el cuerpo técnico hace tus sesiones libres en Rápido al cerrar la jornada, sin pasar de fatiga ' + (inf.autoFat || 40) + '.</p>';
    h += '<p class="note" role="status" aria-live="polite">' + esc(trainNote) + '</p></div>';
    trainNote = '';
    return h;
  }
  /** «Jugar» el ejercicio: cierra el hub y main.js lo arranca con tu jugador (al acabar vuelve aquí con el resultado). */
  function trainPlay(id) {
    var go = function () { if (VB.ctx && VB.ctx.actions && VB.ctx.actions.startCareerDrill) VB.ctx.actions.startCareerDrill(id); };
    close(true);
    var w = false; try { w = !!(VB.UI && VB.UI.wipe && VB.UI.wipe(2, go)); } catch (e) { w = false; }
    if (!w) go();
  }
  function trainResText(r) {
    if (!r || !r.ok) return r && r.why === 'done' ? 'Ya no quedan sesiones esta jornada.' : r && r.why === 'baja' ? 'Estás de baja: solo puedes descansar.' : r && r.why === 'fatiga' ? 'Demasiada fatiga para entrenar: descansa.' : '';
    if (r.how === 'rest') return 'Descansas: fatiga ' + r.fat0 + ' → ' + r.fat + '.';
    return drillName(r.id) + ': ' + r.total + ' puntos, nota ' + r.grade + ' (' + MEDAL_TXT[r.medal | 0].toLowerCase() + '). ' + (r.up ? '¡+1 en ' + lab(r.attr) + '!' : '+' + r.gain + ' de progreso en ' + lab(r.attr) + '.') +
      (r.first ? ' ¡Primera vez! +50 %.' : '') + (r.how === 'play' && r.bestGrade0 && r.bestGrade !== r.bestGrade0 ? ' Récord: ' + r.bestGrade0 + ' → ' + r.bestGrade + '.' : '') +
      (r.stat && r.stat0 && r.stat !== r.stat0 ? (r.stat === 'start' ? ' Te has ganado el sitio en los entrenos: sales de inicio.' : '') : '');
  }
  /** «Simular jornada»: las sesiones que quedan en Rápido (o descansando, si el plan lo dice). Sin cambios a mano, trainSimDay; con
   *  ellos, sesión a sesión con el plan que se ve. Devuelve el texto del resumen. */
  function trainSimDay(c) {
    var K = C(), inf = K.trainInfo(c); if (!inf) return '';
    var done = [], ups = [], fat0 = inf.fat, why = '';
    if (!planTouched(c, inf) && K.trainSimDay) {
      var r = K.trainSimDay(); if (!r) return '';
      done = r.done || []; ups = r.ups || []; why = r.why || '';
    } else {
      var plan = planOf(c, inf);
      for (var s = inf.used; s < inf.max; s++) {
        var id = plan[s], q = id === 'rest' ? K.trainSession(null, 'rest') : K.trainSession(id, 'quick');
        if (!q || !q.ok) { why = q ? q.why : ''; break; }
        done.push(q); if (q.up) ups.push(q.up);
      }
    }
    if (!done.length) return why === 'baja' ? 'Estás de baja: solo puedes descansar.' : why === 'fatiga' ? 'Demasiada fatiga para entrenar: descansa.' : 'No quedan sesiones esta jornada.';
    var c2 = K.get(), fat = c2 ? c2.fatigue | 0 : fat0;
    return 'Jornada simulada: ' + done.map(function (x) { return x.how === 'rest' ? 'descanso' : drillName(x.id).toLowerCase() + ' ' + x.grade; }).join(', ') + '. ' +
      (ups.length ? '¡+1 en ' + ups.map(function (k) { return lab(k); }).join(', ') + '! ' : '') + 'Fatiga ' + fat0 + ' → ' + fat + '.';
  }

  // ---- «Carrera con vida» en Partido (career-story-ui.js; sin él, lo de siempre)
  /** Columna de avisos: chips (hasta 4), «Tu semana» y el chip del plan del entrenador. '' sin career-story. */
  function storySide(c) {
    var U = SUI(); if (!U) return '';
    var inf = trainInf(c);
    return '<div class="st-side">' + U.chipsHTML(c, HLP) + U.weekCard(c, HLP) + (inf ? U.planChip(c, inf, U.planOpen(c, inf, trainFocus)) : '') + '</div>';
  }
  function trainInf(c) { var K = C(); if (!K.trainInfo) return null; var inf = K.trainInfo(c); return inf && inf.why !== 'none' ? inf : null; }
  /** Plan del entrenador: plegado si career-story lo dice (lo elegido en la jornada; desplegado con sesiones pendientes y sin
   *  entreno automático, y siempre al volver de un ejercicio o con «Ir al plan del entrenador»). */
  function storyTrain(c) {
    var U = SUI(), inf = U ? trainInf(c) : null;
    return inf && !U.planOpen(c, inf, trainFocus) ? '' : trainCard(c);
  }
  /** Último partido y titulares: con career-story, tras una fila plegable con el resultado. */
  function storyLast(c) {
    var lc = lastCard(c), hl = WUI() && WUI().headlines ? WUI().headlines(c, HLP) : '', s = c.last;
    if (!SUI() || !s || !lc || !Array.isArray(s.sets)) return lc + hl;
    var op = SUI().lastOpen(c, freshLast), rv = C().club(c, s.rival);
    return '<button class="st-fbtn" data-act="st-fold-last" data-v="' + (op ? 1 : 0) + '" aria-expanded="' + op + '">' + 'Último partido: <b>' + (s.win ? 'Victoria' : 'Derrota') + ' ' + s.sets[0] + '-' + s.sets[1] + '</b> contra ' +
      esc(rv ? rv.name : s.rivalName) + (hl && !op ? ' y titulares' : '') + '<i aria-hidden="true">' + (op ? '▴' : '▾') + '</i></button>' + (op ? lc + hl : '');
  }
  /** SPLAT: entrada del próximo partido (brochazo turquesa .sp-ticket, no se pulsa: «Jugar partido» va debajo) con tu escudo y el
   *  del rival en pegatinas redondas. kick y title ya escapados; lines = líneas pequeñas (HTML); aria = texto plano. */
  function ticketHTML(c, me, rv, kick, title, lines, aria, tag, extra) {
    // career-story (P3): sello del partido (Derbi, Revancha, Televisado…) en una esquina, sin que el ticket crezca
    return '<div class="sp-ticket cr-tk' + (tag ? ' st-tagged' : '') + '" role="group" aria-label="' + esc('Próximo partido: ' + aria + (tag ? ', ' + tag : '')) + '">' + (tag ? '<i class="sp-chip st-tk-tag" aria-hidden="true">' + esc(tag) + '</i>' : '') + '<span class="sp-tk"><span class="sp-tk-stub"><span class="sp-crest">' + crest(me, 40, c) + '</span><i class="sp-vs">vs</i>' +
      '<span class="sp-crest">' + crest(rv, 40, c) + '</span></span><span class="sp-tk-main"><small class="sp-k">' + kick + '</small><b class="sp-t">' + title + '</b>' +
      lines.map(function (l) { return l ? '<small class="sp-s">' + l + '</small>' : ''; }).join('') + (extra || '') + '</span></span></div>';
  }
  /** Móvil (movil-aire §5.2): la línea de datos del ticket compacto, «J5/14 · Sets a 21 · 8º · IA Fácil» (sin la liga ni la pareja, que
   *  están en la hoja de detalles). label = n.label («Circuito Regional · Jornada 5 de 14», «Copa · Semifinal»…), more = datos detrás. */
  function phKick(label, pts, more) {
    var parts = String(label || '').split(' · '), j = '';
    parts.forEach(function (p) { var m = /Jornada (\d+) de (\d+)/.exec(p); if (m && !j) j = 'J' + m[1] + '/' + m[2]; });
    if (VERT()) {   // (ronda 2, vertical: dos fichas que parten, «J5/14 · Sets a 21» / «8º · IA Fácil», dentro del ticket)
      var kb = (more || []).filter(function (x) { return !!x; });
      return '<span class="pv-kc">' + sp([esc(j || parts[parts.length - 1] || ''), 'Sets a ' + pts], 'v') + '</span>' + (kb.length ? '<span class="pv-kc">' + sp(kb, 'v') + '</span>' : '');
    }
    return sp([esc(j || parts[parts.length - 1] || '')].concat(['Sets a ' + pts], more || []), 'v');
  }
  /** Móvil: con la propuesta de puesto pendiente (Aceptar/Rechazar en la barra) o la gala de premios en Partido, Faro espera (sigue en cola). */
  function phQueue(h) { return /data-act="dv-pos-ok"|class="card cpr-gala"/.test(h); }
  /** Fin de temporada en el móvil: Faro espera durante la gala o una decisión. */
  function phOff(h, mc) { return mc && PH() && phQueue(h) ? h.replace(mc, '') : h; }
  /** Botón de una baja de una extensión (lesión…) junto a «Ver la jornada»; en el móvil, «Baja» con icono. */
  /** De baja por lesión (1-dic-2026): «Ver el partido» (entero, la IA juega; media experiencia) o «Ver la jornada» (resultado ya, sin
   *  experiencia y sin tope de simulados). La recuperación sigue en Jugador › Estado. */
  function watchActs(o) {
    var sm = 'font:600 12px var(--ui);text-transform:none;letter-spacing:0';
    return '<div class="acts cr-go"><button data-act="bench">Ver la jornada <small style="' + sm + '">(sin XP)</small></button>' +
      '<button class="pri" data-act="inj-watch">Ver el partido <small style="' + sm + '">' + (PH() ? '(½ XP)' : '(mitad de XP)') + '</small></button>' + (o && o.act ? outBtn(o) : '') + '</div>';
  }
  function outBtn(o) {
    // (ronda 2: «Ver baja» en palabras; la cruz «✚ Baja» se leía como «+ BAJA», como si añadiera algo)
    return PH() ? '<button data-act="' + esc(o.act) + '" aria-label="' + esc(o.actT || 'Ver') + '">Ver baja</button>'
      : '<button data-act="' + esc(o.act) + '">' + esc(o.actT || 'Ver') + '</button>';
  }
  function renderMatch(c) {
    // Faro (career-world-ui.js): la escena va arriba del todo, también en el resumen de fin de temporada (ascenso, título…)
    // extensiones: hueco 'matchTop' encima de Faro y 'match' justo debajo (también en el resumen de fin de temporada)
    var mc = WUI() && WUI().mentorCard ? WUI().mentorCard(c, HLP) : '', xm = xSlot('match', c), h = takeTrialRes(c) + xSlot('matchTop', c) + mc;   // (prueba superada: su resultado, arriba)
    if (c.phase === 'off') return phOff(h + xm + renderSeasonEnd(c) + (WUI() && WUI().headlines ? WUI().headlines(c, HLP) : ''), mc);
    var n = C().next(c);
    if (!n) h += xm;
    if (n) {
      // posiciones solo con la liga empezada (en la jornada 1 la tabla vacía daba «6º» contra «3r»)
      var pm = C().posOf(c, n.me.id), pr = C().posOf(c, n.rival.id), lg = c.phase === 'league' && c.week > 0;
      var bf = null; try { bf = LIFE() && LIFE().bossFor ? LIFE().bossFor(c, n.rival.id) : null; } catch (e) { bf = null; }   // S3 C3: el jefe del circuito juega en su club
      // SPLAT: entrada en brochazo turquesa (los dos escudos en pegatina), el parche «Jugar partido» y, en una hoja, los detalles
      var jefe = bf ? ' <span class="sp-chip sp-danger">Jefe</span>' : '';
      var kick = PH() ? phKick(n.label, C().PTS, [lg ? ordn(pr) : '']) + jefe : sp(esc(n.label).split(' · ').concat(['Sets a ' + C().PTS]), 'v') + jefe;
      var side = storySide(c);   // career-story: avisos, «Tu semana» y el plan plegado (en .cr-two: dos columnas en el móvil apaisado)
      var mIn = side && mc && PH(); if (mIn) h = h.slice(0, h.length - mc.length);   // (móvil con avisos: Faro justo bajo el ticket, dentro de .cr-two; detrás de los avisos y los detalles no se veía)
      if (PH()) h += xm;   // (móvil: el botón va en la barra de abajo; en PC el hueco va tras el ticket, para no tapar «Jugar partido»)
      h += (side ? '<div class="cr-two">' : '') + '<div class="cr-next">' + ticketHTML(c, n.me, n.rival, kick, (n.atHome ? 'vs ' : 'en ') + esc(shortClub(n.rival)),
        PH() ? [] : [sp([lg ? ordn(pr) : '', 'Pareja ' + n.ovrRival, esc(rivLvl(n.diffName || diffName(n.diff)))], 'v'), sp(['Tú: ' + esc(n.me.short || n.me.name), lg ? ordn(pm) : '', 'Pareja ' + n.ovrMe, n.atHome ? 'En casa' : 'Fuera'], 'v')],
        n.label.split(' · ').join(', ') + ', ' + (n.atHome ? 'contra ' : 'en casa de ') + n.rival.name, SUI() ? SUI().tagFor(c, n) : '', PH() && !n.bench ? studyHTML(c) : '') +
        (n.bench
          // el entrenador te sienta (rol de rotación con poca confianza, o titular con el entrenador descontento): sin partido
          // (n.out: baja de una extensión —lesión…—, con su texto y quizá un botón suyo; en el móvil, la baja en 2 líneas)
          ? (n.out ? '<div class="bench"><p><b>' + esc(n.out.head || 'Esta jornada no juegas.') + '</b> ' + esc(n.out.why || '') + (PH() ? ' ' : ' La juega ' + esc(c.mate.name) + ' con uno de la plantilla. ') + esc(n.out.tail || '') + '</p></div>'
            : '<div class="bench"><p><b>Esta jornada no juegas.</b> ' + esc(C().benchWhy ? C().benchWhy(c) : '') + ' La juega ' + esc(c.mate.name) + ' con uno de la plantilla; tú descansas (fatiga −' + C().BENCH_REST + '), entrenas y cobras.</p></div>') +
            (n.out && n.out.id === 'inj' ? watchActs(n.out) : '<div class="acts cr-go"><button class="pri" data-act="bench">Ver la jornada</button>' + (n.out && n.out.act ? outBtn(n.out) : '') + '</div>')
          : '<div class="acts cr-go"><button class="pri" data-act="play">Jugar partido</button>' + simBtn(c) + '</div>' + (PH() ? '' : studyHTML(c))) +
        (side ? '</div>' + (mIn ? mc : '') + side + '<div class="cr-nd-w">' : '') + '<div class="card cr-nd">' +
        // (la pareja, en pastillas: antes era una lista metida en un paréntesis)
        '<p class="muted">' + (function () {
          var mo = C().mateOvr(c), dd = mo - C().clubOvr(n.me), tg = dd >= 3 ? 'g' : dd <= -3 ? 'r' : '';
          return sp(['Compañero: ' + esc(c.mate.name), esc(c.mate.role), 'Media ' + mo, { h: esc(vsClub(dd)), c: tg ? 'dv ' + tg : 'dv' }, 'Forma: ' + esc(C().formText(c.mate.form | 0)).toLowerCase()], 'c');
        })() + '</p>' +
        '<p class="muted">' + sp(['Entreno: ' + esc(C().TRAIN[c.train].name), 'Fatiga ' + (c.fatigue | 0) + (C().fatigueMalus(c) ? ' (−' + C().fatigueMalus(c) + ' en tus atributos)' : ''),
          esc(chemTxt(c, c.mate.chem, C().chemBonus(c)))], 'v') + '</p>' +
        (CD() ? '<p class="muted cr-dif">Dificultad: <b>' + esc(dName(dkey(c))) + '</b><button class="lnk" data-tab="honors" data-s="opts" aria-label="Cambiar la dificultad">Cambiar</button></p>' : '') +
        '</div></div>' + (side ? '</div>' : '');
      if (!PH()) h += xm;
    } else h += storySide(c);
    if (mc && PH() && phQueue(h)) h = h.replace(mc, '');   // (Faro espera a que contestes)
    h += storyTrain(c);   // sesiones de entrenamiento antes del partido (con career-story, plegables: chip «Plan» de los avisos)
    if (LUI()) h += LUI().matchCards(c, HLP);   // reto de la jornada y decisión pendiente
    var lastUn = (c.inbox || []).filter(function (m) { return !m.r; }).slice(-1)[0];
    if (lastUn) h += '<div class="card"><h3>Mensajes <span class="muted">(' + plural(C().unread(c), 'sin leer', 'sin leer') + ')</span></h3>' + msgHTML(lastUn) + '<div class="acts"><button data-tab="inbox">Ver mensajes</button></div></div>';
    if (c.window === 'mid' && c.offers && c.offers.length) h += '<div class="card new"><h3>Ventana de fichajes</h3><p>' + plural(c.offers.length, 'club quiere', 'clubes quieren') + ' ficharte ya. Las ofertas caducan al jugar o simular el siguiente partido.</p><div class="acts"><button data-tab="club" data-s="offers">Ver ofertas</button></div></div>';
    h += storyLast(c);   // último partido y «Titulares» de la liga (solo con noticias sin ver); con career-story, plegables
    if (!c.last) h += '<div class="card"><h3>Objetivo del club</h3><p>' + esc(c.objective.text) + '</p><p class="muted">El entrenador valora tus notas y los resultados. Al final de la temporada llegan ofertas de clubes mejores si juegas bien.</p></div>';
    freshLast = false;
    return h;
  }
  function renderSeasonEnd(c) {
    var r = c.review || {}, k = C().myClub(c), hall = isHall(c), L = hall ? C().league(r.lid || k.lid) : C().league(r.lvl != null ? r.lvl : k.lvl);
    // pista: cada copa que has jugado, con hasta dónde llegaste (Campeón / Final / Semifinal / Cuartos)
    var kc = (r.club != null && C().club(c, r.club)) || k;   // (el club con el que jugaste la temporada: tras una cesión, myClub ya es el de origen)
    var cupTags = hall ? (r.cups || []).filter(function (x) { return x.mine; }).map(function (x) {
      return '<span class="tag ' + (x.champion === kc.id ? 'y' : '') + '">' + esc(x.champion === kc.id ? 'Campeón de la ' + x.name : x.name + ': ' + x.reach) + '</span>';
    }).join('') : '';
    var h = '<div class="card new cr-end"><h3>Fin de la temporada ' + r.season + '</h3>' +
      // SPLAT: el puesto final en un sello dorado (con «Campeón» en el aro si has ganado la liga)
      '<span class="sp-stamp cr-pos" aria-hidden="true" data-ring="' + (r.champion ? 'CAMPEONES|TEMPORADA ' + r.season : 'TEMPORADA ' + r.season + '|PUESTO ' + r.pos) + '"><span class="sp-sc"><b>' + ordn(r.pos) + '</b></span></span>' +
      '<p class="bigname">' + ordn(r.pos) + ' ' + esc(deL(L)) + '</p>' + (hall ? '<p class="muted" style="margin:0">' + esc(L.country) + '</p>' : '') + '<p>' +
      (r.champion ? '<span class="tag y">Campeón ' + esc(deL(L)) + '</span>' : '') + (!hall && r.cup ? '<span class="tag y">Campeón del ' + esc(L.cup) + '</span>' : '') + cupTags +
      (r.move > 0 ? '<span class="tag g">Ascenso</span>' : r.move < 0 ? '<span class="tag r">Descenso</span>' : '') +
      '<span class="tag ' + (r.objOk ? 'g' : 'r') + '">Objetivo ' + (r.objOk ? 'cumplido' : 'no cumplido') + '</span></p>' +
      '<p class="muted">' + sp(['Objetivo: ' + esc(r.objective), 'Nota media ' + dec(r.nota), 'Entrenador: ' + esc(C().coachText(c.coach)), CD() ? 'Dificultad: ' + esc(dName(dkey(c, r.d || 'normal'))) + (r.dm ? ' (mixta)' : '') : ''], 'v') + '</p></div>';
    h += xSlot('seasonEnd', c);   // extensiones (fin de cesión, gala de premios…)
    var rn = r.renew, ct = c.contract, nOf = (c.offers || []).length;
    // las ofertas viven en Club › Ofertas (en el móvil quedaban 1000 px más abajo, tras «Seguir en…»): aquí, un aviso arriba
    if (nOf) h += '<div class="card"><h3>Ofertas <span class="muted">(' + plural(nOf, 'club te quiere', 'clubes te quieren') + ')</span></h3><p class="muted">Míralas antes de decidir: si sigues en tu club, se pierden.</p>' +
      '<div class="acts"><button class="pri" data-tab="club" data-s="offers">Ver ofertas</button></div></div>';
    h += '<div class="card"><h3>' + (rn ? 'Tu club te ofrece renovar' : 'Tu club') + '</h3>' +
      (rn ? '<p>' + sp([esc(rn.role), money(rn.salary)], 'c') + '</p><p class="muted">Se te acaba el contrato. Si sigues, firmas por:</p>' + yearsSeg('renew', yrs.renew || rn.years)
        : '<p class="muted">' + (ct ? 'Te ' + (ct.left - 1 === 1 ? 'queda 1 temporada' : 'quedan ' + (ct.left - 1) + ' temporadas') + ' de contrato.' : '') + '</p>') +
      // con ofertas, «Seguir» pide confirmación (dos pulsaciones en 3 s): un toque despistado ya no las rechaza todas
      '<div class="acts"><button class="' + (stayArm && nOf ? 'warn' : nOf ? '' : 'pri') + '" data-act="stay">' + (stayArm && nOf ? (device() === 'touch' ? 'Toca otra vez: rechazas ' : 'Pulsa otra vez: rechazas ') + plural(nOf, 'oferta', 'ofertas')
        : PH() ? (rn ? 'Renovar' : 'Seguir') + '<small>' + esc(shortClub(k)) + (r.move ? (r.move > 0 ? ' (sube)' : ' (baja)') : '') + '</small>'   // (móvil: «Seguir» y el club debajo, en small)
        : (rn ? 'Renovar con ' : 'Seguir en ') + esc(k.name) + (r.move ? (r.move > 0 ? ' (sube)' : ' (baja)') : '')) + '</button></div></div>';
    return h;
  }
  /** Selector de duración del contrato (1-3 temporadas). key = id del club o 'renew'. */
  function yearsSeg(key, v) {
    return '<div class="seg" role="group" aria-label="Duración del contrato">' + [1, 2, 3].map(function (y) {
      return '<button data-act="yrs" data-y="' + y + '" data-key="' + key + '" aria-pressed="' + (v === y) + '">' + plural(y, 'temporada', 'temporadas') + '</button>';
    }).join('') + '</div>';
  }
  /** Ficha de una oferta (inicio, mitad y fin de temporada): club, prestigio, liga, media, estilo, ciudad, compañero, objetivo, rol,
   *  sueldo y contrato. full = ficha grande (una por pestaña al elegir club). */
  /** Texto de la IA rival del circuito de la prueba (Circuito Nacional) en la dificultad de la carrera. */
  /** Texto de la IA de la prueba de la oferta o (17-nov-2026: un nivel por encima de tu dificultad, VB.Career.trialAIOf). */
  function trialAI(c, o) {
    try {
      var k = o && C().club(c, o.club); if (!k || !C().rivalAI) return '';
      var ai = C().rivalAI(c, k); if (C().trialAIOf) ai = C().trialAIOf(c, ai);
      return 'la IA juega en ' + esc(ai.name);
    } catch (e) { return ''; }
  }
  /** Nombre del club en la ficha de una oferta (móvil, ficha grande: el corto, en una línea). */
  function offName(k, full) {
    if (full && PH()) return '<p class="bigname cr-on" data-ph-ell title="' + esc(k.name) + '">' + esc(shortClub(k)) + '</p>';
    return '<p class="bigname"' + (full ? '' : ' style="font-size:18px"') + '>' + esc(k.name) + '</p>';
  }
  /** Móvil: las cuatro cifras del trato (rol, sueldo, media del club y objetivo; sin objetivo, los años) en una pegatina .sp-heros. */
  function offHeros(o, ovr, yrsN) {
    var it = function (v, l, n) { return '<div><span class="sp-hn' + (n ? ' n' : '') + '">' + v + '</span><span class="sp-hl">' + esc(l) + '</span></div>'; };
    return '<div class="sp-heros sp-sm cr-oh">' + it(esc(o.role), 'Rol') + (o.salary ? it(eur(o.salary).replace(' ', '&nbsp;'), 'Sueldo al mes', true) : '') + it(ovr != null ? ovr : '—', 'Media del club', true) +
      (o.objective ? it(esc(objShort(o.objective)), 'Objetivo') : it(yrsN, yrsN === 1 ? 'Temporada' : 'Temporadas', true)) + '</div>';
  }
  /** Rencor o cariño del club de la oferta (career.js bondMark → o.bond; career-life bondLine, el motivo). */
  function bondTag(o) { var t = o && o.bond > 0 ? '<span class="tag g">Te tienen cariño</span>' : o && o.bond < 0 ? '<span class="tag r">Te guardan rencor</span>' : ''; return t ? '<p class="off-bond" style="margin:3px 0 0">' + t + '</p>' : ''; }   // (línea propia: la de meta se corta con elipsis en el móvil)
  function bondP(c, o) { var Lf = VB.CareerLife, t = ''; try { t = Lf && Lf.bondLine ? Lf.bondLine(c, o) : ''; } catch (e) { t = ''; } return t ? '<p class="muted off-bp">' + esc(t) + '</p>' : ''; }
  function offerCard(c, o, i, full) {
    if (isHall(c)) return offerCard6(c, o, i, full);
    var k = C().club(c, o.club), f = C().clubInfo(c, k, o.lvl != null ? o.lvl : k.lvl, o.q), mp = o.mateP, y = yrs[o.club] || o.years || 1;
    var h = '<div class="' + (full ? 'card offer-full' : 'offer-x') + '"' + (full ? '' : ' style="padding:8px 0;border-top:1px solid var(--sep)"') + '><div class="row">' + crest(k, full ? 56 : 40, c) +
      '<div class="grow" style="min-width:0">' + offName(k, full) + '<p class="muted" style="margin:2px 0 0">' +
      sp([stars(f.stars), esc(f.league), esc(f.beach || k.city)], 'v') + '</p>' + bondTag(o) + '</div></div>';
    var rl = Math.max(0, C().ROLE_LV.indexOf(o.role)), early = !o.trial && C().earlyExit && C().earlyExit(c), cov = o.ovr != null ? o.ovr : f.ovr, oh = full && PH();
    if (oh) h += offHeros(o, cov, o.trial ? 1 : y);
    h += '<div class="fact">' + (oh ? '' : fact('Media del club', cov)) + fact('Estilo', esc(f.style) + styleTrain(f.style)) +
      // el compañero que te dan al firmar, con su nivel respecto al club (un buen compañero es un argumento para fichar)
      fact('Compañero', mp ? esc(mp.name) + mateLine(mp, cov, false) : 'Media ~' + o.mate) +
      (o.objective && !oh ? fact('Objetivo', esc(o.objective)) : '') +
      fact('Rol prometido', esc(o.role) + (o.firm ? ' <span class="muted">(firme)</span>' : '') + ' <span class="muted">(entrenador: ' + Math.max(0, Math.min(100, (C().ROLE_COACH || [45, 55, 65])[rl] + (CD() && !isHall(c) ? CD()[dkey(c)].coach0 | 0 : 0) - (early ? C().EARLY_COACH : 0) - (o.negNo ? C().NEG_COACH : 0))) + ' de confianza)</span>') +
      (o.salary && !(oh && !(c.contract && c.contract.salary && c.phase !== 'pick')) ? fact('Sueldo', money(o.salary) + (c.contract && c.contract.salary && c.phase !== 'pick' ? ' <span class="muted">(ahora ' + eur(c.contract.salary) + ')</span>' : '')) : '') + '</div>';
    // lo que significa el rol prometido (ya no es solo texto: rotación = alguna jornada al banquillo; titular incumplido = te vas sin pegas)
    if (!o.trial && C().ROLE_HINT) h += '<p class="muted" style="margin:0 0 6px"><b>' + esc(o.role) + ':</b> ' + esc(C().ROLE_HINT[rl]) + '</p>';
    if (early) h += '<p class="muted"><b>Tienes contrato en vigor:</b> si fichas, el club de ahora pone pegas y el entrenador nuevo empieza con ' + C().EARLY_COACH + ' menos de confianza (no pasa si te declaras transferible en Club › Contrato).</p>';
    if (o.negNo) h += '<p class="muted">Negociación rechazada: si firmas, el entrenador empieza con ' + C().NEG_COACH + ' menos de confianza.</p>';
    if (full) h += bondP(c, o);   // rencor o cariño de ese club: el motivo y lo que cambia
    h += xSlot('offerLine', c, o);   // (extensiones: «Te vio en el Torneo Promesas»…)
    if (o.trial) h += trialLine(c, o) + '<p class="muted">Si no la superas, pierdes esta oferta' + (c.phase === 'pick' ? ' y sigues con las demás' : '') + '. Contrato de 1 temporada. Rivales mejores que tú y ' + (trialAI(c, o) || 'la IA un nivel por encima') + '.</p>';
    else h += '<p class="muted" style="margin-top:6px">Duración del contrato:</p>' + yearsSeg(o.club, y);
    var canNeg = !o.trial && !o.firm && o.role !== 'Titular indiscutible';
    if (offArm === i && c.window === 'mid') {   // fichar a mitad de temporada: confirmación con lo que cambia
      var mk = C().myClub(c), nl = C().league(f.lvl);
      return h + '<div class="confirm" role="alertdialog" aria-label="Confirmar fichaje"><p><b>¿Fichar ya por ' + esc(k.name) + '?</b> Dejas ' + esc(mk.name) + ' a mitad de temporada y juegas lo que queda ' +
        (f.lvl !== mk.lvl ? (nl.art === 'el' ? 'en el ' : 'en la ') + esc(nl.name) + ' con su calendario' : 'con su calendario') + ', con ' + (mp ? esc(mp.name) : 'otro compañero') + ' (química desde cero). ' +
        (early ? 'Sales con contrato en vigor: el entrenador nuevo empieza con ' + C().EARLY_COACH + ' menos de confianza. ' : '') + 'No se puede deshacer.</p>' +
        '<div class="acts"><button class="pri" data-act="offer" data-i="' + i + '">Sí, fichar</button><button data-act="offno">Cancelar</button></div></div></div>';
    }
    h += '<div class="acts"><button class="pri" data-act="offer" data-i="' + i + '">' + (o.trial ? 'Hacer la prueba' : 'Firmar') + '</button>' +
      (canNeg ? '<button data-act="neg" data-i="' + i + '" title="Si no sale, el entrenador empieza con menos confianza">' + (o.role === 'Titular' ? 'Pedir ser indiscutible' : 'Pedir ser titular') + '</button>' : '') + '</div></div>';
    return h;
  }
  /** Ficha de oferta con prueba: es un partidillo (P4); dejarlo a medias la gasta. La marca «A medias» solo sale con una prueba
   *  empezada con la versión 1.2.0 (sin live: se puede jugar una vez más; notes/nota-en-directo-spec.md §5.1). */
  function trialLine(c, o) {
    var pend = trialHalf(c, o);
    return '<p class="muted"><b>Partidillo de prueba:</b> hace falta nota B (con C decide la suerte). Un set a ' + (C().TRIAL_PTS || 15) + ' con petos y 3 objetivos del entrenador; también se puede simular, con menos probabilidad. Si la dejas a medias, la pierdes.' +
      (pend ? ' <span class="tag y">A medias</span>' : '') + '</p>';
  }
  /** ¿Prueba de esta oferta a medias de un guardado viejo (VB.Career.trialPending sin live)? Sin trialPending (career.js viejo), la de antes. */
  function trialHalf(c, o) {
    var K = C(); if (!o) return false;
    if (K && typeof K.trialPending === 'function') { var tp = null; try { tp = K.trialPending(); } catch (e) { tp = null; } return !!(tp && tp.club === o.club && !tp.live); }
    return !!(c.pick && c.pick.trial && c.pick.trial.club === o.club);
  }
  /** «(entrenos +6 por semana en defensa)»: lo que suman los entrenamientos del club con ese estilo (VB.Career.STYLE_TRAIN). */
  function styleTrain(style) {
    var g = C().STYLE_TRAIN && C().STYLE_TRAIN[style];
    return g ? ' <span class="muted">(entrenos +' + C().STYLE_PROG + ' por semana en ' + esc(GROUP_OF[g]).toLowerCase() + ')</span>' : '';
  }
  function offersHTML(c) {
    if (!c.offers || !c.offers.length) return '<p class="muted">Ningún club ha hecho una oferta. Mejora tu media y tus notas para llamar la atención' + (c.listed ? '' : ', o declárate transferible en Club › Contrato') + '.</p>';
    var h = c.offers.map(function (o, i) { return offerCard(c, o, i, false); }).join('') + '<p class="note" role="status" aria-live="polite">' + esc(note) + '</p>';
    note = '';
    return h;
  }
  function renderTable(c) {
    var k = C().myClub(c), lvl = tblLvl >= 0 ? tblLvl : k.lvl, L = C().league(lvl), t = C().table(c, lvl), top = lvl === C().LEAGUES.length - 1, low = lvl === 0;
    var h = '<div class="card">' + lgPick(C().LEAGUES.map(function (x) { return { v: x.lvl, label: x.name, short: x.short }; }), lvl, 'lvl', 'Liga') + '<h3>' + (c.phase === 'league' ? 'Jornada ' + Math.min(c.week, C().WEEKS) + ' de ' + C().WEEKS : 'Temporada regular acabada') + '</h3>' +
      '<table><thead><tr><th class="l">#</th><th class="l">Club</th><th>PJ</th><th>G</th><th>P</th><th class="hide-s">Sets</th><th class="hide-s">Tantos</th><th>Pts</th></tr></thead><tbody>';
    t.forEach(function (r) {
      var cl = C().club(c, r.id), cls = [];
      if (r.id === c.myClub) cls.push('me');
      if (!top && r.pos <= 2) cls.push('up'); else if (r.pos <= 4) cls.push('cup');
      if (!low && r.pos >= 7) cls.push('down');
      h += '<tr class="' + cls.join(' ') + '"><td class="l">' + r.pos + '</td><td class="club">' + crest(cl, 22, c) + (WUI() ? '<button class="cw-tl-b" data-act="cw-club" data-id="' + r.id + '" aria-label="Ficha de ' + esc(cl.name) + '">' + esc(shortClub(cl)) + '</button>' : esc(shortClub(cl))) + '</td><td>' + r.pj + '</td><td>' + r.g + '</td><td>' + r.p + '</td><td class="hide-s">' + r.sf + '-' + r.sc + '</td><td class="hide-s">' + r.pf + '-' + r.pc + '</td><td class="pts">' + r.pts + '</td></tr>';
    });
    h += '</tbody></table><p class="muted" style="margin-top:8px">' + (top ? '' : '<span class="tag g">1-2 ascienden</span>') + '<span class="tag y">1-4 juegan el Open</span>' + (low ? '' : '<span class="tag r">7-8 descienden</span>') +
      ' ' + PTS_LINE() + '</p></div>';
    return h;
  }
  /** Calendario: el sello de career-story (Derbi, Revancha…) delante de «Próximo» / «Pendiente» (f = el partido, o null). */
  function calTag(c, f, out) {
    var tg = f && SUI() ? SUI().tagFor(c, f) : '';
    return tg ? '<span><i class="sp-chip st-cal-tag">' + esc(tg) + '</i> ' + out + '</span>' : out;
  }
  function renderCal(c) {
    var k = C().myClub(c), s = c.sched[k.lvl], h = '<div class="card"><h3>' + sp(['Calendario', esc(C().league(k.lvl).name)], 'd') + '</h3><div class="cal">', up = 0;
    s.forEach(function (wk, w) {
      var m = null, i; for (i = 0; i < wk.length; i++) if (wk[i][0] === k.id || wk[i][1] === k.id) { m = wk[i]; break; }
      if (!m) return;
      var home = m[0] === k.id, rv = C().club(c, home ? m[1] : m[0]), r = c.res[k.lvl][w] && c.res[k.lvl][w][i], res = '';
      if (r) { var mine = r.a === k.id ? r.s : [r.s[1], r.s[0]], win = mine[0] > mine[1]; res = '<span class="res ' + (win ? 'w' : 'l') + '">' + (win ? 'G ' : 'P ') + mine[0] + '-' + mine[1] + '</span>'; }
      else res = calTag(c, c.phase === 'league' && w >= c.week && up++ < 3 ? { rival: rv, me: k, atHome: home, kind: 'league', week: w, lid: k.lvl } : null, '<span class="muted">' + (c.phase === 'league' && w === c.week ? 'Próximo' : PH() ? '' : 'Pendiente') + '</span>');
      h += '<div class="cal-r' + (c.phase === 'league' && w === c.week ? ' next' : '') + '"><b>J' + (w + 1) + '</b><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + crest(rv, 22, c) + (home ? 'vs ' : 'en ') + esc(shortClub(rv)) + '</span>' + res + '</div>';
    });
    h += '</div>';
    if (c.cup) {
      var cu = c.cup, nm = function (id) { var x = C().club(c, id); return x ? esc(x.short) : '?'; }, line = function (m, r) { return nm(m[0]) + (r ? ' ' + r.s[0] + '-' + r.s[1] + ' ' : ' — ') + nm(m[1]); };
      h += '<h3 style="margin-top:12px">' + esc(C().league(cu.lvl).cup) + '</h3><p>Semifinales: ' + sp(cu.semis.map(function (m, j) { return line(m, cu.res[0] && cu.res[0][j]); }), 'v') + '</p>' +
        (cu.final ? '<p>Final: ' + line(cu.final, cu.res[1] && cu.res[1][0]) + (cu.champion >= 0 ? SV + 'Campeón: ' + nm(cu.champion) : '') + '</p>' : '');
    }
    return h + '</div>';
  }
  function renderPlayer(c) {
    var s = sub.player;
    if (s === 'badges') return renderBadges(c);
    if (s === 'train') return xSlot('state', c) + (SUI() ? SUI().state(c, HLP) : '') + renderTrain(c);   // (extensiones —lesión, plan…— y career-story: ánimo y forma encima)
    if (s === 'look') return renderLook(c);
    var a = c.player, P = VB.Prog, need = C().need(a.lvl), h = '<div class="card"><div class="row"><span class="cr-ptw">' + ptHTML(c, 'me', 88, 'cr-pt88', 'Retrato de ' + a.name) + '<span class="cr-ptc">' + crest(C().myClub(c), 28, c) + '</span></span>' +
      '<div class="grow" style="min-width:0"><p class="bigname" style="font-size:20px">' + sp([esc(a.name), 'n.º ' + a.num], 's') + '</p><p class="muted" style="margin:0">' + sp([esc(a.role), a.age + ' años', 'Nivel ' + a.lvl, plural(a.matches | 0, 'partido', 'partidos')], 'c') + '</p></div></div>' +
      '<div class="xp" role="progressbar" aria-valuemin="0" aria-valuemax="' + need + '" aria-valuenow="' + a.xp + '" aria-label="Experiencia"><i style="width:' + Math.round(100 * a.xp / need) + '%"></i></div>' +
      '<p class="muted">' + sp([a.xp + ' / ' + need + ' XP para el nivel ' + (a.lvl + 1), 'Puntos de mejora: <b style="color:var(--gold)">' + a.pts + '</b>'], 'v') + '</p>';
    if (PH()) {   // móvil: la ficha en una línea (nombre · dorsal · nivel · XP y los puntos en su pastilla dorada) y la barra; los atributos, a la vista
      // (movil-aire §5.3: sin el nombre —lo dice el retrato de la cabecera—, «Nv 2 · 92/152 XP · [4 puntos]» en una línea y barra fina)
      h = '<div class="card cr-pcard"><div class="cr-pid"><span class="muted"><b class="cr-plv">Nv ' + a.lvl + '</b>, ' + a.xp + '/' + need + ' XP</span>' +
        '<span class="cr-pts' + (a.pts ? '' : ' off') + '"><b>' + a.pts + '</b> ' + (a.pts === 1 ? 'punto' : 'puntos') + '</span></div>' +
        '<div class="xp" role="progressbar" aria-valuemin="0" aria-valuemax="' + need + '" aria-valuenow="' + a.xp + '" aria-label="Experiencia"><i style="width:' + Math.round(100 * a.xp / need) + '%"></i></div>';
    }
    // solo el grupo de la sub-pestaña (Ataque / Defensa / Físico; los de VB.Prog.GROUPS)
    var groups = (P && P.GROUPS ? P.GROUPS : [['Ataque', ['set', 'spike', 'ctl', 'serve']], ['Defensa', ['recv', 'dig', 'block']], ['Físico', ['jump', 'speed', 'react']]]).filter(function (g) { return g[0] === GROUP_OF[s]; });
    groups.forEach(function (g) {
      if (!PH()) h += '<h3 style="margin-top:10px">' + esc(g[0]) + '</h3>';   // (móvil: ya lo dice la sub-pestaña)
      g[1].forEach(function (k) {
        var v = a.st[k], cost = C().cost(v), can = v < 99 && a.pts >= cost, lab = P && P.LABEL ? P.LABEL[k] : k;
        h += '<div class="attr" title="' + esc(P && P.HINT ? P.HINT[k] : '') + '"><span>' + esc(lab) + '</span><span class="bar"><i style="width:' + v + '%"></i></span><b>' + v + '</b>' +
          '<button data-act="up" data-k="' + k + '"' + (can ? '' : ' disabled') + ' aria-label="Mejorar ' + esc(lab) + ' (' + plural(cost, 'punto', 'puntos') + ')">' + (v >= 99 ? 'máx' : '+' + cost) + '</button></div>';
      });
    });
    var tg = { atk: 'atk', def: 'def', phys: 'phys' }[s];
    if (PH()) h += '<p class="muted cr-ptr">' + esc(C().TRAIN[c.train].name) + ', ' + (c.tp && c.tp[tg] | 0) + '/' + C().TRAIN_NEED +
      qBtn('Entreno de ' + GROUP_OF[s].toLowerCase(), 'Entreno: ' + C().TRAIN[c.train].name + '. Progreso de ' + GROUP_OF[s].toLowerCase() + ': ' + (c.tp && c.tp[tg] | 0) + ' de ' + C().TRAIN_NEED + '. Al llegar, +1 gratis en el atributo más bajo del grupo.') + '</p></div>';
    else h += '<p class="muted" style="margin-top:8px">Entreno: ' + esc(C().TRAIN[c.train].name) + SV + 'progreso de ' + esc(GROUP_OF[s]).toLowerCase() + ' ' + (c.tp && c.tp[tg] | 0) + ' / ' + C().TRAIN_NEED +
      ' (al llegar, +1 gratis en el más bajo del grupo)</p></div>';
    return h;
  }
  function renderBadges(c) {
    var a = c.player, h = '<div class="card"><h3>' + sp(['Insignias', VB.Badges ? (VB.Badges.equipped(a).length + ' de ' + VB.Badges.slots(a) + ' huecos') : 'no disponibles'], 'd') + '</h3>';
    if (VB.Badges) {
      var bx = 'Se desbloquean jugando (bronce, plata y oro). Toca una desbloqueada para equiparla o quitarla. Más huecos cada 5 niveles.';
      h += (PH() ? qBtn('Insignias', bx) : '<p class="muted">' + esc(bx) + '</p>') + '<div class="bdg">';
      VB.Badges.LIST.forEach(function (b) {
        var pr = VB.Badges.progress(a, b.id), on = VB.Badges.equipped(a).indexOf(b.id) >= 0, lv = pr.lvl;
        h += '<button class="bd' + (lv ? '' : ' lock') + '" data-act="badge" data-id="' + b.id + '" aria-pressed="' + on + '"' + (lv ? '' : ' aria-disabled="true"') + '>' +
          '<span class="ic" style="color:' + TIER_C[lv] + '">' + b.icon + '</span><span style="min-width:0"><strong>' + esc(b.name) + '</strong>' +
          '<span style="color:' + TIER_C[lv] + ';font-weight:800">' + TIER_N[lv] + '</span>' + SV + esc(lv ? b.desc + ' (' + b.fx[lv - 1] + ')' : b.cond) +
          '<span class="pg"><i style="width:' + Math.round(pr.frac * 100) + '%"></i></span><span class="muted">' + (pr.next != null ? pr.n + ' / ' + pr.next + ' ' + esc(pr.unit) : 'Nivel máximo') + '</span></span></button>';
      });
      h += '</div><p class="bd-msg" role="status" aria-live="polite">' + esc(badgeMsg) + '</p>';
    }
    badgeMsg = '';
    return sigCard(c) + h + '</div>';   // (el saque de firma, ENCIMA de la rejilla: en el móvil, debajo, no se veía sin bajar toda la lista)
  }
  /** Saque de firma (zona y saque de firma, 20-nov-2026): un botón por estilo de VB.SERVE_SIG (catálogo de js/sim.js:
   *  {ids, byId: {id: {name, desc, need, key: 'hit'|'jump', venue?: 'beach'|'hall'}}}) y el gesto antes de sacar. Sin el catálogo
   *  (sim vieja) no sale. Los bloqueados (tu saque < need) van apagados con «Saque 62». */
  var SIG_GEST_UI = [['normal', 'Ninguno'], ['tres', 'Tres botes'], ['uno', 'Un bote'], ['giro', 'Giro']];
  function sigCard(c) {
    var T = VB.SERVE_SIG; if (!T || !Array.isArray(T.ids) || !T.byId || !C().setSig) return '';
    var hall = isHall(c), s = c.sig || {}, cur = T.byId[s.serve] ? s.serve : 'clasico', gest = s.gest || 'normal', sv = (c.player.st && c.player.st.serve) | 0;
    var ids = T.ids.filter(function (id) { var d = T.byId[id]; return d && (!d.venue || d.venue === (hall ? 'hall' : 'beach')); });
    if (!ids.length) return '';
    if (PH()) {   // móvil (movil-aire §5.3): tarjetas de nombre + 1 dato en rejilla; el detalle y «Elegir», en una hoja (sigSheet)
      return '<div class="card cr-sig cr-sigp"><h3>' + sp(['Saque de firma', esc((T.byId[cur] && T.byId[cur].name) || 'Clásico')], 'd') + '</h3>' +
        qBtn('Saque de firma', 'Tu saque de siempre en los partidos de la Carrera. Algunos piden más nivel de saque. Toca uno para ver qué hace y elegirlo.') +
        '<div class="ph-grid2 cr-sigg" role="group" aria-label="Saque de firma">' + ids.map(function (id) {
          var d = T.byId[id], lock = sv < (d.need | 0), on = id === cur;
          var kt = d.key === 'jump' ? 'Va en SALTAR' : d.key === 'both' ? 'GOLPEAR y SALTAR' : 'Va en GOLPEAR';
          return '<button type="button" class="cr-sgc' + (on ? ' on' : '') + (lock ? ' lock' : '') + '" data-act="sigsh-' + esc(id) + '" aria-pressed="' + on + '" aria-haspopup="dialog"' +
            ' aria-label="' + esc((d.name || id) + (on ? ', elegido' : '') + '. ' + (lock ? 'Bloqueado: pide saque ' + (d.need | 0) : kt) + '. Ver detalle') + '">' +
            '<b>' + esc(d.name || id) + '</b><small>' + (lock ? 'Pide saque ' + (d.need | 0) : kt) + '</small></button>';
        }).join('') + '</div>' +
        '<div class="cr-sgg"><label>Gesto antes de sacar</label><div class="seg" role="group" aria-label="Gesto antes de sacar">' + SIG_GEST_UI.map(function (g) {
          return '<button data-act="sgest-' + g[0] + '" aria-pressed="' + (g[0] === gest) + '">' + esc(g[1]) + '</button>';
        }).join('') + '</div></div></div>';
    }
    return '<div class="card cr-sig"><h3>' + sp(['Saque de firma', esc((T.byId[cur] && T.byId[cur].name) || 'Clásico')], 'd') + '</h3>' +
      '<p class="muted">Tu saque de siempre en los partidos de la Carrera. Algunos piden más nivel de saque.</p>' +
      '<div class="acts cr-sig-l" role="group" aria-label="Saque de firma">' + ids.map(function (id) {
        var d = T.byId[id], lock = sv < (d.need | 0);
        // (pro y contra cortos, el botón y lo que pide si está bloqueado: la descripción entera va en el title; con elipsis no se leía «Saque 62»)
        var kt = d.key === 'jump' ? 'Va en SALTAR' : d.key === 'both' ? 'GOLPEAR y SALTAR' : 'Va en GOLPEAR';
        return '<button data-act="sig-' + esc(id) + '" aria-pressed="' + (id === cur) + '"' + (lock ? ' disabled' : '') + ' title="' + esc(d.desc || '') + '">' + esc(d.name || id) +
          '<small>' + sp((lock ? ['Pide saque ' + (d.need | 0)] : []).concat([d.pro ? esc(d.pro) : '', d.con ? esc(d.con) : '', kt]).filter(Boolean), 'v') + '</small></button>';
      }).join('') + '</div>' +
      '<label>Gesto antes de sacar</label><div class="seg" role="group" aria-label="Gesto antes de sacar">' + SIG_GEST_UI.map(function (g) {
        return '<button data-act="sgest-' + g[0] + '" aria-pressed="' + (g[0] === gest) + '">' + esc(g[1]) + '</button>';
      }).join('') + '</div></div>';
  }
  /** Móvil: hoja de un saque de firma (descripción, pro y contra, la tecla, lo que pide) con «Elegir» de 48 abajo a la derecha. */
  function sigSheet(c, id) {
    var T = VB.SERVE_SIG, SP = VB.Splat, d = T && T.byId && T.byId[id]; if (!d || !SP || !SP.sheet || !c) return;
    var sv = (c.player.st && c.player.st.serve) | 0, lock = sv < (d.need | 0), cur = c.sig && T.byId[c.sig.serve] ? c.sig.serve : 'clasico';
    var kt = d.key === 'jump' ? 'Va en SALTAR' : d.key === 'both' ? 'GOLPEAR y SALTAR' : 'Va en GOLPEAR';
    var html = (d.desc ? '<p>' + esc(d.desc) + '</p>' : '') + '<dl class="sp-kv cr-sgkv">' + (d.pro ? '<dt>A favor</dt><dd>' + esc(d.pro) + '</dd>' : '') + (d.con ? '<dt>En contra</dt><dd>' + esc(d.con) + '</dd>' : '') +
      '<dt>Botón</dt><dd>' + esc(kt) + '</dd>' + ((d.need | 0) ? '<dt>Pide</dt><dd>' + (lock ? '🔒 ' : '') + 'Saque ' + (d.need | 0) + ' (tienes ' + sv + ')</dd>' : '') + '</dl>';
    var acts = lock || id === cur ? [] : [{ label: 'Elegir', primary: true, cls: 'sp-kit', fn: function () {
      var c2 = C() && C().get(); if (!c2) return;
      C().setSig(c2, id, (c2.sig && c2.sig.gest) || 'normal'); snd('select'); render(); focusSel('[data-act="sigsh-' + id + '"]');
    } }];
    SP.sheet({ title: (d.name || id) + (id === cur ? ' (elegido)' : ''), html: html, cls: 'cr-sgsh', actions: acts });
  }
  /** Nombre de un objeto o peinado del vestuario ('' si no hay). */
  function lookName(X, id) { if (!id || typeof id !== 'string') return ''; var n = ''; try { n = X.name ? X.name(id) : ''; } catch (e) { n = ''; } return String(n || id); }
  /** Jugador › Vestuario: lo que llevas en esta Carrera (su sede: pista o playa), lo que tienes y «Abrir el vestuario». */
  function renderLook(c) {
    var X = LOOK(), hallC = isHall(c), l = c.life || {}, k = C().myClub(c), can = !!(X && VB.UI && VB.UI.openLook);
    var mine = l.look && typeof l.look === 'object' ? l.look : null, fit = mine;
    if (!fit && X && !hallC) { try { fit = X.fit ? X.fit(0) : null; } catch (e) { fit = null; } }   // (playa sin aspecto propio: el de tu n.º 1)
    var h = '<div class="card"><div class="row">' + (k ? kitSw(k.kit) : '') + '<div class="grow" style="min-width:0"><p class="bigname" style="font-size:20px">' + sp(['Vestuario', hallC ? 'En pista' : 'En playa'], 'd') + '</p>' +
      '<p class="muted" style="margin:0">Con los colores de tu club. Solo estética: no cambia cómo juegas.</p></div></div>';
    if (!X) return h + '<p class="muted">El vestuario no está disponible.</p></div>';
    if (!mine) h += '<p>' + (hallC ? 'Tu jugador lleva su aspecto de siempre hasta que guardes uno en el vestuario.' : 'Llevas el aspecto de tu n.º 1 de Partido rápido hasta que guardes uno propio en el vestuario.') + '</p>';
    if (fit) {
      var set = fit[hallC ? 'hall' : 'beach'] || {}, worn = [];
      (X.SLOTS || []).forEach(function (s) { var n = lookName(X, set[s]); if (n && worn.indexOf(n) < 0) worn.push(n); });
      h += '<p style="margin:8px 0 0"><b>Peinado:</b> ' + esc(lookName(X, fit.style) || '—') + '</p>' +
        (worn.length ? '<p class="muted" style="margin:4px 0 0">' + sp(worn.map(esc), 'c') + '</p>' : '');
    }
    var all = (X.CATALOG || []).filter(function (x) { return x && typeof x.id === 'string'; }), have = 0, nu = 0;
    all.forEach(function (x) { try { if (X.owned(x.id)) have++; } catch (e) { } });
    try { nu = X.unseen ? (X.unseen() || []).length : 0; } catch (e) { nu = 0; }
    if (PH()) {   // móvil (movil-aire §5.3): una fila (colores · «67/155 · 2 nuevos» · «Vestuario ›») y las frases tras «?»
      return '<div class="card cr-lookp"><div class="cr-lkr">' + (k ? kitSw(k.kit) : '') + '<p class="cr-lkn"><b>' + have + '/' + all.length + '</b>' + (nu ? ', <span class="cr-lknu">' + plural(nu, 'nuevo', 'nuevos') + '</span>' : '') +
        (fit ? ' <small>' + esc(hallC ? 'En pista' : 'En playa') + ': ' + esc(lookName(X, fit.style) || '—') + '</small>' : '') + '</p>' +
        qBtn('Vestuario', 'Con los colores de tu club. Solo estética: no cambia cómo juegas. ' + (mine ? '' : (hallC ? 'Tu jugador lleva su aspecto de siempre hasta que guardes uno en el vestuario. ' : 'Llevas el aspecto de tu n.º 1 de Partido rápido hasta que guardes uno propio en el vestuario. ')) +
          'Más objetos con la fama, los logros y los premios de la Carrera, o en Vida › Tienda. Lo que ganas vale también en Partido rápido.') +
        '<div class="acts"' + (VERT() ? ' data-ph-dock' : '') + '><button class="pri" data-act="look-open"' + (can ? '' : ' disabled') + '>Vestuario ›</button></div></div></div>';   // (vertical: al dock)
    }
    h += '<p class="muted" style="margin:8px 0 0">' + sp(['Tienes ' + have + ' de ' + all.length + ' objetos', nu ? plural(nu, 'novedad sin ver', 'novedades sin ver') : ''], 'v') + '</p>' +
      '<div class="acts"><button class="pri" data-act="look-open"' + (can ? '' : ' disabled') + '>Abrir el vestuario</button></div>' +
      '<p class="muted">Más objetos con la fama, los logros y los premios de la Carrera, o en Vida › Tienda. Lo que ganas vale también en Partido rápido.</p></div>';
    return h;
  }
  /** «Abrir el vestuario»: la Carrera se cierra (CareerUI.isOpen() false mientras tanto) y se abre la página del menú con el kit de tu
   *  club (el mismo que lleva al partido: playa sin líbero, pista con kitLibero). Al volver, de nuevo en Jugador › Vestuario. */
  function openLook(c) {
    if (!c || !LOOK() || !(VB.UI && VB.UI.openLook)) { snd('back'); return; }
    var k = C().myClub(c), kit = (k && k.kit) || {}, st = { kitShirt: kit.shirt, kitAccent: kit.accent, kitShorts: kit.shorts, kitPattern: kit.pattern };
    if (isHall(c) && typeof kit.libero === 'number') st.kitLibero = kit.libero;
    var tc = null; try { tc = VB.Players && VB.Players.kitFrom ? VB.Players.kitFrom(st) : null; } catch (e) { tc = null; }
    var back = function () { tab = 'player'; sub.player = 'look'; view = 'hub'; show('hub'); };
    snd('click'); close(true);
    try { VB.UI.openLook({ who: 'career', hall: isHall(c), tc: tc, back: back }); }
    catch (e) { try { if (window.console) console.error('CareerUI.openLook', e); } catch (e2) { } back(); }
  }
  /** Al abrir la Carrera: lo que ya se ha ganado y aún no está en el vestuario (en un guardado antiguo, un solo resumen). */
  function lookSync() {
    var Lf = VB.CareerLife, c = null; if (!LOOK() || !Lf || !Lf.lookCheck) return;
    try {
      c = C() && C().get(); if (!c) return;
      var a0 = c.life && c.life.lookAnn, got = Lf.lookCheck(c);
      if (got.length || a0 !== (c.life && c.life.lookAnn)) C().save(c);
    } catch (e) { }
  }
  /** Medidor 0-100; marks = posiciones (0-100) de las marcas de nivel (química: 30, 60 y 90), solo CSS. */
  function meter(v, label, col, marks) {
    var mk = marks ? marks.map(function (x) { return '<i class="mk" style="left:' + x + '%"></i>'; }).join('') : '';
    return '<div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + v + '" aria-label="' + esc(label) + '"><i style="width:' + v + '%;background:' + col + '"></i>' + mk + '</div>';
  }
  var CHEM_MK = [30, 60, 90];
  /** «71 de 100 | Faltan 19 para «Pareja de oro».» / «100 de 100 | Nivel máximo.» (ci = CareerLife.chemInfo; null: nada). */
  function chemNext(ci) {
    if (!ci) return '';
    return '<p class="muted" style="margin-top:6px">' + sp([ci.v + ' de 100', ci.next ? 'Faltan ' + ci.need + ' para «' + esc(ci.next) + '».' : 'Nivel máximo.'], 'v') + '</p>';
  }
  /** Jugador › Entreno: el enfoque se elige ya en el Plan del entrenador (pestaña Partido; aquí solo el enlace), progreso por grupo
   *  del entreno semanal y fatiga. */
  function renderTrain(c) {
    var T = C().TRAIN, f = c.fatigue | 0, fm = C().fatigueMalus(c), fc = f > 60 ? '#d8364a' : f > C().FAT_FREE ? '#e07b2b' : '#2fbf71', tk = T[c.train] || T.bal;
    var gs = Object.keys(tk.prog), pr = gs.length > 1 ? '+' + tk.prog[gs[0]] + ' a cada grupo' : gs.length ? '+' + tk.prog[gs[0]] + ' por semana' : '';
    var stx = C().STYLE_TRAIN && C().STYLE_TRAIN[C().clubInfo(c, C().myClub(c)).style] ? ' Los entrenos de tu club suman +' + C().STYLE_PROG + ' por semana en ' + GROUP_OF[C().STYLE_TRAIN[C().clubInfo(c, C().myClub(c)).style]].toLowerCase() + '.' : '';
    var h = PH()   // móvil (movil-aire §5.3): el enfoque en una línea, la explicación tras «?» y «Plan ›» pequeño en la fila (nada en la barra de abajo)
      ? '<div class="card cr-trp"><h3>Plan del entrenador</h3>' + qBtn('Plan del entrenador', 'El enfoque, las 3 sesiones de cada jornada y el entreno automático están en Partido. Cada ' + C().TRAIN_NEED + ' de progreso, +1 al atributo más bajo del grupo.' + stx) +
        '<div class="cr-trl"><p>' + sp(['<b>' + esc(tk.name) + '</b>', pr, tk.fat ? 'fatiga ' + (tk.fat > 0 ? '+' : '') + tk.fat : ''], 'v') + '</p><button class="lnk cr-plgo" data-act="plan-go">Plan ›</button></div></div>'
      : '<div class="card"><h3>Plan del entrenador</h3><p>' + sp(['Enfoque: <b>' + esc(tk.name) + '</b>', pr, tk.fat ? 'fatiga ' + (tk.fat > 0 ? '+' : '') + tk.fat : ''], 'v') + '</p>' +
      '<p class="muted">El enfoque, las 3 sesiones de cada jornada y el entreno automático están en Partido. Cada ' + C().TRAIN_NEED + ' de progreso, +1 al atributo más bajo del grupo.' +
      (C().STYLE_TRAIN && C().STYLE_TRAIN[C().clubInfo(c, C().myClub(c)).style] ? ' Los entrenos de tu club suman +' + C().STYLE_PROG + ' por semana en ' + esc(GROUP_OF[C().STYLE_TRAIN[C().clubInfo(c, C().myClub(c)).style]]).toLowerCase() + '.' : '') + '</p>' +
      '<div class="acts"><button class="pri" data-act="plan-go">' + (PH() ? 'Plan del entrenador' : 'Ir al plan del entrenador') + '</button></div></div>';
    h += '<div class="card"><h3>Progreso</h3>' + ['phys', 'def', 'atk'].map(function (g) {
      var v = c.tp && c.tp[g] | 0;
      return '<div class="pbar"><span>' + esc(GROUP_OF[g]) + '</span><span class="bar"><i style="width:' + Math.round(100 * v / C().TRAIN_NEED) + '%"></i></span><b>' + v + '</b></div>';
    }).join('') +
      '<h3 style="margin-top:10px">' + sp(['Fatiga', f + ' de 100'], 'd') + '</h3>' + meter(f, 'Fatiga', fc) +
      '<p class="muted">' + (fm ? 'Rindes menos: −' + fm + ' en todos tus atributos en el próximo partido. Una semana de Descanso la baja ' + (-T.rest.fat) + '.' : 'Por debajo de ' + C().FAT_FREE + ' no afecta al juego.') + '</p>' +
      // fisio: lo pagas con lo que ahorras del sueldo (una vez por jornada)
      (C().physio && c.phase !== 'off' ? '<div class="acts"><button data-act="physio"' + (f > 0 ? '' : ' disabled title="No tienes fatiga que recuperar"') + '>Fisio <small style="font:600 12px var(--ui);text-transform:none;letter-spacing:0">' + (f > 0 ? '(−' + C().PHYSIO_FAT + ' de fatiga, ' + eur(C().physioCost(c)) + ')' : '(sin fatiga)') + '</small></button></div>' +
        '<p class="muted">' + sp(['Ahorros ' + eur(c.money || 0), 'una sesión por jornada'], 'v') + '</p><p class="note" role="status" aria-live="polite">' + esc(note) + '</p>' : '') + '</div>';
    note = '';
    return h;
  }
  // ---- móvil (movil-aire §5.3, paquete carrera-jugador-club): fichas clave/valor (.ph-kv) y cabecera de club corta
  /** Celda de .ph-kv (val ya es HTML); w = a todo el ancho de la caja. */
  function kv(label, val, w) { return '<div' + (w ? ' class="w"' : '') + '><span class="k">' + esc(label) + '</span><b class="v">' + val + '</b></div>'; }
  /** «Sorra Brisamar Dunes» → { name: «Brisamar Dunes», spon: «Sorra» } (el patrocinador, lo que shortClub quita delante). */
  function clubParts(k) {
    var n = String((k && k.name) || ''), s = shortClub(k), i = n.length - s.length;
    return { name: s, spon: s !== n && i > 0 && n.slice(i) === s ? n.slice(0, i).trim() : '' };
  }
  /** Cabecera del club: escudo 56, nombre corto a 20 px y debajo patrocinador · más (a --ph-cap). */
  function phClubHead(c, k, more, q) {
    var p = clubParts(k);
    return '<div class="row cr-chd">' + crest(k, 56, c) + '<div class="grow" style="min-width:0"><p class="bigname cr-chn">' + esc(p.name) + '</p>' +
      // (ronda 2, recortes: patrocinador en una línea y «★★ · Hiperliga 2» en otra; antes «Autoescuela La Rotación, ★★★★★, Hiperl…»)
      '<p class="muted cr-chs">' + (p.spon ? '<span class="cr-chsp">' + esc(p.spon) + '</span>' : '') + '<span class="cr-chsm">' + sp(more || [], 'v') + '</span></p></div>' + (q || '') + '</div>';
  }
  function coachKv(c) {
    var coach = c.coach, cc = coach < 30 ? '#d8364a' : coach < 50 ? '#e07b2b' : coach < 70 ? '#d9a520' : '#2fbf71';
    return '<div class="cr-coach"><p class="cr-coach-t"><b>Entrenador</b>: ' + esc(C().coachText(coach)) + ', ' + coach + '</p>' + meter(coach, 'Confianza del entrenador', cc) +
      '<p class="muted">' + sp(['Nota media ' + dec(C().avgNota(c)), 'Forma ' + dec(C().form(c))], 'v') + '</p></div>';
  }
  function renderClub(c) {
    var s = sub.club;
    if (isHall(c) && s === 'team') return renderTeam6(c);
    if (isHall(c) && s === 'info') return renderClubInfo6(c);
    if (s === 'mate') return renderMate(c);
    if (s === 'people' && SUI()) return SUI().people(c, HLP);   // career-story: Club › Gente
    if (s === 'contract') return renderContract(c);
    if (s === 'offers') {
      return xSlot('offers', c) + '<div class="card"><h3>' + (c.window === 'mid' ? 'Ventana de fichajes' : 'Ofertas') + '</h3>' +   // (extensiones: cesiones…, antes)
        (c.window === 'mid' || c.phase === 'off' ? offersHTML(c) + (c.window === 'mid' && c.offers.length ? '<div class="acts"><button data-act="stay">Rechazar las ofertas</button></div>' : '')
          : (function () {
            var ox = 'Las ofertas llegan a mitad de temporada (tras la jornada ' + C().MID_WEEK + ', solo con una nota media de ' + (C().midNota ? num1(C().midNota(c)) : c.listed ? '6,5' : '7') + ' o más) y al acabarla. Cuentan tu media, tu nota media, la confianza del entrenador, tus insignias y si te has declarado transferible.';
            return PH() ? '<div class="cr-ctl"><p class="muted cr-of0">Llegan tras la J' + C().MID_WEEK + ' (con buena nota) y al acabar.</p>' + qBtn('Ofertas', ox) + '</div>' : '<p class="muted">' + ox + '</p>';   // (móvil: una línea y lo demás tras «?»)
          })()) + '</div>';
    }
    var k = C().myClub(c), L = C().league(k.lvl), f = C().clubInfo(c, k), coach = c.coach, cc = coach < 30 ? '#d8364a' : coach < 50 ? '#e07b2b' : coach < 70 ? '#d9a520' : '#2fbf71';
    var ref = C().REF[L.ref];
    if (PH()) {   // móvil: cabecera corta, Objetivo y Posición primero en una caja clave/valor; lo largo tras «?»
      var mo0 = C().mateOvr(c), dd0 = mo0 - C().clubOvr(k), st0 = C().STYLE_TRAIN && C().STYLE_TRAIN[f.style];
      var dts = '<span class="cr-dots">' + ['shirt', 'accent', 'shorts'].map(function (x) { return '<i class="cr-dot" style="background:' + hex(k.kit[x]) + '"></i>'; }).join('') + '</span>';
      return '<div class="card cr-cinfo">' + phClubHead(c, k, [stars(f.stars), esc(L.short || L.name)],
        qBtn('Tu club', k.name + '. ' + L.name + ', ' + k.city + '. Estilo ' + f.style + (st0 ? ': entrenos +' + C().STYLE_PROG + ' por semana en ' + GROUP_OF[st0].toLowerCase() : '') + '. Compañero: ' + c.mate.name + ' (' + c.mate.role + ', media ' + mo0 + ', ' + vsClub(dd0) + '). Arbitraje: ' + ref.name + '.')) +
        '<div class="ph-kv">' + kv('Objetivo', esc(c.objective.text), 1) + kv('Posición', c.phase === 'league' && c.week === 0 ? '—' : ordn(C().posOf(c, k.id))) + kv('Media', C().clubOvr(k)) +
        kv('Estilo', esc(f.style)) + kv('Pareja', esc(c.mate.name.split(' ')[0]) + ', ' + mo0) + kv('Sede', esc(f.beach || k.city)) + kv('Colores', dts) + kv('Arbitraje', esc(ref.name), 1) + '</div>' + coachKv(c) + '</div>';
    }
    var h = '<div class="card"><div class="row">' + crest(k, 72, c) + '<div class="grow" style="min-width:0"><p class="bigname">' + esc(k.name) + '</p>' +
      '<p class="muted" style="margin:2px 0 0">' + sp([stars(f.stars), esc(L.name), esc(k.city)], 'v') + '</p></div></div>' +
      '<div class="fact">' + fact('Media del club', C().clubOvr(k)) + fact('Posición', c.phase === 'league' && c.week === 0 ? '—' : ordn(C().posOf(c, k.id))) + fact('Sede', esc(f.beach || k.city)) +
      fact('Equipación', kitSw(k.kit).replace('cr-kit', 'cr-kit kit-mini') + ' <span class="muted">camiseta, detalle y pantalón</span>') + fact('Estilo', esc(f.style) + styleTrain(f.style)) +
      // (el compañero, con pastillas como en la oferta; antes rol, media y desvío iban metidos en un paréntesis)
      fact('Compañero', esc(c.mate.name) + (function () {
        var mo = C().mateOvr(c), dd = mo - C().clubOvr(k), tg = dd >= 3 ? 'g' : dd <= -3 ? 'r' : '';
        return '<span class="mline">' + sp([esc(c.mate.role), 'Media ' + mo, { h: esc(vsClub(dd)), c: tg ? 'dv ' + tg : 'dv' }], 'c') + '</span>';
      })()) +
      fact('Objetivo', esc(c.objective.text)) + fact('Arbitraje', esc(ref.name)) + '</div>' +
      '<h3 style="margin-top:10px">' + sp(['Entrenador', esc(C().coachText(coach))], 'd') + '</h3>' + meter(coach, 'Confianza del entrenador', cc) +
      '<p class="muted">' + sp(['Nota media de la temporada: ' + dec(C().avgNota(c)), 'Forma (3 últimos): ' + dec(C().form(c))], 'v') + '</p></div>';
    return h;
  }
  /** Club › Compañero: el actual (química) y la plantilla para pedir cambio. */
  function renderMate(c) {
    var m = c.mate, ch = m.chem | 0, cb = C().chemBonus(c), k = C().myClub(c), co = C().clubOvr(k), mo = C().mateOvr(c), mf = m.form | 0;
    var ci = null; try { ci = LIFE() ? LIFE().chemInfo(c) : null; } catch (e) { ci = null; }
    var h;
    if (PH()) {   // móvil (movil-aire §5.3): sin sello; retrato 48, nombre, fichas en una fila y la química a la vista; los párrafos tras «?»
      var pr0 = C().mateProfile(m), d0 = pr0.ovr - co, tg0 = d0 >= 3 ? 'g' : d0 <= -3 ? 'r' : '';
      var why0 = (mo - co <= -3 ? 'Con un compañero flojo tendrás más trabajo y más protagonismo: la IA se la jugará menos y tú llevarás el peso.' : mo - co >= 3 ? 'Con un compañero bueno tienes más ayuda: recibe, defiende y remata por encima del nivel del club.' : 'Un compañero al nivel del club: ni carga ni muleta.') +
        (pr0.strong.length ? ' Fuerte en ' + pr0.strong.map(lab).join(', ') + '.' : '') + (pr0.weak.length ? ' Flojo en ' + pr0.weak.map(lab).join(', ') + '.' : '') +
        (mf ? ' Su forma (' + C().formText(mf).toLowerCase() + ') ' + (mf > 0 ? 'suma +' : 'resta −') + Math.abs(mf) + ' a todos sus atributos en el próximo partido.' : '') +
        ' Química: sube cada partido juntos (+5 jugado, +3 simulado). ' + (cb ? 'Ahora suma +' + cb + ' a los dos en reacción, colocación y recepción.' : 'A partir de 30 suma +1 a los dos en reacción, colocación y recepción (hasta +3).') + (ci && ci.next ? ' Faltan ' + ci.need + ' para «' + ci.next + '».' : '');
      h = '<div class="card cr-matep"><div class="row cr-mth">' + ptHTML(c, 'mate', 72, 'cr-pt48', 'Retrato de ' + m.name) +
        '<div class="grow" style="min-width:0"><p class="bigname cr-chn">' + sp([esc(m.name), 'n.º ' + m.num], 's') + '</p>' +
        '<p class="muted cr-mtc">' + sp([esc(m.role), 'Media ' + pr0.ovr, { h: esc(vsClub(d0)), c: tg0 ? 'dv ' + tg0 : 'dv' }, 'Forma: ' + esc(C().formText(mf))], 'c') + '</p></div></div>' +
        '<div class="cr-ctl cr-chem"><p><b>Química</b>: ' + (ci ? esc(ci.name) + ', ' : '') + ch + '/100</p>' + qBtn(m.name, why0) + '</div>' + meter(ch, 'Química con el compañero', '#4be0a0', ci ? CHEM_MK : null) + '</div>';
    } else h = '<div class="card"><h3>Tu compañero</h3><div class="row" style="align-items:flex-start;flex-wrap:nowrap">' + ptHTML(c, 'mate', 72, 'cr-pt72', 'Retrato de ' + m.name) +
      '<div class="grow" style="min-width:0"><p class="bigname" style="font-size:20px">' + sp([esc(m.name), 'n.º ' + m.num], 's') + '</p>' + mateLine(m, co, true) + '</div></div>' +
      '<p class="muted">' + (mo - co <= -3 ? 'Con un compañero flojo tendrás más trabajo y más protagonismo: la IA se la jugará menos y tú llevarás el peso.' : mo - co >= 3 ? 'Con un compañero bueno tienes más ayuda: recibe, defiende y remata por encima del nivel del club.' : 'Un compañero al nivel del club: ni carga ni muleta.') +
      (mf ? ' Su forma (' + esc(C().formText(mf)).toLowerCase() + ') ' + (mf > 0 ? 'suma +' : 'resta −') + Math.abs(mf) + ' a todos sus atributos en el próximo partido; cambia tras cada partido.' : ' Su forma cambia tras cada partido y suma o resta hasta ' + C().FORM_MAX + ' a sus atributos.') + '</p>' +
      '<h3 style="margin-top:10px">' + sp(['Química', ci ? esc(ci.name) : ch + ' de 100'], 'd') + '</h3>' + meter(ch, 'Química con el compañero', '#4be0a0', ci ? CHEM_MK : null) + chemNext(ci) +
      '<p class="muted">Sube cada partido juntos (+5 jugado, +3 simulado). ' + (cb ? 'Ahora suma +' + cb + ' a los dos en reacción, colocación y recepción.' : 'A partir de 30 suma +1 a los dos en reacción, colocación y recepción (hasta +3).') + '</p></div>';
    var plx = 'Puedes pedir jugar con otro compañero del club' + (c.coach < C().MATE_COACH ? ', pero el entrenador aún no te deja (necesitas su confianza: «Tiene dudas» o mejor).' : '. La química se guarda con cada uno; las medias y los puntos fuertes son de verdad en el partido.');
    h += '<div class="card"><h3>Plantilla</h3>' + (PH() ? qBtn('Plantilla', plx) + (c.coach < C().MATE_COACH ? '<p class="muted">El entrenador aún no te deja cambiar.</p>' : '') : '<p class="muted">' + plx + '</p>') +
      (c.squad || []).map(function (s, i) {
        var so = C().ovrOf(s.st), d = so - mo;
        return '<div class="mate"><div style="min-width:0"><b class="cr-mn">' + esc(s.name) + '</b>' + mateLine(s, co, true) +
          '<p class="muted" style="margin:2px 0 0">' + sp([(d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d) + ' respecto a ' + esc(m.name.split(' ')[0]), esc(chemTxt(c, s.chem))], 'c') + '</p></div><button data-act="mate" data-i="' + i + '"' + (c.coach < C().MATE_COACH ? ' disabled' : '') + '>Elegir</button></div>';
      }).join('') + '<p class="note" role="status" aria-live="polite">' + esc(note) + '</p></div>';
    note = '';
    return h;
  }
  /** Club › Contrato: rol, años y sueldo; pedir el traspaso. */
  function renderContract(c) {
    var ct = c.contract || {};
    var rl = C().roleIdx ? C().roleIdx(c) : 1, brk = c.broken === c.season, lo = ct.loan === 1;   // (lo: cedido —career-loan.js—; vuelves a tu club al acabar)
    var h;
    if (PH()) {   // móvil (movil-aire §5.3): sin sello, cifras en una caja clave/valor, el rol en una línea y lo demás tras «?»
      var yl = ct.left | 0, st6 = isHall(c) ? ((c.stats.starts | 0) + (c.stats.subIn | 0) + (c.stats.bench | 0) ? ' Esta temporada: ' + (c.stats.starts | 0) + ' de inicio, ' + (c.stats.subIn | 0) + ' desde el banquillo, ' + (c.stats.bench | 0) + ' sin jugar.' : '')
        : ((c.stats.bench | 0) ? ' Esta temporada, ' + plural(c.stats.bench | 0, 'jornada', 'jornadas') + ' en el banquillo.' : '');
      var hint = C().ROLE_HINT ? C().ROLE_HINT[rl] : '';
      h = '<div class="card cr-ctp"><div class="ph-kv">' + kv('Rol', esc(ct.role || '—')) + kv(yl === 1 ? 'Queda' : 'Quedan', yl === 1 ? 'Esta temp.' : yl + ' temp.') + kv('Sueldo', ct.salary ? eur(ct.salary) + '/mes' : '—') +
        kv('Ahorros', '<i class="sp-salpi" aria-hidden="true"></i>' + eur(c.money || 0)) + (lo ? kv('Cesión', 'Hasta el final') : kv('Firmado', 'T' + (ct.since || 1) + ', ' + (ct.years | 0) + ' temp.')) + '</div>' +
        '<div class="cr-ctl"><p class="muted cr-ctr">' + (hint ? '<b>' + esc(ct.role || '') + ':</b> ' + esc((C().ROLE_SHORT && C().ROLE_SHORT[rl]) || hint) : 'Sueldo, ahorros y renovación') + '</p>' +
        qBtn('Contrato', (ct.role || '') + ': ' + hint + st6 + ' Cobras el sueldo cada jornada (la mitad del mensual) y lo ahorras: sirve para el fisio (Jugador › Estado).' +
          (lo ? '' : ' Al acabar la última temporada del contrato, el club te propone renovar (el rol depende de la confianza del entrenador) y eliges la duración.')) + '</div>' +
        (brk ? '<p class="bench" style="margin:6px 0"><b>Promesa incumplida.</b> Te fichó como titular y te ha sentado: hasta final de temporada puedes irte sin pegas y los clubes se interesan más por ti.</p>' : '') + '</div>';
    } else h = '<div class="card"><h3>Contrato</h3><div class="fact">' + fact('Rol', esc(ct.role || '—')) + fact((ct.left | 0) === 1 ? 'Queda' : 'Quedan', plural(ct.left | 0, 'temporada', 'temporadas') + ((ct.left | 0) === 1 ? ' (esta)' : ', con esta')) +
      fact('Sueldo', ct.salary ? money(ct.salary) : '—') + fact('Ahorros', '<i class="sp-salpi" aria-hidden="true"></i>' + eur(c.money || 0)) + (lo ? fact('Cesión', 'Hasta final de temporada') : fact('Firmado', 'T' + (ct.since || 1) + ' por ' + plural(ct.years | 0, 'temporada', 'temporadas'))) + '</div>' +
      (C().ROLE_HINT ? '<p><b>' + esc(ct.role || '') + ':</b> ' + esc(C().ROLE_HINT[rl]) + (isHall(c)
        // pista (titularidad): de inicio, desde el banquillo y sin jugar
        ? ((c.stats.starts | 0) + (c.stats.subIn | 0) + (c.stats.bench | 0) ? ' Esta temporada: ' + (c.stats.starts | 0) + ' de inicio, ' + (c.stats.subIn | 0) + ' desde el banquillo, ' + (c.stats.bench | 0) + ' sin jugar.' : '')
        : ((c.stats.bench | 0) ? ' Esta temporada, ' + plural(c.stats.bench | 0, 'jornada', 'jornadas') + ' en el banquillo.' : '')) + '</p>' : '') +
      (brk ? '<p class="bench" style="margin:6px 0"><b>Promesa incumplida.</b> Te fichó como titular y te ha sentado: hasta final de temporada puedes irte sin pegas y los clubes se interesan más por ti.</p>' : '') +
      '<p class="muted">Cobras el sueldo cada jornada (la mitad del mensual) y lo ahorras: sirve para el fisio (Jugador › Estado).' + (lo ? '' : ' Al acabar la última temporada del contrato, el club te propone renovar (el rol depende de la confianza del entrenador) y eliges la duración.') + '</p></div>';
    var xtr = xReplace('transfer', c);   // (una extensión —cesiones— puede llevar la tarjeta del traspaso)
    if (xtr && /class="card x-top/.test(xtr)) return xtr + h;   // (con «x-top», antes del Contrato: «Cedido» a la vista en el móvil)
    var xa = PH() && xtr ? xtr.indexOf('<div class="card new x-go') : -1;   // (móvil: la respuesta del club —renovar, no— arriba del todo)
    if (xa >= 0) return xtr.slice(xa) + h + xtr.slice(0, xa);
    h += xtr || '<div class="card"><h3>' + sp(['Traspaso', c.listed ? 'Transferible' : 'No transferible'], 'd') + '</h3>' +
      (c.listed ? '<p>Estás en la lista de transferibles: llegan más ofertas (a mitad de temporada basta con una nota media de ' + (C().midNota ? num1(C().midNota(c)) : '6,5') + ').</p><div class="acts"><button data-act="transfer" data-on="0">Retirar la petición</button></div>'
        : '<p class="muted">Si te declaras transferible, los clubes se interesan más por ti, pero el entrenador pierde confianza (−8).</p><div class="acts"><button class="warn" data-act="transfer" data-on="1">Pedir el traspaso</button></div>') + '</div>';
    return h;
  }
  /** Mensajes: entrenador, agente, ofertas, objetivos. Lo nuevo resaltado (se marca como leído al verlo). */
  var MSG_K = { coach: 'Entrenador', agent: 'Agente', offer: 'Ofertas', obj: 'Objetivo', club: 'Club', train: 'Preparador físico', fans: 'Fama', mentor: 'Mentor', boss: 'Jefe', chem: 'Química',
    natl: 'Selección', med: 'Médico', loan: 'Cesión', allstar: 'Estrellas', race: 'Premios' };   // (las extensiones pueden añadir más con msgK)
  function msgK(k) {
    if (MSG_K[k]) return MSG_K[k];
    var v = ''; XUI().some(function (x) { v = x.msgK && typeof x.msgK[k] === 'string' ? x.msgK[k] : ''; return !!v; });
    return v || 'Club';
  }
  function msgHTML(m, fresh) {
    return '<div class="msg' + (m.r && !(fresh && fresh[m.id]) ? '' : ' unread') + '"><small>' + sp([esc(msgK(m.k)), 'T' + m.s + (m.ph === 'pick' ? '' : ' J' + Math.min(m.w, C().WEEKS))], 'v') + '</small><b>' + esc(m.t) + '</b><p>' + esc(m.x) + '</p>' + (m.e ? '<p class="muted">' + esc(m.e) + '</p>' : '') + '</div>';
  }
  function renderInbox(c, fresh) {
    var l = (c.inbox || []).slice().reverse();
    return '<div class="card"><h3>Mensajes <span class="muted">(' + l.length + ')</span></h3>' + (l.length ? l.map(function (m) { return msgHTML(m, fresh); }).join('') : '<p class="muted">Sin mensajes.</p>') + '</div>';
  }
  /** Rótulo de un trofeo en Palmarés: el de una extensión (trophyLabel) o el de siempre (selección: «Selección», «Medalla», «Premio»). */
  function trophyTag(c, t) {
    var xl = ''; XUI().some(function (x) { xl = String(xTry(x, 'trophyLabel', [t], '') || ''); return !!xl; });
    if (xl) return xl;
    return t.kind === 'liga' ? 'Campeón' : t.kind === 'copa' ? (isHall(c) ? 'Copa' : 'Open') : t.kind === 'intl' ? 'Internacional' : t.kind === 'premio' ? 'Premio' :
      t.kind === 'sel' ? 'Selección' : t.kind === 'selm' ? 'Medalla' : t.kind === 'selp' ? 'Premio' : 'Ascenso';
  }
  function renderHonors(c) {
    var T = c.career, s = sub.honors, h = '', du = diffUsed(c);
    if (s === 'titles') {
      // B2c: vitrina con huecos (career-world-ui.js; su propia tarjeta) y debajo la lista de siempre como «Títulos por temporada»
      var tcH = ''; try { tcH = WUI() && WUI().trophyCaseHTML ? WUI().trophyCaseHTML(c, HLP) : ''; } catch (e) { tcH = ''; }
      h = tcH + '<div class="card"><h3>' + (tcH ? 'Títulos por temporada' : 'Palmarés') + '</h3>';
      h += c.trophies.length ? c.trophies.map(function (t) { return '<p><span class="tag ' + (t.kind === 'ascenso' ? 'g' : 'y') + '">' + esc(trophyTag(c, t)) + '</span> ' + sp([esc(t.name), 'T' + t.season, esc(t.club), du ? esc(dName(dkey(c, t.d || 'normal'))) : ''], 'v') + '</p>'; }).join('') : '<p class="muted">' + (tcH ? 'Aún sin títulos: los huecos de arriba esperan.' : 'Aún sin títulos.') + '</p>';
      h += '<h3 style="margin-top:10px">Totales de la carrera</h3><p class="cr-tot">' + sp([plural(T.played, 'partido', 'partidos') + ' (' + plural(T.won, 'ganado', 'ganados') + ', ' + plural(T.sim, 'simulado', 'simulados') + ((T.bench | 0) ? ', ' + (T.bench | 0) + ' en el banquillo' : '') + ')', isHall(c) && (T.rr | 0) > 0 ? Math.round(100 * (T.mr | 0) / T.rr) + ' % de puntos jugados' : '', isHall(c) && ((T.starts | 0) + (T.subIn | 0)) ? (T.starts | 0) + ' de inicio y ' + (T.subIn | 0) + ' desde el banquillo' : '', plural(T.pts, 'punto', 'puntos'), T.kills + ' remates ganadores', plural(T.aces, 'ace', 'aces'), T.blocks + ' bloqueos', plural(T.assists, 'asistencia', 'asistencias')], 'v') + '</p></div>';
      h += xSlot('honors', c);   // extensiones (Estrellas, selección…): también en el móvil (Vida › Vitrina)
      return h;
    }
    if (s === 'seasons') {
      return '<div class="card"><h3>Temporadas</h3>' + (c.history.length ? '<table><thead><tr><th class="l">T</th><th class="l">Club</th><th>Pos.</th><th class="hide-s">' + (isHall(c) ? 'Copa' : 'Open') + '</th><th>Nota</th>' + (du ? '<th>Dif.</th>' : '') + '<th>Media</th></tr></thead><tbody>' + c.history.map(function (r) {
        return '<tr><td class="l">' + r.season + '</td><td class="club">' + esc(r.clubName) + (r.loan ? ' <span class="muted">(cedido)</span>' : '') + ' <span class="muted">(' + esc(isHall(c) ? (r.lgShort || '') + (r.country ? ', ' + r.country : '') : C().league(r.lvl).short) + ')</span></td><td>' + ordn(r.pos) + (r.move > 0 ? ' ↑' : r.move < 0 ? ' ↓' : '') + '</td><td class="hide-s">' + esc(r.cup) + '</td><td>' + dec(r.nota) + '</td>' + (du ? '<td>' + esc(dName(dkey(c, r.d || 'normal'))) + (r.dm ? '*' : '') + '</td>' : '') + '<td>' + r.ovr + '</td></tr>';
      }).join('') + '</tbody></table>' + (du && c.history.some(function (r) { return r.dm; }) ? '<p class="muted">* Dificultad mixta: cuenta la más fácil.</p>' : '') : '<p class="muted">Tu primera temporada está en marcha.</p>') + '</div>';
    }
    // dificultad (se cambia entre partidos; career.js setDifficulty)
    if (PH() && CD() && C().setDifficulty) {   // móvil (movil-aire §5.4): una sola tarjeta con filas de 52 (Dificultad, Cuánta vida, Lesiones…)
      var dk0 = dkey(c), D0 = CD()[dk0], rowsX = '', restX = '';
      XUI().forEach(function (x) { var o = String(xTry(x, 'opts', [c, HLP], '') || ''); if (o.indexOf('<div class="cr-orow') === 0) rowsX += o; else restX += o; });
      h += '<div class="card cr-opts"><div class="cr-orow"><span class="cr-ol">Dificultad</span><div class="seg" role="group" aria-label="Dificultad">' + DKEYS().map(function (k) {
        return '<button data-act="cdiff-set" data-d="' + k + '" aria-pressed="' + (k === dk0) + '">' + esc(dName(k)) + '</button>';
      }).join('') + '</div>' + qBtn('Dificultad', D0.name + ': ' + D0.hint + '. Se aplica desde el próximo partido. Si aún no has jugado esta temporada, también ajusta el objetivo del club y tu confianza; si ya has jugado, el objetivo cambia la temporada que viene. Cada título guarda la dificultad más fácil de su temporada (partidos, banquillos y objetivo).') +
        '<p class="cr-oh"><b>' + esc(D0.name) + ':</b> ' + esc(D0.hint) + '</p></div>' + '<p class="note" role="status" aria-live="polite">' + esc(dnote) + '</p>' +
        (SUI() ? SUI().optsHTML(c, HLP) : '') + rowsX + '</div>' + restX;
      dnote = '';
    } else {
    if (CD() && C().setDifficulty) {   // (las dos Carreras: la fachada lleva a la activa)
      var dk = dkey(c), DD = CD()[dk];
      h += '<div class="card"><h3>Dificultad</h3><div class="seg" role="group" aria-label="Dificultad">' + DKEYS().map(function (k) {
        return '<button data-act="cdiff-set" data-d="' + k + '" aria-pressed="' + (k === dk) + '">' + esc(dName(k)) + '</button>';
      }).join('') + '</div><p class="muted"><b>' + esc(DD.name) + ':</b> ' + esc(DD.hint) + '.</p>' +
        '<p class="muted">Se aplica desde el próximo partido. Si aún no has jugado esta temporada, también ajusta el objetivo del club y tu confianza; si ya has jugado, el objetivo cambia la temporada que viene. Cada título guarda la dificultad más fácil de su temporada (partidos, banquillos y objetivo).</p>' +
        '<p class="note" role="status" aria-live="polite">' + esc(dnote) + '</p></div>';
      dnote = '';
    }
    if (SUI()) h += SUI().optsHTML(c, HLP);   // career-story: «Cuánta vida» (Poca / Normal / Mucha)
    h += xSlot('opts', c);   // extensiones (tu puesto y el plan de desarrollo…)
    }
    // abandonar (doble confirmación, sin confirm())
    h += optsModeHTML(c);
    h += '<div class="card"><h3>Opciones</h3>';
    if (WUI() && WUI().optsHTML) h += WUI().optsHTML(c, HLP);   // escenas del mentor: Sí | No
    if (!confirmStep) h += '<button class="warn" data-act="quit1">Borrar carrera</button>';
    else h += '<div class="confirm"><p><b>¿Seguro?</b> Se borra la carrera ' + (isHall(c) ? 'de pista' : 'de playa') + ' entera: jugador, insignias, temporadas y palmarés. No se puede deshacer.</p><div class="acts">' +
      '<button class="warn" data-act="quit2">' + (confirmStep === 2 ? (device() === 'touch' ? 'Toca otra vez para borrar' : 'Pulsa otra vez para borrar') : 'Sí, borrar') + '</button><button data-act="quit0">Cancelar</button></div></div>';
    return h + '</div>';
  }
  function device() { return (VB.ctx && VB.ctx.inputDevice) || 'keyboard'; }

  // ================================================================ Carrera de pista (6v6, lote C)
  function posName(k) { var P6 = C().POS6 || {}; return P6[k] ? P6[k].name : k; }
  /** Selector «Playa (2v2)» / «Pista (6v6)» de la pantalla de crear. */
  function modeSeg() {
    var hav = C().hall && C().hall.available(), m = form.mode === 'hall' ? 'hall' : 'beach';
    return '<div class="card"><label>Carrera</label><div class="seg" role="group" aria-label="Tipo de Carrera">' +
      '<button data-act="mode" data-m="beach" aria-pressed="' + (m === 'beach') + '">Playa (2v2)' + (C().has('beach') ? ' <small style="font:600 12px var(--ui);text-transform:none;letter-spacing:0">(guardada)</small>' : '') + '</button>' +
      '<button data-act="mode" data-m="hall" aria-pressed="' + (m === 'hall') + '"' + (hav ? '' : ' disabled') + '>Pista (6v6)' + (C().has('hall') ? ' <small style="font:600 12px var(--ui);text-transform:none;letter-spacing:0">(guardada)</small>' : '') + '</button></div></div>';
  }
  /** Móvil (movil-aire §5.5): Playa / Pista como píldora de 2 en la cabecera de crear (fuera la tarjeta «Carrera»). */
  function phModeSeg() {
    var hav = C().hall && C().hall.available(), m = form.mode === 'hall' ? 'hall' : 'beach';
    var sv = function (k) { return C().has(k) ? '<i class="cm-sv" aria-label="(guardada)" title="Guardada"></i>' : ''; };
    return '<div class="seg cr-cmode" role="group" aria-label="Tipo de Carrera">' +
      '<button data-act="mode" data-m="beach" aria-pressed="' + (m === 'beach') + '">Playa 2v2' + sv('beach') + '</button>' +
      '<button data-act="mode" data-m="hall" aria-pressed="' + (m === 'hall') + '"' + (hav ? '' : ' disabled') + '>Pista 6v6' + sv('hall') + '</button></div>';
  }
  /** Móvil: el país como una fila «País: España ▸» que abre una hoja con los continentes en pestañas (phCountrySheet). */
  function phCountryRow(cos) {
    var co = cos.filter(function (x) { return x.code === form.country; })[0] || {};
    return '<button class="cf-cc" data-act="cc-sheet" aria-haspopup="dialog" aria-label="' + esc('País: ' + (co.country || '') + '. Cambiar') + '"><span>' + esc(co.country || '—') + '</span><i aria-hidden="true">▸</i></button>';
  }
  function phCountrySheet() {
    var SP = VB.Splat, H6 = C().hall; if (!SP || !SP.sheet || !H6) return false;
    var s = sortCountries(H6.countries()), regs = [];
    s.forEach(function (x) { if (regs.indexOf(x.region) < 0) regs.push(x.region); });
    var cur = (s.filter(function (x) { return x.code === form.country; })[0] || s[0] || {}).region;
    var nd = document.createElement('div'); nd.className = 'cc-sh';
    nd.innerHTML = (regs.length > 1 ? '<div class="seg cc-regs" role="group" aria-label="Continente">' + regs.map(function (r) { return '<button type="button" data-r="' + esc(r) + '" aria-pressed="' + (r === cur) + '">' + esc(r || '—') + '</button>'; }).join('') + '</div>' : '') +
      regs.map(function (r) {
        return '<div class="cc-chips" data-r="' + esc(r) + '" role="group" aria-label="' + esc('País' + (r ? ', ' + r : '')) + '"' + (r === cur || regs.length < 2 ? '' : ' hidden') + '>' + s.filter(function (x) { return x.region === r; }).map(function (x) {
          return '<button type="button" data-cc="' + esc(x.code) + '" aria-pressed="' + (x.code === form.country) + '">' + esc(x.country) + '</button>';
        }).join('') + '</div>';
      }).join('');
    var api = SP.sheet({ title: 'País', node: nd, cls: 'cc-sheet' });
    nd.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button') : null; if (!b) return;
      if (b.hasAttribute('data-r')) {
        var r = b.getAttribute('data-r');
        Array.prototype.forEach.call(nd.querySelectorAll('.cc-regs>button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        Array.prototype.forEach.call(nd.querySelectorAll('.cc-chips'), function (g) { g.hidden = g.getAttribute('data-r') !== r; });
        snd('select'); return;
      }
      var cc = b.getAttribute('data-cc'); if (!cc) return;
      var inp = root.querySelector('#crName'); if (inp) form.name = inp.value;
      form.country = cc; snd('select'); if (api && api.close) api.close(true); render();
      var rb = root.querySelector('[data-act="cc-sheet"]'); if (rb) focusEl(rb, kbNav);
    });
    return true;
  }
  /** Palmarés › Opciones: pasar a la otra Carrera (las dos se guardan aparte) y, en la pista, tu puesto. */
  function optsModeHTML(c) {
    var hall = isHall(c), other = hall ? 'beach' : 'hall', oName = hall ? 'de playa (2v2)' : 'de pista (6v6)', h = '';
    if (!hall && !(C().hall && C().hall.available())) return '';
    h += '<div class="card"><h3>' + sp(['Carrera', hall ? 'Pista 6 contra 6' : 'Playa 2 contra 2'], 'd') + '</h3><p class="muted">Las Carreras de playa y de pista se guardan aparte: puedes llevar las dos.</p>' +
      '<div class="acts"><button data-act="switch" data-m="' + other + '">' + (PH() ? (C().has(other) ? 'Ir a la Carrera ' : 'Crear Carrera ') + (hall ? 'de playa' : 'de pista') + '<small>' + (hall ? '2 contra 2' : '6 contra 6') + '</small>'   // (móvil, ronda 2: el subtítulo en su línea, sin «(6v6)» que partía)
        : (C().has(other) ? 'Ir a la Carrera ' + oName : 'Crear una Carrera ' + oName)) + '</button></div></div>';
    if (hall && !xHide('setpos')) {   // (una extensión —cambio de puesto— puede llevarse este selector a su tarjeta)
      var ps = C().positions(), cur = c.player.roleKey;
      h += '<div class="card"><h3>' + sp(['Puesto', posName(cur)], 'd') + '</h3>' +
        '<div class="seg" role="group" aria-label="Puesto">' + ps.map(function (k) { return '<button data-act="setpos" data-p="' + k + '" aria-pressed="' + (k === cur) + '">' + esc(posName(k)) + '</button>'; }).join('') + '</div>' +
        '<p class="muted">' + (ps.length > 1 ? 'Cambiar de puesto no cambia tus atributos.' : 'Por ahora en el 6 contra 6 solo se puede llevar al receptor; los demás puestos saldrán aquí en cuanto estén listos.') + '</p></div>';
    }
    return h;
  }
  function kitDots(k) {
    var d = function (v, t) { return '<i class="cr-dot" style="background:' + hex(v) + '" title="' + t + '"></i>'; };
    return '<span class="cr-dots">' + d(k.shirt, 'Camiseta') + d(k.accent, 'Segundo color') + d(k.libero, 'Líbero') + '</span>';
  }
  function renderMatch6(c) {
    // Faro (career-world-ui.js), arriba del todo como en la playa; Titulares tras el resumen o el último partido
    var mc = WUI() && WUI().mentorCard ? WUI().mentorCard(c, HLP) : '', xm = xSlot('match', c), h = takeTrialRes(c) + xSlot('matchTop', c) + mc;   // (prueba superada: su resultado, arriba)
    if (c.phase === 'off') return phOff(h + xm + renderSeasonEnd(c) + (WUI() && WUI().headlines ? WUI().headlines(c, HLP) : ''), mc);
    var n = C().next(c);
    if (!n) h += xm;
    if (n) {
      var lg = c.phase === 'league' && c.week > 0, same = n.rival.lid === n.me.lid, RL = n.rivalLeague || C().league(n.rival.lid), role = C().ctrlRole(c);
      // si su 1ª choca con la tuya, el rival sale con su 2ª (o con la de la CPU): la muestra enseña la que vestirá (Players.rivalKit)
      var mk = n.me.kit, rvk = n.rival.kit, alt = VB.Players && VB.Players.rivalKit ? VB.Players.rivalKit({ kitShirt: mk.shirt, kitShorts: mk.shorts,
        rival: { kitShirt: rvk.shirt, kitAccent: rvk.accent, kitShorts: rvk.shorts, kitPattern: rvk.pattern, kitLibero: rvk.libero } }) : null;
      var rvShow = alt && alt.kind === '2a' ? Object.assign({}, n.rival, { kit: { shirt: alt.shirt, accent: alt.accent, shorts: alt.shorts, pattern: alt.pattern } }) : n.rival;
      // SPLAT: entrada en brochazo (tu escudo y el del rival con la equipación que vestirá), estado y botones, y los detalles en una hoja
      var st6 = statusHTML6(c, n);
      var side = storySide(c);   // career-story: avisos, «Tu semana» y el plan plegado (como en la playa)
      var mIn = side && mc && PH(); if (mIn) h = h.slice(0, h.length - mc.length);   // (móvil con avisos: Faro justo bajo el ticket, dentro de .cr-two; detrás de los avisos y los detalles no se veía)
      if (PH()) h += xm;   // (móvil: el botón va en la barra de abajo; en PC el hueco va tras el ticket, para no tapar «Jugar partido»)
      var k6 = PH() ? phKick(n.label, c.points, [same ? (lg ? ordn(C().posOf(c, n.rival.id)) : '') : esc(RL.short)]) : sp(esc(n.label).split(' · ').concat(['Sets a ' + c.points]), 'v');
      h += (side ? '<div class="cr-two">' : '') + '<div class="cr-next">' + ticketHTML(c, n.me, rvShow, k6, (n.atHome ? 'vs ' : 'en ') + esc(shortClub(n.rival)),
        PH() ? [] : [sp([same ? (lg ? ordn(C().posOf(c, n.rival.id)) : '') : esc(RL.short + ', ' + RL.country), 'Media ' + n.ovrRival, esc(rivLvl(n.diffName)),
          alt && alt.kind === '2a' ? '2ª equipación' : alt && alt.kind === 'cpu' ? 'Equipación neutral' : ''], 'v'),
         sp(['Tú: ' + esc(n.me.short || n.me.name), lg ? ordn(C().posOf(c, n.me.id)) : '', 'Equipo ' + n.ovrMe, n.atHome ? 'En casa' : 'Fuera'], 'v')],
        n.label.split(' · ').join(', ') + ', ' + (n.atHome ? 'contra ' : 'en casa de ') + n.rival.name, SUI() ? SUI().tagFor(c, n) : '', PH() && !n.bench ? studyHTML(c) : '') +
        // («Sales de inicio…» va en la hoja de detalles; el banquillo, en su nota, encima de los botones)
        (/^<p class="cr-st6"/.test(st6.pre) ? '' : st6.pre) + st6.acts + (n.bench || PH() ? '' : studyHTML(c)) +
        (side ? '</div>' + (mIn ? mc : '') + side + '<div class="cr-nd-w">' : '') + '<div class="card cr-nd">' + (/^<p class="cr-st6"/.test(st6.pre) ? st6.pre : '') +
        '<p class="muted">6 contra 6 en el pabellón: al mejor de 3 sets a ' + c.points + (c.points > 15 ? ', el tercero a 15' : '') + '. Tú llevas a ' + esc(c.player.name) + ' (dorsal ' + c.player.num + ', ' + esc(posName(role).toLowerCase()) + ') y al resto del equipo la IA.</p>' +
        (role !== c.player.roleKey ? '<p class="muted">Tu puesto (' + esc(posName(c.player.roleKey).toLowerCase()) + ') aún no se puede llevar en el 6 contra 6: juegas de ' + esc(posName(role).toLowerCase()) + '.</p>' : '') +
        '<p class="muted">' + sp(['Entreno: ' + esc(C().TRAIN[c.train].name), 'Fatiga ' + (c.fatigue | 0) + (C().fatigueMalus(c) ? ' (−' + C().fatigueMalus(c) + ' en tus atributos)' : ''),
          esc(chemTxt(c, c.chem, C().chemBonus(c)))], 'v') + '</p>' +
        (CD() ? '<p class="muted cr-dif">Dificultad: <b>' + esc(dName(dkey(c))) + '</b><button class="lnk" data-tab="honors" data-s="opts" aria-label="Cambiar la dificultad">Cambiar</button></p>' : '') +
        '</div></div>' + (side ? '</div>' : '');
      if (!PH()) h += xm;
    } else h += storySide(c);
    if (mc && PH() && phQueue(h)) h = h.replace(mc, '');   // (Faro espera a que contestes)
    h += storyTrain(c);   // sesiones de entrenamiento antes del partido (y la pelea por el puesto)
    if (LUI()) h += LUI().matchCards(c, HLP);   // reto de la jornada (por puesto) y decisión pendiente, como en la playa
    var lastUn = (c.inbox || []).filter(function (m) { return !m.r; }).slice(-1)[0];
    if (lastUn) h += '<div class="card"><h3>Mensajes <span class="muted">(' + plural(C().unread(c), 'sin leer', 'sin leer') + ')</span></h3>' + msgHTML(lastUn) + '<div class="acts"><button data-tab="inbox">Ver mensajes</button></div></div>';
    if (c.window === 'mid' && c.offers && c.offers.length) h += '<div class="card new"><h3>Ventana de fichajes</h3><p>' + plural(c.offers.length, 'club quiere', 'clubes quieren') + ' ficharte ya' + (c.offers.some(function (o) { return o.foreign; }) ? ', también de fuera' : '') + '. Las ofertas caducan al jugar o simular el siguiente partido.</p><div class="acts"><button data-tab="club" data-s="offers">Ver ofertas</button></div></div>';
    h += storyLast(c);   // último partido y «Titulares» de la liga (solo con noticias sin ver); con career-story, plegables
    if (!c.last) h += '<div class="card"><h3>Objetivo del club</h3><p>' + esc(c.objective.text) + '</p><p class="muted">El entrenador valora tus notas y los resultados. Juega bien y vendrán ojeadores de ligas mejores, también de otros países.</p></div>';
    freshLast = false;
    return h;
  }
  /** «Simular» del partido. Tope (career.js SIM_RUN, 1-dic-2026): con 2 simulados seguidos sale apagado hasta que juegues uno. */
  function simBtn(c) {
    var sm = 'font:600 12px var(--ui);text-transform:none;letter-spacing:0';
    if (C().simLeft && !C().simLeft(c)) return '<button data-act="sim" disabled aria-label="Simular: has simulado ' + (C().SIM_RUN || 2) + ' seguidos, juega este partido">Simular <small style="' + sm + '">(juega este)</small></button>';
    return '<button data-act="sim">Simular <small style="' + sm + '">' + (PH() ? '(½ XP)' : '(mitad de XP)') + '</small></button>';
  }
  /** Titularidad (13-nov-2026): tu estado en el partido de la jornada (de inicio, banquillo o fuera) y sus botones. */
  function formTxt6(f) { return C().formText ? String(C().formText(f | 0)).toLowerCase() : ''; }
  function statusHTML6(c, n) {
    var SIM = simBtn(c);
    var st = n.status || (n.bench ? 'out' : 'start'), rv = n.rivalIn, H6 = C().hall || {};
    if (st === 'out' && n.out) {   // baja de una extensión (lesión…): su texto y quizá un botón suyo
      return { pre: '<div class="bench"><p><b>' + esc(n.out.head || 'Esta jornada no juegas.') + '</b> ' + esc(n.out.why || '') + ' ' + esc(n.out.tail || '') + '</p></div>',
        acts: n.out.id === 'inj' ? watchActs(n.out) : '<div class="acts cr-go"><button class="pri" data-act="bench">Ver la jornada</button>' + (n.out.act ? outBtn(n.out) : '') + '</div>' };
    }
    if (st === 'out') {
      return { pre: '<div class="bench"><p><b>Fuera de la convocatoria.</b> ' + esc(n.why || '') + ' Descansas (fatiga −' + C().BENCH_REST + '), entrenas y cobras.</p></div>',
        acts: '<div class="acts cr-go"><button class="pri" data-act="bench">Ver la jornada</button></div>' };
    }
    if (st === 'sub') {
      var L = H6.lineup ? H6.lineup(c) : null, me = L && H6.meRules ? H6.meRules(c, L) : null, f0 = C().form(c);
      var meF = f0 == null ? 'sin partidos' : 'forma ' + formTxt6(Math.round(Math.max(-3, Math.min(3, (f0 - 6.5) * 2))));
      return { pre: '<div class="bench"><p><b>Empiezas en el banquillo.</b> ' + (rv ? 'Sale de inicio ' + esc(rv.name) + ' (' + esc(posName(rv.pos).toLowerCase()) + ', media ' + rv.ovr + ', forma ' + esc(formTxt6(rv.form)) + '). ' : '') +
        'Tú: media ' + C().playerOvr(c) + ', ' + esc(meF) + '. ' + (me && me.enterLostSet ? 'El entrenador te meterá si el equipo pierde un set o si ' + (rv ? esc(rv.name.split(' ')[0]) : 'el titular') + ' no está fino.' : 'Si el partido lo pide, entrarás.') + '</p></div>',
        acts: '<div class="acts cr-go"><button class="pri" data-act="play">Jugar desde el banquillo</button>' + SIM + '</div>' };
    }
    var back = c.sq6 && c.last && c.last.part && c.last.part.status !== 'start';
    return { pre: '<p class="cr-st6">' + (back ? 'Vuelves al seis inicial.' : 'Sales de inicio.') + (rv ? ' Te aprieta ' + esc(rv.name) + ' (media ' + rv.ovr + ').' : '') + '</p>',
      acts: '<div class="acts cr-go"><button class="pri" data-act="play">Jugar partido</button>' + SIM + '</div>' };
  }
  /** Móvil: un solo selector «‹ España · Hiperliga 2 ›» en lugar de las filas de botones (flechas de 44; tocar el nombre abre una
   *  hoja con todas). opts = [{v, label, group?}] en orden, cur = v elegido, act = data-act de las flechas ('lvl' | 'lg6'). */
  var lgOpts = null;
  function lgPick(opts, cur, act, aria) {
    var i = 0; opts.forEach(function (o, j) { if (String(o.v) === String(cur)) i = j; });
    var n = opts.length, pv = opts[(i - 1 + n) % n], nx = opts[(i + 1) % n];
    lgOpts = { opts: opts, cur: cur, act: act, aria: aria };
    return '<div class="cr-lgp" role="group" aria-label="' + esc(aria) + '"><button class="cr-lgp-a" data-act="' + act + '" data-l="' + esc(pv.v) + '" aria-label="' + esc(aria) + ' anterior: ' + esc(pv.label) + '">‹</button>' +
      '<button class="cr-lgp-v" data-act="lgsheet" aria-label="' + esc(aria) + ': ' + esc(opts[i].label) + '. Elegir otra">' + esc(opts[i].label) + '</button>' +
      '<button class="cr-lgp-a" data-act="' + act + '" data-l="' + esc(nx.v) + '" aria-label="' + esc(aria) + ' siguiente: ' + esc(nx.label) + '">›</button></div>';
  }
  // ------------------------------------------------------------------ «Informe del rival» (career.js studyNext; notes/carrera.md)
  var NNB = '\u202F';   // espacio fino antes de «%»
  /** Textos del informe: { riv, srv, me, chip: [texto, clase], plain } o null sin partido que jugar. */
  function studyTexts(c) {
    var s = null; try { s = VB.Career && VB.Career.studyNext ? VB.Career.studyNext(c) : null; } catch (e) { s = null; }
    if (!s || !s.riv) return null;
    var lane = function (l) { return l === 'line' ? 'por la línea' : 'en diagonal'; };
    var riv = 'Rematan sobre todo ' + lane(s.riv.lane) + ': ' + Math.round(s.riv.pct / 10) + ' de cada 10.';
    var w = s.weak, srv = '';
    if (w && w.name) srv = 'De sus receptores, el que peor recibe es ' + w.name + (w.num ? ' (n.º ' + w.num + ')' : '') + ': saca hacia ahí.';
    else if (w) srv = 'Recibe peor su n.º ' + w.num + ' (recepción ' + w.recv + '; su pareja, ' + w.other + '): saca hacia ahí.';
    var m = s.me || {}, me = '', chip = null, adapt = ' Si les haces daño por el otro lado, cambiarán el plan.';
    if (m.state === 'on') { me = 'El ' + m.pct + NNB + '% de tus remates van ' + lane(m.lane) + ': hoy te la cierran.' + adapt; chip = ['Te tienen estudiado', 'sp-danger']; }
    else if (m.state === 'none') { me = 'Te estudian, pero repartes los remates: no te cierran nada. Si cargas un lado, lo taparán en el partido.'; chip = ['Repartes', 'sp-cream']; }
    else if (m.state === 'few') { me = 'Te estudian, pero aún no tienen vídeo tuyo rematando. Si cargas un lado, lo taparán en el partido.'; chip = ['Sin vídeo', 'sp-cream']; }
    else if (m.why === 'low') { me = 'En esta categoría no estudian a nadie: eso empieza en ' + (m.topName ? (/^Hiperliga/.test(m.topName) ? 'la ' : '') + m.topName : 'las categorías altas') + '.'; chip = ['Sin vigilar', 'sp-cream']; }
    else if (m.why === 'early') { me = (m.hot ? 'Con tus notas ya se fijan en ti, pero' : 'Aún no se fijan en ti. Además,') + ' en esta liga solo estudian a los rivales en el tramo final (desde la jornada ' + m.from + ') y en las finales.'; chip = ['Sin vigilar', 'sp-cream']; }
    else { me = 'Aún no se fijan en ti: con una media de 7 o un partido de más de 9 empezarán a estudiarte.'; chip = ['Sin vigilar', 'sp-cream']; }
    return { riv: riv, srv: srv, me: me, chip: chip, plain: 'Ellos: ' + riv + (srv ? ' Saque: ' + srv : '') + ' Tú: ' + chip[0] + '. ' + me };
  }
  /** Tarjeta (PC) o tira de una línea (móvil, abre la hoja) del informe, dentro de .cr-next tras los botones. '' sin informe. */
  function studyHTML(c) {
    var T = studyTexts(c); if (!T) return '';
    var chip = '<i class="sp-chip ' + T.chip[1] + '">' + esc(T.chip[0]) + '</i>';
    if (PH()) return '<button type="button" class="sp-btn sp-sm sp-ink cr-est-b" data-act="est" data-shape="7" aria-label="' + esc('Informe del rival. ' + T.plain) + '">' +
      '<span class="sp-l"><span class="sp-t">Informe</span>' + chip.replace('>Te tienen estudiado<', '>Te estudian<') + '</span></button>';   // (ronda final: corto, cabe en el botón)
    return '<div class="card cr-est" role="group" aria-label="' + esc('Informe del rival. ' + T.plain) + '"><h3>Informe del rival</h3>' +
      '<p><b>Ellos:</b>' + esc(T.riv) + '</p>' + (T.srv ? '<p><b>Saque:</b>' + esc(T.srv) + '</p>' : '') +
      '<p><b>Tú:</b>' + chip + esc(T.me) + '</p></div>';
  }
  /** Hoja del informe (móvil): Ellos / Saque / Tú. */
  function studySheet(c) {
    var T = studyTexts(c); if (!T || !(VB.Splat && VB.Splat.sheet)) return;
    VB.Splat.sheet({ title: 'Informe del rival', cls: 'cr-ests', html: '<dl class="sp-kv cr-ests-kv"><dt>Ellos</dt><dd>' + esc(T.riv) + '</dd>' +
      (T.srv ? '<dt>Saque</dt><dd>' + esc(T.srv) + '</dd>' : '') + '<dt>Tú</dt><dd><i class="sp-chip ' + T.chip[1] + '">' + esc(T.chip[0]) + '</i> ' + esc(T.me) + '</dd></dl>' });
  }
  /** Hoja con todas las ligas del selector del móvil (agrupadas por país en la pista). */
  function lgSheet() {
    if (!lgOpts || !(VB.Splat && VB.Splat.sheet)) return;
    var L0 = lgOpts, h = '', g = null;
    L0.opts.forEach(function (o) {
      if (o.group !== g) { h += (g !== null ? '</div>' : '') + (o.group ? '<p class="cr-lgs-g">' + esc(o.group) + '</p>' : '') + '<div class="cr-lgs-r">'; g = o.group; }
      h += '<button type="button" class="sp-btn sp-sm ' + (String(o.v) === String(L0.cur) ? 'sp-gold' : 'sp-cream') + '" data-l="' + esc(o.v) + '"><span class="sp-t">' + esc(o.short || o.label) + '</span></button>';
    });
    var sh = VB.Splat.sheet({ title: L0.aria, html: h + '</div>', cls: 'cr-lgs' });
    sh.body.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-l]') : null; if (!b) return;
      var v = b.getAttribute('data-l'); sh.close();
      if (L0.act === 'lvl') tblLvl = +v; else tblLid = v;
      snd('select'); render(); focusSel('.cr-lgp-v');
    });
  }
  /** Selector de liga de la pista (país y división), compartido por Clasificación y Liga › Clubes (tblLid). */
  function lgSw6(c, lid) {
    var k = C().myClub(c), L = C().league(lid);
    // tu país primero y luego por continente y nivel; en el móvil, una sola fila que se desliza (cc-row)
    var ccs = []; sortCountries(C().hall.countries()).concat(c.leagues.map(function (x) { return { code: x.cc }; })).forEach(function (x) { if (ccs.indexOf(x.code) < 0 && (C().league(x.code + '1') || C().league(x.code + '2'))) ccs.push(x.code); });
    ccs = [k.cc].concat(ccs.filter(function (cc) { return cc !== k.cc; }));
    {   // «‹ Hiperliga 2 (España) ›» en todos los tamaños (todas las ligas de cada país, en orden; el nombre abre la hoja con la lista)
      var opts = [];
      ccs.forEach(function (cc) { [C().league(cc + '1'), C().league(cc + '2')].forEach(function (x) { if (x) opts.push({ v: x.id, label: x.name + ' (' + x.country + ')', short: x.name, group: x.country }); }); });
      return lgPick(opts, lid, 'lg6', 'Liga');
    }
    var L2 = C().league(L.cc + '2'), L1 = C().league(L.cc + '1');
    return '<div class="lg-sw cc-row" role="group" aria-label="País">' + ccs.map(function (cc) {
      var first = c.leagues.filter(function (x) { return x.cc === cc; })[0];
      return '<button data-act="lg6" data-l="' + (cc === L.cc ? lid : first.id) + '" aria-pressed="' + (cc === L.cc) + '" title="' + esc(first.country) + '">' + esc(cc) + '</button>';
    }).join('') + '</div>' + (L2 && L1 ? '<div class="lg-sw" role="group" aria-label="División">' + [L1, L2].map(function (x) {
      return '<button data-act="lg6" data-l="' + x.id + '" aria-pressed="' + (x.id === lid) + '">' + esc(x.short) + '</button>';
    }).join('') + '</div>' : '');
  }
  /** Clasificación de cualquier liga: país (abreviatura) y división. */
  function renderTable6(c) {
    var k = C().myClub(c), lid = tblLid && C().league(tblLid) ? tblLid : k.lid, L = C().league(lid), t = C().table(c, lid);
    var L2 = C().league(L.cc + '2'), L1 = C().league(L.cc + '1'), n1 = L1 ? C().leagueClubs(c, L1.id).length : 0, n2 = L2 ? C().leagueClubs(c, L2.id).length : 0, mv = L2 && n1 >= 6 && n2 >= 4 ? 2 : L2 ? 1 : 0;
    var comps = C().intlFor(c, L.cc), W = C().weeksOf(c, lid);
    var h = '<div class="card">' + lgSw6(c, lid) +
      '<h3>' + (c.phase === 'league' ? 'Jornada ' + Math.min(c.week, W) + ' de ' + W : 'Liga regular acabada') + '</h3>' +
      '<table><thead><tr><th class="l">#</th><th class="l">Club</th><th>PJ</th><th>G</th><th>P</th><th class="hide-s">Sets</th><th class="hide-s">Puntos</th><th>Pts</th></tr></thead><tbody>';
    t.forEach(function (r) {
      var cl = C().club(c, r.id), cls = [];
      if (r.id === c.myClub) cls.push('me');
      if (L.lvl === 2 && r.pos <= mv) cls.push('up'); else if (L.lvl === 1 && comps.some(function (cp) { return r.pos > cp.rank * 2 - 2 && r.pos <= cp.rank * 2; })) cls.push('cup');
      if (L.lvl === 1 && mv && r.pos > t.length - mv) cls.push('down');
      h += '<tr class="' + cls.join(' ') + '"><td class="l">' + r.pos + '</td><td class="club">' + crest(cl, 22, c) + (WUI() ? '<button class="cw-tl-b" data-act="cw-club" data-id="' + r.id + '" aria-label="Ficha de ' + esc(cl.name) + '">' + esc(shortClub(cl)) + '</button>' : esc(shortClub(cl))) + '</td><td>' + r.pj + '</td><td>' + r.g + '</td><td>' + r.p + '</td><td class="hide-s">' + r.sf + '-' + r.sc + '</td><td class="hide-s">' + r.pf + '-' + r.pc + '</td><td class="pts">' + r.pts + '</td></tr>';
    });
    var tags = [];
    if (L.lvl === 2 && mv) tags.push('<span class="tag g">' + (mv === 2 ? '1-2 ascienden' : '1º asciende') + '</span>');
    if (L.lvl === 1) comps.forEach(function (cp) { tags.push('<span class="tag y">' + (cp.rank * 2 - 1) + '-' + cp.rank * 2 + ': ' + esc(cp.name) + '</span>'); });
    if (L.lvl === 1 && mv) tags.push('<span class="tag r">' + (mv === 2 ? 'Los 2 últimos descienden' : 'El último desciende') + '</span>');
    h += '</tbody></table><p class="muted" style="margin-top:8px">' + tags.join('') + ' ' + PTS_LINE() +
      (W === (t.length - 1 + t.length % 2) ? ' Liga a una vuelta.' : ' Liga a doble vuelta.') + '</p></div>';
    return h;
  }
  function renderCal6(c) {
    var k = C().myClub(c), L = C().league(k.lid), s = C().sched(c, k.lid), res = c.myRes && c.myRes.lid === k.lid ? c.myRes.w : [], up = 0;
    var h = '<div class="card"><h3>' + sp(['Calendario', esc(L.name)], 'd') + '</h3><div class="cal">';
    s.forEach(function (wk, w) {
      var m = null, i; for (i = 0; i < wk.length; i++) if (wk[i][0] === k.id || wk[i][1] === k.id) { m = wk[i]; break; }
      var nx = c.phase === 'league' && w === c.week;
      if (!m) { h += '<div class="cal-r"><b>J' + (w + 1) + '</b><span class="muted">Descansas</span><span></span></div>'; return; }
      var home = m[0] === k.id, rv = C().club(c, home ? m[1] : m[0]), r = res[w] && res[w][i], out = '';
      if (r) { var mine = r.a === k.id ? r.s : [r.s[1], r.s[0]], win = mine[0] > mine[1]; out = '<span class="res ' + (win ? 'w' : 'l') + '">' + (win ? 'G ' : 'P ') + mine[0] + '-' + mine[1] + '</span>'; }
      else out = calTag(c, c.phase === 'league' && w >= c.week && up++ < 3 ? { rival: rv, me: k, atHome: home, kind: 'league', week: w, lid: k.lid } : null, '<span class="muted">' + (nx ? 'Próximo' : w < c.week || c.phase !== 'league' ? '—' : PH() ? '' : 'Pendiente') + '</span>');
      h += '<div class="cal-r' + (nx ? ' next' : '') + '"><b>J' + (w + 1) + '</b><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + crest(rv, 22, c) + (home ? 'vs ' : 'en ') + esc(shortClub(rv)) + '</span>' + out + '</div>';
    });
    return h + '</div><p class="muted" style="margin-top:8px">Al acabar la liga: copas (Liga › Copas).</p></div>';
  }
  /** Copas de la temporada: la nacional y las internacionales de tu región (eliminatorias a un partido). */
  function renderCups6(c) {
    var k = C().myClub(c), L = C().league(k.lid), comps = C().intlFor(c, k.cc), cn = c.cups && c.cups[k.cc];
    if ((!c.kos || !c.kos.length) && PH()) {   // móvil (movil-aire §5.4): sin sello; una fila de 48 por copa (trofeo · nombre y quién entra · tu estado)
      var pos = c.phase === 'league' && c.week === 0 ? 0 : C().posOf(c, k.id), two = !!C().league(k.cc + '2');
      var cupIn = L.lvl === 1 ? pos > 0 && pos <= (two ? 6 : 8) : pos > 0 && pos <= 2;
      var rowC = function (name, need, st, ok) {
        return '<div class="cr-cup"><span class="cr-cupi" aria-hidden="true">' + TAB_IC.league + '</span><span class="cr-cupm"><b>' + esc(name) + '</b><small>' + esc(need) + '</small></span>' +
          '<span class="cr-cups' + (ok ? ' ok' : '') + '">' + esc(st) + '</span></div>';
      };
      var stOf = function (ok) { return pos ? (ok ? 'Dentro, ' : 'Fuera, ') + ordn(pos) : 'Por jugar'; };
      return '<div class="card cr-cupsph"><p class="cr-cupt">Al acabar la liga, a un partido:</p>' +
        rowC(cn ? cn.name : 'Copa Nacional', two ? '6 primeros de la 1ª y 2 de la 2ª' : '8 primeros de la 1ª', stOf(cupIn), pos && cupIn) +
        comps.map(function (cp) { var ok = L.lvl === 1 && pos >= cp.rank * 2 - 1 && pos <= cp.rank * 2; return rowC(cp.name, ordn(cp.rank * 2 - 1) + ' y ' + ordn(cp.rank * 2) + ' de cada 1ª (' + L.region + ')', L.lvl === 1 ? stOf(ok) : 'Solo 1ª', ok); }).join('') + '</div>';
    }
    if (!c.kos || !c.kos.length) {
      return '<div class="card"><h3>Copas</h3><p>Se juegan al acabar la liga regular, a un partido:</p><p class="muted">' +
        sp(['<b>' + esc(cn ? cn.name : 'Copa Nacional') + '</b>: ' + (C().league(k.cc + '2') ? 'los 6 primeros de la 1ª y los 2 primeros de la 2ª' : 'los 8 primeros de la 1ª')].concat(comps.map(function (cp) {
          return '<b>' + esc(cp.name) + '</b>: ' + ordn(cp.rank * 2 - 1) + ' y ' + ordn(cp.rank * 2) + ' de cada 1ª ' + (cp.zone ? 'de tu zona' : 'de la región') + ' (' + esc(L.region) + ')';
        })), 'v') + '</p></div>';
    }
    var nm = function (id) { var x = C().club(c, id); return x ? (id === k.id ? '<b>' + esc(x.short) + '</b>' : esc(x.short)) : '?'; };
    return c.kos.map(function (ko, j) {
      var mine = ko.ids.indexOf(k.id) >= 0;
      return '<div class="card"><h3>' + sp([esc(ko.name), ko.kind === 'cup' ? esc(L.country) : esc(L.region), mine ? 'Juegas' : ''], 'd') + '</h3>' +
        ko.rounds.map(function (rd, ri) {
          return '<p><span class="muted">' + C().roundName(rd.length) + ':</span> ' + sp(rd.map(function (m, mi) { var r = ko.res[ri] && ko.res[ri][mi]; return nm(m[0]) + (r ? ' ' + r.s[0] + '-' + r.s[1] + ' ' : ' — ') + nm(m[1]); }), 'v') + '</p>';
        }).join('') + (ko.champion >= 0 ? '<p><span class="tag y">Campeón</span> ' + esc(C().club(c, ko.champion).name) + '</p>' : j > c.koI ? '<p class="muted">Pendiente</p>' : '') + '</div>';
    }).join('');
  }
  function renderClubInfo6(c) {
    var k = C().myClub(c), f = C().clubInfo(c, k), coach = c.coach, cc = coach < 30 ? '#d8364a' : coach < 50 ? '#e07b2b' : coach < 70 ? '#d9a520' : '#2fbf71', ref = C().REF[C().ref(f.strength)];
    if (PH()) {   // móvil: como en la playa (Objetivo y Tu puesto primero)
      var st0 = C().STYLE_TRAIN && C().STYLE_TRAIN[f.style];
      return '<div class="card cr-cinfo">' + phClubHead(c, k, [stars(f.stars), esc(f.league)],
        qBtn('Tu club', k.name + '. ' + f.league + ' (nivel ' + f.strength + '), ' + f.country + '. Estilo ' + f.style + (st0 ? ': entrenos +' + C().STYLE_PROG + ' por semana en ' + GROUP_OF[st0].toLowerCase() : '') + '. Colores: camiseta, 2º color y líbero. Arbitraje: ' + ref.name + '.')) +
        '<div class="ph-kv">' + kv('Objetivo', esc(c.objective.text), 1) + kv('Tu puesto', esc(posName(c.player.roleKey))) + kv('Posición', c.phase === 'league' && c.week === 0 ? '—' : ordn(C().posOf(c, k.id))) +
        kv('Media', k.ovr) + kv('Estilo', esc(f.style)) + kv('Ciudad', esc(k.city || '—')) + kv('Colores', kitDots(k.kit)) + kv('Arbitraje', esc(ref.name), 1) + '</div>' + coachKv(c) + '</div>';
    }
    return '<div class="card"><div class="row">' + crest(k, 72, c) + '<div class="grow" style="min-width:0"><p class="bigname">' + esc(k.name) + '</p>' +
      '<p class="muted" style="margin:2px 0 0">' + sp([stars(f.stars), esc(f.league), esc(f.country)], 'v') + '</p></div></div>' +
      '<div class="fact">' + fact('Media del club', k.ovr) + fact('Posición', c.phase === 'league' && c.week === 0 ? '—' : ordn(C().posOf(c, k.id))) + fact('Ciudad', esc(k.city || '—')) +
      fact('Liga', esc(f.league) + ' <span class="muted">(nivel ' + f.strength + ')</span>') + fact('Estilo', esc(f.style) + styleTrain(f.style)) + fact('Colores', kitDots(k.kit) + ' <span class="muted">camiseta, 2º color y líbero</span>') +
      fact('Tu puesto', esc(posName(c.player.roleKey))) + fact('Objetivo', esc(c.objective.text)) + fact('Arbitraje', esc(ref.name)) + '</div>' +
      '<h3 style="margin-top:10px">' + sp(['Entrenador', esc(C().coachText(coach))], 'd') + '</h3>' + meter(coach, 'Confianza del entrenador', cc) +
      '<p class="muted">' + sp(['Nota media de la temporada: ' + dec(C().avgNota(c)), 'Forma (3 últimos): ' + dec(C().form(c))], 'v') + '</p></div>';
  }
  /** Club › Equipo: la plantilla (jugadores inventados) y la química del equipo. */
  function renderTeam6(c) {
    var k = C().myClub(c), ro = C().roster(c, k), ch = c.chem | 0, cb = C().chemBonus(c), H6 = C().hall || {};
    // titularidad: la plantilla por puestos con el estado de la jornada (Titular / Suplente / Fuera) y tu sitio en tu puesto
    var dn = H6.depthNow ? H6.depthNow(c) : null, PL = { S: 'colocadores', OPP: 'opuestos', OH: 'receptores', MB: 'centrales', L: 'líberos' }, myPos = C().ctrlRole(c);
    var STL = { start: ['Titular', 'g'], sub: ['Suplente', ''], out: ['Fuera', 'r'] };
    var head = dn && dn.k ? '<p>' + 'Tu puesto: <b>' + ordn(dn.k) + ' de ' + dn.n + '</b> ' + esc(PL[myPos] || '') + '.' +
      (dn.stat !== 'start' && dn.ahead.length ? ' Para salir de inicio tienes que superar a ' + esc(dn.ahead[dn.ahead.length - 1]) + '.' : '') + '</p>' : '';
    var h = '<div class="card"><h3>' + sp(['Equipo', esc(k.short)], 'd') + '</h3>' + head, last = '';
    if (PH()) {   // móvil (movil-aire §5.3): filas de 44 en una línea, puestos como cabecera pegada arriba, tu fila resaltada; la leyenda tras «?»
      var FD = function (f) { f = f | 0; return f >= 2 ? 'g' : f <= -2 ? 'r' : f ? (f > 0 ? 'g1' : 'r1') : ''; };
      var lx = 'El entrenador elige el seis de cada jornada por media, forma, confianza, fatiga y la impresión de tus entrenos (esta temporada tu media vale ' + (H6.meEdge ? H6.meEdge(c) : H6.ME_EDGE || 12) + ' más en su elección; la ventaja baja ' + (H6.ME_EDGE_STEP || 2) + ' cada temporada hasta ' + (H6.ME_EDGE_MIN || 4) + '). T = titular, S = suplente, F = fuera. El punto es la forma.' +
        (dn && dn.k && dn.stat !== 'start' && dn.ahead.length ? ' Para salir de inicio tienes que superar a ' + dn.ahead[dn.ahead.length - 1] + '.' : '');
      h = '<div class="card cr-team6"><p class="cr-tpos">' + (dn && dn.k ? '<span>Tu puesto: <b>' + ordn(dn.k) + ' de ' + dn.n + '</b> ' + esc(PL[myPos] || '') + '</span>' : '<span>' + esc(k.short) + '</span>') + qBtn('Equipo', lx) + '</p><div class="cr-t6l">';
      ro.forEach(function (p) {
        if (p.pos !== last) { last = p.pos; h += '<p class="cr-t6h">' + esc(posName(p.pos)) + '</p>'; }
        var tg = STL[p.stat] || STL.sub;
        h += '<div class="cr-t6r' + (p.me ? ' me' : '') + '"><b class="cr-t6n">' + esc(p.name) + (p.me ? ' <i>(tú)</i>' : '') + '</b><span class="cr-t6d">n.º ' + p.num + '</span><span class="cr-t6o">' + p.ovr + '</span>' +
          '<i class="cr-t6f ' + FD(p.form) + '" role="img" aria-label="Forma: ' + esc(formTxt6(p.form)) + '"></i><span class="tag ' + tg[1] + '" aria-label="' + tg[0] + '">' + tg[0].charAt(0) + '</span></div>';
      });
      h += '</div>';
    } else ro.forEach(function (p) {
      if (p.pos !== last) { last = p.pos; h += '<p class="muted" style="margin:10px 0 2px;font-weight:700">' + esc(posName(p.pos)) + '</p>'; }
      var tg = STL[p.stat] || STL.sub;
      h += '<div class="mate"' + (p.me ? ' style="background:rgba(255,128,64,.18);border-radius:10px;padding-left:8px"' : '') + '><div style="min-width:0"><b class="cr-mn">' + sp([esc(p.name), 'n.º ' + p.num], 's') + '</b>' +
        '<p class="muted" style="margin:2px 0 0">' + sp(['Media ' + p.ovr, 'Forma: ' + esc(formTxt6(p.form)), p.me ? 'Tú' : ''], 'c') + ' <span class="tag ' + tg[1] + '">' + tg[0] + '</span></p></div></div>';
    });
    if (!PH()) h += '<p class="muted" style="margin-top:8px">El entrenador elige el seis de cada jornada por media, forma, confianza, fatiga y la impresión de tus entrenos (lo que haces en pista cuenta: esta temporada tu media vale ' + (H6.meEdge ? H6.meEdge(c) : H6.ME_EDGE || 12) + ' más en su elección; la ventaja baja ' + (H6.ME_EDGE_STEP || 2) + ' cada temporada hasta ' + (H6.ME_EDGE_MIN || 4) + ').</p>';
    var ci = null; try { ci = LIFE() ? LIFE().chemInfo(c) : null; } catch (e) { ci = null; }
    return h + '</div><div class="card"><h3>' + sp(['Química', ci ? esc(ci.name) : ch + ' de 100'], 'd') + '</h3>' + meter(ch, 'Química del equipo', '#4be0a0', ci ? CHEM_MK : null) + chemNext(ci) +
      '<p class="muted">Sube cada partido (+5 jugado, +3 simulado, +2 en el banquillo) y en verano se pierde una parte. ' + (cb ? 'Ahora suma +' + cb + ' a todo el equipo en reacción, colocación y recepción.' : 'A partir de 30 suma +1 a todo el equipo en reacción, colocación y recepción (hasta +3).') + ' Al fichar por otro club empieza de cero.</p></div>';
  }
  /** Profundidad de tu puesto en el club de una oferta (titularidad): «Serías titular» o «Competencia: X (66) y Y (63)». */
  function depthTxt6(d) {
    if (d.start) return 'Serías titular' + (d.gap < 3 ? ' <span class="muted">(con el puesto disputado)</span>' : '');
    var a = d.ahead.map(function (x) { return esc(x.name) + ' (' + x.ovr + ')'; });
    var last = d.ahead.length ? d.ahead[d.ahead.length - 1].name : '', y = /^h?[ií]/i.test(last) && !/^h?i[aeoáéó]/i.test(last) ? ' e ' : ' y ';
    return 'Competencia: ' + (a.length > 1 ? a.slice(0, -1).join(', ') + y + a[a.length - 1] : a[0] || '—') + ' <span class="muted">(serías ' + ordn(d.rank) + ')</span>';
  }
  /** Ficha de una oferta de pista: país, liga y su nivel, club, puesto, rol prometido, sueldo, contrato. */
  function offerCard6(c, o, i, full) {
    var k = C().club(c, o.club), f = C().clubInfo(c, k, o.lid, o.ovr), y = yrs[o.club] || o.years || 1;
    var h = '<div class="' + (full ? 'card offer-full' : 'offer-x') + '"' + (full ? '' : ' style="padding:8px 0;border-top:1px solid rgba(255,255,255,.1)"') + '><div class="row">' + crest(k, full ? 56 : 40, c) +
      '<div class="grow" style="min-width:0">' + offName(k, full) + '<p class="muted" style="margin:2px 0 0">' +
      sp([stars(f.stars), esc(f.league), esc(f.country)], 'v') + (o.foreign ? ' <span class="tag y">Extranjero</span>' : '') + (o.scout ? ' <span class="tag g">Te vio un ojeador</span>' : '') + '</p>' + bondTag(o) + '</div></div>';
    var rl = Math.max(0, C().ROLE_LV.indexOf(o.role)), early = !o.trial && C().earlyExit && C().earlyExit(c), oh = full && PH();
    // (móvil: país y liga ya van en la línea de debajo del nombre; media, objetivo, rol y sueldo, en las cifras de arriba)
    if (oh) h += offHeros(o, o.ovr, o.trial ? 1 : y);
    h += '<div class="fact">' + (oh ? '' : fact('País', esc(f.country)) + fact('Liga', esc(f.league) + ' <span class="muted">(nivel ' + f.strength + ')</span>') + fact('Media del club', o.ovr)) +
      fact('Puesto', esc(posName(c.player.roleKey))) + (o.depth ? fact('Tu sitio', depthTxt6(o.depth)) : '') + fact('Estilo', esc(f.style) + styleTrain(f.style)) + (o.objective && !oh ? fact('Objetivo', esc(o.objective)) : '') +
      fact('Rol prometido', esc(o.role) + (o.firm ? ' <span class="muted">(firme)</span>' : '') + ' <span class="muted">(entrenador: ' + (C().ROLE_COACH[rl] - (early ? C().EARLY_COACH : 0) - (o.negNo ? C().NEG_COACH : 0)) + ' de confianza)</span>') +
      (oh && !(c.contract && c.contract.salary && c.phase !== 'pick') ? '' : fact('Sueldo', money(o.salary) + (c.contract && c.contract.salary && c.phase !== 'pick' ? ' <span class="muted">(ahora ' + eur(c.contract.salary) + ')</span>' : ''))) + '</div>';
    if (!o.trial) h += '<p class="muted" style="margin:0 0 6px"><b>' + esc(o.role) + ':</b> ' + esc(C().ROLE_HINT[rl]) + '</p>';
    if (early) h += '<p class="muted"><b>Tienes contrato en vigor:</b> si fichas, el club de ahora pone pegas y el entrenador nuevo empieza con ' + C().EARLY_COACH + ' menos de confianza (no pasa si te declaras transferible en Club › Contrato).</p>';
    if (o.negNo) h += '<p class="muted">Negociación rechazada: si firmas, el entrenador empieza con ' + C().NEG_COACH + ' menos de confianza.</p>';
    if (full) h += bondP(c, o);   // rencor o cariño de ese club: el motivo y lo que cambia
    h += xSlot('offerLine', c, o);   // (extensiones: «Te vio en el Torneo Promesas»…)
    if (o.trial) h += trialLine(c, o) + '<p class="muted">Si no la superas, pierdes esta oferta' + (c.phase === 'pick' ? ' y sigues con las demás' : '') + '. Contrato de 1 temporada. Titulares mejores que tú y ' + (trialAI(c, o) || 'la IA un nivel por encima') + '.</p>';
    else h += '<p class="muted" style="margin-top:6px">Duración del contrato:</p>' + yearsSeg(o.club, y);
    var canNeg = !o.trial && !o.firm && o.role !== 'Titular indiscutible';
    if (offArm === i && c.window === 'mid') {
      var mk = C().myClub(c);
      return h + '<div class="confirm" role="alertdialog" aria-label="Confirmar fichaje"><p><b>¿Fichar ya por ' + esc(k.name) + '?</b> Dejas ' + esc(mk.name) + ' a mitad de temporada y juegas lo que queda en la ' + esc(f.league) + (o.foreign ? ' (' + esc(f.country) + ')' : '') + ' con su calendario (química desde cero). ' +
        (early ? 'Sales con contrato en vigor: el entrenador nuevo empieza con ' + C().EARLY_COACH + ' menos de confianza. ' : '') + 'No se puede deshacer.</p>' +
        '<div class="acts"><button class="pri" data-act="offer" data-i="' + i + '">Sí, fichar</button><button data-act="offno">Cancelar</button></div></div></div>';
    }
    h += '<div class="acts"><button class="pri" data-act="offer" data-i="' + i + '">' + (o.trial ? 'Hacer la prueba' : 'Firmar') + '</button>' +
      (canNeg ? '<button data-act="neg" data-i="' + i + '" title="Si no sale, el entrenador empieza con menos confianza">Pedir más rol</button>' : '') + '</div></div>';
    return h;
  }
  var REG_ORDER = ['Europa', 'América', 'Asia'];
  /** Países ordenados por continente (Europa, América, Asia) y, dentro, por nivel (tier) y nombre. */
  function sortCountries(cos) {
    var ri = function (r) { var i = REG_ORDER.indexOf(r); return i < 0 ? 9 : i; };
    return cos.slice().sort(function (a, b) { return ri(a.region) - ri(b.region) || (a.tier || 9) - (b.tier || 9) || String(a.country).localeCompare(String(b.country), 'es'); });
  }
  /** Selector de país al crear: un grupo por continente con botones compactos (los 28 países caben en el móvil). */
  function countryPick(cos) {
    var s = sortCountries(cos), regs = [];
    s.forEach(function (x) { if (regs.indexOf(x.region) < 0) regs.push(x.region); });
    return regs.map(function (r) {
      return (regs.length > 1 && r ? '<p class="muted cc-reg">' + esc(r) + '</p>' : '') + '<div class="lg-sw" role="group" aria-label="' + esc('País' + (r ? ', ' + r : '')) + '">' + s.filter(function (x) { return x.region === r; }).map(function (x) {
        return '<button data-act="country" data-cc="' + esc(x.code) + '" aria-pressed="' + (x.code === form.country) + '">' + esc(x.country) + '</button>';
      }).join('') + '</div>';
    }).join('');
  }
  function renderCreate6(c) {
    var H6 = C().hall, cos = H6.countries(), ps = H6.positions();
    if (!cos.some(function (x) { return x.code === form.country; })) form.country = cos.some(function (x) { return x.code === 'ES'; }) ? 'ES' : (cos[0] && cos[0].code);
    if (ps.indexOf(form.pos) < 0) form.pos = ps[0];
    var st = C().genSt(H6.START_OVR, form.pos, null), P = VB.Prog, co = cos.filter(function (x) { return x.code === form.country; })[0] || {}, P6 = C().POS6;
    head.innerHTML = backB(c ? 'hub' : 'close', 'Volver', 'Volver') + '<div class="cr-title">' + (VERT() ? '' : '<small>' + sp(['Carrera', 'Pista 6 contra 6'], 'd') + '</small>') + '<b>Crea tu jugador</b></div>' + (PHL() || VERT() ? phModeSeg() : '');   // (vertical: sin el small, lo dice el selector Playa | Pista)
    tabsEl.hidden = true; tabsEl.innerHTML = ''; subEl.hidden = true; subEl.innerHTML = ''; body.setAttribute('data-cv', 'create');
    var has = C().has('hall');
    var h = '<div class="cf">' + (PHL() || VERT() ? '' : modeSeg()) + (!has && H6.lost() ? '<div class="card confirm"><p><b>Tu Carrera de pista guardada estaba dañada</b> y no se ha podido recuperar. Hay una copia aparte en este dispositivo (make-the-cut.career6.bak).</p></div>' : '') +
      '<div class="card"><p>Vóley de pista, 6 contra 6, en el pabellón. Empiezas con una media de ' + H6.START_OVR + ' en un club modesto de tu país' + (co.divs > 1 ? ' (2ª división, o una prueba en la 1ª)' : '') + '. Liga por jornadas, copa nacional y, si tu club se clasifica, copas internacionales. Ascensos y descensos. Si destacas, los ojeadores de las ligas fuertes (también de fuera) te ficharán. Controlas solo a tu jugador, en su puesto.' +
      (VB.Leagues && VB.Leagues.provisional ? ' <span class="tag y">Ligas provisionales</span>' : '') + '</p></div>' +
      '<div class="cf-col"><div><label for="crName">Nombre</label><input id="crName" maxlength="18" autocomplete="off" spellcheck="false" placeholder="Tu nombre" value="' + esc(form.name) + '"></div>' +
      '<div><label>Dorsal</label><div class="stp"><button data-act="num" data-d="-1" aria-label="Dorsal anterior">−</button><b aria-live="polite">' + form.num + '</b><button data-act="num" data-d="1" aria-label="Dorsal siguiente">+</button></div></div>' +
      '<div><label>Puesto</label><div class="roles" role="group" aria-label="Puesto">' + ps.map(function (k) {
        return '<button data-act="pos" data-p="' + k + '" aria-pressed="' + (form.pos === k) + '">' + esc(P6[k].name) + '<small>' + esc(P6[k].hint) + '</small></button>';
      }).join('') + '</div>' + (ps.length < 4 ? '<p class="muted" style="margin:6px 0 0">Colocador, opuesto y central llegarán pronto: la lista crece sola.</p>' : '') +
      '<div class="prev" style="margin-top:8px">' + C().KEYS.map(function (k) { return '<span>' + esc(P && P.LABEL ? P.LABEL[k] : k) + ' <b>' + st[k] + '</b></span>'; }).join('') + '</div></div></div>' +
      '<div class="cf-col"><div><label>País</label>' + (PH() ? phCountryRow(cos) : countryPick(cos)) + '</div>' + (CD() ? createDiff() : '') +
      '<div><label>Puntos por set</label><div class="seg" role="group" aria-label="Puntos por set">' + H6.POINTS.map(function (v) {
        return '<button data-act="pts6" data-v="' + v + '" aria-pressed="' + (form.pts6 === v) + '">' + v + '</button>';
      }).join('') + '</div><p class="muted" style="margin:6px 0 0">Al mejor de 3 sets; el tercero, a 15. Con 15 la temporada se juega más rápido.</p></div>' + xCreateRows() + lookRow() +
      (has ? '<div class="card confirm"><p>Ya tienes una Carrera de pista. Para empezar otra, abandónala antes en ' + optsPath() + '.</p><div class="acts"><button class="pri" data-act="openmode" data-m="hall">Abrir la Carrera de pista</button></div></div>' :
        '<div class="acts"><button class="pri" data-act="create">' + createTxt() + '</button></div>') +
      '</div></div>';
    body.innerHTML = h;
  }

  // ---------------------------------------------------------------- prueba con partidillo (P4, 15-nov-2026)
  // «Hacer la prueba» abre la previa (trialI = índice de la oferta): el club, «1 set a 15» con los petos, los 3 objetivos del cuerpo
  // técnico (VB.Career.trialGoals), «Saltar a la pista» (main.js startCareerTrial) y «Simular» (VB.Career.trialSim, con el 70 % de la
  // probabilidad). Al volver de la prueba (main.js toMenu → open('pick' | 'hub', {trialRes})) o tras simularla, la tarjeta del
  // resultado (trialRes, una vez); en la fase de elegir club, si no, el último resultado guardado (c.pick.res) en corto.
  var trialI = -1, trialRes = null, dbgTrial = null;
  var BIB_DEF = [0xff7a1a, 0x9be52e];   // (players.js BIB.a / BIB.b, por si no está cargado)
  /** Lo que pinta la previa de la prueba de la oferta i (también la escena de depuración, con datos de muestra). */
  function trialInfo(c, i) {
    var o = c.offers[i], k = C().club(c, o.club), hall = isHall(c);
    var f = hall ? C().clubInfo(c, k, o.lid, o.ovr) : C().clubInfo(c, k, o.lvl != null ? o.lvl : k.lvl, o.q);
    var pr = C().trialSimChance ? C().trialSimChance(o) : o.chance * 0.7, pend = trialHalf(c, o) ? 1 : 0;
    return { i: i, hall: hall, club: k, name: k.name, kit: k.kit || {}, stars: f.stars, league: f.league, place: hall ? f.country : (f.beach || k.city), ovr: o.ovr != null ? o.ovr : f.ovr,
      goals: C().trialGoals ? C().trialGoals(c, o) : [], pct: Math.round(pr * 100), pts: C().TRIAL_PTS || 15, mate: !hall && o.mateP ? o.mateP.name : '',
      player: c.player.name, ovrMe: C().playerOvr(c), pend: pend, ai: trialAI(c, o), when: c.phase === 'pick' ? '' : c.phase === 'off' ? 'off' : 'mid' };
  }
  /** Colores de los dos petos que se verán (players.js decide la reserva si chocan con la camiseta de entreno). */
  function trialBibs(kit) {
    var P = VB.Players, out = BIB_DEF.slice();
    if (P && P.kitFrom) {
      try {
        var st = { kitShirt: kit.shirt, kitAccent: kit.accent, kitShorts: kit.shorts, kitPattern: kit.pattern, scrim: {} };
        var a = P.kitFrom(st), b = P.kitFrom(Object.assign({}, st, { team: 1 }));
        if (a && typeof a.bib === 'number') out[0] = a.bib; if (b && typeof b.bib === 'number') out[1] = b.bib;
        if (a && typeof a.base === 'number') out.base = a.base;
      } catch (e) { }
    }
    return out;
  }
  function bibSw(col, base) {
    var bc = hex(col), bs = typeof base === 'number' ? hex(base) : '#8a8f98';
    return '<i class="tp-bib" style="background:linear-gradient(90deg,' + bs + ' 0 16%,' + bc + ' 16% 84%,' + bs + ' 84%)" aria-hidden="true"></i>';
  }
  function renderTrialPre(t) {
    head.innerHTML = backB('trial-back', 'Ofertas', 'Volver a las ofertas') +
      '<div class="cr-title"><small>' + (VERT() ? 'Prueba' : sp(['Carrera', 'Prueba'], 'd')) + '</small><b>' + sp(PH() ? [esc(t.player)] : [esc(t.player), esc(t.name)], 's') + '</b></div>' +   // (móvil: el club ya es el título de la ficha)
      ovrStamp(t.ovrMe);
    tabsEl.hidden = true; subEl.hidden = true;
    var bb = trialBibs(t.kit), tpc = typeof t.kit.shirt === 'number' ? hex(t.kit.shirt) : '#3a3168';
    // el escudo del club, como en ofertas y fichas (la muestra de la camiseta sola parecía un icono roto); sin escudos, la camiseta
    var cw = t.club ? crest(t.club, 56) : '', tcr = cw && cw.indexOf('<svg') === 0 ? '<span class="tp-crest" style="flex:none;display:flex">' + cw + '</span>' : kitSw(t.kit, true);
    var h = '<div class="card tp new"><div class="tp-hero" style="--tpc:' + tpc + '">' + tcr +
      '<div style="min-width:0"><small>Partidillo de prueba</small><b>' + esc(t.name) + '</b><span class="muted">' + sp([stars(t.stars), esc(t.league), esc(t.place)], 'v') + '</span></div></div>' +
      '<p class="tp-eye">El cuerpo técnico de ' + esc(t.name) + ' te observa.</p>' +
      '<p class="tp-fmt">' + sp(['1 set a ' + t.pts, { h: 'con petos <span class="tp-bibs">' + bibSw(bb[0], bb.base) + bibSw(bb[1], bb.base) + '</span>' }], 'v') + '</p>' +
      '<p class="muted">' + (t.hall ? 'Juegas en tu puesto con los suplentes del club contra sus titulares, en el pabellón' + (t.ai ? ' (' + t.ai + ')' : '') + '.'
        : 'Juegas con tu pareja de prueba' + (t.mate ? ', ' + esc(t.mate) + ',' : '') + ' contra una pareja del club, en la arena' + (t.ai ? ' (' + t.ai + ')' : '') + '.') +
      (t.when === 'off' ? ' Si te fichan, juegas con ellos la temporada que viene.' : t.when === 'mid' ? ' Si te fichan, te vas ya: lo que queda de temporada, con ellos.' : '') + '</p>' +
      '<h3 class="tp-gh" style="margin-top:10px">Objetivos del entrenador</h3><ol class="tp-goals" aria-label="Objetivos del entrenador">' + t.goals.map(function (g, j) { var gt = PH() ? String(g.txt).replace(/^Como mucho (\d+)/, '≤ $1') : g.txt; return '<li' + (gt !== g.txt ? ' aria-label="' + esc(g.txt) + '"' : '') + '><i>' + (j + 1) + '</i>' + esc(gt) + '</li>'; }).join('') + '</ol>' +
      '<p class="muted">Hace falta nota B: con A+, A o B te fichan; con C decide la suerte (ganar el partidillo ayuda un poco); con D o F no te quedas. Cada objetivo cumplido sube la nota. Si reinicias o abandonas, pierdes la prueba' +
      (t.pend ? ' (la tienes a medias de antes: puedes jugarla una vez más)' : '') + '.</p>' +
      '<div class="tp-acts"><button class="pri" data-act="trial-play" data-i="' + t.i + '">Saltar a la pista</button>' +
      '<button data-act="trial-sim" data-i="' + t.i + '">Simular<small>(prob. ' + t.pct + ' %)</small></button></div></div>';
    body.innerHTML = h;
  }
  /** «Saltar a la pista»: cierra la Carrera y main.js arranca el partidillo (al acabar vuelve aquí: ofertas o tu club nuevo). */
  function trialGo(i) {
    var go = function () { if (VB.ctx && VB.ctx.actions && VB.ctx.actions.startCareerTrial) VB.ctx.actions.startCareerTrial(i); };
    close(true);
    var w = false; try { w = !!(VB.UI && VB.UI.wipe && VB.UI.wipe(2, go)); } catch (e) { w = false; }
    if (!w) go();
  }
  /** Tarjeta del resultado de una prueba (r = trialDone / trialSim; una vez, al volver de ella): letra, veredicto y objetivos. */
  function trialResCard(c, r) {
    if (!r || !r.letter) return '';
    var L = String(r.letter), lc = L === 'A+' || L === 'A' ? 'a' : L === 'B' ? 'b' : L === 'C' ? 'c' : 'd', left = r.left | 0, nm = r.clubName || (C().club(c, r.club) || {}).name || '';
    var why = r.pass ? (nm ? esc(nm) + ' te ficha: 1 temporada de contrato. ' : '') + (r.sim ? 'Informe del cuerpo técnico (prueba simulada).' : '')
      : (r.sim ? 'Informe del cuerpo técnico (prueba simulada). ' : '') + 'Te ' + (left === 1 ? 'queda 1 oferta' : 'quedan ' + left + ' ofertas') + '.';
    if (r.luck) why += r.pass ? ' Con C decidía la suerte, y ha salido de cara.' : ' Con C decidía la suerte, y no ha salido.';
    // suspendida por dejarla a medias (reiniciar, abandonar o cerrar a mitad: r.forfeit, VB.Career.trialForfeit / trialStale)
    if (r.forfeit) why = 'Prueba suspendida con ' + (nm ? esc(nm) : 'el club') + ': la dejaste a medias. Te ' + (left === 1 ? 'queda 1 oferta' : 'quedan ' + left + ' ofertas') + '.';
    var gl = (r.goals || []).filter(function (g) { return g && g.ok != null; });
    return '<div class="card tp-res new"><h3>' + sp(['Prueba', esc(nm)], 'd') + '</h3><div class="row"><div class="et-l l-' + lc + '" aria-label="Nota ' + esc(L) + '"><b>' + esc(L) + '</b><small>' +
      (r.forfeit ? '—' : r.nota != null ? dec(r.nota) : 'INFORME') + '</small></div><div class="grow" style="min-width:0"><p class="bigname">' + (r.pass && !r.forfeit ? '¡Te fichan!' : 'Esta vez no') + '</p><p>' + why + '</p></div></div>' +
      (gl.length ? '<div class="et-goals">' + gl.map(function (g) {
        return '<span class="' + (g.ok ? 'ok' : 'no') + '"><i aria-hidden="true">' + (g.ok ? 'Hecho' : 'No') + '</i>' + esc(g.txt) + (g.v != null ? ' (' + (g.v | 0) + ')' : '') + '<span class="sr">' + (g.ok ? ', cumplido' : ', no cumplido') + '</span></span>';
      }).join('') + '</div>' : '') + '</div>';
  }
  /** Resultado de la prueba que toca enseñar (una sola vez). */
  function takeTrialRes(c) { var r = trialRes; trialRes = null; return r ? trialResCard(c, r) : ''; }

  // ---------------------------------------------------------------- elegir club (inicio sin club)
  /** Una pestaña por oferta (ficha completa) y «Comparar» (tabla). Debajo: pedir más tiempo / rechazar todas. */
  function renderPick(c) {
    var offs = c.offers || [];
    if (trialI >= 0) { if (offs[trialI] && offs[trialI].trial) { renderTrialPre(trialInfo(c, trialI)); return; } trialI = -1; }   // previa de la prueba
    if (sub.pick !== 'cmp' && !(+sub.pick >= 0 && +sub.pick < offs.length)) sub.pick = 0;
    head.innerHTML = backBtn() + ptHTML(c, 'me', 44, 'cr-pt', 'Retrato de ' + c.player.name) +
      '<div class="cr-title"><small>' + sp(['Carrera', 'Temporada 1', 'Ofertas'], 'd') + '</small><b>' + sp([esc(c.player.name), 'Elige club'], 's') + '</b></div>' +
      ovrStamp(C().playerOvr(c));
    tabsEl.hidden = false;
    // una pestaña por oferta con el nombre del club (antes tres letras: «SAL · PRUEBA», «ARE»…) y «Comparar»
    tabsEl.setAttribute('data-ph-tabs', 'strip');   // (móvil: la tira de ofertas)
    // REV-8: el nombre corto del club también en PC (con el largo, la última pestaña quedaba cortada bajo la tecla E)
    drawBar('tab', offs.map(function (o, i) { var k = C().club(c, o.club); return [i, esc(shortClub(k)) + (o.trial ? ' (prueba)' : ''), false]; }).concat([['cmp', 'Comparar', false]]), sub.pick);
    subEl.hidden = true;
    var h = '';
    if (sub.pick === 'cmp') {
      h += '<div class="card"><h3>Comparar ofertas</h3><table><thead><tr><th class="l">Club</th><th class="hide-s">Liga</th><th>Media</th><th>' + (isHall(c) ? 'País' : 'Compañero') + '</th><th class="hide-s">Rol</th><th class="hide-s">Objetivo</th><th>Sueldo</th><th class="hide-s">Años</th><th></th></tr></thead><tbody>' +
        offs.map(function (o, i) {
          var k = C().club(c, o.club), f = C().clubInfo(c, k);
          return '<tr><td class="club">' + crest(k, 22, c) + esc(k.name) + '<br><span class="muted">' + stars(f.stars) + '</span></td><td class="hide-s nw">' + esc(isHall(c) ? C().league(o.lid).short : C().league(o.lvl).short) + (o.trial ? '&nbsp;(prueba)' : '') + '</td><td>' + o.ovr + '</td><td>' + (isHall(c) ? esc(C().league(o.lid).country) : o.mate + (o.ovr != null && o.mate != null ? ' <span class="muted">(' + sgn(o.mate - o.ovr) + ')</span>' : '')) +
            '</td><td class="hide-s">' + esc(o.role) + '</td><td class="hide-s l">' + esc(objShort(o.objective)) + '</td><td class="nw">' + Math.round(o.salary) + '&nbsp;salpis/mes</td><td class="hide-s">' + (o.trial ? 1 : (yrs[o.club] || o.years || 1)) +
            '</td><td><button data-sub="' + i + '" aria-label="Ver ' + esc(k.name) + '">Ver</button></td></tr>';
        }).join('') + '</tbody></table><p class="muted">Sueldo en salpis al mes. Los años del contrato los eliges al firmar.</p></div>';
    } else if (offs.length) h += offerCard(c, offs[+sub.pick], +sub.pick, true);
    // resultado de la prueba: el que acaba de pasar (arriba del todo, con los objetivos) o, si no, el último guardado en corto
    var trc = takeTrialRes(c), prs = c.pick && c.pick.res;
    if (trc) h = trc + h;
    else if (prs && prs.letter && C().club(c, prs.club)) h += '<p class="muted">' + sp(['Última prueba: ' + esc(C().club(c, prs.club).name), 'nota ' + esc(prs.letter) + (prs.sim ? ' (simulada)' : ''), prs.pass ? 'superada' : prs.forfeit ? 'suspendida (la dejaste a medias)' : 'no superada'], 'v') + '</p>';
    h += '<p class="note" role="status" aria-live="polite">' + esc(note) + '</p>';
    note = '';
    // lo último que te ha dicho tu agente (en esta fase no hay bandeja: antes se leía después de firmar, cuando ya no servía)
    var lm = (c.inbox || []).slice(-1)[0];
    if (lm) { h += '<div class="card">' + msgHTML(lm) + '</div>'; if (!lm.r && C().readMsg) C().readMsg(lm.id); }
    var armed = rejArm && performance.now() - rejArm < 3000;
    h += '<div class="card"><h3>¿Ninguna te convence?</h3><p class="muted">' + (c.pick.more ? 'Ya has pedido más tiempo.' : 'Si pides más tiempo, el club con menos interés retira su oferta y llama otro.') +
      ' Si rechazas todas, se pierden para siempre' + (offs.some(function (o) { return o.trial; }) ? ' (también la prueba)' : '') + ' y llegan otras de clubes más modestos' + (isHall(c) ? '' : ' ' + esc(deL(C().league(0)))) + ', aunque con algo más de interés por ti.</p><div class="pick-acts">' + (c.pick.more ? '' : '<button data-act="more">Pedir más tiempo</button>') +
      '<button class="warn" data-act="reject">' + (armed ? (device() === 'touch' ? 'Toca otra vez para rechazarlas' : 'Pulsa otra vez para rechazarlas') : 'Rechazar todas') + '</button></div></div>';
    body.innerHTML = h;
  }

  // ---------------------------------------------------------------- crear
  /** Fila «Dificultad» de la pantalla de crear (4 botones con su ayuda; a ≤ 420 px de alto, solo la del elegido debajo). */
  function createDiff() {
    var D = CD(); if (!D[form.diff]) form.diff = 'normal';
    var hn = D[form.diff].hint;
    return '<div><label>Dificultad</label><div class="roles diffs" role="group" aria-label="Dificultad">' + DKEYS().map(function (k) {
      return '<button data-act="cdiff" data-d="' + k + '" aria-pressed="' + (form.diff === k) + '">' + esc(D[k].name) + '<small>' + esc(D[k].hint) + '</small></button>';
    }).join('') + '</div><p class="muted dh">' + esc(D[form.diff].name) + ': ' + esc(hn.charAt(0).toLowerCase() + hn.slice(1)) + '.</p>' +
      '<p class="muted" style="margin:6px 0 0">Puedes cambiarla entre partidos en ' + optsPath() + '.</p></div>';
  }
  /** Fila «Aspecto» de crear (v1 sin editor: la carrera nueva copia tu n.º 1, VB.CareerLife.initLook). */
  /** Filas de las extensiones en la pantalla de crear (createRow(form, hall, HLP); prólogo juvenil: «Inicio»). */
  function xCreateRows() { var hall = form.mode === 'hall'; return XUI().map(function (x) { return String(xTry(x, 'createRow', [form, hall, HLP], '') || ''); }).join(''); }
  /** Rótulo del botón de crear (createLabel(form) de una extensión, o el de siempre). */
  function xCreateLabel() { var v = ''; XUI().some(function (x) { v = String(xTry(x, 'createLabel', [form], '') || ''); return !!v; }); return v || 'Crear y ver ofertas'; }
  function rulesTxt(B) { return 'Sets a ' + B.PTS + ' y el tercero a ' + B.PTS3 + '. Pista de 16 × 8, cambio de campo cada 7 puntos (5 en el tercero), el bloqueo cuenta como toque y la dejada va de nudillos. ' + B.WEEKS + ' jornadas a doble vuelta y el Open de los 4 primeros.'; }
  /** Móvil: las reglas de playa en una línea con el dato clave; el párrafo, tras el «?» (hoja). */
  function phRules(B) {
    return '<div><label>Reglas de playa' + qBtn('Reglas de playa', rulesTxt(B)) + '</label><p class="muted cf-rl">' + sp(['Sets a ' + B.PTS + ', el 3º a ' + B.PTS3, B.WEEKS + ' jornadas + Open'], 'v') + '</p></div>';
  }
  /** Móvil: lo que falta para crear, a la izquierda de «Crear jugador» en la barra (se actualiza al escribir el nombre). */
  function phCreateCnt() {
    if (!PH() || !dock || dock.hidden || !dock.querySelector('[data-act="create"]')) return;
    var p = dock.querySelector('.cf-cnt');
    if (!p) { p = document.createElement('p'); p.className = 'cf-cnt'; p.setAttribute('aria-live', 'polite'); dock.insertBefore(p, dock.firstChild); }
    var ok = !!String(form.name || '').trim();
    p.classList.toggle('ok', ok);
    p.innerHTML = ok ? 'Listo: ' + esc(String(form.name).trim()) : '<b>Falta:</b> tu nombre';
  }
  /** Rótulo del botón de crear; en el móvil «Crear jugador» y el resto debajo, en pequeño (movil-aire §3.7). */
  function createTxt() {
    var l = xCreateLabel(); if (!PH()) return esc(l);
    var m = /^Crear (y .+)$/.exec(l);
    return 'Crear jugador' + (m ? '<small>' + esc(m[1].charAt(0).toUpperCase() + m[1].slice(1)) + '</small>' : '');
  }
  function lookRow() { return LOOK() ? '<div><label>Aspecto</label><p class="muted" style="margin:0">El de tu n.º 1 de Partido rápido (cámbialo luego en el vestuario).</p></div>' : ''; }
  function renderCreate(c) {
    if (!form.mode) form.mode = C().mode ? C().mode() : 'beach';
    if (form.mode === 'hall' && C().hall) { renderCreate6(c); return; }
    var B = C().beach || C();   // la ficha es de playa aunque la Carrera activa sea la de pista (la fachada mandaría league(0), START_OVR y WEEKS a la pista)
    var R = B.ROLES, st = B.genSt(B.START_OVR, form.role, null), P = VB.Prog;
    head.innerHTML = backB(c ? 'hub' : 'close', 'Volver', 'Volver') + '<div class="cr-title">' + (VERT() ? '' : '<small>' + sp(['Carrera', 'Vóley playa 2 contra 2'], 'd') + '</small>') + '<b>Crea tu jugador</b></div>' + (PHL() || VERT() ? phModeSeg() : '');   // (vertical: sin el small, lo dice el selector Playa | Pista)
    tabsEl.hidden = true; tabsEl.innerHTML = ''; subEl.hidden = true; subEl.innerHTML = ''; body.setAttribute('data-cv', 'create');
    var h = '<div class="cf">' + (PHL() || VERT() ? '' : modeSeg()) + (!c && B.lost && B.lost() ? '<div class="card confirm"><p><b>Tu carrera guardada estaba dañada</b> y no se ha podido recuperar. Hay una copia aparte en este dispositivo (make-the-cut.career.bak).</p></div>' : '') +
      '<div class="card"><p>Empiezas con media ' + B.START_OVR + ' y sin club. Los clubes del <b>' + esc(B.league(0).name) + '</b> te harán ofertas: cada uno te da un compañero distinto.</p></div>' +
      '<div class="cf-col"><div><label for="crName">Nombre</label><input id="crName" maxlength="18" autocomplete="off" spellcheck="false" placeholder="Tu nombre" value="' + esc(form.name) + '"></div>' +
      '<div><label>Dorsal</label><div class="stp"><button data-act="num" data-d="-1" aria-label="Dorsal anterior">−</button><b aria-live="polite">' + form.num + '</b><button data-act="num" data-d="1" aria-label="Dorsal siguiente">+</button></div></div>' +
      '<div><label>Rol</label><div class="roles" role="group" aria-label="Rol">' + ['atk', 'uni', 'cr'].map(function (k) {
        return '<button data-act="role" data-r="' + k + '" aria-pressed="' + (form.role === k) + '">' + esc(R[k].name) + '<small>' + esc(R[k].hint) + '</small></button>';
      }).join('') + '</div><div class="card prev-box" style="margin:8px 0 0"><h3>' + sp(['Tus atributos', esc(R[form.role].name)], 'v') + '</h3><div class="prev">' + C().KEYS.map(function (k) { return '<span>' + esc(P && P.LABEL ? P.LABEL[k] : k) + ' <b>' + st[k] + '</b></span>'; }).join('') + '</div></div></div></div>' +
      '<div class="cf-col">' + (CD() ? createDiff() : '') + (PH() ? phRules(B) : '<div><label>Reglas de playa</label><p class="muted" style="margin:0">' + rulesTxt(B) + '</p></div>') + xCreateRows() + lookRow() +
      (C().has('beach') ? '<div class="card confirm"><p>Ya tienes una Carrera de playa. Para empezar otra, abandónala antes en ' + optsPath() + '.</p><div class="acts"><button class="pri" data-act="openmode" data-m="beach">Abrir la Carrera de playa</button></div></div>' :
        '<div class="acts"><button class="pri" data-act="create">' + createTxt() + '</button></div>') +
      '</div></div>';
    body.innerHTML = h;
  }

  // =================================================================== acciones
  function onClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!b || !root.contains(b) || b.disabled) return;
    if (b.closest('.tabs')) return;   // barras de pestañas: las lleva el componente (VB.UI.tabs → onChange de drawBar)
    var act = b.getAttribute('data-act'), t = b.getAttribute('data-tab'), sv = b.getAttribute('data-sub'), c = C() && C().get();
    if (t) { setTab(t, b.getAttribute('data-s')); snd('click'); return; }
    if (sv != null) { setSub(sv); snd('click'); return; }
    // Carrera cooperativa (js/career-coop.js): el invitado ve la Carrera del anfitrión; solo mira, gasta SUS puntos e insignias (en la
    // copia en memoria, y se le piden al anfitrión) y pulsa «Listo». Lo demás no se puede (con el porqué en la tarjeta del cooperativo)
    if (coopGuest() && VB.CareerCoop.intent(act, b) === false) { snd('back'); if (view === 'hub' && tab !== 'match') setTab('match'); else render(); focusSel('#crCoop button'); return; }
    // extensiones de la Carrera (VB.CareerUIExt): sus data-act empiezan por su prefix. act(act, b, {form, view}) → null | false |
    // {render, focus, snd} | {tab, s, focus} | {play: {id, arg, auto}} (partido) | {drill: {id, arg, auto}} (ejercicio) | {view: 'create'}
    var xa = act && XUI().filter(function (x) { return typeof x.prefix === 'string' && x.prefix && act.indexOf(x.prefix) === 0 && xFn(x, 'act'); })[0];
    if (xa) {
      var xr = xTry(xa, 'act', [act, b, { form: form, view: view }], null);
      if (xr === false) { snd('back'); return; }
      if (!xr) return;
      if (xr.play || xr.drill) { snd('start'); xGo(xr.drill ? 'drill' : 'play', xr.drill || xr.play); return; }
      if (xr.view === 'create') { snd('back'); form.name = ''; view = 'create'; render(); focusFirst(); syncMenu(); return; }
      if (xr.tab) { snd(xr.snd || 'click'); if (xTake(c)) { xTab = String(xr.tab); render(); } else setTab(xr.tab, xr.s); var xf = xr.focus ? root.querySelector(xr.focus) : null; if (xf) focusEl(xf, kbNav); syncMenu(); return; }
      if (xr.render) {
        snd(xr.snd || (xr.ok === false ? 'back' : 'click'));
        if (xr.focus) { render(); var xb = root.querySelector(xr.focus); if (xb) focusEl(xb, kbNav); else focusFirst(); } else keepFocus(b, render);
        if (xr.setter) setterNoteSoon();   // (pasas a colocador: el aviso de la diana, como con el antiguo 'setpos')
        syncMenu();
      }
      return;
    }
    if (act && act.indexOf('sigsh-') === 0) { snd('click'); sigSheet(c, act.slice(6)); return; }   // (móvil: la hoja del saque de firma)
    if (act && (act.indexOf('sig-') === 0 || act.indexOf('sgest-') === 0) && C().setSig) {   // saque de firma (Jugador › Insignias)
      var sg0 = (c && c.sig) || {}, isG = act.indexOf('sgest-') === 0, sv0 = act.slice(isG ? 6 : 4);
      C().setSig(c, isG ? sg0.serve || 'clasico' : sv0, isG ? sv0 : sg0.gest || 'normal');
      snd('select'); keepFocus(b, render); return;
    }
    if (act && act.indexOf('lf-') === 0 && LUI()) {   // vida de la Carrera (career-life-ui.js)
      var lr = LUI().act(act, b);
      if (lr === 'retired') { snd('start'); form.name = ''; form.diff = 'normal'; view = 'create'; tab = 'match'; render(); focusFirst(); syncMenu(); return; }
      if (lr) { snd('click'); keepFocus(b, render); syncMenu(); }
      return;
    }
    if (act && act.indexOf('cw-') === 0 && WUI()) {   // mundo de la Carrera (career-world-ui.js): Faro
      var wr = WUI().act(act, b);
      if (wr && wr.tab) {   // (ficha de club: a Liga › Clubes, con el foco en «‹ Clubes»)
        snd('click'); setTab(wr.tab, wr.s);
        var ft = wr.focus ? root.querySelector(wr.focus) : null; if (ft) focusEl(ft, kbNav);
        syncMenu(); return;
      }
      if (wr && wr.render) {
        snd('click'); render();
        var fb = wr.focus ? root.querySelector(wr.focus) : null;
        if (fb) focusEl(fb, kbNav); else focusFirst();
        syncMenu();
      }
      return;
    }
    if (act && act.indexOf('st-') === 0 && SUI()) {   // «Carrera con vida» (career-story-ui.js): responder, plegables, avisos, Cuánta vida…
      var sr = SUI().act(act, b);
      if (sr && sr.tab) { snd('click'); setTab(sr.tab, sr.s); var st0 = sr.focus ? root.querySelector(sr.focus) : null; if (st0) focusEl(st0, kbNav); syncMenu(); return; }
      if (sr && sr.render) {
        snd('click');
        if (sr.focus) { render(); var sf = root.querySelector(sr.focus); if (sf) focusEl(sf, kbNav); else focusFirst(); } else keepFocus(b, render);
        syncMenu(); return;
      }
      if (sr && sr.focus) {   // (st-jump: salta a una tarjeta de la pantalla, sin repintar)
        var sj = root.querySelector(sr.focus) || (sr.scroll ? root.querySelector(sr.scroll) : null);
        if (sj) { snd('click'); focusEl(sj, kbNav); try { sj.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (e2) { } }
      }
      return;
    }
    switch (act) {
      case 'close': snd('back'); close(); return;
      case 'hub': snd('back'); view = 'hub'; render(); focusFirst(); return;
      case 'look-open': openLook(c); return;
      case 'num': form.num = ((form.num - 1 + (+b.getAttribute('data-d')) + 99) % 99) + 1; snd('select'); keepFocus(b, render); return;
      case 'role': form.role = b.getAttribute('data-r'); snd('select'); keepFocus(b, render); return;
      case 'cdiff': form.diff = b.getAttribute('data-d'); snd('select'); keepFocus(b, render); return;
      case 'cf-more': { var cx = b.closest('.cf-ex'); if (cx) { var xs = cx.querySelector('.cf-exs'), xl = cx.querySelector('.cf-exl'); if (xs) xs.hidden = true; if (xl) xl.hidden = false; } snd('click'); return; }   // (vertical: la explicación de crear, entera)
      case 'cc-sheet': { var inp0 = root.querySelector('#crName'); if (inp0) form.name = inp0.value; if (phCountrySheet()) snd('click'); return; }
      case 'cdiff-set': {
        var dk2 = b.getAttribute('data-d'), dr = C().setDifficulty ? C().setDifficulty(dk2) : '';
        dnote = dr === 'ok' ? 'Dificultad: ' + dName(dk2) + '. Se aplica desde el próximo partido.' : '';
        snd(dr === 'ok' ? 'toggle' : 'back'); keepFocus(b, render); syncMenu(); return;
      }
      case 'create': {
        var inp = root.querySelector('#crName'); if (inp) form.name = inp.value;
        if (!String(form.name).trim()) { if (inp) { inp.focus(); inp.placeholder = 'Escribe un nombre'; } snd('back'); return; }
        // extensiones (prólogo juvenil…): createOpts(form) añade sus opciones de creación (p. ej. {prologue: true})
        var xo = {}; XUI().forEach(function (x) { var o2 = xTry(x, 'createOpts', [form], null); if (o2 && typeof o2 === 'object') Object.keys(o2).forEach(function (k2) { xo[k2] = o2[k2]; }); });
        if (form.mode === 'hall') C().create(Object.assign(xo, { mode: 'hall', name: form.name, num: form.num, pos: form.pos, country: form.country, points: form.pts6, diff: CD() && CD()[form.diff] ? form.diff : 'normal' }));   // Carrera de pista (6v6)
        else C().create(Object.assign(xo, { mode: 'beach', name: form.name, num: form.num, role: form.role, diff: CD() && CD()[form.diff] ? form.diff : 'normal' }));   // (playa: siempre a 21)
        xTab = '';
        form.name = '';   // (si luego creas la otra Carrera, el nombre no viene ya puesto)
        tblLid = '';
        yrs = {}; sub.pick = 0; note = '';
        snd('start'); view = 'hub'; tab = 'match'; render(); focusFirst(); syncMenu(); return;
      }
      // ---- gestión (v2)
      case 'yrs': yrs[b.getAttribute('data-key')] = +b.getAttribute('data-y'); snd('select'); keepFocus(b, render); return;
      case 'more': {
        var mr = C().moreTime(); if (!mr) { snd('back'); return; }
        var gk = C().club(c, mr.gone), ak = C().club(c, mr.added);
        note = gk.name + ' retira su oferta; llega la de ' + ak.name + '.';
        sub.pick = c.offers.findIndex(function (o) { return o.club === mr.added; }); snd('click'); render(); focusTab(); syncMenu(); return;
      }
      case 'reject':   // dos pulsaciones en 3 s (se pierden para siempre, también la prueba de la Nacional)
        if (!(rejArm && performance.now() - rejArm < 3000)) {
          rejArm = performance.now(); snd('click'); render(); focusSel('[data-act="reject"]');
          setTimeout(function () { if (rejArm && performance.now() - rejArm >= 2900) { rejArm = 0; if (open && pickView()) { render(); focusSel('[data-act="reject"]'); } } }, 3000);
          return;
        }
        rejArm = 0; C().rejectAll(); note = 'Han llegado ' + c.offers.length + ' ofertas nuevas.'; sub.pick = 0; snd('click'); render(); focusTab(); syncMenu(); return;
      case 'neg': {
        var ng = C().negotiate(+b.getAttribute('data-i')), oo = c.offers[+b.getAttribute('data-i')];
        note = ng === 'ok' ? 'Aceptan: firmarías como ' + oo.role.toLowerCase() + '.' : ng === 'no' ? 'No mejoran la oferta: la tomas como está o la dejas.' : ng === 'cap' ? 'No pueden prometerte más: su plantilla manda (mira «Tu sitio»).' : '';
        snd(ng === 'ok' ? 'toggle' : 'back'); render(); focusSel('[data-act="offer"][data-i="' + b.getAttribute('data-i') + '"]'); syncMenu(); return;
      }
      case 'train': if (C().setTraining(b.getAttribute('data-t'))) snd('toggle'); keepFocus(b, render); return;
      case 'mate': {
        var cm = C().changeMate(+b.getAttribute('data-i'));
        note = cm === 'ok' ? 'Ahora juegas con ' + c.mate.name + '.' : cm === 'coach' ? 'El entrenador no te deja: gánate antes su confianza.' : '';
        snd(cm === 'ok' ? 'toggle' : 'back'); render(); focusSel('[data-act="mate"]'); syncMenu(); return;
      }
      case 'transfer': C().requestTransfer(b.getAttribute('data-on') === '1'); snd('click'); render(); focusSel('[data-act="transfer"]'); syncMenu(); return;
      case 'play': snd('start'); play(); return;
      case 'tr-play': snd('start'); trainPlay(b.getAttribute('data-d')); return;
      case 'tr-quick': {   // sesión simulada: resultado al momento (determinista)
        var tq = C().trainSession(b.getAttribute('data-d'), 'quick'); trainNote = trainResText(tq);
        snd(tq && tq.ok ? (tq.up ? 'toggle' : 'click') : 'back'); trainKeep(b); syncMenu(); return;
      }
      case 'tr-rest': {   // descansar en la sesión: −8 de fatiga, sin subir nada (también con la fatiga en el tope)
        var tr = C().trainSession(null, 'rest'); trainNote = trainResText(tr);
        snd(tr && tr.ok ? 'click' : 'back'); trainKeep(b); syncMenu(); return;
      }
      case 'tr-swap': {   // cambiar el ejercicio de una casilla del plan: el siguiente de tu puesto y, al final, descansar
        var inf = C().trainInfo(c), sl = +b.getAttribute('data-s'); if (!inf) return;
        var opts = inf.drills.map(function (d) { return d.id; }).concat(['rest']), cur = planOf(c, inf)[sl];
        planOv.s[sl] = opts[(opts.indexOf(cur) + 1) % opts.length];
        snd('select'); keepFocus(b, render); return;
      }
      case 'tr-simday': {
        trainNote = trainSimDay(c); snd('click'); render(); syncMenu();
        var sdb = root.querySelector('[data-act="tr-simday"]:not([disabled])') || root.querySelector('[data-act="tr-auto"]'); if (sdb) focusEl(sdb, kbNav); return;
      }
      case 'tr-auto': { var ti = C().trainInfo(c); if (C().setTrainAuto) C().setTrainAuto(!(ti && ti.auto)); snd('toggle'); keepFocus(b, render); return; }
      case 'plan-go': snd('click'); tab = 'match'; trainFocus = true; render(); focusFirst(); return;
      // ---- prueba con partidillo (fase de elegir club): previa, jugarla o simularla
      case 'trial-back': trialI = -1; snd('back'); render(); focusTab(); return;
      case 'trial-play': {
        var tpi = +b.getAttribute('data-i');
        if (dbgTrial) { snd('back'); return; }   // (escena de depuración: no hay Carrera de verdad detrás)
        snd('start'); trialI = -1; trialGo(tpi); return;
      }
      case 'trial-sim': {
        if (dbgTrial) { snd('back'); return; }
        var tsr = C().trialSim ? C().trialSim(+b.getAttribute('data-i')) : null; if (!tsr) { trialI = -1; render(); focusTab(); return; }
        trialI = -1; trialRes = tsr; sub.pick = 0; yrs = {}; note = '';
        snd(tsr.pass ? 'start' : 'back'); tab = 'match'; render(); focusFirst(); syncMenu(); return;
      }
      case 'bench': {   // jornada sin ti (el entrenador te sienta): se simula y se enseña el resultado
        var bs = C().benchNext(c); if (!bs) return;
        snd('click'); freshLast = true; tab = 'match'; render(); syncMenu(); focusTab(); return;
      }
      case 'physio': {
        var ph = C().physio(), pc = C().physioCost(c);
        note = ph === 'ok' ? 'El fisio te deja como nuevo: fatiga −' + C().PHYSIO_FAT + ' (' + eur(pc) + ').' : ph === 'done' ? 'Ya has ido al fisio esta jornada.' : ph === 'none' ? 'No tienes fatiga.' : ph === 'money' ? 'No te llega: cuesta ' + eur(pc) + '.' : '';
        snd(ph === 'ok' ? 'toggle' : 'back'); keepFocus(b, render); return;
      }
      case 'lock-go': snd('start'); lockGo(); return;   // (partido a medias: «Seguir el partido»)
      case 'sim': {
        var s = C().simulateNext(c, { user: true }); if (!s) return;
        // el foco se queda en «Simular» (antes saltaba a «Jugar partido» y un segundo Intro arrancaba un partido; al acabar la
        // temporada caía en «Seguir en…» y otro Intro rechazaba todas las ofertas). Si ya no hay «Simular»: la pestaña.
        snd('click'); freshLast = true; tab = 'match'; render(); syncMenu();
        var sb = root.querySelector('[data-act="sim"]');
        if (sb) focusEl(sb, kbNav); else focusTab();
        return;
      }
      case 'broken':
        if (confirmStep === 2 && performance.now() - armT < 3000) { confirmStep = 0; C().abandon(); snd('back'); form.name = ''; form.diff = 'normal'; view = 'create'; render(); focusFirst(); syncMenu(); return; }
        confirmStep = 2; armT = performance.now(); snd('click'); render(); focusSel('[data-act="broken"]'); return;
      case 'stay':
        if (c && c.phase === 'off' && c.offers && c.offers.length && !(stayArm && performance.now() - stayArm < 3000)) {
          stayArm = performance.now(); snd('click'); render(); focusSel('[data-act="stay"]');
          setTimeout(function () { if (stayArm && performance.now() - stayArm >= 2900) { stayArm = 0; if (open) { render(); focusSel('[data-act="stay"]'); } } }, 3000);
          return;
        }
        stayArm = 0; C().stay(yrs.renew); yrs = {}; snd('click'); tab = 'match'; render(); focusFirst(); syncMenu(); return;
      case 'offer': {
        var oi = +b.getAttribute('data-i'), of = c.offers[oi]; if (!of) return;
        // a mitad de temporada, primero la confirmación (antes se fichaba con un solo toque)
        // prueba (al elegir club o invitación de mitad / fin de temporada): primero la previa con los objetivos; se juega («Saltar a la
        // pista») o se simula desde ahí (la previa ya avisa de que, si te fichan a mitad de temporada, te vas al momento)
        if (of.trial && C().trialSetup) { offArm = -1; trialI = oi; snd('click'); render(); focusFirst(); return; }
        if (c.window === 'mid' && offArm !== oi) { offArm = oi; snd('click'); render(); focusSel('[data-act="offer"][data-i="' + oi + '"]'); return; }
        offArm = -1;
        var wasPick = c.phase === 'pick', okf = C().acceptOffer(oi, yrs[of.club]);
        if (okf) { yrs = {}; note = ''; snd('start'); tab = 'match'; render(); focusFirst(); syncMenu(); return; }
        if (wasPick && of.trial) { note = 'No has superado la prueba de ' + C().club(c, of.club).name + '. Te quedan las otras ofertas.'; sub.pick = 0; snd('back'); render(); focusTab(); syncMenu(); }
        return;
      }
      case 'offno': { var ai = offArm; offArm = -1; snd('back'); render(); focusSel('[data-act="offer"][data-i="' + ai + '"]'); return; }
      case 'lgsheet': snd('click'); lgSheet(); return;
      case 'anc': snd('click'); phGo(b.getAttribute('data-to') || '', true); return;   // (móvil: «Temporadas ↓» / «Legado ↓»)
      case 'est': snd('click'); studySheet(c); return;   // «Informe del rival» (móvil)
      case 'lvl': tblLvl = +b.getAttribute('data-l'); snd('select'); keepFocus(b, render); return;
      // ---- Carrera de pista (6v6) y cambio de Carrera
      case 'lg6': tblLid = b.getAttribute('data-l'); snd('select'); keepFocus(b, render); return;
      case 'mode': form.mode = b.getAttribute('data-m') === 'hall' ? 'hall' : 'beach'; snd('select'); keepFocus(b, render); return;
      case 'country': form.country = b.getAttribute('data-cc'); snd('select'); keepFocus(b, render); return;
      case 'pos': form.pos = b.getAttribute('data-p'); snd('select'); keepFocus(b, render); return;
      case 'pts6': form.pts6 = +b.getAttribute('data-v'); snd('select'); keepFocus(b, render); return;
      case 'setpos': if (C().setPosition && C().setPosition(b.getAttribute('data-p'))) { snd('toggle'); if (b.getAttribute('data-p') === 'S') setterNoteSoon(); } else snd('back'); keepFocus(b, render); return;   // (colocador: el aviso de la diana)
      case 'openmode': C().setMode(b.getAttribute('data-m')); view = 'hub'; tab = 'match'; tblLid = ''; tblLvl = -1; snd('start'); render(); focusFirst(); syncMenu(); return;
      case 'switch': {   // Opciones: a la otra Carrera (si no existe, a crearla)
        var om = b.getAttribute('data-m');
        if (C().has(om)) { C().setMode(om); view = 'hub'; } else { form.mode = om; view = 'create'; }
        tab = 'match'; tblLid = ''; tblLvl = -1; confirmStep = 0; snd('click'); render(); focusFirst(); syncMenu(); return;
      }
      case 'up': if (C().bump(b.getAttribute('data-k'))) { snd('click'); keepFocus(b, render); syncMenu(); } else snd('back'); return;
      case 'badge': {
        var bid = b.getAttribute('data-id'), r = C().toggleBadge(bid);
        if (!r && VB.Badges && c) {   // antes solo sonaba: ahora se explica por qué no se ha podido
          var bp = c.player;
          badgeMsg = !VB.Badges.level(bp, bid) ? 'Aún está bloqueada: ' + (VB.Badges.BY[bid] ? VB.Badges.BY[bid].cond.toLowerCase() : 'sigue jugando') + '.'
            : 'No quedan huecos libres: quita una equipada antes (tienes ' + VB.Badges.slots(bp) + '; uno más cada 5 niveles).';
        }
        snd(r ? 'toggle' : 'back'); keepFocus(b, render); return;
      }
      case 'quit1': confirmStep = 1; snd('click'); render(); focusSel('[data-act="quit0"]'); return;
      case 'quit0': confirmStep = 0; clearTimeout(armTo); snd('back'); render(); focusSel('[data-act="quit1"]'); return;
      case 'quit2':
        if (confirmStep === 2 && performance.now() - armT < 3000) {
          confirmStep = 0; C().abandon(); snd('back'); form.name = ''; form.diff = 'normal'; view = 'create'; render(); focusFirst(); syncMenu(); return;
        }
        confirmStep = 2; armT = performance.now(); clearTimeout(armTo);
        armTo = setTimeout(function () { if (confirmStep === 2) { confirmStep = 1; if (open && tab === 'honors') render(); } }, 3000);
        snd('click'); render(); focusSel('[data-act="quit2"]'); return;
    }
  }
  function setTab(t, s) {
    var cx = C() && C().get(); if (cx && view !== 'create' && xTake(cx)) { xTab = String(t); render(); body.scrollTop = 0; return; }   // (hub de una extensión)
    tab = t; confirmStep = 0; offArm = -1; if (t !== 'league') tblLvl = -1;
    if (s && subsOf(t) && subsOf(t).some(function (x) { return x[0] === s; })) sub[t] = s;
    render(); var tb = tabsEl.querySelector('[data-tab="' + t + '"]'); if (tb) { focusEl(tb, kbNav); try { tb.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { } } else showOn(tabsEl); body.scrollTop = 0; phReveal();
  }
  /** Sub-pestaña del apartado actual (o la oferta al elegir club: un índice o 'cmp'). */
  function setSub(v) {
    var c = C() && C().get(), pk = c && c.phase === 'pick' && view !== 'create';
    if (c && view !== 'create' && xTake(c)) { xTab = String(v); render(); body.scrollTop = 0; return; }   // (hub de una extensión: sus pestañas)
    if (pk) sub.pick = v === 'cmp' ? 'cmp' : +v;
    else if (subsOf(tab)) {
      sub[tab] = v; confirmStep = 0; offArm = -1; if (v !== 'table' && v !== 'clubs') tblLvl = -1;   // (Clubes comparte el selector de liga)
      if (v === 'clubs' && WUI() && WUI().reset) WUI().reset();   // desde la barra, Clubes abre la lista (no la última ficha)
    }
    render();
    var id = pk ? sub.pick : v, bar = pk ? tabsEl : subEl, sb = bar.querySelector('[data-sub="' + id + '"],[data-tab="' + id + '"]');
    if (sb) { focusEl(sb, kbNav); try { sb.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { } } else showOn(bar);
    body.scrollTop = 0; phReveal();
  }
  /** Con el componente común (sin data-tab): la pestaña activa de la barra, a la vista (Q/E, LT/RT). */
  function showOn(bar) { var on = bar && bar.querySelector('.tab.on,[aria-selected="true"]'); if (on) try { on.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch (e) { } }
  /** ←/→ con el foco en una pestaña: la siguiente de su barra (apartados o sub-pestañas). Devuelve true si lo ha hecho. */
  function cycleTab(a, d) {
    if (!a || !a.getAttribute) return false;
    // componente común: la barra a la que pertenece la pestaña enfocada
    if (tabsApi && tabsEl.contains(a) && a.getAttribute('role') === 'tab') { tabsApi.step(d, 'key'); return true; }
    if (subApi && subEl.contains(a) && a.getAttribute('role') === 'tab') { subApi.step(d, 'key'); return true; }
    if (VB.UI && VB.UI.tabs) return false;   // (con el componente, un botón del contenido con data-tab no es una pestaña)
    var bar = a.parentNode, attr = a.getAttribute('data-tab') != null ? 'tab' : a.getAttribute('data-sub') != null && bar && bar.getAttribute('role') === 'tablist' ? 'sub' : '';
    if (!attr) return false;
    var l = bar.querySelectorAll('[data-' + attr + ']'), i = Array.prototype.indexOf.call(l, a), n = l[(i + d + l.length) % l.length];
    if (!n) return false;
    if (attr === 'tab') setTab(n.getAttribute('data-tab')); else setSub(n.getAttribute('data-sub'));
    return true;
  }
  function keepFocus(b, fn) {
    var sel = selectorOf(b); fn();
    var nb = sel ? root.querySelector(sel) : null;
    if (nb && !nb.disabled) focusEl(nb, kbNav); else focusFirst();
  }
  function selectorOf(b) {
    var attrs = ['data-act', 'data-s', 'data-k', 'data-id', 'data-r', 'data-p', 'data-c', 'data-l', 'data-d', 'data-i', 'data-tab', 'data-sub', 'data-t', 'data-y', 'data-key', 'data-on', 'data-m', 'data-cc', 'data-v'], s = 'button';
    attrs.forEach(function (a) { var v = b.getAttribute(a); if (v != null) s += '[' + a + '="' + v + '"]'; });
    return s;
  }
  function focusSel(sel) { var b = root.querySelector(sel); if (b) focusEl(b, kbNav); }
  /** Tras una sesión del plan: el foco sigue en el mismo botón si aún está; si no, en la casilla de ahora (no salta a «Jugar partido»). */
  function trainKeep(b) {
    var sel = selectorOf(b); render();
    var nb = sel ? root.querySelector(sel) : null;
    if (!nb || nb.disabled) nb = root.querySelector('#crTrain .pl-s.cur button:not([disabled])') || root.querySelector('#crTrain button:not([disabled])');
    if (nb) focusEl(nb, kbNav); else focusFirst();
  }
  /** ¿Es esta máquina la invitada de una Carrera cooperativa? (js/career-coop.js) */
  function coopGuest() { var CO = VB.CareerCoop; try { return !!(CO && CO.guest && CO.guest()); } catch (e) { return false; } }
  function play() {
    // Carrera cooperativa (anfitrión con pareja conectada): el partido de liga o del Open va por el online (falta su «Listo»: se avisa)
    var CO = VB.CareerCoop, cp = null; try { cp = CO && CO.hostPlay ? CO.hostPlay() : null; } catch (e) { cp = null; }
    if (cp && cp.wait) { snd('back'); render(); focusSel('#crCoop button'); return; }
    var go = cp && cp.go ? cp.go : function () { if (VB.ctx && VB.ctx.actions && VB.ctx.actions.startCareerMatch) VB.ctx.actions.startCareerMatch(); };
    close(true);
    var run = function () { var w = false; try { w = !!(VB.UI && VB.UI.wipe && VB.UI.wipe(2, go)); } catch (e) { w = false; } if (!w) go(); };
    // Carrera de pista (6v6): el 1r partido 6v6 de este aparato pregunta antes la calidad de imagen (ui.js perfFirst; 24-nov-2026)
    var asked = false; if (isHall(C().get && C().get())) { try { asked = !!(VB.UI && VB.UI.perfFirst && VB.UI.perfFirst(run)); } catch (e) { asked = false; } }
    if (!asked) run();
  }

  // =================================================================== foco y teclado/mando
  var kbNav = false;
  function focusables() {
    if (!root) return [];
    var all = root.querySelectorAll('button, input'), out = [];
    // (data-skip: pestañas no elegidas y pistas Q/E del componente; solo la pestaña elegida entra en ↑/↓, así ↓ baja al contenido)
    for (var i = 0; i < all.length; i++) { var n = all[i]; if (!n.disabled && !n.hasAttribute('data-skip') && !n.closest('[hidden]') && n.offsetParent !== null) out.push(n); }
    return out;
  }
  function focusEl(n, kb) {
    if (!n) return;
    var prev = root.querySelectorAll('.kf'); for (var i = 0; i < prev.length; i++) prev[i].classList.remove('kf');
    try { n.focus({ preventScroll: true }); } catch (e) { }
    if (kb) n.classList.add('kf');
    try { n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { }
  }
  function focusFirst() {
    setTimeout(function () {
      if (!open) return;
      // vuelta de un ejercicio de Carrera: el bloque Entrenamiento a la vista, con el foco en su primer botón activo
      if (trainFocus) {
        trainFocus = false; var tc = view === 'hub' ? root.querySelector('#crTrain') : null;
        if (tc) { var tb = tc.querySelector('button:not([disabled])'); if (tb) focusEl(tb, kbNav); try { tc.scrollIntoView({ block: 'start' }); } catch (e) { } return; }
      }
      // fin de temporada: el foco va a la pestaña (no a «Seguir en…», que rechaza todas las ofertas) y se ve la tarjeta del resumen
      var c = null; try { c = C() && C().get(); } catch (e) { c = null; }
      if (c && view === 'hub' && c.phase === 'off' && !root.querySelector('[data-act="play"]')) { focusTab(); return; }
      // previa de la prueba: «Saltar a la pista»
      if (dbgTrial || (c && view === 'hub' && c.phase === 'pick' && trialI >= 0)) { var tpb = root.querySelector('[data-act="trial-play"]'); if (tpb) { focusEl(tpb, kbNav); return; } }
      if (c && view === 'hub' && xTake(c)) { var xpb = root.querySelector('.x-go .pri'); if (xpb) { focusEl(xpb, kbNav); return; } }   // (hub de una extensión: su acción principal)
      if (c && view === 'hub' && c.phase === 'pick') { focusTab(); return; }   // eligiendo club: la pestaña de la oferta (no «Firmar» de golpe)
      var fr = focusReq; focusReq = '';
      var frb = fr && view === 'hub' ? root.querySelector('[data-act="' + fr + '"]') || root.querySelector('[data-act="play"]') || root.querySelector('[data-act="bench"]') : null;
      if (frb) { focusEl(frb, kbNav); return; }
      var pref = root.querySelector('[data-act="cw-next"]') || root.querySelector('[data-act="play"]') || root.querySelector('[data-act="stay"]') || root.querySelector('#crName') || root.querySelector('[data-act="create"]') || root.querySelector('[data-act="look-open"]');
      if (!pref && view === 'hub') { focusTab(); return; }   // (p. ej. reabrir en Mensajes: la pestaña, no «‹ Jugar»)
      focusEl(pref || focusables()[0], kbNav);
      if (pref && pref.id === 'crName' && PH() && body) body.scrollTop = 0;   // (móvil: la ficha de crear empieza arriba, con «Carrera» a la vista)
    }, 60);
  }
  function focusTab() {
    var tb = tabsEl && !tabsEl.hidden ? (tabsEl.querySelector('[data-tab="' + tab + '"]') || tabsEl.querySelector('[aria-selected="true"]')) : null;
    if (tb) focusEl(tb, kbNav); else { var f = focusables()[0]; if (f) focusEl(f, kbNav); }
    body.scrollTop = 0;
  }
  /** (móvil) #crTabs en columna (.sp-vtabs): ↑/↓ cambian de apartado, → entra al contenido y ← desde su 1ª columna vuelve
   *  (VB.UI.tabs api.vnav; post = ← que nadie quiso). Sin la columna devuelve false y todo sigue como siempre. */
  function crVt(a, dx, dy, how, post) {
    if (!tabsApi || !tabsApi.vnav || !tabsEl || tabsEl.hidden) return false;
    if (tabsApi.vnav(a, dx, dy, how, focusables(), post)) { kbNav = true; return true; }
    return false;
  }
  function move(d) {
    var L = focusables(); if (!L.length) return;
    var a = document.activeElement, i = L.indexOf(a);
    if (i < 0 && a && a !== document.body && root.contains(a)) {   // foco en algo que no es botón (aviso .st-fx de career-story): sigue desde ahí
      var j = 0; while (j < L.length && !(a.compareDocumentPosition(L[j]) & 4)) j++;
      i = ((d > 0 ? j - 1 : j) + d + L.length) % L.length;
    } else i = i < 0 ? 0 : (i + d + L.length) % L.length;
    kbNav = true; focusEl(L[i], true);
    try { if (VB.Audio && VB.Audio.hover) VB.Audio.hover(); } catch (e) { }
  }
  function back() {
    if (dbgTrial) { snd('back'); close(); return true; }
    if (trialI >= 0 && pickView()) { trialI = -1; render(); focusTab(); snd('back'); return true; }   // previa de la prueba → ofertas
    if (view === 'hub' && tab === 'league' && sub.league === 'clubs' && WUI() && WUI().back && WUI().back()) {   // ficha de club → lista (foco en su fila)
      render(); var fr = WUI().focusSel && WUI().focusSel() ? root.querySelector(WUI().focusSel()) : null;
      if (fr) focusEl(fr, kbNav); else focusFirst();
      snd('back'); return true;
    }
    if (confirmStep) { confirmStep = 0; render(); focusSel('[data-act="quit1"]'); snd('back'); return true; }
    var c = C() && C().get();
    if (view === 'create' && c) { view = 'hub'; render(); focusFirst(); snd('back'); return true; }
    snd('back'); close(); return true;
  }
  function onKey(e) {
    if (!open) return;
    // hoja VB.Splat abierta encima (ligas, «?»…): el teclado es suyo (ui.js / splat.js la llevan por activeLayer; Esc la cierra a ella)
    if (VB.Splat && VB.Splat.sheetOpen && VB.Splat.sheetOpen()) return;
    var k = e.key, a = document.activeElement, inInput = a && a.tagName === 'INPUT';
    e.stopPropagation();   // ni ui.js (menú de detrás) ni input.js (M = silencio, P = pausa…) mientras está abierta
    if (k === 'Escape') { e.preventDefault(); back(); return; }
    if (k === 'Enter') {
      if (inInput) { e.preventDefault(); var cb = a.id === 'coCode' ? root.querySelector('[data-act="co-join"]') : root.querySelector('[data-act="create"]'); if (cb) cb.click(); return; }
      if (a && a.tagName === 'BUTTON' && root.contains(a)) return;   // el navegador lo pulsa
      e.preventDefault(); focusFirst(); return;
    }
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); if (crVt(a, 0, k === 'ArrowDown' ? 1 : -1, 'key')) return; move(k === 'ArrowDown' ? 1 : -1); return; }
    if ((k === 'ArrowLeft' || k === 'ArrowRight') && !inInput) {
      e.preventDefault();
      var d = k === 'ArrowRight' ? 1 : -1;
      if (crVt(a, d, 0, 'key') || cycleTab(a, d) || crVt(a, d, 0, 'key', true)) return;
      move(d); return;
    }
    // como en Jugadores y Ajustes: Q/E cambian de apartado (o de oferta al elegir club) estés donde estés; RePág/AvPág, de
    // sub-pestaña (o de apartado si no hay). No mientras se escribe el nombre
    if (!inInput && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var lvl = k === 'q' || k === 'Q' || k === 'e' || k === 'E' ? 'tab' : k === 'PageUp' || k === 'PageDown' ? 'sub' : '';
      var tb = lvl ? barApi(lvl) : null;
      if (tb) { e.preventDefault(); kbNav = true; tb.step(k === 'q' || k === 'Q' || k === 'PageUp' ? -1 : 1, 'key'); return; }
    }
    if (k === 'Tab') { kbNav = true; }
  }
  var rep = { y: 0, x: 0, ty: 0, tx: 0 };
  function axis(v, key, tkey, dt) {
    var dir = v > 0.55 ? 1 : v < -0.55 ? -1 : 0;
    if (dir !== rep[key]) { rep[key] = dir; rep[tkey] = 0.38; return dir; }
    if (!dir) return 0;
    rep[tkey] -= dt; if (rep[tkey] <= 0) { rep[tkey] = 0.14; return dir; }
    return 0;
  }
  /** Gatillos LT (−1) / RT (+1) del mando recién pulsados (botones 6/7 del mapeo estándar); 0 si nada nuevo. */
  var trigPrev = 0;
  function padTrig() {
    var d = 0;
    try {
      var ps = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i]; if (!p || !p.buttons) continue;
        var l = p.buttons[6], r = p.buttons[7];
        if (l && (l.pressed || l.value > 0.5)) d = -1; else if (r && (r.pressed || r.value > 0.5)) d = 1;
        if (d) break;
      }
    } catch (e) { d = 0; }
    var edge = d && d !== trigPrev ? d : 0; trigPrev = d; return edge;
  }
  /** Mando (main.js la llama en vez de VB.UI.nav mientras la Carrera está abierta). */
  function nav(it, dt) {
    if (!open || !it) return;
    if (VB.Splat && VB.Splat.sheetOpen && VB.Splat.sheetOpen() && VB.UI && VB.UI.nav) return VB.UI.nav(it, dt);   // (hoja abierta: el mando, dentro de ella)
    if (it.device !== 'gamepad') { rep.y = rep.x = 0; return; }
    kbNav = true;
    var dy = axis(it.my || 0, 'y', 'ty', dt || 0.016), dx = axis(it.mx || 0, 'x', 'tx', dt || 0.016);
    if (dy && !crVt(document.activeElement, 0, -dy, 'pad')) move(-dy);
    if (dx) {
      var a = document.activeElement;
      if (!crVt(a, dx, 0, 'pad') && !cycleTab(a, dx) && !crVt(a, dx, 0, 'pad', true)) move(dx);
    }
    // LB/RB (o Y): apartado (como en los paneles de ui.js); LT/RT: sub-pestaña. Bordes de subida leídos aquí (input.js no los da)
    if (it.switchPlayer) { var tb = barApi('tab'); if (tb) tb.step(VB.UI && VB.UI.padTabDir ? VB.UI.padTabDir() : 1, 'pad'); }
    var tr = padTrig();
    if (tr) { var sb = barApi('sub'); if (sb) sb.step(tr, 'pad'); }
    if (it.hit || it.confirm) { var f = document.activeElement; if (f && root.contains(f) && f.tagName === 'BUTTON') f.click(); else focusFirst(); }
    else if (it.jump) back();
  }

  // =================================================================== abrir / cerrar
  /** Botón de volver de la cabecera: «‹ Menú» si se abrió desde la portada (B3), «‹ Jugar» si no. */
  function backBtn() { return from === 'main' ? backB('close', 'Menú', 'Volver al menú') : backB('close', 'Jugar', 'Volver a Jugar'); }
  /** SPLAT: «Volver» en mancha de tinta (.sp-back) con flecha; act = data-act, label = rótulo, aria = aria-label. */
  function backB(act, label, aria) {
    return '<button class="sp-back" data-shape="3" data-act="' + act + '" aria-label="' + aria + '"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg><span>' + label + '</span></button>';
  }
  /** SPLAT: tu media en un sello dorado (no se pulsa; el aro dice «TU MEDIA»). */
  function ovrStamp(v) { return '<div class="cr-ovr sp-stamp" role="img" aria-label="Tu media: ' + v + '" data-ring="TU MEDIA"><span class="sp-sc"><b>' + v + '</b></span></div>'; }
  /** Fondo del menú: el escenario de la Carrera abierta (main.js ctx.actions.menuBackdrop). */
  function backdrop(k) { try { if (VB.ctx && VB.ctx.actions && VB.ctx.actions.menuBackdrop) VB.ctx.actions.menuBackdrop(k); } catch (e) { } }
  function show(v) {
    build();
    // prueba empezada y sin acabar (se cerró o se recargó la pestaña a mitad del partidillo): VB.Career.trialStale la da por
    // suspendida ('left') antes de pintar; si devuelve el resultado, su tarjeta arriba (notes/nota-en-directo-spec.md §5.1)
    var ts = null; try { ts = C() && typeof C().trialStale === 'function' ? C().trialStale() : null; } catch (e) { ts = null; }
    if (ts && ts.letter && !trialRes) { trialI = -1; trialRes = ts; sub.pick = 0; }
    var c = C() && C().get();
    view = v || (c ? 'hub' : 'create');
    if (view === 'hub' && !c) view = 'create';
    if (!open) { lastFocus = document.activeElement; ptDone = false; }
    open = true; confirmStep = 0;
    var app = document.getElementById('app'); if (app) app.classList.add('cr-on');
    lookSync();
    render(); syncMenu();
    if (!ptDone && c && view === 'hub') { ptDone = true; prePt(c); }   // R8: retratos de la previa (tú y tu compañero, 72 px)
    root.hidden = false; root.classList.remove('in');
    requestAnimationFrame(function () { if (root) root.classList.add('in'); });
    focusFirst();
    if (view === 'hub' && c && !dbgTrial) setterNoteSoon();
  }
  /** Salto con impulso (v1.12.0): en la Carrera de pista, si juegas de colocador, el aviso de la colocación con diana (VB.UI.setterNote;
   *  él decide si toca: una vez por sesión, con la diana apagada y sin «No volver a mostrar»). Tras el foco del hub (focusFirst). Nunca
   *  encima de otra capa: con la escena de Faro (.cw-mentor), la confirmación de borrar, la hoja de instalar u otro aviso abiertos,
   *  espera (cada 0,5 s mientras sigas en el hub; si te vas, sale la próxima vez que vuelvas). */
  var snT = 0;
  function setterNoteSoon() {
    clearTimeout(snT);
    var tries = 0;
    (function tryNote() {
      snT = setTimeout(function () {
        if (!open || view !== 'hub') return;
        var c = null; try { c = C() && C().get(); } catch (e) { c = null; }
        if (!c || !isHall(c) || !C().ctrlRole || C().ctrlRole(c) !== 'S') return;
        var busy = !!(root && root.querySelector('.cw-mentor')) || confirmStep > 0 || document.hidden ||
          !!(VB.Install && VB.Install.isOpen && (function () { try { return VB.Install.isOpen(); } catch (e) { return false; } })()) ||
          !!(VB.UI && VB.UI.noteOpen && VB.UI.noteOpen());
        if (busy) { if (++tries < 600) tryNote(); return; }
        if (VB.UI && VB.UI.setterNote) { try { VB.UI.setterNote({ from: 'career' }); } catch (e) { } }
      }, tries ? 500 : 160);
    })();
  }
  function close(toPlay) {
    if (!root || !open) return;
    open = false; root.hidden = true; root.classList.remove('in'); confirmStep = 0; dbgTrial = null;
    var app = document.getElementById('app'); if (app) app.classList.remove('cr-on');
    var k = root.querySelectorAll('.kf'); for (var i = 0; i < k.length; i++) k[i].classList.remove('kf');
    syncMenu();
    if (!toPlay) backdrop('');
    // abierta desde la portada: el foco vuelve a «Continuar carrera» (#btnCont) si se ve; si no (o desde Jugar), a #btnCareer
    if (!toPlay) {
      setTimeout(function () {
        if (open) return;
        var bc = from === 'main' ? document.getElementById('btnCont') : null, b = bc && !bc.hidden && bc.offsetParent !== null ? bc : document.getElementById('btnCareer');
        if (b) { try { b.focus({ preventScroll: true }); } catch (e) { } if (kbNav) b.classList.add('kf'); }
      }, 40);
    }
  }
  /** Subtítulo de la fila «Carrera» del menú y la tarjeta «Continuar carrera» de la portada (B3). */
  function syncMenu() { try { syncMenu0(); } catch (e) { } try { syncHero(); } catch (e) { } }
  /** B3: textos de «Continuar carrera» (S2-B2B3 §2.4), puro (sin DOM). null sin carrera. Devuelve {mode:'beach'|'hall', kind (chip
   *  de arriba: «Playa»/«Pista»), title, chip (pastilla de la línea pequeña, '' si no hay), line, aria, club (tu club o null)}. */
  function heroData(c) {
    var K = C(); if (!c || !K || !c.player) return null;
    var hall = isHall(c), word = hall ? 'pista' : 'playa', k = null;
    try { k = K.myClub(c); } catch (e) { k = null; }
    var d = { mode: hall ? 'hall' : 'beach', kind: hall ? 'Pista' : 'Playa', title: 'Continuar carrera', chip: '', line: '', aria: '', club: k || null };
    var T = 'T' + (c.season | 0), tS = 'temporada ' + (c.season | 0);
    var XH = xTake(c), xh = XH ? xTry(XH, 'hero', [c], null) : null;   // (hub de una extensión: su título y su línea en el menú)
    if (xh) { d.title = xh.title || d.title; d.chip = xh.chip || ''; d.line = xh.line || ''; d.club = null; d.aria = (xh.aria || d.title) + ', carrera de ' + word; return d; }
    if (c.phase === 'pick') {
      var no = (c.offers || []).length;
      d.title = 'Elige club'; d.chip = plural(no, 'oferta', 'ofertas'); d.line = 'Tu primer club'; d.club = null;
      d.aria = 'Elige club en tu carrera de ' + word + ': ' + d.chip; return d;
    }
    if (c.phase === 'off') {
      var nf = (c.offers || []).length;
      d.title = 'Fin de temporada'; d.chip = T; d.line = nf ? plural(nf, 'oferta', 'ofertas') : 'Renueva o ficha';
      d.aria = 'Fin de temporada en tu carrera de ' + word + ': ' + tS + ', ' + (nf ? d.line : 'renueva o ficha'); return d;
    }
    var n = null; try { n = K.next(c); } catch (e) { n = null; }
    if (!n || !n.rival) {
      d.chip = T; d.line = k ? k.name : '';
      d.aria = 'Continuar carrera de ' + word + ': ' + tS + (k ? ', ' + k.name : ''); return d;
    }
    var rv = n.rival.name, when, whenA;
    if (n.kind === 'league') { when = ' J' + ((n.week | 0) + 1); whenA = 'jornada ' + ((n.week | 0) + 1); }
    else if (hall && n.kind === 'ko') { when = n.compName ? ' ' + n.compName : ''; whenA = n.compName || ''; }
    else { when = n.round === 0 ? ' Semifinal' : ' Final'; whenA = n.round === 0 ? 'semifinal' : 'final'; }
    var away = n.kind === 'league' && n.atHome === false, out = !!(n.bench || n.status === 'out');
    d.chip = T + when; d.line = (out ? 'No juegas: ' : '') + (away ? 'en ' : 'vs ') + rv;
    d.aria = 'Continuar carrera de ' + word + ': ' + [tS, whenA, (out ? 'no juegas, ' : '') + (away ? 'en casa de ' : 'contra ') + rv].filter(function (x) { return x; }).join(', ');
    return d;
  }
  /** B3: rellena #contK/#contT/#contS/#contPt/#contCr y el aria-label de #btnCont (index.html, T15) con heroData. Devuelve true si
   *  hay que enseñar la tarjeta (ui.js decide hidden y .primary). Sin #btnCont solo dice si habría tarjeta. */
  var heroPt = '', heroCr = '';
  function syncHero() {
    var c = null; try { c = C() && C().get(); } catch (e) { c = null; }
    var d = null; try { d = heroData(c); } catch (e) { d = null; }
    var b = typeof document !== 'undefined' && document.getElementById ? document.getElementById('btnCont') : null;
    if (!b || !d) return !!d;
    var set = function (id, txt) { var n = document.getElementById(id); if (n && n.textContent !== txt) n.textContent = txt; };
    set('contK', d.kind); set('contT', d.title);
    var s = document.getElementById('contS'), sh = (d.chip ? sp([esc(d.chip)], 'c') + ' ' : '') + esc(d.line);
    if (s && s._h !== sh) { s._h = sh; s.innerHTML = sh; }
    if (b.getAttribute('aria-label') !== d.aria) b.setAttribute('aria-label', d.aria);
    var low = typeof window !== 'undefined' && window.innerHeight <= 420, pt = document.getElementById('contPt');
    if (pt) { var ph = ptHTML(c, 'me', low ? 56 : 72, 'ct-ptimg', 'Retrato de ' + c.player.name, 'alegria'); if (ph !== heroPt || !pt.firstChild) { heroPt = ph; pt.innerHTML = ph; } }
    var cr = document.getElementById('contCr');
    if (cr) {   // (los ids de clipPath cambian en cada llamada: se compara sin el contador)
      var chh = d.club ? crest(d.club, 40, c) : '', cmp = chh.replace(/n\d+"/g, '"').replace(/n\d+\)/g, ')');
      if (cmp !== heroCr || (chh && !cr.firstChild)) { heroCr = cmp; cr.innerHTML = chh; }
    }
    return true;
  }
  /** Partido de Carrera a medias guardado (VB.Resume.peek, sin resolver nada) o null: para el subtítulo de la fila «Carrera». */
  function lockPeek() { var R = VB.Resume; if (!R || !R.peek) return null; try { var p = R.peek(); return p && p.kind === 'career' ? p : null; } catch (e) { return null; } }
  function syncMenu0() {
    var s = document.getElementById('careerSub'); if (!s || !C()) return;
    var c = C().get(), t;
    // una pastilla con el dato suelto (temporada y jornada, ofertas) y detrás el texto: «T1 J3  Rocaverde — Castelnube»; sin
    // carrera, una frase corta como la de Partido rápido
    var chip = '';
    var hl = isHall(c);
    if (!c) t = C().lost && C().lost() ? 'Guardado dañado: crea otro jugador' : 'Desde Regional, en playa o en pista';   // (móvil: una línea)
    else if (xTake(c) && xFn(xTake(c), 'hero')) { var xq = xTry(xTake(c), 'hero', [c], {}) || {}; chip = xq.chip || ''; t = xq.line || xq.title || ''; }
    else if (lockPeek()) { chip = 'Partido a medias'; t = lockPeek().sub; }
    else if (c.phase === 'pick') { chip = plural((c.offers || []).length, 'oferta', 'ofertas'); t = 'Elige club'; }
    else if (c.phase === 'off') { chip = 'T' + c.season; t = 'Fin de temporada, ofertas'; }
    else { var n = C().next(c); chip = 'T' + c.season + (n ? (n.kind === 'league' ? ' J' + (n.week + 1) : (n.round === 0 ? ' Semifinal' : ' Final')) : ''); t = n ? C().myClub(c).short + ' contra ' + n.rival.short : C().myClub(c).name; if (n && hl && n.kind === 'ko') chip = 'T' + c.season + ' ' + n.compName; }
    if (c) chip = (hl ? 'Pista ' : 'Playa ') + chip;
    var h = (chip ? sp([chip], 'c') : '') + esc(t); if (s._crH !== h) { s._crH = h; s.innerHTML = h; }
  }
  // (ronda 2, sistema-v) Carrera en VERTICAL (html.pv): aún sin maquetar (lo hace el paquete carrera-marco-v). Aquí solo lo mínimo para que lo
  // que PH() ya pinta en vertical (el sobre de Mensajes de la cabecera) no salga con el dibujo de PC sin medidas. Prefijo PV = :root.pv + 3 ids.
  var PV = Q.replace(':root', ':root.pv'), PW = ':root.pv:not(#_):not(#_):not(#_):not(#_) #career';
  var PV_CSS = [
    PV + ' .cr-mail{position:relative;flex:none;display:inline-grid;place-items:center;width:44px;height:44px;min-width:44px;min-height:44px;margin:0 6px;padding:0;border:0;border-radius:12px 15px 11px 16px/14px 11px 16px 12px;' +
      'background:var(--sp-ink2);color:var(--sp-cream);box-shadow:0 0 0 2.5px var(--sp-ink),2px 3px 0 2.5px var(--sp-ink);cursor:pointer;-webkit-tap-highlight-color:transparent}',
    PV + ' .cr-mail svg{width:22px;height:22px;fill:none;stroke:currentColor}',
    PV + ' .cr-mail.on{background:var(--sp-gold);color:var(--sp-ink)}',
    PV + ' .cr-mail .tb-b{position:absolute;top:-7px;right:-9px;min-width:20px;padding:1px 5px;box-sizing:border-box;border-radius:7px 9px 7px 8px;background:var(--sp-danger);color:#fff6e4;box-shadow:0 0 0 2px var(--sp-ink);font:700 12px/1.2 var(--sp-ui);font-style:normal;text-align:center;pointer-events:none}',
    // ---- (ronda 2, carrera-marco-v) MARCO de la Carrera en vertical. Las reglas de contenido del móvil llegan copiadas de .ph (pvClone,
    // «:root.pv.pv»); aquí, con PW (4 :not(#_)), lo que manda sobre la copia: variables del móvil, cabecera de dos niveles, tira de arriba
    // opaca, cuerpo, barra de acción (dock) y la barra de 5 apartados abajo. Nombres para los paquetes siguientes: notes/movil-aire.md §8.6.3.
    // variables del móvil (--ph-*) en la Carrera vertical, con valores fijos de teléfono estrecho (la copia de .ph las usa)
    PV + '{--ph-cap:13px;--ph-label:13px;--ph-body:15px;--ph-row:15px;--ph-btn:16px;--ph-num:18px;--ph-head:clamp(18px,5.4vw,22px);--ph-title:26px;--ph-patch:22px;--ph-hero:30px;' +
      '--sp-h-sm:44px;--sp-h-md:48px;--sp-h-lg:56px;--sp-r:12px;--sp-sh:2px 3px 0 var(--sp-ink);--ph-s1:4px;--ph-s2:8px;--ph-s3:12px;--ph-s4:16px;--ph-s5:24px;' +
      '--ph-g:var(--pv-g);--ph-gt:var(--pv-gt);--ph-gb:var(--pv-gb);--ph-hh:48px;--ph-vt:112px;--ph-fw:var(--pv-fw);--ph-ffw:var(--pv-fw);--ph-colw:var(--pv-fw);' +
      '--ph-hit-gap:10px;--ph-tab-gap:12px;--ph-strip-gap:11px;--ph-micro:12px;--ph-gap-min:8px;--ph-btn-gap:12px;--ph-card-gap:10px;--ph-pad:12px;--ph-bar:48px;--ph-tap:44px;' +
      '--ph-row-1:44px;--ph-row-h:52px;--ph-row-2:64px;--ph-row-t:36px;--ph-cta-h:56px;--ph-btn-h:48px;--ph-dock-h:calc(56px + var(--pv-gb) + 8px);--ph-fade:24px;--sp-stamp:44px}',
    PW + '{padding:var(--pv-gt) 0 0;background:linear-gradient(180deg,rgba(29,21,48,.93),rgba(29,21,48,.86) 45%,rgba(29,21,48,.8))}',
    PW + ' .cr-in{width:100%;max-width:none;height:100%;zoom:1;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto auto;grid-template-areas:"hd" "sb" "bd" "dk" "tb";gap:0;margin:0;min-height:0}',
    // cabecera: fila [‹ 44][retrato 40][escudo 40] … [sobre 44][sello 44]; debajo el nombre (1 línea) y «T1 · Liga · club» (parte por palabras)
    PW + ' .cr-head{grid-area:hd;display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;min-width:0;margin:0;padding:0 var(--pv-g) 6px}',
    PW + ' .cr-head>.sp-back{flex:none;order:0;display:inline-grid;place-items:center;width:44px;height:44px;min-width:44px;min-height:44px;margin:0;padding:0;border:0;border-radius:50%;' +
      'background:var(--sp-ink);color:var(--sp-cream);box-shadow:0 0 0 2.5px var(--sp-cream),2px 3px 0 2.5px var(--sp-ink);transform:none;filter:none}',
    PW + ' .cr-head>.sp-back>:not(svg),' + PW + ' .cr-head>.sp-back>.sp-blob{display:none}',
    PW + ' .cr-head>.sp-back>svg:not(.sp-blob){width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}',
    PW + ' .cr-head>.sp-back:is(.kf,:focus-visible){outline:none;background:var(--sp-gold);color:var(--sp-ink)}',
    PW + ' .cr-head>.pt.cr-pt{display:block;flex:none;order:1;width:40px;height:40px;border-radius:10px}',
    PW + ' .cr-head>.cr-hcr{display:flex;flex:none;order:2;margin:0;padding:0}',
    PW + ' .cr-head>.cr-hcr>:is(svg,.cw-crest,.cr-kit){width:36px;height:40px}',
    PW + ' .cr-head>.cr-mail{order:4;margin:0 0 0 auto}',
    PW + ' .cr-head>.cr-ovr{order:5;flex:none;--sp-stamp:44px;margin:0 2px 0 0;transform:rotate(-8deg)}',
    PW + ' .cr-head>.cr-mail+.cr-ovr{margin-left:6px}',
    PW + ' .cr-head>.cr-ovr:first-of-type:not(.cr-mail+*){margin-left:auto}',
    PW + ' .cr-head>.cr-ovr .sp-sc b{font-size:19px}',
    PW + ' .cr-head>.cr-title{order:3;flex:1 1 0;min-width:0;padding:0;margin:0}',
    PW + ' .cr-head:has(>.pt)>.cr-title,' + PW + ' .cr-head:has(>.cr-hcr)>.cr-title{order:9;flex:1 1 100%}',
    PW + ' .cr-title b{display:block;font-size:var(--pv-head);line-height:1.12;letter-spacing:.02em;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:break-word;transform:none;padding:0}',
    PW + ' .cr-title small{display:block;margin:2px 0 0;font:700 var(--pv-cap)/1.25 var(--sp-ui);letter-spacing:.01em;text-transform:none;color:var(--sp-gold);white-space:normal;overflow:visible;text-overflow:clip;-webkit-line-clamp:none}',
    PW + ' .cr-head:has(>.pt) .cr-title small{color:rgba(255,244,220,.82)}',
    PW + ' .cr-title small .sep{display:inline}',
    // tira de sub-pestañas: fondo opaco a todo el ancho (no se lee el 3D), desvanecido + chevrón en el borde con más, ≤ 4 que caben: segmentado
    PW + ' .cr-sub{grid-area:sb;position:relative;display:block;min-width:0;margin:0;padding:6px var(--pv-g);background:var(--sp-ink);box-shadow:0 2px 0 rgba(255,244,220,.1),0 8px 14px -6px rgba(0,0,0,.5);z-index:2}',
    PW + ' .cr-sub[hidden]{display:none}',
    PW + ' .cr-sub>.tb-k{display:none}',
    PW + ' .cr-sub .tb-row{display:flex;gap:10px;min-width:0;margin:0;padding:2px 2px;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:none;background:none;box-shadow:none;scroll-padding-inline:44px}',
    PW + ' .cr-sub .tb-row::-webkit-scrollbar{display:none}',
    PW + ' .cr-sub .tab{--sp-tbh:44px;--sp-tbs:14px;flex:0 0 auto;min-width:0;min-height:44px;height:44px;padding:0 12px;letter-spacing:.02em;transform:none}',
    PW + ' .cr-sub .tab::before{inset:3px -1px}',
    PW + ' .cr-sub .tab:not(.on):not(.kf):not(:focus-visible)::before{opacity:1;background:var(--sp-ink2)}',
    PW + ' .cr-sub .tab:is(.on,[aria-selected="true"]){color:var(--sp-kit-ink);text-shadow:var(--sp-kit-ts)}',
    PW + ' .cr-sub .tab:is(.on,[aria-selected="true"])::before{background:var(--sp-kit)}',
    PW + ' .cr-sub.cr-seg .tab{flex:1 1 0;padding:0 6px}',
    PW + ' .cr-sub.cr-mr .tb-row{-webkit-mask:linear-gradient(to right,#000 calc(100% - 44px),transparent calc(100% - 20px));mask:linear-gradient(to right,#000 calc(100% - 44px),transparent calc(100% - 20px))}',
    PW + ' .cr-sub.cr-ml .tb-row{-webkit-mask:linear-gradient(to right,transparent 20px,#000 44px);mask:linear-gradient(to right,transparent 20px,#000 44px)}',
    PW + ' .cr-sub.cr-ml.cr-mr .tb-row{-webkit-mask:linear-gradient(to right,transparent 20px,#000 44px,#000 calc(100% - 44px),transparent calc(100% - 20px));mask:linear-gradient(to right,transparent 20px,#000 44px,#000 calc(100% - 44px),transparent calc(100% - 20px))}',
    PW + ' .cr-sub.cr-ml::before,' + PW + ' .cr-sub.cr-mr::after{content:"‹";position:absolute;top:50%;left:6px;z-index:3;width:26px;height:26px;margin-top:-13px;display:grid;place-items:center;border-radius:50%;' +
      'background:var(--sp-gold);color:var(--sp-ink);box-shadow:0 0 0 2px var(--sp-ink);font:900 18px/1 var(--sp-ui);pointer-events:none}',
    PW + ' .cr-sub.cr-mr::after{content:"›";left:auto;right:6px}',
    PW + ' .cr-sub .tab .tb-b{position:static;flex:none;margin:0 0 0 6px;min-width:20px;padding:2px 6px;border-radius:8px 10px 8px 9px;background:var(--sp-ink);color:var(--sp-gold);font:800 12px/1.1 var(--sp-ui);text-shadow:none}',
    // contenido: la única zona que se desplaza; sin desvanecido de PC (el de la copia, solo con .sp-more)
    PW + ' .cr-body{grid-area:bd;min-height:0;margin:0;padding:22px var(--pv-g) 16px;scroll-padding:12px;-webkit-mask-image:none;mask-image:none}',
    PW + ' .cr-body>.card:first-child{margin-top:0}',
    // barra de acción (#crDock) encima de la barra de apartados: principal 2/3, secundario 1/3; texto en 2 líneas, nunca cortado
    PW + ' .cr-dock{grid-area:dk;display:flex;align-items:stretch;justify-content:stretch;gap:12px;margin:0;padding:8px var(--pv-g);background:linear-gradient(180deg,rgba(29,21,48,0),rgba(29,21,48,.9) 40%)}',
    PW + ' .cr-dock[hidden]{display:none}',
    PW + ' .cr-in:has(>.cr-tabs[hidden]) .cr-dock{padding-bottom:var(--pv-gb)}',
    PW + ' .cr-dock>.sp-btn{flex:2 1 0;min-width:0;max-width:none;width:auto;min-height:var(--pv-btn-h);margin:0;--sp-px:8px}',
    PW + ' .cr-dock>.sp-patch{flex:3 1 0;min-height:var(--pv-cta-h);--sp-ph:var(--pv-cta-h)}',
    PW + ' .cr-dock>:only-child{flex:1 1 100%;max-width:none;width:100%}',
    PW + ' #crBody:has(>.card.cr-lock:only-child){display:flex;flex-direction:column;justify-content:center}',
    PW + ' .cr-dock .sp-t,' + PW + ' .cr-dock .sp-s{white-space:normal;overflow:visible;text-overflow:clip;-webkit-line-clamp:none;display:block;overflow-wrap:normal;word-break:normal;hyphens:manual}',
    PW + ' .cr-dock>.sp-patch .sp-t{font-size:clamp(17px,5.2vw,22px);line-height:1.08}',
    PW + ' .cr-dock>.sp-btn:not(.sp-patch) .sp-t{font-size:clamp(14px,4vw,17px);line-height:1.1}',
    PW + ' .cr-dock>.sp-btn:not(.sp-patch) small{display:block;font-size:12px!important}',
    // con 3 botones (de baja: jornada / Ver baja / partido ½ XP) el parche no cabe en 2 líneas: secundarios más estrechos, título en 1 línea
    PW + ' .cr-dock:has(>:nth-child(3))>.sp-btn:not(.sp-patch){flex:1 1 0;--sp-px:6px}',
    PW + ' .cr-dock:has(>:nth-child(3))>.sp-patch{flex:2.2 1 0}',
    PW + ' .cr-dock:has(>:nth-child(3))>.sp-patch .sp-t{white-space:nowrap;font-size:clamp(14px,4.2vw,18px);line-height:1}',
    PW + ' .cr-dock:has(>:nth-child(3))>.sp-patch .sp-s{font-size:12px;line-height:1.05}',
    PW + ' .cr-dock>.sp-btn:not(.sp-patch) .sp-blob .sp-f>path+path,' + PW + ' .cr-dock>.sp-btn:not(.sp-patch) .sp-blob .sp-f circle{display:none}',
    // barra de los 5 apartados abajo (los de horizontal: Partido, Jugador, Club, Liga, Vida), icono 24 + rótulo 12, la activa con la mancha
    PW + ' .cr-tabs.pv-tbar{grid-area:tb;position:relative;display:block;min-height:0;margin:0;padding:4px 4px var(--pv-gb);overflow:visible;background:var(--sp-ink);box-shadow:0 -2px 0 rgba(255,244,220,.12),0 -10px 18px -8px rgba(0,0,0,.55);z-index:3}',
    PW + ' .cr-tabs.pv-tbar>.tb-k{display:none}',
    PW + ' .cr-tabs.pv-tbar .tb-row{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:0;margin:0;padding:0;overflow:visible;background:none;box-shadow:none;-webkit-mask:none;mask:none}',
    PW + ' .cr-tabs.pv-tbar .tab{position:relative;isolation:isolate;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;min-height:52px;height:auto;margin:0;padding:4px 2px 2px;' +
      'background:none;box-shadow:none;border:0;color:rgba(255,244,220,.74);font:700 12px/1.1 var(--sp-ui);letter-spacing:0;text-transform:none;text-shadow:none;transform:none;--sp-tbh:52px;--sp-tbs:12px}',
    PW + ' .cr-tabs.pv-tbar .tab::before{content:none;display:none;-webkit-mask:none;mask:none;clip-path:none;filter:none}',
    PW + ' .cr-tabs.pv-tbar .tab::after{content:none}',
    PW + ' .cr-tabs.pv-tbar .tab>svg{position:relative;z-index:1;display:block!important;width:24px;height:24px;flex:none;fill:none;stroke:currentColor}',
    PW + ' .cr-tabs.pv-tbar .tab .tb-t{position:static;display:block;max-width:100%;font:700 12px/1.1 var(--sp-ui);white-space:nowrap;overflow:visible;text-overflow:clip;letter-spacing:0;text-transform:none}',
    PW + ' .cr-tabs.pv-tbar .tab:is(.on,[aria-selected="true"]){color:var(--sp-cream)}',
    PW + ' .cr-tabs.pv-tbar .tab:is(.on,[aria-selected="true"])::before{content:"";display:block;position:absolute;z-index:0;left:50%;top:1px;right:auto;bottom:auto;inset:1px auto auto 50%;width:52px;height:32px;margin-left:-26px;' +
      'background:var(--sp-gold);border-radius:14px 18px 13px 17px/16px 13px 18px 14px;box-shadow:0 0 0 2px var(--sp-ink);transform:rotate(-4deg);opacity:1;-webkit-mask:none;mask:none;clip-path:none;filter:none}',
    PW + ' .cr-tabs.pv-tbar .tab:is(.on,[aria-selected="true"])>svg{color:var(--sp-ink)}',
    PW + ' .cr-tabs.pv-tbar .tab:is(.kf,:focus-visible){outline:none;color:var(--sp-gold)}',
    PW + ' .cr-tabs.pv-tbar .tab .dot{position:absolute;top:2px;left:calc(50% + 10px);z-index:2;width:10px;height:10px;margin:0;border-radius:50%;background:var(--sp-danger);box-shadow:0 0 0 2px var(--sp-ink)}',
    // ofertas (elegir club) / extensión con pestañas propias: la tira de arriba (pv-tstrip) en el sitio de las sub-pestañas
    PW + ' .cr-tabs.pv-tstrip{grid-area:sb;display:block;margin:0;padding:6px var(--pv-g);background:var(--sp-ink);z-index:2}',
    PW + ' .cr-tabs.pv-tstrip>.tb-k{display:none}',
    PW + ' .cr-tabs.pv-tstrip .tb-row{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding:2px;background:none;box-shadow:none}',
    PW + ' .cr-tabs.pv-tstrip .tab{flex:0 0 auto;--sp-tbh:44px;--sp-tbs:14px;min-height:44px;padding:0 12px}',
    // ticket del Partido en vertical: fichas de datos arriba (dentro del padding), escudos + rival (2 líneas como mucho) y el informe debajo
    PW + ' .cr-tk .sp-tk{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-areas:"k k" "s x" "t t";align-items:center;gap:8px 10px;height:auto;min-height:0;padding:14px 14px 18px}',
    PW + ' .cr-tk .sp-tk-main{display:contents}',
    PW + ' .cr-tk .sp-k{grid-area:k;display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;white-space:normal;overflow:visible;text-overflow:clip;-webkit-line-clamp:none;font-size:var(--pv-micro)}',
    PW + ' .cr-tk .sp-k>.pv-kc{display:inline-flex;align-items:center;min-height:24px;padding:2px 9px;border-radius:8px 11px 8px 12px;background:rgba(21,16,42,.78);color:var(--sp-cream);font:700 var(--pv-micro)/1.15 var(--sp-ui);letter-spacing:.02em;text-transform:none;white-space:nowrap}',
    PW + ' .cr-tk .sp-k>.pv-kc .sep-v{margin:0 5px}',
    PW + ' .cr-tk .sp-k>.sp-chip{align-self:center}',
    PW + ' .cr-tk .sp-tk-stub{grid-area:s;display:flex;align-items:center;gap:4px}',
    PW + ' .cr-tk .sp-tk-stub .sp-crest :is(svg,.cw-crest,.cr-kit){width:36px;height:40px}',
    PW + ' .cr-tk .sp-t{grid-area:t;min-width:0;margin:0;font-size:clamp(16px,4.7vw,20px);line-height:1.1;white-space:normal;overflow:visible;text-overflow:clip;-webkit-line-clamp:none;display:block;overflow-wrap:normal}',
    PW + ' .cr-tk .sp-tk-main>:not(.sp-k):not(.sp-t):not(.sp-s){grid-area:x;justify-self:end;margin:0}',
    PW + ' .cr-tk .sp-tk-main>.sp-s{grid-column:1/-1}',
    // pastillas de avisos del Partido (2 por fila): el rótulo entero, hasta 3 líneas (nunca «Selección: partido…»)
    PW + ' .st-chips .sp-btn .sp-t{display:block;-webkit-line-clamp:none;overflow:visible;text-overflow:clip;overflow-wrap:normal;font-size:14px;line-height:1.12}',
    PW + ' .st-chips{gap:10px}',
    PW + ' .st-chips .sp-btn{min-height:48px;--sp-h:48px}',
    // «?» de una tarjeta con sello: asoma por encima (nunca encima de la primera línea)
    PW + ' .card>.cr-q{top:-24px}',
    PW + ' .cr-pcard{grid-template-columns:minmax(0,1fr)}',   // (atributos en una columna: el nombre entero junto a su número)
    PW + ' #crBody .card.ph-decp>.cr-q{top:-22px!important}',
    PW + ' #crBody .card.ph-decp>h3:first-child{margin-right:52px}',
    // secundarios del cuerpo (Simular, Ver torneo, Mirar, Ver los 6…): 48, dos por fila
    PW + ' .cr-next>.acts.cr-go{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    PW + ' .cr-next>.acts.cr-go>.sp-btn{min-height:48px;max-width:none;min-width:0}',
    PW + ' .cr-next>.acts.cr-go>.sp-btn .sp-t{white-space:normal;overflow:visible;text-overflow:clip;-webkit-line-clamp:none;display:block;font-size:clamp(14px,4.2vw,17px);line-height:1.1}',
    // informe del rival (botón del ticket): «Informe» y su ficha caben junto a los escudos; si no, la ficha baja debajo
    PW + ' .cr-tk .cr-est-b{max-width:100%;height:auto;min-height:44px;padding:4px 10px}',
    PW + ' .cr-tk .cr-est-b .sp-l{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:2px 8px}',
    PW + ' .cr-tk .cr-est-b .sp-t{font-size:15px;white-space:nowrap;overflow:visible}',
    PW + ' .cr-tk .cr-est-b .sp-chip{font-size:12px;white-space:nowrap;overflow:visible;max-width:none}',
    PW + ' .cr-tk{height:auto;min-height:0}',
    // Estrellas, fin de semana: una fila por concurso apilada (nombre + estado / marca / botones de 48 en fila de 2 / podio)
    PW + ' .as-event .as-row.as-rph{grid-template-columns:minmax(0,1fr);grid-template-areas:"t" "m" "a" "p";gap:4px 0;padding:8px 10px}',
    PW + ' .as-rph>.as-rt{flex-wrap:wrap}',
    PW + ' .as-rph>.as-rt>.as-rn{white-space:normal;overflow:visible;text-overflow:clip}',
    PW + ' .as-rph>.acts.as-acts{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 2px}',
    PW + ' .as-rph>.acts.as-acts>.sp-btn{flex:1 1 0;min-height:48px;height:auto;--sp-h:48px;max-width:none}',
    PW + ' .as-rph>.as-pod{flex-wrap:wrap;overflow:visible}',
    // lesión (Jugador › Estado): Volver antes / Fisio en fila de 2 de 56, la letra pequeña entera
    PW + ' .inj .acts{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
    PW + ' .inj .acts>.sp-btn{min-height:56px;max-width:none;min-width:0}',
    PW + ' .inj .acts .sp-s,' + PW + ' .inj .acts .sp-t{white-space:normal;overflow:visible;text-overflow:clip;-webkit-line-clamp:none;display:block}',
    PW + ' .inj .acts .sp-t{font-size:15px;line-height:1.08}',
    PW + ' .inj .acts .sp-s{font-size:12px;line-height:1.15}',
    PW + ' .card.inj>h3{font-size:14px}',
    // datos clave/valor (.fact) por línea: «Partidos ··· 10» (sin cajas de dos pisos)
    PW + ' #crBody .fact{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin:8px 0}',
    PW + ' #crBody .fact>div{display:flex;align-items:baseline;justify-content:space-between;gap:12px;min-width:0;min-height:40px;padding:6px 12px;box-sizing:border-box}',
    PW + ' #crBody .fact>div>small{flex:1 1 auto;min-width:0;margin:0;font-size:13px;white-space:normal}',
    PW + ' #crBody .fact>div>b{flex:none;max-width:60%;margin:0;text-align:right;font-size:15px;white-space:normal}',
    // hojas de la Carrera en vertical (.pv-sheet de VB.Splat.sheet): suelo de letra 12 en las fichas del informe del rival
    ':root.pv:not(#_):not(#_):not(#_):not(#_) #spSheets .pv-sheet :is(.cr-ests-kv,.sp-kv) .sp-chip{font-size:12px}',
    // Faro (y mentor) plegado: una tira de una línea [cara 32][título][Ver]; la escena entera, en hoja (pvMentor)
    PW + ' .cw-mentor.cw-fold{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;min-height:56px;margin:0 0 12px;padding:6px 6px 6px 10px;cursor:pointer}',
    PW + ' .cw-mentor.cw-fold>div:not(.acts){display:contents}',
    PW + ' .cw-mentor.cw-fold :is(.cw-who,.cw-line,.cw-more){display:none}',
    PW + ' .cw-mentor.cw-fold>.acts{display:none}',
    PW + ' .cw-mentor.cw-fold>:first-child{width:36px;height:36px;flex:none}',
    PW + ' .cw-mentor.cw-fold h3{grid-column:2;margin:0;font-size:var(--pv-body);line-height:1.2;white-space:normal;overflow:visible;text-overflow:clip}',
    PW + ' .cw-mentor.cw-fold .cw-pv{grid-column:3;min-width:64px;min-height:44px;margin:0;padding:0 14px;border-radius:12px 15px 11px 16px;background:var(--sp-gold);color:var(--sp-ink);box-shadow:0 0 0 2px var(--sp-ink),2px 3px 0 2px var(--sp-ink);' +
      'font:800 14px/1 var(--sp-ui);letter-spacing:.02em;text-transform:none;text-shadow:none}',
    // ==== (ronda 2, carrera-jugador-club-v) Jugador, Club, selección, cesiones, traspasos y plan en VERTICAL. notes/movil-aire.md §8.6.4.
    // Componentes de .ph de index.html que la copia no trae (no llevan #career): clave/valor de UNA columna, rejilla 1 → 2 desde 390, sin el sello repetido
    PW + ' .ph-kv{display:grid;grid-template-columns:minmax(0,1fr);margin:4px 0 10px;padding:0;overflow:hidden;background:var(--sp-ink);color:var(--sp-cream);' +
      'border-radius:12px 14px 12px 16px/14px 12px 16px 12px;box-shadow:0 0 0 2.5px rgba(255,244,220,.2),3px 4px 0 2.5px var(--sp-ink)}',
    PW + ' .ph-kv>*{display:flex;align-items:baseline;justify-content:space-between;gap:12px;min-width:0;min-height:40px;margin:0;padding:9px 12px;box-sizing:border-box;border-bottom:1px solid rgba(255,244,220,.14)}',
    PW + ' .ph-kv>:last-child{border-bottom:0}',
    PW + ' .ph-kv>*>.k{flex:none;margin:0;font:700 12px/1.2 var(--sp-ui);letter-spacing:.05em;text-transform:uppercase;color:var(--sp-gold);white-space:nowrap}',
    PW + ' .ph-kv>*>.v{flex:0 1 auto;min-width:0;margin:0;font:600 14px/1.25 var(--sp-ui);font-variant-numeric:tabular-nums;text-align:right;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:normal}',
    PW + ' .ph-kv>.w>.v{padding:0}',
    PW + ' .ph-kv .cr-dots{display:inline-flex;gap:6px;vertical-align:middle}',
    PW + ' .ph-kv .cr-dot{width:18px;height:18px}',
    PW + ' .ph-grid2{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;align-items:stretch}',
    '@media (min-width:385px){' + PW + ' .ph-grid2{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    PW + ' .ph-dup,' + PW + ' .ph-dup-t{display:none}',
    // el sello de una tarjeta con «?» arriba a la derecha no pasa por debajo del «?» (partía «Minutos y salida ◆ Tranquilo» bajo el círculo)
    PW + ' .card:has(>.cr-q)>h3:first-child{margin-right:56px}',
    // Jugador › Estado: el «?» de Estado físico, fuera de la franja amarilla (pvAfter lo saca del h3); la fila del plan con su botón
    PW + ' #crBody .card.inj>.cr-q.cr-qo{position:absolute;top:-24px;right:-6px}',
    PW + ' #crBody .card.cdv-plan>p.muted{margin-bottom:6px}',
    // Plan / pedir puesto con la lista abierta: la ✕ arriba a la derecha junto al «?» (antes, sola en su fila)
    // (la tarjeta es flex en .ph: sello · «?» · ✕ en la fila del título; «Elegir plan» / «Pedir cambio» bajan a su fila, debajo del texto)
    PW + ' #crBody .card:is(.cdv-plan,.cdv-pos)>h3:first-child{margin-right:0}',
    PW + ' #crBody .card:is(.cdv-plan,.cdv-pos):has(>.acts>.cdv-x)>h3:first-child{flex:1 1 0}',   // (lista abierta: sello · «?» · ✕ en una fila; el sello parte en 2)
    PW + ' #crBody .card:is(.cdv-plan,.cdv-pos)>.acts.cdv-ha:not(:has(>.cdv-x)){flex:1 1 100%;order:4;justify-content:flex-start;margin:4px 0 0}',
    PW + ' #crBody .card:is(.cdv-plan,.cdv-pos)>.acts.cdv-ha:not(:has(>.cdv-x))>.sp-btn{min-height:48px}',
    // Jugador › Firma: tarjetas planas a todo el ancho (2 desde 390), nombre en una línea y su dato; el gesto en rejilla 2×2 de 48
    PW + ' .cr-sigp .cr-sigg{margin:6px 0 14px}',
    PW + ' .cr-sigp .cr-sgc{width:100%;min-height:60px;box-sizing:border-box}',
    PW + ' .cr-sigp .cr-sgc>b{white-space:normal;overflow:visible;text-overflow:clip;font-size:16px;line-height:1.1}',
    PW + ' .cr-sigp .cr-sgc>small{white-space:normal;overflow:visible;text-overflow:clip;font-size:13px}',
    PW + ' .cr-sigp .cr-sgg{display:block}',
    PW + ' .cr-sigp .cr-sgg>label{display:block;margin:0 0 8px;font:700 13px/1.2 var(--sp-ui)}',
    PW + ' .cr-sigp .cr-sgg>.seg{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0}',
    PW + ' .cr-sigp .cr-sgg>.seg>button{min-width:0;min-height:48px;margin:0;padding:4px 8px;white-space:normal;line-height:1.1;font-size:15px}',
    // insignias: una columna (también a 390-412: en dos, la descripción partía en 4-5 líneas de 2 palabras); nombre + estado en la primera línea y la descripción debajo, sin «|» sueltos
    PW + ' .bdg{grid-template-columns:minmax(0,1fr);gap:10px}',
    PW + ' .bd{min-height:64px;padding:10px 12px;align-items:flex-start;text-align:left}',
    PW + ' .bd>span:last-child{min-width:0;font-size:13px;line-height:1.3}',
    PW + ' .bd strong{margin-right:6px;font-size:15px}',
    PW + ' .bd .sep{display:block;height:0;overflow:hidden}',
    PW + ' .card>.cr-q+.bdg{margin-top:36px}',
    // Jugador › Ropa: «Vestuario ›» va al dock (renderLook con VERT()); la fila: colores · «67/155 · 2 nuevos» / «En pista · Tupé» · «?»
    PW + ' .cr-lookp .cr-lkr{flex-wrap:nowrap}',
    PW + ' .cr-lookp .cr-lkn{flex:1 1 0;min-width:0;white-space:normal}',
    PW + ' .cr-lookp .cr-lkn>small{white-space:normal;overflow:visible;text-overflow:clip;margin-top:2px}',
    // Club › Compañero / Plantilla: «Elegir» arriba a la derecha junto al nombre; las fichas y la frase a todo el ancho debajo
    PW + ' .mate{position:relative;display:block;padding:12px 0}',
    PW + ' .mate>div>.cr-mn{display:flex;align-items:center;min-height:44px;margin:0 104px 4px 0;line-height:1.15}',
    PW + ' .mate>.sp-btn{position:absolute;top:12px;right:0;min-height:44px;margin:0}',
    PW + ' .mate>div>.cr-mn{margin-bottom:12px}',
    PW + ' .card>.cr-q+.mate{margin-top:26px}',
    PW + ' .cr-matep .cr-mth{align-items:flex-start}',
    // Club › Contrato / traspaso: la tira de la renovación sin apretar (el rol en 2 líneas, cifras centradas)
    PW + ' .ln-st.ph-strip>*{padding:6px 4px}',
    PW + ' .ln-st .sp-hn{font-size:15px!important;line-height:1.1}',
    PW + ' .ln-st .sp-hl{font-size:12px;white-space:normal;line-height:1.15}',
    PW + ' .ln-ask .ln-ak{font-size:15px;line-height:1.3}',
    PW + ' .ln-ask .ln-ac{font-size:13px;line-height:1.3}',
    // Club › Ofertas / cesiones: escudo + nombre corto (y el largo debajo), datos con wrap y «Ir cedido» debajo a la derecha
    PW + ' .ln-o>.row{align-items:flex-start;flex-wrap:wrap;gap:8px 12px}',
    PW + ' .ln-o>.row>.grow{flex:1 1 0;min-width:0}',
    PW + ' .ln-o>.row>.acts{flex:1 0 100%;display:flex;justify-content:flex-end;margin:0}',
    PW + ' .ln-o>.row>.acts>.sp-btn{flex:0 0 auto;width:auto;min-width:150px;max-width:none;min-height:48px}',
    PW + ' .ln-o .ln-om .ln-l{display:block}',
    PW + ' .ln-o .ln-om .tag{display:inline-block;margin:4px 0 0 0;white-space:nowrap}',
    PW + ' .ln-o .ln-om .sep{display:inline}',
    PW + ' .ln-ph .ln-why{font-size:13px}',
    PW + ' .ln-on6>.cr-q+.row{margin-top:14px}',
    PW + ' .ln-on6 .ln-on{padding-right:20px}',
    // Liga › Clubes › ficha / rencor: [‹ 44][escudo 48][nombre corto + «liga · año · apodo»][1r · 9 pts]; fichas que parten (sin cortar la sede)
    PW + ' .cw-cph .cw-chr{display:grid;grid-template-columns:44px 48px minmax(0,1fr) auto;align-items:center;gap:10px}',
    PW + ' .cw-cph .cw-chr>:is(svg,.cw-crest,.cr-kit){width:48px!important;height:48px!important}',
    PW + ' .cw-cph .cw-cn{font-size:clamp(17px,5vw,20px)!important;line-height:1.1;white-space:normal;overflow:visible;text-overflow:clip}',
    PW + ' .cw-cph .cw-ck{font-size:13px;line-height:1.25;white-space:normal;overflow:visible;text-overflow:clip}',
    PW + ' .cw-cph .cw-cs>b{font-size:24px}',
    PW + ' .cw-cph .cw-cs>small{font-size:12px;white-space:nowrap}',
    PW + ' .cw-cph .cw-chips{display:flex;flex-wrap:wrap;gap:6px;white-space:normal;overflow:visible}',
    PW + ' .cw-cph .cw-chips>.chip{margin:0}',
    PW + ' .cw-cph .cw-bond{white-space:normal;overflow:visible;text-overflow:clip}',
    PW + ' .cw-cph .cw-nick{font-size:13px;white-space:normal;overflow:visible;text-overflow:clip}',
    // Club › Selección: bandera de 36 en la franja; tabla con cabecera de 12 y la fila del partido entera; el bocadillo no pisa lo de debajo
    // (franja: [bandera 36][ESPAÑA][Titular] … [?] y «Confianza 62» debajo, bajo el nombre, si no cabe en la fila)
    PW + ' .card.nt-strip{padding:4px 10px}',
    PW + ' .nt-strip .nt-sr{flex-wrap:wrap;row-gap:0;white-space:normal}',
    PW + ' .nt-strip .nt-sr>:is(.cr-kit,svg){width:36px!important;height:36px!important}',
    PW + ' .nt-strip .nt-sr>.cr-q{order:1;margin-left:auto}',
    PW + ' .nt-strip .nt-sr>.nt-tr{order:2;flex:1 1 100%;margin:-6px 0 6px;padding-left:46px;font-size:13px}',
    PW + ' #crBody .card:has(>.nt-foot) th{font-size:12px}',
    PW + ' #crBody .nt-q td.club{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.2}',
    PW + ' #crBody .nt-q :is(td,th):not(.club):not(.l){width:1%;white-space:nowrap}',
    PW + ' #crBody .card.x-go>.acts:has(>[data-act="nt-simall"]){margin:10px 0 22px}',
    // Vida › Vitrina (también el palmarés de la selección): la categoría encima de su fila y los trofeos en 2 columnas (3 desde 390)
    PW + ' .tc-ph .tc-pg.empty{display:block;margin:0 0 12px}',
    PW + ' .tc-ph .tc-pg.empty>h4.tc-g,' + PW + ' .tc-ph .tc-pg>h4.tc-g{position:static;height:auto;margin:0 0 6px;padding:0;background:none;font-size:13px;line-height:1.2}',
    PW + ' .tc-ph .tc-g small{font-size:12px}',
    PW + ' .tc-ph .tc-pr,' + PW + ' .tc-ph .tc-pg.empty .tc-pr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 8px}',
    '@media (min-width:385px){' + PW + ' .tc-ph .tc-pr,' + PW + ' .tc-ph .tc-pg.empty .tc-pr{grid-template-columns:repeat(3,minmax(0,1fr))}}',
    PW + ' .tc-ph .tc-pg.empty button.tc-slot{width:auto;min-height:44px;padding:2px 0 4px;justify-content:flex-start}',
    PW + ' .tc-ph .tc-n{font-size:13px}'
  ].concat(PV_LV(), PV_FL()).join('\n');
  /** (ronda 2, carrera-liga-vida-v) Mensajes, Liga, Vida, Palmarés, premios y Vitrina de Estrellas en VERTICAL. notes/movil-aire.md §8.6.5.
   *  Prefijo PW (gana a la copia de .ph); W(cv) = la vista concreta (#crBody[data-cv]; con «-» al final, por prefijo). */
  function PV_LV() {
    var W = function (cv) { return PW + ' #crBody[data-cv' + (cv.slice(-1) === '-' ? '^="' : '="') + cv + '"]'; };
    var NOCUT = 'white-space:normal!important;overflow:visible!important;text-overflow:clip!important';
    return [
      // ---- Mensajes › Redes: los 3 tonos en una fila de 64 (sin tope de alto), efectos en fichas que no se parten («Entrenador ▼» entero)
      PW + ' .st-wph .acts.st-acts>.sp-btn{max-height:none;min-height:64px!important;padding:6px 6px;overflow:visible}',
      PW + ' .st-wph .acts.st-acts>.sp-btn small{display:flex;flex-wrap:wrap;justify-content:center;gap:0 6px;font-size:12px;line-height:1.25}',
      PW + ' .st-wph .acts.st-acts>.sp-btn small>:is(.st-up,.st-dn){white-space:normal;overflow-wrap:normal}',
      PW + ' .st-wph .st-posts p{font-size:15px;line-height:1.35}',
      PW + ' .st-wph .st-posts .muted{font-size:13px}',
      // ---- Mensajes › Bandeja: avatar de 40, «T1 J4» a 12 en su columna
      W('inbox') + ' .st-av{width:40px;height:40px;min-width:40px}',
      // ---- Liga › Tabla: rejilla fija «# · escudo 24 · nombre (hasta 2 líneas, por palabras) · PJ G P Pts» de 28, escudo siempre a la izquierda
      W('league-table') + ' table{table-layout:fixed;width:100%}',
      W('league-table') + ' thead th:first-child{width:30px}',
      W('league-table') + ' thead th:not(.l){width:28px;padding-left:0;padding-right:0;text-align:center}',
      W('league-table') + ' thead th:last-child{width:34px}',
      W('league-table') + ' td:not(.club):not(.l){padding-left:0;padding-right:0;text-align:center}',
      W('league-table') + ' td.l{padding:0 0 0 8px}',
      W('league-table') + ' td.club{white-space:nowrap;padding:0 4px 0 2px}',
      W('league-table') + ' td.club>:is(svg,.cw-crest,.cr-kit){width:24px!important;height:24px!important;margin:0 6px 0 0;vertical-align:middle}',
      W('league-table') + ' td.club>button.cw-tl-b{display:inline-flex;align-items:center;width:calc(100% - 30px);min-height:44px;margin:0;padding:2px 0;vertical-align:middle;' +
        'line-height:1.15;text-align:left;white-space:normal;overflow-wrap:normal}',
      // (la cabecera pegada tapa también los 22 px de aire del cuerpo: antes asomaba media fila por encima)
      W('league-table') + ' table thead th{top:-22px;box-shadow:0 -12px 0 var(--sp-ink)}',
      W('league-table') + '>.card>h3{position:relative;z-index:5}',   // (la sombra de la cabecera pegada no tapa el rótulo de encima mientras no se ha desplazado)
      W('league-table') + ' tbody tr.me td{font-weight:800}',
      // ---- Liga › Jornadas: el rival entero (nombre corto, hasta 2 líneas), «Próximo» como ficha, Jefe como ficha de 12; sin resultado = apagada
      W('league-cal') + ' .cal-r{grid-template-columns:2.6em minmax(0,1fr) auto;min-height:44px;padding:4px 10px}',
      W('league-cal') + ' .cal-r>span:nth-child(2){display:flex;align-items:center;gap:8px;' + NOCUT + ';line-height:1.2}',
      W('league-cal') + ' .cal-r>span:nth-child(2)>:is(svg,.cw-crest-m,.cr-kit){flex:none;margin:0}',
      W('league-cal') + ' .cal-r>span:last-child{white-space:nowrap}',
      W('league-cal') + ' .cal-r.next>.muted:last-child{padding:3px 8px;border-radius:8px 10px 8px 11px;background:var(--sp-ink);color:var(--sp-gold);font:800 12px/1.2 var(--sp-ui);text-transform:uppercase;letter-spacing:.04em}',
      W('league-cal') + ' .cal-r:not(.next):not(:has(.res))>span:nth-child(2){opacity:.82}',
      W('league-cal') + ' .cal-r .st-cal-tag{font-size:12px}',
      // ---- Liga › Noticias: titular a 15 (nombres cortos, marcadores sin partir: newsT en career-world-ui), «T1 J4» a 12
      W('league-news') + ' .cw-nb b{font-size:15px;line-height:1.3}',
      W('league-news') + ' .cw-nb small{font-size:12px}',
      W('league-news') + ' .cw-nb .nw{white-space:nowrap}',
      // ---- Liga › Clubes y Tabla: el selector «‹ España · Hiperliga 2 ›» en dos líneas equilibradas si no cabe (nunca «Hiperliga / 2 · 12»)
      // (ronda final) con dos líneas («España · / Hiperliga 2») la cinta se queda corta: 1.2 de interlineado y 4 px arriba y abajo
      PW + ' .cr-lgp button.cr-lgp-v{font-size:clamp(15px,4.4vw,18px);line-height:1.2;padding-top:4px;padding-bottom:4px;text-wrap:balance}',
      PW + ' .cr-lgp-v .cr-lgp-n{font-size:12px}',
      W('league-clubs') + ' .cw-row.cw-rph{min-height:52px}',
      W('league-clubs') + ' .cw-rph .cw-rnm{white-space:normal;line-height:1.1}',
      W('league-clubs') + ' .cw-rph .cw-rs{white-space:nowrap}',
      // ---- Premios (Liga › Premios y Datos): pestañas en 3+2 (rótulos enteros), fila [puesto con la flecha debajo][nombre y club en 2 líneas][nota]
      PW + ' .cpr-phb{align-items:flex-start}',
      PW + ' .cpr-phb>.cpr-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}',
      PW + ' .cpr-phb>.cpr-seg button{min-width:0;min-height:44px;padding:0 4px;white-space:nowrap;font-size:14px}',
      PW + ' .cpr-tph .cpr-row{grid-template-columns:34px minmax(0,1fr) auto;grid-template-rows:auto auto;align-items:center;gap:0 10px;min-height:56px;padding:6px 12px 6px 8px}',
      PW + ' .cpr-tph .cpr-row>.cpr-rk{grid-column:1;grid-row:1;align-self:end;text-align:center}',
      PW + ' .cpr-tph .cpr-row>.cpr-tr{grid-column:1;grid-row:2;align-self:start;font-size:12px;line-height:1.1;text-align:center}',
      PW + ' .cpr-tph .cpr-row>.cpr-nm{grid-column:2;grid-row:1/3;display:block;min-width:0}',
      PW + ' .cpr-tph .cpr-nm b{display:block;max-width:none;font-size:16px;line-height:1.15;' + NOCUT + '}',
      PW + ' .cpr-tph .cpr-nm small{display:block;margin-top:2px;font-size:13px;line-height:1.2;' + NOCUT + '}',
      PW + ' .cpr-tph .cpr-row>.cpr-v{grid-column:3;grid-row:1/3}',
      PW + ' .cpr-tph .cpr-row.cpr-gap{min-height:18px}',
      // ---- Palmarés › Vitrina y Estrellas › Vitrina: 3 columnas también a 360 (icono 44, nombre entero en 2 líneas)
      PW + ' .tc-ph .tc-pr,' + PW + ' .tc-ph .tc-pg.empty .tc-pr{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 10px}',
      PW + ' .tc-ph .tc-n{font-size:13px;line-height:1.2;overflow-wrap:normal;hyphens:auto}',
      // ---- Palmarés › Temporadas: los totales de la carrera, uno por línea (sin «|» sueltos al final de la línea)
      PW + ' p.cr-tot .sep-v{display:block;width:auto;height:4px;margin:0;overflow:hidden;background:none}',
      PW + ' p.cr-tot .sep-v::before,' + PW + ' p.cr-tot .sep-v::after{content:none}',
      // ---- Palmarés › Ajustes: rótulo + «?» arriba, el selector a todo el ancho (2×2 con 4 opciones), la frase de la elegida debajo
      PW + ' .cr-orow{grid-template-columns:minmax(0,1fr) 44px;grid-template-areas:"l q" "s s" "h h";row-gap:8px;padding:10px 0}',
      PW + ' .cr-orow:not(:has(>.cr-q)){grid-template-areas:"l l" "s s" "h h"}',
      PW + ' .cr-orow>.seg{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:8px}',
      PW + ' .cr-orow>.seg:has(>:nth-child(4)){grid-template-columns:1fr 1fr}',
      PW + ' .cr-orow>.seg>button{min-width:0;min-height:44px;padding:0 6px;font-size:15px;' + NOCUT + '}',
      PW + ' .cr-orow>.cr-oh{font-size:13px;line-height:1.3;' + NOCUT + '}',
      W('honors-opts') + ' .acts>[data-act="switch"]{min-height:64px}',
      W('honors-opts') + ' .acts>[data-act="switch"] :is(.sp-t,.sp-s){white-space:normal}',
      // ---- Palmarés › Cifras: cada temporada como tarjeta («T1 · Voley Sanroqueño» arriba; Puesto · PJ · PG · Puntos · Nota con su rótulo debajo)
      PW + ' .ss-stph .ss-hr{display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
      PW + ' .ss-stph .ss-hr>b{flex:1 1 auto;min-width:0}',
      PW + ' .ss-stph .sp-tbl{position:relative;overflow:visible}',
      PW + ' .ss-stph .sp-tbl-all{position:static!important;display:flex;width:100%;max-width:none;min-height:44px;margin:10px 0 0;transform:none}',
      PW + ' .ss-stph .sp-tbl table,' + PW + ' .ss-stph .sp-tbl tbody{display:block;width:100%}',
      PW + ' .ss-stph .sp-tbl thead{display:none}',
      PW + ' .ss-stph .sp-tbl tbody tr{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px 4px;margin:0 0 8px;padding:10px 8px;border-radius:12px 14px 12px 16px;background:rgba(255,244,220,.08)}',
      PW + ' .ss-stph .sp-tbl tbody tr.sp-me{background:rgba(255,203,61,.14);box-shadow:inset 0 0 0 2px rgba(255,203,61,.5)}',
      PW + ' .ss-stph .sp-tbl tbody td{display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:0;background:none;text-align:center;font:700 15px/1.15 var(--sp-ui);' + NOCUT + '}',
      PW + ' .ss-stph .sp-tbl tbody td.ph-hide{display:flex!important}',
      PW + ' .ss-stph .sp-tbl tbody td.ss-c{grid-column:1/-1;flex-direction:row;justify-content:flex-start;gap:8px;font:600 15px/1.2 var(--sp-ui);text-align:left}',
      PW + ' .ss-stph .sp-tbl tbody td:not(.ss-c)::after{display:block;margin-top:3px;font:700 12px/1 var(--sp-ui);letter-spacing:.03em;text-transform:uppercase;color:var(--sp-gold)}',
      PW + ' .ss-stph .sp-tbl tbody td:nth-child(2)::after{content:"Puesto"}',
      PW + ' .ss-stph .sp-tbl tbody td:nth-child(3)::after{content:"PJ"}',
      PW + ' .ss-stph .sp-tbl tbody td:nth-child(4)::after{content:"PG"}',
      PW + ' .ss-stph .sp-tbl tbody td:nth-child(5)::after{content:"Puntos"}',
      PW + ' .ss-stph .sp-tbl tbody td:nth-child(6)::after{content:"Nota"}',
      // ---- Vida › Fama: la celebración con su ficha debajo si no cabe (antes «Se / desbloquea / con la fama» en una columna de 3 cm); el «?» no pisa «Elegida»
      W('life-fame') + ' .card>.lf-item{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px}',
      W('life-fame') + ' .card>.lf-item>div{flex:1 1 170px}',
      W('life-fame') + ' .card>.lf-item>.tag{flex:none;margin-left:auto;white-space:nowrap}',
      W('life-fame') + ' .card>.cr-q+.lf-item{margin-top:30px}',
      // ---- Vida › Tienda: el nombre en letra de cuerpo de 15 (no en versalitas de 3 líneas), «Nv 0/3» como ficha, precio de 44 × 88
      W('life-shop') + ' .lf-item>div>b{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;font:700 15px/1.2 var(--sp-ui);letter-spacing:0;text-transform:none;' + NOCUT + '}',
      W('life-shop') + ' .lf-item>div>b>span{' + NOCUT + '}',
      W('life-shop') + ' .lf-item>div>b>.lf-nv{flex:none;padding:2px 7px;border-radius:7px 9px 7px 10px;background:rgba(255,203,61,.16);font:800 12px/1.2 var(--sp-ui);font-style:normal;white-space:nowrap}',
      W('life-shop') + ' .lf-item>div>small{font-size:13px;line-height:1.3;' + NOCUT + '}',
      W('life-shop') + ' .lf-item>.sp-btn:not(.sp-patch){min-width:88px!important;height:44px;padding:0 10px}',
      // ---- Vida › Logros: tarjeta de 3 líneas a todo el ancho (título + premio a la derecha / descripción / barra con «1/5» al final)
      W('life-goals') + ' .lf-ach{grid-template-columns:minmax(0,1fr);gap:8px}',
      W('life-goals') + ' .lf-a:not(.done){display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"t r" "d d" "b n";align-items:center;gap:4px 12px;padding:10px 12px}',
      W('life-goals') + ' .lf-a:not(.done)>b{grid-area:t;font-size:15px}',
      W('life-goals') + ' .lf-a:not(.done)>small{grid-area:d;margin:0;font-size:13px;line-height:1.3;' + NOCUT + '}',
      W('life-goals') + ' .lf-a:not(.done) .lf-gp,' + W('life-goals') + ' .lf-a:not(.done) .lf-gp>small{display:contents}',
      W('life-goals') + ' .lf-a:not(.done) .lf-gp>.bar{grid-area:b;margin:0}',
      W('life-goals') + ' .lf-a:not(.done) .lf-gn{grid-area:n;font:700 13px/1.2 var(--sp-ui);color:rgba(255,244,220,.85);white-space:nowrap;text-align:right}',
      W('life-goals') + ' .lf-a:not(.done) .lf-gs{display:none}',
      W('life-goals') + ' .lf-a:not(.done) .lf-gr{grid-area:r;font:800 13px/1.2 var(--sp-ui);color:var(--sp-gold);white-space:nowrap}',
      W('life-goals') + ' .card.lf-gph>.cr-q+.lf-ach{margin-top:18px}',
      // ---- Vida › Camino: rejilla de niveles de 5 columnas con casillas de 56 (antes una tira que se desplazaba de lado)
      W('life-pass') + ' .ss-track.ss-hz{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;overflow:visible;margin:12px 0 0;padding:0;-webkit-mask-image:none;mask-image:none}',
      W('life-pass') + ' .ss-track.ss-hz>li{display:flex;flex-direction:column;align-items:center;justify-content:center;width:auto;min-width:0;height:56px;min-height:56px;margin:0;padding:0 2px;box-sizing:border-box;border-radius:10px 14px 9px 13px/13px 9px 14px 10px}',
      W('life-pass') + ' .ss-track.ss-hz>li>b{font:400 16px/1 var(--sp-pop)}',
      W('life-pass') + ' .ss-track.ss-hz>li>small{font-size:12px;line-height:1.1}',
      W('life-pass') + ' .ss-track.ss-hz>li::before,' + W('life-pass') + ' .ss-track.ss-hz>li::after{display:none}'
    ];
  }
  /** (ronda 2, carrera-flujo-v) Crear jugador y ofertas en VERTICAL (prefijo PW, gana a la copia de .ph). notes/movil-aire.md §8.6.6.
   *  Crear: Playa | Pista en la cabecera (sin el small), [Nombre][Dorsal −/+] en una fila, Dificultad en 4, País, Puntos, Inicio, Rol / Puesto en
   *  rejilla de 2, explicación plegada (pvFlow, «Ver más»), reglas, aspecto; abajo «Falta: tu nombre» en su línea y el parche a todo el ancho.
   *  Ofertas: cabecera del club (escudo 40 + nombre corto a 22 en 2 líneas + nombre oficial pequeño + estrellas), cifras en 2×2, fichas
   *  Rencor / Estilo / Compañero que parten + «i» (la ficha entera, en hoja), duración en 3 casillas de 56 con la cifra grande. */
  function PV_FL() {
    var CH = PW + ' .cr-in:has(>.cr-body>.cf)>.cr-head', CF = PW + ' #crBody[data-cv="create"]', OF = PW + ' .card.offer-full';
    var NOCUT = 'white-space:normal!important;overflow:visible!important;text-overflow:clip!important';
    return [
      // ---- crear: selector Playa | Pista a todo el ancho bajo el título (con el punto lima de «guardada»)
      CH + '>.cr-cmode{order:10;flex:1 1 100%;display:flex;flex-wrap:nowrap;gap:12px;width:auto;margin:6px 0 2px;justify-self:auto}',
      CH + '>.cr-cmode>button{position:relative;flex:1 1 0;min-width:0;height:44px;min-height:44px;padding:0 8px;font-size:15px;white-space:nowrap}',
      CH + '>.cr-cmode .cm-sv{position:absolute;top:-3px;right:-3px;width:12px;height:12px;border-radius:50%;background:var(--sp-lime,#b6f03c);box-shadow:0 0 0 2px var(--sp-ink)}',
      CF + ' .cf{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-auto-flow:row;gap:10px;align-items:stretch;padding:0 0 12px}',
      CF + ' .cf-col{display:contents}',
      CF + ' .cf-col>div{order:10;grid-column:1/-1;min-width:0;margin:0;padding:12px}',
      CF + ' .cf-col>div:has(>#crName){order:1;grid-column:1}',
      CF + ' .cf-col>div:has(>.stp){order:2;grid-column:2;display:block}',
      CF + ' .cf-col>div:has(>.stp)>label{margin:0 0 6px}',
      CF + ' .cf .stp{display:flex;align-items:center;justify-content:flex-start;gap:6px;margin:0}',
      CF + ' .cf .stp b{font-size:22px;min-width:2ch;text-align:center}',
      CF + ' .cf-col>div:has(>.diffs){order:3;grid-row:auto}',
      CF + ' .cf .roles.diffs{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}',
      CF + ' .cf label:has(>.cr-q){margin-bottom:20px}',
      CF + ' .cf .roles.diffs button{height:44px;min-height:44px;padding:0 6px;font-size:14px;white-space:nowrap;text-align:center}',
      CF + ' .cf .roles.diffs button small{display:none}',
      CF + ' .cf .dh{margin:8px 0 0;font-size:var(--pv-cap);line-height:1.35;display:block}',
      CF + ' .cf-col>div:has(>.cf-cc){order:4}',
      CF + ' .cf-col>div:has([data-act="pts6"]){order:5;display:flex;align-items:center;gap:12px}',
      CF + ' .cf-col>div:has([data-act="pts6"])>label{flex:1 1 auto;margin:0}',
      CF + ' .cf-col>div:has([data-act="pts6"])>.seg{flex:none;display:flex;gap:10px}',
      CF + ' .cf-col>div:has([data-act="pts6"])>.seg button{width:52px;min-width:52px}',
      CF + ' .cf-col>div:has([data-act="pro-start"]){order:6}',
      CF + ' .cf-col>div:has(>.roles:not(.diffs)):not(:has([data-act="pro-start"])){order:7}',
      CF + ' .cf .roles:not(.diffs):not(:has([data-act="pro-start"])){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
      CF + ' .cf .roles:not(.diffs) button{min-height:56px;padding:6px 10px;text-align:left}',
      CF + ' .cf .roles:not(.diffs) button small{font-size:var(--pv-micro)!important;line-height:1.25}',
      CF + ' .cf .prev{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 10px}',
      CF + ' .cf>.card:not(.confirm){order:8;grid-column:1/-1;margin:0;padding:12px}',
      CF + ' .cf>.card:not(.confirm) p{margin:0;font-size:var(--pv-cap);line-height:1.4}',
      CF + ' .cf>.card.cf-ex .cf-more{display:inline-flex;align-items:center;min-height:44px;margin:-12px 0 -14px;padding:0 4px;border:0;background:none;box-shadow:none;color:var(--sp-gold);' +
        'font:700 var(--pv-cap)/1 var(--sp-ui);text-transform:none;letter-spacing:0;text-decoration:underline;text-underline-offset:3px;cursor:pointer;vertical-align:baseline}',
      CF + ' .cf>.card.cf-ex .cf-more:is(.kf,:focus-visible){outline:2px solid var(--sp-gold);outline-offset:2px}',
      CF + ' .cf-col>div:has(>.cf-rl){order:9}',
      CF + ' .cf p.cf-rl{font-size:var(--pv-cap)}',
      CF + ' .cf-col>.card.confirm,' + CF + ' .cf-col>.acts{order:11;grid-column:1/-1}',
      // barra: «Falta: tu nombre» / «✓ Listo» en su línea encima y el parche a todo el ancho (título + «Y empezar el juvenil» enteros)
      PW + ' .cr-dock:has(>.cf-cnt){flex-wrap:wrap;row-gap:6px}',
      PW + ' .cr-dock>.cf-cnt{flex:1 1 100%;margin:0;font:700 var(--pv-cap)/1.25 var(--sp-ui);' + NOCUT + ';display:block;text-align:center}',
      PW + ' .cr-dock:has(>.cf-cnt)>.sp-patch{flex:1 1 100%;width:100%;max-width:none;--sp-ph:64px;height:64px;min-height:64px}',
      PW + ' .cr-dock>.sp-patch .sp-t small{display:block;margin-top:2px;font:700 13px/1.15 var(--sp-ui);letter-spacing:0;text-transform:none}',
      // ---- juvenil (career-prologue.js), presentación: «Ir directo a las pruebas» fantasma pequeño en la fila del ‹ (no bocadillo rojo en la
      // barra: abajo queda Siguiente a todo el ancho); tu ficha con los datos en su línea (sin «|» suelto); las tres formas de ser, una por fila
      PW + ' .cr-head>.pro-skiph{order:4;flex:none;position:relative;min-height:44px;height:44px;margin:0 0 0 auto;padding:0 14px;border:0;border-radius:12px 15px 11px 16px/14px 11px 16px 12px;' +
        'background:rgba(21,16,42,.72);color:var(--sp-cream);box-shadow:inset 0 0 0 2px rgba(255,244,220,.55);font:700 var(--pv-cap)/1.1 var(--sp-ui);letter-spacing:.01em;text-transform:none;white-space:nowrap;cursor:pointer}',
      PW + ' .cr-head>.pro-skiph.armed{background:var(--sp-danger,#e4572e);box-shadow:0 0 0 2px var(--sp-ink)}',
      PW + ' .cr-head>.pro-skiph:is(.kf,:focus-visible){outline:none;box-shadow:inset 0 0 0 2px var(--sp-gold),0 0 0 3px var(--sp-gold)}',
      PW + ' .pv-sq{display:inline-flex;flex-wrap:wrap;column-gap:6px;row-gap:0;max-width:100%}',
      PW + ' .pv-sq>span{white-space:nowrap}',
      PW + ' .pv-sq>span+span::before{content:"|";display:inline-block;width:14px;text-align:left;opacity:.45}',
      PW + ' .pv-sq>span.pv-nl{margin-left:-14px}',
      PW + ' .pv-sq>span.pv-nl::before{visibility:hidden}',
      PW + ' .pro-panel.p1 .pro-who>div,' + PW + ' .pro-panel.p3 .pro-who>div{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0}',
      PW + ' .pro-panel .pro-who>div>small{display:block;' + NOCUT + ';font-size:var(--pv-cap);line-height:1.3}',
      PW + ' .pro-panel .roles.pro-pers{grid-template-columns:minmax(0,1fr);gap:16px}',
      PW + ' .pro-panel .roles.pro-pers button{min-height:52px;padding:6px 12px;text-align:left}',
      PW + ' .pro-panel .roles.pro-pers button small{display:block;' + NOCUT + ';font-size:var(--pv-cap)!important;line-height:1.25}',
      // temporada: el partido apilado, un equipo por línea con su escudo (la jornada a la izquierda; «vs» solo para el lector)
      PW + ' .pro-go .pro-vs{display:grid;grid-template-columns:auto 28px minmax(0,1fr);column-gap:10px;row-gap:6px;align-items:center;margin:0 0 8px}',
      PW + ' .pro-go .pro-vs>.pro-j{grid-column:1;grid-row:1/3;align-self:center}',
      PW + ' .pro-go .pro-vs>:nth-child(2){grid-column:2;grid-row:1;width:28px;height:28px}',
      PW + ' .pro-go .pro-vs>b:nth-of-type(1){grid-column:3;grid-row:1}',
      PW + ' .pro-go .pro-vs>:nth-child(5){grid-column:2;grid-row:2;width:28px;height:28px}',
      PW + ' .pro-go .pro-vs>b:nth-of-type(2){grid-column:3;grid-row:2}',
      PW + ' .pro-go .pro-vs>b{min-width:0;font-size:17px;line-height:1.15;' + NOCUT + '}',
      PW + ' .pro-go .pro-vs>i:not(.cr-kit){position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
      PW + ' .pro-go .pro-vs{position:relative}',
      PW + ' .pro-go>p.muted{font-size:var(--pv-cap)}',
      PW + ' .pro-row .r,' + PW + ' .pro-row>span:nth-child(2){white-space:normal}',
      // informe: [círculo][nivel][?] en una fila y debajo las tres cifras («8/10», «4/5»); la frase entera
      PW + ' .pro-band{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"st tn q" "hr hr hr";align-items:center;gap:10px 12px;min-height:0}',
      PW + ' .pro-band>.pro-stamp{grid-area:st;float:none;width:56px;height:56px;margin:0}',
      PW + ' .pro-band>.pro-stamp small{display:none}',
      PW + ' .pro-band>.pro-tn{grid-area:tn;min-width:0;font:400 22px/1.1 var(--sp-pop);color:var(--sp-gold);letter-spacing:.02em}',
      PW + ' .pro-band>.cr-q{grid-area:q;position:relative;top:auto;right:auto;left:auto;transform:none;margin:0}',
      PW + ' .pro-band>.sp-heros{grid-area:hr;margin:0}',
      PW + ' .pro-band>.sp-heros .sp-hn{font-size:18px;white-space:nowrap}',
      PW + ' .pro-band>.sp-heros .sp-hl{font-size:var(--pv-micro)}',
      PW + ' .card.pro-sc .pro-inv{' + NOCUT + ';font-size:var(--pv-cap);line-height:1.35}',
      // previa de la prueba: objetivos en fichas que parten de línea (enteros)
      PW + ' .card.tp .tp-goals{flex-wrap:wrap}',
      PW + ' .card.tp .tp-goals li{flex:0 1 auto;' + NOCUT + ';min-height:40px;line-height:1.2}',
      // ---- ofertas: tira de clubes con chevrón en el borde que tiene más
      PW + ' .cr-tabs.pv-tstrip{position:relative}',
      PW + ' .cr-tabs.pv-tstrip:has(>.tb-row.sp-more-x)::after{content:"›";position:absolute;top:50%;right:6px;z-index:3;width:26px;height:26px;margin-top:-13px;display:grid;place-items:center;border-radius:50%;' +
        'background:var(--sp-gold);color:var(--sp-ink);box-shadow:0 0 0 2px var(--sp-ink);font:900 18px/1 var(--sp-ui);pointer-events:none}',
      // cabecera del club
      OF + '{padding:12px}',
      OF + '>.row{display:flex;flex-wrap:nowrap;align-items:flex-start;gap:10px;min-height:44px;margin:0 0 12px}',
      OF + '>.row>:is(svg,.cr-kit,.sp-crest){flex:none;width:40px!important;height:40px!important;margin-top:2px}',
      OF + '>.row>.grow{display:flex;flex-direction:column;align-items:flex-start;gap:2px;flex:1 1 auto;min-width:0}',
      OF + '>.row .bigname.cr-on{margin:0;font-size:22px!important;line-height:1.08;' + NOCUT + ';overflow-wrap:break-word;max-width:100%}',
      OF + ' .of-on{margin:0;font:600 var(--pv-micro)/1.3 var(--sp-ui);color:rgba(255,244,220,.72);overflow-wrap:break-word}',
      OF + '>.row .grow>p.of-hl{margin:2px 0 0!important}',
      OF + '>.row>.of-n{flex:none;align-self:flex-start;margin-top:4px;font-size:13px}',
      // cifras: rejilla 2×2 (Rol / Sueldo / Media / Objetivo)
      OF + '>.sp-heros.cr-oh{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;min-height:0;margin:0 0 12px;padding:0;background:none;box-shadow:none;border-radius:0}',
      OF + '>.sp-heros.cr-oh>*{min-width:0;min-height:60px;padding:8px 10px;border:0;border-radius:10px 13px 11px 14px;background:var(--sp-ink);box-shadow:inset 0 0 0 1.5px rgba(255,244,220,.14);justify-content:center}',
      OF + '>.sp-heros.cr-oh>*+*{border-left:0}',
      OF + '>.sp-heros.cr-oh .sp-hn{font-size:21px;line-height:1.05;white-space:normal}',
      OF + '>.sp-heros.cr-oh .sp-hl{font-size:var(--pv-micro);line-height:1.2;white-space:normal}',
      // fichas: Rencor / Estilo / Compañero enteras (parten de línea) y la «i» al final
      PW + ' .of-chips{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px}',
      PW + ' .of-chip{flex:0 1 auto;min-height:40px;align-items:center;padding:6px 10px;' + NOCUT + ';line-height:1.2}',
      PW + ' .of-chip small{font-size:var(--pv-micro)}',
      PW + ' .of-chips>.cr-q{margin-left:auto}',
      // duración: rótulo encima y 3 casillas de 56 con la cifra grande y «temporada(s)» debajo
      OF + '>p.of-yl{display:block;margin:0 0 6px!important;font-size:var(--pv-micro)}',
      OF + '>p.of-yl+.seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;width:100%}',
      OF + '>p.of-yl+.seg button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:0;width:auto;height:56px;min-height:56px;padding:2px 4px;line-height:1}',
      OF + '>p.of-yl+.seg button .of-y{font-size:21px;line-height:1}',
      OF + '>p.of-yl+.seg button small{font-size:var(--pv-micro);line-height:1.1;letter-spacing:.02em}'
    ];
  }
  /** El <style> de la Carrera, una vez (al cargar: también lleva la hoja final del partido de Carrera, #end.career). */
  function ensureCss() {
    if (styleEl) return;
    styleEl = document.createElement('style'); styleEl.id = 'careerCss'; styleEl.textContent = [CSS, SPLAT_CSS, PH_CSS, PV_CSS].join('\n');
    document.head ? document.head.appendChild(styleEl) : document.body.appendChild(styleEl);
  }
  function init() {
    ensureCss();
    var b = document.getElementById('btnCareer');
    if (b && !b._cr) { b._cr = 1; b.addEventListener('click', function () { snd('click'); kbNav = !!(b.classList.contains('kf')); show(); }); }
    syncMenu();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);

  VB.CareerUI = {
    /** Abre la Carrera ('hub' | 'create'; sin argumento: el hub si hay carrera, si no crear). opts.fresh = acaba de jugarse un partido. */
    /** R15: open(v, {from:'main'|'play', fresh, focus:'play'|'train'|'bench'[, res]}). from (por defecto 'play'; al volver de un
     *  partido o de una sesión sin from, se queda el de antes) decide «‹ Menú»/«‹ Jugar» y adónde vuelve el foco al cerrar.
     *  focus 'train' (o el antiguo train:true) = vuelta de un ejercicio: Partido con el resultado (res) en el bloque Entrenamiento. */
    open: function (v, opts) {
      opts = opts || {};
      if (v === 'pick') v = 'hub';   // (fase de elegir club: el hub ya enseña las ofertas)
      // vuelta de una prueba (main.js): su resultado arriba (ofertas o, si te fichan, tu club nuevo; si la dejaste a medias, «Prueba suspendida»)
      if ('trialRes' in opts) { trialI = -1; trialRes = opts.trialRes || null; if (trialRes && !trialRes.pass) sub.pick = 0; if (trialRes) tab = 'match'; }
      var back0 = opts.fresh || opts.train || opts.focus === 'train';
      if (opts.from === 'main' || opts.from === 'play') from = opts.from; else if (!back0) from = 'play';
      if (opts.fresh) { freshLast = true; tab = 'match'; }
      if (opts.train || opts.focus === 'train') { tab = 'match'; trainNote = opts.res ? trainResText(opts.res) : ''; trainFocus = true; }
      else if (opts.focus === 'play' || opts.focus === 'bench') { tab = 'match'; focusReq = opts.focus; }
      show(v);
    },
    /** 'main' (abierta desde la portada) | 'play' (desde Jugar). */
    from: function () { return from; },
    syncHero: function () { try { return syncHero(); } catch (e) { return false; } },
    heroData: heroData,
    portraitReq: function (c, who, px, face) { try { return ptReq(c || (C() && C().get()), who, px, face); } catch (e) { return null; } },
    crest: function (k, px, c) { return crest(k, px, c); },
    _offerCard: function (c, o, i, full) { return offerCard(c, o, i, full); },   // (pruebas en node: tools/bondtest.js)
    _chemTxt: chemTxt,
    close: function () { close(); },
    isOpen: function () { return open; },
    /** Siguiente sesión del plan que se ve en pantalla (con los cambios a mano), para «Siguiente sesión» de la hoja del ejercicio
     *  (main.js careerDrillDone). inf = trainInfo(). Id del ejercicio, 'rest' o null. */
    nextPlanned: function (inf) { return inf && inf.plan && inf.used < inf.max ? planOf(null, inf)[inf.used] || null : null; },
    nav: nav,
    back: function () { return open ? back() : false; },
    render: function () { if (open) render(); },
    syncMenu: syncMenu,
    _state: function () { return { open: open, view: view, tab: tab, confirm: confirmStep, trial: trialI }; },
    /** ?debug=trial&pre=1 (main.js): la previa de la prueba con datos de muestra (no lee ni toca ninguna Carrera guardada).
     *  o = { hall: pista (6 contra 6), shirt: color del club }. */
    debugTrial: function (o) {
      o = o || {}; var hall = !!o.hall, gl = hall ? [['kills', '2 remates ganados', 2, '>='], ['recvP', '2 recepciones perfectas', 2, '>='], ['errors', 'Como mucho 2 errores', 2, '<=']]
        : [['kills', '2 remates ganados', 2, '>='], ['blocks', '1 bloqueo punto', 1, '>='], ['errors', 'Como mucho 2 errores', 2, '<=']];
      dbgTrial = { i: 0, hall: hall, name: 'Voley Valencia', kit: { shirt: typeof o.shirt === 'number' ? o.shirt : 0x1d3f7a, accent: 0xffffff, shorts: 0x14213d, pattern: 'liso' },
        stars: 3, league: hall ? 'Hiperliga' : 'Circuito Nacional', place: hall ? 'España' : 'Platja Llarga', ovr: hall ? 58 : 44,
        goals: gl.map(function (g) { return { id: g[0], stat: g[0], txt: g[1], n: g[2], op: g[3] }; }), pct: 21, pts: 15, mate: hall ? '' : 'Nico Serrat',
        player: 'Ari Lluch', ovrMe: 40, pend: 0, ai: hall ? '' : 'la IA rival juega en Normal suave' };
      dbgTrial.club = { id: 'dbg-trial', name: dbgTrial.name, short: 'VAL', kit: dbgTrial.kit, lid: hall ? 0 : undefined };   // (escudo de muestra)
      show('hub');
    },
    _tab: function (t, s) { if (open) setTab(t, s); }
  };
})();
