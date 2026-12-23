// "Un personaje para todos": aprieta solo sus teclas y espera las que son de las personas.
import type { Mundo } from '../sim/mundo';
import { cazar, ir, pulso } from './andar';
import { DER, ENTRAR, Equipo, IZQ, SALTAR, T } from './equipo';

/** Pasos que espera después de que una persona tira para atrás. */
const FRENA = 25;

/** Lo que haría falta apretar ahora, con saltar siempre a la vista. */
function hace(m: Mundo): number {
  const j = m.jugadores[0], vista = Object.create(m, { tick: { value: m.tick | 1 } }) as Mundo;
  if (m.abierto && Math.abs(j.x - m.portal.x - 2) < 8) return ENTRAR;
  if (m.abierto && j.x > m.portal.x) return ir(vista, j, -1);
  // Lo que haya que juntar y quedó atrás.
  if (m.semillas.some((q) => q.x < j.x - 4) || (m.farol.de < 0 && j.x > m.farol.x + 14)) return ir(vista, j, -1);
  return j.x < 23 * T || !m.bichos.length ? ir(vista, j, 1) : cazar(vista, j);
}

/** Las teclas del bot `id`. */
export function compartido(m: Mundo, id: number, e: Equipo): number {
  const j = m.jugadores[0], personas = m.mandos.filter((q) => !e.bots.has(q.id)), mias = m.mandos.find((q) => q.id === id)!.b;
  const suyas = personas.reduce((t, q) => t | q.b, 0), aprietan = personas.reduce((t, q) => t | (e.teclas(q.id) & q.b), 0);
  // Se para si tiran para atrás.
  const nadie = personas.every((q) => e.toco(q.id) > 1e5);
  const atras = personas.some((q) => e.teclas(q.id) & q.b & IZQ && !(hace(m) & IZQ));
  if (atras) e.tareas.set('frena', m.tick);
  // Hasta el primer obstáculo llega solo.
  if (nadie) { const va = hace(m); return va & (SALTAR | ENTRAR) ? 0 : va & mias & ~suyas; }
  if (atras || m.tick - (e.tareas.get('frena') ?? -FRENA) < FRENA) return 0;
  let pide = hace(m);
  // Hay que saltar y eso lo hace una persona: en el piso la espera.
  if (pide & SALTAR && suyas & SALTAR && j.piso && !(aprietan & SALTAR)) return 0;
  pide &= mias & ~suyas;
  if (pide & SALTAR && j.piso) pide = (pide & ~SALTAR) | pulso(m, SALTAR);
  if (pide & ENTRAR) pide = (pide & ~ENTRAR) | pulso(m, ENTRAR);
  return pide & (DER | IZQ | SALTAR | ENTRAR);
}
