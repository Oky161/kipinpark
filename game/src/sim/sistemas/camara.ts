// La cámara que avanza sola (regla `camara: { avance }`). Las otras las resuelve el dibujo.
import { ANCHO_VISTA, CAMARA_ESPERA, PRISA, T } from '../constantes';
import { toca } from '../geometria';
import { moverX } from './movimiento';
import type { Mundo } from '../mundo';
import type { Jugador } from '../tipos';

/** ¿Están todos contra el borde de adelante? Quien espera reaparecer no está; los que ya entraron al portal no cuentan. */
function apurados(w: Mundo): boolean {
  const js = w.jugadores.filter((j) => !j.dentro), borde = w.encuadre + ANCHO_VISTA - PRISA.borde;
  return js.length > 0 && js.every((j) => !j.muerto && j.x > borde);
}

/** No deja atrás un botón de mantener mientras alguien no pasó su compuerta: afuera del cuadro no se podría apretar nunca más. Queda lugar para ocho. */
function tope(w: Mundo): number {
  let x = Infinity;
  for (const c of w.compuertas) for (const b of w.botones) {
    if (b.canal === c.canal && !b.fijo && !b.caja && b.x < c.x && w.jugadores.some((j) => !j.dentro && j.x < c.x)) x = Math.min(x, b.x - 7 * T);
  }
  return x;
}
/** Avanza la cámara y lleva por delante a los que se atrasan. Si alguien está trabado, lo espera. */
export function avanzarCamara(w: Mundo): void {
  const c = w.reglas.camara;
  if (typeof c !== 'object' || w.tick <= CAMARA_ESPERA) return;
  w.prisa = apurados(w) ? Math.min(1, w.prisa + 1 / PRISA.sube) : Math.max(0, w.prisa - 1 / PRISA.baja);
  const vel = c.avance + Math.max(0, PRISA.tope - c.avance) * w.prisa;
  const meta = Math.min(w.encuadre + vel * T / 60, Math.max(0, w.ancho - ANCHO_VISTA), Math.max(w.encuadre, tope(w)));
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
