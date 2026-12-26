// Los emotes de la rueda y de los globos, dibujados con formas simples en un cuadro de 32 por 32. Sin Phaser ni navegador.
import type { Emote } from '../../../red/gestos';

const TINTA = '#2b3350', BLANCO = '#ffffff', AMARILLO = '#ffd257', OCRE = '#e8a83c', ROJO = '#e8574f', BORDO = '#a93a4a',
  AGUA = '#59b7f2', ROSA = '#ff7fb0', HUESO = '#f1efe6', GRIS = '#c3c6d4', VERDE = '#5aa84f', NARANJA = '#ff8a3c';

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
  gota(x: number, y: number, r: number, color = AGUA): this { return this.disco(x, y, r, r, color).forma([[x - r * 0.9, y - r * 0.4], [x, y - r * 2.1], [x + r * 0.9, y - r * 0.4]], color); }
}

const DIBUJOS: Record<Emote, (h: Hoja) => void> = {
  risa: (h) => h.cara().curva(10, 12.5, 7, -4, 2.4, TINTA).curva(22, 12.5, 7, -4, 2.4, TINTA)
    .disco(16, 17, 8.5, 9.5, TINTA, 17).disco(16, 17, 6.5, 2.5, BLANCO, 17).disco(16, 25, 4.5, 2.5, ROJO, 0, 26).gota(3.8, 18.5, 3.4).gota(28.2, 18.5, 3.4),
  lengua: (h) => h.cara().disco(10.5, 11.5, 2.2, 3, TINTA).disco(21.5, 11.5, 2.2, 3, TINTA)
    .disco(16, 24, 4.4, 6.5, ROJO, 18).trazo([[16, 20], [16, 25]], 1.4, BORDO).curva(16, 17, 15, 2.6, 2.4, TINTA),
  ojos: (h) => h.cara().disco(10, 12, 4.8, 5, BLANCO).disco(22, 12, 4.8, 5, BLANCO).disco(11, 9.2, 2.4, 2.4, TINTA).disco(23, 9.2, 2.4, 2.4, TINTA)
    .trazo([[11, 23.5], [21, 22.5]], 2.4, TINTA),
  enojo: (h) => h.cara('#f2685a', '#c4454a').trazo([[6.5, 9.5], [13, 13]], 2.8, TINTA).trazo([[25.5, 9.5], [19, 13]], 2.8, TINTA)
    .disco(10.5, 15.5, 2.2, 2.4, TINTA).disco(21.5, 15.5, 2.2, 2.4, TINTA).curva(16, 25, 10, -3.6, 2.6, TINTA),
  bostezo: (h) => h.cara().curva(9.5, 11, 7, 2.4, 2.4, TINTA).curva(22.5, 11, 7, 2.4, 2.4, TINTA).disco(16, 21, 5.4, 6.6, TINTA).disco(16, 25.5, 3.4, 2, ROJO)
    .trazo([[31, 29], [23, 26]], 8, OCRE).trazo([[24, 22.5], [17, 21.5]], 3, OCRE).trazo([[24, 25.8], [16, 25]], 3, '#f7bd4a').trazo([[25, 29], [18, 28.4]], 3, OCRE),
  llanto: (h) => h.cara().trazo([[6.5, 10], [12, 7.5]], 2.2, TINTA).trazo([[25.5, 10], [20, 7.5]], 2.2, TINTA).disco(10.5, 14, 2.2, 2.8, TINTA).disco(21.5, 14, 2.2, 2.8, TINTA)
    .curva(16, 25, 9, -3.4, 2.4, TINTA).gota(8.5, 24.5, 4),
  pulgar: (h) => h.forma([[9, 14], [13, 11], [16, 2], [20, 2], [21, 5], [19.5, 12], [28, 12], [30, 15], [27, 29], [24, 30.5], [9, 28]], AMARILLO)
    .trazo([[20, 17.5], [29, 17.5]], 1.4, OCRE).trazo([[20, 21.8], [28, 21.8]], 1.4, OCRE).trazo([[20, 26], [27, 26]], 1.4, OCRE).forma([[2, 13], [9, 13], [9, 30], [2, 30]], '#5a8fe0'),
  gracias: (h) => h.forma([[15.6, 2], [12, 3], [10.5, 14], [5, 21], [10, 28], [15.6, 23]], AMARILLO).forma([[16.4, 2], [20, 3], [21.5, 14], [27, 21], [22, 28], [16.4, 23]], AMARILLO)
    .trazo([[16, 3], [16, 23]], 1.6, OCRE).forma([[4.5, 20], [12, 27.5], [7, 31], [1, 25]], '#5a8fe0').forma([[27.5, 20], [20, 27.5], [25, 31], [31, 25]], '#5a8fe0'),
  esmalte: (h) => {
    h.forma([[1, 18], [14, 15], [17, 22], [15, 30], [1, 31]], AMARILLO);
    ([[13, 17, 27, 13], [15, 20.5, 29, 18.5], [15, 24.5, 28, 24.5], [13, 28.3, 24, 29.5]] as const).forEach(([a, b, c, d], i) => {
      h.trazo([[a - 3, b], [c, d]], 3.8, i % 2 ? '#f7bd4a' : AMARILLO).trazo([[c - 1.6, d], [c + 1, d]], 3.4, ROSA);
    });
    h.trazo([[19, 1.5], [22, 5.5]], 3.6, '#c9487f').trazo([[22.5, 6.5], [24.5, 9.5]], 2.2, TINTA);
  },
  calavera: (h) => h.forma([[9, 20], [23, 20], [22, 30], [10, 30]], GRIS).disco(16, 13.5, 13.5, 12, GRIS).disco(16, 12.5, 13.5, 11.5, HUESO).forma([[9.5, 20], [22.5, 20], [21.5, 28.5], [10.5, 28.5]], HUESO)
    .disco(10.3, 14, 3.9, 4.3, TINTA).disco(21.7, 14, 3.9, 4.3, TINTA).forma([[16, 17.5], [18, 21], [14, 21]], TINTA).trazo([[13.5, 25], [13.5, 29]], 1.4, TINTA).trazo([[18.5, 25], [18.5, 29]], 1.4, TINTA),
  perfecto: (h) => h.trazo([[17, 16], [19, 3.5]], 4.2, AMARILLO).trazo([[21, 17], [25, 5]], 4.2, '#f7bd4a').trazo([[24, 19], [29.5, 10]], 4, AMARILLO)
    .forma([[15, 15], [26, 17], [25, 25], [21, 31], [13, 31], [11, 26]], AMARILLO).disco(9.5, 17.5, 7, 7.5, AMARILLO).disco(9.3, 17.3, 3.2, 3.7, 'nada').trazo([[4, 13], [9, 10.6]], 1.2, OCRE),
  fuego: (h) => h.forma([[17, 1], [20, 9], [23.5, 7.5], [28, 17], [27, 25], [21, 31], [11, 31], [5, 25], [4.5, 17], [8.5, 11], [11, 14], [13, 6]], ROJO)
    .forma([[16.5, 9], [19, 15], [22, 14], [24.5, 21], [22, 29], [16, 31], [10, 29], [7.5, 22], [10.5, 17], [13, 18]], NARANJA)
    .forma([[16.5, 18], [20.5, 24], [19.5, 29.5], [16, 31], [12.5, 29.5], [11.5, 24.5]], AMARILLO),
  rosa: (h) => h.trazo([[15, 31], [16.5, 22], [20, 12], [17, 6.5], [11, 7]], 2.4, VERDE).trazo([[17, 21], [23, 18]], 1.8, VERDE).disco(25, 18.5, 4, 2.4, '#7fbf5a')
    .forma([[4, 9], [12, 5], [15, 11], [13, 18], [8, 21], [3, 17]], BORDO).disco(9, 11, 4.6, 4.2, ROJO).trazo([[7, 11.5], [10, 9.5], [11, 12.5]], 1.4, BORDO).disco(7, 28, 3.2, 1.8, ROJO),
  corazon: (h) => h.disco(9, 11, 8, 8, ROJO).disco(23, 11, 8, 8, ROJO).forma([[1.8, 14.5], [30.2, 14.5], [16, 30.5]], ROJO).forma([[9, 10], [23, 10], [23, 18], [9, 18]], ROJO).disco(8.5, 9, 2.8, 2.6, '#ff9c94'),
  dedos: (h) => h.forma([[9, 31], [4, 22], [5, 15], [11, 7], [14.5, 1], [17.5, 1], [21, 7], [27, 15], [28, 22], [23, 31]], AMARILLO)
    .forma([[21, 7], [27, 15], [28, 22], [23, 31], [19, 31], [23, 20]], '#f7bd4a')
    .trazo([[15.8, 5], [11.5, 13], [10.5, 20]], 1.5, OCRE).trazo([[16, 5], [16.3, 21]], 1.5, OCRE).trazo([[16.2, 5], [21, 13], [22, 20]], 1.5, OCRE)
    .forma([[8, 27], [24, 27], [22.6, 32], [9.4, 32]], '#5a8fe0'),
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
