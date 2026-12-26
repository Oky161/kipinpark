// Lo que arma el lugar: suelo, rampas, lomas, nubes, el árbol del portal y los banderines.
import { CINTAS, Nivel, Rampa, SOLIDOS, T } from '../../../sim/mundo';
import { tono } from '../../tema';
import { COLORES } from '../sprites';
import { G, Pintor, Tonos, MADERA, PASTO, PASTO_SOMBRA, TIERRA, TINTA, bloque, disco, r, tonos } from './comun';

/** Pinta el suelo. `arriba`: filas que se prolongan por encima del mapa las paredes que llegan al borde. */
export function pintarTerreno(g: G, mapa: string[], arriba = 0, objetos: Nivel['objetos'] = {}): void {
  const rampas = Object.keys(objetos).filter((l) => objetos[l].tipo === 'rampa').join('');
  const es = (f: number, c: number) => SOLIDOS.includes(mapa[Math.max(0, f)]?.[c] || '#');
  // Pegado a una rampa el suelo sigue de largo, sin pasto ni puntas.
  const rampa = (f: number, c: number) => rampas.includes(mapa[f]?.[c] || '#');
  for (let f = -arriba; f < mapa.length; f++) for (let c = 0; c < mapa[0].length; c++) {
    if (!es(f, c)) continue;
    const x = c * T, y = f * T, izq = !es(f, c - 1) && !rampa(f, c - 1), der = !es(f, c + 1) && !rampa(f, c + 1);
    r(g, TIERRA, x, y, T, T);
    if (!es(f + 1, c)) r(g, '#264d53', x, y + T - 2, T, 2);
    if (f <= 0 || es(f - 1, c) || rampa(f - 1, c) || mapa[f][c] in CINTAS) continue;
    r(g, PASTO, x, y, T, 4); r(g, PASTO_SOMBRA, x, y + 4, T, 2);
    // Las puntas que dan al aire, redondeadas.
    if (izq) g.clearRect(x, y, 1, 1);
    if (der) g.clearRect(x + T - 1, y, 1, 1);
  }
  pintarRojas(g, mapa, arriba);
}

/** Las paredes que matan (`+`): rojas, con el borde claro y dientes hacia el aire. Las que llegan al borde de arriba también siguen: no se ve nada vacío encima. */
function pintarRojas(g: G, dado: string[], arriba: number): void {
  const mapa = [...Array<string>(arriba).fill(dado[0].replace(/[^+]/g, '.')), ...dado];
  const es = (f: number, c: number) => mapa[f]?.[c] === '+', aire = (f: number, c: number) => !!mapa[f]?.[c] && !es(f, c) && !SOLIDOS.includes(mapa[f][c]);
  mapa.forEach((fila, f) => [...fila].forEach((q, c) => {
    if (q !== '+') return;
    const x = c * T, y = (f - arriba) * T;
    r(g, '#c93350', x, y, T, T);
    if (aire(f - 1, c)) r(g, '#ff4d6d', x, y, T, 3);
    if (aire(f + 1, c)) r(g, '#ff4d6d', x, y + T - 3, T, 3);
    if (aire(f, c - 1)) r(g, '#ff4d6d', x, y, 3, T);
    if (aire(f, c + 1)) r(g, '#ff4d6d', x + T - 3, y, 3, T);
    for (const d of [2, 10]) {
      if (aire(f - 1, c)) r(g, '#ff9db0', x + d, y, 4);
      if (aire(f + 1, c)) r(g, '#ff9db0', x + d, y + T - 1, 4);
      if (aire(f, c - 1)) r(g, '#ff9db0', x, y + d, 1, 4);
      if (aire(f, c + 1)) r(g, '#ff9db0', x + T - 1, y + d, 1, 4);
    }
  }));
}

/** Un pedazo de suelo suelto, con pasto arriba y las puntas redondeadas. */
export const pintarSuelo: Pintor = (g, w, h) => {
  r(g, TIERRA, 0, 0, w, h); r(g, PASTO, 1, 0, w - 2); r(g, PASTO, 0, 1, w, 3); r(g, PASTO_SOMBRA, 0, 4, w, Math.min(2, h - 4));
  g.clearRect(0, 0, 1, 1); g.clearRect(w - 1, 0, 1, 1);
};

/** Cuánto baja el islote según su ancho. */
export const altoIslote = (w: number): number => Math.round(w * 0.45);
/** El islote de adorno: pasto y tierra más pálidos que los del suelo, y la base que se afina en puntas. Así se nota que no se pisa. */
export const pintarIslote: Pintor = (g, w, h) => {
  const tapa = 6, claro = '#a5dfc0', medio = '#83c6a9', tierra = '#6f9d9b', oscura = '#588487';
  for (let x = 0; x < w; x++) {
    const u = Math.abs((x + 0.5) / w * 2 - 1), punta = [0, 2, 3, 1, 4, 2][Math.floor(x / 4) % 6];
    const baja = Math.max(0, Math.round((h - tapa - 4) * (1 - u ** 1.6) ** 0.9) + (u < 0.9 ? punta : 0));
    r(g, tierra, x, tapa, 1, baja);
    // La sombra va del lado derecho y en lo más bajo, como en los personajes.
    if (x > w * 0.62) r(g, oscura, x, tapa, 1, baja); else r(g, oscura, x, tapa + Math.floor(baja * 0.7), 1, baja - Math.floor(baja * 0.7));
  }
  r(g, claro, 2, 0, w - 4); r(g, claro, 0, 1, w, 3); r(g, medio, 0, 4, w, 2); r(g, medio, 2, 6, w - 4);
  for (const x of [6, 21, 34, 52, 67]) if (x < w - 8) r(g, medio, x, 7, 4, 2);
};
/** Dónde va cada islote del nivel, en casillas. */
export const islotesDe = ({ mapa, objetos }: Nivel): { c: number; f: number; w: number }[] => mapa.flatMap((fila, f) =>
  [...fila].flatMap((q, c) => { if (objetos[q]?.tipo !== 'adorno' || fila[c - 1] === q) return []; let w = 1; while (fila[c + w] === q) w++; return [{ c, f, w }]; }));

/** Tapa de la rampa resbalosa: hielo, para que no se confunda con el pasto. */
const HIELO: Tonos = ['#a9e2ff', '#e6f7ff', '#6fb7e0'];

/** Rampa: la misma tierra y el mismo pasto que el suelo, en diagonal. La resbalosa lleva la tapa celeste. */
export const pintarRampa = ({ sube, pend, resbala }: Rampa): Pintor => (g, w, h) => {
  for (let k = 1; k <= w; k++) {
    const x = sube > 0 ? k - 1 : w - k, y = h - Math.floor(k / pend), alto = h - y;
    r(g, TIERRA, x, y, 1, alto);
    // Al pie, la tapa sigue un poco por debajo de la rampa y empalma con la del suelo.
    r(g, resbala ? HIELO[0] : PASTO, x, y, 1, pend > 1 ? 4 : 5);
    r(g, resbala ? HIELO[2] : PASTO_SOMBRA, x, y + (pend > 1 ? 4 : 5), 1, 2);
    // Brillos cortados: lo resbaloso se reconoce también sin color.
    if (resbala && (k * (3 - pend)) % 16 < 9) r(g, HIELO[1], x, y + 1, 1, 2);
  }
};

export const FONDO = { w: 512, h: 256 };

/** Una loma lisa que se repite de costado. */
export function pintarLomas(g: G, cerca: boolean): void {
  const { w, h } = FONDO, k = (Math.PI * 2) / w;
  for (let x = 0; x < w; x++) {
    const y = Math.round(cerca
      ? h - 52 + 12 * Math.sin(k * 2 * x + 1) + 5 * Math.sin(k * 3 * x)
      : h - 86 + 18 * Math.sin(k * 2 * x + 3) + 6 * Math.sin(k * 3 * x + 1));
    r(g, cerca ? tono().cerca : tono().lejos, x, y, 1, h - y);
  }
}

export const NUBE = { w: 36, h: 12 };

export const pintarNube: Pintor = (g) => { for (const [x, y, w] of [[0, 6, 36], [5, 3, 24], [10, 0, 12]]) r(g, tono().nube, x, y, w, y ? 6 : 3); };

/** Un pedazo de cielo de noche, que se repite: estrellas sueltas, unas pocas más grandes. */
export const ESTRELLAS = { w: 256, h: 128 };
export const pintarEstrellas: Pintor = (g, w, h) => {
  for (let i = 0; i < 26; i++) {
    const x = (i * 97 + 13) % (w - 2) + 1, y = (i * i * 31 + i * 17 + 7) % (h - 2) + 1, grande = i % 6 === 0;
    r(g, grande ? '#dbe7f7' : i % 2 ? '#7f97bd' : '#a9bdd4', x, y);
    if (grande) { r(g, '#5d759f', x - 1, y); r(g, '#5d759f', x + 1, y); r(g, '#5d759f', x, y - 1); r(g, '#5d759f', x, y + 1); }
  }
};

/** `color`: el de quien la tocó, o -1 si está apagada. */
export const pintarBandera = (color: number, onda: number): Pintor => (g) => { // 16x22
  const [base, , sombra]: Tonos = color >= 0 ? tonos(COLORES[color]) : ['#a9c4be', '', '#86a49f'];
  r(g, MADERA[2], 3, 0, 2, 22);
  r(g, base, 5, 1, 5, 7); r(g, base, 10, 1 + onda, 4, 7); r(g, sombra, 5, 7, 5); r(g, sombra, 10, 7 + onda, 4);
};

/** Dónde va el árbol del portal respecto de la casilla del portal. */
export const ARBOL = { x: -12, y: -16, w: 40, h: 48 };

export const pintarArbol = (abierto: boolean): Pintor => (g) => {
  r(g, '#7d5748', 6, 14, 28, 34); r(g, '#63443f', 30, 14, 4, 34);
  const hueco = (c: string, m: number) => { disco(g, c, 20, 30, 10 - m, 8 - m); r(g, c, 10 + m, 30, 20 - m * 2, 18); };
  hueco(abierto ? '#ffd76a' : TINTA, 0);
  if (abierto) hueco('#fff3c4', 4);
  bloque(g, 0, 4, 40, 14, [PASTO, '#8fe0a6', PASTO_SOMBRA], 4); bloque(g, 8, 0, 24, 8, [PASTO, '#8fe0a6', PASTO]);
};

/** El portón que cierra el hueco del árbol mientras falten semillas: dónde va cada hoja, respecto del árbol. */
export const HOJA = { x: 10, y: 22, w: 10, h: 26 };
/** Una hoja del portón, con la bisagra a la izquierda. La otra es la misma, espejada. */
export const pintarHoja: Pintor = (g) => {
  for (let x = 0; x < 10; x++) { // sigue la curva del hueco
    const y = 8 - Math.round(8 * Math.sqrt(1 - ((9.5 - x) / 10.4) ** 2));
    r(g, MADERA[0], x, y, 1, 26 - y); r(g, MADERA[1], x, y);
  }
  r(g, MADERA[2], 9, 0, 1, 26); r(g, MADERA[2], 0, 24, 10, 2);
};
/** El hueco de una semilla: lleno, o vacío con el borde del color de quien la tiene que juntar. */
export const pintarHueco = (lleno: boolean, borde = MADERA[2]): Pintor => (g, w) => {
  r(g, lleno ? '#ff9f43' : borde, 1, 0, w - 2, w); r(g, lleno ? '#ff9f43' : borde, 0, 1, w, w - 2);
  if (lleno) { r(g, '#ffd76a', 1, 1, 1, w - 3); r(g, '#3d8f56', w >> 1, 0, 1, 1); } else r(g, '#4b3437', 1, 1, w - 2, w - 2);
};
/** El portón cuando son muchas: un vidrio con su curva que se llena de abajo hacia arriba. `llena`, los píxeles ya llenos de `RELLENO`. */
export const RELLENO = 22;
export const pintarRelleno = (llena: number): Pintor => (g) => {
  for (let x = 2; x < 18; x++) {
    const y = 10 - Math.round(8 * Math.sqrt(1 - ((9.5 - x) / 9.2) ** 2)), tope = Math.max(y, 24 - llena);
    r(g, '#2c2233', x, y, 1, 24 - y);
    if (tope < 24) { r(g, '#ff9f43', x, tope, 1, 24 - tope); r(g, '#ffd76a', x, tope); }
  }
};
/** El fondo claro de la semilla que va en la copa: quieta y en su cartel, no se confunde con una por juntar. */
export const pintarCartelSemilla: Pintor = (g) => { r(g, '#fff3d6', 2, 0, 10, 14); r(g, '#fff3d6', 0, 2, 14, 10); };
/** Dónde va el hueco `i` de `n`, desde el medio del portón y desde su borde de arriba, y cuánto mide. Con más de 25 no entran. */
export const MAX_HUECOS = 25;
export function hueco(i: number, n: number): { x: number; y: number; w: number } {
  if (n > 12) { const filas = Math.ceil(n / 5), fila = Math.floor(i / 5), hay = Math.min(5, n - fila * 5); return { x: ((i % 5) - (hay - 1) / 2) * 3.8 - 1.5, y: 15 + (fila - (filas - 1) / 2) * 4 - 1.5, w: 3 }; }
  const w = n > 8 ? 4 : 5, cols = n > 8 ? 4 : n > 1 ? 2 : 1, filas = Math.ceil(n / cols), fila = Math.floor(i / cols), hay = Math.min(cols, n - fila * cols), paso = w + 1;
  const x = ((i % cols) - (hay - 1) / 2) * (n > 8 ? paso - 0.5 : 9) - w / 2;
  return { x, y: 15 + (fila - (filas - 1) / 2) * paso - w / 2, w };
}
/** El árbol entero, con el portón por la mitad si hace falta: `abre`, de 0 a 1. Para los ejemplos. */
export const pintarPuerta = (total: number, van: number, abre: number): Pintor => (g, w, h) => {
  pintarArbol(false)(g, w, h);
  const ancho = 1 - 0.8 * abre;
  g.save(); g.translate(HOJA.x, HOJA.y); g.scale(ancho, 1); pintarHoja(g, HOJA.w, HOJA.h); g.restore();
  g.save(); g.translate(HOJA.x + HOJA.w * 2, HOJA.y); g.scale(-ancho, 1); pintarHoja(g, HOJA.w, HOJA.h); g.restore();
  for (let i = 0; i < total && !abre; i++) {
    const q = hueco(i, total);
    g.save(); g.translate(HOJA.x + HOJA.w + Math.round(q.x), HOJA.y + Math.round(q.y)); pintarHueco(i < van)(g, q.w, q.w); g.restore();
  }
};
