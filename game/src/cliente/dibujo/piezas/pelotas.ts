// Lo que rompen o pintan las pelotas, y el bloque que rompe el casco.
import { Nivel, T } from '../../../sim/mundo';
import type { ColorLadrillo } from '../../../sim/tipos';
import { COLORES } from '../sprites';
import { Pintor, bloque, r, tonos } from './comun';

const TONOS: Record<ColorLadrillo, [string, string, string]> = {
  azul: ['#5b9be0', '#93c2f2', '#3f74b3'], rojo: ['#d9775f', '#f0a48f', '#ad5444'], amarillo: ['#e8bd3c', '#f7dc85', '#b98f22'], verde: ['#6fbf6a', '#a5dd9f', '#4b9350'],
};
/** `golpes`: los que le faltan. Cada uno de más es una franja clara. Con `apura` lleva un signo de admiración. */
export const pintarLadrillo = (golpes: number, color: ColorLadrillo = 'rojo', apura = false): Pintor => (g, w, h) => {
  bloque(g, 0, 0, w - 1, h - 1, TONOS[color], 3);
  for (let i = 1; i < golpes; i++) r(g, TONOS[color][1], 3, i * 5 - 1, w - 7, 2);
  if (apura) { r(g, '#fff6e0', w / 2 - 2, 3, 3, 5); r(g, '#fff6e0', w / 2 - 2, 10, 3, 2); }
};
/** De qué color es el de esa casilla y si apura: no viaja en la foto, lo dice el nivel. */
export function ladrilloDe(n: Nivel, x: number, y: number): { color?: ColorLadrillo; apura?: boolean } {
  const o = n.objetos[n.mapa[y / T]?.[x / T]];
  return o?.tipo === 'ladrillo' ? o : {};
}

/** Bloque agrietado: solo lo rompe quien tiene el casco. */
export const pintarGrieta: Pintor = (g, w, h) => {
  bloque(g, 0, 0, w - 1, h - 1, ['#a9b7b4', '#cfdad7', '#7f908d'], 3);
  const rajas = [[7, 1, 1, 3], [6, 4, 1, 2], [5, 6, 1, 1], [7, 5, 3, 1], [10, 6, 1, 3], [4, 7, 1, 3], [11, 9, 2, 1], [9, 9, 1, 2]];
  for (const [x, y, a, b] of rajas) r(g, '#4f6360', x, y, a, b);
};

/** Casilla de suelo del color de quien la pintó. */
export const pintarManchada = (color: number): Pintor => (g, w, h) => bloque(g, 1, 1, w - 2, h - 2, tonos(COLORES[color]), 3);
