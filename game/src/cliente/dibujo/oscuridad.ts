// Lo que va por delante de todo: la oscuridad, con la luz de cada uno, y la niebla, que es un tragón.
import type Phaser from 'phaser';
import { ALTO, ANCHO, T } from '../../sim/mundo';
import { Cuadro, VISTA } from './cuadro';

export class Oscuridad {
  private noche: Phaser.GameObjects.RenderTexture;
  private luz: Phaser.GameObjects.Image;

  constructor(escena: Phaser.Scene) {
    this.noche = escena.add.renderTexture(0, 0, VISTA.w + 2, VISTA.h + 2).setOrigin(0).setDepth(6).setVisible(false);
    this.luz = escena.make.image({ key: 'luz' }, false);
  }

  /** Tapa todo menos lo que ilumina el jugador `yo` y, más grande, el farol. */
  cubrir({ nivel, camara }: Cuadro, yo: Phaser.GameObjects.Image | undefined, farol: Phaser.GameObjects.Image): void {
    const radio = (nivel.reglas?.oscuro ?? 0) * T;
    this.noche.setVisible(!!radio && !!yo);
    if (!radio || !yo) return;
    camara.preRender();
    const x = Math.floor(camara.worldView.x), y = Math.floor(camara.worldView.y);
    this.noche.setPosition(x, y).clear().fill(0x14102a);
    const alumbrar = (cx: number, cy: number, r: number) => {
      this.luz.setScale(r / 64);
      this.noche.erase(this.luz, cx - x, cy - y);
    };
    alumbrar(yo.x + ANCHO / 2, yo.y + ALTO / 2, radio);
    if (farol.visible) alumbrar(farol.x + 4, farol.y + 4, radio * 1.4);
  }
}

export class Niebla {
  private borde: Phaser.GameObjects.TileSprite;

  constructor(escena: Phaser.Scene) { this.borde = escena.add.tileSprite(0, 0, 32, 64, 'tragon').setOrigin(0).setDepth(4).setVisible(false); }

  /** El tragón: una gelatina enorme que muerde a la altura del grupo. */
  acechar({ a, f, mezcla, frente, im, ahora, nivel }: Cuadro): void {
    this.borde.setVisible(f.niebla >= 0);
    if (f.niebla < 0) return;
    const alto = nivel.mapa.length * T, x = Math.round(mezcla(a.niebla, f.niebla));
    frente.fillStyle(0x6b3fa0).fillRect(-2000, -2000, x + 2000 - 30, alto + 2000);
    this.borde.setPosition(x - 30, -64 * 8).setSize(32, alto + 64 * 8).setTilePosition(0, Math.floor(ahora / 60) % 64);
    const vivos = f.js.filter((j) => !j.dentro && !j.muerto);
    const y = vivos.length ? vivos.reduce((t, j) => t + j.y, 0) / vivos.length : alto - 40;
    const muerde = Math.floor(ahora / 260) % 2;
    im.figura(`tragon-${muerde}`, x - 52 + muerde * 2, Math.max(20, Math.min(alto - 70, y - 26))).setScale(2).setDepth(4.5);
  }
}
