// Versión web de Domi a mil: ingreso con Google, progreso en la cuenta y salas por código.
// El juego la usa a través de window.DomiNube; sin configuración de Firebase se juega igual, sin cuenta.
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential, reauthenticateWithPopup, deleteUser, signOut } from 'firebase/auth';
import { getDatabase, connectDatabaseEmulator, ref, get, set, remove, onValue, onDisconnect, serverTimestamp, goOffline, goOnline } from 'firebase/database';
import { leer, escribir, abrir, igual, resolver } from './progreso.js';

const CONF = window.DOMI_CONFIG || {}, POLITICA = 1, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const $ = i => document.getElementById(i), ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: k => { try { localStorage.removeItem(k); } catch {} } };
const limpio = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5), valido = c => /^[A-HJ-NP-Z2-9]{5}$/.test(c);
let auth = null, db = null, yo = null, listo = false, codigo = '', pedida = limpio(new URLSearchParams(location.search).get('sala'));

if (CONF.firebase) {
  const app = initializeApp(CONF.firebase); auth = getAuth(app); auth.languageCode = 'es'; db = getDatabase(app);
  if (CONF.prueba) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectDatabaseEmulator(db, '127.0.0.1', 9000); }
  goOffline(db);
}

/* La conexión solo queda abierta mientras se necesita: el plan gratis limita cuántas puede haber a la vez */
let usos = 0, apaga = 0;
const prende = () => { clearTimeout(apaga); if (!usos++) goOnline(db); };
const suelta = () => { if (!--usos) apaga = setTimeout(() => usos || goOffline(db), 3000); };
const con = async f => { prende(); try { return await Promise.race([f(), new Promise((_, no) => setTimeout(() => no(new Error('sin-conexion')), 12000))]); } finally { suelta(); } };

/* ---------- progreso ---------- */
let reloj = 0;
const ruta = (u, p) => ref(db, `usuarios/${u}/${p}`);
function cambio() { ls.set('domi-guardado', String(Date.now())); if (!listo) return; clearTimeout(reloj); reloj = setTimeout(subir, 2500); }
async function subir() {
  clearTimeout(reloj); reloj = 0; if (!yo || !listo) return true;
  const u = yo.uid;
  try { await con(() => set(ruta(u, 'progreso'), { t: +ls.get('domi-guardado') || Date.now(), d: JSON.stringify(leer(localStorage)) })); estado('Progreso guardado en tu cuenta'); return true; }
  catch { estado('Sin conexión: se guardará cuando vuelva'); return false; }
}
addEventListener('online', () => subir()); document.addEventListener('visibilitychange', () => { if (document.hidden && reloj) subir(); });

async function entro(u) {
  const foto = await con(() => get(ref(db, `usuarios/${u.uid}`))), v = foto.val() || {};
  if (!v.acepta) { if (ls.get('domi-acepta') !== String(POLITICA)) { await signOut(auth); return; } await con(() => set(ruta(u.uid, 'acepta'), { v: POLITICA, t: serverTimestamp() })); }
  const local = leer(localStorage), queda = resolver({ uid: u.uid, dueno: ls.get('domi-dueno') || '', local, tLocal: +ls.get('domi-guardado') || 0, nube: v.progreso ? abrir(v.progreso.d) : null, tNube: v.progreso?.t || 0 });
  ls.set('domi-dueno', u.uid); yo = u; listo = true;
  if (!igual(local, queda)) { escribir(localStorage, queda); ls.set('domi-guardado', String(Date.now())); await subir(); location.reload(); return; }   // el juego lee el guardado al abrir
  subir(); pinta(); if (pedida) entrarSala(pedida, true);
}
async function salir() {
  if (!await subir()) { estado('No pude guardar tu progreso. Revisa la conexión antes de salir.'); return; }
  await dejarSala(); listo = false; escribir(localStorage, {}); for (const k of ['domi-dueno', 'domi-guardado', 'domi-acepta']) ls.del(k); await signOut(auth); location.reload();
}
async function borrar() {
  try {
    if (!CONF.prueba) await reauthenticateWithPopup(yo, new GoogleAuthProvider());
    listo = false; clearTimeout(reloj); await dejarSala(); await con(() => remove(ref(db, `usuarios/${yo.uid}`))); await deleteUser(yo);
    escribir(localStorage, {}); for (const k of ['domi-dueno', 'domi-guardado', 'domi-acepta']) ls.del(k); location.reload();
  } catch (e) { listo = !!yo; $('n-error').textContent = 'No se pudo borrar la cuenta. Inténtalo otra vez.'; console.warn(e.code || e); }
}
async function google() {
  $('n-error').textContent = ''; ls.set('domi-acepta', String(POLITICA));
  try { await signInWithPopup(auth, new GoogleAuthProvider()); $('n-cuenta').hidden = true; }
  catch (e) { const t = { 'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permítela y vuelve a tocar.', 'auth/network-request-failed': 'No hay conexión.', 'auth/unauthorized-domain': 'Esta dirección no está autorizada en Firebase.' }[e.code]; if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) $('n-error').textContent = t || 'No se pudo entrar con Google. Inténtalo otra vez.'; }
}

/* ---------- salas: misma forma que la sala en vivo que ya entiende el juego ---------- */
let mio = {}, gente = {}, foto = [], oyentes = [], cortar = [], envio = 0, ultimo = 0, turno = 0;
const par = (id, p, antes) => antes && JSON.stringify(antes.presence) === JSON.stringify(p) ? antes : { peer: id, by: null, isMe: id === yo?.uid, sameTab: id === yo?.uid, kind: 'viewer', guest: false, presence: p, updatedAt: Date.now() };
function avisa() { foto = Object.values(gente); for (const f of oyentes) f({ peers: foto }); }
function manda() {
  envio = 0; if (!codigo || !yo) return; ultimo = Date.now();
  set(ref(db, `salas/${codigo}/${yo.uid}`), { ...mio, x: serverTimestamp() }).catch(e => console.warn('sala', e.code || e));
}
const sala = {
  async presence(q) { mio = { ...mio }; for (const k in q) q[k] === null || q[k] === undefined ? delete mio[k] : mio[k] = q[k]; if (yo) gente[yo.uid] = par(yo.uid, mio, gente[yo.uid]); avisa(); if (codigo && !envio) envio = setTimeout(manda, Math.max(0, 180 - (Date.now() - ultimo))); },
  peers: () => foto,
  onPeers(f) { oyentes.push(f); setTimeout(() => f({ peers: foto })); return () => { oyentes = oyentes.filter(o => o !== f); }; }
};
async function entrarSala(c, abrirla) {
  c = limpio(c); if (!valido(c)) { $('n-salaT').textContent = 'Ese código no es válido. Son 5 letras o números.'; return; }
  if (!yo) { pedida = c; pinta(); abreCuenta(); return; }
  if (codigo === c) return; await dejarSala(); const n = ++turno; pedida = ''; codigo = c; prende(); gente = { [yo.uid]: par(yo.uid, mio) };
  const r = ref(db, `salas/${c}/${yo.uid}`);
  cortar = [
    onValue(ref(db, '.info/connected'), s => { if (s.val() === true && n === turno) onDisconnect(r).remove().then(() => { if (n === turno) manda(); }).catch(() => {}); }),
    onValue(ref(db, `salas/${c}`), s => {
      const v = s.val() || {}, g = { [yo.uid]: gente[yo.uid] || par(yo.uid, mio) };
      for (const id in v) if (id !== yo.uid) { const { x, ...p } = v[id]; g[id] = par(id, p, gente[id]); } gente = g; avisa();
    }, () => { $('n-salaT').textContent = 'No se pudo entrar a la sala.'; dejarSala(); })
  ];
  history.replaceState(null, '', '?sala=' + c); pinta(); if (abrirla && $('carreras').hidden) $('car1').click(); else avisa();
}
async function dejarSala() {
  if (!codigo) return; const c = codigo; codigo = ''; turno++; clearTimeout(envio); envio = 0; cortar.forEach(f => f()); cortar = [];
  gente = yo ? { [yo.uid]: par(yo.uid, mio) } : {}; avisa(); history.replaceState(null, '', location.pathname); pinta();
  const r = ref(db, `salas/${c}/${yo.uid}`); try { await Promise.race([Promise.all([onDisconnect(r).cancel(), remove(r)]), new Promise(s => setTimeout(s, 2000))]); } catch {} suelta();
}
const nueva = () => { const a = crypto.getRandomValues(new Uint8Array(5)); return [...a].map(b => ABC[b % 32]).join(''); };   // 32 símbolos: sin I, O, 0 ni 1

/* ---------- pantallas ---------- */
const enlace = () => `${location.origin}${location.pathname}?sala=${codigo}`;
const estado = t => { const e = $('n-estado'); if (e) e.textContent = t; };
const ajeno = /FBAN|FBAV|Instagram|Line\/|; wv\)/.test(navigator.userAgent);      // Google no deja entrar desde estos navegadores internos
function abreCuenta() { pinta(); $('n-error').textContent = ''; $('n-cuenta').hidden = false; }
function pinta() {
  if (!$('n-boton')) return;
  $('n-boton').textContent = yo ? 'Mi cuenta' : 'Entrar con Google';
  $('n-sin').hidden = !!yo; $('n-con').hidden = !yo; $('n-correo').textContent = yo?.email || ''; $('n-confirma').hidden = true; $('n-borrar').hidden = false;
  document.body.classList.toggle('n-sinsala', !codigo);
  $('n-fuera').hidden = !!codigo; $('n-dentro').hidden = !codigo; $('n-codigo').textContent = codigo;
  $('n-salaT').textContent = !auth ? 'Las carreras aún no están conectadas en esta versión.' : yo ? 'Crea una sala y comparte el enlace, o escribe el código que te pasaron.' : 'Entra con Google para correr contra otras personas.';
  $('n-salaG').hidden = !!yo || !auth; $('n-salaF').hidden = !yo;
  $('n-wa').href = 'https://wa.me/?text=' + encodeURIComponent(`¡Te reto en Domi a mil! Entra a mi sala ${codigo}: ${enlace()}`);
}
function monta() {
  document.head.insertAdjacentHTML('beforeend', `<style>
#n-cuenta{background:#2b1640d9;justify-content:safe center;overflow-y:auto}#n-cuenta label{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.35}#n-cuenta input{width:24px;height:24px;flex:none;accent-color:var(--teal)}
#n-cuenta a,.foot a{color:inherit}#n-error{color:#c0182b}#n-sin,#n-con,#n-fuera,#n-dentro{display:grid;gap:14px;justify-items:center;width:100%}
.n-peligro{background:#c0182b}#n-codigo{font-size:44px;line-height:1;letter-spacing:.12em;padding-left:.12em}
#n-entra{width:9em;font:inherit;font-size:22px;text-align:center;text-transform:uppercase;color:var(--ink);background:#fff;border:3px solid var(--teal);border-radius:12px;padding:7px;user-select:text;-webkit-user-select:text}
a.alt{font-family:"Lilita One",Impact,sans-serif;text-decoration:none;display:inline-block}.n-sinsala #carreras :is(#salaT,#gente,.btns:has(#listo)){display:none}</style>`);
  document.querySelector('.foot .btns').insertAdjacentHTML('beforeend', `<button class="alt" id="n-boton"></button>`);
  document.querySelector('.foot').insertAdjacentHTML('beforeend', `<p><a href="privacidad.html">Privacidad</a></p>`);
  document.querySelector('#carreras .card label').insertAdjacentHTML('afterend', `<div id="n-fuera"><p id="n-salaT" role="status"></p><button class="go" id="n-salaG">Entrar con Google</button>
    <div id="n-salaF" class="btns"><button class="go" id="n-crear">Crear sala</button><input id="n-entra" maxlength="5" autocomplete="off" autocapitalize="characters" aria-label="Código de la sala" placeholder="Código"><button class="alt" id="n-unir">Unirme</button></div></div>
    <div id="n-dentro"><p>Código de la sala</p><div id="n-codigo" class="num"></div><div class="btns"><a class="alt" id="n-wa" target="_blank" rel="noopener">Invitar por WhatsApp</a><button class="alt" id="n-copiar">Copiar enlace</button><button class="alt" id="n-dejar">Salir de la sala</button></div></div>`);
  document.body.insertAdjacentHTML('beforeend', `<section class="screen" id="n-cuenta" hidden><div class="card" role="dialog" aria-modal="true" aria-label="Tu cuenta"><h2>Tu cuenta</h2>
    <div id="n-sin"><p>Guarda tu progreso y corre contra tus amigos. Los demás solo ven tu apodo.</p>
      <label><input type="checkbox" id="n-acepto"><span>Autorizo el tratamiento de mis datos según la <a href="privacidad.html" target="_blank">política de privacidad</a>. Soy mayor de edad o tengo permiso de mi acudiente.</span></label>
      <button class="go" id="n-google" disabled>Entrar con Google</button></div>
    <div id="n-con"><p id="n-correo"></p><p id="n-estado" role="status">Progreso guardado en tu cuenta</p><button class="alt" id="n-salir">Cerrar sesión</button><button class="alt n-peligro" id="n-borrar">Borrar mi cuenta</button>
      <div id="n-confirma" hidden><p>Se borran para siempre tu cuenta, tu plata, tus motos y tus logros.</p><button class="alt n-peligro" id="n-siborra">Sí, borrar todo</button></div></div>
    <p id="n-error" role="alert"></p><button class="alt" id="n-cerrar">Volver</button></div></section>`);
  $('n-cuenta').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') $('n-cuenta').hidden = true; });
  $('n-boton').onclick = $('n-salaG').onclick = abreCuenta; $('n-cerrar').onclick = () => { $('n-cuenta').hidden = true; };
  $('n-acepto').onchange = e => { $('n-google').disabled = !e.target.checked || !auth || ajeno; };
  $('n-google').onclick = google; $('n-salir').onclick = salir; $('n-borrar').onclick = () => { $('n-confirma').hidden = false; $('n-borrar').hidden = true; }; $('n-siborra').onclick = borrar;
  $('n-crear').onclick = () => entrarSala(nueva()); $('n-unir').onclick = () => entrarSala($('n-entra').value); $('n-entra').onkeydown = e => { if (e.key === 'Enter') entrarSala(e.target.value); }; $('n-dejar').onclick = dejarSala;
  $('n-copiar').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(enlace()); b.textContent = '¡Copiado!'; } catch { b.textContent = 'No se pudo copiar'; } setTimeout(() => { b.textContent = 'Copiar enlace'; }, 1600); };
  pinta();
  if (!auth) $('n-error').textContent = 'El ingreso con Google aún no está conectado en esta versión.';
  else if (ajeno) $('n-error').textContent = 'Google no permite entrar desde este navegador. Abre el enlace en Chrome o Safari.';
  if (auth) onAuthStateChanged(auth, u => { if (u) { if (!listo) entro(u).catch(e => { console.warn('cuenta', e.code || e.message); yo = null; $('n-error').textContent = 'No se pudo cargar tu cuenta. Revisa la conexión y recarga la página.'; $('n-cuenta').hidden = false; }); } else { yo = null; listo = false; pinta(); if (pedida) abreCuenta(); } });
}
window.DomiNube = { cambio, use: async n => n === 'room' ? sala : null };
if (CONF.prueba) Object.defineProperties(window.DomiNube, {   // solo para pruebas/: no entra en la versión real
  entrarPrueba: { value: id => { ls.set('domi-acepta', String(POLITICA)); return signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: id, email: id + '@prueba.co', email_verified: true }))); } },
  uid: { get: () => yo?.uid }, codigo: { get: () => codigo }, subir: { value: subir }
});
document.addEventListener('DOMContentLoaded', monta);
