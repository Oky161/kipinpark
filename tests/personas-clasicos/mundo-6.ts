// Las personas simuladas del "Mundo 6" de "Clásicos".
import { DER, IZQ, SALTAR, T } from '../../game/src/sim/mundo';
import { Persona, sinPausa } from '../personas';
import { con, DelMundo, sabe } from './comun';

/** Cada tanto suelta todo un momento, si está en el piso. */
const duda = (id: string): Persona => (m, j, i, bots) => (j.piso && m.tick % 260 < 50 ? 0 : sabe(id)(m, j, i, bots));
/** Salta de más mientras camina. */
const apurada = (id: string): Persona => (m, j, i, bots) => {
  const b = sabe(id)(m, j, i, bots);
  return j.piso && m.tick % 180 < 8 && b & (DER | IZQ) ? b | SALTAR : b;
};
/** Se distrae en cualquier lado menos en pleno salto o al lado de un botón rojo: ahí soltar todo reinicia el nivel, y eso no lo arregla ningún bot. */
const atenta = (p: Persona): Persona => (m, j, i, bots) => {
  if (!j.piso || m.prohibidos.some((b) => Math.abs(b.x - j.x) < 30)) sinPausa.set(j, m.tick);
  return p(m, j, i, bots);
};
/** Los bordes desde donde se tiran las cajas en 6-1. */
const BORDES = [27 * T, 34 * T, 39 * T];
/** En 6-1 pone atención en pleno salto y mientras tira su caja: si suelta todo ahí, cae del otro lado de la torre o la caja queda corta, y toca reiniciar. */
const alTirar = (p: Persona): Persona => (m, j, i, bots) => {
  const tira = j.y + j.h <= 8 * T && (BORDES.some((x) => j.x < x && j.x + j.w > x - 24) || m.bloques.some((b) => b.de === j.id && j.x > 21 * T && b.y + b.h === j.y + j.h && b.x >= j.x + j.w && b.x < j.x + j.w + 4));
  if (!j.piso || tira) sinPausa.set(j, m.tick);
  return (tira ? sabe('clasico-6-1') : p)(m, j, i, bots);
};
const todas = (id: string) => ({ 'toma los papeles enseguida': sabe(id), 'los toma tarde': con(id, 1), 'se frena cada tanto': duda(id), 'salta de más': apurada(id) });
const CUIDAN: Record<string, (p: Persona) => Persona> = { 'clasico-6-1': alTirar, 'clasico-6-4': atenta };
const formas = (id: string): Record<string, Persona> => {
  const cuida = CUIDAN[id];
  return cuida ? Object.fromEntries(Object.entries(todas(id)).map(([como, p]) => [como, cuida(p)])) : todas(id);
};

export const MUNDO_6: DelMundo = {
  deciden: Object.fromEntries(['clasico-6-1', 'clasico-6-2', 'clasico-6-3', 'clasico-6-4'].map((id) => [id, formas(id)])),
  esperan: [],
  cuidan: CUIDAN,
};
