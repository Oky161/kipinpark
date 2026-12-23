// Planes de bots del mundo "Primeros pasos".
import { DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { acompanan, avanzar, Bot, encima, Etapa, fin, hacia, ir, lugar, montar, nada, pasar, Planes, pulso, sostener } from '../bots';

const mitad = (m: Mundo) => Math.ceil(m.jugadores.length / 2);
const pies = (j: Jugador) => j.y + j.h;

/** Nivel 63: los de un lado suben del piso `k` al siguiente y los del otro sostienen el botón. La torre derecha es el espejo de la izquierda. */
const turno = (der: boolean, k: number): Etapa => {
  const mio = (m: Mundo, i: number) => i < mitad(m) !== der, arriba = (13 - 4 * k) * T;
  const grupo = (m: Mundo) => m.jugadores.filter((_, i) => mio(m, i));
  const bot: Bot = (m, j, i) => {
    const espejo = i >= mitad(m), x = espejo ? m.ancho - j.x - j.w : j.x;
    const va = (meta: number) => (x < meta - 1 ? espejo ? IZQ : DER : x > meta + 1 ? espejo ? DER : IZQ : 0);
    const suyos = m.jugadores.filter((_, q) => q >= mitad(m) === espejo), dentro = (q: Jugador) => (espejo ? m.ancho - q.x - q.w : q.x);
    if (mio(m, i) && pies(j) > arriba) {
      const faltan = suyos.filter((q) => pies(q) > arriba).sort((a, b) => dentro(a) - dentro(b));
      if (j === faltan[0]) {
        // Escalón, puente, escalón y el piso de arriba, en zigzag.
        const h = (pies(j) - arriba) / T, sube = pulso(m, SALTAR), adentro = espejo === (j.dir > 0);
        if (!j.piso) return adentro ? (x < 6.2 * T ? va(4 * T) : 0) : va(6.4 * T);
        if (h === 2) return va(5 * T) || (espejo ? IZQ : DER) | sube;
        return h === 3 ? va(6 * T) || (espejo ? DER : IZQ) | sube : va(6.6 * T) || sube;
      }
    }
    // Los que ya están forman fila desde la pared; el primero queda sobre el botón.
    const fila = suyos.filter((q) => Math.abs(pies(q) - pies(j)) < T).sort((a, b) => dentro(b) - dentro(a));
    return va(9 * T + 3 - fila.indexOf(j) * 13);
  };
  return { bot, hasta: (m) => grupo(m).every((j) => j.piso && pies(j) === arriba) };
};
/** Nivel 64: unos vuelven por arriba y otros por abajo, contados desde el más cercano al ascensor. */
const vuelta = (sube: Bot, queda: Bot): Bot => (m, j, i) => {
  const k = m.jugadores.length - 1 - i;
  return k < mitad(m) ? sube(m, j, k) : queda(m, j, k - mitad(m));
};

const planes: Planes = {
  // La caja hace de escalón contra la puerta y uno se sube al otro; después, lo mismo para la lámpara, sin caja.
  '02-empujon': acompanan([
    { bot: () => DER, hasta: (m) => m.bloques[0].x === 17 * T },
    { bot: (m, j, i) => {
      const n = m.jugadores.length, abajo = m.jugadores[n - 1], x = 19 * T - 12;
      if (i < n - 2) return 0;
      if (j === abajo) return j.x < 17 * T && j.piso ? pasar(m, j, x) : hacia(j, x, 0);
      if (j.x > 20 * T) return DER;
      return j.y + j.h <= abajo.y && j.x > x - 10 ? DER | pulso(m, SALTAR) : abajo.x === x && abajo.piso ? montar(m, j, abajo) : 0;
    }, hasta: (m) => m.compuertas[0].abierta },
    { bot: (m, j, i) => {
      const n = m.jugadores.length, abajo = m.jugadores[n - 2], x = 32 * T - 14;
      if (i < n - 2) return 0;
      if (j === abajo) return j.x < x - 1 ? ir(m, j, 1) : hacia(j, x);
      if (j.y + j.h <= 8 * T && j.x > x) return ir(m, j, 1);
      if (abajo.x < x - 1) return j.x < 27 * T ? ir(m, j, 1) : 0;
      return j.y + j.h <= abajo.y && j.x > x - 12 ? DER | pulso(m, SALTAR) : montar(m, j, abajo);
    }, hasta: (m) => m.farol.de >= 0 }, fin]),
  '01-un-hombro-amigo': [{ // el de adelante hace de escalón y el siguiente salta la compuerta
    bot: (m, j, i) => {
      const n = m.jugadores.length;
      if (i === n - 1) return j.x + j.w < 14 * T ? DER : 0;
      if (i === n - 2) return DER | (j.x < 15 * T ? pulso(m, SALTAR) : 0);
      return 0;
    }, hasta: (m) => m.compuertas[0].abierta },
    { bot: (m, j) => sostener(m, j, 19 * T + 8), hasta: (m) => m.jugadores.every((j) => j.x + j.w > 14 * T) }, fin],
  '03-subida-completa': [{ bot: (_m, j) => (j.x < 10 * T + 2 + (j.id - 1) * 13 ? DER : 0), hasta: (m) => m.ascensores[0].y === m.ascensores[0].tope }, fin],
  // Todos al botón, corren, y uno sostiene el segundo puente.
  '06-puente-apurado': [
    { bot: (_m, j, i) => hacia(j, lugar(11, i)), hasta: (m) => m.botones[0].activo },
    { bot: () => DER, hasta: (m) => m.jugadores.every((j) => j.x > 30 * T) },
    { bot: (_m, j, i) => (i ? (_m.puentes[1].firme || j.x < 35 * T ? DER : 0) : hacia(j, 33 * T + 2)), hasta: (m) => m.botones[2].activo }, fin],
  '05-todos-a-una': [{ bot: () => DER, hasta: (m) => m.bloques[0].x >= 17 * T + 8 },
    { bot: (m, j) => (j.y > 10 * T || j.x < 37 * T + 2 + (j.id - 1) * 13 ? avanzar(m, j, 0) : 0), hasta: (m) => m.ascensores[0].trabado }, fin],
  // Suben de a uno por los pisos finos, apenas se apaga el rayo.
  '38-desde-abajo': [{ bot: (m, j, i) => {
    const pies = j.y + j.h, sigue = m.jugadores.slice(i + 1).every((q) => q.piso && q.y + q.h === 4 * T);
    if (j.x >= 17 * T - 8 && pies <= 4 * T) return hacia(j, 18 * T + 4 + i * 13);
    if (!sigue) return 0;
    // En zigzag: de un escalón al del otro lado, con el rayo apagado.
    const f = Math.ceil(pies / T), va = f % 2 ? -1 : 1, borde = va < 0 ? 15 * T : 14 * T - j.w;
    if (!j.piso) return pies > 9 * T + 1 ? 0 : j.dir < 0 && f !== 10 ? IZQ : DER;
    if (f === 10) return hacia(j, 15 * T + 6) || pulso(m, SALTAR);
    if (f === 5) return j.x < 16 * T ? DER : DER | pulso(m, SALTAR);
    const falta = hacia(j, borde, 3);
    return falta || (m.tick % 312 > 110 ? 0 : (va < 0 ? IZQ : DER) | pulso(m, SALTAR));
  }, hasta: (m) => m.jugadores.every((j) => j.piso && j.y + j.h === 4 * T) && m.botones[0].activo },
    { bot: (m, j, i) => (!i ? hacia(j, 18 * T + 4) : m.jugadores[0].x > 18 * T ? hacia(j, 35 * T + i * 13) : 0),
      hasta: (m) => m.jugadores.slice(1).every((j) => j.x > 35 * T) && m.botones[1].activo },
    { bot: (_m, _j, i) => (i ? 0 : DER), hasta: (m) => m.jugadores[0].y > 7 * T }, fin],
  // Suben dos a la caja, uno llega al estante desde los hombros del otro, y recién ahí la caja va al botón.
  '62-la-caja-sirve-dos-veces': [{ bot: () => DER, hasta: (m) => m.bloques[0].x >= 22 * T },
    { bot: (m, j, i) => {
      const n = m.jugadores.length, abajo = m.jugadores[n - 1];
      if (i === n - 1) return j.x < 22 * T + 8 ? DER | pulso(m, SALTAR) : 0;
      if (i !== n - 2 || !abajo.piso || pies(abajo) > 10 * T || pies(j) <= 8 * T) return 0;
      return encima(j, abajo) ? pulso(m, SALTAR) : pies(j) > 10 * T ? DER | pulso(m, SALTAR) : montar(m, j, abajo);
    }, hasta: (m) => m.jugadores[m.jugadores.length - 2].piso && pies(m.jugadores[m.jugadores.length - 2]) === 8 * T },
    { bot: (m, j, i) => (i === m.jugadores.length - 2 ? 0 : i === m.jugadores.length - 1 ? IZQ : j.x > lugar(6, i) ? IZQ : 0),
      hasta: (m) => pies(m.jugadores[m.jugadores.length - 1]) === 11 * T },
    { bot: (m, j, i) => (i === m.jugadores.length - 2 ? 0 : DER), hasta: (m) => m.compuertas[0].abierta }, fin],
  '63-pisos-que-se-turnan': [
    { bot: (m, j, i) => hacia(j, i < mitad(m) ? 6 * T + 2 + i * 13 : 25 * T - (m.jugadores.length - 1 - i) * 13), hasta: (m) => m.botones.some((b) => b.activo) },
    ...[0, 1, 2].flatMap((k) => [turno(true, k), turno(false, k)]),
    { bot: (m, j, i) => (m.farol.de < 0 ? (i ? 0 : ir(m, j, 1)) : m.farol.de === j.id || m.abierto ? avanzar(m, j, i) : 0), hasta: fin.hasta }],
  // Una mitad vuelve por arriba y la otra por abajo.
  '64-ida-y-vuelta': [
    { bot: (m, j, i) => {
      const antes = m.jugadores[i - 1];
      if (pies(j) <= 10 * T && j.piso) return hacia(j, lugar(8, m.jugadores.length - 1 - i));
      if (antes && (pies(antes) > 12 * T || !antes.piso)) return 0;
      return j.x > 4 * T - 4 ? IZQ : hacia(j, 2 * T + 8) | (j.piso ? pulso(m, SALTAR) : 0);
    }, hasta: (m) => m.botones[0].activo },
    { bot: (m, j, i) => (pies(j) > 10 * T ? hacia(j, 51 * T - i * 13) : ir(m, j, 1)),
      hasta: (m) => !m.semillas.length && m.jugadores.every((j, i) => j.piso && Math.abs(j.x - 51 * T + i * 13) < 3) },
    // El último en llegar quedó más cerca del ascensor.
    { bot: vuelta((m, j, k) => (pies(j) > 16 * T && j.x < 43 * T + 4 ? hacia(j, 43 * T + 2) || pulso(m, SALTAR) : hacia(j, 39 * T + 2 + k * 13)), nada), hasta: (m) => m.ascensores[0].y === m.ascensores[0].tope },
    { bot: vuelta((m, j, k) => hacia(j, 36 * T + 6 - (mitad(m) - 1 - k) * 13),
      (m, j, k) => (m.puentes[2].firme ? hacia(j, 19 * T + 10 + k * 13) : 0)),
      hasta: (m) => m.puentes[1].firme && m.jugadores.every((j) => pies(j) < 15 * T || j.x < 23 * T) },
    { bot: vuelta(() => IZQ, (m, j, k) => (m.puentes[2].firme || j.x < 23 * T ? hacia(j, 19 * T + 10 + k * 13) : 0)), hasta: (m) => m.jugadores.every((j) => pies(j) > 15 * T || j.x < 29 * T) },
    { bot: (m, j, i) => {
      if (m.abierto) return avanzar(m, j, i);
      const [ultimo] = [...m.jugadores].sort((a, b) => a.x - b.x);
      return m.farol.de < 0 ? (j === ultimo ? IZQ : 0) : j.id === m.farol.de ? pasar(m, j, m.portal.x) : 0;
    }, hasta: fin.hasta }],
};
export default planes;
