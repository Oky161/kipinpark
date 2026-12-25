// Mover un píxel llevando lo que va encima y empujando lo que corresponde.
import { entra, solapeX, toca } from '../geometria';
import { libre, moviles, paredEn } from './choques';
import type { Mundo } from '../mundo';
import type { Caja, Jugador, Movil } from '../tipos';

/** Móviles apoyados en `m`; si alguien pisa dos cosas, cuenta la que más lo sostiene. */
export function encima(w: Mundo, m: Movil, lado = 's' in m ? m.s : 1): Movil[] {
  // Volando, nadie se apoya en nadie.
  if (w.reglas.naves) return [];
  // Un derecho y uno al revés no se sostienen.
  if ('s' in m && m.s !== lado) return [];
  const todos = moviles(w), cara = (c: Caja) => (lado > 0 ? c.y : c.y + c.h);
  return todos.filter((r) => {
    if (r === m || r.tipo === 'ascensor' || r.tipo === 'plataforma' || r.s !== lado) return false;
    if ((lado > 0 ? r.y + r.h : r.y) !== cara(m) || solapeX(r, m) <= 0) return false;
    return !todos.some((o) => o !== m && o !== r && cara(o) === cara(m) && solapeX(r, o) > solapeX(r, m));
  });
}

/** `lado`: 1 los que están parados encima, -1 los que cuelgan dados vuelta. */
export function pila(w: Mundo, m: Movil, lado = 's' in m ? m.s : 1): Movil[] {
  const s: Movil[] = [m];
  for (let i = 0; i < s.length; i++) for (const r of encima(w, s[i], lado)) if (!s.includes(r)) s.push(r);
  return s;
}

export function moverX(w: Mundo, m: Movil, s: number): boolean {
  // Solo los que caen hacia abajo siguen la forma de las rampas.
  const pisa = w.rampas.length > 0 && 's' in m && m.s > 0, apoyado = pisa && m.vy >= 0 && !libre(w, m, 0, 1);
  if (!libre(w, m, s, 0) && !(pisa && trepar(w, m, s))) return false;
  // Al bajar, su hueco no puede quedar sobre quien viene atrás.
  if (apoyado && aplasta(w, m, s)) return false;
  const carga = ('s' in m ? encima(w, m) : [...encima(w, m, 1), ...encima(w, m, -1)]).sort((a, b) => (b.x - a.x) * s);
  m.x += s;
  for (const r of carga) moverX(w, r, s);
  // Cuesta abajo se sigue pegado al suelo.
  if (apoyado && libre(w, m, 0, 1) && w.rampas.some((r) => entra({ x: m.x, y: m.y + 2, w: m.w, h: m.h }, r))) moverY(w, m, 1);
  return true;
}

/** ¿Bajar por la rampa hacia `s` dejaría a alguien metido en el hueco de abajo? Si le queda justo debajo no: ahí se para encima. */
function aplasta(w: Mundo, m: Movil, s: number): boolean {
  const c = { x: m.x + s, y: m.y + 1, w: m.w, h: m.h };
  return !paredEn(w, c) && w.rampas.some((r) => entra({ ...c, y: m.y + 2 }, r))
    && !moviles(w).some((o) => o !== m && toca(c, o)) && !libre(w, m, s, 1, pila(w, m));
}

/** Sube un píxel si lo que le impide avanzar es solo la rampa. */
function trepar(w: Mundo, m: Movil, s: number): boolean {
  return w.rampas.some((r) => entra({ x: m.x + s, y: m.y, w: m.w, h: m.h }, r)) && libre(w, m, s, -1, pila(w, m)) && moverY(w, m, -1);
}

/** Mueve un píxel empujando a los que tenga apoyados de ese lado; los del otro lado lo siguen si pueden. */
export function moverY(w: Mundo, m: Movil, d: number): boolean {
  const p = pila(w, m, -d), siguen = pila(w, m, d).slice(1);
  if (!p.every((q) => libre(w, q, 0, d, p))) return false;
  for (const q of p) q.y += d;
  for (const q of siguen) if (libre(w, q, 0, d)) q.y += d;
  return true;
}
/** ¿Tiene los pies apenas por debajo de la cara de arriba de la caja? Es quien va sobre un compañero: mide 2 píxeles menos que una caja. */
export function asoma(j: Jugador, b: Caja): number {
  const falta = j.s > 0 ? j.y + j.h - b.y : b.y + b.h - j.y;
  return falta > 0 && falta <= 2 ? falta : 0;
}

/** Camina de la cabeza de un compañero a la caja que tiene al lado, sin saltar. Devuelve si subió. */
export function pasarACaja(w: Mundo, j: Jugador, s: number): boolean {
  if (!j.piso) return false;
  const c = { x: j.x + s, y: j.y, w: j.w, h: j.h }, b = w.bloques.find((q) => toca(c, q) && asoma(j, q)), sube = b ? asoma(j, b) : 0;
  if (!sube || !libre(w, j, s, -sube * j.s, pila(w, j))) return false;
  for (let i = 0; i < sube; i++) if (!moverY(w, j, -j.s)) return false;
  return moverX(w, j, s);
}
export const subir = (w: Mundo, m: Movil): boolean => moverY(w, m, -1);
