// "Puente agrietado": adelante el escudo, atrás el casco sin saltar, y después los demás. Cada uno según lo que lleva; lo que tome la persona es de ella.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, ir, pasar, pulso } from './andar';
import { pies, Propio } from './comun';
import { BAJAR, DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';
import { turno } from './salas';

type Tramo = NonNullable<Propio['antes']>;
/** Dónde se sube al puente, dónde frena el del escudo para tapar los tiros, y hasta dónde llega lo que hay que cruzar. */
const ENTRA = 10 * T, TAPA = 23 * T - 18, PASADO = 27 * T - 2;
export const conEscudo = (m: Mundo) => m.jugadores.find((q) => q.id === m.escudos[0].de);
export const conCasco = (m: Mundo) => m.jugadores.find((q) => m.poder(q) === 'romper');
export const cruzaron = (m: Mundo) => m.jugadores.every((q) => !vivo(q) || q.x > PASADO);
const abierta = (m: Mundo) => m.grietas.every((g) => g.y > 9 * T);
/** Lo que hace cada uno en el puente, cuando ya hay alguien con el escudo y otro con el casco. */
export const porElPuente = (m: Mundo, j: Jugador): number => {
  const e = conEscudo(m), c = conCasco(m), vivos = m.jugadores.filter(vivo);
  if (!e) return 0;
  if (j.x > 24 * T) {
    // Del otro lado: rompe la pared el del casco, y se corren todos para el fondo.
    const lugar = 28 * T + 4 + 13 * vivos.filter((q) => q.x > 24 * T && q.x < j.x).length;
    return j === c || abierta(m) ? (j.x < lugar ? ir(m, j, 1) : 0) : 0;
  }
  if (j === e) {
    // Con un tiro justo encima no salta: el escudo tapa de frente, no de arriba.
    if (j.x < 11 * T) return j.piso && m.tiros.some((t) => t.x > j.x - 10 && t.x < j.x + j.w + 16) ? 0 : pasar(m, j, 11 * T + 2);
    // Último: salta el cañón desde donde estaba, apenas tapó un tiro.
    const k = m.canones[0], recien = m.tick % k.cada;
    if (vivos.every((q) => q === j || q.x > 24 * T)) return j.x < TAPA || !j.piso || pies(j) <= k.y ? DER : j.x < k.x && (recien < 6 || recien > 30) ? 0 : DER | pulso(m, SALTAR);
    const sigue = !c || c.x > 12 * T || (c.x > ENTRA - 2 && pies(c) <= ENTRA);
    return j.x < TAPA && sigue ? DER : 0;
  }
  if (j === c) {
    if (j.x < ENTRA - 2 || pies(j) > ENTRA) return e.x > ENTRA + 14 && !m.tiros.some((t) => t.x < e.x) ? pasar(m, j, ENTRA + 2) : j.x < 7 * T && e.x > j.x ? pasar(m, j, 7 * T + 8) : 0;
    return j.x > 21 * T - 4 ? pasar(m, j, 25 * T) : e.x - j.x > 14 ? DER : 0;
  }
  // Los demás, atrás del casco; cuando ya pasó, de a uno por arriba del que tapa.
  if (c && c.x > 21 * T) {
    if (c.x < PASADO) return j.x < ENTRA ? pasar(m, j, ENTRA + 2) : e.x - j.x > 16 && !vivos.some((q) => q.x > j.x && q.x - j.x < 14) ? DER : 0;
    const k = turno(j, vivos.filter((q) => q !== e && q !== c && q.x <= 24 * T), 25 * T);
    return !k ? pasar(m, j, 25 * T) : j.x < ENTRA ? (k < 7 ? pasar(m, j, ENTRA + 2) : 0) : e.x - j.x > 16 + 14 * k ? DER : 0;
  }
  return j.x > 7 * T && j.x < 10 * T && pies(j) > 11 * T ? IZQ : 0;
};

export const puenteAgrietado: Tramo = (m, j, eq: Equipo) => {
  const e = conEscudo(m), c = conCasco(m), h = m.poderes[0], gente = eq.gente(m), suyos = eq.suyos(m), mia = (q?: Jugador) => !!q && !eq.esBot(q);
  if (!gente.length) return null;
  if (cruzaron(m)) {
    // Del otro lado hay poco lugar: si el que va a hacer de escalón quedó atrás de otro, va el de adelante.
    const q = suyos.find((p) => p.id === eq.tareas.get('torre0-0'));
    if (q && q !== j && q.x < j.x && j.x - q.x < 16 && j.piso && pies(q) === pies(j)) eq.tareas.set('torre0-0', j.id);
    return null;
  }
  if (e !== c && e && c) {
    // Tienen los dos: arrancan cuando una persona se acerca al puente.
    return gente.some((q) => q.x > 7 * T || q === c) || j.x > 7 * T ? (j.piso && eq.sobre(m, j) && j !== c && j !== e ? eq.despejar(m, j) : porElPuente(m, j)) : j !== c && j.x > 6 * T ? hacia(j, 7 * T) : 0;
  }
  // Uno solo no puede con las dos cosas: deja el casco, que es lo que se puede soltar.
  if (e === j && c === j) return j.piso ? pulso(m, BAJAR) : 0;
  if (e === j || c === j) return c === j && j.piso && !e && gente.some((q) => eq.quieto(q) > 200) ? pulso(m, BAJAR) : 0;
  const cerca = (x: number) => suyos.filter((q) => q !== e && q !== c).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x));
  if (mia(e) && !c && !h.de && eq.toma('casco', j, cerca(h.x))) return pasar(m, j, h.x);
  if (mia(c) && !e && eq.toma('escudo', j, cerca(m.escudos[0].x))) return hacia(j, m.escudos[0].x - 2, 1);
  // Las cosas son de quien las quiera agarrar primero: hasta entonces, antes.
  if (!e && !c) {
    const x = 40 - 13 * suyos.filter((q) => q.id > j.id && q.x < 3 * T).length;
    return j.x < 3 * T ? (x > j.x ? DER : 0) : j.x > 54 ? IZQ : 0;
  }
  return 0;
};
