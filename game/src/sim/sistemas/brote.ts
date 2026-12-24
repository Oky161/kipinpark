// El brote de la regla `mano`: sale de la cabeza, se estira y se vuelve con el primer compañero que toca. Puede errar.
import { BROTE, T } from '../constantes';
import { cx, cy } from '../geometria';
import { enJuego, paredEn } from './choques';
import { castiga } from './reglas';
import type { Mundo } from '../mundo';
import type { Brote, Jugador } from '../tipos';

export const broteDe = (w: Mundo, j: Jugador): Brote | undefined => w.brotes.find((b) => b.de === j.id);
/** ¿Todavía lo están trayendo? */
export const viene = (w: Mundo, j: Jugador): boolean => w.brotes.some((b) => b.trae === j.id);

/** El primero de adelante, hasta `largo` píxeles. */
function delante(w: Mundo, j: Jugador, dir: number, largo: number): Jugador | undefined {
  const lejos = (q: Jugador) => (cx(q) - cx(j)) * dir;
  return w.presentes().filter((q) => q !== j && lejos(q) > 0 && lejos(q) <= largo && Math.abs(cy(q) - cy(j)) < 12).sort((a, b) => lejos(a) - lejos(b))[0];
}
const tapado = (w: Mundo, j: Jugador, dir: number, largo: number): boolean =>
  paredEn(w, { x: Math.round(dir > 0 ? cx(j) : cx(j) - largo), y: j.y + 4, w: Math.round(largo), h: Math.min(6, j.h - 4) });
const lleva = (w: Mundo, q: Jugador): boolean => w.jugadores.some((v) => v.en === q.id);

/** ¿Hay a quién agarrar desde donde está? */
export function alAlcance(w: Mundo, j: Jugador): boolean {
  const q = delante(w, j, j.dir, w.reglas.mano! * T);
  return !!q && !lleva(w, q) && !tapado(w, j, j.dir, Math.abs(cx(q) - cx(j)));
}

export function brotar(w: Mundo, j: Jugador): void {
  w.brotes.push({ de: j.id, dir: j.dir, largo: 0, trae: 0, vuelve: false, rojo: castiga(w) });
}

/** Un paso de cada brote: crece hasta tocar a alguien, una pared o el final, y vuelve. */
export function moverBrotes(w: Mundo): void {
  for (const b of w.brotes) {
    const j = w.jugadores.find((q) => q.id === b.de)!;
    // Si a quien lo lanzó le pasa algo, se corta.
    if (!enJuego(j)) { b.largo = 0; b.vuelve = true; continue; }
    if (b.vuelve) { b.largo -= BROTE.vuelve; continue; }
    const largo = Math.min(b.largo + BROTE.sale, w.reglas.mano! * T), q = delante(w, j, b.dir, largo), llega = q ? Math.abs(cx(q) - cx(j)) : largo;
    if (tapado(w, j, b.dir, llega)) { b.vuelve = true; continue; }
    b.largo = llega;
    b.vuelve = !!q || largo === w.reglas.mano! * T;
    // Quien ya lleva a otro pesa demasiado.
    if (!q || lleva(w, q)) continue;
    Object.assign(q, { en: j.id, tiro: 0, envion: 0, inercia: 0, planea: false });
    b.trae = q.id;
    // Cuenta como moverse solo si se lanzó en rojo: a quien ya lo había lanzado no se lo castiga.
    if (b.rojo) w.accionaron.push(j);
  }
  w.brotes = w.brotes.filter((b) => !b.vuelve || b.largo > 0);
}
