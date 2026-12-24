// Planes de bots de los mundos "Primeros pasos" y "Cajas y botones".
import { BAJAR, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { llevarla, acompanan, avanzar, vidrioAlFinal, Bot, encima, Etapa, fin, hacia, ir, lugar, montar, nada, pasar, Planes, pulso, sostener, escalar } from '../bots';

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

/** Nivel 133: cada uno en su lugar arriba del ascensor. */
const aBordo = (m: Mundo, j: Jugador, i: number) => (pies(j) > m.ascensores[0].y ? DER | (j.x + j.w > 10 * T + 6 || pies(j) > 11 * T ? pulso(m, SALTAR) : 0) : hacia(j, lugar(11, i)));

/** Nivel 121: el piso se va mientras su par cambia de botón; saltan todos al llegar a esa parte. */
const saltito = (m: Mundo, j: Jugador) => j.piso && m.puentes.some((p) => Math.abs(p.y - pies(j)) < 2 && j.x >= p.x + 18 && j.x < p.x + 32);
const planes: Planes = {
  // La caja hace de escalón contra la puerta y uno se sube al otro; después, lo mismo para la lámpara, sin caja.
  '02-empujon': acompanan([
    { bot: () => DER, hasta: (m) => m.bloques[0].x + m.bloques[0].w === 19 * T },
    { bot: (m, j, i) => {
      const n = m.jugadores.length, abajo = m.jugadores[n - 1], x = 19 * T - 12;
      if (i < n - 2) return 0;
      if (j === abajo) return j.x < 17 * T + 4 && j.piso ? pasar(m, j, x) : hacia(j, x, 0);
      if (j.x > 20 * T) return DER;
      return j.y + j.h <= abajo.y && j.x > x - 10 ? DER | pulso(m, SALTAR) : abajo.x === x && abajo.piso ? montar(m, j, abajo) : 0;
    }, hasta: (m) => m.compuertas[0].abierta },
    escalar(32, (m) => m.farol.de >= 0), fin]),
  // Unos hacen de escalera, uno pasa por arriba y sostiene el botón.
  '01-un-hombro-amigo': [escalar(14, (m) => m.compuertas[0].abierta, { meta: 19 * T + 8 }),
    { bot: (m, j) => sostener(m, j, 19 * T + 8), hasta: (m) => m.jugadores.every((j) => j.x + j.w > 14 * T) }, fin],
  '03-subida-completa': [{ bot: (_m, j) => (j.x < 10 * T + 2 + (j.id - 1) * 13 ? DER : 0), hasta: (m) => m.ascensores[0].y === m.ascensores[0].tope }, fin],
  // Todos al botón, corren, y uno sostiene el segundo puente.
  '06-puente-apurado': [
    { bot: (_m, j, i) => hacia(j, lugar(11, i)), hasta: (m) => m.botones[0].activo },
    { bot: () => DER, hasta: (m) => m.jugadores.every((j) => j.x > 30 * T) },
    { bot: (_m, j, i) => (i ? (_m.puentes[1].firme || j.x < 35 * T ? DER : 0) : hacia(j, 33 * T + 2)), hasta: (m) => m.botones[2].activo }, fin],
  // Todos menos uno sostienen la campana y el puente hasta que el otro vuelve.
  '197-que-nadie-salte': [
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? pasar(m, j, 23 * T - 12) : pasar(m, j, 15 * T + 1 + i * 13)), hasta: (m) => m.jugadores.every((j, i) => j.piso && Math.abs(j.x - (i === m.jugadores.length - 1 ? 23 * T - 12 : 15 * T + 1 + i * 13)) < 4) },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? DER : 0), hasta: (m) => m.farol.de >= 0 },
    { bot: (m, j) => (j.id === m.farol.de ? pasar(m, j, m.portal.x + 2) : 0), hasta: (m) => m.abierto }, fin],
  // Uno se queda en cada botón; otro se deja caer justo arriba de la lámpara y vuelve por la escalera.
  '134-la-lampara-del-sotano': [
    { bot: (m, j, i) => (i ? pasar(m, j, 23 * T + 2 + (i - 1) * 13) : 0), hasta: (m) => m.puentes.every((p) => p.firme) },
    { bot: (m, j, i) => (i ? 0 : j.piso && pies(j) === 7 * T && j.x === m.farol.x - 1 ? pulso(m, BAJAR) : pies(j) > 7 * T ? 0 : pasar(m, j, m.farol.x - 1) || hacia(j, m.farol.x - 1, 0)), hasta: (m) => m.farol.de === 1 && m.jugadores[0].piso && pies(m.jugadores[0]) === 12 * T },
    { bot: (m, j, i) => (i ? 0 : DER | (j.x < 13 * T || j.piso && m.tick % 2 ? 0 : SALTAR)), hasta: (m) => m.jugadores[0].piso && pies(m.jugadores[0]) === 7 * T }, llevarla, fin],
  // Suben todos, uno se tira a buscar la lámpara antes de que baje el ascensor, y vuelven a subir.
  '133-debajo-del-ascensor': [
    { bot: (m, j, i) => aBordo(m, j, i), hasta: (m) => m.ascensores[0].y === m.ascensores[0].tope },
    { bot: (_m, j, i) => (i ? 0 : hacia(j, pies(j) < 11 * T ? 10 * T : _m.farol.x)), hasta: (m) => m.farol.de === 1 },
    { bot: (m, j, i) => (i ? 0 : IZQ | (j.piso ? pulso(m, SALTAR) : SALTAR)), hasta: (m) => m.jugadores[0].x < 10 * T },
    { bot: (m, j, i) => (i || m.ascensores[0].y === m.ascensores[0].base || pies(j) < 11 * T - 2 ? aBordo(m, j, i) : 0), hasta: (m) => m.ascensores[0].y === m.ascensores[0].tope }, fin],
  // Primero la lámpara y después la caja.
  '136-la-lampara-del-pozo': [
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? ir(m, j, 1) : 0), hasta: (m) => m.farol.de >= 0 },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? pasar(m, j, m.bloques[0].x - 14) : 0), hasta: (m) => m.jugadores.every((j) => j.piso && j.x + j.w < m.bloques[0].x) },
    { bot: () => DER, hasta: (m) => m.bloques[0].y > 8 * T }, fin],
  // La caja reemplaza a uno, que va a abrir del otro lado.
  '137-el-boton-pide-a-todos': [
    { bot: (m, j, i) => (i < m.jugadores.length - 1 ? pasar(m, j, T + 1 + i * 13) : j.x >= m.bloques[0].x + m.bloques[0].w ? IZQ : pasar(m, j, m.bloques[0].x + m.bloques[0].w + 3)),
      hasta: (m) => m.bloques[0].x < 9 * T - 8 && m.botones[0].activo },
    { bot: (m, j, i) => (i < m.jugadores.length - 1 ? pasar(m, j, T + 1 + i * 13) : ir(m, j, 1)), hasta: (m) => m.botones[1].activo }, fin],
  // Vuelven a buscar la caja y la suben con ellos: arriba queda sosteniendo el puente.
  '138-un-solo-viaje': [{ bot: (m, j) => (j.x + j.w <= m.bloques[0].x ? DER : pasar(m, j, m.bloques[0].x - 14)), hasta: (m) => m.ascensores[0].trabado && m.bloques[0].y === 5 * T }, fin],
  // De a pares, uno justo arriba del otro: cada uno le sostiene el piso a su par. Si sobra uno, va abajo, atrás de todos.
  '121-piso-prestado': [
    { bot: (m, j, i) => {
      const n = m.jugadores.length, p = Math.floor(n / 2), r = n - 1 - i, k = r === 2 * p ? p : r % p, x = 16 * T - 14 - k * 13;
      if (r >= p) return m.jugadores.slice(n - p).every((q) => pies(q) === 7 * T) ? hacia(j, x, 0) : 0;
      if (pies(j) <= 7 * T) return j.piso ? hacia(j, x, 0) : DER;
      if (k && pies(m.jugadores[i + 1]) > 7 * T) return 0;
      const desde = pies(j) === 10 * T ? 122 : pies(j) === 9 * T ? 144 : 176;
      return !j.piso ? DER : Math.abs(j.x - desde) < 4 ? pulso(m, DER | SALTAR) : pies(j) === 10 * T ? pasar(m, j, desde) : hacia(j, desde);
    }, hasta: (m) => { const n = m.jugadores.length, p = Math.floor(n / 2); return m.jugadores.every((j, i) => j.piso && (j.x === 16 * T - 14 - (n - 1 - i === 2 * p ? p : (n - 1 - i) % p) * 13 && pies(j) === (n - 1 - i < p ? 7 : 10) * T)); } },
    { bot: (m, j) => DER | (saltito(m, j) ? pulso(m, SALTAR) : 0), hasta: (m) => m.jugadores.every((j) => j.x > 52 * T && j.piso && j.y > 8 * T) },
    escalar(63, (m) => m.farol.de >= 0), fin],
  '63-pisos-que-se-turnan': [
    { bot: (m, j, i) => hacia(j, i < mitad(m) ? 6 * T + 2 + i * 13 : 25 * T - (m.jugadores.length - 1 - i) * 13), hasta: (m) => m.botones.some((b) => b.activo) },
    ...[0, 1, 2].flatMap((k) => [turno(true, k), turno(false, k)]),
    vidrioAlFinal,
    { bot: (m, j, i) => (m.abierto ? avanzar(m, j, i) : m.farol.de === j.id ? pasar(m, j, m.portal.x + 2) : 0), hasta: fin.hasta }],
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
    // El botón corre desde que se aprieta: lo pisan cuando los de abajo ya están junto a las espinas.
    { bot: vuelta((m, j, k) => hacia(j, m.botones[1].activo || m.jugadores.every((q) => pies(q) < 15 * T || q.x < 31 * T) ? 36 * T + 6 - (mitad(m) - 1 - k) * 13 : 39 * T + 2 + k * 13),
      (m, j, k) => (m.puentes[2].firme || j.x < 23 * T ? hacia(j, 19 * T + 10 + k * 13) : hacia(j, 28 * T + 4 + k * 13))),
      hasta: (m) => m.puentes[1].firme && m.jugadores.every((j) => pies(j) < 15 * T || j.x < 23 * T) },
    { bot: vuelta(() => IZQ, (m, j, k) => (m.puentes[2].firme || j.x < 23 * T ? hacia(j, 19 * T + 10 + k * 13) : 0)), hasta: (m) => m.jugadores.every((j) => pies(j) > 15 * T || j.x < 29 * T) },
    { bot: (m, j, i) => {
      if (m.abierto) return avanzar(m, j, i);
      const [ultimo] = [...m.jugadores].sort((a, b) => a.x - b.x);
      return m.farol.de < 0 ? (j === ultimo ? IZQ : 0) : j.id === m.farol.de ? pasar(m, j, m.portal.x) : 0;
    }, hasta: fin.hasta }],
};
export default planes;
