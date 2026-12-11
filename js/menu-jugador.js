/* TAKE THE COURT — js/menu-jugador.js: portada «materiales del vóley» con el sistema SPLAT (owner: ui_main; por defecto desde el 17-nov-2026,
 * Ferran: «Me gusta. Diseña todos así»). ?menu=old deja la portada de antes (comparar): este fichero no hace nada.
 *
 * El partido de demo se queda de fondo, a la vista y sin velos. Reutiliza los MISMOS botones (ids y manejadores de ui.js): solo los pone en
 * filas dentro de .menu-col y les da las clases del sistema (index.html, bloque «SPLAT · PORTADA»; dibujo en js/splat.js):
 *   - JUGAR: .sp-patch (parche crema cosido con el gajo de TU equipación) y, en su esquina, el sello .sp-stamp (.sp-pair): la jugada
 *     del día (antes «El mismo 22-24» semanal; js/semana.js) con su marcador, los intentos de hoy (o una marca dorada si ya la has cumplido) y la
 *     racha en una chapa crema (.mj-semr, solo con racha), que abre Retos › Jugada. Propuesta de la ficha «semana» que Ferran aceptó
 *     («JUNTO»): la jugada en el sello de la portada y en la 1ª pestaña de Retos; el reto del día sigue en la franja de Jugar y en la
 *     pestaña Hoy. Sin VB.Semana / VB.SemanaUI, el sello vuelve a ser el del Reto del día.
 *   - Jugadores y Vestuario: .sp-btn.sp-wide de la equipación y del contraste; Jugadores lleva tu camiseta con el dorsal y Vestuario tu cabeza
 *     (retrato recortado de VB.Doll.portrait con req.matte, pintado una vez por main.js).
 *   - Cómo se juega, Controles y Ajustes: tres .sp-btn.sp-sm de tinta con icono dorado.
 *   - Carrera: .sp-ticket (brochazo turquesa) con tu escudo y el del rival. «¡Jugar ya!» y «Seguir el partido» (partido a medias guardado,
 *     js/resume.js): .sp-ticket.sp-gold en el mismo sitio (ui.js syncHero decide cuál sale).
 *   - Primera vez (24-nov-2026): solo «¡Jugar ya!» y el billete «Tutorial» (#btnStartTut); #menu.first-run esconde lo demás (ui.js syncHero).
 * Filas con data-sp-row: ←/→ dentro de la fila y ↑/↓ de fila en fila (ui.js adjustFocused / navMove). Pruebas: &mjseed=1 (Carrera de muestra),
 * &mjfocus=<id> (enfoca ese botón). Datos vivos sin coste por frame: una firma, como mucho cada 1,2 s.
 */
(function () {
  'use strict';
  var Q = {};
  try { location.search.replace(/^\?/, '').split('&').forEach(function (kv) { if (!kv) return; var i = kv.indexOf('='); Q[decodeURIComponent(i < 0 ? kv : kv.slice(0, i))] = i < 0 ? '1' : decodeURIComponent(kv.slice(i + 1)); }); } catch (e) { }
  if (Q.menu === 'old') return;
  var VB = window.VB = window.VB || {};
  var S = VB.Splat;
  var menu = document.getElementById('menu'), col = menu && menu.querySelector('.menu-col'), nav = col && col.querySelector('.mlist');
  if (!menu || !col || !nav || !S) return;
  var $ = function (id) { return document.getElementById(id); };
  function mk(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cls(b, c) { if (b) c.split(' ').forEach(function (k) { if (k) b.classList.add(k); }); }

  menu.classList.add('mj', 'sp-full');
  col.setAttribute('data-sp-full', '');   // (ui.js setPage: #menu.sp-full en las páginas con el sistema)

  // camiseta con dorsal (Jugadores): el color es el de tu equipación; el número, tu dorsal
  var JERSEY = '<svg class="mj-jy" viewBox="0 0 64 60" aria-hidden="true" focusable="false"><path class="j0" d="M22 3 6 11l5 13 6-2.5V57h30V21.5l6 2.5 5-13L42 3c-1.5 4.2-5.3 7-10 7S23.5 7.2 22 3z"/>' +
    '<path class="j1" d="M22 3c1.5 4.2 5.3 7 10 7s8.5-2.8 10-7"/><text class="j2" x="32" y="46" text-anchor="middle">1</text></svg>';

  // ---------------------------------------------------------------- DOM: nueva disposición de los mismos botones
  var brand = col.querySelector('.brand'), side = mk('div', 'mj-side');
  col.appendChild(side);
  if (brand) side.appendChild(brand);
  side.appendChild(nav);
  var bCont = $('btnCont'), bPlay = $('btnPlay'), bSq = $('btnSquad'), bLook = $('btnLook'), bTut = $('btnTut'), bCtl = $('btnControls'), bSet = $('btnSettings');
  var go = mk('div', 'mj-go sp-pair'), tape = mk('div', 'mj-tape'), strip = mk('div', 'mj-strip');
  [go, tape, strip].forEach(function (r) { r.setAttribute('data-sp-row', ''); });
  var SEM = !!(VB.Semana && VB.Semana.peek && VB.SemanaUI && VB.UI && VB.UI.openRetos);
  var stamp = mk('button', 'sp-stamp');
  stamp.type = 'button'; stamp.id = 'btnMjReto';
  stamp.setAttribute('aria-label', SEM ? 'Una oportunidad' : 'Reto del día');
  var ringDay = '';
  try { ringDay = SEM ? VB.Semana.dayLbl(VB.Semana.today()) : VB.Retos ? VB.Retos.dateLabel(VB.Retos.today()) : ''; } catch (e) { ringDay = ''; }
  ringDay = ringDay ? '|' + String(ringDay).toUpperCase() : '';
  stamp.setAttribute('data-ring', (SEM ? 'UNA OPORTUNIDAD' : 'RETO DEL DÍA') + ringDay);
  if (SEM) stamp.classList.add('mj-sem');
  // (movil-aire §5.1: en el móvil, apaisado o vertical, el sello va de pegatina en la esquina de JUGAR —.ph-sticker— y no tapa el texto)
  stamp.classList.add('ph-sticker'); go.classList.add('ph-stk-host');
  stamp.innerHTML = '<span class="sp-sc" id="mjStampC"></span>';
  if (bPlay) {
    cls(bPlay, 'sp-patch');
    var ptx = bPlay.querySelector('.pl-tx'); cls(ptx, 'sp-l');
    if (ptx && ptx.firstElementChild) cls(ptx.firstElementChild, 'sp-t');
    cls($('playMainSub'), 'sp-s');
    go.appendChild(bPlay);
  }
  go.appendChild(stamp);
  /** Rótulo y línea pequeña de los .mi de siempre (<span>Texto</span><span class="mi-s">…</span>) con las clases del sistema. */
  function label(b) { if (!b) return; var f = b.querySelector(':scope>span:not(.mi-s)'); cls(f, 'sp-t'); cls(b.querySelector(':scope>.mi-s'), 'sp-s'); }
  if (bSq) { cls(bSq, 'sp-btn sp-wide sp-kit'); bSq.setAttribute('data-shape', '0'); label(bSq); bSq.insertAdjacentHTML('afterbegin', '<span class="mj-ic mj-jyw">' + JERSEY + '</span>'); tape.appendChild(bSq); }
  if (bLook) { cls(bLook, 'sp-btn sp-wide sp-alt'); bLook.setAttribute('data-shape', '1'); label(bLook); bLook.insertAdjacentHTML('afterbegin', '<span class="mj-ic mj-head"><img alt="" draggable="false" hidden></span>'); tape.appendChild(bLook); }
  [[bTut, S.ICONS.tut], [bCtl, S.ICONS.ctl], [bSet, S.ICONS.set]].forEach(function (p, i) {
    if (!p[0]) return;
    cls(p[0], 'sp-btn sp-sm sp-ink'); p[0].setAttribute('data-shape', String(i)); label(p[0]);
    p[0].insertAdjacentHTML('afterbegin', '<span class="sp-ic">' + p[1] + '</span>'); strip.appendChild(p[0]);
    if (p[0] === bSet && !bSet.hasAttribute('aria-label')) bSet.setAttribute('aria-label', 'Ajustes');   // (primera vez: solo el engranaje, sin texto)
  });
  // «Jugar ya» (1.22.0, informe 4.3; solo sin partidos jugados, ui.js syncHero lo enseña): billete dorado con el balón en el talón, en el
  // sitio de «Continuar carrera» (nunca salen los dos). Los hijos de la portada de antes (.pl-tx, .go) se quedan, ocultos por CSS
  var bNow = $('btnNow');
  if (bNow) {
    bNow.classList.remove('mi', 'primary'); cls(bNow, 'sp-ticket sp-gold');
    bNow.appendChild(mk('span', 'sp-tk', '<span class="sp-tk-stub"><span class="sp-crest">' + S.BALL + '</span></span><span class="sp-tk-main"><small class="sp-k">Primera vez</small>' +
      '<b class="sp-t">Jugar ya</b><small class="sp-s">Un set a 15, sin menús</small></span><span class="sp-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg></span>'));
    nav.appendChild(bNow);
  }
  // Primera vez (24-nov-2026, Ferran): con #menu.first-run (ui.js syncHero) la portada solo enseña «Jugar ya» y este billete turquesa
  // «Tutorial» con la «?» de Cómo se juega en el talón (abre el mismo panel). Después, la portada de siempre
  var bST = $('btnStartTut');
  if (bST) {
    bST.classList.remove('mi', 'primary'); cls(bST, 'sp-ticket');
    bST.appendChild(mk('span', 'sp-tk', '<span class="sp-tk-stub"><span class="sp-crest">' + S.ICONS.tut + '</span></span><span class="sp-tk-main"><small class="sp-k">Aprende a jugar</small>' +
      '<b class="sp-t">Tutorial</b><small class="sp-s">Cómo se juega, paso a paso</small></span><span class="sp-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg></span>'));
    nav.appendChild(bST);
  }
  // «Seguir el partido» (1.22.0, informe 4.9; js/resume.js, ui.js syncHero lo enseña con un partido a medias guardado): el mismo billete
  // dorado y el mismo sitio; mientras lo hay tapa a «Jugar ya» y a «Continuar carrera». La línea (marcador y set) la escribe ui.js
  var bSeg = $('btnSeguir');
  if (bSeg) {
    bSeg.classList.remove('mi', 'primary'); cls(bSeg, 'sp-ticket sp-gold');
    bSeg.appendChild(mk('span', 'sp-tk', '<span class="sp-tk-stub"><span class="sp-crest">' + S.BALL + '</span></span><span class="sp-tk-main"><small class="sp-k">Partido a medias</small>' +
      '<b class="sp-t">Seguir el partido</b><small class="sp-s"></small></span><span class="sp-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg></span>'));
    nav.appendChild(bSeg);
  }
  if (bCont) { cls(bCont, 'sp-ticket'); bCont.appendChild(mk('span', 'sp-tk', '')); nav.appendChild(bCont); }
  nav.appendChild(go); nav.appendChild(tape); nav.appendChild(strip);
  // (sin línea bajo JUGAR: repetía los modos que hay dentro)
  var sub = $('playMainSub'); if (sub && sub.parentNode) sub.parentNode.removeChild(sub);
  var lsub = bLook && bLook.querySelector('.mi-s'); if (lsub) lsub.textContent = 'Pelo, gorras y rodilleras';
  S.decorate(menu);

  stamp.addEventListener('click', function () {
    if (SEM) { var ok = false; try { ok = VB.UI.openRetos('semana'); } catch (e) { ok = false; } if (ok) return; }
    var r = $('btnRetos'); if (r) r.click();
  });
  // móvil (notes/ui_main.md «Móvil (v-next)»): el «?» de Controlar y Cámara en Partido rápido abre su ayuda en una hoja (VB.Splat.info)
  if (S.info && $('mpQuick')) S.info($('mpQuick'));
  // (el «⋯» del Vestuario ya va en index.html y su hoja la abre ui.js lkMoreSheet: WP6 del plan del Vestuario)
  var lkF = $('lkFoot'); if (lkF) S.decorate(lkF);

  // ---------------------------------------------------------------- datos vivos (sin coste por frame: firma, como mucho cada 1,2 s)
  function career() { try { var C = VB.Career; return C && C.get ? C.get() : null; } catch (e) { return null; } }
  function prog() { try { return VB.Prog && VB.Prog.get ? VB.Prog.get().a[0] : null; } catch (e) { return null; } }
  function crest(k, px, c) { try { var W = VB.CareerWorldUI; return k && W && W.crestSVG ? W.crestSVG(k, px, { c: c }) : ''; } catch (e) { return ''; } }
  var headKey = '', lastSig = '', ticketSig = '';
  function headReq(c) {
    var r = null;
    if (c && VB.CareerUI && VB.CareerUI.portraitReq) r = VB.CareerUI.portraitReq(c, 'me', 72, 'alegria');
    if (!r && VB.UI && VB.UI.portraitReqMatch) r = VB.UI.portraitReqMatch(0, 0, 72);
    if (!r) return null;
    var px = Math.max(128, Math.min(320, Math.ceil(($('btnLook') ? $('btnLook').getBoundingClientRect().height : 60) * 1.5 * (window.devicePixelRatio || 1) / 32) * 32));
    return Object.assign({}, r, { matte: true, bg: 0, pose: 'stand', face: 'alegria', yaw: -0.5, zoom: 1, size: px });
  }
  function setHead(url) {
    var img = bLook && bLook.querySelector('.mj-head img'); if (!img || !url || img.getAttribute('src') === url) return;
    img.onload = function () { img.hidden = false; bLook.classList.add('has-head'); };
    img.setAttribute('src', url);
  }
  function askHead(c) {
    var A = VB.ctx && VB.ctx.actions, req = headReq(c); if (!A || !A.portrait || !req) return;
    var r = null; try { r = A.portrait(req); } catch (e) { r = null; }
    if (!r || !r.key) return;
    headKey = r.key; if (r.url) setHead(r.url);
  }
  window.addEventListener('vb-portrait', function (ev) { var d = ev && ev.detail; if (d && d.key === headKey && d.url) setHead(d.url); });

  function ticket(c) {
    var t = bCont && bCont.querySelector('.sp-tk'); if (!t || !c) return;
    var H = null, n = null, me = null, K = VB.Career;
    try { H = VB.CareerUI && VB.CareerUI.heroData ? VB.CareerUI.heroData(c) : null; } catch (e) { H = null; }
    try { n = K && K.next ? K.next(c) : null; } catch (e) { n = null; }
    try { me = K && K.myClub ? K.myClub(c) : null; } catch (e) { me = null; }
    if (!H) return;
    var rv = n && n.rival, away = n && n.kind === 'league' && n.atHome === false;
    var crests = me ? '<span class="sp-crest">' + crest(me, 40, c) + '</span>' + (rv ? '<i class="sp-vs">' + (away ? 'en' : 'vs') + '</i><span class="sp-crest">' + crest(rv, 40, c) + '</span>' : '') : '<span class="sp-crest">' + S.BALL + '</span>';
    var k = rv ? 'Próximo partido' : 'Carrera en ' + (H.kind === 'Playa' ? 'la playa' : 'pista'), ttl = rv ? rv.name : H.title, ln = rv ? (H.chip ? H.chip + ', ' : '') + ((S.mob ? S.mob() : S.phone()) ? 'Continuar' : 'Continuar carrera') : (H.chip ? H.chip + ', ' : '') + (H.line || '');
    var h = '<span class="sp-tk-stub">' + crests + '</span><span class="sp-tk-main"><small class="sp-k">' + esc(k) + '</small><b class="sp-t">' + esc(ttl) + '</b><small class="sp-s">' + esc(ln) + '</small></span>' +
      '<span class="sp-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg></span>';
    var cmp = h.replace(/n\d+"/g, '"').replace(/n\d+\)/g, ')');
    if (cmp !== ticketSig) { ticketSig = cmp; t.innerHTML = h; }
  }
  function semStamp(C) {
    var st = null; try { st = VB.Semana.peek(); } catch (e) { st = null; }
    stamp.hidden = !st || !$('btnRetos');
    if (!st || !C) return;
    var a = st.sit.score[0] | 0, b = st.sit.score[1] | 0, lf = st.left | 0, sk = st.streak ? st.streak.cur | 0 : 0;
    var T = VB.Semana.TRIES | 0 || 3, dots = '';   // los intentos de hoy en puntos: dorado = queda, hueco = gastado (el texto va en aria-label)
    for (var i = 0; i < T; i++) dots += '<i' + (i < lf ? ' class="on"' : '') + '></i>';
    // cumplida hoy: una marca dorada en lugar de los puntos («Hecha» a 9 px no se leía a 568x320); con racha, su número en la chapa crema de la esquina
    var h = '<b class="mj-semsc">' + a + '-' + b + '</b>' + (st.done ? '<svg class="mj-semok" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg>' : '<span class="mj-semd">' + dots + '</span>');
    if (C._h !== h) { C._h = h; C.innerHTML = h; }
    var rb = stamp.querySelector('.mj-semr');
    if (sk > 0) { if (!rb) { rb = mk('i', 'mj-semr'); rb.setAttribute('aria-hidden', 'true'); stamp.appendChild(rb); } if (rb.textContent !== String(sk)) rb.textContent = String(sk); }
    else if (rb) rb.parentNode.removeChild(rb);
    stamp.classList.remove('sp-dot');
    stamp.classList.toggle('mj-semdone', !!st.done);
    stamp.setAttribute('aria-label', 'Una oportunidad: ' + a + '-' + b + ', ' + (st.done ? 'cumplida hoy' : lf ? (lf === 1 ? 'queda 1 intento hoy' : 'quedan ' + lf + ' intentos hoy') : 'mañana, otra jugada') +
      (sk ? '. Racha: ' + VB.Semana.streakTxt(sk) : '') + (st.best && !st.done ? '. Tu mejor de hoy: ' + VB.Semana.resLbl(st.best).toLowerCase() : ''));
  }
  function stampSync() {
    var R = VB.Retos, C = $('mjStampC');
    if (SEM) { semStamp(C); return; }
    stamp.hidden = !R || !$('btnRetos');
    if (!R || !C) return;
    var ds = null, un = 0, dd = null; try { ds = R.dayState(); un = R.unseen().length; dd = R.daily ? R.daily() : null; } catch (e) { return; }
    var m = ds ? ds.m | 0 : 0, MED = ['', 'Bronce', 'Plata', 'Oro'];
    var h = m ? '<i class="sc-med t' + m + '"></i><b>' + MED[m] + '</b>' : S.BALL + '<b>Hoy</b>';
    if (C._h !== h) { C._h = h; C.innerHTML = h; }
    stamp.classList.toggle('sp-dot', un > 0);
    stamp.setAttribute('aria-label', 'Reto del día' + (dd && dd.mapName ? ' en ' + dd.mapName : '') + ', ' + (m ? 'hoy ' + MED[m].toLowerCase() : 'sin jugar'));
  }
  /** Billete de la Carrera (.sp-tk) y #menu.has-cont-mj (esconde el logotipo en el móvil). También lo llama ui.js syncHero en cuanto enseña
   *  u oculta #btnCont (VB.MenuJugador.hero), para que no haya un rato (hasta el siguiente tick de 1,2 s) con el billete vacío y el logotipo
   *  empujando la portada fuera de la pantalla a 568x320. */
  function hero(live) {
    if (live === undefined) { var c0 = career(); live = c0 && c0.player ? c0 : null; }
    if (live) ticket(live);
    var hc = !!(bCont && !bCont.hidden); if (menu.classList.contains('has-cont-mj') !== hc) menu.classList.toggle('has-cont-mj', hc);
  }
  VB.MenuJugador = VB.MenuJugador || {};
  VB.MenuJugador.hero = function () { try { hero(); } catch (e) { try { console.error('[VB][ERROR] menu-jugador hero: ' + (e && e.message || e)); } catch (e2) { } } };
  function sync(force) {
    if (!VB.ctx || VB.ctx.state !== 'menu') return;
    var c = career(), live = c && c.player ? c : null, a = prog();
    var num = a ? a.num : 1, lvl = a ? a.lvl : 1;
    if (live) { num = live.player.num | 0; lvl = (live.player.lvl | 0) || 1; }
    S.sync();   // colores de la equipación (Ajustes o el club de la Carrera) en :root
    stampSync();
    hero(live);
    var hb = bLook ? Math.round(bLook.getBoundingClientRect().height) : 0;
    var sig = [S.kit(), num, lvl, live ? 1 : 0, hb].join('|');
    if (!force && sig === lastSig && headKey) return;
    lastSig = sig;
    var jt = bSq && bSq.querySelector('.j2'); if (jt) { jt.textContent = String(num); jt.setAttribute('font-size', String(num).length > 1 ? '22' : '27'); }
    askHead(live);
  }
  function tick() { try { sync(false); } catch (e) { try { console.error('[VB][ERROR] menu-jugador: ' + (e && e.message || e)); } catch (e2) { } } }
  setInterval(tick, 1200);
  window.addEventListener('resize', function () { setTimeout(tick, 120); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 300); }); else setTimeout(tick, 300);

  // ---------------------------------------------------------------- pruebas (capturas): &mjseed=1 Carrera de muestra con club; &mjfocus=id enfoca
  if (Q.mjseed === '1') {
    setTimeout(function () {
      try {
        var C = VB.Career; if (!C || C.get()) return;
        var c = C.create({ name: 'Ares Belmonte', num: 7, role: 'cr', points: 21, seed: 4242, ctrl: 'one' });
        var oi = 0; (c.offers || []).some(function (o, i) { if (!o.trial) { oi = i; return true; } return false; });
        C.acceptOffer(oi, 2);
        for (var i = 0; i < 4 && C.simulateNext; i++) C.simulateNext(C.get());
        if (VB.UI && VB.UI.refreshMenu) VB.UI.refreshMenu();
        sync(true);
      } catch (e) { console.warn('[VB] mjseed: ' + e); }
    }, 900);
  }
  if (Q.mjfocus) setTimeout(function () { var b = $(Q.mjfocus); if (b) { try { b.focus({ preventScroll: true }); } catch (e) { } b.classList.add('kf'); } }, 2600);
})();
