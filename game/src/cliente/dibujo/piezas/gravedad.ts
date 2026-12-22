// Lo que cambia para dónde se cae o empuja por el aire.
import { hex } from '../sprites';
import { Pintor, METAL, bloque, r } from './comun';

/** Zona de gravedad: teñida si está activa; apagada queda el borde punteado. Lila es liviana, gris azulada es pesada y verde azulada es invertida. */
export const TONO_GRAVEDAD = (fuerza: number) => (fuerza < 0 ? 0x2c8f86 : fuerza < 1 ? 0xa07bf0 : 0x5a6b8c);

export const pintarGravedad = (fuerza: number, activo: boolean): Pintor => (g, w, h) => {
  const c = hex(TONO_GRAVEDAD(fuerza));
  if (activo) { g.globalAlpha = 0.2; r(g, c, 0, 0, w, h); }
  g.globalAlpha = 0.7;
  if (!activo) for (let y = h - 16; y > 0; y -= 8) for (const x of [0, w - 2]) r(g, c, x, y, 2, 4);
  for (const x of [0, w - 8]) for (const y of [0, h - 2]) r(g, c, x, y, 8, 2);
  for (const x of [0, w - 2]) for (const y of [2, h - 8]) r(g, c, x, y, 2, 6);
  g.globalAlpha = 1;
};

/** Flechas de la zona, hacia arriba o hacia abajo: llama a `punto` con cada trazo. `fase`: píxeles recorridos. */
export function flechasGravedad(w: number, h: number, fuerza: number, fase: number, punto: (x: number, y: number, a: number) => void): void {
  for (let i = 0, x = 12; x < w - 6; x += 24, i++) for (let y0 = (i % 2) * 20; y0 < h; y0 += 40) {
    const largo = Math.ceil(h / 40) * 40, p = (y0 + fase) % largo, y = fuerza < 1 ? h - p : p;
    if (y < 8 || y > h - 8) continue;
    for (let k = 0; k < 3; k++) { const b = fuerza < 1 ? y + k : y - k; punto(x - k - 1, b, 1); punto(x + k, b, 1); }
  }
}

/** Marcador que da vuelta la gravedad: un aro con la flecha hacia donde se va a caer. */
export const pintarGiro = (arriba: boolean): Pintor => (g, w, h) => {
  const c = arriba ? '#2c8f86' : '#d99a36', m = Math.floor(w / 2), y0 = Math.floor(h / 2);
  g.globalAlpha = 0.22; r(g, c, 2, 2, w - 4, h - 4); g.globalAlpha = 1;
  r(g, c, 2, 0, w - 4, 2); r(g, c, 2, h - 2, w - 4, 2); r(g, c, 0, 2, 2, h - 4); r(g, c, w - 2, 2, 2, h - 4);
  for (let i = 0; i < 4; i++) r(g, c, m - i - 1, arriba ? y0 - 4 + i : y0 + 3 - i, i * 2 + 2);
  r(g, c, m - 1, arriba ? y0 : y0 - 4, 2, 4);
};

/** Impulsor que lanza a la derecha: una tabla que sube hacia ese lado. 10 de alto. */
export const pintarImpulsor: Pintor = (g, w, h) => {
  bloque(g, 0, h - 3, w, 3, METAL);
  for (let x = 1; x < w - 1; x++) { const y = h - 4 - Math.round((x / w) * 5); r(g, '#ffb3d1', x, y); r(g, '#ff7fb0', x, y + 1, 1, 2); }
  r(g, '#d9528a', w - 4, h - 6, 2, 4);
};

/** Base del ventilador que sopla hacia arriba; de costado se gira. */
export const pintarVentilador = (activo: boolean, giro: number): Pintor => (g, w) => {
  bloque(g, 0, 3, w, 5, METAL);
  for (let m = 8; m < w; m += 16) { const a = [6, 4, 2][giro]; r(g, activo ? '#7cc6ff' : METAL[1], m - a, 1, a * 2, 2); }
};
