// Ayudas para los bots: caminar, juntarse, subirse a otro, patear. Los planes de cada nivel están en `planes/`.
import { DER, ENTRAR, IZQ, Jugador, Mundo, SALTAR, SOLIDOS, T } from '../game/src/sim/mundo';

/** Qué teclas aprieta cada uno. */
export type Bot = (m: Mundo, j: Jugador, i: number) => number;
/** Lo que hacen todos hasta que pasa algo. */
export interface Etapa { bot: Bot; hasta: (m: Mundo) => boolean }
export const pulso = (m: Mundo, tecla: number) => (m.tick % 2 ? tecla : 0);
/** Camina hacia `s`; salta obstáculos, pozos, tiros y lo que haya que juntar; espera los pisos frágiles. */
export const ir = (m: Mundo, j: Jugador, s: 1 | -1): number => {
  const celda = (x: number, y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.';
  const firme = (c: string) => SOLIDOS.includes(c);
  const adelante = s > 0 ? j.x + j.w + 3 : j.x - 4, pies = j.y + j.h;
  const caja = { x: s > 0 ? j.x + j.w : j.x - 3, y: j.y, w: 3, h: j.h };
  const choca = (b: { x: number; y: number; w: number; h: number }) => caja.x < b.x + b.w && b.x < caja.x + caja.w && b.y < pies && j.y < b.y + b.h;
  const frente = celda(adelante, pies - 2), espina = celda(adelante + s * 5, pies - 2) === '^', abajo = celda(adelante, pies + 2);
  if (abajo === '~' && firme(celda(s > 0 ? j.x + j.w - 1 : j.x, pies + 2)) && m.pisos.some((p) => p.t && Math.abs(p.x - j.x) < 7 * T)) return 0;
  const junta = (o: { x: number; y: number }) => Math.abs(o.x - j.x) < 20 && o.y < j.y - 4;
  let pozo = true;
  for (let y = pies + 2; y < m.alto; y += T) if (celda(adelante, y) !== '.') pozo = false;
  const tiro = m.tiros.some((t) => (t.x - j.x) * -t.dir > 0 && Math.abs(t.x - j.x) < 42 && t.y < pies && t.y > j.y - 4);
  const salta = m.bloques.some(choca) || m.ladrillos.some(choca) || m.canones.some(choca) || firme(frente) || espina || pozo || tiro
    || m.prohibidos.some((p) => p.x > j.x === s > 0 && Math.abs(p.x - j.x) < 22 && p.y < pies && p.y > j.y)
    || (m.farol.de < 0 && junta(m.farol)) || m.semillas.some(junta);
  const cargado = m.jugadores.some((q) => !q.dentro && q.y + q.h === j.y && q.x < j.x + j.w && j.x < q.x + q.w);
  // Un compañero en el aire justo encima cortaría el salto.
  const techo = m.jugadores.some((q) => q !== j && !q.dentro && !q.muerto && !q.piso && q.y < j.y && q.y > j.y - 4 * T && Math.abs(q.x - j.x) < 20);
  if ((cargado || techo) && (espina || pozo)) return 0;
  return (s > 0 ? DER : IZQ) | (salta ? pulso(m, SALTAR) : 0);
};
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
export const hacia = (j: Jugador, x: number, margen = 1) => (j.x < x - margen ? DER : j.x > x + margen ? IZQ : 0);
/** Lugar de cada uno sobre un botón ancho que empieza en la casilla `c`. */
export const lugar = (c: number, i: number) => c * T + 2 + i * 13;
/** Camina hasta el lugar `x` saltando lo que haya en el medio. */
export const llegar = (m: Mundo, j: Jugador, x: number) => (j.x < x - 1 ? ir(m, j, 1) : hacia(j, x));
/** Va hasta `x` pasando por encima de los compañeros que tenga adelante. */
export const pasar = (m: Mundo, j: Jugador, x: number): number => {
  if (Math.abs(j.x - x) <= 1) return 0;
  const s = j.x < x ? 1 : -1, tapa = m.jugadores.some((q) => q !== j && !q.dentro && !q.muerto && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 17
    && q.y < j.y + j.h && j.y < q.y + q.h);
  return ir(m, j, s) | (tapa ? pulso(m, SALTAR) : 0);
};
/** Quien quedó parado sobre un compañero se baja. */
export const bajarse = (m: Mundo, j: Jugador) => (m.jugadores.some((q) => q !== j && !q.dentro && !q.muerto && j.y + j.h === q.y && j.x < q.x + q.w
  && q.x < j.x + j.w) ? IZQ : 0);
/** Busca al bicho más cercano y lo pisa. */
export const cazar = (m: Mundo, j: Jugador): number => {
  const b = [...m.bichos].sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x))[0];
  if (!b) return 0;
  const d = b.x - j.x;
  // Si va a caer pegado, pero no encima, se aparta.
  if (!j.piso) return j.vy > 2 && Math.abs(d) > 15 && Math.abs(d) < 32 ? hacia(j, j.x - d) : hacia(j, b.x);
  // Espera del otro lado del escalón hasta que el bicho se aleje.
  const escalon = m.nivel.mapa[Math.floor((j.y + 12) / T)][Math.floor((d > 0 ? j.x + j.w + 4 : j.x - 5) / T)] === '#';
  if (escalon && Math.abs(d) < 5 * T) return 0;
  if (Math.abs(d) < 32) return pulso(m, SALTAR) | hacia(j, b.x);
  // Si viene hacia acá, conviene esperarlo quieto.
  return Math.abs(d) < 4 * T && b.dir * d < 0 ? 0 : ir(m, j, d > 0 ? 1 : -1);
};
/** El de más adelante se queda en `x`, sobre el botón, y los demás lo alcanzan. */
export const sostener = (m: Mundo, j: Jugador, x: number) => (j === [...m.jugadores].sort((a, b) => b.x - a.x)[0] ? hacia(j, x) : j.x < x ? DER : 0);
export const lleva = (m: Mundo, j: Jugador) => m.jugadores.some((q) => !q.dentro && q.y + q.h === j.y && q.x < j.x + j.w && j.x < q.x + q.w);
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
/** Se sube encima de `abajo`, que espera quieto. */
export const montar = (m: Mundo, j: Jugador, abajo: Jugador): number => {
  if (j.vy > 0 && j.y + j.h <= abajo.y) return hacia(j, abajo.x);
  return Math.abs(abajo.x - j.x) > 26 ? pasar(m, j, abajo.x) : hacia(j, abajo.x) | pulso(m, SALTAR);
};
export const encima = (j: Jugador, abajo: Jugador) => j.piso && j.y + j.h === abajo.y && Math.abs(j.x - abajo.x) < 12;
/** El plan de cada nivel; el que es un tablero lo juega el bot de `encastrador.ts`. */
export type Planes = Record<string, Etapa[] | 'tablero'>;
/** Se queda quieto. */
export const nada: Bot = () => 0;
