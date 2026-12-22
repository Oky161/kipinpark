// Planes de bots del mundo "Poderes".
import { DER, SALTAR, T } from '../../game/src/sim/mundo';
import { avanzar, fin, hacia, ir, llegar, lugar, Planes, pulso } from '../bots';

const planes: Planes = {
  '16-paso-de-luna': [{ bot: (m, j, i) => llegar(m, j, lugar(36, i)), hasta: (m) => m.compuertas[0].abierta }, fin],
  '23-escudo': [{ bot: (m, j, i) => (i < m.jugadores.length - 1 ? 0 : j.x < 38 * T ? ir(m, j, 1) : hacia(j, 39 * T + 2)),
    hasta: (m) => m.botones[0].activo && !m.tiros.length }, fin],
  '26-chicos-y-grandes': [{ bot: (m, j) => (j.w === 7 && j.x > 26 * T && j.x < 28 * T
    && m.jugadores.some((q) => q !== j && q.x > j.x && (q.w === 7 || q.x < 31 * T)) ? 0 : j.w < 13 && j.x < 29 * T ? ir(m, j, 1) : DER),
    hasta: (m) => m.jugadores.every((j) => j.w === 20) },
    { bot: () => DER, hasta: (m) => m.bloques[0].x === 50 * T }, fin],
  // Apunta al hueco de la próxima columna.
  '27-aleteo': [{ bot: (m, j) => {
    if (j.dentro) return 0;
    if (m.abierto || j.x > 76 * T) return avanzar(m, j, 0);
    const mapa = m.nivel.mapa, k = Math.floor((j.x - 4) / T);
    let c = k; while (c < k + 7 && mapa[0][c] !== '#') c++;
    let alto = m.farol.de < 0 && j.x < 51 * T && j.x > 46 * T ? 7 * T : 8 * T;
    if (mapa[0][c] === '#') { let y = 0; while (mapa[y][c] === '#') y++; alto = (y + 3.4) * T; }
    return DER | (j.y > alto - (j.id % 3) * 6 && j.vy > -0.5 ? pulso(m, SALTAR) : 0);
  }, hasta: fin.hasta }],
};
export default planes;
