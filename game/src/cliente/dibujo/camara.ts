// Decide qué muestra la cámara, según la regla `camara` del nivel.
import type Phaser from 'phaser';
import { ALTO, ANCHO, Nivel, T, vaJunto } from '../../sim/mundo';
import { Cuadro, VISTA } from './cuadro';
import { salida } from './jefe';

/** Cuánto mira cómo se abre la salida al vencer a un jefe, en milisegundos. */
const MIRA = 2200;

/** Cuánto cielo se deja libre arriba para el cartel de las teclas repartidas, que si no tapa el techo. */
const AIRE = 46;

/** Aire de punta a punta del grupo: apenas cuando va junto, que es lo que deja su freno, y más donde la cámara se aleja. */
const MARGEN = { junto: 24, grupo: 7 * T - ANCHO };
/** Cuánto tiene que sobrar para volver a acercarse: así no respira con cada paso. */
const SOBRA = 24;
/** El brillo del borde que frena: su color, su ancho en píxeles y en cuántas franjas se apaga. */
const BRILLO = { color: 0xffc94d, ancho: 20, franjas: 10 };

/** Casillas de tierra que se dejan ver debajo de lo más hondo que hay cerca. */
const TIERRA = 3;
/** Hasta dónde vale la pena mirar para abajo entre `x1` y `x2`, en píxeles: más allá es todo tierra. */
export function hondoDe({ mapa }: Nivel, x1: number, x2: number): number {
  const a = Math.max(0, Math.floor(x1 / T)), b = Math.min(mapa[0].length - 1, Math.floor(x2 / T));
  let f = mapa.length - 1;
  while (f > 0 && /^#*$/.test(mapa[f].slice(a, b + 1))) f--;
  return (f + 1 + TIERRA) * T;
}

/** Centro y ancho visible, en píxeles del juego. */
interface Vista { x: number; y: number; w: number }
/** Lo que quedó en pantalla, ya sin pasarse del nivel. */
export interface Encuadre extends Vista { alto: number; altoNivel: number }

export class Camara {
  private vista: Vista | null = null;
  /** Desde cuándo está vencido el jefe; 0 si todavía no. */
  private vencido = 0;
  /** Cuánto brillan el borde izquierdo y el derecho, de 0 a 1. */
  private brillo = [0, 0];

  /** El ancho al que va. */
  private ancho = VISTA.w;

  constructor(private camara: Phaser.Cameras.Scene2D.Camera) {}

  /** Con otro nivel arranca directamente donde están los jugadores. */
  soltar(): void { this.vista = null; this.vencido = 0; this.ancho = VISTA.w; this.brillo = [0, 0]; }
  /** Cuánto más ancho que lo normal se ve. */
  get lejos(): number { return (this.vista?.w ?? VISTA.w) / VISTA.w; }

  /** `delta`: milisegundos reales desde el cuadro anterior. */
  enfocar({ a, f, mezcla, nivel, foco, ahora }: Cuadro, lugares: ReadonlyMap<number, { x: number; y: number }>, delta: number): Encuadre {
    const { mapa, reglas } = nivel, avance = mezcla(a.camara, f.camara);
    const w = mapa[0].length * T, h = mapa.length * T;
    const propia = reglas?.camara === 'propia' || !!reglas?.oscuro;
    const visibles = f.js.filter((j) => (propia ? j.id === foco?.id : !j.dentro && !j.muerto)).map((j) => lugares.get(j.id)!);
    let meta = this.vista ?? { x: w / 2, y: h / 2, w: VISTA.w };
    // Perdida la partida se queda donde estaba: tiene que verse quién murió.
    if (f.fase === 'derrota' && this.vista) meta = this.vista;
    else if (avance >= 0) meta = { x: avance + VISTA.w / 2, y: h / 2, w: VISTA.w };
    else if (visibles.length) {
      const xs = visibles.map((s) => s.x + ANCHO / 2), ys = visibles.map((s) => s.y + ALTO / 2);
      const x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
      // Se aleja lo necesario para que entren todos con margen; nunca por más alto que el nivel.
      const pide = Math.max(VISTA.w, x2 - x1 + ANCHO + (vaJunto(nivel) ? MARGEN.junto : MARGEN.grupo), Math.min(h, y2 - y1 + 5 * T) * VISTA.w / VISTA.h);
      this.ancho = pide > this.ancho || pide === VISTA.w ? pide : Math.min(this.ancho, pide + SOBRA);
      // Sin llenar media pantalla de tierra: si abajo no hay nada, se ve más cielo.
      const fondo = hondoDe(nivel, x1 - 7 * T, x2 + 7 * T) - this.ancho * VISTA.h / VISTA.w / 2;
      meta = { x: (x1 + x2) / 2, y: Math.min((y1 + y2) / 2, fondo), w: this.ancho };
    }
    // La sala se ve siempre entera: el problema se piensa antes de moverse.
    if (reglas?.camara === 'sala') meta = { x: w / 2, y: h / 2, w: Math.max(VISTA.w, w, h * VISTA.w / VISTA.h) };
    // Contra un jefe se ve la arena entera, hasta la compuerta que abre al vencerlo.
    const s = f.jefe && salida(nivel);
    if (f.jefe?.vencido) this.vencido ||= ahora;
    if (s && !this.vencido) { const ancho = Math.max(VISTA.w, s.x + s.w); meta = { x: ancho / 2, y: h / 2, w: ancho }; }
    // Vencido, primero muestra cómo se abre.
    else if (s && ahora - this.vencido < MIRA) meta = { x: s.x, y: h / 2, w: VISTA.w };
    const v = this.vista;
    // Con el tiempo real: el `delta` de Phaser se recorta sin foco o con pocos cuadros, y la cámara perdía de vista al vehículo.
    const k = !v || avance >= 0 || propia ? 1 : 1 - Math.exp(-delta / 160);
    const n = this.vista = v ? { x: v.x + (meta.x - v.x) * k, y: v.y + (meta.y - v.y) * k, w: v.w + (meta.w - v.w) * k } : meta;
    // Sin mostrar lo que hay fuera del nivel; si el nivel es más chico, centrado y apoyado abajo.
    const alto = n.w * VISTA.h / VISTA.w;
    const x = n.w >= w ? w / 2 : Math.max(n.w / 2, Math.min(w - n.w / 2, n.x));
    const aire = f.mandos.length ? AIRE * n.w / VISTA.w : 0;
    const y = alto - aire >= h ? h - alto / 2 : Math.max(alto / 2 - aire, Math.min(h - alto / 2, n.y));
    this.camara.setZoom(this.camara.width / n.w).centerOn(x, y);
    return { x, y, w: n.w, alto, altoNivel: h };
  }

  /** Un brillo suave en el borde que frena a alguien, del lado para el que tira. */
  brillar({ f, frente }: Cuadro, { x, y, w, alto }: Encuadre, delta: number): void {
    const paso = BRILLO.ancho / BRILLO.franjas * w / VISTA.w;
    this.brillo = this.brillo.map((v, i) => {
      const va = (f.borde ?? 0) & (i + 1) ? 1 : 0, n = v + (va - v) * (1 - Math.exp(-delta / (va ? 90 : 260)));
      if (n < 0.02) return 0;
      for (let k = 0; k < BRILLO.franjas; k++) frente.fillStyle(BRILLO.color, n * 0.55 * (1 - k / BRILLO.franjas) ** 2)
        .fillRect(i ? x + w / 2 - (k + 1) * paso : x - w / 2 + k * paso, y - alto / 2, paso, alto);
      return n;
    });
  }
}
