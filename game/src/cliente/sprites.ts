// Arte original dibujado en código: cada letra es un color de la paleta.
import type Phaser from 'phaser';

export const COLORES = [0xff8a5c, 0x5cd6c0, 0xeebb1f, 0xa07bf0, 0x7cc6ff, 0xff7fb0, 0x8ccb3f, 0x5a6b8c];
const FIJOS: Record<string, string> = {
  n: '#1b1730', b: '#ffffff', v: '#6fcf6a', V: '#3d8f56', o: '#ffd76a', O: '#ff9f43', m: '#8a6a4f', r: '#e5486d', R: '#8f2747',
};

// Kipin: gelatina de un solo ojo con un brote. 12x17 (el brote sobresale de la caja de choque).
const BROTE = ['...vv..vv...', '....vVVv....', '.....V......'];
const CUERPO = [
  '....cccc....', '..cccccccc..', '.cccccccccc.', '.ccccbbbbcc.', 'ccccbbbbbbcc', 'ccccbbbnnbcc',
  'ccccbbbnnbcc', 'ccccbbbbbbcc', 'cccccbbbbccc', 'cccccccccccc', 'cccccccccccc',
];
const PIES = {
  quieto: ['cccccccccccc', 'dddddddddddd', '.dddddddddd.'],
  paso: ['cccccccccccc', 'ddd.dddd.ddd', 'dd...dd...dd'],
  aire: ['.cccccccccc.', '..dddddddd..', '....dddd....'],
};
const FAROL = ['...mm...', '..mmmm..', '.moooom.', '.oobboo.', '.oobboo.', '.oOooOo.', '.moooom.', '..mmmm..'];
const ESPINA = ['...r.......r....', '...r...r...r....', '..rrr..r..rrr...', '..rRr.rrr.rRr..r', '.rrRr.rRr.rRrr.r', '.rRRrrrRrrrRRrrr', 'rrRRRrRRRrRRRrRr', 'RRRRRRRRRRRRRRRR'];

function pintar(g: CanvasRenderingContext2D, filas: string[], extra: Record<string, string> = {}): void {
  filas.forEach((f, y) => [...f].forEach((c, x) => {
    const color = extra[c] ?? FIJOS[c];
    if (color) { g.fillStyle = color; g.fillRect(x, y, 1, 1); }
  }));
}

function dibujar(s: Phaser.Scene, clave: string, filas: string[], extra: Record<string, string> = {}): void {
  if (s.textures.exists(clave)) return;
  const t = s.textures.createCanvas(clave, filas[0].length, filas.length)!;
  pintar(t.getContext(), filas, extra);
  t.refresh();
}

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const oscuro = (c: number) => ((c >> 1) & 0x7f7f7f) + ((c >> 2) & 0x3f3f3f);

const filasKipin = (pies: string[]) => [...BROTE, ...CUERPO, ...pies];
const tinte = (i: number) => { const c = COLORES[i % COLORES.length]; return { c: hex(c), d: hex(oscuro(c)) }; };

/** Un kipin suelto para los menús. */
export function lienzoKipin(i: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 12; c.height = 17;
  pintar(c.getContext('2d')!, filasKipin(PIES.quieto), tinte(i));
  return c;
}

export function crearSprites(s: Phaser.Scene): void {
  COLORES.forEach((_, i) => {
    for (const [pose, pies] of Object.entries(PIES))
      dibujar(s, `kipin${i}-${pose}`, filasKipin(pies), tinte(i));
  });
  dibujar(s, 'farol', FAROL);
  dibujar(s, 'espina', ESPINA);
  if (s.textures.exists('luz')) return;
  // Círculo de luz con borde suave, para los niveles a oscuras.
  const luz = s.textures.createCanvas('luz', 128, 128)!, g = luz.getContext();
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, '#fff'); d.addColorStop(0.7, '#fff'); d.addColorStop(1, 'transparent');
  g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  luz.refresh();
}
