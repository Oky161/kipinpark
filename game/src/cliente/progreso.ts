// Niveles ganados en este navegador. Cada uno guarda los suyos, sea host o invitado.
import type { Nivel } from '../sim/mundo';

const CLAVE = 'kipinpark.ganados';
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
/** Está abierto el primero, lo ya ganado y lo que sigue a un ganado. Los modos aparte, siempre. */
export const abierto = (niveles: Pick<Nivel, 'id' | 'modo'>[], i: number, g: Set<string>): boolean =>
  !!niveles[i].modo || i === 0 || g.has(niveles[i].id) || g.has(niveles[i - 1].id);
/** El primero abierto sin ganar; si están todos, el primero. */
export const siguiente = (niveles: Pick<Nivel, 'id' | 'modo'>[], g: Set<string>): number =>
  Math.max(0, niveles.findIndex((n, i) => !n.modo && !g.has(n.id) && abierto(niveles, i, g)));
