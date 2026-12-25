// La regla `cronometros`: cada uno frena el suyo pisando su botón, y la suma de lo que quedó tiene que entrar en un margen.
import { solapeX } from '../geometria';
import type { Mundo } from '../mundo';
import type { Cronometro } from '../tipos';

/** Pasos que se muestra una ronda que salió mal antes de que todo vuelva a empezar. */
export const TACHADO = 90;

/** ¿Lo está pisando su dueño? */
export const pisado = (w: Mundo, c: Cronometro): boolean =>
  w.presentes().some((j) => j.id === c.de && j.piso && j.y + j.h === c.y + c.h && solapeX(j, c) > 0);

/** Lo que suman, en pasos. */
export const suma = (w: Mundo): number => w.cronometros.reduce((t, c) => t + Math.max(0, c.t), 0);

export function cronometrar(w: Mundo): void {
  const regla = w.reglas.cronometros;
  if (!regla || !w.cronometros.length || w.acertaron) return;
  if (w.tachado && !--w.tachado) { w.rondas++; for (const c of w.cronometros) Object.assign(c, { t: Math.round(regla.desde * 60), frenado: false }); }
  for (const c of w.cronometros) {
    const pisa = pisado(w, c);
    // Vale el momento de pisarlo: quien se quedó parado encima de una ronda a la otra tiene que bajarse y volver.
    if (!w.tachado && !c.frenado) { c.t--; if (pisa && !c.pisa) c.frenado = true; }
    c.pisa = pisa;
  }
  if (w.tachado) return;
  const tope = regla.margen * 60, frenados = w.cronometros.filter((c) => c.frenado);
  // Con lo ya frenado pasado del margen no hay nada que esperar.
  if (w.cronometros.some((c) => c.t <= 0) || frenados.reduce((t, c) => t + c.t, 0) >= tope) w.tachado = TACHADO;
  else if (frenados.length === w.cronometros.length) w.acertaron = true;
}
