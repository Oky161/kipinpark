// "Mano larga": dejarse lanzar, lanzar cuando se lo piden y traer al último. Ningún bot atrae ni lanza hasta que una persona lo hizo.
import type { Jugador, Mundo } from '../sim/mundo';
import { pulso } from './andar';
import { ACCION, acompana, DER, ENTRAR, Equipo, IZQ, Juega, T, vivo } from './equipo';

const ORILLA = 18 * T, OTRA = 24 * T;
/** Hasta dónde se acercan mientras hay personas de este lado: el borde es de ellas. */
const ATRAS = 15 * T;
/** Pasos quieta en el borde para entender que espera que la lancen, y para bajar a quien lleva guardado. */
const ESPERA = 60, GUARDA = 45;

const lleva = (m: Mundo, j: Jugador) => m.jugadores.find((q) => q.en === j.id);
/** ¿Hay lugar donde cae el que se lanza? */
const libre = (m: Mundo) => !m.jugadores.some((q) => vivo(q) && !q.en && q.x > ORILLA && q.x < OTRA + 40);

const aca: (m: Mundo, j: Jugador, e: Equipo) => number = (m, j, e) => {
  const lado = m.jugadores.filter((q) => vivo(q) && q.x < OTRA - 12), sueltos = lado.filter((q) => !q.en && q.piso).sort((a, b) => b.x - a.x);
  if (lleva(m, j)) return j.x < ORILLA - 15 ? e.pasar(m, j, ORILLA - 13) : j.dir < 0 ? DER : libre(m) ? pulso(m, ACCION) : 0;
  // Arriba de otro no sirve para nada: primero se baja.
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  const gente = lado.filter((q) => !e.esBot(q)), lleno = lado.some((q) => lleva(m, q));
  if (!gente.length) {
    // Las personas ya cruzaron: los bots se lanzan entre ellos y al último lo traen del otro lado.
    const k = sueltos.indexOf(j);
    if (k < 0) return 0;
    if (k) return j.x < ORILLA - 30 - k * 18 ? e.pasar(m, j, ORILLA - 30 - k * 18) : 0;
    if (j.x < ORILLA - (j.dir < 0 ? 36 : 16)) return DER;
    if (!e.mano || lado.length < 2 || !libre(m)) return 0;
    return j.dir > 0 ? IZQ : pulso(m, ACCION);
  }
  // Si son varias, la de más atrás: es la que se alcanza sin meterse en el medio.
  const pide = e.mano && !lleno && gente.filter((q) => !q.en && q.piso && q.x > ORILLA - 3.5 * T && q.dir > 0 && e.quieto(q) > ESPERA && gente.some((p) => p.x > ORILLA - 2 * T)).sort((a, b) => a.x - b.x)[0];
  // Tiene que ser la que tiene más cerca adelante: si no, agarraría a otra.
  const primera = lado.filter((q) => q !== j && !q.en && q.x > j.x && Math.abs(q.y - j.y) < 12).sort((a, b) => a.x - b.x)[0];
  if (pide && j.piso && e.toma('lanza', j, e.suyos(m).filter((q) => q.x < pide.x && pide.x - q.x < 7 * T && q.piso).sort((a, b) => b.x - a.x))) {
    if (pide !== primera) return e.pasar(m, j, pide.x - 14);
    return j.dir < 0 ? DER : pulso(m, ACCION);
  }
  return e.seguir(m, j, 0, ATRAS, ATRAS);
};

export const mano: Juega = (m, j, e) => {
  if (j.en) {
    const q = m.jugadores.find((p) => p.id === j.en)!;
    // Un bot lo agarró por error, porque quería a una persona: se suelta para no trabarlo.
    const error = e.esBot(q) && m.jugadores.some((p) => !e.esBot(p) && vivo(p) && !p.en && p.x < OTRA - 12);
    return q.x > OTRA - 12 || error ? pulso(m, ENTRAR) : 0;
  }
  if (j.tiro) return 0;
  if (j.x < OTRA - 12) return aca(m, j, e);
  const faltan = m.jugadores.filter((q) => vivo(q) && q.x < OTRA - 12 && !(q.en && m.jugadores.find((p) => p.id === q.en)!.x > OTRA - 12)), lleva1 = lleva(m, j);
  if (lleva1) {
    if (j.dir < 0) return DER;
    const t = e.tareas.get(`guarda${j.id}`) ?? m.tick;
    if (!e.tareas.has(`guarda${j.id}`)) e.tareas.set(`guarda${j.id}`, m.tick);
    return m.tick - t > GUARDA ? pulso(m, ACCION) : 0;
  }
  e.tareas.delete(`guarda${j.id}`);
  // Delante de quien está por lanzar deja lugar.
  const lanza = m.jugadores.find((q) => q !== j && q.x > OTRA - 12 && lleva(m, q));
  if (lanza && (j.x - lanza.x) * lanza.dir > -8 && Math.abs(j.x - lanza.x) < 50) return e.pasar(m, j, lanza.x + lanza.dir * 52);
  if (m.jugadores.some((q) => q.muerto) || faltan.length) {
    const [q] = faltan, alla = e.suyos(m).filter((p) => p.x > OTRA - 12 && !p.en && !p.tiro).sort((a, b) => a.x - b.x);
    const espera = faltan.length === 1 && !q.en && q.piso && q.x > ORILLA - 1.6 * T && (e.esBot(q) || e.quieto(q) > 20);
    if (e.mano && espera && e.toma('trae', j, alla)) return Math.abs(j.x - OTRA - 2) > 3 ? e.pasar(m, j, OTRA + 2) : j.dir > 0 ? IZQ : pulso(m, ACCION);
    // Encima de otro no se queda: le trabaría el salto.
    if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
    // Mientras, dejan libre donde caen los demás.
    return j.x < 28 * T ? e.pasar(m, j, 29 * T + alla.filter((p) => p.id < j.id).length * 14) : 0;
  }
  return acompana(m, j, e);
};
