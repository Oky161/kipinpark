// La boca del jefe: aspira a los que tiene cerca, se traga cajas y pelotas y pierde los dientes.
import { ANCHO, JEFE } from '../constantes';
import { cy, toca } from '../geometria';
import { abierta, bocaDe, faseDe } from './cuerpo';
import { libre, paredEn } from './choques';
import { correrDibujo } from './dibujo';
import { encima, moverX } from './movimiento';
import type { Mundo } from '../mundo';
import type { Bloque, Caja, Jefe } from '../tipos';

/** Tira de todos hacia la boca, y de las pelotas que van por el aire. */
export function aspirar(w: Mundo, j: Jefe, vel: number): void {
  const s = -j.dir;
  // A quien va parado sobre otro lo lleva ese.
  const llevados = new Set(w.presentes().flatMap((p) => encima(w, p)));
  j.resto += vel;
  for (; j.resto >= 1; j.resto--) {
    for (const p of w.presentes().sort((a, b) => (b.x - a.x) * s)) if (!llevados.has(p)) moverX(w, p, s);
  }
  if (j.resto) for (const p of w.presentes()) if (!llevados.has(p) && libre(w, p, s, 0)) correrDibujo(w, p, s * j.resto);
  for (const p of w.pelotas) if (p.y + p.h < j.base - 2) p.vx += s * vel * JEFE.sopla;
}

/** ¿Se está por tragar a `p`? */
export const traga = (j: Jefe, p: Caja): boolean => { const b = abierta(j) ? bocaDe(j) : null; return !!b && toca(b, p); };
/** ¿La pelota que pegó en `c` entra en la boca? */
export const emboca = (j: Jefe, c: Caja): boolean => { const b = bocaDe(j)!; return abierta(j) && cy(c) > b.y && cy(c) < b.y + b.h; };

/** La caja que le llega a la boca. Abierta, se la traga; cerrada, la devuelve, igual que a una que quedó contra la otra pared: ahí nadie la puede empujar hacia él. */
export function mordida(w: Mundo, j: Jefe): Bloque | undefined {
  const b = faseDe(j).debil === 'caja' && !j.pausa && !j.vencido ? bocaDe(j) : null;
  return b ? w.bloques.find((q) => toca(b, q) || trabada(w, j, q)) : undefined;
}

const trabada = (w: Mundo, j: Jefe, b: Bloque): boolean => paredEn(w, { x: j.dir > 0 ? b.x + b.w : b.x - ANCHO, y: b.y, w: ANCHO, h: b.h });

/** ¿Le rompieron un diente en este paso? */
export function perdioDiente(w: Mundo, j: Jefe): boolean {
  if (faseDe(j).debil !== 'grieta' || j.pausa || j.vencido) return false;
  if (!j.dientes.length) { j.dientes = [...w.grietas]; j.enteros = j.dientes.length; }
  const menos = w.grietas.length < j.enteros;
  // Después de un golpe le salen todos de nuevo, si nadie está en su lugar.
  if (!menos && !w.grietas.length && j.estado !== 'mareado' && !w.presentes().some((p) => j.dientes.some((d) => toca(p, d)))) w.grietas = [...j.dientes];
  j.enteros = w.grietas.length;
  return menos;
}
