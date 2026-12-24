// Orden de salida y teclas al azar, pero parejos.
import assert from 'assert';
import { mezclar, Repartos } from '../../game/src/red/repartos';
import { DER, IZQ, Mundo, SALTAR } from '../../game/src/sim/mundo';
import { mini } from '../escenas';
import { prueba } from '../marco';

prueba('salen en cualquier orden, cada uno en cada lugar más o menos las mismas veces', () => {
  const veces = [0, 0, 0, 0];
  for (let i = 0; i < 4000; i++) veces[mezclar([1, 2, 3, 4]).indexOf(1)]++;
  assert(veces.every((v) => v > 850 && v < 1150), String(veces));
});
prueba('las teclas del compartido tocan parejo, sin repetir dos veces seguidas ni seguir una vuelta fija', () => {
  const n = mini(['.........LG', 'P..........', '###########'], {}, { compartido: true }), r = new Repartos(), cuenta = new Map<string, number>();
  const sigue = new Map<string, Set<string>>();
  let antes = '';
  for (let i = 0; i < 300; i++) {
    const m = r.elegir(Array.from({ length: 8 }, () => new Mundo(n, [1, 2, 3], Math.floor(Math.random() * 2 ** 31))));
    const dice = [...m.reparto].sort((p, q) => p[0] - q[0]).join(';');
    assert.notStrictEqual(dice, antes);
    if (antes) sigue.set(antes, (sigue.get(antes) ?? new Set()).add(dice));
    antes = dice;
    for (const [id, t] of m.reparto) for (const b of [IZQ, DER, SALTAR]) if (t & b) cuenta.set(`${id}-${b}`, (cuenta.get(`${id}-${b}`) ?? 0) + 1);
  }
  for (const b of [IZQ, DER, SALTAR]) { const v = [1, 2, 3].map((id) => cuenta.get(`${id}-${b}`) ?? 0); assert(Math.max(...v) - Math.min(...v) < 30, `${b}: ${v}`); }
  assert([...sigue.values()].some((s) => s.size > 2), 'siempre sigue el mismo');
});
