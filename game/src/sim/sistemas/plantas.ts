// Plantas que salen de un caño y se vuelven a meter: solo lastiman lo que asoma.
import { T } from '../constantes';
import type { Mundo } from '../mundo';
import type { Caja, Planta } from '../tipos';

/** Pasos que tarda en salir o en meterse. */
const SALE = 30;

/** Cuánto asoma, de 0 a 1. */
export function asomo(p: Planta, tick: number): number {
  const t = tick % (p.dentro + p.fuera);
  return Math.max(0, Math.min(1, (t - p.dentro) / SALE, (p.dentro + p.fuera - t) / SALE));
}

/** Lo que mata de cada una: un poco más angosto que lo que se ve. */
export const muerden = (w: Mundo): Caja[] => w.plantas.flatMap((p) => {
  const h = Math.round(p.h * asomo(p, w.tick));
  return h > 3 ? [{ x: p.x + p.w / 2 - T / 2 + 2, y: p.y + p.h - h + 2, w: T - 4, h: h - 2 }] : [];
});
