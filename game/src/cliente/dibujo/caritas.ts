// Cuántos hacen falta para empujar una caja: una carita por fuerza, flotando encima. La que falta va gris; la que está, del color de quien la pone.
import { T } from '../../sim/mundo';
import type { Cuadro } from './cuadro';
import { pintarCarita } from './sprites';

type Bloque = Cuadro['f']['bloques'][number];
/** Lo que ocupa cada una con su aire, y cuánto se separan de la caja: la altura del número de los botones. */
const ANCHO = 9, ALTO = 11, AIRE = 14;
/** Hasta cuántas entran en una fila; pasadas las ocho, el doble. */
const POR_FILA = 4;

export class Caritas {
  /** A qué distancia va cada una: se corre de a poco si alguien se para encima. */
  private lejos: number[] = [];
  private antes = 0;

  limpiar(): void { this.lejos = []; }

  /** `x` e `y`: el medio de la cara de la caja de donde salen, ya inclinada. */
  dibujar(c: Cuadro, i: number, b: Bloque, x: number, y: number): void {
    const { im, ahora, color, cuerpo } = c, { pide, empujan } = b, s = alReves(c, i) ? -1 : 1;
    if (s < 0) y += b.h;
    const filas = Math.ceil(pide / (pide > 2 * POR_FILA ? 2 * POR_FILA : POR_FILA)), cols = Math.ceil(pide / filas);
    const meta = AIRE + ocupado(c, b, s, x, cols * ANCHO / 2), va = this.lejos[i] ?? meta;
    const lejos = this.lejos[i] = va + (meta - va) * (1 - Math.exp(-Math.min(100, ahora - this.antes) / 70));
    for (let k = 0; k < pide; k++) {
      const fila = Math.floor(k / cols), hay = Math.min(cols, pide - fila * cols), quien = empujan[k], bot = !!quien && cuerpo(quien).startsWith('robot');
      const tono = quien ? color(quien) : -1, clave = im.lienzo(`carita-${tono}-${bot}`, 7, 8, (g) => pintarCarita(g, tono, bot));
      // La primera fila es la de más lejos: se llenan de arriba para abajo.
      const alto = s > 0 ? y - lejos - (filas - fila) * ALTO : y + lejos + fila * ALTO;
      im.figura(clave, x - hay * ANCHO / 2 + 1 + (k % cols) * ANCHO, alto).setDepth(5);
    }
  }

  /** Después de la última: todas se corren lo mismo. */
  terminar(ahora: number): void { this.antes = ahora; }
}

/** Cuánto ocupa lo que está parado encima o, al lado, los más altos que la caja, con su nombre. Las caritas van de `x - medio` a `x + medio`. */
function ocupado({ f }: Cuadro, b: Bloque, s: number, x: number, medio: number): number {
  const js = f.js.filter((j) => !j.dentro && !j.muerto && !j.en && !j.auto), cosas = [...js, ...f.bloques.filter((q) => q !== b)];
  const base = s > 0 ? b.y : b.y + b.h;
  let tope = base, gente = false;
  for (let sube = true; sube;) {
    sube = false;
    for (const q of cosas) {
      const pies = s > 0 ? q.y + q.h : q.y, cabeza = s > 0 ? q.y : q.y + q.h;
      if (Math.abs(pies - tope) > 4 || (cabeza - tope) * s >= 0 || q.x >= b.x + b.w || b.x >= q.x + q.w) continue;
      tope = cabeza; gente = 'id' in q; sube = true;
    }
  }
  const alLado = js.filter((j) => j.x < x + medio && x - medio < j.x + j.w && Math.abs(j.y + j.h / 2 - b.y - b.h / 2) < (j.h + b.h) / 2)
    .map((j) => (s > 0 ? base - j.y : j.y + j.h - base)).filter((sobra) => sobra > 0);
  return Math.max(Math.abs(tope - base) + (gente ? 4 : 0), ...alLado.map((sobra) => sobra + 4));
}

/** ¿Está dada vuelta? La foto no lo dice: se sabe por la zona, por de qué lado se apoya o por hacia dónde cae. */
function alReves({ a, f, nivel: { mapa } }: Cuadro, i: number): boolean {
  if (!f.giros.length && !f.gravedades.some((z) => z.fuerza < 0)) return false;
  const b = f.bloques[i], cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const zona = f.gravedades.find((z) => z.activo && cx >= z.x && cx < z.x + z.w && cy >= z.y && cy < z.y + z.h);
  if (zona) return zona.fuerza < 0;
  const firme = (y: number) => [b.x + 1, cx, b.x + b.w - 2].some((x) => '#=-<>'.includes(mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.'));
  if (firme(b.y + b.h + 1)) return false;
  return firme(b.y - 2) || b.y < (a.bloques[i]?.y ?? b.y);
}
