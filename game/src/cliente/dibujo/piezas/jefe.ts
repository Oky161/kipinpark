// Pintores de los jefes. Cada estado cambia de silueta y de tono, para que se entienda sin texto.
import { disco, G, Pintor, r, TINTA, Tonos } from './comun';

/** Cómo se lo ve: tranquilo, por atacar o atacando, y fuera de combate. */
export type Animo = 'calmo' | 'bravo' | 'mareado';
const AZUL: Tonos = ['#7489a8', '#9db0ca', '#52647f'], BRAVO: Tonos = ['#c8596b', '#e58a93', '#8f3a50'], PALIDO: Tonos = ['#a3b1c4', '#c3cedc', '#7d8ca3'];
const NARANJA: Tonos = ['#e2803f', '#f8c896', '#b25a2c'], ROJO: Tonos = ['#d1483c', '#f29a86', '#93302f'], APAGADO: Tonos = ['#d8a988', '#f0d3bd', '#ab7f65'];
const CLARO = '#eef2f6';

/** Dos ojos cruzados. */
const cruz = (g: G, x: number, y: number, n: number): void => { for (let i = 0; i < n; i++) { r(g, TINTA, x + i, y + i, 2, 1); r(g, TINTA, x + n - 1 - i, y + i, 2, 1); } };

/** Una púa: triángulo que sale de la bola hacia afuera. */
function pua(g: G, c: string, cx: number, cy: number, radio: number, angulo: number): void {
  const [x, y] = [Math.cos(angulo), Math.sin(angulo)], p = (a: number, b: number): [number, number] => [cx + x * a - y * b, cy + y * a + x * b];
  g.fillStyle = c; g.beginPath();
  g.moveTo(...p(radio, 0)); g.lineTo(...p(radio - 9, 5)); g.lineTo(...p(radio - 9, -5));
  g.fill();
}

/** El Rodador: bola de púas con panza clara, mirando a la izquierda. Mareado mete las púas y queda achatado, panza arriba. */
export const pintarRodador = (animo: Animo): Pintor => (g, w, h) => {
  const [base, luz, sombra] = animo === 'calmo' ? AZUL : animo === 'bravo' ? BRAVO : PALIDO, m = w / 2;
  if (animo === 'mareado') {
    const ry = Math.floor((h - 1) / 2);
    disco(g, sombra, m, ry, m - 2, ry); disco(g, base, m, ry - 1, m - 3, ry - 2);
    disco(g, CLARO, m, 10, m - 12, 9);
    cruz(g, 10, ry + 1, 6); cruz(g, 21, ry + 1, 6);
    return;
  }
  for (let i = 0; i < 12; i++) pua(g, i % 2 ? sombra : base, m, m, m, (i + 0.5) * Math.PI / 6);
  disco(g, sombra, m, m, m - 7); disco(g, base, m, m - 1, m - 8);
  disco(g, luz, m + 3, 17, 11, 4);
  disco(g, CLARO, m - 7, m + 9, 13, 10);
  disco(g, TINTA, m - 12, m - 6, 4, animo === 'bravo' ? 2 : 5);
  if (animo === 'calmo') r(g, CLARO, m - 14, m - 9, 2, 2); else r(g, sombra, m - 18, m - 11, 12, 3);
};

/** El Muro, sin los ojos grandes, que se mueven. Mira a la izquierda. */
export const pintarMuro = (animo: Animo): Pintor => (g, w, h) => {
  const [base, luz, sombra] = animo === 'calmo' ? NARANJA : animo === 'bravo' ? ROJO : APAGADO;
  r(g, base, 0, 0, w, h);
  for (let y = h - 12; y > 0; y -= 40) r(g, luz, 0, y, w, 6);
  r(g, sombra, w - 5, 0, 5, h); r(g, sombra, 0, h - 3, w, 3);
  // Los dos ojos chicos, arriba.
  for (const x of [12, 32]) {
    if (animo === 'mareado') { cruz(g, x, 26, 8); continue; }
    disco(g, CLARO, x + 5, 30, 6, animo === 'bravo' ? 3 : 6); disco(g, TINTA, x + 3, 30, 2, animo === 'bravo' ? 2 : 3);
    if (animo === 'bravo') r(g, sombra, x - 2, 23, 14, 4);
  }
};
/** El ojo grande: el lugar donde hay que pegarle. */
export const pintarOjo = (cerrado: boolean): Pintor => (g, w, h) => {
  const x = Math.floor(w / 2), y = Math.floor(h / 2);
  disco(g, cerrado ? '#93302f' : CLARO, x, y, x, y - 1);
  if (cerrado) r(g, TINTA, 3, y, w - 6, 2); else { disco(g, '#3f7fbf', x - 3, y, Math.min(6, y - 3)); disco(g, TINTA, x - 4, y, Math.min(3, y - 4)); }
};
/** Por dónde salen los tiros; encendida, está por salir uno. */
export const pintarBoca = (encendida: boolean): Pintor => (g, w, h) => {
  r(g, '#93302f', 0, 1, w, h - 2); r(g, encendida ? '#ffd166' : TINTA, 0, 3, w - 2, h - 6);
};
/** Un golpe que le falta recibir, o uno que ya recibió. */
export const pintarMarca = (queda: boolean): Pintor => (g) => { disco(g, TINTA, 3, 3, 3); if (queda) disco(g, '#ffd166', 3, 3, 2); };
