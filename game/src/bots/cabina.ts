// "El de la cabina": uno hace de escalón y va por abajo; desde arriba le manejan las puertas. Los bots toman lo que la persona no elige.
import type { Jugador } from '../sim/mundo';
import { pies, Propio } from './comun';
import { DER, Equipo, T, vivo } from './equipo';
import { turno, va } from './salas';
import { trepar } from './torre';

type Tramo = NonNullable<Propio['antes']>;
/** El techo del pasillo, dónde empieza, el escalón de donde se sube y la salida. */
const TECHO = 8 * T, BORDE = 10 * T, ESCALON = 10 * T, FIN = 32 * T;
export const enTecho = (q: Jugador) => pies(q) <= TECHO + 2 && q.x + q.w > BORDE;
/** Dónde se para el que maneja, según por dónde va el de abajo: abre lo que sigue y saca lo que tapa. */
export const botonera = (x: number): number => (x < 15 * T + 2 ? 13 * T - 2 : x < 20 * T ? 11 * T : x < 26 * T ? 14 * T - 6 : 14 * T + 4);

export const cabina: Tramo = (m, j, e: Equipo) => {
  const vivos = m.jugadores.filter(vivo), gente = e.gente(m), suyos = e.suyos(m), abajo = vivos.filter((q) => !enTecho(q) && q.x < FIN), x = BORDE - j.w - 1;
  // Hasta que alguien sube, como en cualquier pared.
  if (!vivos.some((q) => enTecho(q) && q.piso) || !gente.length) return null;
  const quedan = suyos.filter((q) => abajo.includes(q)), personas = gente.filter((q) => abajo.includes(q));
  if (enTecho(j)) {
    if (!abajo.length) return null;
    // Una persona va por abajo y nadie se arrima a los botones: maneja un bot.
    const camina = personas.filter((q) => q.x > BORDE - 4).sort((p, q) => p.x - q.x)[0];
    if (!gente.some((q) => enTecho(q) && (q.x < 17 * T || e.quieto(q) < 30)) && camina && e.toma('maneja', j, suyos.filter(enTecho))) return va(m, j, e, botonera(camina.x));
    if (camina && j.id === e.tareas.get('maneja') && !gente.some((q) => enTecho(q) && q.x < 17 * T)) return va(m, j, e, botonera(camina.x));
    return va(m, j, e, 26 * T - turno(j, suyos.filter((q) => enTecho(q) && q.id !== e.tareas.get('maneja')), 1e6) * 14);
  }
  // Ya pasó: espera ahí a que bajen.
  if (j.x >= FIN) return gente.every((q) => q.x < FIN) ? va(m, j, e, FIN + 2 * T + turno(j, suyos.filter((q) => !enTecho(q) && q.x >= FIN), 1e6) * 14) : null;
  // Abajo queda uno solo: el que ya está de escalón, o una persona si se ofreció.
  const base = personas.find((q) => q.piso && Math.abs(q.x - x) < 6 && e.quieto(q) > 45 && e.salto(q) > 90);
  if (base) e.tareas.delete('base');
  const soy = !base && !personas.some((q) => q.x > BORDE) && e.toma('base', j, [...quedan].sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x)));
  if (soy) return abajo.length > 1 && j.x < BORDE + T ? va(m, j, e, x) : DER;
  // Ya entró: sigue.
  if (j.x > BORDE + T) return DER;
  const suben = quedan.filter((q) => q.id !== e.tareas.get('base') && q.x <= BORDE + T), pie = base ?? suyos.find((q) => q.id === e.tareas.get('base')), k = suben.sort((p, q) => q.x - p.x || p.id - q.id).indexOf(j);
  // Suben de a uno, cuando el escalón está en su lugar.
  if (!k && pie && pie.piso && Math.abs(pie.x - x) < 6 && pies(pie) === ESCALON) return trepar(m, j, pie.x, ESCALON, 2 * T, (w, q, a) => e.pasar(w, q, a), true);
  return va(m, j, e, x - 3 * T - k * 14);
};
