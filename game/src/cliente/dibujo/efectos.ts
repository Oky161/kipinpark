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
  /** Las cajas que había en el cuadro anterior, y las que se fueron con el jefe: desde cuándo. */
  private cajas: Lugar[] = [];
  private rotas: { cajas: Lugar[]; t: number } = { cajas: [], t: -9999 };

  limpiar(): void { this.desde = -9999; this.nubes = []; this.cajas = []; this.rotas = { cajas: [], t: -9999 }; }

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

  dibujar({ f, frente: g, ahora }: Cuadro): void {
    if (f.jefe?.vencido && this.cajas.length && !f.bloques.length) this.rotas = { cajas: this.cajas, t: ahora };
    this.cajas = f.jefe ? f.bloques.map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })) : [];
    nube(g, this.rotas.cajas, (ahora - this.rotas.t) / NUBE, 2);
    const t = ahora - this.desde;
    if (t < ONDA) {
      const k = t / ONDA;
      g.lineStyle(6 * (1 - k) + 1, 0xffffff, 0.8 * (1 - k)).strokeCircle(this.onda.x, this.onda.y, 24 + 260 * k);
    }
    nube(g, this.nubes, t / NUBE);
  }
}

/** Una nubecita que se abre en cada lugar; `k`, de 0 a 1. */
function nube(g: Phaser.GameObjects.Graphics, lugares: Lugar[], k: number, tam = 1): void {
  if (k < 0 || k >= 1) return;
  const lado = (Math.round(6 * (1 - k)) + 1) * tam;
  g.fillStyle(0xffffff, 0.9 * (1 - k));
  for (const { x, y } of lugares) for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + x, d = (3 + 10 * k) * tam;
    g.fillRect(x + Math.cos(a) * d - lado / 2, y + Math.sin(a) * d - lado / 2, lado, lado);
  }
}
