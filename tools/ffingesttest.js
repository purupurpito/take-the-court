#!/usr/bin/env node
/* TAKE THE COURT — tools/ffingesttest.js
 * Lotes de eventos con muchos pasos de la sim (main.js ffRun, «Saltar» del banquillo de la Carrera 6v6, y uiIngest de las escenas de
 * depuración) con un challenge anulado dentro: solo se deshace el punto mal pitado, una vez, justo antes del 'point' que se vuelve a
 * pitar (el último 'point' anterior al challengeResult con overturned). Antes cada 'point' del lote borraba el anterior.
 *  (1) UI.ingest (js/ui.js, extraído tal cual): lotes sintéticos [A, B, P, P'+CR anulado], el punto mal pitado en el lote anterior,
 *      dos challenges anulados en el mismo lote.
 *  (2) Partidos de verdad (autopilot, los dos equipos piden challenges; árbitro que falla casi siempre cerca de la línea y CPU que
 *      siempre reclama sus errores, para que haya muchos anulados) con los eventos en lotes de muchos pasos: los puntos de la hoja
 *      (UI.ingest) y los de la Carrera (VB.Career.ingest, M.rallies) = marcador de la sim; y lo mismo que paso a paso.
 * Uso: node tools/ffingesttest.js [partidos = 6]   (sale con 1 si algo falla)
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const N = Math.max(1, +(process.argv[2] || 6));
let fails = 0, oks = 0;
const ok = (msg, cond, extra) => { if (cond) oks++; else { fails++; console.log('  FALLO: ' + msg + (extra !== undefined ? ' (' + extra + ')' : '')); } };

// ---- UI.ingest de js/ui.js (newStats, tally…untally, ovrPoints, msIngest e ingest tal cual) ----
const UI_SRC = fs.readFileSync(path.join(ROOT, 'js/ui.js'), 'utf8');
function cut(src, from, to) {
  const a = src.indexOf(from); if (a < 0) throw new Error('ui.js: no encuentro ' + from);
  const b = src.indexOf(to, a); if (b < 0) throw new Error('ui.js: no encuentro ' + to);
  return src.slice(a, b);
}
const UI_TALLY = cut(UI_SRC, '  function newStats() {', '  var stats = newStats();') +
  cut(UI_SRC, '  function tally(e) {', '  /** Puntos del set decisivo') +
  'var VB = {}, ctx = { game: null };\n' + cut(UI_SRC, '  function msIngest(e, g) {', '  function msDom() {') +
  'var stats = newStats();\nvar API = {\n' + cut(UI_SRC, '    ingest: function (events, g) {', '    /** ONLINE (fase 6)') +
  '  stats: function () { return stats; }\n};\n';
function mkUI() { const c = {}; vm.createContext(c); vm.runInContext(UI_TALLY, c, { filename: 'ui.js (ingest)' }); return c.API; }

// ---- (1) lotes sintéticos ----
const pt = (team, how) => ({ type: 'point', team, how: how || 'kill', reason: 'in', lastKind: 'spike', rallyHits: 3, score: [0, 0] });
const CR = { type: 'challengeResult', team: 1, overturned: true };
function pts(U) { const s = U.stats(); return [s.t[0].points, s.t[1].points]; }
{
  // A (0), B (1), P mal pitado (0), P' que se vuelve a pitar (1) + challenge anulado: de verdad 1-2
  const U = mkUI(); U.ingest([{ type: 'newMatch' }, pt(0), pt(1), pt(0), pt(1), CR], {});
  ok('lote [A, B, P, P\'+CR]: hoja 1-2', pts(U).join() === '1,2', pts(U).join());
}
{
  // el punto mal pitado en el lote anterior: el primer punto de este lote no quita nada bueno
  const U = mkUI(); U.ingest([{ type: 'newMatch' }, pt(0), pt(1), pt(0)], {}); U.ingest([pt(1), CR, pt(0), pt(0)], {});
  ok('P en el lote anterior: hoja 3-2', pts(U).join() === '3,2', pts(U).join());
}
{
  // dos challenges anulados en el mismo lote, con puntos entre medias
  const U = mkUI(); U.ingest([{ type: 'newMatch' }, pt(0), pt(0), pt(1), CR, pt(1), pt(0), pt(1), CR, pt(0)], {});
  ok('dos challenges anulados en un lote: hoja 2-3', pts(U).join() === '2,3', pts(U).join());
}
{
  // challenge que NO se anula: no se deshace nada
  const U = mkUI(); U.ingest([{ type: 'newMatch' }, pt(0), pt(1), { type: 'challengeResult', team: 0, overturned: false }, pt(0)], {});
  ok('challenge no anulado: hoja 2-1', pts(U).join() === '2,1', pts(U).join());
}

// ---- (2) partidos de verdad en lotes grandes ----
function loadSim() {
  const mem = {};
  const ls = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const ctx = { console: { log: console.log, error: console.error, warn: () => { }, info: () => { } }, Math, Date, JSON, Set, localStorage: ls, process: { env: {} } };
  ctx.globalThis = ctx; ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ['js/sim.js', 'js/ai.js', 'js/ai6.js', 'js/prog.js', 'js/badges.js', 'js/leagues.js', 'js/rating.js', 'js/consignas.js', 'js/career.js'])
    if (fs.existsSync(path.join(ROOT, f))) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  return ctx.VB;
}
let ovrTot = 0, multiTot = 0, longN = 0;   // longN = partidos con lotes de 20 o 60 s (en los de 6 s casi nunca caben dos puntos)
for (let n = 0; n < N; n++) {
  const VB = loadSim(), S = VB.Sim, K = VB.Career, DT = 1 / VB.C.SIM_HZ;
  const six = n % 2 === 0;
  // árbitro que falla casi siempre hasta 50 cm de la línea (el tope de refOf), 5 challenges por set y una CPU que pide SIEMPRE
  // el challenge cuando el árbitro se equivoca (solo en este contexto vm: cada partido carga su sim): muchos challenges anulados
  // y varios lotes con más de un punto, sin depender de la suerte de la semilla
  const ref = { d1: 0.2, p1: 1, d2: 0.35, p2: 0.95, d3: 0.5, p3: 0.9, chal: 5 };
  VB.CHAL.cpuP = VB.CHAL.cpuFarP = 1;
  const g = S.createGame(six ? { format: '6v6', seed: 900 + n * 31, difficulty: 'normal', ctrl: 'one', ctrlRole: 'OH', points: 15, demo: false, autopilot: true, ref }
    : { seed: 900 + n * 31, difficulty: 'normal', points: 15, demo: false, autopilot: true, ref });
  // la Carrera no cuenta con autopilot (main.js tampoco): una vista de la partida sin autopilot y con g.career, como ambientetest
  const gw = Object.create(g); gw.autopilot = false; gw.career = { mode: six ? 'hall' : 'beach', trial: false, role: 'atk', pos: six ? 'OH' : undefined, meOn: true };
  const Ub = mkUI(), Us = mkUI();
  const steps = Math.round([6, 20, 60][n % 3] / DT);   // lotes de 6, 20 o 60 s de juego (ffRun: trozos de 2 s, todos los que caben en 8 ms)
  if (n % 3) longN++;
  let batch = [], ev = [], real = 0, kStep = 0, over = false;
  const flush = () => {
    if (!batch.length) return;
    let p = 0, o = false; for (const e of batch) { if (e.type === 'point') p++; if (e.type === 'challengeResult' && e.overturned) o = true; }
    if (o && p > 1) multiTot++;
    K.ingest(batch, gw); Ub.ingest(batch, g); batch = [];
  };
  for (let i = 0; i < 90 * 60 / DT && !over; i++) {
    if (i) S.step(g, DT, null);
    ev.length = 0; S.drainEvents(g, ev);
    if (ev.length) Us.ingest(ev.slice(), g);
    for (const e of ev) {
      batch.push(e);
      if (e.type === 'point') real++;
      if (e.type === 'challengeResult' && e.overturned) { ovrTot++; real--; }
      if (e.type === 'gameOver') over = true;
    }
    if (++kStep >= steps) { kStep = 0; flush(); }
  }
  flush();
  const sc = g.setScores.reduce((a, s) => [a[0] + s[0], a[1] + s[1]], [0, 0]);
  const lbl = (six ? '6v6' : '2v2') + ' semilla ' + (900 + n * 31) + ' (lotes de ' + Math.round(steps * DT) + ' s)';
  ok(lbl + ': partido acabado', over);
  ok(lbl + ': hoja en lotes = marcador', pts(Ub).join() === sc.join(), pts(Ub).join() + ' frente a ' + sc.join());
  ok(lbl + ': hoja en lotes = paso a paso', JSON.stringify(Ub.stats().t) === JSON.stringify(Us.stats().t));
  const M = K._M && K._M();
  ok(lbl + ': Carrera, puntos jugados = marcador', M && M.rallies === sc[0] + sc[1], (M && M.rallies) + ' frente a ' + (sc[0] + sc[1]));
  ok(lbl + ': puntos reales = marcador', real === sc[0] + sc[1], real + ' frente a ' + (sc[0] + sc[1]));
}
// mínimos con margen (con 6 partidos salen ~30 y ~20): uno por partido; si bajan de aquí, la cobertura de anulados se ha quedado en nada
ok('hay challenges anulados en los partidos (' + ovrTot + ')', ovrTot >= N);
ok('hay varios lotes con un challenge anulado y más de un punto (' + multiTot + ')', multiTot >= longN);
console.log((fails ? 'FALLOS: ' + fails : 'TODO OK') + ' (' + oks + ' comprobaciones, ' + ovrTot + ' challenges anulados, ' + multiTot + ' lotes con varios puntos)');
process.exit(fails ? 1 : 0);
