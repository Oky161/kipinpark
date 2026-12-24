// "Cargar al dormido": de a pares contra el viento. El despierto guarda a un dormido y, cuando cambia el turno, al revés. Los bots recién lo hacen después de verlo.
import type { Jugador, Mundo } from '../sim/mundo';
import { ir, pasar, pulso } from './andar';
import { ACCION, acompana, BAJAR, DER, IZQ, Juega, T, vivo } from './equipo';

/** Dónde termina la calma de este lado y dónde empieza la del otro. */
const DESDE = 14 * T;
export const HASTA = 26 * T;
const largo = (m: Mundo): number => m.reglas.turnos!.segundos * 60;
/** Los pasos que le quedan al turno. */
export const queda = (m: Mundo): number => largo(m) - (m.tick + 1) % largo(m);
export const despierto = (m: Mundo, j: Jugador): boolean => {
  const de = Math.ceil(m.jugadores.length / 2);
  return Math.floor(m.jugadores.indexOf(j) / de) === Math.floor((m.tick + 1) / largo(m)) % 2;
};
/** Mira hacia `q` y aprieta Acción para guardarlo. */
const guarda = (m: Mundo, j: Jugador, q: Jugador): number => ((q.x - j.x) * j.dir > 0 ? pulso(m, ACCION) : q.x > j.x ? DER : IZQ);
const suelto = (m: Mundo, q: Jugador): boolean => !q.en && vivo(q) && !m.jugadores.some((c) => c.en === q.id);
/** De los de la lista, los que puede guardar: el primero que tiene a cada lado, empezando por el más cercano. */
const alcance = (m: Mundo, j: Jugador, de: Jugador[]): Jugador[] => {
  const lejos = (q: Jugador) => Math.abs(q.x + q.w / 2 - j.x - j.w / 2);
  const cerca = m.presentes().filter((q) => q !== j && Math.abs(q.y - j.y) < 12 && lejos(q) > 0 && lejos(q) < m.reglas.mano! * T - 4).sort((p, q) => lejos(p) - lejos(q));
  return [cerca.find((q) => q.x < j.x), cerca.find((q) => q.x > j.x)].filter((q): q is Jugador => !!q && de.includes(q)).sort((p, q) => lejos(p) - lejos(q));
};
/** Los que tiene detrás: el que va adelante deja lugar para todos. */
const detras = (m: Mundo, j: Jugador): number => m.jugadores.filter((q) => q.x < j.x || (q.x === j.x && q.id < j.id)).length;
/** Se juntan cerca del borde del viento. */
const seJunta = (m: Mundo, j: Jugador): number => pasar(m, j, DESDE - 20 - m.jugadores.filter((q) => q !== j && !q.en && q.x > j.x && q.x < DESDE).length * 13);

/** Lo que hace el que está despierto para que crucen todos. */
export const contraViento = (m: Mundo, j: Jugador): number => {
  if (j.muerto || !despierto(m, j)) return 0;
  if (j.en) return pulso(m, BAJAR);
  const carga = m.jugadores.some((q) => q.en === j.id), duermen = m.jugadores.filter((q) => suelto(m, q) && !despierto(m, q));
  const faltan = m.jugadores.filter((q) => !q.en && vivo(q) && q.x < HASTA);
  const encima = j.piso && m.jugadores.some((q) => q !== j && !q.en && j.y + j.h === q.y && Math.abs(q.x - j.x) < 12);
  if (j.x >= HASTA) {
    if (encima) return DER;
    // Si quedó alguien del otro grupo atrás, lo atrae o vuelve a buscarlo.
    const [q] = carga ? [] : alcance(m, j, duermen.filter((v) => v.x < HASTA));
    if (q) return guarda(m, j, q);
    const vuelve = !carga && faltan.length && !faltan.some((v) => despierto(m, v))
      && j === m.jugadores.filter((v) => despierto(m, v) && v.x >= HASTA && suelto(m, v)).sort((p, v) => p.x - v.x)[0];
    return vuelve ? (queda(m) > (j.dir < 0 ? 130 : 165) ? pasar(m, j, DESDE) : 0) : j.x < HASTA + 4 + detras(m, j) * 13 ? DER : 0;
  }
  // Con uno guardado entra apenas empieza el turno: a mitad de camino se dormiría.
  if (carga) return j.x < DESDE - 18 || j.x > DESDE - 10 || queda(m) > 158 ? pasar(m, j, m.ancho) : 0;
  if (!j.piso) return j.dir > 0 ? DER : IZQ;
  const cerca = alcance(m, j, duermen.filter((q) => q.x < HASTA && (j.x < DESDE || q.x > DESDE)));
  if (j.x < DESDE) return encima ? (j.x > DESDE - 9 * T ? IZQ : DER) : cerca.length ? guarda(m, j, cerca[0]) : seJunta(m, j);
  // Ya en el viento: se pone adelante de los dormidos y guarda al más cercano.
  if (encima) return DER;
  if (cerca.length) return guarda(m, j, cerca[0]);
  // Quien ya había llegado y vuelve por el último.
  if (j.dir < 0 && j.x > HASTA - 5 * T && faltan.length === 2 && duermen.some((q) => q.x < j.x && q.x > DESDE) && queda(m) > 195) return IZQ;
  return duermen.some((q) => q.x < HASTA) && !duermen.some((q) => q.x > DESDE && q.x < HASTA) ? ir(m, j, -1) : DER;
};
/** Ya están todos del otro lado y nadie va guardado. */
export const cruzaron = (m: Mundo): boolean => m.jugadores.every((j) => j.dentro || (!j.en && !j.muerto && j.x >= HASTA));

export const dormidos: Juega = (m, j, e) => {
  // Al salir arriba de otro se baja para adelante: para atrás está el viento.
  if (cruzaron(m) && !j.en && j.x < 36 * T && j.y + j.h < 9 * T) return DER;
  if (m.abierto || cruzaron(m)) return j.en ? pulso(m, BAJAR) : acompana(m, j, e);
  // Hasta que una persona guarda a alguien, esperan al borde del viento.
  if (!e.mano) return j.en ? 0 : j.x < DESDE - 8 && !(j.piso && e.sobre(m, j)) ? seJunta(m, j) : e.despejar(m, j);
  return contraViento(m, j);
};
