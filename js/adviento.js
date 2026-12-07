/* TAKE THE COURT — js/adviento.js (owner: ui_main; rama adviento)
 * CALENDARIO DE ADVIENTO (del 1 al 31 de diciembre, fecha LOCAL del aparato; sin servidor). Puro: sin DOM ni THREE; localStorage siempre
 * en try/catch; se prueba en node con vm (tools/advientotest.js). Nada de esto entra en la sim. index.html lo carga después de js/look.js
 * y de js/navidad.js (usa VB.Look para el catálogo y las concesiones y, si está, VB.Navidad.today para el «hoy» de pruebas).
 *
 * Reglas (decididas por Ferran, no cambiarlas):
 *  - una casilla por día de diciembre, cada una con una prenda del Vestuario (js/look.js: las de unlock [{adviento: N}]);
 *  - días 1 a 7: REGALO para todos. claimGift() concede las 7 en cuanto se entra al juego en diciembre (cualquier día del 1 al 31), aunque
 *    no se juegue; ui.js lo pide al llegar al menú y avisa una vez;
 *  - días 8 a 31: la casilla de HOY se abre al terminar un partido de verdad hoy (endMatch; cualquiera: rápido, Carrera, retos, online,
 *    Partido de Navidad, la situación de la semana…; no cuentan la demo, el Entrenamiento, el espectador, el autopilot ni las repeticiones);
 *  - el día que no se juega, esa casilla se pierde para siempre (solo se abre la de hoy);
 *  - fuera de diciembre el calendario no sale; las prendas ganadas se quedan (el inventario es para siempre).
 *
 * Fechas: on() = hoy es de diciembre. Solo con ?debug=… en la dirección: ?adviento=1 lo enciende fuera de fecha (pruebas), ?adviento=0 lo
 * apaga y ?navidate=AAAAMMDD hace de «hoy» (el mismo de js/navidad.js). En depuración NO se concede nada de verdad (va en seco), salvo
 * con _force (pruebas). &advend=1 (solo depuración) hace que el autopilot de las escenas cuente, para ver el aviso en la hoja final.
 *
 * API (VB.Adviento):
 *   on(now?) → bool, forced() → 1 | 0 | null, today(now?) → AAAAMMDD, day(now?) → 1..31 (0 fuera de diciembre), season(now?) → AAAA
 *   items() → [{day, id, name}] los 31 del catálogo por día, GIFT 7 (días de regalo)
 *   state(now?) → {s, opened:[días], gift, today, todayOpen, on, list:[{day, id, name, st:'open'|'today'|'lost'|'future'|'gift'}]}
 *   claimGift(now?) → días concedidos ahora ([] si ya estaba o no es diciembre; idempotente). En seco (depuración), los que daría sin dar nada.
 *   endMatch(g, info) (info.now = «hoy» para pruebas) → {day, id, name, item (true = la prenda es nueva), dry} | null. Idempotente por partido (g).
 *   counts(g), load(), save(o), clean(o), reset(); _force (pruebas: cuenta y concede también en depuración y con autopilot)
 *
 * Guardado 'make-the-cut.adviento': { v:1, s:{ 'AAAA': { o:[días abiertos], g:1 (regalo dado) } } }. Como mucho 20 años. No va a la cuenta
 * (lo que importa, las prendas, va en el inventario del Vestuario, que sí se sincroniza; por eso una casilla también cuenta como abierta
 * si su prenda ya es tuya).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var VB = root.VB = root.VB || {};
  var KEY = 'make-the-cut.adviento', VER = 1, SEASONS_MAX = 20, GIFT = 7, SRC = 'evento';

  // ---------------------------------------------------------------- fechas (locales)
  function dbg() { return !!(VB.ctx && VB.ctx.debug); }
  function validKey(k) { k = +k; if (!(k >= 19000101 && k <= 29991231) || k !== Math.floor(k)) return false; var m = Math.floor(k / 100) % 100, d = k % 100; return m >= 1 && m <= 12 && d >= 1 && d <= 31; }
  function param(name) {
    var P = VB.ctx && VB.ctx.params;
    if (P && P[name] != null) return String(P[name]);
    try { var q = new URLSearchParams(root.location && root.location.search || ''); var v = q.get(name); return v == null ? null : v; } catch (e) { return null; }
  }
  /** Lo que diga ?adviento= (1 encendido, 0 apagado) o null. Solo en depuración. */
  function forced() { if (!dbg()) return null; var v = param('adviento'); return v === '1' ? 1 : v === '0' ? 0 : null; }
  /** Clave local AAAAMMDD. now = Date | ms | AAAAMMDD; sin now, la de js/navidad.js (?navidate= en depuración) o la hora del aparato. */
  function today(now) {
    var N = VB.Navidad;
    if (N && typeof N.today === 'function') { try { var k0 = N.today(now); if (validKey(k0)) return k0; } catch (e) { } }
    if (now == null) { var p = dbg() ? param('navidate') : null; if (p != null && validKey(+p)) return +p; now = new Date(); }
    if (typeof now === 'number' && validKey(now)) return now;
    var dt = now instanceof Date ? now : new Date(+now);
    return dt.getFullYear() * 10000 + (dt.getMonth() + 1) * 100 + dt.getDate();
  }
  /** Día de diciembre de hoy (1..31) o 0 fuera de diciembre. */
  function day(now) { var k = today(now); return Math.floor(k / 100) % 100 === 12 ? k % 100 : 0; }
  function season(now) { return Math.floor(today(now) / 10000); }
  /** ¿Sale el calendario? (sin now: ?adviento= manda sobre la fecha) */
  function on(now) {
    if (now == null) { var f = forced(); if (f != null) return f === 1; }
    return day(now) > 0;
  }

  // ---------------------------------------------------------------- catálogo
  function look() { var L = VB.Look; return L && L.grant && L.owned ? L : null; }
  var itemsC = null;
  /** Las 31 prendas del calendario (del catálogo del Vestuario), ordenadas por día. */
  function items() {
    if (itemsC) return itemsC.slice();
    var C = (VB.Look && VB.Look.CATALOG) || [], out = [];
    C.forEach(function (it) {
      if (!it || !Array.isArray(it.unlock)) return;
      it.unlock.forEach(function (u) { var d = u && +u.adviento; if (d >= 1 && d <= 31 && d === Math.floor(d)) out.push({ day: d, id: it.id, name: it.name || it.id }); });
    });
    out.sort(function (a, b) { return a.day - b.day; });
    if (out.length) itemsC = out;
    return out.slice();
  }
  function itemOf(d) { var L = items(); for (var i = 0; i < L.length; i++) if (L[i].day === d) return L[i]; return null; }
  function owned(id) { var L = look(); try { return !!(L && id && L.owned(id)); } catch (e) { return false; } }

  // ---------------------------------------------------------------- guardado
  function empty() { return { v: VER, s: {} }; }
  function clean(o) {
    var out = empty();
    if (!o || typeof o !== 'object' || !o.s || typeof o.s !== 'object') return out;
    var ks = Object.keys(o.s).filter(function (k) { return /^\d{4}$/.test(k) && +k >= 2000 && +k <= 2999; }).sort();
    if (ks.length > SEASONS_MAX) ks = ks.slice(ks.length - SEASONS_MAX);
    ks.forEach(function (k) {
      var e = o.s[k]; if (!e || typeof e !== 'object') return;
      var seen = {}, list = (Array.isArray(e.o) ? e.o : []).map(function (d) { return +d; })
        .filter(function (d) { if (!(d >= 1 && d <= 31) || d !== Math.floor(d) || seen[d]) return false; seen[d] = 1; return true; })
        .sort(function (a, b) { return a - b; });
      out.s[k] = { o: list, g: e.g ? 1 : 0 };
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
  function entry(o, s) { return o.s[s] || (o.s[s] = { o: [], g: 0 }); }

  /** Estado del calendario de este año. */
  function state(now) {
    var s = String(season(now)), t = day(now), e = load().s[s] || { o: [], g: 0 }, op = {};
    e.o.forEach(function (d) { op[d] = 1; });
    var list = items().map(function (it) {
      var d = it.day, mine = !!op[d] || owned(it.id), st;
      if (d <= GIFT) st = mine || e.g || t > 0 ? 'gift' : 'future';   // (el regalo es para todos en diciembre; ui.js lo concede al llegar al menú)
      else if (mine) st = 'open';
      else if (t && d === t) st = 'today';
      else if (t && d < t) st = 'lost';
      else st = 'future';
      if (mine) op[d] = 1;
      return { day: d, id: it.id, name: it.name, st: st };
    });
    var opened = Object.keys(op).map(Number).sort(function (a, b) { return a - b; });
    return { s: +s, opened: opened, gift: !!e.g, today: t, todayOpen: !!(t && (op[t] || t <= GIFT)), on: on(now), list: list };
  }

  /** Regalo de la primera semana: concede las prendas de los días 1 a 7 (en diciembre). → días concedidos ahora. En seco (depuración sin
   *  _force) devuelve los que daría la primera vez, sin guardar ni conceder. */
  function claimGift(now) {
    if (!day(now)) return [];
    var s = String(season(now)), o = load(), e = o.s[s] || { o: [], g: 0 };
    var dry = dbg() && !VB.Adviento._force, L = look(), got = [];
    if (dry) return e.g ? [] : items().filter(function (it) { return it.day <= GIFT && !owned(it.id); }).map(function (it) { return it.day; });
    if (!L) return [];
    var ok = true;
    items().forEach(function (it) {
      if (it.day > GIFT) return;
      var n = false; try { n = !!L.grant(it.id, SRC); } catch (er) { n = false; }
      if (n) got.push(it.day);
      else if (!owned(it.id)) ok = false;   // (no se pudo guardar: se reintenta la próxima vez)
    });
    var had = !!e.g;   // (ya regalado: lo que faltara se vuelve a dar en silencio, p. ej. tras perder el inventario; el aviso, una sola vez)
    if (had && !got.length) return [];
    e = entry(o, s);
    items().forEach(function (it) { if (it.day <= GIFT && owned(it.id) && e.o.indexOf(it.day) < 0) e.o.push(it.day); });
    if (ok) e.g = 1;
    save(o);
    return had ? [] : got;
  }

  // ---------------------------------------------------------------- fin del partido
  /** ¿Cuenta este partido? Uno de verdad jugado por una persona: ni demo, ni Entrenamiento, ni espectador, ni autopilot. (Los cortos, los
   *  retomados y la situación de la semana sí: solo se abre una casilla al día, no hay nada que farmear.) */
  function counts(g) {
    if (!g || g.demo || g.drill) return false;
    if (g.watch0 !== undefined ? g.watch0 : g.watch) return false;
    if (VB.Adviento._force) return true;
    if (dbg() && param('advend') === '1') return true;   // (solo la hoja de las escenas de depuración; va en seco)
    return !g.autopilot;
  }
  var lastG = null, lastRes = null;
  /** Al terminar un partido (ui.js, gameOver sin repetición): abre la casilla de hoy si no lo estaba. → {day, id, name, item, dry} | null. */
  function endMatch(g, info) {
    if (!counts(g)) return null;
    if (lastG === g) return lastRes;
    var now = info && info.now != null ? info.now : undefined;   // (info.now: pruebas; si no, hoy)
    var res = null, t = day(now);
    if (t > GIFT) {
      var it = itemOf(t), s = String(season(now)), o = load(), e = o.s[s] || { o: [], g: 0 };
      if (it && e.o.indexOf(t) < 0) {
        var dry = dbg() && !VB.Adviento._force, item = false;
        if (dry) item = !owned(it.id);
        else {
          var L = look(); try { item = !!(L && L.grant(it.id, SRC)); } catch (er) { item = false; }
          if (item || owned(it.id)) { e = entry(o, s); e.o.push(t); save(o); }
          else it = null;   // (sin Vestuario o no se pudo guardar: sin casilla; el próximo partido de hoy lo reintenta)
        }
        if (it) res = { day: t, id: it.id, name: it.name, item: item, dry: !!dry };
      }
    }
    lastG = g; lastRes = res;
    return res;
  }

  VB.Adviento = {
    KEY: KEY, VER: VER, GIFT: GIFT,
    on: on, forced: forced, today: today, day: day, season: season, items: items,
    state: state, claimGift: claimGift, endMatch: endMatch, counts: counts,
    load: load, save: save, clean: clean,
    reset: function () { try { root.localStorage.removeItem(KEY); } catch (e) { } lastG = null; lastRes = null; },
    _force: false
  };
})();
