// La regla `cronometros`: cada uno frena el suyo pisando su botón, y la suma de lo que quedó tiene que entrar en un margen.
import { solapeX } from '../geometria';
import { correrDibujo } from './dibujo';
import type { Mundo } from '../mundo';
import type { Cronometro, Jugador } from '../tipos';

/** Pasos que se muestra una ronda que salió mal antes de que todo vuelva a empezar. */
export const TACHADO = 90;
/** Y los que dura después el salto de cada uno hasta su salida. */
export const REGRESO = 36;
/** Lo más que se levanta en ese salto, en píxeles. */
const ALTURA = 18;

/** ¿Lo está pisando su dueño? */
export const pisado = (w: Mundo, c: Cronometro): boolean =>
  w.presentes().some((j) => j.id === c.de && j.piso && j.y + j.h === c.y + c.h && solapeX(j, c) > 0);

/** Lo que suman, en pasos. */
export const suma = (w: Mundo): number => w.cronometros.reduce((t, c) => t + Math.max(0, c.t), 0);

export function cronometrar(w: Mundo): void {
  const regla = w.reglas.cronometros;
  if (!regla || !w.cronometros.length || w.acertaron) return;
  for (const c of w.cronometros) if (!c.casa) { const j = w.jugadores.find((q) => q.id === c.de)!; c.casa = { x: j.x, y: j.y }; }
  if (w.tachado && !--w.tachado) { w.rondas++; for (const c of w.cronometros) Object.assign(c, { t: Math.round(regla.desde * 60), frenado: false, mal: false }); }
  if (w.tachado === REGRESO) for (const c of w.cronometros) {
    c.frenado = false;
    const j = w.presentes().find((q) => q.id === c.de);
    if (j) j.regresa = { de: { x: j.x, y: j.y }, a: c.casa!, t: 0 };
  }
  for (const c of w.cronometros) {
    const pisa = pisado(w, c);
    // En cero ya no llegó: lo menos que se puede dejar es un paso.
    // Vale el momento de pisarlo: quien se quedó parado encima de una ronda a la otra tiene que bajarse y volver.
    if (!w.tachado && !c.frenado) { c.t--; if (pisa && !c.pisa && c.t > 0) c.frenado = true; }
    c.pisa = pisa;
  }
  if (w.tachado) return;
  const tope = regla.margen * 60, todos = w.cronometros.every((c) => c.frenado);
  // Se marca solo a quien falló: el que no llegó, o el que frenó tan temprano que ya solo se pasa. Si frenaron todos y es la suma la que no entra, es de todos.
  for (const c of w.cronometros) c.mal = c.frenado ? c.t >= tope : c.t <= 0;
  if (todos && !w.cronometros.some((c) => c.mal) && suma(w) >= tope) for (const c of w.cronometros) c.mal = true;
  if (w.cronometros.some((c) => c.mal)) w.tachado = TACHADO + REGRESO;
  else if (todos) w.acertaron = true;
}

/** El salto de vuelta hasta su salida, sin chocar con nada. Devuelve si está en eso. */
export function regresar(w: Mundo, j: Jugador): boolean {
  const r = j.regresa;
  if (!r) return false;
  const u = ++r.t / REGRESO, lejos = Math.hypot(r.a.x - r.de.x, r.a.y - r.de.y);
  if (u >= 1) { Object.assign(j, { ...r.a, restoX: 0, restoY: 0, vy: 0, piso: true, andando: false, buffer: 0, dir: 1, regresa: undefined }); return true; }
  const x = r.de.x + (r.a.x - r.de.x) * u, y = r.de.y + (r.a.y - r.de.y) * u - (lejos < 1 ? 0 : Math.min(ALTURA, 6 + lejos / 2)) * 4 * u * (1 - u);
  Object.assign(j, { x: Math.round(x), y: Math.round(y), restoX: 0, restoY: y - Math.round(y), vy: 0, piso: lejos < 1, andando: false, buffer: 0, coyote: 0 });
  correrDibujo(w, j, x - Math.round(x));
  return true;
}
