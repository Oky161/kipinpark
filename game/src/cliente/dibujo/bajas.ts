// Los enemigos derrotados: pegan un salto, se dan vuelta y caen fuera de la pantalla. Solo dibujo: en la partida ya no están.
import type { Cuadro } from './cuadro';
import { pintarBicho } from './piezas/peligros';

/** Cuánto dura la caída, en ms. */
const DURA = 1300;
interface Visto { x: number; y: number; dir: number }
interface Baja extends Visto { t: number }

export class Bajas {
  private vistos = new Map<number, Visto>();
  private bajas: Baja[] = [];
  /** La fase del jefe: al cambiar, los de antes se van sin haber sido derrotados. */
  private fase = 0;

  limpiar(): void { this.vistos.clear(); this.bajas = []; this.fase = 0; }

  dibujar({ f, im, ahora }: Cuadro): void {
    const fase = f.jefe?.fase ?? 0;
    if (fase !== this.fase) { this.fase = fase; this.vistos.clear(); }
    // Los gomosos y los erizos son invencibles.
    const hay = f.bichos.filter((b) => !b.clase);
    for (const b of hay) this.vistos.delete(b.id);
    for (const v of this.vistos.values()) this.bajas.push({ ...v, t: ahora });
    this.vistos = new Map(hay.map(({ id, x, y, dir }) => [id, { x, y, dir }]));
    this.bajas = this.bajas.filter((b) => ahora - b.t < DURA);
    for (const b of this.bajas) {
      const t = (ahora - b.t) / 1000;
      im.pieza('bicho-0', 12, 10, () => pintarBicho(0), b.x + 6 - b.dir * 22 * t, b.y + 5 - 150 * t + 380 * t * t, b.dir < 0)
        .setOrigin(0.5).setFlipY(true).setAngle(-b.dir * 50 * t).setDepth(5);
    }
  }
}
