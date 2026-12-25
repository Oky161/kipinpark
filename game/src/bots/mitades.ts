// Pasos donde una mitad sostiene, la otra cruza y le devuelve el favor. Los bots completan la mitad que las personas dejan corta.
import type { Jugador, Mundo } from '../sim/mundo';
import { pasar } from './andar';
import { Propio } from './comun';
import { DER, Equipo, T, vivo } from './equipo';

type Tramo = NonNullable<Propio['antes']>;
type Boton = Mundo['botones'][number];
/** `de` y `a`: las columnas de la puerta o el pozo que separa los dos lados. `caja`: del otro lado no hay botón para pararse, sino una caja que lo deja apretado. */
export interface Paso { atras: (m: Mundo) => Boton; adelante: (m: Mundo) => Boton; de: number; a: number; caja?: boolean }

const pisa = (q: Jugador, b: Boton) => q.piso && q.x + q.w > b.x && q.x < b.x + b.w;
const abierto = (m: Mundo, b: Boton) => m.compuertas.some((c) => c.canal === b.canal && c.abierta) || m.puentes.some((p) => p.canal === b.canal && p.firme);
/** El lugar libre más lejano del botón; completo, uno antes de él. */
export const lugar = (m: Mundo, j: Jugador, b: { x: number; w: number }): number => {
  const libre = (x: number) => !m.jugadores.some((q) => q !== j && vivo(q) && q.piso && Math.abs(q.x - x) < 13);
  let x = b.x + b.w - 5;
  while (x > b.x - 9 && !libre(x)) x--;
  if (x <= b.x - 9) for (x = b.x - 16; x > 2 && !libre(x); ) x -= 13;
  return x;
};
/** Va al botón y, ya arriba, se arrima al de al lado para que entren los demás. Toma el lugar libre más lejano, para que entren los que vienen atrás; si está completo, espera antes. */
const alBoton = (m: Mundo, j: Jugador, e: Equipo, b: Boton): number => {
  if (pisa(j, b)) {
    const tope = Math.min(b.x + b.w - 5, ...m.jugadores.filter((q) => q !== j && vivo(q) && q.x > j.x && q.x < j.x + 40).map((q) => q.x - 14));
    return tope - j.x > 3 ? DER : 0;
  }
  const x = lugar(m, j, b);
  return Math.abs(j.x - x) < 3 && j.piso ? 0 : cruzarse(m, j, e, x);
};
/** Si viene una persona de frente, la deja pasar por arriba: saltando los dos a la vez no pasa ninguno. */
const cruzarse = (m: Mundo, j: Jugador, e: Equipo, x: number): number => {
  const s = Math.sign(x - j.x), viene = e.gente(m).some((q) => (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 22 && q.y <= j.y && e.quieto(q) < 15);
  return viene && j.piso ? 0 : pasar(m, j, x);
};

/** Los pasos del nivel, de izquierda a derecha. Fuera de ellos, `null`. */
export const mitades = (pasos: Paso[]): Tramo => (m, j, e) => {
  for (const p of pasos) {
    const vivos = m.jugadores.filter(vivo), a = p.atras(m), b = p.adelante(m), cruzo = (q: Jugador) => q.x > p.a * T;
    if (vivos.every(cruzo) && (!p.caja || b.activo)) continue;
    // Todavía no llegó ninguna persona: la acompañan como siempre.
    if (!e.gente(m).some((q) => q.x > a.x - 6 * T)) return null;
    return enPaso(m, j, e, p, vivos, a, b, cruzo);
  }
  return null;
};

function enPaso(m: Mundo, j: Jugador, e: Equipo, p: Paso, vivos: Jugador[], a: Boton, b: Boton, cruzo: (q: Jugador) => boolean): number {
  const gente = e.gente(m), tarea = `mitad-${p.de}`;
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  const listo = b.activo;
  // En la fila de la caja empuja aunque esté todavía debajo de la puerta.
  if (p.caja && !listo && j.piso && j.x > (p.de - 1) * T && abierto(m, a)) return DER;
  if (cruzo(j)) {
    if (p.caja) return listo ? 0 : DER;
    return alBoton(m, j, e, b);
  }
  // La otra mitad ya sostiene: cruzan todos.
  if (listo && abierto(m, b)) return DER | (e.empuja(m, j) ? 0 : pasar(m, j, j.x + 40));
  // Van a cruzar las personas que ya pasaron el botón de atrás; las que están en él o antes, se quedan.
  const cruzan = gente.filter((q) => cruzo(q) || q.x > a.x + a.w + 2).length;
  // Los que todavía caminan pueden querer cruzar: no se les ocupa el lugar.
  const dudan = gente.filter((q) => q.x <= a.x + a.w + 2 && e.quieto(q) < 20).length, faltan = Math.max(0, vivos.length - a.pide - cruzan - dudan);
  const suyos = e.suyos(m), van = suyos.filter((q) => cruzo(q) || e.tareas.get(`${tarea}-${q.id}`)), atras = suyos.filter((q) => !van.includes(q));
  // Salen recién con el paso abierto, primero los que no hacen falta en el botón; después, los que están más cerca.
  if (van.length < faltan && abierto(m, a)) { const q = atras.sort((x, y) => +pisa(x, a) - +pisa(y, a) || y.x - x.x || x.id - y.id)[0]; if (q) e.tareas.set(`${tarea}-${q.id}`, 1); }
  else if (van.length > faltan) { const q = van.find((x) => !cruzo(x)); if (q) e.tareas.delete(`${tarea}-${q.id}`); }
  if (!e.tareas.get(`${tarea}-${j.id}`)) return alBoton(m, j, e, a);
  if (abierto(m, a) || !j.piso) return pasar(m, j, (p.a + 2) * T);
  return pasar(m, j, p.de * T - 16 - vivos.filter((q) => q !== j && !cruzo(q) && q.x > a.x + a.w && (q.x > j.x || (q.x === j.x && q.id < j.id))).length * 13);
}
