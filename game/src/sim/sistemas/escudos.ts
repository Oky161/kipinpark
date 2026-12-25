// Los escudos que cada uno trae puestos (regla `escudos`): uno cubre lo que viene de frente y otro, sobre la cabeza, lo que baja del techo. Cortan los rayos.
import { filo, toca } from '../geometria';
import { enJuego } from './choques';
import type { Mundo } from '../mundo';
import type { Caja, Escudo, Jugador, Rayo } from '../tipos';

/** Reparte desde el último de la fila, que es el que sale adelante: primero los de frente y después los de arriba. */
export function ponerEscudos(w: Mundo): void {
  const { frente = 0, arriba = 0 } = w.reglas.escudos ?? {};
  [...w.jugadores].reverse().slice(0, frente + arriba).forEach((j, i) => {
    const e: Escudo = { x: 0, y: 0, w: 0, h: 0, de: j.id, x0: 0, y0: 0, vy: 0, dejo: 0, suelto: false, propio: true, arriba: i >= frente };
    w.escudos.push(Object.assign(e, puesto(j, e)));
  });
}

/** Dónde va, según cómo está quien lo lleva. */
export const puesto = (j: Jugador, e: Escudo): Caja => (e.arriba
  ? { x: j.x - 2, y: j.s > 0 ? j.y - 4 : j.y + j.h, w: j.w + 4, h: 4 }
  : { x: j.dir > 0 ? j.x + j.w : j.x - 4, y: j.s > 0 ? j.y - 2 : j.y, w: 4, h: j.h + 2 });

/** Cuánto mide lo que sigue prendido de un rayo, desde donde sale; entero si nadie lo tapa. Los parados bajan del techo; los acostados salen del lado que dice `desde`. */
export function alcanceDe(w: Mundo, r: Rayo): number {
  const f = filo(r), parado = r.h >= r.w;
  let largo = parado ? r.h : r.w;
  if (!w.reglas.escudos) return largo;
  for (const e of w.escudos) {
    const j = w.jugadores.find((q) => q.id === e.de);
    if (!j || !enJuego(j) || !!e.arriba !== parado) continue;
    // Se mira dónde está ahora y no dónde estaba el escudo: al caer sobre un rayo, si no, llegaría primero el cuerpo.
    const c = puesto(j, e);
    // Pegado a la pared de donde sale el rayo, el escudo queda del otro lado de la punta: alcanza con que la roce.
    if (toca(parado ? c : { ...c, x: c.x - 1, w: c.w + 2 }, f)) largo = Math.min(largo, Math.max(0, parado ? c.y - r.y : r.desde === 'izq' ? c.x - r.x : r.x + r.w - c.x - c.w));
  }
  return largo;
}

/** Lo que quema de un rayo, sin lo que tapó un escudo. */
export function quema(w: Mundo, r: Rayo): Caja {
  const f = filo(r);
  if (!w.reglas.escudos) return f;
  const largo = alcanceDe(w, r);
  return r.h >= r.w ? { ...f, h: largo } : { ...f, x: r.desde === 'izq' ? f.x : f.x + f.w - largo, w: largo };
}
