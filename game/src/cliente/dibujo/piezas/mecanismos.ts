// Mecanismos: lo que se pisa, se empuja, se abre o se mueve.
import { COLORES } from '../sprites';
import { Pintor, MADERA, METAL, PASTO, PASTO_SOMBRA, TIERRA, bloque, r, tonos } from './comun';

export const pintarCompuerta: Pintor = (g, w, h) => {
  bloque(g, 3, 0, w - 6, h, ['#a07bf0', '#c3abfa', '#7a56c9']);
  for (let y = h - 9; y > 0; y -= 16) r(g, '#7a56c9', 6, y, w - 12, 2);
};

/** Mide 2 más que la zona y 8 de alto. */
export const pintarBoton = (activo: boolean, fijo: boolean): Pintor => (g, w, h) => {
  const alto = activo ? 3 : 6;
  bloque(g, 3, h - alto, w - 6, alto + 1, activo ? ['#4cb87a', '#7fdb95', '#318a5d'] : ['#ff8a5c', '#ffb08f', '#d4653c']);
  r(g, METAL[2], 1, h - 1, w - 2);
  // Con dos topes a los costados, queda apretado para siempre.
  if (fijo) for (const x of [0, w - 3]) r(g, activo ? '#ffd76a' : METAL[0], x, h - 6, 3, 6);
};

/** Cajón. Con `color`, es del único que lo empuja. */
export const pintarCajon = (color = -1): Pintor => (g, w, h) => {
  const t = color < 0 ? MADERA : tonos(COLORES[color]);
  bloque(g, 0, 0, w, h, t, 3);
  if (color < 0) for (const y of [Math.round(h / 3), Math.round((h * 2) / 3)]) r(g, t[2], 3, y, w - 6);
  else r(g, '#ffffff66', 3, 3, w - 6, h - 8);
};

export const pintarAscensor = (traba: boolean, trabado: boolean): Pintor => (g, w, h) => {
  bloque(g, 0, 0, w, h, ['#4cc4af', '#8fe6d6', '#2c8f86'], 3);
  // Con dos trabas a los costados, se queda arriba al llegar.
  if (traba) for (const x of [3, w - 7]) r(g, trabado ? '#ffd76a' : '#1d625c', x, 2, 4, 3);
};

export const pintarPuente = (firme: boolean): Pintor => (g, w, h) => {
  if (firme) { bloque(g, 0, 0, w, h, ['#7cc6ff', '#b5dfff', '#4f98dc']); for (let x = 16; x < w; x += 16) r(g, '#4f98dc', x, 1, 1, h - 2); }
  else for (let x = 2; x < w; x += 8) r(g, '#4f98dc', x, 0, 4, 2);
};

export const pintarPlataforma: Pintor = (g, w, h) => bloque(g, 0, 0, w, h, ['#ffd76a', '#ffe9a8', '#d99a36'], 3);

export const pintarPiso = (aviso: boolean): Pintor => (g, w, h) => {
  bloque(g, 0, 0, w - 1, h, aviso ? ['#ff9f43', '#ffc58a', '#d4702c'] : ['#dfc091', '#f0dab4', '#b8926a']);
  r(g, aviso ? '#d4702c' : '#b8926a', 7, 1, 1, 3);
};

export const pintarLosa: Pintor = (g, w, h) => { r(g, TIERRA, 0, 0, w, h); r(g, '#264d53', 0, h - 2, w, 2); };

/** Piso que se traspasa desde abajo: una franja de pasto fina, sin tierra, con flecos. */
export const pintarPasable: Pintor = (g, w) => { // 16x8
  r(g, PASTO, 0, 0, w, 4); r(g, PASTO_SOMBRA, 0, 4, w);
  for (let x = 2; x < w; x += 8) r(g, PASTO_SOMBRA, x, 5, 4, 2);
};

/** Los puntos de la cinta. Van aparte porque se mueven. */
export const PUNTO = { lado: 2, cada: 8, color: 0xffd76a };
export const pintarCinta: Pintor = (g, w) => { r(g, METAL[0], 0, 0, w, 6); r(g, METAL[2], 0, 5, w, 2); };

export const pintarHongo: Pintor = (g) => { // 16x10
  r(g, '#fff7e6', 5, 5, 6, 5); r(g, '#e0cba8', 9, 5, 2, 5);
  bloque(g, 1, 1, 14, 5, ['#ff7fb0', '#ffb3d1', '#d9528a']);
};

export const pintarMarco = (a: string): Pintor => (g, w, h) => {
  const [base] = tonos(a === 'grande' ? 0xff8a5c : a === 'chico' ? 0x7cc6ff : 0x8ccb3f);
  g.globalAlpha = 0.25; r(g, base, 2, 2, w - 4, h - 2); g.globalAlpha = 1;
  r(g, base, 0, 1, 2, h - 1); r(g, base, w - 2, 1, 2, h - 1); r(g, base, 1, 0, w - 2, 2);
};
