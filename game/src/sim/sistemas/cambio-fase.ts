// De una fase del jefe a la otra: cada uno sigue donde estaba y el jefe vuelve a su lugar.
import { ALTO, ANCHO, JEFE, T } from '../constantes';
import { cx, solapeX, toca } from '../geometria';
import { ocupado, paredEn } from './choques';
import { alCielo } from './reaparecer';
import type { Mundo } from '../mundo';
import type { Caja, Jefe, Jugador } from '../tipos';

/** Cómo venía todo al terminar la fase anterior. */
export interface Antes { jugadores: Jugador[]; jefe: Jefe; volteado: boolean }

export function empezarFase(w: Mundo, antes: Antes): void {
  const j = w.jefe!, { x, y } = antes.jefe;
  Object.assign(j, { pausa: JEFE.descanso / 2, vidas: antes.jefe.vidas });
  // Ya está en su lugar: el salto es solo dibujo.
  if (x !== j.x || y !== j.y) j.vuelve = { x0: x, y0: y, x1: j.x, y1: j.y, t: 0 };
  w.volteado = antes.volteado;
  const faltan = [...w.jugadores];
  w.jugadores.forEach((q, i) => {
    const p = antes.jugadores[i], lugar = p.muerto || p.dentro ? null : sitio(w, p, faltan);
    faltan.splice(faltan.indexOf(q), 1);
    Object.assign(q, { previo: p.previo, piso: false });
    if (lugar) Object.assign(q, lugar, { dir: p.dir, s: p.s, vuelta: p.vuelta }); else {
      q.vuelta = w.volteado; alCielo(w, q);
      // Justo ahí quedó otro: entra en cuanto se corra.
      if (ocupado(w, q, [q, ...faltan])) q.muerto = 1;
    }
  });
}

/** Donde estaba o lo más cerca que se pueda; nada si en toda la zona cambió el piso. `faltan`: los que todavía no tienen lugar. */
function sitio(w: Mundo, p: Jugador, faltan: Jugador[]): Caja | null {
  const y = p.s > 0 ? p.y + p.h - ALTO : p.y, x = Math.round(cx(p) - ANCHO / 2);
  for (let d = 0; d <= 8 * T; d += 4) for (const s of d ? [-1, 1] : [1]) {
    const c = { x: x + s * d, y, w: ANCHO, h: ALTO };
    if (!ocupado(w, c, faltan) && !cruza(w, c, p.s, faltan) && lejosDelJefe(w.jefe!, c) && caeBien(w, c, p.s)) return c;
  }
  return null;
}

/** Uno que cae y otro que sube en la misma columna se trabarían pie con pie. */
const cruza = (w: Mundo, c: Caja, s: number, faltan: Jugador[]): boolean => w.jugadores.some((q) => !faltan.includes(q) && q.s !== s && solapeX(q, c) > 0);
/** Con lugar para apartarse antes de que se mueva. */
const lejosDelJefe = ({ datos, ...j }: Jefe, c: Caja): boolean => solapeX(j, c) <= -T * (datos.puas ? 3 : datos.filos ? 1.5 : 0.25);

/** ¿Cayendo derecho llega a un piso, sin espinas en el medio? */
function caeBien(w: Mundo, c: Caja, s: number): boolean {
  for (const q = { ...c }; q.y < w.alto && q.y + q.h > 0; q.y += s) {
    if (w.espinas.some((e) => toca(e, q))) return false;
    if (paredEn(w, { ...q, y: q.y + s }) || (s > 0 && w.pasables.some((p) => q.y + q.h === p.y && solapeX(p, q) > 0))) return true;
  }
  return false;
}
