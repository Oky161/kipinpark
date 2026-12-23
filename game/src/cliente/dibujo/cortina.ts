// Al perder se cierra un círculo sobre quien cayó y, cuando el nivel arranca, se abre sobre el propio. Solo dibujo: se puede jugar desde el primer paso.
import type Phaser from 'phaser';
import type { Encuadre } from './camara';
import { Cuadro, VISTA, menosMovimiento } from './cuadro';

/** Desde que se pierde, cuánto espera y cuánto tarda en cerrarse, y cuánto en abrirse, en ms. El host reinicia al segundo y medio. */
const ESPERA = 1050, CIERRA = 380, ABRE = 480;
const FONDO = 0x2f5d62, BORDE = 0x63c98a;
type Lugares = ReadonlyMap<number, { x: number; y: number }>;

export class Cortina {
  private g: Phaser.GameObjects.Graphics;
  /** Cuándo empezó a abrirse; -1 si todavía no se dibujó el nivel nuevo. */
  private abre = -1;
  /** Desde cuándo está perdida la partida; 0 si no. */
  private perdida = 0;

  constructor(escena: Phaser.Scene) { this.g = escena.add.graphics().setDepth(8); }

  /** Otro nivel, o el mismo de nuevo. */
  limpiar(): void { this.abre = -1; this.perdida = 0; }

  dibujar({ f, foco, ahora }: Cuadro, lugares: Lugares, e: Encuadre): void {
    const { g } = this;
    g.clear();
    if (this.abre < 0) this.abre = ahora;
    if (f.fase === 'derrota') this.perdida ||= ahora;
    const cierra = this.perdida ? (ahora - this.perdida - ESPERA) / CIERRA : 0, abre = Math.min(1, (ahora - this.abre) / ABRE);
    if (cierra <= 0 && abre >= 1) return;
    // Cuánto queda a la vista, de 0 a 1.
    const ve = cierra > 0 ? Math.max(0, 1 - cierra) ** 2 : 1 - (1 - abre) ** 2;
    const izq = e.x - e.w / 2 - 1, arriba = e.y - e.alto / 2 - 1, w = e.w + 2, h = e.alto + 2;
    if (menosMovimiento()) { g.fillStyle(FONDO, 1 - ve).fillRect(izq, arriba, w, h); return; }
    const quien = (cierra > 0 && f.js.find((j) => j.muerto)) || foco, p = (quien && lugares.get(quien.id)) ?? e;
    const cx = Math.max(izq, Math.min(izq + w, p.x + 6)), cy = Math.max(arriba, Math.min(arriba + h, p.y + 7));
    const radio = ve * Math.hypot(Math.max(cx - izq, izq + w - cx), Math.max(cy - arriba, arriba + h - cy));
    // En escalones de tres píxeles, como el resto del dibujo.
    const paso = 3 * e.w / VISTA.w, orilla = 5 * e.w / VISTA.w;
    const corte = (r: number, y: number) => (Math.abs(y) < r ? Math.round(Math.sqrt(r * r - y * y) / paso) * paso : 0);
    for (let y = arriba; y < arriba + h; y += paso) {
      const medio = y + paso / 2 - cy, a = corte(radio, medio), b = corte(radio + orilla, medio);
      for (const s of [-1, 1]) {
        const desde = cx + s * b, hasta = s > 0 ? izq + w : izq, largo = (hasta - desde) * s;
        if (largo > 0) g.fillStyle(FONDO).fillRect(Math.min(desde, hasta), y, largo, paso + 0.2);
        if (b > a) g.fillStyle(BORDE).fillRect(s > 0 ? cx + a : cx - b, y, b - a, paso + 0.2);
      }
    }
  }
}
