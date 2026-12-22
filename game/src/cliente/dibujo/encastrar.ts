import { LADO, celdas } from '../../sim/encastre';
import type { Cuadro } from './cuadro';
import { bajada, centro, pintarCelda, pintarOjo, pintarSombra, pintarTablero } from './piezas/encastrar';

/** Tablero de encastrar: lo puesto, las piezas en el aire y dónde va a caer la propia. */
export function encastrar({ f, im, ahora, yo, color }: Cuadro): void {
  const e = f.encastre;
  if (!e) return;
  const X = (c: number) => e.x + c * LADO, Y = (c: number) => e.y + c * LADO;
  const celda = (de: number, c: number, y: number) => {
    const tono = color(de);
    return im.pieza(`celda-${tono}`, LADO, LADO, () => pintarCelda(tono), X(c), Y(y));
  };
  im.pieza('tablero', e.w * LADO + 8, e.h * LADO + 4, () => pintarTablero, e.x - 4, e.y);
  const brilla = Math.floor(ahora / 60) % 2;
  for (let y = 0; y < e.h; y++) {
    const fila = e.fijas.slice(y * e.w, (y + 1) * e.w), llena = !fila.includes('0');
    [...fila].forEach((c, x) => { if (c !== '0') celda(Number(c), x, y).setAlpha(llena && brilla ? 0.35 : 1); });
  }
  const mia = e.piezas.find((p) => p.id === (f.mandos.length ? p.id : yo)), d = mia ? bajada(e, mia) : 0;
  if (mia && d) for (const [a, b] of celdas(mia.forma, mia.giro)) {
    if (mia.y + b + d >= 0) im.pieza('sombra', LADO, LADO, () => pintarSombra, X(mia.x + a), Y(mia.y + b + d));
  }
  for (const p of e.piezas) {
    for (const [a, b] of celdas(p.forma, p.giro)) if (p.y + b >= 0) celda(p.id, p.x + a, p.y + b);
    const [a, b] = centro(p.forma, p.giro);
    if (p.y + b >= 0) im.pieza('ojo', 6, 6, () => pintarOjo, X(p.x + a) + 3, Y(p.y + b) + 3);
  }
}
