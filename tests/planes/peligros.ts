// Planes de bots del mundo "Peligros".
import { DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { acompanan, avanzar, Bot, cazar, Etapa, fin, hacia, ir, llegar, lugar, montar, nada, pasar, Planes, pulso, rayos, saltarBicho, escalar } from '../bots';

/** Nivel 68: de un cañón al otro. El primero cubre adelante; el segundo se queda contra el cañón de atrás hasta que pasan todos y cierra la fila. */
const fuegos = (canon: number, boton: number): Etapa[] => {
  const boca = (canon + 1) * T;
  const papel = (m: Mundo, i: number) => { const n = m.jugadores.length; return i === n - 1 ? 'primero' : i === n - 2 ? 'ultimo' : 'medio'; };
  // Se da vuelta hacia el cañón de atrás.
  const cubre = (j: Jugador) => (j.dir > 0 ? IZQ : 0);
  /** Lugar en la fila, contando desde el que va adelante. */
  const puesto = (m: Mundo, i: number) => { const n = m.jugadores.length; return i === n - 1 ? 0 : i === n - 2 ? n - 1 : n - 2 - i; };
  /** Sin saltar los tiros: de eso se encarga el escudo. */
  // El de adelante salta el pozo recién frenado un tiro, para no dejar pasar al que sigue.
  const sigue = rayos((m, j, i) => (m.nivel.mapa[10][Math.floor((j.x + j.w + 3) / T)] !== '.' || !j.piso ? DER
    : papel(m, i) === 'primero' && m.tiros.some((t) => t.dir < 0 && t.x > j.x && t.x - j.x < 100)
      // Los demás, con el de adelante ya del otro lado: si no, le caen encima y al pozo.
      || papel(m, i) !== 'primero' && m.jugadores.some((q) => q.x > j.x && q.x - j.x < 60 && (!q.piso || q.x - j.x < 47)) ? 0 : DER | pulso(m, SALTAR)));
  const recien = (m: Mundo) => m.tick % 90 > 2 && m.tick % 90 < 18 && !m.tiros.some((t) => t.dir < 0 && t.x > boca - 20 && t.x < boca + 70);
  return [
    { bot: (m, j, i) => (j.y > 8 * T && papel(m, i) !== 'ultimo' && m.tiros.some((t) => t.dir < 0 && t.x < boca) ? 0 // los que ya venían
      : papel(m, i) === 'primero' ? pasar(m, j, boca - 13) : papel(m, i) === 'ultimo' ? (j.y > 8 * T && (!m.botones[0].activo || m.tiros.some((t) => t.dir > 0 && t.x < j.x)) ? cubre(j) : pasar(m, j, boca - 27)) : pasar(m, j, boca - 41 - (m.jugadores.length - 3 - i) * 13)),
      hasta: (m) => { const [r, f] = m.jugadores.slice(-2); return Math.abs(f.x - boca + 13) < 3 && Math.abs(r.x - boca + 27) < 3 && m.jugadores.every((j) => j.piso); } },
    { bot: (m, j, i) => {
      const f = m.jugadores[m.jugadores.length - 1], fila = boca + 8 + (m.jugadores.length - 1) * 13;
      if (papel(m, i) === 'primero') return j.x >= boca - 12 || recien(m) ? hacia(j, fila) : 0;
      if (papel(m, i) === 'ultimo') return j.y > 8 * T ? hacia(j, boca + 4) || cubre(j) : f.x > boca + 8 ? DER : 0;
      return 0;
    }, hasta: (m) => { const r = m.jugadores[m.jugadores.length - 2]; return r.piso && r.y > 8 * T && Math.abs(r.x - boca - 4) < 3 && r.dir < 0; } },
    // Los del medio saltan de a uno por encima del que cubre.
    { bot: (m, j, i) => {
      if (papel(m, i) !== 'medio') return papel(m, i) === 'primero' ? hacia(j, boca + 8 + (m.jugadores.length - 1) * 13) : cubre(j);
      const antes = m.jugadores[i + 1], meta = m.jugadores[m.jugadores.length - 1].x - puesto(m, i) * 13;
      if (papel(m, i + 1) === 'medio' && !(antes.piso && antes.y > 8 * T && antes.x > boca + 30)) return 0;
      return j.y + j.h <= 8 * T && j.piso ? j.x < boca - 14 ? DER : DER | pulso(m, SALTAR) : j.piso ? hacia(j, meta) : j.x < boca + 40 ? DER : 0;
    }, hasta: (m) => m.jugadores.every((j) => j.piso && j.y > 8 * T) },
    { bot: (m, j, i) => {
      const n = m.jugadores.length, ultimo = m.jugadores[n - 2], p = puesto(m, i);
      if (p === 0) return !j.piso || j.x - ultimo.x < (n - 1) * 13 + 44 ? sigue(m, j, i) : 0;
      const previo = m.jugadores.find((_, k) => puesto(m, k) === p - 1)!, lejos = previo.x - j.x > 14;
      if (p < n - 1) return lejos || !j.piso ? sigue(m, j, i) : 0;
      // Camina entre tiro y tiro.
      const cerca = m.tiros.some((t) => t.dir > 0 && t.x < j.x && j.x - t.x < 30) || j.x < boca + 40 && m.tick % 90 > 68;
      return j.piso && cerca ? cubre(j) : lejos || !j.piso ? sigue(m, j, i) : cubre(j);
    }, hasta: (m) => m.botones[boton].activo }];
};

/** Nivel 69: quien no tiene que moverse mira al fantasma más cercano que no mira nadie. Deciden de a uno, para no darse vuelta todos juntos. */
const vigilar = (b: Bot): Bot => (m, j, i) => {
  const hace = b(m, j, i);
  if (hace || !j.piso || m.tick % 8 !== i) return hace;
  const visto = (f: { x: number }) => m.jugadores.some((q) => q !== j && !q.dentro && (f.x - q.x) * q.dir > 0 && Math.abs(f.x - q.x) < 23 * T);
  const [f] = m.fantasmas.filter((q) => !visto(q)).sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x));
  return f && (f.x - j.x) * j.dir < 0 ? (j.dir > 0 ? IZQ : DER) : 0;
};
/** Camina hacia `s` y pasa por arriba del fantasma quieto. */
const andar = (m: Mundo, j: Jugador, s: 1 | -1) => ir(m, j, s)
  | (m.fantasmas.some((f) => (f.x - j.x) * s > 0 && Math.abs(f.x - j.x) < 22 && Math.abs(f.y - j.y) < 14) ? pulso(m, SALTAR) : 0);
/** Nivel 69: de a uno por el foso del erizo, entre los escalones `a` y `a + 5`, cuando el erizo está de este lado. */
const foso = (a: number, s: 1 | -1, lejos: (m: Mundo, i: number) => number): Bot => (m, j, i) => {
  const borde = (s > 0 ? a + 1 : a + 5) * T, d = (j.x + (s > 0 ? j.w : 0) - borde) * s, otro = 4 * T;
  // Pasan de a uno por arriba de un fantasma; quien ya pasó lo sigue mirando hasta que pasan los demás.
  const pasado = (q: Jugador, f: { x: number }) => (q.x - f.x) * s;
  const atras = m.fantasmas.some((f) => pasado(j, f) > (j.dir * s < 0 ? 37 : 42) && pasado(j, f) < 90 && m.jugadores.some((q) => pasado(q, f) <= 14 && pasado(q, f) > -60)
    && !m.jugadores.some((q) => pasado(q, f) > 14 && pasado(q, f) < pasado(j, f)));
  if (atras && j.piso && (d < 0 || d > otro + 6)) return j.dir * s > 0 ? (s > 0 ? IZQ : DER) : 0;
  const espera = m.fantasmas.some((f) => pasado(j, f) < 0 && pasado(j, f) > -30 && Math.abs(f.y - j.y) < 20
    && (m.jugadores.some((q) => q !== j && (pasado(q, f) < 36 && pasado(q, f) > 0 || !q.piso && pasado(q, f) > pasado(j, f) && pasado(q, f) < 36))
      || !m.jugadores.some((q) => q !== j && q.dir * s * pasado(q, f) < 0)));
  if (espera && j.piso && d < 0) return 0;
  // Con un fantasma en el foso no se puede pasar: se alejan sin mirarlo para que salga.
  if (d < 0 && j.piso && m.fantasmas.some((f) => (f.x - j.x) * s > 0 && f.x > a * T - (s > 0 ? 80 : 20) && f.x < (a + 6) * T + (s > 0 ? 6 : 66)))
    return d > -4 * T || j.dir * s > 0 ? (s > 0 ? IZQ : DER) : 0;
  return vigilar(cruzarFoso(a, s, lejos, borde, d, otro))(m, j, i);
};
const cruzarFoso = (a: number, s: 1 | -1, lejos: (m: Mundo, i: number) => number, borde: number, d: number, otro: number): Bot => (m, j, i) => {
  if (d >= otro + 20 || d >= otro + 6 && j.piso) return Math.abs(j.x - lejos(m, i)) < 3 ? 0 : (lejos(m, i) - j.x) * s > 0 ? andar(m, j, s) : hacia(j, lejos(m, i));
  if (d > 4 || d > -3 && !j.piso && j.vy < 0) return (s > 0 ? DER : IZQ) | pulso(m, SALTAR);
  const dentro = m.jugadores.some((q) => { const e = (q.x + (s > 0 ? q.w : 0) - borde) * s; return q !== j && e > 4 && e < otro + 20; });
  const delante = m.jugadores.filter((q) => { const e = (q.x + (s > 0 ? q.w : 0) - borde) * s; return e > d && e <= 4; }).length;
  if (delante) return d < -20 - delante * 14 ? andar(m, j, s) : 0;
  if (d < -2) return andar(m, j, s);
  const e = m.bichos.find((b) => b.x > a * T && b.x < (a + 5) * T)!, cerca = s > 0 ? e.x - borde : borde - e.x - e.w;
  return m.tick % 2 && !dentro && e.dir * s < 0 && cerca > 8 && cerca < 24 ? (s > 0 ? DER : IZQ) | SALTAR : 0;
};
/** Uno se sube a otro para alcanzar la semilla que está arriba de `x`. */
const alcanzar = (x: number, resto: Bot, base = 7): Bot => (m, j, i) => {
  const n = m.jugadores.length, k = Math.min(n - 1, base), abajo = m.jugadores[k];
  if (i === k) return hacia(j, x);
  if (i !== k - 1) return resto(m, j, i);
  const estorba = resto !== nada && m.jugadores.some((q, h) => h < k - 1 && q.x > x - 4 * T);
  return Math.abs(abajo.x - x) > 3 || estorba ? 0 : montar(m, j, abajo);
};

const planes: Planes = {
  // Uno limpia los bichos, dos alcanzan la semilla alta.
  '07-la-ronda': acompanan([
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? cazar(m, j) : 0), hasta: (m) => !m.bichos.length },
    escalar(29, (m) => !m.semillas.some((q) => q.y < 8 * T), { meta: 30 * T + 2, junta: true }), fin]),
  '20-gomosos-y-erizos': [...acompanan([{ bot: saltarBicho(13, 19, true), hasta: (m) => m.jugadores.every((j) => j.x > 19 * T) }], 14, 8),
    ...acompanan([{ bot: (m, j, i) => (j.x < 28 * T && j.y < 8 * T ? ir(m, j, 1) : j.x > 44 * T && j.y < 8.6 * T ? DER : saltarBicho(33, 44, false)(m, j, i)),
      hasta: (m) => m.jugadores.every((j) => j.x > 44 * T) }], 14, 29), escalar(57, (m) => m.farol.de >= 0, { lejos: true }), fin],
  '33-no-tocar': acompanan([{ bot: (m, j, i) => (i < Math.floor(m.jugadores.length / 2) ? 0 : j.x < 11 * T ? ir(m, j, 1) : DER),
    hasta: (m) => m.compuertas[0].abierta },
    // Los que empujaron esperan a los demás antes de las calaveras de la salida.
    { bot: (m, j) => (j.x > 33 * T ? 0 : ir(m, j, 1)), hasta: (m) => m.jugadores.every((j) => j.x > 27 * T) }, fin], 10, 7.4),
  // Detrás del bloque; después uno corre a apagar el último cañón.
  '08-detras-del-escudo': [
    { bot: () => DER, hasta: (m) => m.bloques[0].x + m.bloques[0].w === 42 * T },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? (j.piso && j.x > 52 * T && j.x < 54.5 * T && m.tiros.some((t) => t.x > 54 * T && t.x < 60 * T) ? 0 : llegar(m, j, 60 * T + 2)) : j.x < 45 * T + i * 13 ? ir(m, j, 1) : 0),
      hasta: (m) => m.botones[1].activo && !m.tiros.length }, fin],
  '24-rayos': [{ bot: rayos((m, j, i) => (i ? (j.x < 42 * T + i * 13 ? ir(m, j, 1) : 0) : llegar(m, j, 33 * T + 6))),
    hasta: (m) => m.jugadores.slice(1).every((j) => j.x > 42 * T) },
    { bot: rayos((m, j, i) => (i ? (i === 1 ? hacia(j, 42 * T + 6) : 0) : m.jugadores[1].x < 43 * T ? DER : 0)), hasta: (m) => m.jugadores[0].x > 39 * T },
    { bot: rayos((m, j, i) => (j.x < 41 * T + i * 13 ? ir(m, j, 1) : 0)), hasta: (m) => m.jugadores.every((j) => j.x > 40 * T) },
    escalar(52, (m) => m.farol.de >= 0),
    // De a uno por el último rayo.
    { bot: rayos((m, j, i) => (j.x > 55 * T && j.x < 58 * T && m.jugadores.some((q) => q !== j && !q.dentro && q.x > j.x && q.x < 59 * T) ? 0 : avanzar(m, j, i))), hasta: fin.hasta }],
  // El que mira se queda atrás.
  '25-no-le-des-la-espalda': (() => {
    const mirar = (b: Bot): Bot => (m, j, i) => {
      const f = m.fantasmas[0], ultimo = m.jugadores.reduce((p, q) => (q.x < p.x ? q : p));
      return j === ultimo && j.x - f.x < 7 * T && f.x < j.x ? (j.dir > 0 ? IZQ : 0) : b(m, j, i);
    };
    return [
      { bot: (m: Mundo, j: Jugador, i: number) => (i ? DER : j.dir > 0 ? IZQ : 0), hasta: (m: Mundo) => m.bloques[0].x + m.bloques[0].w === 29 * T },
      { bot: (m: Mundo, j: Jugador, i: number) => (j.x < 38 * T + 2 + i * 13 ? ir(m, j, 1) : i ? 0 : j.dir > 0 ? IZQ : 0),
        hasta: (m: Mundo) => m.ascensores[0].y === m.ascensores[0].tope },
      { bot: mirar(avanzar), hasta: fin.hasta }];
  })(),
  // El cañón de atrás del segundo túnel no se apaga: quien cierra la fila cubre hasta que salen todos, y sale después de un tiro.
  '68-entre-dos-fuegos': [...fuegos(12, 1), ...fuegos(52, 2), { bot: (m, j, i) => {
    if (i !== m.jugadores.length - 2) return avanzar(m, j, i);
    const salieron = m.jugadores.every((q) => q === j || q.dentro || q.y < 8 * T), tiro = m.tiros.some((t) => t.dir > 0 && t.x < j.x && j.x - t.x < 60);
    return j.y < 8 * T || !j.piso || (salieron && !tiro) ? avanzar(m, j, i) : j.dir > 0 ? IZQ : 0;
  }, hasta: fin.hasta }],
  // Van todos a la izquierda, juntan, aprietan el botón y vuelven para el otro lado.
  '69-uno-para-cada-lado': [
    { bot: foso(19, -1, (_m, i) => 13 * T + 8 + (i % 3) * 14), hasta: (m) => m.jugadores.every((j) => j.piso && j.x < 18 * T) },
    { bot: vigilar(alcanzar(15 * T + 2, (m, j, i) => pasar(m, j, lugar(6, i)))), hasta: (m) => !m.semillas.some((s) => s.x < 20 * T) },
    { bot: vigilar((m, j, i) => (m.farol.de < 0 && j.x < 8 * T ? pulso(m, SALTAR) | hacia(j, 7 * T + 2) : pasar(m, j, lugar(6, i)))), hasta: (m) => m.compuertas[0].abierta && m.farol.de > 0 },
    { bot: foso(19, 1, (_m, i) => 28 * T + i * 14), hasta: (m) => m.jugadores.every((j) => j.piso && j.x > 25 * T) },
    { bot: foso(41, 1, (_m, i) => 47 * T + 8 + i * 14), hasta: (m) => m.jugadores.every((j) => j.piso && j.x > 47 * T) },
    { bot: vigilar(alcanzar(50 * T + 2, nada, 3)), hasta: (m) => !m.semillas.length }, { bot: vigilar(avanzar), hasta: fin.hasta }],
};
export default planes;
