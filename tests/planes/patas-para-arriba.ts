// Planes de bots del mundo "Patas para arriba".
import { ACCION, DER, ENTRAR, IZQ, SALTAR, T } from '../../game/src/sim/mundo';
import { avanzar, bajarse, Etapa, fin, hacia, ir, pasar, Planes, pulso } from '../bots';

/** Con la tecla que da vuelta a todos: se juntan en fila hasta `x` y el primero gira al equipo hacia `s`. */
const junto = (x: number, s: 1 | -1): Etapa => ({ bot: (m, j) => {
  const fila = [...m.jugadores].sort((a, b) => a.x - b.x || a.id - b.id), i = fila.indexOf(j);
  const lugarDe = (k: number) => x - (m.jugadores.length - 1 - k) * 13;
  if (Math.abs(j.x - lugarDe(i)) > 2) return hacia(j, lugarDe(i));
  return !i && fila.every((q, k) => q.piso && Math.abs(q.x - lugarDe(k)) < 3) ? pulso(m, ACCION) : 0;
}, hasta: (m) => m.jugadores.every((j) => j.s === s && j.piso) });

const planes: Planes = {
  '50-cuesta-arriba': [
    { bot: (_m, j) => (j.x < 40 * T ? DER : 0), hasta: (m) => m.botones[0].activo },
    { bot: () => DER, hasta: (m) => m.botones[1].activo }, fin],
  '52-por-el-techo': [
    { bot: (m, j, i) => (i ? !m.botones[1].activo ? 0 : j.x < 13 * T ? pasar(m, j, 15 * T) : j.s < 0 || j.x < 31 * T ? DER : hacia(j, 33 * T + 8)
      : pasar(m, j, 11 * T + 8)), hasta: (m) => m.botones[2].activo },
    { bot: (_m, j) => (j.x < 72 * T ? DER : 0), hasta: (m) => m.botones[0].activo }, fin],
  '54-el-iman': [
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? hacia(j, 25 * T + 8) : 0), hasta: (m) => m.botones[0].activo },
    { bot: (m, j) => (m.poder(j) ? hacia(j, 40 * T + 8) : j.x < 30 * T ? DER : 0), hasta: (m) => m.puentes[0].firme },
    { bot: (m, j, i) => (m.poder(j) ? hacia(j, 40 * T + 8) : hacia(j, 52 * T - (m.jugadores.length - 1 - i) * 13)), hasta: (m) => m.botones[2].activo
      && m.jugadores.every((j) => m.poder(j) || j.x > 46 * T - 8) },
    { bot: (m, j) => (!m.poder(j) ? avanzar(m, j, 0) : j.x > 56 * T ? pulso(m, ENTRAR) : DER), hasta: (m) => !m.jugadores.some((j) => m.poder(j)) }, fin],
  '53-unos-arriba-otros-abajo': [
    { bot: (_m, j) => (j.x < 27 * T ? DER : 0), hasta: (m) => m.jugadores.every((j) => j.x > 25 * T && j.piso && j.s > 0) },
    { bot: (m, j, i) => { // el último va por el techo
      const n = m.jugadores.length;
      if (i < n - 1) return bajarse(m, j);
      return j.s < 0 ? hacia(j, 48 * T + 8) : Math.abs(j.x - 34 * T - 2) < 24 ? hacia(j, 34 * T + 2) | pulso(m, SALTAR) : pasar(m, j, 34 * T + 2);
    }, hasta: (m) => m.botones[0].activo },
    { bot: (m, _j, i) => (i < m.jugadores.length - 1 ? DER : 0), hasta: (m) => m.jugadores.slice(0, -1).every((j) => j.x > 53 * T) },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? DER : i ? (j.x < 60 * T ? DER : 0) : hacia(j, 57 * T + 8)),
      hasta: (m) => m.jugadores[m.jugadores.length - 1].x > 60 * T }, fin],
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
      if (j.y + j.h <= 8 * T + 1 || j.x > 18 * T) return hacia(j, x) | ((j.x > 15 * T && j.x < 18 * T) || (j.x > 22 * T && j.x < 25 * T)
        ? pulso(m, SALTAR) : 0);
      return !j.piso ? 0 : j.x > 12 * T + 3 ? IZQ : j.x > 11.5 * T ? pulso(m, SALTAR) : DER;
    }, hasta: (m) => m.jugadores.every((j) => j.x > 25 * T && j.piso) },
    { bot: () => DER, hasta: (m) => m.botones[1].activo }, fin],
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
};
export default planes;
