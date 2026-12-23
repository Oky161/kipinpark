// Planes de bots del mundo "Bajo presión".
import { ACCION, CINTAS, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { acompanan, avanzar, Bot, empujaSolo, encima, Etapa, fin, hacia, ir, llegar, lugar, montar, Planes, pulso, puertas, rayos, saltarBicho, ventilador, escalar } from '../bots';

/** Semillas altas: el último hace de escalón en `c` y el anterior salta desde arriba. */
const escalon = (c: number): Etapa[] => [
  { bot: (m, j, i) => (i === m.jugadores.length - 1 ? llegar(m, j, c * T + 2) : 0),
    hasta: (m) => { const j = m.jugadores[m.jugadores.length - 1]; return j.piso && Math.abs(j.x - c * T - 2) < 3; } },
  { bot: (m, j, i) => {
    if (i !== m.jugadores.length - 2) return 0;
    const d = c * T + 2 - j.x;
    return d > 24 ? ir(m, j, 1) : hacia(j, c * T + 2) | pulso(m, SALTAR);
  }, hasta: (m) => !m.semillas.some((q) => Math.abs(q.x - c * T) < T) }];

/** En cadena: quien tiene lugar adelante atrae al que viene atrás y lo lanza. Al borde de un pozo espera a que lo crucen, y nadie deja lejos al último. */
const cadena: Bot = (m, j) => {
  if (j.dentro || j.en || j.tiro) return 0;
  const punta = j.x + j.w, pozo = (x: number) => m.nivel.mapa[10][Math.floor(x / T)] === '.';
  const sueltos = m.jugadores.filter((q) => q !== j && !q.en && !q.dentro), libre = Math.min(...sueltos.filter((q) => q.x > j.x).map((q) => q.x - punta), 9 * T);
  if (m.jugadores.some((q) => q.en === j.id)) {
    if (j.dir < 0) return DER;
    const cae = punta + Math.min(7 * T, libre - 13);
    return libre > 14 && !pozo(cae) && !pozo(cae + 11) ? pulso(m, ACCION) : pozo(punta + 3) ? 0 : DER;
  }
  const detras = sueltos.filter((q) => q.x < j.x).sort((a, b) => b.x - a.x), [atras] = detras;
  if (atras && !atras.tiro && !m.jugadores.some((q) => q.en === atras.id) && j.x - atras.x < 8 * T - 4 && libre > 4 * T && j.x < 97 * T) return j.dir > 0 ? IZQ : pulso(m, ACCION);
  if (detras.length === 1 && j.x - atras.x > 6 * T && j.x < 97 * T) return pozo(j.x - 4) || j.x - atras.x < 7.5 * T ? 0 : IZQ;
  return pozo(punta + 3) ? 0 : avanzar(m, j, 0);
};

const planes: Planes = {
  // Con aviso o rojo solo sigue quien está en el aire o sobre piso frágil.
  '12-quietos': (() => {
    const obedece = (b: Bot): Bot => (m, j, i) => {
      const s = m.senal(), fragil = m.pisos.some((p) => p.y === j.y + j.h && p.x < j.x + j.w && j.x < p.x + T);
      return s === 2 || (s === 1 && j.piso && !fragil) ? 0 : b(m, j, i);
    };
    return [
      { bot: obedece((m, j, i) => llegar(m, j, lugar(38, i))), hasta: (m: Mundo) => m.compuertas[0].abierta },
      { bot: obedece(avanzar), hasta: fin.hasta }];
  })(),
  // Sin pegarse al borde derecho, que corta los saltos, y de a uno en pozos y espinas.
  '19-camara-en-movimiento': [{
    bot: puertas([[14, 19, 23], [37, 47, 51]], (m, j, i) => {
      const borde = m.camara() + 384, k = Math.floor((j.x + j.w + 10) / T), pozo = m.nivel.mapa[10][k] === '.';
      const lleno = m.jugadores.some((q) => q !== j && (q.piso ? q.x > j.x + 24 && q.x < j.x + 70 : Math.abs(q.x - j.x) < 60));
      if (j.piso && ((borde - j.x < 2.5 * T && borde < m.ancho) || (pozo && lleno))) return 0;
      return avanzar(m, j, i);
    }), hasta: fin.hasta }],
  '13-a-oscuras': [...acompanan([{ bot: (m, j, i) => llegar(m, j, lugar(32, i)), hasta: (m) => m.compuertas[0].abierta }]), ...acompanan([escalar(63, (m) => m.farol.de >= 0)], 14, 43), fin],
  '31-contra-reloj': acompanan([...escalon(31), fin]),
  // Uno se sube a otro para pasar la puerta, y el último sostiene el puente.
  '14-se-viene-la-niebla': [
    { bot: (m, j, i) => {
      const n = m.jugadores.length;
      if (i === n - 1) return j.x + j.w < 18 * T ? DER : 0;
      return i === n - 2 ? DER | (j.x < 19 * T ? pulso(m, SALTAR) : 0) : 0;
    }, hasta: (m) => m.compuertas[0].abierta },
    { bot: (m, j) => {
      const ultimo = m.jugadores.reduce((p, q) => (q.x < p.x ? q : p));
      if (j === ultimo) return llegar(m, j, 49 * T + 4);
      return j.x > 55 * T - 8 || j.x + j.w < 54 * T + 8 || (m.puentes[0].firme && ultimo.x > Math.min(49 * T - 12, 54 * T - 13 * m.jugadores.length)) ? ir(m, j, 1) : 0;
    }, hasta: (m) => m.botones.some((b) => b.x > 60 * T && b.activo) }, fin],
  '34-todo-junto': acompanan([{ bot: rayos((m, j, i) => (j.id !== 2 && m.bloques[0].x > 20 * T ? hacia(j, 4 * T + i * 13) : empujaSolo(m, j, 2, 14))), hasta: (m) => m.bloques[0].x + m.bloques[0].w === 26 * T },
    ...ventilador(38, 49, 46).map((e) => ({ ...e, bot: rayos(e.bot) })),
    { bot: (m, j, i) => (j.x < 56 * T ? ir(m, j, 1) : saltarBicho(61, 71, false)(m, j, i)), hasta: (m) => m.jugadores.every((j) => j.x > 71 * T) },
    { bot: (m, j, i) => (j.x < 74 * T + 2 + i * 13 ? ir(m, j, 1) : 0), hasta: (m) => m.ascensores[0].y === m.ascensores[0].tope }, fin], 18),
  '97-que-no-quede-nadie': [{ bot: cadena, hasta: fin.hasta }],
  // En amarillo solo cruza quien llega; después del pozo se corre para dejar lugar.
  '98-la-camara-no-frena': [{ bot: (m, j, i) => {
    const s = m.reglas.semaforo!, queda = s.verde * 60 - m.tick % ((s.verde + s.rojo) * 60), borde = m.camara() + 24 * T;
    if (queda <= 2) return 0;
    const punta = j.x + j.w, mapa = m.nivel.mapa, peligro = (x: number) => mapa[10][Math.floor(x / T)] === '.' || mapa[9][Math.floor(x / T)] === '^';
    if (j.piso && borde < m.ancho && borde - punta < 3 * T && !peligro(j.x + 6)) return 0;
    if (j.piso && !peligro(j.x + 6) && [4, 12, 20].some((d) => peligro(punta + d))) {
      const lleno = m.jugadores.some((q) => q !== j && !q.muerto && (q.piso ? q.x > j.x + 24 && q.x < j.x + 62 : q.x > j.x - 20 && q.x < j.x + 50));
      if (queda < 45 || lleno) return 0;
    }
    // El último pozo sale de una cinta, que lo deja parado en el borde: espera a que haya lugar del otro lado y en la pantalla.
    if (j.piso && punta > 81.5 * T && j.x < 83 * T && (queda < 45 || (borde < m.ancho && borde - punta < 4.5 * T) || m.jugadores.some((q) => q !== j && !q.dentro && q.x > j.x && q.x < 89 * T && q.y >= j.y))) return 0;
    return avanzar(m, j, i);
  }, hasta: fin.hasta }],
  // De a dos: el de atrás carga al de adelante. En las cintas nadie camina, y en cada obstáculo se bajan y se vuelven a subir.
  '99-correr-cuesta': [{ bot: (m, j, i) => {
    const js = m.jugadores, n = js.length, k = i ^ 1, solo = k >= n;
    if (j.x > 112 * T) return avanzar(m, j, i);
    const cinta = (q: Jugador) => m.nivel.mapa[Math.floor((q.y + q.h + 2) / T)][Math.floor((q.x + 6) / T)] in CINTAS;
    // La cinta rápida termina en el pozo: en el borde se salta.
    const camina = (q: Jugador) => (q.piso && cinta(q) && !(q.x + q.w > 56 * T - 6 && q.x < 60 * T) ? 0 : ir(m, q, 1));
    if (solo) return camina(j);
    const lleva = js[i & ~1], va = js[i | 1], topes = [[56, 60], [83, 83.5]], [tope, pasado] = topes.find((c) => lleva.x < c[1] * T) ?? [0, 0], arriba = encima(va, lleva);
    // Si el par de adelante todavía está en el obstáculo, espera antes.
    const lleno = tope && js.some((q, p) => p > (i | 1) && !q.dentro && q.x > (tope - 3) * T && q.x < (pasado + 4) * T);
    const alBorde = tope && lleva.x + lleva.w > tope * T - 6;
    if (j === lleva) {
      if (arriba) return alBorde || cinta(j) || (lleno && j.x > (tope - 5) * T) ? 0 : DER;
      if (va.x > lleva.x + 3 * T) return camina(j);
      return tope && va.x > pasado * T && va.piso ? camina(j) : 0;
    }
    // Mientras espera no asoma por delante: le taparía el salto al que tiene pegado.
    if (arriba) return alBorde && !lleno ? DER | pulso(m, SALTAR) : lleno && j.x > lleva.x - 2 ? IZQ : 0;
    if (tope && j.x > (tope - 1.5) * T && alBorde) return j.x < (pasado + 1.5) * T || !j.piso ? DER : 0;
    return lleva.piso ? montar(m, j, lleva) : 0;
  }, hasta: fin.hasta }],
};
export default planes;
