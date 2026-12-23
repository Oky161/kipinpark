// Peligros: cañones, bichos, rayos, lo que no se toca y los troncos.
import { Pintor, METAL, PASTO, PASTO_SOMBRA, TINTA, bloque, r } from './comun';

/** Mira a la derecha; para el otro lado se espeja. */
export const pintarCanon = (apagado: boolean): Pintor => (g) => {
  if (apagado) { // el caño caído contra el piso y con la boca tapada
    bloque(g, 0, 4, 11, 12, ['#8b93a6', '#aab1c1', '#697186']);
    bloque(g, 6, 9, 8, 7, METAL); r(g, '#c3cbd8', 14, 8, 2, 8);
    return;
  }
  bloque(g, 0, 1, 11, 15, ['#e5486d', '#f27f9a', '#a82c52']);
  bloque(g, 7, 4, 9, 9, METAL); r(g, TINTA, 14, 6, 2, 5);
};

export const pintarTiro: Pintor = (g) => bloque(g, 0, 0, 8, 6, ['#ff9f43', '#ffd76a', '#d4702c']);

/** El botón con calavera, 16x6. `parte`: solo la tapa, que baja al pisarla, o solo la base. */
export const pintarProhibido = (parte?: 'tapa' | 'base'): Pintor => (g) => {
  if (parte !== 'base') bloque(g, 1, 0, 14, 5, ['#e5486d', '#f27f9a', '#a82c52']);
  if (parte !== 'tapa') r(g, TINTA, 0, 5, 16);
};

export const pintarBicho = (paso: number): Pintor => (g) => { // 12x10, mira a la derecha
  bloque(g, 0, 0, 11, 8, ['#e5486d', '#f27f9a', '#a82c52']);
  r(g, '#ffffff', 7, 2, 3, 3); r(g, TINTA, 9, 3, 1, 2);
  r(g, TINTA, 2 + paso, 8, 2, 2); r(g, TINTA, 7 - paso, 8, 2, 2);
};

/** Emisor de arriba; el de abajo es el mismo dado vuelta. */
export const pintarEmisor = (prendido: boolean): Pintor => (g) => { bloque(g, 2, 0, 12, 5, METAL); r(g, prendido ? '#ff4d6d' : METAL[2], 5, 5, 6, 2); }; // 16x7

/** Zigzag del rayo: llama a `punto` cada 2 px con la distancia recorrida y cuánto se corre del medio, de -4 a 4. */
export function zigzag(largo: number, fase: number, punto: (i: number, d: number) => void): void {
  for (let i = 0; i < largo; i += 2) { const p = (i + fase) % 16; punto(i, p < 8 ? p - 4 : 12 - p); }
}

export const pintarTronco: Pintor = (g, w, h) => { // 22 de ancho, con el corte arriba
  r(g, '#7d5748', 2, 0, w - 4, h); r(g, '#63443f', w - 6, 0, 4, h);
  bloque(g, 0, 0, w, 6, [PASTO, '#8fe0a6', PASTO_SOMBRA]);
};
