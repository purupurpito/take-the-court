#!/usr/bin/env node
/* TAKE THE COURT — tools/simtopetest.js: tope de simulados de la Carrera (career.js SIM_RUN = 3, 1-dic-2026).
 * Playa y pista: el botón (simulateNext con {user: true}) deja 3 seguidos y el 4º devuelve null; jugar uno pone la cuenta a cero;
 * los simulados automáticos (sin user) no cuentan ni se bloquean; el banquillo no toca la cuenta. Node puro (vm, sin DOM).
 *   node tools/simtopetest.js
 */
'use strict';
const H = require('./storyhelp');
let fails = 0, oks = 0;
function ok(cond, what) { if (cond) oks++; else { fails++; console.log('  FALLO: ' + what); } }
function mine(K, n) { for (let g = 0; g < 40; g++) { if (K.load().phase === 'off') K.stay(1); const x = K.next(K.load()); if (!x || !x.bench) return x; K.benchNext(); } return null; }
for (const mode of ['beach', 'hall']) {
  console.log('== ' + mode);
  const B = H.boot(), K = B.C, hall = mode === 'hall';
  const c = K.create({ mode, name: 'Tope', num: 5, role: hall ? 'OH' : 'atk', seed: 11, now: 1 });
  K.acceptOffer(c.offers.findIndex(x => !x.trial), 2);
  ok(K.SIM_RUN === 3, 'SIM_RUN es 3');
  ok(K.simLeft(K.load()) === 3, 'al empezar quedan 3');
  // simula a botón hasta que quede 1 (en la pista, desde el banquillo sin llegar a entrar no cuenta: no has jugado)
  const simUser = () => { for (let i = 0; i < 40; i++) { mine(K); const b0 = K.load().career.sim | 0; if (!K.simulateNext(K.load(), { user: true })) return false; if ((K.load().career.sim | 0) > b0) return true; } return false; };
  ok(simUser() && simUser(), 'dos simulados a botón');
  ok(K.simLeft(K.load()) === 1, 'queda 1');
  let au = false; for (let i = 0; i < 40 && !au; i++) { mine(K); const b0 = K.load().career.sim | 0; if (!K.simulateNext(K.load())) break; au = (K.load().career.sim | 0) > b0; }
  ok(au, 'un simulado automático sí sale');
  ok(K.simLeft(K.load()) === 1, 'y no cuenta (queda 1)');
  ok(simUser(), 'el 3º a botón');
  ok(K.simLeft(K.load()) === 0, 'después quedan 0');
  mine(K);
  ok(K.load().phase !== 'off', 'aún queda temporada');
  const s0 = JSON.stringify(K.load().career);
  ok(K.simulateNext(K.load(), { user: true }) === null, 'el 4º desde el botón no se simula');
  ok(JSON.stringify(K.load().career) === s0, 'y la Carrera no cambia');
  mine(K); H.playOne(B, hall, true);
  ok(K.simLeft(K.load()) === 3, 'jugar uno la pone a cero (quedan ' + K.simLeft(K.load()) + ')');
  ok(K.load().simRun === 0, 'simRun = 0 en el guardado');
}
console.log('\n' + oks + ' ok, ' + fails + ' fallos'); process.exit(fails ? 1 : 0);
