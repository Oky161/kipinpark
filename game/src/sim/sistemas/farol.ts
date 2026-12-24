// La lámpara: quién la lleva y cómo cambia de manos.
import { PASE } from '../constantes';
import { toca } from '../geometria';
import { posado } from './dibujo';
import { activo } from './mecanismos';
import { oculto } from './reglas';
import type { Mundo } from '../mundo';
import type { Caja, Jugador } from '../tipos';

/** El vidrio que tapa la lámpara: 1 cerrado, 2 levantado; `null` si no hay. Sin botón que lo levante, no está. */
export function campana(w: Mundo): number | null {
  const canal = w.reglas.campana;
  if (!canal || w.farol.de >= 0 || w.abierto || ![...w.botones, ...w.dianas].some((b) => b.canal === canal)) return null;
  return activo(w, canal) ? 2 : 1;
}

/** ¿`c` la puede agarrar ahora? */
export const alcanzaFarol = (w: Mundo, c: Caja): boolean => w.farol.de < 0 && !oculto(w) && campana(w) !== 1 && toca(c, { x: w.farol.x, y: w.farol.y, w: 10, h: 12 });

/** Al chocar con alguien, la lámpara cambia de manos. Mientras sigan pegados no vuelve a pasar. */
export function pasarFarol(w: Mundo): void {
  const js = w.presentes(), antes = w.pegados;
  w.pegados = new Set();
  let a: Jugador | undefined;
  js.forEach((p, i) => js.slice(i + 1).forEach((q) => {
    const clave = `${Math.min(p.id, q.id)}-${Math.max(p.id, q.id)}`;
    // Para contar como despegados tienen que separarse un poco más que para tocarse.
    const m = antes.has(clave) ? 4 : 1;
    if (!toca({ x: p.x - m, y: p.y - m, w: p.w + 2 * m, h: p.h + 2 * m }, q)) return;
    w.pegados.add(clave);
    if (antes.has(clave)) return;
    if (p.id === w.farol.de) a ??= q; else if (q.id === w.farol.de) a ??= p;
  }));
  if (!a || w.abierto || w.tick - w.pase < PASE) return;
  w.farol.de = a.id;
  w.pase = w.tick;
}

/** Murió quien la llevaba: vuelve a donde estaba al empezar. */
export function perderFarol(w: Mundo, j: Jugador): void {
  if (w.farol.de === j.id && !w.abierto) w.farol = { ...w.cuna, de: -1 };
}

/** Va sobre la cabeza de quien la tiene. */
export function llevarFarol(w: Mundo): void {
  const j = w.jugadores.find((q) => q.id === w.farol.de);
  if (j) { w.farol.x = j.x + 1; w.farol.y = j.s > 0 ? j.y - 13 + posado(w, j).baja : j.y + j.h + 1; }
}
