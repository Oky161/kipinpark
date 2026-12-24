// "Poderes": lo que hacen mientras una persona lleva la habilidad, y lo que toman ellos cuando ella hace la otra parte.
import type { Jugador } from '../sim/mundo';
import { pies, Propio } from './comun';
import { DER, Equipo, T } from './equipo';
import { turno, va } from './salas';

type Tramo = NonNullable<Propio['antes']>;

/** Un cañón que tira a lo largo de un túnel al que se cae por un pozo: bajan recién cuando alguien quedó abajo cubriéndolos, y uno corre a apagarlo. En píxeles: el piso de arriba, el fin del pozo y el fin del túnel. */
export const cubierto = (suelo: number, pozo: number, fin: number): Tramo => (m, j, e: Equipo) => {
  const k = m.canones[0], b = m.botones[0];
  const abajo = (q: Jugador) => pies(q) > suelo + 2, guarda = m.jugadores.find((q) => q.id === m.escudos[0].de);
  // Ya no tira: los del túnel salen, que atrás hay gente, y no vuelven a entrar.
  if (b.activo && !m.tiros.length) return abajo(j) && j.x < fin + T ? DER : null;
  // El escudo es de la persona: hasta que lo agarre, en fila antes, sin adelantarse.
  if (!guarda) return Math.abs(6 * T - turno(j, e.suyos(m), 1e6) * 14 - j.x) < 4 && !e.sobre(m, j) ? 0 : va(m, j, e, 6 * T - turno(j, e.suyos(m), 1e6) * 14);
  if (!abajo(j)) return !b.activo && guarda && guarda.piso && abajo(guarda) && guarda.x < pozo && (guarda.x - k.x) * guarda.dir < 0 ? DER : null;
  if (j === guarda) return 0;
  if (j.x < fin) return DER;
  const suyos = e.suyos(m).filter((q) => q.x >= fin - 4);
  if (!b.activo && !e.gente(m).some((q) => q.x > fin && q !== guarda) && e.toma('apaga', j, suyos.sort((p, q) => q.x - p.x))) return va(m, j, e, b.x + 2);
  return va(m, j, e, b.x + 3 * T - turno(j, suyos.filter((q) => q.id !== e.tareas.get('apaga')), 1e6) * 14);
};
