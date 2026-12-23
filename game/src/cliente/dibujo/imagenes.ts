// Imágenes sueltas que se reusan en cada cuadro, con texturas pintadas la primera vez que se piden.
import type Phaser from 'phaser';
import type { Pintor } from './piezas/comun';
import { CIFRA, ColorNumero, subir } from './sprites';

type Imagen = Phaser.GameObjects.Image;

export class Imagenes {
  private figuras: Imagen[] = [];
  private usadas = 0;

  constructor(private escena: Phaser.Scene) {}

  empezar(): void { this.usadas = 0; }
  /** Esconde las que sobraron del cuadro anterior. */
  terminar(): void { for (let i = this.usadas; i < this.figuras.length; i++) this.figuras[i].setVisible(false); }

  /** Pinta una textura la primera vez que se pide. */
  lienzo(clave: string, w: number, h: number, pintor: Pintor): string {
    const { textures } = this.escena;
    if (textures.exists(clave)) return clave;
    const t = textures.createCanvas(clave, w, h)!;
    pintor(t.getContext(), w, h);
    subir(t);
    return clave;
  }

  /** Pieza de tamaño variable: una textura por tamaño y estado. */
  pieza(clave: string, w: number, h: number, pintor: () => Pintor, x: number, y: number, espejo = false): Imagen {
    const k = `${clave}-${w}x${h}`;
    if (!this.escena.textures.exists(k)) this.lienzo(k, w, h, pintor());
    return this.figura(k, x, y, espejo);
  }

  figura(clave: string, x: number, y: number, espejo = false): Imagen {
    const f = this.figuras[this.usadas] ??= this.escena.add.image(0, 0, clave);
    this.usadas++;
    return f.setTexture(clave).setOrigin(0).setScale(1).setAngle(0).setAlpha(1).setDepth(1).setPosition(x, y).setFlip(espejo, false).setVisible(true);
  }

  /** Número centrado en `x`, `y`: cuántos faltan o cuántos segundos quedan. */
  numero(x: number, y: number, n: number, color: ColorNumero = 'blanco', escala = 1.25): void {
    const s = String(n), ancho = (CIFRA - 2) * escala;
    [...s].forEach((c, i) => this.figura(`n${c}-${color}`, x + (i - s.length / 2) * ancho, y - 4.5 * escala).setScale(escala).setDepth(5));
  }

  /** Cuántos jugadores más hacen falta: el número con un tuki al lado. */
  faltan(x: number, y: number, n: number, escala = 1.25): void {
    this.numero(x - 6 * escala, y, n, 'blanco', escala);
    this.figura('uno', x - (5 - 3 * String(n).length) * escala, y - 5 * escala).setScale(escala).setDepth(5);
  }
}
