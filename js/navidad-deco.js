/* TAKE THE COURT — js/navidad-deco.js (owner: arena; prototipo, rama proto-navidad)
 * DECORACIÓN DEL EVENTO DE NAVIDAD (js/navidad.js decide si hay evento). La monta arena.js (xmasDeco, al cambiar de sede) colgada de su
 * grupo raíz; aquí no se mira nada de dentro de arena.js: todo llega en build(o). Sencilla y barata, pensada para el móvil:
 *  - LUCES EN LA GRADA: guirnaldas de bombillas de colores delante de la primera fila de cada grada y por encima de la última (si la grada
 *    es honda), con su cable. Las bombillas parpadean en el shader (uniforme uTime): 1 dibujo para todas + 1 para los cables.
 *  - NIEVE SUAVE (solo pabellón): copos en puntos que caen y se mecen en el shader, sin CPU por frame. Se apagan muy cerca de la cámara (no
 *    tapan la jugada) y lejos. 1 dibujo; cuántos se dibujan depende del nivel de calidad (setDrawRange, sin rehacer nada).
 *  - GUIRNALDAS EN LA RED: espumillón verde en espiral por los dos postes y en festones bajo el borde de abajo de la red (nunca en la cinta
 *    de arriba: la red se tiene que seguir leyendo), con bolas rojas y doradas. 1 dibujo para el espumillón y 1 para las bolas.
 * Nada de esto toca la sim ni g.rng (el azar de la decoración es un PRNG propio con semilla fija). Sin asignaciones por frame.
 *
 * API (VB.NavidadDeco):
 *   build(o)  o = { THREE, root, kind 'hall' | 'beach', map, hw (media anchura de la pista: postes en ±(hw + 1)), netH (altura de la
 *             cinta), netHH (alto de la malla), pad {r, h} (protección del poste), seats [{x, y, z, fx, fy}] (sim), hall {x, y, h},
 *             rank (0 baja, 1 media, 2 alta), mobile }. Rehace todo (lo de antes se libera).
 *   net(hw)   rehace solo las guirnaldas de la red (la playa cambia de ancho al empezar un partido)
 *   quality(rank, mobile)   cuántos copos y si hay cables
 *   step(t, rdt, camera, heightPx)   uniformes por frame
 *   clear()   quita y libera todo
 *   info()    {bulbs, flakes, drawn, garland, kind} (pruebas)
 */
(function () {
  'use strict';
  var VB = window.VB = window.VB || {};
  var T = null, grp = null, O = null, U = null, snow = null, bulbs = null, wires = null, garl = null, balls = null;
  var FLAKES = [300, 650, 1100], FLAKES_MAX = 1100, BULB_MAX = 900, SP = 0.42, SAG = 0.16, SPAN = 2.6;
  var BULB_C = [0xffe2a0, 0xff3b3b, 0x39d36a, 0xffc93c, 0x4aa8ff];
  var GREEN = 0x1f8a4c, BALL_C = [0xd42630, 0xf2c14e, 0xd42630, 0xf6f3ec];
  var rankNow = 1, info = { bulbs: 0, flakes: 0, drawn: 0, garland: 0, kind: '' };
  var _v = null;

  // PRNG propio (mulberry32, semilla fija): la decoración sale igual siempre; nunca g.rng ni Math.random
  function prng(a) { return function () { a = (a + 0x6d2b79f5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function th(x, y, z) { return VB.toThree(x, y, z, _v.clone()); }   // sim → three (solo al montar)

  function disposeObj(o) {
    if (!o) return;
    if (o.parent) o.parent.remove(o);
    // (los contornos de tinta comparten material con todo el juego —caché de VB.TOON—: fuera de su lista, sin liberar el material)
    var ink = [];
    o.traverse(function (c) { if (c.userData && c.userData.inkOf) ink.push(c); else { if (c.geometry) c.geometry.dispose(); if (c.material) c.material.dispose(); } });
    ink.forEach(function (c) { if (VB.TOON && VB.TOON.drop) VB.TOON.drop(c); else if (c.parent) c.parent.remove(c); });
  }
  function clear() {
    disposeObj(grp); grp = null; snow = bulbs = wires = garl = balls = null;
    info.bulbs = info.flakes = info.drawn = info.garland = 0; info.kind = '';
  }

  // ---------------------------------------------------------------- luces de la grada
  /** Cuerdas de bombillas a partir de los asientos: se agrupan por hacia dónde miran (cada grada recta mira a un lado); en cada grupo, la
   *  primera fila es la de más cerca de la pista (máximo de x·fx + y·fy, porque miran hacia ella). Cuerda delante de la primera fila (a la
   *  altura de la barandilla, por delante del pecho: más abajo la tapaban las vallas) y, si la grada tiene más de 2 m de fondo, otra por encima de las cabezas de la última. */
  function stringsFrom(seats) {
    var G = {}, out = [];
    for (var i = 0; i < seats.length; i++) {
      var s = seats[i]; if (!s || !isFinite(s.x) || !isFinite(s.y)) continue;
      var fx = +s.fx || 0, fy = +s.fy || 0, l = Math.sqrt(fx * fx + fy * fy); if (l < 1e-3) continue;
      fx /= l; fy /= l;
      var k = Math.round(fx * 4) + ':' + Math.round(fy * 4);
      (G[k] || (G[k] = { fx: 0, fy: 0, L: [] })).L.push(s); G[k].fx += fx; G[k].fy += fy;
    }
    Object.keys(G).sort().forEach(function (k) {
      var g = G[k]; if (g.L.length < 4) return;
      var l = Math.sqrt(g.fx * g.fx + g.fy * g.fy) || 1, fx = g.fx / l, fy = g.fy / l, px = -fy, py = fx;
      var dmax = -1e9, dmin = 1e9, j;
      for (j = 0; j < g.L.length; j++) { var d = g.L[j].x * fx + g.L[j].y * fy; if (d > dmax) dmax = d; if (d < dmin) dmin = d; }
      [[dmax, 0.45, 0.95], [dmin, -0.1, 1.45]].forEach(function (row, ri) {
        if (ri === 1 && dmax - dmin < 2) return;
        var u0 = 1e9, u1 = -1e9, zs = 0, n = 0;
        for (j = 0; j < g.L.length; j++) {
          var q = g.L[j], dd = q.x * fx + q.y * fy; if (Math.abs(dd - row[0]) > 0.4) continue;
          var u = q.x * px + q.y * py; if (u < u0) u0 = u; if (u > u1) u1 = u; zs += +q.z || 0; n++;
        }
        if (n < 3 || u1 - u0 < 1.5) return;
        var dl = row[0] + row[1];
        out.push({ cx: fx * dl, cy: fy * dl, px: px, py: py, u0: u0 - 0.3, u1: u1 + 0.3, z: zs / n + row[2] });
      });
    });
    return out;
  }
  function buildLights(seats) {
    var S = stringsFrom(seats), len = 0, i;
    for (i = 0; i < S.length; i++) len += S[i].u1 - S[i].u0;
    var sp = Math.max(SP, len / BULB_MAX), pts = [];
    S.forEach(function (s) {
      var n = Math.max(2, Math.floor((s.u1 - s.u0) / sp)), spans = Math.max(1, Math.round((s.u1 - s.u0) / SPAN)), a = pts.length;
      for (var k = 0; k <= n; k++) {
        var f = k / n, u = s.u0 + (s.u1 - s.u0) * f, w = (f * spans) % 1;
        pts.push({ x: s.cx + s.px * u, y: s.cy + s.py * u, z: s.z - SAG * 4 * w * (1 - w), first: k === 0, a: a });
      }
    });
    if (!pts.length) return;
    var geo = new T.IcosahedronGeometry(0.085, 0);   // (8,5 cm: con 6 no se veían desde la cámara del partido)
    var mat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = U.uTime;
      sh.vertexShader = 'uniform float uTime; varying float vTw;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n#ifdef USE_INSTANCING\n vec3 vbP = instanceMatrix[3].xyz;\n#else\n vec3 vbP = vec3(0.0);\n#endif\n' +
        ' float vbS = sin(uTime * 2.1 + vbP.x * 1.7 + vbP.z * 2.3) * 0.5 + 0.5;\n vTw = 0.45 + 0.55 * vbS * vbS;');
      sh.fragmentShader = 'varying float vTw;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vTw;');
    };
    mat.customProgramCacheKey = function () { return 'vb-xmas-bulb'; };
    bulbs = new T.InstancedMesh(geo, mat, pts.length); bulbs.name = 'xmasBulbs';
    var m = new T.Matrix4(), c = new T.Color(), wp = [];
    for (i = 0; i < pts.length; i++) {
      var p = th(pts[i].x, pts[i].y, pts[i].z);
      m.makeTranslation(p.x, p.y, p.z); bulbs.setMatrixAt(i, m);
      c.setHex(BULB_C[i % BULB_C.length]); bulbs.setColorAt(i, c);
      if (!pts[i].first) { var q = th(pts[i - 1].x, pts[i - 1].y, pts[i - 1].z + 0.05); wp.push(q.x, q.y, q.z, p.x, p.y + 0.05, p.z); }
    }
    bulbs.instanceMatrix.needsUpdate = true; if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
    bulbs.frustumCulled = false;   // (esfera de la geometría de una sola bombilla: el recorte de three no vale con instancias repartidas por la grada)
    grp.add(bulbs);
    if (wp.length) {
      var wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wp, 3));
      wires = new T.LineSegments(wg, new T.LineBasicMaterial({ color: 0x2a2438 })); wires.name = 'xmasWires'; wires.frustumCulled = false;
      grp.add(wires);
    }
    info.bulbs = pts.length;
  }

  // ---------------------------------------------------------------- nieve (pabellón)
  function buildSnow(o) {
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z1 = 0, i, S = o.seats || [];
    for (i = 0; i < S.length; i++) { var s = S[i]; if (s.x < x0) x0 = s.x; if (s.x > x1) x1 = s.x; if (s.y < y0) y0 = s.y; if (s.y > y1) y1 = s.y; if (s.z > z1) z1 = s.z; }
    var H = o.hall || { x: 30, y: 26, h: 20 };
    if (!(x1 > x0)) { x0 = -H.x * 0.8; x1 = H.x * 0.8; y0 = -H.y * 0.8; y1 = H.y * 0.8; }
    x0 = Math.max(x0 - 1, -H.x); x1 = Math.min(x1 + 1, H.x); y0 = Math.max(y0 - 1, -H.y); y1 = Math.min(y1 + 1, H.y);
    var top = Math.min(Math.max(z1 + 6, 12), (H.h || 20) - 1), r = prng(0x5e0f1a), N = FLAKES_MAX;
    var pos = new Float32Array(N * 3), rnd = new Float32Array(N * 2);
    for (i = 0; i < N; i++) {
      // más copos sobre la pista que en la grada (la mitad en un rectángulo de 24 × 14 alrededor de la red)
      var cx = i & 1 ? x0 + (x1 - x0) * r() : -12 + 24 * r(), cy = i & 1 ? y0 + (y1 - y0) * r() : -7 + 14 * r();
      var p = th(cx, cy, top * r());
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; rnd[i * 2] = r(); rnd[i * 2 + 1] = r();
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aR', new T.BufferAttribute(rnd, 2));
    U.uH.value = top;
    var mat = new T.ShaderMaterial({
      uniforms: { uTime: U.uTime, uH: U.uH, uScale: U.uScale, uSize: { value: 0.075 }, uMax: { value: 7.0 } },
      vertexShader: [
        'attribute vec2 aR; uniform float uTime; uniform float uH; uniform float uScale; uniform float uSize; uniform float uMax; varying float vA;',
        'void main(){',
        ' vec3 p = position; float sp = 0.32 + aR.y * 0.38;',
        ' p.y = mod(position.y - uTime * sp, uH);',
        ' p.x += sin(uTime * 0.55 + aR.x * 6.2832) * 0.35; p.z += cos(uTime * 0.47 + aR.y * 6.2832) * 0.35;',
        ' vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;',
        ' float d = -mv.z; gl_PointSize = clamp(uSize * (0.7 + aR.x * 0.6) * uScale / max(d, 0.1), 0.0, uMax);',
        // (cerca de la cámara no: no tapan la jugada ni salen copos enormes; lejos se apagan; abajo, al tocar el suelo)
        ' vA = smoothstep(2.5, 6.0, d) * (1.0 - smoothstep(38.0, 55.0, d)) * smoothstep(0.0, 0.8, p.y) * (1.0 - smoothstep(uH - 1.5, uH, p.y));',
        '}'].join('\n'),
      fragmentShader: [
        'varying float vA;',
        'void main(){ vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.12, length(c)) * vA * 0.8; if (a < 0.02) discard; gl_FragColor = vec4(0.97, 0.98, 1.0, a); }'
      ].join('\n'),
      transparent: true, depthWrite: false
    });
    snow = new T.Points(g, mat); snow.name = 'xmasSnow'; snow.frustumCulled = false; snow.renderOrder = 3;
    grp.add(snow);
    info.flakes = N;
  }

  // ---------------------------------------------------------------- guirnaldas de la red
  /** Tubo a lo largo de pts (three) con radio r y n lados: {p, n, i} para fundir en una sola malla. */
  function tube(pts, r, sides, B) {
    var curve = new T.CatmullRomCurve3(pts), seg = Math.max(8, pts.length * 3), g = new T.TubeGeometry(curve, seg, r, sides, false);
    var P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, base = B.p.length / 3, k;
    for (k = 0; k < P.length; k++) { B.p.push(P[k]); B.n.push(N[k]); }
    for (k = 0; k < I.length; k++) B.i.push(I[k] + base);
    g.dispose();
  }
  function buildGarland(hw) {
    if (garl) { disposeObj(garl); garl = null; } if (balls) { disposeObj(balls); balls = null; }
    if (!O) return;
    var B = { p: [], n: [], i: [] }, bp = [], top = O.netH, bot = O.netH - (O.netHH || 1), pad = O.pad || { r: 0.17, h: 1.95 }, s, k;
    for (s = -1; s <= 1; s += 2) {
      // espiral por el poste: 5 vueltas del suelo a la cinta; ciñe la protección y, por encima, el tubo del poste
      var py = s * (hw + 1), pts = [], NP = 60;
      for (k = 0; k <= NP; k++) {
        var f = k / NP, z = 0.12 + (top + 0.08 - 0.12) * f, a = f * Math.PI * 2 * 5 + (s > 0 ? 0 : Math.PI), rr = (z < pad.h ? pad.r : 0.05) + 0.028;
        pts.push(th(Math.sin(a) * rr, py + Math.cos(a) * rr, z));
        if (k % 6 === 3) bp.push([Math.sin(a) * (rr + 0.03), py + Math.cos(a) * (rr + 0.03), z - 0.04]);
      }
      tube(pts, 0.026, 5, B);
    }
    // festones bajo la red: del extremo de un lado al otro por el borde de abajo, un festón por metro, con su bola abajo
    var y0 = -(hw + 0.5), y1 = hw + 0.5, nF = Math.max(4, Math.round(y1 - y0)), fp = [];
    for (k = 0; k <= nF * 6; k++) {
      var ff = k / (nF * 6), y = y0 + (y1 - y0) * ff, w = (ff * nF) % 1;
      fp.push(th(0, y, bot - 0.02 - 0.15 * Math.sin(Math.PI * w)));
      if (k % 6 === 3) bp.push([0, y, bot - 0.2]);
    }
    tube(fp, 0.024, 5, B);
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(B.n, 3)); g.setIndex(B.i);
    var mat = VB.TOON && VB.TOON.toonMat ? VB.TOON.toonMat({ color: GREEN }) : new T.MeshLambertMaterial({ color: GREEN });
    garl = new T.Mesh(g, mat); garl.name = 'xmasGarland';
    grp.add(garl);
    if (VB.TOON && VB.TOON.outline) { try { VB.TOON.outline(garl, 0.006); } catch (e) { } }
    var bg = new T.IcosahedronGeometry(0.045, 1), bm = VB.TOON && VB.TOON.toonMat ? VB.TOON.toonMat({ color: 0xffffff }) : new T.MeshLambertMaterial({ color: 0xffffff });
    balls = new T.InstancedMesh(bg, bm, bp.length); balls.name = 'xmasBalls';
    var m = new T.Matrix4(), c = new T.Color();
    for (k = 0; k < bp.length; k++) { var q = th(bp[k][0], bp[k][1], bp[k][2]); m.makeTranslation(q.x, q.y, q.z); balls.setMatrixAt(k, m); c.setHex(BALL_C[k % BALL_C.length]); balls.setColorAt(k, c); }
    balls.instanceMatrix.needsUpdate = true; if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
    balls.frustumCulled = false;
    grp.add(balls);
    info.garland = B.i.length / 3 + bp.length * 80;
  }

  // ---------------------------------------------------------------- montaje
  function build(o) {
    if (!o || !o.THREE || !o.root) return;
    T = o.THREE; if (!_v) _v = new T.Vector3();
    clear();
    O = o;
    if (!U) U = { uTime: { value: 0 }, uH: { value: 14 }, uScale: { value: 400 } };
    grp = new T.Group(); grp.name = 'xmasDeco';
    o.root.add(grp);
    info.kind = o.kind;
    buildLights(o.seats || []);
    if (o.kind === 'hall') buildSnow(o);
    buildGarland(o.hw > 0 ? o.hw : 4.5);
    quality(o.rank | 0, !!o.mobile);
  }
  function quality(rank, mobile) {
    rankNow = rank < 0 ? 0 : rank > 2 ? 2 : rank | 0;
    if (snow) { var n = FLAKES[rankNow]; if (mobile) n = Math.round(n * 0.75); snow.geometry.setDrawRange(0, n); info.drawn = n; }
    if (wires) wires.visible = rankNow >= 1;   // (en baja, las bombillas solas: un dibujo menos)
  }
  function step(t, rdt, camera, h) {
    if (!grp || !U) return;
    U.uTime.value = t % 3600;
    if (camera && camera.projectionMatrix) U.uScale.value = (h || 720) * 0.5 * camera.projectionMatrix.elements[5];
  }

  VB.NavidadDeco = {
    build: build, quality: quality, step: step, clear: clear,
    net: function (hw) { if (grp && O && hw > 0) buildGarland(hw); },
    info: function () { return { bulbs: info.bulbs, flakes: info.flakes, drawn: info.drawn, garland: info.garland, kind: info.kind }; },
    _strings: stringsFrom
  };
})();
