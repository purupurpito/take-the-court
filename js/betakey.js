/* TAKE THE COURT — js/betakey.js (owner: ui_main; notes/beta.md «Beta Keys»)
 * «Probar la beta» dentro de Cuenta: el jugador con la cuenta iniciada pide acceso a beta.takethecourt.com, Ferran lo aprueba en
 * beta.takethecourt.com/admin y la Beta Key le aparece aquí. Solo con cuenta (el servidor comprueba el token de Firebase).
 *  - Servidor: beta/functions/_middleware.js de la rama de la beta, /api/beta/estado (GET) y /api/beta/pedir (POST {nick}).
 *    Respuesta {st: 'none'|'wait'|'ok'|'no'|'off', k?: key, at?: ms de la petición}.
 *  - account.js pinta la vista (view 'beta', con la hoja de la confirmación de Google) con html(); los botones son data-ac 'bk*'
 *    y vuelven aquí por act(). Este módulo no dibuja nada suyo salvo el estilo de la key.
 *  - 'make-the-cut.betakey' = {u: uid, st, k?, at?} (del aparato, nunca a la nube): para enseñar lo último sin esperar y para, si la
 *    petición está esperando, preguntar UNA vez por carga (a los 8 s, en el menú) y avisar con un toast si ya está aprobada.
 *  - En la propia beta (beta.*) no sale: allí ya se ha entrado con key.
 */
(function () {
  'use strict';
  var VB = window.VB = window.VB || {};
  var API = window.__bkApi || 'https://beta.takethecourt.com/api/beta/', BETA = 'https://beta.takethecourt.com/';
  var LSK = 'make-the-cut.betakey';
  var M = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var S = { st: '', k: '', at: 0, busy: false, err: '', copied: false };

  function onBeta() { return /^beta\./.test(location.hostname); }
  function info() { return VB.Account && VB.Account.netInfo ? VB.Account.netInfo() : null; }
  function load() {
    var i = info(); if (!i) return null;
    try { var c = JSON.parse(localStorage.getItem(LSK) || 'null'); return c && c.u === i.uid ? c : null; } catch (e) { return null; }
  }
  function save() {
    var i = info(); if (!i) return;
    try { localStorage.setItem(LSK, JSON.stringify({ u: i.uid, st: S.st, k: S.k || undefined, at: S.at || undefined })); } catch (e) { }
  }
  function day(t) { var d = new Date(t || 0); return d.getDate() + '-' + M[d.getMonth()]; }
  function nick() {
    var n = ''; try { n = localStorage.getItem('make-the-cut.nick') || ''; } catch (e) { }
    var i = info(); return (n || (i && i.user) || '').slice(0, 24);
  }
  function call(path, body) {
    return VB.Account.netAuth().then(function (a) {
      return fetch(API + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ Authorization: 'Bearer ' + a.token }, body ? { 'Content-Type': 'application/json' } : {}),
        body: body ? JSON.stringify(body) : undefined });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.error || 'error'); e.code = j.error || r.status; throw e; }
        return j;
      });
    });
  }
  function got(j) { var was = S.st; S.st = j.st; S.k = j.k || ''; S.at = j.at || 0; S.err = ''; save(); return was; }
  function errText(e) {
    var c = e && e.code;
    return c === 'nombre' ? 'Pon un nombre de 2 a 24 letras.' : c === 'lleno' ? 'Ahora mismo la lista está llena. Prueba otro día.'
      : c === 'cuenta' || c === 'unauthenticated' ? 'Vuelve a entrar en tu cuenta y prueba otra vez.' : 'No se ha podido conectar. Prueba otra vez en un rato.';
  }

  /** account.js abre la vista: enseña lo guardado y pregunta al servidor. redraw() vuelve a pintar la hoja. */
  function start(redraw) {
    var c = load(); S.st = c ? c.st : ''; S.k = c && c.k || ''; S.at = c && c.at || 0; S.err = ''; S.copied = false; S.busy = !c;
    call('estado').then(function (j) { S.busy = false; got(j); redraw(); }, function (e) { S.busy = false; if (!S.st) S.err = errText(e); redraw(); });
  }

  /** Lo de dentro de la hoja (después del título). spb y esc son los de account.js. */
  function html(spb, esc) {
    var p = function (t, cls) { return '<p' + (cls ? ' class="' + cls + '"' : '') + '>' + t + '</p>'; };
    var back = spb('bkBack', 'Volver', 'sp-cream ac-l', 2);
    var err = '<p class="ac-err" role="alert">' + esc(S.err) + '</p>';
    if (S.busy && !S.st) return p('Un momento…') + '<div class="ac-acts">' + back + '</div>';
    if (!S.st && S.err) return err + '<div class="ac-acts">' + back + spb('bkAgain', 'Probar otra vez', 'sp-kit', 3) + '</div>';
    if (S.st === 'ok') {
      return p('Ya tienes acceso. Esta es tu Beta Key:') +
        '<p class="bk-key" aria-label="Tu Beta Key">' + esc(S.k) + '</p>' +
        p('Entra en beta.takethecourt.com y escríbela. Allí la cuenta y el progreso van aparte: empiezas de cero.', 'bk-small') + err +
        '<div class="ac-acts">' + spb('bkCopy', S.copied ? 'Copiada' : 'Copiar', 'sp-cream ac-l', 2) + spb('bkGo', 'Ir a la beta', 'sp-kit', 3) + '</div>';
    }
    if (S.st === 'wait') {
      return p('Pediste acceso el ' + esc(day(S.at)) + '. Cuando te lo den, tu Beta Key aparecerá aquí.') + err +
        '<div class="ac-acts">' + back + spb('bkAgain', S.busy ? 'Un momento…' : 'Mirar otra vez', 'sp-kit', 3, S.busy ? ' disabled' : '') + '</div>';
    }
    if (S.st === 'no') return p('Esta vez no ha podido ser. Gracias por querer probarla.') + '<div class="ac-acts">' + back + '</div>';
    if (S.st === 'off') return p('Tu Beta Key ya no está activa.') + '<div class="ac-acts">' + back + '</div>';
    // 'none': el formulario para pedirla
    return p('En la beta se prueban las versiones nuevas antes de que salgan. Hay pocas plazas: pide la tuya y, si te toca, tu Beta Key aparecerá aquí.') +
      '<form id="bkForm" novalidate><label for="bkNick">Tu nombre para la lista</label>' +
      '<input id="bkNick" type="text" maxlength="24" autocomplete="nickname" spellcheck="false" value="' + esc(nick()) + '" required>' + err +
      '<div class="ac-acts">' + back + spb('submit', S.busy ? 'Un momento…' : 'Pedir acceso', 'sp-kit pri', 3, S.busy ? ' disabled' : '') + '</div></form>';
  }

  /** Botones de la vista. Devuelve 'back' si hay que volver a la cuenta. */
  function act(a, root, redraw) {
    if (a === 'bkBack') return 'back';
    if (S.busy) return;
    if (a === 'bkGo') { window.open(BETA, '_blank', 'noopener'); return; }
    if (a === 'bkCopy') {
      var done = function () { S.copied = true; redraw(); };
      try { navigator.clipboard.writeText(S.k).then(done, function () { selectKey(root); }); } catch (e) { selectKey(root); }
      return;
    }
    if (a === 'bkAgain') { S.busy = true; S.err = ''; redraw(); call('estado').then(function (j) { S.busy = false; got(j); redraw(); }, function (e) { S.busy = false; S.err = errText(e); redraw(); }); return; }
    if (a === 'submit') {
      var i = root.querySelector('#bkNick'), n = i ? i.value.trim() : '';
      if (n.length < 2) { S.err = errText({ code: 'nombre' }); redraw(); return; }
      if (VB.NameFilter && VB.NameFilter.bad && VB.NameFilter.bad(n)) { S.err = 'Ese nombre no vale. Prueba con otro.'; redraw(); return; }
      S.busy = true; S.err = ''; redraw();
      call('pedir', { nick: n }).then(function (j) { S.busy = false; got(j); redraw(); }, function (e) { S.busy = false; S.err = errText(e); redraw(); });
    }
  }
  function selectKey(root) {
    try { var el = root.querySelector('.bk-key'), r = document.createRange(); r.selectNodeContents(el); var s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) { }
  }

  // Aviso al cargar: si la petición estaba esperando, se pregunta una vez y, si ya está aprobada, se dice.
  function check() {
    var c = load(); if (!c || c.st !== 'wait') return;
    var inMenu = function () { var x = VB.ctx; return !x || !x.state || x.state === 'menu'; };
    if (!inMenu()) { setTimeout(check, 20000); return; }
    call('estado').then(function (j) {
      S.st = c.st; got(j);
      if (j.st === 'ok' && VB.Account.toast) VB.Account.toast('Ya tienes tu Beta Key: la tienes en Cuenta, en «Probar la beta»');
    }, function () { });
  }
  function boot() {
    var st = document.createElement('style');
    st.textContent = 'body #account .ac-sheet p.bk-key{margin:6px 0 10px;font-family:var(--sp-disp,"Big Shoulders Display"),sans-serif!important;font-size:40px!important;line-height:1.05!important;font-weight:400;letter-spacing:.08em;color:var(--sp-gold,#f4c04e);' +
      'user-select:text;-webkit-user-select:text;text-align:center}#account .bk-small{font-size:.9em;opacity:.85}#account #bkForm{margin-top:10px}';
    document.head.appendChild(st);
    if (!onBeta()) setTimeout(check, 8000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  VB.BetaKey = { show: function () { return !onBeta() && !!info(); }, start: start, html: html, act: act, _state: S };
})();
