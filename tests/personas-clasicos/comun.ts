// Lo común de las personas simuladas de "Clásicos".
import { CLASICOS } from '../../game/src/bots/clasicos/indice';
import type { Reparto } from '../../game/src/bots/clasicos/comun';
import { montar, pasar, pulso } from '../../game/src/bots/andar';
import { DER, Jugador, Mundo, SALTAR } from '../../game/src/sim/mundo';
import type { Persona } from '../personas';

/** Lo propio de cada mundo para las pruebas de los bots de la sala. */
export interface DelMundo {
  /** Por nivel, personas que deciden solas qué les toca. Con un `+` al final del id, otra tanda del mismo nivel. */
  deciden: Record<string, Record<string, Persona>>;
  /** Los niveles donde los bots le dejan el primer papel a la persona: no se les pide que arranquen enseguida. */
  esperan: string[];
  /** Niveles donde soltar todo en mal momento obliga a reiniciar: envuelve también a las dos personas comunes, para que no se distraigan justo ahí. */
  cuidan?: Record<string, (p: Persona) => Persona>;
}

const repartos = new WeakMap<ReadonlySet<number>, Reparto[]>();
/** `cual`: 0, toma los papeles enseguida; 1, tarde. */
export const con = (id: string, cual: 0 | 1): Persona => (m, j, _i, bots) => {
  const r = repartos.get(bots) ?? [{ son: (q) => !bots.has(q.id), espera: 0 }, { son: (q) => !bots.has(q.id), espera: 300 }];
  repartos.set(bots, r);
  return CLASICOS[id](m, j, r[cual]);
};
/** La que sabe la solución y toma los papeles enseguida. */
export const sabe = (id: string): Persona => con(id, 0);

// ---------- Una persona que decide sola qué le toca, con un bot ----------
export const pies = (j: Jugador) => j.y + j.h, encima = (j: Jugador, q: Jugador) => pies(j) === q.y && Math.abs(j.x - q.x) < 12;
const salto = new WeakSet<Jugador>(), primera = new WeakMap<ReadonlySet<number>, Mundo>();
/** Sube desde la cabeza del otro y salta hacia adelante. */
export const trepa = (m: Mundo, j: Jugador, q: Jugador, listo: boolean, sigue: number): number => {
  if (salto.has(j)) { if (!j.piso) return DER; salto.delete(j); }
  if (encima(j, q) && j.piso) { if (j.x < q.x + 4) return DER; salto.add(j); return DER | pulso(m, SALTAR); }
  return listo && q.piso ? montar(m, j, q) : sigue;
};
/** La primera vez corre hasta `fin` sin esperar a nadie; cuando se reinicia, ya entendió. */
export function corre(id: string, fin: number, m: Mundo, j: Jugador, i: number, bots: ReadonlySet<number>): number {
  if (!primera.has(bots)) primera.set(bots, m);
  return primera.get(bots) !== m ? sabe(id)(m, j, i, bots) : pasar(m, j, fin);
}
