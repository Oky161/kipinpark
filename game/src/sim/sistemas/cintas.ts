// Lo que arrastra de costado: cintas y viento. También prende las zonas de gravedad con canal.
import { CINTAS, T } from '../constantes';
import { solapeX, toca } from '../geometria';
import { libre, sigue, solido } from './choques';
import { correrDibujo } from './dibujo';
import { activo } from './mecanismos';
import { moverX } from './movimiento';
import type { Mundo } from '../mundo';
import type { Bloque, Caja, Jugador } from '../tipos';

/** Lo que va a `v` píxeles por paso avanza de a píxeles enteros: si en este paso le toca uno, y cuánto atrasar el dibujo para que se vea parejo. */
function toque(tick: number, v: number): { corre: boolean; atraso: number } {
  const k = Math.abs(v), va = Math.ceil(tick * k);
  return { corre: va > Math.ceil((tick - 1) * k), atraso: (tick * k - va) * Math.sign(v) };
}

/** Las cintas llevan a jugadores, bloques y bichos, cada una a su velocidad. */
export function arrastrar(w: Mundo): void {
  for (const z of w.gravedades) z.activo = !z.canal || activo(w, z.canal);
  for (const v of w.vientos) {
    v.activo = !v.canal || activo(w, v.canal);
    if (!v.activo || v.dir === 'arriba' || w.tick % 2 === 0) continue;
    const s = v.dir === 'der' ? 1 : -1;
    w.presentes().filter((j) => toca(j, v)).sort((a, b) => (b.x - a.x) * s)
      .forEach((j) => { if (moverX(w, j, s)) correrDibujo(w, j, -s / 2); });
  }
  if (!w.cintas) return;
  [...w.bloques, ...w.presentes()].map((m) => { const v = cinta(w, m); return { m, s: Math.sign(v), ...toque(w.tick, v) }; }).filter((c) => c.s)
    .sort((a, b) => a.s - b.s || (b.m.x - a.m.x) * a.s)
    .forEach(({ m, s, corre, atraso }) => { if (corre ? moverX(w, m, s) : atraso && libre(w, m, s, 0)) correrDibujo(w, m, atraso); });
  for (const b of w.bichos) {
    const v = b.vuelo ? 0 : cinta(w, b), s = Math.sign(v), { corre, atraso } = toque(w.tick, v);
    if (!s || !(corre || atraso) || !sigue(w, b, s)) continue;
    // La cinta les gana: van para donde ella va.
    if (corre) { b.x += s; b.dir = s; }
    correrDibujo(w, b, atraso);
  }
}

/** Píxeles por paso, con signo, de la cinta que pisa con el medio del cuerpo; 0 si no pisa ninguna. */
export function cinta(w: Mundo, m: Caja & { s?: number }): number {
  return CINTAS[bajo(w, m, m.x + m.w / 2)] ?? 0;
}
/** El símbolo del mapa que tiene justo contra los pies en `x`. */
function bajo(w: Mundo, m: Caja & { s?: number }, x: number): string {
  const { s = 1 } = m, pies = s > 0 ? m.y + m.h : m.y;
  return pies % T ? '' : w.nivel.mapa[s > 0 ? pies / T : pies / T - 1]?.[Math.floor(x / T)] ?? '';
}

/** Lo que se lleva quien salta o se cae desde donde está parado: la velocidad de su cinta o, si va sobre otro o sobre una caja, la del de abajo. */
export function impulso(w: Mundo, m: Jugador | Bloque): number {
  const medio = bajo(w, m, m.x + m.w / 2);
  if (medio in CINTAS) return CINTAS[medio];
  const abajo = [...w.presentes(), ...w.bloques].filter((o) => o !== m && o.s === m.s && (m.s > 0 ? o.y === m.y + m.h : o.y + o.h === m.y) && solapeX(o, m) > 0)
    .sort((a, b) => solapeX(b, m) - solapeX(a, m))[0];
  if (abajo) return abajo.tipo === 'jugador' && !abajo.piso ? abajo.inercia : impulso(w, abajo);
  // Con el medio ya en el aire alcanza con un pie: el mejor salto sale del borde.
  const pies = m.s > 0 ? m.y + m.h : m.y - 1;
  if (solido(w, Math.floor(pies / T), Math.floor((m.x + m.w / 2) / T))) return 0;
  return CINTAS[bajo(w, m, m.x)] ?? CINTAS[bajo(w, m, m.x + m.w - 1)] ?? 0;
}
