// Personas simuladas del mundo 8 de "Clásicos".
import { DelMundo, sabe } from './comun';
import { DER, IZQ, SALTAR } from '../../game/src/sim/mundo';
import type { Persona } from '../personas';

/** Piensa lento: aprieta un rato y mira otro. */
const duda = (id: string): Persona => (m, j, i, bots) => (m.tick % 300 < 100 && !m.abierto ? 0 : sabe(id)(m, j, i, bots));
/** Corre la pieza a cualquier lado una de cada tres veces. */
const distraida = (id: string): Persona => (m, j, i, bots) => {
  const p = m.encastre?.turnos.find((t) => t.id === j.id)?.pieza;
  if (m.abierto || !p || (m.encastre!.fijas.filter((c) => c).length + j.id) % 3) return sabe(id)(m, j, i, bots);
  return m.tick % 24 ? 0 : p.x < 7 ? IZQ : DER;
};
/** Va a la pelota más baja, aunque la tenga otro. Con una sola en juego, tiene más cuidado. */
const encima = (id: string): Persona => (m, j, i, bots) => {
  const [p] = m.pelotas.filter((q) => q.vy > 0).sort((a, b) => b.y - a.y);
  if (!p || m.pelotas.length < 2 || !m.ladrillos.length || p.y < m.alto / 2) return sabe(id)(m, j, i, bots);
  const d = p.x + 5 - j.x - 6;
  return Math.abs(d) < 3 ? 0 : d > 0 ? DER : IZQ;
};
/** Juega saltando. */
const salta = (id: string): Persona => (m, j, i, bots) => sabe(id)(m, j, i, bots) | (m.ladrillos.length && m.tick % 200 === 0 ? SALTAR : 0);

const piezas = (id: string) => ({ 'sabe jugar': sabe(id), 'piensa lento': duda(id), 'pone alguna mal': distraida(id) });
const pelotas = (id: string) => ({ 'sabe jugar': sabe(id), 'va a la más baja': encima(id), 'salta de más': salta(id) });

export const MUNDO_8: DelMundo = {
  deciden: { 'clasico-8-1': piezas('clasico-8-1'), 'clasico-8-2': pelotas('clasico-8-2'), 'clasico-8-3': piezas('clasico-8-3'), 'clasico-8-4': pelotas('clasico-8-4') },
  // Con las pelotas quietas en el aire, la primera la larga la persona.
  esperan: ['clasico-8-2', 'clasico-8-4'],
};
