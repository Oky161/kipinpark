// "Poca energía": el que va guardado no gasta. Se dejan llevar, juntan la lámpara si los lanzan hasta ahí y los demás no dan un paso de más.
import type { Jugador, Mundo } from '../sim/mundo';
import { pulso } from './andar';
import { acompana, BAJAR, DER, Equipo, IZQ, Juega, T } from './equipo';

/** Hasta dónde vuelve con la lámpara para que lo alcancen de un tirón, y dónde es "del lado de la lámpara". */
export const VUELVE = 5 * T - 4, LEJOS = 10 * T;
/** Lo que hace el guardado o el lanzado; `null` si no le toca nada. */
export function encargado(m: Mundo, j: Jugador, anda: (x: number) => number): number | null {
  if (j.en) {
    const q = m.jugadores.find((p) => p.id === j.en)!;
    // Con la lámpara encima, se baja recién en el portal.
    return m.farol.de === j.id && q.piso && Math.abs(q.x - m.portal.x - 2) < 6 ? pulso(m, BAJAR) : 0;
  }
  if (j.tiro) return 0;
  if (j.x > LEJOS) return null;
  if (m.farol.de < 0) return anda(m.farol.x);
  return m.farol.de === j.id && j.x < VUELVE ? DER : 0;
}
/** Quietos, mirando a la persona, hasta que se abre el portal. */
export const guardar: Juega = (m, j, e: Equipo) => {
  if (m.abierto && !j.en) return acompana(m, j, e);
  const va = encargado(m, j, (x) => e.pasar(m, j, x));
  if (va !== null) return va;
  const g = e.gente(m)[0], s = g && g.x < j.x ? -1 : 1;
  return g && j.dir !== s && !e.tareas.has(`miro${j.id}`) && e.tareas.set(`miro${j.id}`, 1) ? (s > 0 ? DER : IZQ) : 0;
};
