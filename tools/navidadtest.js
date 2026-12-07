#!/usr/bin/env node
/* TAKE THE COURT — tools/navidadtest.js (owner: ui_main; prototipo, rama proto-navidad)
 * Pruebas del evento de Navidad (js/navidad.js, js/navidad-deco.js y lo que tocan en look.js, doll.js, arena.js, ui.js y main.js).
 *  1) SIN navegador (siempre): js/look.js + js/navidad.js en vm con un localStorage falso:
 *     fechas (del 1-dic al 6-ene, los dos incluidos; temporada = año del diciembre; días que quedan), ?navidad=1/0 y ?navidate=,
 *     opciones del partido, endMatch (qué cuenta: ni demo, ni autopilot, ni online, ni corto…; derrota, victoria con el gorro nuevo,
 *     idempotente por g, en seco no guarda), guardado con basura, el gorro en el catálogo (sin precio, no es premio de nivel, no lo da
 *     checkGlobal, su texto de «cómo se gana») y las cuerdas de luces de la grada (_strings) con una grada de mentira.
 *  2) --gl (tools/cdp.js, Chrome sin ventana): con ?navidad=1 la decoración se monta en Palau (luces, nieve, guirnaldas) y en la
 *     playa (sin nieve), con ?navidad=0 no hay nada; ida y vuelta de sedes sin fugas de geometrías ni texturas; el público lleva gorros
 *     (aAcc.w = 2); la pestaña Navidad de Retos y su botón; el Partido de Navidad de verdad (autopilot avanzado a mano hasta el final)
 *     pasa por ui.js: con victoria, el gorro entra en el inventario y la hoja lo enseña; VB.Doll.lookSelfTest sin fallos con el gorro;
 *     capturas del móvil en vertical y apaisado (tools/out/navidad-*.png) y fps medidos con y sin evento (informativo).
 * Uso: node tools/navidadtest.js [--gl]        Escribe «TODO OK» al final si todo pasa; sale con 1 si falla algo.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const GL = process.argv.includes('--gl');
let fail = 0;
const check = (c, m) => { if (!c) { fail++; console.error('FALLO:', m); } else console.log('ok:', m); return !!c; };
setTimeout(() => { console.error('TIEMPO AGOTADO'); process.exit(2); }, 8 * 60e3).unref();

function sandbox(search, host) {
  const store = {};
  const localStorage = { getItem: k => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const VB = {};
  const win = { VB, localStorage, location: { search: search || '', hostname: host || 'localhost' } };
  const ctx = vm.createContext({ window: win, VB, localStorage, location: win.location, URLSearchParams, Date, Math, JSON, console });
  ctx.globalThis = ctx;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/look.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/navidad.js'), 'utf8'), ctx);
  return { VB: win.VB, store };
}

console.log('== navidad.js (node) ==');
{
  const { VB, store } = sandbox('');
  const N = VB.Navidad, L = VB.Look;
  check(!!N && !!L, 'VB.Navidad y VB.Look cargan en node');
  const R = [[20261130, false], [20261201, true], [20261214, true], [20261215, true], [20261224, true], [20261231, true], [20270101, true], [20270106, true], [20270107, false], [20261115, false], [20260705, false]];
  check(R.every(([k, v]) => N.inRange(k) === v && N.on(k) === v), 'fechas: del 1 de diciembre al 6 de enero, los dos incluidos (' + R.map(r => r[0] + (r[1] ? '+' : '-')).join(' ') + ')');
  check(N.season(20270103) === 2026 && N.season(20261220) === 2026 && N.season(20271216) === 2027, 'temporada = año del diciembre (3-ene-2027 → 2026)');
  check(N.daysLeft(20261201) === 37 && N.daysLeft(20261215) === 23 && N.daysLeft(20270106) === 1 && N.daysLeft(20261231) === 7 && N.daysLeft(20261130) === 0, 'días que quedan: 37 el 1-dic, 23 el 15-dic, 7 el 31-dic, 1 el 6-ene, 0 fuera');
  check(N.forced() === null, 'sin ?navidad= no se fuerza nada');
  const o = N.matchOpts(20261220);
  check(o.map === 'palau' && o.format === '2v2' && o.points === 15 && o.difficulty === 'normal' && o.navidad && o.navidad.s === 2026 && !o.reto && o.kit && o.kit.rival && o.kit.kitShirt === N.KIT0.kitShirt,
    'opciones del partido: 2 contra 2 en Palau, sets a 15, Normal, equipaciones de Navidad, temporada 2026');
  // el gorro en el catálogo
  const it = L.item('gorroNavidad');
  check(!!it && it.slot === 'head' && it.venue === 'A' && it.rarity === 2 && L.price('gorroNavidad') === 0 && !L.isStart('gorroNavidad'), 'gorro de Papá Noel: cabeza, pista y playa, rareza 2, no se vende ni es de inicio');
  check(!L.LVL_PRIZES.some(p => p.id === 'gorroNavidad') && /Navidad/.test(L.lockText('gorroNavidad')), 'no es premio de nivel; el Vestuario dice cómo se gana: «' + L.lockText('gorroNavidad') + '»');
  check(L.HIDE_HAIR.indexOf('gorroNavidad') >= 0 && L.SRCS.indexOf('evento') >= 0, 'tapa el pelo como el gorro de lana; origen «evento» en el inventario');
  const got = L.checkGlobal({ gym: { serve: 3, recv: 3, set: 3, atk: 3, block: 3 }, gymN: 99, rec: { wins: 999, played: 999, streak: 99 }, lvl: 99, reto: {}, retoN: 54, dias: 400, semana: 99 });
  check(got.indexOf('gorroNavidad') < 0 && !L.owned('gorroNavidad'), 'checkGlobal no lo concede aunque lo tengas todo (' + got.length + ' objetos concedidos)');
  check(L.meets('gorroNavidad', { fame: 9, lvl: 99, retoN: 99 }) === null, 'meets: ningún dato del juego lo cumple');
  // fin del partido
  const g0 = () => ({ navidad: { s: 2026 }, demo: false, autopilot: false, size: 2 });
  check(N.endMatch({ demo: false }, { win: true }) === null, 'un partido sin la marca no cuenta');
  check(N.endMatch(Object.assign(g0(), { demo: true }), { win: true }) === null && N.endMatch(Object.assign(g0(), { autopilot: true }), { win: true }) === null &&
    N.endMatch(Object.assign(g0(), { online: true }), { win: true }) === null && N.endMatch(Object.assign(g0(), { short: { len: 'one' } }), { win: true }) === null &&
    N.endMatch(Object.assign(g0(), { watch0: true }), { win: true }) === null && N.endMatch(Object.assign(g0(), { career: {} }), { win: true }) === null,
    'no cuentan la demo, el autopilot, el online, el partido corto, el espectador ni la Carrera');
  check(!store['make-the-cut.navidad'], 'nada se guarda hasta el primer partido que cuenta');
  const gl = g0(), rl = N.endMatch(gl, { win: false });
  check(rl && !rl.win && rl.n === 1 && rl.w === 0 && !rl.item && !L.owned('gorroNavidad'), 'derrota: 1 jugado, 0 ganados, sin gorro');
  const gw = g0(), rw = N.endMatch(gw, { win: true });
  check(rw && rw.win && rw.first && rw.item && rw.n === 2 && rw.w === 1 && L.owned('gorroNavidad'), 'victoria: el gorro entra en el inventario (nuevo)');
  const own = JSON.parse(store['make-the-cut.look']).own.gorroNavidad;
  check(own && own.s === 'evento' && own.t > 0, 'inventario: origen «evento» con su hora');
  check(L.unseen().indexOf('gorroNavidad') >= 0, 'sale como nuevo en el Vestuario (unseen) hasta verlo');
  check(N.endMatch(gw, { win: true }) === rw && N.state(20261220).n === 2, 'idempotente: cerrar dos veces el mismo partido no suma');
  const rw2 = N.endMatch(g0(), { win: true });
  check(rw2 && !rw2.item && !rw2.first && rw2.w === 2, 'segunda victoria: ya lo tenías (no es nuevo)');
  const st = N.state(20261220);
  check(st.s === 2026 && st.n === 3 && st.w === 2 && st.has && st.on && st.left === 18, 'state: temporada 2026, 3 jugados, 2 ganados, con gorro, 18 días el 20-dic');
  const before = store['make-the-cut.navidad'], rd = N.endMatch(g0(), { win: true }, true);
  check(rd && rd.dry && store['make-the-cut.navidad'] === before, 'en seco (depuración) calcula sin guardar');
  check(JSON.stringify(N.clean({ s: { 2026: { n: -3, w: 9, t: 'x' }, abc: 1, 1999: { n: 1 } } })) === JSON.stringify({ v: 1, s: { 2026: { n: 0, w: 0, t: 0 } } }), 'clean: basura fuera (n ≥ 0, w ≤ n, temporadas con 4 cifras desde el 2000)');
  const many = { s: {} }; for (let y = 2000; y < 2030; y++) many.s[y] = { n: 1, w: 0 };
  check(Object.keys(N.clean(many).s).length === 20 && N.clean(many).s[2029] && !N.clean(many).s[2009], 'como mucho 20 temporadas (se olvidan las viejas)');
  store['make-the-cut.navidad'] = '{roto'; check(N.state(20261220).n === 0, 'guardado ilegible: se empieza de cero sin romper');
}
{
  const dbg = o => { o.VB.ctx = { debug: 'menu', params: null }; return o; };   // (?navidad= y ?navidate= solo valen en depuración)
  const a = dbg(sandbox('?navidad=1')), b = dbg(sandbox('?navidad=0')), c = dbg(sandbox('?navidate=20261225')), d = dbg(sandbox('?navidate=20261125'));
  const pa = sandbox('?navidad=1'), pc = sandbox('?navidate=20261225');
  const bt = sandbox('', 'beta.takethecourt.com'), bp = sandbox('', 'ttc-beta.pages.dev'), pr = sandbox('', 'takethecourt.com');
  check(bt.VB.Navidad.on() === true && bp.VB.Navidad.on() === true && pr.VB.Navidad.on() === pr.VB.Navidad.inRange(pr.VB.Navidad.today()) && bt.VB.Navidad.on(20261125) === false, 'en la beta el evento está siempre encendido; en takethecourt.com, solo en fecha');
  check(pa.VB.Navidad.forced() === null && pc.VB.Navidad.today() === pc.VB.Navidad.today(new Date()), 'sin ?debug=, ?navidad=1 y ?navidate= no hacen nada (nadie gana el gorro antes de tiempo por la dirección)');
  check(a.VB.Navidad.on() === true && a.VB.Navidad.forced() === 1, '?navidad=1 lo enciende fuera de fecha');
  check(b.VB.Navidad.on() === false && b.VB.Navidad.forced() === 0, '?navidad=0 lo apaga');
  check(c.VB.Navidad.on() === true && c.VB.Navidad.today() === 20261225 && d.VB.Navidad.on() === false, '?navidate=AAAAMMDD hace de «hoy» (25-dic sí, 25-nov no)');
}
// cuerdas de luces de la grada (navidad-deco.js sin THREE: solo _strings)
{
  const VB = {}, ctx = vm.createContext({ window: { VB }, VB, Math, console });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/navidad-deco.js'), 'utf8'), ctx);
  const seats = [];
  // grada lateral +y de 6 filas mirando a la pista (fy = -1) y otra de fondo -x de 3 filas (fx = 1, menos de 2 m de fondo)
  for (let r = 0; r < 6; r++) for (let x = -10; x <= 10; x += 0.56) seats.push({ x, y: 11.6 + r * 0.8, z: 0.5 + r * 0.42, fx: 0, fy: -1 });
  for (let r = 0; r < 3; r++) for (let y = -5; y <= 5; y += 0.56) seats.push({ x: -17.8 - r * 0.6, y, z: 0.5 + r * 0.42, fx: 1, fy: 0 });
  const S = VB.NavidadDeco._strings(seats);
  const front = S.filter(s => Math.abs(s.cy - (11.6 - 0.45)) < 0.05), back = S.filter(s => Math.abs(s.cy - (11.6 + 4 + 0.1)) < 0.05), end = S.filter(s => Math.abs(s.cx - (-17.8 + 0.45)) < 0.05);
  check(S.length === 3 && front.length === 1 && back.length === 1 && end.length === 1, 'luces: primera y última fila de la grada honda, solo la primera en la de fondo (' + S.length + ' cuerdas)');
  check(front[0].u1 - front[0].u0 > 20 && Math.abs(front[0].z - (0.5 + 0.95)) < 0.01 && back[0].z > 2.5, 'la cuerda de delante va a lo largo de toda la fila, a la altura de la barandilla; la de atrás, por encima de las cabezas');
  check(VB.NavidadDeco._strings([{ x: 0, y: 0, z: 0, fx: 0, fy: 0 }, { x: NaN, y: 1, z: 0, fx: 1, fy: 0 }]).length === 0, 'asientos raros o sin dirección: ninguna cuerda');
}

async function gl() {
  const CDP = require('./cdp.js');
  const OUT = path.join(ROOT, 'tools', 'out'); try { fs.mkdirSync(OUT, { recursive: true }); } catch (e) { }
  let page;
  try {
    page = await CDP.open({ size: '960x540' });
    // a) sin evento: nada
    await page.navigate('debug=menu&navidad=0&map=palau&seed=7&nonews=1'); await CDP.sleep(5000);
    const off = await page.evalJs(`(function(){ var s = VB.ctx.scene, d = s.getObjectByName('xmasDeco'); return { deco: !!d, on: VB.Navidad.on(), fps: Math.round(VB.ctx.fps || 0) }; })()`);
    check(!off.deco && !off.on, '?navidad=0: sin decoración en la escena');
    // b) con evento: Palau
    await page.navigate('debug=menu&navidad=1&map=palau&seed=7&nonews=1'); await CDP.sleep(6000);
    const on = await page.evalJs(`(function(){
      var s = VB.ctx.scene, d = s.getObjectByName('xmasDeco'), i = VB.NavidadDeco.info(), c0 = s.getObjectByName('crowd0'), w2 = 0, n = 0;
      if (c0) { var a = c0.geometry.attributes.aAcc; for (var k = 0; k < a.count; k++) { n++; if (a.array[k * 4 + 3] === 2) w2++; } }
      return { deco: !!d, info: i, hats: w2, crowd: n, map: VB.Arena.map(), fps: Math.round(VB.ctx.fps || 0) };
    })()`);
    check(on.deco && on.map === 'palau', '?navidad=1: decoración en Palau');
    check(on.info.kind === 'hall' && on.info.bulbs > 150 && on.info.flakes > 0 && on.info.drawn > 0 && on.info.garland > 0, 'Palau: ' + on.info.bulbs + ' bombillas, ' + on.info.drawn + ' de ' + on.info.flakes + ' copos dibujados, guirnaldas');
    check(on.hats > on.crowd * 0.12 && on.hats < on.crowd * 0.45, 'gorros en el público: ' + on.hats + ' de ' + on.crowd + ' en la grada 0');
    await page.shot(path.join(OUT, 'navidad-palau.png'));
    // b2) Ajustes › Imagen › «Decoración de Navidad»: se apaga y se enciende en vivo (luces, nieve y guirnaldas; los gorros con uXmas)
    const tg = await page.evalJs(`(async function(){
      function wait(ms){ return new Promise(function(res){ setTimeout(res, ms); }); }
      var c = VB.ctx, s = c.scene, out = {};
      c.actions.setSetting('navDeco', false); await wait(300);
      out.off = { deco: !!s.getObjectByName('xmasDeco'), kind: VB.NavidadDeco.info().kind };
      c.actions.setSetting('navDeco', true); await wait(300);
      out.on = { deco: !!s.getObjectByName('xmasDeco'), kind: VB.NavidadDeco.info().kind };
      out.row = !!document.querySelector('#optList [data-opt="navDeco"]');
      return out;
    })()`, true);
    // b3) 4-dic: en la pista, el trineo estrellado al fondo (humo y renos comiendo); ya no pasa volando (eso queda para la playa)
    const x2 = await page.evalJs(`(async function(){
      function wait(ms){ return new Promise(function(res){ setTimeout(res, ms); }); }
      var out = {}, s = VB.ctx.scene, D = VB.NavidadDeco;
      out.fly = D.sleigh(); out.sleighObj = !!s.getObjectByName('xmasSleighGrp');
      var w = s.getObjectByName('xmasWreck'); out.wreck = !!w; out.smoke = !!s.getObjectByName('xmasWreckSmoke');
      var a = D.wreckInfo(); await wait(1500); var b = D.wreckInfo(); out.a = a; out.b = b;
      out.moves = !!(a && b && a.heads.some(function (h, i) { return Math.abs(h - b.heads[i]) > 0.005; }));
      out.down = !!(a && a.heads.filter(function (h) { return h > 0.8; }).length >= 1);
      if (a) { var v = new THREE.Vector3().fromArray(a.pos).project(VB.ctx.camera); out.ndc = [+v.x.toFixed(2), +v.y.toFixed(2)]; }
      out.farSide = !!(a && Math.sign(a.pos[0]) !== Math.sign(VB.ctx.camera.position.x));
      if (w) { var bx = new THREE.Box3().setFromObject(w); out.box = [+bx.min.x.toFixed(2), +bx.max.x.toFixed(2)]; out.outside = bx.max.x <= -15.5 || bx.min.x >= 15.5; }
      var c = VB.ctx; c.actions.setSetting('navDeco', false); await wait(200); out.offGone = !s.getObjectByName('xmasWreck'); c.actions.setSetting('navDeco', true); await wait(200);
      out.back = !!s.getObjectByName('xmasWreck');
      return out;
    })()`, true);
    check(!x2.fly && !x2.sleighObj && x2.wreck && x2.smoke, 'Palau: no pasa el trineo volando; está el trineo estrellado con su humo (' + JSON.stringify({ fly: x2.fly, wreck: x2.wreck, smoke: x2.smoke }) + ')');
    check(x2.outside, 'el trineo estrellado, los renos y el montón de nieve, fuera del área de juego (zona libre hasta |x| = 15,5; x de ' + JSON.stringify(x2.box) + ')');
    check(x2.moves && x2.down, 'los renos comen: cabezas abajo y moviéndose (' + JSON.stringify([x2.a && x2.a.heads, x2.b && x2.b.heads]) + ')');
    check(x2.offGone && x2.back, 'con la decoración apagada no está y vuelve al encenderla');
    check(!tg.off.deco && !tg.off.kind && tg.on.deco && tg.on.kind === 'hall' && tg.row, 'ajuste «Decoración de Navidad»: No la quita y Sí la vuelve a montar en vivo (' + JSON.stringify(tg) + ')');
    // c) playa y vuelta sin fugas
    const cyc = await page.evalJs(`(async function(){
      var c = VB.ctx, r = c.renderer; function wait(ms){ return new Promise(function(res){ setTimeout(res, ms); }); }
      function mem(){ return { geo: r.info.memory.geometries, tex: r.info.memory.textures }; }
      async function go(id){ VB.Arena.onSettings(Object.assign({}, c.settings, { arena: VB.Venues.kindOf(id), forceMap: id }), 'arena'); await wait(800); }
      await go('platja'); await go('palau'); await wait(600);
      var base = mem(), beach = null;
      for (var l = 0; l < 3; l++) { await go('platja'); if (!beach) beach = VB.NavidadDeco.info(); await go('canrebot'); await go('palau'); }
      await wait(1500);
      return { base: base, end: mem(), beach: beach, hall: VB.NavidadDeco.info() };
    })()`, true);
    check(cyc.beach && cyc.beach.kind === 'beach' && cyc.beach.bulbs > 30 && cyc.beach.flakes > 0 && cyc.beach.garland > 0, 'playa: ' + (cyc.beach && cyc.beach.bulbs) + ' bombillas, guirnaldas y nieve');
    check(cyc.base.geo === cyc.end.geo && cyc.base.tex === cyc.end.tex, 'Palau → Platja → Can Rebot → Palau ×3 sin fugas (geometrías ' + cyc.base.geo + ' → ' + cyc.end.geo + ', texturas ' + cyc.base.tex + ' → ' + cyc.end.tex + ')');
    // c2) playa: manchas de nieve en la arena y el trineo volando (ahí sí); sin el trineo estrellado
    const pl = await page.evalJs(`(async function(){
      var c = VB.ctx, s = c.scene, D = VB.NavidadDeco; function wait(ms){ return new Promise(function(res){ setTimeout(res, ms); }); }
      VB.Arena.onSettings(Object.assign({}, c.settings, { arena: VB.Venues.kindOf('platja'), forceMap: 'platja' }), 'arena'); await wait(1200);
      var out = { sg: D.snowGround(), wreck: !!s.getObjectByName('xmasWreck'), grd: !!s.getObjectByName('xmasSnowGround') };
      out.sl = D.sleigh(); await wait(2000); var o = s.getObjectByName('xmasSleighGrp'); out.vis = !!(o && o.visible);
      if (o) { var v = o.getWorldPosition(new THREE.Vector3()).project(c.camera); out.ndc = [+v.x.toFixed(2), +v.y.toFixed(2)]; }
      await wait(3000); out.after = !!(o && o.visible);
      VB.Arena.onSettings(Object.assign({}, c.settings, { arena: VB.Venues.kindOf('palau'), forceMap: 'palau' }), 'arena'); await wait(1000);
      return out;
    })()`, true);
    check(pl.sg && pl.grd && !pl.wreck, 'playa: manchas de nieve en la arena, sin el trineo estrellado (' + JSON.stringify({ sg: pl.sg, wreck: pl.wreck }) + ')');
    check(pl.sl && pl.vis && pl.ndc && Math.abs(pl.ndc[0]) < 1 && Math.abs(pl.ndc[1]) < 1 && !pl.after, 'playa: el trineo cruza a la vista y se va (' + JSON.stringify(pl.ndc) + ')');
    // d) el gorro en el muñeco: lookSelfTest
    const st = await page.evalJs(`(function(){ try { var r = VB.Doll.lookSelfTest(); return { ok: r.ok, fails: r.fails.slice(0, 8), t: r.tris && r.tris.gorroNavidad, items: r.items }; } catch (e) { return { ok: false, fails: [String(e)] }; } })()`);
    check(st.ok, 'VB.Doll.lookSelfTest sin fallos (' + st.items + ' objetos' + (st.t ? ', gorro ' + JSON.stringify(st.t) : '') + ')' + (st.fails.length ? ': ' + st.fails.join(' | ') : ''));
    // e) Partido de Navidad de verdad: autopilot avanzado a mano hasta el final; la hoja (ui.js) lo cierra con VB.Navidad.endMatch
    let won = null, tries = 0;
    for (; tries < 4 && !won; tries++) {
      const r = await page.evalJs(`(async function(k){
        function wait(ms){ return new Promise(function(res){ setTimeout(res, ms); }); }
        var c = VB.ctx; if (c.state !== 'menu') { c.actions.toMenu(); await wait(800); }
        VB.Navidad._force = true; if (k === 0) { VB.Navidad.reset(); VB.Look.reset(); }
        var o = Object.assign(VB.Navidad.matchOpts(), { autopilot: true, noIntro: true });
        c.actions.startMatch(o); await wait(1200);
        var g = c.game; if (!g) return { err: 'sin partido' };
        g.navidad = { s: VB.Navidad.season() };   // (main.js no marca los partidos con autopilot: aquí, a mano, como lo haría uno humano)
        var map = VB.Arena.map(), kit = VB.Players && VB.Players.kitColors ? VB.Players.kitColors() : null;
        for (var n = 0; n < 120 * 60 * 25 && !g.finished; n++) VB.Sim.step(g, 1 / 120, null);
        await wait(2500);
        var st = VB.Navidad.state(), un = VB.Look.unseen();
        return { map: map, fin: !!g.finished, win: g.sets ? g.sets[0] > g.sets[1] : null, sets: g.sets, st: st, unseen: un.indexOf('gorroNavidad') >= 0, state: c.state,
          kit0: kit && kit.t0 ? kit.t0.base : null, kick: (document.getElementById('endKicker') || {}).textContent || '',
          btnA: (document.getElementById('btnAgain') || {}).textContent || '', btnO: (document.getElementById('btnEndOpts') || { getAttribute: function () { return ''; } }).getAttribute('data-act'),
          altH: !!(document.getElementById('btnAgainAlt') || {}).hidden, endTxt: ((document.getElementById('end') || {}).textContent || '').replace(/\\s+/g, ' ') };
      })(${tries})`, true);
      if (r.err) { check(false, 'Partido de Navidad: ' + r.err); break; }
      console.log('  partido ' + (tries + 1) + ': ' + r.map + ', sets ' + JSON.stringify(r.sets) + (r.win ? ' (gana el autopilot)' : ' (pierde)') + ', guardado ' + JSON.stringify({ n: r.st.n, w: r.st.w, has: r.st.has }) + ', hoja «' + r.kick.trim() + '»');
      if (tries === 0) {
        check(r.map === 'palau' && r.fin && r.st.n === 1, 'el Partido de Navidad se juega en Palau y la hoja lo cuenta (1 jugado)');
        check(r.kit0 === 0xd42630 || r.kit0 == null, 'tu equipación es la roja de Navidad');
        check(/Navidad/.test(r.kick), 'la hoja final dice «Partido de Navidad»');
        // (revisión: antes salían «Revancha» y «Revancha en Difícil», que empezaban un Partido rápido normal en la sede de Ajustes)
        check(r.btnA.trim() === 'Otra vez' && r.btnO === 'retos' && r.altH, 'hoja final: «Otra vez» y «Retos», sin «Revancha en…» (' + r.btnA.trim() + ', ' + r.btnO + ', alt ' + (r.altH ? 'oculto' : 'visible') + ')');
        check(!/Prueba en/.test(r.endTxt) && !/·/.test(r.endTxt), 'hoja final: sin «Prueba en … un rato» (la dificultad es fija) y sin «·»');
      }
      if (r.win) { won = r; check(r.st.has && r.unseen && r.st.w >= 1, 'con la victoria, el gorro de Papá Noel entra en el inventario y sale como nuevo'); }
      else check(!r.st.has, 'sin ganar, sin gorro');
    }
    if (!won) console.log('  (el autopilot no ganó en ' + tries + ' partidos: la victoria ya la cubre la parte de node)');
    // e2) «Otra vez» de la hoja y «Reiniciar partido» de la pausa repiten el Partido de Navidad (marca, Palau, 2 contra 2), no un Partido rápido
    const ag = await page.evalJs(`(async function(){
      function wait(ms){ return new Promise(function(res){ setTimeout(res, ms); }); }
      var c = VB.ctx, out = {};
      c.actions.setSetting('mapHall', 'canrebot'); c.actions.setSetting('format', '6v6');   // (ajustes que NO deben mandar en el Partido de Navidad)
      var b = document.getElementById('btnAgain'); if (c.state !== 'over' || !b || b.textContent.trim() !== 'Otra vez') return { err: 'sin hoja final (' + c.state + ')' };
      b.click(); await wait(3500);
      var g = c.game; out.again = { nav: !!(g && g.navidad), map: VB.Arena.map(), size: g && g.size, pts: g && g.points, state: c.state };
      c.actions.pause(); await wait(300);
      var r = document.getElementById('btnRestart'); r.click(); await wait(150); r.click(); await wait(3500);
      var g2 = c.game; out.restart = { nav: !!(g2 && g2.navidad), fresh: g2 !== g, map: VB.Arena.map(), size: g2 && g2.size, state: c.state };
      c.actions.setSetting('format', '2v2'); c.actions.setSetting('mapHall', 'palau'); c.actions.toMenu(); await wait(800);
      return out;
    })()`, true);
    if (ag.err) check(false, '«Otra vez»: ' + ag.err);
    else {
      check(ag.again.nav && ag.again.map === 'palau' && ag.again.size === 2 && ag.again.pts === 15, '«Otra vez» de la hoja: otro Partido de Navidad (' + JSON.stringify(ag.again) + ')');
      check(ag.restart.nav && ag.restart.fresh && ag.restart.map === 'palau' && ag.restart.size === 2, '«Reiniciar partido» de la pausa: el Partido de Navidad otra vez (' + JSON.stringify(ag.restart) + ')');
    }
    // f) Retos › Navidad en el móvil (vertical y apaisado)
    for (const [sz, nm] of [['390x844', 'vertical'], ['360x740', 'vertical estrecho'], ['844x390', 'apaisado']]) {
      await page.setSize(sz, true, 2);
      await page.navigate('debug=menu&navidad=1&map=palau&seed=7&nonews=1'); await CDP.sleep(5500);
      const rt = await page.evalJs(`(async function(){
        function wait(ms){ return new Promise(function(res){ setTimeout(res, ms); }); }
        try { if (VB.Install && VB.Install.isOpen()) VB.Install.close(); localStorage.setItem(VB.Install.KEY, '1'); } catch (e) { }   // (el aviso de instalar sale tras el 1r partido)
        VB.UI.openRetos('navidad'); await wait(900);
        var tab = document.querySelector('#rtTabs [data-tab="navidad"]'), b = document.querySelector('#rtBody [data-nav="go"]'), body = document.getElementById('rtBody');
        var over = 0, fx = []; if (body) { var R = body.getBoundingClientRect(); body.querySelectorAll('*').forEach(function (e) { if (e.closest('svg')) return; var q = e.getBoundingClientRect();   // (el balón de adorno del parche se recorta con overflow: no cuenta)
 if (q.width && (q.right > innerWidth + 1 || q.left < -1)) { over++; if (over < 4) fx.push(e.tagName + '.' + String(e.className).slice(0, 30) + ' ' + Math.round(q.left) + '..' + Math.round(q.right)); } }); }
        var cut = 0; document.querySelectorAll('#rtBody .sp-t, #rtBody .rt-map, #rtBody .rt-tier span').forEach(function (e) { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis') cut++; });
        // (revisión: con «Navidad» son 4 pestañas; que ninguna se salga ni se corte su rótulo)
        var tOver = [], tabsEl = document.getElementById('rtTabs');
        var tops = [];   // (la pestaña elegida va algo torcida y subida: otra fila = más de 20 px por debajo)
        if (tabsEl) tabsEl.querySelectorAll('[data-tab]').forEach(function (e) { var q = e.getBoundingClientRect(), t = e.querySelector('.tb-t') || e, qt = t.getBoundingClientRect(); tops.push(q.top);
          if (q.width && (q.right > innerWidth + 1 || q.left < -1 || qt.left < q.left - 1 || qt.right > q.right + 1)) tOver.push((e.textContent || '').trim() + ' ' + Math.round(q.left) + '..' + Math.round(q.right)); });
        var rows = tops.sort(function (a, b) { return a - b; }).filter(function (t, i, A) { return i === 0 || t - A[i - 1] > 20; }).length; if (rows > 1) tOver.push('en ' + rows + ' filas');
        var tabN = tabsEl ? tabsEl.querySelectorAll('[data-tab]').length : 0;
        return { tabN: tabN, tOver: tOver, tab: !!tab, on: tab && tab.classList.contains('on'), btn: !!b, txt: body ? body.textContent.replace(/\\s+/g, ' ').trim() : '', over: over, fx: fx, cut: cut, sep: /·/.test(body ? body.textContent : '') };
      })()`, true);
      check(rt.tab && rt.on && rt.btn, 'Retos › Navidad (' + nm + '): pestaña elegida y botón Jugar');
      check(rt.over === 0 && !rt.sep, 'Retos › Navidad (' + nm + '): nada se sale de la pantalla (' + rt.over + (rt.fx.length ? ': ' + rt.fx.join(', ') : '') + ') y sin «·»');
      check(rt.tabN >= 3 && rt.tOver.length === 0, 'Retos › Navidad (' + nm + '): las ' + rt.tabN + ' pestañas caben sin cortarse' + (rt.tOver.length ? ' (' + rt.tOver.join(', ') + ')' : ''));
      if (nm === 'vertical') console.log('  texto: ' + rt.txt.slice(0, 220));
      await page.shot(path.join(OUT, 'navidad-retos-' + nm.replace(/ /g, '-') + '.png'));
    }
    // g) partido en el móvil apaisado con la nieve (captura) y fps (informativo: en este PC sin ventana no son los del móvil)
    await page.navigate('debug=serve&navidad=1&map=palau&seed=7'); await CDP.sleep(5000);
    await page.shot(path.join(OUT, 'navidad-saque-apaisado.png'));
    const wv = await page.evalJs(`(function(){ var a = VB.NavidadDeco.wreckInfo(), cam = VB.ctx.camera; if (!a) return null;
      var v = new THREE.Vector3().fromArray(a.pos).project(cam); return { ndc: [+v.x.toFixed(2), +v.y.toFixed(2)], far: Math.sign(a.pos[0]) !== Math.sign(cam.position.x) }; })()`);
    check(wv && Math.abs(wv.ndc[0]) < 0.95 && Math.abs(wv.ndc[1]) < 0.95 && wv.far, 'en el saque (móvil apaisado), el trineo estrellado se ve al fondo de enfrente de la cámara (' + JSON.stringify(wv) + ')');
    console.log('  fps (informativo, Chrome sin ventana): sin evento ' + off.fps + ', con evento ' + on.fps);
    if (page.errors.length) { check(false, 'errores de JS en la página:\n' + page.errors.slice(0, 8).join('\n')); }
    else check(true, 'sin errores de JS en la página');
  } catch (e) { check(false, 'navegador: ' + (e && e.stack || e)); }
  if (page) page.close();
}

(async () => {
  if (GL) { console.log('== navegador (--gl) =='); await gl(); }
  console.log(fail ? '\n' + fail + ' FALLO(S)' : '\nTODO OK');
  process.exit(fail ? 1 : 0);
})();
