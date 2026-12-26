// Pelotas sin gravedad, con la regla `fronton`: esperan quietas en el aire, vuelan sin frenarse y salen según con qué parte del cuerpo y con cuánto envión se les pega.
import { FRONTON, T, VEL } from '../constantes';
import { cx, cy, solapeX, toca } from '../geometria';
import { afuera, paredEn } from './choques';
import type { Mundo } from '../mundo';
import type { Caja, Jugador, Ladrillo, Pelota } from '../tipos';

export function pelotear(w: Mundo): void {
  const quedan = w.ladrillos.length;
  w.pelotas = w.pelotas.filter((p) => volar(w, p));
  // Rotos todos los ladrillos, ya no hacen falta.
  if (quedan && !w.ladrillos.length) w.pelotas = [];
}

/** Perdidas todas con ladrillos sin romper, no hay cómo seguir. */
export const sinPelotas = (w: Mundo): boolean => !!w.reglas.fronton && w.ladrillos.length > 0 && !w.pelotas.length;

/** Un paso de la pelota. `false` si se perdió: tocó el piso de abajo de todo o salió del mapa. */
function volar(w: Mundo, p: Pelota): boolean {
  w.presentes().filter((q) => toca(q, p)).sort((a, b) => Math.abs(cx(a) - cx(p)) - Math.abs(cx(b) - cx(p))).some((q) => golpear(w, p, q));
  p.rx += p.vx; p.ry += p.vy;
  while (Math.abs(p.rx) >= 1 || Math.abs(p.ry) >= 1) {
    if (Math.abs(p.rx) >= 1) { const s = Math.sign(p.rx); p.rx -= s; if (pega(w, p, s, 0)) { p.vx *= -1; p.rx = 0; } else p.x += s; }
    if (Math.abs(p.ry) >= 1) {
      const s = Math.sign(p.ry); p.ry -= s;
      if (s > 0 && p.y + p.h >= w.alto - T) return false;
      if (pega(w, p, 0, s)) { p.vy *= -1; p.ry = 0; } else p.y += s;
    }
  }
  return !afuera(w, p, 1);
}

/** Hacia dónde sale, en radianes desde arriba, según con qué parte del cuerpo se le pega: con la cabeza, para arriba, más inclinada cuanto más lejos del medio; con el costado, casi acostada; con los pies, para abajo. */
function salida(p: Pelota, j: Jugador): number {
  const dx = cx(p) - cx(j), lado = Math.sign(dx) || Math.sign(p.vx) || j.dir;
  // Nunca derecha del todo: iría y vendría siempre por la misma columna.
  const cabeza = Math.max(FRONTON.minimo, Math.min(1, Math.abs(dx) / FRONTON.borde) * FRONTON.angulo);
  if (Math.abs(dx) <= j.w / 2) return lado * (cy(p) < cy(j) ? cabeza : Math.PI - cabeza);
  // Del borde de la cabeza al costado va de a poco.
  const costado = Math.max(0, Math.min(1, (cy(p) - j.y - 2) / 5));
  return lado * (cabeza + (FRONTON.costado - cabeza) * costado);
}

/** Le pega si se están acercando: así no hace falta ninguna pausa entre un golpe y otro. Sale más rápido cuanto más rápido venía quien le pega. */
function golpear(w: Mundo, p: Pelota, j: Jugador): boolean {
  const angulo = salida(p, j), x = Math.sin(angulo), y = -Math.cos(angulo);
  const envion = (j.andando ? j.dir * VEL : 0) * x + (j.piso ? 0 : j.vy) * y;
  if (envion - p.vx * x - p.vy * y <= 0.01) return false;
  const v = w.reglas.fronton!.vel * T / 60 * w.veloz + Math.max(0, envion) * FRONTON.fuerza;
  Object.assign(p, { vx: v * x, vy: v * y, rx: 0, ry: 0, de: j.id, toques: p.toques + 1 });
  return true;
}

/** ¿Choca si se corre un píxel? Si es contra un ladrillo, lo gasta. */
function pega(w: Mundo, p: Pelota, dx: number, dy: number): boolean {
  const c = { x: p.x + dx, y: p.y + dy, w: p.w, h: p.h };
  const roce = (q: Caja) => (dx ? Math.min(c.y + c.h, q.y + q.h) - Math.max(c.y, q.y) : solapeX(c, q));
  // Si toca dos a la vez cuenta uno solo: el que más de frente le queda.
  const [l] = w.ladrillos.filter((q) => toca(c, q)).sort((a, b) => roce(b) - roce(a));
  if (l) romper(w, l);
  return !!l || paredEn(w, c);
}

function romper(w: Mundo, l: Ladrillo): void {
  if (--l.golpes) return;
  w.ladrillos = w.ladrillos.filter((q) => q !== l);
  if (!l.apura) return;
  w.veloz *= FRONTON.apura;
  for (const p of w.pelotas) { p.vx *= FRONTON.apura; p.vy *= FRONTON.apura; }
}
