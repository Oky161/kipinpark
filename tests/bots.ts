// Ayudas para los bots: caminar, juntarse, subirse a otro, patear. Los planes de cada nivel están en `planes/`.
import { trepa } from '../game/src/bots/campana';
import { alPortal, soltarse, pulso, ir, hacia, lugar, llegar, pasar, patear, conducir, bajarse, cazar, lleva, montar, encima } from '../game/src/bots/andar';
import { Equipo } from '../game/src/bots/equipo';
import { armada, muroEn, torre, trepar } from '../game/src/bots/torre';
import { BAJAR, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../game/src/sim/mundo';

export { alPortal, pulso, ir, hacia, lugar, llegar, pasar, patear, conducir, bajarse, cazar, lleva, montar, encima, soltarse };

/** Qué teclas aprieta cada uno. */
export type Bot = (m: Mundo, j: Jugador, i: number) => number;
/** Lo que hacen todos hasta que pasa algo. */
export interface Etapa { bot: Bot; hasta: (m: Mundo) => boolean }
/** Va a la derecha y, con el portal abierto, vuelve hasta él y entra. */
export const avanzar: Bot = (m, j) => {
  if (j.dentro) return 0;
  if (m.abierto) {
    const d = m.portal.x + 2 - j.x;
    if (Math.abs(d) < 8) return j.s < 0 && m.poder(j) === 'techo' ? pulso(m, BAJAR) : alPortal(m, j);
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
/** Los que no tienen nada que hacer van detrás del que está más adelante, como la gente: si no, el borde lo frena.
 * Se quedan a `lejos` casillas y no pasan de la casilla `tope`. */
export const acompanan = (plan: Etapa[], lejos = 14, tope = Infinity): Etapa[] => {
  const van = new WeakSet<Jugador>();
  return plan.map((e) => ({ ...e, bot: (m, j, i) => {
    const pide = e.bot(m, j, i), punta = Math.max(...m.jugadores.filter((q) => !q.dentro && !q.muerto && !q.en).map((q) => q.x));
    // El salto que empezó por ir detrás lo termina.
    if (!pide && !j.piso && van.has(j)) return DER;
    van.delete(j);
    if (pide || !j.piso || j.dentro || j.x >= tope * T || m.senal() > 0 || punta - j.x <= lejos * T) return pide;
    van.add(j);
    return ir(m, j, 1);
  } }));
};
/** Puertas con un botón de cada lado, `[antes, puerta, después]` en casillas: el último sostiene el de atrás hasta que alguien pisa el de adelante. */
export const puertas = (cuales: [number, number, number][], sigue: Bot): Bot => (m, j, i) => {
  for (const [b, g, c] of cuales) {
    const van = m.jugadores.filter((q) => !q.dentro && !q.muerto), faltan = van.filter((q) => q.x < (g + 1) * T);
    if (!van.includes(j)) return 0;
    if (!faltan.length || m.botones.some((q) => q.fijo && q.activo && Math.abs(q.x - c * T) < T)) continue;
    if (j.x < (g + 1) * T) {
      const lista = van.some((q) => q.piso && q.x + q.w > c * T + 2 && q.x < (c + 2) * T - 2), ultimo = faltan.reduce((p, q) => (q.x < p.x ? q : p));
      return j === ultimo && !lista ? llegar(m, j, b * T + 4) : ir(m, j, 1);
    }
    const primero = van.filter((q) => q.x >= (g + 1) * T).reduce((p, q) => (q.x < p.x ? q : p));
    return j === primero ? llegar(m, j, c * T + 4) : sigue(m, j, i);
  }
  return sigue(m, j, i);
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
  // Si pasó de largo su caja, vuelve atrás de ella.
  (j.id !== dueno ? 0 : m.bloques.some((b) => b.de === j.id && j.x + j.w > b.x + 2) ? IZQ | pulso(m, SALTAR) : j.x < desde * T ? ir(m, j, 1) | (m.jugadores.some((q) => q !== j && q.x > j.x && q.x - j.x < 16) ? pulso(m, SALTAR) : 0) : DER);
/** Frena antes de un rayo prendido o por prenderse. */
export const rayos = (b: Bot): Bot => (m, j, i) => {
  const r = m.rayos.find((q) => q.x >= j.x + j.w && q.x - j.x - j.w < 8);
  if (r && (r.canal ? r.e === 2 : m.tick % (r.prendido + r.apagado) > r.apagado - 50)) return 0;
  return b(m, j, i);
};
/** Todos suben por la corriente de aire: uno sostiene el botón de abajo en `b` y otro el de arriba en `c`. */
export const ventilador = (b: number, c: number, borde: number): Etapa[] => [
  { bot: (m, j, i) => (i ? (j.x < (c - 1) * T + i * 13 ? ir(m, j, 1) : 0) : llegar(m, j, b * T + 4)),
    hasta: (m) => m.jugadores.slice(1).every((j) => j.piso && j.x > borde * T) && m.jugadores.slice(1).some((j) => Math.abs(j.x - c * T - 6) < 14) },
  { bot: (_m, _j, i) => (i ? 0 : DER), hasta: (m) => m.jugadores[0].piso && m.jugadores[0].x > borde * T }];
export const tiene = (m: Mundo, da: string) => m.jugadores.filter((j) => m.poder(j) === da);
/** Suelta lo que lleva si no es `sirve`. */
export const dejar = (m: Mundo, j: Jugador, sirve: string[]) => (m.poder(j) && !sirve.includes(m.poder(j)!) ? pulso(m, BAJAR) : 0);
/** En fila hasta `x`, el último del arreglo adelante. */
export const filaEn = (m: Mundo, j: Jugador, i: number, x: number) => pasar(m, j, x - (m.jugadores.length - 1 - i) * 13);
/** El plan de cada nivel; el que es un tablero lo juega el bot de `encastrador.ts`. */
export type Planes = Record<string, Etapa[] | 'tablero'>;
/** Se queda quieto. */
export const nada: Bot = () => 0;

interface Obra { cuida: Map<number, number>; e: Equipo; tick: number; firme: number; sube: number; alto: number; suelo: number }
const obras = new WeakMap<Mundo, Map<number, Obra>>();
/** Se apilan contra lo que hay en la columna `col`, con la altura que tenga, y uno sube, llega a `meta` y ahí espera a que pase `hasta`.
 * `meta` y `piso`, en píxeles y casillas; sin `meta`, la lámpara. `quien`: cuál sube; si no, el de más atrás. `espera`: a cuántas casillas, o donde esté si está más atrás; con `lejos`, se acerca. `junta`: arriba salta, para agarrar lo que flota. */
export const escalar = (col: number, hasta: Etapa['hasta'], { meta, piso = 10, quien, espera = 5, lejos = false, junta = meta === undefined }: { meta?: number; piso?: number; quien?: (m: Mundo) => Jugador; espera?: number; lejos?: boolean; junta?: boolean } = {}): Etapa => ({
  bot: (m, j) => {
    const van = obras.get(m) ?? new Map<number, Obra>(), suelo = piso * T;
    obras.set(m, van);
    if (!van.has(col)) {
      const sube = (quien ? quien(m) : m.jugadores.reduce((p, q) => (q.x < p.x ? q : p))).id;
      // Los que no entran en la escalera sostienen el vidrio de la lámpara.
      const b = m.botones.find((q) => q.canal === m.reglas.campana), cuida = new Map<number, number>();
      if (b && Object.values(m.nivel.objetos).some((q) => q.tipo === 'boton' && q.canal === b.canal && q.requiere === 'sobran')) m.jugadores.filter((q) => q.id !== sube).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x)).slice(0, b.pide).forEach((q, k) => cuida.set(q.id, b.x + 2 + k * 14));
      van.set(col, { cuida, e: new Equipo(new Set(m.jugadores.map((q) => q.id).filter((q) => q !== sube && !cuida.has(q)))), tick: -1, firme: 0, sube, suelo, alto: muroEn(m, col, suelo)!.alto });
    }
    const o = van.get(col)!, x = col * T - j.w - 1;
    if (o.tick !== m.tick) { o.tick = m.tick; o.e.mirar(m, new Map()); o.firme = armada(m, x, suelo, o.alto) ? o.firme + 1 : 0; }
    if (j.dentro) return 0;
    if (o.cuida.has(j.id)) return m.farol.de < 0 ? pasar(m, j, o.cuida.get(j.id)!) : 0;
    if (j.id !== o.sube) return o.e.bajando(m, j) ?? torre(m, j, o.e, x, o.alto, o.e.suyos(m).sort((p, q) => q.x - p.x || p.id - q.id), suelo) ?? (j.piso && o.e.sobre(m, j) ? o.e.despejar(m, j) : 0);
    const llego = j.y + j.h <= suelo - o.alto && j.x + j.w > col * T, va = (meta ?? m.farol.x - 2);
    if (llego || j.x > col * T + 2) return Math.abs(j.x - va) < 10 ? hacia(j, va) | (junta ? pulso(m, SALTAR) : 0) : ir(m, j, j.x < va ? 1 : -1);
    if (o.firme > 20 || j.y + j.h < suelo) return trepar(m, j, x, suelo, o.alto, pasar);
    return j.x < x - espera * T ? (lejos ? pasar(m, j, x - espera * T) : 0) : hacia(j, x - espera * T);
  }, hasta });

const enVidrio = new WeakMap<Mundo, number[]>();
/** Todos menos uno sostienen el vidrio y él agarra la lámpara, que está a mano. */
/** A su lugar en el botón del vidrio, también si está arriba de un piso fino. */
export const alVidrio = (m: Mundo, j: Jugador, x: number): number => {
  const b = m.botones.find((q) => q.canal === m.reglas.campana);
  return (b && trepa(m, j, b, x)) ?? pasar(m, j, x);
};
const conVidrio = (cerca: boolean): Etapa => ({ bot: (m, j) => {
  const b = m.botones.find((q) => q.canal === m.reglas.campana)!;
  // Los demás, en el orden en que están, para que no se crucen.
  if (!enVidrio.has(m)) {
    const lejos = [...m.jugadores].sort((p, q) => Math.abs(q.x - b.x) - Math.abs(p.x - b.x)), va = [...m.jugadores].sort((p, q) => Math.abs(p.x - m.farol.x) - Math.abs(q.x - m.farol.x))[0];
    enVidrio.set(m, (cerca ? [va, ...m.jugadores.filter((q) => q !== va).sort((p, q) => p.x - q.x || p.id - q.id)] : lejos).map((q) => q.id));
  }
  const k = enVidrio.get(m)!.indexOf(j.id) - 1;
  if (k >= 0) return alVidrio(m, j, Math.min(b.x + 2 + k * 13, m.ancho - 13));
  return b.activo ? (Math.abs(j.x - m.farol.x) < 8 ? hacia(j, m.farol.x - 1) | pulso(m, SALTAR) : pasar(m, j, m.farol.x - 1)) : pasar(m, j, m.farol.x - 26);
}, hasta: (m) => m.farol.de >= 0 });
/** Quien la agarró va derecho al portal y los demás no se mueven. */
export const llevarla: Etapa = { bot: (m, j) => (j.id === m.farol.de ? pasar(m, j, m.portal.x + 2) : 0), hasta: (m) => m.abierto };
/** La agarra quien quedó más lejos del botón. */
export const bajoVidrio = conVidrio(false);
/** La agarra quien quedó más cerca de ella: los demás no llegan a pasarlo. */
export const vidrioAlFinal = conVidrio(true);
