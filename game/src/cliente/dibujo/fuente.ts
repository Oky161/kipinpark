// Letra propia de píxeles. Los mismos dibujos sirven para la página (se arma un TTF en memoria) y para el juego.

/** Filas separadas por barras. Terminan en la línea de base; con `_` adelante, las dos últimas cuelgan. */
const LETRAS: Record<string, string> = {
  A: '.xxx./xx.xx/x...x/x...x/xxxxx/x...x/x...x', B: 'xxxx./x...x/x...x/xxxx./x...x/x...x/xxxx.', C: '.xxx./x...x/x..../x..../x..../x...x/.xxx.',
  D: 'xxxx./x...x/x...x/x...x/x...x/x...x/xxxx.', E: 'xxxx/x.../x.../xxx./x.../x.../xxxx', F: 'xxxx/x.../x.../xxx./x.../x.../x...',
  G: '.xxx./x...x/x..../x.xxx/x...x/x...x/.xxx.', H: 'x...x/x...x/x...x/xxxxx/x...x/x...x/x...x', I: 'xxx/.x./.x./.x./.x./.x./xxx',
  J: '..xx/...x/...x/...x/...x/x..x/.xx.', K: 'x...x/x..x./x.x../xx.../x.x../x..x./x...x', L: 'x.../x.../x.../x.../x.../x.../xxxx',
  M: 'x...x/xx.xx/x.x.x/x.x.x/x...x/x...x/x...x', N: 'x...x/xx..x/x.x.x/x..xx/x...x/x...x/x...x', O: '.xxx./x...x/x...x/x...x/x...x/x...x/.xxx.',
  P: 'xxxx./x...x/x...x/xxxx./x..../x..../x....', Q: '.xxx./x...x/x...x/x...x/x.x.x/x..x./.xx.x', R: 'xxxx./x...x/x...x/xxxx./x.x../x..x./x...x',
  S: '.xxx./x...x/x..../.xxx./....x/x...x/.xxx.', T: 'xxxxx/..x../..x../..x../..x../..x../..x..', U: 'x...x/x...x/x...x/x...x/x...x/x...x/.xxx.',
  V: 'x...x/x...x/x...x/x...x/.x.x./.x.x./..x..', W: 'x...x/x...x/x...x/x.x.x/x.x.x/xx.xx/x...x', X: 'x...x/x...x/.x.x./..x../.x.x./x...x/x...x',
  Y: 'x...x/x...x/.x.x./..x../..x../..x../..x..', Z: 'xxxxx/....x/...x./..x../.x.../x..../xxxxx',
  a: '.xx./...x/.xxx/x..x/.xxx', b: 'x.../x.../xxx./x..x/x..x/x..x/xxx.', c: '.xx/x../x../x../.xx', d: '...x/...x/.xxx/x..x/x..x/x..x/.xxx',
  e: '.xx./x..x/xxxx/x.../.xxx', f: '.xx/x../xxx/x../x../x../x..', g: '_.xxx/x..x/x..x/x..x/.xxx/...x/xxx.', h: 'x.../x.../xxx./x..x/x..x/x..x/x..x',
  i: 'x/./x/x/x/x/x', j: '_.x/../.x/.x/.x/.x/.x/.x/x.', k: 'x.../x.../x..x/x.x./xx../x.x./x..x', l: 'x./x./x./x./x./x./.x',
  m: 'xx.x./x.x.x/x.x.x/x.x.x/x.x.x', n: 'xxx./x..x/x..x/x..x/x..x', o: '.xx./x..x/x..x/x..x/.xx.', p: '_xxx./x..x/x..x/x..x/xxx./x.../x...',
  q: '_.xxx/x..x/x..x/x..x/.xxx/...x/...x', r: 'x.x/xx./x../x../x..', s: '.xxx/x.../.xx./...x/xxx.', t: 'x../x../xxx/x../x../x../.xx',
  u: 'x..x/x..x/x..x/x..x/.xxx', v: 'x...x/x...x/.x.x./.x.x./..x..', w: 'x.x.x/x.x.x/x.x.x/x.x.x/.x.x.', x: 'x..x/x..x/.xx./x..x/x..x',
  y: '_x..x/x..x/x..x/x..x/.xxx/...x/xxx.', z: 'xxxx/...x/.xx./x.../xxxx', 'ı': 'x/x/x/x/x',
  0: '.xx./x..x/x..x/x..x/x..x/x..x/.xx.', 1: '.x./xx./.x./.x./.x./.x./xxx', 2: '.xx./x..x/...x/..x./.x../x.../xxxx', 3: 'xxx./...x/...x/.xx./...x/...x/xxx.',
  4: 'x..x/x..x/x..x/xxxx/...x/...x/...x', 5: 'xxxx/x.../xxx./...x/...x/x..x/.xx.', 6: '.xx./x.../xxx./x..x/x..x/x..x/.xx.',
  7: 'xxxx/...x/...x/..x./..x./.x../.x..',
  8: '.xx./x..x/x..x/.xx./x..x/x..x/.xx.', 9: '.xx./x..x/x..x/.xxx/...x/...x/.xx.',
  '.': 'x', ',': '_.x/.x/x.', ':': 'x/././x', ';': '_.x/../../.x/.x/x.', '!': 'x/x/x/x/x/./x', '¡': 'x/./x/x/x/x/x',
  '?': '.xx./x..x/...x/..x./.x../..../.x..', '¿': '..x./..../..x./.x../x.../x..x/.xx.',
  '-': 'xxx/.../...', _: 'xxxx', "'": 'x/x/./././.', '"': 'x.x/x.x/.../.../.../.../...', '(': '.x/x./x./x./x./x./.x', ')': 'x./.x/.x/.x/.x/.x/x.',
  '/': '..x/..x/.x./.x./.x./x../x..', '+': '.x./xxx/.x./...', '=': 'xxx/.../xxx/...', '%': 'x..x/...x/..x./.xx./.x../x.../x..x',
  '&': '.xx../x..x./.xx../.xx.x/x..x./x..x./.xx.x',
  '#': '.x.x./xxxxx/.x.x./xxxxx/.x.x.', '*': 'x.x/.x./x.x/.../...', '·': 'x/./.', '…': 'x.x.x', '<': '..x/.x./x../.x./..x',
  '>': 'x../.x./..x/.x./x..', '@': '.xxx./x...x/x.xxx/x.xxx/x.xx./x..../.xxx.',
  '←': '..x../.xx../xxxxx/.xx../..x..', '→': '..x../..xx./xxxxx/..xx./..x..', '↑': '..x../.xxx./xxxxx/..x../..x..', '↓': '..x../..x../xxxxx/.xxx./..x..',
};
const TILDES: Record<string, string[]> = { '\u0301': ['.x', 'x.'], '\u0303': ['.x.x', 'x.x.'], '\u0308': ['x.x'], '\u0300': ['x.',
  '.x'], '\u0302': ['.x.', 'x.x'] };

/** Altura de la línea de base y total, en píxeles de la letra. */
const BASE = 10, ALTURA = 12;
export interface Glifo { w: number; puntos: [number, number][] }
const hechos = new Map<string, Glifo | null>();

/** Los píxeles de una letra, o null si no está dibujada. `y` va de 0 a 12, con la base en 10. */
function glifo(c: string): Glifo | null {
  if (hechos.has(c)) return hechos.get(c)!;
  let g: Glifo | null = null;
  if (c === ' ' || c === '\u00a0') g = { w: 3, puntos: [] };
  else {
    const [letra, tilde] = [...c.normalize('NFD')];
    const dibujo = LETRAS[tilde && letra === 'i' ? 'ı' : letra];
    if (dibujo && (!tilde || TILDES[tilde])) {
      const cuelga = dibujo.length > 1 && dibujo[0] === '_', filas = (cuelga ? dibujo.slice(1) : dibujo).split('/');
      const arriba = BASE + (cuelga ? 2 : 0) - filas.length;
      const marca = tilde ? TILDES[tilde] : [], w = Math.max(filas[0].length, marca[0]?.length ?? 0);
      const corre = Math.floor((w - filas[0].length) / 2), correTilde = Math.ceil((w - (marca[0]?.length ?? 0)) / 2);
      const leer = (fs: string[], x: number, y: number) => fs.flatMap((f, b) =>
        [...f].flatMap((p, a) => (p === 'x' ? [[x + a, y + b] as [number, number]] : [])));
      g = { w, puntos: [...leer(filas, corre, arriba), ...leer(marca, correTilde, arriba - 1 - marca.length)] };
    }
  }
  hechos.set(c, g);
  return g;
}

/** Texto con borde en un lienzo nuevo, a `k` píxeles reales por punto. Lo que no está dibujado sale con la letra del sistema. */
export function lienzoTexto(texto: string, color: string, borde: string, k: number): HTMLCanvasElement {
  const c = document.createElement('canvas'), gs = [...texto].map(glifo);
  const g = c.getContext('2d')!;
  if (gs.some((q) => !q)) {
    const letra = `bold ${9 * k}px monospace`;
    g.font = letra;
    c.width = Math.ceil(g.measureText(texto).width) + 2 * k; c.height = (ALTURA + 1) * k;
    g.font = letra; g.lineJoin = 'round'; g.lineWidth = 2 * k; g.strokeStyle = borde; g.fillStyle = color;
    g.strokeText(texto, k, BASE * k); g.fillText(texto, k, BASE * k);
    return c;
  }
  c.width = (gs.reduce((t, q) => t + q!.w + 1, 0) + 1) * k; c.height = (ALTURA + 1) * k;
  for (const fondo of [true, false]) {
    let x = 1;
    g.fillStyle = fondo ? borde : color;
    for (const q of gs) {
      for (const [a, b] of q!.puntos) if (fondo) g.fillRect((x + a - 1) * k, (b - 1) * k, 3 * k, 3 * k); else g.fillRect((x + a) * k, b * k, k, k);
      x += q!.w + 1;
    }
  }
  return c;
}

/** Un pintor con el texto, a `k` píxeles por punto y 12 puntos de alto. Solo con letras dibujadas. */
export const pintarTexto = (texto: string, color: string, k = 1) => (g: CanvasRenderingContext2D): void => {
  let x = 0;
  g.fillStyle = color;
  for (const c of texto) {
    const q = glifo(c)!;
    for (const [a, b] of q.puntos) g.fillRect((x + a) * k, b * k, k, k);
    x += q.w + 1;
  }
};
export const anchoTexto = (texto: string): number => [...texto].reduce((t, c) => t + glifo(c)!.w + 1, -1);

/** Arma un TTF mínimo: 8 píxeles por eme, así 16, 24 y 32 px caen justo en la grilla. */
function armarTtf(): ArrayBuffer {
  const P = 128, M = 1024;
  const letras = [...new Set([' ', '\u00a0', ...Object.keys(LETRAS), ...'áéíóúüñÁÉÍÓÚÜÑàèìòùâêîôûãõäëïö'])].filter((c) => glifo(c))
    .sort((a, b) => a.charCodeAt(0) - b.charCodeAt(0));
  const u16 = (...v: number[]) => v.flatMap((n) => [(n >> 8) & 255, n & 255]);
  const u32 = (...v: number[]) => v.flatMap((n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);

  const glyf: number[] = [], loca = [0], hmtx: number[] = [];
  let maxPuntos = 4, maxContornos = 1;
  const agregar = (g: Glifo) => {
    // Un rectángulo por tramo horizontal; baja un poco sobre el de abajo para que no queden rayas.
    const hay = new Set(g.puntos.map(([x, y]) => `${x},${y}`));
    const rects: number[][] = [];
    for (const [x, y] of g.puntos) {
      if (hay.has(`${x - 1},${y}`)) continue;
      let fin = x; while (hay.has(`${fin + 1},${y}`)) fin++;
      rects.push([x * P, (BASE - y - 1) * P, (fin + 1) * P, (BASE - y) * P]);
      for (let q = x; q <= fin; q++) if (hay.has(`${q},${y + 1}`)) rects.push([q * P, (BASE - y - 1) * P - 16, (q + 1) * P, (BASE - y - 1) * P + 16]);
    }
    let xMin = 0;
    if (rects.length) {
      const xs = rects.flatMap((r) => [r[0], r[2]]), ys = rects.flatMap((r) => [r[1], r[3]]);
      xMin = Math.min(...xs);
      glyf.push(...u16(rects.length, xMin, Math.min(...ys), Math.max(...xs), Math.max(...ys)), ...u16(...rects.map((_, i) => i * 4 + 3)), ...u16(0));
      const puntos = rects.flatMap(([a, b, c, d]) => [[a, b], [a, d], [c, d], [c, b]]);
      glyf.push(...puntos.map(() => 1));
      for (const eje of [0, 1]) { let antes = 0; for (const p of puntos) { glyf.push(...u16(p[eje] - antes)); antes = p[eje]; } }
      while (glyf.length % 4) glyf.push(0);
      maxPuntos = Math.max(maxPuntos, puntos.length); maxContornos = Math.max(maxContornos, rects.length);
    }
    loca.push(glyf.length);
    hmtx.push(...u16((g.w + 1) * P, xMin));
  };
  agregar({ w: 4, puntos: [[0, 5], [1, 5], [2, 5], [3, 5], [0, 9], [1, 9], [2, 9], [3, 9]] });
  letras.forEach((c) => agregar(glifo(c)!));

  const n = letras.length + 1, codigos = letras.map((c) => c.charCodeAt(0)), seg = codigos.length + 1;
  const pot = 2 ** Math.floor(Math.log2(seg));
  const cuerpo = [...u16(seg * 2, pot * 2, Math.log2(pot), (seg - pot) * 2), ...u16(...codigos, 0xffff), ...u16(0), ...u16(...codigos, 0xffff),
    ...u16(...codigos.map((c, i) => i + 1 - c), 1), ...u16(...codigos.map(() => 0), 0)];
  const cmap = [...u16(0, 1, 3, 1), ...u32(12), ...u16(4, cuerpo.length + 6, 0), ...cuerpo];
  const nombre = [...'TukiPark'].flatMap((c) => u16(c.charCodeAt(0)));
  const ids = [1, 2, 4, 6];
  const tablas: Record<string, number[]> = {
    'OS/2': [...u16(4, 5 * P, 400, 5, 0, 512, 512, 0, 128, 512, 512, 0, 400, 64, 256, 0), ...Array(10).fill(0), ...u32(1, 0, 0, 0), 75, 73, 80, 78,
      ...u16(64, codigos[0], codigos[codigos.length - 1], BASE * P, -2 * P, 0, BASE * P, 2 * P), ...u32(1, 0), ...u16(5 * P, 7 * P, 0, 32, 1)],
    cmap, glyf,
    head: [...u32(0x10000, 0x10000, 0, 0x5f0f3cf5), ...u16(3, M), ...u32(0, 0, 0, 0), ...u16(0, -2 * P, 6 * P, BASE * P, 0, 8, 2, 1, 0)],
    hhea: [...u32(0x10000), ...u16(BASE * P, -2 * P, 0, 6 * P, 0, 0, 6 * P, 1, 0, 0, 0, 0, 0, 0, 0, n)],
    hmtx, loca: u32(...loca),
    maxp: [...u32(0x10000), ...u16(n, maxPuntos, maxContornos, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)],
    name: [...u16(0, ids.length, 6 + 12 * ids.length), ...ids.flatMap((id) => u16(3, 1, 0x409, id, nombre.length, 0)), ...nombre],
    post: u32(0x30000, 0, 0, 0, 0, 0, 0, 0),
  };
  const claves = Object.keys(tablas), pot2 = 2 ** Math.floor(Math.log2(claves.length));
  const indice = [...u32(0x10000), ...u16(claves.length, pot2 * 16, Math.log2(pot2), (claves.length - pot2) * 16)], datos: number[] = [];
  const inicio = 12 + claves.length * 16;
  for (const k of claves) {
    const t = tablas[k], largo = t.length;
    while (t.length % 4) t.push(0);
    let suma = 0;
    for (let i = 0; i < t.length; i += 4) suma = (suma + ((t[i] << 24) | (t[i + 1] << 16) | (t[i + 2] << 8) | t[i + 3])) >>> 0;
    indice.push(...[...k].map((c) => c.charCodeAt(0)), ...u32(suma, inicio + datos.length, largo));
    for (const b of t) datos.push(b);
  }
  return Uint8Array.from([...indice, ...datos]).buffer;
}

export async function cargarFuente(): Promise<void> {
  try {
    (document.fonts as unknown as Set<FontFace>).add(await new FontFace('Tuki', armarTtf(), { weight: '100 900' }).load());
  } catch { /* queda la del sistema */ }
}
