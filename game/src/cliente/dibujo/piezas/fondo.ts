// Lo que arma el lugar: suelo, rampas, lomas, nubes, el árbol del portal y los banderines.
import { CINTAS, Nivel, Rampa, SOLIDOS, T } from '../../../sim/mundo';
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
}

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
    r(g, cerca ? '#c3e6d5' : '#d1ecdf', x, y, 1, h - y);
  }
}

export const NUBE = { w: 36, h: 12 };

export const pintarNube: Pintor = (g) => { for (const [x, y, w] of [[0, 6, 36], [5, 3, 24], [10, 0, 12]]) r(g, '#f0f9f5', x, y, w, y ? 6 : 3); };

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
