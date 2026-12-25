// Medallas por tiempo. Los límites salen de lo que tardan los bots, en levels/tiempos.json; los escribe tools/tiempos.js.
import type { Nivel, Tiempos } from '../../sim/mundo';

export type Medalla = 1 | 2 | 3;
export const NOMBRES = ['', 'Bronce', 'Plata', 'Oro'];
/** Cuántas veces el tiempo del bot, y al menos cuántos segundos más. De bronce a oro. */
const FACTOR = [2.5, 1.75, 1.3], FACTOR_JEFE = [2.9, 2, 1.45], MARGEN = [18, 8, 3];
/** Con cuántos juegan los bots. */
export const CANTIDADES = [2, 3, 5, 8];

/** El valor para `n` jugadores: entre dos cantidades medidas, lo que le toque en el medio. */
function para(vs: number[], n: number): number {
  const k = Math.max(1, CANTIDADES.findIndex((c) => c >= n)), a = CANTIDADES[k - 1], b = CANTIDADES[k];
  return vs[k - 1] + (vs[k] - vs[k - 1]) * (n - a) / (b - a);
}

/** Segundos para bronce, plata y oro. */
export function limites(t: Tiempos, n: number): number[] {
  const medidos = t.mano ?? t.bot, bot = t.unico ? Math.max(...medidos) : para(medidos, n);
  // Lo que marca el ritmo del nivel no se puede apurar: los multiplicadores van solo sobre lo demás.
  const fijo = Math.min(bot, t.minimo ? (t.unico ? Math.max(...t.minimo) : para(t.minimo, n)) : 0);
  // El redondeo previo saca la basura de los decimales: 10 x 1,3 es 13 y no 14.
  const arriba = (s: number) => Math.ceil(Math.round(s * 1000) / 1000);
  const [bronce, plata, oro] = (t.jefe ? FACTOR_JEFE : FACTOR).map((k, i) => arriba(Math.max(fijo + (bot - fijo) * k, bot + MARGEN[i])));
  const { tope } = t;
  if (tope === undefined || bronce <= tope) return [bronce, plata, oro];
  // Terminar ya da el bronce: la plata y el oro se corren para que siga habiendo diferencia.
  const o = Math.min(oro, tope - 2);
  return [tope, Math.min(plata, arriba((o + tope) / 2)), o];
}

/** La que toca por terminar en esos pasos; 0 si ninguna o si el nivel no tiene tiempos. */
export function medallaDe(t: Tiempos | undefined, n: number, pasos: number): 0 | Medalla {
  if (!t) return 0;
  return limites(t, n).filter((s) => pasos <= s * 60).length as 0 | Medalla;
}

/** Pasos que sobraron para la medalla que sigue; 0 si ya es de oro o no hay tiempos. */
export function falto(t: Tiempos | undefined, n: number, pasos: number): number {
  const m = medallaDe(t, n, pasos);
  return t && m < 3 ? pasos - limites(t, n)[m] * 60 : 0;
}

/** Un nivel de campaña lleva reloj y medalla; los modos aparte, no. */
export const conReloj = (n: Pick<Nivel, 'modo'>) => !n.modo;
/** "1:05": lo que va del intento. */
export const reloj = (pasos: number) => `${Math.floor(pasos / 3600)}:${String(Math.floor(pasos / 60) % 60).padStart(2, '0')}`;
/** "1:05,3": con décimas, para comparar. Para arriba: no puede parecer que alcanzó. */
export function justo(pasos: number): string {
  const d = Math.ceil(pasos / 6);
  return `${reloj(Math.floor(d / 10) * 60)},${d % 10}`;
}
