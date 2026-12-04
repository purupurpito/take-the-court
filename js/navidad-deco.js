/* TAKE THE COURT — js/navidad-deco.js (owner: arena; prototipo, rama proto-navidad)
 * DECORACIÓN DEL EVENTO DE NAVIDAD (js/navidad.js decide si hay evento). La monta arena.js (xmasDeco, al cambiar de sede) colgada de su
 * grupo raíz; aquí no se mira nada de dentro de arena.js: todo llega en build(o). Sencilla y barata, pensada para el móvil:
 *  - LUCES EN LA GRADA: guirnaldas de bombillas de colores delante de la primera fila de cada grada y por encima de la última (si la grada
 *    es honda), con su cable. Las bombillas parpadean en el shader (uniforme uTime): 1 dibujo para todas + 1 para los cables.
 *  - NIEVE SUAVE (pabellón y playa, 4-dic: Ferran la quiere también en la playa): copos en puntos que caen y se mecen en el shader, sin CPU por frame. Se apagan muy cerca de la cámara (no
 *    tapan la jugada) y lejos. 1 dibujo; cuántos se dibujan depende del nivel de calidad (setDrawRange, sin rehacer nada).
 *  - GUIRNALDAS EN LA RED: espumillón verde en espiral por los dos postes y en festones bajo el borde de abajo de la red (nunca en la cinta
 *    de arriba: la red se tiene que seguir leyendo), con bolas rojas y doradas. 1 dibujo para el espumillón y 1 para las bolas.
 *  - EL TRINEO DE PAPÁ NOEL, en la PLAYA (4-dic, Ferran: «que pase de tanto en tanto volando»): cada 2-4 minutos, justo al acabar un
 *    punto (nunca en plena jugada), cruza de banda a banda justo por encima de la red, por delante (lado de la cámara), a ~2,4 m (la
 *    cámara del partido mira hacia abajo: más alto no se ve), con tres renos y un rastro de estrellitas. sleigh() lo lanza ya.
 *  - EN LA PISTA, EL TRINEO ESTRELLADO (4-dic, Ferran): no vuela; está en el suelo al fondo, echando humo, y los renos comen paja al lado.
 *  - NIEVE EN LA ARENA (4-dic, Ferran: «que se note más»): manchas de nieve por la arena de la playa, con las cintas de la pista a la vista.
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
  var T = null, grp = null, O = null, U = null, snow = null, bulbs = null, wires = null, garl = null, balls = null, sl = null, wk = null, sg = null;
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
    if (sg && sg.tex) sg.tex.dispose();   // (disposeObj no libera las texturas)
    disposeObj(grp); grp = null; snow = bulbs = wires = garl = balls = sl = wk = sg = null;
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

  // ---------------------------------------------------------------- nieve (pabellón y playa)
  function buildSnow(o) {
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z1 = 0, i, S = o.seats || [];
    for (i = 0; i < S.length; i++) { var s = S[i]; if (s.x < x0) x0 = s.x; if (s.x > x1) x1 = s.x; if (s.y < y0) y0 = s.y; if (s.y > y1) y1 = s.y; if (s.z > z1) z1 = s.z; }
    var H = o.hall || { x: 30, y: 26, h: 20 };
    if (!(x1 > x0)) { x0 = -H.x * 0.8; x1 = H.x * 0.8; y0 = -H.y * 0.8; y1 = H.y * 0.8; }
    x0 = Math.max(x0 - 1, -H.x); x1 = Math.min(x1 + 1, H.x); y0 = Math.max(y0 - 1, -H.y); y1 = Math.min(y1 + 1, H.y);
    var top = o.kind === 'beach' ? 14 : Math.min(Math.max(z1 + 6, 12), (H.h || 20) - 1), r = prng(0x5e0f1a), N = FLAKES_MAX;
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

  // ---------------------------------------------------------------- el trineo de Papá Noel
  /** Junta piezas {g, x, y, z (three, relativas al trineo), rx, ry, rz, sx, sy, sz, c} en una geometría con color por vértice. */
  function merge(list) {
    var P = [], N = [], C = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(), col = new T.Color();
    list.forEach(function (it) {
      var g = it.g.index ? it.g.toNonIndexed() : it.g; if (g !== it.g) it.g.dispose();
      q.setFromEuler(e.set(it.rx || 0, it.ry || 0, it.rz || 0)); m.compose(v.set(it.x || 0, it.y || 0, it.z || 0), q, sc.set(it.sx || 1, it.sy || 1, it.sz || 1));
      g.applyMatrix4(m); col.set(it.c);
      var pa = g.attributes.position, na = g.attributes.normal;
      for (var k = 0; k < pa.count; k++) { P.push(pa.getX(k), pa.getY(k), pa.getZ(k)); N.push(na.getX(k), na.getY(k), na.getZ(k)); C.push(col.r, col.g, col.b); }
      g.dispose();
    });
    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); out.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    out.computeBoundingSphere(); return out;
  }
  var SL_EVERY = [120, 240], SL_DUR = 4.5, SL_FIRST = 40;
  /** Trineo (mira hacia +z local), Papá Noel con su saco, tres renos en fila y las riendas: UNA malla; y un rastro de estrellitas. */
  function buildSleigh(o) {
    var red = 0xd42630, redD = 0xa81c25, gold = 0xf2c14e, white = 0xfbf8f2, skin = 0xf0c9a6, brown = 0x7a4a2a, brownD = 0x4e2e1a, ink = 0x1d1530, sack = 0x9c6b3e;
    var L = [], box = function (w, h, d) { return new T.BoxGeometry(w, h, d); }, sph = function (r) { return new T.SphereGeometry(r, 10, 8); }, cyl = function (a, b, h) { return new T.CylinderGeometry(a, b, h, 8); };
    // trineo: caja roja con el respaldo alto, filete dorado y patines curvos
    L.push({ g: box(1.3, 0.55, 1.9), y: 0.55, c: red }, { g: box(1.3, 0.75, 0.25), y: 0.95, z: -0.85, c: redD }, { g: box(1.36, 0.08, 1.96), y: 0.84, c: gold });
    for (var sd = -1; sd <= 1; sd += 2) {
      L.push({ g: box(0.08, 0.06, 2.4), x: sd * 0.55, y: 0.05, z: 0.1, c: gold });
      L.push({ g: new T.TorusGeometry(0.28, 0.04, 6, 10, Math.PI), x: sd * 0.55, y: 0.33, z: 1.3, ry: Math.PI / 2, rz: -Math.PI / 2, c: gold });
      L.push({ g: cyl(0.03, 0.03, 0.35), x: sd * 0.55, y: 0.22, z: -0.5, c: gold }, { g: cyl(0.03, 0.03, 0.35), x: sd * 0.55, y: 0.22, z: 0.6, c: gold });
    }
    // saco de regalos detrás y Papá Noel sentado
    L.push({ g: sph(0.5), y: 1.15, z: -0.5, sy: 1.1, c: sack }, { g: sph(0.12), y: 1.7, z: -0.5, c: red });
    L.push({ g: sph(0.42), y: 1.15, z: 0.25, sy: 1.15, c: red }, { g: box(0.86, 0.1, 0.86), y: 1.02, z: 0.25, c: ink });
    L.push({ g: sph(0.25), y: 1.72, z: 0.3, c: skin }, { g: sph(0.24), y: 1.6, z: 0.42, sy: 1.2, sz: 0.7, c: white });   // cabeza y barba
    L.push({ g: new T.ConeGeometry(0.24, 0.45, 10), y: 2.05, z: 0.22, rx: -0.5, c: red }, { g: new T.CylinderGeometry(0.27, 0.27, 0.09, 10), y: 1.9, z: 0.28, c: white }, { g: sph(0.07), y: 2.22, z: 0.05, c: white });
    for (sd = -1; sd <= 1; sd += 2) L.push({ g: cyl(0.08, 0.08, 0.55), x: sd * 0.32, y: 1.3, z: 0.6, rx: 1.2, c: red });   // brazos con las riendas
    // tres renos en fila delante: cuerpo, patas a galope, cuello, cabeza, cornamenta; el primero con la nariz roja
    for (var r = 0; r < 3; r++) {
      var z0 = 2.6 + r * 1.55, rx2 = r % 2 ? 0.25 : -0.25;
      L.push({ g: sph(0.4), x: rx2, y: 0.85, z: z0, sx: 0.75, sy: 0.7, sz: 1.35, c: brown });
      L.push({ g: cyl(0.06, 0.05, 0.6), x: rx2 - 0.15, y: 0.5, z: z0 + 0.35, rx: -0.7, c: brownD }, { g: cyl(0.06, 0.05, 0.6), x: rx2 + 0.15, y: 0.5, z: z0 + 0.3, rx: -0.9, c: brownD });
      L.push({ g: cyl(0.06, 0.05, 0.6), x: rx2 - 0.15, y: 0.55, z: z0 - 0.4, rx: 0.9, c: brownD }, { g: cyl(0.06, 0.05, 0.6), x: rx2 + 0.15, y: 0.55, z: z0 - 0.35, rx: 0.7, c: brownD });
      L.push({ g: cyl(0.12, 0.16, 0.55), x: rx2, y: 1.2, z: z0 + 0.45, rx: 0.55, c: brown }, { g: sph(0.2), x: rx2, y: 1.45, z: z0 + 0.65, sz: 1.35, c: brown });
      L.push({ g: sph(r === 2 ? 0.085 : 0.06), x: rx2, y: 1.42, z: z0 + 0.92, c: r === 2 ? 0xff2020 : ink });
      for (sd = -1; sd <= 1; sd += 2) {
        L.push({ g: cyl(0.025, 0.03, 0.4), x: rx2 + sd * 0.12, y: 1.75, z: z0 + 0.55, rz: -sd * 0.5, c: 0xd9c7a0 });
        L.push({ g: cyl(0.02, 0.025, 0.22), x: rx2 + sd * 0.25, y: 1.88, z: z0 + 0.6, rz: -sd * 1.2, c: 0xd9c7a0 });
      }
      L.push({ g: new T.TorusGeometry(0.3, 0.035, 5, 10), x: rx2, y: 1.05, z: z0 + 0.28, ry: 0, rx: Math.PI / 2 - 0.5, c: red });   // collar
    }
    for (sd = -1; sd <= 1; sd += 2) L.push({ g: cyl(0.015, 0.015, 4.2), x: sd * 0.2, y: 1.15, z: 2.95, rx: Math.PI / 2 + 0.05, c: ink });   // riendas
    var g = merge(L), mat = VB.TOON && VB.TOON.toonMat ? VB.TOON.toonMat({ vertexColors: true }) : new T.MeshLambertMaterial({ vertexColors: true });
    var mesh = new T.Mesh(g, mat); mesh.name = 'xmasSleigh'; mesh.frustumCulled = false;
    var obj = new T.Group(); obj.name = 'xmasSleighGrp'; obj.add(mesh); obj.scale.setScalar(0.8); obj.visible = false;
    // rastro de estrellitas doradas (puntos en coordenadas de mundo; se encienden al pasar y se apagan solos en el shader)
    var TN = 90, tp = new Float32Array(TN * 3), tb = new Float32Array(TN);
    for (var i = 0; i < TN; i++) tb[i] = -99;
    var tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(tp, 3)); tg.setAttribute('aB', new T.BufferAttribute(tb, 1));
    var tm = new T.ShaderMaterial({ uniforms: { uTime: U.uTime, uScale: U.uScale },
      vertexShader: 'attribute float aB; uniform float uTime; uniform float uScale; varying float vA; void main(){ float age = uTime - aB; vec3 p = position; p.y -= age * 0.6;' +
        ' vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; vA = clamp(1.0 - age / 1.6, 0.0, 1.0) * step(0.0, age);' +
        ' gl_PointSize = clamp(0.35 * uScale / max(-mv.z, 0.1), 0.0, 12.0) * (0.4 + 0.6 * vA); }',
      fragmentShader: 'varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); float st = max(1.0 - smoothstep(0.0, 0.08, abs(c.x)) * 0.0, 0.0);' +
        ' float a = (smoothstep(0.5, 0.0, d) * 0.6 + (1.0 - smoothstep(0.0, 0.06, min(abs(c.x), abs(c.y)))) * smoothstep(0.5, 0.1, d)) * vA; if (a < 0.03) discard; gl_FragColor = vec4(1.0, 0.86, 0.45, a); }',
      transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    var trail = new T.Points(tg, tm); trail.name = 'xmasSleighTrail'; trail.frustumCulled = false; trail.visible = false;
    grp.add(obj); grp.add(trail);
    sl = { obj: obj, trail: trail, tp: tp, tb: tb, ti: 0, tNext: 0, t0: -1, emit: 0, kind: o.kind, hall: o.hall || { x: 30, y: 26, h: 20 }, sx: 0, side: 1, dir: 1, seed: prng(0x5a7a), n: 0 };
  }
  var _p = null, _q = null, _a = null, _b = null, lastT = 0;
  function slPos(f, out) {   // f 0..1 a lo largo de la pasada → posición de sim {x, y, z}
    // (la cámara del partido mira hacia abajo y sobre la pista solo ve ~3,5 m de alto: pasa por ahí, por encima de la red, de grada a grada)
    var W = 14;
    out.x = sl.sx; out.y = sl.dir * (-W + 2 * W * f); out.z = 2.4 + Math.sin(f * Math.PI * 2) * 0.12 + Math.sin(f * Math.PI) * 0.2;
    return out;
  }
  function stepSleigh(t, camera) {
    lastT = t;
    if (!sl) return;
    if (!_p) { _p = { x: 0, y: 0, z: 0 }; _q = { x: 0, y: 0, z: 0 }; }
    if (sl.tNext === 0) sl.tNext = t + SL_FIRST;
    // solo al empezar la pausa de un punto (g.mode pasa a 'point'): nunca cruza en plena jugada
    var g = VB.ctx && VB.ctx.game, pt = !!(g && g.mode === 'point');
    if (sl.t0 < 0 && t >= sl.tNext && pt && !sl.pt) launch(t, camera);
    sl.pt = pt;
    if (sl.t0 < 0) return;
    var f = (t - sl.t0) / SL_DUR;
    if (f >= 1) { sl.obj.visible = false; sl.t0 = -1; sl.tNext = t + SL_EVERY[0] + (SL_EVERY[1] - SL_EVERY[0]) * sl.seed(); if (t - sl.emit > 2) sl.trail.visible = false; return; }
    slPos(f, _p); slPos(Math.min(1, f + 0.01), _q);
    if (!_a) { _a = new T.Vector3(); _b = new T.Vector3(); }
    var a = VB.toThree(_p.x, _p.y, _p.z, _a), b = VB.toThree(_q.x, _q.y, _q.z, _b);
    sl.obj.position.copy(a); sl.obj.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0);
    // estrellitas: una cada ~0,1 s desde el trineo
    if (t - sl.emit > 0.1) {
      sl.emit = t; var i = sl.ti; sl.ti = (sl.ti + 1) % sl.tb.length;
      sl.tp[i * 3] = a.x; sl.tp[i * 3 + 1] = a.y + 1; sl.tp[i * 3 + 2] = a.z; sl.tb[i] = U.uTime.value;
      sl.trail.geometry.attributes.position.needsUpdate = true; sl.trail.geometry.attributes.aB.needsUpdate = true;
    }
  }
  /** Lanza una pasada: por el fondo, al otro lado de la pista de donde está la cámara (o al revés si la cámara está en medio). */
  function launch(t, camera) {
    if (!sl) return;
    var cx = camera ? camera.position.x : 0;   // (sim.x = three.x)
    var far = -1.8;   // (justo delante de la red, del lado de la cámara: ahí se ve más alto; tus jugadores están más atrás)
    sl.sx = (cx > 0 ? -1 : 1) * far; sl.dir = (sl.n++ % 2) ? -1 : 1;
    sl.t0 = t; sl.obj.visible = true; sl.trail.visible = true;
  }


  // ---------------------------------------------------------------- pabellón: el trineo estrellado al fondo (4-dic, Ferran)
  /* En la pista ya no pasa el trineo volando: está estrellado en el suelo, al fondo (Ferran: fuera del área de juego. Detrás de las vallas del fondo de
   * enfrente, en el pasillo hasta la grada, todo en fila a lo largo: el fondo es lo único fuera de la pista que la cámara ve también en el móvil en vertical), con el morro clavado, un patín
   * suelto, regalos por el suelo, el gorro de Papá Noel caído, humo saliendo y los tres renos comiendo de sus montones de paja (bajan y
   * suben la cabeza). 4 dibujos fijos (trineo, suelo, renos con su cabeza) + 1 del humo. Si la cámara cambia de lado, se da la vuelta. */
  var WK_AT = { x: -16.8, y: 5.6 }, SMOKE_N = 70, WK_E = 0.95;   // (WK_E: alto del montón de nieve; las vallas tapan ~0,9 m detrás)
  function buildWreck(o) {
    var red = 0xd42630, redD = 0xa81c25, gold = 0xf2c14e, white = 0xfbf8f2, brown = 0x7a4a2a, brownD = 0x4e2e1a, sack = 0x9c6b3e, hay = 0xe2c062, hayD = 0xc49a3c, horn = 0xd9c7a0, ink = 0x1d1530;
    var box = function (w, h, d) { return new T.BoxGeometry(w, h, d); }, sph = function (r) { return new T.SphereGeometry(r, 10, 8); }, cyl = function (a, b, h) { return new T.CylinderGeometry(a, b, h, 8); };
    var mat = VB.TOON && VB.TOON.toonMat ? VB.TOON.toonMat({ vertexColors: true }) : new T.MeshLambertMaterial({ vertexColors: true });
    var pivot = new T.Group(); pivot.name = 'xmasWreck';
    // (y: el montón acaba en y ≈ 9,6, antes del fotógrafo de la esquina, en (−16,3, 10,15))
    // x: en el pasillo entre las vallas del fondo (zona libre hasta 15,5 m) y la primera fila de la grada de fondo, si la hay
    var front = -1e9; (o.seats || []).forEach(function (q) { if (q.x < -12 && Math.abs(q.y) < 10 && q.x > front) front = q.x; });
    var wx = front > -1e8 ? Math.min(WK_AT.x, (front + 0.45 - 15.75) / 2) : WK_AT.x;
    var at = new T.Group(); at.position.copy(th(wx, WK_AT.y, WK_E)); pivot.add(at);
    // el montón de nieve contra el que se ha estrellado (tres bultos a lo largo del pasillo; la mitad de abajo queda bajo el suelo)
    var MD = [{ g: sph(1), y: -WK_E, sx: 1.05, sy: WK_E + 0.03, sz: 2.1, c: 0xf2f6fc }, { g: sph(1), y: -WK_E, z: 3.25, sx: 1.0, sy: WK_E, sz: 1.7, c: 0xeef3fb }, { g: sph(1), y: -WK_E, z: -2.7, sx: 1.0, sy: WK_E, sz: 1.3, c: 0xeef3fb },
      { g: sph(1), y: -WK_E, z: 1.6, sx: 0.9, sy: WK_E - 0.15, sz: 1.2, c: 0xf2f6fc }, { g: sph(1), y: -WK_E, z: -1.6, sx: 0.9, sy: WK_E - 0.15, sz: 1.2, c: 0xf2f6fc }];
    var mound = new T.Mesh(merge(MD), mat); mound.name = 'xmasWreckSnow'; at.add(mound);
    // trineo (a lo largo de z, que es la banda: la cámara lo ve de lado), con el morro clavado en el suelo y algo volcado; le falta un patín
    var S = [{ g: box(1.3, 0.55, 1.9), y: 0.55, c: red }, { g: box(1.3, 0.75, 0.25), y: 0.95, z: -0.85, c: redD }, { g: box(1.36, 0.08, 1.96), y: 0.84, c: gold },
      { g: box(0.08, 0.06, 2.4), x: -0.55, y: 0.05, z: 0.1, c: gold }, { g: cyl(0.03, 0.03, 0.35), x: -0.55, y: 0.22, z: -0.5, c: gold }, { g: cyl(0.03, 0.03, 0.35), x: -0.55, y: 0.22, z: 0.6, c: gold },
      { g: new T.TorusGeometry(0.28, 0.04, 6, 10, Math.PI), x: -0.55, y: 0.33, z: 1.3, ry: Math.PI / 2, rz: -Math.PI / 2, c: gold },
      { g: cyl(0.03, 0.03, 0.2), x: 0.55, y: 0.18, z: -0.5, rz: 0.6, c: gold },   // (el muñón del patín roto)
      { g: sph(0.5), y: 1.1, z: -0.45, sy: 0.85, sx: 1.1, c: sack }];
    var sm = new T.Mesh(merge(S), mat); sm.name = 'xmasWreckSleigh';
    sm.rotation.set(0.24, 0, 0.2); sm.position.set(0, 0.12, 0); at.add(sm);
    // suelo: el patín suelto, regalos, el gorro caído, la paja de los renos y los cuerpos de los renos
    var G = [{ g: box(0.08, 0.06, 1.2), x: 0.5, y: 0.03, z: 1.75, ry: 0.25, c: gold }, { g: new T.TorusGeometry(0.28, 0.04, 6, 10, Math.PI), x: 0.62, y: 0.04, z: 2.3, rx: -Math.PI / 2, rz: 0.4, c: gold }];
    var GIFT = [[0.45, -1.75, 0.34, 0x39d36a, gold, 0.3], [-0.45, -1.6, 0.28, 0x4aa8ff, white, -0.5], [-0.5, 1.7, 0.3, gold, red, 0.9], [0.05, -2.1, 0.22, red, gold, 1.2]];
    GIFT.forEach(function (q) {
      var h = q[2]; G.push({ g: box(h, h * 0.8, h), x: q[0], y: h * 0.4, z: q[1], ry: q[5], c: q[3] });
      G.push({ g: box(h + 0.02, h * 0.8 + 0.02, 0.06), x: q[0], y: h * 0.4, z: q[1], ry: q[5], c: q[4] }, { g: box(0.06, h * 0.8 + 0.02, h + 0.02), x: q[0], y: h * 0.4, z: q[1], ry: q[5], c: q[4] });
    });
    G.push({ g: new T.ConeGeometry(0.22, 0.45, 10), x: -0.3, y: 0.15, z: -2.05, rz: 1.35, ry: 0.4, c: red }, { g: new T.TorusGeometry(0.2, 0.06, 6, 12), x: -0.48, y: 0.2, z: -2.1, ry: Math.PI / 2 + 0.4, c: white }, { g: sph(0.07), x: -0.08, y: 0.1, z: -2.0, c: white });
    // renos: [x, z, giro] (miran hacia su paja); cuerpo y patas aquí, cuello y cabeza aparte para que coman
    var RD = [[-0.35, 2.9, 0.12], [0.4, 3.6, -0.15], [0.05, -2.55, Math.PI + 0.1]], heads = [];
    var e = new T.Euler(), m4 = new T.Matrix4(), v = new T.Vector3();
    RD.forEach(function (d, ri) {
      var c = Math.cos(d[2]), s = Math.sin(d[2]);
      var P = function (lx, lz) { return { x: d[0] + lx * c + lz * s, z: d[1] - lx * s + lz * c }; };
      var add = function (it, lx, lz) { var p = P(lx, lz); it.x = p.x; it.z = p.z; it.ry = (it.ry || 0) + d[2]; G.push(it); };
      add({ g: sph(0.4), y: 0.85, sx: 0.75, sy: 0.7, sz: 1.35, c: brown }, 0, 0);
      [[-0.17, 0.32], [0.17, 0.32], [-0.17, -0.34], [0.17, -0.34]].forEach(function (l) { add({ g: cyl(0.06, 0.05, 0.62), y: 0.31, c: brownD }, l[0], l[1]); });
      add({ g: sph(0.1), y: 0.95, c: white }, 0, -0.55);   // la cola
      add({ g: new T.TorusGeometry(0.3, 0.035, 5, 10), y: 1.0, rx: Math.PI / 2 - 0.5, c: red }, 0, 0.32);   // collar
      add({ g: sph(0.36), y: 0.06, sx: 1.1, sy: 0.28, sz: 0.9, c: hay }, 0, 1.25); add({ g: sph(0.2), y: 0.1, sy: 0.4, c: hayD }, 0.18, 1.1);
      // cabeza: pivote en la base del cuello; el cuello y la cabeza salen hacia +z y el pivote los baja hasta la paja
      var H = [{ g: cyl(0.12, 0.15, 0.7), z: 0.35, rx: Math.PI / 2, c: brown }, { g: sph(0.2), z: 0.82, y: 0.04, sz: 1.35, c: brown },
        { g: sph(ri === 2 ? 0.09 : 0.06), z: 1.1, y: 0.0, c: ri === 2 ? 0xff2020 : ink }, { g: sph(0.06), z: 0.78, y: 0.15, x: -0.16, c: brownD }, { g: sph(0.06), z: 0.78, y: 0.15, x: 0.16, c: brownD }];
      for (var sd = -1; sd <= 1; sd += 2) H.push({ g: cyl(0.025, 0.03, 0.4), x: sd * 0.12, y: 0.32, z: 0.66, rz: -sd * 0.5, rx: -0.9, c: horn }, { g: cyl(0.02, 0.025, 0.22), x: sd * 0.27, y: 0.45, z: 0.6, rz: -sd * 1.2, rx: -0.9, c: horn });
      var hm = new T.Mesh(merge(H), mat); hm.name = 'xmasDeerHead';
      var piv = new T.Group(); var pp = P(0, 0.42); piv.position.set(pp.x, 0.95, pp.z); piv.rotation.order = 'YXZ'; piv.rotation.y = d[2]; piv.add(hm); at.add(piv);
      heads.push({ p: piv, ph: ri * 2.1 + 0.4, sp: 1.6 + ri * 0.35 });
    });
    var gm = new T.Mesh(merge(G), mat); gm.name = 'xmasWreckGround'; at.add(gm);
    // humo: bocanadas grises que salen del morro estrellado, suben, se abren y se apagan (todo en el shader, en bucle)
    var sp = new Float32Array(SMOKE_N * 3), sr = new Float32Array(SMOKE_N * 3), r = prng(0x5307e);
    for (var i = 0; i < SMOKE_N; i++) { sp[i * 3] = (r() - 0.5) * 0.4; sp[i * 3 + 1] = 0.35 + r() * 0.2; sp[i * 3 + 2] = 1.0 + (r() - 0.5) * 0.4; sr[i * 3] = i / SMOKE_N; sr[i * 3 + 1] = r(); sr[i * 3 + 2] = r(); }
    var g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.BufferAttribute(sp, 3)); g2.setAttribute('aR', new T.BufferAttribute(sr, 3));
    var smat = new T.ShaderMaterial({ uniforms: { uTime: U.uTime, uScale: U.uScale },
      vertexShader: ['attribute vec3 aR; uniform float uTime; uniform float uScale; varying float vA; varying float vG;',
        'void main(){ float a = fract(uTime / 4.2 + aR.x); vec3 p = position;',
        ' p.y += a * 2.6; p.x += (aR.y - 0.5) * a * 1.3 + sin(uTime * 0.8 + aR.z * 6.28) * 0.12 * a; p.z += (aR.z - 0.5) * a * 1.1 - a * 0.5;',
        ' vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;',
        ' gl_PointSize = clamp((0.35 + a * 1.1) * uScale / max(-mv.z, 0.1), 0.0, 90.0);',
        ' vA = smoothstep(0.0, 0.08, a) * (1.0 - smoothstep(0.55, 1.0, a)) * 0.55; vG = 0.32 + a * 0.4 + aR.y * 0.08; }'].join('\n'),
      fragmentShader: 'varying float vA; varying float vG; void main(){ vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.15, length(c)) * vA; if (a < 0.02) discard; gl_FragColor = vec4(vec3(vG), a); }',
      transparent: true, depthWrite: false });
    var smoke = new T.Points(g2, smat); smoke.name = 'xmasWreckSmoke'; smoke.frustumCulled = false; smoke.renderOrder = 2;
    smoke.position.set(0, 0.12, 0); smoke.rotation.set(0.24, 0, 0.2); at.add(smoke);
    grp.add(pivot);
    wk = { pivot: pivot, heads: heads, side: 0 };
  }
  function stepWreck(t, camera) {
    if (!wk) return;
    var side = camera && camera.position.x < 0 ? -1 : 1;   // (el trineo, al fondo de enfrente de la cámara)
    if (side !== wk.side) { wk.side = side; wk.pivot.rotation.y = side > 0 ? 0 : Math.PI; }
    for (var i = 0; i < wk.heads.length; i++) {
      var h = wk.heads[i], u = t * 0.11 + h.ph * 0.37, up = Math.max(0, Math.sin(u * 6.2832) - 0.75) * 4;   // de vez en cuando levanta la cabeza
      h.p.rotation.x = 1.12 - Math.min(1, up) * 0.95 + Math.sin(t * h.sp * 3 + h.ph) * 0.06 * (1 - Math.min(1, up));
    }
  }

  // ---------------------------------------------------------------- playa: manchas de nieve en la arena (4-dic, Ferran)
  /* Capa transparente justo encima de la de la pista, con las cintas recortadas (se siguen viendo): manchas blancas de bordes blandos por la arena, más grandes fuera
   * de la pista y pocas y flojas dentro (se sigue jugando). 1 dibujo y 1 textura de 512 (256 en el móvil). */
  function buildSnowGround(o) {
    var W = 40, D = 30, px = o.mobile ? 256 : 512, cv = document.createElement('canvas'); cv.width = cv.height = px;
    var x2 = cv.getContext('2d'), r = prng(0x5e0f2b), hw = (o.hw > 0 ? o.hw : 4) + 0.6, hl = 8.6;
    var blob = function (sx, sy, rad, a) {   // sim (x, y) en m → lienzo
      var cx = (sx + W / 2) / W * px, cy = (sy + D / 2) / D * px, rr = rad / W * px;
      for (var k = 0; k < 5; k++) {
        var ox = (r() - 0.5) * rr * 1.2, oy = (r() - 0.5) * rr * 1.2, q = rr * (0.45 + r() * 0.55);
        var gr = x2.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, q);
        // (blanco en el centro y un borde azulado: en las arenas claras, como Moll, el blanco solo casi no se distingue)
        gr.addColorStop(0, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(0.5, 'rgba(250,252,255,' + (a * 0.95) + ')'); gr.addColorStop(0.78, 'rgba(196,212,236,' + (a * 0.7) + ')'); gr.addColorStop(1, 'rgba(180,200,230,0)');
        x2.fillStyle = gr; x2.beginPath(); x2.ellipse(cx + ox, cy + oy, q, q * W / D, 0, 0, 6.2832); x2.fill();
      }
    };
    for (var i = 0; i < 150; i++) {
      var sx = (r() - 0.5) * W, sy = (r() - 0.5) * D, inC = Math.abs(sx) < hl && Math.abs(sy) < hw;
      if (inC && r() < 0.7) continue;
      blob(sx, sy, inC ? 0.5 + r() * 0.8 : 0.9 + r() * 2.4, inC ? 0.45 : 0.85 + r() * 0.15);
    }
    // las cintas de la pista se ven a través de la nieve (la capa va ENCIMA de la de la pista: en Moll la isla de arena va pintada en ella)
    x2.globalCompositeOperation = 'destination-out'; x2.fillStyle = '#000';
    var lw = 0.2, L = hl - 0.6, Hh = hw - 0.6, PX = function (v) { return (v + W / 2) / W * px; }, PY = function (v) { return (v + D / 2) / D * px; };
    [-1, 1].forEach(function (sd) {
      x2.fillRect(PX(sd * L - lw / 2), PY(-Hh - lw / 2), lw / W * px, (2 * Hh + lw) / D * px);   // fondos
      x2.fillRect(PX(-L - lw / 2), PY(sd * Hh - lw / 2), (2 * L + lw) / W * px, lw / D * px);    // bandas
    });
    x2.globalCompositeOperation = 'source-over';
    var tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    var mat = VB.TOON && VB.TOON.toonMat ? VB.TOON.toonMat({ map: tex, transparent: true, depthWrite: false }) : new T.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false });
    var mesh = new T.Mesh(new T.PlaneGeometry(W, D), mat); mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.009; mesh.renderOrder = -0.5; mesh.receiveShadow = true; mesh.name = 'xmasSnowGround';
    grp.add(mesh);
    sg = { mesh: mesh, tex: tex, hw: o.hw };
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
    buildSnow(o);
    buildGarland(o.hw > 0 ? o.hw : 4.5);
    if (o.kind === 'beach') { buildSleigh(o); buildSnowGround(o); } else buildWreck(o);   // (en la pista, el trineo estrellado al fondo)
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
    stepSleigh(t, camera); stepWreck(t, camera);
  }

  VB.NavidadDeco = {
    build: build, quality: quality, step: step, clear: clear,
    net: function (hw) {
      if (!(grp && O && hw > 0)) return;
      buildGarland(hw);
      if (sg && sg.hw !== hw) { sg.tex.dispose(); disposeObj(sg.mesh); sg = null; buildSnowGround(Object.assign({}, O, { hw: hw })); }   // (las cintas recortadas, con el ancho nuevo)
    },
    sleigh: function () { if (sl) launch(lastT, VB.ctx && VB.ctx.camera); return !!sl; },
    sleighInfo: function () { return sl ? { on: sl.t0 >= 0, next: sl.tNext, x: sl.sx, pos: sl.obj.position.toArray() } : null; },
    wreckInfo: function () { return wk ? { side: wk.side, heads: wk.heads.map(function (h) { return +h.p.rotation.x.toFixed(2); }), pos: wk.pivot.children[0].getWorldPosition(new T.Vector3()).toArray() } : null; },
    snowGround: function () { return !!sg; },
    info: function () { return { bulbs: info.bulbs, flakes: info.flakes, drawn: info.drawn, garland: info.garland, kind: info.kind }; },
    _strings: stringsFrom
  };
})();
