// Arma www/ para la app: el mismo juego, con todo adentro para jugar sin internet y sin cuentas ni carreras
import { build } from 'esbuild'; import { readFileSync as lee, writeFileSync as pon, mkdirSync, rmSync, copyFileSync } from 'node:fs';
rmSync('www', { recursive: true, force: true }); mkdirSync('www');
let h = lee('../index.html', 'utf8');
const cambia = (a, b) => { if (h.split(a).length !== 2) throw new Error('No encontré una sola vez: ' + a); h = h.replace(a, () => b); };
const F = 'node_modules/@fontsource/', letras = [['Lilita One', 400, 'lilita-one'], ['Nunito', 700, 'nunito'], ['Nunito', 900, 'nunito']].map(([n, w, d]) => { const f = `${d}-latin-${w}-normal.woff2`; copyFileSync(`${F}${d}/files/${f}`, 'www/' + f); return `@font-face{font-family:"${n}";font-weight:${w};src:url(${f}) format("woff2")}`; }).join('');
cambia('https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js', 'three.min.js');
cambia('<link href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@700;900&display=swap" rel="stylesheet">', `<style>${letras}</style>`);
cambia('width=device-width,initial-scale=1"', 'width=device-width,initial-scale=1,viewport-fit=cover"');
cambia('En el computador, flechas ← →. Cambia la cámara con el botón o la tecla C', 'Cambia la vista con el botón de la cámara');
cambia('</head>', `<script>window.DOMI_APP=true</script>
<style>#car1,#car2{display:none}
:root{--ar:max(env(safe-area-inset-top,0px),var(--safe-area-inset-top,0px));--ab:max(env(safe-area-inset-bottom,0px),var(--safe-area-inset-bottom,0px));--iz:env(safe-area-inset-left,0px);--de:env(safe-area-inset-right,0px)}
#hud{padding:calc(10px + var(--ar)) calc(12px + var(--de)) 10px calc(12px + var(--iz))}.screen{padding-top:calc(clamp(16px,4vh,40px) + var(--ar));padding-bottom:calc(clamp(16px,4vh,40px) + var(--ab))}#guia{bottom:calc(10px + var(--ab))}</style>
</head>`);
cambia('</body>', '<script src="app.js"></script>\n</body>');
if (/https?:\/\/(cdn|fonts)\./.test(h)) throw new Error('Quedó algo que se carga de internet');
// Anuncios de verdad solo en la versión de tienda: tocar los propios puede cerrar la cuenta de AdMob
const an = JSON.parse(lee('anuncios.json', 'utf8')), prueba = process.env.TIENDA !== '1';
if (!prueba && !(/^ca-app-pub-\d+~\d+$/.test(an.app) && /^ca-app-pub-\d+\/\d+$/.test(an.premiado))) throw new Error('Los códigos de anuncios.json no tienen la forma esperada');
const appId = prueba ? 'ca-app-pub-3940256099942544~3347511713' : an.app, premiado = prueba ? 'ca-app-pub-3940256099942544/5224354917' : an.premiado;
pon('android/app/src/main/res/values/anuncios.xml', `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="admob_app_id" translatable="false">${appId}</string>\n</resources>\n`);
console.log(prueba ? 'Anuncios: de prueba, no pagan' : 'Anuncios: de tu cuenta');
await build({ define: { __PREMIADO__: JSON.stringify(premiado), __PRUEBA__: String(prueba) }, entryPoints: ['fuente/app.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: 'www/app.js', logLevel: 'warning' });
pon('www/index.html', h); copyFileSync('node_modules/three/build/three.min.js', 'www/three.min.js'); console.log('Listo: www/');
