// La regla `naves`: cada uno va en su nave y vuela para los cuatro lados. Nada cae.
import { VEL } from '../constantes';
import { BAJAR, DER, IZQ, SALTAR } from '../teclas';
import { enCuadro, juntos } from './camara';
import { libre } from './choques';
import type { Mundo } from '../mundo';
import type { Jugador } from '../tipos';

/** Un paso de vuelo. Las naves chocan entre sí y no se llevan unas a otras. En diagonal avanza lo mismo que derecho. */
export function navegar(w: Mundo, j: Jugador): void {
  const e = w.teclas(j);
  const dx = (e & DER ? 1 : 0) - (e & IZQ ? 1 : 0), dy = (e & BAJAR ? 1 : 0) - (e & SALTAR ? 1 : 0), vel = dx && dy ? VEL * Math.SQRT1_2 : VEL;
  Object.assign(j, { andando: !!(dx || dy), piso: false, coyote: 0, buffer: 0, vy: 0, salto: 0 });
  if (dx) j.dir = dx;
  // Contra algo no junta nada: la foto dibuja esa fracción, y la nave se metería y rebotaría.
  j.restoX = dx && enCuadro(w, j, dx) && libre(w, j, dx, 0) ? j.restoX + dx * vel : 0;
  j.restoY = dy && libre(w, j, 0, dy) ? j.restoY + dy * vel : 0;
  if (Math.abs(j.restoX) >= 1) {
    const s = Math.sign(j.restoX);
    if (enCuadro(w, j, s) && juntos(w, j, s) && libre(w, j, s, 0)) { j.x += s; j.restoX -= s; } else j.restoX = 0;
  }
  if (Math.abs(j.restoY) >= 1) {
    const s = Math.sign(j.restoY);
    if (libre(w, j, 0, s)) { j.y += s; j.restoY -= s; } else j.restoY = 0;
    if (!libre(w, j, 0, s)) j.restoY = 0;
  }
}
