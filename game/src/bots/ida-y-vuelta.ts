// "Ida y vuelta": suben todos al botón, dan la vuelta y vuelven la mitad por arriba y la mitad por abajo, abriéndose el paso unos a otros.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, pulso } from './andar';
import { pies, pisa, Propio } from './comun';
import { Equipo, IZQ, SALTAR, T, vivo } from './equipo';
import { enX, turno, va } from './salas';

/** Subir en el lugar por pisos finos, uno arriba del otro, entre dos paredes: `de` y `a`, en casillas. */
export const porPisos = (m: Mundo, j: Jugador, e: Equipo, de: number, a: number): number => {
  const lugares = Math.floor(((a - de) * T - 4) / 14), x = de * T + 2 + ((j.id % lugares) * 14);
  if (j.x + j.w > a * T || j.x < de * T) return e.pasar(m, j, x);
  return hacia(j, x) | (j.piso ? pulso(m, SALTAR) : 0);
};

export const idaYVuelta: NonNullable<Propio['antes']> = (m, j, e) => {
  const [a, b, c] = ['a', 'b', 'c'].map((k) => m.botones.find((q) => q.canal === k)!), lift = m.ascensores[0], gente = e.gente(m), vivos = m.jugadores.filter(vivo);
  const [pozo, aire] = ['b', 'c'].map((k) => m.puentes.find((q) => q.canal === k)!), techo = a.y + a.h, piso = pozo.y;
  const enAlto = (q: Jugador) => pies(q) <= techo + 2;
  if (!a.activo) {
    // Suben cuando sube la persona; con todos arriba, se juntan alrededor de ella.
    if (enAlto(j)) return gente.some((q) => q.piso && pisa(q, a)) ? null : hacia(j, 5 * T + 4 + turno(j, e.suyos(m).filter(enAlto), 1e6) * 13);
    return gente.some((q) => pies(q) < piso - T && (q.x < 5 * T || enAlto(q))) ? (j.piso && e.sobre(m, j) && j.x > 6 * T ? e.despejar(m, j) : porPisos(m, j, e, 1, 5)) : null;
  }
  const der = (q: Jugador) => q.x > pozo.x - 4 && !enAlto(q), sube = (q: Jugador) => der(q) && enX(q, lift) && pies(q) <= lift.y + 2, repisa = b.y + b.h;
  const arriba = (q: Jugador) => pies(q) <= repisa + 2 && !enAlto(q) && q.x > aire.x - 14 * T, abajo = (q: Jugador) => pies(q) > repisa + 2 && !sube(q);
  // La persona ya se tiró para el lado de abajo: la siguen, aunque quede lejos del borde.
  if (enAlto(j) && j.x > aire.x && gente.length && !gente.some(enAlto)) return e.pasar(m, j, m.ancho - 3 * T);
  if (vivos.some(enAlto) || !vivos.some((q) => q.x > pozo.x || arriba(q))) return null;
  // Ya volvió por abajo: les sostiene el paso a los de arriba, si no lo hace una persona.
  if (abajo(j) && j.x < pozo.x) {
    if (!vivos.some((q) => arriba(q) || sube(q)) || gente.some((q) => pisa(q, c))) return j.x > c.x - T && j.x < c.x + c.w + T ? va(m, j, e, c.x - 2 * T - turno(j, e.suyos(m).filter((q) => q.x < pozo.x), 1e6) * 14) : null;
    return e.toma('sostiene', j, e.suyos(m).filter((q) => abajo(q) && q.x < pozo.x)) ? va(m, j, e, c.x + 10) : va(m, j, e, c.x - 2 * T - turno(j, e.suyos(m).filter((q) => abajo(q) && q.x < pozo.x), 1e6) * 14);
  }
  // Hasta que no se traba arriba, nadie se baja.
  if (arriba(j) && !lift.trabado) return 0;
  if (arriba(j)) {
    const cruzan = vivos.filter((q) => abajo(q) && q.x > pozo.x - 4), listos = cruzan.length && cruzan.every((q) => q.x < pozo.x + 9 * T);
    if (aire.firme && !cruzan.length || j.x < aire.x) return hacia(j, aire.x - 14 * T);
    const suyos = e.suyos(m).filter(arriba);
    if (listos && !gente.some((q) => arriba(q) && q.x > b.x - T) && e.toma('puente', j, suyos)) return hacia(j, b.x + 10);
    return hacia(j, aire.x + aire.w + 2 + turno(j, suyos.filter((q) => q.id !== e.tareas.get('puente')), 0) * 13);
  }
  // Abajo de todo, a la derecha: si la persona sube, los que hagan falta la acompañan y el resto cruza por abajo; si ella va a cruzar, suben ellos.
  const suben = gente.filter((q) => sube(q) || arriba(q)), cruzan = gente.filter((q) => abajo(q) && q.x < lift.x - T);
  if (!suben.length && !cruzan.length) return null;
  const van = lift.trabado ? 0 : lift.pide - gente.filter(sube).length, suyos = e.suyos(m).filter((q) => !arriba(q) && der(q)), k = suyos.sort((p, q) => +sube(q) - +sube(p) || q.x - p.x || p.id - q.id).indexOf(j);
  if (k >= 0 && k < van) {
    if (sube(j)) return hacia(j, lift.x + 4 + turno(j, suyos.filter(sube), 0) * 13);
    // Del piso al escalón, y del escalón al ascensor.
    const x = lift.x + lift.w + 4, alEscalon = pies(j) > piso - T + 2;
    if (!j.piso) return hacia(j, alEscalon ? x : lift.x + lift.w - 10);
    return Math.abs(j.x - x) < 5 ? pulso(m, SALTAR) | (alEscalon ? 0 : IZQ) : e.pasar(m, j, x);
  }
  return pozo.firme || j.x < pozo.x + pozo.w - 4 ? e.pasar(m, j, c.x + 10) : va(m, j, e, pozo.x + pozo.w + 6 + turno(j, suyos.slice(Math.max(0, van)), 0) * 14);
};
