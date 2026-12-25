// Los botones que agrandan o achican de a poco a quien los pisa, mientras los pisa.
import { MEDIDAS } from '../constantes';
import { solapeX } from '../geometria';
import { libre, ocupado } from './choques';
import { pila } from './movimiento';
import type { Mundo } from '../mundo';
import type { Jugador } from '../tipos';

/** El ancho que le corresponde a cada alto. */
export const anchoDe = (h: number): number => Math.round(h * 12 / 14);

export function medir(w: Mundo): void {
  if (!w.medidas.length || w.tick % MEDIDAS.cada) return;
  for (const j of w.presentes()) {
    const b = j.piso && j.s > 0 ? w.medidas.filter((m) => j.y + j.h === m.y + m.h && solapeX(j, m) > 0).sort((p, q) => solapeX(j, q) - solapeX(j, p))[0] : undefined;
    if (b) estirar(w, j, b.s);
  }
}

/** Un píxel más alto o más bajo, con los que lleva encima. Si no hay lugar, queda como está. */
function estirar(w: Mundo, j: Jugador, s: number): void {
  const h = j.h + s, an = anchoDe(h), mas = an - j.w, lleva = pila(w, j);
  if (h < MEDIDAS.min || h > MEDIDAS.max) return;
  if (s > 0 && !lleva.slice(1).every((m) => libre(w, m, 0, -1, lleva))) return;
  // Se ensancha un píxel para un lado y el siguiente para el otro; si de uno no entra, para el que pueda.
  for (const x of h % 2 ? [j.x, j.x - mas] : [j.x - mas, j.x]) {
    const c = { x, y: j.y - s, w: an, h };
    if (ocupado(w, c, lleva)) continue;
    Object.assign(j, c);
    for (const m of lleva.slice(1)) m.y -= s;
    return;
  }
}
