// Lo que cuesta moverse para todo el equipo: el bicho que duerme y la barra que se recarga.
import { DORMIDO } from '../constantes';
import { cx, cy } from '../geometria';
import { DER, IZQ } from '../teclas';
import type { Mundo } from '../mundo';
import type { Jugador } from '../tipos';
import { encima } from './movimiento';

/** ¿Hace ruido o cansa? Camina, está en el aire o movió a alguien. */
export const seMueve = (w: Mundo, j: Jugador): boolean => !!(w.teclas(j) & (IZQ | DER)) || !j.piso || w.accionaron.includes(j);

/** Los pasos que aguanta la barra de energía. Con `recarga` es la misma para dos que para ocho. */
export const topeEnergia = (w: Mundo): number => (w.reglas.energia ?? 0) * 60 * (w.reglas.recarga ? 1 : w.jugadores.length);

/** Cuántos gastan barra: cada uno que se mueve, y los que van uno arriba de otro cuentan como uno solo. */
export function gastan(w: Mundo): number {
  const js = w.presentes(), torre = new Map(js.map((j) => [j, j]));
  const base = (j: Jugador): Jugador => { const b = torre.get(j)!; return b === j ? j : base(b); };
  for (const j of js) for (const q of encima(w, j)) if (torre.has(q as Jugador)) torre.set(base(q as Jugador), base(j));
  return new Set(js.filter((j) => seMueve(w, j)).map(base)).size;
}

/** Con `recarga`, la barra baja por cada uno que se mueve, y sube con todos quietos. */
export function cansar(w: Mundo): void {
  const { energia, recarga } = w.reglas;
  if (!energia || !recarga) return;
  const cuantos = gastan(w);
  w.gasto = cuantos ? w.gasto + cuantos : Math.max(0, w.gasto - energia / recarga);
}

/** El ruido de todos se junta y baja solo. Se pone rojo como aviso, y si lo siguen llenando se despierta y se lanza sobre el más cercano, sin volver a dormirse. */
export function dormir(w: Mundo): void {
  const d = w.dormido;
  if (!d) return;
  if (d.despierto) { atacar(w); return; }
  const hacen = w.presentes().filter((j) => seMueve(w, j)).length, dentro = w.jugadores.filter((j) => j.dentro).length;
  d.ruido = Math.max(0, Math.min(d.aguanta, d.ruido + hacen - d.calma));
  // El portal hace ruido cada vez que entra alguien, pero solo no lo despierta.
  if (dentro > d.dentro) d.ruido = Math.max(d.ruido, d.aguanta * DORMIDO.portal);
  d.dentro = dentro;
  d.rojo = d.ruido >= d.aguanta * DORMIDO.aviso ? d.rojo + 1 : 0;
  // Se ve rojo un rato más: caminando de a poquito, el ruido cruza la raya a cada rato y titilaba.
  d.tarda = d.rojo ? DORMIDO.tarda : Math.max(0, d.tarda - 1);
  d.despierto = hacen > d.calma && d.ruido >= d.aguanta && d.rojo > DORMIDO.gracia;
}

/** Va derecho y atraviesa todo. Solo se salva quien entra al portal antes de que llegue. */
function atacar(w: Mundo): void {
  const d = w.dormido!, lejos = (j: Jugador) => Math.hypot(cx(j) - cx(d), cy(j) - cy(d));
  const [j] = w.presentes().sort((a, b) => lejos(a) - lejos(b));
  if (!j) return;
  const k = Math.min(1, DORMIDO.ataque / (lejos(j) || 1));
  d.x += Math.round((cx(j) - cx(d)) * k);
  d.y += Math.round((cy(j) - cy(d)) * k);
}
