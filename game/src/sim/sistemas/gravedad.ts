// Hacia dónde y con cuánta fuerza cae cada cosa.
import { CAIDA_MAX, GRAVEDAD, PLANEO } from '../constantes';
import { cx, cy, toca } from '../geometria';
import { apoya, libre, paredEn } from './choques';
import { hamaca } from './cuerda';
import { encima, moverY, pila } from './movimiento';
import type { Mundo } from '../mundo';
import type { Bloque, Caja, Jugador } from '../tipos';

/** Cuánto multiplica la gravedad la zona donde está el centro de `c`. Las que llegan al borde de arriba siguen en el cielo. */
export function fuerza(w: Mundo, c: Caja): number {
  const x = cx(c), y = cy(c);
  return w.gravedades.find((z) => z.activo && x >= z.x && x < z.x + z.w && y < z.y + z.h && (y >= z.y || !z.y))?.fuerza ?? 1;
}

/** Da vuelta a cada uno según la zona donde está, lo último que tocó o lo que lleva. La zona manda. */
export function orientar(w: Mundo): void {
  if (!w.invierte) return;
  for (const m of [...w.presentes(), ...w.bloques, ...w.pelotas]) {
    for (const g of w.giros) if (toca(m, g)) m.vuelta = g.arriba;
    const j = 'tipo' in m && m.tipo === 'jugador' ? m : null;
    const s = fuerza(w, m) < 0 || m.vuelta || (j && w.poder(j) === 'techo') ? -1 : 1;
    if (s === m.s) continue;
    m.s = s;
    if (j) Object.assign(j, { piso: false, coyote: 0, planea: false, resbala: false });
  }
}

/** Con `pesa`: ¿alguno de los que tiene encima está parado además en el suelo, como en el borde de una plataforma? Entonces lo sostiene el suelo: saltarle de abajo es dar la cabeza contra él, no levantarlo. */
const pisaFirme = (w: Mundo, j: Jugador): boolean =>
  pila(w, j).some((q) => q !== j && q.tipo === 'jugador' && (paredEn(w, { x: q.x, y: q.y + q.s, w: q.w, h: q.h }) || (q.s > 0 && apoya(w, q, 1))));

export function caer(w: Mundo, m: Jugador | Bloque): void {
  // Mientras lo están subiendo con la cuerda, no se resbala entre un tirón y otro.
  if (m.tipo === 'jugador' && m.izado && w.tick - m.izado < 4 && m.vy >= -1) { m.vy = 0; return; }
  const j = m.tipo === 'jugador' ? m : null, tope = j?.planea ? PLANEO : CAIDA_MAX;
  m.vy = m.s * Math.min(m.s * m.vy + GRAVEDAD * (w.reglas.gravedad ?? 1) * Math.abs(fuerza(w, m)), tope);
  m.restoY += m.vy;
  let pasos = Math.trunc(m.restoY);
  // Mientras no junta un píxel entero, quien cuelga sigue colgado.
  if (j && pasos && !w.reglas.mece) j.cuelga = false;
  m.restoY -= pasos;
  for (; pasos !== 0; pasos -= Math.sign(pasos)) {
    const d = Math.sign(pasos), cae = d === m.s;
    if (j && w.reglas.cuerda && !w.reglas.vuelo && !w.reglas.mece && libre(w, j, 0, d) && !hamaca(w, j, d)) {
      j.cuelga = pasos > 0; j.vy = 0; j.restoY = 0;
      return;
    }
    // Con `frena` manda quien viene cayendo: a quien le salta de abajo lo frena, en vez de subir con él.
    const frena = !cae && !!j && !!w.reglas.frena && encima(w, j).some((r) => r.tipo === 'jugador');
    if (frena || (!cae && !!j && !!w.reglas.pesa && pisaFirme(w, j)) || !(cae ? libre(w, m, 0, d) : moverY(w, m, d))) { m.vy = 0; m.restoY = 0; return; }
    if (cae) m.y += d;
  }
}
