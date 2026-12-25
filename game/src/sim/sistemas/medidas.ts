// Los botones que agrandan o achican de a poco a quien los pisa, mientras los pisa.
import { MEDIDAS } from '../constantes';
import { solapeX } from '../geometria';
import { libre, ocupado } from './choques';
import { correrDibujo } from './dibujo';
import { pila } from './movimiento';
import type { Mundo } from '../mundo';
import type { Jugador, Medida } from '../tipos';

/** El ancho que le corresponde a cada alto. */
export const anchoDe = (h: number): number => Math.round(h * 12 / 14);

/** Cada botón es de uno solo: del primero que lo pisa, hasta que se baja. Los demás, parados encima, ni lo activan ni suman. Y nadie usa dos a la vez. */
function repartir(w: Mundo): void {
  const pisa = (j: Jugador, m: Medida) => (j.piso && j.s > 0 && j.y + j.h === m.y + m.h ? Math.max(0, solapeX(j, m)) : 0), js = w.presentes();
  for (const m of w.medidas) if (!js.some((j) => j.id === m.de && pisa(j, m))) m.de = 0;
  for (const m of w.medidas) if (!m.de) {
    const [j] = js.filter((q) => pisa(q, m) && !w.medidas.some((o) => o.de === q.id)).sort((p, q) => pisa(q, m) - pisa(p, m) || p.id - q.id);
    if (j) m.de = j.id;
  }
}

export function medir(w: Mundo): void {
  if (!w.medidas.length) return;
  repartir(w);
  for (const j of w.presentes()) {
    const m = w.medidas.find((q) => q.de === j.id);
    // La física va por píxeles enteros; lo que falta para el próximo lo junta `crece`, y con eso se dibuja parejo.
    if (m) {
      let va = (j.crece ?? 0) + m.s / MEDIDAS.cada;
      if (va * m.s > 0 && !estirar(w, j, m.s, true)) va = 0;
      if (Math.abs(va) > 0.999) { const antes = j.x + j.w / 2; estirar(w, j, m.s); va -= m.s; j.corre = (j.corre ?? 0) + antes - j.x - j.w / 2; }
      j.crece = Math.round(va * 100) / 100;
    }
    // Se ensancha de a un lado por vez: el dibujo no pega ese saltito, se acomoda de a poco.
    j.corre = Math.abs(j.corre ?? 0) < 0.02 ? 0 : j.corre! * 0.9;
    if (j.crece || j.corre) correrDibujo(w, j, j.corre, -(j.crece ?? 0));
  }
}

/** Lo que se dibuja de cada uno: su tamaño con la fracción que ya juntó, y cuánto se corre para quedar centrado. */
export function medidaFina(j: Jugador): { x: number; w: number; h: number } {
  const h = j.h + (j.crece ?? 0), an = h * 12 / 14;
  return { x: (j.w - an) / 2, w: an, h };
}

/** Un píxel más alto o más bajo, con los que lleva encima. Si no hay lugar, queda como está. Con `prueba` solo dice si se puede. */
function estirar(w: Mundo, j: Jugador, s: number, prueba = false): boolean {
  const h = j.h + s, an = anchoDe(h), mas = an - j.w, lleva = pila(w, j);
  if (h < MEDIDAS.min || h > MEDIDAS.max) return false;
  if (s > 0 && !lleva.slice(1).every((m) => libre(w, m, 0, -1, lleva))) return false;
  // Se ensancha un píxel para un lado y el siguiente para el otro; si de uno no entra, para el que pueda.
  for (const x of h % 2 ? [j.x, j.x - mas] : [j.x - mas, j.x]) {
    const c = { x, y: j.y - s, w: an, h };
    if (ocupado(w, c, lleva)) continue;
    if (prueba) return true;
    Object.assign(j, c);
    for (const m of lleva.slice(1)) m.y -= s;
    return true;
  }
  return false;
}
