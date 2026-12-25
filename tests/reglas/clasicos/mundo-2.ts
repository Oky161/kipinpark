// "Clásicos", mundo 2: lo que se le pide a sus niveles.
import assert from 'assert';
import { IZQ, Mundo, SALTAR, T } from '../../../game/src/sim/mundo';
import { nada } from '../../bots';
import { correr, enOrden, prueba } from '../../marco';
import { MUNDO_2 } from '../../personas-clasicos/mundo-2';
import { deciden } from './comun';

prueba('el ascensor de "2-4" cuenta las cajas: de 2 a 4 jugadores hacen falta todas', () => {
  const nivel = enOrden().find((n) => n.id === 'clasico-2-4')!;
  for (const [n, pide, cajas] of [[2, 4, 2], [3, 4, 1], [4, 5, 1], [6, 6, 0]]) {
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
prueba('en "2-3", de a dos, la soga alcanza la lámpara solo si uno se tira desde arriba del otro', () => {
  const nivel = enOrden().find((x) => x.id === 'clasico-2-3')!;
  const llega = (arriba: boolean) => {
    for (let x = 4 * T; x < 5 * T; x += 4) for (const como of [IZQ, IZQ | SALTAR]) {
      const m = new Mundo(nivel, [1, 2]), [q, j] = m.jugadores, piso = 4 * T;
      Object.assign(q, { x, y: piso - q.h }); Object.assign(j, arriba ? { x, y: piso - 2 * j.h } : { x: x + q.w + 1, y: piso - j.h });
      correr(m, 5, nada);
      for (let t = 0; t < 300; t++) {
        // Pasa por encima, si está atrás, y se tira pegado al filo.
        correr(m, 1, (_m, k) => (k !== j ? 0 : j.x > 3 * T ? (arriba ? como : como | (t % 60 < 30 ? SALTAR : 0)) : 0));
        // Si el peso ya se llevó al que sostiene, la tocan cayendo y la pierden: no cuenta.
        if (m.farol.de === j.id && q.piso) return true;
      }
    }
    return false;
  };
  assert(llega(true), 'desde arriba del otro, sí');
  assert(!llega(false), 'desde el piso, no');
});
