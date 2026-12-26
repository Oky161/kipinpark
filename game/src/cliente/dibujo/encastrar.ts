import { celdas, ladoDe } from '../../sim/encastre';
import type { Cuadro } from './cuadro';
import { anchoTexto, pintarTexto } from './fuente';
import { bajada, centro, pintarCelda, pintarOjo, pintarPozo, pintarSombra, pintarTablero } from './piezas/encastrar';

/** Tablero de encastrar: lo puesto, las piezas en el aire y dónde va a caer la propia. */
export function encastrar({ f, im, ahora, yo, color }: Cuadro): void {
  const e = f.encastre;
  if (!e) return;
  const LADO = ladoDe(e), borde = e.bocas ? 0 : 4;
  const X = (c: number) => e.x + c * LADO, Y = (c: number) => e.y + c * LADO;
  const celda = (de: number, c: number, y: number) => {
    const tono = color(de);
    return im.pieza(`celda-${tono}`, LADO, LADO, () => pintarCelda(tono), X(c), Y(y));
  };
  im.pieza('tablero', e.w * LADO + 2 * borde, e.h * LADO + borde, () => (e.bocas ? pintarPozo : pintarTablero), e.x - borde, e.y);
  const brilla = Math.floor(ahora / 60) % 2;
  for (let y = 0; y < e.h; y++) {
    const fila = e.fijas.slice(y * e.w, (y + 1) * e.w), llena = !fila.includes('0');
    [...fila].forEach((c, x) => { if (c !== '0') celda(Number(c), x, y).setAlpha(llena && brilla ? 0.35 : 1); });
  }
  if (e.bocas && f.abierto) {
    const w = anchoTexto('OK') * 2;
    im.pieza('listo', w, 24, () => pintarTexto('OK', '#ffd166', 2), e.x + (e.w * LADO - w) / 2, e.y + 6 * LADO);
  }
  const mia = f.abierto ? undefined : e.piezas.find((p) => p.id === (f.mandos.length ? p.id : yo)), d = mia ? bajada(e, mia) : 0;
  if (mia && d) for (const [a, b] of celdas(mia.forma, mia.giro)) {
    if (mia.y + b + d >= 0) im.pieza('sombra', LADO, LADO, () => pintarSombra, X(mia.x + a), Y(mia.y + b + d));
  }
  for (const p of e.piezas) {
    for (const [a, b] of celdas(p.forma, p.giro)) if (p.y + b >= 0) celda(p.id, p.x + a, p.y + b);
    const [a, b] = centro(p.forma, p.giro);
    if (p.y + b >= 0) im.pieza('ojo', 6, 6, () => pintarOjo, X(p.x + a) + LADO / 2 - 3, Y(p.y + b) + LADO / 2 - 3);
  }
}
