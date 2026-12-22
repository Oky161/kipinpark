// Los ataques del jefe. Cada uno es una función que da un paso y devuelve si terminó; el turno y los avisos los lleva `jefe.ts`.
import { JEFE, T } from '../constantes';
import { toca } from '../geometria';
import { aspirar } from './boca';
import { contacto } from './bloques';
import { paredEn } from './choques';
import { faseDe } from './cuerpo';
import { moverX } from './movimiento';
import type { Mundo } from '../mundo';
import type { Ataque, Bloque, Jefe } from '../tipos';

export const pasos = (s: number): number => Math.round(s * 60);

/** Lo que dura cada ataque, en pasos. El que embiste sigue hasta chocar. */
export const dura = (a: Ataque): number => (a.tipo === 'dispara' ? pasos(a.veces * a.cada) : a.tipo === 'suelta' ? JEFE.salto : a.tipo === 'embiste' ? Infinity : pasos(a.dura));

/** Un paso del ataque `a`. `van`: pasos desde que empezó. Devuelve si terminó antes de tiempo. */
export function atacar(w: Mundo, j: Jefe, a: Ataque, van: number): boolean {
  if (a.tipo === 'embiste') return embestir(w, j, a);
  if (a.tipo === 'flota') { flotar(j, a.mueve * T, a.vel); return false; }
  if (a.tipo === 'aspira') { aspirar(w, j, a.vel); return false; }
  if (a.tipo === 'lengua') return false;
  if (a.tipo === 'dispara') {
    const cada = pasos(a.cada), alto = a.alturas[Math.floor(van / cada) % a.alturas.length];
    if (van % cada) return false;
    const tiro = { id: w.tirados++, dir: j.dir, vel: a.vel, x: j.dir > 0 ? j.x + j.w : j.x - 8, y: j.base - alto * T + 5, w: 8, h: 6 };
    // Sale por entre los dientes.
    while (w.grietas.some((g) => toca(g, tiro))) tiro.x += tiro.dir;
    // Con el escudo contra la boca no llega a salir.
    // Aspirando pega a todos a la pared, y ahí el escudo queda un poco adentro de él.
    const sale = { ...tiro, x: tiro.x - (faseDe(j).boca ? 4 * j.dir : 0) };
    if (!w.escudos.some((e) => e.de && (toca(e, tiro) || toca(e, sale)))) w.tiros.push(tiro);
  } else if (!van) a.en.slice(w.bichos.length).forEach((k, i) => {
    const x0 = Math.round(j.x + j.w / 2 - 6), y0 = j.y + 8;
    w.bichos.push({ id: w.tick + i, x: x0, y: y0, w: 12, h: 10, dir: i % 2 ? 1 : -1, clase: 0, vuelo: { x0, y0, x1: k * T + 2, y1: j.base - 10, t: 0 } });
  });
  return false;
}

/** Va y viene alrededor de su lugar; entre un ataque y otro sigue para donde iba. */
function flotar(j: Jefe, lejos: number, vel: number): void {
  if (!lejos) return;
  j.resto += j.rumbo * vel;
  for (; Math.abs(j.resto) >= 1; j.resto -= j.rumbo) {
    j.x += j.rumbo;
    if (Math.abs(j.x - j.cero) >= lejos) { j.rumbo = Math.sign(j.cero - j.x); j.resto = 0; return; }
  }
}

/** Rueda de una pared a la otra. La caja que alguien sostiene lo frena; la que no, sale volando. */
function embestir(w: Mundo, j: Jefe, a: Ataque & { tipo: 'embiste' }): boolean {
  for (let i = 0; i < a.vel; i++) {
    const frente = { x: j.dir > 0 ? j.x + j.w : j.x - 1, y: j.y, w: 1, h: j.h };
    const cajas = w.bloques.filter((q) => toca(frente, q)), firme = cajas.find((b) => b.lado === -j.dir && b.hay >= b.pide)
      // Si ya la venía arrastrando, perdona que alguien la suelte un momento.
      ?? (j.suelto && ++j.suelto < JEFE.suelta * a.vel ? cajas[0] : undefined);
    if (firme && firme.hay >= firme.pide) j.suelto = 1;
    if (firme) {
      // Trae envión: si lo frenan cerca de la pared, arrastra a todos hasta que hay lugar para rodearlo.
      if (Math.abs(j.x - j.desde) < JEFE.frena && (i >= 2 || ceder(w, firme, j.dir))) { if (i < 2) j.x += j.dir; continue; }
      Object.assign(j, { estado: 'mareado', t: pasos(a.mareo), dura: pasos(a.mareo), suelto: 0 });
      j.pisaron.clear();
      return false;
    }
    for (const b of cajas) lanzarCaja(j, b);
    if (contraPared(w, j, j.x + j.dir)) return true;
    j.x += j.dir;
  }
  w.bichos = w.bichos.filter((b) => !toca(b, j));
  return false;
}

/** La caja retrocede un píxel con los que la sostienen, empezando por el de más atrás. */
function ceder(w: Mundo, b: Bloque, s: number): boolean {
  const fila = contacto(w, b, -s, 2).reverse().map((p) => ({ p, x: p.x }));
  // Quien va parado sobre otro ya se movió con él.
  for (const { p, x } of fila) if (p.x === x) moverX(w, p, s);
  return moverX(w, b, s);
}

/** Sale volando y vuelve a caer donde empezó. */
export function lanzarCaja(j: Jefe, b: Bloque): void { Object.assign(b, { ...j.cajas.get(b), y: -b.h, vy: 0, restoY: 0 }); }

const contraPared = (w: Mundo, j: Jefe, x: number): boolean => paredEn(w, { x, y: j.y, w: j.w, h: j.h });

/** Hasta dónde llega si va para el lado `s`. */
export function punta(w: Mundo, j: Jefe, s: number): number {
  let x = j.x;
  while (!contraPared(w, j, x + s)) x += s;
  return x;
}
