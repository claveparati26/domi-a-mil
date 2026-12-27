// Dos personas en navegadores distintos: ingreso, progreso, sala por enlace, carrera y borrado de cuenta
import { createRequire } from 'node:module'; import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const tipos = { html: 'text/html; charset=utf-8', js: 'text/javascript' }, srv = http.createServer((q, r) => { const f = 'publico' + (new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html')); if (f.includes('..') || !existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': tipos[f.split('.').pop()] || 'text/plain' }).end(readFileSync(f)); }).listen(8200);
const U = 'http://localhost:8200/', b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), errs = [], dir = process.env.FOTOS || '/tmp';
const persona = async (n, ini) => { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.route(/fonts\.g/, r => r.abort()); if (ini) await c.addInitScript(ini); c.setDefaultTimeout(9000); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU|GL Driver|ERR_FAILED/.test(m.text()) && errs.push(n + ': ' + m.text().slice(0, 300))); return p; };
const entrar = async (p, id) => { await p.evaluate(i => { DomiNube.entrarPrueba(i).catch(e => console.error('ingreso', e.code || e.message)); }, id); await p.waitForFunction(() => document.getElementById('n-boton')?.textContent === 'Mi cuenta' && DomiNube.uid, null, { timeout: 12000 }); };
const id = String(Date.now()); let ok = false;
try {
  const A = await persona('A', () => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('domi-ahorro', '77000'); localStorage.setItem('domi-camara', 'clasica'); } }), B = await persona('B', () => localStorage.setItem('domi-camara', 'clasica'));
  await A.goto(U); await A.screenshot({ path: dir + '/w0.png' }); await A.click('#n-boton'); assert(await A.isDisabled('#n-google')); await A.check('#n-acepto'); assert(!await A.isDisabled('#n-google')); await A.screenshot({ path: dir + '/w1.png' }); await A.click('#n-cerrar');
  await entrar(A, 'a' + id); await A.click('#mod1'); await A.click('#car1'); await A.fill('#nombre', 'Caro'); await A.click('#n-crear'); await A.waitForFunction(() => DomiNube.codigo); const cod = await A.evaluate(() => DomiNube.codigo);
  await B.goto(U + '?sala=' + cod); await B.waitForSelector('#n-cuenta:not([hidden])'); await entrar(B, 'b' + id); await B.click('#n-cerrar', { timeout: 1500 }).catch(() => {}); await B.waitForFunction(c => DomiNube.codigo === c, cod); await B.fill('#nombre', 'Beto');
  await A.waitForFunction(() => document.querySelectorAll('#gente li').length === 2, null, { timeout: 8000 }); await A.screenshot({ path: dir + '/w2.png' }); console.log('sala por enlace: bien');
  await A.click('#listo'); await B.click('#listo'); await A.waitForFunction(() => !document.getElementById('largada').disabled, null, { timeout: 8000 }); await A.click('#largada'); await B.waitForFunction(() => domi.carrera, null, { timeout: 8000 });
  await A.waitForFunction(() => domi.g.dur > .8 && Object.values(domi.carrera.info).some(q => q.d > 0), null, { timeout: 15000 }); await A.screenshot({ path: dir + '/w3.png' });
  await A.evaluate(() => { domi.g.t = .01; }); await B.evaluate(() => { domi.g.dur += 5; domi.g.t = .01; });
  for (const p of [A, B]) await p.waitForFunction(() => /Premio/.test(document.getElementById('podioT').textContent), null, { timeout: 15000 });
  assert.match(await B.textContent('#podioT'), /Ganaste/); assert.match(await A.textContent('#podioT'), /2\.º/); console.log('carrera: bien');
  // el progreso aparece en otro aparato
  const plata = await A.evaluate(async () => { await DomiNube.subir(); return localStorage.getItem('domi-ahorro'); }); assert(+plata >= 89000, plata);
  const A2 = await persona('A2'); await A2.goto(U); await A2.evaluate(i => { DomiNube.entrarPrueba(i); }, 'a' + id); await A2.waitForFunction(v => localStorage.getItem('domi-ahorro') === v && DomiNube.uid && document.getElementById('n-boton').textContent === 'Mi cuenta', plata, { timeout: 15000 }); await A2.click('#gar1'); assert.match(await A2.textContent('#ahorro'), /89|9\d/); await A2.click('#volver'); console.log('progreso en otro aparato: bien');
  // si alguien cierra la página, sale de la sala
  await B.context().close(); await A.click('#car2'); await A.waitForFunction(() => document.querySelectorAll('#gente li').length === 1, null, { timeout: 8000 }); console.log('salida al cerrar: bien');
  await A2.click('#n-boton'); await A2.click('#n-borrar'); await A2.screenshot({ path: dir + '/w4.png' }); await A2.click('#n-siborra'); await A2.waitForFunction(() => document.getElementById('n-boton')?.textContent === 'Entrar con Google' && !localStorage.getItem('domi-ahorro'), null, { timeout: 12000 }); console.log('borrar cuenta: bien');
  ok = true;
} catch (e) { console.log('FALLO', e.message.slice(0, 600)); }
console.log('errores:', errs); await b.close(); srv.close(); process.exit(ok ? 0 : 1);
