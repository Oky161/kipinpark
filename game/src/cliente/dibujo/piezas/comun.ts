// Pintores del mundo, por familias. Sin Phaser: los usan el nivel, el menú y las miniaturas.
// Línea minimalista: una silueta clara y hasta tres tonos por pieza (base, luz arriba, sombra abajo). Sin texturas ni contornos.
import { hex, mezclar } from '../sprites';

export type G = CanvasRenderingContext2D;
export type Pintor = (g: G, w: number, h: number) => void;
export const TINTA = '#1b1730';
export const r = (g: G, c: string, x: number, y: number, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const disco = (g: G, c: string, x: number, y: number, rx: number, ry = rx) => {
  for (let b = -ry; b <= ry; b++) {
    const a = Math.round(rx * Math.sqrt(Math.max(0, 1 - (b * b) / ((ry + 0.4) * (ry + 0.4)))));
    r(g, c, x - a, y + b, a * 2, 1);
  }
};
export type Tonos = [base: string, luz: string, sombra: string];
/** La forma de casi todo: bloque sin las esquinas, con luz arriba y sombra abajo. */
export const bloque = (g: G, x: number, y: number, w: number, h: number, [base, luz, sombra]: Tonos, pie = 2) => {
  r(g, base, x, y + 1, w, h - 2);
  r(g, luz, x + 1, y, w - 2); r(g, sombra, x + 1, y + h - 1, w - 2);
  r(g, sombra, x, y + h - pie, w, pie - 1);
};
export const tonos = (c: number): Tonos => [hex(c), mezclar(hex(c), '#ffffff', 0.35), mezclar(hex(c), TINTA, 0.28)];
export const MADERA: Tonos = ['#b98a60', '#d3a87c', '#8d6249'], METAL: Tonos = ['#5a6b8c', '#8496b5', '#414e6b'];
export const TIERRA = '#2f5d62', PASTO = '#63c98a', PASTO_SOMBRA = '#3d8f6d';
