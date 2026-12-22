import Phaser from 'phaser';
import { Foto, Nivel, T, ANCHO, ALTO } from '../sim/mundo';
import { COLORES, crearSprites } from './sprites';

export const VISTA = { w: 384, h: 216 };
const INTERVALO = 1000 / 30;

/** Solo dibuja: recibe fotos del host y suaviza entre las dos últimas. */
export class Escena extends Phaser.Scene {
  private nivel: Nivel | null = null;
  private antes: Foto | null = null;
  private ahora: Foto | null = null;
  private llego = 0;
  private yo = 0;
  private fijo!: Phaser.GameObjects.Graphics;
  private movil!: Phaser.GameObjects.Graphics;
  private farol!: Phaser.GameObjects.Image;
  private espinas: Phaser.GameObjects.Image[] = [];
  private kipins = new Map<number, Phaser.GameObjects.Image>();
  private textos: Phaser.GameObjects.Text[] = [];
  private usados = 0;

  constructor() { super('juego'); }

  create(): void {
    crearSprites(this);
    this.cameras.main.setBackgroundColor(0x241f3d);
    this.fijo = this.add.graphics();
    this.movil = this.add.graphics();
    this.farol = this.add.image(0, 0, 'farol').setOrigin(0).setDepth(3).setVisible(false);
    if (this.nivel) this.armar();
  }

  ponerNivel(n: Nivel, yo: number): void {
    this.nivel = n; this.yo = yo; this.antes = this.ahora = null;
    if (this.fijo) this.armar();
  }

  ponerFoto(f: Foto): void { this.antes = this.ahora ?? f; this.ahora = f; this.llego = performance.now(); }

  private armar(): void {
    const { mapa } = this.nivel!;
    const w = mapa[0].length * T, h = mapa.length * T;
    this.kipins.forEach((k) => k.destroy()); this.kipins.clear();
    this.espinas.forEach((e) => e.destroy()); this.espinas = [];
    const g = this.fijo.clear();
    // Colinas y luciérnagas de fondo.
    for (let i = 0; i < w / 60 + 2; i++) g.fillStyle(0x2f2950).fillCircle(i * 70, h - 10, 50 + (i * 37) % 30);
    for (let i = 0; i < w / 14; i++) g.fillStyle(0xffe9a8, 0.35).fillRect((i * 97) % w, (i * 53) % (h - 50), 1, 1);
    const es = (f: number, c: number) => mapa[f]?.[c] === '#';
    mapa.forEach((fila, f) => [...fila].forEach((c, k) => {
      const x = k * T, y = f * T;
      if (c === '#') {
        g.fillStyle((k + f) % 2 ? 0x4b3f72 : 0x473b6c).fillRect(x, y, T, T);
        g.fillStyle(0x5d4f8a).fillRect(x + (k * 5 + f * 3) % 11, y + 7 + (k * 3) % 6, 3, 2);
        if (f > 0 && !es(f - 1, k)) {
          g.fillStyle(0x3d8f6d).fillRect(x, y, T, 5);
          g.fillStyle(0x63c98a).fillRect(x, y, T, 2).fillRect(x + (k * 7) % 12, y - 2, 1, 2).fillRect(x + (k * 7) % 12 + 3, y - 1, 1, 1);
        }
      } else if (c === '^') this.espinas.push(this.add.image(x, y + 8, 'espina').setOrigin(0));
      else if (c === 'S') { // hongo resorte
        g.fillStyle(0xf2ead8).fillRect(x + 5, y + 11, 6, 5);
        g.fillStyle(0x5cd6c0).fillRect(x + 1, y + 9, 14, 3).fillRect(x + 3, y + 7, 10, 2);
      }
    }));
    this.cameras.main.setBounds(Math.min(0, (w - VISTA.w) / 2), Math.min(0, h - VISTA.h), Math.max(w, VISTA.w), Math.max(h, VISTA.h));
  }

  private texto(x: number, y: number, s: string, color = '#ffffff'): void {
    const t = this.textos[this.usados] ??= this.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '9px', fontStyle: 'bold', stroke: '#1b1730', strokeThickness: 3, resolution: 4 }).setOrigin(0.5).setDepth(5);
    t.setPosition(x, y).setText(s).setColor(color).setVisible(true);
    this.usados++;
  }

  update(): void {
    const f = this.ahora, a = this.antes;
    if (!f || !a || !this.nivel) return;
    const k = Math.min(1, (performance.now() - this.llego) / INTERVALO);
    const mezcla = (p: number, q: number) => (Math.abs(q - p) > 48 ? q : p + (q - p) * k);
    const g = this.movil.clear();
    this.usados = 0;

    this.portal(g, f.abierto);
    for (const d of f.compuertas) {
      g.fillStyle(0xb48cff, d.abierta ? 0.15 : 1).fillRect(d.x + 3, d.y, d.w - 6, d.h);
      if (!d.abierta) for (let y = d.y; y < d.y + d.h; y += 8) g.fillStyle(0x7a56c9).fillRect(d.x + 3, y, d.w - 6, 2);
    }
    for (const b of f.botones) {
      const alto = b.activo ? 2 : 5;
      g.fillStyle(b.activo ? 0x6fcf6a : 0xffd76a).fillRect(b.x + 1, b.y + 4 - alto, b.w - 2, alto);
      if (!b.activo && b.pide > 1) this.texto(b.x + b.w / 2, b.y - 26, `${b.hay}/${b.pide}`);
    }
    f.bloques.forEach((b, i) => {
      const x = mezcla(a.bloques[i].x, b.x), y = mezcla(a.bloques[i].y, b.y);
      g.fillStyle(0x6d5b4f).fillRect(x, y, b.w, b.h).fillStyle(0x9a8473).fillRect(x + 2, y + 2, b.w - 4, b.h - 4);
      g.fillStyle(0x6d5b4f).fillRect(x + 5, y + 5, b.w - 10, 1).fillRect(x + 5, y + b.h - 6, b.w - 10, 1);
      this.texto(x + b.w / 2, y + b.h / 2, `${b.hay}/${b.pide}`, b.hay >= b.pide ? '#a6e05a' : '#ffffff');
    });
    f.ascensores.forEach((b, i) => {
      const y = mezcla(a.ascensores[i].y, b.y);
      g.fillStyle(0x2c8f86).fillRect(b.x, y, b.w, b.h).fillStyle(0x5cd6c0).fillRect(b.x, y, b.w, 3);
      if (!b.trabado) this.texto(b.x + b.w / 2, y - 34, `${b.hay}/${b.pide}`);
    });
    for (const p of f.pisos) {
      if (p.e === 2) continue;
      const tiembla = p.e === 1 ? Math.floor(performance.now() / 40) % 2 : 0;
      g.fillStyle(p.e ? 0xff9f43 : 0xd9b98a).fillRect(p.x + tiembla, p.y, T - 1, 6).fillStyle(0x8a6a4f).fillRect(p.x + tiembla, p.y + 4, T - 1, 2);
    }

    f.js.forEach((j) => {
      let s = this.kipins.get(j.id);
      if (!s) this.kipins.set(j.id, s = this.add.image(0, 0, 'farol').setOrigin(0).setDepth(2));
      const p = a.js.find((q) => q.id === j.id) ?? j;
      const pose = !j.piso ? 'aire' : j.andando && Math.floor(performance.now() / 110) % 2 ? 'paso' : 'quieto';
      s.setTexture(`kipin${(j.id - 1) % COLORES.length}-${pose}`).setFlipX(j.dir < 0).setVisible(!j.dentro)
        .setPosition(mezcla(p.x, j.x), mezcla(p.y, j.y) - 3);
      if (j.id === this.yo) this.cameras.main.centerOn(Math.round(s.x + ANCHO / 2), Math.round(s.y + ALTO / 2));
    });
    const flota = f.farol.de < 0 ? Math.sin(performance.now() / 300) * 2 : 0;
    const llevado = f.js.find((j) => j.id === f.farol.de)?.dentro;
    this.farol.setVisible(!llevado).setPosition(mezcla(a.farol.x, f.farol.x), mezcla(a.farol.y, f.farol.y) + flota);
    for (let i = this.usados; i < this.textos.length; i++) this.textos[i].setVisible(false);
  }

  /** Tronco hueco: se ilumina cuando llega el farol. */
  private portal(g: Phaser.GameObjects.Graphics, abierto: boolean): void {
    const mapa = this.nivel!.mapa;
    const f = mapa.findIndex((r) => r.includes('G'));
    const x = mapa[f].indexOf('G') * T, y = (f - 1) * T;
    g.fillStyle(0x6b4a3a).fillRect(x - 5, y - 4, T + 10, T * 2 + 4).fillStyle(0x3d8f6d).fillRect(x - 8, y - 8, T + 16, 6);
    g.fillStyle(abierto ? 0xffd76a : 0x1b1730).fillEllipse(x + T / 2, y + T + 4, T + 2, T * 2 - 6).fillRect(x - 1, y + T + 4, T + 2, T - 4);
  }
}
