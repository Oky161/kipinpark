// El carro y sus partes.
import { COLORES, SIGNOS, pintarEn } from '../sprites';
import { Pintor, Tonos, MADERA, METAL, bloque, r, tonos } from './comun';

/** Carro de madera, sin las ruedas. Mide lo mismo que la pieza: 48x32; los de arriba asoman por el borde. */
export const pintarCarro: Pintor = (g, w) => {
  r(g, METAL[2], 5, 25, w - 10, 2);
  bloque(g, 1, 16, w - 2, 10, MADERA, 3);
  r(g, MADERA[2], 6, 19, w - 16, 1);
  // El farolito marca el frente.
  r(g, '#ffd76a', w - 5, 18, 3, 4); r(g, '#fff3c4', w - 4, 18, 2, 2);
};

/** La nave de cada uno: un plato de 18x7 de su color, más claro que él para que se despegue. */
export const pintarNave = (color: number): Pintor => (g, w) => {
  const [base, , sombra] = tonos(COLORES[color]);
  r(g, METAL[1], 2, 0, w - 4, 1); r(g, METAL[0], 0, 1, w, 3); r(g, METAL[2], 2, 4, w - 4, 1);
  for (const x of [2, 8, 14]) r(g, base, x, 2, 2, 1);
  r(g, sombra, 5, 5, w - 10, 2);
};

/** Dónde van las ruedas del carro, de 10x10. */
export const RUEDAS = [[5, 22], [33, 22]];
