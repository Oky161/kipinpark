// Planes de bots del mundo "Para pensar": salas de una pantalla donde primero hay que ponerse de acuerdo.
import { trepar } from '../../game/src/bots/torre';
import { ACCION, BAJAR, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { avanzar, bajoVidrio, vidrioAlFinal, Bot, escalar, Etapa, fin, hacia, ir, pasar, Planes, puertas, pulso } from '../bots';

const pies = (j: Jugador) => j.y + j.h;
const todos = (m: Mundo, si: (j: Jugador, i: number) => boolean) => m.jugadores.every(si);
/** Nivel 128: los que se quedan apretando el primer botón. */
const quedan = (m: Mundo) => m.botones[0].pide;
const ultimo = (m: Mundo) => m.jugadores[m.jugadores.length - 1];
/** De los que cumplen, le toca al que está más cerca de `x`: suben de a uno. */
const turno = (m: Mundo, x: number, falta: (q: Jugador) => boolean) =>
  m.jugadores.filter(falta).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x) || a.id - b.id)[0];

/** Nivel 129: hasta dónde va la caja, para que el chico entre y salga. */
const HUECO = 18 * T - 21;
const enRepisa = (j: Jugador) => pies(j) <= 9 * T && j.x >= 18 * T - 2;
const cajaEn = (m: Mundo) => m.bloques[0].x + m.bloques[0].w;
/** Sube por la caja a la repisa de la derecha, saltando el hueco. */
const porLaCaja = (m: Mundo, j: Jugador): number => {
  const b = m.bloques[0];
  if (pies(j) <= b.y && j.x + j.w > b.x && j.x < 18 * T) return DER | (!j.piso || j.x + j.w >= cajaEn(m) - 3 ? SALTAR : 0);
  return pasar(m, j, b.x + 2);
};

/** Nivel 130: quién lleva cada cosa. */
const conEscudo = (m: Mundo) => m.jugadores.find((j) => j.id === m.escudos[0].de);
const conCasco = (m: Mundo) => m.jugadores.find((j) => m.poder(j) === 'romper');

/** Nivel 131: el de arriba se para en `x` y el que camina por abajo va hasta `meta`. */
const cabina = (x: number, meta: number): Etapa => ({
  bot: (m, j, i) => (j === ultimo(m) ? (j.x < meta ? ir(m, j, 1) : 0) : i ? pasar(m, j, 17 * T + i * 14) : hacia(j, x, 0)),
  hasta: (m) => ultimo(m).x >= meta });

/** Nivel 132: se juntan contra `x`, y recién con todos quietos uno aprieta. */
const girar = (x: number, s: number): Etapa[] => [
  { bot: (m, j) => hacia(j, x - 14 - 13 * m.jugadores.filter((q) => q.x > j.x || (q.x === j.x && q.id > j.id)).length),
    hasta: (m) => todos(m, (j) => j.piso && j.x + j.w < x && j.x >= x - 14 - 13 * (m.jugadores.length - 1) - 1) },
  { bot: (m, _j, i) => (i ? 0 : pulso(m, ACCION)), hasta: (m) => todos(m, (j) => j.s === s) },
  { bot: () => 0, hasta: (m) => todos(m, (j) => j.piso) }];

const planes: Planes = {
  // Uno sube por los hombros de otro y tira la caja para atrás; por ahí suben los demás.
  '125-falta-uno': [
    escalar(12, (m) => m.jugadores.some((j) => j.piso && pies(j) <= 9 * T && j.x > 12 * T + 2), { piso: 11, meta: 13 * T }),
    { bot: (m, j) => {
      const b = m.bloques[0];
      if (pies(j) > 9 * T) return pasar(m, j, 7 * T - m.jugadores.indexOf(j) * 13);
      return j.x >= b.x + b.w ? IZQ : pasar(m, j, b.x + b.w + 3);
    }, hasta: (m) => m.bloques[0].y > 9 * T },
    { bot: (m, j) => (pies(j) <= 9 * T && j.x > 12 * T ? pasar(m, j, 13 * T + m.jugadores.indexOf(j) * 13)
      : j === turno(m, 12 * T, (q) => pies(q) > 9 * T || q.x <= 12 * T) ? ir(m, j, 1) : pasar(m, j, 7 * T - m.jugadores.indexOf(j) * 13)),
      hasta: (m) => todos(m, (j) => j.piso && pies(j) <= 9 * T) },
    { bot: (m, j, i) => pasar(m, j, 25 * T + i * 13), hasta: (m) => todos(m, (j) => j.piso && j.x > 24 * T) }, bajoVidrio, fin],
  // Bajan todos menos uno, que tira la caja; con la lámpara, vuelven por ella.
  '126-abajo-esta-la-lampara': [
    { bot: (m, j, i) => {
      if (i) return pasar(m, j, 19 * T + i * 13);
      const b = m.bloques[0];
      return j.x + j.w <= b.x ? (m.jugadores.slice(1).every((q) => q.x > 18 * T) ? DER : 0) : pasar(m, j, b.x - 14);
    }, hasta: (m) => m.bloques[0].y > 9 * T },
    { bot: (m, j, i) => (i ? 0 : ir(m, j, 1)), hasta: (m) => pies(m.jugadores[0]) > 10 * T && m.jugadores[0].piso },
    escalar(24, (m) => m.farol.de >= 0, { piso: 11 }),
    { bot: (m, j, i) => (pies(j) <= 9 * T && j.x < 17 * T ? pasar(m, j, 6 * T + i * 13) : j === turno(m, 17 * T, (q) => pies(q) > 9 * T || q.x >= 17 * T - 4) ? ir(m, j, -1) : pasar(m, j, 21 * T + i * 13)),
      hasta: (m) => todos(m, (j) => j.piso && j.x < 17 * T - 4) }, {
    // El portal quedó atrás: primero llega quien trae la lámpara.
    bot: (m, j, i) => (m.abierto ? avanzar(m, j, i) : j.id === m.farol.de ? pasar(m, j, m.portal.x + 2) : 0), hasta: fin.hasta }],
  // La caja, al pozo; el botón lo sostiene uno de cada lado.
  '127-una-sola-caja': [
    { bot: (m, j) => { const b = m.bloques[0]; return j.x >= b.x + b.w ? (pies(j) < 9 * T - 1 ? DER : IZQ) : pasar(m, j, b.x + b.w + 3 + m.jugadores.indexOf(j) * 13); }, hasta: (m) => m.bloques[0].y > 9 * T },
    { bot: (m, j, i) => (m.farol.de < 0 && m.jugadores.every((q) => q === j || q.x > j.x || q.x === j.x && q.id > j.id) ? hacia(j, m.farol.x) : j.x < 7 * T && (pies(j) > 10 * T || pies(j) > 9 * T && j.x > m.bloques[0].x + 6) ? hacia(j, m.bloques[0].x + 2) | pulso(m, SALTAR) : j.x < 8 * T + 13 * m.jugadores.filter((q) => q.x < j.x).length ? ir(m, j, 1) : 0),
      hasta: (m) => m.farol.de >= 0 && todos(m, (j) => j.piso && j.x > 7 * T && pies(j) <= 9 * T) },
    { bot: puertas([[22, 25, 28]], avanzar), hasta: fin.hasta }],
  // Entran con el botón apretado y salen cuando lo sueltan. Al último le abren desde el otro lado.
  '128-dos-puertas-un-boton': [
    { bot: (m, j, i) => (i < quedan(m) ? hacia(j, 8 * T + 1 + 13 * i) : pasar(m, j, 21 * T - 14 - 13 * (m.jugadores.length - 1 - i))), hasta: (m) => todos(m, (j, i) => i < quedan(m) || j.piso && j.x > 14 * T) },
    { bot: (m, j, i) => (i < quedan(m) ? hacia(j, 2 * T + 13 * i) : hacia(j, 24 * T + 1 + 13 * m.jugadores.filter((q, k) => k >= quedan(m) && (q.x < j.x || q.x === j.x && q.id < j.id)).length)), hasta: (m) => m.botones[1].activo && todos(m, (j, i) => i < quedan(m) || j.piso && j.x > 22 * T) },
    { bot: (_m, j, i) => (i < quedan(_m) ? hacia(j, 17 * T + 13 * i) : 0), hasta: (m) => todos(m, (j, i) => i >= quedan(m) || j.x > 14 * T) },
    { bot: (m, j, i) => (i < quedan(m) ? (m.compuertas[1].abierta || j.x > 21 * T ? hacia(j, 23 * T + 13 * i) : 0) : hacia(j, 27 * T + 2 + 13 * (i - quedan(m)))), hasta: (m) => todos(m, (j) => j.x > 22 * T) },
    escalar(31, (m) => m.farol.de >= 0, { piso: 11 }), fin],
  // El chico entra primero; los demás dejan la caja cerca de la pared, sin tapar el hueco, y él vuelve por ella.
  '129-un-hueco-chiquito': [
    { bot: (m, j) => (j !== ultimo(m) ? 0 : j.w === 12 ? hacia(j, 7 * T + 2) | pulso(m, SALTAR) : j.x < 17 * T ? ir(m, j, 1) : DER), hasta: (m) => m.botones.some((b) => b.activo && b.y > 9 * T) },
    { bot: (m, j) => (j === ultimo(m) || cajaEn(m) >= HUECO ? 0 : j.x > m.bloques[0].x ? pasar(m, j, m.bloques[0].x - 14) : DER), hasta: (m) => cajaEn(m) >= HUECO },
    { bot: (m, j, i) => (j === ultimo(m) ? 0 : enRepisa(j) ? pasar(m, j, 28 * T + 2 + 13 * i) : j === turno(m, 18 * T, (q) => q !== ultimo(m) && !enRepisa(q)) ? porLaCaja(m, j) : pasar(m, j, m.bloques[0].x - 40 - 13 * (m.jugadores.length - 1 - i))),
      hasta: (m) => m.jugadores.slice(0, -1).every((j, i) => j.piso && Math.abs(j.x - 28 * T - 2 - 13 * i) < 5) },
    { bot: (m, j) => (j !== ultimo(m) ? 0 : j.x > 18 * T - 8 ? IZQ : pies(j) <= m.bloques[0].y && j.x < cajaEn(m) ? 0 : hacia(j, m.bloques[0].x + m.bloques[0].w / 2 - 3) | pulso(m, SALTAR)), hasta: (m) => ultimo(m).piso && pies(ultimo(m)) === m.bloques[0].y },
    { bot: (m, j) => (j !== ultimo(m) ? 0 : enRepisa(j) ? DER : porLaCaja(m, j)), hasta: (m) => ultimo(m).x > 26 * T && enRepisa(ultimo(m)) }, vidrioAlFinal, fin],
  // El del escudo adelante y el del casco atrás, sin saltar arriba del puente.
  '130-puente-agrietado': [
    { bot: (m, j, i) => {
      const e = conEscudo(m), c = conCasco(m);
      if (e && e === c) return j === e ? (j.x < 7 * T && j.piso ? DER : pulso(m, BAJAR)) : i === m.jugadores.length - 1 || m.jugadores.length === 2 ? pasar(m, j, m.poderes[0].x) : 0;
      if (!e) return i ? 0 : pasar(m, j, 4 * T + 2);
      return !c && j === m.jugadores.find((q) => q !== e) ? pasar(m, j, m.poderes[0].x) : 0;
    }, hasta: (m) => !!conCasco(m) && !!conEscudo(m) && conCasco(m) !== conEscudo(m) },
    { bot: (m, j, i) => {
      const e = conEscudo(m)!, c = conCasco(m)!;
      // Primero se acomodan antes del puente: el escudo adelante.
      if (j === e) return j.x < 11 * T ? pasar(m, j, 11 * T + 2) : j.x < 23 * T - 15 && (c.x > 10 * T - 2 && pies(c) <= 10 * T || c.x > 12 * T) ? DER : 0;
      if (j === c) return j.x < 10 * T - 2 || pies(j) > 10 * T ? (e.x > 10 * T + 14 && !m.tiros.some((t) => t.x < e.x) ? pasar(m, j, 10 * T + 2) : 0) : e.x - j.x > 14 ? DER : 0;
      return c.x > 14 * T ? (j.x < 10 * T ? pasar(m, j, 10 * T + 2) : c.x - j.x > 14 + i ? DER : 0) : j.x > 7 * T ? IZQ : 0;
    }, hasta: (m) => conCasco(m)!.x > 21 * T },
    { bot: (m, j) => (j !== conCasco(m) ? 0 : j.x >= 24 * T ? DER : pasar(m, j, 25 * T)), hasta: (m) => m.jugadores.some((j) => j.x > 27 * T) },
    { bot: (m, j) => (j.x > 24 * T ? (j.x < 28 * T + 4 + 13 * m.jugadores.filter((q) => q.x < j.x).length ? ir(m, j, 1) : 0) : j === conEscudo(m) && m.jugadores.some((q) => q !== j && q.x < 24 * T) ? 0
      : j === conEscudo(m) || j === turno(m, 25 * T, (q) => q !== conEscudo(m) && q.x <= 24 * T) ? pasar(m, j, 25 * T) : 0),
      hasta: (m) => todos(m, (j) => j.x > 27 * T) },
    vidrioAlFinal, fin],
  // Uno hace de escalón y va por abajo; los demás suben, y el último en subir maneja los botones.
  '131-el-de-la-cabina': [
    { bot: (m, j, i) => {
      if (j === ultimo(m)) return pasar(m, j, 10 * T - 13);
      if (pies(j) <= 8 * T && j.x > 10 * T) return pasar(m, j, i ? 17 * T + i * 14 : 11 * T);
      const listo = Math.abs(ultimo(m).x - 10 * T + 13) < 2 && ultimo(m).piso, sube = turno(m, 10 * T, (q) => q !== ultimo(m) && !(pies(q) <= 8 * T && q.x > 10 * T));
      return j === sube && listo ? trepar(m, j, 10 * T - 13, 10 * T, 2 * T, pasar) : j.x > 7 * T ? IZQ : 0;
    }, hasta: (m) => m.jugadores.slice(0, -1).every((j) => j.piso && pies(j) <= 8 * T && j.x > 10 * T) },
    cabina(13 * T - 2, 15 * T + 2), cabina(11 * T, 20 * T + 2), cabina(14 * T - 6, 26 * T + 2), cabina(14 * T + 4, 32 * T + 2), vidrioAlFinal, fin],
  '132-espinas-de-los-dos-lados': [...girar(11 * T, -1), ...girar(20 * T, 1), ...girar(30 * T, -1),
    ...girar(39 * T, 1), vidrioAlFinal, fin],
};
export default planes;
