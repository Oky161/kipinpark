// Lo que se ve al cambiar de fase: una onda que sale del jefe, el temblor y una nubecita donde aparece o se va una pieza.
import type Phaser from 'phaser';
import { Foto, Nivel, T } from '../../sim/mundo';
import { Cuadro, menosMovimiento } from './cuadro';

/** Cuánto duran, en milisegundos. */
const NUBE = 520, ONDA = 700, TEMBLOR = 260;
interface Lugar { x: number; y: number }

export class Efectos {
  private desde = -9999;
  private onda: Lugar = { x: 0, y: 0 };
  private nubes: Lugar[] = [];

  limpiar(): void { this.desde = -9999; this.nubes = []; }

  /** `antes` y `ahora`: el nivel y la foto de cada fase. */
  cambiarFase(antes: Nivel, ahora: Nivel, a: Foto, f: Foto, hora: number): void {
    const q = a.jefe!;
    this.desde = hora;
    this.onda = { x: q.x + q.w / 2, y: q.y + q.h / 2 };
    this.nubes = ahora.mapa.flatMap((fila, y) => [...fila].flatMap((c, x) => (c !== antes.mapa[y][x] && c !== 'P' && antes.mapa[y][x] !== 'P' ? [{ x: x * T + 8, y: y * T + 8 }] : [])));
    // Las que siguen pero volvieron a su lugar.
    f.bloques.forEach((b, i) => { const p = a.bloques[i]; if (p && Math.abs(p.x - b.x) > T) this.nubes.push({ x: b.x + b.w / 2, y: b.y + b.h / 2 }); });
  }

  /** Después de encuadrar. No usa el temblor de Phaser, que no se frena en pausa. */
  temblar(camara: Phaser.Cameras.Scene2D.Camera, ahora: number): void {
    const t = ahora - this.desde;
    if (t < 0 || t >= TEMBLOR || menosMovimiento()) return;
    camara.setScroll(camara.scrollX + 1.5 * Math.sin(t * 0.37), camara.scrollY + Math.cos(t * 0.29));
  }

  dibujar({ frente: g, ahora }: Cuadro): void {
    const t = ahora - this.desde;
    if (t < ONDA) {
      const k = t / ONDA;
      g.lineStyle(6 * (1 - k) + 1, 0xffffff, 0.8 * (1 - k)).strokeCircle(this.onda.x, this.onda.y, 24 + 260 * k);
    }
    if (t >= NUBE) return;
    const k = t / NUBE, lado = Math.round(6 * (1 - k)) + 1;
    g.fillStyle(0xffffff, 0.9 * (1 - k));
    for (const { x, y } of this.nubes) for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + x, d = 3 + 10 * k;
      g.fillRect(x + Math.cos(a) * d - lado / 2, y + Math.sin(a) * d - lado / 2, lado, lado);
    }
  }
}
