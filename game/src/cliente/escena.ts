import Phaser from 'phaser';
import { Foto, Nivel, T, ANCHO, ALTO, ANCHO_VISTA, SOLIDOS } from '../sim/mundo';
import { Reproductor } from './reproductor';
import { escuchar } from './oido';
import { sonar } from './sonidos';
import { COLORES, ColorNumero, colorNombre, crearSprites } from './sprites';

export const VISTA = { w: ANCHO_VISTA, h: 216 };
/** Píxeles reales por píxel del juego, según la pantalla. */
export const ESCALA = Math.max(2, Math.min(8, Math.ceil(Math.min(screen.width / VISTA.w, screen.height / VISTA.h) * devicePixelRatio)));

/** Cuánto se prolongan hacia arriba las paredes que llegan al borde del mapa. */
const CIELO = 400;
/** Cuánto dura la caída de quien murió, en ms. */
const CAIDA = 1100;
interface Quien { nombre: string; color: number }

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
  private nombres = new Map<number, Phaser.GameObjects.Text>();
  /** Imágenes sueltas que se reusan en cada cuadro. */
  private figuras: Phaser.GameObjects.Image[] = [];
  private usados = 0;
  private frente!: Phaser.GameObjects.Graphics;
  private tragon!: Phaser.GameObjects.TileSprite;
  private caidas = new Map<number, { t: number; x: number; y: number; dir: number }>();
  private oida: Foto | null = null;
  private cuadros: number[] = [];
  private gente = new Map<number, Quien>();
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
    this.frente = this.add.graphics().setDepth(4);
    this.tragon = this.add.tileSprite(0, 0, 32, 64, 'tragon').setOrigin(0).setDepth(4).setVisible(false);
    this.farol = this.add.image(0, 0, 'farol').setOrigin(0).setDepth(3).setVisible(false);
    this.noche = this.add.renderTexture(0, 0, VISTA.w + 2, VISTA.h + 2).setOrigin(0).setDepth(6).setVisible(false);
    this.foco = this.make.image({ key: 'luz' }, false);
    if (this.nivel) this.armar();
  }

  ponerNivel(n: Nivel, yo: number): void {
    this.nivel = n; this.yo = yo; this.reanudar();
    this.caidas.clear();
    if (this.fijo) this.armar();
  }

  ponerGente(g: Map<number, Quien>): void { this.gente = g; }

  /** Después de un corte los tiempos viejos ya no sirven. */
  reanudar(): void { this.fotos.limpiar(); this.oida = null; }

  ponerFoto(f: Foto): void { this.fotos.agregar(f, performance.now()); }

  private armar(): void {
    const { mapa } = this.nivel!;
    const w = mapa[0].length * T, h = mapa.length * T;
    this.kipins.forEach((k) => k.destroy()); this.kipins.clear();
    this.nombres.forEach((n) => n.destroy()); this.nombres.clear();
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
        // Lo que toca el borde de arriba sigue: si no, parece que se puede pasar por encima.
        g.fillStyle(0x2f5d62).fillRect(x, f ? y : y - CIELO, T, f ? T : T + CIELO);
        if (c !== '#') { g.fillStyle(0x1b1730).fillRect(x, y, T, 7); return; }
        if ((k * 7 + f * 5) % 4 === 0) g.fillStyle(0x3b7076).fillRect(x + (k * 5) % 11, y + 8, 3, 2);
        if (f > 0 && !es(f - 1, k)) {
          g.fillStyle(0x3d8f6d).fillRect(x, y, T, 5);
          g.fillStyle(0x63c98a).fillRect(x, y, T, 2).fillRect(x + (k * 7) % 12, y - 2, 1, 2).fillRect(x + (k * 7) % 12 + 3, y - 1, 1, 1);
        }
      } else if (c === '=') {
        g.fillStyle(0x2f5d62).fillRect(x, y, T, 8).fillStyle(0x1b1730).fillRect(x, y + 6, T, 2);
      } else if (c === '_') { // botón prohibido
        g.fillStyle(0x1b1730).fillRect(x, y + 14, T, 2).fillStyle(0xe5486d).fillRect(x + 1, y + 11, T - 2, 3).fillStyle(0xff8fa6).fillRect(x + 1, y + 11, T - 2, 1);
        this.espinas.push(this.add.image(x + 3, y - 1, 'calavera').setOrigin(0));
      } else if (c === '^') this.espinas.push(this.add.image(x, y + 8, 'espina').setOrigin(0));
      else if (c === 'S') { // hongo resorte
        g.fillStyle(0xfff7e6).fillRect(x + 5, y + 11, 6, 5);
        g.fillStyle(0xff7fb0).fillRect(x + 1, y + 9, 14, 3).fillRect(x + 3, y + 7, 10, 2);
      }
    }));
    this.vista = null;
  }

  private color(id: number): number { return (this.gente.get(id)?.color ?? id - 1) % COLORES.length; }

  private figura(clave: string, x: number, y: number, espejo = false): Phaser.GameObjects.Image {
    const f = this.figuras[this.usados] ??= this.add.image(0, 0, clave);
    this.usados++;
    return f.setTexture(clave).setOrigin(0).setScale(1).setAngle(0).setAlpha(1).setDepth(1).setPosition(x, y).setFlipX(espejo).setVisible(true);
  }

  /** Número grande centrado en `x`, `y`: cuántos faltan o cuántos segundos quedan. */
  private numero(x: number, y: number, n: number, color: ColorNumero = 'blanco', escala = 2): void {
    const s = String(n), ancho = 6 * escala;
    [...s].forEach((c, i) => this.figura(`n${c}-${color}`, x + (i - s.length / 2) * ancho, y - 4.5 * escala).setScale(escala).setDepth(5));
  }

  /** Nombre chico sobre cada uno; se corre si lleva la lámpara y se esconde si tiene a alguien parado encima. */
  private nombrar(f: Foto, j: Foto['js'][number], x: number, y: number): void {
    const quien = this.gente.get(j.id);
    let t = this.nombres.get(j.id);
    if (!t) this.nombres.set(j.id, t = this.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '6px', fontStyle: 'bold', stroke: '#1b1730', strokeThickness: 2, resolution: ESCALA }).setOrigin(0.5, 1).setDepth(5));
    const tapado = f.js.some((q) => q !== j && !q.dentro && !q.muerto && !q.en && Math.abs(q.y + q.h - j.y) < 3 && q.x < j.x + j.w && j.x < q.x + q.w);
    const lampara = f.farol.de === j.id && !f.abierto && !f.farol.oculto, guarda = f.js.some((q) => q.en === j.id);
    t.setVisible(!j.dentro && !j.muerto && !j.en && !tapado && !!quien);
    if (!t.visible) return;
    // En fila, los nombres se alternan en dos alturas para no taparse.
    const cerca = f.js.filter((q) => !q.dentro && !q.muerto && !q.en && Math.abs(q.y - j.y) < 9 && Math.abs(q.x - j.x) < 60).sort((p, q) => p.x - q.x || p.id - q.id);
    const apretado = cerca.some((q) => q !== j && Math.abs(q.x - j.x) < 30) && cerca.indexOf(j) % 2;
    const alto = y - 3 - (apretado ? 7 : 0) - (lampara ? 11 : guarda ? 9 : 0);
    t.setText(quien!.nombre).setColor(colorNombre(quien!.color)).setPosition(x + j.w / 2, alto).setAlpha(j.activo ? 1 : 0.5);
    const puntos = f.marcador.find((m) => m.id === j.id);
    if (puntos && this.nivel!.reglas?.duelo !== 'reloj' && this.nivel!.reglas?.duelo !== 'ultimo') this.numero(x + j.w / 2, alto - 13, puntos.p, 'ocre', 1);
  }

  /** Muerte: salta dando vueltas con el ojo en cruz y cae fuera de la pantalla, entre gotas de su color. */
  private caer(c: { t: number; x: number; y: number; dir: number }, color: number): void {
    const t = (performance.now() - c.t) / 1000;
    if (t * 1000 > CAIDA) return;
    const quieto = Math.max(0, t - 0.12);
    this.figura(`kipin${color}-golpe`, c.x - c.dir * quieto * 30, c.y + 5 - 170 * quieto + 330 * quieto * quieto, c.dir < 0)
      .setOrigin(0.5).setAngle(-c.dir * quieto * 420).setScale(t < 0.12 ? 1.25 : 1).setDepth(5);
    const g = this.movil.fillStyle(COLORES[color]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, d = 46 * Math.min(t, 0.5), lado = Math.max(0, 3 - t * 5);
      if (lado) g.fillRect(c.x + Math.cos(a) * d - 1, c.y + 7 + Math.sin(a) * d + 60 * t * t, lado, lado);
    }
  }

  /** Vientos, rayos, tamaños, fantasmas, pelotas y demás piezas. */
  private nuevos(g: Phaser.GameObjects.Graphics, a: Foto, f: Foto, mezcla: (p: number, q: number) => number): void {
    const ahora = performance.now();
    for (const v of f.vientos) {
      const sube = v.dir === 'arriba', largo = sube ? v.h : v.w, s = v.dir === 'izq' ? -1 : 1;
      // Hélice al pie de la corriente.
      const giro = v.activo ? Math.floor(ahora / 50) % 3 : 0;
      g.fillStyle(0x1b1730);
      if (sube) g.fillRect(v.x, v.y + v.h - 3, v.w, 3).fillStyle(v.activo ? 0x7cc6ff : 0x5a6b8c).fillRect(v.x + 2 + giro * 3, v.y + v.h - 5, v.w - 4 - giro * 6, 2);
      else { const x = s > 0 ? v.x : v.x + v.w - 3; g.fillRect(x, v.y, 3, v.h).fillStyle(0x7cc6ff).fillRect(x + (s > 0 ? 3 : -2), v.y + 2 + giro * 3, 2, v.h - 4 - giro * 6); }
      if (!v.activo) continue;
      const n = Math.ceil((v.w * v.h) / 500);
      for (let i = 0; i < n; i++) {
        const p = (i * 53 + ahora / 9) % largo, q = 3 + (i * 29) % ((sube ? v.w : v.h) - 6);
        g.fillStyle(0xffffff, 0.75 * Math.min(1, (largo - p) / 20));
        if (sube) g.fillRect(v.x + q, v.y + v.h - p - 8, 1, 8); else g.fillRect(s > 0 ? v.x + p : v.x + v.w - p - 8, v.y + q, 8, 1);
      }
    }
    for (const q of f.rayos) {
      const r = q.y ? q : { ...q, y: -CIELO, h: q.h + CIELO };
      const x = r.x + r.w / 2;
      g.fillStyle(0x1b1730).fillRect(x - 6, r.y, 12, 5).fillRect(x - 6, r.y + r.h - 5, 12, 5);
      g.fillStyle(r.e ? 0xff4d6d : 0x5a6b8c).fillRect(x - 3, r.y + 2, 6, 3).fillRect(x - 3, r.y + r.h - 5, 6, 3);
      if (r.e === 1 && Math.floor(ahora / 60) % 2) for (let y = r.y + 6; y < r.y + r.h - 6; y += 6) g.fillStyle(0xff4d6d, 0.7).fillRect(x - 0.5, y, 1, 3);
      if (r.e === 2) for (let y = r.y + 5; y < r.y + r.h - 5; y += 4) {
        const d = Math.round(Math.sin(y * 1.7 + Math.floor(ahora / 45) * 2.1) * 2);
        g.fillStyle(0xff4d6d).fillRect(x - 4 + d, y, 8, 4).fillStyle(0xffffff).fillRect(x - 1 + d, y, 3, 4);
      }
    }
    for (const t of f.tamanos) { // marco con flechas: hacia arriba agranda, hacia abajo achica
      const color = t.a === 'grande' ? 0xff8a5c : t.a === 'chico' ? 0x7cc6ff : 0x8ccb3f;
      g.fillStyle(color, 0.28).fillRect(t.x, t.y, t.w, t.h).fillStyle(color).fillRect(t.x, t.y, 2, t.h).fillRect(t.x + t.w - 2, t.y, 2, t.h).fillRect(t.x, t.y, t.w, 2);
      const m = t.x + t.w / 2, salto = Math.floor(ahora / 200) % 3, y = t.y + t.h / 2;
      if (t.a === 'normal') g.fillRect(m - 6, y - 4, 12, 3).fillRect(m - 6, y + 2, 12, 3);
      else for (let i = 0; i < 5; i++) g.fillRect(m - i - 1, t.a === 'grande' ? y - 4 + i * 2 - salto : y + 4 - i * 2 + salto, i * 2 + 2, 2);
    }
    for (const d of f.dianas) this.figura('diana', d.x, d.y).setScale(d.w / 10, d.h / 10).setAlpha(d.activo ? 0.35 : 1);
    f.fantasmas.forEach((q, i) => {
      const x = mezcla(a.fantasmas[i].x, q.x), y = mezcla(a.fantasmas[i].y, q.y), j = [...f.js].sort((p, r) => Math.abs(p.x - x) - Math.abs(r.x - x))[0];
      this.figura(q.quieto ? 'fantasma-quieto' : 'fantasma', x, y + (q.quieto ? 0 : Math.round(Math.sin(ahora / 250) * 2)), !!j && j.x < x).setDepth(4).setAlpha(q.quieto ? 0.8 : 1);
    });
    f.pelotas.forEach((q, i) => {
      const p = a.pelotas[i] ?? q, x = mezcla(p.x, q.x), y = mezcla(p.y, q.y);
      this.figura('pelota', x + 5, y + 5).setOrigin(0.5).setAngle(Math.round(x / 6) * 30);
    });
    for (const r of f.relojes) this.figura('reloj', r.x, r.y + Math.round(Math.sin(ahora / 260)));
    for (const e of f.escudos) {
      const j = f.js.find((q) => q.id === e.de);
      if (!j) { this.figura('escudo', e.x + 1, e.y - 2 + Math.round(Math.sin(ahora / 260))); continue; }
      if (j.dentro || j.muerto || j.en) continue;
      const p = a.js.find((q) => q.id === j.id) ?? j;
      this.figura('escudo', mezcla(p.x, j.x) + (j.dir > 0 ? j.w - 1 : -4), mezcla(p.y, j.y) - 2, j.dir < 0).setDepth(3);
    }
    for (const r of f.rocas) {
      const p = a.rocas.find((q) => q.id === r.id) ?? r, x = mezcla(p.x, r.x);
      if (r.w === 22) { // tronco con musgo en la punta que da al hueco
        const borde = r.y ? r.y : r.y + r.h - 6;
        const y = r.y || -CIELO, h = r.y + r.h - y;
        g.fillStyle(0x6b4a3a).fillRect(x + 2, y, r.w - 4, h).fillStyle(0x8a6a4f).fillRect(x + 5, y, 3, h).fillRect(x + 13, y, 2, h);
        g.fillStyle(0x3d8f6d).fillRect(x, borde, r.w, 6).fillStyle(0x63c98a).fillRect(x, borde, r.w, 2);
      } else this.figura('rodillo', x + r.w / 2, r.y + r.h / 2).setOrigin(0.5).setScale(r.w / 10, r.h / 10).setAngle(Math.round(x / 5) * 25);
    }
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
    this.cintas(g);
    for (const p of f.puentes) {
      if (p.queda) { // en el medio del puente, o en la parte que se ve
        const c = this.cameras.main.worldView, medio = Math.max(c.x + 16, Math.min(c.right - 16, p.x + p.w / 2));
        this.numero(Math.max(p.x + 8, Math.min(p.x + p.w - 8, medio)), p.y - 48, p.queda, 'ocre', 3);
      }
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
      if (!b.clase) { this.bicho(g, x, b.y, b.dir); continue; }
      // El gomoso se aplasta un poco al avanzar; el erizo camina a pasitos.
      const late = Math.floor(performance.now() / 180) % 2;
      if (b.clase === 1) this.figura('gomoso', x, b.y + late, b.dir > 0).setScale(1, late ? 0.9 : 1);
      else this.figura('erizo', x, b.y - late, b.dir < 0);
    }
    this.nuevos(g, a, f, mezcla);
    f.semillas.forEach((s, i) => this.figura('semilla', s.x, s.y + Math.round(Math.sin(performance.now() / 260 + i))));
    for (const q of f.compuertas) {
      const d = q.y ? q : { ...q, y: -CIELO, h: q.h + CIELO };
      g.fillStyle(0xb48cff, d.abierta ? 0.15 : 1).fillRect(d.x + 3, d.y, d.w - 6, d.h);
      if (d.queda) this.numero(d.x + d.w / 2, d.y + d.h - 28, d.queda, 'ocre');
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
      } else if (!b.activo && b.pide > 1) this.numero(b.x + b.w / 2, b.y - 32, b.pide - b.hay);
    }
    f.bloques.forEach((b, i) => {
      const x = mezcla(a.bloques[i].x, b.x), y = mezcla(a.bloques[i].y, b.y);
      // La caja de color lleva el del único que la puede empujar.
      const tinta = b.de ? COLORES[this.color(b.de)] : 0x9a8473;
      g.fillStyle(b.de ? 0x1b1730 : 0x6d5b4f).fillRect(x, y, b.w, b.h).fillStyle(tinta).fillRect(x + 2, y + 2, b.w - 4, b.h - 4);
      g.fillStyle(0x6d5b4f).fillRect(x + 5, y + 5, b.w - 10, 1).fillRect(x + 5, y + b.h - 6, b.w - 10, 1);
      if (b.de) this.figura(`kipin${this.color(b.de)}-quieto`, x + b.w / 2 - 6, y + b.h / 2 - 8);
      else if (b.hay < b.pide) this.numero(x + b.w / 2, y + b.h / 2, b.pide - b.hay);
    });
    f.ascensores.forEach((b, i) => {
      const y = mezcla(a.ascensores[i].y, b.y);
      g.fillStyle(0x2c8f86).fillRect(b.x, y, b.w, b.h).fillStyle(0x5cd6c0).fillRect(b.x, y, b.w, 3);
      // Con dos trabas a los costados, se queda arriba al llegar.
      if (b.traba) g.fillStyle(b.trabado ? 0xffd76a : 0x1b1730).fillRect(b.x + 2, y + 4, 4, 3).fillRect(b.x + b.w - 6, y + 4, 4, 3);
      if (!b.trabado && b.hay < b.pide) this.numero(b.x + b.w / 2, y - 40, b.pide - b.hay);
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
      const dormido = !j.activo && j.piso, color = this.color(j.id);
      const pose = dormido ? 'dormido' : !j.piso ? 'aire' : j.andando && Math.floor(performance.now() / 110) % 2 ? 'paso' : 'quieto';
      s.setTexture(`kipin${color}-${pose}`).setFlipX(j.dir < 0).setVisible(!j.dentro && !j.muerto);
      // Quien va guardado por otro se ve chiquito arriba de su cabeza.
      const k = j.en ? 0.6 : j.w / ANCHO, x = mezcla(p.x, j.x), y = mezcla(p.y, j.y);
      s.setScale(k, j.en ? k : j.h / ALTO).setPosition(j.en ? x + 2 : x, j.en ? y - 12 : y - 3 * j.h / ALTO).setAlpha(j.activo ? 1 : 0.75);
      if (j.muerto && !this.caidas.has(j.id)) this.caidas.set(j.id, { t: performance.now(), x: p.x + j.w / 2, y: Math.min(p.y, this.nivel!.mapa.length * T - 4), dir: j.dir });
      else if (!j.muerto) this.caidas.delete(j.id);
      this.nombrar(f, j, x, y);
    });
    this.caidas.forEach((c, id) => this.caer(c, this.color(id)));
    this.enfocar(f, mezcla(a.camara, f.camara), foco?.id);
    const flota = f.farol.de < 0 ? Math.sin(performance.now() / 300) * 2 : 0;
    // Desaparece al abrir el portal y mientras quien lo lleva espera reaparecer.
    const oculto = f.abierto || f.farol.oculto || f.js.find((j) => j.id === f.farol.de)?.muerto;
    this.farol.setVisible(!oculto).setPosition(mezcla(a.farol.x, f.farol.x), mezcla(a.farol.y, f.farol.y) + flota);
    this.frente.clear();
    this.tragon.setVisible(f.niebla >= 0);
    if (f.niebla >= 0) this.acechar(f, mezcla(a.niebla, f.niebla));
    this.oscurecer(foco);
    for (let i = this.usados; i < this.figuras.length; i++) this.figuras[i].setVisible(false);
    if (this.oida && this.oida.tick < f.tick) {
      const c = this.cameras.main.worldView;
      escuchar(this.oida, f, !!this.nivel.reglas?.vuelo, (x) => x > c.x - T && x < c.right + T).forEach(sonar);
    }
    if (this.oida?.tick !== f.tick || this.oida.fase !== f.fase) this.oida = f;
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

  /** El tragón: una gelatina enorme que muerde a la altura del grupo. */
  private acechar(f: Foto, x: number): void {
    const alto = this.nivel!.mapa.length * T, ahora = performance.now(), borde = Math.round(x);
    this.frente.fillStyle(0x6b3fa0).fillRect(-2000, -2000, borde + 2000 - 30, alto + 2000);
    this.tragon.setPosition(borde - 30, -64 * 8).setSize(32, alto + 64 * 8).setTilePosition(0, Math.floor(ahora / 60) % 64);
    const vivos = f.js.filter((j) => !j.dentro && !j.muerto);
    const y = vivos.length ? vivos.reduce((t, j) => t + j.y, 0) / vivos.length : alto - 40;
    const muerde = Math.floor(ahora / 260) % 2;
    this.figura(`tragon-${muerde}`, borde - 52 + muerde * 2, Math.max(20, Math.min(alto - 70, y - 26))).setScale(2).setDepth(4.5);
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
    // Los modos con puntaje no tienen portal.
    if (f < 0) return { x: -9999, y: 0 };
    return { x: mapa[f].indexOf('G') * T, y: (f - 1) * T };
  }

  /** Tronco hueco: se ilumina cuando llega el farol. */
  private portal(g: Phaser.GameObjects.Graphics, abierto: boolean): void {
    const { x, y } = this.lugarPortal();
    g.fillStyle(0x6b4a3a).fillRect(x - 5, y - 4, T + 10, T * 2 + 4).fillStyle(0x3d8f6d).fillRect(x - 8, y - 8, T + 16, 6);
    g.fillStyle(abierto ? 0xffd76a : 0x1b1730).fillEllipse(x + T / 2, y + T + 4, T + 2, T * 2 - 6).fillRect(x - 1, y + T + 4, T + 2, T - 4);
  }
}
