// Planes de bots del mundo "En equipo".
import { ACCION, DER, IZQ, Jugador, Mundo, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { acompanan, avanzar, Bot, empujaSolo, Etapa, fin, hacia, ir, lugar, pasar, Planes, pulso, escalar } from '../bots';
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

/** Nivel 29: los dos primeros van a la lámpara, uno guardado; los demás, quietos hasta que vuelven. */
const lleva = (m: Mundo, j: Jugador) => m.jugadores.some((q) => q.en === j.id);
const buscan: Etapa[] = [
  { bot: (m, j, i) => (i || lleva(m, j) ? 0 : pulso(m, ACCION)), hasta: (m) => m.jugadores[1].en === 1 },
  { bot: (m, j, i) => (i ? 0 : j.x > 12 * T + 6 ? IZQ : pulso(m, ACCION)), hasta: (m) => !m.jugadores[1].en && m.jugadores[1].piso },
  { bot: (m, j, i) => (i === 1 ? ir(m, j, -1) : 0), hasta: (m) => m.farol.de === 2 },
  { bot: (_m, j, i) => (i === 1 && j.x < 5 * T - 4 ? DER : 0), hasta: (m) => m.jugadores[1].x >= 5 * T - 4 && m.jugadores[1].piso },
  { bot: (m, _j, i) => (i ? 0 : pulso(m, ACCION)), hasta: (m) => m.jugadores[1].en === 1 && !m.brotes.length }];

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
  '155-uno-despierto-por-vez': [{ bot: dormidos, hasta: fin.hasta }],
  '29-poca-energia': [...buscan, { bot: (m, j, i) => (i ? 0 : pasar(m, j, m.portal.x + 2)), hasta: (m) => Math.abs(m.jugadores[0].x - m.portal.x - 2) < 2 && m.jugadores[0].piso },
    { bot: (m, _j, i) => (i === 1 ? pulso(m, BAJAR) : 0), hasta: (m) => m.abierto }, fin],
  // Todos piden lo mismo; cada uno solo mueve sus teclas.
  '15-un-solo-tuki': [{ bot: solo(unSoloTuki), hasta: fin.hasta }],
  '123-al-mismo-paso': [{ bot: alPaso, hasta: (m) => m.jugadores.every((j) => j.x > 57 * T && j.piso) }, fin],
  '73-un-tuki-por-el-techo': [{ bot: solo(porElTecho), hasta: fin.hasta }],
};
export default planes;
