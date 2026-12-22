// Pintores del mundo: terreno, fondo y piezas de cualquier tamaño. Sin Phaser: los usan el nivel, el menú y las miniaturas.
// Línea minimalista: una silueta clara y hasta tres tonos por pieza (base, luz arriba, sombra abajo). Sin texturas ni contornos.
import { Mundo, Nivel, Rampa, SOLIDOS, T, acostado, cuelga, rampasDe } from '../sim/mundo';
import { FotoEncastre, LADO, celdas } from '../sim/encastre';
import { COLORES, SIGNOS, SUELTOS, hex, mezclar, pintarEn, tinte } from './sprites';

type G = CanvasRenderingContext2D;
export type Pintor = (g: G, w: number, h: number) => void;
const TINTA = '#1b1730';

const r = (g: G, c: string, x: number, y: number, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const disco = (g: G, c: string, x: number, y: number, rx: number, ry = rx) => {
  for (let b = -ry; b <= ry; b++) { const a = Math.round(rx * Math.sqrt(Math.max(0, 1 - (b * b) / ((ry + 0.4) * (ry + 0.4))))); r(g, c, x - a, y + b, a * 2, 1); }
};
type Tonos = [base: string, luz: string, sombra: string];
/** La forma de casi todo: bloque sin las esquinas, con luz arriba y sombra abajo. */
const bloque = (g: G, x: number, y: number, w: number, h: number, [base, luz, sombra]: Tonos, pie = 2) => {
  r(g, base, x, y + 1, w, h - 2);
  r(g, luz, x + 1, y, w - 2); r(g, sombra, x + 1, y + h - 1, w - 2);
  r(g, sombra, x, y + h - pie, w, pie - 1);
};
const tonos = (c: number): Tonos => [hex(c), mezclar(hex(c), '#ffffff', 0.35), mezclar(hex(c), TINTA, 0.28)];
const MADERA: Tonos = ['#b98a60', '#d3a87c', '#8d6249'], METAL: Tonos = ['#5a6b8c', '#8496b5', '#414e6b'];

// ---------- Terreno ----------

const TIERRA = '#2f5d62', PASTO = '#63c98a', PASTO_SOMBRA = '#3d8f6d';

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
    if (f <= 0 || es(f - 1, c) || rampa(f - 1, c) || '<>'.includes(mapa[f][c])) continue;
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

// ---------- Fondo ----------

export const FONDO = { w: 512, h: 256 };
/** Una loma lisa que se repite de costado. */
export function pintarLomas(g: G, cerca: boolean): void {
  const { w, h } = FONDO, k = (Math.PI * 2) / w;
  for (let x = 0; x < w; x++) {
    const y = Math.round(cerca ? h - 52 + 12 * Math.sin(k * 2 * x + 1) + 5 * Math.sin(k * 3 * x) : h - 86 + 18 * Math.sin(k * 2 * x + 3) + 6 * Math.sin(k * 3 * x + 1));
    r(g, cerca ? '#c3e6d5' : '#d1ecdf', x, y, 1, h - y);
  }
}

export const NUBE = { w: 36, h: 12 };
export const pintarNube: Pintor = (g) => { for (const [x, y, w] of [[0, 6, 36], [5, 3, 24], [10, 0, 12]]) r(g, '#f0f9f5', x, y, w, y ? 6 : 3); };

// ---------- Piezas ----------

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

/** Mira a la derecha; para el otro lado se espeja. */
export const pintarCanon = (apagado: boolean): Pintor => (g) => {
  bloque(g, 0, 1, 11, 15, apagado ? METAL : ['#e5486d', '#f27f9a', '#a82c52']);
  bloque(g, 7, 4, 9, 9, METAL); r(g, TINTA, 14, 6, 2, 5);
};

export const pintarTiro: Pintor = (g) => bloque(g, 0, 0, 8, 6, ['#ff9f43', '#ffd76a', '#d4702c']);

export const pintarHongo: Pintor = (g) => { // 16x10
  r(g, '#fff7e6', 5, 5, 6, 5); r(g, '#e0cba8', 9, 5, 2, 5);
  bloque(g, 1, 1, 14, 5, ['#ff7fb0', '#ffb3d1', '#d9528a']);
};

export const pintarProhibido: Pintor = (g) => { bloque(g, 1, 0, 14, 5, ['#e5486d', '#f27f9a', '#a82c52']); r(g, TINTA, 0, 5, 16); }; // 16x6

export const pintarLosa: Pintor = (g, w, h) => { r(g, TIERRA, 0, 0, w, h); r(g, '#264d53', 0, h - 2, w, 2); };

export const pintarCinta = (paso: number): Pintor => (g, w) => { // hacia la derecha
  r(g, METAL[0], 0, 0, w, 6); r(g, METAL[2], 0, 5, w, 2);
  for (let i = 0; i < 2; i++) r(g, '#ffd76a', (i * 8 + paso) % 16, 2, 2, 2);
};

export const pintarBandera = (prendida: boolean, onda: number): Pintor => (g) => { // 16x22
  const [base, , sombra]: Tonos = prendida ? tonos(COLORES[0]) : ['#a9c4be', '', '#86a49f'];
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

export const pintarBicho = (paso: number): Pintor => (g) => { // 12x10, mira a la derecha
  bloque(g, 0, 0, 11, 8, ['#e5486d', '#f27f9a', '#a82c52']);
  r(g, '#ffffff', 7, 2, 3, 3); r(g, TINTA, 9, 3, 1, 2);
  r(g, TINTA, 2 + paso, 8, 2, 2); r(g, TINTA, 7 - paso, 8, 2, 2);
};

/** Base del ventilador que sopla hacia arriba; de costado se gira. */
export const pintarVentilador = (activo: boolean, giro: number): Pintor => (g, w) => {
  bloque(g, 0, 3, w, 5, METAL);
  for (let m = 8; m < w; m += 16) { const a = [6, 4, 2][giro]; r(g, activo ? '#7cc6ff' : METAL[1], m - a, 1, a * 2, 2); }
};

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

/** Emisor de arriba; el de abajo es el mismo dado vuelta. */
export const pintarEmisor = (prendido: boolean): Pintor => (g) => { bloque(g, 2, 0, 12, 5, METAL); r(g, prendido ? '#ff4d6d' : METAL[2], 5, 5, 6, 2); }; // 16x7

/** Zigzag del rayo: llama a `punto` cada 2 px con la distancia recorrida y cuánto se corre del medio, de -4 a 4. */
export function zigzag(largo: number, fase: number, punto: (i: number, d: number) => void): void {
  for (let i = 0; i < largo; i += 2) { const p = (i + fase) % 16; punto(i, p < 8 ? p - 4 : 12 - p); }
}

/** Piso que se traspasa desde abajo: una franja de pasto fina, sin tierra, con flecos. */
export const pintarPasable: Pintor = (g, w) => { // 16x8
  r(g, PASTO, 0, 0, w, 4); r(g, PASTO_SOMBRA, 0, 4, w);
  for (let x = 2; x < w; x += 8) r(g, PASTO_SOMBRA, x, 5, 4, 2);
};

export const pintarMarco = (a: string): Pintor => (g, w, h) => {
  const [base] = tonos(a === 'grande' ? 0xff8a5c : a === 'chico' ? 0x7cc6ff : 0x8ccb3f);
  g.globalAlpha = 0.25; r(g, base, 2, 2, w - 4, h - 2); g.globalAlpha = 1;
  r(g, base, 0, 1, 2, h - 1); r(g, base, w - 2, 1, 2, h - 1); r(g, base, 1, 0, w - 2, 2);
};

export const pintarTronco: Pintor = (g, w, h) => { // 22 de ancho, con el corte arriba
  r(g, '#7d5748', 2, 0, w - 4, h); r(g, '#63443f', w - 6, 0, 4, h);
  bloque(g, 0, 0, w, 6, [PASTO, '#8fe0a6', PASTO_SOMBRA]);
};

/** `golpes`: los que le faltan. Cada uno de más es una franja clara. */
export const pintarLadrillo = (golpes: number): Pintor => (g, w, h) => {
  bloque(g, 0, 0, w - 1, h - 1, ['#d9775f', '#f0a48f', '#ad5444'], 3);
  for (let i = 1; i < golpes; i++) r(g, '#f0a48f', 3, i * 5 - 1, w - 7, 2);
};

/** Bloque agrietado: solo lo rompe quien tiene el casco. */
export const pintarGrieta: Pintor = (g, w, h) => {
  bloque(g, 0, 0, w - 1, h - 1, ['#a9b7b4', '#cfdad7', '#7f908d'], 3);
  for (const [x, y, a, b] of [[7, 1, 1, 3], [6, 4, 1, 2], [5, 6, 1, 1], [7, 5, 3, 1], [10, 6, 1, 3], [4, 7, 1, 3], [11, 9, 2, 1], [9, 9, 1, 2]]) r(g, '#4f6360', x, y, a, b);
};

/** Carro de madera, sin las ruedas. Mide lo mismo que la pieza: 48x32; los de arriba asoman por el borde. */
export const pintarCarro: Pintor = (g, w) => {
  r(g, METAL[2], 5, 25, w - 10, 2);
  bloque(g, 1, 16, w - 2, 10, MADERA, 3);
  r(g, MADERA[2], 6, 19, w - 16, 1);
  // El farolito marca el frente.
  r(g, '#ffd76a', w - 5, 18, 3, 4); r(g, '#fff3c4', w - 4, 18, 2, 2);
};
/** Dónde van las ruedas del carro, de 10x10. */
export const RUEDAS = [[5, 22], [33, 22]];
/** Una de las partes del carro: gris si nadie la aprieta, amarilla si faltan, verde si funciona. */
export const pintarParte = (signo: string, estado: number): Pintor => (g) => { // 11x11
  bloque(g, 0, 0, 11, 11, ([['#ffffff', '#ffffff', '#9fb0c8'], ['#ffd76a', '#ffe9a8', '#d99a36'], ['#6fcf6a', '#a4e59f', '#3d8f56']] as Tonos[])[estado]);
  pintarEn(g, SIGNOS[signo], 2, 2);
};

/** Casilla de suelo del color de quien la pintó. */
export const pintarManchada = (color: number): Pintor => (g, w, h) => bloque(g, 1, 1, w - 2, h - 2, tonos(COLORES[color]), 3);

/** Fondo del tablero de encastrar, con bordes; mide 4 más que las casillas a cada lado y abajo. */
export const pintarTablero: Pintor = (g, w, h) => {
  r(g, '#264d53', 4, 0, w - 8, h - 4);
  for (let x = 4 + LADO; x < w - 4; x += LADO) r(g, '#2f5d62', x, 0, 1, h - 4);
  r(g, METAL[0], 0, 0, 4, h); r(g, METAL[0], w - 4, 0, 4, h); r(g, METAL[2], 0, h - 4, w, 4);
};
export const pintarCelda = (color: number): Pintor => (g, w, h) => bloque(g, 0, 0, w, h, tonos(COLORES[color]), 3);
export const pintarSombra: Pintor = (g, w, h) => { g.globalAlpha = 0.28; r(g, '#ffffff', 1, 1, w - 2, h - 2); g.globalAlpha = 1; };
/** El ojo del tuki, para reconocer a quién pertenece la pieza que cae. */
export const pintarOjo: Pintor = (g) => { r(g, '#ffffff', 1, 0, 4, 6); r(g, '#ffffff', 0, 1, 6, 4); r(g, TINTA, 3, 2, 2, 2); }; // 6x6
/** Casilla donde va el ojo: la que queda más al medio. */
export function centro(forma: number, giro: number): [number, number] {
  const cs = celdas(forma, giro), mx = cs.reduce((t, c) => t + c[0], 0) / cs.length, my = cs.reduce((t, c) => t + c[1], 0) / cs.length;
  return [...cs].sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0];
}
/** Cuántas casillas puede bajar una pieza hasta apoyarse en lo ya puesto. */
export function bajada(e: FotoEncastre, p: FotoEncastre['piezas'][number]): number {
  const libre = (d: number) => celdas(p.forma, p.giro).every(([a, b]) => { const y = p.y + b + d; return y < e.h && (y < 0 || e.fijas[y * e.w + p.x + a] === '0'); });
  let d = 0;
  while (libre(d + 1)) d++;
  return d;
}

let fondoMini: HTMLCanvasElement | null = null;
/** Una parte del nivel, quieta, para elegirlo en la sala. */
export function pintarMiniatura(g: G, n: Nivel, w: number, h: number): void {
  const { mapa } = n, cols = Math.ceil(w / T), f0 = mapa.length * T - h;
  // El tramo con más piezas distintas y, a igualdad, el que las tiene más al medio.
  let mejor = 0, puntos = -99;
  for (let c = 0; c + cols <= mapa[0].length; c++) {
    const cosas = mapa.flatMap((f) => [...f.slice(c, c + cols)].flatMap((q, i) => ('.#'.includes(q) ? [] : [{ q, i }])));
    const medio = cosas.reduce((t, q) => t + q.i, 0) / (cosas.length || 1);
    const s = new Set(cosas.map((q) => q.q)).size * 10 - Math.abs(medio - cols / 2);
    if (s > puntos) { puntos = s; mejor = c; }
  }
  if (n.reglas?.encastre) mejor = (mapa[0].length - w / T) / 2;
  if (!fondoMini) {
    fondoMini = document.createElement('canvas');
    fondoMini.width = FONDO.w; fondoMini.height = FONDO.h;
    const l = fondoMini.getContext('2d')!;
    pintarLomas(l, false); pintarLomas(l, true);
  }
  r(g, '#dff3ea', 0, 0, w, h);
  g.drawImage(fondoMini, -((mejor * 40) % 200), h - FONDO.h + 16);
  g.save(); g.translate(-mejor * T, -f0);
  const en = (p: Pintor, x: number, y: number, a: number, b: number, espejo = false, techo = false) => { g.save(); g.translate(x + (espejo ? a : 0), y + (techo ? b : 0)); g.scale(espejo ? -1 : 1, techo ? -1 : 1); p(g, a, b); g.restore(); };
  const suelto = (clave: string, x: number, y: number) => pintarEn(g, SUELTOS[clave], x, y);
  const mundo = new Mundo(n, [1, 2]);
  // Un tablero vacío no dice nada: se dejan caer unas piezas.
  if (n.reglas?.encastre) for (let i = 0; i < 1500; i++) mundo.paso(new Map([[1, i % 90 < 45 ? 0 : 1], [2, i % 70 < 40 ? 0 : 2]]));
  const f = mundo.foto();
  mapa.forEach((fila, a) => { const b = fila.indexOf('G'); if (b >= 0) en(pintarArbol(false), b * T + ARBOL.x, (a - 1) * T + ARBOL.y, ARBOL.w, ARBOL.h); });
  for (const q of f.gravedades) {
    en(pintarGravedad(q.fuerza, true), q.x, q.y, q.w, q.h);
    g.globalAlpha = 0.6; flechasGravedad(q.w, q.h, q.fuerza, 12, (x, y) => r(g, hex(TONO_GRAVEDAD(q.fuerza)), q.x + x, q.y + y)); g.globalAlpha = 1;
  }
  pintarTerreno(g, mapa, 0, n.objetos);
  for (const q of rampasDe(n)) en(pintarRampa(q), q.x, q.y, q.w, q.h);
  for (const q of f.giros) en(pintarGiro(q.arriba), q.x, q.y, q.w, q.h);
  mapa.forEach((fila, a) => [...fila].forEach((c, b) => {
    const x = b * T, y = a * T, techo = '^S_'.includes(c) && cuelga(n, a, b);
    if (c === '<' || c === '>') en(pintarCinta(0), x, y, T, 7);
    else if (c === '^') en((h) => pintarEn(h, SUELTOS.espina, 0, 0), x, techo ? y : y + 8, T, 8, false, techo);
    else if (c === 'S') en(pintarHongo, x, techo ? y : y + 6, T, 10, false, techo);
    else if (c === '_') { en(pintarProhibido, x, techo ? y : y + 10, T, 6, false, techo); suelto('calavera', x + 3, techo ? y + 8 : y); }
    else if (c === '=') en(pintarLosa, x, y, T, 8);
    else if (c === '-') en(pintarPasable, x, y, T, 8);
    else if (c === '!') en(pintarBandera(false, 0), x, y - 6, T, 22);
  }));
  for (const v of f.vientos) if (v.dir === 'arriba') en(pintarVentilador(true, 0), v.x, v.y + v.h - 8, v.w, 8);
  for (const q of f.rayos) {
    const ac = acostado(q), largo = ac ? q.w : q.h;
    // Se dibuja parado; el acostado es el mismo, girado.
    g.save();
    if (ac) { g.translate(q.x, q.y + T); g.rotate(-Math.PI / 2); } else g.translate(q.x, q.y);
    zigzag(largo, 0, (i, d) => r(g, '#ff4d6d', 6 + d, i, 3, 2));
    en(pintarEmisor(true), 0, 0, 16, 7);
    g.translate(0, largo); g.scale(1, -1); en(pintarEmisor(true), 0, 0, 16, 7);
    g.restore();
  }
  for (const q of f.tamanos) en(pintarMarco(q.a), q.x, q.y, q.w, q.h);
  for (const q of f.puentes) en(pintarPuente(true), q.x, q.y, q.w, q.h);
  for (const q of f.plataformas) en(pintarPlataforma, q.x, q.y, q.w, q.h);
  for (const q of f.ascensores) en(pintarAscensor(q.traba, false), q.x, q.y, q.w, q.h);
  for (const q of f.compuertas) en(pintarCompuerta, q.x, q.y, q.w, q.h);
  for (const q of f.bloques) en(pintarCajon(q.de ? q.de - 1 : -1), q.x, q.y, q.w, q.h);
  for (const q of f.pisos) en(pintarPiso(false), q.x, q.y, T, 6);
  for (const q of f.canones) en(pintarCanon(false), q.x, q.y, T, T, q.dir < 0);
  for (const q of f.botones) en(pintarBoton(false, q.fijo), q.x - 1, q.techo ? q.y : q.y - 4, q.w + 2, 8, false, q.techo);
  for (const q of f.bichos) if (q.clase) suelto(q.clase === 1 ? 'gomoso' : 'erizo', q.x, q.y); else en(pintarBicho(0), q.x, q.y, 12, 10, true);
  for (const q of f.ladrillos) en(pintarLadrillo(q.golpes), q.x, q.y, T, T);
  for (const q of f.grietas) en(pintarGrieta, q.x, q.y, T, T);
  for (const q of f.poderes) suelto(`poder-${q.da}`, q.x, q.y);
  if (f.vehiculo) {
    const v = f.vehiculo;
    en(pintarCarro, v.x, v.y, v.w, v.h);
    for (const [x, y] of RUEDAS) suelto('rueda', v.x + x, v.y + y);
  }
  if (f.encastre) {
    const e = f.encastre;
    en(pintarTablero, e.x - 4, e.y, e.w * LADO + 8, e.h * LADO + 4);
    [...e.fijas].forEach((c, i) => { if (c !== '0') en(pintarCelda(Number(c) - 1), e.x + (i % e.w) * LADO, e.y + Math.floor(i / e.w) * LADO, LADO, LADO); });
  }
  for (const q of f.dianas) { g.save(); g.translate(q.x, q.y); g.scale(q.w / 10, q.h / 10); suelto('diana', 0, 0); g.restore(); }
  for (const q of f.impulsores) en(pintarImpulsor, q.x, q.techo ? q.y : q.y - 5, q.w, 10, q.dir < 0, q.techo);
  for (const q of f.semillas) if (q.de) pintarEn(g, SUELTOS['semilla-propia'], q.x, q.y, tinte(q.de - 1)); else suelto('semilla', q.x, q.y);
  for (const q of f.relojes) suelto('reloj', q.x, q.y);
  for (const q of f.fantasmas) suelto('fantasma', q.x, q.y);
  for (const q of f.pelotas) suelto('pelota', q.x, q.y);
  for (const q of f.escudos) suelto('escudo', q.x, q.y);
  if (!f.farol.oculto) suelto('farol', f.farol.x, f.farol.y);
  g.restore();
}
