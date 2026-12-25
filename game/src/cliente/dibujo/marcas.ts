// Lo que se lee de un vistazo sobre una pieza: cuántos hacen falta, con un ojo o una carita por cada uno, y cuánto tiempo queda, con una barra.
// Lo que falta va apagado; lo que ya está, del color de quien lo pone.
import { ALTO } from '../../sim/mundo';
import type { Caja } from '../../sim/mundo';
import type { Cuadro } from './cuadro';
import { MARCAS, pintarMarca, pintarMarcaCaja, Talla } from './sprites';

/** De qué está hecho lo que lleva los ojos adentro: el hueco es más oscuro que la pieza. */
type Material = 'madera' | 'ascensor' | 'aire';

/** Hasta cuántas caritas entran en una fila de las que flotan; pasadas las ocho, el doble. */
const POR_FILA = 4;
const ORDEN: Talla[] = ['carita', 'ojo', 'punto'];

/** La talla más grande con la que entran `n` en `w` por `h`, en la menor cantidad de filas. */
export function acomodar(n: number, w: number, h: number): { talla: Talla; cols: number; filas: number } {
  for (const talla of ORDEN) {
    const m = MARCAS[talla], entran = Math.floor((w + 1) / (m.w + 1)), filas = entran && Math.ceil(n / entran);
    if (entran && filas * (m.h + 1) - 1 <= h) return { talla, filas, cols: Math.ceil(n / filas) };
  }
  const { w: lado } = MARCAS.punto, cols = Math.max(1, Math.floor((w + 1) / (lado + 1)));
  return { talla: 'punto', cols, filas: Math.ceil(n / cols) };
}

/** En vez de una persona, una caja: puesta, o el hueco de una que hace falta sí o sí porque no alcanza la gente. */
const CAJA = -1, FALTA_CAJA = -2;

function marca({ im, color, cuerpo }: Cuadro, talla: Talla, quien: number | undefined, material: Material) {
  if (quien === CAJA || quien === FALTA_CAJA) {
    const { w, h } = MARCAS[talla], puesta = quien === CAJA;
    return im.lienzo(`marca-caja-${talla}-${puesta || material}`, w, h, (g) => pintarMarcaCaja(g, talla, puesta, material));
  }
  const tono = quien ? color(quien) : -1, bot = !!quien && cuerpo(quien).startsWith('robot'), { w, h } = MARCAS[talla];
  return im.lienzo(`marca-${talla}-${tono}-${tono < 0 ? material : bot}`, w, h, (g) => pintarMarca(g, talla, tono, bot, material));
}

/** Adentro de una pieza que apoya el medio de su base en `x`, `y`, inclinada `giro`: `pide` marcas en su cara de `w` por `h`. */
export function adentro(c: Cuadro, x: number, y: number, w: number, h: number, pide: number, quienes: (number | undefined)[], material: Material, giro = 0, terminar?: (q: ReturnType<Cuadro['im']['figura']>) => void): void {
  const { talla, cols, filas } = acomodar(pide, w - 3, h - 2), m = MARCAS[talla];
  const cos = Math.cos(giro), sen = Math.sin(giro);
  for (let k = 0; k < pide; k++) {
    const fila = Math.floor(k / cols), hay = Math.min(cols, pide - fila * cols);
    const dx = ((k % cols) - (hay - 1) / 2) * (m.w + 1), dy = (fila - (filas - 1) / 2) * (m.h + 1) - h / 2;
    const q = c.im.figura(marca(c, talla, quienes[k], material), x + dx * cos - dy * sen, y + dx * sen + dy * cos).setOrigin(0.5).setRotation(giro);
    terminar?.(q);
  }
}

/** Flotando: `y` es de dónde salen, hacia arriba o, con `baja`, hacia abajo. */
export function flotando(c: Cuadro, x: number, y: number, pide: number, quienes: (number | undefined)[] = [], baja = false): void {
  const { w, h } = MARCAS.carita, filas = Math.ceil(pide / (pide > 2 * POR_FILA ? 2 * POR_FILA : POR_FILA)), cols = Math.ceil(pide / filas);
  for (let k = 0; k < pide; k++) {
    const fila = Math.floor(k / cols), hay = Math.min(cols, pide - fila * cols);
    c.im.figura(marca(c, 'carita', quienes[k], 'aire'), x + ((k % cols) - hay / 2) * (w + 2) + 1, baja ? y + fila * (h + 2) : y - (filas - fila) * (h + 2)).setDepth(5);
  }
}

/** Una carita suelta, con el medio en `x` y el borde de arriba en `y`; apagada si todavía no cumplió. */
export function cara(c: Cuadro, id: number, x: number, y: number, cumplio: boolean): void {
  c.im.figura(marca(c, 'carita', id, 'aire'), x, y).setOrigin(0.5, 0).setAlpha(cumplio ? 1 : 0.4).setDepth(5);
}

/** Quiénes están parados sobre `base`, también unos arriba de otros. El grande va dos veces: pesa por dos. `s`: -1 si cuelgan de un techo; `hundido`: cuánto adentro de ella pisan, como en un botón. */
export const parados = (c: Cuadro, base: Caja, s = 1, hundido = 0): number[] => sobreBase(c, base, s, hundido).ids;

/** Con qué se llena cada lugar de los `pide`: las personas desde la izquierda y las cajas desde la derecha, donde están los lugares que la gente no alcanza a llenar.
 * Con la regla `pesa`, todos los lugares son iguales: se llenan de corrido con lo que haya, persona o caja. */
export function llenan(c: Cuadro, base: Caja, pide: number, s = 1, hundido = 0): (number | undefined)[] {
  const { ids, cajas } = sobreBase(c, base, s, hundido), lugares: (number | undefined)[] = Array(pide).fill(undefined);
  if (c.nivel.reglas?.pesa) return lugares.map((_, k) => (k < ids.length ? ids[k] : k < ids.length + cajas ? CAJA : undefined));
  for (let k = c.f.js.length; k < pide; k++) lugares[k] = FALTA_CAJA;
  for (let k = 0; k < cajas && k < pide; k++) lugares[pide - 1 - k] = CAJA;
  ids.slice(0, pide - Math.min(cajas, pide)).forEach((id, k) => { lugares[k] = id; });
  return lugares;
}

function sobreBase({ f }: Cuadro, base: Caja, s: number, hundido: number): { ids: number[]; cajas: number } {
  const js = f.js.filter((j) => !j.dentro && !j.muerto && !j.en && !j.auto && j.s === s), cosas: Caja[] = [base], van = new Set<Caja>(), ids: number[] = [];
  const todos: Caja[] = [...js, ...f.bloques];
  for (let i = 0; i < cosas.length; i++) {
    const b = cosas[i], cara = (s > 0 ? b.y : b.y + b.h) + (i ? 0 : s * hundido);
    for (const q of todos) if (!van.has(q) && Math.abs((s > 0 ? q.y + q.h : q.y) - cara) < 4 && q.x < b.x + b.w && b.x < q.x + q.w) { van.add(q); cosas.push(q); }
  }
  // De izquierda a derecha, como se los ve.
  for (const j of js.filter((q) => van.has(q)).sort((p, q) => p.x - q.x || p.id - q.id)) ids.push(...(j.h > ALTO ? [j.id, j.id] : [j.id]));
  return { ids, cajas: f.bloques.filter((b) => van.has(b)).length };
}

export const OCRE = 0xffd76a, ROJO = 0xff4d6d, VERDE = 0x63c98a, RIEL = 0x7f9fa0;
/** Barra de tiempo que se vacía: `k`, lo que queda. `x` es el medio e `y`, el borde de arriba. */
export function barra({ frente: g }: Cuadro, x: number, y: number, k: number, color = OCRE, w = 26): void {
  g.fillStyle(RIEL, 0.7).fillRect(x - w / 2, y, w, 5);
  g.fillStyle(color, 1).fillRect(x - w / 2 + 1, y + 1, (w - 2) * Math.max(0, Math.min(1, k)), 3);
}

/** Valores que van de a poco hacia donde tienen que estar. */
export class Suaves {
  private van = new Map<string, number>();
  private antes = 0;
  private pasa = 0;
  limpiar(): void { this.van.clear(); }
  /** Una vez por cuadro, antes de pedir. */
  empezar(ahora: number): void { this.pasa = Math.max(0, Math.min(100, ahora - this.antes)); this.antes = ahora; }
  /** `tarda`: en cuántos milisegundos recorre casi dos tercios. */
  ir(clave: string, meta: number, tarda = 60): number {
    const va = this.van.get(clave) ?? meta, sigue = va + (meta - va) * (1 - Math.exp(-this.pasa / tarda));
    this.van.set(clave, sigue);
    return sigue;
  }
}
