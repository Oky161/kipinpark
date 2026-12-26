// Los emotes de la rueda y de los globos, dibujados con formas simples en un cuadro de 32 por 32. Sin Phaser ni navegador.
import type { Emote } from '../../../red/gestos';

const TINTA = '#2b3350', BLANCO = '#ffffff', AMARILLO = '#ffd257', OCRE = '#e8a83c', ROJO = '#e8574f', BORDO = '#a93a4a',
  LINEA = '#b8742a', PIEL = '#ffe08a', AGUA = '#59b7f2', ROSA = '#ff7fb0', HUESO = '#f1efe6', GRIS = '#c3c6d4', VERDE = '#5aa84f', NARANJA = '#ff8a3c';

type Punto = readonly [x: number, y: number];
/** Pinta en una grilla: cada celda queda de un color entero, sin bordes borrosos. */
class Hoja {
  readonly celdas: (string | null)[];
  constructor(readonly lado: number) { this.celdas = Array(lado * lado).fill(null); }
  private llenar(color: string, adentro: (x: number, y: number) => boolean): this {
    const u = 32 / this.lado;
    for (let i = 0; i < this.celdas.length; i++) if (adentro((i % this.lado + 0.5) * u, (Math.floor(i / this.lado) + 0.5) * u)) this.celdas[i] = color;
    return this;
  }
  disco(cx: number, cy: number, rx: number, ry: number, color: string, desde = -99, hasta = 99): this {
    return this.llenar(color, (x, y) => y >= desde && y <= hasta && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
  }
  forma(p: Punto[], color: string): this {
    return this.llenar(color, (x, y) => {
      let si = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [a, b] = p[i], [c, d] = p[j];
        if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) si = !si;
      }
      return si;
    });
  }
  /** Un trazo de puntas redondas. */
  trazo(p: Punto[], grosor: number, color: string): this {
    return this.llenar(color, (x, y) => p.slice(1).some(([c, d], i) => {
      const [a, b] = p[i], l = (c - a) ** 2 + (d - b) ** 2, k = l ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)) : 0;
      return Math.hypot(x - a - (c - a) * k, y - b - (d - b) * k) <= grosor / 2;
    }));
  }
  /** `alto` positivo, una sonrisa; negativo, una boca triste o un ojo que ríe. */
  curva(x: number, y: number, ancho: number, alto: number, grosor: number, color: string): this {
    return this.trazo(Array.from({ length: 9 }, (_, i) => { const k = i / 4 - 1; return [x + k * ancho / 2, y + alto * (1 - k * k)] as const; }), grosor, color);
  }
  cara(color = AMARILLO, sombra = OCRE): this { return this.disco(16, 16, 15, 15, sombra).disco(16, 15, 15, 14, color); }
  /** Una mano abierta, con el borde marcado: la palma y hasta dónde llega cada dedo. */
  mano(dedos: Punto[], [x, y]: Punto, r: number): this {
    for (const [mas, color] of [[2.4, LINEA], [0, PIEL]] as const) {
      this.disco(x, y, r + mas / 2, r + mas / 2, color);
      for (const d of dedos) this.trazo([[x, y], d], 2.6 + mas, color);
    }
    return this;
  }
  gota(x: number, y: number, r: number, color = AGUA): this { return this.disco(x, y, r, r, color).forma([[x - r * 0.9, y - r * 0.4], [x, y - r * 2.1], [x + r * 0.9, y - r * 0.4]], color); }
}

const DIBUJOS: Record<Emote, (h: Hoja) => void> = {
  risa: (h) => h.cara().curva(10, 12.5, 7, -4, 2.4, TINTA).curva(22, 12.5, 7, -4, 2.4, TINTA)
    .disco(16, 17, 8.5, 9.5, TINTA, 17).disco(16, 17, 6.5, 2.5, BLANCO, 17).disco(16, 25, 4.5, 2.5, ROJO, 0, 26).gota(3.8, 18.5, 3.4).gota(28.2, 18.5, 3.4),
  lengua: (h) => h.cara().disco(10.5, 11.5, 2.2, 3, TINTA).disco(21.5, 11.5, 2.2, 3, TINTA)
    .disco(16, 18.5, 10.5, 9.5, TINTA, 18.5).forma([[11, 20.5], [21, 20.5], [21, 27], [11, 27]], '#ff5c93').disco(16, 27, 5, 4.6, '#ff5c93', 26).trazo([[16, 21], [16, 25.5]], 1.4, '#c9386f'),
  ojos: (h) => h.cara().disco(10, 12, 4.8, 5, BLANCO).disco(22, 12, 4.8, 5, BLANCO).disco(11, 9.2, 2.4, 2.4, TINTA).disco(23, 9.2, 2.4, 2.4, TINTA)
    .trazo([[11, 23.5], [21, 22.5]], 2.4, TINTA),
  enojo: (h) => h.cara('#f2685a', '#c4454a').trazo([[6.5, 9.5], [13, 13]], 2.8, TINTA).trazo([[25.5, 9.5], [19, 13]], 2.8, TINTA)
    .disco(10.5, 15.5, 2.2, 2.4, TINTA).disco(21.5, 15.5, 2.2, 2.4, TINTA).curva(16, 25, 10, -3.6, 2.6, TINTA),
  bostezo: (h) => h.cara().curva(9.5, 11, 7, 2.4, 2.4, TINTA).curva(22.5, 11, 7, 2.4, 2.4, TINTA).disco(16, 21, 5.4, 6.6, TINTA).disco(16, 25.5, 3.4, 2, ROJO)
    .mano([[6.5, 18.5], [13, 17], [18, 18.5], [21.5, 22], [22.5, 26.5]], [12.5, 26.5], 5),
  llanto: (h) => h.cara().trazo([[6.5, 10], [12, 7.5]], 2.2, TINTA).trazo([[25.5, 10], [20, 7.5]], 2.2, TINTA).disco(10.5, 14, 2.2, 2.8, TINTA).disco(21.5, 14, 2.2, 2.8, TINTA)
    .curva(16, 25, 9, -3.4, 2.4, TINTA).gota(8.5, 24.5, 4),
  pulgar: (h) => h.forma([[9, 14], [13, 11], [16, 2], [20, 2], [21, 5], [19.5, 12], [28, 12], [30, 15], [27, 29], [24, 30.5], [9, 28]], AMARILLO)
    .trazo([[20, 17.5], [29, 17.5]], 1.4, OCRE).trazo([[20, 21.8], [28, 21.8]], 1.4, OCRE).trazo([[20, 26], [27, 26]], 1.4, OCRE).forma([[2, 13], [9, 13], [9, 30], [2, 30]], '#5a8fe0'),
  gracias: (h) => h.forma([[15.6, 2], [12, 3], [10.5, 14], [5, 21], [10, 28], [15.6, 23]], AMARILLO).forma([[16.4, 2], [20, 3], [21.5, 14], [27, 21], [22, 28], [16.4, 23]], AMARILLO)
    .trazo([[16, 3], [16, 23]], 1.6, OCRE).forma([[4.5, 20], [12, 27.5], [7, 31], [1, 25]], '#5a8fe0').forma([[27.5, 20], [20, 27.5], [25, 31], [31, 25]], '#5a8fe0'),
  // Tres dedos de costado con las uñas pintadas, y el pincel sobre la última.
  esmalte: (h) => {
    ([[-2, 17, 6, 11], [-1, 26, 14, 14.5], [5, 35, 17, 21.5]] as const).forEach(([a, b, c, d]) => {
      h.trazo([[a, b], [c, d]], 8, LINEA).trazo([[a, b], [c, d]], 5.8, AMARILLO)
        .trazo([[c - 1.4, d + 1], [c + 1.8, d - 1.4]], 5, '#c9386f').trazo([[c - 1.4, d + 0.6], [c + 1.6, d - 1.8]], 3.4, '#ff5c93');
    });
    h.trazo([[25.5, 9], [22, 16.5]], 2.2, GRIS).trazo([[21.8, 16.5], [21, 18.5]], 2.8, '#ff5c93').forma([[23, 0.5], [31.5, 0.5], [30, 10.5], [20.5, 8]], '#5a6b8c').forma([[23, 0.5], [26, 0.5], [23.5, 8.8], [20.5, 8]], '#8494b5');
  },
  calavera: (h) => h.forma([[9, 20], [23, 20], [22, 30], [10, 30]], GRIS).disco(16, 13.5, 13.5, 12, GRIS).disco(16, 12.5, 13.5, 11.5, HUESO).forma([[9.5, 20], [22.5, 20], [21.5, 28.5], [10.5, 28.5]], HUESO)
    .disco(10.3, 14, 3.9, 4.3, TINTA).disco(21.7, 14, 3.9, 4.3, TINTA).forma([[16, 17.5], [18, 21], [14, 21]], TINTA).trazo([[13.5, 25], [13.5, 29]], 1.4, TINTA).trazo([[18.5, 25], [18.5, 29]], 1.4, TINTA),
  perfecto: (h) => h.trazo([[10.5, 6.5], [15, 14]], 4.6, LINEA).trazo([[10.5, 6.5], [15, 14]], 2.8, '#f7bd4a').trazo([[14.5, 3], [19, 13]], 5, LINEA).trazo([[14.5, 3], [19, 13]], 3.2, '#f7bd4a')
    .forma([[17.5, 2], [19.5, 0.5], [22, 2], [26, 9], [28.5, 17], [28, 28], [19, 31.5], [11, 29], [6.5, 24], [5.5, 18.5], [11, 13], [18, 12], [21, 12.5]], AMARILLO)
    .disco(14.6, 20.6, 5, 5, LINEA).disco(14.6, 20.6, 4, 4, 'nada').trazo([[5, 18.6], [9.8, 21]], 1.6, LINEA).trazo([[17.8, 12], [22, 15]], 1.5, LINEA).trazo([[28.2, 17], [27.6, 28]], 1.5, OCRE),
  fuego: (h) => h.forma([[17, 1], [20, 9], [23.5, 7.5], [28, 17], [27, 25], [21, 31], [11, 31], [5, 25], [4.5, 17], [8.5, 11], [11, 14], [13, 6]], ROJO)
    .forma([[16.5, 9], [19, 15], [22, 14], [24.5, 21], [22, 29], [16, 31], [10, 29], [7.5, 22], [10.5, 17], [13, 18]], NARANJA)
    .forma([[16.5, 18], [20.5, 24], [19.5, 29.5], [16, 31], [12.5, 29.5], [11.5, 24.5]], AMARILLO),
  rosa: (h) => h.trazo([[15, 31], [16.5, 22], [20, 12], [17, 6.5], [11, 7]], 2.4, VERDE).trazo([[17, 21], [23, 18]], 1.8, VERDE).disco(25, 18.5, 4, 2.4, '#7fbf5a')
    .forma([[4, 9], [12, 5], [15, 11], [13, 18], [8, 21], [3, 17]], BORDO).disco(9, 11, 4.6, 4.2, ROJO).trazo([[7, 11.5], [10, 9.5], [11, 12.5]], 1.4, BORDO).forma([[4, 24.5], [7.5, 24], [11.5, 27.5], [12, 31], [8, 30.8], [5, 28.5]], BORDO).forma([[5, 24.5], [8, 24.5], [11, 27.5], [10.5, 29.5], [7.5, 28.8]], ROJO),
  corazon: (h) => h.disco(9, 11, 8, 8, ROJO).disco(23, 11, 8, 8, ROJO).forma([[1.8, 14.5], [30.2, 14.5], [16, 30.5]], ROJO).forma([[9, 10], [23, 10], [23, 18], [9, 18]], ROJO).disco(8.5, 9, 2.8, 2.6, '#ff9c94'),
  // La mano de costado: el pulgar abajo, los demás juntos arriba y el hueco en el medio.
  dedos: (h) => h.forma([[3, 27.5], [6, 23], [7, 15], [13, 8], [15, 3.5], [18, 2], [21, 0.5], [23, 1.5], [28.5, 8.5], [27.5, 18.5], [15.5, 27], [12, 31.5]], AMARILLO)
    .forma([[17.5, 8.5], [19.5, 15], [15.5, 14.5]], 'nada').trazo([[16.2, 3.8], [15, 8.5], [15, 13]], 1.5, LINEA).trazo([[11, 13.5], [15.5, 15.2], [20, 16.5], [15, 17.8], [11, 21.5]], 1.5, LINEA)
    .trazo([[18.2, 4], [20.5, 10.5], [23.5, 15.5]], 1.5, LINEA).trazo([[21, 2.5], [25, 9], [26, 15]], 1.5, LINEA).trazo([[27.8, 18.6], [15.8, 27], [12.4, 31.4]], 1.5, LINEA),
};

/** El dibujo en `lado` por `lado` celdas: el color de cada una, o null. */
export function celdasDe(e: Emote, lado: number): (string | null)[] {
  const h = new Hoja(lado);
  DIBUJOS[e](h);
  return h.celdas.map((c) => (c === 'nada' ? null : c));
}
/** Cada celda ocupa `k` píxeles del lienzo. */
export function pintarEmote(g: CanvasRenderingContext2D, e: Emote, x: number, y: number, lado: number, k = 1): void {
  celdasDe(e, lado).forEach((c, i) => { if (c) { g.fillStyle = c; g.fillRect(x + (i % lado) * k, y + Math.floor(i / lado) * k, k, k); } });
}
