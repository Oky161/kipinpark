// Planes de bots del mundo "Bajo presión".
import { ACCION, CINTAS, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { vidrioAlFinal, acompanan, avanzar, Bot, encima, fin, hacia, ir, llegar, lugar, montar, pasar, Planes, pulso, escalar } from '../bots';

type Hace = (m: Mundo, j: Jugador) => number;
const pies = (j: Jugador) => j.y + j.h;
/** Nivel 19: salta el pozo aunque el puente no esté. */
const porElPozo = (m: Mundo, j: Jugador, x: number): number => (x > 13 * T && j.x > 11 * T && j.x < 15 * T ? ((j.piso || j.x < 12.3 * T) && m.jugadores.some((q) => q !== j && q.x > j.x && q.x < 16.5 * T) ? 0 : DER | (j.x < 12.3 * T ? 0 : j.piso ? pulso(m, SALTAR) : SALTAR)) : pasar(m, j, x));
/** Nivel 31: por la escalera de la punta al piso de arriba, y se cae del otro lado. */
const porArriba: Hace = (m, j) => (pies(j) <= 4 * T || m.semillas.every((s) => s.x > 20 * T) ? DER : j.x > 3 * T - 4 ? pasar(m, j, 2 * T) : pulso(m, SALTAR));
/** Se tira al pozo de la punta y vuelve por el túnel. */
const porAbajo: Hace = (m, j) => (pies(j) <= 9 * T && m.semillas.some((s) => s.x > 20 * T) ? pasar(m, j, 37 * T) : m.semillas.some((s) => s.x > 20 * T) ? DER : pies(j) <= 9 * T || j.x > 28 * T ? IZQ : hacia(j, 27 * T) | pulso(m, SALTAR));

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
  // Uno salta el pozo y sostiene el puente; otro pasa la caja, con el primero encima, y desde ahí suben todos.
  '19-camara-en-movimiento': [
    { bot: (m, j, i) => {
      const n = m.jugadores.length, c = m.bloques[0];
      if (i === n - 1) return c.x < 262 ? porElPozo(m, j, 282) : j.piso && pies(j) === c.y ? hacia(j, c.x + 2) : hacia(j, c.x + 2) | (pies(j) > c.y ? pulso(m, SALTAR) : 0);
      const llega = m.jugadores[n - 1], sube = c.x >= 262 && !(llega.piso && pies(llega) === c.y);
      if (i === n - 2) return m.puentes[0].firme && !sube || c.x > 270 ? DER : 0;
      return c.x > 16 * T ? (j.x < 9 * T || !m.jugadores.some((q) => q !== j && q.x > j.x && q.x < 16 * T) ? porElPozo(m, j, c.x - 28 - 13 * (n - 3 - i)) : 0) : 0;
    }, hasta: (m) => m.bloques[0].x >= 21 * T },
    { bot: (m, j, i) => (j.x > 24 * T || pies(j) <= 8 * T && j.x > 21.5 * T ? avanzar(m, j, i) : porElPozo(m, j, [26 * T, 19 * T, 19 * T - 13, 19 * T - 26, 10 * T, 10 * T - 13, 10 * T - 26, 10 * T - 39][
      [...m.jugadores].filter((q) => !(q.x > 24 * T || pies(q) <= 8 * T && q.x > 21.5 * T)).sort((p, q) => q.x - p.x || p.id - q.id).indexOf(j)])), hasta: fin.hasta }],
  '13-a-oscuras': [...acompanan([{ bot: (m, j, i) => llegar(m, j, lugar(32, i)), hasta: (m) => m.compuertas[0].abierta }]), ...acompanan([escalar(63, (m) => m.farol.de >= 0)], 14, 43), fin],
  // Primero el reloj, que pide un hombro; después, uno para cada lado, y se juntan en el medio.
  '31-contra-reloj': [
    { bot: (m, j, i) => (i > 1 ? pasar(m, j, 19 * T + i * 13) : i ? hacia(j, 17 * T + 2) : j.piso && pies(j) === 9 * T && j.x < 15 * T ? pasar(m, j, 16 * T + 2) : hacia(j, 17 * T + 2) | pulso(m, SALTAR)), hasta: (m) => !m.relojes.length },
    { bot: (m, j, i) => (i > 1 ? (m.jugadores.length > 7 ? 0 : pasar(m, j, 9 * T - i * 13 + 26)) : i ? porAbajo(m, j) : porArriba(m, j)), hasta: (m) => !m.semillas.length && m.jugadores[0].x > 13 * T && m.jugadores[1].x < 25 * T && pies(m.jugadores[1]) <= 9 * T }, vidrioAlFinal, fin],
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
  // Empujan todos en fila, trepan por la caja y, en la cinta, no aflojan.
  '124-con-la-caja-a-cuestas': [
    { bot: () => DER, hasta: (m) => m.bloques[0].x + m.bloques[0].w === 26 * T },
    { bot: (m, j, i) => (j.x > 34 * T && j.y > 8 * T ? hacia(j, 43 * T - 14 - (m.jugadores.length - 1 - i) * 13) : ir(m, j, 1)), hasta: (m) => m.jugadores.every((j) => j.x >= 34 * T && j.piso) },
    { bot: () => DER, hasta: (m) => m.bloques[1].x + m.bloques[1].w === 58 * T }, fin],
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
    if (j.piso && punta > 56.5 * T && j.x < 58 * T && (queda < 45 || (borde < m.ancho && borde - punta < 4.5 * T) || m.jugadores.some((q) => q !== j && !q.dentro && q.x > j.x && q.x < 64 * T && q.y >= j.y))) return 0;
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
