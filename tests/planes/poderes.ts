// Planes de bots del mundo "Poderes".
import { DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { acompanan, alPortal, avanzar, encima, Etapa, fin, hacia, ir, llegar, lugar, montar, pasar, Planes, pulso, escalar } from '../bots';

/** Sube de a un escalón: `[x, y]` de cada uno, de abajo para arriba, en casillas. */
const subirPor = (m: Mundo, j: Jugador, pasos: number[][]): number => {
  const [x] = pasos.find(([, y]) => j.y + j.h > y * T + (j.piso ? 0 : 4)) ?? [];
  return x === undefined ? 0 : hacia(j, x * T, 3) | pulso(m, SALTAR);
};
/** Los de la primera mitad van por arriba. */
const deArriba = (m: Mundo, i: number): boolean => i < Math.ceil(m.jugadores.length / 2);
const abierta = (m: Mundo, canal: string): boolean => m.compuertas.find((c) => c.canal === canal)!.abierta;
/** Para que cada uno tenga lugar al crecer, no van pegados. */
const separados = (m: Mundo, j: Jugador, e: number): number => (j.w < 20 && m.jugadores.some((q) => q.x > j.x && q.x - j.x < 28) ? 0 : e);
/** Hacen fila en el orden en el que llegan: cuántos de su mitad tiene adelante. */
const delante = (m: Mundo, j: Jugador): number => {
  const mio = deArriba(m, m.jugadores.indexOf(j));
  return m.jugadores.filter((q, k) => deArriba(m, k) === mio && (q.x > j.x || (q.x === j.x && q.id > j.id))).length;
};
/** Salió del hueco sobre la columna `c`, donde está la zona que agranda; si no tuvo lugar para crecer, la vuelve a tocar. */
const crecer = (m: Mundo, j: Jugador, c: number): number => (j.y > 9 * T ? pasar(m, j, (c + 0.5) * T) | (Math.abs(j.x - (c + 0.5) * T) < 24 ? pulso(m, SALTAR) : 0) : DER);
/** Un chico se sube al grande `carga`, salta a la repisa que empieza en `borde` (píxeles), a la altura `alto`, y espera a los demás en `boton`. */
const alHueco = (m: Mundo, j: Jugador, carga: Jugador | undefined, borde: number, alto: number, boton: number): number => {
  if (j.y + j.h <= alto) return hacia(j, boton, 0);
  if (!carga || !carga.piso) return 0;
  const cima = j.y + j.h <= carga.y && j.x > carga.x - 7 - 21 * 3, medio = carga.x + 9;
  if (!cima) return pasar(m, j, j.x < medio ? carga.x - 9 : carga.x + 22) | (Math.abs(j.x - medio) < 26 ? pulso(m, SALTAR) | hacia(j, medio) : 0);
  if (!j.piso) return j.y + j.h > alto ? hacia(j, Math.min(medio, borde - 10)) : DER;
  return borde - j.x < 24 && borde - j.x > 8 ? pulso(m, SALTAR) : hacia(j, borde - 12);
};

/** Vuela a la altura que marca el camino `[x, y]`, en casillas, para donde está; no sigue de largo si queda una semilla. */
const volarPor = (m: Mundo, j: Jugador, camino: number[][]): number => {
  const [q] = [...m.semillas].sort((a, b) => a.x - b.x);
  if (q && j.x > q.x - 14) {
    // Va el más cercano; los demás le hacen lugar.
    const lejos = (p: Jugador) => Math.hypot(p.x - q.x, p.y - q.y), va = m.jugadores.every((p) => p === j || lejos(p) >= lejos(j));
    return hacia(j, va ? q.x - 2 : q.x - 20 + (j.id % 4) * 13) | ((va ? j.y > q.y : j.y > q.y + (j.id % 2 ? 34 : -20)) && j.vy > -0.33 ? pulso(m, SALTAR) : 0);
  }
  const x = (j.x + 6) / T, k = Math.max(1, camino.findIndex(([a]) => a > x)), [a, b] = camino[k - 1], [c, d] = camino[k];
  const alto = (b + (d - b) * Math.min(1, Math.max(0, (x - a) / (c - a)))) * T;
  // Los de adelante no se despegan de los últimos.
  return (j.x < Math.min(...m.jugadores.map((p) => p.x)) + (m.jugadores.length > 5 ? 3.5 : m.jugadores.length > 3 ? 3 : 7) * T ? DER : 0) | (j.y > alto - (j.id % 3) * 5 && j.vy > -0.33 ? pulso(m, SALTAR) : 0);
};

/** Los dos del escudo son los últimos de la lista, que salen adelante: el de abajo del muro y el de encima. */
const escuderos = (m: Mundo): [Jugador, Jugador] => [m.jugadores[m.jugadores.length - 1], m.jugadores[m.jugadores.length - 2]];
/** ¿Viene un tiro a menos de `lejos` píxeles? */
const viene = (m: Mundo, j: Jugador, lejos: number): boolean => m.tiros.some((t) => t.x > j.x - 12 && t.x - j.x < lejos);
/** Baja hasta `x`, y cada escalón, que termina en las columnas `bordes`, entre tiro y tiro. */
const bajarEscalon = (m: Mundo, j: Jugador, x: number, bordes: number[], lejos = 70): number =>
  (bordes.some((c) => j.x >= c * T - 4 && j.x < c * T) && viene(m, j, lejos) ? 0 : hacia(j, x));
/** Camina a la derecha y salta el pozo de pinchos que empieza en la columna `c`. */
const conPozo = (m: Mundo, j: Jugador, c: number): number => ir(m, j, 1) | (j.piso && j.x > c * T - 16 && j.x < c * T ? pulso(m, SALTAR) : 0);
/** Del suelo al puente que empieza en `c`, y de ahí a la repisa: desde abajo del puente no hay lugar para saltar. */
const porPuente = (j: Jugador, c: number, suelo: number, m: Mundo): number => {
  const borde = c * T - 12;
  if (!j.piso) return j.y + j.h > suelo * T - 32 && j.x > borde - 20 && j.vy < 0 ? 0 : DER;
  if (viene(m, j, 200)) return 0;
  return j.y + j.h < suelo * T ? DER | pulso(m, SALTAR) : j.x > borde ? IZQ : j.x > borde - 8 ? pulso(m, SALTAR) : DER;
};
/** Salta desde los hombros de `abajo` a la repisa de la derecha. */
const alaRepisa = (m: Mundo, j: Jugador, abajo: Jugador, x: number, alto: number): number =>
  (j.y + j.h <= alto ? (j.piso && j.x > abajo.x + 70 ? 0 : DER) : encima(j, abajo) ? (abajo.x >= x - 1 ? pulso(m, SALTAR) : 0) : j.y + j.h < abajo.y && j.vy < 0 ? 0 : hacia(j, abajo.x));
/** Con el botón de arriba apretado, los de abajo le hacen lugar al escalón que aparece en la columna `c`. */
const libre = (m: Mundo, j: Jugador, canal: string, c: number): number | undefined => (m.botones.some((b) => b.canal === canal && b.activo)
  ? hacia(j, c * T - m.jugadores.filter((q) => q.x > j.x && q.y + q.h > j.y).length * 13) : undefined);
/** El muro va hasta `x` con uno encima; los demás lo siguen en fila. */
const muro = (m: Mundo, j: Jugador, abajo: Jugador, arriba: Jugador, x: number): number => {
  if (j === abajo) return hacia(j, x);
  if (j === arriba) return hacia(j, abajo.x);
  if (m.tiros.some((t) => t.x < abajo.x && t.x > j.x - 40)) return 0;
  // Quien va por encima de los que esperan el piso frágil espera también.
  if (m.pisos.some((p) => p.t && p.x + T > j.x && p.x - j.x < 4 * T) && m.jugadores.some((q) => q !== j && encima(j, q))) return 0;
  const puesto = m.jugadores.filter((q) => q !== abajo && q !== arriba && q.x > j.x).length + 1;
  return j.x < x - puesto * 13 - 1 ? conPozo(m, j, 62) : 0;
};

const caminos = new WeakMap<Mundo, Map<string, number[]>>();
/** A cuántas casillas está cada una de la casilla `x, y`, sin pasar por paredes ni pinchos. Las compuertas no cuentan: se espera ahí. */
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
    if (!mapa[q]?.[p] || '#^'.includes(mapa[q][p]) || mapa[q + 1]?.[p] === '^' || d[q * ancho + p] < Infinity) continue;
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

const planes: Planes = {
  '16-paso-de-luna': [{ bot: (m, j, i) => llegar(m, j, lugar(36, i)), hasta: (m) => m.compuertas[0].abierta }, fin],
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
  // Cada mitad por su camino; las puertas las frenan hasta que la otra hace lo suyo.
  '74-cada-tamano-por-su-lado': [{ bot: (m, j, i) => {
    // Quien pisa el botón espera a que pasen todos los que dependen de él.
    const pasan = (x: number) => m.jugadores.every((q, k) => deArriba(m, k) === deArriba(m, i) || q.x > x * T);
    if (deArriba(m, i) ? j.w === 7 && j.x > 59 * T && !pasan(61) : j.w === 7 && j.x > 38 * T && !pasan(37)) return 0;
    if (j.w === 20 && j.x > 18 * T) return DER;
    return !deArriba(m, i) || j.x > 16 * T || j.y + j.h <= 5 * T ? ir(m, j, 1) : subirPor(m, j, [[8.5, 9], [13, 7], [16.2, 5]]);
  }, hasta: (m) => m.jugadores.every((j) => j.x > 78 * T) }, fin],
  '75-el-de-arriba-entra': [
    { bot: (m, j, i) => { // los grandes sostienen el botón, en fila; los chicos caminan por sus cabezas
      const k = Math.ceil(m.jugadores.length / 2) - 1;
      if (j.x > 30 * T) return i <= k ? 0 : j.w === 20 ? hacia(j, 42 * T - delante(m, j) * 22)
        : crecer(m, j, 31);
      if (deArriba(m, i)) return j.w < 20 || j.x < 12 * T ? separados(m, j, DER) : abierta(m, 'b') ? DER : hacia(j, 314 - (k - i) * 21);
      if (abierta(m, 'b')) return DER;
      if (j.w !== 7) return j.w === 20 ? hacia(j, 13.4 * T) | (Math.abs(j.x - 13.4 * T) < 8 ? pulso(m, SALTAR) : 0) : separados(m, j, DER);
      return m.botones.some((b) => b.canal === 'a' && b.activo) || j.y < 8 * T ? alHueco(m, j, m.jugadores[k], 21 * T, 8 * T, 28.5 * T) : hacia(j, 22.4 * T - (i - k - 1) * 8);
    }, hasta: (m) => m.jugadores.every((j, i) => (deArriba(m, i) ? j.x > 23 * T : j.piso && j.w === 20 && j.x > 29 * T && j.y > 9 * T)) },
    { bot: (m, j, i) => { // sobre la cinta, el grande camina en contra para quedarse en el lugar
      const carga = m.jugadores.find((q, k) => !deArriba(m, k) && !delante(m, q))!;
      if (abierta(m, 'c')) return deArriba(m, i) && j.x > 66 * T ? (j.w === 7 ? crecer(m, j, 67) : hacia(j, 77.5 * T - delante(m, j) * 23, 0)) : !deArriba(m, i) && j.w === 7 && j.x > 66 * T ? 0 : ir(m, j, 1);
      if (!deArriba(m, i)) return j === carga ? (j.x < 48 * T ? pasar(m, j, 49 * T) : hacia(j, 844)) : hacia(j, 44 * T - delante(m, j) * 22);
      // Mientras, se arriman, ya chicos, sin tocar la zona que agranda.
      if (carga.x < 48 * T) return hacia(j, 30.3 * T - delante(m, j) * 9);
      return j.x < 34 * T ? DER : j.x < 48 * T ? pasar(m, j, 49 * T) : alHueco(m, j, carga, 54 * T, 8 * T, 60.5 * T);
    }, hasta: (m) => m.jugadores.every((j, i) => j.x > 64 * T && j.piso && j.y > 9 * T && (j.w === 20 || !deArriba(m, i))) },
    { bot: (m, j, i) => { // suben a la plataforma con los chicos ya encima, que saltan cuando la repisa les queda a mano
      const k = Math.ceil(m.jugadores.length / 2) - 1, p = m.plataformas[0], grandes = m.jugadores.slice(0, k + 1).sort((a, b) => b.x - a.x), [punta] = grandes, c = delante(m, j);
      if (abierta(m, 'd')) return ir(m, j, 1) | (j.y + j.h > 11 * T ? pulso(m, SALTAR) : 0);
      const enViaje = punta.x > 78 * T, fila = enViaje ? p.x + 43 : 77.5 * T, listos = m.jugadores.slice(k + 1).every((q) => q.piso && q.y + q.h === punta.y);
      if (deArriba(m, i)) return hacia(j, !enViaje && listos && !p.ida && p.x === p.desde ? 82 * T : fila - delante(m, j) * 21);
      if (j.y + j.h <= 8 * T) return hacia(j, 91.5 * T, 0);
      if (j.y + j.h > punta.y) return m.jugadores.some((q, o) => o > k && q.x > j.x && q.y + q.h > punta.y) ? 0 : alHueco(m, j, grandes[k > 1 ? k - 1 : k], 85 * T, 8 * T, 91.5 * T);
      if (!enViaje) return hacia(j, punta.x + 12 - c * 9);
      const x = 85 * T - 12;
      return !j.piso ? 0 : Math.abs(j.x - x) < 3 ? pulso(m, SALTAR) : hacia(j, Math.min(punta.x + 12 - c * 8, x));
    }, hasta: (m) => m.jugadores.every((j) => j.x > 95 * T) }, fin],
  '76-atados-en-el-aire': [{ bot: (m, j) => (j.dentro ? 0 : m.abierto ? avanzar(m, j, 0) : j.x > 95 * T && !m.semillas.length ? hacia(j, m.farol.de < 0 || m.farol.de !== j.id ? m.farol.x - 20 + (m.farol.de < 0 ? 20 : -j.id * 6) : m.portal.x) | (j.y > m.farol.y && m.farol.de < 0 ? pulso(m, SALTAR) : 0)
    : volarPor(m, j, [[0, 11], [9, 6], [12, 5.2], [16, 5.2], [18, 3], [20, 10], [23, 10], [26, 6], [27, 4.2],
    [30, 4.2], [35, 10], [48, 10], [49, 2.4], [54, 2.4], [55, 11], [63, 11], [65, 8], [67, 2.2], [70, 1.4], [80, 1.6], [83, 6], [85, 9.4], [88, 9.4], [96, 7], [110, 8]])), hasta: fin.hasta }],
  '77-muro-de-dos': acompanan([
    { bot: (m, j) => { const [a, b] = escuderos(m); return j === a ? bajarEscalon(m, j, 22 * T + 2, [13, 22], 100) : j === b ? (a.x < 21 * T ? 0 : bajarEscalon(m, j, a.x, [13, 22], 40)) : 0; },
      hasta: (m) => { const [a, b] = escuderos(m); return encima(b, a) && a.x >= 22 * T - 1; } },
    { bot: (m, j) => { const [a, b] = escuderos(m); return muro(m, j, a, b, 36 * T - 14); }, hasta: (m) => abierta(m, 'a') },
    { bot: (m, j) => { const [a, b] = escuderos(m); return j === b ? alaRepisa(m, j, a, 38 * T - 14, 9 * T) : libre(m, j, 'b', 35) ?? muro(m, j, a, b, 38 * T - 14); }, hasta: (m) => m.puentes.some((p) => p.canal === 'b' && p.firme) },
    { bot: (m, j) => { // por el puente, y los del escudo adelante
      const [a, b] = escuderos(m), x = j === a ? 48.2 * T : j === b ? 47 * T : 46 * T - (m.jugadores.length - 2 - m.jugadores.indexOf(j)) * 13;
      return j.y + j.h > 9 * T ? porPuente(j, 36, 11, m) : pasar(m, j, x);
    }, hasta: (m) => escuderos(m)[0].x > 48 * T - 2 && m.jugadores.every((j) => j.piso && j.y + j.h === 9 * T && j.x > 39 * T) },
    { bot: (m, j) => { const [a, b] = escuderos(m); return j === a ? bajarEscalon(m, j, 57 * T + 2, [49, 57]) : j === b ? (a.x < 56 * T ? 0 : bajarEscalon(m, j, a.x, [49, 57], 40)) : 0; },
      hasta: (m) => { const [a, b] = escuderos(m); return encima(b, a) && a.x >= 57 * T - 1; } },
    { bot: (m, j) => { // el de arriba cruza el pozo saltando y pasa a ser el de abajo
      const [a, b] = escuderos(m);
      return j === a ? hacia(j, 62 * T - 14) : j !== b ? 0 : j.x > 60 * T && !encima(j, a) ? (j.x < 66 * T ? DER : 0) : a.x <= 61 * T - 1 || (j.x > a.x + 7 && viene(m, j, 100)) ? 0 : DER | (j.x > a.x + 7 ? pulso(m, SALTAR) : 0);
    }, hasta: (m) => escuderos(m)[1].x >= 66 * T && escuderos(m)[1].piso },
    { bot: (m, j) => { const [a, b] = escuderos(m); return j !== a ? 0 : j.x < 64 * T ? (viene(m, j, 100) && j.piso ? 0 : conPozo(m, j, 62)) : j.piso && !encima(j, b) && viene(m, j, 100) ? hacia(j, b.x - 20) : montar(m, j, b); }, hasta: (m) => { const [a, b] = escuderos(m); return encima(a, b); } },
    { bot: (m, j) => { const [a, b] = escuderos(m); return muro(m, j, b, a, 78 * T - 14); }, hasta: (m) => abierta(m, 'c') },
    { bot: (m, j) => { const [a, b] = escuderos(m); return j === a ? alaRepisa(m, j, b, 80 * T - 14, 9 * T) : libre(m, j, 'd', 77) ?? muro(m, j, b, a, 80 * T - 14); }, hasta: (m) => m.puentes.some((p) => p.canal === 'd' && p.firme) },
    { bot: (m, j) => (j.y + j.h > 9 * T && j.x < 80 * T ? porPuente(j, 78, 11, m) : ir(m, j, 1)), hasta: (m) => m.jugadores.every((j) => j.x > 81 * T) }, fin], 14, 52),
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
    { bot: (m, j, i) => { const l = m.farol; return l.de < 0 ? (i ? volarA(m, j, 8 - i, 13) : volarA(m, j, ...casilla(l))) : volarA(m, j, l.de === j.id ? 12 : 8 - i, 13); }, hasta: (m) => m.abierto },
    { bot: (m, j) => (j.dentro ? 0 : Math.abs(j.x - m.portal.x - 2) < 8 && j.y > 12 * T ? alPortal(m, j) : volarA(m, j, 12, 13)), hasta: fin.hasta }],
};
export default planes;
