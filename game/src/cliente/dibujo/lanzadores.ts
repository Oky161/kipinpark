// Lo que lanza al que lo pisa: resortes e impulsores. Se aplastan, se estiran y sueltan chispas cada vez que despiden a alguien.
import { cuelga, Nivel, T } from '../../sim/mundo';
import { Cuadro, menosMovimiento } from './cuadro';
import { pintarImpulsor } from './piezas/gravedad';
import { pintarHongo } from './piezas/mecanismos';

/** Cuánto dura el movimiento, en ms. */
const DURA = 420;
/** Subiendo más que esto entre dos fotos, en píxeles por paso, lo despidió algo. */
const SALE = 3;
interface Resorte { x: number; y: number; techo: boolean }

export const resortesDe = (nivel: Nivel): Resorte[] => nivel.mapa.flatMap((fila, f) => [...fila].flatMap((c, k) => (c === 'S' || nivel.objetos[c]?.tipo === 'resorte' ? [{ x: k * T, y: f * T, techo: cuelga(nivel, f, k) }] : [])));

/** Alto de la pieza a `k` del movimiento, de 0 a 1: se aplasta, se pasa de largo y vuelve temblando. */
export const estira = (k: number): number => (k <= 0 || k >= 1 ? 1 : k < 0.12 ? 1 - 0.5 * (k / 0.12) : 1 + 0.75 * Math.exp(-4.5 * (k - 0.12)) * Math.sin((k - 0.05) * 17));

export class Lanzadores {
  /** Cuándo lanzó cada uno por última vez. */
  private lanzo = new Map<string, number>();
  limpiar(): void { this.lanzo.clear(); }

  /** De 0 a 1 desde que lanzó. `pisado`: si en esta foto despide a alguien. */
  private va(clave: string, ahora: number, pisado: boolean): number {
    const t = ahora - (this.lanzo.get(clave) ?? -9999);
    if (pisado && t > 120) { this.lanzo.set(clave, ahora); return 0.001; }
    return Math.min(1, t / DURA);
  }

  dibujar(c: Cuadro, resortes: Resorte[]): void {
    const { a, f, im, g, ahora } = c, pasos = Math.max(1, f.tick - a.tick), quieto = menosMovimiento();
    /** Los que salen despedidos desde ese lugar. */
    const sale = (x: number, y: number, w: number, solo: (j: Cuadro['f']['js'][number], p: Cuadro['f']['js'][number]) => boolean) => f.js.some((j) => {
      const p = a.js.find((q) => q.id === j.id);
      return !!p && !j.muerto && !j.dentro && p.x < x + w && x < p.x + p.w && Math.abs((j.s > 0 ? p.y + p.h : p.y) - y) < 14 && solo(j, p);
    });
    resortes.forEach(({ x, y, techo }, i) => {
      const pie = techo ? y : y + T, k = this.va(`r${i}`, ahora, sale(x, pie, T, (j, p) => (p.y - j.y) * j.s / pasos > SALE)
        // Con la regla `lanzaCajas`, también una caja.
        || f.bloques.some((b, n) => { const p = a.bloques[n]; return !!p && p.x < x + T && x < p.x + p.w && Math.abs(p.y + p.h - pie) < 14 && (p.y - b.y) / pasos > SALE; }));
      im.pieza('hongo', T, 10, () => pintarHongo, x + T / 2, pie).setOrigin(0.5, techo ? 0 : 1).setFlipY(techo).setScale(quieto ? 1 : Math.max(0.6, 2 - estira(k)), quieto ? 1 : estira(k)).setDepth(-0.5);
      chispas(g, x + T / 2, techo ? pie + 10 : pie - 10, k, techo ? 1 : -1, 0);
    });
    f.impulsores.forEach((q, i) => {
      const pie = q.techo ? q.y : q.y + 5, k = this.va(`i${i}`, ahora, sale(q.x, pie, q.w, (j, p) => j.lanzado && !p.lanzado));
      // La tabla pega el latigazo desde la bisagra: sube de golpe, se pasa y vuelve.
      im.pieza('impulsor', q.w, 10, () => pintarImpulsor, q.x, pie, q.dir < 0).setOrigin(0, q.techo ? 0 : 1).setFlipY(q.techo).setScale(1, quieto ? 1 : 1 + (estira(k) - 1) * 1.6);
      chispas(g, q.x + q.w / 2, q.techo ? pie + 9 : pie - 9, k, q.techo ? 1 : -1, q.dir);
      // Tres puntas que corren hacia donde lanza; al lanzar, se prenden todas.
      const paso = Math.floor(ahora / 130) % 4;
      for (let n = 0; n < 3; n++) {
        g.fillStyle(0xd9528a, k < 1 || paso === n ? 1 : 0.3);
        const m = q.x + q.w / 2 + q.dir * (n * 5 - 4);
        for (let b = -2; b <= 2; b++) g.fillRect(m - q.dir * Math.abs(b), q.techo ? q.y + 16 + n * 3 + b : q.y - 11 - n * 3 + b, 1.5, 1);
      }
    });
  }
}

/** Salen para el lado al que lanza. */
function chispas(g: Cuadro['g'], x: number, y: number, k: number, sube: number, lado: number): void {
  if (k <= 0 || k >= 0.8) return;
  const t = k / 0.8, mide = 2.6 * (1 - t);
  for (let i = 0; i < 6; i++) {
    const abre = (i - 2.5) * 5;
    g.fillStyle(i % 2 ? 0xffb3d1 : 0xff7fb0, 1 - t).fillRect(x + (abre + lado * 14) * Math.sqrt(t) - mide / 2, y + sube * (12 - Math.abs(i - 2.5) * 2) * t - mide / 2, mide, mide);
  }
}
