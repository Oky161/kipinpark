// Lo que el resto de la simulación necesita saber del jefe: qué ocupa, qué canales prende y cuándo frena los rayos.
import { JEFE, PANZA, T } from '../constantes';
import { toca } from '../geometria';
import type { Ataque, Caja, FaseJefe, Jefe, ObjetoJefe, Rayo } from '../tipos';

/** ¿Sus costados lastiman ahora? Mareado, entre fases y vencido, no. */
export const filoso = (j: Jefe): boolean => !!j.datos.filos && j.estado !== 'mareado' && !j.pausa && !j.vencido;
/** ¿Toca las púas de los costados? También desde arriba o desde abajo, si tiene el medio del cuerpo sobre ellas. */
export function enPuas(j: Jefe, p: Caja): boolean {
  const medio = p.x + p.w / 2;
  return filoso(j) && (medio < j.x + JEFE.filo || medio > j.x + j.w - JEFE.filo) && toca(p, { x: j.x - 1, y: j.y - 1, w: j.w + 2, h: j.h + 2 });
}

export const faseDe = (j: Jefe): FaseJefe => j.datos.fases[j.fase - 1];
/** El que toca ahora; con el patrón vacío, ninguno. */
export const ataqueDe = (j: Jefe): Ataque => { const { patron } = faseDe(j); return patron[j.turno % patron.length]; };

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

const canalDe = (a?: Ataque): string | undefined => (a && typeof a === 'object' && 'canal' in a ? a.canal : undefined);
const lista = <C>(v: C[]): C[] => (Array.isArray(v) ? v : []);
/** Los canales que prende con algún ataque. También la usa la revisión, con jefes a medio armar. */
export const canalesDe = (o: ObjetoJefe): (string | undefined)[] => lista(o.fases).flatMap((f) => lista(f?.patron).map((a) => canalDe(a))).filter(Boolean);

/** ¿Tiene activo ese canal? */
export const prende = (j: Jefe, canal: string): boolean =>
  (j.vencido && canal === j.datos.canal) || (canal === j.datos.calma && !atacando(j)) || saca(j, canal);

/** El canal de un ataque dura lo que el ataque. El de la lengua, también mientras le duele un diente y después de vencerlo: así vuelve quien estaba en la boca. */
function saca(j: Jefe, canal: string): boolean {
  const a = ataqueDe(j);
  return !!canal && canalDe(a) === canal && (j.estado === 'ataca' || (a.tipo === 'lengua' && (j.estado === 'mareado' || j.vencido)));
}

/** ¿Está aspirando? Si no, la boca está cerrada. */
export const abierta = (j: Jefe): boolean => j.estado === 'ataca' && !j.pausa && !j.vencido && ataqueDe(j).tipo === 'aspira';
/** Lo que alcanza con la boca: asoma apenas de los costados. */
export function bocaDe(j: Jefe): Caja | null {
  const { boca } = faseDe(j);
  return boca ? { x: j.x - 2, y: Math.round(j.base - (boca.alto + boca.mide) * T), w: j.w + 4, h: Math.round(boca.mide * T) } : null;
}

/** Entre fases no hay rayos. El que depende de su calma o de un ataque avisa junto con él antes de quemar. */
export function sinRayo(j: Jefe, r: Rayo): number {
  if (j.pausa) return 0;
  if (r.canal && canalesDe(j.datos).includes(r.canal)) return canalDe(ataqueDe(j)) !== r.canal ? 0 : j.estado === 'avisa' ? 1 : j.estado === 'ataca' ? 2 : 0;
  return r.e && r.canal && r.canal === j.datos.calma && j.estado === 'avisa' ? 1 : r.e;
}
