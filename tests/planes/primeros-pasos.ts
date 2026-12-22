// Planes de bots del mundo "Primeros pasos".
import { DER, SALTAR, T } from '../../game/src/sim/mundo';
import { avanzar, fin, hacia, lugar, Planes, pulso, sostener } from '../bots';

const planes: Planes = {
  '02-empujon': [{ bot: () => DER, hasta: (m) => m.bloques[0].x === 18 * T }, fin],
  '01-un-hombro-amigo': [{ // el de adelante hace de escalón y el siguiente salta la compuerta
    bot: (m, j, i) => {
      const n = m.jugadores.length;
      if (i === n - 1) return j.x + j.w < 14 * T ? DER : 0;
      if (i === n - 2) return DER | (j.x < 15 * T ? pulso(m, SALTAR) : 0);
      return 0;
    }, hasta: (m) => m.compuertas[0].abierta },
    { bot: (m, j) => sostener(m, j, 19 * T + 8), hasta: (m) => m.jugadores.every((j) => j.x + j.w > 14 * T) }, fin],
  '03-subida-completa': [{ bot: (_m, j) => (j.x < 10 * T + 2 + (j.id - 1) * 13 ? DER : 0), hasta: (m) => m.ascensores[0].y === m.ascensores[0].tope }, fin],
  // Todos al botón, corren, y uno sostiene el segundo puente.
  '06-puente-apurado': [
    { bot: (_m, j, i) => hacia(j, lugar(11, i)), hasta: (m) => m.botones[0].activo },
    { bot: () => DER, hasta: (m) => m.jugadores.every((j) => j.x > 30 * T) },
    { bot: (_m, j, i) => (i ? (_m.puentes[1].firme || j.x < 35 * T ? DER : 0) : hacia(j, 33 * T + 2)), hasta: (m) => m.botones[2].activo }, fin],
  '05-todos-a-una': [{ bot: () => DER, hasta: (m) => m.bloques[0].x >= 17 * T + 8 },
    { bot: (m, j) => (j.y > 10 * T || j.x < 37 * T + 2 + (j.id - 1) * 13 ? avanzar(m, j, 0) : 0), hasta: (m) => m.ascensores[0].trabado }, fin],
  // Suben de a uno por los pisos finos, apenas se apaga el rayo.
  '38-desde-abajo': [{ bot: (m, j, i) => {
    const pies = j.y + j.h, sigue = m.jugadores.slice(i + 1).every((q) => q.piso && q.y + q.h === 4 * T);
    if (j.x >= 17 * T - 8 && pies <= 4 * T) return hacia(j, 18 * T + 4 + i * 13);
    if (!sigue) return 0;
    if (j.piso && pies === 10 * T) return j.x < 13 * T ? DER : m.tick % 210 < 20 ? pulso(m, SALTAR) : 0;
    return pies <= 6 * T ? DER | pulso(m, SALTAR) : pulso(m, SALTAR);
  }, hasta: (m) => m.jugadores.every((j) => j.piso && j.y + j.h === 4 * T) && m.botones[0].activo },
    { bot: (m, j, i) => (!i ? hacia(j, 18 * T + 4) : m.jugadores[0].x > 18 * T ? hacia(j, 35 * T + i * 13) : 0),
      hasta: (m) => m.jugadores.slice(1).every((j) => j.x > 35 * T) && m.botones[1].activo },
    { bot: (_m, _j, i) => (i ? 0 : DER), hasta: (m) => m.jugadores[0].y > 7 * T }, fin],
};
export default planes;
