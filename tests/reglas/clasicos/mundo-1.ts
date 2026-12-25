// "Clásicos", mundo 1: lo que se le pide a sus niveles.
import assert from 'assert';
import { DER, Mundo, SALTAR, T } from '../../../game/src/sim/mundo';
import { nada } from '../../bots';
import { correr, enOrden, prueba } from '../../marco';
import { MUNDO_1 } from '../../personas-clasicos/mundo-1';
import { deciden } from './comun';

deciden(MUNDO_1, () => ({ bots: [1], intentos: 1 }));

prueba('en "1-1" el salto del botón pide la escalera de todos: con uno menos no se llega', () => {
  const nivel = enOrden().find((x) => x.id === 'clasico-1-1')!;
  // La escalera va corrida hacia el pozo. Con todos tiene que alcanzar sin apurarla; con uno menos, ni corriéndola más.
  for (const n of [2, 3, 4, 5, 6, 7, 8]) for (const [altos, corrida] of [[n, 9], [n - 1, 10]]) {
    let llega = false;
    for (let corre = 0; corre < 14 && !llega; corre++) {
      const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1)), x = 34 * T - 1, piso = m.puentes[0].y - (m.nivel.mapa[9][30] === '#' ? 2 : 1) * T;
      m.jugadores.forEach((j, i) => Object.assign(j, i < altos ? { x: x + i * corrida, y: piso - (i + 1) * j.h } : { x: x - 40, y: piso - j.h }));
      const j = m.jugadores[altos - 1];
      correr(m, 5, nada);
      for (let t = 0; t < 240 && !llega && j.y < m.puentes[0].y; t++) { correr(m, 1, (_m, k) => (k === j ? DER | (t >= corre ? SALTAR : 0) : 0)); llega = j.piso && j.y + j.h >= m.puentes[0].y; }
    }
    assert.strictEqual(llega, altos === n, `con ${n}, una escalera de ${altos}`);
  }
});
prueba('en "1-3" el botón de arriba es del mismo ancho que los de abajo', () => {
  const m = new Mundo(enOrden().find((x) => x.id === 'clasico-1-3')!, [1, 2, 3, 4]);
  assert.strictEqual(new Set(m.botones.map((b) => b.w)).size, 1, m.botones.map((b) => b.w).join());
});
