#!/usr/bin/env node
/* TAKE THE COURT — tools/build-artifact.js
 * Monta el juego como páginas estáticas para publicarlo como artifact de claude.ai (sin servidor), para enseñar prototipos en el móvil:
 *   <salida>/juego.html  el juego (build de tools/build-pages.js) sin service worker, sin ?v= y sin etiquetas de takethecourt.com
 *   <salida>/index.html  la portada pages/<pagina>.html (HTML completo con doctype); sin página, index.html = el juego
 *   <salida>/js, vendor, manifest, iconos (y pages/<pagina>-img/ si existe)
 * Comprueba: ≤ 250 archivos, ≤ 60 MB, ninguna ruta absoluta ni dirección externa en los HTML/CSS y que existe todo lo que piden.
 * (Sacado de tools/build-demo.js de la rama historia-demo.)
 * Uso: node tools/build-artifact.js [salida=_artifact] [pagina]
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const OUT = path.resolve(ROOT, process.argv[2] || '_artifact'), PAGE = process.argv[3] || '';
const MAX_FILES = 250, MAX_MB = 60;
function fail(m) { console.error('build-artifact: ' + m); process.exit(1); }

// 1) build normal del juego en una carpeta temporal
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ttc-artifact-'));
try {
  cp.execFileSync(process.execPath, [path.join(ROOT, 'tools', 'build-pages.js'), TMP], { cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit'], env: Object.assign({}, process.env, { PAGES_CNAME: '' }) });
} catch (e) { fail('build-pages.js ha fallado'); }

// 2) copia selectiva
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const copyDir = (a, b, filter) => fs.cpSync(a, b, { recursive: true, filter: filter || (() => true) });
copyDir(path.join(TMP, 'js'), path.join(OUT, 'js'));
copyDir(path.join(TMP, 'vendor'), path.join(OUT, 'vendor'));
for (const f of ['manifest.webmanifest', 'version.json', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'])
  if (fs.existsSync(path.join(TMP, f))) fs.copyFileSync(path.join(TMP, f), path.join(OUT, f));
const IMG = PAGE && path.join(ROOT, 'pages', PAGE + '-img');
if (IMG && fs.existsSync(IMG)) copyDir(IMG, path.join(OUT, PAGE + '-img'), f => fs.statSync(f).isDirectory() || /\.(jpe?g|png|webp|svg)$/i.test(f));

// 3) juego.html a partir del index del build
let game = fs.readFileSync(path.join(TMP, 'index.html'), 'utf8');
game = game
  .replace(/[ \t]*<script\b[^>]*src="js\/sw-reg\.js[^"]*"[^>]*><\/script>[ \t]*\r?\n?/g, '')          // sin service worker
  .replace(/((?:src|href)="(?:js|vendor)\/[^"?#]+)\?v=[0-9a-f]+"/g, '$1"')                         // sin ?v=
  .replace(/[ \t]*<link rel="canonical"[^>]*>\r?\n?/g, '')
  .replace(/<meta (?:property|name)="(?:og|twitter):[^"]*" content="[^"]*">/g, '')
  .replace(/\n{3,}/g, '\n\n');
if (/sw-reg\.js/.test(game)) fail('juego.html sigue cargando js/sw-reg.js');
fs.writeFileSync(path.join(OUT, 'juego.html'), game);

// 4) la página de la demo como index.html
if (PAGE) {
  const page = fs.readFileSync(path.join(ROOT, 'pages', PAGE + '.html'), 'utf8');
  if (!/^<!doctype html>/i.test(page.trimStart())) fail('pages/' + PAGE + '.html tiene que empezar por <!doctype html>');
  fs.writeFileSync(path.join(OUT, 'index.html'), page);
} else fs.copyFileSync(path.join(OUT, 'juego.html'), path.join(OUT, 'index.html'));
fs.rmSync(TMP, { recursive: true, force: true });

// 5) comprobaciones
const files = [];
(function walk(d) { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) walk(p); else files.push(p); } })(OUT);
const bytes = files.reduce((s, f) => s + fs.statSync(f).size, 0);
if (files.length > MAX_FILES) fail(files.length + ' archivos (máximo ' + MAX_FILES + ')');
if (bytes > MAX_MB * 1048576) fail((bytes / 1048576).toFixed(1) + ' MB (máximo ' + MAX_MB + ')');
const rel = f => path.relative(OUT, f).split(path.sep).join('/');
const problems = [];
for (const f of files.filter(f => /\.(html|css)$/i.test(f))) {
  const src = fs.readFileSync(f, 'utf8'), dir = path.dirname(f);
  const refs = [];
  for (const m of src.matchAll(/\b(?:src|href)\s*=\s*"([^"]*)"/g)) refs.push(m[1]);
  for (const m of src.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) refs.push(m[1]);
  for (let r of refs) {
    r = r.replace(/&amp;/g, '&');
    if (/^(data:|#|about:blank$|javascript:)/i.test(r) || r === '') continue;
    if (/^[a-z]+:/i.test(r) || r.startsWith('//')) { problems.push(rel(f) + ': dirección externa ' + r); continue; }
    if (r.startsWith('/')) { problems.push(rel(f) + ': ruta absoluta ' + r); continue; }
    if (/['"+,\s]/.test(r) || /\$\{/.test(r)) continue;                                              // trozos de JS dentro de cadenas
    const p = path.join(dir, r.split(/[?#]/)[0]);
    if (!fs.existsSync(p)) problems.push(rel(f) + ': falta ' + r);
  }
}
// en los HTML de la demo no puede haber ninguna dirección http(s) cargable (el SDK de cuentas de js/account.js solo se pide al pulsar)
for (const f of ['index.html', 'juego.html']) {
  const s = fs.readFileSync(path.join(OUT, f), 'utf8');
  const ext = s.match(/<(?:script|link|img|iframe)\b[^>]*(?:src|href)="https?:[^"]*"/gi);
  if (ext) problems.push(f + ': carga de fuera: ' + ext.join(', '));
}
if (problems.length) fail('\n  ' + problems.join('\n  '));
console.log('Listo en ' + OUT + ': ' + files.length + ' archivos, ' + (bytes / 1048576).toFixed(2) + ' MB (index.html = página, juego.html = juego)');
