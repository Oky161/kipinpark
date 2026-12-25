// Mecanismos: lo que se pisa, se empuja, se abre o se mueve.
import { COLORES } from '../sprites';
import { Pintor, MADERA, METAL, PASTO, PASTO_SOMBRA, TIERRA, bloque, r, tonos } from './comun';

export const pintarCompuerta: Pintor = (g, w, h) => {
  bloque(g, 3, 0, w - 6, h, ['#a07bf0', '#c3abfa', '#7a56c9']);
  for (let y = h - 9; y > 0; y -= 16) r(g, '#7a56c9', 6, y, w - 12, 2);
};

/** La tapa del botón: mide 4 menos que la zona y, sin nadie, `TAPA` de alto. Se dibuja más baja cuanto más apretado. */
export const TAPA = 6;
/** `suma`: la del que agrega segundos, del color del reloj. */
export const pintarTapa = (activo: boolean, suma = false): Pintor => (g, w, h) => bloque(g, 0, 0, w, h + 1, activo ? ['#4cb87a', '#7fdb95', '#318a5d'] : suma ? ['#ffd76a', '#ffeaa8', '#d9a93a'] : ['#ff8a5c', '#ffb08f', '#d4653c']);
/** La tapa del botón de un cronómetro: del color de su dueño. */
export const pintarTapaDe = (color: number): Pintor => (g, w, h) => bloque(g, 0, 0, w, h + 1, tonos(COLORES[color]));
/** La tapa del botón que agranda (1) o achica (-1) de a poco. Los mismos colores que los marcos de tamaño. */
const TONOS_MEDIDA = (s: number): [string, string, string] => (s > 0 ? ['#ff9f43', '#ffc58a', '#d4702c'] : ['#5cb8ff', '#a9dcff', '#3a86c9']);
export const pintarTapaMedida = (s: number): Pintor => (g, w, h) => bloque(g, 0, 0, w, h + 1, TONOS_MEDIDA(s));
/** Lo que hace, flotando arriba: un `+` o un `-` de su color. */
export const pintarSigno = (s: number): Pintor => (g, w, h) => {
  const [medio, claro, oscuro] = TONOS_MEDIDA(s), y = h / 2 - 2;
  if (s > 0) r(g, medio, w / 2 - 2, 0, 4, h);
  r(g, medio, 0, y, w, 4); r(g, claro, s > 0 ? w / 2 - 2 : 0, s > 0 ? 0 : y, s > 0 ? 4 : w, 1); r(g, oscuro, s > 0 ? w / 2 - 2 : 0, s > 0 ? h - 1 : y + 3, s > 0 ? 4 : w, 1);
};
/** El marco donde va una cuenta. */
export const pintarVisor = (borde: string): Pintor => (g, w, h) => {
  r(g, borde, 1, 0, w - 2, h); r(g, borde, 0, 1, w, h - 2);
  r(g, '#1b1730', 1, 1, w - 2, h - 2);
};
/** Alto de la tapa según cuántos de los que pide lo pisan: con la mitad, baja la mitad. */
export const altoDeTapa = (hay: number, pide: number, activo: boolean): number => TAPA - (TAPA - 2) * (activo ? 1 : Math.min(1, hay / pide));
/** La base. Mide 2 más que la zona y 8 de alto. */
export const pintarBase = (activo: boolean, fijo: boolean): Pintor => (g, w, h) => {
  r(g, METAL[2], 1, h - 1, w - 2);
  // Con dos topes a los costados, queda apretado para siempre.
  if (fijo) for (const x of [0, w - 3]) r(g, activo ? '#ffd76a' : METAL[0], x, h - 6, 3, 6);
};

/** Cajón. Con `color`, es del único que lo empuja; `liso`, sin tablas: ahí van los ojos. */
export const pintarCajon = (color = -1, liso = false): Pintor => (g, w, h) => {
  const t = color < 0 ? MADERA : tonos(COLORES[color]);
  bloque(g, 0, 0, w, h, t, 3);
  if (liso) return;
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

/** `vuelve`: el de madera, que se arma de nuevo. El que se cae una sola vez es de piedra, ya partida y con las puntas comidas. */
export const pintarPiso = (aviso: boolean, vuelve = true): Pintor => (g, w, h) => {
  if (!vuelve) {
    const [medio, claro, sombra] = aviso ? ['#ff9f43', '#ffc58a', '#d4702c'] : ['#8d9bb0', '#b9c4d3', '#64718a'];
    r(g, medio, 0, 0, w - 1, h - 2); r(g, claro, 0, 0, w - 1, 1);
    // Abajo, tres puntas de distinto largo; la grieta la parte en dos.
    r(g, sombra, 1, h - 2, 5, 1); r(g, sombra, 2, h - 1, 2, 1); r(g, sombra, 9, h - 2, 5, 1); r(g, sombra, 11, h - 1, 2, 1);
    r(g, sombra, 7, 0, 1, 2); r(g, sombra, 6, 2, 1, 1); r(g, sombra, 7, 3, 1, 1);
    return;
  }
  bloque(g, 0, 0, w - 1, h, aviso ? ['#ff9f43', '#ffc58a', '#d4702c'] : ['#dfc091', '#f0dab4', '#b8926a']);
  r(g, aviso ? '#d4702c' : '#b8926a', 7, 1, 1, 3);
};

/** El piso roto, en tres pedazos de 5 de ancho. */
export const pintarTrozo = (i: number, vuelve = true): Pintor => (g) => { g.save(); g.translate(-5 * i, 0); pintarPiso(false, vuelve)(g, 16, 6); g.restore(); };
/** Dónde está el pedazo `i` cuando pasó `t` (de 0 a 1) de lo que tarda en volver: primero caen; al final suben y encajan. `null`: no se ve. */
export function trozo(i: number, t: number): { x: number; y: number; giro: number; alfa: number } | null {
  const cae = t / 0.24, lado = i - 1;
  if (cae < 1) return { x: lado * 5 * cae, y: 34 * cae * cae, giro: (lado || 0.4) * 50 * cae, alfa: 1 - cae * cae };
  // El del medio llega primero y los de los costados se le suman.
  const sube = Math.min(1, (t - 0.5 - Math.abs(lado) * 0.08 - (lado > 0 ? 0.08 : 0)) / 0.34);
  if (sube <= 0) return null;
  const falta = (1 - sube) ** 2;
  return { x: lado * 7 * falta, y: 24 * falta, giro: (lado || -0.5) * 60 * falta, alfa: 0.35 + 0.55 * sube };
}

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
