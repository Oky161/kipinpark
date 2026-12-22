// Lo que rompen o pintan las pelotas, y el bloque que rompe el casco.
import { COLORES } from '../sprites';
import { Pintor, bloque, r, tonos } from './comun';

/** `golpes`: los que le faltan. Cada uno de más es una franja clara. */
export const pintarLadrillo = (golpes: number): Pintor => (g, w, h) => {
  bloque(g, 0, 0, w - 1, h - 1, ['#d9775f', '#f0a48f', '#ad5444'], 3);
  for (let i = 1; i < golpes; i++) r(g, '#f0a48f', 3, i * 5 - 1, w - 7, 2);
};

/** Bloque agrietado: solo lo rompe quien tiene el casco. */
export const pintarGrieta: Pintor = (g, w, h) => {
  bloque(g, 0, 0, w - 1, h - 1, ['#a9b7b4', '#cfdad7', '#7f908d'], 3);
  const rajas = [[7, 1, 1, 3], [6, 4, 1, 2], [5, 6, 1, 1], [7, 5, 3, 1], [10, 6, 1, 3], [4, 7, 1, 3], [11, 9, 2, 1], [9, 9, 1, 2]];
  for (const [x, y, a, b] of rajas) r(g, '#4f6360', x, y, a, b);
};

/** Casilla de suelo del color de quien la pintó. */
export const pintarManchada = (color: number): Pintor => (g, w, h) => bloque(g, 1, 1, w - 2, h - 2, tonos(COLORES[color]), 3);
