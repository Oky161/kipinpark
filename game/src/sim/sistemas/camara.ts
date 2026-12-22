// La cámara que avanza sola (regla `camara: { avance }`). Las otras las resuelve el dibujo.
import { ANCHO_VISTA, CAMARA_ESPERA, T } from '../constantes';
import { toca } from '../geometria';
import { moverX } from './movimiento';
import type { Mundo } from '../mundo';
import type { Jugador } from '../tipos';

/** Avanza la cámara y lleva por delante a los que se atrasan. Si alguien está trabado, lo espera. */
export function avanzarCamara(w: Mundo): void {
  const c = w.reglas.camara;
  if (typeof c !== 'object' || w.tick <= CAMARA_ESPERA) return;
  const meta = Math.min(w.encuadre + c.avance * T / 60, Math.max(0, w.ancho - ANCHO_VISTA));
  for (const j of w.presentes().sort((a, b) => b.x - a.x)) while (j.x < meta) if (!correr(w, j)) return;
  w.encuadre = meta;
}

/** Corre a `j` un píxel a la derecha, junto con los jugadores que tenga pegados adelante. */
function correr(w: Mundo, j: Jugador): boolean {
  if (moverX(w, j, 1)) return true;
  const delante = w.presentes().filter((q) => q !== j && toca({ ...j, x: j.x + 1 }, q));
  return delante.length > 0 && delante.every((q) => correr(w, q)) && moverX(w, j, 1);
}

/** Con la cámara que avanza sola, no se puede salir por los costados. */
export function enCuadro(w: Mundo, j: Jugador, s: number): boolean {
  const c = w.camara();
  return c < 0 || (s < 0 ? j.x - 1 >= c : j.x + j.w < c + ANCHO_VISTA);
}
