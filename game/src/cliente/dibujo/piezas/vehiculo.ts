// El carro y sus partes.
import { SIGNOS, pintarEn } from '../sprites';
import { Pintor, Tonos, MADERA, METAL, bloque, r } from './comun';

/** Carro de madera, sin las ruedas. Mide lo mismo que la pieza: 48x32; los de arriba asoman por el borde. */
export const pintarCarro: Pintor = (g, w) => {
  r(g, METAL[2], 5, 25, w - 10, 2);
  bloque(g, 1, 16, w - 2, 10, MADERA, 3);
  r(g, MADERA[2], 6, 19, w - 16, 1);
  // El farolito marca el frente.
  r(g, '#ffd76a', w - 5, 18, 3, 4); r(g, '#fff3c4', w - 4, 18, 2, 2);
};

/** Dónde van las ruedas del carro, de 10x10. */
export const RUEDAS = [[5, 22], [33, 22]];
