// La lámpara. Suelta flota; agarrada cuelga de una ramita que le sale de la cabeza a quien la lleva, adelante del cuerpo.
import type Phaser from 'phaser';
import { ANCHO } from '../../sim/mundo';
import type { Cuadro } from './cuadro';
import { pintarCampana } from './piezas/campana';
import { TONOS } from './sprites';

/** Cuánto tarda en llegar a otras manos y en pasar de un lado al otro cuando quien la lleva se da vuelta, en ms. */
const PASE = 440, VUELTA = 130;

export class Farol {
  readonly imagen: Phaser.GameObjects.Image;
  /** Quién la tenía en el cuadro anterior; -2 si no se veía. */
  private de = -2;
  /** De dónde viene al cambiar de manos, y desde cuándo. */
  private viene = { x: 0, y: 0, t: -9999 };
  /** De qué lado cuelga: de -1 a 1. */
  private lado = 1;
  private angulo = 0;
  /** Cuánto la levanta para no taparle la cara a quien tiene pegado adelante: de 0 a 1. */
  private alza = 0;
  private antes = { x: 0, t: 0 };

  constructor(escena: Phaser.Scene) { this.imagen = escena.add.image(0, 0, 'farol').setDepth(3).setVisible(false); }

  limpiar(): void { this.de = -2; this.viene.t = -9999; }

  /** La campana de vidrio: tapa la lámpara y sube cuando la sostienen. Queda ahí cuando ya se la llevaron. */
  private campana({ a, f, mezcla, frente: g }: Cuadro): void {
    const v = f.vidrio;
    if (v) { const y0 = mezcla(a.vidrio?.y ?? v.y, v.y); pintarCampana((x, y, w, h, color, alfa) => g.fillStyle(color, alfa).fillRect(v.x + x, y0 + y, w, h)); }
  }

  /** Desaparece al abrir el portal y mientras quien la lleva espera reaparecer. `tukis`: dónde quedó dibujado cada uno. */
  dibujar(c: Cuadro, tukis: ReadonlyMap<number, Phaser.GameObjects.Image>): void {
    const { a, f, mezcla, ahora, frente: g, cuerpo, color } = c;
    this.campana(c);
    const { imagen } = this, j = f.js.find((q) => q.id === f.farol.de), s = j && tukis.get(j.id);
    const oculta = f.abierto || f.farol.oculto || !!j?.muerto;
    imagen.setVisible(!oculta);
    if (oculta) { this.de = -2; return; }
    if (!j || !s) {
      this.de = -1;
      imagen.setOrigin(0.5).setAngle(0).setScale(1).setFlipY(false).setPosition(mezcla(a.farol.x, f.farol.x) + 4, mezcla(a.farol.y, f.farol.y) + 4 + Math.sin(ahora / 300) * 2);
      return;
    }
    const dt = Math.min(100, ahora - this.antes.t), nueva = this.de !== j.id;
    if (nueva && this.de !== -2) { const c = imagen.getCenter(); this.viene = { x: c.x, y: c.y, t: ahora }; }
    this.de = j.id;
    // El escudo va adelante: con él puesto, la lámpara va atrás.
    const hacia = j.dir * (f.escudos.some((e) => e.de === j.id && !e.arriba) ? -1 : 1);
    this.lado = nueva ? hacia : Math.max(-1, Math.min(1, this.lado + hacia * dt * 2 / VUELTA));
    const k = j.en ? 0.6 : j.w / ANCHO, tam = Math.max(0.75, Math.min(1.35, k)), { lado } = this;
    // Colgado de la soga va inclinado: la cabeza se corre con él.
    const medio0 = s.getCenter(), alto0 = s.displayHeight / 2 - 3 * s.scaleY;
    const cx = medio0.x + Math.sin(s.rotation) * alto0 * j.s, cabeza = medio0.y - Math.cos(s.rotation) * alto0 * j.s;
    const px = cx + lado * (6 * k + 6 * tam);
    const arriba = cabeza - (j.s > 0 ? 2 : 8);
    const tapa = f.js.some((q) => q !== j && !q.dentro && !q.muerto && !q.en && q.x < px + 4 && px - 4 < q.x + q.w && q.y < arriba + 10 && arriba < q.y + q.h);
    this.alza = Math.max(0, Math.min(1, this.alza + (tapa ? dt : -dt) / VUELTA));
    // Al darse vuelta también pasa por arriba.
    const py = cabeza - j.s * (2 + 9 * Math.max(this.alza, 1 - lado * lado));
    // Se queda atrás al avanzar y se balancea con los pasos.
    const vel = nueva || dt <= 0 ? 0 : (cx - this.antes.x) / dt;
    const meta = Math.max(-14, Math.min(14, vel * 110)) + (j.andando ? Math.sin(ahora / 105) * 9 : Math.sin(ahora / 520) * 2.5);
    this.angulo += (meta * j.s - this.angulo) * (1 - Math.exp(-dt / 80));
    this.antes = { x: cx, t: ahora };
    const t = Math.min(1, (ahora - this.viene.t) / PASE), va = 1 - (1 - t) * (1 - t), salto = Math.sin(Math.PI * t);
    // Mientras viene por el aire, la ramita se estira a buscarla.
    const x = this.viene.x + (px - this.viene.x) * va, medio = 4 * tam * j.s, y = this.viene.y - medio + (py - this.viene.y + medio) * va - j.s * 17 * salto;
    const x0 = cx + lado * k, y0 = cabeza - j.s, cy = Math.min(y0 * j.s, y * j.s) * j.s - j.s * 4;
    const punto = (q: number) => ({ x: x0 * (1 - q) * (1 - q) + 2 * (x0 + (x - x0) * 0.6) * q * (1 - q) + x * q * q, y: y0 * (1 - q) * (1 - q) + 2 * cy * q * (1 - q) + y * q * q });
    g.lineStyle(1.75, cuerpo(j.id).startsWith('robot') ? 0x5a6b8c : 0x3d8f56);
    for (let i = 0; i < 6; i++) { const m = punto(i / 6), n = punto((i + 1) / 6); g.lineBetween(m.x, m.y, n.x, n.y); }
    // Se la pasaron: chispas detrás y un anillo del color de quien la recibe.
    if (t < 1) {
      const tono = TONOS[color(j.id)];
      g.lineStyle(2, tono, 0.9 * (1 - t)).strokeCircle(medio0.x, medio0.y, 8 + 16 * t);
      for (let i = 1; i <= 5; i++) {
        const q = Math.max(0, t - i * 0.07), v = 1 - (1 - q) * (1 - q), lado = 3.5 - i * 0.5;
        g.fillStyle(i % 2 ? 0xffd76a : tono, 1 - t).fillRect(this.viene.x + (px - this.viene.x) * v - lado / 2,
          this.viene.y + (py + medio - this.viene.y) * v - j.s * 17 * Math.sin(Math.PI * q) - lado / 2, lado, lado);
      }
    }
    imagen.setOrigin(0.5, j.s > 0 ? 0 : 1).setFlipY(j.s < 0).setScale(tam * (1 + 0.6 * salto)).setAngle(this.angulo).setPosition(x, y);
  }
}
