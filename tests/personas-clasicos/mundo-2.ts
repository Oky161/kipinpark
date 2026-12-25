// "Clásicos", mundo 2: personas simuladas propias.
import { hacia, montar, pasar, pulso } from '../../game/src/bots/andar';
import { DER, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import type { Persona } from '../personas';
import { corre, DelMundo, encima, pies, sabe, trepa } from './comun';

const deciden: DelMundo['deciden'] = {
  'clasico-2-1': {
    'va arriba': (m, j, i, bots) => {
      const q = m.jugadores.find((o) => o !== j)!, orilla = 41 * T, abajo = (o: Jugador) => o.x > 29 * T && o.x < orilla && pies(o) > 4 * T;
      if (!abajo(j) || !m.jugadores.every((o) => o.x > 29 * T)) return sabe('clasico-2-1')(m, j, i, bots);
      return trepa(m, j, q, abajo(q) && q.x > orilla - 50, j.x < orilla - 13 ? DER : pulso(m, SALTAR));
    },
    'hace de escalón': (m, j, i, bots) => {
      const q = m.jugadores.find((o) => o !== j)!, orilla = 41 * T;
      if (j.x < 32 * T || j.x > orilla || !(q.x > 29 * T && pies(q) > 4 * T) || pies(j) > 6 * T) return sabe('clasico-2-1')(m, j, i, bots);
      return j.piso ? hacia(j, orilla - 14) : DER;
    },
  },
  'clasico-2-2': {
    'va abajo': (m, j, i, bots) => {
      // Si quedó arriba del bot, sigue desde ahí. Con el bot en la cabeza, sale caminando.
      const q = m.jugadores.find((o) => o !== j)!, x = 21 * T - 16;
      if (encima(q, j) && q.piso && j.x < 22 * T) return DER;
      return j.x > x + 4 || encima(j, q) ? sabe('clasico-2-2')(m, j, i, bots) : pasar(m, j, x);
    },
    'va arriba': (m, j, i, bots) => {
      const q = m.jugadores.find((o) => o !== j)!, base = pies(q) === 10 * T && q.x > 19 * T;
      return base || j.x > 20 * T ? (j.x < q.x && !encima(j, q) && q.x < 21 * T ? montar(m, j, q) : sabe('clasico-2-2')(m, j, i, bots)) : j.x < 14 * T ? DER : 0;
    },
  },
  // La primera vez corre sin esperar a nadie; cuando se reinicia, ya entendió.
  'clasico-2-2+': { 'se adelanta': (m, j, i, bots) => corre('clasico-2-2', 48 * T, m, j, i, bots) },
  'clasico-2-4': { 'se adelanta': (m, j, i, bots) => corre('clasico-2-4', 43 * T, m, j, i, bots) },
  // Pasa el escalón antes que nadie y se queda parada un rato, donde le parece.
  'clasico-2-4+': { 'pasa primero pegada': espera(226), 'pasa primero': espera(254), 'pasa primero lejos': espera(280) },
};
const llego = new WeakMap<Mundo, number>();
function espera(x: number): Persona {
  return (m, j, i, bots) => {
    const a = m.ascensores[0], hoyo = 13 * T;
    if (j.x > 42 * T || a.y > a.base + 2) return sabe('clasico-2-4')(m, j, i, bots);
    const ya = llego.get(m);
    if (ya === undefined) {
      if (j.piso && pies(j) === 9 * T && Math.abs(j.x - x) < 2) llego.set(m, m.tick);
      // Cayó arriba de un bot que ya estaba: sigue desde ahí.
      if (m.tick > 900 || (j.piso && pies(j) < 9 * T && j.x > hoyo)) return sabe('clasico-2-4')(m, j, i, bots);
      return m.resortes.length && j.piso && j.x > hoyo - 30 && j.x < hoyo + 14 ? DER | SALTAR : pasar(m, j, x);
    }
    return m.tick - ya < 600 ? 0 : sabe('clasico-2-4')(m, j, i, bots);
  };
}

export const MUNDO_2: DelMundo = { deciden, esperan: [] };
