// Planes de bots del mundo "Peligros".
import { DER, BAJAR, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { vidrioAlFinal, acompanan, avanzar, bajoVidrio, cazar, escalar, fin, hacia, ir, llegar, montar, pasar, Planes, pulso, rayos, saltarBicho } from '../bots';

const pies = (j: { y: number; h: number }) => j.y + j.h;
const todos = (m: Mundo, si: (j: Jugador) => boolean) => m.jugadores.every(si);
const ultimo = (m: Mundo) => m.jugadores[m.jugadores.length - 1];
/** Se da vuelta para ese lado, si no lo está. */
const mira = (j: Jugador, tecla: number) => (j.dir > 0 === (tecla === DER) ? 0 : tecla);
/** Nivel 33: pasa por arriba de la caja, con otro de escalón, y baja a la cinta. */
const alPozo = (m: Mundo, j: Jugador): number => {
  const b = m.bloques[0], escalon = m.jugadores[m.jugadores.length - 2];
  if (j.x + j.w > b.x && pies(j) <= b.y || j.x > b.x + 4) return DER;
  return pies(j) <= escalon.y && j.x > escalon.x - 10 ? DER | pulso(m, SALTAR) : montar(m, j, escalon);
};
/** Nivel 33: en la cinta, contra la caja: que no lo lleve a él ni a ella. */
const frena = (m: Mundo, j: Jugador) => (m.bloques[0].x >= 15 * T ? IZQ : hacia(j, 16 * T + 4));
/** Nivel 33: de la caja a la repisa. */
const porEscalon = (m: Mundo, j: Jugador): number => {
  const b = m.bloques[0];
  if (pies(j) <= 7 * T && j.x > 17 * T) return avanzar(m, j, 0);
  // Quien frenaba sube primero al tope que apareció, y de ahí a la caja.
  if (!j.piso && j.dir < 0) return IZQ;
  if (j.x >= b.x + b.w - 2 && pies(j) > b.y) return j.piso && pies(j) === 9 * T ? IZQ | pulso(m, SALTAR) : j.x < 17 * T ? DER | pulso(m, SALTAR) : 0;
  if (pies(j) <= b.y && j.x + j.w > b.x && j.piso) return DER | (j.x > b.x + b.w - 3 ? pulso(m, SALTAR) : 0);
  // Entre la caja y la pared no hay de dónde subir: vuelve.
  if (pies(j) > 9 * T) return IZQ | pulso(m, SALTAR);
  return DER | (j.x >= Math.min(b.x - j.w, 15 * T - 3) ? pulso(m, SALTAR) : 0);
};
/** Nivel 25: por el piso fino, encima del fantasma, y al túnel. */
const porArriba = (m: Mundo, j: Jugador): number | null => {
  const x = 7 * T + 8;
  if (j.x > 15 * T - 2) return null;
  if (j.piso && pies(j) === 10 * T) return Math.abs(j.x - x) < 6 ? pulso(m, SALTAR) : hacia(j, x);
  if (j.piso && pies(j) === 9 * T && j.x >= 8 * T) return DER | pulso(m, SALTAR);
  return j.piso || pies(j) <= 8 * T || j.x >= 8 * T ? DER : 0;
};
/** Nivel 68: cuántos hay en el túnel más cerca de la caja. */
const bajo = (m: Mundo, j: Jugador) => m.jugadores.filter((q) => q !== j && pies(q) > 9 * T && q.x > j.x).length;
/** Nivel 68: camina con los demás y se da vuelta hacia el tiro que lo alcanza. */
const cubre = (m: Mundo, j: Jugador, tecla = 0) => (m.tiros.some((t) => t.dir > 0 && t.x < j.x && j.x - t.x < 32) ? mira(j, IZQ) : DER | pulso(m, tecla));
/** Nivel 69: lugar de cada uno en el medio de la sala. */
const enMedio = (i: number) => (i ? 18 * T + 1 + (i - 1) * 13 : 14 * T);
/** Nivel 69: miran al de la lámpara. Al del portal lo frena el de la punta cuando ya salió del túnel. Siendo dos, el otro va hasta la punta y los frena desde ahí hasta que lo alcanzan. */
const cuida = (m: Mundo, j: Jugador, i: number) => {
  const b = m.fantasmas[1];
  return mira(j, i > 1 && i === m.jugadores.length - 1 && b.x <= 25 * T ? DER : IZQ);
};
/** Nivel 69: sube al piso fino por el escalón más cercano y sigue por ahí hasta el final. */
const porElPuente = (m: Mundo, j: Jugador, s: 1 | -1): number => {
  const va = s > 0 ? DER : IZQ, alto = pies(j), centro = j.x + 6;
  if (alto <= 8 * T || centro < 9 * T || centro > 29 * T) return va;
  // Los escalones: a la izquierda, en el medio y a la derecha.
  const e = [10, 16, 28].filter((c) => c < 28 || centro > 25 * T).map((c) => c * T).sort((a, b) => Math.abs(a - centro) - Math.abs(b - centro))[0], d = e - centro;
  if (j.piso && alto === 10 * T) return Math.abs(d) < 8 ? pulso(m, SALTAR) : d > 0 ? DER : IZQ;
  // Desde el del medio se sube derecho.
  return e === 16 * T || j.vy < 0 && alto > 9 * T ? j.piso ? pulso(m, SALTAR) : 0 : va | (j.piso ? pulso(m, SALTAR) : 0);
};

const planes: Planes = {
  // Uno limpia los bichos, dos alcanzan la semilla alta.
  '07-la-ronda': acompanan([
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? cazar(m, j) : 0), hasta: (m) => !m.bichos.length },
    escalar(29, (m) => !m.semillas.some((q) => q.y < 8 * T), { meta: 30 * T + 2, junta: true }), fin]),
  // Detrás del bloque; después uno corre a apagar el último cañón.
  '08-detras-del-escudo': [
    { bot: () => DER, hasta: (m) => m.bloques[0].x + m.bloques[0].w === 42 * T },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? (j.piso && j.x > 52 * T && j.x < 54.5 * T && m.tiros.some((t) => t.x > 54 * T && t.x < 60 * T) ? 0 : llegar(m, j, 60 * T + 2)) : j.x < 45 * T + i * 13 ? ir(m, j, 1) : 0),
      hasta: (m) => m.botones[1].activo && !m.tiros.length }, fin],
  // Uno sube al botón por los hombros de otro, espera a que se crucen y suelta con el gomoso de este lado.
  '20-gomosos-y-erizos': [
    { bot: (m, j, i) => (!i ? hacia(j, 4 * T + 1) : i > 1 ? 0 : pies(j) <= 8 * T && j.x < 4 * T ? hacia(j, 2 * T + 6) : pies(j) <= m.jugadores[0].y && j.x < 6 * T ? IZQ | pulso(m, SALTAR) : m.jugadores[0].x < 5 * T ? montar(m, j, m.jugadores[0]) : 0),
      hasta: (m) => m.jugadores[1].piso && pies(m.jugadores[1]) === 8 * T && m.jugadores[1].x < 3 * T },
    { bot: (_m, j, i) => (i === 1 ? hacia(j, 2 * T + 6) : 0), hasta: (m) => m.compuertas[0].abierta && m.bichos.every((b) => (b.clase === 1 ? b.x + b.w < 22 * T - 2 : b.x > 23 * T + 2)) },
    { bot: (m, j, i) => (pies(j) === 8 * T && j.x < 5 * T ? DER : saltarBicho(17, 22, true)(m, j, i)), hasta: (m) => m.jugadores.every((j) => j.piso && pies(j) === 7 * T) }, vidrioAlFinal, fin],
  '24-rayos': [{ bot: rayos((m, j, i) => (i ? (j.x < 42 * T + i * 13 ? ir(m, j, 1) : 0) : llegar(m, j, 33 * T + 6))),
    hasta: (m) => m.jugadores.slice(1).every((j) => j.x > 42 * T) },
    { bot: rayos((m, j, i) => (i ? (i === 1 ? hacia(j, 42 * T + 6) : 0) : m.jugadores[1].x < 43 * T ? DER : 0)), hasta: (m) => m.jugadores[0].x > 39 * T },
    { bot: rayos((m, j, i) => (j.x < 41 * T + i * 13 ? ir(m, j, 1) : 0)), hasta: (m) => m.jugadores.every((j) => j.x > 40 * T) },
    escalar(52, (m) => m.farol.de >= 0),
    // De a uno por el último rayo.
    { bot: rayos((m, j, i) => (j.x > 55 * T && j.x < 58 * T && m.jugadores.some((q) => q !== j && !q.dentro && q.x > j.x && q.x < 59 * T) ? 0 : avanzar(m, j, i))), hasta: fin.hasta }],
  // Uno pasa por arriba de la caja, baja a la cinta y la frena; otro sube por ella y aprieta el botón que tapa la calavera.
  '33-no-tocar': [
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? alPozo(m, j) : i === m.jugadores.length - 2 ? hacia(j, m.bloques[0].x - 13) : 0),
      hasta: (m) => ultimo(m).x >= 15 * T && pies(ultimo(m)) === 10 * T },
    { bot: (m, j, i) => (j === ultimo(m) ? frena(m, j) : i === m.jugadores.length - 2 && m.bloques[0].x < 15 * T ? DER : 0), hasta: (m) => pies(m.bloques[0]) === 10 * T },
    { bot: (m, j, i) => (j === ultimo(m) ? frena(m, j) : i === m.jugadores.length - 2 ? porEscalon(m, j) : 0), hasta: (m) => m.puentes[0].firme },
    { bot: porEscalon, hasta: (m) => m.farol.de >= 0 || m.jugadores.every((j) => j.piso && j.x > 25 * T) }, vidrioAlFinal, fin],
  // Mirándolo no sale del túnel: le dan la espalda todos, uno lo frena cuando ya salió y pasan por arriba. A ese lo cuidan desde el otro lado.
  '25-no-le-des-la-espalda': [
    { bot: (_m, j, i) => hacia(j, T + 4 + i * 13) || mira(j, IZQ), hasta: (m) => m.fantasmas[0].x < 12 * T },
    { bot: (m, j, i) => (i ? porArriba(m, j) ?? pasar(m, j, 28 * T + 2 + (i - 1) * 13) : mira(j, DER)),
      hasta: (m) => m.jugadores.slice(1).every((j, i) => j.piso && Math.abs(j.x - 28 * T - 2 - i * 13) < 3) },
    { bot: (m, j, i) => (i ? mira(j, IZQ) : m.fantasmas[0].quieto && m.jugadores[1].dir < 0 ? porArriba(m, j) ?? ir(m, j, 1) : 0), hasta: (m) => m.jugadores[0].x > 26 * T },
    // Mientras busca la lámpara y abre, los que sostienen el vidrio lo siguen mirando.
    { bot: (m, j, i) => (i ? pasar(m, j, 31 * T + 2 + (i - 1) * 13) || mira(j, IZQ) : pasar(m, j, m.farol.de < 0 ? m.farol.x - 1 : m.portal.x + 2) | (Math.abs(j.x - m.farol.x) < 8 ? pulso(m, SALTAR) : 0)), hasta: (m) => m.abierto }, fin],
  // La caja tapa los tiros de adelante, así que el escudo va atrás: baja primero, y cuando viene un tiro se da vuelta.
  '68-entre-dos-fuegos': [
    { bot: (m, j) => (j !== ultimo(m) ? 0 : pies(j) > 8 * T ? mira(j, IZQ) : j.x < 9 * T + 8 || !m.tiros.some((t) => t.dir > 0 && t.x > 7 * T && t.x < 11 * T) ? DER : 0), hasta: (m) => pies(ultimo(m)) === 10 * T },
    { bot: (m, j, i) => (j === ultimo(m) ? hacia(j, 10 * T + 1, 0) || mira(j, IZQ) : pies(j) > 9 * T ? hacia(j, m.bloques[0].x - 13 - 13 * bajo(m, j)) : i === m.jugadores.length - 2 || pies(m.jugadores[i + 1]) > 9 * T && m.jugadores[i + 1].x > 12 * T ? pasar(m, j, 12 * T) : 0),
      hasta: (m) => todos(m, (j) => pies(j) === 10 * T) },
    { bot: (m, j) => (j === ultimo(m) ? cubre(m, j) : DER), hasta: (m) => m.bloques[0].x + m.bloques[0].w === 31 * T },
    { bot: (m, j) => (pies(j) <= 8 * T ? avanzar(m, j, 0) : j !== ultimo(m) ? DER | pulso(m, SALTAR) : m.jugadores.some((q) => q !== j && pies(q) > 8 * T) ? mira(j, IZQ) : cubre(m, j, SALTAR)), hasta: fin.hasta }],
  // Le dan la espalda al de la lámpara para que salga; mientras uno la busca, los demás miran para ahí y sale el del portal. Pasan por arriba y, del otro lado, uno los frena a los dos.
  '69-uno-para-cada-lado': [
    { bot: (_m, j, i) => hacia(j, enMedio(i)) || mira(j, DER), hasta: (m) => m.fantasmas[0].x > 11 * T + 8 },
    // Siendo dos, uno pasa por arriba del fantasma de la derecha y desde ahí frena a los dos; vuelve al botón cuando el otro ya está al lado de la lámpara.
    { bot: (_m, j, i) => (i && hacia(j, 16 * T - 6, 1)) || mira(j, IZQ), hasta: (m) => m.jugadores.length > 2 || m.fantasmas[1].x <= 25 * T },
    { bot: (m, j, i) => (i ? mira(j, DER) || porElPuente(m, j, 1) | (pies(j) <= 8 * T && Math.abs(j.x - m.fantasmas[1].x + 16) < 8 ? SALTAR : 0) : mira(j, IZQ)), hasta: (m) => m.jugadores.length > 2 || m.jugadores[1].x + 6 > m.fantasmas[1].x + m.fantasmas[1].w / 2 + 2 },
    { bot: (m, j, i) => (i ? mira(j, IZQ) : j.x > 5 * T ? porElPuente(m, j, -1) : 0), hasta: (m) => m.jugadores.length > 2 || m.jugadores[0].x <= 5 * T },
    { bot: (m, j, i) => (i ? (j.x > 19 * T ? porElPuente(m, j, -1) : pies(j) < 9 * T ? pulso(m, BAJAR) : 0) : m.botones[0].activo ? IZQ : mira(j, DER)), hasta: (m) => m.jugadores.length > 2 || m.farol.de >= 0 },
    { bot: (m, j, i) => (i ? cuida(m, j, i) : j.x > 9 * T ? porElPuente(m, j, -1) : IZQ), hasta: (m) => m.farol.de >= 0 && (m.jugadores.length < 3 || m.fantasmas[1].x <= 25 * T) },
    { bot: (m, j, i) => (!i ? (m.jugadores.length < 3 && j.x > 7 * T && j.x < 9 * T && m.jugadores[1].x < 30 * T ? 0 : porElPuente(m, j, 1)) : m.jugadores.length > 2 ? cuida(m, j, i) : j.x >= 30 * T && m.jugadores[0].x < 28 * T ? mira(j, IZQ) : porElPuente(m, j, 1)), hasta: (m) => m.jugadores[0].x >= 35 * T },
    { bot: (m, j, i) => (!i && m.jugadores.length > 2 ? mira(j, IZQ) : j.x > 35 * T ? hacia(j, 39 * T) : porElPuente(m, j, 1)), hasta: (m) => todos(m, (j) => j.piso && j.x > 28 * T) }, fin],
};
export default planes;
