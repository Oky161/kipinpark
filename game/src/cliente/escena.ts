import Phaser from 'phaser';
import { Foto, Nivel, T, ANCHO, ALTO, ANCHO_VISTA, acostado, cuelga, rampasDe } from '../sim/mundo';
import { LADO, celdas } from '../sim/encastre';
import { Reproductor } from './reproductor';
import { escuchar } from './oido';
import { sonar } from './sonidos';
import { lienzoTexto } from './fuente';
import * as piezas from './piezas';
import type { Pintor } from './piezas';
import { COLORES, ColorNumero, colorNombre, crearSprites } from './sprites';

export const VISTA = { w: ANCHO_VISTA, h: 216 };
/** El mismo cuadro para todos: cambia la cantidad de píxeles reales, nunca cuánto nivel se ve. */
export function medidas(w: number, h: number): { w: number; h: number } {
  const k = Math.max(1, Math.min(w / VISTA.w, h / VISTA.h) * devicePixelRatio);
  return { w: Math.round(VISTA.w * k), h: Math.round(VISTA.h * k) };
}

/** Cuánto se prolongan hacia arriba las paredes que llegan al borde del mapa. */
const FILAS_CIELO = 25;
const CIELO = FILAS_CIELO * T;
/** Tamaño de los nombres: píxeles del juego por punto de la letra. */
const LETRA = 0.5;
/** Cuánto dura la caída de quien murió, en ms. */
const CAIDA = 1100;
interface Quien { nombre: string; color: number }

/** Solo dibuja las fotos que publica el host. */
export class Escena extends Phaser.Scene {
  private nivel: Nivel | null = null;
  private fotos = new Reproductor();
  private yo = 0;
  private suelo: Phaser.GameObjects.Image | null = null;
  private lomas: Phaser.GameObjects.TileSprite[] = [];
  private nubes: Phaser.GameObjects.Image[] = [];
  private movil!: Phaser.GameObjects.Graphics;
  /** Detrás del suelo. */
  private detras!: Phaser.GameObjects.Graphics;
  private farol!: Phaser.GameObjects.Image;
  /** Piezas que no se mueven en todo el nivel. */
  private quietas: Phaser.GameObjects.Image[] = [];
  private cintas: { x: number; y: number; izq: boolean }[] = [];
  private tukis = new Map<number, Phaser.GameObjects.Image>();
  private nombres = new Map<number, Phaser.GameObjects.Image>();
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
    this.cameras.main.setBackgroundColor(0xdff3ea);
    for (const [i, clave] of ['lomas-lejos', 'lomas-cerca'].entries()) {
      this.lienzo(clave, piezas.FONDO.w, piezas.FONDO.h, (g) => piezas.pintarLomas(g, i > 0));
      this.lomas.push(this.add.tileSprite(0, 0, 64, piezas.FONDO.h, clave).setOrigin(0).setDepth(-3 + i));
    }
    this.lienzo('nube', piezas.NUBE.w, piezas.NUBE.h, piezas.pintarNube);
    for (let i = 0; i < 4; i++) this.nubes.push(this.add.image(0, 0, 'nube').setOrigin(0).setDepth(-4).setAlpha(0.8));
    this.movil = this.add.graphics();
    this.detras = this.add.graphics().setDepth(-1.4);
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
    if (this.movil) this.armar();
  }

  ponerGente(g: Map<number, Quien>): void { this.gente = g; }

  /** Después de un corte los tiempos viejos ya no sirven. */
  reanudar(): void { this.fotos.limpiar(); this.oida = null; }

  ponerFoto(f: Foto): void { this.fotos.agregar(f, performance.now()); }

  private armar(): void {
    const { mapa } = this.nivel!;
    this.tukis.forEach((k) => k.destroy()); this.tukis.clear();
    this.nombres.forEach((n) => n.destroy()); this.nombres.clear();
    this.quietas.forEach((q) => q.destroy()); this.quietas = [];
    this.suelo?.destroy();
    if (this.textures.exists('suelo')) this.textures.remove('suelo');
    // Lo que toca el borde de arriba sigue: si no, parece que se puede pasar por encima.
    this.lienzo('suelo', mapa[0].length * T, mapa.length * T + CIELO, (g) => { g.translate(0, CIELO); piezas.pintarTerreno(g, mapa, FILAS_CIELO, this.nivel!.objetos); for (const q of rampasDe(this.nivel!)) { g.save(); g.translate(q.x, q.y); piezas.pintarRampa(q)(g, q.w, q.h); g.restore(); } });
    this.suelo = this.add.image(0, -CIELO, 'suelo').setOrigin(0).setDepth(-1);
    this.cintas = [];
    this.postas = mapa.flatMap((fila, f) => [...fila].flatMap((c, k) => (c === '!' ? [{ x: k * T, y: f * T }] : []))).sort((a, b) => a.x - b.x);
    const poner = (clave: string, x: number, y: number, techo = false) => this.quietas.push(this.add.image(x, y, clave).setOrigin(0).setDepth(-0.5).setFlipY(techo));
    mapa.forEach((fila, f) => [...fila].forEach((c, k) => {
      const x = k * T, y = f * T, techo = '^S_'.includes(c) && cuelga(this.nivel!, f, k);
      if (c === '<' || c === '>') this.cintas.push({ x, y, izq: c === '<' });
      else if (c === '=') poner(this.lienzo('losa', T, 8, piezas.pintarLosa), x, y);
      else if (c === '-') poner(this.lienzo('pasable', T, 8, piezas.pintarPasable), x, y);
      else if (c === '_') { poner(this.lienzo('prohibido', T, 6, piezas.pintarProhibido), x, techo ? y : y + 10, techo); poner('calavera', x + 3, techo ? y + 8 : y); }
      else if (c === '^') poner('espina', x, techo ? y : y + 8, techo);
      else if (c === 'S') poner(this.lienzo('hongo', T, 10, piezas.pintarHongo), x, techo ? y : y + 6, techo);
    }));
    this.vista = null;
  }

  private color(id: number): number { return (this.gente.get(id)?.color ?? id - 1) % COLORES.length; }

  /** Pinta una textura la primera vez que se pide. */
  private lienzo(clave: string, w: number, h: number, pintor: Pintor): string {
    if (this.textures.exists(clave)) return clave;
    const t = this.textures.createCanvas(clave, w, h)!;
    pintor(t.getContext(), w, h);
    t.refresh();
    return clave;
  }
  /** Pieza de tamaño variable: una textura por tamaño y estado. */
  private pieza(clave: string, w: number, h: number, pintor: () => Pintor, x: number, y: number, espejo = false): Phaser.GameObjects.Image {
    const k = `${clave}-${w}x${h}`;
    if (!this.textures.exists(k)) this.lienzo(k, w, h, pintor());
    return this.figura(k, x, y, espejo);
  }

  private figura(clave: string, x: number, y: number, espejo = false): Phaser.GameObjects.Image {
    const f = this.figuras[this.usados] ??= this.add.image(0, 0, clave);
    this.usados++;
    return f.setTexture(clave).setOrigin(0).setScale(1).setAngle(0).setAlpha(1).setDepth(1).setPosition(x, y).setFlip(espejo, false).setVisible(true);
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
    if (!t) this.nombres.set(j.id, t = this.add.image(0, 0, 'farol').setOrigin(0.5, 1).setDepth(5));
    const tapado = f.js.some((q) => q !== j && !q.dentro && !q.muerto && !q.en && q.s === j.s && Math.abs(j.s > 0 ? q.y + q.h - j.y : j.y + j.h - q.y) < 3 && q.x < j.x + j.w && j.x < q.x + q.w);
    const lampara = f.farol.de === j.id && !f.abierto && !f.farol.oculto, guarda = f.js.some((q) => q.en === j.id);
    t.setVisible(!j.dentro && !j.muerto && !j.en && !tapado && !!quien && (!j.auto || j.id === this.yo));
    if (!t.visible) return;
    // En fila, los nombres se alternan en dos alturas para no taparse.
    const fila = f.js.filter((q) => !q.dentro && !q.muerto && !q.en && Math.abs(q.y - j.y) < 9).sort((p, q) => p.x - q.x || p.id - q.id);
    // Su puesto entre los que están pegados, contando desde la punta: así alterna aunque la fila sea larga.
    let puesto = 0;
    for (let i = fila.indexOf(j); i > 0 && fila[i].x - fila[i - 1].x < 24; i--) puesto++;
    const apretado = puesto % 2 > 0;
    // En el vehículo, arriba de todos: solo se ve el propio.
    if (j.auto) y = Math.min(y, ...f.js.filter((q) => q.auto).map((q) => q.y + y - j.y));
    const aire = 3 + (apretado && !j.auto ? 5 : 0) + (lampara ? 11 : guarda ? 9 : 0);
    const clave = `nombre-${quien!.color}-${quien!.nombre}`, fino = 4;
    if (!this.textures.exists(clave)) this.textures.addCanvas(clave, lienzoTexto(quien!.nombre, colorNombre(quien!.color), '#1b1730', fino))!.setFilter(Phaser.Textures.FilterMode.LINEAR);
    // Si la cámara se aleja, crece un poco para que se siga leyendo.
    const lejos = Math.min(1.6, (this.vista?.w ?? VISTA.w) / VISTA.w);
    t.setTexture(clave).setScale(LETRA / fino * lejos).setAlpha(j.activo ? 1 : 0.5);
    // El de quien va por el techo queda debajo, del lado de la cabeza.
    const alto = j.s > 0 ? y - aire : y + j.h + aire + t.displayHeight;
    t.setPosition(x + j.w / 2, alto);
    const puntos = f.marcador.find((m) => m.id === j.id);
    if (puntos && this.nivel!.reglas?.duelo !== 'reloj' && this.nivel!.reglas?.duelo !== 'ultimo') this.numero(x + j.w / 2, alto - 12, puntos.p, 'ocre', 1);
  }

  /** Reloj propio sobre la cabeza; al lado, si tiene a alguien parado encima o va guardado. */
  private contar(j: Foto['js'][number], x: number, y: number): void {
    if (j.queda < 0 || j.dentro || j.muerto) return;
    const color = j.queda <= 5 ? 'rojo' : 'blanco', t = this.nombres.get(j.id);
    if (t?.visible) this.numero(t.x, j.s > 0 ? t.y - t.displayHeight - 4 : t.y + 6, j.queda, color, 1);
    else this.numero(j.en ? x + j.w + 8 : j.dir > 0 ? x - 8 : x + j.w + 8, j.en ? y - 6 : y + j.h / 2, j.queda, color, 1);
  }

  /** Muerte: salta dando vueltas con el ojo en cruz y cae fuera de la pantalla, entre gotas de su color. */
  private caer(c: { t: number; x: number; y: number; dir: number }, color: number): void {
    const t = (performance.now() - c.t) / 1000;
    if (t * 1000 > CAIDA) return;
    const quieto = Math.max(0, t - 0.12);
    this.figura(`tuki${color}-golpe`, c.x - c.dir * quieto * 30, c.y + 5 - 170 * quieto + 330 * quieto * quieto, c.dir < 0)
      .setOrigin(0.5).setAngle(-c.dir * quieto * 420).setScale(t < 0.12 ? 1.25 : 1).setDepth(5);
    const g = this.movil.fillStyle(COLORES[color]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, d = 46 * Math.min(t, 0.5), lado = Math.max(0, 3 - t * 5);
      if (lado) g.fillRect(c.x + Math.cos(a) * d - 1, c.y + 7 + Math.sin(a) * d + 60 * t * t, lado, lado);
    }
  }

  /** Lo que lleva puesto por su habilidad. */
  private vestir(f: Foto, j: Foto['js'][number], x: number, y: number): void {
    const da = f.poderes.find((p) => p.de === j.id)?.da;
    if (!da || j.dentro || j.muerto || j.en) return;
    // Con otro tamaño, todo crece o se achica con el cuerpo.
    const k = j.w / ANCHO, atras = j.dir < 0;
    const poner = (clave: string, dx: number, dy: number, ancho: number, espejo: boolean) => { const q = this.figura(clave, x + (espejo ? ANCHO - dx - ancho : dx) * k, y + dy * k, espejo).setScale(k).setDepth(2.5); if (j.s < 0) q.setFlipY(true).setY(y + j.h - dy * k - q.displayHeight); };
    if (da === 'salto') poner('lleva-salto', 0, 10, 13, atras);
    else if (da === 'fuerza') for (const dx of [-3, 10]) poner('lleva-fuerza', dx, j.andando && Math.floor(performance.now() / 110) % 2 ? 6 : 7, 5, atras);
    else if (da === 'techo') poner('lleva-techo', 0, 12, 12, false);
    else if (da === 'romper') poner('lleva-romper', 0, -2, 12, atras);
    else for (const lado of [false, true]) { if (j.planea) poner('lleva-planear-abre', -10, 3 + (Math.floor(performance.now() / 150) % 2), 11, lado); else poner('lleva-planear', -4, 5, 5, lado); }
  }

  /** El carro: ruedas, cuántos faltan subir y qué parte se está apretando. */
  private carro(a: Foto, f: Foto, mezcla: (p: number, q: number) => number): void {
    const v = f.vehiculo;
    if (!v || v.muerto) return;
    const p = a.vehiculo ?? v, x = mezcla(p.x, v.x), y = mezcla(p.y, v.y);
    // En una rampa gira sobre el medio de lo que apoya.
    const giro = Math.atan(mezcla(p.inclina, v.inclina)), mx = v.w / 2;
    this.pieza('carro', v.w, v.h, () => piezas.pintarCarro, x + mx, y + v.h).setOrigin(0.5, 1).setRotation(giro).setDepth(2.7);
    const girado = (a1: number, b1: number) => ({ x: x + mx + (a1 - mx) * Math.cos(giro) - (b1 - v.h) * Math.sin(giro), y: y + v.h + (a1 - mx) * Math.sin(giro) + (b1 - v.h) * Math.cos(giro) });
    for (const [dx, dy] of piezas.RUEDAS) this.figura('rueda', girado(dx + 5, dy + 5).x, girado(dx + 5, dy + 5).y).setOrigin(0.5).setAngle(Math.round(x * 11.5 / 15) * 15).setDepth(2.8);
    const arriba = y - (f.js.length > 4 ? 20 : 12);
    if (v.faltan) { this.numero(x + v.w / 2, arriba - 10, v.faltan); return; }
    if (f.fase !== 'jugando') return;
    ['izquierda', 'saltar', 'derecha'].forEach((signo, i) => {
      const e = v.partes[[1, 2, 0][i]];
      this.pieza(`parte-${signo}-${e}`, 11, 11, () => piezas.pintarParte(signo, e), x + v.w / 2 - 19.5 + i * 14, arriba - 22).setDepth(5);
    });
  }

  /** Vientos, rayos, tamaños, fantasmas, pelotas y demás piezas. */
  private nuevos(g: Phaser.GameObjects.Graphics, a: Foto, f: Foto, mezcla: (p: number, q: number) => number): void {
    const ahora = performance.now();
    this.detras.clear();
    for (const q of f.gravedades) {
      const y = q.y || -CIELO, h = q.y + q.h - y, tono = piezas.TONO_GRAVEDAD(q.fuerza);
      this.pieza(`gravedad-${q.fuerza < 0}-${q.fuerza < 1}-${q.activo}`, q.w, h, () => piezas.pintarGravedad(q.fuerza, q.activo), q.x, y).setDepth(-1.5);
      if (!q.activo) continue;
      this.detras.fillStyle(tono, 0.6);
      // Livianas suben despacio; pesadas bajan rápido.
      piezas.flechasGravedad(q.w, h, q.fuerza, ahora / (q.fuerza < 0 ? 40 : q.fuerza < 1 ? 90 : 25), (a1, b1) => this.detras.fillRect(q.x + a1, y + b1, 1, 1.5));
    }
    for (const q of f.impulsores) {
      this.pieza('impulsor', q.w, 10, () => piezas.pintarImpulsor, q.x, q.techo ? q.y : q.y - 5, q.dir < 0).setFlipY(q.techo);
      // Dos puntas que marcan para dónde lanza.
      const paso = Math.floor(ahora / 160) % 3;
      for (let i = 0; i < 2; i++) {
        g.fillStyle(0xd9528a, paso === i ? 1 : 0.35);
        const m = q.x + q.w / 2 + q.dir * (i * 5 - 2);
        for (let k = -2; k <= 2; k++) g.fillRect(m - q.dir * Math.abs(k), q.techo ? q.y + 17 + i * 3 + k : q.y - 12 - i * 3 + k, 1.5, 1);
      }
    }
    for (const q of f.giros) this.pieza(`giro-${q.arriba}`, q.w, q.h, () => piezas.pintarGiro(q.arriba), q.x, q.y);
    for (const v of f.vientos) {
      const sube = v.dir === 'arriba', largo = sube ? v.h : v.w, s = v.dir === 'izq' ? -1 : 1;
      // Ventilador al pie de la corriente.
      const giro = v.activo ? Math.floor(ahora / 50) % 3 : 0, lado = sube ? v.w : v.h;
      const q = this.pieza(`ventilador-${v.activo}-${giro}`, lado, 8, () => piezas.pintarVentilador(v.activo, giro), v.x, v.y + v.h - 8);
      if (!sube) q.setOrigin(0.5).setAngle(s > 0 ? 90 : -90).setPosition(s > 0 ? v.x + 4 : v.x + v.w - 4, v.y + v.h / 2);
      if (!v.activo) continue;
      const n = Math.ceil((v.w * v.h) / 500);
      for (let i = 0; i < n; i++) {
        const p = (i * 53 + ahora / 9) % largo, q = 3 + (i * 29) % ((sube ? v.w : v.h) - 6);
        g.fillStyle(0xffffff, 0.75 * Math.min(1, (largo - p) / 20));
        if (sube) g.fillRect(v.x + q, v.y + v.h - p - 8, 1, 8); else g.fillRect(s > 0 ? v.x + p : v.x + v.w - p - 8, v.y + q, 8, 1);
      }
    }
    for (const q of f.rayos) {
      const ac = acostado(q), r = q.y || ac ? q : { ...q, y: -CIELO, h: q.h + CIELO };
      const on = r.e > 0, largo = ac ? r.w : r.h, medio = ac ? r.y + r.h / 2 : r.x + r.w / 2;
      for (const punta of [0, 1]) {
        const e = this.pieza(`emisor-${on}`, T, 7, () => piezas.pintarEmisor(on), 0, 0).setOrigin(0.5), d = punta ? largo - 3.5 : 3.5;
        if (ac) e.setAngle(punta ? 90 : -90).setPosition(r.x + d, medio); else e.setAngle(punta ? 180 : 0).setPosition(medio, r.y + d);
      }
      // Un tramo del rayo, a `i` de la punta y corrido `d` del medio.
      const tramo = (i: number, d: number, l: number, ancho: number) => (ac ? g.fillRect(r.x + i, medio + d - ancho / 2, l, ancho) : g.fillRect(medio + d - ancho / 2, r.y + i, ancho, l));
      if (r.e === 1 && Math.floor(ahora / 60) % 2) { g.fillStyle(0xff4d6d, 0.7); for (let i = 6; i < largo - 6; i += 6) tramo(i, 0, 3, 1); }
      if (r.e === 2) { g.fillStyle(0xff4d6d); piezas.zigzag(largo - 10, Math.floor(ahora / 60) * 2, (i, d) => tramo(i + 5, d, 2, 3)); }
    }
    for (const t of f.tamanos) { // marco con flechas: hacia arriba agranda, hacia abajo achica
      const color = t.a === 'grande' ? 0xff8a5c : t.a === 'chico' ? 0x7cc6ff : 0x8ccb3f;
      this.pieza(`marco-${t.a}`, t.w, t.h, () => piezas.pintarMarco(t.a), t.x, t.y);
      g.fillStyle(color);
      const m = t.x + t.w / 2, salto = Math.floor(ahora / 200) % 3, y = t.y + t.h / 2;
      if (t.a === 'normal') g.fillRect(m - 6, y - 4, 12, 3).fillRect(m - 6, y + 2, 12, 3);
      else for (let i = 0; i < 5; i++) g.fillRect(m - i - 1, t.a === 'grande' ? y - 4 + i * 2 - salto : y + 4 - i * 2 + salto, i * 2 + 2, 2);
    }
    for (const d of f.dianas) {
      this.figura('diana', d.x, d.y).setScale(d.w / 10, d.h / 10).setAlpha(d.activo ? 0.35 : 1);
      if (d.faltan > 1) this.numero(d.x + d.w / 2, d.y - 12, d.faltan);
    }
    for (const l of f.ladrillos) this.pieza(`ladrillo-${l.golpes}`, T, T, () => piezas.pintarLadrillo(l.golpes), l.x, l.y);
    for (const q of f.grietas) this.pieza('grieta', T, T, () => piezas.pintarGrieta, q.x, q.y);
    f.poderes.forEach((q, i) => { if (!q.de) this.figura(`poder-${q.da}`, q.x, q.y - 1 + Math.round(Math.sin(ahora / 260 + i))); });
    this.carro(a, f, mezcla);
    f.fantasmas.forEach((q, i) => {
      const x = mezcla(a.fantasmas[i].x, q.x), y = mezcla(a.fantasmas[i].y, q.y), j = [...f.js].sort((p, r) => Math.abs(p.x - x) - Math.abs(r.x - x))[0];
      this.figura(q.quieto ? 'fantasma-quieto' : 'fantasma', x, y + (q.quieto ? 0 : Math.round(Math.sin(ahora / 250) * 2)), !!j && j.x < x).setDepth(4).setAlpha(q.quieto ? 0.8 : 1);
    });
    f.pelotas.forEach((q, i) => {
      const p = a.pelotas[i] ?? q, x = mezcla(p.x, q.x), y = mezcla(p.y, q.y);
      // En el duelo de territorio lleva el color de quien la tocó.
      this.figura(q.de && this.nivel!.reglas?.duelo === 'territorio' ? `pelota${this.color(q.de)}` : 'pelota', x + 5, y + 5).setOrigin(0.5).setAngle(Math.round(x / 6) * 30);
    });
    for (const r of f.relojes) this.figura('reloj', r.x, r.y + Math.round(Math.sin(ahora / 260)));
    for (const e of f.escudos) {
      const j = f.js.find((q) => q.id === e.de);
      if (!j) { this.figura('escudo', e.x + 1, e.y - 2 + Math.round(Math.sin(ahora / 260))); continue; }
      if (j.dentro || j.muerto || j.en) continue;
      const p = a.js.find((q) => q.id === j.id) ?? j;
      this.figura('escudo', mezcla(p.x, j.x) + (j.dir > 0 ? j.w - 1 : -4), mezcla(p.y, j.y) - (j.s > 0 ? 2 : 0), j.dir < 0).setFlipY(j.s < 0).setDepth(3);
    }
    for (const r of f.rocas) {
      const p = a.rocas.find((q) => q.id === r.id) ?? r, x = mezcla(p.x, r.x);
      if (r.w === 22) {
        const y = r.y || -CIELO, h = r.y + r.h - y;
        // El corte, con musgo, mira al hueco.
        this.pieza('tronco', r.w, h, () => piezas.pintarTronco, x, y).setFlipY(!r.y);
      } else this.figura('rodillo', x + r.w / 2, r.y + r.h / 2).setOrigin(0.5).setScale(r.w / 10, r.h / 10).setAngle(Math.round(x / 5) * 25);
    }
  }

  /** Tablero de encastrar: lo puesto, las piezas en el aire y dónde va a caer la propia. */
  private encastrar(f: Foto): void {
    const e = f.encastre!, X = (c: number) => e.x + c * LADO, Y = (c: number) => e.y + c * LADO;
    const celda = (de: number, c: number, y: number) => { const color = this.color(de); return this.pieza(`celda-${color}`, LADO, LADO, () => piezas.pintarCelda(color), X(c), Y(y)); };
    this.pieza('tablero', e.w * LADO + 8, e.h * LADO + 4, () => piezas.pintarTablero, e.x - 4, e.y);
    const brilla = Math.floor(performance.now() / 60) % 2;
    for (let y = 0; y < e.h; y++) {
      const fila = e.fijas.slice(y * e.w, (y + 1) * e.w), llena = !fila.includes('0');
      [...fila].forEach((c, x) => { if (c !== '0') celda(Number(c), x, y).setAlpha(llena && brilla ? 0.35 : 1); });
    }
    const mia = e.piezas.find((p) => p.id === (f.mandos.length ? p.id : this.yo)), d = mia ? piezas.bajada(e, mia) : 0;
    if (mia && d) for (const [a, b] of celdas(mia.forma, mia.giro)) if (mia.y + b + d >= 0) this.pieza('sombra', LADO, LADO, () => piezas.pintarSombra, X(mia.x + a), Y(mia.y + b + d));
    for (const p of e.piezas) {
      for (const [a, b] of celdas(p.forma, p.giro)) if (p.y + b >= 0) celda(p.id, p.x + a, p.y + b);
      const [a, b] = piezas.centro(p.forma, p.giro);
      if (p.y + b >= 0) this.pieza('ojo', 6, 6, () => piezas.pintarOjo, X(p.x + a) + 3, Y(p.y + b) + 3);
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
    const columnas = this.nivel.mapa[0].length;
    for (const q of f.pintadas) {
      const color = this.color(q.de);
      this.pieza(`manchada-${color}`, T, T, () => piezas.pintarManchada(color), (q.c % columnas) * T, Math.floor(q.c / columnas) * T);
    }
    if (f.encastre) this.encastrar(f);
    const paso = Math.floor(performance.now() / 22) % 8;
    for (const c of this.cintas) this.pieza(`cinta-${paso}`, T, 7, () => piezas.pintarCinta(paso), c.x, c.y, c.izq);
    for (const p of f.puentes) {
      if (p.queda) { // en el medio del puente, o en la parte que se ve
        const c = this.cameras.main.worldView, medio = Math.max(c.x + 16, Math.min(c.right - 16, p.x + p.w / 2));
        this.numero(Math.max(p.x + 8, Math.min(p.x + p.w - 8, medio)), p.y - 48, p.queda, 'ocre', 3);
      }
      this.pieza(`puente-${p.firme}`, p.w, p.h, () => piezas.pintarPuente(p.firme), p.x, p.y).setAlpha(p.firme ? 1 : 0.55);
    }
    f.plataformas.forEach((p, i) => {
      const x = mezcla(a.plataformas[i].x, p.x), y = mezcla(a.plataformas[i].y, p.y);
      this.pieza('plataforma', p.w, p.h, () => piezas.pintarPlataforma, x, y);
    });
    for (const c of f.canones) {
      this.pieza(`canon-${c.apagado}`, T, T, () => piezas.pintarCanon(c.apagado), c.x, c.y, c.dir < 0);
    }
    for (const t of f.tiros) {
      const x = mezcla(a.tiros.find((q) => q.id === t.id)?.x ?? t.x, t.x);
      this.pieza('tiro', 8, 6, () => piezas.pintarTiro, x, t.y);
    }
    for (const b of f.bichos) {
      const x = mezcla(a.bichos.find((q) => q.id === b.id)?.x ?? b.x, b.x);
      if (!b.clase) {
        const pata = Math.floor(performance.now() / 140) % 2;
        this.pieza(`bicho-${pata}`, 12, 10, () => piezas.pintarBicho(pata), x, b.y, b.dir < 0);
        continue;
      }
      // El gomoso se aplasta un poco al avanzar; el erizo camina a pasitos.
      const late = Math.floor(performance.now() / 180) % 2;
      if (b.clase === 1) this.figura('gomoso', x, b.y + late, b.dir > 0).setScale(1, late ? 0.9 : 1);
      else this.figura('erizo', x, b.y - late, b.dir < 0);
    }
    this.nuevos(g, a, f, mezcla);
    f.semillas.forEach((s, i) => this.figura(s.de ? `semilla${this.color(s.de)}` : 'semilla', s.x, s.y + Math.round(Math.sin(performance.now() / 260 + i))));
    for (const q of f.compuertas) {
      const d = q.y ? q : { ...q, y: -CIELO, h: q.h + CIELO };
      this.pieza('compuerta', d.w, d.h, () => piezas.pintarCompuerta, d.x, d.y).setAlpha(d.abierta ? 0.18 : 1);
      if (d.queda) this.numero(d.x + d.w / 2, d.y + d.h - 28, d.queda, 'ocre');
    }
    for (const b of f.botones) {
      // Con dos topes a los costados, queda apretado para siempre.
      this.pieza(`boton-${b.activo}-${b.fijo}`, b.w + 2, 8, () => piezas.pintarBoton(b.activo, b.fijo), b.x - 1, b.techo ? b.y : b.y - 4).setFlipY(b.techo);
      if (b.caja) {
        if (!b.activo) { // solo sirve la caja: se dibuja su silueta
          const x = b.x + b.w / 2 - 6, y = b.techo ? b.y + 22 : b.y - 30;
          this.pieza('cajon', 12, 12, () => piezas.pintarCajon(), x, y);
          g.fillStyle(0x8d6249);
          // La flecha apunta al botón, esté en el piso o en el techo.
          const hacia = (d: number, alto: number) => (b.techo ? y + 12 - d - alto : y + d);
          g.fillRect(x + 5, hacia(14, 3), 2, 3);
          for (let i = 0; i < 4; i++) g.fillRect(x + 2 + i, hacia(17 + i, 1), 8 - i * 2, 1);
        }
      } else if (!b.activo && b.pide > 1) this.numero(b.x + b.w / 2, b.techo ? b.y + 36 : b.y - 32, b.pide - b.hay);
    }
    f.bloques.forEach((b, i) => {
      const x = mezcla(a.bloques[i].x, b.x), y = mezcla(a.bloques[i].y, b.y), giro = Math.atan(mezcla(a.bloques[i].inclina, b.inclina));
      // La caja de color lleva el del único que la puede empujar.
      const color = b.de ? this.color(b.de) : -1;
      this.pieza(b.de ? `cajon-${color}` : 'cajon', b.w, b.h, () => piezas.pintarCajon(color), x + b.w / 2, y + b.h).setOrigin(0.5, 1).setRotation(giro);
      // El centro de la caja, girada sobre el medio de lo que apoya.
      const mx = x + b.w / 2 + Math.sin(giro) * b.h / 2, my = y + b.h - Math.cos(giro) * b.h / 2;
      if (b.de) this.figura(`tuki${this.color(b.de)}-quieto`, mx - 6, my - 8);
      else if (b.hay < b.pide) this.numero(mx, my, b.pide - b.hay);
    });
    f.ascensores.forEach((b, i) => {
      const y = mezcla(a.ascensores[i].y, b.y);
      this.pieza(`ascensor-${b.traba}-${b.trabado}`, b.w, b.h, () => piezas.pintarAscensor(b.traba, b.trabado), b.x, y);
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
      this.pieza(`piso-${p.e === 1}`, T, 6, () => piezas.pintarPiso(p.e === 1), p.x + tiembla, p.y);
    }

    const foco = f.js.find((j) => j.id === this.yo) ?? f.js[0];
    this.postas.forEach((p, i) => { // banderín: encendido en el que te toca reaparecer
      const mia = foco?.posta === i, onda = Math.floor(performance.now() / 220) % 2;
      this.pieza(`bandera-${mia}-${onda}`, T, 22, () => piezas.pintarBandera(mia, onda), p.x, p.y - 6);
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
      let s = this.tukis.get(j.id);
      if (!s) this.tukis.set(j.id, s = this.add.image(0, 0, 'farol').setOrigin(0).setDepth(2));
      const p = a.js.find((q) => q.id === j.id) ?? j;
      const dormido = !j.activo && j.piso, color = this.color(j.id);
      const pose = dormido ? 'dormido' : !j.piso || j.resbala ? 'aire' : j.andando && Math.floor(performance.now() / 110) % 2 ? 'paso' : 'quieto';
      s.setTexture(`tuki${color}-${pose}`).setFlip(j.dir < 0, j.s < 0).setVisible(!j.dentro && !j.muerto);
      // Quien va guardado por otro se ve chiquito arriba de su cabeza.
      const k = j.en ? 0.6 : j.w / ANCHO, x = mezcla(p.x, j.x), y = mezcla(p.y, j.y);
      s.setScale(k, j.en ? k : j.h / ALTO).setPosition(j.en ? x + 2 : x, j.en ? y - 12 : j.s > 0 ? y - 3 * j.h / ALTO : y).setAlpha(j.activo ? 1 : 0.75);
      if (j.muerto && !this.caidas.has(j.id)) this.caidas.set(j.id, { t: performance.now(), x: p.x + j.w / 2, y: Math.max(8, Math.min(p.y, this.nivel!.mapa.length * T - 4)), dir: j.dir });
      else if (!j.muerto) this.caidas.delete(j.id);
      this.vestir(f, j, x, y);
      this.nombrar(f, j, x, y);
      this.contar(j, x, y);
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
    const visibles = f.js.filter((j) => (propia ? j.id === foco : !j.dentro && !j.muerto)).map((j) => this.tukis.get(j.id)!);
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
    // Con el tiempo real: `delta` se recorta sin foco o con pocos cuadros, y la cámara perdía de vista al vehículo.
    const k = !v || avance >= 0 || propia ? 1 : 1 - Math.exp(-this.game.loop.rawDelta / 160);
    const n = this.vista = v ? { x: v.x + (meta.x - v.x) * k, y: v.y + (meta.y - v.y) * k, w: v.w + (meta.w - v.w) * k } : meta;
    // Sin mostrar lo que hay fuera del nivel; si el nivel es más chico, centrado y apoyado abajo.
    const alto = n.w * VISTA.h / VISTA.w;
    const x = n.w >= w ? w / 2 : Math.max(n.w / 2, Math.min(w - n.w / 2, n.x));
    const y = alto >= h ? h - alto / 2 : Math.max(alto / 2, Math.min(h - alto / 2, n.y));
    this.cameras.main.setZoom(this.cameras.main.width / n.w).centerOn(x, y);
    // El fondo acompaña más despacio que el nivel.
    const izq = x - n.w / 2 - 2;
    this.lomas.forEach((l, i) => { l.setPosition(izq, h - piezas.FONDO.h).setSize(Math.ceil(n.w) + 4, piezas.FONDO.h); l.tilePositionX = izq * (0.25 + i * 0.25); });
    const vuelta = n.w + 160;
    this.nubes.forEach((q, i) => {
      const corre = i * 137 + (i % 3) * 31 + f.tick * 16.7 / (260 + (i % 3) * 90) - izq * 0.1;
      q.setPosition(izq - 60 + ((corre % vuelta) + vuelta) % vuelta, y - alto / 2 + 6 + (i * 53) % (alto * 0.4));
    });
  }

  private cuerda(g: Phaser.GameObjects.Graphics, p: { x: number; y: number }, q: { x: number; y: number }): void {
    const largo = this.nivel!.reglas!.cuerda! * T;
    const caida = Math.max(0, largo - Math.hypot(q.x - p.x, q.y - p.y)) * 0.12;
    const punto = (t: number) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t + Math.sin(Math.PI * t) * caida });
    g.lineStyle(2, 0x8d6249);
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
    const yo = foco && this.tukis.get(foco.id);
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

  /** Árbol hueco: se ilumina cuando llega el farol. */
  private portal(g: Phaser.GameObjects.Graphics, abierto: boolean): void {
    const { x, y } = this.lugarPortal(), { ARBOL } = piezas;
    if (x < 0) return;
    this.pieza(`arbol-${abierto}`, ARBOL.w, ARBOL.h, () => piezas.pintarArbol(abierto), x + ARBOL.x, y + ARBOL.y);
    if (!abierto) return;
    // Chispas que suben por el hueco.
    for (let i = 0; i < 6; i++) {
      const t = (performance.now() / 1400 + i / 6) % 1;
      g.fillStyle(i % 2 ? 0xffffff : 0xffd76a, 1 - t).fillRect(x + 2 + (i * 5) % 13, y + 30 - t * 34, 1.5, 1.5);
    }
  }
}
