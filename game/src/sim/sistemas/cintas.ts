// Lo que arrastra de costado: cintas y viento. También prende las zonas de gravedad con canal.
import { T } from '../constantes';
import { toca } from '../geometria';
import { correrDibujo } from './dibujo';
import { activo } from './mecanismos';
import { moverX } from './movimiento';
import type { Mundo } from '../mundo';
import type { Cuerpo } from '../tipos';

/** Las cintas llevan a jugadores y bloques a la mitad de la velocidad de caminar. */
export function arrastrar(w: Mundo): void {
  for (const z of w.gravedades) z.activo = !z.canal || activo(w, z.canal);
  for (const v of w.vientos) {
    v.activo = !v.canal || activo(w, v.canal);
    if (!v.activo || v.dir === 'arriba' || w.tick % 4 === 0) continue;
    const s = v.dir === 'der' ? 1 : -1;
    w.presentes().filter((j) => toca(j, v)).sort((a, b) => (b.x - a.x) * s)
      .forEach((j) => { if (moverX(w, j, s)) correrDibujo(w, j, -s * (w.tick % 4) / 4); });
  }
  if (w.tick % 4 === 0) return;
  [...w.bloques, ...w.presentes()].map((m) => ({ m, s: cinta(w, m) })).filter((c) => c.s)
    .sort((a, b) => a.s - b.s || (b.m.x - a.m.x) * a.s)
    .forEach(({ m, s }) => { if (moverX(w, m, s)) correrDibujo(w, m, -s * (w.tick % 4) / 4); });
}

/** Hacia dónde lo lleva la cinta que pisa; 0 si no pisa ninguna. */
function cinta(w: Mundo, m: Cuerpo): number {
  const pies = m.s > 0 ? m.y + m.h : m.y;
  const c = pies % T ? '' : w.nivel.mapa[m.s > 0 ? pies / T : pies / T - 1]?.[Math.floor((m.x + m.w / 2) / T)];
  return c === '>' ? 1 : c === '<' ? -1 : 0;
}
