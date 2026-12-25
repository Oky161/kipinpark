// La solución de los niveles de "Clásicos", contada una sola vez, con un archivo por mundo. La usan los bots de la sala, los de las pruebas y las personas simuladas:
// lo que cambia es quién se ofrece para cada papel y cuánto espera antes de tomarlo.
// Los doce mundos ya están anotados: para hacer uno alcanza con su archivo.
import type { Jugador, Mundo } from '../../sim/mundo';
import { DER, Equipo, IZQ, Juega, SALTAR } from '../equipo';
import { Hace, Reparto } from './comun';
import { MUNDO_1 } from './mundo-1';
import { MUNDO_2 } from './mundo-2';
import { MUNDO_3 } from './mundo-3';
import { MUNDO_4 } from './mundo-4';
import { MUNDO_5 } from './mundo-5';
import { MUNDO_6 } from './mundo-6';
import { MUNDO_7 } from './mundo-7';
import { MUNDO_8 } from './mundo-8';
import { MUNDO_9 } from './mundo-9';
import { MUNDO_10 } from './mundo-10';
import { MUNDO_11 } from './mundo-11';
import { MUNDO_12 } from './mundo-12';

export type { Reparto } from './comun';
export const CLASICOS: Record<string, Hace> = {
  ...MUNDO_1, ...MUNDO_2, ...MUNDO_3, ...MUNDO_4, ...MUNDO_5, ...MUNDO_6, ...MUNDO_7, ...MUNDO_8, ...MUNDO_9, ...MUNDO_10, ...MUNDO_11, ...MUNDO_12,
};

/** ¿Es de esa colección? Ahí los bots piensan enteros por su cuenta. */
export const esClasico = (id: string): boolean => id in CLASICOS;

/** No cambia de lado a cada rato, tampoco en el aire: si acaba de darse vuelta, primero espera un momento. */
const giros = new WeakMap<Jugador, { lado: number; tick: number }>();
function sereno(m: Mundo, j: Jugador, pide: number): number {
  const lado = pide & (IZQ | DER), g = giros.get(j);
  if (!lado || lado === (IZQ | DER)) return pide;
  if (g && g.lado !== lado && m.tick - g.tick < (j.piso && !(pide & SALTAR) ? 14 : 8)) return pide & ~lado;
  if (!g || g.lado !== lado) giros.set(j, { lado, tick: m.tick });
  return pide;
}

/** Con personas, los bots les dejan los papeles de uno solo y los toman si pasa un rato. */
const repartos = new WeakMap<Equipo, Reparto>();
export const clasico = (id: string): Juega => (m, j, e) => {
  const r = repartos.get(e) ?? { son: (q: Jugador) => e.esBot(q), espera: 150, sala: true };
  repartos.set(e, r);
  return sereno(m, j, CLASICOS[id](m, j, r));
};
