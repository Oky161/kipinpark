// "Aterrizar antes de dormir": un grupo cruza de repisa en repisa y el otro se queda pisando la primera, que sostiene el puente, hasta que queda fijo. Hacen el papel que la persona no toma.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, pulso } from './andar';
import { pies } from './comun';
import { despierto, queda } from './dormidos';
import { acompana, DER, Equipo, IZQ, Juega, SALTAR, T, vivo } from './equipo';

/** La primera repisa, el puente y la otra orilla: dónde empieza y a qué altura está cada uno. */
const REPISA = 12 * T, PUENTE = 25 * T;
export const OTRA = 36 * T;
/** Pasos quieta en la repisa para entender que se queda a sostenerla: más de una vuelta de turnos. */
const SOSTIENE = 600;
export const grupo = (m: Mundo, j: Jugador): number => +(m.jugadores.indexOf(j) >= Math.ceil(m.jugadores.length / 2));
export const fijo = (m: Mundo): boolean => m.botones.some((b) => b.fijo && b.activo);
export const enRepisa = (q: Jugador): boolean => q.piso && q.x > REPISA - 12 && q.x < 19 * T && pies(q) <= 13 * T;
/** Vuela hasta `x` y se posa a la altura `y`, sin salir si el turno no alcanza. */
export const aLaRepisa = (m: Mundo, j: Jugador, x: number, y: number): number => {
  if (!despierto(m, j) || j.muerto) return 0;
  // El que se cayó vuelve de repisa en repisa.
  if (x > 20 * T && j.x < 11 * T) return aLaRepisa(m, j, 14 * T, 13 * T);
  const d = Math.abs(x - j.x), suelo = (dx: number) => m.nivel.mapa.slice(Math.floor((pies(j)) / T)).some((f) => (f[Math.floor((j.x + dx) / T)] ?? '.') !== '.');
  // Por el suelo va hasta el borde; si alguien duerme adelante, lo pasa por arriba.
  if (d > 5 * T && x > j.x && suelo(6) && suelo(14)) return DER | (m.jugadores.some((q) => q !== j && q.x > j.x && q.x - j.x < 17 && Math.abs(q.y - j.y) < 14) ? pulso(m, SALTAR) : 0);
  if (j.piso && d > 2 * T && queda(m) < d + 30) return 0;
  // Quedó debajo de la repisa: sale por la izquierda y sube.
  if (pies(j) > y + 2 && j.x > x - 34 && d < 6 * T) return j.piso && queda(m) < 225 ? 0 : (j.x > x - 18 ? IZQ : 0) | (j.y > y - 30 && j.vy > -0.33 ? pulso(m, SALTAR) : 0);
  // Llega por arriba y recién ahí baja.
  const alto = d > 10 ? y - 30 : y - 14;
  return (d < 3 ? 0 : hacia(j, x)) | (!(j.piso && d < 4 * T) && j.y > alto && j.vy > -0.33 ? pulso(m, SALTAR) : 0);
};
/** De repisa en repisa hasta la otra orilla. */
export const alFinal = (m: Mundo, j: Jugador): number => (j.x < 11 * T ? aLaRepisa(m, j, 14 * T, 13 * T) : j.x < 24 * T ? aLaRepisa(m, j, 27 * T, 8 * T) : aLaRepisa(m, j, 37 * T, 13 * T));

/** Un lugar libre en lo que empieza en `x`: el primero que nadie pisa. */
const lugar = (m: Mundo, j: Jugador, x: number, cuantos: number, y: number): number => {
  const ocupa = m.jugadores.filter((q) => q !== j && vivo(q) && q.piso && pies(q) <= y), mio = m.jugadores.indexOf(j);
  const lugares = Array.from({ length: cuantos }, (_, i) => x + 3 + ((i + mio) % cuantos) * 14);
  return lugares.find((v) => !ocupa.some((q) => Math.abs(q.x - v) < 13)) ?? lugares[0];
};
/** Va a la primera repisa y, una vez parado, no se mueve. */
const sostener = (m: Mundo, j: Jugador, e: Equipo): number => (enRepisa(j) && !e.sobre(m, j) ? 0 : aLaRepisa(m, j, lugar(m, j, REPISA, 8, 13 * T), 13 * T));

export const aterrizar: Juega = (m, j, e) => {
  const gente = e.gente(m), g = grupo(m, j);
  if (j.x > OTRA - 10 && j.piso) {
    if (!fijo(m)) return hacia(j, OTRA + 2);
    // Hacen lugar para los que faltan: hay poco piso, y al correrse alguno toca la lámpara.
    if (!m.abierto && (gente.some((q) => q.x < OTRA - 10) || m.farol.de < 0)) return hacia(j, m.portal.x + 18);
    return acompana(m, j, e);
  }
  // Saltó por arriba de los que duermen, con la lámpara o con el portal abierto: sigue para adelante.
  if (fijo(m) && j.x > OTRA + T && (m.farol.de === j.id || m.abierto)) return m.portal.x > j.x + 2 ? DER : 0;
  if (fijo(m)) return alFinal(m, j);
  // Qué grupo cruza: el de la primera persona que sigue de largo; si se quedan todas quietas en la repisa, el otro.
  const pasa = gente.find((q) => q.x > 19 * T + 8);
  if (pasa && !e.tareas.has('cruza')) e.tareas.set('cruza', grupo(m, pasa));
  if (!e.tareas.has('cruza') && gente.length && gente.every((q) => enRepisa(q) && e.quieto(q) > SOSTIENE)) {
    const libre = [1, 0].find((k) => !gente.some((q) => grupo(m, q) === k) && e.suyos(m).some((q) => grupo(m, q) === k));
    e.tareas.set('cruza', libre ?? 1);
  }
  if (gente.some((q) => q.x > 9 * T)) e.tareas.set('sale', 1);
  if (!e.tareas.has('sale')) return e.pasar(m, j, e.lugarLibre(m, 7.5 * T, e.suyos(m).indexOf(j), 14));
  if (e.tareas.get('cruza') !== g) return sostener(m, j, e);
  // El puente aparece recién con alguien en la repisa.
  const otro = m.jugadores.some((q) => q !== j && enRepisa(q) && grupo(m, q) !== g), mias = gente.filter((q) => grupo(m, q) === g && !(enRepisa(q) && e.quieto(q) > SOSTIENE));
  if (j.x < 20 * T) return enRepisa(j) && !otro ? 0 : aLaRepisa(m, j, lugar(m, j, PUENTE, 5, 8 * T), 8 * T);
  const sigue = !mias.length || mias.some((q) => q.x > 30 * T + 8);
  return j.piso && !sigue ? 0 : j.x < 24 * T || (!j.piso && j.x < 30 * T && !sigue) ? aLaRepisa(m, j, lugar(m, j, PUENTE, 5, 8 * T), 8 * T) : aLaRepisa(m, j, OTRA + 4, 13 * T);
};
