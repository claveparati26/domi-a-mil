// Arma la carpeta publico/ a partir del juego (../index.html) y de fuente/
import { build } from 'esbuild'; import { readFileSync as lee, writeFileSync as pon, mkdirSync, copyFileSync } from 'node:fs';
const prueba = process.argv.includes('--prueba'), c = JSON.parse(lee('config.json', 'utf8')); mkdirSync('publico', { recursive: true });
const conf = prueba ? { prueba: true, firebase: { apiKey: 'prueba', projectId: 'demo-domi', databaseURL: 'https://demo-domi-default-rtdb.firebaseio.com' } } : { firebase: c.firebase };
if (!prueba) {
  if (c.firebase && !c.firebase.databaseURL) throw new Error('A firebase le falta databaseURL: crea la Realtime Database y copia otra vez la configuración.');
  if (c.firebase && !(c.responsable && c.correo)) throw new Error('Falta responsable y correo en config.json: salen en la política de privacidad.');
  if (!c.firebase) console.warn('Aviso: sin configuración de Firebase. El juego abre, pero sin cuentas ni carreras.');
}
await build({ entryPoints: ['fuente/nube.js'], bundle: true, minify: !prueba, format: 'iife', target: 'es2022', outfile: 'publico/nube.js', logLevel: 'warning' });
let h = lee('../index.html', 'utf8');
const cambia = (a, b) => { if (h.split(a).length !== 2) throw new Error('No encontré una sola vez: ' + a); h = h.replace(a, () => b); };
cambia('https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js', 'three.min.js');
// Vista previa al compartir el enlace por WhatsApp
const sitio = 'https://claveparati26.github.io/domi-a-mil/'; copyFileSync('../app/tienda/portada-1024x500.png', 'publico/portada.png');
cambia('<title>Domi a mil</title>', `<title>Domi a mil</title>\n<meta name="description" content="Entrega pedidos en moto por Cali. Juego gratis.">\n<meta property="og:title" content="Domi a mil"><meta property="og:description" content="Entrega pedidos en moto, esquiva huecos y no dejes enfriar. Juega gratis."><meta property="og:image" content="${sitio}portada.png"><meta property="og:url" content="${sitio}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">`);
cambia('</head>', `<script>window.DOMI_CONFIG=${JSON.stringify(conf).replace(/</g, '\\u003c')}</script>\n<script src="nube.js"></script>\n</head>`);
pon('publico/index.html', h); copyFileSync('node_modules/three/build/three.min.js', 'publico/three.min.js');
const esc = s => String(s || '(por definir)').replace(/[&<>"]/g, q => `&#${q.charCodeAt(0)};`);
for (const f of ['privacidad.html', 'privacidad-app.html']) pon('publico/' + f, lee('fuente/' + f, 'utf8').replace('{{responsable}}', () => esc(c.responsable)).replace('{{correo}}', () => esc(c.correo)));
console.log('Listo: publico/' + (prueba ? ' (modo prueba)' : ''));
