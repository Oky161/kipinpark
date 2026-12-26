// Arte original dibujado en código: cada letra es un color de la paleta.
import { oscuro } from '../tema';
import type Phaser from 'phaser';
import type { Tallo } from '../../sim/mundo';
import type { Ojo } from './parpadeo';

export const COLORES = [0xff8a5c, 0x5cd6c0, 0xeebb1f, 0xa07bf0, 0x7cc6ff, 0xff7fb0, 0x8ccb3f, 0x5a6b8c];
/** El color del personaje que manejan entre todos: no es el de nadie. */
export const BLANCO = COLORES.length;
/** Todos los que puede tener un tuki. */
export const TONOS = [...COLORES, 0xdce5f0];
const FIJOS: Record<string, string> = {
  n: '#1b1730', b: '#ffffff', v: '#6fcf6a', V: '#3d8f56', o: '#ffd76a', O: '#ff9f43', m: '#8a6a4f', r: '#e5486d', R: '#8f2747',
  a: '#7cc6ff', A: '#3f7fc0', g: '#9fb0c8', G: '#5a6b8c', p: '#a56be0', P: '#6b3fa0', q: '#3a1f63',
};

/** El tallo muestra la habilidad que da el nivel: cerrado si no hay, dos hojas en pinza, una para cada lado o una hélice. `v` y `V` son las hojas. */
const TALLOS: Record<Tallo | 'vuelo-gira', string[]> = {
  nada: ['.....vv.....', '.....vV.....', '.....V......'],
  mano: ['..vvv..vvv..', '..vv....vv..', '...vVVVVv...'],
  girar: ['.......vvv..', '..VV.vvv....', '..VVVv......'],
  'mano-girar': ['..vvv..VVV..', '..vv....VV..', '...vvVVVV...'],
  vuelo: ['.vvvv..vvvv.', '.....VV.....', '.....VV.....'],
  'vuelo-gira': ['....vVVv....', '.....VV.....', '.....VV.....'],
};
// Tuki: gelatina de un solo ojo con un brote. 12x17 (el brote sobresale de la caja de choque).
const BROTE = ['...vv..vv...', '....vVVv....', '.....V......'];
// La luz viene de arriba a la izquierda: `h` el borde claro, `l` el brillo, `s` y `d` la sombra, `D` lo más oscuro.
// Los pies llegan al borde de la caja de choque: se ve sobre qué está parado, también en la punta. La cabeza va recortada, igual que la del robot.
const CUERPO = [
  '..hhhhhhhh..', '.hllccccccs.', 'hlccccccccss', 'hccccbbbbcss', 'hcccbbbbbbss', 'ccccbbbnnbss',
  'ccccbbbnnbss', 'ccccbbbbbbss', 'cccccbbbbsss', 'cccccccsssss', 'cssssssssssd',
];
const pegar = (filas: string[], y: number, x: number, parche: string[]) =>
  filas.map((f, i) => (parche[i - y] ? f.slice(0, x) + parche[i - y] + f.slice(x + parche[i - y].length) : f));
/** Con el ojo en cruz, para la caída, y cerrado, para quien espera su turno. */
const CUERPO_GOLPE = pegar(CUERPO, 3, 4, ['nbbbbn', 'bnbbnb', 'bbnnbb', 'bnbbnb', 'nbbbbn', 'cbbbbc']);
const CUERPO_DORMIDO = pegar(CUERPO, 3, 4, ['cccccc', 'cccccc', 'cccccc', 'nccccn', 'cnnnnc', 'cccccc']);
/** Las caras de los gestos: cambia el ojo, y lo que haga falta para que se entienda. */
const CARAS: Record<string, string[]> = {
  risa: pegar(CUERPO, 3, 4, ['cccccc', 'cccccc', 'cnnnnc', 'nccccn', 'cccccc', 'cccccc']),
  enojo: pegar(CUERPO, 3, 4, ['nncccc', 'bnnncc', 'bbbnnn', 'bbbnnb', 'bbbbbb', 'cbbbbc']),
  llanto: pegar(CUERPO, 3, 4, ['ccccnn', 'ccnnbb', 'nnbbbb', 'bbbnnb', 'aabnna', 'caaaac']),
  bostezo: pegar(CUERPO, 3, 4, ['cccccc', 'nccccn', 'cnnnnc', 'cccccc', 'ccnncc', 'ccnncc', 'ccnnss']),
  lengua: pegar(CUERPO, 3, 4, ['cbbbbc', 'bbbnnb', 'bbbnnb', 'cbbbbc', 'nnnnnn', 'crrrrs', 'ccrrss']),
  ojos: pegar(CUERPO, 3, 4, ['cbnnbc', 'bbnnbb', 'bbbbbb', 'bbbbbb', 'bbbbbb', 'cbbbbc']),
  'ojos-atras': pegar(CUERPO, 3, 4, ['cbbbbc', 'nnbbbb', 'nnbbbb', 'bbbbbb', 'bbbbbb', 'cbbbbc']),
  'ojos-adelante': pegar(CUERPO, 3, 4, ['cbbbbc', 'bbbbnn', 'bbbbnn', 'bbbbbb', 'bbbbbb', 'cbbbbc']),
  calavera: CUERPO_GOLPE,
};
/** El parpadeo: el párpado baja de arriba hasta la misma curva del dormido. */
const PARPADO = {
  medio: pegar(CUERPO, 3, 4, ['cccccc', 'cccccc', 'cccccc', 'bbbnnb', 'bbbbbb', 'cbbbbc']),
  casi: pegar(CUERPO, 3, 4, ['cccccc', 'cccccc', 'cccccc', 'cccccc', 'bbbnnb', 'cbbbbc']),
  cerrado: CUERPO_DORMIDO,
};
const PIES = {
  quieto: ['ssssssssssdd', 'dddddDDddddd', 'dddddDDddddD'],
  paso: ['ssssssssssdd', 'ddd.dddd.ddD', 'dd...dd...dD'],
  aire: ['ssssssssssdd', '.dddddddddD.', '..dddddddD..'],
};
// Robot: el mismo cuerpo, con antena, visor, juntas de chapa y un tornillo en cada placa.
const ANTENA = ['.....ee.....', '.....ee.....', '.....dd.....'];
const CHAPA = [
  '..hhhhhhhh..', '.hllccccccs.', 'hlccccccccss', 'hcccnnnnnnss', 'hccnnnnbbnns', 'hccnnnnbbnns',
  'cccnnnnbbnns', 'cdccnnnnnnss', 'cccccccsssss', 'dddddddddddD', 'cdccccccssDs',
];
/** El visor en cruz y con una raya, como el ojo del tuki. */
const CHAPA_GOLPE = pegar(CHAPA, 3, 3, ['cnbnnbnc', 'nnbnnbnn', 'nnnbbnnn', 'nnbnnbnn', 'cnbnnbnc']);
const CHAPA_DORMIDA = pegar(CHAPA, 3, 3, ['cnnnnnnc', 'nnnnnnnn', 'nnnnnnnn', 'nnbbbbnn', 'cnnnnnnc']);
/** Las mismas caras, en el visor. */
const CARAS_ROBOT: Record<string, string[]> = {
  risa: pegar(CHAPA, 3, 3, ['cnnnnnnc', 'nnnbbnnn', 'nnbnnbnn', 'nnbnnbnn', 'cnnnnnnc']),
  enojo: pegar(CHAPA, 3, 3, ['cbnnnnnc', 'nbbbnnnn', 'nnbbbbnn', 'nnnbbbnn', 'cnnnnnnc']),
  llanto: pegar(CHAPA, 3, 3, ['cnnnnbnc', 'nnnbbbnn', 'nnbbbbnn', 'nnnaannn', 'cnnaannc']),
  bostezo: pegar(CHAPA, 3, 3, ['cnnnnnnc', 'nnbbbbnn', 'nnnnnnnn', 'nnnbbnnn', 'cnnbbnnc']),
  lengua: pegar(CHAPA, 3, 3, ['cnnbbnnc', 'nnnbbnnn', 'nnnnnnnn', 'nnrrrrnn', 'cnnrrnnc']),
  ojos: pegar(CHAPA, 3, 3, ['cnnbbnnc', 'nnnbbnnn', 'nnnnnnnn', 'nnnnnnnn', 'cnnnnnnc']),
  'ojos-atras': pegar(CHAPA, 3, 3, ['cnnnnnnc', 'nbbnnnnn', 'nbbnnnnn', 'nnnnnnnn', 'cnnnnnnc']),
  'ojos-adelante': pegar(CHAPA, 3, 3, ['cnnnnnnc', 'nnnnnbbn', 'nnnnnbbn', 'nnnnnnnn', 'cnnnnnnc']),
  calavera: CHAPA_GOLPE,
};
/** Quién es quién en el cartel y en los números: 7x8. */
const MINI = {
  tuki: ['..v.v..', '...V...', '.ccccc.', 'ccbbbcc', 'ccbnbcc', 'ccbbbcc', 'ccccccc', '.ddddd.'],
  robot: ['...e...', '...d...', '.hcccc.', 'ccnnncc', 'cnnnbnc', 'ccnnncc', 'dcccccd', '.ddddd.'],
};
const FAROL = ['...mm...', '..mmmm..', '.moooom.', '.oobboo.', '.oobboo.', '.oOooOo.', '.moooom.', '..mmmm..'];
const ESPINA = ['...rR...', '...rR...', '..rrRR..', '..rrRR..', '.rrrRRR.', '.rrrRRR.', 'rrrrRRRR', 'rrrrRRRR'].map((f) => f + f);
/** Cambia el contorno oscuro por un color de la pieza. */
const contorno = (c: string, filas: string[]) => filas.map((f, y) => [...f].map((q, x) =>
  (q === 'n' && [f[x - 1], f[x + 1], filas[y - 1]?.[x], filas[y + 1]?.[x]].some((v) => !v || v === '.') ? c : q)).join(''));

const SUELTOS: Record<string, string[]> = {
  farol: FAROL, espina: ESPINA,
  gomoso: ['....aaaa....', '..aaaaaaaa..', '.aabaaaaaaa.', '.abbaaaaaaa.', 'aaaaannaanna', 'aaaaannaanna', 'aaaaaaaaaaaa', 'aaaaaannnaaa',
    'AaaaaaaaaaaA', '.AAAAAAAAAA.'],
  erizo: ['..G..GG..G..', '.GG.GGGG.GG.', '.GGGGGGGGGG.', 'GGGGGGGGGGGG', '.GbbGGGGbbG.', 'GGbnGGGGbnGG', '.GGGGGGGGGG.', 'GGGGGGGGGGGG',
    '.GGGGGGGGGG.', '.nn.nnnn.nn.'],
  fantasma: ['....bbbbbb....', '..bbbbbbbbbb..', '.bbbbbbbbbbbb.', '.bbbnnbbbbnnb.', 'bbbbnnbbbbnnbb', 'bbbbnnbbbbnnbb', 'bbbbbbbbbbbbbb',
    'bbbrnnnnnnrbbb', 'bbbbnrrrrnbbbb', 'bbbbbnnnnbbbbb', 'gbbbbbbbbbbbbg', 'gbbbbbbbbbbbbg', 'gbbg.gbbg.gbbg', '.gg...gg...gg.'],
  'fantasma-quieto': ['....gggggg....', '..gggggggggg..', '.gggggggggggg.', '.ggbbbggbbbgg.', 'gggbbbggbbbggg', 'ggbbbbggbbbbgg', 'ggbbbbggbbbbgg',
    'ggggggggggggGg', 'gggggnnnnggggg', 'gggggggggggggg', 'GggggggggggggG', 'GggggggggggggG', 'GggG.GggG.GggG', '.GG...GG...GG.'],
  pelota: contorno('R', ['...nnnn...', '.nnbbrrnn.', '.nbbbrrrn.', 'nbbbbrrrrn', 'nbbbbrrrrn', 'nrrrrbbbbn', 'nrrrrbbbbn', '.nrrrbbbn.',
    '.nnrrbbnn.', '...nnnn...']),
  reloj: contorno('r', ['..rr..rr..', '..nnnnnn..', '.nbbnbbbn.', 'nbbbnbbbbn', 'nbbbnbbbbn', 'nbbbnnnbbn', 'nbbbbbbbbn', '.nbbbbbbn.',
    '..nnnnnn..', '.n......n.']),
  semilla: ['...VV...', '..vV....', '..OOOO..', '.OooOOO.', '.OooOOO.', '.OOOOOO.', '.OOOOOO.', '..OOOO..'],
  // La de un solo jugador: de su color y con el ojo del tuki.
  'semilla-propia': ['...VV...', '..vV....', '..cccc..', '.ccbbcc.', '.cbbnbc.', '.cbbnbc.', '.ccbbcc.', '..dddd..'],
  vida: ['.nnn.nnn.', 'nrrnnrrrn', 'nrbrrrrrn', 'nrrrrrrrn', '.nrrrrrn.', '..nrrrn..', '...nrn...', '....n....'],
  'semilla-falta': ['...GG...', '..GG....', '..GGGG..', '.G....G.', '.G....G.', '.G....G.', '.G....G.', '..GGGG..'],
  escudo: contorno('A', ['nnnn.', 'naan.', 'naaan', 'naaan', 'nabbn', 'nabbn', 'nbbbn', 'nbbbn', 'nbbbn', 'nabbn', 'nabbn', 'naaan', 'naaan',
    'naaan', 'naan.', 'nnnn.']),
  calavera: contorno('G', ['.nnnnnnn.', 'nbbbbbbbn', 'nbnnbnnbn', 'nbnnbnnbn', 'nbbbnbbbn', '.nbbbbbn.', '.nbnbnbn.', '..nnnnn..']),
  diana: contorno('R', ['..nnnnnn..', '.nrrrrrrn.', 'nrrbbbbrrn', 'nrbbbbbbrn', 'nrbbrrbbrn', 'nrbbrrbbrn', 'nrbbbbbbrn', 'nrrbbbbrrn',
    '.nrrrrrrn.', '..nnnnnn..']),
  rodillo: contorno('m', ['..nnnnnn..', '.nmmmmmmn.', 'nmmoooommn', 'nmoommoomn', 'nmommmmomn', 'nmommmmomn', 'nmoommoomn', 'nmmoooommn',
    '.nmmmmmmn.', '..nnnnnn..']),
  // Habilidades sueltas en el mapa: bota, guante, casco y alas.
  'poder-salto': ['..vvvv....', '..vvvv....', '..vvvv....', '..vvvvvv..', '..vvvvvvv.', '..VVVVVVV.', '...g..g...', '..g..g....', '...g..g...', '..g..g....'],
  'poder-fuerza': ['..rr.rr...', '.rrrrrrrr.', '.rrrrrrrr.', 'rrrrrrrrr.', 'rrrrrrrrr.', '.rrrrrrrr.', '..RRRRRR..', '..bbbbbb..', '..bbbbbb..', '..gggggg..'],
  'poder-romper': ['....oo....', '....oo....', '..oooooo..', '.oooooooo.', '.oobooooo.', 'oobooooooo', 'oooooooooo', 'OOOOOOOOOO', 'OO......OO', '..........'],
  'poder-planear': ['bb......bb', 'bbb....bbb', 'bbbb..bbbb', 'abbb..bbba', 'abbbbbbbba', '.abbbbbba.', '.aabbbbaa.', '..aa..aa..', '..........', '..........'],
  // Imán: con él se camina por el techo.
  'poder-techo': ['bbb....bbb', 'bbb....bbb', 'aaa....aaa', 'aaa....aaa', 'aaa....aaa', 'aaa....aaa', 'aaaa..aaaa', 'aaaaaaaaaa', '.AAAAAAAA.', '..AAAAAA..'],
  // Lo mismo, puesto.
  'lleva-salto': ['bbbbb.bbbbb..', 'vvvvv.vvvvv..', 'vvvvvvvvvvvv.', 'VVVVVVVVVVVV.'],
  'lleva-fuerza': ['.rrr.', 'rrrrr', 'rrrrr', '.RRR.'],
  'lleva-romper': ['.....oo.....', '...oooooo...', '.oobooooooo.', 'ooboooooooo.', 'OOOOOOOOOOOO'],
  'lleva-techo': ['bbb......bbb', 'aaa......aaa', 'aaaaaaaaaaaa', '.AAAAAAAAAA.'],
  'lleva-planear': ['bb...', 'bbbb.', 'abbbb', '.abbb', '..aab'],
  'lleva-planear-abre': ['bbb........', 'bbbbbbbb...', 'abbbbbbbbbb', '.aabbbbbbbb', '...aa.aa.aa'],
  rueda: ['...GGGG...', '.GGGGGGGG.', '.GGggggGG.', 'GGgGGGGgGG', 'GGgGbbGgGG', 'GGgGbbGgGG', 'GGgGGGGgGG', '.GGggggGG.', '.GGGGGGGG.',
    '...GGGG...'].map((f, y) => (y === 2 ? '.GGggGGGG.' : f)),
  // Cara del tragón, en dos poses.
  'tragon-0': ['.....pppppppp.........', '...ppbbbbbbbbpp.......', '..ppbbbbbbbbbbpp......', '..pbbbbbbnnnbbbp......', '..pbbbbbbnnnbbbp......',
    '..pbbbbbbnnnbbbp......', '..ppbbbbbbbbbbpp......', '...ppbbbbbbbbpp.......', '.....pppppppp.........', '......................',
    '..qqqqqqqqqqqqqqqqqq..', '.qqbbqbbqbbqbbqbbqqqq.', '.qqbqqbqqbqqbqqbqqqqq.', '.qrrrrrrrrrrrrrrrrqqq.', '.qqrrrrrrrrrrrrrrqqqq.',
    '.qqqbqqbqqbqqbqqbqqqq.', '.qqbbqbbqbbqbbqbbqqqq.', '..qqqqqqqqqqqqqqqqqq..'],
  'tragon-1': ['.....pppppppp.........', '...ppbbbbbbbbpp.......', '..ppbbbbbbbbbbpp......', '..pbbbbbbnnnbbbp......', '..pbbbbbbnnnbbbp......',
    '..pbbbbbbnnnbbbp......', '..ppbbbbbbbbbbpp......', '...ppbbbbbbbbpp.......', '.....pppppppp.........', '......................',
    '......................', '......................', '..qqqqqqqqqqqqqqqqqq..', '.qqbbqbbqbbqbbqbbqqqq.', '.qqqbbqbbqbbqbbqbqqqq.',
    '..qqqqqqqqqqqqqqqqqq..', '......................', '......................'],
};
/** Números finos de 4x7, con la forma de la letra del juego: se dibujan con borde para que se lean sobre cualquier fondo. */
const NUMEROS: Record<string, string[]> = {
  0: ['.##.', '#..#', '#..#', '#..#', '#..#', '#..#', '.##.'],
  1: ['..#.', '.##.', '..#.', '..#.', '..#.', '..#.', '.###'],
  2: ['.##.', '#..#', '...#', '..#.', '.#..', '#...', '####'],
  3: ['###.', '...#', '...#', '.##.', '...#', '...#', '###.'],
  4: ['#..#', '#..#', '#..#', '####', '...#', '...#', '...#'],
  5: ['####', '#...', '###.', '...#', '...#', '#..#', '.##.'],
  6: ['.##.', '#...', '###.', '#..#', '#..#', '#..#', '.##.'],
  7: ['####', '...#', '...#', '..#.', '..#.', '.#..', '.#..'],
  8: ['.##.', '#..#', '#..#', '.##.', '#..#', '#..#', '.##.'],
  9: ['.##.', '#..#', '#..#', '.###', '...#', '...#', '.##.'],
  ',': ['....', '....', '....', '....', '....', '.#..', '#...'],
  '<': ['....', '..#.', '.#..', '#...', '.#..', '..#.', '....'],
  '?': ['.##.', '#..#', '...#', '..#.', '.#..', '....', '.#..'],
};
/** Lo que ocupa cada cifra, con su borde. */
export const CIFRA = 7;
export const COLOR_NUMERO = { blanco: '#ffffff', ocre: '#ffd76a', rojo: '#ff8fa6', azul: '#7cc6ff' };
export type ColorNumero = keyof typeof COLOR_NUMERO;
/** Flechas y destello: lo que hace cada tecla. Van dentro de una tecla dibujada. */
export const SIGNOS: Record<string, string[]> = {
  izquierda: ['...n...', '..nn...', '.nnnnnn', 'nnnnnnn', '.nnnnnn', '..nn...', '...n...'],
  derecha: ['...n...', '...nn..', 'nnnnnn.', 'nnnnnnn', 'nnnnnn.', '...nn..', '...n...'],
  saltar: ['...n...', '..nnn..', '.nnnnn.', 'nnnnnnn', '..nnn..', '..nnn..', '..nnn..'],
  bajar: ['..nnn..', '..nnn..', '..nnn..', 'nnnnnnn', '.nnnnn.', '..nnn..', '...n...'],
  accion: ['...n...', '...n...', '..nnn..', 'nnnnnnn', '..nnn..', '...n...', '...n...'],
};
export { SUELTOS };

/** Dibuja un número en `g` y devuelve cuánto ocupa de ancho. */
export function pintarNumero(g: CanvasRenderingContext2D, texto: string, x: number, y: number, color: ColorNumero): number {
  [...texto].forEach((c, i) => {
    const puntos = (NUMEROS[c] ?? NUMEROS['?']).flatMap((f, b) => [...f].flatMap((q, a) => (q === '#' ? [[x + 1 + i * CIFRA + a, y + 1 + b]] : [])));
    g.fillStyle = FIJOS.n;
    for (const [a, b] of puntos) g.fillRect(a - 1, b - 1, 3, 3);
    g.fillStyle = COLOR_NUMERO[color];
    for (const [a, b] of puntos) g.fillRect(a, b, 1, 1);
  });
  return texto.length * CIFRA;
}
export function pintarEn(g: CanvasRenderingContext2D, filas: string[], x: number, y: number, extra?: Record<string, string>): void {
  g.save(); g.translate(x, y); pintar(g, filas, extra); g.restore();
}

function pintar(g: CanvasRenderingContext2D, filas: string[], extra: Record<string, string> = {}): void {
  filas.forEach((f, y) => [...f].forEach((c, x) => {
    const color = extra[c] ?? FIJOS[c];
    if (color) { g.fillStyle = color; g.fillRect(x, y, 1, 1); }
  }));
}

/** Sube la textura a la placa. Phaser repite las que miden potencias de dos, y el borde de enfrente asomaba como una raya. */
export function subir(t: Phaser.Textures.CanvasTexture): Phaser.Textures.CanvasTexture {
  t.refresh();
  const { renderer } = t.manager.game, q = t.source[0];
  if ('updateCanvasTexture' in renderer && q.glTexture) renderer.updateCanvasTexture(t.canvas, q.glTexture, q.flipY, true);
  return t;
}

function dibujar(s: Phaser.Scene, clave: string, filas: string[], extra: Record<string, string> = {}): void {
  if (s.textures.exists(clave)) return;
  const t = s.textures.createCanvas(clave, filas[0].length, filas.length)!;
  pintar(t.getContext(), filas, extra);
  subir(t);
}

export const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
/** Color a `k` de camino entre dos. */
export const mezclar = (a: string, b: string, k: number) => {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, '0')).join('')}`;
};

const filasRobot = (pies: string[]) => [...ANTENA, ...CHAPA, ...pies];
const filasTuki = (pies: string[], cuerpo = CUERPO) => [...BROTE, ...cuerpo, ...pies];
/** El color de cada uno, aclarado si hace falta para leer un nombre. */
export const colorNombre = (i: number) => (i === 7 ? '#b9c6dc' : i === 3 ? '#c9b0ff' : hex(COLORES[i % COLORES.length]));
/** Los tonos de volumen de un color. `d`: cuánto se oscurece la sombra fuerte. */
const luces = (c: string, d: number) => ({ h: mezclar(c, '#ffffff', 0.32), l: mezclar(c, '#ffffff', 0.7), s: mezclar(c, FIJOS.n, 0.13), d: mezclar(c, FIJOS.n, d), D: mezclar(c, FIJOS.n, d + 0.16) });
export const tinte = (i: number) => {
  const c = hex(TONOS[i % TONOS.length]);
  return { c, ...luces(c, 0.28) };
};

/** El color de siempre, más gris y apagado, para que no se pierda contra el cielo; la bolita de la antena lo lleva puro. */
const metal = (i: number) => {
  const e = tinte(i).c, c = mezclar(e, '#8494a6', 0.36);
  return { e, c, ...luces(c, 0.42), h: mezclar(c, '#ffffff', 0.2), l: mezclar(c, '#ffffff', 0.5) };
};

export const pintarMini = (g: CanvasRenderingContext2D, color: number, bot: boolean, x: number, y: number): void =>
  pintarEn(g, bot ? MINI.robot : MINI.tuki, x, y, bot ? metal(color) : tinte(color));

/** Una marca por cada uno que hace falta: la carita entera si hay lugar, solo el ojo o un punto. */
export const MARCAS = { carita: { w: 7, h: 8 }, ojo: { w: 5, h: 5 }, punto: { w: 3, h: 3 } };
export type Talla = keyof typeof MARCAS;
const DIBUJO: Record<Talla, { tuki: string[]; robot: string[] }> = {
  carita: MINI,
  ojo: { tuki: ['.ccc.', 'cbbbc', 'cbnbc', 'cbbbc', '.ccc.'], robot: ['.ccc.', 'cnnnc', 'cnbnc', 'cnnnc', '.ccc.'] },
  punto: { tuki: ['ccc', 'cbc', 'ccc'], robot: ['ccc', 'cnc', 'ccc'] },
};
/** Lo que falta: un hueco un poco más oscuro que la pieza o, flotando, gris. */
const HUECO: Record<string, [borde: string, ojo: string]> = { madera: ['#855d45', '#a47a55'], ascensor: ['#2c8f86', '#7ad9c8'], aire: ['#8496a8', '#c9d5de'] };
/** Con color -1 todavía falta. */
export const pintarMarca = (g: CanvasRenderingContext2D, talla: Talla, color: number, bot: boolean, material: string): void => {
  const filas = DIBUJO[talla], [borde, ojo] = HUECO[material];
  if (color < 0) pintarEn(g, filas.tuki, 0, 0, { c: material === 'aire' ? '#9fb0c0' : borde, d: borde, b: ojo, n: borde, v: borde, V: borde });
  else pintarEn(g, bot ? filas.robot : filas.tuki, 0, 0, bot ? metal(color) : tinte(color));
};

/** Lo mismo para una caja: un marco de madera vacío, que se llena cuando la ponen. */
export const pintarMarcaCaja = (g: CanvasRenderingContext2D, talla: Talla, puesta: boolean, material: string): void => {
  const { w, h } = MARCAS[talla], lado = Math.min(w, h), y = h - lado;
  g.fillStyle = '#855d45'; g.fillRect(0, y, w, lado);
  g.fillStyle = puesta ? '#d9a066' : HUECO[material][0]; g.fillRect(1, y + 1, w - 2, lado - 2);
};

/** El mismo color, para leerse sobre el cielo y los paneles: oscurecido de día, el aclarado de noche. */
export const colorTexto = (i: number) => (oscuro() ? colorNombre(i) : mezclar(hex(COLORES[i % COLORES.length]), '#21484c', [0.25, 0.45, 0.4, 0.15, 0.4, 0.25, 0.45, 0][i % 8]));

/** Un tuki suelto para los menús, o su versión robot. */
export function lienzoTuki(i: number, bot = false): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 12; c.height = 17;
  if (bot) pintar(c.getContext('2d')!, filasRobot(PIES.quieto), metal(i));
  else pintarTuki(c, i, '');
  return c;
}

/** Vuelve a pintar el tuki de un menú con el ojo como esté. */
export function pintarTuki(c: HTMLCanvasElement, i: number, ojo: Ojo): void {
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, c.width, c.height);
  pintar(g, filasTuki(PIES.quieto, ojo ? PARPADO[ojo] : CUERPO), tinte(i));
}

/** Los tukis y los robots con el tallo que toca en el nivel. Cada tallo se pinta la primera vez que hace falta. */
export function crearTallos(s: Phaser.Scene, tallo: Tallo): void {
  const v = TALLOS[tallo], gira = tallo === 'vuelo' ? TALLOS['vuelo-gira'] : v;
  // En el robot, lo mismo hecho con la antena.
  const deRobot = (t: string[]) => (tallo === 'nada' ? ANTENA : t.map((f) => f.replace(/v/g, 'e').replace(/V/g, 'd')));
  TONOS.forEach((_, i) => {
    const tuki = (pose: string, cuerpo: string[], pies: string[], t = v) => dibujar(s, `tuki${i}-${tallo}-${pose}`, [...t, ...cuerpo, ...pies], tinte(i));
    const robot = (pose: string, cuerpo: string[], pies: string[], t = v) => dibujar(s, `robot${i}-${tallo}-${pose}`, [...deRobot(t), ...cuerpo, ...pies], metal(i));
    for (const [pose, pies] of Object.entries(PIES)) { tuki(pose, CUERPO, pies); robot(pose, CHAPA, pies); }
    tuki('gira', CUERPO, PIES.aire, gira); robot('gira', CHAPA, PIES.aire, gira);
    tuki('golpe', CUERPO_GOLPE, PIES.aire); robot('golpe', CHAPA_GOLPE, PIES.aire);
    tuki('dormido', CUERPO_DORMIDO, PIES.quieto); robot('dormido', CHAPA_DORMIDA, PIES.quieto);
    for (const [cara, filas] of Object.entries(CARAS)) { tuki(cara, filas, PIES.quieto); robot(cara, CARAS_ROBOT[cara], PIES.quieto); }
    for (const ojo of ['medio', 'casi'] as const) tuki(ojo, PARPADO[ojo], PIES.quieto);
  });
  dibujar(s, `tallo-${tallo}-tuki`, v); dibujar(s, `tallo-${tallo}-robot`, deRobot(v), { e: FIJOS.g, d: FIJOS.G });
}

export function crearSprites(s: Phaser.Scene): void {
  TONOS.forEach((_, i) => {
    dibujar(s, `pelota${i}`, SUELTOS.pelota, { r: tinte(i).c, R: tinte(i).d });
    dibujar(s, `semilla${i}`, SUELTOS['semilla-propia'], tinte(i));
  });
  // Con una fila vacía de cada lado: si no, la base de la espina asomaba como una raya sobre la punta.
  dibujar(s, 'espina', ['.'.repeat(16), ...ESPINA, '.'.repeat(16)]);
  for (const [clave, filas] of Object.entries(SUELTOS)) dibujar(s, clave, filas);
  if (s.textures.exists('luz')) return;
  for (const color of Object.keys(COLOR_NUMERO) as ColorNumero[]) for (const c of Object.keys(NUMEROS)) {
    const t = s.textures.createCanvas(`n${c}-${color}`, 6, 9)!;
    pintarNumero(t.getContext(), c, 0, 0, color);
    t.refresh();
  }
  // Borde del tragón: gelatina con ondas que se repite hacia arriba y abajo.
  const cuerpo = s.textures.createCanvas('tragon', 64, 64)!, b = cuerpo.getContext();
  // Con aire a los dos lados: al repetirse, el borde de la textura asomaba como una raya vertical.
  b.translate(16, 0);
  for (let y = 0; y < 64; y++) {
    const x = Math.round(24 + 5 * Math.sin((y / 32) * Math.PI) + 2 * Math.sin((y / 16) * Math.PI));
    b.fillStyle = FIJOS.P; b.fillRect(0, y, x, 1);
    b.fillStyle = FIJOS.p; b.fillRect(x - 5, y, 3, 1);
    b.fillStyle = FIJOS.q; b.fillRect(x, y, 1, 1);
    if (y % 13 === 5) { b.fillStyle = FIJOS.p; b.fillRect((y * 7) % 14, y, 3, 2); }
    if (y % 17 === 9) { b.fillStyle = FIJOS.q; b.fillRect((y * 5) % 12, y, 2, 2); }
  }
  subir(cuerpo);
  // Círculo de luz con borde suave, para los niveles a oscuras.
  const luz = s.textures.createCanvas('luz', 128, 128)!, g = luz.getContext();
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, '#fff'); d.addColorStop(0.7, '#fff'); d.addColorStop(1, 'transparent');
  g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  subir(luz);
}
