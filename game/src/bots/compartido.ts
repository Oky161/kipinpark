// Los niveles con un personaje para todos: aprieta solo sus teclas y espera las que son de las personas.
import type { Mundo } from '../sim/mundo';
import { alPortal, cazar, ir, pulso } from './andar';
import { ACCION, DER, Equipo, IZQ, SALTAR, T } from './equipo';

/** Pasos que espera después de que una persona tira para atrás. */
const FRENA = 25;

/** Lo que haría falta apretar ahora, con saltar siempre a la vista. */
export type Hace = (m: Mundo) => number;
export const mirando = (m: Mundo) => Object.create(m, { tick: { value: m.tick | 1 } }) as Mundo;
export const unSoloTuki: Hace = (m) => {
  const j = m.jugadores[0], vista = mirando(m);
  if (m.abierto && Math.abs(j.x - m.portal.x - 2) < 8) return alPortal(vista, j);
  if (m.abierto && j.x > m.portal.x) return ir(vista, j, -1);
  // Saltó el botón: la pared sigue cerrada y hay que volver a pisarlo.
  if (m.compuertas.some((d) => !d.abierta && d.x > j.x && m.botones.some((b) => b.canal === d.canal && b.x + b.w <= j.x))) return ir(vista, j, -1);
  // Lo que haya que juntar y quedó atrás.
  if (m.semillas.some((q) => q.x < j.x - 4) || (m.farol.de < 0 && j.x > m.farol.x + 14)) return ir(vista, j, -1);
  return j.x < 23 * T || !m.bichos.length ? ir(vista, j, 1) : cazar(vista, j);
};
/** Tres pisos: va, vuelve por el del medio y termina arriba. Se da vuelta antes de las espinas de la cara por la que camina, y en los huecos cae para arriba. */
export const porElTecho: Hace = (m) => {
  const j = m.jugadores[0], vista = mirando(m);
  if (m.abierto && Math.abs(j.x - m.portal.x - 2) < 8 && j.s > 0) return alPortal(vista, j);
  const piso = j.y > 14 * T ? 0 : j.y > 7 * T ? 1 : 2, s = piso === 1 ? -1 : 1, anda = s > 0 ? DER : IZQ;
  const punta = s > 0 ? j.x + j.w : j.x;
  // Al fondo por el lado que no cae: se da vuelta.
  if (j.s > 0 && j.piso && (piso === 0 ? j.x > 41 * T + 4 : piso === 1 && j.x < 4 * T)) return ACCION;
  const pincha = m.espinas.some((q) => (j.s > 0 ? q.y > j.y : q.y < j.y + 4) && Math.abs(q.y - j.y) < 20 && (s > 0 ? q.x - punta : punta - q.x - q.w) < 24 && (s > 0 ? q.x > punta - 4 : q.x + q.w < punta + 4));
  // Arriba, la lámpara y el portal están en el piso.
  return anda | ((pincha || (piso === 2 && j.s < 0 && j.x > 29 * T)) && j.piso ? ACCION : 0);
};

/** Las teclas del bot `id`. */
export function compartido(m: Mundo, id: number, e: Equipo, hace: Hace, aguanta = 0): number {
  const j = m.jugadores[0], personas = m.mandos.filter((q) => !e.bots.has(q.id)), mias = m.mandos.find((q) => q.id === id)!.b;
  const suyas = personas.reduce((t, q) => t | q.b, 0), aprietan = personas.reduce((t, q) => t & ~(q.b & ~e.teclas(q.id)), suyas);
  // Las que comparte con una persona, cuando ella las aprieta: hacen falta todos los que la tienen.
  const juntos = aprietan & mias;
  // Se para si tiran para atrás.
  const atras = personas.some((q) => e.teclas(q.id) & q.b & IZQ && !(hace(m) & IZQ));
  // Al darse vuelta, alguien suelta un poco después: con `aguanta`, eso no es tirar para atrás.
  if (!atras) e.tareas.set('sigue', m.tick);
  const tira = atras && m.tick - (e.tareas.get('sigue') ?? -FRENA) > aguanta;
  if (tira) e.tareas.set('frena', m.tick);
  if (tira || m.tick - (e.tareas.get('frena') ?? -FRENA) < FRENA) return juntos;
  let pide = hace(m);
  // Hay que saltar y eso lo hace una persona: en el piso la espera.
  if (pide & SALTAR && suyas & SALTAR && j.piso && !(aprietan & SALTAR)) return juntos;
  if (pide & ACCION && suyas & ACCION && j.piso && !(aprietan & ACCION)) return juntos;
  pide &= mias & ~suyas;
  if (pide & ACCION) pide = (pide & ~ACCION) | pulso(m, ACCION);
  if (pide & SALTAR && j.piso) pide = (pide & ~SALTAR) | pulso(m, SALTAR);
  return (pide & (DER | IZQ | SALTAR | ACCION)) | juntos;
}
