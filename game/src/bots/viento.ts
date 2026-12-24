// "Alas y viento": uno planea mientras otro le prende los vientos, y del otro lado se los prende a los demás, que cruzan de a uno.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, pasar } from './andar';
import { pies, pisa, Propio } from './comun';
import { DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';

type Tramo = NonNullable<Propio['antes']>;
/** Los botones, por su columna: los dos de este lado y los dos del otro. */
const SUBE = 9 * T + 2, EMPUJA = 11 * T + 2, OTRO_SUBE = 42 * T + 2, OTRO_FLOTA = 44 * T + 2;
export const conLasAlas = (m: Mundo) => m.jugadores.find((q) => m.poder(q) === 'planear');
export const cruzoElPozo = (q: Jugador) => q.x > 38 * T - 11 && pies(q) <= 11 * T;
const sopla = (m: Mundo, canal: string) => m.vientos.some((v) => v.canal === canal && v.activo);
/** Flotando en la primera corriente, hasta arriba de todo. */
const arriba = (q: Jugador) => pies(q) < 4.2 * T;
const flota = (j: Jugador) => (j.x < 17 * T ? DER : hacia(j, 18 * T));
/** Con las alas: espera el viento en la orilla y planea hasta que lo empujen. */
export const planeando = (m: Mundo, j: Jugador): number =>
  (!j.piso ? SALTAR | (sopla(m, 'b') ? DER : flota(j)) : sopla(m, 'a') && j.x > 12.5 * T ? pasar(m, j, 40 * T) : pasar(m, j, 13.5 * T));
/** De este lado: primero el viento que sube y, cuando el de las alas llega arriba, el que empuja. */
export const prender = (m: Mundo, j: Jugador): number => {
  const a = conLasAlas(m), x = a && a.x > 17 * T && (arriba(a) || a.x > 20 * T || j.x > 9.5 * T) ? EMPUJA : SUBE;
  return Math.abs(j.x - x) > 3 * T ? pasar(m, j, x) : hacia(j, x);
};
/** Con el de las alas ya del otro lado: él y el segundo prenden los vientos, y los demás cruzan. */
export const cruzarDeAUno = (m: Mundo, j: Jugador): number => {
  const a = conLasAlas(m), vivos = m.jugadores.filter(vivo), llegaron = vivos.filter(cruzoElPozo), otro = llegaron.filter((q) => q !== a).sort((p, q) => Math.abs(p.x - OTRO_FLOTA) - Math.abs(q.x - OTRO_FLOTA))[0];
  const faltan = vivos.filter((q) => !cruzoElPozo(q)).sort((p, q) => q.x - p.x || p.id - q.id), va = faltan[0];
  if (j === a) return pasar(m, j, !otro && va && va.x > 17 * T && (arriba(va) || va.x > 19.5 * T || j.x > 42.5 * T) ? OTRO_FLOTA : OTRO_SUBE);
  if (j === otro) return a && a.x > 43 * T && a.x > j.x && a.x - j.x < 20 ? 0 : pasar(m, j, OTRO_FLOTA);
  if (cruzoElPozo(j)) return pasar(m, j, 46 * T + llegaron.indexOf(j) * 13);
  // Parado encima del que sale: se baja, que si no lo deja sin saltar.
  if (j !== va && j.piso && Math.abs(pies(j) - va.y) < 2 && Math.abs(j.x - va.x) < 14) return IZQ;
  // Con dos del otro lado, el que sigue sale apenas el de adelante deja la corriente.
  if (j !== va && !(otro && va.x > 21 * T && faltan.filter((q) => q.x <= 21 * T)[0] === j)) return 0;
  if (j.piso) return sopla(m, 'a') ? pasar(m, j, 16 * T) : 0;
  return (j.x > 17 * T && !sopla(m, 'a')) || j.x > 20 * T || (otro && j.x > 17 * T) ? DER : flota(j);
};

export const alasYViento: Tramo = (m, j, e: Equipo) => {
  const gente = e.gente(m), suyos = e.suyos(m), a = conLasAlas(m), p = m.poderes[0];
  if (m.jugadores.every((q) => !vivo(q) || cruzoElPozo(q)) || !gente.length) return null;
  if (a && cruzoElPozo(a)) return j.piso && e.sobre(m, j) && !cruzoElPozo(j) ? e.despejar(m, j) : cruzarDeAUno(m, j);
  const cerca = (x: number) => suyos.filter((q) => q !== a).sort((s, t) => Math.abs(s.x - x) - Math.abs(t.x - x));
  const prende = gente.some((q) => q !== a && q.x > 8 * T && q.x < 13 * T && (e.quieto(q) > 10 || m.botones.some((b) => pisa(q, b))));
  if (a === j) return !j.piso || prende ? planeando(m, j) : 0;
  // La persona tiene las alas y va para el pozo: uno le prende el viento.
  if (a && !e.esBot(a) && (a.x > 11.5 * T || e.tareas.has('viento')) && e.toma('viento', j, cerca(SUBE))) return prender(m, j);
  // La persona se quedó en el botón: uno toma las alas.
  if (!a && !p.de && prende && e.toma('alas', j, cerca(p.x))) return pasar(m, j, p.x - 1);
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  // Con las alas ya tomadas, en fila antes del botón; si no, antes de las alas.
  const k = suyos.filter((q) => q !== a && q.x < 16 * T).sort((s, t) => t.x - s.x || s.id - t.id).indexOf(j), x = (p.de ? 7.6 : 4) * T - 13 * k;
  return Math.abs(x - j.x) < 4 || (!p.de && x < j.x) ? 0 : pasar(m, j, x);
};
