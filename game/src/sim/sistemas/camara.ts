// Lo que la cámara le hace al juego: la que avanza sola (regla `camara: { avance }`) y el borde que mantiene junto al grupo, que es lo normal.
// Lo demás lo resuelve el dibujo.
import { ANCHO_VISTA, CAMARA_ESPERA, JUNTOS, PRISA, T } from '../constantes';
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

/** Los que estiran al grupo. Ni en el portal, ni esperando reaparecer, ni guardado por otro; los del vehículo cuentan donde va. */
const estira = (j: Jugador): boolean => !j.dentro && !j.muerto && !j.en;

/** ¿Puede `j` moverse un píxel hacia `s` sin que el grupo se estire más de lo que entra en la pantalla? Acercarse se puede siempre.
 * Sale solo de dónde está cada uno, no de lo que muestra cada pantalla. */
export function cabe(w: Mundo, j: Jugador, s: number): boolean {
  // El salto con envión de una cinta va más lejos: también termina.
  if (!w.junto || w.tiron.cede || !estira(j) || (j.inercia && !j.piso)) return true;
  let x1 = Infinity, x2 = -Infinity;
  for (const q of w.jugadores) if (q !== j && estira(q)) { x1 = Math.min(x1, q.x); x2 = Math.max(x2, q.x + q.w); }
  const largo = JUNTOS.largo + (j.piso ? 0 : JUNTOS.salto);
  // Solo estira quien queda en la punta: los del medio se mueven libres, aunque una cinta ya los haya separado de más.
  return s > 0 ? j.x + j.w < x2 || j.x + 1 + j.w - x1 <= largo : j.x > x1 || x2 - j.x + 1 <= largo;
}
/** ¿Llega caminando o saltando hasta `x`, a la derecha, con los demás donde están ahora? Es para los bots: que no los frene en medio de un salto.
 * No cuenta que el borde haya aflojado: puede volver a frenar a mitad de camino. */
export const alcanza = (w: Mundo, j: Jugador, x: number): boolean =>
  !w.junto || w.jugadores.every((q) => q === j || !estira(q) || x + j.w - q.x <= JUNTOS.largo + JUNTOS.salto);
/** Lo mismo que `cabe`, para quien camina: si no lo deja, se anota de qué lado. */
export function juntos(w: Mundo, j: Jugador, s: number): boolean {
  const deja = cabe(w, j, s);
  if (!deja) w.borde |= s > 0 ? 2 : 1;
  return deja;
}

/** Afloja el borde si alguien tira un buen rato y la otra punta no se acerca: está ausente, o encerrada y la salida la abren los de adelante. */
export function aflojar(w: Mundo): void {
  const lado = w.borde, c = w.tiron;
  w.borde = 0;
  if (!w.junto) return;
  const js = w.jugadores.filter(estira), x1 = Math.min(...js.map((j) => j.x)), x2 = Math.max(...js.map((j) => j.x + j.w));
  if (c.cede) { if (!(x2 - x1 > JUNTOS.largo - 3 * T)) Object.assign(c, { t: 0, cede: false }); return; }
  if (!lado) { c.t = Math.max(0, c.t - 0.25); return; }
  const lejos = lado & 2 ? x1 : -x2;
  // Que ande yendo y viniendo no alcanza: tiene que llegar más cerca que antes.
  if (!c.t || lejos >= c.ancla + T) { c.t = 0; c.ancla = lejos; }
  c.cede = ++c.t >= JUNTOS.cede;
}
