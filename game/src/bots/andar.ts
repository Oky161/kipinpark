// Cómo se mueve un bot: caminar, saltar lo que haya, pasar por encima de otro y montarse. Lo usan los bots de la sala y los de las pruebas.
import { BAJAR, CINTAS, DER, IZQ, Jugador, Mundo, SALTAR, SOLIDOS, T } from '../sim/mundo';
import type { Caja } from '../sim/tipos';
import { toca } from '../sim/geometria';
import { campana } from '../sim/sistemas/farol';

export const pulso = (m: Mundo, tecla: number) => (m.tick % 2 ? tecla : 0);
/** Quiere seguir para la derecha y está sobre un piso fino que cierra un pozo: se deja caer, con el rayo apagado. Entre qué casillas está el pozo. */
export const soltarse = (m: Mundo, j: Jugador, pide: number, de: number, a: number): number => {
  const abajo = (x: number) => m.nivel.mapa[Math.floor((j.y + j.h + 2) / T)]?.[Math.floor(x / T)] === '-';
  if (!(pide & DER) || j.x < de * T || j.x + j.w > a * T) return pide;
  // Cayendo no deja apretado saltar: rebotaría en el piso fino de abajo.
  if (!j.piso) return pide & ~SALTAR;
  if (!abajo(j.x) || !abajo(j.x + j.w - 1)) return pide;
  return m.rayos.some((r) => r.e && r.x >= de * T && r.x < a * T) ? 0 : pulso(m, BAJAR);
};
/** Entra al portal, que es con saltar: solo si ya lo toca, para no quedarse saltando al lado. */
export const alPortal = (m: Mundo, j: Jugador) => (m.abierto && toca(j, m.portal) ? pulso(m, SALTAR) : 0);
/** Camina hacia `s`; salta obstáculos, pozos, tiros y lo que haya que juntar; espera los pisos frágiles. */
export const ir = (m: Mundo, j: Jugador, s: 1 | -1): number => {
  const celda = (x: number, y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.';
  const firme = (c: string) => SOLIDOS.includes(c);
  const adelante = s > 0 ? j.x + j.w + 3 : j.x - 4, pies = j.y + j.h;
  const caja = { x: s > 0 ? j.x + j.w : j.x - 3, y: j.y, w: 3, h: j.h };
  const choca = (b: { x: number; y: number; w: number; h: number }) => caja.x < b.x + b.w && b.x < caja.x + caja.w && b.y < pies && j.y < b.y + b.h;
  const frente = celda(adelante, pies - 2), espina = celda(adelante + s * 2, pies - 2) === '^', abajo = celda(adelante, pies + 2);
  if (abajo === '~' && firme(celda(s > 0 ? j.x + j.w - 1 : j.x, pies + 2)) && m.pisos.some((p) => p.t && Math.abs(p.x - j.x) < 7 * T)) return 0;
  const junta = (o: { x: number; y: number }) => Math.abs(o.x - j.x) < 20 && o.y < j.y - 4;
  // Una cinta en contra acorta el salto: sale recién del borde.
  const corto = (CINTAS[celda(j.x + j.w / 2, pies + 2)] ?? 0) * s < 0 ? 7 * s : 0;
  let pozo = true;
  for (let y = pies + 2; y < m.alto; y += T) if (celda(adelante - corto, y) !== '.') pozo = false;
  const tiro = m.tiros.some((t) => (t.x - j.x) * -t.dir > 0 && Math.abs(t.x - j.x) < 28 + (t.vel - 1.35) * 8 && t.y < pies && t.y > j.y - 4);
  const salta = m.bloques.some(choca) || m.ladrillos.some(choca) || m.canones.some(choca) || m.ascensores.some(choca) || (campana(m) === 1 && choca(m.vidrio!)) || firme(frente) || espina || pozo || tiro
    || m.prohibidos.some((p) => p.x > j.x === s > 0 && Math.abs(p.x - j.x) < 18 && p.y < pies && p.y > j.y)
    || (m.farol.de < 0 && junta(m.farol)) || m.semillas.some(junta);
  const cargado = m.jugadores.some((q) => !q.dentro && q.y + q.h === j.y && q.x < j.x + j.w && j.x < q.x + q.w);
  // Un compañero en el aire justo encima cortaría el salto.
  const techo = m.jugadores.some((q) => q !== j && !q.dentro && !q.muerto && !q.piso && q.y < j.y && q.y > j.y - 4 * T && Math.abs(q.x - j.x) < 20);
  if (j.piso && (cargado || techo) && (espina || pozo)) return 0;
  return (s > 0 ? DER : IZQ) | (salta ? pulso(m, SALTAR) : 0);
};
export const hacia = (j: Jugador, x: number, margen = 1) => (j.x < x - margen ? DER : j.x > x + margen ? IZQ : 0);
/** Lugar de cada uno sobre un botón ancho que empieza en la casilla `c`. */
export const lugar = (c: number, i: number) => c * T + 2 + i * 13;
/** El vidrio cerrado no deja pararse debajo de la lámpara: hasta que lo levanten se espera al lado, del lado en que ya está. */
export const afuera = (m: Mundo, j: Jugador, x: number): number => {
  const v = m.vidrio;
  // Está parado en el techo del vidrio, o cayendo arriba: se corre para bajar.
  if (v && j.y + j.h <= v.y + 4 && j.x + j.w > v.x - 2 && j.x < v.x + v.w + 2 && x + j.w > v.x - 6 && x < v.x + v.w + 6) {
    const lados = [v.x - j.w - 5, v.x + v.w + 5], tapado = (l: number) => m.jugadores.some((q) => q !== j && !q.dentro && Math.abs(q.x - l) < j.w && Math.abs(q.y - j.y) < 1.5 * T), k = j.x + j.w / 2 < v.x + v.w / 2 ? 0 : 1;
    return lados[tapado(lados[k]) && !tapado(lados[1 - k]) ? 1 - k : k];
  }
  if (!v || campana(m) !== 1 || x + j.w <= v.x || x >= v.x + v.w || Math.abs(j.y + j.h - v.y - v.h) > 2 * T || (!j.piso && j.y + j.h > v.y + v.h + 6)) return x;
  return j.x + j.w / 2 < v.x + v.w / 2 ? v.x - j.w - 3 : v.x + v.w + 3;
};
/** Camina hasta el lugar `x` saltando lo que haya en el medio. */
export const llegar = (m: Mundo, j: Jugador, x: number) => { x = afuera(m, j, x); return j.x < x - 1 ? ir(m, j, 1) : hacia(j, x); };
/** Va hasta `x` pasando por encima de los compañeros que tenga adelante. */
export const pasar = (m: Mundo, j: Jugador, x: number): number => {
  x = afuera(m, j, x);
  if (Math.abs(j.x - x) <= 1) return 0;
  const s = j.x < x ? 1 : -1, sube = porCaja(m, j, s);
  if (sube !== null) return sube;
  const tapa = m.jugadores.some((q) => q !== j && !q.dentro && !q.muerto && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < (s > 0 ? j.w : q.w) + 5
    && q.y < j.y + j.h && j.y < q.y + q.h);
  return ir(m, j, s) | (tapa ? pulso(m, SALTAR) : 0);
};
/** Un tiro que viene más alto que la cabeza: si salta, se lo lleva puesto. */
export const agachate = (m: Mundo, j: Jugador) => j.piso && m.tiros.some((t) => (t.x - j.x) * -t.dir > -8 && Math.abs(t.x - j.x) < 60 && t.y + t.h <= j.y + 2 && t.y + t.h > j.y - 26);
/** Los que cayeron entre una caja y la pared, y vuelven a subirse a la caja. */
const vuelven = new WeakSet<Jugador>();
/** Botones para dejarles la caja encima: el único de su canal, y lo que mueve está más adelante. */
export const paraCaja = (m: Mundo, q: Mundo['botones'][number]): boolean => {
  if (q.pide > 1 || !m.bloques.length || m.botones.some((o) => o !== q && o.canal === q.canal)) return false;
  const puertas = m.compuertas.filter((c) => c.canal === q.canal);
  return puertas.length ? puertas.every((c) => c.x > q.x) : m.canones.some((c) => c.canal === q.canal);
};
/** Con una pared que no se pasa de un salto y una caja al lado: sube a la caja y salta desde ahí. `null` si no hace falta. */
export const porCaja = (m: Mundo, j: Jugador, s: 1 | -1): number | null => {
  const pies = j.y + j.h, ir1 = s > 0 ? DER : IZQ, atras = s > 0 ? IZQ : DER, firme = (c: number, y: number) => SOLIDOS.includes(m.nivel.mapa[Math.floor(y / T)]?.[c] ?? '.') || m.canones.some((k) => k.x < (c + 1) * T && c * T < k.x + k.w && k.y <= y && y < k.y + k.h);
  for (const b of m.bloques) {
    // Todavía le falta apretar su botón: la siguen llevando.
    if (m.botones.some((q) => !q.activo && Math.abs(q.x - b.x) < 5 * T && paraCaja(m, q))) continue;
    const borde = s > 0 ? b.x + b.w : b.x, piso = b.y + b.h;
    // La pared, a menos de tres casillas de la caja: más alta que un salto desde el piso y no más que desde la caja.
    const col = [0, 1, 2].map((k) => Math.floor((borde + s * (k * T + 2)) / T)).find((c) => firme(c, piso - 2));
    if (col === undefined || !firme(col, piso - T - 2) || firme(col, piso - 2 * T - 2) || m.reglas.gravedad! < 1) continue;
    const lejos = ((s > 0 ? col * T : (col + 1) * T) - (s > 0 ? j.x + j.w : j.x)) * s;
    if (lejos < 0 || lejos > 5 * T) continue;
    const encima = j.x + j.w > b.x && j.x < b.x + b.w;
    // Si la caja quedó lejos de la pared, camina hasta la punta antes de saltar: desde más atrás no llega.
    const hueco = (s > 0 ? col * T - borde : borde - (col + 1) * T), asoma = Math.max(0, Math.min(j.w - 3, hueco - 20));
    if (j.piso && pies === b.y && encima) { vuelven.delete(j); return ((borde - (s > 0 ? j.x + j.w : j.x)) * s) < 3 - asoma ? pulso(m, ir1 | SALTAR) : ir1; }
    // Cayendo ya cuenta: si aprieta saltar justo al tocar el piso, rebota sin llegar a pisarlo.
    if (pies > b.y + 2 && pies <= piso && j.vy >= 0 && (j.x - borde) * s >= (s > 0 ? 0 : -j.w) - 1) vuelven.add(j);
    if (vuelven.has(j) && !encima) return atras | (j.piso ? pulso(m, SALTAR) : 0);
    // Bien adentro de la caja: con un píxel arriba se vuelve a caer.
    if (vuelven.has(j)) return j.piso ? atras | pulso(m, SALTAR) : Math.min(j.x + j.w - b.x, b.x + b.w - j.x) < 10 ? atras : 0;
  }
  return null;
};
/** Patea la pelota `q` hacia `s`: se pone del otro lado y salta justo antes de tocarla, porque caminando solo se la lleva. */
export const patear = (m: Mundo, j: Jugador, q: { x: number; w: number; y: number; vy: number }, s: 1 | -1, limpia = false): number => {
  const d = (q.x + q.w / 2 - j.x - j.w / 2) * s, va = d > 0 ? s : -s;
  // Contra una pared no hay lugar para caer atrás.
  if (limpia && (m.jugadores.some((o) => o !== j && !o.dentro && Math.abs(o.x + o.w / 2 - q.x - q.w / 2 + s * 18) < 12 && Math.abs(o.y - j.y) < 12) || '#k'.includes(m.nivel.mapa[Math.floor((q.y + 5) / T)]?.[Math.floor((q.x + q.w / 2 - s * 18) / T)] ?? '#'))) limpia = false;
  // En el aire sigue hasta quedar atrás; si la roza, que sea para donde tiene que ir. Con `limpia` cae atrás sin tocarla, para patearla después alta y con puntería.
  if (!j.piso && Math.abs(d) < 30) return (d > 9 || (Math.abs(d) < 13 && (limpia ? j.vy < -1 : j.y + j.h > q.y - 3)) ? s : -s) > 0 ? DER : IZQ;
  // Un compañero en el medio: lo salta.
  if (m.jugadores.some((o) => o !== j && !o.dentro && !o.muerto && (o.x - j.x) * va > 0 && Math.abs(o.x - j.x) < (Math.abs(d) > 24 ? 17 : 14) && Math.abs(o.y - j.y) < 12)) return (va > 0 ? DER : IZQ) | (j.piso ? pulso(m, SALTAR) : 0);
  if (d > 0) return ir(m, j, s) | (j.piso && d < 5 + j.w / 2 + 2 ? pulso(m, SALTAR) : 0);
  // Está del lado equivocado: la pasa por arriba.
  return ir(m, j, s > 0 ? -1 : 1) | (j.piso && Math.abs(d) < 19 ? pulso(m, SALTAR) : 0);
};
/** La lleva caminando hacia `s` y la patea solo para pasar un pozo, unas espinas o un escalón. */
export const conducir = (m: Mundo, j: Jugador, q: Caja & { vy: number }, s: 1 | -1): number => {
  const d = (q.x + q.w / 2 - j.x - j.w / 2) * s, celda = (x: number, y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.';
  const punta = s > 0 ? q.x + q.w + 20 : q.x - 21, piso = q.y + q.h + 2;
  const puente = m.puentes.some((c) => c.firme && c.x <= punta && punta < c.x + c.w && Math.abs(c.y - piso) < 6);
  const traba = celda(punta, q.y + 5) !== '.' && `${SOLIDOS}^`.includes(celda(punta, q.y + 5)) || (!puente && !`${SOLIDOS}-=`.includes(celda(punta, piso))) || m.canones.some((c) => c.x - 34 < q.x && q.x < c.x && c.y < q.y + q.h);
  if (d > 24) return ir(m, j, s);
  if (d <= 0 || traba || !j.piso || q.y + q.h < j.y + 4) return patear(m, j, q, s, true);
  return s > 0 ? DER : IZQ;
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
  if (!j.piso) return j.vy > 1.3 && Math.abs(d) > 15 && Math.abs(d) < 32 ? hacia(j, j.x - d) : hacia(j, b.x);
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
