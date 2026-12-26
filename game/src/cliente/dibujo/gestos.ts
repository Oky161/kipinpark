// Lo que se dicen sin hablar: el globo sobre cada uno, el gesto de su cuerpo y la onda de los puntos señalados. Solo dibujo.
import Phaser from 'phaser';
import { ANCHO } from '../../sim/mundo';
import { DESDE_TEXTOS, EMOTES, Emote, Gesto, TEXTOS } from '../../red/gestos';
import { Cuadro, JugadorFoto, menosMovimiento } from './cuadro';
import { lienzoTexto } from './fuente';
import { parados } from './marcas';
import type { Personajes } from './personajes';
import { pintarEmote } from './piezas/emotes';
import { hex, subir, TONOS } from './sprites';

type Imagen = Phaser.GameObjects.Image;
/** Hacia dónde sale el pico del globo. */
type Pico = 'abajo' | 'arriba' | 'izquierda';
interface Dicho { g: number; t: number; cuerpo: boolean; im: Imagen }
interface Onda { x: number; y: number; de: number; t: number }

/** Cuánto queda un globo, en ms, y cuánto tarda en abrirse y en cerrarse. */
const QUEDA = { emote: 2200, texto: 2800 }, ABRE = 140, CIERRA = 120;
/** Cuánto dura el gesto del cuerpo y con cuánto entra y sale. */
const CUERPO = 1700, SUAVE = 180;
const ONDA = 600;
/** El globo se dibuja en medios píxeles del juego, con cuatro puntos de textura cada uno. */
const MEDIO = 0.5, FINO = 4, LADO = 24, PICO = 4;
/** Los que además mueven el cuerpo. */
const CON_CUERPO = new Set<Emote | undefined>(['risa', 'enojo', 'llanto', 'bostezo', 'calavera']);
/** Encima de la oscuridad: hablar no ilumina, pero se lee. */
const HONDO = 6.5;

function lienzoGlobo(g: number, color: string, pico: Pico): HTMLCanvasElement {
  const letra = g >= DESDE_TEXTOS ? lienzoTexto(TEXTOS[g - DESDE_TEXTOS], '#21484c', '#ffffff', FINO) : null;
  const w = (letra ? letra.width / FINO : LADO) + 8, h = (letra ? letra.height / FINO : LADO) + 8;
  const x0 = pico === 'izquierda' ? PICO : 0, y0 = pico === 'arriba' ? PICO : 0;
  const c = document.createElement('canvas'), l = c.getContext('2d')!;
  c.width = (w + x0) * FINO; c.height = (h + (pico === 'izquierda' ? 0 : PICO)) * FINO;
  const caja = (x: number, y: number, a: number, b: number, q: string) => { l.fillStyle = q; l.fillRect(x * FINO, y * FINO, a * FINO, b * FINO); };
  // El color de quien habla asoma por debajo, y sigue en el pico.
  caja(x0 + 2, y0, w - 4, h, color); caja(x0, y0 + 2, w, h - 4, color); caja(x0 + 1, y0 + 1, w - 2, h - 2, color);
  caja(x0 + 2, y0, w - 4, h - 2, '#ffffff'); caja(x0, y0 + 2, w, h - 6, '#ffffff'); caja(x0 + 1, y0 + 1, w - 2, h - 4, '#ffffff');
  for (let i = 0; i < PICO; i++) {
    const largo = 2 * (PICO - i) - 1, medio = Math.floor(w / 2);
    if (pico === 'abajo') caja(medio - (largo >> 1), h + i, largo, 1, color);
    else if (pico === 'arriba') caja(medio - (largo >> 1), PICO - 1 - i, largo, 1, '#ffffff');
    else caja(PICO - 1 - i, Math.floor(h / 2) - (largo >> 1), 1, largo, '#ffffff');
  }
  if (letra) l.drawImage(letra, (x0 + 4) * FINO, (y0 + 3) * FINO);
  else { const k = FINO; pintarEmote(l, EMOTES[g], (x0 + 4) * k, (y0 + 3) * k, LADO, k); }
  return c;
}

export class Gestos {
  private dichos = new Map<number, Dicho>();
  private ondas: Onda[] = [];
  private g: Phaser.GameObjects.Graphics;
  /** Los nuevos tapan a los viejos. */
  private van = 0;

  constructor(private escena: Phaser.Scene) { this.g = escena.add.graphics().setDepth(HONDO - 0.1); }

  limpiar(): void {
    this.dichos.forEach((d) => d.im.destroy()); this.dichos.clear();
    this.ondas = []; this.g.clear();
  }

  poner(de: number, q: Gesto, t: number): void {
    if ('x' in q) { this.ondas.push({ ...q, de, t }); return; }
    this.dichos.get(de)?.im.destroy();
    this.dichos.set(de, { g: q.g, t, cuerpo: CON_CUERPO.has(EMOTES[q.g]), im: this.escena.add.image(0, 0, 'farol').setDepth(HONDO + ++this.van * 1e-5).setVisible(false) });
  }

  /** De quién sale lo que dijo `de`: si manejan todos al mismo, de ese. Quien mira no tiene de dónde. */
  private quien({ f }: Cuadro, de: number): JugadorFoto | undefined {
    return f.js.find((j) => j.id === de) ?? (f.mandos.some((m) => m.id === de) ? f.js[0] : undefined);
  }

  /** El gesto del cuerpo, sobre la imagen ya puesta: se corta apenas se mueve, así nunca confunde dónde está. */
  mover(c: Cuadro, j: JugadorFoto, s: Imagen): void {
    const d = [...this.dichos].find(([de, q]) => q.cuerpo && this.quien(c, de) === j)?.[1];
    if (!d) return;
    const t = c.ahora - d.t;
    if (t >= CUERPO || j.andando || !j.piso || j.s < 0 || j.muerto || j.dentro || j.en || j.auto || parados(c, j, j.s).length) { d.cuerpo = false; return; }
    const e = EMOTES[d.g], k = Math.max(0, Math.min(1, t / SUAVE, (CUERPO - t) / SUAVE)), quieto = menosMovimiento();
    const w = s.displayWidth, h = s.displayHeight, x = s.x, y = s.y, medio = x + w / 2, pies = y + h, u = j.w / ANCHO;
    const estirar = (ancho: number, alto: number) => s.setScale(s.scaleX * ancho, s.scaleY * alto).setPosition(medio - w * ancho / 2, pies - h * alto);
    // Los robots no tienen estas caras: se quedan con la que traen.
    const cara = `${c.cuerpo(j.id)}-${e === 'calavera' ? 'golpe' : e}`;
    if (this.escena.textures.exists(cara)) s.setTexture(cara);
    const punto = (px: number, py: number, r: number, color: number, a = 1) => this.g.fillStyle(color, a).fillRect(px - r * u, py - r * u, 2 * r * u, 2 * r * u);
    /** Gotas que caen a los costados de la cara. */
    const gotas = (cada: number, abre: number) => {
      for (const lado of [-1, 1]) for (const i of [0, 0.5]) {
        const q = quieto ? i + 0.2 : (t / cada + i + (lado > 0 ? 0.25 : 0)) % 1;
        punto(medio + lado * (w * 0.32 + abre * q), y + h * (0.45 + 0.5 * q * q), 0.9, 0x59b7f2, k * (1 - q * 0.6));
      }
    };
    if (e === 'risa') {
      const q = quieto ? 0 : Math.abs(Math.sin(t / 75));
      estirar(1 + 0.08 * k * (1 - q), 1 - 0.12 * k * (1 - q));
      gotas(420, 5 * u);
    } else if (e === 'enojo') {
      estirar(1 + 0.08 * k, 1 - 0.05 * k);
      if (!quieto) s.x += k * (Math.floor(t / 45) % 2 ? 0.6 : -0.6);
      for (const lado of [-1, 1]) for (const i of [0, 0.5]) {
        const q = quieto ? i + 0.2 : (t / 520 + i) % 1;
        punto(medio + lado * (w * 0.45 + 5 * q * u), y + h * 0.3 - 4 * q * u, 0.8 + q, 0xe8574f, k * (1 - q));
      }
    } else if (e === 'llanto') {
      estirar(1 + 0.06 * k, 1 - (0.12 + (quieto ? 0 : 0.03 * Math.sin(t / 110))) * k);
      gotas(560, 2 * u);
    } else if (e === 'bostezo') {
      const q = Math.sin(Math.PI * Math.min(1, t / CUERPO));
      estirar(1 - 0.08 * q, 1 + 0.16 * q);
    } else {
      // Cae de costado y al final se levanta.
      const baja = Math.min(1, t / 260, (CUERPO - t) / 260), giro = 90 * baja * baja * -j.dir;
      s.setOrigin(0.5).setPosition(medio, pies - h / 2 + (h - w) / 2 * baja * baja).setAngle(giro);
    }
  }

  /** Antes de dibujar a los tukis, que agregan sus lágrimas y su humo. */
  empezar(): void { this.g.clear(); }

  dibujar(c: Cuadro, gente: Personajes, lejos: number): void {
    const v = c.camara.worldView, tam = Math.min(1.6, lejos), quieto = menosMovimiento();
    const adentro = c.f.js.filter((j) => j.dentro);
    this.dichos.forEach((d, de) => {
      const t = c.ahora - d.t, dura = d.g >= DESDE_TEXTOS ? QUEDA.texto : QUEDA.emote, j = this.quien(c, de);
      if (t >= dura || !c.f.js.length) { d.im.destroy(); this.dichos.delete(de); return; }
      d.im.setVisible(!!j && !j.muerto && !j.en);
      if (!j || !d.im.visible) return;
      const { x, y } = gente.lugares.get(j.id) ?? j, tapado = !j.dentro && parados(c, j, j.s).length > 0;
      const pico: Pico = tapado ? 'izquierda' : j.s > 0 ? 'abajo' : 'arriba', color = c.elegido(de), clave = `globo-${d.g}-${color}-${pico}`;
      const { textures } = this.escena;
      if (!textures.exists(clave)) subir(textures.addCanvas(clave, lienzoGlobo(d.g, hex(TONOS[color]), pico))!).setFilter(Phaser.Textures.FilterMode.LINEAR);
      const abre = Math.min(1, t / ABRE), sale = Math.min(1, (dura - t) / CIERRA);
      // Se pasa un poco y vuelve.
      const k = MEDIO / FINO * tam * (quieto ? 1 : Math.max(0.01, (abre + 0.5 * abre * (1 - abre)) * sale));
      d.im.setTexture(clave).setScale(k).setAlpha(quieto ? Math.min(abre, sale) : 1);
      const w = d.im.width * MEDIO / FINO * tam, h = d.im.height * MEDIO / FINO * tam;
      if (tapado) {
        d.im.setOrigin(0, 0.5).setPosition(x + j.w + 2, y + j.h / 2);
      } else {
        // En la puerta están todos en el mismo lugar: los globos se abren en abanico.
        const corre = j.dentro ? (adentro.indexOf(j) - (adentro.length - 1) / 2) * 17 : 0, medio = x + j.w / 2 + corre;
        const alto = gente.tope(c, j, y);
        const px = Math.max(v.x + w / 2 + 2, Math.min(v.right - w / 2 - 2, medio));
        d.im.setOrigin(0.5, j.s > 0 ? 1 : 0).setPosition(px, j.s > 0 ? Math.max(v.y + h + 2, alto - 1) : Math.min(v.bottom - h - 2, alto + 1));
      }
    });
    this.ondas = this.ondas.filter((o) => c.ahora - o.t < ONDA);
    for (const o of this.ondas) {
      const t = (c.ahora - o.t) / ONDA, color = TONOS[c.elegido(o.de)];
      for (const [r, a] of [[4 + 12 * t, 1 - t], [1 + 9 * Math.max(0, t - 0.15), 1 - t]] as const) {
        const radio = (quieto ? 8 : r) * tam;
        this.g.lineStyle(2.4 * tam, 0xffffff, a * 0.8).strokeCircle(o.x, o.y, radio).lineStyle(1.4 * tam, color, a).strokeCircle(o.x, o.y, radio);
      }
      if (t < 0.5) this.g.fillStyle(color, 1 - t * 2).fillCircle(o.x, o.y, 1.8 * tam);
    }
  }
}
