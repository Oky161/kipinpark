// Pintores de Doble Cara y de El Tragón. El Tragón mira a la derecha y Doble Cara no mira a ningún lado.
import { disco, Pintor, r, TINTA, Tonos } from './comun';
import { JEFE } from '../../../sim/constantes';
import type { Animo } from './jefe';

const CLARO = '#eef2f6', AMARILLO = '#ffd76a', FAUCES = '#3a1f63', CARNE = '#e5486d', CARNE_LUZ = '#f28aa0', CARNE_SOMBRA = '#a93253', MARFIL = '#fff3cf', RAJADURA = '#b98a60';
const VERDE: Tonos = ['#3fae9f', '#7fd3c6', '#2b7c74'], LILA: Tonos = ['#a98be0', '#cbb8f0', '#7a5fb3'];
const PALIDAS: [Tonos, Tonos] = [['#8fbdb6', '#b4d6d1', '#6b9690'], ['#bfb1da', '#d9cfec', '#9485b3']];
/** Los del monstruo de la niebla: `P`, `p` y `q` de los sprites. */
const VIOLETA: Tonos = ['#6b3fa0', '#a56be0', '#3a1f63'], DESMAYO: Tonos = ['#8d74a8', '#b7a3cc', '#64507c'];
/** Cuánto ocupan las púas de los costados de Doble Cara. */
const FILO = JEFE.filo;

/** Media Doble Cara, la de arriba. La de abajo es la misma dada vuelta. `lista`: ya le cayeron encima. */
export const pintarCara = (animo: Animo, arriba: boolean, lista: boolean): Pintor => (g, w, h) => {
  const mareado = animo === 'mareado', [base, luz, sombra] = mareado ? PALIDAS[arriba ? 0 : 1] : arriba ? VERDE : LILA;
  if (!arriba) { g.translate(0, h); g.scale(1, -1); }
  r(g, base, FILO, 0, w - FILO * 2, h); r(g, luz, FILO, 0, w - FILO * 2, 4);
  // Los costados matan: púas del rojo de los rayos, que se esconden cuando no lastiman.
  if (!mareado) for (let y = 0; y < h; y += 8) for (let i = 0; i < 3; i++) {
    r(g, CARNE, FILO - 1 - i * 2, y + i, 2, 8 - i * 2); r(g, CARNE, w - FILO - 1 + i * 2, y + i, 2, 8 - i * 2);
  }
  const m = w / 2;
  for (const s of [-1, 1]) {
    const x = m + s * 17;
    if (mareado) for (let i = 0; i < 7; i++) { r(g, TINTA, x - 4 + i, 8 + i, 2, 1); r(g, TINTA, x + 2 - i, 8 + i, 2, 1); }
    else if (lista) r(g, TINTA, x - 6, 11, 12, 2);
    else {
      disco(g, CLARO, x, 11, 6, animo === 'bravo' ? 4 : 5); disco(g, TINTA, x, 11, 2, 3);
      if (animo === 'bravo') r(g, sombra, x - 7, 5, 14, 3);
    }
  }
  r(g, TINTA, m - (animo === 'calmo' ? 4 : 6), 13, animo === 'calmo' ? 8 : 12, animo === 'calmo' ? 2 : 3);
};

/** El cuerpo de El Tragón. La boca va del renglón `y` y mide `alto`; `abre`: cuánto, de 0 a 1. */
export const pintarTragon = (animo: Animo, y: number, alto: number, abre: number): Pintor => (g, w, h) => {
  const [base, luz, sombra] = animo === 'mareado' ? DESMAYO : VIOLETA;
  // El mismo borde ondulado que tiene en la niebla.
  for (let f = 0; f < h; f++) {
    const x = Math.round(w - 4 + 3 * Math.sin((f / 32) * Math.PI));
    r(g, base, 0, f, x); r(g, luz, x - 5, f, 3);
  }
  const ojos = Math.max(16, y - 26);
  for (const x of [w - 42, w - 17]) {
    if (animo === 'mareado') { for (let i = 0; i < 8; i++) { r(g, TINTA, x - 4 + i, ojos - 4 + i, 2, 1); r(g, TINTA, x + 3 - i, ojos - 4 + i, 2, 1); } continue; }
    disco(g, AMARILLO, x, ojos, 9, animo === 'bravo' ? 6 : 8); disco(g, TINTA, x + 3, ojos, 3, animo === 'bravo' ? 4 : 5);
    if (animo === 'bravo') r(g, sombra, x - 10, ojos - 9, 20, 4);
  }
  // Cerrada queda una raya, con los dientes encajados.
  const abierto = Math.max(10, Math.round(alto * abre)), y0 = Math.round(y + (alto - abierto) / 2), x0 = 8;
  r(g, sombra, x0 - 3, y0 - 3, w - x0 + 3, abierto + 6);
  r(g, FAUCES, x0, y0, w - x0, abierto);
  for (let x = x0 + 2, i = 0; x < w - 8; x += 9, i++) for (let k = 0; k < 6; k++) {
    if (abre > 0.3 || !(i % 2)) r(g, CLARO, x + Math.floor(k / 2), y0 + k, 8 - Math.floor(k / 2) * 2, 1);
    if (abre > 0.3 || i % 2) r(g, CLARO, x + Math.floor(k / 2), y0 + abierto - 1 - k, 8 - Math.floor(k / 2) * 2, 1);
  }
};

/** Un diente flojo: se rompe con el casco. */
export const pintarDiente: Pintor = (g, w, h) => {
  for (let x = 0; x < w; x++) { const q = Math.floor(x * 0.25); r(g, MARFIL, x, 1 + q, 1, h - 2 - q * 2); r(g, RAJADURA, x, h - 3 - q, 1, 2); }
  // La rajadura, como en los bloques que se rompen.
  for (const [x, y] of [[4, 3], [5, 5], [7, 7], [6, 9], [8, 11]]) r(g, RAJADURA, x, y, 2, 2);
};

/** Lo que une al diente con la boca. */
export const pintarEncia: Pintor = (g, w, h) => { r(g, CARNE, 0, 0, w, h); r(g, CARNE_LUZ, 0, 0, w, 2); r(g, CARNE_SOMBRA, 0, h - 2, w, 2); };

/** La lengua: se camina por arriba. */
export const pintarLengua: Pintor = (g, w, h) => {
  r(g, CARNE, 0, 0, w - 3, h); r(g, CARNE, w - 3, 2, 3, h - 4);
  r(g, CARNE_LUZ, 0, 0, w - 4, 3); r(g, CARNE_SOMBRA, 0, h - 3, w - 4, 3);
};
