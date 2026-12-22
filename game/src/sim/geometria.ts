// Cuentas con rectángulos, sin saber nada del mundo.
import { ALTO } from './constantes';
import type { Caja, Rampa } from './tipos';

export const toca = (a: Caja, b: Caja) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const peso = (m: { tipo: string; h: number }) => (m.tipo === 'jugador' && m.h > ALTO ? 2 : 1);
export const cx = (c: Caja) => c.x + c.w / 2;
export const cy = (c: Caja) => c.y + c.h / 2;
export const solapeX = (a: Caja, b: Caja) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);

/** Un rayo va a lo largo de su zona: acostado si es más ancha que alta. */
export const acostado = (r: { w: number; h: number }) => r.w > r.h;
/** Lo que quema de un rayo: la franja del medio, lo mismo que ocupa el dibujo. */
export const filo = (r: Caja): Caja => (acostado(r)
  ? { x: r.x, y: r.y + r.h / 2 - 4, w: r.w, h: 8 }
  : { x: r.x + r.w / 2 - 4, y: r.y, w: 8, h: r.h });

/** ¿`c` se mete en la parte maciza de la rampa? Manda la columna más alta que pisa. */
export const entra = (c: Caja, r: Rampa) => {
  if (c.x >= r.x + r.w || c.x + c.w <= r.x || c.y >= r.y + r.h) return false;
  const k = r.sube > 0 ? Math.min(c.x + c.w, r.x + r.w) - r.x : r.x + r.w - Math.max(c.x, r.x);
  return c.y + c.h > r.y + r.h - Math.floor(k / r.pend);
};
