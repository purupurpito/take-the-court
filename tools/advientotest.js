#!/usr/bin/env node
/* TAKE THE COURT — tools/advientotest.js (owner: ui_main; rama adviento)
 * Pruebas del calendario de adviento (js/adviento.js) SIN navegador: js/look.js + js/navidad.js + js/adviento.js en vm con un
 * localStorage falso. Fechas (30-nov fuera, 1-dic, 31-dic, 1-ene fuera), las 31 prendas del catálogo (una por día), el regalo de la
 * primera semana (7 prendas, una sola vez), la casilla de hoy al terminar un partido (una vez; un segundo partido no abre otra), el día
 * perdido no se recupera, qué partidos cuentan (demo, Entrenamiento, espectador, autopilot y depuración no), ?adviento= y ?navidate= solo
 * con ?debug=…, en depuración nada se concede, guardado roto o sin localStorage no rompe, y que index.html lo carga tras navidad.js.
 * Uso: node tools/advientotest.js        Escribe «TODO OK» al final si todo pasa; sale con 1 si falla algo.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
let fail = 0;
const check = (c, m) => { if (!c) { fail++; console.error('FALLO:', m); } else console.log('ok:', m); return !!c; };

function sandbox(search, opts) {
  opts = opts || {};
  const store = {};
  let localStorage = { getItem: k => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  if (opts.brokenLS) localStorage = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); }, removeItem: () => { throw new Error('no'); } };
  const VB = {};
  const win = { VB, localStorage, location: { search: search || '', hostname: 'localhost' } };
  const ctx = vm.createContext({ window: win, VB, localStorage, location: win.location, URLSearchParams, Date, Math, JSON, console });
  ctx.globalThis = ctx;
  ['js/look.js', 'js/navidad.js', 'js/adviento.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx));
  return { VB: win.VB, store };
}
const G = (x) => Object.assign({ demo: false, autopilot: false, size: 2 }, x || {});

console.log('== adviento.js (node) ==');
{
  const { VB, store } = sandbox('');
  const A = VB.Adviento, L = VB.Look;
  check(!!A && !!L, 'VB.Adviento y VB.Look cargan en node');
  // fechas
  const R = [[20261130, false, 0], [20261201, true, 1], [20261215, true, 15], [20261231, true, 31], [20270101, false, 0], [20260705, false, 0], [20271224, true, 24]];
  check(R.every(([k, v, d]) => A.on(k) === v && A.day(k) === d), 'fechas: solo del 1 al 31 de diciembre (' + R.map(r => r[0] + (r[1] ? '+' : '-')).join(' ') + ')');
  check(A.on(new Date(2026, 11, 7, 23, 59)) && !A.on(new Date(2027, 0, 1, 0, 1)) && A.day(new Date(2026, 11, 7, 0, 0).getTime()) === 7, 'fecha LOCAL del aparato (Date y ms)');
  check(A.forced() === null, 'sin ?adviento= no se fuerza nada');
  // catálogo
  const it = A.items();
  check(it.length === 31 && it.every((x, i) => x.day === i + 1 && L.item(x.id) && x.name), '31 prendas, una por día del 1 al 31, todas en el catálogo');
  check(it.every(x => L.price(x.id) === 0 && !L.isStart(x.id) && /adviento/i.test(L.lockText(x.id))), 'ninguna se vende ni es de inicio; el Vestuario dice cómo se gana');
  check(it.every(x => /·/.test(x.name) === false), 'nombres sin «·»');
  // fuera de diciembre: nada
  check(JSON.stringify(A.claimGift(20261130)) === '[]' && JSON.stringify(A.claimGift(20270101)) === '[]' && !store['make-the-cut.adviento'], 'fuera de diciembre el regalo no se da ni se guarda nada');
  check(A.endMatch(G(), { now: 20261130 }) === null && A.endMatch(G(), { now: 20270101 }) === null, 'fuera de diciembre ningún partido abre casilla');
  const s0 = A.state(20261130);
  check(s0.list.length === 31 && s0.list.every(x => x.st === 'future') && s0.today === 0 && !s0.on, 'state el 30-nov: las 31 cerradas, sin hoy, apagado');
  // regalo de la primera semana
  const g1 = A.claimGift(20261212);
  check(JSON.stringify(g1) === '[1,2,3,4,5,6,7]' && it.slice(0, 7).every(x => L.owned(x.id)) && !it.slice(7).some(x => L.owned(x.id)), 'regalo: las 7 prendas de los días 1 a 7 (y ninguna más)');
  const own = JSON.parse(store['make-the-cut.look']).own[it[0].id];
  check(own && own.s === 'evento', 'inventario: origen «evento»');
  check(it.slice(0, 7).every(x => L.unseen().indexOf(x.id) >= 0), 'salen como nuevas en el Vestuario');
  check(JSON.stringify(A.claimGift(20261212)) === '[]' && JSON.stringify(A.claimGift(20261231)) === '[]', 'regalo idempotente: la segunda vez (y otro día) no da nada ni avisa');
  const sv = JSON.parse(store['make-the-cut.adviento']);
  check(sv.v === 1 && sv.s['2026'] && sv.s['2026'].g === 1 && JSON.stringify(sv.s['2026'].o) === '[1,2,3,4,5,6,7]', 'guardado {v:1, s:{2026:{o:[1..7], g:1}}}');
  // qué partidos cuentan
  check(A.endMatch(G({ demo: true }), { now: 20261212 }) === null && A.endMatch(G({ autopilot: true }), { now: 20261212 }) === null &&
    A.endMatch(G({ drill: 'serve' }), { now: 20261212 }) === null && A.endMatch(G({ watch0: true }), { now: 20261212 }) === null &&
    A.endMatch(G({ watch: true }), { now: 20261212 }) === null && A.endMatch(null, { now: 20261212 }) === null,
    'no cuentan la demo, el autopilot, el Entrenamiento ni el espectador');
  check(!L.owned(it[11].id), 'nada abierto todavía el 12');
  // abrir la casilla de hoy
  const gm = G({ online: true }), r = A.endMatch(gm, { now: 20261212, win: false });
  check(r && r.day === 12 && r.id === it[11].id && r.item && !r.dry && L.owned(it[11].id), 'terminar un partido (perdido y online) el 12 abre la casilla del 12 y concede su prenda');
  check(A.endMatch(gm, { now: 20261212 }) === r, 'idempotente por partido: cerrar dos veces el mismo devuelve lo mismo');
  check(A.endMatch(G({ career: {} }), { now: 20261212 }) === null, 'un segundo partido el mismo día no abre otra');
  const s12 = A.state(20261212);
  check(s12.todayOpen && s12.list[11].st === 'open' && s12.list[0].st === 'gift' && s12.list[6].st === 'gift' && s12.list[7].st === 'lost' && s12.list[10].st === 'lost' && s12.list[12].st === 'future' && s12.list[30].st === 'future',
    'state el 12: 1-7 regalo, 8-11 perdidas, 12 abierta, 13-31 futuras');
  check(JSON.stringify(s12.opened) === '[1,2,3,4,5,6,7,12]' && s12.gift && s12.today === 12 && s12.s === 2026, 'opened, gift, today y año');
  const s13 = A.state(20261213);
  check(s13.list[12].st === 'today' && !s13.todayOpen, 'el 13 sin jugar: casilla de HOY');
  // día perdido
  const r14 = A.endMatch(G({ sit: { wk: 1 } }), { now: 20261214 });
  check(r14 && r14.day === 14 && !L.owned(it[12].id), 'el 14 se abre la del 14 (la situación de la semana cuenta); la del 13 no');
  check(A.state(20261214).list[12].st === 'lost' && A.state(20261231).list[12].st === 'lost', 'la del 13 queda perdida para siempre');
  check(A.endMatch(G(), { now: 20261214 }) === null && !L.owned(it[12].id), 'jugar otra vez el 14 no recupera la del 13');
  // 31 de diciembre
  const r31 = A.endMatch(G({ short: { len: 'one' } }), { now: 20261231 });
  check(r31 && r31.day === 31 && L.owned(it[30].id), 'el 31 se abre la última (un partido corto también cuenta)');
  // días del regalo: jugar no abre nada nuevo
  check(A.endMatch(G(), { now: 20261203 }) === null, 'jugar un día del regalo (1-7) no da nada más');
  // prenda ya tuya (de otro aparato, por la cuenta): la casilla cuenta como abierta
  L.grant(it[19].id, 'evento');
  check(A.state(20261222).list[19].st === 'open', 'casilla con la prenda ya en el inventario (otro aparato): abierta');
  // basura
  check(JSON.stringify(A.clean({ s: { 2026: { o: [0, 3, 3, 32, 'x', 9.5, 12], g: 'si' }, abc: 1, 1999: { o: [1] } } })) === JSON.stringify({ v: 1, s: { 2026: { o: [3, 12], g: 1 } } }), 'clean: días fuera de 1..31, repetidos y años raros fuera');
  store['make-the-cut.adviento'] = '{roto';
  check(A.load().v === 1 && Object.keys(A.load().s).length === 0 && A.state(20261215).list.length === 31, 'guardado roto: se lee vacío y no rompe');
  A.reset();
  check(!store['make-the-cut.adviento'], 'reset borra el guardado');
}

console.log('== año siguiente (node) ==');
{
  const { VB } = sandbox('');
  const A = VB.Adviento;
  A.claimGift(20261201);
  check(JSON.stringify(A.claimGift(20271201)) === '[]', '2027: las prendas del regalo ya son tuyas (inventario para siempre): sin aviso otra vez');
  check(A.state(20271201).list[0].st === 'gift' && A.state(20271201).s === 2027, 'state de 2027 con sus días');
}

console.log('== depuración (node) ==');
{
  const { VB, store } = sandbox('?debug=retos&adviento=1&navidate=20261212');
  VB.ctx = { debug: 'retos', params: { debug: 'retos', adviento: '1', navidate: '20261212' } };
  const A = VB.Adviento, L = VB.Look;
  check(A.forced() === 1 && A.on() && A.today() === 20261212 && A.day() === 12, 'con ?debug=…: ?adviento=1 lo enciende y ?navidate= hace de hoy');
  const dg = A.claimGift();
  check(JSON.stringify(dg) === '[1,2,3,4,5,6,7]' && !L.owned(A.items()[0].id) && !store['make-the-cut.adviento'], 'en depuración el regalo va en seco: dice qué daría, no concede ni guarda');
  check(A.endMatch(G()) && A.endMatch(G()).dry && !L.owned(A.items()[11].id) && !store['make-the-cut.adviento'], 'en depuración un partido va en seco: no concede ni guarda');
  check(A.endMatch(G({ autopilot: true })) === null, 'en depuración el autopilot no cuenta (sin &advend=1)');
  VB.ctx.params.advend = '1';
  check(!!A.endMatch(G({ autopilot: true })), '&advend=1: el autopilot de las escenas enseña el aviso (en seco)');
  delete VB.ctx.params.advend;
  A._force = true;
  const rf = A.endMatch(G());
  check(rf && !rf.dry && L.owned(A.items()[11].id), '_force (pruebas): concede de verdad');
  A._force = false;
  VB.ctx.params.adviento = '0';
  check(!A.on() && A.forced() === 0, '?adviento=0 lo apaga');
}
{
  const { VB } = sandbox('?adviento=1&navidate=20261212');
  const A = VB.Adviento;
  check(A.forced() === null && A.today() !== 20261212, 'sin ?debug=… ni ?adviento= ni ?navidate= hacen nada');
}

console.log('== sin localStorage (node) ==');
{
  const { VB } = sandbox('', { brokenLS: true });
  const A = VB.Adviento;
  let ok = true, st = null, cg = null, em = 'x';
  try { st = A.state(20261212); cg = A.claimGift(20261212); em = A.endMatch(G(), { now: 20261212 }); A.reset(); } catch (e) { ok = false; console.error(e); }
  check(ok && st && st.list.length === 31 && Array.isArray(cg), 'localStorage que lanza: state, claimGift, endMatch y reset no rompen (endMatch → ' + JSON.stringify(em) + ')');
}

console.log('== carga en el juego ==');
{
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const a = html.indexOf('<script src="js/adviento.js"></script>'), n = html.indexOf('<script src="js/navidad.js"></script>'), l = html.indexOf('<script src="js/look.js"></script>');
  check(a > n && n > l, 'index.html carga js/adviento.js después de look.js y navidad.js');
  const ui = fs.readFileSync(path.join(ROOT, 'js/ui.js'), 'utf8');
  check(/Adviento\.endMatch\(/.test(ui) && /function advGift\(\)[\s\S]{0,200}claimGift\(/.test(ui) && /advGift\(\); lkCheckNew\(\)/.test(ui) && /id: 'adviento', label: 'Adviento'/.test(ui), 'ui.js: endMatch al acabar, claimGift al llegar al menú y la pestaña «Adviento» en Retos');
  const src = fs.readFileSync(path.join(ROOT, 'js/adviento.js'), 'utf8');
  check(!/·/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'js/adviento.js: sin «·» en el código');
  check(!/document\.|THREE\./.test(src), 'js/adviento.js es puro (sin DOM ni THREE)');
}

console.log(fail ? '\n' + fail + ' FALLO(S)' : '\nTODO OK');
process.exit(fail ? 1 : 0);
