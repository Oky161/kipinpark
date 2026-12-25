// La solución de los niveles de "Clásicos", contada una sola vez. La usan los bots de la sala, los de las pruebas y las personas simuladas:
// lo que cambia es quién se ofrece para cada papel y cuánto espera antes de tomarlo.
import { PISO_AVISO } from '../sim/constantes';
import type { Jugador, Mundo } from '../sim/mundo';
import { alPortal, hacia, ir, lleva, montar, pasar, pulso } from './andar';
import { DER, Equipo, IZQ, Juega, SALTAR, T, vivo } from './equipo';

/** `son`: quiénes pueden tomar un papel de uno solo, y `espera`, pasos antes de tomarlo. Las personas van primero. */
export interface Reparto { son: (j: Jugador) => boolean; espera: number; /** Son los bots de la sala: se acomodan a lo que hace la persona. */ sala?: boolean }
type Hace = (m: Mundo, j: Jugador, r: Reparto) => number;

const pies = (j: Jugador) => j.y + j.h, vivos = (m: Mundo) => m.jugadores.filter(vivo);
const sobre = (q: Jugador, c: { x: number; w: number }) => q.x + q.w > c.x && q.x < c.x + c.w;

// ---------- Papeles de uno solo ----------
interface Memoria { quien: Map<string, number>; desde: Map<string, number>; visto: Map<string, number> }
/** Va por `son`, que es la misma aunque cambie la espera. */
const memorias = new WeakMap<Mundo, WeakMap<Reparto['son'], Memoria>>();
function memoria(m: Mundo, r: Reparto): Memoria {
  const de = memorias.get(m) ?? new WeakMap<Reparto['son'], Memoria>();
  memorias.set(m, de);
  const v = de.get(r.son) ?? { quien: new Map(), desde: new Map(), visto: new Map() };
  de.set(r.son, v);
  return v;
}
/** ¿Ya se preguntó por esto durante `pasos`? Si pasa mucho sin que haga falta, la cuenta empieza de nuevo. */
function hace(m: Mundo, r: Reparto, que: string, pasos: number): boolean {
  const v = memoria(m, r);
  const antes = v.visto.get(que) ?? -1e6;
  if (antes < m.tick) v.desde.set(que, antes < m.tick - 900 ? 0 : v.desde.get(que)! + 1);
  v.visto.set(que, m.tick);
  return v.desde.get(que)! >= pasos;
}
/** El papel es del primero de `fila` y lo conserva mientras siga en ella. `null` si nadie de este reparto lo toma todavía. */
function toma(m: Mundo, r: Reparto, que: string, fila: Jugador[]): number | null {
  const v = memoria(m, r), pueden = fila.filter(r.son);
  if (!pueden.length || !hace(m, r, que, r.espera)) return null;
  if (!pueden.some((q) => q.id === v.quien.get(que))) v.quien.set(que, pueden[0].id);
  return v.quien.get(que)!;
}

/** Lo mismo para lo que le toca a quien quedó en la punta: si es de este reparto va enseguida, y si no, el que sigue espera. */
const punta = (m: Mundo, r: Reparto, que: string, fila: Jugador[]) => toma(m, fila[0] && r.son(fila[0]) ? { son: r.son, espera: 0 } : r, que, fila);

// ---------- Movimientos ----------
/** Los que ya saltaron hacia adelante: siguen para ese lado hasta hacer pie. */
const salta = new WeakSet<Jugador>();
const cerca = (j: Jugador, x: number, margen = 3) => j.piso && Math.abs(j.x - x) <= margen;
const va = (m: Mundo, j: Jugador, x: number, margen = 3) => (cerca(j, x, margen) ? 0 : pasar(m, j, x));
/** Pasos que lleva cada uno detrás de alguien. */
const frenado = new WeakMap<Jugador, { tick: number; cuanto: number }>();
/** Camina sin saltarse a los de adelante: solo si hace un rato que alguien parado le tapa el paso. */
function andar(m: Mundo, j: Jugador, x: number, margen: number): number {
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
const enFila = (m: Mundo, j: Jugador, x: number) => andar(m, j, x - 14 * vivos(m).filter((q) => q !== j && q.x < x + 14 && pies(q) > j.y - 4 && (q.x > j.x || (q.x === j.x && q.id < j.id))).length, 5);
/** Al portal, y adentro. */
const alFinal = (m: Mundo, j: Jugador): number => {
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
const bajar = (s: number) => (s > 0 ? DER : IZQ);

type Lift = Mundo['ascensores'][number];
/** ¿Va en el ascensor, aunque sea arriba de otros? */
const enLift = (m: Mundo, q: Jugador, a: Lift): boolean => {
  for (let p: Jugador | undefined = q, k = 0; p && k < 9; k++) {
    if (pies(p) === a.y && sobre(p, a)) return true;
    const y = pies(p), quien: Jugador = p;
    p = m.jugadores.find((o) => o !== quien && vivo(o) && o.y === y && sobre(quien, o));
  }
  return false;
};
/** Los que saltaron para subirse a otro y dejar lugar. */
const sube = new WeakSet<Jugador>();
/** Se acomoda en el ascensor: contra la derecha, y arriba de otro cuando ya no entra nadie. `null` si ya está acomodado. */
function subirse(m: Mundo, j: Jugador, a: Lift, fila: number): number {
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
function salir(m: Mundo, j: Jugador, a: Lift, alto: number): number | null {
  const salio = a.hay < a.pide && vivos(m).some((q) => pies(q) <= alto && q.x >= a.x + a.w - 4 && q.x < a.x + a.w + 6 * T);
  if (a.y > alto && !(salio && a.y <= alto + 22)) return null;
  if (!sobre(j, a) || pies(j) > a.y + 2) return null;
  return DER | (a.y > alto && j.x + j.w >= a.x + a.w - 3 ? pulso(m, SALTAR) : 0);
}

/** Los que se tiran a buscar a alguien. */
const busca = new WeakSet<Jugador>();
/** Ya arriba: nadie entra hasta que estén todos. Si quedaron menos de los que pide el ascensor, bajan los que faltan para completar. */
function entrar(m: Mundo, j: Jugador, a: Lift, alto: number, r: Reparto): number {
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
const CORRE = 7;
/** Los que ya están puestos, de abajo hacia arriba. `x`: dónde va el primero; `s`: para qué lado se inclina. */
function cadena(m: Mundo, x: number, piso: number, s: 1 | -1, margen = 4): Jugador[] {
  const van = vivos(m).filter((q) => q.piso), hay: Jugador[] = [];
  for (;;) {
    const antes = hay[hay.length - 1], k = hay.length, en = antes ? antes.x + s * CORRE : x;
    const q = van.filter((o) => !hay.includes(o) && pies(o) === piso - 14 * k && Math.abs(o.x - en) <= (k ? 4 : margen)).sort((a, b) => Math.abs(a.x - en) - Math.abs(b.x - en))[0];
    if (!q) return hay;
    hay.push(q);
  }
}
/** Sube por las espaldas hasta quedar parado arriba del último. */
function trepar(m: Mundo, j: Jugador, hay: Jugador[], x: number, piso: number, s: 1 | -1): number {
  const k = hay.length, arriba = k ? hay[k - 1].x + s * CORRE : x, nivel = Math.floor((piso - pies(j)) / 14), adelante = s > 0 ? DER : IZQ;
  /** Dónde se para en ese escalón. */
  const escalon = (n: number) => (n < k ? hay[n].x - s * 12 : arriba);
  if (!k) return Math.abs(j.x - x) > 2 * T ? pasar(m, j, x - s * 28) : hacia(j, x);
  if (!j.piso) return nivel < 1 ? ((hay[0].x - j.x) * s > 0 ? adelante : 0) : hacia(j, escalon(Math.min(nivel, k)), 0);
  if (nivel >= k) return hacia(j, arriba);
  if (nivel < 1 && (hay[0].x - j.x) * s < 10) return pasar(m, j, hay[0].x - s * 30);
  if (Math.abs(escalon(nivel) - j.x) > 2) return nivel < 1 && Math.abs(escalon(0) - j.x) > 30 ? pasar(m, j, hay[0].x - s * 24) : hacia(j, escalon(nivel));
  return adelante | (lleva(m, j) ? 0 : pulso(m, SALTAR));
}
/** Se arma entre todos y el de arriba salta hacia adelante. Los que no suben todavía esperan atrás. */
function escalera(m: Mundo, j: Jugador, r: Reparto, x: number, piso: number, s: 1 | -1, cuantos: number, gente: Jugador[]): number {
  if (salta.has(j)) { if (!j.piso) return s > 0 ? DER : IZQ; salta.delete(j); }
  const hay = cadena(m, x, piso, s), k = hay.indexOf(j), adelante = s > 0 ? DER : IZQ;
  // El de arriba, corriendo hacia la punta.
  const debajo = hay[cuantos - 2];
  if (debajo && debajo !== j && j.piso && pies(j) === debajo.y && sobre(j, debajo)) {
    // Contra un escalón ya no puede avanzar más: salta desde ahí.
    const tope = m.nivel.mapa[Math.floor((pies(j) - 2) / T)]?.[Math.floor((s > 0 ? j.x + j.w : j.x - 1) / T)] === '#';
    if ((j.x - debajo.x) * s < 10 && !tope) return adelante;
    salta.add(j);
    return adelante | pulso(m, SALTAR);
  }
  if (k >= 0) return 0;
  const faltan = gente.filter((q) => !hay.includes(q)).sort((p, q) => (q.x - p.x) * s || p.id - q.id);
  // Uno que ya está subiendo termina antes de que empiece otro.
  const sube = faltan.find((q) => pies(q) < piso && hay.length && Math.abs(q.x - x) < 80), va = toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'escala', sube ? [sube] : faltan);
  if (va === j.id) return trepar(m, j, hay, x, piso, s);
  // Espera donde está; solo se corre si tapa la subida.
  const lejos = (x - j.x) * s;
  return lejos >= 24 || !j.piso ? 0 : pasar(m, j, x - s * 40);
}

// ---------- 1-1: el puente, el ascensor y la lámpara al costado ----------
const primero: Hace = (m, j, r) => {
  const a = m.ascensores[0], b = m.botones[0], alto = 6 * T;
  const u = m.puentes[0], van = vivos(m), borde = 34 * T, paso = (q: Jugador) => q.x > 41 * T - 12 || (q.x + q.w > u.x + u.w - u.largo && pies(q) >= 11 * T - 2);
  if (u.largo < u.w) {
    if (paso(j)) return !b.activo ? pasar(m, j, b.x + 8) : 0;
    // El primer pozo, de a uno: en el aire se chocarían.
    if (j.x < 21 * T - 8 && (j.piso || j.x < 19 * T)) {
      const delante = van.filter((q) => q !== j && (q.x > j.x || (q.x === j.x && q.id < j.id)) && q.x < 21 * T + 2), cerca1 = Math.min(1e6, ...delante.map((q) => q.x));
      if (j.piso && delante.length) return cerca1 - j.x > 18 && j.x < 19 * T - 40 ? DER : 0;
      return DER | (j.x >= 19 * T - 7 && j.piso ? SALTAR : 0);
    }
    if (j.x < 28 * T || (!j.piso && pies(j) > 10 * T && !salta.has(j))) return j.piso && j.x > 27 * T - 40 && van.some((q) => q !== j && q.x > j.x && q.x < 28 * T) ? DER | pulso(m, SALTAR) : pasar(m, j, 29 * T);
    if (b.activo) return j.piso ? 0 : salta.has(j) ? DER : 0;
    // Antes de armarla, que estén todos en la loma.
    return escalera(m, j, r, borde - 8, 10 * T, 1, van.length, van.filter((q) => q.x > 27 * T));
  }
  if (busca.has(j)) { if (pies(j) > alto + 12 || !van.some((q) => pies(q) > alto + 12)) busca.delete(j); else return hacia(j, a.x + 30); }
  const fila = a.x - 20;
  if (m.farol.de < 0) {
    // Ya saltó a buscarla: sigue hasta caer.
    if (!j.piso && pies(j) < a.base - 2 * T && memoria(m, r).quien.get('lampara') === j.id && pies(j) < a.y + 40 && j.x < a.x + 8) return IZQ;
    if (!enLift(m, j, a)) return j.x < a.x - 60 ? enFila(m, j, a.x - 50) : subirse(m, j, a, fila);
    const todos = vivos(m).every((q) => enLift(m, q, a));
    // Recién a esa altura el salto pasa por la lámpara.
    if (todos && a.y <= 8 * T) {
      const fuera = vivos(m).filter((q) => !lleva(m, q)).sort((p, q) => p.x - q.x || p.id - q.id);
      if (punta(m, r, 'lampara', fuera) === j.id) return IZQ | (j.x <= a.x + 3 && a.y <= 7.5 * T ? SALTAR : 0);
    }
    return todos ? 0 : subirse(m, j, a, fila);
  }
  if (pies(j) <= alto && j.x > a.x + a.w - 6) return entrar(m, j, a, alto, r);
  return salir(m, j, a, alto) ?? subirse(m, j, a, fila);
};

// ---------- 1-2: paredes que se corren ----------
const segundo: Hace = (m, j, r) => {
  const [p, q] = m.bloques.filter((b) => b.h > 3 * T).sort((x, y) => x.x - y.x), c = m.bloques.find((b) => b.h === 2 * T)!, van = vivos(m), piso = 9 * T;
  if (m.farol.de < 0) {
    const lista = p.x <= T + 1, luz = m.farol.x - 2;
    const izq = [...van].sort((x, y) => x.x - y.x || x.id - y.id);
    if (!lista) return j.x > p.x + p.w + 14 * van.length ? pasar(m, j, p.x + p.w + 6) : IZQ;
    // Uno, o dos con la lámpara más alta, hacen de escalera, y el de arriba salta.
    const k = Math.round((piso - m.farol.y) / T) - 3, hay = cadena(m, luz + CORRE * k, piso, -1, 9).slice(0, k), ultimo = hay[k - 1];
    if (ultimo && ultimo !== j && (pies(j) <= ultimo.y && Math.abs(j.x - luz) < 14)) return hacia(j, Math.max(luz, ultimo.x - 9)) | (j.piso ? pulso(m, SALTAR) : 0);
    if (hay.includes(j)) return 0;
    // El que quedó apretado entre la torre y la pared no puede salir: sube otro.
    const faltan = izq.filter((o) => !hay.includes(o) && !(hay.length > 1 && pies(o) === piso && o.x < hay[0].x)), sube = faltan.find((o) => pies(o) < piso && hay.length && o.x < hay[0].x + 26);
    return toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'escala', sube ? [sube] : faltan) === j.id ? trepar(m, j, hay, luz + CORRE * k, piso, -1) : enFilaDer(m, j, luz + CORRE * k + 44);
  }
  // Todos contra la segunda pared, hasta que cae al pozo y hace de puente.
  if (q.y < 7 * T) return j.x + j.w < q.x - 14 * van.length ? pasar(m, j, q.x) : DER;
  // La caja grande: se pasa desde los hombros de uno, y del otro lado se la acercan para que cruce el último.
  const cruzo = (o: Jugador) => o.x > c.x + c.w - 8 || (pies(o) <= c.y && sobre(o, c)), faltan = van.filter((o) => !cruzo(o)), loma = 21 * T;
  if (cruzo(j)) {
    if (pies(j) <= c.y && sobre(j, c)) return DER;
    const atras = van.filter((o) => cruzo(o) && !(pies(o) <= c.y && sobre(o, c))).sort((x, y) => x.x - y.x);
    // Los que hacen falta para correrla se la acercan, y se quedan contra ella: si alguien la mueve no salen a buscarla de nuevo.
    const pisan = atras.filter((o) => pies(o) >= piso), van2 = [...pisan, ...atras.filter((o) => !pisan.includes(o))].slice(0, c.pide);
    if (faltan.length === 1 && van2.includes(j)) {
      if (c.x <= 24 * T) return 0;
      // Arriba de otro no empuja: se baja.
      if (!pisan.includes(j)) return pisan.some((o) => encimaDe(j, o) || (j.x < o.x + 13 && o.x < 33 * T)) ? DER : IZQ;
      return j.x > c.x + c.w + 14 * c.pide + 6 ? pasar(m, j, c.x + c.w + 4) : IZQ;
    }
    return faltan.length ? va(m, j, Math.max(c.x + c.w + 3 * T, 32 * T) + 14 * atras.indexOf(j), 6) : alFinal(m, j);
  }
  if (faltan.length === 1 && faltan[0] === j) {
    // Último: vuelve a la loma y cruza por arriba de la caja.
    if (c.x > 24 * T) return va(m, j, loma + 1);
    if (j.piso) salta.delete(j); else if (salta.has(j)) return DER;
    if (pies(j) > 7 * T + 1 || !j.piso) return pasar(m, j, loma + 1);
    if (j.x + j.w < loma + T - 2) return DER;
    salta.add(j);
    return DER | SALTAR;
  }
  const contra = c.x - j.w - 1, pie = faltan.find((o) => cerca(o, contra, 4) && pies(o) === piso);
  if (pie === j) return 0;
  if (!pie) return toma(m, r, 'pie', faltan.sort((x, y) => y.x - x.x || x.id - y.id)) === j.id ? pasar(m, j, contra) : enFila(m, j, contra - 3 * T);
  if (toma(m, r, 'arriba', faltan.filter((o) => o !== pie).sort((x, y) => y.x - x.x || x.id - y.id)) !== j.id) return enFila(m, j, contra - 3 * T);
  if (j.piso && encimaDe(j, pie)) return DER | pulso(m, SALTAR);
  return pies(j) <= pie.y && !j.piso ? (pies(j) <= c.y ? DER : hacia(j, pie.x)) : j.x < pie.x - 60 ? pasar(m, j, pie.x - 40) : montar(m, j, pie);
};
const encimaDe = (j: Jugador, q: Jugador) => pies(j) === q.y && sobre(j, q);
/** Lo mismo que `enFila`, a la derecha de `x`. */
const enFilaDer = (m: Mundo, j: Jugador, x: number) => va(m, j, x + 14 * vivos(m).filter((q) => q !== j && q.x > x - 14 && (q.x < j.x || (q.x === j.x && q.id < j.id))).length, 5);

// ---------- 1-3: uno arriba y otro abajo ----------
const arriba = (q: Jugador) => pies(q) <= 3 * T && q.x > 14 * T + 9;
const tercero: Hace = (m, j, r) => {
  const van = vivos(m), alto = van.find(arriba), piso = 10 * T, cajas = [...m.bloques].sort((p, q) => p.x - q.x), [e, f, h] = cajas;
  const abajo = m.botones.filter((b) => b.canal !== 'p').sort((p, q) => p.x - q.x), b1 = abajo[0], b4 = abajo[abajo.length - 1], listo = m.compuertas.every((d) => d.canal === 'p' || d.abierta);
  if (m.abierto && pies(j) > 3 * T) return alFinal(m, j);
  if (arriba(j)) {
    const b = m.botones.find((q) => q.canal === 'p')!;
    if (!b.activo) return pasar(m, j, b.x + 8);
    if (m.farol.de < 0) return pasar(m, j, m.farol.x);
    return listo || j.x > 32 * T - 10 ? DER : va(m, j, 31 * T - 6);
  }
  // Bajó con la lámpara, o ya pasó todo.
  if (j.x > 33 * T && m.farol.de === j.id) return alFinal(m, j);
  if (!m.puentes[0].firme && cajas.length === 1) {
    // Sin caja para la cabeza, la escalera la hacen entre todos desde el borde.
    const orilla = m.puentes[0].x, enBloque = j.piso && pies(j) < piso && (piso - pies(j)) % T === 0;
    if (enBloque) { salta.add(j); return porEscalones(m, j); }
    return alto || van.some((q) => q !== j && salta.has(q)) ? 0 : escalera(m, j, r, orilla - 8, piso, 1, van.length, van);
  }
  if (!m.puentes[0].firme) {
    const bajoCaja = (q: Jugador) => cajas.some((c) => c.y + c.h === q.y && sobre(q, c)), carga = van.filter(bajoCaja).sort((p, q) => q.x - p.x)[0], caja = cajas.find((c) => carga && c.y + c.h === carga.y && sobre(carga, c));
    if (pies(j) < piso - 40 || (j.x > 10 * T && pies(j) < piso)) return porEscalones(m, j);
    if (!carga || !caja) return 0;
    if (carga === j) return 0;
    const libres = van.filter((q) => q !== carga && !bajoCaja(q)), sube = toma(m, r, 'sube', (libres.length ? libres : van.filter((q) => q !== carga)).sort((p, q) => q.x - p.x));
    if (sube !== j.id) return 0;
    if (pies(j) === caja.y && j.piso) return DER | (j.x + j.w >= caja.x + caja.w + 6 ? SALTAR : 0);
    if (j.piso && pies(j) === carga.y) { salta.add(j); return DER | pulso(m, SALTAR); }
    if (j.piso) salta.delete(j); else if (salta.has(j)) return DER;
    // Quien la lleva no deja punta libre: se sube antes a la cabeza del de al lado.
    const base = Math.min(...van.filter(bajoCaja).map((q) => q.x)) >= caja.x && van.filter((q) => q !== carga && q !== j && pies(q) === pies(carga)).sort((p, q) => q.x - p.x)[0];
    if (base) return montar(m, j, base);
    // Al lado de la caja, en la punta libre de la cabeza de quien la lleva.
    if (pies(j) <= carga.y) return pies(j) <= caja.y ? DER : hacia(j, caja.x - j.w, 0);
    return j.piso ? pulso(m, SALTAR) : pies(j) < carga.y ? hacia(j, caja.x - j.w, 0) : 0;
  }
  return cajas.length === 1 ? conUna(m, j, r, e, abajo, !!alto) : conCajas(m, j, r, e, f, h, b1, b4, !!alto);
};
const porEscalones = (m: Mundo, j: Jugador): number => (j.piso ? DER | pulso(m, SALTAR) : DER);
type Bloque = Mundo['bloques'][number];
type Boton = Mundo['botones'][number];
/** Con una sola caja: va al primer botón y cada uno pisa otro. */
function conUna(m: Mundo, j: Jugador, r: Reparto, c: Bloque, botones: Boton[], falta: boolean): number {
  const van = vivos(m).filter((q) => !arriba(q)).sort((p, q) => q.x - p.x || p.id - q.id), piso = 10 * T, [b1, ...otros] = botones;
  // Quedó en los escalones, con la puerta de arriba ya cerrada: baja.
  if ((j.piso ? pies(j) < piso - 2 && pies(j) % T === 0 : pies(j) < piso - 3 * T) && j.x < 16 * T && j.x > 10 * T) return IZQ;
  if (!falta && !m.abierto) return va(m, j, 46 * T - 14 * van.indexOf(j), 5);
  if (c.x > b1.x + 9) return j.x > c.x + c.w - 2 ? IZQ : pasar(m, j, c.x + c.w + 4);
  if (c.x >= b1.x - 7) {
    // Las personas eligen; los bots, los que quedan libres, desde el más lejano.
    const pisado = (b: Boton) => van.some((q) => !r.son(q) && pies(q) === piso && q.x + q.w > b.x && q.x < b.x + b.w), libres = otros.filter((b) => !pisado(b)).reverse(), b = libres[van.filter(r.son).indexOf(j)];
    return b ? va(m, j, b.x + 2, 3) : j.x > c.x ? va(m, j, 46 * T, 5) : enFila(m, j, c.x - 2 * T);
  }
  const empuja = toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'empuja', van.filter((q) => r.son(q) && pies(q) === piso).sort((p, q) => Math.abs(p.x + 13 - c.x) - Math.abs(q.x + 13 - c.x)).slice(0, 1));
  // Antes del bloque del techo: abajo de él no se puede pasar por arriba de nadie.
  if (empuja !== j.id) return j.x > c.x ? pasar(m, j, c.x - 40) : enFila(m, j, Math.min(c.x - 2 * T, 20 * T));
  if (j.x + j.w > c.x + 2) return pasar(m, j, c.x - 24);
  return c.x - j.x - j.w > 6 ? pasar(m, j, c.x - j.w - 4) : DER;
}
/** Con el puente puesto: las tres cajas juntas sobre los tres primeros botones y alguien en el último. */
function conCajas(m: Mundo, j: Jugador, r: Reparto, e: Bloque, f: Bloque, h: Bloque, b1: Boton, b4: Boton, falta: boolean): number {
  const van = vivos(m).filter((q) => !arriba(q)), piso = 10 * T, puestas = e.x >= b1.x - 6 && e.x + e.w > b1.x + 2, traigo = e.y + e.h <= j.y && sobre(j, e);
  if (!falta && !m.abierto) return va(m, j, 37 * T + 14 * van.indexOf(j), 5);
  if (puestas) {
    const ultimo = van.find((q) => q.x + q.w > b4.x && q.x < b4.x + b4.w && pies(q) === piso);
    if (ultimo === j) return 0;
    const va4 = ultimo ? null : toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'cuarto', van.sort((p, q) => q.x - p.x || p.id - q.id));
    if (va4 === j.id) return j.x > b4.x + 6 && pies(j) === piso ? IZQ : pasar(m, j, b4.x);
    return j.x > h.x ? va(m, j, 36 * T + 14 * van.indexOf(j), 5) : enFila(m, j, e.x - 2 * T);
  }
  // Se pasó: la fila vuelve empujada desde el otro lado.
  if (e.x > b1.x + 10) return j.x > h.x + h.w - 2 ? IZQ : pasar(m, j, h.x + h.w + 4);
  // Con la caja en la cabeza camina hasta que el bloque se la tira.
  if (traigo) return DER;
  if (e.y + e.h < piso) return j.x > e.x - 4 ? 0 : van.length > 1 ? enFila(m, j, Math.min(e.x, 16 * T) - 2 * T) : DER;
  // Alguien quedó entre la caja y el bloque: le dejan lugar para que la corra y salga.
  const metido = van.find((q) => q.x > e.x + 3 && q.x + q.w > e.x + e.w + 2 && q.x < 24 * T && pies(q) > e.y && e.x + e.w > 21 * T - 10);
  if (metido) return metido === j ? IZQ : j.x > e.x ? 0 : enFila(m, j, e.x - 4 * T);
  const empuja = toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'empuja', van.filter((q) => pies(q) === piso || !q.piso).sort((p, q) => Math.abs(p.x + 13 - e.x) - Math.abs(q.x + 13 - e.x)));
  if (j.piso && pies(j) < piso) return IZQ;
  if (empuja !== j.id) return j.x > e.x ? pasar(m, j, e.x - 40) : enFila(m, j, e.x - 2 * T);
  if (pies(j) <= e.y && sobre(j, e)) return IZQ;
  // Quedó del otro lado de la caja: la corre un poco y la salta.
  if (j.x + j.w > e.x + 2) {
    return IZQ | (j.x < e.x + e.w + 6 && (j.x + j.w < 22 * T || j.x >= 23 * T) ? pulso(m, SALTAR) : 0);
  }
  return e.x - j.x - j.w > 6 ? pasar(m, j, e.x - j.w - 4) : DER;
}

// ---------- 1-4: el que baja y vuelve con todos, y la pared que empuja ----------
const cuarto: Hace = (m, j, r) => {
  const chica = m.plataformas.find((p) => !p.pared)!, pared = m.plataformas.find((p) => p.pared)!, [baja, sube] = m.ascensores, van = vivos(m), alto = 5 * T;
  const tengo = m.farol.de >= 0, borde = baja.x + baja.w, arriba = (q: Jugador) => pies(q) <= alto + 20;
  if (busca.has(j)) { if (pies(j) > alto + 12 || !van.some((q) => pies(q) > alto + 12)) busca.delete(j); else return hacia(j, sube.x + 30); }
  if (j.x > 48 * T - 6 && pies(j) <= alto) return entrar(m, j, sube, alto, r);
  // Pasados los escalones, todos al último ascensor.
  const cruzaron = tengo && van.every((q) => q.x > borde - 4);
  if (j.x > 36 * T || (cruzaron && arriba(j))) {
    if (j.x < 41 * T) return pasar(m, j, 41 * T + 2);
    // Pide a dos: el que queda solo espera a que bajen a buscarlo.
    return salir(m, j, sube, alto) ?? subirse(m, j, sube, sube.x - 20);
  }
  // Ya salió del otro lado, y los que faltan pueden solos: sigue.
  const quedan = van.filter((q) => q !== j && q.x <= borde - 4);
  if (tengo && arriba(j) && j.x > borde - 5 && quedan.every((q) => enLift(m, q, baja) && q.x > pared.x)) return pasar(m, j, 41 * T + 2);
  // Con la lámpara ya no hace falta bajar: el que pasó deja el lugar libre y espera de ese lado. Con uno menos el ascensor sube solo con los demás.
  const yaFuera = pies(j) < alto && j.x > borde - 20 && van.some((q) => encimaDe(j, q) && q.x > borde - 5);
  if (tengo && arriba(j) && j.piso && (j.x > borde - 5 || yaFuera)) {
    const puestos = van.filter((q) => q !== j && arriba(q) && (q.x > j.x || (q.x === j.x && q.id < j.id))).length;
    return va(m, j, borde + 70 - 14 * Math.min(puestos, 4), 6);
  }
  const abajoDerecha = j.x >= borde - 4 && !arriba(j), viaja = enLift(m, j, baja) || (sobre(j, baja) && pies(j) <= baja.y + 2 && !(j.piso && baja.y > alto + 1 && pies(j) <= alto));
  if (abajoDerecha && !viaja) {
    if (!tengo) return pasar(m, j, m.farol.x) | (Math.abs(m.farol.x - j.x) < 12 ? pulso(m, SALTAR) : 0);
    // Sigue abajo con los demás: vuelve a subirse.
    if (baja.y > baja.tope - 8) return subirse(m, j, baja, baja.x - 20);
    return volver(m, j, chica);
  }
  if (!viaja && (!arriba(j) || (j.x < chica.x + chica.w && j.x + j.w > chica.x && pies(j) <= chica.y))) return volver(m, j, chica);
  const todos = van.filter((q) => enLift(m, q, baja)).length >= baja.pide, atras = (q: Jugador) => q.x > pared.x;
  if (viaja) {
    // La torre llega al techo y no lo deja subir: el de la punta se tira para el lado libre.
    if (j.piso && baja.y > alto && baja.y < alto + 20 && j.y < T + 3 && pies(j) < baja.y) return DER;
    // Asomado abajo de la repisa la traba.
    if (j.piso && baja.y > alto + 14 && j.x + j.w > borde && tengo) return IZQ;
    // Si ya fue uno, los demás se quedan: sin su peso, el ascensor sube y no hay cómo volver.
    if (!tengo && baja.y > 8 * T && todos && !van.some((q) => q !== j && q.x > borde && q.x < 36 * T && !arriba(q))) {
      // El del piso que está más cerca. Si lleva a otro justo en la punta, va ese, que si no faltaría peso; los demás de arriba chocan contra la repisa y se quedan.
      const piden = van.filter((q) => pies(q) === baja.y && sobre(q, baja)).sort((p, q) => q.x - p.x), enPunta = van.find((q) => q.piso && piden[0] && encimaDe(q, piden[0]) && q.x > borde - 6 && q.y > 6 * T && !lleva(m, q));
      if (punta(m, r, 'lampara', enPunta ? [enPunta] : piden) === j.id) return DER;
    }
    const yaSalio = van.some((q) => arriba(q) && q.x >= borde - 4), libreArriba = pared.x < baja.x - 4 && van.every((q) => enLift(m, q, baja) || (q.x >= borde - 4 ? arriba(q) || q.x > 36 * T : !q.piso));
    const fuera = salir(m, j, baja, alto);
    if (tengo && fuera !== null && j.x > pared.x) return fuera;
    // Con la pared del otro lado, saltan todos a la vez: en el aire no pesan, y el ascensor sube.
    if (tengo && baja.y > alto && baja.y < 9 * T - 1 && !yaSalio && libreArriba && j.piso && !lleva(m, j)) return pulso(m, SALTAR);
    if (tengo && baja.y >= 9 * T - 1 && libreArriba && j.piso && !lleva(m, j)) return pulso(m, SALTAR);
    if (baja.y > alto + 2) return j.piso ? (pies(j) === baja.y && j.x < baja.x + 2 ? DER : 0) : hacia(j, Math.min(Math.max(j.x, baja.x + 4), borde - 16));
    if (atras(j) && j.x < baja.x + 3) return DER;
    // Hace lugar si el de al lado no termina de entrar.
    return atras(j) ? (j.x > borde - 16 || (j.x > pared.x + 22 && j.x > baja.x + 2 && van.some((q) => q.x > j.x && q.x + q.w > borde && q.x - j.x < 28 && pies(q) <= alto)) ? IZQ : 0) : detras(m, j, pared, borde - 14);
  }
  // Del lado de la salida, esperando: vuelve al ascensor en cuanto la pared deja.
  if (atras(j)) return j.x > borde - 14 ? pasar(m, j, borde - 16) : subirse(m, j, baja, 23 * T);
  // Ya bajó con los demás: se deja caer con ellos.
  if (baja.y > alto + 1) return pared.x > baja.x + 20 || pared.x < 21 * T ? hacia(j, baja.x + 20) : detras(m, j, pared, 23 * T + 3);
  if (pared.x < baja.x + 24) return detras(m, j, pared, 23 * T + 3);
  return subirse(m, j, baja, 23 * T);
};
/** Va para la derecha detrás de la pared, sin pegarse ni saltarse a los de adelante. */
const detras = (m: Mundo, j: Jugador, p: { x: number }, x: number): number => {
  const tope = Math.min(x, p.x - 15), fila = vivos(m).filter((q) => q !== j && pies(q) === 5 * T && q.x > 19 * T - 8 && q.x < p.x), izq = 19 * T - 4;
  if (pies(j) < 5 * T && j.piso) return 0;
  const delante = fila.filter((q) => q.x > j.x || (q.x === j.x && q.id < j.id)).length, lugar = tope - 13 * delante;
  if (lugar >= izq) return cerca(j, lugar) ? 0 : pies(j) < 5 * T ? hacia(j, lugar) : andar(m, j, lugar, 3);
  // No entra en el piso: arriba de otro.
  const base = fila.filter((q) => !lleva(m, q)).sort((a, b) => Math.abs(a.x - j.x) - Math.abs(b.x - j.x))[0];
  return base && p.x > 19 * T + 30 ? montar(m, j, base) : hacia(j, izq);
};
/** De abajo hasta la repisa por la plataforma chica: de a tres, y de a uno por vez el salto. Con la pared en la punta esperan, porque los tiraría. */
function volver(m: Mundo, j: Jugador, p: { x: number; y: number; w: number }): number {
  const alto = 5 * T, borde = p.x + p.w, pared = m.plataformas.find((q) => q.pared)!, otros = vivos(m).filter((q) => q !== j);
  const van = otros.filter((q) => pies(q) <= p.y && pies(q) > alto + 4 && q.x + q.w > p.x && q.x < 19 * T);
  if (pies(j) <= p.y && j.x + j.w > p.x && j.x < 19 * T) {
    if (!j.piso) return salta.has(j) ? DER : hacia(j, Math.min(borde - 14, ...van.filter((q) => q.x > j.x).map((q) => q.x - 13)));
    // Sin refugio, solo detrás de la pared cuando recién sale: así llegan todos en la misma vuelta.
    const justo = pared.desde > 20 * T || (pared.ida && pared.x < pared.desde + (otros.some((q) => pies(q) <= alto && q.x > 19 * T) ? 170 : 110) && otros.every((q) => (van.includes(q) && q.piso) || (pies(q) <= alto && q.x < pared.x)));
    const listo = justo && p.y <= alto + 22 && pared.x > pared.desde + 32 && (pared.ida || pared.x > pared.desde + 80) && !van.some((q) => (q.x > j.x && !encimaDe(j, q)) || (!q.piso && q.x + q.w > borde - 6))
      && !otros.some((q) => !encimaDe(q, j) && q.x > borde - 12 && q.x < 19 * T + 24 && pies(q) <= alto + 20);
    salta.delete(j);
    if (listo && j.x + j.w >= borde - 1) { salta.add(j); return DER | pulso(m, SALTAR); }
    if (listo) return DER;
    const delante = van.filter((q) => pies(q) === pies(j) && q.x > j.x).length;
    return pies(j) === p.y ? va(m, j, borde - 13 - 13 * delante, 2) : 0;
  }
  if (!j.piso && j.x > p.x - 30 && j.x < p.x) return DER;
  if (j.x > p.x - 12) return pasar(m, j, p.x - 40);
  const tapa = otros.some((q) => q.x > j.x && q.x - j.x < 16 && Math.abs(q.y - j.y) < 14);
  if (p.y >= 8 * T - 4 && van.length < p.w / 16 && !van.some((q) => q.x < p.x + 15) && j.x > p.x - 70) return tapa ? 0 : DER | (j.x + j.w >= p.x - 8 && j.piso && !lleva(m, j) ? pulso(m, SALTAR) : 0);
  return enFila(m, j, p.x - 44);
}

// ---------- Con soga: cada uno tiene su lugar en la fila ----------
/** Qué punta de la soga va adelante: la que está más a la derecha. Se decide una vez, antes de colgarse. */
const puntas = new WeakMap<Mundo, boolean>();
/** De la punta de adelante hacia atrás, y el lugar de `j`. `fijo`: ya no se elige de nuevo. */
function atadosEnFila(m: Mundo, j: Jugador, fijo: boolean): { fila: Jugador[]; p: number } {
  const van = vivos(m), ultima = puntas.get(m);
  const ahora = fijo && ultima !== undefined ? ultima : van[van.length - 1].x >= van[0].x;
  puntas.set(m, ahora);
  const fila = ahora ? [...van].reverse() : van;
  return { fila, p: fila.indexOf(j) };
}
const lejosDe = (a: Jugador, b: Jugador) => Math.hypot(a.x - b.x, pies(a) - pies(b));
/** Camina atrás del que tiene adelante, hacia `s`, sin dejar atrás al que viene. El primero va a `x`. */
function enSoga(m: Mundo, j: Jugador, fila: Jugador[], p: number, x: number, s: 1 | -1 = 1, tope = 1e6): number {
  const a = fila[p - 1], b = fila[p + 1], largo = m.reglas.cuerda! * T, meta = Math.min(tope, a ? a.x - s * 16 : x);
  if (!j.piso) return hacia(j, meta);
  // Quedó adelante de quien tendría que ir primero: lo espera. Si la soga no le da para saltarlo, vuelve él.
  const tapo = fila.find((q, i) => i > 0 && i < p && q.piso && pies(q) === pies(j) && (j.x - q.x) * s > 0 && (j.x - q.x) * s < 20 && lejosDe(q, fila[i - 1]) > largo - 6);
  if (tapo && !lleva(m, j)) return pasar(m, j, tapo.x - s * 24);
  if ((meta - j.x) * s < 3) return encimaDeAlguien(m, j) && (meta - j.x) * s > -40 ? bajar(-s) : 0;
  if (b && (j.x - b.x) * s > 0 && lejosDe(j, b) > largo - 8) return 0;
  // El de atrás tiene a otro adelante y la soga no lo deja saltarlo: le afloja.
  // Con el que viene atrás en la cabeza, lo lleva.
  if (s < 0 && b && encimaDe(b, j)) return IZQ;
  const suelta = aflojar(m, j, b, s);
  if (suelta !== null) return suelta;
  // Se le adelantó el que viene atrás: lo salta para recuperar el lugar.
  if (b && (b.x - j.x) * s > 0 && (b.x - j.x) * s < 20 && !encimaDe(b, j)) return pasar(m, j, meta);
  return andar(m, j, meta, 3);
}
/** ¿Tiene `q` a otro pegado adelante, a su altura? */
const tapado = (m: Mundo, q: Jugador, s: number) => vivos(m).some((o) => o !== q && o.piso && pies(o) === pies(q) && (o.x - q.x) * s > 0 && (o.x - q.x) * s < 20);
const aflojando = new WeakSet<Jugador>();
/** Le da soga al de atrás mientras tenga a otro adelante; `null`, si no hace falta. */
function aflojar(m: Mundo, j: Jugador, b: Jugador | undefined, s: number): number | null {
  const largo = m.reglas.cuerda! * T;
  if (!b || !j.piso || !tapado(m, b, s) || (!aflojando.has(j) && (!b.piso || lejosDe(j, b) <= largo - 8))) { aflojando.delete(j); return null; }
  aflojando.add(j);
  return lejosDe(j, b) > largo - 26 ? (s > 0 ? IZQ : DER) : 0;
}
const encimaDeAlguien = (m: Mundo, j: Jugador) => vivos(m).some((q) => q !== j && encimaDe(j, q));
/** Los que vienen haciendo lugar: arrancan cuando falta un paso largo y siguen hasta llegar, para no andar a saltitos. */
const cediendo = new WeakSet<Jugador>();
/** Al que cuelga de él lo sube caminando para el otro lado; los demás le hacen lugar, sin que la soga quede tirante. */
const ceder = (j: Jugador, atras: Jugador | undefined, cuelga: boolean, tope: number, s: 1 | -1, arranca = 8, aire = 24): number => {
  if (!atras) return 0;
  if (cuelga) return s > 0 ? DER : IZQ;
  const x = s > 0 ? Math.min(tope, atras.x + aire) : Math.max(tope, atras.x - aire);
  const falta = (x - j.x) * s;
  if (falta <= (arranca > 2 ? 0 : 2)) cediendo.delete(j); else if (falta > arranca) cediendo.add(j);
  return cediendo.has(j) ? (s > 0 ? DER : IZQ) : 0;
};
/** Sube a la cabeza del que sigue y desde ahí salta. `espera`: dónde se para mientras; `pie`: dónde se pone el otro, y `borde`, hasta dónde lo lleva después. */
function relevo(m: Mundo, j: Jugador, fila: Jugador[], p: number, c: number, piso: number, lugares: { espera: number; pie: number; borde: number; salto: number }, sala = false): number {
  const sube = fila[c], base = fila[c + 1], arriba = encimaDe(sube, base) && sube.piso;
  if (j === sube) {
    if (salta.has(j)) { if (!j.piso) return p && j.x > fila[p - 1].x - 14 && j.x > lugares.borde + 6 && pies(fila[p - 1]) < piso ? 0 : DER; salta.delete(j); }
    if (arriba) {
      if (base.x < lugares.borde - 2 || pies(base) > piso) return 0;
      if (j.x < Math.min(base.x + 6, lugares.salto)) return DER;
      salta.add(j);
      return DER | pulso(m, SALTAR);
    }
    if (cerca(base, lugares.pie, 4) && pies(base) === piso) return pies(j) < base.y || !j.piso ? hacia(j, base.x + 2) : montar(m, j, base);
    return j.piso && pies(j) <= piso ? va(m, j, lugares.espera, 2) : pasar(m, j, lugares.espera);
  }
  // De a dos, si la persona viene atrás, el bot va igual a hacerle de escalón.
  if (sala && fila.length === 2 && !arriba && sube.piso && pies(j) === piso && pies(sube) === piso) return va(m, j, lugares.pie, 2);
  // Quedó arriba de alguien: baja a su lugar, si está libre.
  if (j.piso && pies(j) < piso) return hacia(j, fila.some((q, i) => i > c + 1 && pies(q) === piso && Math.abs(q.x - lugares.pie) < 13) ? lugares.espera : lugares.pie, 0);
  // Con alguien en la cabeza lo lleva hasta el borde.
  if (arriba) return j.x < lugares.borde ? DER : 0;
  if (salta.has(sube) && !sube.piso) return 0;
  const suelta = j.x > fila[p + 1]?.x === lugares.espera > lugares.pie ? aflojar(m, j, fila[p + 1], lugares.espera > lugares.pie ? 1 : -1) : null;
  if (suelta !== null) return suelta;
  return cerca(sube, lugares.espera, 6) || pies(sube) <= base.y ? va(m, j, lugares.pie, 2) : pies(j) === piso ? enSoga(m, j, fila, p, lugares.pie, lugares.espera > lugares.pie ? 1 : -1) : 0;
}

// ---------- 2-1: cruzar el pozo atados, y bajar a alguien hasta la lámpara ----------
const parado = new WeakMap<Jugador, { x: number; y: number; desde: number; tick: number }>();
/** Pasos que lleva quieto, haciendo pie. */
function quieto(m: Mundo, q: Jugador): number {
  const v = parado.get(q) ?? { x: q.x, y: q.y, desde: m.tick, tick: -1 };
  if (v.tick !== m.tick) {
    if (!q.piso || Math.abs(q.x - v.x) > 2 || q.y !== v.y || v.tick < m.tick - 30) { v.x = q.x; v.y = q.y; v.desde = m.tick; }
    v.tick = m.tick; parado.set(q, v);
  }
  return m.tick - v.desde;
}
/** Quién sube a la plataforma lo elige la persona. El bot le hace de escalón; si ella se queda quieta contra la pared, es ella el escalón y sube él. */
function eligeLaPersona(m: Mundo, r: Reparto, orilla: number, alto: number, piso: number): void {
  const van = vivos(m), ultimo = van.length - 1, deBot = puntas.get(m) ? ultimo : 0, primero = van[deBot], otro = van[ultimo - deBot];
  if (van.some((q) => q.cuelga || (pies(q) > piso + 2 && q.x > orilla - 40))) return;
  const arriba = (q: Jugador) => q.piso && pies(q) <= alto && q.x > orilla - 14;
  // Subió el de la otra punta: los que se tiran son los que quedaron abajo.
  if (arriba(otro) && !arriba(primero)) { puntas.set(m, !puntas.get(m)); return; }
  // Mientras uno está saltando a la plataforma ya está decidido.
  if (van.length > 2 || van.some((q) => q.x > orilla - 9 || pies(q) < piso - 16) || van.filter(r.son).length !== 1) return;
  const bot = van.find(r.son)!, ella = van.find((q) => q !== bot)!, espera = quieto(m, ella);
  if (van.some((q) => q.x < orilla - 9 * T)) return;
  const sube = encimaDe(ella, bot) || !ella.piso ? true : espera > 150 && ella.x > orilla - 60 && pies(ella) === piso ? false : null;
  const antes = memoria(m, r).quien.get('sube') ?? ella.id, ahora = sube === null ? antes : sube ? ella.id : bot.id;
  memoria(m, r).quien.set('sube', ahora);
  puntas.set(m, van[ultimo].id === ahora);
}

const colgados: Hace = (m, j, r) => {
  const alto = 4 * T, orilla = 41 * T, fin = 55 * T, piso = 6 * T, dos = m.nivel.mapa[7][30] !== '#', x0 = 432, x1 = dos ? 512 : 464;
  const van = vivos(m), arriba = (q: Jugador) => pies(q) <= alto && q.x > orilla - 14, hondo = Math.round((m.cuna.y - alto) / (3 * T));
  const empezo = van.some((q) => q.x > x0 - 14), llegaron = van.every((q) => q.x >= x1 - 11);
  if (llegaron && r.sala) eligeLaPersona(m, r, orilla, alto, piso);
  const { fila, p } = atadosEnFila(m, j, empezo), n = fila.length, a = fila[p - 1], b = fila[p + 1], cuelgan = Math.min(hondo, n - 1), sostiene = n - cuelgan - 1;
  if (van.every((q) => pies(q) <= piso && q.x > fin - 14)) return m.abierto || m.farol.de < 0 || van.length < 3 ? alFinal(m, j) : m.farol.de === j.id ? pasar(m, j, m.portal.x + 2) : ceder(j, b, false, 67 * T - 13 - 13 * p, 1);
  const cruzo = (q: Jugador) => q.x >= x1 - 11 && (q.piso || q.x >= x1);
  if (!van.every(cruzo) && !van.some(arriba)) {
    // El pozo, de a uno: el de adelante hace lugar y el de atrás se arrima.
    if (salta.has(j)) { if (!j.piso) return DER; salta.delete(j); }
    const cubo = (q: Jugador) => dos && q.x > 452 && q.x < 480 && pies(q) <= piso;
    // Quedó colgado de un escalón antes del pozo: se trepa.
    if (j.cuelga && j.x < x0 - 40) return DER;
    // Se quedó corto en el pozo: se agarra del filo para el lado del que lo sostiene.
    if (!j.piso && j.x > x0 - 11 && !cruzo(j) && (a ? cruzo(a) || cubo(a) : false)) return DER;
    if (j.cuelga || (!j.piso && pies(j) > piso + 2 && j.x > x0 - 12)) return 0;
    // Se cayó alguien: lo suben caminando para atrás o para adelante.
    const caido = [a, b].find((q) => q && !cruzo(q) && (q.cuelga || pies(q) > piso + 4) && q.x > x0 - 12);
    // Si cayó uno del medio, lo suben los que ya pasaron, y los de atrás le aflojan la soga.
    if (caido && caido === a && fila[p - 2] && cruzo(fila[p - 2])) return j.x < x0 - 14 ? DER : 0;
    if (caido) return cubo(j) ? 0 : caido.x > j.x ? IZQ : DER;
    // Los de los costados hacen lugar para que lo puedan subir.
    if (!cruzo(j) && a && j.piso && van.some((q) => q.cuelga)) return hacia(j, Math.min(a.x - 24, x0 - 17), 3);
    if (cruzo(j) && b && van.some((q) => q.cuelga)) return hacia(j, Math.min(b.x + 24, orilla - 13 - 13 * p), 3);
    if (cruzo(j)) return b && !cruzo(b) ? va(m, j, dos ? x1 + 7 : x1 + 20, 1) : enSoga(m, j, fila, p, orilla - 13);
    if (cubo(j)) {
      if (b && !cubo(b)) return j.piso ? hacia(j, 476, 0) : hacia(j, 470);
      if (a && !(cruzo(a) && a.x > x1 + 4)) return j.piso ? hacia(j, 454, 0) : 0;
      if (j.x < 477) return DER;
      salta.add(j);
      return DER | pulso(m, SALTAR);
    }
    if (j.x < x0 - 60 || !j.piso) return enSoga(m, j, fila, p, x0 - 17, 1, x0 - 17);
    const libre = !a || (dos ? cubo(a) && a.x > 474 && a.piso : a.piso && a.x >= x1 + 18), junto = !b || (b.piso && j.x - b.x < 26);
    if (!a || cruzo(a) || cubo(a)) {
      // Camina hasta la punta sin saltar, y ahí espera a que los dos de al lado estén en su lugar.
      if (j.x < x0 - 19) return enSoga(m, j, fila, p, x0 - 17, 1, x0 - 17) || (libre ? DER : 0);
      if (j.x < x0 - 4) return b && lejosDe(j, b) > 30 ? 0 : DER;
      if (!libre || !junto) return 0;
      salta.add(j);
      return DER | pulso(m, SALTAR);
    }
    return enSoga(m, j, fila, p, x0 - 17, 1, x0 - 17);
  }
  const paso = (q: Jugador) => q.x > fin - 13 && pies(q) <= piso && q.piso;
  const c = fila.findIndex((q, i) => i <= sostiene && !arriba(q) && !paso(q));
  if (c >= 0 && !fila.some((q) => q.x > orilla && pies(q) > piso + 2)) {
    // La persona hace de escalón donde se haya parado: se sube desde ahí.
    const pie = fila[c + 1];
    if (r.sala && n === 2 && p === c && !r.son(pie) && pies(pie) === piso && quieto(m, pie) > 60 && pie.x > orilla - 60) {
      if (!encimaDe(j, pie) || !j.piso) return salta.has(j) && !j.piso ? DER : (salta.delete(j), pies(j) < pie.y || !j.piso ? hacia(j, pie.x + 2) : montar(m, j, pie));
      if (j.x < Math.min(pie.x + 6, orilla - 13)) return DER;
      if (j.x < orilla - 34) return 0;
      salta.add(j);
      return DER | pulso(m, SALTAR);
    }
    if (p < c) return va(m, j, orilla + 18 + 16 * (c - 1 - p), 3);
    if (p <= c + 1) return relevo(m, j, fila, p, c, piso, { espera: orilla - 13, pie: orilla - 28, borde: orilla - 14, salto: orilla - 13 }, r.sala);
    const x = orilla - 28 - 15 * (p - c - 1);
    // Tapa el lugar de otro: vuelve a la fila.
    if (j.piso && j.x > x + 8 && !lleva(m, j)) return pasar(m, j, x);
    // Quedó arriba de otro que espera: se baja, si no nadie puede saltarlos.
    const sigue = enSoga(m, j, fila, p, 0);
    return j.piso && encimaDeAlguien(m, j) ? sigue : sigue && andar(m, j, x, 3);
  }
  const quien = fila[sostiene], bajo = (q?: Jugador) => !!q && !paso(q) && (!q.piso || pies(q) > piso);
  if (p > sostiene) {
    // Los que cuelgan: se dejan caer cuando el de arriba está cerca, y después dependen de él.
    if (paso(j)) return b && !paso(b) ? DER : ceder(j, b, false, 67 * T - 13, 1);
    if (!j.piso) return 0;
    if (a && !a.piso) return DER;
    return quien.x >= orilla + 16 && (quien.x < orilla + 50 || !r.son(quien)) ? DER : 0;
  }
  if (p < sostiene) {
    // Se le adelantó uno que va después: lo pasa.
    if (j.piso && fila.some((q, i) => i > p && q.piso && pies(q) === pies(j) && q.x > j.x && q.x - j.x < 20)) return pasar(m, j, j.x + 40);
    // La soga le queda corta para saltar al que viene atrás: vuelve un poco.
    if (j.piso && b && pies(b) === pies(j) && j.x - b.x > 48) return IZQ;
    const atras = fila.filter((q, i) => i > p && pies(q) === pies(j)).sort((q, o) => o.x - q.x)[0];
    // Hasta tener la lámpara nadie baja de la plataforma: puede hacer falta volver.
    return ceder(j, atras && b && atras.x > b.x ? atras : b, false, m.farol.de < 0 ? 54 * T - 14 * p : 67 * T - 13 - 13 * p, 1);
  }
  // El que sostiene: espera a que bajen todos, y pasa con ellos por la lámpara.
  if (fila.some((q, i) => i > p && q.piso && q.x < orilla)) return hacia(j, orilla + 22, 4);
  if (m.farol.de < 0) { const ultimo = fila[n - 1], falta = m.farol.x - 1 - ultimo.x; return Math.abs(falta) < 2 ? 0 : falta > 0 ? DER : IZQ; }
  return ceder(j, b, bajo(b), 67 * T - 13 - 13 * p, 1);
};

// ---------- 2-3: la lámpara a la izquierda, la vuelta por la derecha y todos adentro ----------
const anillo: Hace = (m, j) => {
  const techo = 4 * T, izq = 4 * T, der = 22 * T, suelo = 11 * T, escalon = 10 * T, escalonFin = 9 * T, meseta = 8 * T, van = vivos(m);
  const encimaDelAnillo = (q: Jugador) => pies(q) <= techo && q.x > izq - 12 && q.x < der;
  const { fila, p } = atadosEnFila(m, j, m.tick > 1), n = fila.length, a = fila[p - 1], b = fila[p + 1], cuelgan = n < 4 ? 1 : 2, sostiene = n - cuelgan - 1;
  const adentro = (q: Jugador) => pies(q) <= meseta && pies(q) > techo + 8 && q.x > 11 * T - 12 && q.x < 20 * T;
  // Ya adentro, el que quedó lejos se arrima: si no, la soga frena al que tiene que pasar.
  const lejano = [a, b].find((q) => q && !q.dentro && lejosDe(j, q) > m.reglas.cuerda! * T - 12);
  if (van.every(adentro) && lejano && j.piso && m.farol.de !== j.id) return hacia(j, lejano.x);
  // Los que están entre la lámpara y el portal se quedan quietos: si saltan todos a la vez, se chocan en el aire.
  const luz = van.find((q) => q.id === m.farol.de);
  if (van.every(adentro) && !m.abierto && luz && luz !== j && !encimaDe(j, luz) && j.x > luz.x && j.x < m.portal.x - 6) return 0;
  if (van.every((q) => adentro(q) && q.piso) || (m.abierto && n < m.jugadores.length)) return alFinal(m, j);
  // Primero la lámpara: se descuelgan los de la punta de atrás.
  if (m.farol.de < 0) {
    if (p > sostiene) {
      if (!j.piso) return j.cuelga ? 0 : IZQ;
      const cayo = !b || pies(b) > techo + 4;
      return cayo && (p === sostiene + 1 ? fila[sostiene].x < izq + 44 : a.x < izq + 44) ? IZQ : va(m, j, izq + 2 + 14 * (n - 1 - p), 2);
    }
    return b && (!b.piso || pies(b) > techo) ? hacia(j, izq + 14 * (sostiene - p), 1) : (n < 5 ? va : andar)(m, j, izq + 4 + 14 * (n - 1 - p), 2);
  }
  const subiendo = fila.find((q) => q.x < izq + 4 && pies(q) > techo);
  if (subiendo || (encimaDelAnillo(j) && j.x < izq + 60 && van.some((q) => q.x < izq && !encimaDelAnillo(q)))) {
    if (!j.piso) return 0;
    return ceder(j, b, !!b && b.x < izq + 4 && pies(b) > techo, der - 16 - 14 * p, 1);
  }
  if (pies(j) <= techo && j.x < der) {
    // Por arriba hasta la punta, y para abajo de a uno.
    if (!j.piso) return DER;
    if (a && encimaDelAnillo(a)) return enSoga(m, j, fila, p, 0);
    if (b && encimaDelAnillo(b) && j.x - b.x > m.reglas.cuerda! * T - 10) return 0;
    return DER;
  }
  if (j.x >= 20 * T - 12 && !adentro(j) && pies(j) < suelo - 2 && !(j.piso && encimaDeAlguien(m, j))) return pies(j) - j.h >= 9 * T ? IZQ : 0;
  // Abajo del labio no se puede pasar por arriba de nadie: el que se adelantó sube al escalón y deja el lugar.
  if (j.piso && j.x < 12 * T + 4 && !adentro(j) && fila.some((q, i) => i < p && !adentro(q) && q.x > j.x && q.x < 14 * T && pies(q) > escalon - 14 && (q.x > 9 * T || !q.piso))) return pasar(m, j, 98);
  if (j.x > 10 * T + 4 && !adentro(j)) {
    // Abajo del anillo, en fila para la izquierda.
    if (!j.piso) return IZQ;
    const delante = van.filter((q) => q !== j && !adentro(q) && q.x < j.x && pies(q) > techo + 40);
    // Al caer juntos pueden quedar apilados: los de arriba van con él, no lo tapan.
    const enTorre = (q: Jugador) => encimaDe(q, j) || (q.piso && pies(q) < j.y + 2 && Math.abs(q.x - j.x) < 12 && lleva(m, j));
    const c0 = fila.findIndex((q) => !adentro(q));
    // De a uno por arriba: si ya hay otro cruzando, se baja para atrás.
    const otro = van.some((q) => q !== j && pies(q) < suelo && pies(q) > meseta && q.x > escalonFin && Math.abs(q.x - j.x) < 30 && encimaDeAlguien(m, q));
    if (otro && encimaDeAlguien(m, j) && van.some((q) => q.x < j.x && pies(q) === pies(j) && j.x - q.x < 15)) return DER;
    if (encimaDeAlguien(m, j) && van.some((q) => encimaDe(j, q) && fila.indexOf(q) < p)) return j.x < 21 * T ? DER : 0;
    // Se le adelantó uno que va después: lo salta.
    if (delante.some((q) => j.x - q.x < 20 && fila.indexOf(q) > p && !enTorre(q))) return otro && pies(j) === suelo ? 0 : pasar(m, j, j.x - 60);
    // El que sigue de escalón entra; los demás esperan abajo.
    if (p > c0 + 1) return enSoga(m, j, fila, p, 0, -1) && (delante.some((q) => j.x - q.x < 15 && !enTorre(q)) ? 0 : j.x > 150 + 14 * (p - c0 - 2) ? IZQ : 0);
    if (b && lejosDe(j, b) > m.reglas.cuerda! * T - 4) return 0;
    return delante.some((q) => j.x - q.x < 14 && pies(q) === pies(j)) ? 0 : ir(m, j, -1);
  }
  const c = fila.findIndex((q) => !adentro(q)), sube = fila[c];
  if (c < 0) return alFinal(m, j);
  if (p < c) {
    // Ya entraron: hacen lugar, y el último de ellos sube al que falta.
    const tira = c === n - 1 && sube.x > 120 && !sube.piso;
    if (p < c - 1) return ceder(j, fila[p + 1], tira, 20 * T - 13 - 13 * p, 1, 2, 18);
    // Mientras el último viene por abajo, le da soga desde la punta.
    if (c === n - 1) return tira ? DER : pies(sube) > escalon ? hacia(j, m.reglas.cuerda! < 5 ? 168 : 190, 2) : hacia(j, Math.min(20 * T - 13 - 12 * p, sube.x + m.reglas.cuerda! * T - 14), 3);
    const listo = encimaDe(sube, fila[c + 1]) && fila[c + 1].x > 134;
    return hacia(j, listo || salta.has(sube) ? 196 : 168, 2);
  }
  if (c === n - 1) {
    // El último no tiene de quién treparse: salta y lo suben.
    if (salta.has(j)) { if (!j.piso) return DER; salta.delete(j); }
    if (pies(j) > escalon) return pasar(m, j, 130);
    if (j.x < 141) return DER;
    if (!fila[c - 1].piso || fila[c - 1].x < sube.x + (m.reglas.cuerda! < 5 ? 34 : 76)) return 0;
    salta.add(j);
    return DER | pulso(m, SALTAR);
  }
  if (p <= c + 1) return relevo(m, j, fila, p, c, escalon, { espera: 119, pie: 133, borde: 140, salto: 1e6 });
  return 0;
};

// ---------- 2-2: uno camina con todos encima ----------
const sinFrenar: Hace = (m, j, r) => {
  const piso = 10 * T, borde = 21 * T, fin = 48 * T, van = vivos(m), mem = memoria(m, { son: siempre, espera: 0 });
  const vuelta = sinSalida(m, j, borde, fin, piso);
  if (vuelta !== null) return vuelta;
  // Una persona parada en la punta hace de base, y se le suben ahí. Si nadie se pone, a un bot solo le toca a él después de un rato.
  const deBase = !r.sala ? undefined : van.find((q) => !r.son(q) && q.piso && pies(q) === piso && q.x > borde - 40 && q.x <= borde - 4 && quieto(m, q) > 45), x = deBase ? deBase.x : borde - 18;
  const hay = cadena(m, x, piso, 1);
  // Con personas arriba, arranca cuando están quietas: la que pasa saltando todavía no se subió.
  if (hay.length === van.length && !mem.desde.has('sale') && van.filter((q) => q === hay[0] || r.son(q) || quieto(m, q) > 20).length === van.length) { mem.desde.set('sale', m.tick); mem.quien.set('punta', hay[hay.length - 1].id); }
  const sale = mem.desde.get('sale');
  if (sale === undefined) {
    if (salta.has(j)) { if (!j.piso) return DER; salta.delete(j); }
    // La persona se puso adelante: le deja la base y se le sube.
    if (hay.includes(j) && !(deBase && hay[0] === j)) return 0;
    if (r.sala && !hay.length && van.length === 2 && van.filter(r.son).length === 1 && !hace(m, r, 'ofrece', 240)) return va(m, j, x - 64, 4);
    const faltan = van.filter((q) => !hay.includes(q)).sort((p, q) => q.x - p.x || p.id - q.id), sube = faltan.find((q) => hay.length && pies(q) < piso && Math.abs(q.x - x) < 90);
    if (toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'escala', sube ? [sube] : faltan) === j.id) return pies(j) > piso ? pasar(m, j, hay.length ? x - 14 : x) : trepar(m, j, hay, x, piso, 1);
    return j.piso && j.x < x - 60 ? (j.x < 15 * T - 14 * faltan.indexOf(j) ? andar(m, j, 15 * T - 14 * faltan.indexOf(j), 4) : 0) : pasar(m, j, x - 70);
  }
  const base = van.filter((q) => pies(q) >= piso - 2).sort((p, q) => q.x - p.x)[0];
  if (j.x > fin - 8 && pies(j) >= piso) {
    // Del otro lado: el de abajo espera a que se bajen.
    if (lleva(m, j)) return j.x < fin + 12 ? DER : 0;
    return van.every((q) => q.x > fin - 8 && pies(q) >= piso) || j.x < fin + 5 * T ? alFinal(m, j) : 0;
  }
  if (j === base) return m.tick - sale > 30 || j.x > x + 6 ? DER : 0;
  // Los del medio no hacen nada, tampoco mientras el de arriba está en el aire.
  if (base && base.x > fin + 6) return lleva(m, j) ? 0 : DER;
  if (j.id !== mem.quien.get('punta')) return 0;
  // El de arriba: salta a cada cubo, camina por encima y se deja caer en la torre, que pasó por abajo.
  const alto = Math.min(...m.nivel.mapa.map((f, y) => ('#='.includes(f[47]) ? y * T : 1e6)).filter((y) => y < piso)), cubos = [31, 39, 47].filter((k) => '#='.includes(m.nivel.mapa[alto / T][k])).map((k) => k * T);
  if (!j.piso) return DER;
  if (pies(j) === alto && cubos.some((k) => j.x + j.w > k && j.x < k + T)) return DER;
  const abajo = van.filter((q) => encimaDe(j, q)).sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x))[0];
  if (base && base.x > fin + 6) return DER;
  if (!abajo) return DER;
  const cubo = cubos.find((k) => k + T > j.x), lejos = (cubo ?? 1e6) - j.x - j.w;
  if (lejos >= 0 && lejos <= 15) return DER | pulso(m, SALTAR);
  return hacia(j, abajo.x + CORRE, 1);
};
const siempre = () => true;
/** El piso ya se cayó y quedó atrás alguien, la lámpara o una caja que hacía falta: no hay forma de seguir. Los bots se tiran, así empieza de nuevo. `null`, si se puede seguir. */
function sinSalida(m: Mundo, j: Jugador, borde: number, fin: number, piso: number, cajas: Bloque[] = []): number | null {
  const mem = memoria(m, { son: siempre, espera: 0 }), van = vivos(m);
  const falta = m.pisos.filter((q) => q.t >= PISO_AVISO).length > 3 && (van.some((q) => q.x < borde - 8) || (m.farol.de < 0 && m.farol.x < fin && van.every((q) => q.x > fin - 30)) || cajas.some((b) => b.x < borde - 8 || (b.x < fin && b.y > piso)));
  // El piso no vuelve: una vez que no se puede, no se puede más.
  if (!mem.desde.has('perdido')) { if (!falta) return null; mem.desde.set('perdido', m.tick); }
  if (m.tick - mem.desde.get('perdido')! < 60) return 0;
  if (j.x > (borde + fin) / 2) return j.x > fin + T ? pasar(m, j, fin) : IZQ;
  return j.x > borde - 24 ? DER : m.bloques.length && j.x < 14 * T ? pasarHoyo(m, j, borde) : pasar(m, j, borde);
}

// ---------- 2-4: con las cajas, o entre todos, a lo sumo de a tres de alto ----------
const aCuestas: Hace = (m, j, r) => {
  const piso = 9 * T, borde = 20 * T, bloque = 42 * T, a = m.ascensores[0], van = vivos(m), mem = memoria(m, { son: siempre, espera: 0 });
  const vuelta = a.trabado ? null : sinSalida(m, j, borde, bloque, piso, m.bloques);
  if (vuelta !== null) return vuelta;
  if (a.trabado || a.y > a.base + 2) return enLaSala(m, j, r, a);
  const cajas = [...m.bloques].sort((p, q) => q.x - p.x), tapa = (q: Jugador, b: Bloque) => Math.min(q.x + q.w, b.x + b.w) - Math.max(q.x, b.x), sobreCabeza = (b: Bloque) => van.filter((q) => b.y + b.h === q.y && sobre(q, b)).sort((p, q) => tapa(q, b) - tapa(p, b))[0], base = cajas.length ? cajas.map(sobreCabeza).find((q) => q) : undefined;
  const lleno = (q: Jugador) => { const v: { x: number; y: number; w: number; h: number }[] = [q]; for (let i = 0; i < v.length; i++) for (const o of [...van, ...m.bloques]) if (!v.includes(o) && o.y + o.h === v[i].y && o.x < v[i].x + v[i].w && v[i].x < o.x + o.w) v.push(o); return v.length; };
  /** Los de abajo, del de adelante al de atrás. */
  const abajo = van.filter((q) => q.piso && pies(q) === piso).sort((p, q) => q.x - p.x), pies2 = van.length > 6 ? 2 : 1, total = van.length + cajas.length;
  if (!mem.desde.has('sale')) {
    const arriba = van.filter((q) => pies(q) < piso && q.piso && !(cajas.length ? false : pies(q) === piso - T));
    if (arriba.length + abajo.length === van.length && abajo.length === (cajas.length ? 1 : pies2) && (!cajas.length || lleno(abajo[0]) === total) && van.every((q) => q.piso && (cajas.length > 0 || pies(q) >= piso - 2 * 14))) mem.desde.set('sale', m.tick);
  }
  const sale = mem.desde.get('sale');
  if (sale !== undefined) {
    // Una caja se cayó justo antes del ascensor: un bot se baja y la termina de empujar.
    const resto = cajas.find((b) => b.y + b.h === piso && b.x > bloque && b.x < a.x);
    if (resto && r.sala && !lleva(m, j)) return pies(j) < piso && j.piso ? IZQ : j.x + j.w > resto.x + 1 ? pasar(m, j, resto.x - 14) : DER;
    if (!abajo.includes(j)) return 0;
    if (m.tick - sale < 30 && j.x < borde - 40) return 0;
    // El de adelante marca el paso; el de atrás lo empuja sin separarse.
    const meta = a.x + (cajas.length ? 26 : pies2 === 2 ? 28 : 26);
    // Si atrás viene una persona, no la deja.
    if (r.sala && j === abajo[0] && abajo[1] && j.x - abajo[1].x > 14 && abajo[1].x < borde) return 0;
    return j === abajo[0] ? (j.x < meta ? DER : 0) : j.x < abajo[0].x - 13 || abajo[0].x < meta ? DER : 0;
  }
  return cajas.length ? conResorte(m, j, r, cajas, base) : piramide(m, j, r, pies2);
};
/** Si a ese lo maneja una persona. En los planes de las pruebas no hay ninguna. */
const persona = (m: Mundo, r: Reparto, q: Jugador) => (r.sala ? !r.son(q) : r.son(q) && vivos(m).some((o) => !r.son(o)));
/** Si lleva encima a alguien que no se apoya también en otro. */
const carga = (m: Mundo, j: Jugador) => vivos(m).some((o) => o !== j && pies(o) <= j.y + 1 && pies(o) > j.y - 5 && Math.abs(o.x - j.x) < 12 && !vivos(m).some((q) => q !== j && q !== o && q.y === j.y && Math.abs(o.x - q.x) < 12));
/** Hace rato que falta un bot y la torre no avanza: se bajan todos, vuelven atrás del bloque y empiezan de nuevo. */
function desarma(m: Mundo, r: Reparto, van: number, falta: boolean): boolean {
  if (!r.sala) return false;
  const v = torres.get(m) ?? { van: 0, desde: m.tick, hasta: -1 };
  torres.set(m, v);
  if (m.tick < v.hasta) return true;
  if (van > v.van || !falta || v.hasta > 0) { v.van = v.hasta > 0 ? 0 : van; v.desde = m.tick; v.hasta = -1; }
  if (m.tick - v.desde < 360) return false;
  v.hasta = m.tick + 200;
  return true;
}
const torres = new WeakMap<Mundo, { van: number; desde: number; hasta: number }>();
/** La torre se arma donde se paró la persona, si está cerca del bloque: cuánto se corre de su lugar de siempre. */
function corrida(m: Mundo, r: Reparto, pies2: number): number {
  const p = vivos(m).filter((q) => persona(m, r, q) && q.piso && pies(q) === 9 * T && q.x >= 14 * T && q.x <= (pies2 === 2 ? 266 : 256) && (quieto(m, q) > 15 || lleva(m, q))).sort((a, b) => b.x - a.x)[0];
  // Pegada al bloque no entran dos en su cabeza: la torre va adelante, sin taparle el salto.
  return !p ? 0 : p.x < 226 ? p.x + 19 - (pies2 === 2 ? 220 : 233) : p.x - (pies2 === 2 && p.x >= 239 ? 246 : 233);
}
/** Al lado del bloque: los de abajo caminan, los del medio salen caminando del bloque y los de arriba saltan desde ahí. */
function piramide(m: Mundo, j: Jugador, r: Reparto, pies2: number): number {
  const piso = 9 * T, van = vivos(m), medio = pies2 === 2 ? 3 : Math.min(2, van.length - 2), arriba = van.length - pies2 - medio;
  const dx = corrida(m, r, pies2);
  const xs = (k: number, nivel: number) => (nivel === 0 ? (pies2 === 2 ? [246, 233] : [233]) : (nivel === 1 || k === medio ? (medio === 3 ? [253, 240, 227] : [240, 227]).slice(0, k) : k === 3 ? [247, 234, 221] : k === 1 ? [medio === 3 ? 240 : 234] : [247, 234]));
  const lugares = [...xs(pies2, 0).map((x) => ({ x: x + dx, y: piso })), ...xs(medio, 1).map((x) => ({ x: x + Math.max(-3, dx), y: piso - 14 })), ...xs(arriba, 2).map((x) => ({ x: x + Math.max(-3, dx), y: piso - 28 }))];
  const puesto = (l: { x: number; y: number }) => van.find((q) => q.piso && pies(q) === l.y && Math.abs(q.x - l.x) <= (persona(m, r, q) ? 6 : 4));
  // En las filas de arriba también manda dónde se paró la persona: los demás se corren con ella.
  for (const y of [piso - 14, piso - 28]) {
    const fila = lugares.filter((l) => l.y === y), corre = van.filter((q) => persona(m, r, q) && q.piso && pies(q) === y).map((q) => fila.map((l) => q.x - l.x).sort((a, b) => Math.abs(a) - Math.abs(b))[0]).find((d) => Math.abs(d) <= 8);
    if (corre) for (const l of fila) l.x += corre;
    // Que igual se apoye en la base, aunque queden pegados.
    const base = pies2 === 1 && corre && y === piso - 14 ? puesto(lugares[0]) : undefined;
    if (base) for (const l of fila) l.x = Math.max(base.x - 11, 14 * T, Math.min(base.x + 11, l.x));
  }
  const k = lugares.findIndex((l) => !puesto(l));
  const mio = lugares.findIndex((l) => puesto(l) === j);
  if (desarma(m, r, lugares.filter(puesto).length, k >= 0 && van.some((q) => r.son(q) && !lugares.some((l) => puesto(l) === q))))
    return pies(j) < piso && j.x < 224 ? IZQ : carga(m, j) ? 0 : j.x > 190 ? pasar(m, j, 170) : andar(m, j, 10 * T - 15 * van.indexOf(j), 9);
  if (mio >= 0 && dx && lugares[mio].y === piso && j.piso) return hacia(j, lugares[mio].x, 1);
  // Falta el de al lado: se acomoda justo, así entran los dos.
  if (mio >= 0 && (k < 0 || mio < k)) return k >= 0 && j.piso && lugares[k].y === lugares[mio].y ? hacia(j, lugares[mio].x, 1) : 0;
  if (k < 0) return 0;
  const l = lugares[k], quietos = lugares.slice(0, k).map(puesto), faltan = van.filter((q) => !quietos.includes(q) && !lugares.some((o) => puesto(o) === q && (persona(m, r, q) || (r.sala && o.y === l.y && carga(m, q))))).sort((p, q) => q.x - p.x || p.id - q.id);
  // Con alguien en la cabeza no puede saltar: espera a que se baje. Y si lo tapan, sale primero para adelante.
  if (r.sala && carga(m, j)) return 0;
  if (r.sala && mio < 0 && j.piso && j.x > 200 && pies(j) < piso && faltan.some((q) => q !== j && pies(j) === q.y && Math.abs(q.x - j.x) < 12)) return pasar(m, j, 170);
  if (r.sala && l.y < piso && pies(j) === piso && j.x > 224 && van.some((o) => o !== j && o.piso && pies(o) <= j.y && pies(o) > j.y - 30 && Math.abs(o.x - j.x) < 12)) return DER;
  // Falta uno de los de abajo y quedó en la cabeza de otro: se baja para el lado libre.
  if (l.y === piso && j.piso && pies(j) < piso && j.x > 224 && mio < 0) return DER;
  // El que ya está abajo, corrido unos píxeles, se acomoda él: si no, tapa el lugar.
  const casi = l.y === piso ? faltan.find((q) => q.piso && pies(q) === piso && q.x > 224 && Math.abs(q.x - l.x) < 16) : undefined;
  if (casi ? casi !== j : toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'arma', faltan) !== j.id) {
    // Cada uno a su lugar de la fila, según cómo están parados: no se cruzan ni se corrigen de a un píxel.
    const elegido = memoria(m, r).quien.get('arma'), i = faltan.filter((q) => q.id !== elegido).indexOf(j);
    if (j.x > 224 && pies(j) >= piso) return va(m, j, 290 + 14 * i, 6);
    return !j.piso ? 0 : pies(j) < piso && j.x < 190 ? IZQ : j.x < 190 ? andar(m, j, 10 * T - 15 * i, 9) : pasar(m, j, 10 * T - 15 * i);
  }
  // Se pasó para el otro lado: vuelve saltando el bloque.
  if (l.y === piso) return Math.abs(j.x - l.x) < 3 && pies(j) === piso ? 0 : pies(j) === piso && j.x > 224 ? hacia(j, l.x, 2) : j.x < 224 ? pasar(m, j, l.x) & (j.x > 190 ? ~SALTAR : -1) : hacia(j, l.x, 1);
  if (pies(j) > piso - T && j.x < 224) return pasar(m, j, 200);
  if (pies(j) > piso - 14) return j.x > 270 ? pasar(m, j, 200) : pasar(m, j, 190);
  // En la cabeza de otro, del lado de atrás: el bloque le queda dos píxeles más alto.
  if (j.piso && j.x < 212 && pies(j) > piso - T) return pasar(m, j, 200);
  if (l.y === piso - 14) return hacia(j, l.x, pies(j) === l.y ? 1 : 0) | ((dx > 0 || van.some((q) => q !== j && pies(q) === l.y && q.x > j.x && q.x < l.x)) && j.piso && pies(j) === piso - T && j.x > 203 ? pulso(m, SALTAR) : 0);
  // Arriba de todo: toma envión en el bloque.
  if (!j.piso) return hacia(j, l.x, 1);
  if (pies(j) <= l.y) return hacia(j, l.x, pies(j) === l.y ? 1 : 0);
  return j.x < 206 ? DER : j.x > 218 ? IZQ : DER | pulso(m, SALTAR);
}
/** Una empuja las cajas al resorte, otra las recibe en la cabeza, y los demás suben con el mismo resorte. */
function conResorte(m: Mundo, j: Jugador, r: Reparto, cajas: Bloque[], carga: Jugador | undefined): number {
  const piso = 9 * T, hoyo = 13 * T, cae = 247, van = vivos(m), dos = cajas.length === 2, puestas = cajas.filter((b) => b.y + b.h < piso && carga && b.y + b.h === carga.y), faltan = cajas.filter((b) => !puestas.includes(b));
  const mem = memoria(m, { son: siempre, espera: 0 });
  // Quién las recibe: el que ya lleva una o el primero que está del otro lado.
  const cruzo = van.filter((q) => q.x > hoyo + T && pies(q) === piso && q.piso).sort((p, q) => Math.abs(p.x - cae) - Math.abs(q.x - cae));
  // Si una persona ya está del otro lado, las recibe ella: con la torre armada no podría ni subirse ni volver.
  const ella = cruzo.find((q) => persona(m, r, q)), estaba = van.find((q) => q.id === mem.quien.get('base'));
  if (carga) mem.quien.set('base', carga.id);
  else if (ella && !(estaba && persona(m, r, estaba) && estaba.x > hoyo - 20)) mem.quien.set('base', ella.id);
  else if (!van.some((q) => q.id === mem.quien.get('base') && q.x > hoyo - 20) && cruzo[0]) mem.quien.set('base', cruzo[0].id);
  const base = van.find((q) => q.id === mem.quien.get('base')) ?? null, x = !dos ? cae + 2 : !puestas.length ? cae - 6 : carga && persona(m, r, carga) ? Math.min(cae + 15, cae + 17 - Math.max(...puestas.map((b) => b.x)) + carga.x) : cae + 11;
  if (!base) { const va1 = toma(m, r, 'base', [...van].sort((p, q) => q.x - p.x || p.id - q.id)); if (va1 === j.id) return pasarHoyo(m, j, x); }
  // La caja le cayó encima a uno que estaba en la cabeza de otro: así chocan arriba. Se baja, y se vuelve a tirar.
  if (base && base.piso && pies(base) < piso && van.some((q) => encimaDe(base, q))) return pies(j) < piso ? IZQ : 0;
  // Una caja quedó en el piso de este lado: le deja lugar a quien va a devolverla.
  const suelta = faltan.find((q) => q.x > hoyo && q.y + q.h === piso);
  if (j === base && suelta && !lleva(m, j)) return j.x < suelta.x ? pasarHoyo(m, j, hoyo - 5 * T) : j.piso && j.x < suelta.x + 32 ? DER : 0;
  // Quedó sobre un bot y la persona a la vez: el bot se corre, y se empieza de nuevo.
  if (j === base && r.sala && carga === j && j.x < hoyo + 4) return DER;
  if (j === base && r.sala && carga === j && j.piso && j.x < x - 14 && hace(m, r, 'apretado', 120)) return IZQ;
  if (j === base) return !j.piso ? hacia(j, x) : cajas.some((b) => b.y + b.h < piso && !puestas.includes(b)) && Math.abs(j.x - x) < 3 ? 0 : j.x < hoyo + T ? pasarHoyo(m, j, x) : va(m, j, x, 1);
  if (faltan.length) {
    const b = faltan[0], atras = faltan[faltan.length - 1], empuja = toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'empuja', van.filter((q) => q !== base).sort((p, q) => Math.abs(p.x - atras.x) - Math.abs(q.x - atras.x)));
    if (empuja !== j.id) return j.x > hoyo - 10 ? pasarHoyo(m, j, hoyo - 6 * T) : va(m, j, Math.min(...faltan.map((q) => q.x)) - 50 - 14 * van.indexOf(j), 5);
    // Se cayó del otro lado: la devuelve al hueco.
    const perdida = faltan.find((q) => q.x > hoyo && q.y + q.h === piso);
    if (perdida) return j.x < perdida.x + perdida.w ? pasarHoyo(m, j, perdida.x + perdida.w + 3) : IZQ;
    if (b.y + b.h < piso - 2 && b.x > hoyo) return 0;
    // Quedó parado arriba de una caja: se baja por atrás.
    if (pies(j) < piso && j.piso) return IZQ;
    if (j.x > atras.x - j.w + 2) return pasar(m, j, atras.x - 30);
    const listo = base && Math.abs(base.x - x) < 4 && base.piso, cerquita = b.x > hoyo - 8;
    // La persona no tiene por qué pararse justo: alcanza con que le caiga en la cabeza, al lado de la que ya lleva. Si no está ahí, espera: tirada mal, la caja se pierde.
    if (cerquita && base && van.some((q) => encimaDe(q, base) || (q !== base && pies(q) === piso && q.x > hoyo + T))) return r.sala && m.tick % 150 < 4 ? pulso(m, SALTAR) : 0;
    if (cerquita && base && persona(m, r, base)) { if (!base.piso || base.x < cae - 9 || base.x > cae + (dos ? (puestas.length ? 15 : -2) : 13) || puestas.some((q) => q.x < cae + 16)) return r.sala && m.tick % 150 < 4 ? pulso(m, SALTAR) : 0; }
    else if (cerquita && !listo && !hace(m, r, `espera${puestas.length}`, 400)) return 0;
    // Hay alguien entre él y la caja: lo pasa.
    return atras.x - j.x - j.w > 13 ? pasar(m, j, atras.x - j.w - 2) : DER;
  }
  // Están todas: con el resorte, arriba de las cajas, de a uno.
  const suben = van.filter((q) => q !== base && !(q.piso && puestas.some((b) => pies(q) === b.y && sobre(q, b))));
  if (!suben.includes(j)) { const i = van.filter((q) => q !== base).sort((p, q) => p.x - q.x || p.id - q.id).indexOf(j), b = puestas[0]; return dos ? 0 : hacia(j, b.x + (i ? 9 : -5), 1); }
  // Un poco corrida también sirve, si es la persona o si alguien no la deja acomodarse.
  if (!base || Math.abs(base.x - x) > 14 || (Math.abs(base.x - x) > 4 && !persona(m, r, base) && !hace(m, r, 'corrida', 90))) return 0;
  const vuela = !j.piso && j.x > hoyo - 14 && pies(j) < piso, medio = puestas.reduce((t, b) => t + b.x + b.w / 2, 0) / puestas.length - 6, i = van.filter((q) => q !== base).sort((p, q) => p.x - q.x || p.id - q.id).indexOf(j);
  if (vuela) return pies(j) > puestas[0].y && j.vy < 0 ? hacia(j, hoyo + 2, 0) : hacia(j, dos ? medio : medio + (van.length > 2 ? (i ? 7 : -7) : 0), 0);
  if (pies(j) > piso) return 0;
  // Otro está por usar el resorte: le deja lugar.
  const primeroEl = suben.find((q) => q !== j && !r.son(q) && Math.abs(q.x - hoyo - 2) < Math.min(40, Math.abs(j.x - hoyo - 2) + 1));
  if (primeroEl && r.espera) return j.x < hoyo ? va(m, j, hoyo - 3 * T, 4) : 0;
  // Tiene a otro adelante, contra el hueco: sube ese.
  const antes = suben.find((q) => q !== j && r.son(q) && pies(q) === pies(j) && q.x > j.x && q.x - j.x < 16 && q.x < hoyo + 2);
  if (antes && memoria(m, r).quien.get('sube') === j.id) memoria(m, r).quien.set('sube', antes.id);
  if (toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'sube', suben.sort((p, q) => q.x - p.x || p.id - q.id)) !== j.id) return 0;
  return hacia(j, hoyo + 2);
}
/** Pasa por encima del hueco del resorte sin caer adentro. */
function pasarHoyo(m: Mundo, j: Jugador, x: number): number {
  const hoyo = 13 * T, s = x > j.x ? 1 : -1, adelante = s > 0 ? DER : IZQ;
  if (!j.piso) return pies(j) < 7 * T && Math.abs(x - j.x) < 50 ? hacia(j, x) : adelante;
  const falta = s > 0 ? hoyo - j.x - j.w : j.x - hoyo - T;
  return falta >= -10 && falta <= 6 ? adelante | pulso(m, SALTAR) : pasar(m, j, x);
}
/** Abajo: uno busca la lámpara, los demás dejan libre el camino y todos al portal. */
function enLaSala(m: Mundo, j: Jugador, r: Reparto, a: Lift): number {
  const suelo = 13 * T, van = vivos(m), cajas = m.bloques, sobreAscensor = pies(j) <= a.y;
  // Mientras baja, el de abajo termina de meter la torre.
  if (!a.trabado && pies(j) === a.y && j.piso) { const meta = a.x + (van.length > 6 && van.some((q) => q !== j && pies(q) === a.y && q.x < j.x) ? 28 : cajas.length || van.length < 7 ? 26 : 15); return j.x < meta ? DER : 0; }
  if (!a.trabado) return 0;
  // Los de abajo esperan a que se bajen; los del medio salen con quien lleven.
  if (lleva(m, j)) return sobreAscensor && pies(j) < a.y ? DER : 0;
  // Quedó arriba, al costado del hueco: se tira.
  if (pies(j) <= a.base + 2 && (j.x < a.x || j.x + j.w > a.x + a.w)) return j.x < a.x ? DER : IZQ;
  // Todavía asoma del hueco, arriba de los demás: espera a que se corran.
  if (j.y < 10 * T && sobreAscensor) return hacia(j, a.x + 26, 14);
  const sacando = (q: Jugador) => cajas.some((b) => b.y + b.h === q.y && sobre(q, b));
  // El que trae la lámpara llega al portal antes que a nadie: los demás esperan del otro lado, contra la pared.
  const alFondo = () => {
    const pared = 57 * T, lugar = pared - 13 - 13 * van.filter((q) => q !== j && q.x > j.x && pies(q) === suelo).length;
    return pies(j) === suelo && lugar > m.portal.x + 15 ? va(m, j, lugar, 2) : j.x < m.portal.x + 18 ? pasar(m, j, m.portal.x + 34) : 0;
  };
  if (m.farol.de < 0) {
    const busca1 = toma(m, r, 'lampara', van.filter((q) => pies(q) >= a.y).sort((p, q) => p.x - q.x || p.id - q.id));
    if (busca1 === j.id) return sobreAscensor ? IZQ : pasar(m, j, m.farol.x);
    return sacando(j) ? (cajas.length ? DER : 0) : sobreAscensor ? DER : j.x > a.x ? alFondo() : 0;
  }
  return m.abierto ? alFinal(m, j) : m.farol.de === j.id ? pasar(m, j, m.portal.x + 2) : alFondo();
}

export const CLASICOS: Record<string, Hace> = {
  'clasico-1-1': primero, 'clasico-1-2': segundo, 'clasico-1-3': tercero, 'clasico-1-4': cuarto,
  'clasico-2-1': colgados, 'clasico-2-2': sinFrenar, 'clasico-2-3': anillo, 'clasico-2-4': aCuestas,
};

/** ¿Es de esa colección? Ahí los bots piensan enteros por su cuenta. */
export const esClasico = (id: string): boolean => id in CLASICOS;

/** No cambia de lado a cada rato, tampoco en el aire: si acaba de darse vuelta, primero espera un momento. */
const giros = new WeakMap<Jugador, { lado: number; tick: number }>();
function sereno(m: Mundo, j: Jugador, pide: number): number {
  const lado = pide & (IZQ | DER), g = giros.get(j);
  if (!lado || lado === (IZQ | DER)) return pide;
  if (g && g.lado !== lado && m.tick - g.tick < (j.piso && !(pide & SALTAR) ? 14 : 8)) return pide & ~lado;
  if (!g || g.lado !== lado) giros.set(j, { lado, tick: m.tick });
  return pide;
}

/** Con personas, los bots les dejan los papeles de uno solo y los toman si pasa un rato. */
const repartos = new WeakMap<Equipo, Reparto>();
export const clasico = (id: string): Juega => (m, j, e) => {
  const r = repartos.get(e) ?? { son: (q: Jugador) => e.esBot(q), espera: 150, sala: true };
  repartos.set(e, r);
  return sereno(m, j, CLASICOS[id](m, j, r));
};
