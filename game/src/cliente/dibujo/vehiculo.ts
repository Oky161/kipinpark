import type { Cuadro } from './cuadro';
import { flotando } from './marcas';
import { RUEDAS, pintarCarro } from './piezas/vehiculo';

/** El carro: ruedas y cuántos faltan subir. Las teclas van en el cartel de arriba. */
export function vehiculo(c: Cuadro): void {
  const { a, f, mezcla, im } = c;
  const v = f.vehiculo;
  if (!v || v.muerto) return;
  const p = a.vehiculo ?? v, x = mezcla(p.x, v.x), y = mezcla(p.y, v.y);
  // En una rampa gira sobre el medio de lo que apoya.
  const giro = Math.atan(mezcla(p.inclina, v.inclina)), mx = v.w / 2;
  im.pieza('carro', v.w, v.h, () => pintarCarro, x + mx, y + v.h).setOrigin(0.5, 1).setRotation(giro).setDepth(2.7);
  for (const [dx, dy] of RUEDAS) {
    const a1 = dx + 5 - mx, b1 = dy + 5 - v.h;
    im.figura('rueda', x + mx + a1 * Math.cos(giro) - b1 * Math.sin(giro), y + v.h + a1 * Math.sin(giro) + b1 * Math.cos(giro))
      .setOrigin(0.5).setAngle(Math.round(x * 11.5 / 15) * 15).setDepth(2.8);
  }
  const arriba = y - (f.js.length > 4 ? 20 : 12);
  if (v.faltan) flotando(c, x + v.w / 2, arriba - 5, v.faltan);
}
