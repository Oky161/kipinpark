// Una pelota para todos: patearla con puntería contra los ladrillos y llevarla a la diana. Los planes de las pruebas tienen su propia versión.
import { PELOTA, ROMPE } from '../sim/constantes';
import type { Jugador, Mundo } from '../sim/mundo';
import type { Pelota } from '../sim/tipos';
import { conducir, ir, pasar, pulso } from './andar';
import { pies, previa, Propio } from './comun';
import { DER, IZQ, SALTAR, T } from './equipo';
import { turno } from './salas';

type Tramo = NonNullable<Propio['antes']>;
/** ¿Una pelota pateada desde ahí hacia `s` le pega con envión a un ladrillo? */
const pega = (m: Mundo, x: number, y: number, s: 1 | -1): boolean => {
  const hay = (c: { x: number; y: number; w: number; h: number }) => c.x < x + 10 && x < c.x + c.w && c.y < y + 10 && y < c.y + c.h, vx = s * PELOTA.lejos;
  for (let vy = -PELOTA.sube + PELOTA.cae, t = 0; t < 90; vy += PELOTA.cae, t++) for (const [dx, dy] of [[vx, 0], [0, vy]]) {
    x += dx; y += dy;
    if (m.ladrillos.some(hay)) return Math.abs(dx || dy) >= ROMPE;
    if (m.compuertas.some((c) => !c.abierta && hay(c)) || [[x, y], [x + 9, y], [x, y + 9], [x + 9, y + 9]].some(([a, b]) => m.nivel.mapa[Math.floor(b / T)]?.[Math.floor(a / T)] === '#')) return false;
  }
  return false;
};
const cruzan = new WeakSet<Jugador>(), suben = new WeakSet<Jugador>();
/** La lleva hacia `s` o, con `fuerte`, la patea. Del lado equivocado, primero la salta entera, sin rozarla. */
const mover = (m: Mundo, j: Jugador, q: Pelota, s: 1 | -1, fuerte = false): number => {
  const d = (q.x + 5 - j.x - j.w / 2) * s, va = s > 0 ? DER : IZQ, vuelve = s > 0 ? IZQ : DER;
  // Quedó un escalón más arriba: primero sube, pasándola por arriba.
  if (j.piso) suben.delete(j);
  if (suben.has(j) || (j.piso && pies(j) > q.y + q.h + 6 && Math.abs(d) < 5 * T)) {
    if (j.piso && Math.abs(d) < 5 * T) suben.add(j);
    return (q.x > j.x || suben.has(j) && s < 0 ? DER : IZQ) | (j.piso ? (suben.has(j) ? pulso(m, SALTAR) : 0) : j.vy < 0 ? SALTAR : 0);
  }
  if (j.piso) cruzan.delete(j);
  if (cruzan.has(j)) return vuelve | (j.vy < 0 ? SALTAR : 0);
  if (!j.piso) return va;
  if (d > 40) return ir(m, j, s);
  if (d > 0) return va | (fuerte && d < 14 ? pulso(m, SALTAR) : 0);
  if (d < -20) return pasar(m, j, q.x + 5 - j.w / 2 + 18 * s);
  if (d > -16) return va;
  cruzan.add(j);
  return vuelve | SALTAR;
};
/** La patea hacia `s` desde el lugar más cercano, entre `a` y `b`, donde le pega a algún ladrillo que quede. */
export const aLadrillos = (m: Mundo, j: Jugador, s: 1 | -1, a: number, b: number): number => {
  const [q] = m.pelotas;
  if (!q) return 0;
  // Mientras vuela o vuelve sola la espera, sin quedarse justo abajo.
  if (q.espera || Math.abs(q.vy) > 1 || Math.abs(q.vx) > 1.1 || m.ladrillos.some((l) => q.y < l.y && q.x + q.w > l.x && q.x < l.x + l.w)) {
    const d = j.x + j.w / 2 - q.x - q.w / 2;
    return q.y < j.y && Math.abs(d) < 16 ? (d * s < 0 || j.x * s > (s > 0 ? b : -a) ? -s : s) > 0 ? DER : IZQ : j.x < a ? DER : j.x > b ? IZQ : 0;
  }
  const sirve = (x: number) => x >= a && x <= b && pega(m, x, q.y, s), fin = q.x + q.vx * 40;
  if (sirve(fin)) return Math.abs(q.vx) > 0.15 ? 0 : mover(m, j, q, s, true);
  for (let d = 2; d < 30 * T; d += 2) for (const k of [1, -1] as const) if (sirve(fin + k * d)) return mover(m, j, q, k);
  return 0;
};

/** El de arriba: tira la pelota por el agujero y, cuando vuelve del vacío, la lleva a la diana. `fila`: el piso de arriba. */
export const deArriba = (m: Mundo, j: Jugador, fila: number, agujero: number): number => {
  const [q] = m.pelotas, abierta = m.compuertas[0].abierta;
  if (!q || q.espera || q.y > fila * T) return 0;
  // Al borde del agujero la empuja despacio, para no caerse atrás.
  if (!abierta && q.x > (agujero - 2.4) * T && j.x < q.x) return j.x < agujero * T - 6 ? DER : 0;
  return conducir(m, j, q, abierta ? -1 : 1);
};
/** El de abajo: rompe los ladrillos con la pelota y la tira al vacío de la punta. */
export const deAbajo = (m: Mundo, j: Jugador, fila: number, agujero: number): number => {
  const [q] = m.pelotas;
  if (!q || q.y < fila * T) return pasar(m, j, (agujero - 2) * T);
  return m.ladrillos.length ? aLadrillos(m, j, -1, 9 * T, (agujero - 1) * T) : q.x < 7 * T && q.vx < -0.2 ? 0 : q.x < 6.5 * T && j.x > q.x ? (j.x > 5.4 * T ? IZQ : 0) : conducir(m, j, q, -1);
};
/** Uno se queda arriba con la pelota y otro la recibe abajo: los bots toman el lugar que ninguna persona ocupa. En casillas: el piso de arriba, el agujero y la puerta donde esperan los demás. */
export const pelotaQueVuelve = (fila: number, agujero: number, espera: number): Tramo => (m, j, e) => {
  if (m.dianas[0].activo) return null;
  const [q] = m.pelotas, abajo = (p: Jugador) => pies(p) > (fila + 1) * T, gente = e.gente(m), suyos = e.suyos(m);
  if (gente.some(abajo)) e.tareas.set('persona abajo', 0);
  if (q && (q.toques || q.y > fila * T)) e.tareas.set('empezo', 0);
  const quedan = suyos.filter((p) => !abajo(p));
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  if (!abajo(j)) {
    // Si todas las personas bajaron, uno se queda con la pelota.
    if (gente.every(abajo)) return e.toma('arriba', j, quedan.sort((a, b) => a.x - b.x || a.id - b.id)) ? deArriba(m, j, fila, agujero) : DER;
    // Hasta que se sepa quién lleva la pelota, uno se queda arriba.
    if (!q?.toques && e.tareas.has('persona abajo') && e.toma('arriba', j, quedan.sort((a, b) => a.x - b.x || a.id - b.id))) return e.pasar(m, j, 10 * T);
    // La persona lleva la pelota: le dejan el camino y la esperan abajo.
    return e.tareas.has('empezo') || e.tareas.has('persona abajo') ? pasar(m, j, (agujero + 0.6) * T) : e.seguir(m, j, 0, (agujero - 2) * T, previa(m));
  }
  if (!gente.some(abajo) && e.toma('abajo', j, suyos.filter(abajo).sort((a, b) => a.x - b.x || a.id - b.id))) return deAbajo(m, j, fila, agujero);
  // Los demás esperan contra la puerta del fondo y, si la pelota queda en el escalón, el que la tiene más cerca la devuelve.
  const borde = (agujero + 2) * T, otros = suyos.filter((p) => abajo(p) && p.id !== e.tareas.get('abajo')), quieta = !!q && !q.espera && q.y > fila * T && q.x > borde && Math.abs(q.vx) < 1 && Math.abs(q.vy) < 1;
  // Le cae encima: se corre, que si no la tiene rebotando en la cabeza.
  if (q && !q.espera && q.y + q.h <= j.y + 2 && q.y > fila * T && Math.abs(q.x + 5 - j.x - j.w / 2) < 14) return IZQ;
  // Apretada contra la puerta, salta sola para el otro lado.
  const pegada = !!q && m.compuertas.some((c) => !c.abierta && q.y < c.y + c.h && q.x < c.x && c.x - q.x - q.w < 11);
  if (quieta) { if (e.toma('devuelve', j, [...otros].sort((a, b) => +(a.x < q.x) - +(b.x < q.x) || Math.abs(a.x - q.x) - Math.abs(b.x - q.x) || a.id - b.id))) return pegada && q.x > j.x ? DER : mover(m, j, q, -1); } else e.tareas.delete('devuelve');
  // Con la pelota apretada contra la fila, los demás se corren para que la puedan devolver.
  const x = espera * T - 3 - (quieta ? 3 * T : 0) - (gente.filter((p) => abajo(p) && p.x > (espera - 3) * T).length + turno(j, otros, 1e6)) * 14;
  return Math.abs(j.x - x) < 5 ? 0 : pasar(m, j, x);
};
