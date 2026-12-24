// Planes de bots del mundo "Caminos".
import { DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { porMedioPuente } from '../../game/src/bots/caminos';
import { avanzar, vidrioAlFinal, Bot, encima, escalar, fin, hacia, ir, lugar, montar, pasar, Planes, pulso, sostener, ventilador } from '../bots';

const mitad = (m: Mundo) => Math.ceil(m.jugadores.length / 2);
const pies = (j: Jugador) => j.y + j.h;
/** Salto entero, para subir a un piso fino. */
const alto = (m: Mundo, j: Jugador) => (j.piso ? pulso(m, SALTAR) : SALTAR);
/** Va y viene entre `a` y `b` pasando por los botones de piso frágil, cuando volvieron todos y `listo`. */
const relevo = (m: Mundo, j: Jugador, a: number, b: number, listo: boolean) => {
  if (j.x > a + 1 && j.x < b - 1) return j.dir > 0 ? DER : IZQ;
  if (!listo || m.pisos.some((p) => p.t && p.x > a && p.x < b)) return 0;
  return j.x <= a + 1 ? DER : IZQ;
};
/** Va a la derecha pasando los pisos frágiles de un salto, cuando hay lugar del otro lado. */
const brincar = (m: Mundo, j: Jugador) => {
  if (!j.piso) return DER | (j.vy > 0 && m.pisos.some((p) => p.x < j.x + j.w + 3 && p.x > j.x) ? pulso(m, SALTAR) : 0);
  const borde = m.pisos.some((p) => p.x >= j.x + j.w - 3 && p.x < j.x + j.w + 3);
  // Pisa el borde de lo frágil: ya no puede esperar.
  if (m.pisos.some((p) => p.x < j.x + j.w - 3 && p.x + T > j.x)) return DER | pulso(m, SALTAR);
  return !borde ? DER : m.jugadores.some((q) => q !== j && !q.muerto && q.x > j.x + 4 && q.x < j.x + 4 * T - 1) ? 0 : DER | pulso(m, SALTAR);
};
/** Nivel 145: sube al piso fino del botón y se queda en `x`. */
const enBoton145 = (j: Jugador) => j.piso && pies(j) === 9 * T;
const alBoton145 = (m: Mundo, j: Jugador, x = 10 * T) => (enBoton145(j) ? hacia(j, x) : Math.abs(j.x - x) > 6 ? pasar(m, j, x) : hacia(j, x) | alto(m, j));
const otros = (m: Mundo) => m.jugadores.slice(1);
const llego = (p: { y: number; desde: number; hasta: number }, ida: boolean) => p.y === (ida ? p.hasta : p.desde);

/** Nivel 147: los que ya dieron la vuelta esperan contra la puerta de su lado. */
const volvio = new WeakSet<Jugador>();
/** Nivel 147: sube por los pisos finos, de a uno, y sigue por la cinta. */
const sube147 = (m: Mundo, j: Jugador, i: number): number => {
  const antes = m.jugadores[i + 1];
  if (pies(j) <= 6 * T && j.x > 14 * T) return DER;
  if (antes && antes.x < 15 * T && pies(antes) > 9 * T) return pasar(m, j, 11 * T - 13 * (m.jugadores.length - 1 - i));
  if (pies(j) <= 7 * T) return DER | alto(m, j);
  return Math.abs(j.x - 13 * T) > 10 ? pasar(m, j, 13 * T) : hacia(j, 13 * T) | alto(m, j);
};

/** Nivel 65: dónde espera cada uno arriba, sin pisar lo frágil: en el orden en que están. */
const enFila65 = (m: Mundo, j: Jugador) => 24 * T + 3 - 13 * m.jugadores.filter((q) => pies(q) <= 6 * T && (q.x > j.x || (q.x === j.x && q.id > j.id))).length;
/** Nivel 122: van de a cuatro. En la balsa se juntan atrás, saltan cada bloque cuando los toca y, bajo la lámpara, uno la agarra desde los hombros de otro. */
const enBalsa: Bot = (m, j, i) => {
  const b = m.plataformas[0], n = m.jugadores.length, r = n - 1 - i, k = r % 4, grupo = Math.floor(r / 4), der = b.x + b.w, pies = j.y + j.h;
  if (j.x >= 30 * T - 4) return pasar(m, j, 33 * T + i * 13);
  if (j.x + j.w <= 12 * T + 2 && pies === 10 * T) {
    const libre = m.jugadores.every((q, l) => Math.floor((n - 1 - l) / 4) >= grupo || q.x >= 30 * T - 4);
    return libre && b.x < 12 * T + 6 ? DER : hacia(j, 12 * T - 16 - r % 4 * 13 - (libre ? 0 : 40));
  }
  const bloque = [19, 27].map((c) => c * T).find((x) => x + T > b.x && x < der), paso = bloque === undefined || j.x >= bloque + T;
  if (b.x >= 24 * T - 2 && (bloque === undefined || paso)) return DER;
  if (bloque !== undefined && !paso) {
    if (!j.piso) return DER;
    // De la cabeza de otro también se salta: si no, el bloque los barre a los dos.
    if (pies < 10 * T && pies !== 9 * T) return DER | pulso(m, SALTAR);
    if (pies < 10 * T) return der > bloque + T + 16 ? DER : 0;
    if (bloque - j.x - j.w < 4) return DER | pulso(m, SALTAR);
    if (b.x >= 24 * T - 2 && (m.farol.de >= 0 || grupo || k > 1)) return DER;
  }
  if (bloque !== undefined && paso) return hacia(j, der - 13 - 13 * m.jugadores.filter((q) => q !== j && q.x > j.x && q.x < der).length);
  if (m.farol.de < 0 && !grupo && k < 2 && b.x > 18 * T) {
    const abajo = m.jugadores[n - 1];
    if (!k) return hacia(j, m.farol.x - 1, 0);
    return encima(j, abajo) ? (Math.abs(j.x - m.farol.x) < 9 && j.piso ? pulso(m, SALTAR) : hacia(j, abajo.x)) : montar(m, j, abajo);
  }
  return hacia(j, b.x + 3 + (3 - k) * 13);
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
    { bot: (m, j) => sostener(m, j, 22 * T + 2), hasta: (m) => m.jugadores.every((j) => j.x + j.w > 16 * T) },
    // Con muchos, se esperan entre los dos tramos: si no, la cámara frena al primero sobre lo frágil.
    { bot: (m, j) => (j.x < 35 * T + 2 - m.jugadores.filter((q) => q.x > j.x).length * 13 ? ir(m, j, 1) : 0), hasta: (m) => m.jugadores.length < 7 || m.jugadores.every((j) => j.piso && j.x > 28.8 * T) }, fin],
  // Uno sostiene la mitad de allá y los demás saltan la de acá; del otro lado le sostienen la otra.
  '145-un-banderin-de-cada-lado': [
    { bot: (m, j, i) => (!i ? alBoton145(m, j) : j.x > 18 * T ? pasar(m, j, 26 * T + 4 + (i - 1) * 13) : m.puentes.some((p) => p.firme) ? deAUnoEnPozos(porMedioPuente)(m, j, i) : pasar(m, j, 4 * T + i * 13)),
      hasta: (m) => otros(m).every((j, i) => j.piso && Math.abs(j.x - 26 * T - 4 - i * 13) < 3) },
    { bot: (m, j, i) => (!i ? porMedioPuente(m, j) : 0), hasta: (m) => m.jugadores[0].x > 19 * T && m.jugadores[0].piso }, escalar(31, (m) => m.farol.de >= 0), fin],
  // Uno sostiene el puente, otro cruza y lo deja puesto.
  '09-contra-la-corriente': [
    { bot: deAUnoEnPozos((m, j, i) => pasar(m, j, i ? lugar(29, i - 1) : 28 * T + 4)), hasta: (m) => m.jugadores.every((j) => j.x > 24 * T) && Math.abs(m.jugadores[0].x - 28 * T - 4) < 3 },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? pasar(m, j, 46 * T + 4) : 0), hasta: (m) => m.botones[1].activo },
    { bot: deAUnoEnPozos(avanzar), hasta: fin.hasta }],
  // Con el botón apretado llegan al medio y cambian de plataforma; al soltarlo siguen subiendo. Al último lo llaman de arriba.
  '146-hasta-la-mitad': [
    { bot: (m, j, i) => (!i ? 0 : Math.abs(j.x - 160 - (i - 1) * 13) < 2 && pies(j) < 15 * T ? 0 : pasar(m, j, 160 + (i - 1) * 13) | (j.x > 8.8 * T && j.x < 10 * T ? pulso(m, SALTAR) : 0)),
      hasta: (m) => otros(m).every((j, i) => j.piso && pies(j) === 14 * T && Math.abs(j.x - 160 - i * 13) < 3) },
    { bot: (m, j, i) => (!i ? hacia(j, T + 4) : llego(m.plataformas[0], true) ? pasar(m, j, 260 + (i - 1) * 13) : 0),
      hasta: (m) => otros(m).every((j, i) => j.piso && Math.abs(j.x - 260 - i * 13) < 3) },
    { bot: (m, j, i) => (!i ? pasar(m, j, 7 * T) : llego(m.plataformas[1], false) ? pasar(m, j, i === m.jugadores.length - 1 ? 34 * T : 23 * T + (i - 1) * 13) : 0),
      hasta: (m) => otros(m).every((j) => j.piso && j.x > 22 * T) },
    { bot: (m, j, i) => (!i ? (pies(j) === 14 * T ? hacia(j, 12 * T) : llego(m.plataformas[0], false) ? pasar(m, j, 12 * T) | (j.x > 8.8 * T && j.x < 10 * T ? pulso(m, SALTAR) : 0) : 0)
      : i === m.jugadores.length - 1 && m.jugadores[0].x > 11 * T ? hacia(j, 36 * T + 4) : 0), hasta: (m) => llego(m.plataformas[0], true) },
    { bot: (m, j, i) => (!i ? pasar(m, j, 18 * T) : 0), hasta: (m) => m.jugadores[0].x > 17 * T },
    { bot: (m, j, i) => (!i ? (llego(m.plataformas[1], false) ? pasar(m, j, 23 * T) : 0) : i === m.jugadores.length - 1 ? hacia(j, 34 * T) : 0), hasta: (m) => m.jugadores[0].x > 22 * T }, vidrioAlFinal, fin],
  '22-ventiladores': [...ventilador(10, 22, 19), fin],
  // La mitad se queda en el botón y el resto da toda la vuelta por arriba.
  '147-de-una-sola-mano': [
    { bot: (m, j, i) => {
      if (i < m.jugadores.length - 1) return pies(j) <= 10 * T && j.piso ? hacia(j, (5 * T + 2 + i * 13)) : Math.abs(j.x - (5 * T + 2 + i * 13)) > 6 ? pasar(m, j, (5 * T + 2 + i * 13)) : hacia(j, (5 * T + 2 + i * 13)) | alto(m, j);
      if (pies(j) > 10 * T && j.x > 30 * T) volvio.add(j);
      return volvio.has(j) ? (j.x > 11 * T ? ir(m, j, -1) : 0) : sube147(m, j, i);
    }, hasta: (m) => m.farol.de >= 0 && m.jugadores.every((j, i) => i < m.jugadores.length - 1 || volvio.has(j) && j.x < 15 * T) },
    // El portal quedó atrás: primero llega quien trae la lámpara.
    { bot: (m, j, i) => (m.abierto ? avanzar(m, j, i) : j.id === m.farol.de ? pasar(m, j, m.portal.x + 2) : j.piso && m.jugadores.some((q) => encima(j, q)) ? IZQ : 0), hasta: fin.hasta }],
  // La mitad sube con el botón de abajo; uno pasa por los de arriba, ida y vuelta, y suben los demás.
  '65-relevo-de-aire': [
    { bot: (m, j, i) => (i < mitad(m) ? hacia(j, lugar(8, i)) : pies(j) > 6 * T ? hacia(j, 14 * T + 2 + (i - mitad(m)) % 3 * 13) : hacia(j, enFila65(m, j))),
      hasta: (m) => m.jugadores.every((j, i) => i < mitad(m) || j.piso && pies(j) === 6 * T && Math.abs(j.x - enFila65(m, j)) < 2) },
    { bot: (m, j, i) => {
      const abajo = m.jugadores.slice(0, mitad(m)).filter((q) => pies(q) > 6 * T);
      if (enFila65(m, j) === 24 * T + 3 && i >= mitad(m)) return relevo(m, j, 24 * T + 3, 31 * T + 2, abajo.slice(-3).every((q) => q.piso && q.x > 14 * T));
      if (i >= mitad(m)) return 0;
      if (pies(j) <= 6 * T) return hacia(j, enFila65(m, j));
      return hacia(j, 14 * T + 2 + (3 - abajo.length + abajo.indexOf(j)) * 13);
    }, hasta: (m) => m.jugadores.every((j) => j.piso && pies(j) === 6 * T) },
    { ...vidrioAlFinal, bot: (m, j, i) => (m.jugadores.some((q) => q.x < 31 * T + 2) ? (j.x > 31 * T ? pasar(m, j, 38 * T - 13 * i) : brincar(m, j)) : vidrioAlFinal.bot(m, j, i)) }, fin],
  '122-arriba-de-la-balsa': [{ bot: enBalsa, hasta: (m) => m.jugadores.every((j) => !j.muerto && j.piso && j.x >= 30 * T) && m.farol.de >= 0 }, fin],
};
export default planes;
