#!/usr/bin/env node
// Builds src/ into one self-contained dist/index.html, plus the PWA files from public/.
// No dependencies. Usage: node build.mjs
//
// Order inside the game script (one shared scope, so later files can use earlier globals):
//   1. src/runtime/* and src/world/*  in the order listed in src/runtime/ORDER.json (entries with a '/' are paths under src/)
//   2. src/platform/*.js  sorted by file name                          (device mode, touch controls)
import {readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const src = p => readFileSync(join(root, 'src', p), 'utf8');
const list = (dir, ext) => readdirSync(join(root, 'src', dir)).filter(f => f.endsWith(ext)).sort();

const runtime = JSON.parse(src('runtime/ORDER.json')).map(f => src(f.includes('/') ? f : 'runtime/' + f)).join('')
  + list('platform', '.js').map(f => `\n// ===== platform/${f} =====\n` + src('platform/' + f)).join('');
const platformCss = list('platform', '.css').map(f => src('platform/' + f)).join('\n');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

const html = src('shell.html')
  .replace(/\{\{inc ([^}]+)\}\}/g, (_, p) => src(p.trim()))
  .replace('{{runtime}}', () => runtime)
  .replace('<head>', () => '<head><link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#16211d">' +
    '<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><link rel="icon" href="icons/icon-192.png">')
  .replace('</head>', () => `<style>${platformCss}</style></head>`)
  .replace('</body>', () => `<script>window.RAJGATHA_VERSION=${JSON.stringify(pkg.version)};` +
    `if('serviceWorker'in navigator&&location.protocol.startsWith('http')&&!window.Capacitor)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))</script></body>`);

const out = join(root, process.env.RG_OUT || 'dist'); // RG_OUT lets parallel workers build to their own folder
mkdirSync(out, {recursive: true});
writeFileSync(join(out, 'index.html'), html);
if (existsSync(join(root, 'public'))) cpSync(join(root, 'public'), out, {recursive: true});
writeFileSync(join(out, 'sw.js'), src('../public/sw.js').replace('__VERSION__', pkg.version));
console.log(`dist/index.html  ${(html.length / 1024).toFixed(0)} KB  (v${pkg.version})`);
