// "De espaldas en la cinta": dos cajas que empujan todos menos uno, mientras ese uno frena al fantasma mirándolo. Con la segunda, viaja de espaldas en la cinta de arriba.
import type { Fantasma } from '../sim/tipos';
import type { Jugador, Mundo } from '../sim/mundo';
import { ANCHO_VISTA } from '../sim/constantes';
import { contacto } from '../sim/sistemas/bloques';
import { hacia, pasar, pulso } from './andar';
import { arrimado, pies, Propio } from './comun';
import { DER, Equipo, IZQ, Juega, SALTAR, T, vivo } from './equipo';

type Tramo = NonNullable<Propio['antes']>;
/** Los pisos finos por los que se sube a la cinta, dónde empieza ella y dónde termina. */
const SUBE = 41 * T, CINTA = 43 * T, BAJA = 57 * T;
export const enCinta = (q: Jugador) => q.x > SUBE - T && q.x < 59 * T && pies(q) <= 8 * T;
/** Sube a la cinta y se deja llevar sin darle la espalda al fantasma. */
export const viajar = (m: Mundo, j: Jugador): number => {
  if (j.x > CINTA && pies(j) < 8 * T) return j.x > BAJA || j.dir < 0 ? 0 : IZQ;
  // Trepa pegado a la cinta y mirando para atrás; recién arriba se corre, apenas lo que falta para pisarla.
  if (pies(j) <= 6 * T) return DER;
  const falta = CINTA - j.w - 2 - j.x;
  if (falta < -1) return IZQ;
  if (falta > 9) return falta > T ? pasar(m, j, j.x + falta) : DER;
  return j.dir > 0 ? (falta > 3 ? DER : IZQ) : pulso(m, SALTAR);
};
const mira = (j: Jugador, f: Fantasma) => (f.x - j.x) * j.dir > 0 && Math.abs(f.x - j.x) < ANCHO_VISTA - 8;
/** Desde cuándo está quieto cada uno: solo el que ya lleva un rato así se da vuelta. */
const quietos = new WeakMap<Jugador, number>();
/** Un bot que no tiene nada que hacer mira al fantasma que nadie está mirando. */
export const vigila = (juega: Juega): Juega => (m, j, e) => {
  const pide = juega(m, j, e), desde = quietos.get(j) ?? m.tick;
  quietos.set(j, pide || !j.piso || desde > m.tick ? m.tick : desde);
  const listo = (q: Jugador) => m.tick - (quietos.get(q) ?? m.tick) > 20;
  if (pide || m.abierto || !listo(j)) return pide;
  const suyo = [...e.tareas].find(([k, id]) => k.startsWith('mira') && id === j.id)?.[0];
  for (const f of m.fantasmas) {
    const s = f.x > j.x ? 1 : -1;
    if (m.jugadores.some((q) => q !== j && vivo(q) && mira(q, f)) || (suyo && suyo !== `mira${s}`)) continue;
    if (e.toma(`mira${s}`, j, e.suyos(m).filter((q) => listo(q) && e.tareas.get(`mira${-s}`) !== q.id))) return j.dir === s ? 0 : s > 0 ? DER : IZQ;
  }
  return 0;
};
/** Pasos que siguen empujando después de que la persona afloja. */
const SIGUE = 30;
/** Alguien se quedó mirando para atrás o ya va por la cinta: los demás empujan. Si las personas empujan, eso lo hace un bot. */
export const conEspalda: Tramo = (m, j, e) => {
  const [uno, dos] = m.bloques, [a, f] = ['a', 'f'].map((c) => m.botones.find((b) => b.canal === c)!), gente = e.gente(m), primera = !a.activo, caja = primera ? uno : dos;
  if (caja.y + caja.h > 10 * T) return null;
  // La segunda sigue hasta el pozo: por arriba no se la pasa.
  if (f.activo) return enCinta(j) ? (j.dir < 0 ? 0 : IZQ) : j.x < caja.x ? arrimado(m, j, e, caja, 1) : null;
  const cuida = gente.some((q) => (primera ? q.dir < 0 && e.quieto(q) > 45 && q.x < caja.x : enCinta(q))), empujan = gente.some((q) => contacto(m, caja, 1, 3).includes(q) && e.teclas(q.id) & DER), mio = primera ? 'cuida' : 'viaja';
  const clave = `empujan${mio}`;
  if (cuida || empujan) e.tareas.set(clave, m.tick);
  const sigue = m.tick - (e.tareas.get(clave) ?? -SIGUE) < SIGUE;
  if (cuida) e.tareas.delete(mio);
  else if ((sigue || e.tareas.has(mio)) && e.toma(mio, j, e.suyos(m).sort((p, q) => (primera ? p.x - q.x : Math.abs(p.x - SUBE) - Math.abs(q.x - SUBE))))) return primera ? atras(m, j, e, caja.x) : viajar(m, j);
  if (!sigue) return null;
  // La persona ya va por la cinta: baja, que para empujar hacen falta todos.
  if (cuida && enCinta(j)) return IZQ;
  // Una persona quieta en el medio, con lugar adelante: por arriba.
  const quieta = gente.find((q) => q.x > j.x && q.x - j.x < 20 && e.quieto(q) > 10 && pies(q) === pies(j)), lugar = caja.x - m.jugadores.filter((q) => vivo(q) && quieta && q.x >= quieta.x && q.x < caja.x).reduce((t, q) => t + q.w + 1, 0);
  return quieta && lugar - quieta.x > j.w ? e.pasar(m, j, caja.x - j.w - 1) : arrimado(m, j, e, caja, 1);
};
/** Atrás de todos los que empujan, mirando para el otro lado. */
const atras = (m: Mundo, j: Jugador, e: Equipo, caja: number): number => {
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  const ultimo = Math.min(caja - 60, ...m.jugadores.filter((q) => q !== j && vivo(q) && caja - q.x < 9 * T && q.x > j.x - 2 * T).map((q) => q.x - 18));
  return j.x > ultimo + 6 ? e.pasar(m, j, ultimo) : !j.piso ? IZQ : j.dir < 0 ? 0 : IZQ;
};
