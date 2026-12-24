// "Uno despierto por vez": uno sostiene el primer botón en su turno y la cinta de arriba pasa a los que duermen. Hacen el papel que la persona no toma.
import type { Jugador, Mundo } from '../sim/mundo';
import { pies, Propio } from './comun';
import { DER, Equipo, SALTAR, T, vivo } from './equipo';
import { pulso } from './andar';
import { turno } from './salas';

type Tramo = NonNullable<Propio['antes']>;
/** El botón de la izquierda, sobre su cinta, y dónde se espera al lado; los escalones, la cinta de arriba, la puerta y el botón que la deja abierta. */
const BOTON = 2 * T + 6, AL_LADO = 5 * T + 4, ESCALON = 9 * T + 4, CINTA = 14 * T, PUERTA = 23 * T, FIJO = 32 * T + 2;
const enCinta = (q: Jugador) => pies(q) <= 8 * T && q.x > CINTA && q.x < PUERTA;
const vuelve = new WeakSet<Jugador>();
/** Sube por los escalones y se deja llevar. */
export const porArriba = (m: Mundo, j: Jugador, anda: (x: number) => number): number => {
  if (j.x > PUERTA) return anda(FIJO);
  if (pies(j) <= 8 * T && j.x > CINTA) return DER;
  // Se cayó al pasillo de abajo, o arrancó pasado los escalones: vuelve a subir desde el pie, sin saltar antes de llegar.
  if (j.piso && pies(j) > 10 * T && j.x > 11 * T) vuelve.add(j); else if (j.x <= ESCALON + 4 || pies(j) <= 10 * T) vuelve.delete(j);
  if (vuelve.has(j)) return anda(ESCALON);
  if (pies(j) > 10 * T && j.x > 13 * T) return 0;
  return j.x > 9 * T ? DER | pulso(m, SALTAR) : anda(ESCALON);
};
/** Va al botón cuando ya hay alguien arriba para pasar; antes, espera al lado de la cinta. */
export const sostener = (m: Mundo, anda: (x: number) => number): number => anda(m.jugadores.some((q) => vivo(q) && enCinta(q)) ? BOTON : AL_LADO);
export const despierto: Tramo = (m, j, e: Equipo) => {
  const gente = e.gente(m), anda = (x: number) => e.pasar(m, j, x), suyos = e.suyos(m);
  // Ya quedó abierto: los que faltan pasan por arriba, que la cinta ayuda, y los que pasaron no vuelven a buscarlos.
  if (m.botones.some((b) => b.fijo && b.activo)) {
    if (j.x < PUERTA) return porArriba(m, j, anda);
    return gente.length && gente.every((q) => q.x < PUERTA) ? anda(FIJO - turno(j, suyos.filter((q) => q.x > PUERTA), 1e6) * 14) : null;
  }
  if (j.x > PUERTA) return porArriba(m, j, anda);
  const cuida = gente.some((q) => q.x < 5 * T + 8), arriba = gente.some((q) => q.x > 8 * T + 8);
  if (!cuida && !arriba && !suyos.some((q) => q.x > 9 * T)) return null;
  if (!cuida && arriba && e.toma('boton', j, [...suyos].filter((q) => pies(q) > 10 * T && q.x < CINTA).sort((p, q) => p.x - q.x))) return sostener(m, anda);
  return porArriba(m, j, anda);
};
