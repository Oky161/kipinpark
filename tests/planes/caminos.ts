// Planes de bots del mundo "Caminos".
import { DER, SALTAR, T } from '../../game/src/sim/mundo';
import { avanzar, Bot, cazar, fin, hacia, ir, llegar, lugar, Planes, pulso, sostener, ventilador } from '../bots';

/** Nivel 18: sube a la plataforma cuando está de este lado y baja cuando llega al otro. */
const cruzar: Bot = (m, j) => {
  const p = m.plataformas[0];
  if (j.x > 39 * T) return j.x < 46 * T + 8 ? DER : 0;
  if (j.x + j.w < 25 * T - 2) return ir(m, j, 1);
  if (j.x + j.w <= 25 * T + 4) return p.x === p.desde && p.x + p.w - j.x > 20 && p.pausa < 40 ? DER : 0;
  if (p.x === p.hasta) return DER;
  const salta = m.farol.de < 0 && Math.abs(m.farol.x - j.x) < 16 ? pulso(m, SALTAR) : 0;
  return salta | (j.x < p.x + 6 ? DER : 0);
};

const planes: Planes = {
  '04-pisos-timidos': [{
    bot: (m, j, i) => (i < Math.ceil(m.jugadores.length / 2) ? (j.x < 10 * T + i * 13 ? DER : 0) : j.x < 21 * T + i * 13 - 80 || !m.botones[1].activo
      ? (m.compuertas[0].abierta || j.x < 14 * T ? DER : 0) : 0),
    hasta: (m) => m.botones[1].activo },
    { bot: (m, j) => sostener(m, j, 22 * T + 2), hasta: (m) => m.jugadores.every((j) => j.x + j.w > 16 * T) }, fin],
  // Se puede morir en el camino.
  '17-puntos-de-control': [
    { bot: (m, j, i) => (!m.bichos.length ? llegar(m, j, lugar(52, i)) : i < m.jugadores.length - 1 ? 0 : j.x > 34 * T ? cazar(m, j) : ir(m, j, 1)),
      hasta: (m) => m.compuertas[0].abierta }, fin],
  // Caminar en el lugar y dejar que la cinta lleve el bloque.
  '09-contra-la-corriente': [
    { bot: (_m, j, i) => (j.x < lugar(14, i) + 4 ? DER : 0), hasta: (m) => m.compuertas[0].abierta },
    { bot: (m, j) => (j.x < 45 * T ? ir(m, j, 1) : DER), hasta: (m) => m.compuertas[1].abierta }, fin],
  // El primero sostiene el botón, los demás cruzan y después lo buscan.
  '10-el-transbordador': [
    { bot: (m, j, i) => (i ? (m.botones[0].activo ? 0 : hacia(j, lugar(18, i - 1))) : m.jugadores.slice(1).every((q) => q.x >= 18 * T)
      ? hacia(j, T + 2) : 0), hasta: (m) => m.plataformas[0].x === m.plataformas[0].hasta },
    { bot: (_m, j, i) => (i ? hacia(j, lugar(37, i - 1)) : 0), hasta: (m) => m.jugadores.slice(1).every((j) => j.x > 37 * T) },
    { bot: (m, j, i) => {
      const p = m.plataformas[0], a = m.jugadores[0];
      if (!i) return a.x > 17 * T + 4 ? (p.x === p.hasta ? DER : j.x < 20 * T ? DER : 0) : p.x === p.desde ? DER : hacia(j, 16 * T);
      return i === m.jugadores.length - 1 && a.x >= 19 * T ? hacia(j, 43 * T + 2) : 0;
    }, hasta: (m) => m.jugadores[0].x > 36 * T },
    { bot: (m, j, i) => (j.y > 8 * T && j.x + j.w <= 50 * T && j.x + j.w > 49 * T && m.plataformas[1].y !== m.plataformas[1].desde ? 0
      : avanzar(m, j, i)), hasta: (m) => m.fase === 'victoria' }],
  '22-ventiladores': [...ventilador(10, 22, 19), fin],
  // Cruzan en tandas y uno corre a apagar el cañón.
  '18-cruce-largo': [
    { bot: (m, j, i) => cruzar(m, j, i), hasta: (m) => m.jugadores.every((j) => !j.muerto && j.x > 39 * T) && m.farol.de > 0 },
    { bot: (m, j) => (j === [...m.jugadores].sort((a, b) => b.x - a.x)[0] ? llegar(m, j, 59 * T + 2) : 0), hasta: (m) => m.botones[0].activo }, fin],
};
export default planes;
