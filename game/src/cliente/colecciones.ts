// Las colecciones de niveles y el número de cada mundo, sin pantalla.
import type { Nivel } from '../sim/mundo';

/** De las que se van armando se dice cuántos mundos van a tener y cuántos niveles cada uno: lo que falta se ve como "Próximamente". */
export interface Coleccion { id?: string; nombre: string; mundos?: number; porMundo?: number }
export const COLECCIONES: Coleccion[] = [
  { nombre: 'TukiPark' },
  { id: 'clasicos', nombre: 'Clásicos', mundos: 12, porMundo: 4 },
  { id: 'clasicos-2', nombre: 'Clásicos 2', mundos: 15, porMundo: 4 },
];
type Puesto = Pick<Nivel, 'mundo' | 'coleccion'>;

/** Los mundos de una colección, también los que todavía no tienen niveles. En las que se van armando, cada "Mundo N" va en su número aunque falte uno anterior. */
export function mundosDe(niveles: Puesto[], c: Coleccion): string[] {
  const hay = [...new Set(niveles.filter((n) => n.coleccion === c.id).map((n) => n.mundo!))];
  const lugares = Array.from({ length: c.mundos ?? 0 }, (_, k) => `Mundo ${k + 1}`);
  return [...lugares, ...hay.filter((m) => !lugares.includes(m))];
}
export const coleccionDe = (niveles: Puesto[], i: number): Coleccion => COLECCIONES.find((c) => c.id === niveles[i].coleccion) ?? COLECCIONES[0];
/** El mundo y el número dentro del suyo: "2-4". */
export function numeroDe(niveles: Puesto[], i: number): string {
  const { mundo, coleccion } = niveles[i];
  return `${mundosDe(niveles, coleccionDe(niveles, i)).indexOf(mundo!) + 1}-${niveles.slice(0, i + 1).filter((n) => n.mundo === mundo && n.coleccion === coleccion).length}`;
}
