// Planes de bots del mundo "En equipo".
import { ACCION, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { avanzar, cazar, empujaSolo, Etapa, fin, hacia, ir, lugar, Planes, pulso } from '../bots';

/** Regla `mano`: el de más a la derecha de este lado lanza a los demás; uno del otro lado lo trae. */
const lanzar = (orilla: number, otra: number): Etapa => ({
  bot: (m, j) => {
    if (j.en) return j.x > otra * T ? pulso(m, SALTAR) : 0;
    if (j.x > otra * T - 12) {
      const falta = m.jugadores.filter((q) => q.x < otra * T - 12 || q.en);
      const primero = [...m.jugadores].filter((q) => q.x > otra * T - 12 && !q.en).sort((a, b) => a.x - b.x)[0];
      if (falta.length === 1 && j === primero && !falta[0].en && falta[0].piso) return j.x > otra * T + 6 ? IZQ : j.dir > 0 ? IZQ : pulso(m, ACCION);
      return j.x < (otra + 3) * T + j.id * 13 ? DER : 0;
    }
    const aca = m.jugadores.filter((q) => q.x < otra * T - 12 && q.piso && !q.en).sort((a, b) => b.x - a.x);
    if (j !== aca[0]) return aca[0] && j.x < aca[0].x - 16 ? DER : 0;
    if (j.x < orilla * T - (j.dir < 0 ? 40 : 24)) return DER;
    const lleva = m.jugadores.some((q) => q.en === j.id);
    if (lleva) return j.dir < 0 ? DER : m.jugadores.some((q) => q.x > orilla * T && q.x < (otra + 2) * T) ? 0 : pulso(m, ACCION);
    if (aca.length < 2 && !m.jugadores.some((q) => !q.piso && q.x < otra * T)) return j.dir < 0 ? DER : 0;
    return j.dir > 0 ? IZQ : pulso(m, ACCION);
  }, hasta: (m) => m.jugadores.every((j) => !j.en && j.piso && j.x > otra * T - 12) });

const planes: Planes = {
  '21-cajas-de-colores': [{ bot: (m, j) => empujaSolo(m, j, 1, 10), hasta: (m) => m.bloques[0].x === 18 * T },
    { bot: (m, j) => empujaSolo(m, j, 2, 28), hasta: (m) => m.compuertas[0].abierta }, fin],
  // Saltan de a uno, con el de atrás cerca; el que cuelga trepa.
  '11-atados': (() => {
    const atado = (m: Mundo, j: Jugador, i: number) => {
      const atras = m.jugadores[i - 1];
      if (j.cuelga) return 0;
      // Al que cuelga se lo sube caminando hacia el otro lado.
      const caido = [atras, m.jugadores[i + 1]].find((q) => q && q.cuelga && !q.dentro);
      if (caido && j.piso) return caido.x > j.x ? IZQ : DER;
      if (j.piso && atras && !atras.dentro && !m.abierto && j.x - atras.x > 36) return 0;
      return avanzar(m, j, i);
    };
    return [
      { bot: (m: Mundo, j: Jugador, i: number) => (j.x < 41 * T ? atado(m, j, i) : hacia(j, lugar(42, i))), hasta: (m: Mundo) => m.compuertas[0].abierta },
      { bot: atado, hasta: fin.hasta }];
  })(),
  '28-mano-larga': [lanzar(18, 24), fin],
  // No arranca un salto ni pisa lo frágil si le queda poco turno.
  '30-por-turnos': [{ bot: (m, j, i) => {
    const queda = 240 - m.tick % 240, k = Math.floor((j.x + j.w + 6) / T), c = m.nivel.mapa[10][k];
    return queda < 50 && j.piso && (c === '.' || c === '~') && m.nivel.mapa[10][Math.floor((j.x + 6) / T)] === '#' ? 0 : avanzar(m, j, i);
  }, hasta: fin.hasta }],
  // Sobre la cinta no hace falta caminar.
  '29-poca-energia': [{ bot: (m, j, i) => {
    const abajo = m.nivel.mapa[Math.floor((j.y + 16) / T)]?.[Math.floor((j.x + 6) / T)];
    const espina = j.x > 43 * T && j.x < 46 * T;
    return abajo === '>' && !espina && !m.abierto ? 0 : j.x < 10 * T && m.jugadores[i + 1]?.x < j.x + 14 ? 0 : avanzar(m, j, i);
  }, hasta: fin.hasta }],
  // Todos piden lo mismo; cada uno solo mueve sus teclas.
  '15-un-solo-tuki': [
    { bot: (m, j) => (j.x < 23 * T ? ir(m, j, 1) : cazar(m, j)), hasta: (m) => !m.bichos.length }, fin],
};
export default planes;
