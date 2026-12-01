/* TAKE THE COURT — js/career-capt.js (owner: carrera)
 * Capitanía de la Carrera de pista (VB.CareerCapt; 1-dic-2026, Ferran: «Quiero que el tema de ser capitán conlleve más repercusión y
 * quede mejor. Que se note y que quede como hito a conseguir. Tienes que tener buena media pero también buena relación con el equipo y
 * tus compañeros»). Solo pista (c.mode 'hall'); en la playa no hay brazalete. Sin DOM al cargar (se carga en node con vm).
 *
 * Cómo va:
 *  - Requisitos (todos, en tu club): no ser líbero (regla FIVB: el líbero no puede ser capitán), una de las 5 mejores medias de la
 *    plantilla (REQ.rank), química con el equipo ≥ REQ.chem, confianza del entrenador ≥ REQ.coach y REQ.weeks jornadas en el club.
 *  - Cumplirlos te pone en boca del vestuario (st 1, «Candidatura»). Con REQ.run jornadas seguidas cumpliéndolos, la plantilla VOTA
 *    (voteOf: cada compañero, por la química, tu puesto en la plantilla, tus últimas notas y la confianza del entrenador; los que tienen
 *    más media que tú votan menos). Mayoría = brazalete (st 2). Sin mayoría, se vuelve a votar a las VOTE_CD jornadas (y cada intento
 *    suma un poco: ya te conocen).
 *  - Con el brazalete: lo llevas en el brazo (VB.Look.matchLooks, opción capt), sales de capitán en el acta (el árbitro habla contigo
 *    y puedes frenar a los compañeros que protestan: ambiente.js/arbitro.js ya leen el capitán del acta), tus compañeros de pista
 *    juegan un poco más conjuntados (+FX.mates en las claves de química) y la química sube +FX.chem por jornada que juegas.
 *    En la historia de la Carrera, «la capitanía» pasa a ser la vicecapitanía (career-story-msgs captainOf).
 *  - Lo pierdes si la química baja de KEEP.chem o la confianza de KEEP.coach durante KEEP.bad jornadas seguidas, si pasas a líbero o si
 *    cambias de club (en el nuevo te lo vuelves a ganar).
 *  - Hitos: logros de Carrera «Con el brazalete» y «Brazalete de leyenda» (3 temporadas acabadas con él; career-life.js ACH), hito de
 *    perfil «Brazalete» (profile.js) y el brazalete del Vestuario se desbloquea con el logro (look.js).
 *
 * Guardado: c.capt = {v:1, st, club, jw, run, cd, bad, tries, ever, n, ns, since:{s,w}|null, last:{y,n}|null, log:[{s,t}]}; ensure(c)
 * idempotente y sin tiradas. Azar solo por hash de la semilla (rngOf(c.seed, 'cap-…')).
 * API (VB.CareerCapt): ensure, reqs, voteOf, isCapt, viceOf, cardHTML, _t (constantes para las pruebas), _demo.
 */
(function (root) {
  'use strict';
  var VB = root.VB = root.VB || {};

  var ID = 'capt';
  var REQ = { rank: 5, chem: 70, coach: 60, weeks: 8, run: 3 };
  var KEEP = { chem: 45, coach: 40, bad: 3 };
  var FX = { mates: 1, chem: 1, fame: 0.04, fameMin: 120 };
  var VOTE_CD = 4, LOG_MAX = 12;
  var KEYS = ['jump', 'speed', 'react', 'recv', 'dig', 'set', 'spike', 'ctl', 'block', 'serve'];
  var CHEM_KEYS = ['react', 'set', 'recv'];   // (las de career.js CHEM_KEYS: las del juego de conjunto)

  var CC = { enabled: true };

  // ------------------------------------------------------------------ utilidades
  function obj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function nI(v, lo, hi, d) { v = +v; return isFinite(v) ? clamp(Math.round(v), lo, hi) : d; }
  function isH(c) { return !!(c && c.mode === 'hall'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function ord(n) { n = n | 0; return n + (n === 1 || n === 3 ? 'r' : 'º'); }
  var HV = null, HVsrc = null;
  function E(c) {   // (motor: vista «pista sobre playa», como career-race.js)
    var C = VB.Career; if (!C) return null;
    var B = C.beach || C;
    if (!isH(c) || !C.hall) return B;
    if (HVsrc !== C.hall) { HVsrc = C.hall; HV = {}; var k; for (k in B) HV[k] = B[k]; for (k in C.hall) HV[k] = C.hall[k]; }
    return HV;
  }
  function rngOf() { var a = Array.prototype.slice.call(arguments), C = VB.Career && (VB.Career.beach || VB.Career); return C._rng(C._hash.apply(null, a)); }
  function myClub(c) { var e = E(c); try { return c && c.myClub >= 0 && e && e.myClub ? e.myClub(c) : null; } catch (x) { return null; } }
  function msg(c, t, x) { var e = E(c); if (e && e._msg) e._msg(c, ID, t, x); }
  function myOvr(c) { var st = c && c.player && c.player.st, s = 0; if (!st) return 0; for (var i = 0; i < KEYS.length; i++) s += +st[KEYS[i]] || 0; return Math.round(s / KEYS.length); }
  function myPos(c) { var H = VB.Career && VB.Career.hall; try { return H && H.ctrlRole ? H.ctrlRole(c) : (c.player && c.player.pos) || 'OH'; } catch (e) { return 'OH'; } }
  function mates(c) { var q = c && c.sq6; return q && Array.isArray(q.list) ? q.list.filter(function (x) { return x && typeof x.name === 'string'; }) : []; }
  function first(n) { return String(n || '').split(' ')[0]; }
  function clubName(c) { var k = myClub(c); return k ? k.name || k.short || 'tu club' : 'tu club'; }

  // ------------------------------------------------------------------ estado
  function ensure(c) {
    if (!c || typeof c !== 'object') return null;
    var o = obj(c.capt) ? c.capt : (c.capt = {});
    o.v = 1;
    o.st = nI(o.st, 0, 2, 0);
    o.club = num(o.club) ? o.club | 0 : (num(c.myClub) ? c.myClub | 0 : -1);
    o.jw = nI(o.jw, 0, 9999, 0); o.run = nI(o.run, 0, 999, 0); o.cd = nI(o.cd, 0, 99, 0); o.bad = nI(o.bad, 0, 99, 0);
    o.tries = nI(o.tries, 0, 99, 0); o.ever = o.ever ? 1 : 0; o.n = nI(o.n, 0, 99999, 0); o.ns = nI(o.ns, 0, 99, 0);
    o.since = obj(o.since) && num(o.since.s) ? { s: o.since.s | 0, w: nI(o.since.w, 0, 999, 0) } : null;
    o.last = obj(o.last) && num(o.last.y) && num(o.last.n) ? { y: o.last.y | 0, n: o.last.n | 0 } : null;
    o.log = Array.isArray(o.log) ? o.log.filter(function (e) { return obj(e) && num(e.s) && typeof e.t === 'string'; }).slice(-LOG_MAX) : [];
    if (!isH(c)) o.st = 0;
    return o;
  }
  function peek(c) { return c && obj(c.capt) ? c.capt : ensure(c ? JSON.parse(JSON.stringify({ mode: c.mode, myClub: c.myClub })) : null) || {}; }
  function isCapt(c) { return isH(c) && obj(c.capt) && c.capt.st === 2; }
  function logE(c, t) { var o = ensure(c); o.log.push({ s: c.season | 0, t: t }); if (o.log.length > LOG_MAX) o.log = o.log.slice(-LOG_MAX); }

  // ------------------------------------------------------------------ requisitos
  /** Requisitos de ahora: {ok, items:[{k, t, v, need, ok, txt}], rank, keep}. Puro. */
  function reqs(c) {
    var o = peek(c), L = mates(c), me = myOvr(c), pos = myPos(c);
    var above = L.filter(function (x) { return x.pos !== 'L' && (x.ovr | 0) > me; }).length, rank = above + 1;
    var lib = pos === 'L', chem = c.chem | 0, coach = c.coach | 0, jw = o.jw | 0;
    var items = [
      { k: 'pos', t: 'Puesto', ok: !lib, txt: lib ? 'El líbero no puede llevar el brazalete' : 'Puedes llevar el brazalete' },
      { k: 'rank', t: 'Media en la plantilla', v: rank, need: REQ.rank, ok: !lib && rank <= REQ.rank, txt: ord(rank) + ' (' + me + ')' },
      { k: 'chem', t: 'Química del equipo', v: chem, need: REQ.chem, ok: chem >= REQ.chem, txt: chem + '/' + REQ.chem },
      { k: 'coach', t: 'Entrenador', v: coach, need: REQ.coach, ok: coach >= REQ.coach, txt: coach + '/' + REQ.coach },
      { k: 'weeks', t: 'Jornadas en el club', v: Math.min(jw, REQ.weeks), need: REQ.weeks, ok: jw >= REQ.weeks, txt: Math.min(jw, REQ.weeks) + '/' + REQ.weeks }
    ];
    var ok = isH(c) && c.myClub >= 0 && items.every(function (x) { return x.ok; });
    var keep = !lib && chem >= KEEP.chem && coach >= KEEP.coach;
    return { ok: ok, items: items, rank: rank, keep: keep };
  }
  /** Votación del vestuario (pura, determinista por jornada): {yes, n, need, win, names: [quién te vota]} */
  function voteOf(c) {
    var o = peek(c), L = mates(c), me = myOvr(c), R = reqs(c), r = rngOf(c.seed, 'cap-vote', c.season | 0, c.phase || '', c.week | 0, o.tries | 0);
    var notes = Array.isArray(c.notes) ? c.notes.slice(-5).map(function (x) { return +x.nota; }).filter(function (v) { return isFinite(v); }) : [];
    var nota = notes.length ? notes.reduce(function (a, b) { return a + b; }, 0) / notes.length : 6.5;
    var base = 0.36 + ((c.chem | 0) - REQ.chem) / 100 + (R.rank === 1 ? 0.15 : R.rank === 2 ? 0.1 : R.rank <= REQ.rank ? 0.05 : 0) + (nota - 6.5) * 0.08 + ((c.coach | 0) - REQ.coach) / 200 + Math.min(3, o.tries | 0) * 0.05;
    var yes = 0, names = [];
    L.forEach(function (x) {
      var p = clamp(base - ((x.ovr | 0) > me ? 0.15 : 0), 0.05, 0.95);
      if (r() < p) { yes++; names.push(x.name); }
    });
    var n = L.length, need = Math.floor(n / 2) + 1;
    return { yes: yes, n: n, need: need, win: n > 0 && yes >= need, names: names };
  }
  /** Vicecapitanía cuando el brazalete es tuyo: la mejor media de la plantilla que no sea líbero (para la historia y el acta). */
  function viceOf(c) {
    var best = null; mates(c).forEach(function (x) { if (x.pos !== 'L' && (!best || (x.ovr | 0) > (best.ovr | 0))) best = x; });
    return best;
  }

  // ------------------------------------------------------------------ cambios de estado
  function become(c, v) {
    var o = ensure(c), firstTime = !o.ever;
    o.st = 2; o.ever = 1; o.bad = 0; o.run = 0; o.cd = 0; o.since = { s: c.season | 0, w: c.week | 0 }; o.last = { y: v.yes, n: v.n };
    logE(c, 'Brazalete en ' + clubName(c) + ' (' + v.yes + ' de ' + v.n + ' votos)');
    var CL = VB.CareerLife, fx = [];
    if (CL && CL.applyEff) try { fx = CL.applyEff(c, { fame: FX.fame, fameMin: FX.fameMin, coach: 3 }) || []; } catch (e) { fx = []; }
    msg(c, firstTime ? 'El brazalete es tuyo' : 'Vuelves a llevar el brazalete',
      'La plantilla de ' + clubName(c) + ' ha votado: ' + v.yes + ' de ' + v.n + ' votos para ti. Desde el próximo partido sales de capitán en el acta, ' +
      'el árbitro habla contigo y tus compañeros de pista juegan más conjuntados. Cuida el vestuario: con la química por debajo de ' + KEEP.chem +
      ' o la confianza del entrenador por debajo de ' + KEEP.coach + ' durante ' + KEEP.bad + ' jornadas, lo pierdes.' + (fx.length ? ' ' + fx.join('. ') + '.' : ''));
    if (CL && CL.check) try { CL.check(c); } catch (e) { }
  }
  function lose(c, why) {
    var o = ensure(c); if (o.st !== 2) return;
    o.st = 0; o.bad = 0; o.run = 0; o.cd = VOTE_CD + 2; o.since = null;
    logE(c, 'Dejas el brazalete (' + why + ')');
    msg(c, 'Ya no llevas el brazalete', why === 'líbero' ? 'Has pasado a líbero y el líbero no puede ser capitán: el brazalete pasa a otra persona de la plantilla.'
      : 'El vestuario ya no te sigue como antes y el entrenador da el brazalete a otra persona. Recupera la química y la confianza y la plantilla volverá a votarte.');
  }

  // ------------------------------------------------------------------ ganchos (VB.CareerExt)
  function onMatch(c, sum) {
    if (!isH(c)) return;
    var o = ensure(c);
    if (c.myClub < 0) return;
    if (o.club !== (c.myClub | 0)) { o.club = c.myClub | 0; o.jw = 0; o.run = 0; o.st = o.st === 2 ? 0 : o.st; }
    o.jw = Math.min(9999, o.jw + 1);
    var R = reqs(c), played = !!(sum && !sum.bench && !sum.out);
    if (o.st === 2) {
      o.n++;
      if (myPos(c) === 'L') { lose(c, 'líbero'); return; }
      if (played) c.chem = clamp((c.chem | 0) + FX.chem, 0, 100);
      o.bad = R.keep ? 0 : o.bad + 1;
      if (o.bad === 1) msg(c, 'El vestuario se enfría', 'Como capitanía, el ambiente cuenta: la química (' + (c.chem | 0) + ') o la confianza del entrenador (' + (c.coach | 0) + ') están por debajo de lo que pide el brazalete. ' + plural(KEEP.bad - 1, 'jornada más', 'jornadas más') + ' así y lo pierdes.');
      if (o.bad >= KEEP.bad) lose(c, 'vestuario');
      return;
    }
    if (o.cd > 0) o.cd--;
    if (!R.ok) {
      o.run = 0;
      if (o.st === 1 && !R.items.every(function (x) { return x.ok || x.k === 'weeks'; })) { o.st = 0; }
      return;
    }
    o.run++;
    if (o.st === 0) {
      o.st = 1;
      var vc = viceOf(c);
      msg(c, 'Se habla de ti para el brazalete', 'En el vestuario de ' + clubName(c) + ' se comenta que podrías llevar el brazalete' + (vc ? ', y ' + first(vc.name) + ' lo ve bien' : '') + '. ' +
        'Si sigues así ' + plural(Math.max(1, REQ.run - o.run), 'jornada más', 'jornadas más') + ', la plantilla votará.');
    }
    if (o.st === 1 && o.run >= REQ.run && o.cd === 0) {
      var v = voteOf(c);
      if (v.win) become(c, v);
      else {
        o.tries = Math.min(99, o.tries + 1); o.cd = VOTE_CD; o.run = 0; o.last = { y: v.yes, n: v.n };
        logE(c, 'Votación: ' + v.yes + ' de ' + v.n);
        msg(c, 'Votación del brazalete: aún no', 'La plantilla ha votado y te faltan apoyos: ' + v.yes + ' de ' + v.n + ' votos (hacían falta ' + v.need + '). ' +
          'En ' + plural(VOTE_CD, 'jornada', 'jornadas') + ' se puede volver a votar. Buenas notas y buen ambiente en el vestuario suman.');
      }
    }
  }
  function onJoin(c) {
    var o = ensure(c), was = o.st === 2;
    if (was) logE(c, 'Dejas el brazalete al cambiar de club');
    o.st = 0; o.jw = 0; o.run = 0; o.cd = 0; o.bad = 0; o.tries = 0; o.since = null; o.last = null; o.club = num(c.myClub) ? c.myClub | 0 : -1;
    if (was && isH(c)) msg(c, 'Brazalete nuevo, vestuario nuevo', 'El brazalete se queda en tu club anterior. En ' + clubName(c) + ' tendrás que ganártelo: media, química con el equipo y la confianza del entrenador.');
  }
  function onSeason(c) {
    var o = ensure(c);
    if (o.st === 2) { o.ns = Math.min(99, o.ns + 1); logE(c, 'Temporada acabada con el brazalete'); var CL = VB.CareerLife; if (CL && CL.check) try { CL.check(c); } catch (e) { } }
  }
  /** Antes del partido: acta (el capitán eres tú solo con el brazalete), look y compañeros más conjuntados. */
  function onSetup(c, m) {
    if (!isH(c) || !m || !m.career) return;
    var cs = m.career, acta = cs.acta, cap = isCapt(c), meNum = c.player ? c.player.num | 0 : -1;
    if (acta && Array.isArray(acta.capt)) {
      var conv = [].concat(Array.isArray(m.nums) && Array.isArray(m.nums[0]) ? m.nums[0] : [], Array.isArray(m.bench) && Array.isArray(m.bench[0]) ? m.bench[0].map(function (x) { return x && x.num | 0; }) : []);
      if (cap && conv.indexOf(meNum) >= 0) acta.capt[0] = meNum;
      else if ((acta.capt[0] | 0) === meNum) {   // (sin brazalete no sales de capitán en el acta aunque tengas la mejor media)
        var cand = mates(c).filter(function (x) { return x.pos !== 'L' && conv.indexOf(x.num | 0) >= 0; }).sort(function (a, b) { return (b.ovr | 0) - (a.ovr | 0) || (a.num | 0) - (b.num | 0); });
        acta.capt[0] = cand.length ? cand[0].num | 0 : 0;
      }
    }
    if (!cap) return;
    cs.capt = 1;
    var A = Array.isArray(m.attrs) ? m.attrs[0] : null, me = num(m.ctrlIdx) ? m.ctrlIdx : -1;
    if (Array.isArray(A)) A.forEach(function (st, i) { if (i !== me && st) CHEM_KEYS.forEach(function (k) { if (num(st[k])) st[k] = clamp(st[k] + FX.mates, 1, 99); }); });
    if (Array.isArray(m.bench) && Array.isArray(m.bench[0])) m.bench[0].forEach(function (b) { if (b && b.st && (b.num | 0) !== meNum) CHEM_KEYS.forEach(function (k) { if (num(b.st[k])) b.st[k] = clamp(b.st[k] + FX.mates, 1, 99); }); });
  }
  function hook(c, kind, a, b) {
    if (!CC.enabled || !c) return;
    if (kind === 'create') { ensure(c); return; }
    if (!isH(c)) return;
    if (kind === 'match') onMatch(c, a, b);
    else if (kind === 'join') onJoin(c, a);
    else if (kind === 'season') onSeason(c);
    else if (kind === 'setup') onSetup(c, a);
  }

  // ------------------------------------------------------------------ interfaz (VB.CareerUIExt)
  var ARM = '<svg class="cpt-ic" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 17c10-3 22-3 32 0v14c-10 3-22 3-32 0z" fill="var(--sp-gold,#f5c400)" stroke="var(--sp-ink,#15102a)" stroke-width="3" stroke-linejoin="round"/><path d="M29 19.5a7 7 0 1 0 0 9" fill="none" stroke="var(--sp-ink,#15102a)" stroke-width="3.4" stroke-linecap="round"/></svg>';
  function qB(HLP, t, x) { return HLP && typeof HLP.q === 'function' ? HLP.q(t, x) : ''; }
  var HELP = 'El brazalete se gana con media (una de las ' + REQ.rank + ' mejores de la plantilla, sin ser líbero), química con el equipo (' + REQ.chem + '), confianza del entrenador (' + REQ.coach + ') y ' + REQ.weeks + ' jornadas en el club. ' +
    'Con todo ' + REQ.run + ' jornadas seguidas, vota la plantilla. Con el brazalete sales de capitán en el acta, el árbitro habla contigo, tus compañeros juegan más conjuntados y la química sube cada partido.';
  function cardHTML(c, HLP) {
    if (!isH(c) || !c.player || c.phase === 'pick' || c.myClub < 0) return '';
    var o = peek(c), R = reqs(c);
    if (o.st === 2) {
      var vc = viceOf(c), warn = !R.keep;
      return '<div class="card cpt cpt-on"><h3>' + ARM + 'Llevas el brazalete' + qB(HLP, 'Capitanía', HELP) + '</h3>' +
        '<p>Capitanía de <b>' + esc(clubName(c)) + '</b>' + (o.since ? ' desde la temporada ' + o.since.s : '') + (o.last ? ' (' + o.last.y + ' de ' + o.last.n + ' votos)' : '') + '. ' +
        plural(o.n, 'jornada', 'jornadas') + ' con el brazalete' + (o.ns ? ', ' + plural(o.ns, 'temporada acabada', 'temporadas acabadas') : '') + '.</p>' +
        '<ul class="cpt-fx"><li>Sales de capitán en el acta y el árbitro habla contigo</li><li>Tus compañeros de pista, +' + FX.mates + ' en recepción, colocación y reflejos</li><li>Química +' + FX.chem + ' cada partido que juegas</li>' + (vc ? '<li>Vicecapitanía: ' + esc(vc.name) + '</li>' : '') + '</ul>' +
        (warn ? '<p class="cpt-warn" role="status">' + [(c.chem | 0) < KEEP.chem ? 'Química ' + (c.chem | 0) + ' (mínimo ' + KEEP.chem + ')' : '', (c.coach | 0) < KEEP.coach ? 'Entrenador ' + (c.coach | 0) + ' (mínimo ' + KEEP.coach + ')' : ''].filter(Boolean).join(' y ') + '. ' + (o.bad ? plural(Math.max(1, KEEP.bad - o.bad), 'jornada más', 'jornadas más') + ' así y lo pierdes.' : 'Si sigue así, peligra.') + '</p>' : '') +
        '</div>';
    }
    var rows = R.items.filter(function (x) { return x.k !== 'pos' || !x.ok; }).map(function (x) {
      var nS = mates(c).filter(function (m) { return m.pos !== 'L'; }).length + 1;
      var pct = x.need ? Math.round(100 * clamp(x.k === 'rank' ? (x.v <= x.need ? 1 : (nS - x.v) / Math.max(1, nS - x.need)) : x.v / x.need, 0, 1)) : (x.ok ? 100 : 0);
      return '<div class="pbar cpt-r' + (x.ok ? ' cpt-ok' : '') + '"><span>' + esc(x.t) + '</span><span class="bar"><i style="width:' + pct + '%"></i></span><b>' + (x.ok ? '<span class="cpt-y" aria-hidden="true">✓</span>' : '') + esc(x.txt) + '</b></div>';
    }).join('');
    var st = o.st === 1 ? (o.cd ? 'Nueva votación en ' + plural(o.cd, 'jornada', 'jornadas') + (o.last ? ' (la última: ' + o.last.y + ' de ' + o.last.n + ')' : '') + '.'
      : R.ok ? 'La plantilla vota en ' + plural(Math.max(1, REQ.run - o.run), 'jornada', 'jornadas') + ' si sigues así.' : 'Se habla de ti en el vestuario.') : (o.ever ? 'Ya llevaste el brazalete. Vuelve a ganártelo.' : 'Cumple todo y la plantilla votará.');
    return '<div class="card cpt"><h3>' + ARM + 'El brazalete' + qB(HLP, 'Capitanía', HELP) + '</h3>' + rows +
      '<p class="muted">Hace falta estar entre las ' + REQ.rank + ' mejores medias de la plantilla (sin ser líbero), química ' + REQ.chem + ', entrenador ' + REQ.coach + ' y ' + REQ.weeks + ' jornadas en el club. ' + st + '</p></div>';
  }
  function matchLine(c) {
    if (!isH(c) || c.myClub < 0 || c.phase === 'pick') return '';
    var o = peek(c);
    if (o.st === 2) return '<p class="cpt-line">' + ARM + '<span>Juegas con el brazalete de <b>' + esc(clubName(c)) + '</b></span></p>';
    if (o.st !== 1) return '';
    var R = reqs(c), t = o.cd ? 'Nueva votación del brazalete en ' + plural(o.cd, 'jornada', 'jornadas')
      : R.ok ? 'La plantilla vota el brazalete en ' + plural(Math.max(1, REQ.run - o.run), 'jornada', 'jornadas') : 'Se habla de ti para el brazalete';
    return '<p class="cpt-line cpt-cand">' + ARM + '<span>' + t + '</span></p>';
  }
  function dot(c, where) { var o = peek(c); return where === 'state' && isH(c) && o.st === 1 && reqs(c).ok; }
  var Q = ':root:not(#_):not(#_):not(#_) #career';
  function css() {
    return [
      Q + ' .cpt h3{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px}',
      Q + ' .cpt .cpt-ic{width:30px;height:30px;flex:none;transform:rotate(-8deg)}',
      Q + ' .cpt.cpt-on{box-shadow:inset 0 0 0 3px rgba(245,196,0,.6),0 4px 0 rgba(0,0,0,.25)}',
      Q + ' .cpt .cpt-fx{margin:6px 0 4px;padding-left:20px}',
      Q + ' .cpt .cpt-fx li{margin:2px 0}',
      Q + ' .cpt .cpt-warn{margin-top:6px;padding:6px 10px;border-radius:8px;background:rgba(224,67,90,.18);font-weight:700}',
      Q + ' .cpt .cpt-r.cpt-ok .bar i{background:var(--sp-teal,#1bb3a3)}',
      Q + ' .cpt .cpt-y{margin-right:4px;color:var(--sp-teal,#1bb3a3)}',
      Q + ' .cpt-line{display:flex;align-items:center;gap:8px;margin:0 0 8px;padding:6px 12px;border-radius:10px 14px 9px 13px;background:var(--sp-ink,#15102a);color:var(--sp-cream,#fff4dc);box-shadow:0 0 0 2px rgba(245,196,0,.7);font-weight:700;width:fit-content;max-width:100%;margin-bottom:16px}',
      Q + ' .cpt-line .cpt-ic{width:26px;height:26px;flex:none;transform:rotate(-8deg)}'
    ].join('\n');
  }

  // ------------------------------------------------------------------ demo (capturas: ?debug=… de la Carrera)
  function _demo(c, k) {
    if (!isH(c)) return;
    var o = ensure(c);
    if (k === 'on') { o.st = 2; o.ever = 1; o.n = 9; o.ns = 1; o.since = { s: c.season | 0, w: 2 }; o.last = { y: 9, n: 11 }; o.jw = Math.max(o.jw, 12); }
    else if (k === 'near') { o.st = 1; o.jw = Math.max(o.jw, REQ.weeks); o.run = 1; c.chem = Math.max(c.chem | 0, 72); c.coach = Math.max(c.coach | 0, 63); }
  }

  CC.ensure = ensure; CC.reqs = reqs; CC.voteOf = voteOf; CC.isCapt = isCapt; CC.viceOf = viceOf; CC.cardHTML = cardHTML; CC.hook = hook;
  CC._demo = _demo; CC._t = { REQ: REQ, KEEP: KEEP, FX: FX, VOTE_CD: VOTE_CD, myOvr: myOvr };
  VB.CareerCapt = CC;
  (VB.CareerExt = VB.CareerExt || []).push({ id: ID, hook: hook, _demo: _demo });
  (VB.CareerUIExt = VB.CareerUIExt || []).push({ id: ID, prefix: 'cpt-', ui: { state: cardHTML, matchTop: matchLine }, msgK: { capt: 'Capitanía' }, dot: dot, css: css });
})(typeof window !== 'undefined' ? window : globalThis);
