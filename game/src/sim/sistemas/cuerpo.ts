// Lo que el resto de la simulación necesita saber del jefe: qué ocupa, qué canales prende y cuándo frena los rayos.
import { PANZA } from '../constantes';
import type { Caja, Jefe, Rayo } from '../tipos';

/** Sin púas es una pared. Con púas no frena a nadie, salvo tirado: ahí la panza es piso. */
export function cuerpo(j: Jefe): Caja | null {
  if (j.vencido) return null;
  if (!j.datos.puas) return j;
  // Más angosto que él: así no aprieta a quien asoma por el borde de la caja que lo frenó.
  return tirado(j) ? { x: j.x + 8, y: j.y + PANZA, w: j.w - 16, h: j.h - PANZA } : null;
}

/** Quieto y panza arriba: es cuando se lo puede pisar. */
export const tirado = (j: Jefe): boolean => j.estado === 'mareado' && !j.viaje && !j.pausa && !j.vencido;

const atacando = (j: Jefe): boolean => j.estado === 'avisa' || j.estado === 'ataca';

/** ¿Tiene activo ese canal? */
export const prende = (j: Jefe, canal: string): boolean =>
  (j.vencido && canal === j.datos.canal) || (canal === j.datos.calma && !atacando(j));

/** Entre fases no hay rayos, y el que depende de su calma avisa junto con él antes de quemar. */
export const sinRayo = (j: Jefe, r: Rayo): number => (j.pausa ? 0 : r.canal && r.canal === j.datos.calma && j.estado === 'avisa' ? 1 : r.e);
