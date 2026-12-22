// Lo que se saca del nivel sin armar una partida: cantidades, reparto de teclas, zonas y rampas.
import { SOLIDOS, T } from './constantes';
import { ACCION, DER, ENTRAR, IZQ, SALTAR } from './teclas';
import type { Caja, Cantidad, Nivel, Rampa, Reglas } from './tipos';

export function escalar(c: Cantidad, n: number): number {
  if (c === 'todos') return n;
  if (c === 'doble') return n * 2;
  if (c === 'mitad') return Math.ceil(n / 2);
  // Los que sobran cuando la mitad hace otra cosa.
  if (c === 'resto') return Math.floor(n / 2);
  if (c === 'cuarto') return Math.ceil(n / 4);
  return Math.min(c, n);
}

/** ¿La tecla Acción hace algo en este nivel? */
export const usaAccion = (r?: Reglas): boolean => !!r?.mano || !!r?.girar;

/** Teclas que maneja el jugador `i` de `n` cuando comparten un personaje. Con `accion`, esa tecla va con la de interactuar. */
export function mando(i: number, n: number, accion = false): number {
  const usar = accion ? ENTRAR | ACCION : ENTRAR;
  if (n === 1) return IZQ | DER | SALTAR | usar;
  if (n === 2) return i ? DER | usar : IZQ | SALTAR;
  if (n === 3) return [IZQ, DER, SALTAR | usar][i];
  return [IZQ, DER, SALTAR, usar][i % 4];
}

/** Teclas del vehículo que maneja el jugador `i` de `n`: derecha avanza, izquierda frena, saltar salta. */
export function parte(i: number, n: number): number {
  if (n === 1) return DER | IZQ | SALTAR;
  if (n === 2) return i ? IZQ | SALTAR : DER;
  return [DER, IZQ, SALTAR][i % 3];
}

/** Rectángulo de cada letra del mapa, en píxeles. */
export function zonasDe(nivel: Nivel): Map<string, Caja> {
  const zonas = new Map<string, Caja>();
  nivel.mapa.forEach((fila, f) => [...fila].forEach((c, k) => {
    if (!nivel.objetos[c]) return;
    const x = k * T, y = f * T, z = zonas.get(c);
    if (!z) { zonas.set(c, { x, y, w: T, h: T }); return; }
    const x2 = Math.max(z.x + z.w, x + T), y2 = Math.max(z.y + z.h, y + T);
    z.x = Math.min(z.x, x); z.w = x2 - z.x; z.h = y2 - z.y;
  }));
  return zonas;
}

/** Las rampas no cambian en todo el nivel: el dibujo las saca de acá y no de la foto. */
export function rampasDe(nivel: Nivel): Rampa[] {
  return [...zonasDe(nivel)].flatMap(([letra, z]) => {
    const o = nivel.objetos[letra];
    return o.tipo === 'rampa' ? [{ ...z, sube: o.dir === 'izq' ? -1 : 1, pend: z.w > z.h ? 2 : 1, resbala: !!o.resbala }] : [];
  });
}

/** ¿Hay algo en el nivel que dé vuelta la gravedad? */
export const invertible = (n: Nivel): boolean => !!n.reglas?.girar || Object.values(n.objetos).some((o) => o.tipo === 'giro'
  || (o.tipo === 'gravedad' && o.fuerza < 0) || (o.tipo === 'poder' && o.da === 'techo'));

/** Donde se camina por el techo, lo que está pegado arriba y no tiene suelo abajo va dado vuelta: espinas, resortes, botones e impulsores. */
export function cuelga(n: Nivel, f: number, k: number): boolean {
  const es = (y: number) => SOLIDOS.includes(n.mapa[y]?.[k] || '.');
  return invertible(n) && es(f - 1) && !es(f + 1);
}
