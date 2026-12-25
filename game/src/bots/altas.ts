// "Dos paredes altas": la lámpara se alcanza con un hombro y al portal se sube por la caja, que lleva la persona.
import type { Jugador, Mundo } from '../sim/mundo';
import { ir, pasar, pulso } from './andar';
import { pies, Propio } from './comun';
import { DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';
import { turno, va } from './salas';

type Tramo = NonNullable<Propio['antes']>;
/** La pared del portal, la de la lámpara, lo alto de las dos y el fondo de los pozos. */
const IZQUIERDA = 7 * T, DERECHA = 33 * T, ALTO = 8 * T, FONDO = 12 * T;
/** Dónde se para el que hace de escalón. */
export const ESCALON = DERECHA - 13;
export const enElPortal = (q: Jugador) => pies(q) <= ALTO && q.x < IZQUIERDA;
export const enEscalon = (q: Jugador) => !!q.piso && pies(q) === FONDO && Math.abs(q.x - ESCALON) < 4;
export const enElPozo = (q: Jugador) => q.x > 22 * T && pies(q) > 9 * T;
export const cajaPuesta = (m: Mundo) => m.bloques[0].x <= IZQUIERDA + 1 && m.bloques[0].y >= 11 * T;
/** Del pozo derecho a la plataforma del medio, saltando desde afuera del borde; `null` si ya no está ahí. */
export const alMedio = (m: Mundo, j: Jugador): number | null => {
  if (j.x < 22 * T || pies(j) <= 9 * T) return null;
  if (!j.piso) return pies(j) <= 9 * T + 6 || j.x > 27 * T ? IZQ : 0;
  return j.x < 26 * T + 4 ? DER : j.x > 27 * T ? pasar(m, j, 26 * T + 8) : pulso(m, SALTAR);
};
/** A la lámpara, desde arriba del que hace de escalón. */
export const porElEscalon = (m: Mundo, j: Jugador, base: Jugador): number => {
  if (pies(j) <= ALTO && j.x > DERECHA - 14) return pasar(m, j, m.farol.x);
  if (!j.piso) return pies(j) > base.y ? 0 : DER;
  if (pies(j) <= base.y && j.x > base.x - 12) return DER | pulso(m, SALTAR);
  return j.x > base.x - 30 && j.x < base.x - 16 ? DER | pulso(m, SALTAR) : pasar(m, j, base.x - 22);
};
/** Del medio o del pozo izquierdo hasta el portal, por la caja. */
export const porLaCajaAlta = (m: Mundo, j: Jugador): number => alMedio(m, j) ?? (j.x > 14 * T || (j.x > 9.5 * T && pies(j) === FONDO) ? pasar(m, j, 9 * T) : pies(j) <= m.bloques[0].y || !j.piso ? IZQ | (j.x < 9 * T ? pulso(m, SALTAR) : 0) : ir(m, j, -1));

export const paredesAltas: Tramo = (m, j, e: Equipo) => {
  const vivos = m.jugadores.filter(vivo), gente = e.gente(m), suyos = e.suyos(m), b = m.bloques[0], lleva = m.farol.de === j.id;
  if (enElPortal(j)) return m.abierto ? null : lleva ? pasar(m, j, m.portal.x + 2) : va(m, j, e, 4 * T - turno(j, suyos.filter(enElPortal), 1e6) * 12);
  if (cajaPuesta(m) && m.farol.de >= 0) {
    // De a uno, y después de la persona; quien trae la lámpara no espera.
    const faltan = suyos.filter((q) => !enElPortal(q));
    if (lleva || (gente.every(enElPortal) && turno(j, faltan, 0) === 0)) return j.piso && e.sobre(m, j) && pies(j) > b.y ? e.despejar(m, j) : porLaCajaAlta(m, j);
    return alMedio(m, j) ?? va(m, j, e, (pies(j) > 9 * T ? 10 * T : 16 * T) + turno(j, faltan, 0) * 13);
  }
  if (m.farol.de < 0) {
    const abajo = gente.filter((q) => q.x > 26 * T && pies(q) > 9 * T), base = vivos.find(enEscalon);
    // Se quedó contra la pared: sube uno. Se quedó un poco antes: uno le hace de escalón.
    if (abajo.some((q) => enEscalon(q) && e.quieto(q) > 8) || e.tareas.has('sube') && base && gente.includes(base)) {
      if (e.toma('sube', j, [...suyos].sort((p, q) => q.x - p.x))) return j.x < 26 * T ? va(m, j, e, 29 * T) : base ? porElEscalon(m, j, base) : 0;
    } else if (abajo.some((q) => q.x < ESCALON - 4 && q.piso && e.quieto(q) > 4) || gente.some((q) => e.quieto(q) > 120) || e.tareas.has('escalon')) {
      if (e.toma('escalon', j, [...suyos].sort((p, q) => q.x - p.x))) return e.sobre(m, j) && j.piso && Math.abs(j.x - ESCALON) > 20 ? e.despejar(m, j) : Math.abs(j.x - ESCALON) < 2 ? 0 : pasar(m, j, ESCALON);
    }
    // Los demás no bajan, que en el pozo estorban.
    return pies(j) > 9 * T ? null : e.seguir(m, j, 0, 22 * T, 22 * T);
  }
  // La caja va para la izquierda: nadie adelante. Cuando ya cayó, esperan en el medio.
  if (b.y > ALTO) return alMedio(m, j) ?? (pies(j) > 9 * T ? va(m, j, e, j.x < b.x ? b.x + 3 * T : 13 * T) : va(m, j, e, 17 * T + turno(j, suyos.filter((q) => pies(q) <= 9 * T), 0) * 13));
  return va(m, j, e, DERECHA - 13 - turno(j, suyos, 1e6) * 13);
};
