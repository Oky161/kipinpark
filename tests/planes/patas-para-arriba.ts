// Planes de bots del mundo "Patas para arriba".
import { ACCION, DER, IZQ, Jugador, Mundo, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { acompanan, avanzar, vidrioAlFinal, fin, hacia, ir, pasar, Planes, pulso } from '../bots';

/** Empuja la primera caja para la derecha; si quedó arriba de alguien o del otro lado, vuelve atrás de ella. */
const alaCaja = (m: Mundo, j: Jugador): number => {
  const b = m.bloques[0];
  // Quien quedó parado sobre otro se corre hacia atrás hasta pisar.
  if (m.jugadores.some((q) => q !== j && !q.dentro && (j.s > 0 ? j.y + j.h === q.y : j.y === q.y + q.h) && j.x < q.x + q.w && q.x < j.x + j.w)) return IZQ;
  if (j.x + j.w <= b.x) return j.piso ? DER : 0;
  return IZQ | (j.x >= b.x + b.w ? pulso(m, SALTAR) : 0);
};

/** Con la gravedad de cada uno: va hasta `x` y se da vuelta hacia `s`. */
const gira = (m: Mundo, j: Jugador, x: number, s: 1 | -1): number => (j.s === s ? 0 : !j.piso ? hacia(j, x) : Math.abs(j.x - x) > 1 ? pasar(m, j, x) : pulso(m, ACCION));

const pies = (j: Jugador) => j.y + j.h;
const ultimo = (m: Mundo) => m.jugadores[m.jugadores.length - 1];
/** El que lleva el casco, o el que lo va a buscar. */
const casco = (m: Mundo) => m.jugadores.find((j) => m.poder(j) === 'romper') ?? ultimo(m);
/** Los que ya cruzaron, en el orden en que están: el de más atrás en `x`. */
const enFila = (m: Mundo, j: Jugador, x: number) => pasar(m, j, x + 13 * m.jugadores.slice(1).filter((q) => q.x < j.x || (q.x === j.x && q.id < j.id)).length);
/** Nivel 53: cruzan el puente sin saltar abajo de la flecha, y uno queda sobre el botón. */
const cruza53 = (m: Mundo, j: Jugador) => enFila(m, j, m.jugadores.length > 2 ? 32 * T + 6 : 33 * T + 2) & (j.x > 14 * T + 8 && j.x < 19 * T ? ~SALTAR : -1);
/** Nivel 92: salta el pozo y se da vuelta abajo de la segunda grieta. */
const alHueco = (m: Mundo, j: Jugador): number => (j.s > 0 && j.x > 12 * T && j.x < 15 * T ? DER | (!j.piso || j.x + j.w > 13 * T - 3 ? SALTAR : 0) : gira(m, j, 23 * T - 6, -1));
/** Nivel 55: hay alguien justo abajo del agujero. */
const enHoyo = (m: Mundo) => m.jugadores.some((j) => j.x >= 20 * T && j.x + j.w <= 22 * T);

const planes: Planes = {
  '50-cuesta-arriba': [
    { bot: (_m, j) => (j.x < 40 * T ? DER : 0), hasta: (m) => m.botones[0].activo },
    { bot: () => DER, hasta: (m) => m.botones[1].activo }, fin],
  '52-por-el-techo': [
    { bot: (m, j, i) => (i ? !m.botones[1].activo ? 0 : j.x < 13 * T ? pasar(m, j, 15 * T) : j.s < 0 ? alaCaja(m, j) : j.x > 44 * T ? IZQ : j.x < 31 * T ? DER : hacia(j, 33 * T + 8)
      : pasar(m, j, 11 * T + 8)), hasta: (m) => m.botones[2].activo },
    { bot: (_m, j) => (j.x < 72 * T ? DER : 0), hasta: (m) => m.botones[0].activo }, fin],
  '54-el-iman': acompanan([
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? hacia(j, 20 * T + 2) : 0), hasta: (m) => m.botones[0].activo },
    { bot: (m, j) => (m.poder(j) ? hacia(j, 40 * T + 8) : j.x < 30 * T ? DER : 0), hasta: (m) => m.puentes[0].firme },
    { bot: (m, j, i) => (m.poder(j) ? hacia(j, 40 * T + 8) : hacia(j, 52 * T - (m.jugadores.length - 1 - i) * 13)), hasta: (m) => m.botones[2].activo
      && m.jugadores.every((j) => m.poder(j) || j.x > 46 * T - 8) },
    { bot: (m, j) => (!m.poder(j) ? avanzar(m, j, 0) : j.x > 56 * T ? pulso(m, BAJAR) : DER), hasta: (m) => !m.jugadores.some((j) => m.poder(j)) }, fin]),
  // La caja va al botón del techo, que del otro lado no tiene par; el del piso lo sostiene uno de cada lado.
  '53-unos-arriba-otros-abajo': [
    { bot: (m, j) => {
      const b = m.bloques[0];
      if (j !== ultimo(m)) return 0;
      if (b.s > 0) return DER;
      return j.s > 0 ? hacia(j, 17 * T - 6) | (Math.abs(j.x - 17 * T + 6) < 3 ? pulso(m, SALTAR) : 0) : j.y > T * 3 ? IZQ : DER;
    }, hasta: (m) => m.bloques[0].y === T },
    { bot: (m, j) => (j === ultimo(m) && j.s < 0 ? hacia(j, 4 * T + 2) | (Math.abs(j.x - 4 * T - 2) < 3 ? pulso(m, SALTAR) : 0) : 0), hasta: (m) => ultimo(m).s > 0 && ultimo(m).piso },
    { bot: (m, j, i) => (i ? 0 : pasar(m, j, 13 * T + 8)), hasta: (m) => m.botones.every((b) => b.activo || b.x > 30 * T) },
    { bot: (m, j, i) => (i ? cruza53(m, j) : hacia(j, 13 * T + 8)), hasta: (m) => m.jugadores.slice(1).every((j) => j.piso && j.x > 32 * T) && m.botones.every((b) => b.activo || b.canal === m.reglas.campana) },
    { bot: (m, j, i) => (i ? cruza53(m, j) : ir(m, j, 1)), hasta: (m) => m.jugadores[0].x > 31 * T + 6 }, vidrioAlFinal, fin],
  // Uno hace pie abajo y los demás suben por él; ese se queda con el imán y cruza por el techo.
  '51-hagan-pie': [
    { bot: (m, j, i) => {
      const pie = m.jugadores[0], arriba = pies(j) <= 10 * T && j.x > 16 * T - 6;
      if (!i) return j.x < 14 * T - 13 ? pasar(m, j, 14 * T - 12) : 0;
      if (arriba) return pasar(m, j, 18 * T + 13 * i);
      if (pie.x < 14 * T - 13 || !pie.piso) return 0;
      const sube = m.jugadores.slice(1).filter((q) => !(pies(q) <= 10 * T && q.x > 16 * T - 6)).sort((a, b) => b.x - a.x)[0];
      if (j !== sube) return j.x > 11 * T ? IZQ : 0;
      return j.x < 13 * T ? ir(m, j, 1) | (j.x > 11.5 * T ? pulso(m, SALTAR) : 0) : DER | pulso(m, SALTAR);
    }, hasta: (m) => m.jugadores.slice(1).every((j) => j.piso && pies(j) <= 10 * T && j.x > 17 * T) },
    { bot: (m, j, i) => (i ? 0 : m.poder(j) ? (j.x < 17 * T ? DER : pulso(m, BAJAR)) : pies(j) > 10 * T ? hacia(j, T + 2) : 0), hasta: (m) => m.jugadores[0].x > 16 * T && m.jugadores[0].piso && !m.poder(m.jugadores[0]) },
    { bot: () => DER, hasta: (m) => m.bloques[0].y >= 10 * T }, fin],
  // Uno sostiene el botón, otro pasa y todos giran: desde el agujero se empuja la caja para atrás y queda libre el techo.
  '55-todos-de-cabeza': [
    { bot: (m, j, i) => (i ? 0 : pasar(m, j, 8 * T + 8)), hasta: (m) => m.botones[0].activo && Math.abs(m.jugadores[0].x - 8 * T - 8) < 2 },
    { bot: (m, j, i) => (!i ? hacia(j, 8 * T + 8) : pies(j) > 11 * T ? enFila(m, j, 21 * T + 2) : pasar(m, j, 20 * T + 2)), hasta: (m) => m.jugadores.slice(1).every((j) => j.piso && pies(j) > 13 * T && j.x > 20 * T) && enHoyo(m) },
    { bot: (m, _j, i) => (i ? 0 : pulso(m, ACCION)), hasta: (m) => m.volteado },
    { bot: (m, j) => (j.y < 3 * T && j.x > 14 * T ? IZQ : 0), hasta: (m) => m.bloques[0].y > 5 * T },
    { bot: (_m, j) => (j.y < 3 * T ? DER : 0), hasta: (m) => m.jugadores[0].x > 15 * T },
    { bot: (m, _j, i) => (i ? 0 : pulso(m, ACCION)), hasta: (m) => !m.volteado }, vidrioAlFinal, fin],
  // Suben todos por la grieta de más allá, vuelven por el techo hasta atrás de la caja y la tiran por ese agujero.
  '92-romper-el-techo': [
    { bot: (m, j) => (j !== casco(m) ? 0 : m.poder(j) ? alHueco(m, j) : pasar(m, j, 5 * T)), hasta: (m) => casco(m).s < 0 && casco(m).piso && casco(m).y < 3 * T },
    { bot: (m, j, i) => {
      const x = 7 * T + 2 - 13 * (m.jugadores.length - 1 - i);
      if (j.y > 6 * T) return j === m.jugadores.filter((q) => q.y > 6 * T).sort((a, b) => b.x - a.x)[0] ? alHueco(m, j) : 0;
      return j.s < 0 ? gira(m, j, x, 1) : pasar(m, j, x);
    }, hasta: (m) => m.jugadores.every((j) => j.s > 0 && j.piso && j.y < 6 * T && j.x < 8 * T) },
    { bot: () => DER, hasta: (m) => m.botones[0].activo }, fin],
};
export default planes;
