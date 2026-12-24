// Escaleras y torres: unos se apilan contra una pared o al borde de una plataforma y otro sube por ellos. Sirve para cualquier nivel.
import { ALTO, ANCHO, Jugador, Mundo, SOLIDOS, T } from '../sim/mundo';
import { DER, IZQ, SALTAR } from '../sim/teclas';
import { hacia, lleva, pulso } from './andar';
import { Equipo } from './equipo';

/** Lo que sube un salto entero, en píxeles. */
const SALTA = 24;
/** Los puestos, en el orden en que se ocupan: columna, contando desde la pared, y piso. De un salto se sube a uno solo: para más hace falta una escalera al lado. */
const PUESTOS: [number, number][][] = [
  [],
  [[0, 0]],
  [[0, 0], [1, 0], [0, 1]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [0, 2]],
];
/** Los puestos que hacen falta para pasar una pared de `alto` píxeles; con las más altas, hasta donde se llega. */
export const escalera = (alto: number): [number, number][] => PUESTOS[Math.min(PUESTOS.length - 1, Math.max(0, Math.ceil((alto - SALTA) / ALTO)))];

const pies = (j: Jugador) => j.y + j.h;
/** Pasos que lleva quieta una persona para contar con ella en la escalera. */
const PUESTA = 20;

/** ¿Esta columna crece con la cantidad? Son las que piden una escalera de varios. */
export const creceEn = (m: Mundo, c: number): boolean => !!m.nivel.crece?.some((q) => c >= q.de && c <= q.a);

/** Lo que hay que subir en la columna `c`, parado en `suelo`: cuánto mide, en píxeles, y si por abajo se pasa. `null` si no hay nada. */
export function muroEn(m: Mundo, c: number, suelo: number): { alto: number; hueca: boolean } | null {
  const en = (z: { x: number; w: number }) => z.x < (c + 1) * T && c * T < z.x + z.w, letra = (y: number) => m.nivel.mapa[Math.floor(y / T)]?.[c] ?? '.';
  const cosas = [...m.canones, ...m.compuertas.filter((g) => !g.abierta)].filter(en);
  let techo = suelo;
  // Lo primero que haya desde el piso; si más arriba hay un hueco, por ahí se pasa.
  for (let y = suelo - 2; y > suelo - 5 * T; y -= T) {
    if (SOLIDOS.includes(letra(y)) || (letra(y) === '-' && creceEn(m, c))) techo = Math.floor(y / T) * T;
    else if (cosas.some((g) => g.y <= y && y < g.y + g.h)) techo = Math.min(...cosas.filter((g) => g.y <= y && y < g.y + g.h).map((g) => g.y));
    else if (techo < suelo) break;
  }
  if (techo === suelo) return null;
  // Debajo de una plataforma flotante se puede pasar: también sirve quien quedó del otro lado.
  const hueca = !SOLIDOS.includes(letra(suelo - 2)) && !m.canones.some((g) => en(g) && g.y + g.h >= suelo) && !m.compuertas.some((g) => !g.abierta && en(g));
  return { alto: suelo - techo, hueca };
}

/** Quién está parado en cada puesto. */
const ocupa = (m: Mundo, x: number, suelo: number, [c, k]: [number, number], quienes: Jugador[]) =>
  quienes.find((q) => !q.dentro && !q.muerto && q.piso && Math.abs(q.x - x + c * (ANCHO + 1)) < 5 && pies(q) === suelo - k * ALTO);
/** ¿Están todos en su lugar? */
export const armada = (m: Mundo, x: number, suelo: number, alto: number): boolean => escalera(alto).every((p) => ocupa(m, x, suelo, p, m.jugadores));

/** Quién va a cada puesto. Los que ya están se quedan; los que faltan se llenan en orden con el que está más cerca de la pared, así nadie tiene que pasar por arriba de otro. */
export function reparto(m: Mundo, x: number, suelo: number, alto: number, fila: Jugador[], gente: Jugador[] = []): Map<number, [number, number]> {
  const va = new Map<number, [number, number]>(), libres: [number, number][] = [];
  for (const p of escalera(alto)) {
    const esta = ocupa(m, x, suelo, p, [...gente, ...fila].filter((q) => !va.has(q.id)));
    // El que pasa caminando por un puesto con otro libre más adelante, a la misma altura, sigue de largo.
    if (esta && !libres.some((q) => q[1] === p[1])) va.set(esta.id, p); else libres.push(p);
  }
  fila.filter((q) => !va.has(q.id)).sort((p, q) => q.x - p.x || p.id - q.id).slice(0, libres.length).forEach((q, i) => va.set(q.id, libres[i]));
  return va;
}

/** Lo que hace el bot en la escalera, o `null` si no le toca. `x`: dónde se para el que va contra la pared, que queda a la derecha. `fila`: quiénes pueden ir.
 * Con `personas`, las que ya están quietas en un puesto cuentan. `baja`: por ahora, solo los que van en el piso. */
export function torre(m: Mundo, j: Jugador, e: Equipo, x: number, alto: number, fila: Jugador[], suelo: number, personas = false, baja = false): number | null {
  const puestos = escalera(alto);
  if (puestos.length === 1) {
    if (!e.toma('torre0-0', j, fila)) return null;
    // Con alguien encima se queda: lo está usando.
    return e.sobre(m, j) ? e.despejar(m, j) : lleva(m, j) && Math.abs(j.x - x) < 3 * T ? 0 : e.pasar(m, j, x);
  }
  const va = reparto(m, x, suelo, alto, fila, personas ? e.gente(m).filter((q) => e.quieto(q) > PUESTA) : []), mio = va.get(j.id);
  if (!mio) return null;
  const [c, k] = mio, en = x - c * (ANCHO + 1), izq = x - Math.max(...puestos.map((p) => p[0])) * (ANCHO + 1);
  if (!k) return e.sobre(m, j) ? e.despejar(m, j) : Math.abs(j.x - en) < (lleva(m, j) ? 5 : 4) ? 0 : e.pasar(m, j, en);
  // Uno quedó del otro lado: primero vuelve. Con dos de alto ya no podría pasar.
  const falta = fila.some((q) => q !== j && q.x > x + 6 && pies(q) > suelo - alto);
  const orden = puestos.findIndex((p) => p[0] === c && p[1] === k), listos = !baja && !falta && puestos.slice(0, orden).every((p) => ocupa(m, x, suelo, p, m.jugadores));
  if (listos || (pies(j) < suelo && j.x > izq - ANCHO && !falta)) {
    const meta = suelo - k * ALTO;
    e.subiendo(j);
    if (pies(j) <= meta) return hacia(j, en);
    if (pies(j) < suelo || listos) return trepar(m, j, x, suelo, alto, (w, q, a) => e.pasar(w, q, a), true);
  }
  // Espera atrás, cada uno en su lugar para no tapar a nadie.
  if (e.sobre(m, j) && j.piso) return e.despejar(m, j);
  const atras = izq - 2 * T - (orden - puestos.filter((p) => !p[1]).length) * 18;
  if (Math.abs(j.x - atras) > 8) return e.pasar(m, j, atras);
  e.paro(j);
  return 0;
}

/** Sube por una escalera armada: se acerca al escalón más bajo y de ahí salta siempre para adelante. */
export function trepar(m: Mundo, j: Jugador, x: number, suelo: number, alto: number, pasa: (m: Mundo, j: Jugador, x: number) => number, deLejos = false): number {
  const izq = x - Math.max(...escalera(alto).map(([c]) => c)) * (ANCHO + 1);
  if (pies(j) >= suelo && j.piso) return izq - j.x > 26 ? pasa(m, j, izq) : j.x > izq - 6 ? pasa(m, j, izq - 14) : DER | pulso(m, SALTAR);
  // Viene de un piso más alto: recién salta cuando está cerca. Los planes de las pruebas no lo piden.
  if (deLejos && izq - j.x > 3 * T) return pasa(m, j, izq);
  // Una plataforma fina se atraviesa de costado: contra ella salta derecho y avanza recién arriba. Si la pasó de largo, vuelve.
  if (j.x > x + 8 && pies(j) > suelo - alto) return IZQ | (j.piso ? pulso(m, SALTAR) : 0);
  const c = Math.floor((x + ANCHO + 4) / T), fina = m.nivel.mapa.some((f) => f[c] === '-');
  return (!fina || j.x < x || pies(j) <= suelo - alto ? DER : 0) | (j.piso ? pulso(m, SALTAR) : 0);
}
