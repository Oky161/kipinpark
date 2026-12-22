// Planes de bots del mundo "Pelotas y piezas".
import { DER, IZQ, SALTAR, T } from '../../game/src/sim/mundo';
import { fin, hacia, ir, patear, Planes, pulso } from '../bots';

const planes: Planes = {
  // Uno solo patea.
  '32-pelota': [{ bot: (m, j, i) => {
    if (i !== m.jugadores.length - 1) return 0;
    const q = m.pelotas[0];
    if (!q) return 0;
    if (q.x < j.x) return q.x > j.x - 40 && q.vy === 0 ? pulso(m, SALTAR) | IZQ : ir(m, j, -1);
    return ir(m, j, 1);
  }, hasta: (m) => m.dianas[0].activo }, fin],
  // Uno solo patea.
  '35-ladrillos': [{ bot: (m, j, i) => (i === m.jugadores.length - 1 ? patear(m, j, m.pelotas[0], 1) : 0),
    hasta: (m) => m.ladrillos.filter((l) => l.grupo === 'b').length < 2 },
    { bot: (m, j, i) => (j.x < 18 * T + i * 13 ? ir(m, j, 1) : 0), hasta: (m) => m.jugadores.every((j) => j.x > 17 * T) },
    { bot: (m, j, i) => {
      const n = m.jugadores.length;
      const q = [...m.pelotas].sort((a, b) => b.x - a.x)[0], l = m.ladrillos.filter((x) => x.grupo === 'c')
        .sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0];
      if (i < n - 2 || !l) return 0;
      // Uno patea y el otro espera abajo del ladrillo, para levantarla cuando le llega.
      return i === n - 1 ? patear(m, j, q, l.x + 3 > q.x ? 1 : -1) : hacia(j, l.x - 32 + (Math.floor(m.tick / 400) % 3) * 6);
    }, hasta: (m) => m.compuertas[0].abierta }, fin],
  // Cada uno lleva la suya.
  '36-una-para-cada-uno': [{ bot: (m, j, i) => {
    // Recién reaparecido, espera a tocar el piso.
    if (j.y < 5 * T) return 0;
    const q = m.pelotas.find((p) => p.x0 === (9 + 2 * i) * T + 3), e = q ? patear(m, j, q, 1) : j.x < 48 * T ? ir(m, j, 1) : 0;
    // Si otro le corta el paso, lo salta.
    const s = e & DER ? 1 : -1, tapa = m.jugadores.some((p) => p !== j && (p.x - j.x) * s > 0 && Math.abs(p.x - j.x) < 16 && Math.abs(p.y - j.y) < 12);
    // Si tarda, a veces primero la patea para atrás: si no, puede repetir para siempre la misma patada al pozo.
    if (q && e & IZQ && m.tick > 2400 && Math.floor(m.tick / 600) % 2) return IZQ;
    return e | (e && tapa && (Math.floor(m.tick / 30) + j.id) % 3 ? pulso(m, SALTAR) : 0);
  }, hasta: (m) => m.dianas[0].activo }, fin],
  '37-a-encastrar': 'tablero',
};
export default planes;
