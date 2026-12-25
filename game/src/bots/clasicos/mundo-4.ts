// "Clásicos", mundo 4: la solución de cada nivel.
import type { Jugador, Mundo } from '../../sim/mundo';
import { toca } from '../../sim/geometria';
import { alPortal, hacia, lleva, montar, pasar, pulso } from '../andar';
import { BAJAR, DER, IZQ, SALTAR, T } from '../equipo';
import { alFinal, andar, cerca, encimaDe, enFila, Hace, pies, quieto, salta, toma, trepar, va, vivos } from './comun';

// ---------- 4-1: el pozo con un rayo a ras y, después, los que caen del techo ----------
/** Las columnas para cruzar, que salen de lo que se ve: quién está parado en el lugar y quién se le subió. Es una sola para todos, así la persona y los bots miran lo mismo. */
interface Plan { tick: number; hechas: Jugador[][]; una: Jugador[]; /** A quién le toca, y desde cuándo. */ turno: number; desde: number; /** De qué lado sube. */ s: 1 | -1 }
const planes = new WeakMap<Mundo, Plan>();
const POZO = [12 * T, 19 * T], LLUVIA = [31 * T, 46 * T], PISO = 8 * T;
const esTapa = (m: Mundo, q: Jugador) => m.escudos.some((e) => e.arriba && e.de === q.id);
/** Dónde se arma cada una, la primera más cerca de los rayos. */
const lugar = (i: number) => LLUVIA[0] - 18 - 32 * i;
const paso = (q: Jugador) => q.x + q.w > POZO[1] && pies(q) <= PISO + 1;
const alta = (q: Jugador[]) => q.every((o, i) => !i || (encimaDe(o, q[i - 1]) && o.piso));
/** Los que están uno arriba del otro desde `base`. */
const pila = (m: Mundo, base: Jugador, vale: (q: Jugador, n: number) => boolean): Jugador[] => {
  const van = [base];
  for (let o: Jugador | undefined = base; o;) { const abajo: Jugador = o; o = vivos(m).find((q) => !van.includes(q) && q.piso && encimaDe(q, abajo) && vale(q, van.length)); if (o) van.push(o); }
  return van;
};
function planear(m: Mundo): Plan {
  const p = planes.get(m) ?? { tick: -1, hechas: [], una: [], turno: 0, desde: 0, s: 1 };
  if (p.tick === m.tick) return p;
  planes.set(m, p); p.tick = m.tick;
  // La que se desarmó antes de los rayos se vuelve a armar.
  p.hechas = p.hechas.filter((c) => c[0].x > LLUVIA[0] - 14 || alta(c));
  const libres = vivos(m).filter((q) => !p.hechas.flat().includes(q) && paso(q)), faltan = vivos(m).filter((q) => !p.hechas.flat().includes(q));
  // En el orden en que están paradas: sale primero la de adelante.
  p.hechas.sort((a, b) => b[0].x - a[0].x);
  if (!faltan.length) { p.una = []; p.turno = 0; return p; }
  const x = lugar(p.hechas.length), abajo = libres.filter((q) => pies(q) === PISO && q.piso), tapas = faltan.filter((q) => esTapa(m, q)).length, resto = faltan.length - tapas;
  // La base es quien llegó al lugar, o quien se quedó parado antes esperando que se le suban.
  const sirve = (q: Jugador) => !esTapa(m, q) || !resto, base = abajo.filter((q) => sirve(q) && Math.abs(q.x - x) < 5)[0] ?? p.una.slice(0, 1).find((q) => abajo.includes(q) && quieto(m, q) > 60 && q.x > POZO[1] + 40)
    ?? abajo.filter((q) => sirve(q) && q.id === p.turno && quieto(m, q) > 60 && q.x > POZO[1] + 40)[0] ?? abajo.filter((q) => sirve(q) && q.x > LLUVIA[0] - 120 && quieto(m, q) > 240)[0];
  // De los escudos de techo que quedaron adelante de la base, sirve uno solo: los demás no pueden volver a buscar a los de atrás.
  const suyos = faltan.filter((q) => esTapa(m, q)), delante = base ? suyos.filter((q) => q.x > base.x + 6).length : 0, grupos = tapas - Math.max(0, delante - (delante === tapas ? 1 : 0));
  // El último escudo de techo no cierra la columna si todavía falta alguien abajo.
  p.una = base ? pila(m, base, (q, n) => !esTapa(m, q) || grupos > 1 || n >= resto) : [];
  const punta = p.una[p.una.length - 1];
  if (punta && esTapa(m, punta) && (p.una.length > 1 || !resto)) { p.hechas.push(p.una); p.una = []; p.turno = 0; return p; }
  // Cuántos sin escudo de techo le tocan: parejo entre las que faltan.
  const van = p.una.length, cupo = Math.ceil(resto / Math.max(grupos, 1)), pueden = libres.filter((q) => !p.una.includes(q) && esTapa(m, q) === (van > 0 ? van >= cupo : !resto)).sort((a, b) => (base ? Math.abs(a.x - base.x) - Math.abs(b.x - base.x) : b.x - a.x) || a.id - b.id);
  const toca = pueden.find((q) => q.id === p.turno);
  // Le toca a uno y se quedó quieto: sigue otro que pueda.
  if (!toca || (m.tick - p.desde > 180 && quieto(m, toca) > 120 && pueden.length > 1)) { p.turno = (pueden.find((q) => q !== toca) ?? toca)?.id ?? 0; p.desde = m.tick; }
  // Sube del lado en que está: si quedó adelante de la base, el escalón va para ese lado.
  const sigue = pueden.find((q) => q.id === p.turno);
  if (!base) p.s = 1; else if (sigue?.piso && pies(sigue) === PISO) p.s = sigue.x > base.x + 6 ? -1 : 1;
  return p;
}
const lluvia: Hace = (m, j, r) => {
  const [pozo0, pozo1] = POZO, piso = PISO, van = vivos(m), frente = van.find((q) => m.escudos.some((e) => !e.arriba && e.de === q.id)), enPozo = (q: Jugador) => !paso(q) && q.x > pozo0 - 12;
  if (salta.has(j)) { if (!j.piso) return DER; salta.delete(j); }
  if (frente && !van.every(paso) && !(paso(j) && j.x > pozo1 + 40)) {
    // El escudo de frente entra primero, corre el rayo hasta la pared y es el escalón de los demás.
    const pared = pozo1 - 12;
    if (paso(j)) return pasar(m, j, pozo1 + 60);
    if (j === frente) {
      if (j.x < pared) return j.piso || !enPozo(j) ? DER : j.x < pozo0 + 20 ? DER : 0;
      if (!van.every((q) => q === j || paso(q))) return 0;
      salta.add(j);
      return DER | pulso(m, SALTAR);
    }
    if (encimaDe(j, frente) && j.piso && frente.x >= pared - 1) { salta.add(j); return DER | pulso(m, SALTAR); }
    const cola = van.filter((q) => q !== frente && !paso(q) && !encimaDe(q, frente)).sort((p, q) => q.x - p.x || p.id - q.id), k = cola.indexOf(j);
    if (!enPozo(frente)) return paso(frente) && !enPozo(j) ? 0 : andar(m, j, pozo0 - 60 - 14 * k, 4);
    if (frente.x >= pared - 1 && !van.some((q) => encimaDe(q, frente))) {
      // El primero trepa: si es de una persona que se quedó quieta, sube el que sigue.
      const pueden = cola.filter((q) => q.x > pozo0 - 4 && !lleva(m, q));
      if (pueden.length && toma(m, { ...r, espera: r.espera / 3 }, 'sale', pueden) === j.id) return montar(m, j, frente);
    }
    return j.piso ? andar(m, j, Math.min(frente.x - 18 - 14 * k, pozo1 - 34 - 14 * k), 3) : hacia(j, frente.x - 18 - 14 * k, 3);
  }
  const [rayos0, rayos1] = LLUVIA, p = planear(m);
  if (m.farol.de >= 0 && j.x > rayos1 + 2) return alFinal(m, j);
  const c = p.hechas.findIndex((q) => q.includes(j));
  if (c >= 0) {
    const col = p.hechas[c], k = col.indexOf(j), derecha = (q: Jugador[]) => alta(q) && q.every((o) => Math.abs(o.x - q[0].x) <= 1), cruzo = (q: Jugador[]) => q[0].x > rayos0 - 14;
    // Quien lleva la lámpara es la primera de dos o más: un escudo de techo solo no llega.
    const busca = Math.max(0, p.hechas.findIndex((q) => q.length > 1)), debajo = Math.abs(col[0].x - m.cuna.x + 1) < 4;
    if (k) {
      if (!encimaDe(j, col[k - 1]) || !j.piso) return j.x > rayos1 ? 0 : hacia(j, col[k - 1].x);
      return m.farol.de < 0 && c === busca && k === col.length - 1 && debajo ? pulso(m, SALTAR) : hacia(j, col[k - 1].x, 0);
    }
    // Arrancan cuando están todas; si una ya se fue, las demás la siguen.
    if (!derecha(col) && j.x < rayos1) return 0;
    // Se armó lejos: se acerca a su lugar, y deja sitio para la que sigue.
    if (j.x < lugar(c) - 5 && (!c || p.hechas[c - 1][0].x > j.x + 26)) return hacia(j, lugar(c));
    if (!cruzo(col) && !(c ? p.hechas[c - 1][0].x > j.x + 26 && (cruzo(p.hechas[c - 1]) || j.x > lugar(c) + 5 || !p.una.length) && p.hechas[0][0].x > lugar(0) + 5 : (!p.turno && !p.una.length && p.hechas.every(derecha)) || j.x > lugar(0) + 5)) return 0;
    if (m.farol.de < 0 && c < busca) return j.x < m.cuna.x + 26 ? DER : 0;
    if (m.farol.de < 0 && c === busca && j.x > rayos1 - 40) return hacia(j, m.cuna.x - 1, 1);
    return !c || j.x < p.hechas[c - 1][0].x - 13 ? DER : 0;
  }
  const s = p.s;
  const x = lugar(p.hechas.length), una = p.una, k = una.indexOf(j), base = una[0];
  if (k === 0) return lleva(m, j) || Math.abs(j.x - x) < 5 || quieto(m, j) > 60 ? 0 : hacia(j, x);
  // Hasta que suba el de arriba queda corrido: lo que asoma del de abajo es el escalón.
  if (k > 0) return hacia(j, una[k - 1].x + 7 * s);
  const pisa = encimaDeAlguno(m, j);
  if (j.id === p.turno) {
    if (!base) return pisa ? lado(j, x) : pasar(m, j, x);
    if (pisa && !una.some((q) => encimaDe(j, q))) return lado(j, base.x);
    // Uno parado entre él y la base: lo pasa por arriba.
    if (j.piso && pies(j) === piso && van.some((q) => q !== j && !una.includes(q) && pies(q) === piso && q.x > j.x && q.x + q.w <= base.x + 2)) return pasar(m, j, base.x - 13);
    return trepar(m, j, una, base.x, piso, s);
  }
  // Los demás esperan atrás, en el orden en que llegaron.
  const fila = van.filter((q) => paso(q) && q.id !== p.turno && !una.includes(q) && !p.hechas.flat().includes(q)).sort((a, b) => b.x - a.x || a.id - b.id), espera = (base ? base.x : x) - 44 - 14 * fila.indexOf(j);
  // Los que quedaron adelante de la base le hacen lugar de ese lado.
  const pasados = base ? fila.filter((q) => q.x > base.x && pies(q) === piso).sort((a, b) => a.x - b.x) : [];
  if (base && pasados.includes(j) && !pisa) return hacia(j, Math.min(base.x + 44 + 14 * pasados.indexOf(j), rayos0 - 14 - 14 * (pasados.length - 1 - pasados.indexOf(j))), 3);
  if (pisa) {
    // Con otro al lado que quiere pasar para acá, se baja por el otro lado.
    const tapan = van.some((q) => q !== j && q.y === j.y && q.x < j.x && j.x - q.x < 15);
    return tapan ? DER : lado(j, Math.min(espera, pozo1 + 60));
  }
  return j.x < espera ? andar(m, j, espera, 3) : cerca(j, espera, 6) ? 0 : hacia(j, espera, 3);
};
const lado = (j: Jugador, x: number) => (j.x > x ? IZQ : DER);
const encimaDeAlguno = (m: Mundo, j: Jugador) => j.piso && vivos(m).some((q) => q !== j && encimaDe(j, q));

// ---------- 4-2: las naves ----------
/** De las paredes rojas, las que cuelgan del techo. */
const techosGuardados = new WeakMap<Mundo, Set<Mundo['rojas'][number]>>();
function techosDe(m: Mundo): Set<Mundo['rojas'][number]> {
  let van = techosGuardados.get(m);
  if (!van) {
    van = new Set();
    const cruza = (q: { x: number; w: number }, o: { x: number; w: number }) => q.x < o.x + o.w && o.x < q.x + q.w;
    for (const q of [...m.rojas].sort((a, b) => a.y - b.y)) if (q.y === 0 || [...van].some((o) => cruza(o, q) && o.y + o.h === q.y)) van.add(q);
    techosGuardados.set(m, van);
  }
  return van;
}
/** Dónde empieza y termina cada pared roja, de izquierda a derecha. */
function tramosDe(m: Mundo): [number, number][] {
  const van: [number, number][] = [];
  for (const q of [...m.rojas].sort((a, b) => a.x - b.x)) { const u = van[van.length - 1]; if (u && q.x <= u[1]) u[1] = Math.max(u[1], q.x + q.w); else van.push([q.x, q.x + q.w]); }
  return van;
}
/** "Vuelo en fila": por el medio de cada túnel, de a uno, y nadie avanza si adelante hay rojo a su altura. */
const vuelo: Hace = (m, j, r) => {
  const mover = (dx: number, dy: number) => (dx > 0 ? DER : dx < 0 ? IZQ : 0) | (dy > 0 ? BAJAR : dy < 0 ? SALTAR : 0);
  /** Lo libre de rojo de alto, a la altura de la abertura, entre dos x. */
  const hueco = (x0: number, x1: number): [number, number] => {
    let arriba = 0, abajo = m.alto;
    for (const q of m.rojas) if (q.x < x1 && x0 < q.x + q.w) {
      if (techos.has(q)) arriba = Math.max(arriba, q.y + q.h); else abajo = Math.min(abajo, q.y);
    }
    return [arriba, abajo];
  };
  const techos = techosDe(m), entra = ([a, b]: [number, number], y: number) => y >= a + 1 && y + j.h <= b - 1;
  /** Va hasta un punto sin tocar nada rojo. */
  const vuela = (x: number, y: number, margen = 2) => {
    const dx = Math.abs(x - j.x) <= margen ? 0 : Math.sign(x - j.x), dy0 = Math.abs(y - j.y) <= margen ? 0 : Math.sign(y - j.y);
    // Mira un poco adelante y se acomoda al medio de lo que viene.
    const viene = dx > 0 ? hueco(j.x, j.x + j.w + 26) : dx < 0 ? hueco(j.x - 26, j.x + j.w) : hueco(j.x, j.x + j.w), medio = (viene[0] + viene[1] - j.h) / 2, angosto = viene[1] - viene[0] < m.alto;
    const quiere = angosto && dx ? (Math.abs(medio - j.y) < 1.5 ? 0 : Math.sign(medio - j.y)) : dy0;
    const dy = quiere && entra(hueco(j.x, j.x + j.w), j.y + quiere * 2) ? quiere : 0;
    return mover(dx && entra(hueco(Math.min(j.x, j.x + dx * 4), j.x + j.w + Math.max(0, dx * 4)), j.y) ? dx : 0, dy);
  };
  const van = vivos(m), caja = m.bloques[0], puerta = m.portal, luz = van.find((q) => q.id === m.farol.de);
  const tuneles = tramosDe(m), dentro = tuneles.find(([a, b]) => j.x + j.w > a - 2 && j.x < b + 2);
  // La caja, si tapa el camino a la derecha: adentro del túnel se empuja, y afuera se la rodea.
  const tapa = caja && j.x + j.w <= caja.x + 1 && caja.x - j.x - j.w < 40 && j.y < caja.y + caja.h && j.y + j.h > caja.y;
  if (tapa && !dentro) return vuela(j.x, j.y < caja.y + caja.h / 2 ? caja.y - j.h - 8 : caja.y + caja.h + 8);
  if (caja && !dentro && Math.abs(j.x + j.w / 2 - caja.x - caja.w / 2) < 40 && j.x < caja.x + caja.w && (j.y + j.h === caja.y || j.y === caja.y + caja.h)) return vuela(j.x, j.y < caja.y ? caja.y - j.h - 8 : caja.y + caja.h + 8);
  if (dentro) return vuela(j.x + 60, j.y);
  // Con la lámpara a la vista va uno solo.
  if (m.farol.de < 0) {
    const pasaron = van.filter((q) => q.x > tuneles[1][1] + 2);
    if (pasaron.includes(j)) {
      const va = toma(m, r, 'lampara', [...pasaron].sort((a, b) => Math.hypot(a.x - m.cuna.x, a.y - m.cuna.y) - Math.hypot(b.x - m.cuna.x, b.y - m.cuna.y)));
      if (va === j.id) return vuela(m.cuna.x, m.cuna.y, 1);
    }
  }
  const que = tuneles.findIndex(([a]) => a > j.x), sigue = tuneles[que];
  if (!sigue) {
    if (m.abierto) return toca({ ...j, y: j.y - 2 }, { ...puerta, y: puerta.y + 2 }) && toca(j, puerta) ? pulso(m, SALTAR) : vuela(puerta.x + 2, puerta.y + 1, 1);
    if (j === luz) return vuela(puerta.x + 2, puerta.y + 1, 1);
    // Esperan alrededor de la puerta, sin taparla.
    const k = van.filter((q) => q !== luz).indexOf(j);
    return vuela(puerta.x + 2 - 34 + (k % 4) * 22, puerta.y + (k < 4 ? -30 : 40));
  }
  // La fila para entrar: el que está más cerca primero, los demás atrás, cada uno a su altura hasta que le toca.
  const fila = van.filter((q) => q.x + q.w <= sigue[0] - 2 && (!que || q.x > tuneles[que - 1][1])).sort((a, b) => b.x - a.x || a.id - b.id), k = fila.indexOf(j), [a, b] = hueco(sigue[0], sigue[0] + 26), y = (a + b - j.h) / 2;
  const lista = Math.abs(j.y - y) < 4, x = sigue[0] - 24 - 15 * k;
  if (lista) return vuela(j.x + 60, y);
  return vuela(Math.min(x, j.x + 60), y);
};

// ---------- 4-3: cada uno frena su reloj ----------
/** Lo que se equivoca cada bot en una ronda: mucho en la primera, y menos en cada una que sigue. */
interface Pulso { ronda: number; azar: Map<number, number> }
const pulsos = new WeakMap<Mundo, Pulso>();
/** Entre -1 y 1. Sale de dónde estaba cada uno al empezar la ronda: no se repite de una partida a otra. */
function azar(m: Mundo, j: Jugador): number {
  const v = pulsos.get(m) ?? { ronda: -1, azar: new Map() };
  if (v.ronda !== m.rondas) { v.ronda = m.rondas; v.azar.clear(); pulsos.set(m, v); }
  const ya = v.azar.get(j.id);
  if (ya !== undefined) return ya;
  const s = Math.sin(m.rondas * 71.3 + j.id * 12.99 + m.jugadores.reduce((t, q) => t + q.x * 3.17 + q.y, 0)) * 43758.5, a = 2 * (s - Math.floor(s)) - 1;
  v.azar.set(j.id, a);
  return a;
}
const relojes: Hace = (m, j, r) => {
  const van = vivos(m), regla = m.reglas.cronometros!, luz = van.find((q) => q.id === m.farol.de);
  if (m.acertaron) {
    if (!luz && !m.abierto && m.farol.de == null) {
      const va = toma(m, r, 'lampara', [...van].sort((a, b) => Math.abs(a.x - m.cuna.x) - Math.abs(b.x - m.cuna.x) || a.id - b.id));
      if (va === j.id) return cerca(j, m.cuna.x + 2, 3) && pies(j) > m.cuna.y + T ? pulso(m, SALTAR) : pasar(m, j, m.cuna.x + 2);
      return enFila(m, j, m.portal.x - 18);
    }
    return alFinal(m, j);
  }
  const c = m.cronometros.find((q) => q.de === j.id);
  if (!c) return 0;
  const nivel = c.y + c.h, arriba = m.cronometros.reduce((y, q) => Math.min(y, q.y + q.h), 1e6), abajo = m.cronometros.reduce((y, q) => Math.max(y, q.y + q.h), 0);
  // El piso de arriba se alcanza por los escalones de la izquierda.
  if (nivel < abajo && pies(j) > nivel) {
    // En qué escalón está, o el último que ya pasó en el salto.
    const k = Math.floor((abajo - pies(j)) / T);
    if (j.x > 5 * T + 8 || (k < 1 && Math.abs(j.x - T - 2) > 4)) return pasar(m, j, T + 2);
    return j.piso ? pulso(m, SALTAR) | (k ? DER : 0) : hacia(j, k ? k * T + 4 : T + 2, 1);
  }
  if (nivel === abajo && pies(j) <= arriba && arriba < abajo) return j.x < 11 * T ? IZQ : DER;
  // Al empezar, los de abajo no se mueven hasta que pasan los que van a los escalones.
  if (nivel === abajo && c.t > 330 && van.some((q) => q.x > j.x && q.x < j.x + 8 * T && pies(q) > arriba && m.cronometros.some((o) => o.de === q.id && o.y + o.h < abajo))) return 0;
  // Espera al lado, del lado que esté libre, y lo pisa cuando cree que es el momento.
  const lados = [c.x - 16, c.x + c.w + 4], tapado = (x: number) => van.some((q) => q !== j && Math.abs(pies(q) - nivel) < 20 && Math.abs(q.x - x) < 12);
  const x = lados.find((q) => !tapado(q)) ?? lados[0], n = m.cronometros.length;
  if (c.frenado && !m.tachado) return 0;
  const meta = regla.margen * 30 / n + azar(m, j) * Math.max(6, 28 * 0.62 ** m.rondas), lejos = Math.max(0, j.x < c.x ? c.x - j.x - j.w : j.x - c.x - c.w);
  // Los primeros pasos son para tomar velocidad.
  if (!m.tachado && c.t - lejos - 3 <= Math.max(-20, meta)) return pasar(m, j, c.x + 2);
  return va(m, j, x, 1);
};

// ---------- 4-4: achicarse para pasar, y uno grande de escalón ----------
/** Alto con el que se entra por los huecos, y hasta el que un chico llega a subirse de un salto. */
const CHICO = 8, ESCALON = 19;
const medidas: Hace = (m, j, r) => {
  const van = vivos(m), piso = 9 * T, muro = 27 * T, repisa = 45 * T, estante = 5 * T;
  const [menos1, mas1, menos2, mas2] = [...m.medidas].sort((a, b) => a.x - b.x), luz = van.find((q) => q.id === m.farol.de), puerta = m.portal.x + 2;
  /** Va con el medio del cuerpo hasta `x`; a quien le tapa el paso, lo salta. */
  const centro = (x: number, margen: number) => {
    const d = x - j.x - j.w / 2, s = Math.sign(d);
    if (Math.abs(d) <= margen) return 0;
    const tapa = van.some((q) => q !== j && pies(q) === pies(j) && (s > 0 ? q.x - j.x - j.w >= 0 && q.x - j.x - j.w < 4 : j.x - q.x - q.w >= 0 && j.x - q.x - q.w < 4) && Math.abs(d) > q.w / 2);
    return (s > 0 ? DER : IZQ) | (tapa ? pulso(m, SALTAR) : !j.piso && j.vy < 0 ? SALTAR : 0);
  };
  /** Ya subió: está en el estante, o pasó por él. */
  const subio = (q: Jugador) => q.x >= repisa - 2 && (pies(q) <= estante + 2 || q.x > 47 * T) && q.h <= 14;
  const enPila = (q: Jugador, g: Jugador): boolean => { let p: Jugador | undefined = q; for (let k = 0; p && k < 9; k++) { if (encimaDe(p, g)) return true; const de: Jugador = p; p = van.find((o) => o !== de && encimaDe(de, o)); } return false; };
  // Primer par: todos chicos, por abajo de la pared.
  if (j.x < muro) {
    // De a uno en el botón que achica: los demás esperan atrás, en fila.
    const turno = van.filter((q) => q !== j && q.h > CHICO - 2 && q.x < menos1.x + 24 && (q.x > j.x || (q.x === j.x && q.id > j.id))).length;
    if (j.h > CHICO - 2 && j.x < menos1.x + menos1.w + 4) return turno ? (j.x < menos1.x - 1 - 13 * turno ? DER : 0) : centro(menos1.x + 8, 2);
    if (j.h > CHICO) return centro(menos1.x + 8, 2) | (j.x > mas1.x - 20 && j.x < mas1.x + 60 ? pulso(m, SALTAR) : 0);
    // El que agranda se salta.
    if (!j.piso) return DER | (j.vy < 0 ? SALTAR : 0);
    return DER | (j.x + j.w > mas1.x - 5 && j.x < mas1.x + mas1.w ? pulso(m, SALTAR) : 0);
  }
  if (van.some((q) => q.x < muro)) return j.x < muro + 4 * T - 8 * van.filter((q) => q !== j && q.x > j.x).length ? DER : 0;
  const abajo = van.filter((q) => !subio(q));
  // Hace de escalón el que ya creció; si no creció nadie, uno solo toma el papel.
  const crecido = [...abajo].sort((a, b) => b.h - a.h || a.id - b.id)[0], va = crecido && crecido.h > 14 ? crecido.id : toma(m, r, 'grande', [...abajo].sort((a, b) => b.x - a.x || a.id - b.id)), g = van.find((q) => q.id === va);
  const abierto = m.compuertas.every((c) => c.abierta);
  if (subio(j)) {
    // Arriba: la lámpara, la caja entre todos, y abajo a la puerta.
    if (pies(j) <= estante + 2 && !abierto) {
      if (!luz && toma(m, r, 'lampara', van.filter(subio).sort((a, b) => Math.abs(a.x - m.cuna.x) - Math.abs(b.x - m.cuna.x) || a.id - b.id)) === j.id && Math.abs(j.x - m.cuna.x) < 6 * T) return centro(m.cuna.x + 5, 2) || pulso(m, SALTAR);
      return DER;
    }
    if (pies(j) <= estante + 2) return DER;
    if (j.x > 58 * T && j.x > puerta + 3 * T && pies(j) < piso - 2) return IZQ;
    if (m.abierto) return Math.abs(j.x + j.w / 2 - m.portal.x - 8) < 5 ? alPortal(m, j) : centro(m.portal.x + 8, 2);
    if (j === luz) return centro(m.portal.x + 8, 2);
    return centro(puerta + 3 * T + 8 * van.filter((q) => q !== j && q !== luz && subio(q) && q.x < j.x).length, 4);
  }
  if (g === j) {
    const otros = van.filter((q) => q !== j && !subio(q) && !enPila(q, j)), alto = j.h > 40;
    // Con los chicos ya arriba y el cuerpo estirado, el que salta contra la pared no se cayó: está entrando.
    const faltan = alto ? otros.filter((q) => q.piso && pies(q) > j.y + 4) : otros;
    if (abierto) return m.abierto && Math.abs(j.x + j.w / 2 - m.portal.x - 8) < 5 ? alPortal(m, j) : centro(m.portal.x + 8 - (m.abierto ? 0 : 3 * T), 3);
    if (faltan.length) {
      if (j.h > ESCALON + 4) return centro(menos2.x + 8, 3);
      if (j.h < ESCALON) return centro(mas2.x + 4, 2);
      return otros.some((q) => Math.abs(q.x - j.x) < 28) ? 0 : centro(mas2.x - 2 * T, 3);
    }
    if (j.h < 48 && !van.some((q) => q !== j && subio(q))) return centro(mas2.x + 8, 3);
    return j.x + j.w < repisa - 1 ? DER : 0;
  }
  if (!g) return 0;
  if (j.h > CHICO - 2) return centro(menos2.x + 8, 2);
  if (enPila(j, g) || (!j.piso && pies(j) < piso - 44)) {
    const llego = g.x + g.w >= repisa - 4 && g.h > 40;
    if (llego) return DER | (j.x + j.w > repisa - 8 || !j.piso ? pulso(m, SALTAR) : 0);
    if (!j.piso) return j.x + j.w < g.x + g.w ? DER : 0;
    // Se corre hasta la punta para hacer lugar; si ya no entra nadie más, se sube a los de adelante.
    if (j.x + j.w > g.x + g.w) return IZQ;
    const al = van.filter((q) => encimaDe(q, g)), lleno = al.reduce((t, q) => t + q.w, 0) + 4 > g.w, esperan = van.some((q) => q !== g && !subio(q) && !enPila(q, g) && q.piso);
    return j.x + j.w < g.x + g.w ? DER | (lleno && esperan && encimaDe(j, g) && !van.some((q) => encimaDe(q, j)) && !al.some((q) => q.x < j.x) ? pulso(m, SALTAR) : 0) : 0;
  }
  // Se sube cuando el otro está quieto y a la altura justa.
  const lista = g.h >= ESCALON - 2 && g.h <= ESCALON + 5 && quieto(m, g) > 5;
  if (!lista) return j.piso ? centro(mas2.x - 4 * T - 8 * van.filter((q) => q !== j && q !== g && q.x > j.x).length, 3) : 0;
  if (!j.piso) return j.x + j.w / 2 < g.x + g.w / 2 ? DER : j.x > g.x + g.w ? IZQ : 0;
  return j.x + j.w < g.x - 8 ? DER : j.x > g.x + g.w + 8 ? IZQ : (j.x < g.x ? DER : IZQ) | pulso(m, SALTAR);
};
export const MUNDO_4: Record<string, Hace> = { 'clasico-4-1': lluvia, 'clasico-4-2': vuelo, 'clasico-4-3': relojes, 'clasico-4-4': medidas };
