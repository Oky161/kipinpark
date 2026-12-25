// "Clásicos", mundo 2: lo que se le pide a sus niveles.
import assert from 'assert';
import { Mundo } from '../../../game/src/sim/mundo';
import { enOrden, prueba } from '../../marco';
import { MUNDO_2 } from '../../personas-clasicos/mundo-2';
import { deciden } from './comun';

prueba('el ascensor de "2-4" cuenta las cajas: con 2 y 3 jugadores hacen falta todas', () => {
  const nivel = enOrden().find((n) => n.id === 'clasico-2-4')!;
  for (const [n, pide, cajas] of [[2, 4, 2], [3, 4, 1], [4, 4, 0], [6, 6, 0]]) {
    const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1));
    assert(m.ascensores[0].pide === pide && m.bloques.length === cajas, `con ${n}, pide ${m.ascensores[0].pide} y hay ${m.bloques.length} cajas`);
  }
});
// Si corre sola y ya no se puede seguir, empiezan de nuevo.
deciden(MUNDO_2, (id, como) => {
  const corre = como === 'se adelanta', primero = como.startsWith('pasa primero') || como.startsWith('ataja');
  return {
    bots: corre ? [1, 3, 7] : primero ? [1, 2, 4, 5, 7] : [1],
    intentos: corre || primero ? 5 : 1,
    revisa: id === 'clasico-2-1' ? (luz) => assert((luz === 1) === (como === 'hace de escalón'), `la lámpara la agarró ${luz}`) : undefined,
  };
});
