// Planes de bots del mundo "En equipo".
import { ACCION, DER, ENTRAR, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { avanzar, bajarse, Bot, cazar, empujaSolo, encima, Etapa, fin, hacia, ir, lugar, montar, pasar, Planes, pulso } from '../bots';

/** Regla `mano`: el de más a la derecha de este lado lanza a los demás; uno del otro lado lo trae. */
export const lanzar = (orilla: number, otra: number, juntos = false): Etapa => ({
  bot: (m, j) => {
    if (j.en) return j.x > otra * T ? pulso(m, SALTAR) : 0;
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

/** Nivel 71: `frente` dice quién va adelante; después del escalón la fila queda al revés. */
const colgados = (): Etapa[] => {
  const quedaVerde = (m: Mundo) => 240 - m.tick % 360;
  const verde = (b: Bot): Bot => (m, j, i) => (quedaVerde(m) <= 2 || quedaVerde(m) < 50 && j.piso && !m.jugadores.some((q) => pende(m, q)) ? 0 : b(m, j, i));
  /** Colgado, o en pleno tironcito hacia arriba. */
  const pende = (m: Mundo, q: Jugador) => !q.dentro && !q.piso && (q.cuelga || m.jugadores.some((o) => o.piso && Math.abs(o.x - q.x) < 5 * T && q.y > o.y));
  const vacio = (m: Mundo, j: Jugador, s: 1 | -1) => m.nivel.mapa[Math.floor((j.y + 16) / T)]?.[Math.floor((s > 0 ? j.x + 15 : j.x - 4) / T)] !== '#';
  /** Avanza atado: salta con el de atrás cerca y, si alguien cuelga, retroceden todos los que están de este lado. */
  const fila = (frente: 1 | -1, resto: Bot): Bot => (m, j, i) => {
    const atras = m.jugadores[i - frente], colgado = [...m.jugadores].sort((a, b) => Math.abs(a.x - j.x) - Math.abs(b.x - j.x)).find((q) => pende(m, q));
    if (j === colgado) return j.cuelga || atras?.piso ? 0 : resto(m, j, i);
    if (colgado) return !j.piso || vacio(m, j, colgado.x > j.x ? -1 : 1) ? 0 : colgado.x > j.x ? IZQ : DER;
    const pide = resto(m, j, i), vuela = [m.jugadores[i - 1], m.jugadores[i + 1]].some((q) => q && !q.dentro && !q.piso);
    // Ni con un pozo entre él y el de atrás.
    const partido = !!atras && !atras.dentro && [...m.nivel.mapa[Math.floor((j.y + 16) / T)] ?? ''].slice(Math.floor((atras.x + 11) / T), Math.floor((j.x + 12) / T)).some((c) => c !== '#');
    // Ni sobre el de adelante, que después del pozo le hace lugar.
    const adelante = m.jugadores[i + frente], tapa = !!adelante && !adelante.dentro && adelante.x > j.x && adelante.x - j.x < 50;
    if (j.piso && (vuela || partido || tapa) && pide & DER && vacio(m, j, 1)) return 0;
    return j.piso && pide & DER && atras && !atras.dentro && !m.abierto && j.x - atras.x > (partido ? 62 : 36) ? 0 : pide;
  };
  const primero = (m: Mundo, frente: 1 | -1) => (frente > 0 ? m.jugadores.length - 1 : 0);
  /** El de adelante se deja caer en el pozo de `x` a buscar la semilla. */
  const bucear = (x: number, frente: 1 | -1, quedan: number): Etapa => ({
    bot: verde(fila(frente, (m, j, i) => {
      const k = Math.abs(i - primero(m, frente));
      // Recién subido, se aleja del borde para tomar carrera.
      if (m.semillas.length === quedan) return !k && j.piso && j.x > x * T - 20 ? IZQ : 0;
      if (k) return j.x < x * T - 22 - k * 13 ? ir(m, j, 1) : 0;
      const listo = m.jugadores.every((q, h) => h === i || q.piso && q.x > (x - 9) * T) && quedaVerde(m) > 180;
      return j.x < x * T - 14 ? ir(m, j, 1) : listo || !j.piso ? DER : 0;
    })),
    hasta: (m) => m.semillas.length === quedan && m.jugadores.every((j) => j.piso && j.x < x * T - 18) });
  // Las casillas de las semillas también son pozo.
  const va = (m: Mundo, j: Jugador) => ir(m, j, 1) | (j.piso && vacio(m, j, 1) ? pulso(m, SALTAR) : 0);
  const base = (m: Mundo) => m.jugadores[m.jugadores.length - 1];
  return [
    bucear(31, 1, 1),
    // Hasta el escalón: el de adelante es el que presta los hombros.
    { bot: verde(fila(1, (m, j, i) => (j.x < 33 * T + 4 ? va(m, j) : pasar(m, j, 42 * T + 4 - (m.jugadores.length - 1 - i) * 13)))), hasta: (m) => base(m).x > 42 * T + 2 && base(m).piso && m.jugadores.every((j, i) => j.y + j.h === 11 * T && j.x > 33 * T && (!i || j.x > m.jugadores[i - 1].x + 11)) },
    { bot: verde((m, j, i) => {
      const n = m.jugadores.length, b = base(m), sube = [...m.jugadores].reverse().findIndex((q) => q !== b && q.y + q.h > 8 * T || q !== b && !q.piso);
      if (j === b) return 0;
      if (j.y + j.h <= 8 * T && j.x > 42 * T + 5 && !encima(j, b)) return pasar(m, j, 43 * T + 20 + (n - 2 - i) * 13);
      if (n - 1 - i !== sube) return j.x < b.x - (n - 1 - i - Math.max(1, sube) + 1) * 13 - 8 && !m.jugadores.some((q) => q.x > j.x && q.x - j.x < 15 && q.y > 9 * T) ? DER : 0;
      if (encima(j, b)) return quedaVerde(m) > 80 ? DER | pulso(m, SALTAR) : 0;
      return j.y < 9 * T + 2 && j.vy < 0 && j.x > 41 * T + 8 ? DER : montar(m, j, b);
    }), hasta: (m) => m.jugadores.every((j, i) => j === base(m) || j.piso && j.y + j.h === 8 * T && Math.abs(j.x - 43 * T - 20 - (m.jugadores.length - 2 - i) * 13) < 3) },
    // Los de arriba caminan y el de abajo salta para quedar colgado.
    { bot: verde((m, j) => (j === base(m) ? j.piso && j.y > 8 * T ? pulso(m, SALTAR) : j.cuelga ? 0 : j.y < 8 * T ? DER : 0 : DER)), hasta: (m) => base(m).piso && base(m).y + base(m).h <= 8 * T },
    bucear(57, -1, 0),
    { bot: verde(fila(-1, (m, j, i) => (j.x < 67 * T ? va(m, j) : hacia(j, lugar(67, m.jugadores.length - 1 - i))))), hasta: (m) => m.compuertas[0].abierta },
    { bot: verde(fila(-1, avanzar)), hasta: fin.hasta }];
};

/** Nivel 72: de a dos, el de atrás guarda al de adelante y lo lleva hasta la fila que termina en `x`; ahí se baja. */
const llevar = (x: number): Etapa[] => {
  const lleva = (m: Mundo, j: Jugador) => m.jugadores.some((q) => q.en === j.id);
  const caminan = (m: Mundo) => m.jugadores.filter((q) => !q.en).sort((a, b) => b.x - a.x);
  const lugarEn = (m: Mundo, j: Jugador) => x * T - 26 - caminan(m).indexOf(j) * 28;
  return [{ bot: (m, j) => {
    if (j.en) return 0;
    const libres = caminan(m).filter((q) => !lleva(m, q)), k = libres.indexOf(j);
    if (k > 0 && k % 2) return j.dir < 0 ? DER : pulso(m, ACCION);
    if (k >= 0 && k < libres.length - 1) return 0;
    return j.x < lugarEn(m, j) - 1 ? ir(m, j, 1) : 0;
  }, hasta: (m) => m.jugadores.every((j) => j.en || Math.abs(j.x - lugarEn(m, j)) < 4) },
  { bot: (m, j) => (j.en ? pulso(m, SALTAR) : j.piso ? bajarse(m, j) : IZQ), hasta: (m) => m.jugadores.every((j) => !j.en && j.piso && !bajarse(m, j)) }];
};

/** Los que llegaron parados sobre otro siguen de largo hasta el piso. */
const alPiso: Etapa = { bot: (m, j) => (bajarse(m, j) || !j.piso ? DER : 0), hasta: (m) => m.jugadores.every((j) => j.piso && !bajarse(m, j)) };

/** Con energía, empujar a un compañero es gastar de gusto. */
const sinEmpujar = ({ bot, hasta }: Etapa): Etapa => ({ hasta, bot: (m, j, i) => {
  const pide = bot(m, j, i), s = pide & DER ? 1 : pide & IZQ ? -1 : 0;
  const pega = !!s && j.dir === s && !(pide & SALTAR) && m.jugadores.some((q) => q !== j && !q.en && !q.dentro && (q.x - j.x) * s >= 12 && (q.x - j.x) * s < 14 && Math.abs(q.y - j.y) < 14);
  return pega ? pide & ~(DER | IZQ) : pide;
} });

/** Nivel 73: por abajo a la derecha, por el medio a la izquierda y por arriba otra vez a la derecha. */
const vueltas: Bot = (m, j) => {
  if (m.abierto && Math.abs(j.x - m.portal.x - 2) < 8) return pulso(m, ENTRAR);
  const piso = j.y > 10 * T ? 0 : j.y > 5 * T ? 1 : 2, s = piso === 1 ? -1 : 1, anda = s > 0 ? DER : IZQ;
  const gira = (tecla: number) => tecla | (j.piso ? pulso(m, ACCION) : 0);
  // En los huecos: se da vuelta y vuelve enseguida para el otro lado.
  if (piso === 0 && j.x > 41 * T) return j.s > 0 ? j.x > 41 * T + 4 && j.piso ? gira(IZQ) : DER : IZQ;
  if (piso === 1 && j.x < 5 * T - 12) return j.s > 0 ? j.x < 5 * T - 16 && j.piso ? gira(DER) : IZQ : DER;
  // La semilla está en el piso.
  if (piso === 1 && m.semillas.length && j.s < 0 && j.x < 39 * T) return gira(0);
  const pared = piso === 2 && j.s > 0 && 24 * T - j.x - j.w < 16 && j.x < 24 * T;
  const e = m.espinas.filter((q) => (j.s > 0 ? q.y > j.y : q.y < j.y + 4) && Math.abs(q.y - j.y) < 20 && (q.x + q.w / 2 - j.x - 6) * s > 0).sort((a, b) => (a.x - b.x) * s)[0];
  const lejos = e ? s > 0 ? e.x - j.x - j.w : j.x - e.x - e.w : 99;
  if (e && lejos < 14 && !m.espinas.some((q) => q.y === e.y && q.x === e.x + s * T)) return anda | pulso(m, SALTAR);
  return e && lejos < 14 ? gira(anda) : anda | (pared ? pulso(m, SALTAR) : 0);
};

const planes: Planes = {
  '21-cajas-de-colores': [{ bot: (m, j) => empujaSolo(m, j, 1, 10), hasta: (m) => m.bloques[0].x === 18 * T },
    { bot: (m, j) => empujaSolo(m, j, 2, 28), hasta: (m) => m.compuertas[0].abierta }, fin],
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
  // No arranca un salto ni pisa lo frágil si le queda poco turno.
  '30-por-turnos': [{ bot: (m, j, i) => {
    const queda = 240 - m.tick % 240, k = Math.floor((j.x + j.w + 6) / T), c = m.nivel.mapa[10][k];
    return queda < 50 && j.piso && (c === '.' || c === '~') && m.nivel.mapa[10][Math.floor((j.x + 6) / T)] === '#' ? 0 : avanzar(m, j, i);
  }, hasta: fin.hasta }],
  // Sobre la cinta no hace falta caminar.
  '29-poca-energia': [{ bot: (m, j, i) => {
    const abajo = m.nivel.mapa[Math.floor((j.y + 16) / T)]?.[Math.floor((j.x + 6) / T)];
    const espina = j.x > 43 * T && j.x < 46 * T;
    return abajo === '>' && !espina && !m.abierto ? 0 : j.x < 10 * T && m.jugadores[i + 1]?.x < j.x + 14 ? 0 : avanzar(m, j, i);
  }, hasta: fin.hasta }],
  // Todos piden lo mismo; cada uno solo mueve sus teclas.
  '15-un-solo-tuki': [
    { bot: (m, j) => (j.x < 23 * T ? ir(m, j, 1) : cazar(m, j)), hasta: (m) => !m.bichos.length }, fin],
  '71-colgados-en-rojo': colgados(),
  '72-viaje-de-a-dos': [...llevar(16), lanzar(16, 22, true), alPiso, ...llevar(46), lanzar(46, 52, true), alPiso, lanzar(62, 68, true), alPiso, ...llevar(100), fin].map(sinEmpujar),
  '73-un-tuki-por-el-techo': [{ bot: vueltas, hasta: fin.hasta }],
};
export default planes;
