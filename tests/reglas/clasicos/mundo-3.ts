// "Clásicos", mundo 3: lo que se le pide a sus niveles.
import assert from 'assert';
import { Mundo } from '../../../game/src/sim/mundo';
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
prueba('la cantidad de botones que suman no cambia con cuántos juegan', () => {
  for (const n of [2, 8]) assert.strictEqual(arma('clasico-3-2', n).botones.filter((b) => b.suma && b.x < 8 * 16).length, 6);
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
prueba('en "3-2" la mitad de la fila arranca abajo', () => {
  for (const n of [2, 3, 5, 8]) assert.strictEqual(arma('clasico-3-2', n).jugadores.filter((j) => j.x > 8 * 16).length, Math.ceil(n / 2));
});
prueba('los niveles del mundo 3 pasan la revisión', () => { for (let k = 1; k <= 4; k++) assert.deepStrictEqual(validar(enOrden().find((q) => q.id === `clasico-3-${k}`)!), []); });

deciden(MUNDO_3, (_id, como) => ({ bots: como === 'deja las altas para los demás' ? [2, 4, 7] : como === 'hace de base' || como === 'sube primero' ? [1] : [1, 3], intentos: como === 'sube primero' ? 2 : 1 }));
