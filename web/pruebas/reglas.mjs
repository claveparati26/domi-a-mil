// Intentos permitidos y prohibidos contra las reglas reales de la base de datos
import { initializeTestEnvironment as crear, assertSucceeds as si, assertFails as no } from '@firebase/rules-unit-testing';
import { ref, get, set, remove, serverTimestamp } from 'firebase/database'; import { readFileSync } from 'node:fs';
const e = await crear({ projectId: 'demo-domi', database: { host: '127.0.0.1', port: 9000, rules: readFileSync('database.rules.json', 'utf8') } });
const A = e.authenticatedContext('ana').database(), B = e.authenticatedContext('beto').database(), X = e.unauthenticatedContext().database(), t = Date.now();
const P = 'usuarios/ana/progreso', S = 'salas/ABCDE';
await no(set(ref(A, P), { t, d: '{}' }));                                   // sin aceptar la política no se guarda nada
await no(set(ref(A, 'usuarios/ana/acepta'), { v: 1, t: 5 }));               // la fecha la pone el servidor
await si(set(ref(A, 'usuarios/ana/acepta'), { v: 1, t: serverTimestamp() }));
await si(set(ref(A, P), { t, d: '{}' })); await si(get(ref(A, 'usuarios/ana')));
await no(set(ref(A, P), { t, d: 'x'.repeat(8001) })); await no(set(ref(A, P), { t: t + 9e8, d: '{}' })); await no(set(ref(A, 'usuarios/ana/otro'), 1));
for (const d of [B, X]) { await no(get(ref(d, 'usuarios/ana'))); await no(set(ref(d, P), { t, d: '{}' })); await no(get(ref(d, 'usuarios'))); }
await si(set(ref(A, S + '/ana'), { x: serverTimestamp(), n: 'Ana', m: 'clasica', s: 'lista', go: { id: 'k1', ps: ['ana', 'beto'] } }));
await si(get(ref(B, S))); await no(get(ref(X, S))); await no(get(ref(B, 'salas'))); await no(get(ref(B, 'salas/abc')));
await no(set(ref(B, S + '/ana'), { x: 1, n: 'Falso' })); await no(remove(ref(B, S + '/ana')));
for (const q of [{ n: 'x'.repeat(15) }, { d: 'mil' }, { v: 50 }, { s: 'gana' }, { extra: 1 }, { go: { id: 'a', ps: { 40: 'z' } } }]) await no(set(ref(B, S + '/beto'), { x: 1, ...q }));
await si(remove(ref(A, S + '/ana'))); await si(remove(ref(A, 'usuarios/ana')));
await e.clearDatabase(); await e.cleanup(); console.log('reglas: bien'); process.exit(0);
