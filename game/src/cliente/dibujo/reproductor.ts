import type { Foto } from '../../sim/mundo';

const PASO = 1000 / 60;
const MUESTRAS = 90;
const ESPERA_MAX = 100;

/** Ordena las fotos en una línea de tiempo pareja, aunque lleguen con demoras irregulares. */
export class Reproductor {
  private fotos: Foto[] = [];
  private llegadas: number[] = [];
  private desfase = NaN;
  private ultimo = 0;

  /** Demora añadida para suavizar, en ms. */
  atraso(): number { return this.llegadas.length ? this.desfase - Math.min(...this.llegadas) : 0; }

  limpiar(): void { this.fotos = []; this.llegadas = []; this.desfase = NaN; }

  agregar(f: Foto, ahora: number): void {
    const u = this.fotos[this.fotos.length - 1];
    if (u && f.tick <= u.tick) { if (f.tick === u.tick) this.fotos[this.fotos.length - 1] = f; return; }
    this.fotos.push(f);
    if (this.fotos.length > 40) this.fotos.shift();
    this.llegadas.push(ahora - f.tick * PASO);
    if (this.llegadas.length > MUESTRAS) this.llegadas.shift();
  }

  /** Las dos fotos que rodean el momento a dibujar y cuánto mezclar entre ellas. */
  mirar(ahora: number): { a: Foto; b: Foto; k: number } | null {
    const n = this.fotos.length;
    if (!n) return null;
    // Se espera lo justo para cubrir la foto más demorada de las últimas.
    const orden = [...this.llegadas].sort((x, y) => x - y);
    const base = orden[0];
    const tardia = orden[Math.floor((orden.length - 1) * 0.95)];
    const meta = base + Math.min(tardia - base, ESPERA_MAX) + PASO;
    if (Number.isNaN(this.desfase) || Math.abs(meta - this.desfase) > 250) this.desfase = meta;
    else this.desfase += (meta - this.desfase) * Math.min(1, (ahora - this.ultimo) / 300);
    this.ultimo = ahora;

    const t = (ahora - this.desfase) / PASO;
    let i = n - 1;
    while (i > 0 && this.fotos[i].tick > t) i--;
    const a = this.fotos[i], b = this.fotos[Math.min(i + 1, n - 1)];
    return { a, b, k: b === a ? 1 : Math.max(0, Math.min(1, (t - a.tick) / (b.tick - a.tick))) };
  }
}
