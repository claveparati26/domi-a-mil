import assert from 'node:assert/strict'; import { execSync } from 'node:child_process';
const espera = ms => new Promise(s => setTimeout(s, ms)), foto = n => execSync(`adb exec-out screencap -p > ${n}.png`, { shell: '/bin/bash' });
const pag = (await (await fetch('http://localhost:9222/json')).json()).find(p => p.type === 'page'), ws = new WebSocket(pag.webSocketDebuggerUrl); await new Promise(s => ws.onopen = s);
let id = 0; const pend = {}, fallas = []; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) pend[m.id]?.(m.result); if (m.method === 'Runtime.consoleAPICalled') console.log('consola:', m.params.type, JSON.stringify(m.params.args.map(a => a.value ?? a.description ?? a.preview)).slice(0, 300)); if (m.method === 'Runtime.exceptionThrown') fallas.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const manda = (method, params = {}) => new Promise(s => { pend[++id] = s; ws.send(JSON.stringify({ id, method, params })); }), js = async x => (await manda('Runtime.evaluate', { expression: x, returnByValue: true })).result.value;
const hasta = async (x, seg) => { for (let i = 0; i < seg * 2; i++) { if (await js(x)) return; await espera(500); } throw new Error('No se cumplió: ' + x); };
await manda('Runtime.enable'); await hasta('!!window.domi', 20); foto('cel-1-inicio');
console.log('3D:', await js('!!domi.T3'), '| pantalla:', await js('innerWidth+"x"+innerHeight'), '| letras:', await js('document.fonts.check("20px \\"Lilita One\\"")'), '| webview:', (await js('navigator.userAgent')).match(/Chrome\/\d+/)[0]);
assert(await js('!!domi.T3'), 'abre en 3D');
assert.equal(await js('getComputedStyle(document.getElementById("car1")).display'), 'none');
// La primera vez Android tapa la app con su cartel de pantalla completa: se cierra tocando su botón, como lo haría una persona
const frente = () => execSync('adb shell dumpsys window | grep mCurrentFocus').toString().trim(), atras = () => execSync('adb shell input keyevent 4');
for (let i = 0; i < 6 && /ImmersiveModeConfirmation/.test(frente()); i++) {
  let x = ''; try { x = execSync('adb exec-out uiautomator dump /dev/tty').toString(); } catch {}
  const m = x.match(/resource-id="(?:android|com\.android\.systemui):id\/ok"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  console.log('cartel de Android:', m ? 'toco ' + m[0].slice(-24) : 'sin botón ' + x.slice(0, 600)); if (m) execSync(`adb shell input tap ${(+m[1] + +m[3]) / 2 | 0} ${(+m[2] + +m[4]) / 2 | 0}`); await espera(2000);
}
console.log('margen de arriba:', await js('getComputedStyle(document.documentElement).getPropertyValue("--safe-area-inset-top")+" / hud "+getComputedStyle(document.getElementById("hud")).paddingTop')); foto('cel-1-inicio');
await js('document.getElementById("play").click()'); await hasta('domi.g && domi.g.dur > 1', 60); foto('cel-2-jugando');
console.log('jugando, al frente:', frente());
assert.match(frente(), /co\.domiamil\.juego/, 'la app está al frente'); assert.equal(await js('domi.mode'), 'play');
atras(); await hasta('domi.mode === "pause"', 15); await espera(500); foto('cel-3-pausa');
atras(); await hasta('domi.mode === "play"', 15);
assert.equal(await js('DomiAnuncios.listo'), false, 'sin internet no ofrece anuncios'); assert.deepEqual(fallas, []); console.log('celular: bien');
// Con internet: pide un anuncio de prueba de Google. Depende de su servidor, así que solo informa
execSync('adb shell input keyevent 4'); execSync('adb shell cmd connectivity airplane-mode disable');
try { await hasta('DomiAnuncios.listo', 75); console.log('anuncio de prueba: cargado'); js('window.R="esperando";DomiAnuncios.ver().then(r=>window.R=r)'); await espera(9000); foto('cel-4-anuncio'); console.log('al frente:', frente()); } catch (e) { console.log('anuncio de prueba: no cargó', await js('navigator.onLine'), e.message); }
console.log('fallas con internet:', JSON.stringify(fallas)); process.exit(0);
