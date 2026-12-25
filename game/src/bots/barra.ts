// "Barra corta, camino largo": caminar gasta la barra de todos. Se suben a la plataforma, que es donde se frenan solos, y no dan un paso de más. Si la persona también se sube, uno vuelve al botón y después cruza por abajo.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, pulso } from './andar';
import { huecos, pies, pisa } from './comun';
import { acompana, DER, Equipo, IZQ, Juega, SALTAR, T, vivo } from './equipo';
import { turno } from './salas';

/** La fila de arriba, y dónde empieza y dónde termina la plataforma. */
const ARRIBA = 4 * T, CASA = 14 * T, OTRO = 24 * T;
export const cruzoBarra = (q: Jugador) => q.x >= 30 * T - 4 && pies(q) <= ARRIBA + 2;
export const porAbajo = (q: Jugador) => pies(q) > ARRIBA + 2;
export const enPlataforma = (m: Mundo, q: Jugador) => { const p = m.plataformas[0]; return pies(q) <= ARRIBA + 1 && q.x + 6 > p.x && q.x + 6 < p.x + p.w; };
/** Por abajo: a la izquierda hasta el hueco, a la derecha hasta la escalera y arriba. La lámpara queda de paso. */
export const vueltaPorAbajo = (m: Mundo, j: Jugador): number =>
  pies(j) <= 7 * T && j.x < 31 * T ? IZQ : j.x < 32 * T + 4 ? DER : j.piso ? pulso(m, SALTAR) : 0;
/** Ya cruzó: se queda en el botón del vidrio y se corre lo justo para que entren los demás. */
const lugar = (m: Mundo, j: Jugador, e: Equipo): number => {
  // Llega la lámpara: los que están adelante se corren contra el fondo, para que alcance el portal.
  const trae = m.jugadores.find((q) => q.id === m.farol.de);
  if (trae && cruzoBarra(trae) && trae.x < j.x) return j.x < m.ancho - j.w - 1 - 13 * m.jugadores.filter((q) => q.x > j.x).length ? DER : 0;
  // Ya entraron todos los que hacen falta: moverse también gasta.
  if (m.botones.some((b) => b.canal === 'vidrio' && b.activo && pisa(j, b)) && !m.jugadores.some((q) => !porAbajo(q) && !cruzoBarra(q) && q.x > CASA)) return 0;
  const quietas = e.gente(m).filter((q) => cruzoBarra(q) && e.quieto(q) > 5).map((q) => q.x);
  const k = m.botones.find((b) => b.canal === 'vidrio')!, x = huecos(k.x, k.x + k.w, j.w, quietas)[turno(j, e.suyos(m).filter(cruzoBarra), 1e6)] ?? 30 * T;
  // Contra otro no empuja: también gasta.
  const pegado = m.jugadores.some((q) => q !== j && (q.x - j.x) * (x - j.x) > 0 && Math.abs(q.x - j.x) < 14 && Math.abs(q.y - j.y) < 12);
  return Math.abs(j.x - x) < 5 || (pegado && j.x > 30 * T) ? 0 : hacia(j, x);
};

export const barra: Juega = (m, j, e) => {
  if (m.abierto || m.farol.de === j.id && cruzoBarra(j)) return acompana(m, j, e);
  if (porAbajo(j)) {
    const pide = vueltaPorAbajo(m, j), s = pide & IZQ ? -1 : 1;
    // Por el túnel entra uno: si la persona viene de frente, no la empuja.
    return j.piso && e.gente(m).some((q) => (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 20 && Math.abs(q.y - j.y) < 12) ? 0 : pide;
  }
  if (cruzoBarra(j)) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : lugar(m, j, e);
  const b = m.botones[0], p = m.plataformas[0], gente = e.gente(m), suyos = e.suyos(m).filter((q) => !cruzoBarra(q) && !porAbajo(q));
  const sostiene = gente.some((q) => !cruzoBarra(q) && !porAbajo(q) && (pisa(q, b) || (q.x < 4 * T && q.dir < 0)));
  const sube = (q: Jugador) => enPlataforma(m, q) || cruzoBarra(q);
  // Las personas ya se subieron y esperan: alguien tiene que ir al botón.
  if (!sostiene && !e.tareas.has('boton') && gente.length && gente.every((q) => sube(q) && (cruzoBarra(q) || e.quieto(q) > 20))) e.toma('boton', j, suyos.sort((q, r) => q.x - r.x));
  if (e.tareas.get('boton') === j.id) {
    if (sostiene) e.tareas.delete('boton');
    else {
      const otros = m.jugadores.filter((q) => q !== j && vivo(q) && !porAbajo(q));
      // Cruzaron todos: por arriba ya no puede, así que se tira.
      if (otros.every(cruzoBarra)) return DER;
      const x = otros.every(sube) ? b.x + 2 : b.x + 24;
      return j.piso && e.sobre(m, j) ? e.despejar(m, j) : Math.abs(j.x - x) < 4 ? 0 : e.pasar(m, j, x);
    }
  }
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  if (j.x + 6 >= p.x + p.w) return DER;
  if (enPlataforma(m, j)) {
    if (p.x >= OTRO - 1) return DER;
    if (p.x > CASA + 1) return 0;
  }
  // El de más atrás no se sube hasta que alguna persona tome el botón: si no lo toma ninguna, le toca a él y ese viaje sería doble.
  if (!sostiene && !e.tareas.has('boton') && p.x < CASA + 1 && turno(j, suyos, 0) === 0) return j.x > 6 * T ? 0 : DER;
  const van = suyos.filter((q) => q.id !== e.tareas.get('boton')), k = turno(j, van, 1e6);
  // Se fue sin él: la espera en el borde.
  if (p.x > CASA + 1) { const x = CASA - 16 - k * 14; return j.x < x - 4 || j.x > CASA - 13 ? hacia(j, x) : 0; }
  const x = huecos(CASA, CASA + p.w - 13, 13, gente.filter((q) => enPlataforma(m, q) && e.quieto(q) > 5).map((q) => q.x))[k] ?? CASA;
  // Una persona quieta tapa la entrada: por encima.
  if (x > j.x && gente.some((q) => q.x > j.x && q.x < x && q.x - j.x < 40 && e.quieto(q) > 30)) return e.pasar(m, j, x);
  // Bien apretados: entran siete justos.
  return Math.abs(j.x - x) < 1.5 ? 0 : hacia(j, x);
};
