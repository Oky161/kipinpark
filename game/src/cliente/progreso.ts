// Niveles ganados en este navegador. Cada uno guarda los suyos, sea host o invitado.
import type { Nivel } from '../sim/mundo';

const CLAVE = 'tukipark.ganados';
function leer(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  } catch { return new Set(); }
}

export const ganados = leer;
export function ganar(id: string): void {
  const g = leer(); // Se relee: puede haber otra pestaña jugando.
  if (g.has(id)) return;
  localStorage.setItem(CLAVE, JSON.stringify([...g.add(id)]));
}
/** Récord de este navegador en un modo sin fin. */
export function recordDe(id: string): number {
  let v = 0;
  try { v = Number(localStorage.getItem(`tukipark.record.${id}`)); } catch { /* sin almacenamiento */ }
  return Number.isFinite(v) ? Math.max(0, v) : 0;
}
type Puesto = Pick<Nivel, 'id' | 'modo' | 'mundo'>;
/** Está abierto el primero de cada mundo, lo ya ganado y lo que sigue a un ganado. Los modos aparte, siempre. */
export const abierto = (niveles: Puesto[], i: number, g: Set<string>): boolean =>
  !!niveles[i].modo || !i || niveles[i].mundo !== niveles[i - 1].mundo || g.has(niveles[i].id) || g.has(niveles[i - 1].id);
/** El primero abierto sin ganar; si están todos, el primero. Con `desde`, se busca primero de ahí en adelante. */
export function siguiente(niveles: Puesto[], g: Set<string>, desde = 0): number {
  const toca = (n: Puesto, i: number) => !n.modo && !g.has(n.id) && abierto(niveles, i, g);
  const adelante = niveles.findIndex((n, i) => i >= desde && toca(n, i));
  return adelante >= 0 ? adelante : Math.max(0, niveles.findIndex(toca));
}
