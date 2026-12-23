// La cuerda que une a cada jugador con el siguiente (regla `cuerda`).
import { T } from '../constantes';
import { cx, cy } from '../geometria';
import { DER, IZQ } from '../teclas';
import { enCuadro } from './camara';
import { moverX, subir } from './movimiento';
import type { Mundo } from '../mundo';
import type { Jugador } from '../tipos';

/** Compañeros atados a `j`. */
function atados(w: Mundo, j: Jugador): Jugador[] {
  if (!w.reglas.cuerda) return [];
  const i = w.jugadores.indexOf(j);
  return [w.jugadores[i - 1], w.jugadores[i + 1]].filter((v) => v && !v.dentro && !v.muerto && !v.en);
}

/** ¿Moverse así estira la cuerda más de lo que da? */
function tensa(w: Mundo, j: Jugador, v: Jugador, dx: number, dy: number): boolean {
  const x = cx(j) - cx(v), y = cy(j) - cy(v), largo = w.reglas.cuerda! * T;
  const d = (x + dx) ** 2 + (y + dy) ** 2;
  return d > largo * largo && d > x * x + y * y;
}

/** ¿Está en el suelo, o cuelga de alguien que lo está? */
function firme(w: Mundo, v: Jugador, desde?: Jugador): boolean {
  return v.piso || atados(w, v).some((q) => q !== desde && q.y <= v.y && firme(w, q, v));
}

/** Con la cuerda tirante, `j` arrastra a su compañero: fácil en el aire, apenas si está parado, y nada si hace fuerza en contra. */
export function cuerdaDeja(w: Mundo, j: Jugador, dx: number, dy: number, vistos: Jugador[] = [j]): boolean {
  if (w.reglas.vuelo) return true;
  return atados(w, j).every((v) => {
    if (!tensa(w, j, v, dx, dy)) return true;
    if (vistos.includes(v)) return false;
    if (v.piso && (dy || w.teclas(v) & (dx > 0 ? IZQ : DER))) return false;
    if (vistos.length === 1 && w.tick % (v.piso ? 3 : v.cuelga ? 2 : 1)) return false;
    for (let i = 0; i < 3 && tensa(w, j, v, dx, dy); i++) if (!acercar(w, v, j, [...vistos, v])) break;
    return !tensa(w, j, v, dx, dy);
  });
}

/** Mueve a `v` un píxel hacia `j`: al que cuelga primero lo sube y después lo pasa por el borde. */
function acercar(w: Mundo, v: Jugador, j: Jugador, vistos: Jugador[]): boolean {
  const s = Math.sign(cx(j) - cx(v));
  const alto = () => j.y < v.y && !v.piso && cuerdaDeja(w, v, 0, -1, vistos) && subir(w, v);
  const lado = () => !!s && cuerdaDeja(w, v, s, 0, vistos) && moverX(w, v, s);
  return v.cuelga ? alto() || lado() : lado() || alto();
}

/** Al subir o caer con la cuerda tirante, se hamaca hacia quien lo sostiene. Devuelve si puede seguir. */
export function hamaca(w: Mundo, j: Jugador, dy: number): boolean {
  return atados(w, j).every((v) => {
    if (!firme(w, v, j)) return true;
    const s = Math.sign(cx(v) - cx(j));
    for (let i = 0; i < 3 && s && tensa(w, j, v, 0, dy); i++) if (!moverX(w, j, s)) break;
    return !tensa(w, j, v, 0, dy);
  });
}

/** Volando nadie tiene de dónde sostenerse: la cuerda es elástica y tira por igual de los dos. */
export function tironear(w: Mundo): void {
  if (!w.reglas.cuerda || !w.reglas.vuelo) return;
  const js = w.jugadores;
  for (let i = 1; i < js.length; i++) {
    const a = js[i - 1], b = js[i];
    if (!atados(w, a).includes(b) || a.dentro || a.muerto || a.en) continue;
    const dx = cx(b) - cx(a), dy = cy(b) - cy(a), d = Math.hypot(dx, dy), pasa = d - w.reglas.cuerda * T;
    if (pasa <= 0) continue;
    const fuerza = Math.min(0.31, pasa * 0.053) * dy / d, pasos = Math.round(Math.min(3, pasa / 5) * Math.abs(dx) / d), s = Math.sign(dx);
    a.vy += fuerza; b.vy -= fuerza;
    for (let k = 0; k < pasos; k++) {
      if (enCuadro(w, a, s)) moverX(w, a, s);
      if (enCuadro(w, b, -s)) moverX(w, b, -s);
    }
  }
}
