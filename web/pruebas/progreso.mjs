import assert from 'node:assert/strict'; import { juntar, resolver, abrir } from '../fuente/progreso.js';
const L = { 'domi-ahorro': '9000', 'domi-motos': 'clasica,agil', 'domi-misiones': '{"hechas":["m1"],"prog":{"m2":3}}', 'domi-totales': '{"vistos":[0,1],"ent":5}' }, N = { 'domi-ahorro': '4000', 'domi-motos': 'clasica,dura', 'domi-misiones': '{"hechas":["m3"],"prog":{"m2":1}}', 'domi-totales': '{"vistos":[2],"ent":9}', 'domi-apodo': 'Caro' };
const j = juntar(N, L); assert.equal(j['domi-ahorro'], '9000'); assert.equal(j['domi-motos'], 'clasica,dura,agil'); assert.deepEqual(JSON.parse(j['domi-misiones']), { hechas: ['m3', 'm1'], prog: { m2: 3 } }); assert.deepEqual(JSON.parse(j['domi-totales']), { vistos: [2, 0, 1], ent: 9 }); assert.equal(j['domi-apodo'], 'Caro');
const r = (dueno, tLocal, nube = N) => resolver({ uid: 'a', dueno, local: L, tLocal, nube, tNube: 50 });
assert.equal(r('a', 60), L); assert.equal(r('a', 40), N); assert.equal(r('b', 99), N, 'otra cuenta no hereda'); assert.deepEqual(r('b', 99, null), {}); assert.equal(r('', 1, null), L); assert.deepEqual(abrir('basura'), {}); assert.deepEqual(abrir('{"otra":"x","domi-ahorro":5}'), {});
console.log('progreso: bien');
