// Ayudas para los bots: caminar, juntarse, subirse a otro, patear. Los planes de cada nivel están en `planes/`.
import { pulso, ir, hacia, lugar, llegar, pasar, bajarse, cazar, lleva, montar, encima } from '../game/src/bots/andar';
import { DER, ENTRAR, IZQ, Jugador, Mundo, SALTAR, T } from '../game/src/sim/mundo';

export { pulso, ir, hacia, lugar, llegar, pasar, bajarse, cazar, lleva, montar, encima };

/** Qué teclas aprieta cada uno. */
export type Bot = (m: Mundo, j: Jugador, i: number) => number;
/** Lo que hacen todos hasta que pasa algo. */
export interface Etapa { bot: Bot; hasta: (m: Mundo) => boolean }
/** Va a la derecha y, con el portal abierto, vuelve hasta él y entra. */
export const avanzar: Bot = (m, j) => {
  if (j.dentro) return 0;
  if (m.abierto) {
    const d = m.portal.x + 2 - j.x;
    if (Math.abs(d) < 8) return pulso(m, ENTRAR);
    if (d < 0) return ir(m, j, -1);
  }
  // Portal atrás: los que no llevan el farol pasan primero para no taparlo.
  if (!m.abierto && m.farol.de >= 0 && !m.semillas.length && m.portal.x < m.jugadores.find((q) => q.id === m.farol.de)!.x) {
    if (m.farol.de === j.id) return m.jugadores.every((q) => q === j || q.x < m.portal.x) ? ir(m, j, -1) : 0;
    const detras = m.jugadores.filter((q) => q.id !== m.farol.de && q.x > j.x).length;
    return j.x > m.portal.x - 20 - detras * 13 ? ir(m, j, -1) : 0;
  }
  // La lámpara quedó atrás de todos: vuelve el más cercano.
  if (m.farol.de < 0 && !m.semillas.length && m.jugadores.every((q) => q.x > m.farol.x + 2))
    return j === [...m.jugadores].sort((a, b) => a.x - b.x)[0] ? ir(m, j, -1) : 0;
  return ir(m, j, 1);
};
export const fin: Etapa = { bot: avanzar, hasta: (m) => m.fase === 'victoria' };
/** El de más adelante se queda en `x`, sobre el botón, y los demás lo alcanzan. */
export const sostener = (m: Mundo, j: Jugador, x: number) => (j === [...m.jugadores].sort((a, b) => b.x - a.x)[0] ? hacia(j, x) : j.x < x ? DER : 0);
/** Pasa de a uno sobre el bicho del pozo que empieza en el escalón `c` y termina en `fin`; con `rebota`, usándolo de resorte. */
export const saltarBicho = (c: number, fin: number, rebota: boolean): Bot => (m, j, i) => {
  if (j.x >= fin * T) return j.x < (fin + 0.3) * T + i * 13 ? DER : 0;
  if (m.jugadores.some((q) => q !== j && q.x > (c - 1) * T && q.x < fin * T)
    || j !== [...m.jugadores].filter((q) => q.x < c * T + 1).sort((a, b) => b.x - a.x - (lleva(m, b) ? 500 : 0) + (lleva(m, a) ? 500 : 0))[0]
      && j.x < c * T + 1) return 0;
  const b = m.bichos.find((q) => q.x > c * T && q.x < fin * T)!, d = b.x - j.x;
  if (j.x < c * T + 1) return ir(m, j, 1);
  if (j.x < (c + 1) * T && j.piso) return d > 22 && d < 36 && b.dir < 0 && m.tick % 2 ? SALTAR | DER : 0;
  if (!rebota) return ir(m, j, 1);
  return SALTAR | ((j.vy < 0 && j.y < 9 * T && j.x > (fin - 2.6) * T) || j.y < 7 * T - 10 && j.x > (fin - 2) * T ? DER : hacia(j, b.x));
};
/** El dueño de la caja pasa por encima de los demás y la empuja; el resto espera. */
export const empujaSolo = (m: Mundo, j: Jugador, dueno: number, desde: number) =>
  (j.id !== dueno ? 0 : j.x < desde * T ? ir(m, j, 1) | (m.jugadores.some((q) => q !== j && q.x > j.x && q.x - j.x < 16) ? pulso(m, SALTAR) : 0) : DER);
/** Frena antes de un rayo prendido o por prenderse. */
export const rayos = (b: Bot): Bot => (m, j, i) => {
  const r = m.rayos.find((q) => q.x >= j.x + j.w && q.x - j.x - j.w < 8);
  if (r && (r.canal ? r.e === 2 : m.tick % (r.prendido + r.apagado) > r.apagado - 34)) return 0;
  return b(m, j, i);
};
/** Todos suben por la corriente de aire: uno sostiene el botón de abajo en `b` y otro el de arriba en `c`. */
export const ventilador = (b: number, c: number, borde: number): Etapa[] => [
  { bot: (m, j, i) => (i ? (j.x < (c - 1) * T + i * 13 ? ir(m, j, 1) : 0) : llegar(m, j, b * T + 4)),
    hasta: (m) => m.jugadores.slice(1).every((j) => j.piso && j.x > borde * T) && m.jugadores.slice(1).some((j) => Math.abs(j.x - c * T - 6) < 14) },
  { bot: (_m, _j, i) => (i ? 0 : DER), hasta: (m) => m.jugadores[0].piso && m.jugadores[0].x > borde * T }];
/** Patea la pelota `q` hacia `s`: primero se pone del otro lado. */
export const patear = (m: Mundo, j: Jugador, q: { x: number; w: number; vy: number }, s: 1 | -1): number => {
  const d = (q.x + q.w / 2 - j.x - j.w / 2) * s;
  if (d > 0) return ir(m, j, s);
  // Está del lado equivocado: la pasa por arriba.
  return ir(m, j, s > 0 ? -1 : 1) | (Math.abs(d) < 34 ? pulso(m, SALTAR) : 0);
};
export const tiene = (m: Mundo, da: string) => m.jugadores.filter((j) => m.poder(j) === da);
/** Suelta lo que lleva si no es `sirve`. */
export const dejar = (m: Mundo, j: Jugador, sirve: string[]) => (m.poder(j) && !sirve.includes(m.poder(j)!) ? pulso(m, ENTRAR) : 0);
/** En fila hasta `x`, el último del arreglo adelante. */
export const filaEn = (m: Mundo, j: Jugador, i: number, x: number) => pasar(m, j, x - (m.jugadores.length - 1 - i) * 13);
/** El plan de cada nivel; el que es un tablero lo juega el bot de `encastrador.ts`. */
export type Planes = Record<string, Etapa[] | 'tablero'>;
/** Se queda quieto. */
export const nada: Bot = () => 0;
