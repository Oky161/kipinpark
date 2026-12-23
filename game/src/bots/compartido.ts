// Los niveles con un personaje para todos: aprieta solo sus teclas y espera las que son de las personas.
import type { Mundo } from '../sim/mundo';
import { cazar, ir, pulso } from './andar';
import { ACCION, DER, ENTRAR, Equipo, IZQ, SALTAR, T } from './equipo';

/** Pasos que espera después de que una persona tira para atrás. */
const FRENA = 25;

/** Lo que haría falta apretar ahora, con saltar siempre a la vista. */
export type Hace = (m: Mundo) => number;
const mirando = (m: Mundo) => Object.create(m, { tick: { value: m.tick | 1 } }) as Mundo;
export const unSoloTuki: Hace = (m) => {
  const j = m.jugadores[0], vista = mirando(m);
  if (m.abierto && Math.abs(j.x - m.portal.x - 2) < 8) return ENTRAR;
  if (m.abierto && j.x > m.portal.x) return ir(vista, j, -1);
  // Lo que haya que juntar y quedó atrás.
  if (m.semillas.some((q) => q.x < j.x - 4) || (m.farol.de < 0 && j.x > m.farol.x + 14)) return ir(vista, j, -1);
  return j.x < 23 * T || !m.bichos.length ? ir(vista, j, 1) : cazar(vista, j);
};
/** Tres pisos: va, vuelve por el del medio y termina arriba. Se da vuelta donde hay espinas seguidas. */
export const porElTecho: Hace = (m) => {
  const j = m.jugadores[0];
  if (m.abierto && Math.abs(j.x - m.portal.x - 2) < 8) return ENTRAR;
  const piso = j.y > 10 * T ? 0 : j.y > 5 * T ? 1 : 2, s = piso === 1 ? -1 : 1, anda = s > 0 ? DER : IZQ, gira = (tecla: number) => tecla | (j.piso ? ACCION : 0);
  // En los huecos se da vuelta y vuelve enseguida para el otro lado.
  if (piso === 0 && j.x > 41 * T) return j.s > 0 ? (j.x > 41 * T + 4 && j.piso ? gira(IZQ) : DER) : IZQ;
  if (piso === 1 && j.x < 5 * T - 12) return j.s > 0 ? (j.x < 5 * T - 16 && j.piso ? gira(DER) : IZQ) : DER;
  // La semilla está en el piso.
  if (piso === 1 && m.semillas.length && j.s < 0 && j.x < 39 * T) return gira(0);
  const pared = piso === 2 && j.s > 0 && 24 * T - j.x - j.w < 16 && j.x < 24 * T;
  const e = m.espinas.filter((q) => (j.s > 0 ? q.y > j.y : q.y < j.y + 4) && Math.abs(q.y - j.y) < 20 && (q.x + q.w / 2 - j.x - 6) * s > 0).sort((a, b) => (a.x - b.x) * s)[0];
  const lejos = e ? (s > 0 ? e.x - j.x - j.w : j.x - e.x - e.w) : 99;
  if (e && lejos < 14 && !m.espinas.some((q) => q.y === e.y && q.x === e.x + s * T)) return anda | SALTAR;
  return e && lejos < 14 ? gira(anda) : anda | (pared ? SALTAR : 0);
};

/** Las teclas del bot `id`. */
export function compartido(m: Mundo, id: number, e: Equipo, hace: Hace): number {
  const j = m.jugadores[0], personas = m.mandos.filter((q) => !e.bots.has(q.id)), mias = m.mandos.find((q) => q.id === id)!.b;
  const suyas = personas.reduce((t, q) => t | q.b, 0), aprietan = personas.reduce((t, q) => t | (e.teclas(q.id) & q.b), 0);
  // Se para si tiran para atrás.
  const nadie = personas.every((q) => e.toco(q.id) > 1e5);
  const atras = personas.some((q) => e.teclas(q.id) & q.b & IZQ && !(hace(m) & IZQ));
  if (atras) e.tareas.set('frena', m.tick);
  // Hasta el primer obstáculo llega solo.
  if (nadie) { const va = hace(m); return va & (SALTAR | ENTRAR | ACCION) ? 0 : va & mias & ~suyas; }
  if (atras || m.tick - (e.tareas.get('frena') ?? -FRENA) < FRENA) return 0;
  let pide = hace(m);
  // Hay que saltar y eso lo hace una persona: en el piso la espera.
  if (pide & SALTAR && suyas & SALTAR && j.piso && !(aprietan & SALTAR)) return 0;
  if (pide & ACCION && suyas & ACCION && j.piso && !(aprietan & ACCION)) return 0;
  pide &= mias & ~suyas;
  if (pide & ACCION) pide = (pide & ~ACCION) | pulso(m, ACCION);
  if (pide & SALTAR && j.piso) pide = (pide & ~SALTAR) | pulso(m, SALTAR);
  if (pide & ENTRAR) pide = (pide & ~ENTRAR) | pulso(m, ENTRAR);
  return pide & (DER | IZQ | SALTAR | ENTRAR | ACCION);
}
