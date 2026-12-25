// "Clásicos", mundo 3: personas simuladas propias.
import { hacia, pasar } from '../../game/src/bots/andar';
import { DER, IZQ, Mundo, T } from '../../game/src/sim/mundo';
import { DelMundo, encima, pies, sabe, trepa } from './comun';

/** En 3-3, para dónde va la que barre de lado a lado. */
const rumbo = new WeakMap<Mundo, number>();
const ALTA = 2 * T, LOSA = 3 * T, MEDIO = 20 * T;

const deciden: DelMundo['deciden'] = {
  'clasico-3-1': {
    // Cuando solo faltan las altas, se para debajo de una y espera que alguien se le suba.
    'espera debajo de una alta': (m, j, i, bots) => {
      const altas = m.semillas.filter((s) => s.y < ALTA && (s.x < MEDIO) === (j.x < MEDIO));
      if (m.semillas.some((s) => s.y >= ALTA && (s.x < MEDIO) === (j.x < MEDIO)) || !altas.length || pies(j) > 5 * T + 2 || Math.abs(j.x + 6 - MEDIO) < 4 * T) return sabe('clasico-3-1')(m, j, i, bots);
      return hacia(j, altas.sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x))[0].x - 2);
    },
    // Mientras quedan semillas del lado derecho, va a buscarlas ahí: el grupo la tiene que seguir.
    'va primero a la derecha': (m, j, i, bots) => {
      const der = m.semillas.filter((s) => s.x > MEDIO + 4 * T);
      return der.length > 24 && j.x < MEDIO + 6 * T ? pasar(m, j, MEDIO + 7 * T) : sabe('clasico-3-1')(m, j, i, bots);
    },
    // Junta hasta que no queda nada a su alcance, y ahí se queda en el medio, abajo.
    'deja las altas para los demás': (m, j, i, bots) => (m.semillas.length && m.semillas.every((s) => s.y < ALTA) && bots.size > 1 ? pasar(m, j, MEDIO + 5 * T) : sabe('clasico-3-1')(m, j, i, bots)),
  },
  'clasico-3-2': {
    // Si hay otro abajo, no va a buscar la lámpara: espera que la traiga otro.
    'no trae la lámpara': (m, j, i, bots) => (m.farol.de < 0 && m.jugadores.some((q) => q !== j && q.x > 10 * T && q.x < 20 * T && pies(q) > 7 * T + 2) && j.x > 10 * T && j.x < 18 * T && pies(j) > 7 * T + 2 ? hacia(j, 12 * T) : sabe('clasico-3-2')(m, j, i, bots)),
  },
  'clasico-3-3': {
    // Va y viene por el piso; a las plataformas no sube nunca.
    'barre de lado a lado': (m, j, i, bots) => {
      if (!m.semillas.length) return sabe('clasico-3-3')(m, j, i, bots);
      const v = j.x < 2 * T ? DER : j.x > 22 * T ? IZQ : rumbo.get(m) ?? DER;
      rumbo.set(m, v);
      return v;
    },
    // Junta las sueltas y después se queda rebotando en un rincón.
    'deja las de arriba': (m, j, i, bots) => (m.semillas.length && m.semillas.every((s) => s.y < LOSA) ? hacia(j, 2 * T + 2) : sabe('clasico-3-3')(m, j, i, bots)),
  },
  'clasico-3-4': {
    // En cada piso se para contra el de arriba para que se le suban, y no se mueve hasta tener el escalón.
    'hace de base': (m, j, i, bots) => {
      const f = Math.floor((12 * T - pies(j) + 2) / (2 * T)), q = m.jugadores.find((o) => o !== j)!;
      if (f > 3 || !j.piso || encima(j, q) || q.x > (14 + 4 * f) * T || pies(q) < pies(j) - 20 || m.farol.de >= 0) return sabe('clasico-3-4')(m, j, i, bots);
      return hacia(j, (14 + 4 * f) * T - 28);
    },
    // Quiere subir siempre primero.
    'sube primero': (m, j, i, bots) => {
      const f = Math.max(0, Math.floor((12 * T - pies(j) + 2) / (2 * T))), q = m.jugadores.find((o) => o !== j)!, borde = (14 + 4 * f) * T;
      if (f > 3 || m.farol.de >= 0 || pies(q) < pies(j) - 20 || (j.x > borde - 11 && j.piso) || pies(q) > (12 - 2 * f) * T + 2) return sabe('clasico-3-4')(m, j, i, bots);
      return trepa(m, j, q, Math.abs(q.x - borde + 28) < 5, j.piso ? hacia(j, borde - 60) : 0);
    },
  },
};

export const MUNDO_3: DelMundo = { deciden, esperan: [] };
