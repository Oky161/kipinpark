// "Clásicos", mundo 4: personas simuladas propias.
import { pasar } from '../../game/src/bots/andar';
import { T } from '../../game/src/sim/mundo';
import { DelMundo, pies, sabe } from './comun';

const deciden: DelMundo['deciden'] = {
  'clasico-4-1': {
    // Sale del pozo y se queda parada un rato donde le parece, a esperar que alguien se le suba.
    'espera parada': (m, j, i, bots) => (j.x > 20 * T && j.x < 30 * T && pies(j) === 8 * T && m.tick < 1500 ? pasar(m, j, 25 * T) : sabe('clasico-4-1')(m, j, i, bots)),
  },
};
export const MUNDO_4: DelMundo = { deciden, esperan: ['clasico-4-3'] };
