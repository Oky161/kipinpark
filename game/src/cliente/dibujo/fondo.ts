// Lo que queda quieto: el suelo, las piezas fijas del mapa y, más atrás, las lomas y las nubes.
import type Phaser from 'phaser';
import { Nivel, T, cuelga, rampasDe } from '../../sim/mundo';
import type { Encuadre } from './camara';
import { CIELO, FILAS_CIELO } from './cuadro';
import type { Imagenes } from './imagenes';
import { FONDO, NUBE, pintarLomas, pintarNube, pintarRampa, pintarTerreno } from './piezas/fondo';
import { pintarHongo, pintarLosa, pintarPasable } from './piezas/mecanismos';
import { pintarProhibido } from './piezas/peligros';

export class Fondo {
  private lomas: Phaser.GameObjects.TileSprite[] = [];
  private nubes: Phaser.GameObjects.Image[] = [];
  private suelo: Phaser.GameObjects.Image | null = null;
  /** Piezas que no se mueven en todo el nivel. */
  private quietas: Phaser.GameObjects.Image[] = [];

  constructor(private escena: Phaser.Scene, private im: Imagenes) {
    for (const [i, clave] of ['lomas-lejos', 'lomas-cerca'].entries()) {
      im.lienzo(clave, FONDO.w, FONDO.h, (g) => pintarLomas(g, i > 0));
      this.lomas.push(escena.add.tileSprite(0, 0, 64, FONDO.h, clave).setOrigin(0).setDepth(-3 + i));
    }
    im.lienzo('nube', NUBE.w, NUBE.h, pintarNube);
    for (let i = 0; i < 4; i++) this.nubes.push(escena.add.image(0, 0, 'nube').setOrigin(0).setDepth(-4).setAlpha(0.8));
  }

  /** Arma el suelo y lo fijo de un nivel, en lugar de lo que hubiera. */
  armar(nivel: Nivel): void {
    const { escena, im } = this, { mapa } = nivel;
    this.quietas.forEach((q) => q.destroy()); this.quietas = [];
    this.suelo?.destroy();
    if (escena.textures.exists('suelo')) escena.textures.remove('suelo');
    im.lienzo('suelo', mapa[0].length * T, mapa.length * T + CIELO, (g) => {
      g.translate(0, CIELO);
      pintarTerreno(g, mapa, FILAS_CIELO, nivel.objetos);
      for (const q of rampasDe(nivel)) { g.save(); g.translate(q.x, q.y); pintarRampa(q)(g, q.w, q.h); g.restore(); }
    });
    this.suelo = escena.add.image(0, -CIELO, 'suelo').setOrigin(0).setDepth(-1);
    const poner = (clave: string, x: number, y: number, techo = false) =>
      this.quietas.push(escena.add.image(x, y, clave).setOrigin(0).setDepth(-0.5).setFlipY(techo));
    mapa.forEach((fila, f) => [...fila].forEach((c, k) => {
      const x = k * T, y = f * T, techo = '^S_'.includes(c) && cuelga(nivel, f, k);
      if (c === '=') poner(im.lienzo('losa', T, 8, pintarLosa), x, y);
      else if (c === '-') poner(im.lienzo('pasable', T, 8, pintarPasable), x, y);
      else if (c === '_') {
        poner(im.lienzo('prohibido', T, 6, pintarProhibido), x, techo ? y : y + 10, techo);
        poner('calavera', x + 3, techo ? y + 8 : y);
      } else if (c === '^') poner('espina', x, techo ? y - 1 : y + 7, techo);
      else if (c === 'S') poner(im.lienzo('hongo', T, 10, pintarHongo), x, techo ? y : y + 6, techo);
    }));
  }

  /** Acompaña a la cámara, más despacio que el nivel. */
  mover({ x, y, w, alto, altoNivel }: Encuadre, tick: number): void {
    const izq = x - w / 2 - 2;
    this.lomas.forEach((l, i) => {
      l.setPosition(izq, altoNivel - FONDO.h).setSize(Math.ceil(w) + 4, FONDO.h);
      l.tilePositionX = izq * (0.25 + i * 0.25);
    });
    const vuelta = w + 160;
    this.nubes.forEach((q, i) => {
      const corre = i * 137 + (i % 3) * 31 + tick * 16.7 / (260 + (i % 3) * 90) - izq * 0.1;
      q.setPosition(izq - 60 + ((corre % vuelta) + vuelta) % vuelta, y - alto / 2 + 6 + (i * 53) % (alto * 0.4));
    });
  }
}
