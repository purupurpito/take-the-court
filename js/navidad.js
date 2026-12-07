/* TAKE THE COURT — js/navidad.js (owner: ui_main; prototipo, rama proto-navidad)
 * EVENTO DE NAVIDAD (del 1 de diciembre al 6 de enero (7-dic: antes desde el 15, Ferran lo quiere todo diciembre), fecha LOCAL del aparato; sin servidor). Puro: sin DOM ni THREE; localStorage
 * siempre en try/catch; se prueba en node con vm (tools/navidadtest.js). Nada de esto entra en la sim, en g.rng ni en la semilla: el
 * Partido de Navidad es un Partido rápido de siempre con opciones fijas (sede, puntos, dificultad y equipaciones) y la marca g.navidad,
 * que pone main.js FUERA de la sim (como g.reto). index.html lo carga después de js/look.js y antes de js/arena.js (arena.js pregunta
 * on() al montar el público y la decoración).
 *
 * Qué trae el evento:
 *  - decoración del pabellón y de la playa (js/navidad-deco.js, la monta arena.js): luces en la grada, nieve suave en el pabellón,
 *    guirnaldas en los postes y bajo la red, y gorros de Papá Noel en parte del público (arena.js, crowdGeometry);
 *  - el Partido de Navidad (Retos › Navidad, ui.js): 2 contra 2 en el Palau del Mar con nieve, sets a 15, Normal, tú de rojo y blanco
 *    contra los verdes de la CPU;
 *  - una prenda que solo se gana jugando: el Gorro de Papá Noel (VB.Look 'gorroNavidad', origen 'evento'), al ganar el Partido de Navidad.
 *    No se vende. Fuera del evento la prenda ganada se queda (el inventario es para siempre) y el Vestuario dice cómo se gana.
 *
 * Fechas: on() = hoy está entre el 1-dic y el 6-ene (los dos incluidos). Solo con ?debug=… en la dirección: ?navidad=1 lo enciende (pruebas,
 * fuera de fecha), ?navidad=0 lo apaga y ?navidate=AAAAMMDD hace de «hoy». La temporada es el año del diciembre (el 3-ene-2027 es la de 2026).
 *
 * API (VB.Navidad):
 *   on(now?) → bool, forced() → 1 | 0 | null (lo que diga ?navidad=), season(now?) → AAAA, today(now?) → AAAAMMDD, inRange(k) → bool
 *   daysLeft(now?) → días que quedan contando hoy (0 fuera del evento), RANGE 'Del 1 de diciembre al 6 de enero', ITEM 'gorroNavidad'
 *   matchOpts() → opciones para ctx.actions.startMatch (con navidad: {s: temporada})
 *   KIT0 / KIT1 equipaciones del partido (tú / la CPU)
 *   endMatch(g, info, dry?) → null si no cuenta; si no {win, n, w, first, item (true = el gorro es nuevo), dry}. Idempotente por g.
 *   state(now?) → {s, n, w, has, on, left}
 *   load(), save(o), clean(o), reset(); _force (pruebas: cuenta también en depuración y con autopilot)
 *
 * Guardado 'make-the-cut.navidad' (v1; no se escribe hasta el primer partido que cuente): { v:1, s:{ 'AAAA': {n, w, t} } }
 *   n partidos jugados, w ganados, t ms de la primera victoria (0 = ninguna). Como mucho 20 temporadas (las más viejas se olvidan).
 *   No va a la cuenta (es un contador del aparato; lo que importa, el gorro, va en el inventario del Vestuario, que sí se sincroniza).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var VB = root.VB = root.VB || {};
  var KEY = 'make-the-cut.navidad', VER = 1, SEASONS_MAX = 20;
  var ITEM = 'gorroNavidad';
  var RANGE = 'Del 1 de diciembre al 6 de enero';
  // equipaciones del partido: tú, rojo con detalles blancos (jersey de Navidad); la CPU, verde abeto con dorado
  var KIT0 = { kitShirt: 0xd42630, kitAccent: 0xf6f3ec, kitShorts: 0xf6f3ec, kitPattern: 'franjas' };
  var KIT1 = { kitShirt: 0x1f7a44, kitAccent: 0xf2c14e, kitShorts: 0x123a26, kitPattern: 'liso' };

  // ---------------------------------------------------------------- fechas (locales)
  function validKey(k) { k = +k; if (!(k >= 19000101 && k <= 29991231) || k !== Math.floor(k)) return false; var m = Math.floor(k / 100) % 100, d = k % 100; return m >= 1 && m <= 12 && d >= 1 && d <= 31; }
  function param(name) {
    var P = VB.ctx && VB.ctx.params;
    if (P && P[name] != null) return String(P[name]);
    try { var q = new URLSearchParams(root.location && root.location.search || ''); var v = q.get(name); return v == null ? null : v; } catch (e) { return null; }
  }
  /** Lo que diga ?navidad= (1 encendido, 0 apagado) o null. */
  // (3-dic, por decisión: ?navidad= y ?navidate= solo con ?debug=…: en depuración el gorro no se concede, así nadie lo gana antes de tiempo por la dirección)
  function forced() { if (!dbg()) return null; var v = param('navidad'); return v === '1' ? 1 : v === '0' ? 0 : null; }
  /** Clave local AAAAMMDD. now = Date | ms | AAAAMMDD; sin now, ?navidate= (pruebas) o la hora del aparato. */
  function today(now) {
    if (now == null) { var p = dbg() ? param('navidate') : null; if (p != null && validKey(+p)) return +p; now = new Date(); }
    if (typeof now === 'number' && validKey(now)) return now;
    var dt = now instanceof Date ? now : new Date(+now);
    return dt.getFullYear() * 10000 + (dt.getMonth() + 1) * 100 + dt.getDate();
  }
  function inRange(k) { k = +k; if (!validKey(k)) return false; var m = Math.floor(k / 100) % 100, d = k % 100; return m === 12 || (m === 1 && d <= 6); }
  /** ¿Es la beta? (beta.takethecourt.com o ttc-beta.pages.dev: otro origen y otro Firebase, sus guardados no son los del juego) */
  function beta() { try { return /(^|\.)(beta\.takethecourt\.com|ttc-beta\.pages\.dev)$/.test(String(root.location && root.location.hostname || '')); } catch (e) { return false; } }
  /** ¿Hay evento? (sin now: ?navidad= manda sobre la fecha; en la beta, siempre encendido para probarlo antes, 3-dic por decisión de Ferran) */
  function on(now) {
    if (now == null) { var f = forced(); if (f != null) return f === 1; if (beta()) return true; }
    return inRange(today(now));
  }
  function season(now) { var k = today(now), y = Math.floor(k / 10000), m = Math.floor(k / 100) % 100; return m === 1 ? y - 1 : y; }
  /** Días que quedan del evento contando hoy (6 de enero = 1); 0 fuera de él. Con ?navidad=1 fuera de fecha, los de la temporada que viene. */
  function daysLeft(now) {
    var k = today(now);
    if (!inRange(k)) return 0;
    var y = Math.floor(k / 10000), m = Math.floor(k / 100) % 100, d = k % 100;
    var end = Date.UTC(m === 12 ? y + 1 : y, 0, 6), t = Date.UTC(y, m - 1, d);
    return Math.round((end - t) / 864e5) + 1;
  }

  // ---------------------------------------------------------------- guardado
  function num(v, lo, hi) { v = +v; if (!isFinite(v)) return lo; v = Math.floor(v); return v < lo ? lo : v > hi ? hi : v; }
  function empty() { return { v: VER, s: {} }; }
  function clean(o) {
    var out = empty();
    if (!o || typeof o !== 'object' || !o.s || typeof o.s !== 'object') return out;
    var ks = Object.keys(o.s).filter(function (k) { return /^\d{4}$/.test(k) && +k >= 2000 && +k <= 2999; }).sort();
    if (ks.length > SEASONS_MAX) ks = ks.slice(ks.length - SEASONS_MAX);
    ks.forEach(function (k) {
      var e = o.s[k]; if (!e || typeof e !== 'object') return;
      var n = num(e.n, 0, 1e6), w = Math.min(n, num(e.w, 0, 1e6)), t = num(e.t, 0, 9e15);
      out.s[k] = { n: n, w: w, t: w ? t : 0 };
    });
    return out;
  }
  function load() {
    var raw = null; try { raw = root.localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return empty();
    var p = null; try { p = JSON.parse(raw); } catch (e) { p = null; }
    return clean(p);
  }
  function save(o) { try { root.localStorage.setItem(KEY, JSON.stringify(clean(o))); return true; } catch (e) { return false; } }
  function look() { var L = VB.Look; return L && L.grant && L.owned ? L : null; }
  function has() { var L = look(); try { return !!(L && L.owned(ITEM)); } catch (e) { return false; } }

  /** Estado de la temporada (de hoy). */
  function state(now) {
    var s = season(now), e = load().s[s] || { n: 0, w: 0, t: 0 };
    return { s: s, n: e.n, w: e.w, has: has(), on: on(now), left: daysLeft(now) };
  }

  /** Opciones del Partido de Navidad para ctx.actions.startMatch. La temporada va en navidad.s (main.js la deja en g.navidad). */
  function matchOpts(now) {
    return { navidad: { s: season(now) }, format: '2v2', map: 'palau', difficulty: 'normal', points: 15, noIntro: false,
      kit: { kitShirt: KIT0.kitShirt, kitAccent: KIT0.kitAccent, kitShorts: KIT0.kitShorts, kitPattern: KIT0.kitPattern,
        rival: { kitShirt: KIT1.kitShirt, kitAccent: KIT1.kitAccent, kitShorts: KIT1.kitShorts, kitPattern: KIT1.kitPattern } } };
  }

  // ---------------------------------------------------------------- fin del partido
  function dbg() { return !!(VB.ctx && VB.ctx.debug); }
  /** ¿Cuenta? El Partido de Navidad de una persona: ni demo, ni autopilot, ni espectador, ni online, ni partido corto o retomado sin contar. */
  function counts(g) {
    if (!g || !g.navidad || g.demo || g.drill || g.online || g.sit || g.career) return false;
    if (g.watch0 !== undefined ? g.watch0 : g.watch) return false;
    if (g.short || g.rsNc) return false;
    if (VB.Navidad._force) return true;
    return !g.autopilot;
  }
  var lastG = null, lastRes = null;
  /** Cierra el Partido de Navidad: info = {win}. dry = calcula sin guardar ni conceder (depuración: se fuerza con VB.ctx.debug sin _force). */
  function endMatch(g, info, dry) {
    if (!counts(g)) return null;
    if (lastG === g) return lastRes;
    if (dbg() && !VB.Navidad._force) dry = true;
    var win = !!(info && info.win), s = g.navidad && /^\d{4}$/.test(String(g.navidad.s)) ? String(g.navidad.s) : String(season());
    var o = load(), e = o.s[s] || { n: 0, w: 0, t: 0 }, first = win && !e.w;
    e = { n: e.n + 1, w: e.w + (win ? 1 : 0), t: first ? Date.now() : e.t };
    var item = false;
    if (!dry) {
      o.s[s] = e; save(o);
      if (win) { var L = look(); try { item = !!(L && L.grant(ITEM, 'evento')); } catch (er) { item = false; } }
    } else item = win && !has();
    lastG = g; lastRes = { win: win, n: e.n, w: e.w, first: first, item: item, dry: !!dry, s: +s };
    return lastRes;
  }

  VB.Navidad = {
    KEY: KEY, VER: VER, ITEM: ITEM, RANGE: RANGE, KIT0: KIT0, KIT1: KIT1,
    on: on, forced: forced, beta: beta, season: season, today: today, inRange: inRange, daysLeft: daysLeft,
    matchOpts: matchOpts, endMatch: endMatch, state: state, counts: counts,
    load: load, save: save, clean: clean,
    reset: function () { try { root.localStorage.removeItem(KEY); } catch (e) { } lastG = null; lastRes = null; },
    _force: false
  };
})();
