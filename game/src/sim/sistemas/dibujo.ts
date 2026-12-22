// La física va por píxeles enteros. Acá se calcula cuánto correr el dibujo para que se vea parejo y apoyado en las rampas.
import { cx, entra, solapeX } from '../geometria';
import { falda, libre, moviles, paredEn } from './choques';
import type { Mundo } from '../mundo';
import type { Caja, Movil } from '../tipos';

export interface Fino { x: number; y: number }
export const quieta: Fino = { x: 0, y: 0 };

export function correrDibujo(w: Mundo, m: Caja, x: number, y = 0): void {
  const c = w.corrido.get(m);
  w.corrido.set(m, { x: (c?.x ?? 0) + x, y: (c?.y ?? 0) + y });
}

/** Fracción de píxel con la que se dibuja, sumando la de aquello que lo lleva. */
export function fraccion(w: Mundo, m: Movil, vistos: Movil[] = []): Fino {
  const c = w.corrido.get(m) ?? quieta;
  if (m.tipo === 'ascensor' || m.tipo === 'plataforma') return c;
  // Contra algo que lo frena no se adelanta: si no, temblaría contra la pared o la caja.
  const propia = m.tipo === 'jugador' && m.restoX && libre(w, m, Math.sign(m.restoX), 0) ? m.restoX : 0;
  const lleva = moviles(w)
    .filter((o) => o !== m && !vistos.includes(o) && (m.s > 0 ? o.y === m.y + m.h : o.y + o.h === m.y) && solapeX(o, m) > 0)
    .sort((a, b) => solapeX(b, m) - solapeX(a, m))[0];
  const de = lleva ? fraccion(w, lleva, [...vistos, m]) : quieta;
  return { x: c.x + propia + de.x, y: c.y + de.y };
}

/** Cuánto baja hasta apoyar el medio, y su inclinación. Quien va encima baja lo mismo. */
export function posado(w: Mundo, m: Caja, vistos: Caja[] = []): { baja: number; inclina: number } {
  if (!w.rampas.length) return { baja: 0, inclina: 0 };
  const f = falda(w, m);
  if (f) {
    const x = Math.floor(cx(m)), r = w.rampas.find((q) => entra({ x: m.x, y: m.y + 1, w: m.w, h: m.h }, q))!;
    let baja = 0;
    while (baja < f && !paredEn(w, { x, y: m.y + m.h + baja, w: 1, h: 1 })) baja++;
    return { baja, inclina: -r.sube * f / m.w };
  }
  const base = moviles(w).find((o) => o !== m && !vistos.includes(o) && o.y === m.y + m.h && solapeX(o, m) > 0);
  return { baja: base ? posado(w, base, [...vistos, m]).baja : 0, inclina: 0 };
}
