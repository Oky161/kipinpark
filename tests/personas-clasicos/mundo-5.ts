// Las personas simuladas del "Mundo 5" de "Clásicos". Un solo personaje: no hay papeles que elegir, cambia cómo aprieta cada una.
import { DER, IZQ, SALTAR } from '../../game/src/sim/mundo';
import type { Persona } from '../personas';
import { DelMundo, sabe } from './comun';

/** Cada tanto suelta todo un momento, si está en el piso. */
const duda = (id: string): Persona => (m, j, i, bots) => (j.piso && m.tick % 260 < 50 ? 0 : sabe(id)(m, j, i, bots));
/** Salta de más, apenas puede: gasta saltos y pasa el personaje antes de tiempo. */
const apurada = (id: string): Persona => (m, j, i, bots) => {
  const b = sabe(id)(m, j, i, bots);
  return j.piso && m.tick % 180 < 8 && b & (DER | IZQ) ? b | SALTAR : b;
};
const formas = (id: string) => ({ 'se frena cada tanto': duda(id), 'salta de más': apurada(id) });

export const MUNDO_5: DelMundo = {
  deciden: Object.fromEntries(['clasico-5-1', 'clasico-5-2', 'clasico-5-3', 'clasico-5-4'].map((id) => [id, formas(id)])),
  // Arranca quien tiene el personaje, y si es una persona la esperan.
  esperan: ['clasico-5-2', 'clasico-5-4'],
};
