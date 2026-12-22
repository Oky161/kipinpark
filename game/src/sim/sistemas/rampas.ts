// Resbalar y rodar por las rampas.
import { T } from '../constantes';
import { entra, toca } from '../geometria';
import { apoya, moviles, paredEn, solido } from './choques';
import type { Mundo } from '../mundo';
import type { Bloque, Caja, Jugador, Rampa } from '../tipos';

/** Hacia dónde se va lo que solo tiene debajo una rampa resbalosa; 0 si hace pie. */
export function resbalon(w: Mundo, m: Jugador | Bloque): number {
  if (m.s < 0 || m.vy < 0) return 0;
  const c = { x: m.x, y: m.y + 1, w: m.w, h: m.h }, r = w.rampas.find((q) => q.resbala && entra(c, q));
  if (!r || paredEn(w, c, true) || apoya(w, m, 1) || moviles(w).some((o) => o !== m && toca(c, o))) return 0;
  return -r.sube;
}

/** ¿Además de la rampa lo sostiene suelo plano? */
export function sueloAparte(w: Mundo, c: Caja, rampa: Rampa): boolean {
  const f = Math.floor((c.y + c.h) / T);
  for (let k = Math.floor(c.x / T); k <= Math.floor((c.x + c.w - 1) / T); k++)
    if (solido(w, f, k) && (k * T < rampa.x || k * T >= rampa.x + rampa.w)) return true;
  return false;
}
