// Lo común de los bots de "Clásicos": quién toma cada papel, esperar en fila, subirse al ascensor y la escalera corrida.
import type { Jugador, Mundo } from '../../sim/mundo';
import { alPortal, hacia, ir, lleva, montar, pasar, pulso } from '../andar';
import { DER, IZQ, SALTAR, T, vivo } from '../equipo';

/** `son`: quiénes pueden tomar un papel de uno solo, y `espera`, pasos antes de tomarlo. Las personas van primero. */
export interface Reparto { son: (j: Jugador) => boolean; espera: number; /** Son los bots de la sala: se acomodan a lo que hace la persona. */ sala?: boolean }
export type Hace = (m: Mundo, j: Jugador, r: Reparto) => number;

export const pies = (j: Jugador) => j.y + j.h, vivos = (m: Mundo) => m.jugadores.filter(vivo);
export const sobre = (q: { x: number; w: number }, c: { x: number; w: number }) => q.x + q.w > c.x && q.x < c.x + c.w;

// ---------- Papeles de uno solo ----------
export interface Memoria { quien: Map<string, number>; desde: Map<string, number>; visto: Map<string, number> }
/** Va por `son`, que es la misma aunque cambie la espera. */
const memorias = new WeakMap<Mundo, WeakMap<Reparto['son'], Memoria>>();
export function memoria(m: Mundo, r: Reparto): Memoria {
  const de = memorias.get(m) ?? new WeakMap<Reparto['son'], Memoria>();
  memorias.set(m, de);
  const v = de.get(r.son) ?? { quien: new Map(), desde: new Map(), visto: new Map() };
  de.set(r.son, v);
  return v;
}
/** ¿Ya se preguntó por esto durante `pasos`? Si pasa mucho sin que haga falta, la cuenta empieza de nuevo. */
export function hace(m: Mundo, r: Reparto, que: string, pasos: number): boolean {
  const v = memoria(m, r);
  const antes = v.visto.get(que) ?? -1e6;
  if (antes < m.tick) v.desde.set(que, antes < m.tick - 900 ? 0 : v.desde.get(que)! + 1);
  v.visto.set(que, m.tick);
  return v.desde.get(que)! >= pasos;
}
/** El papel es del primero de `fila` y lo conserva mientras siga en ella. `null` si nadie de este reparto lo toma todavía. */
export function toma(m: Mundo, r: Reparto, que: string, fila: Jugador[]): number | null {
  const v = memoria(m, r), pueden = fila.filter(r.son);
  if (!pueden.length || !hace(m, r, que, r.espera)) return null;
  if (!pueden.some((q) => q.id === v.quien.get(que))) v.quien.set(que, pueden[0].id);
  return v.quien.get(que)!;
}

/** Lo mismo para lo que le toca a quien quedó en la punta: si es de este reparto va enseguida, y si no, el que sigue espera. */
export const punta = (m: Mundo, r: Reparto, que: string, fila: Jugador[]) => toma(m, fila[0] && r.son(fila[0]) ? { son: r.son, espera: 0 } : r, que, fila);

// ---------- Movimientos ----------
/** Los que ya saltaron hacia adelante: siguen para ese lado hasta hacer pie. */
export const salta = new WeakSet<Jugador>();
export const cerca = (j: Jugador, x: number, margen = 3) => j.piso && Math.abs(j.x - x) <= margen;
export const va = (m: Mundo, j: Jugador, x: number, margen = 3) => (cerca(j, x, margen) ? 0 : pasar(m, j, x));
/** Pasos que lleva cada uno detrás de alguien. */
const frenado = new WeakMap<Jugador, { tick: number; cuanto: number }>();
/** Camina sin saltarse a los de adelante: solo si hace un rato que alguien parado le tapa el paso. */
export function andar(m: Mundo, j: Jugador, x: number, margen: number): number {
  if (cerca(j, x, margen)) return 0;
  const s = j.x < x ? 1 : -1, tapa = vivos(m).some((q) => q !== j && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 16 && q.y < pies(j) && j.y < pies(q));
  if (!j.piso || !tapa) return j.piso ? ir(m, j, s) : pasar(m, j, x);
  const f = frenado.get(j) ?? { tick: 0, cuanto: 0 };
  f.cuanto = f.tick >= m.tick - 2 ? f.cuanto + 1 : 0; f.tick = m.tick;
  frenado.set(j, f);
  // Quedó adelante de quien ya ocupó el lugar: está bien ahí.
  return f.cuanto > 40 && (s > 0 || j.x - x > 40) ? pasar(m, j, x) : 0;
}
/** Espera en fila a la izquierda de `x`, detrás de los que ya están. */
export const enFila = (m: Mundo, j: Jugador, x: number) => andar(m, j, x - 14 * vivos(m).filter((q) => q !== j && q.x < x + 14 && pies(q) > j.y - 4 && (q.x > j.x || (q.x === j.x && q.id < j.id))).length, 5);
/** Al portal, y adentro. */
export const alFinal = (m: Mundo, j: Jugador): number => {
  const luz = m.jugadores.find((q) => q.id === m.farol.de), puerta = m.portal.x + 2;
  if (!m.abierto && luz && luz !== j) {
    // Le dejan el camino a quien trae la lámpara: el que va adelante, o arriba suyo, pasa del otro lado del portal.
    // Atrás del portal entra una pila; adelante, uno más. Los que sobran vuelven.
    const fondo = puerta + 14, puesto = (q: Jugador) => q.piso && Math.abs(q.x - fondo) < 6;
    // Quedó parado arriba del montón, justo sobre el portal: los de abajo se abren.
    if (Math.abs(luz.x - puerta) < 12 && pies(luz) < m.portal.y + m.portal.h - 8 && luz.piso && pies(j) > pies(luz)) return j.x >= puerta ? hacia(j, fondo) : j.x > puerta - 40 ? IZQ : 0;
    if (encimaDe(j, luz) || j.x > luz.x) {
      if (puesto(j)) return hacia(j, fondo, 3);
      if (!vivos(m).some(puesto)) return pasar(m, j, fondo);
      const delante = vivos(m).filter((q) => q.x > luz.x && !puesto(q)).sort((p, q) => q.x - p.x || p.id - q.id);
      return delante[0] !== j ? pasar(m, j, luz.x - 28) : Math.abs(j.x - fondo + 13) < 3 ? 0 : pasar(m, j, fondo - 13);
    }
    return j.x > luz.x || luz.x - j.x < 5 * T ? 0 : enFila(m, j, m.portal.x - 18);
  }
  return m.abierto && Math.abs(j.x - puerta) < 8 && Math.abs(pies(j) - m.portal.y - m.portal.h) < 20 ? alPortal(m, j) || hacia(j, puerta) : pasar(m, j, puerta);
};
/** Se baja de quien pisa, hacia donde le conviene. */
export const bajar = (s: number) => (s > 0 ? DER : IZQ);

export type Lift = Mundo['ascensores'][number];
/** ¿Va en el ascensor, aunque sea arriba de otros? */
export const enLift = (m: Mundo, q: Jugador, a: Lift): boolean => {
  for (let p: Jugador | undefined = q, k = 0; p && k < 9; k++) {
    if (pies(p) === a.y && sobre(p, a)) return true;
    const y = pies(p), quien: Jugador = p;
    p = m.jugadores.find((o) => o !== quien && vivo(o) && o.y === y && sobre(quien, o));
  }
  return false;
};
/** Los que saltaron para subirse a otro y dejar lugar. */
export const sube = new WeakSet<Jugador>();
/** Se acomoda en el ascensor: contra la derecha, y arriba de otro cuando ya no entra nadie. `null` si ya está acomodado. */
export function subirse(m: Mundo, j: Jugador, a: Lift, fila: number): number {
  const piso = vivos(m).filter((q) => q !== j && pies(q) === a.y && sobre(q, a));
  // Uno que ya estaba arriba tiene que volver a bajar: le dejan lugar de ese lado.
  const vuelve = a.tope < a.base && vivos(m).some((q) => pies(q) <= a.tope && q.x >= a.x + a.w - 4 && q.x < a.x + a.w + 40), borde = a.x + a.w - (vuelve ? 28 : 0);
  const cerquita = () => piso.filter((q) => q.x > a.x && !m.jugadores.some((o) => o !== j && o.piso && encimaDe(o, q))).sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x))[0];
  if (j.piso) sube.delete(j); else if (sube.has(j) && cerquita()) return hacia(j, cerquita().x);
  if (pies(j) === a.y && sobre(j, a) && j.piso) {
    const tope = Math.min(borde - 13, ...piso.filter((q) => q.x > j.x).map((q) => q.x - 13));
    // Está lleno y falta alguien, que desde el piso no llega a treparse: el de la punta se sube a otro y le deja el lugar.
    const enPiso = piso.filter((q) => q.x > j.x).sort((p, q) => p.x - q.x)[0];
    if (a.y < a.base + 1 && a.baja === false && Math.min(j.x, ...piso.map((q) => q.x)) === j.x && j.x - a.x < 11 && enPiso && !lleva(m, j) && vivos(m).some((q) => (!q.piso || pies(q) > a.y + 8) && pies(q) > a.y - 12 && q.x + 12 <= a.x + 1))
      { sube.add(j); return montar(m, j, cerquita() ?? enPiso); }
    return tope - j.x > 1 ? DER : j.x + j.w > borde ? IZQ : 0;
  }
  // Asomado para afuera traba al ascensor contra la repisa.
  // Una torre muy alta choca contra el techo antes de llegar.
  if (enLift(m, j, a) && j.piso && a.y > a.tope && j.y - (a.y - a.tope) < T + 2) return IZQ;
  if (enLift(m, j, a) && j.piso) return j.x + j.w > borde ? IZQ : 0;
  // Muy arriba para treparse: espera a que baje.
  if (a.y < pies(j) - 20 || a.y > pies(j) + 40) return enFila(m, j, fila);
  const izq = Math.min(a.x + a.w, ...piso.map((q) => q.x));
  // Saltó arriba del ascensor: primero cae, y después se acomoda.
  if (izq - a.x >= 11 && !j.piso && a.pide < vivos(m).length && j.x >= a.x && pies(j) <= a.y) return 0;
  // En el aire no deja apretado saltar: al caer rebotaría.
  if (izq - a.x >= 11) return pasar(m, j, Math.max(a.x - 5, izq - 13)) & (j.piso ? -1 : ~SALTAR);
  const base = piso.filter((q) => q.piso && !lleva(m, q)).sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x))[0];
  // Con la cabeza abajo de él, el salto choca.
  if (base && pies(j) > a.y && pies(j) < a.y + 24 && j.x + j.w > Math.min(...piso.map((q) => q.x), a.x)) return IZQ;
  // En el aire no deja apretado saltar: al caerle encima rebotaría.
  return base ? montar(m, j, base) & (j.piso ? -1 : ~SALTAR) : enFila(m, j, fila);
}

/** Arriba salen caminando. En cuanto baja uno el ascensor se va, así que los que quedan saltan. `null` si todavía no llega. */
export function salir(m: Mundo, j: Jugador, a: Lift, alto: number): number | null {
  const salio = a.hay < a.pide && vivos(m).some((q) => pies(q) <= alto && q.x >= a.x + a.w - 4 && q.x < a.x + a.w + 6 * T);
  if (a.y > alto && !(salio && a.y <= alto + 22)) return null;
  if (!sobre(j, a) || pies(j) > a.y + 2) return null;
  return DER | (a.y > alto && j.x + j.w >= a.x + a.w - 3 ? pulso(m, SALTAR) : 0);
}

/** Los que se tiran a buscar a alguien. */
export const busca = new WeakSet<Jugador>();
/** Ya arriba: nadie entra hasta que estén todos. Si quedaron menos de los que pide el ascensor, bajan los que faltan para completar. */
export function entrar(m: Mundo, j: Jugador, a: Lift, alto: number, r: Reparto): number {
  const van = vivos(m), llego = (q: Jugador) => pies(q) <= alto && q.x > a.x + a.w + (q.piso || a.y > alto + 24 ? -4 : 3);
  if (van.every(llego)) {
    // Hacer lugar no es motivo para caerse otra vez al hueco del ascensor.
    const k = alFinal(m, j);
    return k & IZQ && j.x < a.x + a.w + 10 ? (j.piso ? 0 : DER) : k;
  }
  const abajo = van.filter((q) => pies(q) > alto + 24 && !(sobre(q, a) && pies(q) <= a.y && a.y <= alto + 24)), faltan = a.pide - van.filter((q) => !llego(q)).length;
  if (abajo.length && faltan > 0) {
    const bajan = van.filter(llego).sort((p, q) => Number(p.id === m.farol.de) - Number(q.id === m.farol.de) || p.x - q.x || p.id - q.id).slice(0, faltan);
    if (bajan.includes(j) && hace(m, r, 'busca', r.espera / 3)) { busca.add(j); return IZQ; }
  }
  const x = Math.max(a.x + a.w + 14, m.portal.x + 2 - (m.farol.de === j.id ? 0 : 14));
  return j.x < x ? pasar(m, j, x) : 0;
}

// ---------- La escalera corrida: cada uno se para un poco más adelante que el de abajo, y lo que asoma de cada espalda es el escalón del que sube ----------
export const CORRE = 7;
/** Los que ya están puestos, de abajo hacia arriba. `x`: dónde va el primero; `s`: para qué lado se inclina. */
export function cadena(m: Mundo, x: number, piso: number, s: 1 | -1, margen = 4, corre = CORRE): Jugador[] {
  const van = vivos(m).filter((q) => q.piso), hay: Jugador[] = [];
  for (;;) {
    const antes = hay[hay.length - 1], k = hay.length, en = antes ? antes.x + s * corre : x;
    const q = van.filter((o) => !hay.includes(o) && pies(o) === piso - 14 * k && Math.abs(o.x - en) <= (k ? 4 : margen)).sort((a, b) => Math.abs(a.x - en) - Math.abs(b.x - en))[0];
    if (!q) return hay;
    hay.push(q);
  }
}
/** Sube por las espaldas hasta quedar parado arriba del último. */
export function trepar(m: Mundo, j: Jugador, hay: Jugador[], x: number, piso: number, s: 1 | -1, corre = CORRE): number {
  const k = hay.length, arriba = k ? hay[k - 1].x + s * corre : x, nivel = Math.max(0, Math.floor((piso - pies(j)) / 14)), adelante = s > 0 ? DER : IZQ;
  /** Dónde se para en ese escalón. */
  const escalon = (n: number) => (n < k ? hay[n].x - s * 12 : arriba);
  // Cae un poco antes de la punta y después se acomoda.
  const caer = (n: number) => (n < k ? escalon(n) : hay[k - 1].x + s * (corre > CORRE ? corre - 1 : corre));
  if (!k) return Math.abs(j.x - x) > 2 * T ? pasar(m, j, x - s * 28) : hacia(j, x);
  if (!j.piso) return nivel < 1 ? ((hay[0].x - j.x) * s > 0 ? adelante : 0) : hacia(j, caer(Math.min(nivel, k)), 0);
  if (nivel >= k) return hacia(j, arriba);
  if (nivel < 1 && (hay[0].x - j.x) * s < 10) return pasar(m, j, hay[0].x - s * 30);
  if (Math.abs(escalon(nivel) - j.x) > 2) return nivel < 1 && (Math.abs(escalon(0) - j.x) > 30 || (corre > CORRE && vivos(m).some((q) => pies(q) === piso && (q.x - j.x) * s > 0 && (hay[0].x - q.x) * s > 0))) ? pasar(m, j, hay[0].x - s * 24) : hacia(j, escalon(nivel));
  return adelante | (lleva(m, j) ? 0 : pulso(m, SALTAR));
}
/** Se arma entre todos y el de arriba salta hacia adelante; con `filo`, cada uno se acomoda justo y salta desde la punta. Los que no suben todavía esperan atrás. */
export function escalera(m: Mundo, j: Jugador, r: Reparto, x: number, piso: number, s: 1 | -1, cuantos: number, gente: Jugador[], corre = CORRE, filo = false): number {
  if (salta.has(j)) { if (!j.piso) return s > 0 ? DER : IZQ; salta.delete(j); }
  const hay = cadena(m, x, piso, s, 4, corre), k = hay.indexOf(j), adelante = s > 0 ? DER : IZQ;
  // El de arriba, corriendo hacia la punta.
  const debajo = hay[cuantos - 2];
  if (debajo && debajo !== j && j.piso && pies(j) === debajo.y && sobre(j, debajo)) {
    // Contra un escalón ya no puede avanzar más: salta desde ahí.
    const tope = m.nivel.mapa[Math.floor((pies(j) - 2) / T)]?.[Math.floor((s > 0 ? j.x + j.w : j.x - 1) / T)] === '#';
    if ((j.x - debajo.x) * s < (filo ? 9 : 10) && !tope) return adelante;
    salta.add(j);
    return adelante | (filo ? SALTAR : pulso(m, SALTAR));
  }
  // Mientras no lo pisen, termina de acomodarse.
  if (k >= 0) return filo && !lleva(m, j) && m.tick % 8 === 0 ? hacia(j, k ? hay[k - 1].x + s * corre : x, 0.6) : 0;
  const faltan = gente.filter((q) => !hay.includes(q)).sort((p, q) => (q.x - p.x) * s || p.id - q.id);
  // Uno que ya está subiendo termina antes de que empiece otro.
  const sube = faltan.find((q) => pies(q) < piso && hay.length && Math.abs(q.x - x) < 80), va = toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'escala', sube ? [sube] : faltan);
  if (va === j.id) return trepar(m, j, hay, x, piso, s, corre);
  // Espera donde está; solo se corre si tapa la subida.
  const lejos = (x - j.x) * s;
  return lejos >= 24 || !j.piso ? 0 : pasar(m, j, x - s * 40);
}

export const encimaDe = (j: Jugador, q: Jugador) => pies(j) === q.y && sobre(j, q);
/** Lo mismo que `enFila`, a la derecha de `x`. */
export const enFilaDer = (m: Mundo, j: Jugador, x: number) => va(m, j, x + 14 * vivos(m).filter((q) => q !== j && q.x > x - 14 && (q.x < j.x || (q.x === j.x && q.id < j.id))).length, 5);
export type Bloque = Mundo['bloques'][number];
export type Boton = Mundo['botones'][number];
export const encimaDeAlguien = (m: Mundo, j: Jugador) => vivos(m).some((q) => q !== j && encimaDe(j, q));
const parado = new WeakMap<Jugador, { x: number; y: number; desde: number; tick: number }>();
/** Pasos que lleva quieto, haciendo pie. */
export function quieto(m: Mundo, q: Jugador): number {
  const v = parado.get(q) ?? { x: q.x, y: q.y, desde: m.tick, tick: -1 };
  if (v.tick !== m.tick) {
    if (!q.piso || Math.abs(q.x - v.x) > 2 || q.y !== v.y || v.tick < m.tick - 30) { v.x = q.x; v.y = q.y; v.desde = m.tick; }
    v.tick = m.tick; parado.set(q, v);
  }
  return m.tick - v.desde;
}
/** Si a ese lo maneja una persona. En los planes de las pruebas no hay ninguna. */
export const persona = (m: Mundo, r: Reparto, q: Jugador) => (r.sala ? !r.son(q) : r.son(q) && vivos(m).some((o) => !r.son(o)));
