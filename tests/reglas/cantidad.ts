// Lo que cambia según cuántos juegan, y lo que pasa con la lámpara y con las cajas.
import assert from 'assert';
import { DER, Mundo, T } from '../../game/src/sim/mundo';
import { hacia, nada } from '../bots';
import { mini } from '../escenas';
import { correr, prueba, validar } from '../marco';

const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

prueba('con más jugadores una pieza cambia, aparece o pide a más', () => {
  const n = mini(['........LG', 'P....b.x..', '##########'], {
    b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener', con: { 3: { requiere: 2 }, 5: { requiere: 3 } } },
    x: { tipo: 'simbolo', es: '.', con: { 4: { es: '%' } } },
  });
  const mira = (k: number) => { const m = new Mundo(n, ids(k)); return [m.botones[0].pide, m.bichos.length]; };
  assert.deepStrictEqual([2, 3, 4, 5, 8].map(mira), [[1, 0], [2, 0], [2, 1], [3, 1], [3, 1]]);
  assert.deepStrictEqual(validar(n), []);
  assert(validar({ ...n, objetos: { ...n.objetos, b: { ...n.objetos.b, con: { 2: { requiere: 2 } } } } } as typeof n).some((e) => e.includes('con')));
});
prueba('la compuerta al revés se cierra con el botón, y un puente ocupa una sola fila', () => {
  const pared = (o: object) => mini(['......DLG.', 'P.b...D...', '##########'], { b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener' }, D: o } as never);
  const m = new Mundo(pared({ tipo: 'compuerta', canal: 'a', alReves: true }), [1]);
  correr(m, 1, nada);
  assert(m.compuertas[0].abierta);
  correr(m, 40, (_m, j) => hacia(j, 2 * T));
  assert(!m.compuertas[0].abierta);
  assert(validar(pared({ tipo: 'puente', canal: 'a' })).some((e) => e.includes('fila')));
});
prueba('una caja cuenta para el ascensor', () => {
  const sube = (carga: number | 'todos+1', caja: boolean) => {
    const m = new Mundo(mini(['........LG', '..........', caja ? 'PPP..B....' : 'PPP.......', '####AAAA##', '##########'], { A: { tipo: 'ascensor', carga, sube: 1, traba: true }, B: { tipo: 'bloque', empuje: 1 } } as never), [1, 2, 3]);
    // Los demás no se suben.
    correr(m, 200, (_m, j, i) => (i ? 0 : hacia(j, 4 * T + 2)));
    return m.ascensores[0].y < m.ascensores[0].base;
  };
  assert.deepStrictEqual([sube(2, false), sube(2, true), sube(3, true), sube('todos+1', true)], [false, true, false, false]);
});
prueba('quien muere pierde la lámpara, que vuelve a su lugar', () => {
  const m = new Mundo(mini(['.........G', 'P.L.......', '#####..###'], {}, { reaparecer: true }), [1]), { x, y } = m.farol;
  correr(m, 40, () => DER);
  assert.strictEqual(m.farol.de, 1);
  correr(m, 60, () => DER);
  assert.deepStrictEqual([m.fase, m.farol.de, m.farol.x, m.farol.y], ['jugando', -1, x, y]);
});
