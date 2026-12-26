// Lo que hace que los menús sean parte del juego: marcos, título y paisaje pintados con las mismas piezas.
import { ESTRELLAS, FONDO, NUBE, pintarEstrellas, pintarLomas, pintarNube, pintarTerreno } from '../dibujo/piezas/fondo';
import { ESPERA_MENU, Parpadeos } from '../dibujo/parpadeo';
import { mezclar, pintarTuki } from '../dibujo/sprites';
import { alCambiarTema, oscuro, tono } from '../tema';

type G = CanvasRenderingContext2D;
const TINTA = '#1b1730';
/** Píxeles de pantalla por píxel dibujado: marcos y paisaje. */
const MARCO = 3, PAISAJE = 4;

const lienzo = (w: number, h: number, pintar: (g: G) => void) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  pintar(c.getContext('2d')!);
  return c;
};
const agrandar = (c: HTMLCanvasElement, k: number) => lienzo(c.width * k, c.height * k, (g) => {
  g.imageSmoothingEnabled = false;
  g.drawImage(c, 0, 0, c.width * k, c.height * k);
});
const r = (g: G, c: string, x: number, y: number, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

/** Cuántos saltan juntos, de 1 a `max`. Pesan como Fibonacci, del más grande al más chico: con 8, 34, 21, 13, 8, 5, 3, 2 y 1. */
function cuantosSaltan(max: number): number {
  const pesos = [1, 2];
  while (pesos.length < max) pesos.push(pesos[pesos.length - 1] + pesos[pesos.length - 2]);
  let tiro = Math.random() * pesos.slice(0, max).reduce((a, b) => a + b, 0), n = 1;
  while (n < max && (tiro -= pesos[max - n]) >= 0) n++;
  return n;
}
/** Una vez por segundo saltan algunos de la fila, al azar; al siguiente puede volver a tocarles. */
export function brincar(fila: HTMLElement): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => {
    // Quien está parpadeando se queda en el piso hasta abrir el ojo.
    const quedan = Array.from(fila.children).filter((q) => q.id !== 'lugar' && !q.querySelector('[data-parpadea]'));
    if (!quedan.length || document.body.dataset.pantalla === 'juego') return;
    for (let n = cuantosSaltan(quedan.length); n > 0; n--) {
      const [quien] = quedan.splice(Math.floor(Math.random() * quedan.length), 1);
      quien.animate({ transform: ['none', 'translateY(-12px)', 'none'], easing: 'ease' }, 480);
    }
  }, 1000);
}

/** Cada tuki de la fila parpadea cada tanto, a su tiempo, nunca en el aire. */
export function parpadear(fila: HTMLElement): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const parpadeos = new Parpadeos(Math.random, ESPERA_MENU);
  const cuadro = (ahora: number) => {
    requestAnimationFrame(cuadro);
    if (document.body.dataset.pantalla === 'juego') { parpadeos.limpiar(); return; }
    for (const li of Array.from(fila.children)) {
      const tuki = li.querySelector<HTMLCanvasElement>('canvas[data-color]');
      if (!tuki) continue;
      const color = Number(tuki.dataset.color), ojo = parpadeos.ojo(color, !li.getAnimations().length, ahora);
      if (ojo === (tuki.dataset.parpadea ?? '')) continue;
      pintarTuki(tuki, color, ojo);
      if (ojo) tuki.dataset.parpadea = ojo; else delete tuki.dataset.parpadea;
    }
  };
  requestAnimationFrame(cuadro);
}

/** Bloque liso sin las esquinas, 16x16; `pie` es la franja oscura de abajo. */
const liso = (color: string, pie: string, alto: number, baja = 0) => lienzo(16, 16, (g) => {
  r(g, pie, 1, baja, 14, 16 - baja); r(g, pie, 0, baja + 1, 16, 14 - baja);
  r(g, color, 1, baja, 14, 16 - baja - alto); r(g, color, 0, baja + 1, 16, 14 - baja - alto);
});
const boton = (color: string, apretado: boolean) => (apretado ? liso(color, color, 0, 2) : liso(color, mezclar(color, '#21484c', 0.35), 2));

/** Deja los marcos listos para la hoja de estilos, como variables. */
export function vestir(): void {
  const t = tono(), poner = (n: string, c: HTMLCanvasElement) => document.documentElement.style.setProperty(`--${n}`, `url(${agrandar(c, MARCO).toDataURL()})`);
  for (const [n, c] of [['coral', '#ff8a5c'], ['claro', t.boton], ['menta', '#63c98a']]) {
    poner(`boton-${n}`, boton(c, false));
    poner(`boton-${n}-abajo`, boton(c, true));
  }
  // El campo va hundido, con la sombra arriba, para no confundirse con un botón.
  poner('hueco', lienzo(16, 16, (g) => { g.drawImage(liso(t.campo, t.campo, 0), 0, 0); r(g, t.hundido, 1, 0, 14); r(g, t.hundido, 0, 1, 16); }));
  poner('hueco-activo', lienzo(16, 16, (g) => { g.drawImage(liso('#63c98a', '#63c98a', 0), 0, 0); r(g, t.campo, 1, 1, 14, 14); }));
  poner('panel', liso(t.panel, t.borde, 2));
}

// ---------- Título ----------

const OJO5 = ['#####', '##nn#', '##nn#', '#####'].map((f) => f.replace(/#/g, 'b'));
const TITULO: { filas: string[]; y: number }[] = [
  { y: 0, filas: [...Array(3).fill('xxxxxxxxxxx'), ...Array(10).fill('....xxx....')] },
  { y: 4, filas: [...Array(6).fill('xxx...xxx'), 'xxxxxxxxx', 'xxxxxxxxx', '.xxxx.xxx'] },
  { y: 0, filas: ['xxx......', 'xxx......', 'xxx......', 'xxx...xxx', 'xxx..xxxx', 'xxx.xxxx.', 'xxxxxxx..', 'xxxxxx...', 'xxxxxx...', 'xxxxxxx..',
    'xxx.xxxx.', 'xxx..xxxx', 'xxx...xxx'] },
  { y: 1, filas: ['vv.vv', '.vVv.', '..V..', '.xxx.', '.xxx.', '.xxx.', '.xxx.', '.xxx.', '.xxx.', '.xxx.', '.xxx.', '.xxx.'] },
  { y: 0, filas: ['xxxxxxxxxx.', 'xxxxxxxxxxx', 'xxxxxxxxxxx', ...OJO5.map((o) => `xxx${o}xxx`), 'xxxxxxxxxxx', 'xxxxxxxxxxx', 'xxxxxxxxxx.',
    'xxx........', 'xxx........', 'xxx........'] },
  { y: 4, filas: ['.xxxxxxxx', 'xxxxxxxxx', ...Array(4).fill('xxx...xxx'), 'xxxxxxxxx', 'xxxxxxxxx', '.xxxx.xxx'] },
  { y: 4, filas: ['xxx.xxx', 'xxxxxxx', 'xxxxxxx', 'xxxx...', 'xxx....', 'xxx....', 'xxx....', 'xxx....', 'xxx....'] },
  { y: 0, filas: ['xxx......', 'xxx......', 'xxx......', 'xxx...xxx', 'xxx..xxxx', 'xxx.xxxx.', 'xxxxxxx..', 'xxxxxx...', 'xxxxxx...', 'xxxxxxx..',
    'xxx.xxxx.', 'xxx..xxxx', 'xxx...xxx'] },
];
/** El nombre del juego, liso: solo los brotes y los ojos llevan otro color. */
export function pintarTitulo(c: HTMLCanvasElement): void {
  c.width = TITULO.reduce((t, { filas }) => t + filas[0].length + 1, 0); c.height = 16;
  const g = c.getContext('2d')!, color: Record<string, string> = { x: oscuro() ? '#a9cfe0' : '#21484c', b: '#ffffff', n: TINTA, v: '#63c98a', V: '#3d8f6d' };
  let x = 0;
  for (const { filas, y } of TITULO) {
    filas.forEach((f, b) => [...f].forEach((q, a) => { if (q !== '.') r(g, color[q], x + a, y + b); }));
    x += filas[0].length + 1;
  }
}

// ---------- Paisaje ----------

/** Alto del suelo del menú, en píxeles dibujados. */
const SUELO = 18;
/** Lo que ocupa la interfaz sin agrandar, contando los jugadores parados abajo y algo de aire. */
const DISENO = { w: 1140, h: 720 };
/** Filas del selector de niveles, en píxeles. `resto`: lo que ocupa lo demás de la sala, en estilo.css, con una descripción de tres renglones. */
const FILA = { min: 72, max: 105, resto: 523, restoBaja: 443 };
/** Cuánto agrandar los menús en esta ventana. De a cuartos, para que los píxeles queden casi parejos. */
export const escala = () => Math.max(1, Math.floor(Math.min(innerWidth / DISENO.w, innerHeight / DISENO.h) * 4) / 4);
function escalar(): void {
  const raiz = document.documentElement, alto = innerHeight / escala(), baja = alto < 740;
  raiz.style.setProperty('--k', String(escala()));
  raiz.classList.toggle('baja', baja);
  // Alto de cada fila del selector: lo que deja libre el resto de la sala, para que tres entren sin barra. Entero, por los píxeles.
  raiz.style.setProperty('--fila', `${Math.max(FILA.min, Math.min(FILA.max, Math.floor((alto - (baja ? FILA.restoBaja : FILA.resto)) / 3)))}px`);
}

/** Lomas, nubes que pasan y suelo detrás de los menús. */
export function paisaje(c: HTMLCanvasElement): void {
  const g = c.getContext('2d')!, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const armar = () => ({
    capas: [false, true].map((cerca) => lienzo(FONDO.w, FONDO.h, (l) => pintarLomas(l, cerca))),
    nube: lienzo(NUBE.w, NUBE.h, (l) => pintarNube(l, NUBE.w, NUBE.h)),
    estrellas: oscuro() ? lienzo(ESTRELLAS.w, ESTRELLAS.h, (l) => pintarEstrellas(l, ESTRELLAS.w, ESTRELLAS.h)) : null,
  });
  let { capas, nube, estrellas } = armar();
  let suelo = nube;
  const medir = () => {
    escalar();
    const p = PAISAJE * escala();
    c.width = Math.ceil(innerWidth / p); c.height = Math.ceil(innerHeight / p);
    c.style.width = `${c.width * p}px`;
    const cols = Math.ceil(c.width / 16);
    suelo = lienzo(cols * 16, 56, (l) => pintarTerreno(l, ['.', '#', '#', '#'].map((q) => q.repeat(cols))));
    pintar(performance.now());
  };
  const pintar = (t: number) => {
    const { width: w, height: h } = c;
    r(g, tono().cielo, 0, 0, w, h);
    if (estrellas) for (let y = 0; y < h; y += ESTRELLAS.h) for (let x = 0; x < w; x += ESTRELLAS.w) g.drawImage(estrellas, x, y);
    for (let i = 0; i < 4; i++) {
      const vuelta = w + NUBE.w, x = (i * 97 + (quieto ? 0 : t / (230 + (i % 3) * 110))) % vuelta;
      g.drawImage(nube, Math.round(x - NUBE.w), 6 + (i * 37) % Math.max(20, Math.round(h * 0.42)));
    }
    capas.forEach((l) => { for (let x = 0; x < w; x += FONDO.w) g.drawImage(l, x, h - SUELO - FONDO.h + 16); });
    g.drawImage(suelo, 0, h - SUELO - 16);
  };
  addEventListener('resize', medir);
  alCambiarTema(() => { ({ capas, nube, estrellas } = armar()); pintar(performance.now()); });
  medir();
  if (!quieto) setInterval(() => { if (document.body.dataset.pantalla !== 'juego') pintar(performance.now()); }, 80);
}

const CORONA = ['o..o..o', 'oo.o.oo', 'ooooooo', 'ooooooo'];
const TILDE = ['.....x', '....xx', 'x..xx.', 'xxxx..', '.xx...'];
const CRUZ = ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'];
const MAS = ['..bbbb..', '..bxxb..', 'bbbxxbbb', 'bxxxxxxb', 'bxxxxxxb', 'bbbxxbbb', '..bxxb..', '..bbbb..'];
const CALAVERA = ['.xxxxx.', 'xxxxxxx', 'x..x..x', 'x..x..x', 'xxx.xxx', '.xxxxx.', '.x.x.x.'];
const CANDADO = ['.oooo.', '.o..o.', '.o..o.', 'oooooo', 'oooooo', 'oooooo', 'oooooo'];
const VALLA = ['oxxoxxoxxo', 'xxoxxoxxox', 'xoxxoxxoxx', '.p......p.', 'oxxoxxoxxo', 'xxoxxoxxox', 'xoxxoxxoxx', '.p......p.', '.p......p.'];
const FLECHA = ['xxxxxxx', '.xxxxx.', '..xxx..', '...x...'];
// Cada medalla tiene su forma: disco, rombo y estrella. Así se distinguen también sin el color.
const MEDALLAS = [
  { filas: ['..xxx..', '.xhhxx.', 'xhhxxxx', 'xhxxxxs', 'xxxxxxs', '.xxxss.', '..sss..'], colores: { x: '#cd8350', h: '#eab98f', s: '#96562f' } },
  { filas: ['...x...', '..xhx..', '.xhhxx.', 'xhhxxxs', '.xxxxs.', '..xxs..', '...s...'], colores: { x: '#93a9bb', h: '#d3dee6', s: '#667e92' } },
  { filas: ['...x...', '..xhx..', 'xxhhxxx', '.xhxxs.', '..xxs..', '.xx.ss.', '.x...s.'], colores: { x: '#f0b91c', h: '#ffe28a', s: '#c08a0a' } },
];
// Con bots: una tuerca.
const TUERCA = ['.hhhhx.', 'hxxxxxs', 'hx...xs', 'hx...xs', 'hx...xs', 'xxxxxxs', '.sssss.'];
const icono = (filas: string[], colores: Record<string, string>, k = 3) => {
  const c = lienzo(filas[0].length, filas.length, (g) => filas.forEach((f, y) => [...f].forEach((q, x) => { if (q !== '.') r(g, colores[q], x, y); })));
  c.style.width = `${c.width * k}px`;
  return c;
};
const PARLANTE = ['....x......', '...xx...x..', 'xxxxx.x..x.', 'xxxxx..x.x.', 'xxxxx..x.x.', 'xxxxx.x..x.', '...xx...x..', '....x......'];
const CALLADO = ['....x......', '...xx......', 'xxxxx.o...o', 'xxxxx..o.o.', 'xxxxx...o..', 'xxxxx..o.o.', '...xx.o...o', '....x......'];
export const lienzoParlante = (suena: boolean, k?: number) => icono(suena ? PARLANTE : CALLADO, { x: tono().tinta, o: oscuro() ? '#ff8a5c' : '#c8553d' }, k);
export const lienzoCorona = () => icono(CORONA, { o: '#eebb1f' });
export const lienzoTilde = () => icono(TILDE, { x: tono().bien });
/** 1 bronce, 2 plata, 3 oro. */
export const lienzoMedalla = (m: 1 | 2 | 3, k?: number) => icono(MEDALLAS[m - 1].filas, MEDALLAS[m - 1].colores, k);
export const lienzoPractica = (k?: number) => icono(TUERCA, { x: '#7fa39b', h: '#bcd3cc', s: '#55786f' }, k);
/** Para sumar un bot. */
export const lienzoMas = () => icono(MAS, { x: '#2b7a4d', b: '#ffffff' });
/** Para sacar a alguien de la sala. */
export const lienzoCruz = () => icono(CRUZ, { x: '#ffffff' });
/** Tres rayitas cada vez más altas; prendidas, `n`. */
export const lienzoSenal = (n: number) => icono(['......x', '......x', '...x..x', '...x..x', 'x..x..x', 'x..x..x'].map((f) => f.replace(/x/g, (_, x) => 'xyz'[x / 3])),
  Object.fromEntries([...'xyz'].map((q, i) => [q, i < n ? ['#ff8fa6', '#ffd76a', '#7ddb8f'][n - 1] : '#4a7078'])), 2);
/** Cuántas veces murió alguien. */
export const lienzoCalavera = (k = 2, color = tono().suave) => icono(CALAVERA, { x: color }, k);
/** Una valla de obra: lo que todavía no está hecho. */
export const lienzoObra = () => icono(VALLA, { o: '#ffb45c', x: '#f4fbf7', p: tono().suave });
export const lienzoCandado = () => icono(CANDADO, { o: '#a9c4be' });
export const lienzoFlecha = (color: string) => icono(FLECHA, { x: color });
