// Planes de "Clásicos": todos siguen la misma solución que los bots de la sala, sin esperar a nadie.
import { CLASICOS, Reparto } from '../../game/src/bots/clasicos/indice';
import type { Planes } from '../bots';

const todos: Reparto = { son: () => true, espera: 0 };
export default Object.fromEntries(Object.entries(CLASICOS).map(([id, hace]) =>
  [id, [{ bot: (m, j) => (j.dentro ? 0 : hace(m, j, todos)), hasta: (m) => m.fase === 'victoria' }]])) as Planes;
