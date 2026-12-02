/* TAKE THE COURT — js/insta.js (owner: ui_main)
 * «Recuerda seguirnos en Instagram» (Ferran, 1-dic-2026): UNA vez por aparato, la próxima vez que se entra en el juego, una hoja SPLAT
 * (VB.Splat.sheet) con @take_thecourt y «Abrir Instagram». Abre la app si está:
 *  - Android (también la app de Play, que es una TWA): intent:// con package com.instagram.android y, si no está, la web
 *    (S.browser_fallback_url).
 *  - iPhone / iPad y PC: https://www.instagram.com/take_thecourt/ en otra pestaña (en iOS el enlace universal abre la app si está).
 * Cuándo sale: con la portada libre (VB.UI.menuIdle), sin otra hoja, Cuenta, Carrera ni aviso de instalar abiertos, y después de lo que
 * sale solo al entrar (La jugada del día, Novedades: abiertas, menuIdle ya es falso): espera 1,5 s seguidos de portada libre y al menos 4 s desde la carga. No sale a
 * quien entra por primera vez (portada «Primera vez»: le saldrá la siguiente), ni con ?debug, ?autopilot, ?nonews o ?jugar, ni en un
 * partido. 'make-the-cut.ig' = 1 (del aparato, no va a la cuenta) en cuanto se enseña: no vuelve a salir.
 */
(function () {
  'use strict';
  var VB = window.VB = window.VB || {};
  var KEY = 'make-the-cut.ig', USER = 'take_thecourt';
  var WEB = 'https://www.instagram.com/' + USER + '/';
  var INTENT = 'intent://www.instagram.com/_u/' + USER + '/#Intent;package=com.instagram.android;scheme=https;S.browser_fallback_url=' + encodeURIComponent(WEB) + ';end';
  var api = null;

  function seen() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return true; } }   // (sin almacén: no molestar)
  function mark() { try { localStorage.setItem(KEY, '1'); } catch (e) { } }
  function q(k) { try { return new URLSearchParams(location.search).has(k); } catch (e) { return false; } }
  function safe(f) { try { return !!f(); } catch (e) { return false; } }
  function android() { return /Android/i.test(navigator.userAgent || ''); }

  /** Abre el perfil: la app si se puede, si no la web. */
  function go() {
    if (android()) { try { location.href = INTENT; return; } catch (e) { } }
    var w = null; try { w = window.open(WEB, '_blank', 'noopener'); } catch (e) { }
    if (!w) { try { location.href = WEB; } catch (e) { } }
  }

  function html() {
    return '<p class="ig-p">Recuerda seguirnos en Instagram:</p>' +
      '<p class="ig-u" aria-label="arroba take_thecourt">@' + USER + '</p>' +
      '<p class="ig-s">Allí salen las novedades, los vídeos y lo que viene.</p>';
  }
  /** Abre la hoja (force: sin mirar si ya salió; pruebas y capturas). → true si se ha abierto. */
  function show(force) {
    if (!VB.Splat || !VB.Splat.sheet) return false;
    if (!force && seen()) return false;
    mark();
    api = VB.Splat.sheet({ title: 'Síguenos', html: html(), cls: 'ig-sh',
      actions: [{ label: 'Ahora no', cls: 'sp-cream', id: 'btnIgNo' },
        { label: 'Abrir Instagram', cls: 'sp-kit', primary: true, id: 'btnIgGo', fn: function () { go(); } }],
      onClose: function () { api = null; } });
    return !!api;
  }

  function wanted() {
    if (seen() || q('debug') || q('autopilot') || q('nonews') || q('jugar')) return false;
    return true;
  }
  function free() {
    var x = VB.ctx;
    if (!x || x.state !== 'menu' || document.hidden) return false;
    if (!(VB.UI && VB.UI.menuIdle && safe(VB.UI.menuIdle))) return false;
    var U = VB.UI;   // primero Novedades y La jugada del día (las dos esperan su turno con la portada libre)
    if (U._about && safe(function () { return U._about().auto === 'waiting'; })) return false;
    if (U.popWaiting && safe(U.popWaiting)) return false;
    if (U.semPopOpen && safe(U.semPopOpen)) return false;
    if (VB.Splat && VB.Splat.sheetOpen && safe(VB.Splat.sheetOpen)) return false;
    if (VB.Install && VB.Install.isOpen && safe(VB.Install.isOpen)) return false;
    if (VB.Account && VB.Account.isOpen && safe(VB.Account.isOpen)) return false;
    if (VB.CareerUI && VB.CareerUI.isOpen && safe(VB.CareerUI.isOpen)) return false;
    var m = document.getElementById('menu');
    if (m && m.classList.contains('first-run')) return false;   // la primera vez manda «¡Jugar ya!» / «Tutorial»
    return true;
  }
  function boot() {
    var st = document.createElement('style');
    st.textContent = '#spSheets .ig-sh .ig-p{margin:0 0 4px}' +
      '#spSheets .ig-sh .ig-u{margin:2px 0 10px;font-family:var(--sp-disp,"Big Shoulders Display"),sans-serif;font-size:34px;line-height:1.1;letter-spacing:.02em;color:var(--sp-gold,#f4c04e);overflow-wrap:anywhere}' +
      '#spSheets .ig-sh .ig-s{margin:0;opacity:.85}';
    document.head.appendChild(st);
    if (!wanted()) return;
    var idle = 0, iv = setInterval(function () {
      if (seen()) { clearInterval(iv); return; }
      idle = free() ? idle + 250 : 0;
      if (idle >= 1500 && performance.now() >= 4000) { clearInterval(iv); show(false); }
    }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  VB.Insta = { show: show, go: go, URL: WEB, INTENT: INTENT, KEY: KEY, isOpen: function () { return !!(api && api.open); } };
})();
