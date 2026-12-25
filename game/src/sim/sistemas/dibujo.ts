// La física va por píxeles enteros. Acá se calcula cuánto correr el dibujo para que se vea parejo y apoyado en las rampas.
import { cx, entra, solapeX } from '../geometria';
import { falda, libre, moviles, paredEn } from './choques';
import type { Mundo } from '../mundo';
import type { Caja, Movil, Rampa } from '../tipos';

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
  if (w.reglas.naves) return { x: c.x + propia, y: c.y };
  const lleva = moviles(w)
    .filter((o) => o !== m && !vistos.includes(o) && (m.s > 0 ? o.y === m.y + m.h : o.y + o.h === m.y) && solapeX(o, m) > 0)
    .sort((a, b) => solapeX(b, m) - solapeX(a, m))[0];
  const de = lleva ? fraccion(w, lleva, [...vistos, m]) : quieta;
  return { x: c.x + propia + de.x, y: c.y + de.y };
}

/** Una caja o el vehículo en una rampa: entra apoyado en sus dos puntas, sube recostado y arriba se acuesta girando sobre el filo, sin hundirse ni quedar en el aire. */
function recostado(m: Caja, r: Rampa, corre: number): { baja: number; inclina: number } {
  const x = m.x + corre, u = r.sube > 0 ? x + m.w - r.x : r.x + r.w - x, pasa = u - r.w;
  let alto: number, inclina: number;
  if (pasa > 0) {
    // Gira en la mitad del medio: empieza antes de tener el centro arriba y termina un poco después.
    const k = Math.max(0, Math.min(1, 1.5 - 2 * pasa / m.w));
    inclina = k / r.pend; alto = r.w / r.pend - (m.w / 2 - pasa) * inclina;
  } else {
    inclina = Math.min(1, Math.max(0, u) / m.w) / r.pend; alto = u < m.w ? Math.max(0, u) / r.pend / 2 : (u - m.w / 2) / r.pend;
  }
  const corto = (v: number) => Math.round(v * 1000) / 1000;
  return { baja: corto(r.y + r.h - alto - m.y - m.h), inclina: corto(-r.sube * inclina) };
}

/** Cuánto baja hasta apoyar el medio, y su inclinación. Quien va encima baja lo mismo. */
export function posado(w: Mundo, m: Caja, vistos: Caja[] = []): { baja: number; inclina: number } {
  if (!w.rampas.length) return { baja: 0, inclina: 0 };
  const f = falda(w, m);
  if (f) {
    const x = Math.floor(cx(m)), r = w.rampas.find((q) => entra({ x: m.x, y: m.y + 1, w: m.w, h: m.h }, q))!;
    if (m === w.vehiculo || w.bloques.some((b) => b === m)) return recostado(m, r, (m === w.vehiculo ? w.vehiculo.restoX : w.corrido.get(m)?.x) ?? 0);
    let baja = 0;
    while (baja < f && !paredEn(w, { x, y: m.y + m.h + baja, w: 1, h: 1 })) baja++;
    return { baja, inclina: 0 };
  }
  const base = moviles(w).find((o) => o !== m && !vistos.includes(o) && o.y === m.y + m.h && solapeX(o, m) > 0);
  return { baja: base ? posado(w, base, [...vistos, m]).baja : 0, inclina: 0 };
}
