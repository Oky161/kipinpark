// Planes de bots del mundo "Patas para arriba".
import { ACCION, DER, IZQ, Jugador, Mundo, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { acompanan, avanzar, bajarse, Etapa, fin, hacia, ir, pasar, Planes, pulso } from '../bots';

/** Con la tecla que da vuelta a todos: se juntan en fila hasta `x` y el primero gira al equipo hacia `s`. */
const junto = (x: number, s: 1 | -1): Etapa => ({ bot: (m, j) => {
  const fila = [...m.jugadores].sort((a, b) => a.x - b.x || a.id - b.id), i = fila.indexOf(j);
  const lugarDe = (k: number) => x - (m.jugadores.length - 1 - k) * 13;
  if (Math.abs(j.x - lugarDe(i)) > 2) return hacia(j, lugarDe(i));
  return !i && fila.every((q, k) => q.piso && Math.abs(q.x - lugarDe(k)) < 3) ? pulso(m, ACCION) : 0;
}, hasta: (m) => m.jugadores.every((j) => j.s === s && j.piso) });

/** Empuja la primera caja para la derecha; si quedó arriba de alguien o del otro lado, vuelve atrás de ella. */
const alaCaja = (m: Mundo, j: Jugador): number => {
  const b = m.bloques[0];
  // Quien quedó parado sobre otro se corre hacia atrás hasta pisar.
  if (m.jugadores.some((q) => q !== j && !q.dentro && (j.s > 0 ? j.y + j.h === q.y : j.y === q.y + q.h) && j.x < q.x + q.w && q.x < j.x + j.w)) return IZQ;
  if (j.x + j.w <= b.x) return j.piso ? DER : 0;
  return IZQ | (j.x >= b.x + b.w ? pulso(m, SALTAR) : 0);
};
/** Empujan la caja entre todos. Si se dio vuelta, la siguen saltando a la flecha de la casilla `c`; si quedaron adelante, vuelven atrás de ella. */
const mudar = (m: Mundo, j: Jugador, c: number): number => {
  const b = m.bloques[0];
  if (j.s !== b.s) return hacia(j, c * T + 1, 2) | (Math.abs(j.x - c * T - 1) < 8 ? pulso(m, SALTAR) : 0);
  return alaCaja(m, j);
};

/** Con la gravedad de cada uno: va hasta `x` y se da vuelta hacia `s`. */
const gira = (m: Mundo, j: Jugador, x: number, s: 1 | -1): number => (j.s === s ? 0 : !j.piso ? hacia(j, x) : Math.abs(j.x - x) > 1 ? pasar(m, j, x) : pulso(m, ACCION));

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
  '53-unos-arriba-otros-abajo': acompanan([
    { bot: (_m, j) => (j.x < 27 * T ? DER : 0), hasta: (m) => m.jugadores.every((j) => j.x > 25 * T && j.piso && j.s > 0) },
    { bot: (m, j, i) => { // el último va por el techo
      const n = m.jugadores.length;
      if (i < n - 1) return bajarse(m, j);
      return j.s < 0 ? hacia(j, 48 * T + 8) : Math.abs(j.x - 34 * T - 2) < 24 ? hacia(j, 34 * T + 2) | pulso(m, SALTAR) : pasar(m, j, 34 * T + 2);
    }, hasta: (m) => m.botones[0].activo },
    { bot: (m, _j, i) => (i < m.jugadores.length - 1 ? DER : 0), hasta: (m) => m.jugadores.slice(0, -1).every((j) => j.x > 53 * T) },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? DER : i ? (j.x < 60 * T ? DER : 0) : hacia(j, 57 * T + 8)),
      hasta: (m) => m.jugadores[m.jugadores.length - 1].x > 60 * T }, fin]),
  '51-hagan-pie': [
    { bot: (m, j, i) => { // el último hace pie contra el hielo y el anterior salta apoyado en él
      const n = m.jugadores.length, pie = m.jugadores[n - 1];
      if (j === pie) return j.x < 16 * T - 12 ? DER : 0;
      if (i !== n - 2) return 0;
      if (j.y + j.h <= 8 * T && j.x > 17 * T) return hacia(j, 20 * T + 8);
      if (pie.x < 16 * T - 12) return 0;
      return j.x < 15 * T ? ir(m, j, 1) | (j.x > 13.5 * T ? pulso(m, SALTAR) : 0) : DER | pulso(m, SALTAR);
    }, hasta: (m) => m.botones[0].activo },
    { bot: (m, j, i) => { // los demás suben por el puente
      if (!m.puentes[0].firme) return j.x < 18 * T && j.x > 11 * T ? IZQ : 0;
      const x = 32 * T - i * 12;
      if (j.y + j.h <= 9 * T + 1 || j.x > 18 * T) return hacia(j, x) | ((j.x > 15 * T && j.x < 18 * T) || (j.x > 22 * T && j.x < 25 * T)
        ? pulso(m, SALTAR) : 0);
      return !j.piso ? DER : j.x > 12 * T + 3 ? IZQ : DER | (j.x > 11.5 * T ? pulso(m, SALTAR) : 0);
    }, hasta: (m) => m.jugadores.every((j) => j.x > 25 * T && j.piso) },
    { bot: (m, j) => (j.y + j.h > 9 * T + 1 && j.x < 30 * T ? DER : alaCaja(m, j)), hasta: (m) => m.botones[1].activo }, fin],
  '55-todos-de-cabeza': [
    junto(11 * T, -1), junto(25 * T, 1), junto(34 * T + 2, -1), junto(48 * T + 2, 1), junto(65 * T, -1),
    { bot: (m, j, i) => { // del techo se cuelga uno y el otro pasa el escalón desde él
      const n = m.jugadores.length, pie = m.jugadores[n - 1], x = 68 * T - 12;
      if (j === pie) return hacia(j, x, 0);
      if (i !== n - 2 || pie.x !== x) return 0;
      if (j.y >= 4 * T - 1 || j.x > x + 12) return hacia(j, 77 * T + 8);
      return j.x < x - 14 ? DER : (j.y > pie.y + 12 ? hacia(j, x) : 0) | pulso(m, SALTAR);
    }, hasta: (m) => m.botones[0].activo },
    junto(84 * T, 1), fin],
  '91-mudanza-por-el-techo': [
    { bot: (m, j) => mudar(m, j, 16), hasta: (m) => m.bloques[0].x > 34 * T && m.bloques[0].s > 0 },
    { bot: (m, j) => mudar(m, j, m.bloques[0].x < 45 * T ? 37 : 55), hasta: (m) => m.bloques[0].x > 77 * T && m.bloques[0].s > 0 },
    { bot: (m, j) => mudar(m, j, 80), hasta: (m) => m.bloques[0].x > 86 * T && m.bloques[0].s < 0 },
    { bot: (m, j, i) => { // el último lleva el imán y frena la caja; los demás esperan antes del puente, sin taparle la vuelta a la caja si se cayó
      const n = m.jugadores.length;
      if (i === n - 1) return j.s < 0 ? (j.x > 98 * T - 2 + m.bloques[0].w / 2 || m.botones[0].activo ? IZQ : DER) : pasar(m, j, 103 * T);
      return j.s < 0 ? hacia(j, 80 * T + 1, 2) | (Math.abs(j.x - 80 * T - 1) < 8 ? pulso(m, SALTAR) : 0) : m.botones[0].activo && j.x > 100 * T ? hacia(j, 126 * T) : m.poder(m.jugadores[n - 1]) && !(m.bloques[0].s > 0 && j.x < m.bloques[0].x) ? pasar(m, j, 108 * T - i * 13) : hacia(j, 86 * T - i * 13);
    }, hasta: (m) => m.botones[0].activo && m.jugadores.slice(0, -1).every((j) => j.x > 120 * T) },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? IZQ : hacia(j, 126 * T)), hasta: (m) => m.botones[2].activo },
    { bot: (m, j, i) => (i < m.jugadores.length - 1 ? j.x < 127 * T ? DER : 0 : !m.poder(j) ? DER : j.x > 104 * T ? pulso(m, BAJAR) : DER),
      hasta: (m) => m.jugadores.every((j) => j.x > 121 * T) }, fin],
  '92-romper-el-techo': acompanan(((): Etapa[] => {
    // Con el casco empieza el último; el primero se queda arriba y aprieta los botones, y después lo recibe abajo.
    const casco = (m: Mundo) => m.jugadores[m.jugadores.length - 1], hueco = 15.5 * T + 2;
    return [
      { bot: (m, j) => (j !== casco(m) ? 0 : m.poder(j) ? gira(m, j, hueco, -1) : pasar(m, j, 9 * T)), hasta: (m) => casco(m).s < 0 && casco(m).piso && casco(m).y < 2 * T },
      { bot: (m, j, i) => (j === casco(m) ? j.s < 0 ? gira(m, j, hueco, 1) : j.piso ? pasar(m, j, 24 * T) : 0
        : i || casco(m).s < 0 || casco(m).x < 18 * T ? 0 : j.s > 0 ? gira(m, j, hueco, -1) : j.y < 2 * T ? hacia(j, 22 * T + 8) : 0), hasta: (m) => m.botones[0].activo },
      { bot: (m, j, i) => (i ? pasar(m, j, 38 * T - i * 13) : 0), hasta: (m) => m.botones[2].activo && m.jugadores.slice(1).every((j) => j.x > 27 * T) },
      { bot: (m, j, i) => (!i ? gira(m, j, 37 * T, 1) || (j.x < 43 * T && j.piso ? pasar(m, j, 43.5 * T) : 0) : j === casco(m) ? gira(m, j, 46.5 * T + 2, -1) : pasar(m, j, 54 * T - i * 13)),
        hasta: (m) => casco(m).s < 0 && casco(m).y < 2 * T && casco(m).piso && m.jugadores[0].x > 42 * T },
      { bot: (m, j, i) => (j === casco(m) ? hacia(j, 52 * T + 8) : m.botones[1].activo ? pasar(m, j, i ? 62 * T - i * 13 : 67 * T) : 0),
        hasta: (m) => m.jugadores.slice(0, -1).every((j) => j.x > 56 * T) },
      { bot: (m, j, i) => (j === casco(m) ? !m.poder(j) ? 0 : Math.abs(j.x - 63.5 * T - 2) > 1 ? hacia(j, 63.5 * T + 2) : pulso(m, BAJAR) : i ? 0 : casco(m).x > 63 * T ? pasar(m, j, 64 * T) : 0),
        hasta: (m) => m.poder(m.jugadores[0]) === 'romper' },
      { bot: (_m, _j, i) => (i ? 0 : DER), hasta: (m) => m.botones[3].activo },
      { bot: (m, j, i) => (!i ? gira(m, j, 78 * T, -1) || (j.x < 79 * T ? 0 : hacia(j, 86.5 * T + 2)) : 0), hasta: (m) => m.jugadores[0].s < 0 },
      { bot: (m, j, i) => (i ? 0 : hacia(j, 86.5 * T + 2)), hasta: (m) => Math.abs(m.jugadores[0].x - 86.5 * T - 2) < 2 },
      { bot: (m, j, i) => (i ? 0 : j.s < 0 ? gira(m, j, 86.5 * T + 2, 1) : j.y > 11 * T && j.piso ? DER : 0), hasta: (m) => m.farol.de >= 0 },
      { bot: (m, j, i) => (i ? 0 : gira(m, j, 86.5 * T + 2, -1)), hasta: (m) => m.jugadores[0].s < 0 && m.jugadores[0].y < 5 * T },
      { bot: (m, j, i) => (j.x > 92 * T ? (j.s < 0 ? pulso(m, ACCION) | DER : pasar(m, j, 102 * T + i * 13)) : j.s < 0 ? DER : gira(m, j, 78 * T, -1)),
        hasta: (m) => m.jugadores.every((j) => j.dentro || (j.s > 0 && j.piso && j.x > 92 * T)) }, fin];
  })()),
};
export default planes;
