// Planes de bots del mundo "Bajo presión".
import { DER, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { avanzar, Bot, empujaSolo, Etapa, fin, hacia, ir, llegar, lugar, Planes, pulso, rayos, saltarBicho, ventilador } from '../bots';

/** Semillas altas: el último hace de escalón en `c` y el anterior salta desde arriba. */
const escalon = (c: number): Etapa[] => [
  { bot: (m, j, i) => (i === m.jugadores.length - 1 ? llegar(m, j, c * T + 2) : 0),
    hasta: (m) => { const j = m.jugadores[m.jugadores.length - 1]; return j.piso && Math.abs(j.x - c * T - 2) < 3; } },
  { bot: (m, j, i) => {
    if (i !== m.jugadores.length - 2) return 0;
    const d = c * T + 2 - j.x;
    return d > 24 ? ir(m, j, 1) : hacia(j, c * T + 2) | pulso(m, SALTAR);
  }, hasta: (m) => !m.semillas.some((q) => Math.abs(q.x - c * T) < T) }];

const planes: Planes = {
  // Con aviso o rojo solo sigue quien está en el aire o sobre piso frágil.
  '12-quietos': (() => {
    const obedece = (b: Bot): Bot => (m, j, i) => {
      const s = m.senal(), fragil = m.pisos.some((p) => p.y === j.y + j.h && p.x < j.x + j.w && j.x < p.x + T);
      return s === 2 || (s === 1 && j.piso && !fragil) ? 0 : b(m, j, i);
    };
    return [
      { bot: obedece((m, j, i) => llegar(m, j, lugar(38, i))), hasta: (m: Mundo) => m.compuertas[0].abierta },
      { bot: obedece(avanzar), hasta: fin.hasta }];
  })(),
  // Sin pegarse al borde derecho, que corta los saltos, y de a uno en pozos y espinas.
  '19-camara-en-movimiento': [{
    bot: (m, j, i) => {
      const borde = m.camara() + 384;
      const k = Math.floor((j.x + j.w + 10) / T);
      const pozo = m.nivel.mapa[10][k] === '.' || m.nivel.mapa[9][k] === '^';
      const lleno = m.jugadores.some((q) => q !== j && (q.piso ? q.x > j.x + 24 && q.x < j.x + 70 : Math.abs(q.x - j.x) < 60));
      if (j.piso && ((borde - j.x < 6 * T && borde < m.ancho) || (pozo && lleno))) return 0;
      return avanzar(m, j, i);
    }, hasta: fin.hasta }],
  '13-a-oscuras': [{ bot: (m, j, i) => llegar(m, j, lugar(32, i)), hasta: (m) => m.compuertas[0].abierta }, fin],
  '31-contra-reloj': [...escalon(31), fin],
  // Escalón, y uno sostiene el puente.
  '14-se-viene-la-niebla': [
    { bot: () => DER, hasta: (m) => m.bloques[0].x === 18 * T },
    { bot: (m, j) => {
      const ultimo = m.jugadores.reduce((p, q) => (q.x < p.x ? q : p));
      if (j === ultimo) return llegar(m, j, 50 * T + 2);
      return j.x < 52 * T || j.x > 56 * T || (m.puentes[0].firme && ultimo.x > Math.min(50 * T, 52 * T - 13 * m.jugadores.length + 8)) ? ir(m, j, 1) : 0;
    }, hasta: (m) => m.botones[1].activo }, fin],
  '34-todo-junto': [{ bot: rayos((m, j) => empujaSolo(m, j, 2, 15)), hasta: (m) => m.bloques[0].x === 24 * T },
    ...ventilador(38, 49, 46).map((e) => ({ ...e, bot: rayos(e.bot) })),
    { bot: (m, j, i) => (j.x < 56 * T ? ir(m, j, 1) : saltarBicho(61, 71, false)(m, j, i)), hasta: (m) => m.jugadores.every((j) => j.x > 71 * T) },
    { bot: (m, j, i) => (j.x < 74 * T + 2 + i * 13 ? ir(m, j, 1) : 0), hasta: (m) => m.ascensores[0].y === m.ascensores[0].tope }, fin],
};
export default planes;
