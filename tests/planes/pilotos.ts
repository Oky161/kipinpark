// Planes de bots del mundo "Pilotos": niveles a prueba.
import { DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { alVidrio, avanzar, Bot, encima, escalar, fin, hacia, ir, llegar, lugar, montar, pasar, Planes, pulso, sostener } from '../bots';

const pies = (j: Jugador) => j.y + j.h;

/** Nivel 118: ¿hace falta soplar para que quien vuela quede cerca de `alto`? */
const soplar = (j: Jugador, alto: number) => pies(j) + j.vy * 10 > alto;
/** El que está cruzando: lo sostienen a media altura, y arriba si le toca agarrar la lámpara. */
const altura = (m: Mundo, j: Jugador) => (m.farol.de < 0 && j.x > 16 * T && j.x < 20 * T ? 96 : 130);
const volando = (j: Jugador) => j.x + j.w > 13 * T && j.x < 25 * T;

/** Nivel 119: el ascensor mide seis; con más, los dos primeros van arriba de otros. */
const puesto = (m: Mundo, i: number) => {
  const n = m.jugadores.length, arriba = Math.max(0, n - 6), k = i - arriba;
  return { x: 10 * T + 1 + (i < arriba ? i + 2 : i === n - 1 ? 5 : k) * 13, sobre: i < arriba ? m.jugadores[arriba + i + 2] : null };
};
/** Camina por un hueco y salta la calavera justo antes de tocarla. */
const andar = (m: Mundo, j: Jugador, s: 1 | -1): number => {
  const cerca = m.prohibidos.some((p) => { const d = s > 0 ? p.x - j.x - j.w : j.x - p.x - p.w; return d >= 0 && d < 7 && p.y < pies(j) && p.y > j.y; });
  return (s > 0 ? DER : IZQ) | (cerca && j.piso ? pulso(m, SALTAR) : 0);
};
/** Los huecos: dónde está el piso y qué hay de cada lado. */
const HUECOS = [20, 15, 7].map((f) => f * T);
const viaje: Bot = (m, j, i) => {
  const a = m.ascensores[0], n = m.jugadores.length, { x, sobre } = puesto(m, i), izq = i === Math.max(0, n - 6), punta = izq || i === n - 1;
  if (sobre && pies(j) === a.y && sobre.piso && Math.abs(sobre.x - puesto(m, m.jugadores.indexOf(sobre)).x) < 2) return montar(m, j, sobre);
  if (j.x < 10 * T - 12 && a.y === a.base) return pasar(m, j, x);
  // Un salto empezado en un hueco se termina, aunque ya haya juntado lo que buscaba.
  if (!j.piso && (j.x + j.w <= 10 * T || j.x >= 15 * T)) return j.dir > 0 ? DER : IZQ;
  const piso = HUECOS.find((h) => pies(j) <= h && pies(j) > h - 34), s = izq ? -1 : 1;
  if (punta && piso !== undefined) {
    const queda = (q: { x: number; y: number }) => q.y > piso - 3 * T && q.y < piso && (izq ? q.x < 10 * T : q.x >= 15 * T);
    if (m.semillas.some(queda) || (m.farol.de < 0 && queda(m.farol))) return andar(m, j, s);
  }
  if (j.x + j.w <= 10 * T || j.x >= 15 * T) return andar(m, j, j.x < x ? 1 : -1);
  // Antes del rayo, uno salta en el lugar para frenar la subida hasta que se apague.
  const t = m.tick % (m.rayos[0].prendido + m.rayos[0].apagado);
  if (izq && a.y < 14.5 * T && a.y > 13.6 * T && t > 100) return pulso(m, SALTAR);
  return hacia(j, x);
};

/** Nivel 120: cruza los pisos que se rompen sin parar, cuando le va a dar el tiempo en todos. */
const cruza = (m: Mundo, j: Jugador, s: 1 | -1): number => {
  const borde = s > 0 ? j.x + j.w >= 17 * T - 2 && j.x < 17 * T : j.x <= 31 * T + 6 && j.x + j.w > 31 * T;
  if (borde) {
    const dan = m.pisos.every((p) => {
      const llega = s > 0 ? p.x - j.x - j.w : j.x - p.x - T;
      return !p.t || p.t + llega >= 274 || p.t + llega + T + j.w < 44;
    });
    if (!dan) return 0;
  }
  return s > 0 ? DER : IZQ;
};
const cruzando = (j: Jugador) => j.x + j.w > 17 * T - 3 && j.x < 31 * T + 3;

/** Nivel 198: los que se quedan primero; los demás son la otra mitad. */
const media = (m: Mundo) => Math.ceil(m.jugadores.length / 2);
const en198 = (m: Mundo, primeros: boolean, si: (j: Jugador, k: number) => boolean) => m.jugadores.every((j, i) => i < media(m) !== primeros || si(j, primeros ? i : i - media(m)));

const planes: Planes = {
  // Una mitad sostiene, la otra pasa y le devuelve el favor. Después una torre, y una caja que deja la última puerta abierta.
  '198-mitad-y-mitad': [
    { bot: (m, j, i) => (i < media(m) ? pasar(m, j, lugar(10, i)) : m.compuertas[0].abierta || j.x > 18 * T ? pasar(m, j, lugar(24, i - media(m))) : pasar(m, j, 17 * T - 14 - (i - media(m)) * 13)),
      hasta: (m) => en198(m, false, (j, k) => j.piso && Math.abs(j.x - lugar(24, k)) < 3) },
    { bot: (m, j, i) => (i < media(m) ? DER : 0), hasta: (m) => en198(m, true, (j) => j.x > 19 * T) },
    { bot: (m, j, i) => (i >= media(m) ? pasar(m, j, lugar(34, i - media(m))) : m.puentes[0].firme || j.x > 42 * T ? pasar(m, j, lugar(53, i)) : pasar(m, j, 41 * T - 12 - i * 13)),
      hasta: (m) => en198(m, true, (j, k) => j.piso && Math.abs(j.x - lugar(53, k)) < 3) },
    { bot: (m, j, i) => (i < media(m) ? 0 : pasar(m, j, 50 * T + 8 + (i - media(m)) * 13)), hasta: (m) => m.jugadores.every((j) => j.x > 49.4 * T && j.piso) },
    escalar(76, (m) => m.compuertas[2].abierta, { meta: 85 * T + 4, lejos: true }),
    { bot: (m, j) => sostener(m, j, 85 * T + 4), hasta: (m) => m.jugadores.every((j) => j.x > 77 * T) },
    { bot: (m, j, i) => (i < media(m) ? (m.jugadores.length > 6 || en198(m, false, (q) => q.x > 96 * T) ? pasar(m, j, lugar(92, i)) : pasar(m, j, 88 * T - i * 13)) : m.compuertas[1].abierta || j.x > 100 * T ? DER : pasar(m, j, 99 * T - 14 - (i - media(m)) * 13)), hasta: (m) => m.botones.some((b) => b.fijo && b.activo) },
    escalar(126, (m) => m.farol.de >= 0, { lejos: true }), fin],
  // Uno sostiene a los demás, que cruzan de a uno; después lo sostienen a él.
  '118-sostener-en-el-aire': [
    { bot: (m, j, i) => {
      const va = m.jugadores.find((q, k) => k && (q.x < 28 * T || !q.piso)) ?? m.jugadores[1];
      if (!i) return m.jugadores.slice(1).every((q) => q.x < 9 * T) && j.x < 8 * T ? pasar(m, j, 164) : hacia(j, volando(va) && !soplar(va, altura(m, va)) ? 164 : 166, 0);
      if (j.x >= 25 * T) return hacia(j, 28 * T + 13 * (m.jugadores.length - 1 - i), 0);
      if (j !== va) return alVidrio(m, j, 3 * T + 2 + (i - 1) * 13);
      return volando(j) ? DER : pasar(m, j, 13 * T);
    }, hasta: (m) => m.jugadores.slice(1).every((j) => j.piso && j.x >= 28 * T) },
    { bot: (m, j, i) => {
      const va = m.jugadores[0], ultimo = m.jugadores.length - 1;
      if (i && i !== ultimo) return hacia(j, 28 * T + 13 * (ultimo - i));
      if (i) return hacia(j, va.x < 25 * T && (!volando(va) || soplar(va, altura(m, va))) ? 28 * T - 2 : 28 * T, 0);
      return j.x >= 25 * T || m.botones[1].activo || volando(j) ? DER : hacia(j, 165);
    }, hasta: (m) => m.jugadores[0].x > 25 * T && m.jugadores[0].piso }, fin],
  '119-ascensor-apretado': [{ bot: viaje, hasta: (m) => m.ascensores[0].trabado }, fin],
  // Uno sostiene la puerta de cada lado. A la vuelta, igual: el último pasa cuando ya hay alguien adentro.
  '120-lampara-caliente': [
    { bot: (m, j, i) => {
      if (!i) return j.x < 14 * T && !(m.botones[1].activo && m.jugadores[1].x > 31 * T) ? pasar(m, j, 11 * T + 2) : cruza(m, j, 1);
      if (j.x < 15 * T) return ir(m, j, 1);
      if (cruzando(j) || j.x < 31 * T) return cruza(m, j, 1);
      return i === 1 && m.jugadores[0].x < 15 * T ? hacia(j, 32 * T + 4) : hacia(j, 35 * T + i * 13);
    }, hasta: (m) => m.jugadores.every((j) => j.x > 32 * T) },
    escalar(45, (m) => m.farol.de >= 0),
    { bot: (m, j, i) => {
      const ultimo = [...m.jugadores].sort((a, b) => b.x - a.x)[0], adentro = m.jugadores.filter((q) => q.x + q.w < 14 * T);
      if (j.x < 14 * T) {
        if (m.jugadores.every((q) => q.x < 14 * T)) return avanzar(m, j, i);
        const [primero] = [...adentro].sort((a, b) => b.x - a.x || a.id - b.id);
        return j === primero && adentro.length > 1 || adentro.length === 1 ? hacia(j, 11 * T + 2) : j.id === m.farol.de && !m.abierto ? pasar(m, j, 9 * T + 2) : hacia(j, 2 * T + i * 13);
      }
      if (j === ultimo && adentro.length < m.jugadores.length - 1) return hacia(j, 33 * T + 8);
      // En fila, sin subirse arriba de otro: caerían dos juntos en los pisos frágiles.
      if (j.x > 31 * T - 4 && j.x < 43 * T && m.jugadores.some((q) => encima(j, q))) return DER;
      if (j.x > 31 * T + 2) return m.jugadores.some((q) => q !== j && q.x < j.x && j.x - q.x < 15 && q.x > 30 * T) ? 0 : hacia(j, 31 * T + 2, 0) || cruza(m, j, -1);
      return cruza(m, j, -1);
    }, hasta: fin.hasta }],
};
export default planes;
