// "Clásicos", mundo 3: lo que se le pide a sus niveles.
import assert from 'assert';
import { DER, Mundo } from '../../../game/src/sim/mundo';
import { validar } from '../../../game/src/sim/validar';
import { enOrden, prueba } from '../../marco';
import { MUNDO_3 } from '../../personas-clasicos/mundo-3';
import { deciden } from './comun';

const arma = (id: string, n: number) => new Mundo(enOrden().find((q) => q.id === id)!, Array.from({ length: n }, (_, i) => i + 1));

prueba('el botón que suma tiempo da sus segundos una sola vez, y queda apretado', () => {
  const m = arma('clasico-3-4', 2), j = m.jugadores[0], b = m.botones.find((q) => q.suma)!, antes = m.extra;
  j.x = b.x + b.w / 2 - 6; j.y = b.y + b.h - j.h;
  for (let k = 0; k < 30; k++) m.paso(new Map());
  assert(b.activo && m.extra === antes + b.suma!, `sumó ${m.extra - antes}`);
  j.x = 2 * 16;
  for (let k = 0; k < 30; k++) m.paso(new Map());
  assert(b.activo && m.extra === antes + b.suma!, 'se soltó o sumó de nuevo');
});
prueba('los botones de la caja de "3-2" son seis, con cualquier cantidad', () => {
  for (const n of [2, 8]) assert.strictEqual(arma('clasico-3-2', n).botones.filter((b) => b.suma && b.x < 9 * 16).length, 6);
});
prueba('los cubos de "3-3" están un segundo y otro no, y con cuatro no hay', () => {
  const m = arma('clasico-3-3', 2), hay: boolean[] = [];
  for (let k = 0; k < 240; k++) { m.paso(new Map()); if (k % 60 === 30) hay.push(m.puentes[0].firme); }
  assert.deepStrictEqual(hay, [false, true, false, true]);
  assert.strictEqual(arma('clasico-3-3', 4).puentes.length, 0);
});
prueba('sin lámpara, el portal se abre al juntar la última semilla', () => {
  const m = arma('clasico-3-3', 2);
  m.paso(new Map());
  assert(!m.abierto);
  m.semillas.length = 0;
  m.paso(new Map());
  assert(m.abierto);
});
prueba('en "3-1" salen repartidos en el centro, la mitad de cada lado y a la misma altura', () => {
  for (const n of [2, 4, 6, 8]) {
    const js = arma('clasico-3-1', n).jugadores, ancho = 40 * 16;
    for (const j of js) assert(js.some((q) => q !== j && q.y === j.y && Math.abs(q.x + j.x + j.w - ancho) < 1), `con ${n}, a ${j.x} le falta el de enfrente`);
  }
});
prueba('en "3-2" cada uno sale con un botón al lado, uno distinto para cada uno', () => {
  for (let n = 2; n <= 8; n++) {
    const m = arma('clasico-3-2', n), suma = m.botones.filter((b) => b.suma), usados = new Set<unknown>();
    // El primero sale encerrado con los suyos encima; los demás, a dos casillas o menos.
    for (const j of m.jugadores.slice(1)) {
      const b = suma.filter((q) => !usados.has(q) && Math.abs(q.x + q.w / 2 - j.x - j.w / 2) <= 40 && Math.abs(q.y + q.h - j.y - j.h) <= 20)[0];
      assert(b, `con ${n}, el ${j.id} no tiene botón`);
      usados.add(b);
    }
    assert(new Set(m.jugadores.map((j) => `${j.x},${j.y}`)).size === n, `con ${n}, salen dos en el mismo lugar`);
  }
});
prueba('todos los botones que suman miden lo mismo y no se tocan', () => {
  for (const id of ['clasico-3-2', 'clasico-3-4']) {
    const suma = arma(id, 8).botones.filter((b) => b.suma);
    assert.deepStrictEqual([...new Set(suma.map((b) => b.w))], [12]);
    for (const a of suma) assert(suma.every((b) => b === a || Math.abs(b.x - a.x) >= 16 || Math.abs(b.y - a.y) >= 16), `${id}: dos botones pegados en ${a.x}`);
  }
  const n = enOrden().find((q) => q.id === 'clasico-3-4')!;
  assert(validar({ ...n, objetos: { ...n.objetos, a: { tipo: 'boton', modo: 'suma', segundos: 1, cuantos: 6 } } }).some((t) => t.includes('uno por casilla')));
});
prueba('el resorte con "sube" levanta esas casillas, y el de siempre no cambia', () => {
  const salto = (id: string, x: number) => {
    const m = arma(id, 2), j = m.jugadores[1], piso = 9 * 16;
    j.x = x; j.y = piso - j.h - 2; j.vy = 1;
    let alto = 0;
    for (let k = 0; k < 90; k++) { m.paso(new Map()); alto = Math.max(alto, piso - j.y - j.h); }
    return alto;
  };
  const flojo = salto('clasico-3-2', 18 * 16 + 2), fuerte = salto('clasico-3-2', 16 + 2);
  assert(flojo > 2.2 * 16 && flojo < 3 * 16, `subió ${flojo}`);
  assert(fuerte > 6 * 16 && fuerte < 7 * 16, `el común subió ${fuerte}`);
  // Entre el resorte y el techo queda aire: la cabeza no llega.
  assert(9 * 16 - flojo - 14 > 5 * 16, 'toca el techo');
});
prueba('en "3-2" la cámara deja llegar hasta la pared del fondo', () => {
  for (const n of [2, 6]) {
    const m = arma('clasico-3-2', n), pared = 46 * 16;
    m.jugadores.forEach((j, i) => { j.x = 600 + (i % 3) * 14; j.y = 9 * 16 - j.h * (1 + Math.floor(i / 3)); });
    for (let k = 0; k < 180; k++) m.paso(new Map(m.jugadores.map((j) => [j.id, DER])));
    const llega = Math.max(...m.jugadores.map((j) => j.x + j.w));
    assert.strictEqual(llega, pared, `con ${n} llega a ${llega}`);
  }
});
prueba('los niveles del mundo 3 pasan la revisión', () => { for (let k = 1; k <= 4; k++) assert.deepStrictEqual(validar(enOrden().find((q) => q.id === `clasico-3-${k}`)!), []); });

deciden(MUNDO_3, (_id, como) => ({ bots: como === 'deja las altas para los demás' ? [2, 4, 7] : como === 'hace de base' || como === 'sube primero' ? [1] : [1, 3], intentos: como === 'sube primero' ? 2 : 1 }));
