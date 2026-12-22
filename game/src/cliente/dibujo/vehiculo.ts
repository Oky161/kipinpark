import type { Cuadro } from './cuadro';
import { RUEDAS, pintarCarro, pintarParte } from './piezas/vehiculo';

/** El carro: ruedas, cuántos faltan subir y qué parte se está apretando. */
export function vehiculo({ a, f, mezcla, im }: Cuadro): void {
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
  if (v.faltan) { im.numero(x + v.w / 2, arriba - 10, v.faltan); return; }
  if (f.fase !== 'jugando') return;
  ['izquierda', 'saltar', 'derecha'].forEach((signo, i) => {
    const e = v.partes[[1, 2, 0][i]];
    im.pieza(`parte-${signo}-${e}`, 11, 11, () => pintarParte(signo, e), x + v.w / 2 - 19.5 + i * 14, arriba - 22).setDepth(5);
  });
}
