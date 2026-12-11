#!/usr/bin/env node
/* TAKE THE COURT — tools/watchinjtest.js: «Ver el partido» de baja por lesión (1-dic-2026). Node puro (vm, sin DOM).
 * Playa y pista: de baja, matchSetup(null, {watch:true}) da el partido sin ti (el suplente en tu sitio, sin insignias), sano no;
 * VB.Career.watchDone cierra la jornada con ese resultado y da experiencia (> 0, la mitad de jugar con nota neutra); «Ver la jornada»
 * (benchNext) sigue sin experiencia; el botón del UI de lesiones lanza {play:{id:'inj', arg:'watch', auto:true}}; y de baja el tope
 * de simulados no se toca. node tools/watchinjtest.js
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const H = require('./storyhelp');
let fails = 0, oks = 0;
function ok(cond, what) { if (cond) oks++; else { fails++; console.log('  FALLO: ' + what); } }
function boot() {
  const B = H.boot();
  vm.runInContext(fs.readFileSync(path.join(H.ROOT, 'js/career-injury.js'), 'utf8'), B.cx);
  return B;
}
for (const mode of ['beach', 'hall']) {
  console.log('== ' + mode);
  const B = boot(), K = B.C, I = B.VB.CareerInjury, hall = mode === 'hall';
  const c = K.create({ mode, name: 'Lesio', num: 5, role: hall ? 'OH' : 'atk', seed: 21, now: 1 });
  K.acceptOffer(c.offers.findIndex(x => !x.trial), 2);
  for (let i = 0; i < 2; i++) { const n = K.next(K.load()); if (n && n.bench) K.benchNext(); else K.simulateNext(K.load()); }
  ok(K.matchSetup(null, { watch: true }) === null, 'sano: no hay «ver el partido»');
  ok(I._debugInjure(mode, hall ? 'rod2' : 'tob2', 3), 'lesión de prueba');
  const n = K.next(K.load());
  ok(n && n.bench && n.out && n.out.id === 'inj', 'de baja: la jornada va por el banquillo con id inj');
  ok(K.matchSetup() === null, 'de baja no hay partido normal');
  const m = K.matchSetup(null, { watch: true });
  ok(!!m && m.career && m.career.watch === true, 'de baja sí hay partido para ver');
  if (m) {
    ok(!m.badges, 'sin tus insignias');
    if (hall) ok(m.meSlot === -1 && m.meBench === -1 && m.names[0].indexOf('Lesio') < 0 && !m.bench[0].some(x => x.name === 'Lesio'), 'pista: no estás ni en el seis ni en el banquillo');
    else ok(m.career.player !== 'Lesio', 'playa: juega otro en tu sitio (' + m.career.player + ')');
  }
  const ui = I._uiExt.act('inj-watch');
  ok(ui && ui.play && ui.play.id === 'inj' && ui.play.arg === 'watch' && ui.play.auto === true, 'el botón lanza el partido de la extensión');
  const X = I._ext, xm = X.setup('watch');
  ok(!!xm && xm.career.watch && xm.career.pause && xm.career.pause.quit, 'X.setup da el partido con su pausa');
  const before = K.load(), xp0 = before.player.xp + before.player.lvl * 1e6, wk0 = JSON.stringify([before.week, before.phase, (before.notes || []).length, before.stats.bench | 0]);
  const res = hall ? { sets: [2, 1], setScores: [[25, 20], [22, 25], [15, 11]] } : { sets: [2, 0], setScores: [[21, 15], [21, 18]] };
  const end = X.done(res, { career: { mode } });
  const after = K.load();
  ok(end && /\+\d+ de experiencia/.test(end.html) && end.title === 'Victoria', 'la hoja final dice la experiencia');
  ok(after.last && after.last.watch === true && after.last.xp > 0, 'la jornada apunta la experiencia (' + (after.last && after.last.xp) + ')');
  ok(after.player.xp + after.player.lvl * 1e6 > xp0, 'el jugador gana experiencia');
  ok((after.player.matches | 0) === (before.player.matches | 0), 'visto desde la grada no cuenta como partido jugado (' + (before.player.matches | 0) + ' → ' + (after.player.matches | 0) + ')');
  ok(JSON.stringify(after.last.sets) === JSON.stringify(res.sets), 'con el resultado visto');
  ok(JSON.stringify([after.week, after.phase, (after.notes || []).length, after.stats.bench | 0]) !== wk0, 'la jornada avanza');
  // «Ver la jornada» sigue sin experiencia y sin tocar el tope
  const n2 = K.next(K.load());
  if (n2 && n2.bench && n2.out) {
    const sr0 = K.load().simRun | 0, s2 = K.benchNext();
    ok(s2 && s2.xp === 0 && s2.sim === true, '«Ver la jornada»: sin experiencia');
    ok((K.load().simRun | 0) === sr0, 'y no cuenta para el tope de simulados');
  } else ok(false, 'sigue de baja para probar «Ver la jornada»');
}
console.log('\n' + oks + ' ok, ' + fails + ' fallos'); process.exit(fails ? 1 : 0);
