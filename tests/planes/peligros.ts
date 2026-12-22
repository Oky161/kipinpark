// Planes de bots del mundo "Peligros".
import { DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { avanzar, Bot, cazar, fin, hacia, ir, llegar, Planes, pulso, rayos, saltarBicho } from '../bots';

const planes: Planes = {
  // Uno limpia los bichos, dos alcanzan la semilla alta.
  '07-la-ronda': [
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? cazar(m, j) : 0), hasta: (m) => !m.bichos.length },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? (j.x > 30 * T + 3 ? ir(m, j, -1) : llegar(m, j, 30 * T + 2)) : 0),
      hasta: (m) => { const j = m.jugadores[m.jugadores.length - 1]; return j.piso && Math.abs(j.x - 30 * T - 2) < 3; } },
    { bot: (m, j, i) => {
      if (i !== m.jugadores.length - 2) return 0;
      const d = 30 * T + 2 - j.x;
      return d > 24 ? ir(m, j, 1) : hacia(j, 30 * T + 2) | pulso(m, SALTAR);
    }, hasta: (m) => !m.semillas.some((s) => s.y < 7 * T) }, fin],
  '20-gomosos-y-erizos': [{ bot: saltarBicho(13, 19, true), hasta: (m) => m.jugadores.every((j) => j.x > 19 * T) },
    { bot: (m, j, i) => (j.x < 28 * T && j.y < 8 * T ? ir(m, j, 1) : saltarBicho(33, 44, false)(m, j, i)),
      hasta: (m) => m.jugadores.every((j) => j.x > 44 * T) }, fin],
  '33-no-tocar': [{ bot: (m, j, i) => (i < Math.floor(m.jugadores.length / 2) ? 0 : j.x < 11 * T ? ir(m, j, 1) : DER),
    hasta: (m) => m.compuertas[0].abierta }, fin],
  // Detrás del bloque; después uno corre a apagar el último cañón.
  '08-detras-del-escudo': [
    { bot: () => DER, hasta: (m) => m.bloques[0].x === 40 * T },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? llegar(m, j, 67 * T + 2) : j.x < 45 * T + i * 13 ? ir(m, j, 1) : 0),
      hasta: (m) => m.botones[1].activo }, fin],
  '24-rayos': [{ bot: rayos((m, j, i) => (i ? (j.x < 42 * T + i * 13 ? ir(m, j, 1) : 0) : llegar(m, j, 33 * T + 6))),
    hasta: (m) => m.jugadores.slice(1).every((j) => j.x > 42 * T) },
    { bot: rayos((m, j, i) => (i ? (i === 1 ? hacia(j, 42 * T + 6) : 0) : m.jugadores[1].x < 43 * T ? DER : 0)), hasta: (m) => m.jugadores[0].x > 39 * T },
    { bot: rayos(avanzar), hasta: fin.hasta }],
  // El que mira se queda atrás.
  '25-no-le-des-la-espalda': (() => {
    const mirar = (b: Bot): Bot => (m, j, i) => {
      const f = m.fantasmas[0], ultimo = m.jugadores.reduce((p, q) => (q.x < p.x ? q : p));
      return j === ultimo && j.x - f.x < 7 * T && f.x < j.x ? (j.dir > 0 ? IZQ : 0) : b(m, j, i);
    };
    return [
      { bot: (m: Mundo, j: Jugador, i: number) => (i ? DER : j.dir > 0 ? IZQ : 0), hasta: (m: Mundo) => m.bloques[0].x === 27 * T },
      { bot: (m: Mundo, j: Jugador, i: number) => (j.x < 38 * T + 2 + i * 13 ? ir(m, j, 1) : i ? 0 : j.dir > 0 ? IZQ : 0),
        hasta: (m: Mundo) => m.ascensores[0].y === m.ascensores[0].tope },
      { bot: mirar(avanzar), hasta: fin.hasta }];
  })(),
};
export default planes;
