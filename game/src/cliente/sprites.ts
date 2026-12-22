// Arte original dibujado en código: cada letra es un color de la paleta.
import type Phaser from 'phaser';

export const COLORES = [0xff8a5c, 0x5cd6c0, 0xf7d154, 0xb48cff, 0x7cc6ff, 0xff7fb0, 0xa6e05a, 0xf2ead8];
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

function dibujar(s: Phaser.Scene, clave: string, filas: string[], extra: Record<string, string> = {}): void {
  if (s.textures.exists(clave)) return;
  const t = s.textures.createCanvas(clave, filas[0].length, filas.length)!;
  const g = t.getContext();
  filas.forEach((f, y) => [...f].forEach((c, x) => {
    const color = extra[c] ?? FIJOS[c];
    if (color) { g.fillStyle = color; g.fillRect(x, y, 1, 1); }
  }));
  t.refresh();
}

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const oscuro = (c: number) => ((c >> 1) & 0x7f7f7f) + ((c >> 2) & 0x3f3f3f);

export function crearSprites(s: Phaser.Scene): void {
  COLORES.forEach((c, i) => {
    for (const [pose, pies] of Object.entries(PIES))
      dibujar(s, `kipin${i}-${pose}`, [...BROTE, ...CUERPO, ...pies], { c: hex(c), d: hex(oscuro(c)) });
  });
  dibujar(s, 'farol', FAROL);
  dibujar(s, 'espina', ESPINA);
}
