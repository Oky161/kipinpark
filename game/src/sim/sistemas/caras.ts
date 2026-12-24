// El jefe que hay que pisar por las dos caras a la vez: arriba los derechos y abajo los que caen al revés.
import { JEFE, REBOTE } from '../constantes';
import { solapeX } from '../geometria';
import { enPuas, faseDe } from './cuerpo';
import type { Mundo } from '../mundo';
import type { Jefe, Jugador } from '../tipos';

const recibe = (j: Jefe): boolean => faseDe(j).debil === 'caras' && !j.pausa && !j.vencido && j.estado !== 'mareado';

/** Cae sobre una cara y rebota. Cuenta la primera vez: para volver a pegarle hay que hacer pie antes. */
export function pisarCara(w: Mundo, j: Jefe, p: Jugador): void {
  if (faseDe(j).debil !== 'caras' || j.vencido || p.vy * p.s < 0 || solapeX(p, j) <= 0 || enPuas(j, p)) return;
  const arriba = p.s > 0;
  if (arriba ? p.y + p.h !== j.y : p.y !== j.y + j.h) return;
  Object.assign(p, { vy: -REBOTE * p.s, restoY: 0, coyote: 0, buffer: 0, envion: 0, inercia: 0, salto: 0, piso: false });
  if (!j.caras.has(p.id)) j.caras.set(p.id, { arriba, t: recibe(j) ? w.tick : -JEFE.junto });
}

/** Los que le cayeron hace menos de un segundo. */
const frescas = (w: Mundo, j: Jefe) => [...j.caras.values()].filter((c) => w.tick - c.t < JEFE.junto);

/** Cuántos más le tienen que caer: todos los que pide, con alguien de cada lado. */
export function faltanCaras(w: Mundo, j: Jefe): number {
  if (!recibe(j)) return 0;
  const f = frescas(w, j), lados = new Set(f.map((c) => c.arriba)).size;
  return Math.max(j.pide - f.length, 2 - lados);
}

/** Al final de cada paso: ¿le dieron por las dos caras a la vez? */
export function carasJuntas(w: Mundo, j: Jefe): boolean {
  for (const p of w.jugadores) if (p.piso || p.muerto || p.dentro) j.caras.delete(p.id);
  if (!recibe(j) || faltanCaras(w, j)) return false;
  for (const c of j.caras.values()) c.t = -JEFE.junto;
  return true;
}

/** Qué cara tiene a alguien que todavía cuenta: arriba y abajo. */
export function carasPisadas(w: Mundo, j: Jefe): [boolean, boolean] {
  const f = recibe(j) ? frescas(w, j) : [];
  return [f.some((c) => c.arriba), f.some((c) => !c.arriba)];
}
