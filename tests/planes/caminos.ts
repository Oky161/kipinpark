// Planes de bots del mundo "Caminos".
import { DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { acompanan, avanzar, Bot, cazar, Etapa, fin, hacia, ir, llegar, lugar, pasar, Planes, pulso, sostener, ventilador, escalar } from '../bots';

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

const mitad = (m: Mundo) => Math.ceil(m.jugadores.length / 2);
const pies = (j: Jugador) => j.y + j.h;
/** Va y viene entre `a` y `b` pasando por los botones de piso frágil, cuando volvieron todos y `listo`. */
const relevo = (m: Mundo, j: Jugador, a: number, b: number, listo: boolean) => {
  if (j.x > a + 1 && j.x < b - 1) return j.dir > 0 ? DER : IZQ;
  if (!listo || m.pisos.some((p) => p.t && p.x > a && p.x < b)) return 0;
  return j.x <= a + 1 ? DER : IZQ;
};
/** Va a la derecha pasando los pisos frágiles de un salto, cuando hay lugar del otro lado. */
const brincar = (m: Mundo, j: Jugador) => {
  if (!j.piso) return DER;
  const borde = m.pisos.some((p) => p.x >= j.x + j.w - 3 && p.x < j.x + j.w + 3);
  return !borde ? DER : m.jugadores.some((q) => q !== j && !q.muerto && q.x > j.x + 4 && q.x < j.x + 4 * T - 1) ? 0 : DER | pulso(m, SALTAR);
};
/** Pisa apenas el piso frágil que está `s` de `x` y vuelve antes de que se rompa. */
const asomar = (m: Mundo, j: Jugador, x: number, s: 1 | -1, listo: boolean) => {
  const p = m.pisos.find((q) => (s > 0 ? q.x > x && q.x < x + T : q.x + T < x + T && q.x + T > x - T / 2))!;
  if (p.t) return p.t < 20 ? 0 : hacia(j, x);
  return listo && Math.abs(j.x - x) < 6 ? s > 0 ? DER : IZQ : hacia(j, x);
};
const cerca = (m: Mundo, x: number) => [...m.jugadores].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
const apretado = (m: Mundo, canal: string) => m.botones.some((b) => b.canal === canal && (b.hay || b.fijo && b.activo));

/** Nivel 65: dónde espera cada uno en la isla, sin pisar lo frágil; los que llegan primero, más adelante. */
const enIsla = (m: Mundo, j: Jugador) => {
  const isla = m.jugadores.filter((q) => q.x >= 41 * T).sort((a, b) => b.x - a.x), n = m.jugadores.length - 1;
  const lugares = [850, 837, 824, 771, 706, 693, 680];
  if (n < 5) lugares[n - 1] = 706;
  const x = lugares[isla.indexOf(j)];
  if (j.piso && pies(j) < 6 * T) return IZQ;
  return j.x < x - 20 ? brincar(m, j) : hacia(j, x);
};

/** Nivel 67: cada uno se mueve en su turno y elige dónde quedarse dormido. */
const dormidos: Bot = (m, j, i) => {
  const mio = (q: number) => q < mitad(m), queda = 360 - m.tick % 360, arriba = !mio(i);
  if (Math.floor(m.tick / 360) % 2 === (mio(i) ? 1 : 0)) return 0;
  const grupo = m.jugadores.filter((q, k) => mio(k) === mio(i) && !q.muerto), atras = (desde: number) => grupo.filter((q) => q.x < j.x && q.x >= desde).length;
  // Hacen fila en el borde y entran juntos, con el turno recién empezado y el túnel libre.
  if (j.x < 11 * T - 6 && j.piso) {
    const x = 11 * T - 13 - grupo.filter((q) => q.x > j.x && q.x < 11 * T - 6).length * 13;
    return queda > 300 && x - j.x < 4 && !grupo.some((q) => q.x > 20 * T && q.x < 27 * T) ? ir(m, j, 1) : hacia(j, x);
  }
  if (j.x < 12 * T - 2) return DER;
  if (j.x < 27 * T) {
    if (arriba && j.x < 14 * T && pies(j) > 8 * T) return DER | (j.piso ? pulso(m, SALTAR) : 0);
    // En la isla del medio el último hace de tope para los que quedan sobre la cinta.
    return (27 * T - j.x) / 0.75 < queda - 5 ? DER : hacia(j, 19 * T + 2 + atras(11 * T) * 13);
  }
  if (j.x < 61 * T && j.x < 53 * T) {
    const busca = m.semillas.length > 0 && j === grupo.filter((q) => q.x < 49 * T && pies(q) > 9 * T).sort((a, b) => b.x - a.x)[0] && !arriba;
    if (pies(j) > 9 * T && j.x > 37 * T && !busca) return j.x <= 41 * T + 8 && j.x > 40 * T + 8 && queda < 135 ? 0 : IZQ;
    if (busca) return j.x < 37 * T && queda < 270 ? hacia(j, 33 * T) : DER;
    if (pies(j) > 10 * T) return j.x < 31 * T + 2 ? DER : j.x > 33 * T ? IZQ : j.piso ? pulso(m, SALTAR) : 0;
    if (pies(j) > 9 * T) return DER | (j.piso ? pulso(m, SALTAR) : 0);
    if (pies(j) > 8 * T) return j.x < 34 * T + 2 ? DER : j.x > 36 * T ? IZQ : j.piso ? pulso(m, SALTAR) : 0;
    return DER | (pies(j) > 7 * T && j.piso ? pulso(m, SALTAR) : 0);
  }
  // Un grupo se duerme sobre el botón mientras el otro cruza, y después al revés.
  const p = m.plataformas[0], otros = m.jugadores.filter((_, k) => mio(k) !== mio(i)), puesto = grupo.indexOf(j);
  const subidos = (q: Jugador) => q.piso && q.x > p.x - 6 && q.x + q.w < p.x + p.w + 6 && q.x > 60 * T, alBoton = (x: number) => (j.piso && pies(j) <= 9 * T ? hacia(j, x)
    : pies(j) > 10 * T ? pasar(m, j, x - 2.5 * T) || (j.piso ? pulso(m, SALTAR) : 0) : hacia(j, x) | (j.piso ? pulso(m, SALTAR) : 0));
  if (pies(j) <= 8 * T && j.x < 56 * T) return DER;
  if (j.x > 73 * T) {
    if (arriba && !puesto && otros.every((q) => subidos(q) || q.x > 73 * T)) return otros.every((q) => q.x > 73 * T) ? 0 : alBoton(78 * T);
    return pasar(m, j, (arriba ? 82 : 75) * T + puesto * 13);
  }
  const cruzaron = otros.every((q) => q.x > 73 * T);
  if (!arriba && !cruzaron) return otros.every(subidos) ? puesto ? 0 : alBoton(57 * T) : pasar(m, j, 52.5 * T + puesto * 13);
  if (p.x === p.hasta && j.x > 68 * T) return DER;
  if (pies(j) <= 8 * T && j.x < 61 * T) return IZQ;
  const adelante = grupo.filter((q) => q.x > j.x).length;
  // Esperar parado en el botón deja la plataforma del otro lado.
  if (p.x !== p.desde && pies(j) <= 9 * T && j.x > 55 * T && j.x < 61 * T) return IZQ;
  if (p.x !== p.desde) return j.x < 61 * T ? hacia(j, 60 * T - adelante * 13) : 0;
  return (j.x < 59 * T && arriba ? pasar : (_m: Mundo, q: Jugador, x: number) => hacia(q, x))(m, j, p.x + 4 + (grupo.length - 1 - adelante) * 13);
};

/** Cruzan los pozos de a uno: quien está en el borde espera a que el de adelante haya caído y se haya corrido. */
const deAUnoEnPozos = (b: Bot): Bot => (m, j, i) => {
  const fila = m.nivel.mapa[Math.floor(pies(j) / T)] ?? '', borde = [2, 8, 14].some((d) => fila[Math.floor((j.x + j.w + d) / T)] === '.');
  const hace = b(m, j, i);
  return j.piso && borde && hace & DER && m.jugadores.some((q) => q !== j && !q.dentro && q.x > j.x && q.x - j.x < 5 * T && q.y !== pies(j)) ? 0 : hace;
};

const planes: Planes = {
  '04-pisos-timidos': [{
    bot: (m, j, i) => (i < Math.ceil(m.jugadores.length / 2) ? (j.x < 10 * T + i * 13 ? DER : 0) : j.x < 21 * T + i * 13 - 80 || !m.botones[1].activo
      ? (m.compuertas[0].abierta || j.x < 14 * T ? DER : 0) : 0),
    hasta: (m) => m.botones[1].activo },
    { bot: (m, j) => sostener(m, j, 22 * T + 2), hasta: (m) => m.jugadores.every((j) => j.x + j.w > 16 * T) }, fin],
  // Se puede morir en el camino.
  '17-puntos-de-control': acompanan([
    { bot: (m, j, i) => (!m.bichos.length ? llegar(m, j, lugar(52, i)) : i < m.jugadores.length - 1 ? 0 : j.x > 34 * T ? cazar(m, j) : ir(m, j, 1)),
      hasta: (m) => m.compuertas[0].abierta }, escalar(74, (m) => m.farol.de >= 0), fin]),
  // Uno sostiene el puente, otro cruza y lo deja puesto.
  '09-contra-la-corriente': [
    { bot: deAUnoEnPozos((m, j, i) => pasar(m, j, i ? lugar(29, i - 1) : 28 * T + 4)), hasta: (m) => m.jugadores.every((j) => j.x > 24 * T) && Math.abs(m.jugadores[0].x - 28 * T - 4) < 3 },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? pasar(m, j, 46 * T + 4) : 0), hasta: (m) => m.botones[1].activo },
    { bot: deAUnoEnPozos(avanzar), hasta: fin.hasta }],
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
  // La mitad sube con el botón de abajo; uno pasa por los de arriba y suben los demás. En los otros dos pozos, igual.
  '65-relevo-de-aire': [
    { bot: (m, j, i) => (i < mitad(m) ? hacia(j, lugar(8, i)) : pies(j) > 6 * T ? hacia(j, 14 * T + 2 + (i - mitad(m)) % 3 * 13) : hacia(j, 20 * T + 3 - (m.jugadores.length - 1 - i) * 13)),
      hasta: (m) => m.jugadores.every((j, i) => i < mitad(m) || j.piso && pies(j) === 6 * T) },
    { bot: (m, j, i) => {
      const n = m.jugadores.length, abajo = m.jugadores.slice(0, mitad(m)).filter((q) => pies(q) > 6 * T);
      if (i === n - 1) return relevo(m, j, 20 * T + 3, 27 * T + 2, abajo.slice(-3).every((q) => q.piso && q.x > 14 * T));
      if (i >= mitad(m)) return 0;
      if (pies(j) <= 6 * T) return j.x < 17 * T + 4 || pies(j) < 6 * T ? DER : 0;
      return hacia(j, 14 * T + 2 + (3 - abajo.length + abajo.indexOf(j)) * 13);
    }, hasta: (m) => m.jugadores.every((j) => j.piso && pies(j) === 6 * T) },
    { bot: (m, j) => {
      const puesto = [...m.jugadores].sort((a, b) => b.x - a.x).indexOf(j), x = 34 * T + 3 - puesto * 13;
      return j.x < 27 * T ? brincar(m, j) : hacia(j, x);
    }, hasta: (m) => m.jugadores.every((j) => j.x > 27 * T) },
    { bot: (m, j, i) => {
      if (!i) return pasar(m, j, 31 * T + 10);
      if (j.x < 41 * T) return apretado(m, 'b') ? DER | pulso(m, SALTAR) : 0;
      return enIsla(m, j);
    }, hasta: (m) => m.jugadores.slice(1).every((j) => j.piso && j.x >= 41 * T && !enIsla(m, j)) },
    { bot: (m, j, i) => {
      if (!i) return j.x >= 41 * T + 2 ? 0 : !j.piso ? DER : j.x < 34 * T + 2 ? DER : apretado(m, 'b') && j.x > 33 * T ? DER | pulso(m, SALTAR) : 0;
      return j === cerca(m, 706) ? asomar(m, j, 706, 1, m.jugadores[0].piso && m.jugadores[0].x > 34 * T) : 0;
    }, hasta: (m) => m.jugadores[0].piso && m.jugadores[0].x >= 41 * T + 2 },
    { bot: (m, j) => {
      const [punta] = [...m.jugadores].sort((a, b) => b.x - a.x);
      if (j === punta) return j.x >= 60 * T ? hacia(j, 63 * T - 4) : !j.piso ? DER : j.x < 849 ? brincar(m, j) : apretado(m, 'c') ? DER | pulso(m, SALTAR) : 0;
      return j !== [...m.jugadores].filter((q) => q !== punta).sort((p, q) => Math.abs(p.x - 771) - Math.abs(q.x - 771))[0] ? 0 : j.x < 47 * T - 4 ? brincar(m, j) : asomar(m, j, 771, 1, punta.piso && punta.x >= 848);
    }, hasta: (m) => m.botones.some((b) => b.fijo && b.activo) },
    { bot: (m, j, i) => (m.abierto || j.x > 53 * T ? avanzar(m, j, i) : brincar(m, j)), hasta: fin.hasta }],
  // Uno sostiene el botón, los demás cruzan y uno de ellos lo busca con el otro. En el segundo pozo se pasa de una plataforma a la otra.
  '66-trasbordo-en-marcha': (() => {
    // En el orden en que quedaron, que en la plataforma se mezclan.
    const fila = (m: Mundo, i: number, borde: number) => borde - 14 - m.jugadores.filter((q, k) => k && k !== i && (q.x > m.jugadores[i].x || (q.x === m.jugadores[i].x && k > i))).length * 13;
    const resto = (m: Mundo, f: (j: Jugador, i: number) => boolean) => m.jugadores.every((j, i) => !i || f(j, i));
    const quieta = (p: { x: number; desde: number; hasta: number }, ida: boolean) => p.x === (ida ? p.hasta : p.desde);
    /** Los botones están en un piso fino, a un salto del suelo. */
    const alBoton = (m: Mundo, j: Jugador, x: number) => j.piso && pies(j) <= 8 * T ? hacia(j, x) : pasar(m, j, x) || (j.piso && pies(j) > 8 * T ? pulso(m, SALTAR) : 0);
    const uno = (m: Mundo) => m.jugadores[0];
    return ([
      { bot: (m, j, i) => (i ? hacia(j, fila(m, i, 30 * T)) : j.x < 17 * T ? DER : 0), hasta: (m) => resto(m, (j, i) => Math.abs(j.x - fila(m, i, 30 * T)) < 3) },
      { bot: (m, j, i) => (i ? 0 : alBoton(m, j, 19 * T)), hasta: (m) => quieta(m.plataformas[0], true) },
      { bot: (_m, j, i) => (i ? hacia(j, lugar(46, i - 1)) : 0), hasta: (m) => resto(m, (j) => j.x > 41 * T) },
      { bot: (m, j, i) => (i ? hacia(j, lugar(46, i - 1)) : hacia(j, quieta(m.plataformas[0], false) || j.x > 24 * T ? 27 * T : 22 * T)),
        hasta: (m) => uno(m).x > 26 * T && uno(m).piso },
      { bot: (m, j, i) => (i === 1 ? alBoton(m, j, 44 * T) : i ? hacia(j, lugar(46, i - 1)) : quieta(m.plataformas[0], true) ? DER : 0),
        hasta: (m) => uno(m).x > 40 * T },
      { bot: (m, j, i) => (i ? pasar(m, j, fila(m, i, 60 * T)) : 0), hasta: (m) => resto(m, (j, i) => Math.abs(j.x - fila(m, i, 60 * T)) < 3) },
      { bot: (m, j, i) => (i ? quieta(m.plataformas[1], true) ? hacia(j, fila(m, i, 70 * T)) : 0 : alBoton(m, j, 49 * T)),
        hasta: (m) => quieta(m.plataformas[1], true) && resto(m, (j) => j.x > 64 * T - 4) },
      { bot: (m, j, i) => (i ? quieta(m.plataformas[2], false) || j.x > 74 * T ? hacia(j, lugar(81, i - 1)) : 0
        : hacia(j, quieta(m.plataformas[1], false) || j.x > 54 * T ? 58 * T : 52 * T)),
        hasta: (m) => uno(m).x > 57 * T && resto(m, (j) => j.x > (m.jugadores.length > 5 ? 74.5 : 79) * T) },
      { bot: (m, j, i) => (i === 1 ? alBoton(m, j, 77 * T) : i ? hacia(j, lugar(81, i - 1)) : quieta(m.plataformas[1], true) ? hacia(j, 67 * T) : 0),
        hasta: (m) => quieta(m.plataformas[1], true) && uno(m).x > 65 * T },
      { bot: (m, j, i) => (i ? hacia(j, lugar(81, i - 1)) : quieta(m.plataformas[2], false) || j.x > 74 * T ? DER : 0),
        hasta: (m) => uno(m).x > 79 * T }, fin] as Etapa[]);
  })(),
  '67-dormidos-en-la-cinta': [{ bot: dormidos, hasta: (m) => m.jugadores.every((j) => j.x > 74 * T) && !m.semillas.length }, fin],
};
export default planes;
