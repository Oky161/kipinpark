import Phaser from 'phaser';
import { Foto, Nivel, T, ANCHO, ALTO, ANCHO_VISTA, SOLIDOS } from '../sim/mundo';
import { Reproductor } from './reproductor';
import { COLORES, crearSprites } from './sprites';

export const VISTA = { w: ANCHO_VISTA, h: 216 };
/** Píxeles reales por píxel del juego, según la pantalla. */
export const ESCALA = Math.max(2, Math.min(8, Math.ceil(Math.min(screen.width / VISTA.w, screen.height / VISTA.h) * devicePixelRatio)));

/** Solo dibuja las fotos que publica el host. */
export class Escena extends Phaser.Scene {
  private nivel: Nivel | null = null;
  private fotos = new Reproductor();
  private yo = 0;
  private fijo!: Phaser.GameObjects.Graphics;
  private movil!: Phaser.GameObjects.Graphics;
  private farol!: Phaser.GameObjects.Image;
  private espinas: Phaser.GameObjects.Image[] = [];
  private kipins = new Map<number, Phaser.GameObjects.Image>();
  private textos: Phaser.GameObjects.Text[] = [];
  private usados = 0;
  private cuadros: number[] = [];
  private colores = new Map<number, number>();
  /** Lo que muestra la cámara: centro y ancho visible, en píxeles del juego. */
  private vista: { x: number; y: number; w: number } | null = null;
  private postas: { x: number; y: number }[] = [];
  private noche!: Phaser.GameObjects.RenderTexture;
  private foco!: Phaser.GameObjects.Image;

  constructor() { super('juego'); }

  create(): void {
    crearSprites(this);
    this.cameras.main.setBackgroundColor(0xdff3ea).setZoom(ESCALA);
    this.fijo = this.add.graphics();
    this.movil = this.add.graphics();
    this.farol = this.add.image(0, 0, 'farol').setOrigin(0).setDepth(3).setVisible(false);
    this.noche = this.add.renderTexture(0, 0, VISTA.w + 2, VISTA.h + 2).setOrigin(0).setDepth(6).setVisible(false);
    this.foco = this.make.image({ key: 'luz' }, false);
    if (this.nivel) this.armar();
  }

  ponerNivel(n: Nivel, yo: number): void {
    this.nivel = n; this.yo = yo; this.fotos.limpiar();
    if (this.fijo) this.armar();
  }

  ponerColores(c: Map<number, number>): void { this.colores = c; }

  ponerFoto(f: Foto): void { this.fotos.agregar(f, performance.now()); }

  private armar(): void {
    const { mapa } = this.nivel!;
    const w = mapa[0].length * T, h = mapa.length * T;
    this.kipins.forEach((k) => k.destroy()); this.kipins.clear();
    this.espinas.forEach((e) => e.destroy()); this.espinas = [];
    const g = this.fijo.clear();
    // Colinas y nubes de fondo.
    for (let i = 0; i < w / 60 + 2; i++) g.fillStyle(0xc8e8d8).fillCircle(i * 70, h - 10, 50 + (i * 37) % 30);
    for (let i = 0; i < w / 110 + 1; i++) {
      const x = i * 110 + 20, y = 20 + (i * 47) % 50;
      g.fillStyle(0xffffff, 0.8).fillRect(x, y, 30, 6).fillRect(x + 6, y - 4, 16, 4);
    }
    this.postas = mapa.flatMap((fila, f) => [...fila].flatMap((c, k) => (c === '!' ? [{ x: k * T, y: f * T }] : []))).sort((a, b) => a.x - b.x);
    const es = (f: number, c: number) => SOLIDOS.includes(mapa[f]?.[c] || '.');
    mapa.forEach((fila, f) => [...fila].forEach((c, k) => {
      const x = k * T, y = f * T;
      if (SOLIDOS.includes(c)) {
        g.fillStyle(0x2f5d62).fillRect(x, y, T, T);
        if (c !== '#') { g.fillStyle(0x1b1730).fillRect(x, y, T, 7); return; }
        if ((k * 7 + f * 5) % 4 === 0) g.fillStyle(0x3b7076).fillRect(x + (k * 5) % 11, y + 8, 3, 2);
        if (f > 0 && !es(f - 1, k)) {
          g.fillStyle(0x3d8f6d).fillRect(x, y, T, 5);
          g.fillStyle(0x63c98a).fillRect(x, y, T, 2).fillRect(x + (k * 7) % 12, y - 2, 1, 2).fillRect(x + (k * 7) % 12 + 3, y - 1, 1, 1);
        }
      } else if (c === '^') this.espinas.push(this.add.image(x, y + 8, 'espina').setOrigin(0));
      else if (c === 'S') { // hongo resorte
        g.fillStyle(0xfff7e6).fillRect(x + 5, y + 11, 6, 5);
        g.fillStyle(0xff7fb0).fillRect(x + 1, y + 9, 14, 3).fillRect(x + 3, y + 7, 10, 2);
      }
    }));
    this.vista = null;
  }

  private texto(x: number, y: number, s: string, color = '#ffffff'): void {
    const t = this.textos[this.usados] ??= this.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '9px', fontStyle: 'bold', stroke: '#1b1730', strokeThickness: 3, resolution: 4 }).setOrigin(0.5).setDepth(5);
    t.setPosition(x, y).setText(s).setColor(color).setVisible(true);
    this.usados++;
  }

  medir(): string {
    const c = [...this.cuadros].sort((a, b) => a - b);
    if (!c.length) return 'sin datos';
    const media = c.reduce((a, b) => a + b, 0) / c.length;
    return `${Math.round(1000 / media)} fps\npeor cuadro ${c[c.length - 1].toFixed(0)} ms\natraso ${this.fotos.atraso().toFixed(0)} ms`;
  }

  update(): void {
    this.cuadros.push(this.game.loop.rawDelta);
    if (this.cuadros.length > 240) this.cuadros.shift();
    const v = this.fotos.mirar(performance.now());
    if (!v || !this.nivel) return;
    const { a, b: f, k } = v;
    const mezcla = (p: number, q: number) => (Math.abs(q - p) > 48 ? q : p + (q - p) * k);
    const g = this.movil.clear();
    this.usados = 0;

    this.portal(g, f.abierto);
    if (f.semillas.length) {
      const { x, y } = this.lugarPortal();
      this.texto(x + T / 2, y - 16, `${f.total - f.semillas.length}/${f.total}`, '#ffd76a');
    }
    this.cintas(g);
    for (const p of f.puentes) {
      g.fillStyle(0x7cc6ff, p.firme ? 1 : 0.25);
      if (p.firme) g.fillRect(p.x, p.y, p.w, p.h).fillStyle(0x3f7fc0).fillRect(p.x, p.y + 6, p.w, 2);
      for (let x = p.x; x < p.x + p.w; x += 8) g.fillRect(x, p.y, p.firme ? 1 : 4, p.firme ? p.h : 2);
    }
    f.plataformas.forEach((p, i) => {
      const x = mezcla(a.plataformas[i].x, p.x), y = mezcla(a.plataformas[i].y, p.y);
      g.fillStyle(0xc98a2b).fillRect(x, y, p.w, p.h).fillStyle(0xffd76a).fillRect(x, y, p.w, 3);
      for (let d = 6; d < p.w - 4; d += 12) g.fillStyle(0x8a5a1a).fillRect(x + d, y + 5, 4, 1);
    });
    for (const c of f.canones) {
      g.fillStyle(0x1b1730).fillRect(c.x, c.y, T, T).fillStyle(c.apagado ? 0x5a6b8c : 0xe5486d).fillRect(c.x + 2, c.y + 2, 12, 12);
      g.fillStyle(0x1b1730).fillRect(c.dir > 0 ? c.x + 9 : c.x, c.y + 4, 7, 8);
    }
    for (const t of f.tiros) {
      const x = mezcla(a.tiros.find((q) => q.id === t.id)?.x ?? t.x, t.x);
      g.fillStyle(0x8f2747).fillRect(x, t.y, 8, 6).fillStyle(0xff9f43).fillRect(x + 1, t.y + 1, 6, 4);
    }
    for (const b of f.bichos) {
      const x = mezcla(a.bichos.find((q) => q.id === b.id)?.x ?? b.x, b.x);
      this.bicho(g, x, b.y, b.dir);
    }
    const brillo = Math.floor(performance.now() / 250) % 2;
    for (const s of f.semillas) {
      g.fillStyle(0x3d8f56).fillRect(s.x + 3, s.y - 2, 2, 3).fillStyle(0xff9f43).fillRect(s.x + 1, s.y + 1, 6, 6);
      g.fillStyle(0xffd76a).fillRect(s.x + 2, s.y + 1 + brillo, 3, 4);
    }
    for (const d of f.compuertas) {
      g.fillStyle(0xb48cff, d.abierta ? 0.15 : 1).fillRect(d.x + 3, d.y, d.w - 6, d.h);
      if (!d.abierta) for (let y = d.y; y < d.y + d.h; y += 8) g.fillStyle(0x7a56c9).fillRect(d.x + 3, y, d.w - 6, 2);
    }
    for (const b of f.botones) {
      const alto = b.activo ? 2 : 5;
      g.fillStyle(b.activo ? 0x3fae6a : 0xff8a3c).fillRect(b.x + 1, b.y + 4 - alto, b.w - 2, alto);
      // Con dos topes a los costados, queda apretado para siempre.
      if (b.fijo) g.fillStyle(b.activo ? 0xffd76a : 0x1b1730).fillRect(b.x - 1, b.y - 1, 2, 5).fillRect(b.x + b.w - 1, b.y - 1, 2, 5);
      if (b.caja) {
        if (!b.activo) { // solo sirve la caja: se dibuja su silueta
          const x = b.x + b.w / 2 - 6, y = b.y - 30;
          g.fillStyle(0x6d5b4f).fillRect(x, y, 12, 12).fillStyle(0x9a8473).fillRect(x + 1, y + 1, 10, 10);
          g.fillStyle(0x6d5b4f).fillRect(x + 3, y + 3, 6, 1).fillRect(x + 3, y + 8, 6, 1);
          g.fillRect(x + 5, y + 14, 2, 3);
          for (let i = 0; i < 4; i++) g.fillRect(x + 2 + i, y + 17 + i, 8 - i * 2, 1);
        }
      } else if (b.queda && b.hay < b.pide) this.texto(b.x + b.w / 2, b.y - 26, `${b.queda}`, '#ffd76a');
      else if (!b.activo && b.pide > 1) this.texto(b.x + b.w / 2, b.y - 26, `${b.hay}/${b.pide}`);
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
      // Con dos trabas a los costados, se queda arriba al llegar.
      if (b.traba) g.fillStyle(b.trabado ? 0xffd76a : 0x1b1730).fillRect(b.x + 2, y + 4, 4, 3).fillRect(b.x + b.w - 6, y + 4, 4, 3);
      if (!b.trabado) this.texto(b.x + b.w / 2, y - 34, `${b.hay}/${b.pide}`);
    });
    for (const p of f.pisos) {
      if (p.e >= 2) { // contorno que se va llenando hasta que vuelve
        const lleno = Math.round((T - 3) * (p.e - 2));
        g.fillStyle(0x8a6a4f, 0.5).fillRect(p.x, p.y, T - 1, 1).fillRect(p.x, p.y + 5, T - 1, 1).fillRect(p.x, p.y, 1, 6).fillRect(p.x + T - 2, p.y, 1, 6);
        g.fillStyle(0xd9b98a, 0.8).fillRect(p.x + 1, p.y + 1, lleno, 4);
        continue;
      }
      const tiembla = p.e === 1 ? Math.floor(performance.now() / 40) % 2 : 0;
      g.fillStyle(p.e ? 0xff9f43 : 0xd9b98a).fillRect(p.x + tiembla, p.y, T - 1, 6).fillStyle(0x8a6a4f).fillRect(p.x + tiembla, p.y + 4, T - 1, 2);
    }

    const foco = f.js.find((j) => j.id === this.yo) ?? f.js[0];
    this.postas.forEach((p, i) => { // banderín: encendido en el que te toca reaparecer
      g.fillStyle(0x6b4a3a).fillRect(p.x + 3, p.y - 6, 2, T + 6);
      g.fillStyle(foco?.posta === i ? 0xff8a3c : 0x9fb8b0).fillRect(p.x + 5, p.y - 6, 9, 3).fillRect(p.x + 5, p.y - 3, 6, 3);
    });
    if (this.nivel.reglas?.cuerda) {
      const puntas = f.js.map((j) => {
        const p = a.js.find((q) => q.id === j.id) ?? j;
        return { id: j.id, fuera: j.dentro || j.muerto, x: mezcla(p.x, j.x) + ANCHO / 2, y: mezcla(p.y, j.y) + 9 };
      }).filter((p) => !p.fuera);
      puntas.slice(1).forEach((q, i) => {
        const p = puntas[i];
        if (f.js.findIndex((j) => j.id === q.id) - f.js.findIndex((j) => j.id === p.id) === 1) this.cuerda(g, p, q);
      });
    }
    f.js.forEach((j) => {
      let s = this.kipins.get(j.id);
      if (!s) this.kipins.set(j.id, s = this.add.image(0, 0, 'farol').setOrigin(0).setDepth(2));
      const p = a.js.find((q) => q.id === j.id) ?? j;
      const pose = !j.piso ? 'aire' : j.andando && Math.floor(performance.now() / 110) % 2 ? 'paso' : 'quieto';
      s.setTexture(`kipin${(this.colores.get(j.id) ?? j.id - 1) % COLORES.length}-${pose}`).setFlipX(j.dir < 0).setVisible(!j.dentro && !j.muerto)
        .setPosition(mezcla(p.x, j.x), mezcla(p.y, j.y) - 3);
    });
    this.enfocar(f, mezcla(a.camara, f.camara), foco?.id);
    const flota = f.farol.de < 0 ? Math.sin(performance.now() / 300) * 2 : 0;
    // Desaparece al abrir el portal y mientras quien lo lleva espera reaparecer.
    const oculto = f.abierto || f.js.find((j) => j.id === f.farol.de)?.muerto;
    this.farol.setVisible(!oculto).setPosition(mezcla(a.farol.x, f.farol.x), mezcla(a.farol.y, f.farol.y) + flota);
    if (f.niebla >= 0) this.niebla(g, mezcla(a.niebla, f.niebla));
    this.oscurecer(foco);
    for (let i = this.usados; i < this.textos.length; i++) this.textos[i].setVisible(false);
  }

  /** Decide qué muestra la cámara según la regla `camara` del nivel. */
  private enfocar(f: Foto, avance: number, foco?: number): void {
    const { mapa, reglas } = this.nivel!;
    const w = mapa[0].length * T, h = mapa.length * T;
    const propia = reglas?.camara === 'propia' || !!reglas?.oscuro;
    const visibles = f.js.filter((j) => (propia ? j.id === foco : !j.dentro && !j.muerto)).map((j) => this.kipins.get(j.id)!);
    let meta = this.vista ?? { x: w / 2, y: h / 2, w: VISTA.w };
    if (avance >= 0) meta = { x: avance + VISTA.w / 2, y: h / 2, w: VISTA.w };
    else if (visibles.length) {
      const xs = visibles.map((s) => s.x + ANCHO / 2), ys = visibles.map((s) => s.y + ALTO / 2);
      const x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
      // Se aleja lo necesario para que entren todos con margen.
      const ancho = Math.max(VISTA.w, x2 - x1 + 7 * T, (y2 - y1 + 5 * T) * VISTA.w / VISTA.h);
      meta = { x: (x1 + x2) / 2, y: (y1 + y2) / 2, w: ancho };
    }
    const v = this.vista;
    const k = !v || avance >= 0 || propia ? 1 : 1 - Math.exp(-this.game.loop.delta / 160);
    const n = this.vista = v ? { x: v.x + (meta.x - v.x) * k, y: v.y + (meta.y - v.y) * k, w: v.w + (meta.w - v.w) * k } : meta;
    // Sin mostrar lo que hay fuera del nivel; si el nivel es más chico, centrado y apoyado abajo.
    const alto = n.w * VISTA.h / VISTA.w;
    const x = n.w >= w ? w / 2 : Math.max(n.w / 2, Math.min(w - n.w / 2, n.x));
    const y = alto >= h ? h - alto / 2 : Math.max(alto / 2, Math.min(h - alto / 2, n.y));
    this.cameras.main.setZoom(ESCALA * VISTA.w / n.w).centerOn(x, y);
  }

  private cintas(g: Phaser.GameObjects.Graphics): void {
    const paso = Math.floor(performance.now() / 22) % 8;
    this.nivel!.mapa.forEach((fila, f) => [...fila].forEach((c, k) => {
      if (c !== '<' && c !== '>') return;
      const x = k * T, y = f * T;
      g.fillStyle(0x5a6b8c).fillRect(x, y, T, 5).fillStyle(0xffd76a);
      for (let i = 0; i < 2; i++) g.fillRect(x + (c === '>' ? (i * 8 + paso) % 16 : 15 - ((i * 8 + paso) % 16)), y + 1, 1, 3);
    }));
  }

  /** Bicho cascarudo que patrulla. */
  private bicho(g: Phaser.GameObjects.Graphics, x: number, y: number, dir: number): void {
    const pata = Math.floor(performance.now() / 140) % 2;
    g.fillStyle(0x8f2747).fillRect(x + 1, y + 3, 10, 5).fillStyle(0xe5486d).fillRect(x + 2, y, 8, 5).fillStyle(0xffd76a).fillRect(x + 5, y + 1, 2, 3);
    g.fillStyle(0xffffff).fillRect(dir > 0 ? x + 8 : x + 1, y + 4, 3, 3).fillStyle(0x1b1730).fillRect(dir > 0 ? x + 10 : x + 1, y + 5, 1, 2);
    g.fillRect(x + 2 + pata, y + 8, 2, 2).fillRect(x + 8 - pata, y + 8, 2, 2);
  }

  private cuerda(g: Phaser.GameObjects.Graphics, p: { x: number; y: number }, q: { x: number; y: number }): void {
    const largo = this.nivel!.reglas!.cuerda! * T;
    const caida = Math.max(0, largo - Math.hypot(q.x - p.x, q.y - p.y)) * 0.12;
    const punto = (t: number) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t + Math.sin(Math.PI * t) * caida });
    g.lineStyle(2, 0x8a5a1a);
    for (let i = 0; i < 8; i++) { const m = punto(i / 8), n = punto((i + 1) / 8); g.lineBetween(m.x, m.y, n.x, n.y); }
  }

  private niebla(g: Phaser.GameObjects.Graphics, x: number): void {
    const alto = this.nivel!.mapa.length * T, t = performance.now() / 400;
    g.fillStyle(0x7a56c9, 0.75).fillRect(-2000, -2000, x + 2000 - 6, alto + 2000);
    for (let y = 0; y < alto + 12; y += 12) g.fillCircle(x - 9 + Math.sin(t + y) * 3, y, 9);
  }

  /** Tapa todo menos lo que ilumina el jugador y, más grande, el farol. */
  private oscurecer(foco?: { id: number }): void {
    const radio = (this.nivel!.reglas?.oscuro ?? 0) * T;
    const yo = foco && this.kipins.get(foco.id);
    this.noche.setVisible(!!radio && !!yo);
    if (!radio || !yo) return;
    const c = this.cameras.main;
    c.preRender();
    const x = Math.floor(c.worldView.x), y = Math.floor(c.worldView.y);
    this.noche.setPosition(x, y).clear().fill(0x14102a);
    const luz = (cx: number, cy: number, r: number) => {
      this.foco.setScale(r / 64);
      this.noche.erase(this.foco, cx - x, cy - y);
    };
    luz(yo.x + ANCHO / 2, yo.y + ALTO / 2, radio);
    if (this.farol.visible) luz(this.farol.x + 4, this.farol.y + 4, radio * 1.4);
  }

  private lugarPortal(): { x: number; y: number } {
    const mapa = this.nivel!.mapa;
    const f = mapa.findIndex((r) => r.includes('G'));
    return { x: mapa[f].indexOf('G') * T, y: (f - 1) * T };
  }

  /** Tronco hueco: se ilumina cuando llega el farol. */
  private portal(g: Phaser.GameObjects.Graphics, abierto: boolean): void {
    const { x, y } = this.lugarPortal();
    g.fillStyle(0x6b4a3a).fillRect(x - 5, y - 4, T + 10, T * 2 + 4).fillStyle(0x3d8f6d).fillRect(x - 8, y - 8, T + 16, 6);
    g.fillStyle(abierto ? 0xffd76a : 0x1b1730).fillEllipse(x + T / 2, y + T + 4, T + 2, T * 2 - 6).fillRect(x - 1, y + T + 4, T + 2, T - 4);
  }
}
