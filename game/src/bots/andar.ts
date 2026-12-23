// Cómo se mueve un bot: caminar, saltar lo que haya, pasar por encima de otro y montarse. Lo usan los bots de la sala y los de las pruebas.
import { DER, IZQ, Jugador, Mundo, SALTAR, SOLIDOS, T } from '../sim/mundo';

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
/** Patea la pelota `q` hacia `s`: primero se pone del otro lado. */
export const patear = (m: Mundo, j: Jugador, q: { x: number; w: number; vy: number }, s: 1 | -1): number => {
  const d = (q.x + q.w / 2 - j.x - j.w / 2) * s;
  if (d > 0) return ir(m, j, s);
  // Está del lado equivocado: la pasa por arriba.
  return ir(m, j, s > 0 ? -1 : 1) | (Math.abs(d) < 34 ? pulso(m, SALTAR) : 0);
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
export const lleva = (m: Mundo, j: Jugador) => m.jugadores.some((q) => !q.dentro && q.y + q.h === j.y && q.x < j.x + j.w && j.x < q.x + q.w);
/** Se sube encima de `abajo`, que espera quieto. */
export const montar = (m: Mundo, j: Jugador, abajo: Jugador): number => {
  if (j.vy > 0 && j.y + j.h <= abajo.y) return hacia(j, abajo.x);
  return Math.abs(abajo.x - j.x) > 26 ? pasar(m, j, abajo.x) : hacia(j, abajo.x) | pulso(m, SALTAR);
};
export const encima = (j: Jugador, abajo: Jugador) => j.piso && j.y + j.h === abajo.y && Math.abs(j.x - abajo.x) < 12;
