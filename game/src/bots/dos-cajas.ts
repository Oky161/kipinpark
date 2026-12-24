// "Un tuki y dos cajas", un personaje para todos: la pared se abre con una caja en el botón, y una queda adentro de la puerta mientras viene la otra.
import type { Mundo } from '../sim/mundo';
import type { Caja } from '../sim/tipos';
import { alPortal, ir, pulso } from './andar';
import { Hace, mirando } from './compartido';
import { DER, IZQ, SALTAR, T } from './equipo';

/** Qué caja va, desde dónde alcanza, dónde queda y hasta dónde sirve: si se pasa, la trae para atrás. */
interface Viaje { caja: 0 | 1; desde: number; en: number; hasta: number }
const viaje = (caja: 0 | 1, desde: number, en: number, hasta = 99): Viaje => ({ caja, desde: desde * T, en: en * T, hasta: hasta * T });
const VIAJES = [viaje(1, 11, 12.5), viaje(0, 8.3, 8.6, 9.8), viaje(1, 15.4, 17, 17.8), viaje(0, 13.4, 13.6), viaje(1, 24.6, 25), viaje(0, 20.3, 20.5, 21.8)];
/** Por cuál van. */
const van = new WeakMap<Caja, number>();

export const dosCajas: Hace = (real) => {
  const m = mirando(real), j = m.jugadores[0], clave = m.bloques[0];
  let k = van.get(clave) ?? 0;
  const empujando = (b: Caja) => j.piso && j.y + j.h > b.y + 2 && Math.abs(b.x - j.x - j.w) < 4;
  // Una persona tira para atrás con la caja donde ya sirve: eso también es terminar.
  const lista = (v: Viaje) => { const b = m.bloques[v.caja]; return b.x <= v.hasta && (b.x >= v.en || (b.x >= v.desde && empujando(b) && m.mandos.some((q) => q.ya & IZQ))); };
  // La última se pasó del botón después de darla por puesta.
  const fin = VIAJES[VIAJES.length - 1], puesta = m.bloques[fin.caja].x;
  if (k === VIAJES.length && j.x < 26 * T && (puesta > fin.hasta || puesta < fin.desde)) k--;
  while (k < VIAJES.length && lista(VIAJES[k])) k++;
  van.set(clave, k);
  if (k === VIAJES.length) return m.farol.de < 0 || j.x < m.portal.x - 6 ? ir(m, j, 1) : j.x > m.portal.x + 10 ? ir(m, j, -1) : alPortal(m, j);
  const v = VIAJES[k], b = m.bloques[v.caja], otra = m.bloques[1 - v.caja], s = b.x > v.hasta ? -1 : 1;
  const detras = s > 0 ? j.x + j.w <= b.x + (j.y + j.h > b.y ? 1 : -3) : j.x >= b.x + b.w - (j.y + j.h > b.y ? 1 : -3), d = detras ? s : -s;
  const tapa = (c: Caja) => j.piso && j.y + j.h > c.y + 2 && (d > 0 ? c.x >= j.x + j.w - 1 && c.x - j.x - j.w < 4 : c.x + c.w <= j.x + 1 && j.x - c.x - c.w < 4);
  // Contra una caja que hay que pasar, primero el salto: caminando se la llevaría.
  return tapa(otra) || (!detras && tapa(b)) ? pulso(m, SALTAR) : d > 0 ? DER : IZQ;
};
