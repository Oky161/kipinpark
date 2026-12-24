// Planes de bots del mundo "En equipo".
import { ACCION, DER, IZQ, Jugador, Mundo, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { acompanan, avanzar, Bot, empujaSolo, Etapa, fin, hacia, ir, lugar, pasar, Planes, pulso, escalar, vidrioAlFinal } from '../bots';
import { Hace, porElTecho, unSoloTuki } from '../../game/src/bots/compartido';

/** Regla `mano`: el de más a la derecha de este lado lanza a los demás; uno del otro lado lo trae. */
export const lanzar = (orilla: number, otra: number, juntos = false): Etapa => ({
  bot: (m, j) => {
    if (j.en) return j.x > otra * T ? pulso(m, BAJAR) : 0;
    if (j.x > otra * T - 12) {
      const falta = m.jugadores.filter((q) => q.x < otra * T - 12 || q.en);
      const primero = [...m.jugadores].filter((q) => q.x > otra * T - 12 && !q.en).sort((a, b) => a.x - b.x)[0];
      if (falta.length === 1 && j === primero && !falta[0].en && falta[0].piso) return j.x > otra * T + 6 ? IZQ : j.dir > 0 ? IZQ : pulso(m, ACCION);
      // Si hay poco lugar, el primero que cruza se va más lejos.
      if (juntos) return j.x < otra * T + 20 + m.jugadores.filter((q) => q !== j && (q.en || q.x < j.x)).length * 13 ? DER : 0;
      return j.x < (otra + 3) * T + j.id * 13 ? DER : 0;
    }
    const aca = m.jugadores.filter((q) => q.x < otra * T - 12 && q.piso && !q.en).sort((a, b) => b.x - a.x);
    if (j !== aca[0]) return aca[0] && j.x < aca[0].x - 16 ? DER : 0;
    if (j.x < orilla * T - (j.dir < 0 ? 40 : 24)) return DER;
    const lleva = m.jugadores.some((q) => q.en === j.id);
    if (lleva) return j.dir < 0 ? DER : m.jugadores.some((q) => q.x > orilla * T && q.x < (juntos ? otra * T + 19 : (otra + 2) * T)) ? 0 : pulso(m, ACCION);
    if (aca.length < 2 && !m.jugadores.some((q) => !q.piso && q.x < otra * T)) return j.dir < 0 ? DER : 0;
    return j.dir > 0 ? IZQ : pulso(m, ACCION);
  }, hasta: (m) => m.jugadores.every((j) => !j.en && j.piso && j.x > otra * T - 12) });

/** Nivel 123: caminan juntos y cada uno salta la calavera cuando la tiene adelante; en la cinta, antes. */
const alPaso: Bot = (m, j) => DER | (j.piso && m.prohibidos.some((p) => p.x > j.x && p.x - j.x - j.w < (j.x > 45 * T ? 10 : 6)) ? pulso(m, SALTAR) : 0);

/** Un personaje para todos: lo mismo que los bots de la sala, con las teclas de a toques. */
const solo = (hace: Hace): Bot => (m) => {
  const p = hace(m), toca = p & (ACCION | SALTAR);
  return (p & ~toca) | pulso(m, toca);
};
/** Pasa por encima de los que duermen, en vez de esperar a que les toque. */
const saltando = (b: Bot): Bot => (m, j, i) => {
  const p = b(m, j, i), tapa = m.jugadores.some((q) => q !== j && !q.dentro && q.x > j.x && q.x - j.x < 17 && Math.abs(q.y - j.y) < 12);
  return p & DER && tapa ? p | pulso(m, SALTAR) : p;
};
/** Nivel 155: los demás se duermen en la cinta de arriba y el último, despierto, sostiene el botón de la otra. */
const dormidos: Bot = (m, j, i) => {
  const abierta = m.botones.some((b) => b.fijo && b.activo), pies = j.y + j.h, pasados = m.jugadores.filter((q) => q.x > 23 * T);
  if (j.x > 23 * T) return abierta || pasados.some((q) => q.x > j.x && q !== j && q.x > 31 * T) ? saltando(avanzar)(m, j, i) : pasar(m, j, 32 * T + 2);
  if (i === m.jugadores.length - 1 && !abierta) return pasar(m, j, m.jugadores.slice(0, -1).every((q) => q.x > 14 * T) ? 2 * T + 6 : 5 * T + 4);
  if (pies <= 8 * T && j.x > 14 * T) return DER;
  // Se cayó al pasillo de abajo: vuelve a los escalones.
  if (pies > 10 * T && j.x > 12 * T) return IZQ;
  return j.x > 9 * T ? DER | pulso(m, SALTAR) : pasar(m, j, 9 * T + 4);
};

/** Nivel 29: de a pares, el de adelante guarda al de atrás y lo suelta en el botón. Si sobra uno, va caminando. */
const suelta = (m: Mundo, i: number) => m.jugadores.length - 1 - i;
const deAPares: Etapa[] = [
  { bot: (m, j, i) => { const k = suelta(m, i); return k % 2 || !i ? 0 : m.jugadores[i - 1].en ? 0 : j.dir > 0 ? IZQ : m.brotes.some((b) => b.de === j.id) ? 0 : pulso(m, ACCION); },
    hasta: (m) => m.jugadores.every((j, i) => !!j.en || suelta(m, i) % 2 === 0) && !m.brotes.length },
  { bot: (m, j, i) => (j.en ? 0 : ir(m, j, 1) && j.x >= m.botones[0].x + m.botones[0].w - 14 - Math.floor(suelta(m, i) / 2) * 27 ? 0 : ir(m, j, 1)),
    hasta: (m) => m.jugadores.every((j, i) => !!j.en || j.piso && j.x >= m.botones[0].x + m.botones[0].w - 14 - Math.floor(suelta(m, i) / 2) * 27) },
  { bot: (m, j) => (j.en ? pulso(m, BAJAR) : 0), hasta: (m) => m.compuertas[0].abierta }, fin];

const planes: Planes = {
  '21-cajas-de-colores': acompanan([{ bot: (m, j) => empujaSolo(m, j, 1, 10), hasta: (m) => m.bloques[0].x + m.bloques[0].w === 20 * T },
    { bot: (m, j) => empujaSolo(m, j, 2, 28), hasta: (m) => m.compuertas[0].abierta }, escalar(54, (m) => m.farol.de >= 0), fin]),
  // Saltan de a uno, con el de atrás cerca; el que cuelga trepa.
  '11-atados': (() => {
    const atado = (m: Mundo, j: Jugador, i: number) => {
      const atras = m.jugadores[i - 1];
      if (j.cuelga) return 0;
      // Al que cuelga se lo sube caminando hacia el otro lado.
      const caido = [atras, m.jugadores[i + 1]].find((q) => q && q.cuelga && !q.dentro);
      if (caido && j.piso) return caido.x > j.x ? IZQ : DER;
      if (j.piso && atras && !atras.dentro && !m.abierto && j.x - atras.x > 36) return 0;
      return avanzar(m, j, i);
    };
    return [
      { bot: (m: Mundo, j: Jugador, i: number) => (j.x < 41 * T ? atado(m, j, i) : hacia(j, lugar(42, i))), hasta: (m: Mundo) => m.compuertas[0].abierta },
      { bot: atado, hasta: fin.hasta }];
  })(),
  '28-mano-larga': [lanzar(18, 24), fin],
  '155-uno-despierto-por-vez': [{ bot: dormidos, hasta: (m) => m.jugadores.every((q) => q.x > 23 * T && q.piso) && m.botones.some((b) => b.fijo && b.activo) }, vidrioAlFinal, fin],
  '29-poca-energia': deAPares,
  // Todos piden lo mismo; cada uno solo mueve sus teclas.
  '15-un-solo-tuki': [{ bot: solo(unSoloTuki), hasta: fin.hasta }],
  '123-al-mismo-paso': [{ bot: alPaso, hasta: (m) => m.jugadores.every((j) => j.x > 57 * T && j.piso) }, fin],
  '73-un-tuki-por-el-techo': [{ bot: solo(porElTecho), hasta: fin.hasta }],
};
export default planes;
