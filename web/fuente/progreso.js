// Qué parte del guardado local viaja a la cuenta y cómo se junta con lo que ya había en ella
export const CLAVES = ['domi-ahorro', 'domi-record', 'domi-motos', 'domi-moto', 'domi-cascos', 'domi-casco', 'domi-misiones', 'domi-totales', 'domi-logros', 'domi-premios', 'domi-encargos', 'domi-pinta', 'domi-pista', 'domi-apodo', 'domi-guia', 'domi-giro'];
const obj = s => { try { const o = JSON.parse(s); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
const lista = v => Array.isArray(v) ? v : [];
const unir = (a, b) => [...new Set([...lista(a), ...lista(b)])];
const mayor = (a, b) => Math.max(+a || 0, +b || 0);

export const leer = ls => Object.fromEntries(CLAVES.map(k => [k, ls.getItem(k)]).filter(e => e[1] !== null));
export const escribir = (ls, d) => { for (const k of CLAVES) typeof d[k] === 'string' ? ls.setItem(k, d[k]) : ls.removeItem(k); };
export const abrir = s => { const o = obj(s); return Object.fromEntries(CLAVES.filter(k => typeof o[k] === 'string').map(k => [k, o[k]])); };
export const igual = (a, b) => CLAVES.every(k => (a[k] ?? null) === (b[k] ?? null));

// Partida jugada sin cuenta + partida de la cuenta: se queda con lo mejor de cada una, sin sumar la plata dos veces
export function juntar(nube, local) {
  const r = { ...local, ...nube };
  for (const k of ['domi-ahorro', 'domi-record']) if (k in r) r[k] = String(mayor(nube[k], local[k]));
  for (const k of ['domi-motos', 'domi-cascos']) if (nube[k] || local[k]) r[k] = unir((nube[k] || '').split(',').filter(Boolean), (local[k] || '').split(',').filter(Boolean)).join();
  const mn = obj(nube['domi-misiones']), ml = obj(local['domi-misiones']);
  if (nube['domi-misiones'] || local['domi-misiones']) { const prog = {}; for (const k of unir(Object.keys(mn.prog || {}), Object.keys(ml.prog || {}))) prog[k] = mayor(mn.prog?.[k], ml.prog?.[k]); r['domi-misiones'] = JSON.stringify({ hechas: unir(mn.hechas, ml.hechas), prog }); }
  const tn = obj(nube['domi-totales']), tl = obj(local['domi-totales']);
  if (nube['domi-totales'] || local['domi-totales']) { const t = {}; for (const k of unir(Object.keys(tn), Object.keys(tl))) t[k] = k === 'vistos' ? unir(tn.vistos, tl.vistos) : mayor(tn[k], tl[k]); r['domi-totales'] = JSON.stringify(t); }
  for (const k of ['domi-logros', 'domi-encargos']) if (nube[k] || local[k]) r[k] = JSON.stringify({ ya: unir(obj(nube[k]).ya, obj(local[k]).ya) });
  if (nube['domi-premios'] || local['domi-premios']) {   // premio diario: el más avanzado; retos: los de la semana más nueva, unidos si es la misma
    const a = obj(nube['domi-premios']), b = obj(local['domi-premios']), sa = +a.s || 0, sb = +b.s || 0, de = [sa >= sb && a, sb >= sa && b].filter(Boolean), prog = {};
    for (const q of de) for (const k in q.prog || {}) prog[k] = mayor(prog[k], q.prog[k]);
    r['domi-premios'] = JSON.stringify({ d: mayor(a.d, b.d), r: mayor(a.r, b.r), s: Math.max(sa, sb), hechas: unir(de[0].hechas, de[1]?.hechas), prog });
  }
  return r;
}
// Decide qué guardado queda. dueno: cuenta que usó este aparato por última vez ('' si se jugó sin cuenta)
export function resolver({ uid, dueno, local, tLocal, nube, tNube }) {
  if (!nube) return dueno && dueno !== uid ? {} : local;
  if (!dueno) return juntar(nube, local);
  if (dueno !== uid) return nube;
  return tLocal > tNube ? local : nube;
}
