// Planes de bots del mundo "Poderes".
import { DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { vidrioAlFinal, alPortal, avanzar, bajoVidrio, escalar, Etapa, fin, hacia, ir, lugar, pasar, Planes, pulso } from '../bots';

const caminos = new WeakMap<Mundo, Map<string, number[]>>();
/** A cuántas casillas está cada una de la casilla `x, y`, sin pasar por paredes, pinchos ni el cañón `k`. Las compuertas no cuentan: se espera ahí. */
const distancias = (m: Mundo, x: number, y: number): number[] => {
  const { mapa } = m.nivel, ancho = mapa[0].length, clave = `${x},${y}`;
  const guardados = caminos.get(m) ?? new Map<string, number[]>();
  caminos.set(m, guardados);
  let d = guardados.get(clave);
  if (d) return d;
  d = mapa.join('').split('').map(() => Infinity);
  const cola = [[x, y]];
  d[y * ancho + x] = 0;
  for (const [a, b] of cola) for (const [p, q] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) {
    if (!mapa[q]?.[p] || '#^k'.includes(mapa[q][p]) || mapa[q + 1]?.[p] === '^' || d[q * ancho + p] < Infinity) continue;
    d[q * ancho + p] = d[b * ancho + a] + 1;
    cola.push([p, q]);
  }
  guardados.set(clave, d);
  return d;
};
/** Vuela hasta la casilla `x, y` por el camino más corto. */
const volarA = (m: Mundo, j: Jugador, x: number, y: number): number => {
  const d = distancias(m, x, y), ancho = m.nivel.mapa[0].length;
  let a = Math.floor((j.x + 6) / T), b = Math.floor((j.y + 7) / T);
  for (let i = 0; i < 2; i++) {
    const [p, q] = [[a, b], [a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]].sort((v, w) => d[v[1] * ancho + v[0]] - d[w[1] * ancho + w[0]])[0];
    a = p; b = q;
  }
  // Si se cruza con otro de frente, de a ratos uno sube y el otro baja.
  const cruce = m.tick % 128 < 64 ? m.jugadores.find((q) => q !== j && !q.dentro && Math.abs(q.x - j.x) < 16 && Math.abs(q.y - j.y) < 14) : undefined;
  return hacia(j, a * T + 2, 2) | ((cruce ? cruce.id < j.id : j.y > b * T + 4) && j.vy > -0.33 ? pulso(m, SALTAR) : 0);
};
const casilla = (q: { x: number; y: number }): [number, number] => [Math.floor(q.x / T), Math.floor(q.y / T)];

const pies = (j: Jugador): number => j.y + j.h;
const todos = (m: Mundo, si: (j: Jugador, i: number) => boolean): boolean => m.jugadores.every(si);
/** De los que faltan, le toca al que está más cerca de `x`. */
const turno = (m: Mundo, x: number, falta: (q: Jugador) => boolean): Jugador | undefined =>
  m.jugadores.filter(falta).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x) || a.id - b.id)[0];

/** Nivel 160: la pared del portal, la del farol y el suelo entre las dos. */
const IZQUIERDA = 7 * T, DERECHA = 33 * T, ABAJO = 12 * T;
/** Del suelo de la derecha a la plataforma del medio: sale de abajo del borde y salta. */
const alMedio = (m: Mundo, j: Jugador): number | undefined => (j.x < 22 * T || pies(j) <= 9 * T ? undefined
  : !j.piso ? (pies(j) <= 9 * T + 6 || j.x > 27 * T ? IZQ : 0) : j.x < 26 * T + 4 ? DER : j.x > 27 * T ? pasar(m, j, 26 * T + 8) : pulso(m, SALTAR));
const contraLaIzquierda = (m: Mundo): boolean => m.bloques[0].x <= IZQUIERDA + 1 && m.bloques[0].y >= 11 * T;

/** Salta debajo de la zona que cambia el tamaño, en la columna `c`. */
const tocar = (m: Mundo, j: Jugador, c: number): number => {
  const x = c * T + 8 - j.w / 2;
  return Math.abs(j.x - x) < 5 ? pulso(m, SALTAR) : pasar(m, j, x);
};
/** Nivel 161: la pared con el hueco abajo. */
const PARED = 17 * T, PASADA = 19 * T;

/** Nivel 162: los que sostienen los puentes; el primero empuja la caja. */
const sostienen = (m: Mundo, i: number): boolean => i >= Math.floor(m.jugadores.length / 2);

const planes: Planes = {
  // El farol, con un hombro; la caja va del otro lado, donde tienen que subir todos.
  '160-dos-paredes-altas': [
    { bot: (m, j, i) => {
      const n = m.jugadores.length, abajo = m.jugadores[n - 1];
      if (j === abajo) return pasar(m, j, DERECHA - 13);
      if (i !== n - 2) return pasar(m, j, 16 * T + 2 + i * 13);
      if (pies(j) <= 8 * T && j.x > DERECHA - 8) return hacia(j, m.farol.x);
      if (Math.abs(abajo.x - DERECHA + 13) > 2 || !abajo.piso) return pasar(m, j, 29 * T);
      return pies(j) <= abajo.y && j.piso ? DER | pulso(m, SALTAR) : j.piso ? pasar(m, j, DERECHA - 13 - 22) | (j.x > DERECHA - 13 - 30 ? DER | pulso(m, SALTAR) : 0) : pies(j) > abajo.y ? 0 : DER;
    }, hasta: (m) => m.farol.de >= 0 },
    { bot: (m, j, i) => {
      const b = m.bloques[0], cayo = b.y > 8 * T;
      if (i) return !cayo && pies(j) <= 9 * T && j.x < 26 * T ? pasar(m, j, 25.5 * T + i * 13) : j.x > 32 * T ? IZQ : 0;
      if (!cayo && m.jugadores.some((q, k) => k && q.x < b.x + b.w)) return 0;
      if (!cayo) return alMedio(m, j) ?? (j.x < b.x + b.w ? pasar(m, j, b.x + b.w + 3) : IZQ);
      // La caja cae pegada al borde: camina por encima y la empuja desde abajo de la plataforma.
      return pies(j) <= 9 * T ? IZQ : j.x < b.x + b.w ? (j.piso ? j.x < b.x - 16 || pies(j) <= b.y ? DER : pulso(m, SALTAR) | (j.x > b.x - 14 ? IZQ : DER) : DER) : IZQ;
    }, hasta: contraLaIzquierda },
    { bot: (m, j) => {
      const b = m.bloques[0];
      if (j.dentro) return 0;
      if (pies(j) <= 8 * T && j.x < IZQUIERDA) return m.abierto && Math.abs(j.x - m.portal.x - 2) < 6 ? alPortal(m, j) : m.abierto || j.id === m.farol.de ? pasar(m, j, m.portal.x + 2) : j.x < 4 * T ? DER : j.x > 5 * T ? IZQ : 0;
      const vuelve = alMedio(m, j);
      if (vuelve !== undefined) return vuelve;
      // Primero sube quien trae el farol.
      if (j !== (m.jugadores.find((q) => !m.abierto && q.id === m.farol.de && pies(q) > 8 * T) ?? turno(m, 0, (q) => !q.dentro && !(pies(q) <= 8 * T && q.x < IZQUIERDA)))) return j.x < 10 * T ? DER : j.x > 12 * T + j.id * 4 ? IZQ : 0;
      return pies(j) <= b.y || !j.piso ? IZQ | pulso(m, SALTAR) : ir(m, j, -1);
    }, hasta: fin.hasta }],
  '23-escudo': [{ bot: (m, j, i) => { // el del escudo espera pasando el escalón, y van todos en fila detrás de él
    const n = m.jugadores.length, e = m.jugadores[n - 1], x = e.x - (n - 1 - i) * 13;
    if (j !== e) return e.x < 22 * T - 2 || j.x >= x ? 0 : j.x > 16 * T ? DER : ir(m, j, 1);
    return j.x >= 22 * T && j.x < 23 * T && m.jugadores.some((q, k) => q.x < x - (n - 1 - k) * 13 - 6) ? 0 : j.x < 16 * T ? ir(m, j, 1) : hacia(j, 39 * T + 2);
  },
    hasta: (m) => m.botones[0].activo && !m.tiros.length },
    { bot: (m, j, i) => (j.x > (50 - i) * T ? 0 : ir(m, j, 1)), hasta: (m) => m.jugadores.every((j) => j.x > 42 * T && j.piso) }, escalar(54, (m) => m.farol.de >= 0, { lejos: true }), fin],
  // Crecen más allá de la caja y vuelven a empujarla.
  '26-chicos-y-grandes': [
    { bot: (m, j, i) => (j.w === 20 ? (j.x < 48.5 * T + i * 21 ? DER : 0) : j.x > 44 * T ? hacia(j, 43 * T) : j.w === 7 && m.jugadores.some((q) => q !== j && q.w === 7 && q.x > j.x && q.x - j.x < 14) ? 0 : ir(m, j, 1)),
      hasta: (m) => m.jugadores.every((j) => j.w === 20 && j.piso) },
    { bot: (m, j, i) => pasar(m, j, m.bloques[0].x - 21 - (m.jugadores.length - 1 - i) * 21), hasta: (m) => m.jugadores.every((j) => j.piso && j.x + j.w <= m.bloques[0].x) },
    { bot: () => DER, hasta: (m) => m.bloques[0].x + m.bloques[0].w === 60 * T }, fin],
  // Apunta al hueco de la próxima columna.
  '27-aleteo': [{ bot: (m, j) => {
    if (j.dentro) return 0;
    if (m.abierto || j.x > 76 * T) return avanzar(m, j, 0);
    const mapa = m.nivel.mapa, k = Math.floor((j.x - 4) / T);
    let c = k; while (c < k + 7 && mapa[0][c] !== '#') c++;
    let alto = 8 * T;
    if (mapa[0][c] === '#') { let y = 0; while (mapa[y][c] === '#') y++; alto = (y + 3.4) * T; }
    // La lámpara está justo antes de una columna.
    if (m.farol.de < 0 && j.x > 45 * T && j.x < 51 * T) alto = 8.2 * T;
    return DER | (j.y > alto - (j.id % 3) * 6 && j.vy > -0.33 ? pulso(m, SALTAR) : 0);
  }, hasta: fin.hasta }],
  // Los demás pasan chicos. Uno se agranda para que otro suba por él, y después se achica y pasa último.
  '161-por-arriba-o-por-abajo': [
    { bot: (m, j, i) => {
      if (!i) return j.w === 20 ? (m.jugadores.slice(2).every((q) => q.x > PASADA) ? hacia(j, PARED - 20, 0) : 0) : tocar(m, j, 12);
      if (i > 1) return j.w > 7 ? tocar(m, j, 9) : j.x > PASADA + 4 + 9 * m.jugadores.filter((q, k) => k > 1 && q.x < j.x).length ? 0 : DER;
      if (pies(j) <= 9 * T && j.x > PARED - 6 || j.x > PARED) return DER;
      const base = m.jugadores[0];
      if (base.w < 20 || base.x < PARED - 21) return 0;
      if (pies(j) <= base.y) return DER | (j.piso ? pulso(m, SALTAR) : 0);
      return !j.piso ? DER : j.x < base.x - 30 ? pasar(m, j, base.x - 20) : DER | pulso(m, SALTAR);
    }, hasta: (m) => m.jugadores[1].x > PASADA },
    { bot: (m, j, i) => (i || j.w === 7 ? (m.bloques[0].y > 10 * T && i !== 1 ? ir(m, j, 1) : DER) : tocar(m, j, 9)), hasta: (m) => m.bloques[0].y > 10 * T && m.jugadores[0].x > PASADA }, bajoVidrio, fin],
  // Con los puentes puestos la caja llega a la punta; sin ellos, a la vuelta cae al lado del botón.
  '162-la-caja-no-sube': [
    { bot: (m, j, i) => (i ? sostienen(m, i) ? hacia(j, lugar(10, i - Math.floor(m.jugadores.length / 2))) : 0 : volarA(m, j, 6, 4) | (pies(j) === 15 * T ? pulso(m, SALTAR) : 0)), hasta: (m) => m.puentes.every((p) => p.firme) && m.jugadores[0].x < 9 * T - 12 && m.jugadores[0].piso && pies(m.jugadores[0]) === 5 * T },
    { bot: (_m, _j, i) => (i ? 0 : DER), hasta: (m) => m.bloques[0].y > 5 * T },
    { bot: (m, j, i) => (i ? sostienen(m, i) ? IZQ : 0 : volarA(m, j, 24, 9)), hasta: (m) => m.puentes.every((p) => !p.firme) && m.jugadores[0].piso && m.jugadores[0].x > 23 * T },
    { bot: (_m, _j, i) => (i ? 0 : IZQ), hasta: (m) => m.bloques[0].y > 10 * T },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? m.botones.find((b) => b.canal === 'vidrio')!.activo ? volarA(m, j, 2, 7) : volarA(m, j, 9, 11) : caeEnBoton(m, j, 2 * T + 2 + i * 13)), hasta: (m) => m.farol.de >= 0 && !m.tiros.some((t) => t.x > m.bloques[0].x) },
    { bot: (m, j) => (j.dentro ? 0 : m.abierto && Math.abs(j.x - m.portal.x - 2) < 8 ? alPortal(m, j) : m.abierto || m.farol.de === j.id ? volarA(m, j, 37, 14) : 0), hasta: fin.hasta }],
  // El del escudo baja primero, apenas pasa un tiro, y se queda mirando al cañón; los demás bajan detrás y se lo apagan.
  '163-tiros-por-la-espalda': [
    { bot: (m, j, i) => (i < m.jugadores.length - 1 ? 0 : pies(j) <= 7 * T + 2 && j.x < 11 * T + 6 ? (j.x !== 11 * T - 6 || m.tick % 48 === 6 ? DER : 0) : hacia(j, 9 * T + 6, 0) & IZQ), hasta: (m) => { const j = m.jugadores[m.jugadores.length - 1]; return j.piso && pies(j) === 11 * T && j.x <= 9 * T + 6; } },
    { bot: (m, j, i) => { const n = m.jugadores.length; return i === n - 1 ? 0 : j.x < 22 * T ? DER : pasar(m, j, i === n - 2 && !m.botones[0].activo ? 24 * T + 2 : 23 * T + i * 13); },
      hasta: (m) => m.botones[0].activo && m.jugadores.slice(0, -1).every((j) => j.x > 22 * T) },
    { bot: () => 0, hasta: (m) => !m.tiros.length },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? DER : 0), hasta: (m) => m.jugadores[m.jugadores.length - 1].x > 21 * T },
    vidrioAlFinal, fin],
  // Se reparten las semillas. En las dos encerradas, uno sostiene el botón y otro entra.
  '78-aleteo-a-oscuras': [
    ...[[60, 8, 0], [3, 7, 1]].map(([x, y, k]): Etapa => ({ bot: (m, j, i) => {
      const encerrada = (q: { x: number }) => (k ? q.x > 58 * T : q.x < 5 * T), van = m.semillas.filter((q) => q.y > 16 * T && encerrada(q));
      if (i === 0) return volarA(m, j, x, y);
      if (i === 1) return van.length ? volarA(m, j, ...casilla(van[0])) : volarA(m, j, 31, 18); // y sale antes de que se cierre
      const libres = m.semillas.filter((q) => !(q.y > 16 * T && (q.x > 58 * T || q.x < 5 * T))), mia = libres[(i - 2) % Math.max(1, libres.length)];
      return mia ? volarA(m, j, ...casilla(mia)) : volarA(m, j, 14 - (i % 4), 13);
    }, hasta: (m) => !m.semillas.some((q) => q.y > 16 * T && (k ? q.x > 58 * T : q.x < 5 * T)) && Math.abs(m.jugadores[1].x - 31.5 * T) < 18 * T })),
    { bot: (m, j, i) => { const q = m.semillas[(i * 3) % Math.max(1, m.semillas.length)]; return q ? volarA(m, j, ...casilla(q)) : 0; }, hasta: (m) => !m.semillas.length },
    { bot: (m, j, i) => (m.farol.de === j.id ? volarA(m, j, 12, 13) : !i ? (m.botones.find((q) => q.canal === 'vidrio')!.activo ? volarA(m, j, j.x > 16 * T || pies(j) > 13 * T + 14 || j.x < 16 * T && j.y >= 13 * T - 4 ? casilla(m.farol)[0] : 17, 13) : volarA(m, j, 17, 13)) : caeEnBoton(m, j, 3 * T + 2 + (i - 1) * 13)), hasta: (m) => m.abierto },
    { bot: (m, j) => (j.dentro ? 0 : Math.abs(j.x - m.portal.x - 2) < 8 && j.y > 12 * T ? alPortal(m, j) : volarA(m, j, 12, 13)), hasta: fin.hasta }],
};
export default planes;/** Volando, llega por arriba a su lugar en el botón del vidrio y se deja caer. */
const caeEnBoton = (m: Mundo, j: Jugador, x: number): number => {
  const b = m.botones.find((q) => q.canal === 'vidrio')!, d = Math.abs(j.x - x);
  if (pies(j) > b.y + b.h + 4 || d > 12) return volarA(m, j, Math.floor((x + 6) / T), Math.floor(b.y / T) - 1);
  return d > 1 ? hacia(j, x) : 0;
};

