// Las pelotas que se pierden con `fronton`: se aplastan contra el piso, revientan y saltan los pedazos. Solo dibujo: en la partida ya no están.
import { T } from '../../sim/mundo';
import type { Cuadro } from './cuadro';

/** Cuánto está aplastada y cuánto vuelan los pedazos, en ms. */
const APLASTA = 110, VUELA = 560;
const PEDAZOS = [0xffffff, 0x8f2747, 0xe5486d];
interface Lugar { x: number; y: number }
interface Reventada extends Lugar { t: number; piso: boolean }

export class Reventadas {
  private vistas: Lugar[] = [];
  private reventadas: Reventada[] = [];
  private tick = 0;

  limpiar(): void { this.vistas = []; this.reventadas = []; this.tick = 0; }

  dibujar({ f, im, nivel, frente: g, ahora }: Cuadro): void {
    if (!nivel.reglas?.fronton) return;
    // El tiempo que vuelve atrás es el nivel que arranca de nuevo.
    if (f.tick < this.tick) this.vistas = [];
    this.tick = f.tick;
    const suelo = (nivel.mapa.length - 1) * T, van = this.vistas.length - f.pelotas.length;
    // Se pierden en el piso: las que faltan son las que estaban más abajo. Rotos todos los ladrillos se van todas, donde estén.
    if (van > 0) for (const p of [...this.vistas].sort((a, b) => b.y - a.y).slice(0, van)) {
      const piso = f.ladrillos.length > 0;
      this.reventadas.push({ x: p.x + 5, y: piso ? suelo : p.y + 5, t: ahora, piso });
    }
    this.vistas = f.pelotas.map(({ x, y }) => ({ x, y }));
    this.reventadas = this.reventadas.filter((r) => ahora - r.t < APLASTA + VUELA);
    for (const r of this.reventadas) {
      const pasa = ahora - r.t;
      if (pasa < APLASTA) {
        const k = pasa / APLASTA;
        im.figura('pelota', r.x, r.y).setOrigin(0.5, r.piso ? 1 : 0.5).setScale(1 + 0.6 * k, r.piso ? 1 - 0.6 * k : 1 + 0.6 * k).setDepth(5);
        continue;
      }
      const s = (pasa - APLASTA) / 1000, k = (pasa - APLASTA) / VUELA, lado = 4 * (1 - k) + 1;
      // Una onda corta al ras del piso, o redonda en el aire.
      const lejos = 8 + 16 * Math.sqrt(k);
      g.fillStyle(0xffffff, 0.8 * (1 - k));
      if (r.piso) for (const d of [-1, 1]) g.fillRect(r.x + d * lejos - 3, r.y - 2, 6, 2);
      for (let i = 0; i < 8; i++) {
        const a = r.piso ? -Math.PI * (i + 0.5) / 8 : i * Math.PI / 4, v = i % 2 ? 85 : 60;
        const x = r.x + Math.cos(a) * v * s, y = r.y + Math.sin(a) * v * (r.piso ? 2 : 1) * s + 210 * s * s;
        g.fillStyle(PEDAZOS[i % 3], 1 - k * k).fillRect(x - lado / 2, Math.min(y, r.piso ? r.y - lado : y) - lado / 2, lado, lado);
      }
    }
  }
}
