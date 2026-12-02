/* TAKE THE COURT — tools/capttest.js (owner: carrera)
 * Pruebas de la capitanía de la Carrera de pista (js/career-capt.js, VB.CareerCapt). Node puro (vm, sin DOM): node tools/capttest.js
 *  1. Carga y ensure: guardado sin c.capt y c.capt corrupto reparan sin lanzar; en la playa nunca hay capitanía.
 *  2. Temporadas reales (pista, varias semillas): st solo pasa a 2 tras una votación con mayoría; con la capitanía, el acta te pone de
 *     capitán y career.capt (de ahí sale la raya bajo el número); sin él, el acta nunca te pone a ti. Logro 'capt' ⇔ c.capt.ever.
 *  3. Líbero: nunca llega a votación ni tiene la capitanía.
 *  4. Perderlo: química baja KEEP.bad jornadas seguidas → st 0 con mensaje; cambiar de club → st 0.
 *  5. Determinismo: la misma semilla da el mismo c.capt.
 *  6. Textos de la bandeja 'capt': sin «{», «undefined», «NaN», «·» ni «1.er».
 *  7. Calibrado (informativo): en qué temporada (1-5) llega la capitanía.
 * Salida «TODO OK» o los fallos; process.exit(fails ? 1 : 0).
 */
'use strict';
const H = require('./storyhelp');
const CAPT = 'js/career-capt.js';
let fails = 0, oks = 0;
function ok(c, what) { if (c) oks++; else { fails++; if (fails < 60) console.log('  FALLO: ' + what); } }
function sec(t) { console.log('§' + t); }
const UP = ['spike', 'recv', 'jump', 'dig', 'serve', 'react', 'speed', 'block', 'ctl', 'set'];
const BAD = /\{|undefined|NaN|·|1\.er/;

function boot() { return H.boot({ story: true, extra: [CAPT] }); }
function mk(B, seed, pos) {
  const K = B.C, c = K.create({ mode: 'hall', name: 'Ares Belmonte', num: 8, pos: pos || 'OH', seed, now: 1 });
  K.acceptOffer(c.offers.findIndex(x => !x.trial), 2);
  return K.load();
}
/** Una jornada: 1 de cada 2 jugada (gana 4 de 5), el resto simulada; contesta la decisión de career-life con 0. */
function step(B, i) {
  const K = B.C, L = B.VB.CareerLife;
  { const z = K.load(); let k = 0; while ((z.player.pts | 0) > 0 && k++ < 40) K.bump(UP[k % UP.length]); }   // (como una persona: gasta los puntos de mejora)
  const c = K.load(), n = K.next(c);
  if (!n) return false;
  if (i % 2 === 0) H.playOne(B, true, (i % 5) !== 0);
  else if (n.bench) K.benchNext(); else K.simulateNext();
  const ev = L && L.pendingEvent(K.load()); if (ev) L.answer(0);
  return true;
}
function season(B, each) {
  const K = B.C; let i = 0, g = 0;
  while (K.load().phase !== 'off' && g++ < 90) { if (!step(B, i++)) break; if (each) each(K.load()); }
  K.stay(1);
  if (K.load().phase === 'off') { const j = (K.load().offers || []).findIndex(o => !o.trial); if (j >= 0) K.acceptOffer(j, 1); }
}
function captMsgs(c) { return (c.inbox || []).filter(m => m && m.k === 'capt'); }

// ------------------------------------------------------------------ 1
sec('1 carga y ensure');
{
  const B = boot(), CC = B.VB.CareerCapt;
  ok(!!CC && typeof CC.ensure === 'function', 'VB.CareerCapt existe');
  const c = mk(B, 11);
  ok(c.capt && c.capt.st === 0, 'carrera nueva: c.capt con st 0');
  c.capt = { st: 'x', jw: -5, log: 'no', since: 3, last: { y: 'a' } };
  const o = CC.ensure(c);
  ok(o.st === 0 && o.jw === 0 && Array.isArray(o.log) && o.since === null && o.last === null, 'c.capt corrupto se repara');
  delete c.capt; let thrown = false; try { CC.reqs(c); CC.voteOf(c); CC.cardHTML(c, null); } catch (e) { thrown = e; }
  ok(!thrown, 'sin c.capt, reqs/voteOf/cardHTML no lanzan ' + (thrown && thrown.message));
  const b = B.C.create({ mode: 'beach', name: 'Playa', num: 7, role: 'atk', seed: 3, now: 1 });
  CC.ensure(b); b.capt.st = 2; CC.ensure(b);
  ok(b.capt.st === 0 && !CC.isCapt(b), 'playa: nunca capitanía');
}

// ------------------------------------------------------------------ 2 + 6 + 7
sec('2 temporadas reales');
const cal = [0, 0, 0, 0, 0, 0]; let N = 0;
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
  const B = boot(), K = B.C, CC = B.VB.CareerCapt;
  mk(B, seed); N++;
  let got = -1, prevSt = 0, sawVote = false;
  for (let s = 0; s < 5; s++) {
    season(B, c => {
      const o = c.capt;
      if (o.st === 2 && prevSt !== 2) { ok(!!o.last && o.last.y * 2 > o.last.n, 'semilla ' + seed + ': capitanía con mayoría (' + JSON.stringify(o.last) + ')'); sawVote = true; }
      if (o.st === 2 && got < 0) got = s;
      prevSt = o.st;
      const n = K.next(c);
      if (n && !n.bench) {
        const ms = K.matchSetup(K.load());
        if (ms && ms.career && ms.career.acta) {
          const mine = ms.career.acta.capt[0] === c.player.num;
          if (o.st === 2) ok(mine && ms.career.capt === 1, 'semilla ' + seed + ': con capitanía, capitán en el acta y career.capt');
          else ok(!mine && !ms.career.capt, 'semilla ' + seed + ': sin capitanía, no eres capitán en el acta');
        }
      }
    });
  }
  const c = K.load();
  ok(!!(c.life && c.life.ach && c.life.ach.capt) === !!c.capt.ever, 'semilla ' + seed + ': logro capt ⇔ ever');
  captMsgs(c).forEach(m => ok(!BAD.test(String(m.t) + String(m.x)), 'texto limpio: ' + m.t + ' | ' + m.x));
  ok(typeof CC.cardHTML(c, null) === 'string' && !/undefined|NaN/.test(CC.cardHTML(c, null)), 'tarjeta sin undefined/NaN');
  cal[got < 0 ? 5 : got]++;
}
console.log('  calibrado (' + N + ' carreras de receptor sin cambiar de club, 1 de cada 2 jugadas): capitanía en la temporada 1-5: ' + cal.slice(0, 5).join(', ') + '; nunca en 5: ' + cal[5]);

// ------------------------------------------------------------------ 3
sec('3 líbero');
{
  const B = boot(), K = B.C;
  mk(B, 5, 'L');
  for (let s = 0; s < 2; s++) season(B, c => ok(c.capt.st !== 2, 'líbero sin capitanía'));
  ok(!K.load().capt.ever, 'líbero: nunca');
}

// ------------------------------------------------------------------ 4
sec('4 perderlo');
{
  const B = boot(), K = B.C, CC = B.VB.CareerCapt;
  mk(B, 21);
  let c = K.load(); CC._demo(c, 'on'); K.save(c);
  for (let i = 0; i < 3; i++) { c = K.load(); c.chem = 10; K.save(c); step(B, 1); }
  c = K.load();
  ok(c.capt.st === 0, 'química baja ' + 3 + ' jornadas: pierde la capitanía (st ' + c.capt.st + ')');
  ok(captMsgs(c).some(m => /Ya no tienes la capitanía/.test(m.t)), 'mensaje de pérdida');
  c = K.load(); CC._demo(c, 'on'); K.save(c);
  B.VB.CareerExt.filter(x => x.id === 'capt')[0].hook(c, 'join', {});
  ok(c.capt.st === 0 && c.capt.jw === 0, 'cambiar de club: st 0 y jornadas a 0');
}

// ------------------------------------------------------------------ 5
sec('5 determinismo');
{
  const run = () => { const B = boot(); mk(B, 7); for (let s = 0; s < 2; s++) season(B); return JSON.stringify(B.C.load().capt); };
  ok(run() === run(), 'misma semilla, mismo c.capt');
}

console.log(fails ? '== ' + fails + ' FALLOS (' + oks + ' ok) ==' : 'TODO OK (' + oks + ' comprobaciones)');
process.exit(fails ? 1 : 0);
