// El tablero de encastrar y sus piezas.
import { FotoEncastre, LADO, celdas } from '../../../sim/encastre';
import { COLORES } from '../sprites';
import { Pintor, METAL, TINTA, bloque, r, tonos } from './comun';

/** Fondo del tablero de encastrar, con bordes; mide 4 más que las casillas a cada lado y abajo. */
export const pintarTablero: Pintor = (g, w, h) => {
  r(g, '#264d53', 4, 0, w - 8, h - 4);
  for (let x = 4 + LADO; x < w - 4; x += LADO) r(g, '#2f5d62', x, 0, 1, h - 4);
  r(g, METAL[0], 0, 0, 4, h); r(g, METAL[0], w - 4, 0, 4, h); r(g, METAL[2], 0, h - 4, w, 4);
};

export const pintarCelda = (color: number): Pintor => (g, w, h) => bloque(g, 0, 0, w, h, tonos(COLORES[color]), 3);

export const pintarSombra: Pintor = (g, w, h) => { g.globalAlpha = 0.28; r(g, '#ffffff', 1, 1, w - 2, h - 2); g.globalAlpha = 1; };

/** El ojo del tuki, para reconocer a quién pertenece la pieza que cae. */
export const pintarOjo: Pintor = (g) => { r(g, '#ffffff', 1, 0, 4, 6); r(g, '#ffffff', 0, 1, 6, 4); r(g, TINTA, 3, 2, 2, 2); }; // 6x6

/** Casilla donde va el ojo: la que queda más al medio. */
export function centro(forma: number, giro: number): [number, number] {
  const cs = celdas(forma, giro), mx = cs.reduce((t, c) => t + c[0], 0) / cs.length, my = cs.reduce((t, c) => t + c[1], 0) / cs.length;
  return [...cs].sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0];
}

/** Cuántas casillas puede bajar una pieza hasta apoyarse en lo ya puesto. */
export function bajada(e: FotoEncastre, p: FotoEncastre['piezas'][number]): number {
  const libre = (d: number) => celdas(p.forma, p.giro).every(([a, b]) => {
    const y = p.y + b + d;
    return y < e.h && (y < 0 || e.fijas[y * e.w + p.x + a] === '0');
  });
  let d = 0;
  while (libre(d + 1)) d++;
  return d;
}
