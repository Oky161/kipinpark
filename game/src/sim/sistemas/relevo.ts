// Un personaje que va pasando de mano en mano: cada salto gasta uno de los que quedan y le da el control al que sigue.
import { SALTAR } from '../teclas';
import { activo } from './mecanismos';
import type { Mundo } from '../mundo';
import type { Jugador } from '../tipos';

/** Las teclas de quien lo tiene ahora. Las de los demás no cuentan, aunque las aprieten. */
export const delDuenio = (w: Mundo): number => w.mandos[w.relevo!.de].ya;

/** Los saltos que da el nivel, con lo que ya subieron los botones. */
const tope = (w: Mundo): number => {
  const { saltos, suben = {} } = w.reglas.relevo!;
  return Math.max(saltos, ...Object.keys(suben).filter((c) => activo(w, c)).map((c) => suben[c]));
};

/** En el piso vuelven todos los saltos, y sigue el mismo. */
export function recargar(w: Mundo, j: Jugador): void {
  if (w.relevo && j.piso) w.relevo.quedan = tope(w);
}

/** ¿Puede saltar aunque no haga pie? */
export const lequeda = (w: Mundo): boolean => !!w.relevo && w.relevo.quedan > 0;

/** Gasta un salto y se lo pasa al que sigue. Lo que ya venía apretando ese no cuenta como un toque nuevo: tiene que volver a apretar. */
export function pasarMando(w: Mundo, j: Jugador): void {
  const r = w.relevo;
  if (!r) return;
  r.quedan--;
  r.salto = r.de;
  r.de = (r.de + 1) % w.mandos.length;
  j.previo = delDuenio(w);
}

/** ¿Sigue apretando quien saltó? El alto del salto lo decide esa persona, aunque el control ya sea de otra. */
export const sostieneSalto = (w: Mundo, j: Jugador): boolean => ((w.relevo ? w.mandos[w.relevo.salto].ya : w.teclas(j)) & SALTAR) > 0;

/** Al volver de una muerte empieza de nuevo la ronda. Con `piso`, que solo es caerse, sigue como estaba. */
export function volverAEmpezar(w: Mundo, j: Jugador): void {
  if (!w.relevo) return;
  if (w.reglas.reaparecer !== 'piso') w.relevo.de = w.relevo.salto = 0;
  w.relevo.quedan = tope(w);
  j.previo = delDuenio(w);
}
