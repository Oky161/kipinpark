// "Clásicos", mundo 7: personas simuladas propias.
import { pasar } from '../../game/src/bots/andar';
import { Mundo, T } from '../../game/src/sim/mundo';
import { topeEnergia } from '../../game/src/sim/sistemas/ruido';
import type { Persona } from '../personas';
import { con, DelMundo, sabe } from './comun';

/** Cada tanto suelta todo un momento, si está en el piso y no parada sobre la planta. */
const duda = (id: string): Persona => (m, j, i, bots) => (j.piso && m.tick % 260 < 50 && !m.plantas.some((p) => j.x + j.w > p.x - 4 && j.x < p.x + p.w + 4) ? 0 : sabe(id)(m, j, i, bots));
/** No frena cuando frenan los bots: sigue hasta que a ella le parece mucho, de `gasto` a `hasta`. */
const terca = (id: string, gasto: (m: Mundo) => number, hasta: number, fin: number): Persona => (m, j, i, bots) => {
  const k = sabe(id)(m, j, i, bots);
  return !k && j.piso && gasto(m) < hasta && j.x < fin * T ? pasar(m, j, fin * T) : k;
};
const formas = (id: string) => ({ 'se frena cada tanto': duda(id), 'elige tarde qué hacer': con(id, 1) });

export const MUNDO_7: DelMundo = {
  deciden: {
    'clasico-7-1': { ...formas('clasico-7-1'), 'frena recién cuando ve el rojo': terca('clasico-7-1', (m) => m.dormido!.ruido / m.dormido!.aguanta, 0.6, 17) },
    'clasico-7-2': formas('clasico-7-2'),
    'clasico-7-3': formas('clasico-7-3'),
    'clasico-7-4': { ...formas('clasico-7-4'), 'estira la barra': terca('clasico-7-4', (m) => m.gasto / topeEnergia(m), 0.85, 13) },
  },
  // Moverse gasta la barra o hace ruido: nadie arranca hasta que se mueve una persona.
  esperan: ['clasico-7-1', 'clasico-7-4'],
};
