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
  cubrir({ a, f, mezcla, nivel, camara }: Cuadro, yo: Phaser.GameObjects.Image | undefined, farol: Phaser.GameObjects.Image): void {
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
    if (farol.visible) { const q = farol.getCenter(); alumbrar(q.x, q.y, radio * 1.4); }
    // Los tiros brillan: así se ven venir antes de que lleguen a la luz.
    for (const t of f.tiros) alumbrar(mezcla(a.tiros.find((q) => q.id === t.id)?.x ?? t.x, t.x) + 4, t.y + 3, 18);
  }
}

export class Niebla {
  private borde: Phaser.GameObjects.TileSprite;

  constructor(escena: Phaser.Scene) { this.borde = escena.add.tileSprite(0, 0, 64, 64, 'tragon').setOrigin(0).setDepth(4).setVisible(false); }

  /** El tragón: una gelatina enorme que muerde siempre al ras del piso por el que se sale. */
  acechar({ a, f, mezcla, frente, im, ahora, nivel }: Cuadro): void {
    this.borde.setVisible(f.niebla >= 0);
    if (f.niebla < 0) return;
    const alto = nivel.mapa.length * T, x = Math.round(mezcla(a.niebla, f.niebla));
    frente.fillStyle(0x6b3fa0).fillRect(-2000, -2000, x + 2000 - 30, alto + 2000);
    this.borde.setPosition(x - 46, -64 * 8).setSize(64, alto + 64 * 8).setTilePosition(0, Math.floor(ahora / 60) % 64);
    const piso = (nivel.mapa.findIndex((q) => q.includes('P')) + 1) * T;
    const muerde = Math.floor(ahora / 260) % 2;
    im.figura(`tragon-${muerde}`, x - 52 + muerde * 2, piso - 42).setScale(2).setDepth(4.5);
  }
}
