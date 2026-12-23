// Escaleras y torres: los bots se apilan contra una pared para que una persona llegue. Sirve para cualquier nivel.
import { ALTO, ANCHO, Jugador, Mundo } from '../sim/mundo';
import { encima, hacia, montar } from './andar';
import { Equipo } from './equipo';

/** Lo que sube un salto entero, en píxeles. */
const SALTA = 35;
/** Los puestos, en el orden en que se ocupan: columna, contando desde la pared, y piso. Hasta dos se sube de un salto; para más hace falta un escalón al lado. */
const PUESTOS: [number, number][][] = [
  [],
  [[0, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 0]],
  [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [0, 3]],
];
/** Los puestos que hacen falta para pasar una pared de `alto` píxeles; con las más altas, hasta donde se llega. */
export const escalera = (alto: number): [number, number][] => PUESTOS[Math.min(PUESTOS.length - 1, Math.max(0, Math.ceil((alto - SALTA) / ALTO)))];

/** Lo que hace el bot en la escalera, o `null` si no le toca. `x`: dónde se para el que va contra la pared, que queda a la derecha. `fila`: quiénes pueden ir, el más cercano primero. */
export function torre(m: Mundo, j: Jugador, e: Equipo, x: number, alto: number, fila: Jugador[]): number | null {
  const puestos = escalera(alto), quien = new Map<string, Jugador>();
  for (const [c, k] of puestos) {
    const puesto = `torre${c}-${k}`, mio = e.toma(puesto, j, fila.filter((q) => ![...quien.values()].includes(q))), en = x - c * (ANCHO + 1);
    const q = m.jugadores.find((p) => p.id === e.tareas.get(puesto)), abajo = quien.get(`${c}-${k - 1}`);
    if (!q) return null;
    if (mio) {
      if (!k) return e.sobre(m, j) ? e.despejar(m, j) : e.pasar(m, j, en);
      if (encima(j, abajo!)) return hacia(j, en, 1);
      // Sube cuando el de abajo ya está en su lugar y sin nadie encima.
      const firme = abajo!.piso && Math.abs(abajo!.x - en) < 4 && !m.jugadores.some((p) => p !== j && e.sobre(m, p) === abajo);
      return firme || !j.piso ? montar(m, j, abajo!) : 0;
    }
    quien.set(`${c}-${k}`, q);
  }
  return null;
}
