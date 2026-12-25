// "Clásicos", mundo 4: la solución de cada nivel.
import type { Jugador, Mundo } from '../../sim/mundo';
import { toca } from '../../sim/geometria';
import { alPortal, hacia, lleva, montar, pasar, pulso } from '../andar';
import { ANCHO_VISTA } from '../../sim/constantes';
import { BAJAR, DER, IZQ, SALTAR, T } from '../equipo';
import { alFinal, andar, cerca, encimaDe, enFila, Hace, persona, pies, quieto, Reparto, salta, toma, trepar, va, vivos } from './comun';

// ---------- 4-1: el pozo con un rayo a ras y, después, los que caen del techo ----------
/** Las columnas para cruzar, que salen de lo que se ve: quién está parado en el lugar y quién se le subió. Es una sola para todos, así la persona y los bots miran lo mismo. */
interface Plan { tick: number; hechas: Jugador[][]; una: Jugador[]; /** A quién le toca, y desde cuándo. */ turno: number; desde: number; /** De qué lado sube. */ s: 1 | -1 }
const planes = new WeakMap<Mundo, Plan>();
const POZO = [12 * T, 19 * T], LLUVIA = [31 * T, 46 * T], PISO = 8 * T;
const esTapa = (m: Mundo, q: Jugador) => m.escudos.some((e) => e.arriba && e.de === q.id);
/** Dónde se arma cada una, la primera más cerca de los rayos. Las de más de tres, más atrás: cada uno sube un poco corrido y el de arriba asomaría. */
const lugar = (m: Mundo, i: number) => LLUVIA[0] - 18 - 32 * i - 14 * Math.max(0, Math.ceil(m.jugadores.length / Math.max(1, m.escudos.filter((e) => e.arriba).length)) - 3);
const paso = (q: Jugador) => q.x + q.w > POZO[1] && pies(q) <= PISO + 1;
const alta = (q: Jugador[]) => q.every((o, i) => !i || (encimaDe(o, q[i - 1]) && o.piso));
/** Los que están uno arriba del otro desde `base`. Con dos apoyados en el mismo, sigue el que ya estaba en `antes`: el otro está subiendo por su hombro. */
const pila = (m: Mundo, base: Jugador, vale: (q: Jugador, n: number) => boolean, antes: Jugador[] = []): Jugador[] => {
  const van = [base];
  for (let o: Jugador | undefined = base; o;) { const abajo: Jugador = o; const pueden = vivos(m).filter((q) => !van.includes(q) && q.piso && encimaDe(q, abajo) && vale(q, van.length)); o = pueden.find((q) => q === antes[van.length]) ?? pueden[0]; if (o) van.push(o); }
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
  const x = lugar(m, p.hechas.length), abajo = libres.filter((q) => pies(q) === PISO && q.piso), tapas = faltan.filter((q) => esTapa(m, q)).length, resto = faltan.length - tapas;
  // La base es quien llegó al lugar, o quien se quedó parado antes esperando que se le suban.
  const sirve = (q: Jugador) => !esTapa(m, q) || !resto, base = abajo.filter((q) => sirve(q) && Math.abs(q.x - x) < 5)[0] ?? p.una.slice(0, 1).find((q) => abajo.includes(q) && quieto(m, q) > 60 && q.x > POZO[1] + 40)
    ?? abajo.filter((q) => sirve(q) && q.id === p.turno && quieto(m, q) > 60 && q.x > POZO[1] + 40)[0] ?? abajo.filter((q) => sirve(q) && q.x > LLUVIA[0] - 120 && quieto(m, q) > 240)[0];
  // De los escudos de techo que quedaron adelante de la base, sirve uno solo: los demás no pueden volver a buscar a los de atrás.
  const suyos = faltan.filter((q) => esTapa(m, q)), delante = base ? suyos.filter((q) => q.x > base.x + 6).length : 0, grupos = tapas - Math.max(0, delante - (delante === tapas ? 1 : 0));
  // El último escudo de techo no cierra la columna si todavía falta alguien abajo.
  p.una = base ? pila(m, base, (q, n) => !esTapa(m, q) || grupos > 1 || n >= resto, p.una) : [];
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
      return m.farol.de < 0 && c === busca && k === col.length - 1 && debajo ? pulso(m, SALTAR) : hacia(j, col[k - 1].x, col.length > 3 && derecha(col) ? 1 : 0);
    }
    // Arrancan cuando están todas; si una ya se fue, las demás la siguen.
    if (!derecha(col) && j.x < rayos1) return 0;
    // Se armó lejos: se acerca a su lugar, y deja sitio para la que sigue.
    if (j.x < lugar(m, c) - 5 && (!c || p.hechas[c - 1][0].x > j.x + 26)) return hacia(j, lugar(m, c));
    if (!cruzo(col) && !(c ? p.hechas[c - 1][0].x > j.x + 26 && (cruzo(p.hechas[c - 1]) || j.x > lugar(m, c) + 5 || !p.una.length) && p.hechas[0][0].x > lugar(m, 0) + 5 : (!p.turno && !p.una.length && p.hechas.every(derecha)) || j.x > lugar(m, 0) + 5)) return 0;
    if (m.farol.de < 0 && c < busca) return j.x < m.cuna.x + 26 ? DER : 0;
    if (m.farol.de < 0 && c === busca && j.x > rayos1 - 40) return hacia(j, m.cuna.x - 1, 1);
    return !c || j.x < p.hechas[c - 1][0].x - 13 ? DER : 0;
  }
  const s = p.s;
  const x = lugar(m, p.hechas.length), una = p.una, k = una.indexOf(j), base = una[0];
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
/** El lugar de cada uno en la pantalla, repartido por orden. Se rehace solo cuando nadie está adentro de un túnel: ahí no se pueden cruzar. */
interface Fila { tick: number; x: Map<number, number> }
const filas = new WeakMap<Mundo, Fila>();
const LUGAR = 24;
function lugares(m: Mundo, r: Reparto, tuneles: [number, number][]): Map<number, number> {
  const p = filas.get(m) ?? { tick: -1, x: new Map() };
  if (p.tick === m.tick) return p.x;
  filas.set(m, p); p.tick = m.tick;
  const van = vivos(m), cam = m.camara(), dentro = van.some((q) => tuneles.some(([a, b]) => q.x + q.w > a - 30 && q.x < b + 2));
  if (dentro && van.every((q) => p.x.has(q.id))) return p.x;
  // A la persona no se la corre: los demás se acomodan alrededor de donde vuela.
  const gente = van.filter((q) => persona(m, r, q)), ocupa = (x: number) => gente.some((q) => Math.abs(q.x - cam - x) < LUGAR - 4);
  const otros = van.filter((q) => !gente.includes(q)).sort((q, o) => q.x - o.x || q.id - o.id);
  const libres = Array.from({ length: 13 }, (_, i) => LUGAR * (i + 1)).filter((x) => !ocupa(x)).slice(0, otros.length);
  p.x = new Map([...gente.map((q) => [q.id, q.x - cam] as [number, number]), ...otros.map((q, i) => [q.id, libres[i]] as [number, number])]);
  return p.x;
}
/** "Vuelo en fila": el nivel pasa solo. Cada uno conserva su lugar en la pantalla y sube o baja hasta la abertura que se viene. */
const vuelo: Hace = (m, j, r) => {
  const techos = techosDe(m), cam = m.camara(), quietoTodo = cam >= m.ancho - ANCHO_VISTA;
  /** Lo libre de rojo de alto, a la altura de la abertura, entre dos x. */
  const hueco = (x0: number, x1: number): [number, number] => {
    let arriba = 0, abajo = m.alto;
    for (const q of m.rojas) if (q.x < x1 && x0 < q.x + q.w) {
      if (techos.has(q)) arriba = Math.max(arriba, q.y + q.h); else abajo = Math.min(abajo, q.y);
    }
    return [arriba, abajo];
  };
  const entra = ([a, b]: [number, number], y: number) => y >= a + 1 && y + j.h <= b - 1;
  /** Va hasta un punto sin tocar nada rojo: si lo que viene no está a su altura, primero se corre para arriba o para abajo. */
  const vuela = (x: number, y: number, margen = 3) => {
    const viene = hueco(j.x - 4, j.x + j.w + 26), angosto = viene[1] - viene[0] < m.alto, medio = (viene[0] + viene[1] - j.h) / 2, meta = angosto ? medio : y;
    const sy = Math.abs(meta - j.y) <= 1.5 ? 0 : Math.sign(meta - j.y), dy = sy && entra(hueco(j.x - 2, j.x + j.w + 2), j.y + sy * 2) ? sy : 0;
    let dx = Math.abs(x - j.x) <= margen ? 0 : Math.sign(x - j.x);
    if (!entra(hueco(j.x, j.x + j.w + (dx > 0 ? 8 : 5)), j.y)) dx = -1;
    if (dx < 0 && !entra(hueco(j.x - 4, j.x + j.w), j.y)) dx = 0;
    return (dx > 0 ? DER : dx < 0 ? IZQ : 0) | (dy > 0 ? BAJAR : dy < 0 ? SALTAR : 0);
  };
  const van = vivos(m), caja = m.bloques.find((b) => !b.cayendo), puerta = m.portal, luz = van.find((q) => q.id === m.farol.de);
  const tuneles = tramosDe(m), sigue = tuneles.find(([, b]) => b > j.x), lugar = cam + (lugares(m, r, tuneles).get(j.id) ?? LUGAR);
  // Con la lámpara a la vista va uno solo.
  if (m.farol.de < 0 && !caja && m.cuna.x < cam + ANCHO_VISTA - 20) {
    const pasaron = van.filter((q) => q.x > tuneles[1][1] + 2 && q.x < tuneles[2][0]).sort((a, b) => Math.hypot(a.x - m.cuna.x, a.y - m.cuna.y) - Math.hypot(b.x - m.cuna.x, b.y - m.cuna.y));
    if (pasaron.includes(j) && toma(m, { ...r, espera: Math.min(r.espera, 30) }, 'lampara', pasaron) === j.id) return vuela(m.cuna.x, m.cuna.y, 1);
  }
  if (!sigue) {
    if (m.abierto) return toca({ ...j, y: j.y - 2 }, { ...puerta, y: puerta.y + 2 }) && toca(j, puerta) ? pulso(m, SALTAR) : vuela(puerta.x + 2, puerta.y + 9, 1);
    if (j === luz) return vuela(puerta.x + 2, puerta.y + 9, 1);
    // Esperan alrededor de la puerta, sin taparla.
    const k = van.filter((q) => q !== luz).indexOf(j);
    return vuela(puerta.x + 2 - 34 + (k % 4) * 22, puerta.y + (k < 4 ? -30 : 40));
  }
  const [a, b] = hueco(sigue[0], sigue[0] + 26), y = (a + b - j.h) / 2;
  // La caja la empujan todos: entran de a uno, y ahí ninguno afloja. Con el nivel ya quieto, tampoco hay nada que esperar.
  if (quietoTodo || (caja && sigue === tuneles[1] && sigue[0] - j.x < 90 + LUGAR * van.filter((q) => q.x > j.x).length)) return vuela(j.x + 60, y);
  // A quien viene empujando de atrás se le deja lugar.
  const apura = van.some((q) => q !== j && persona(m, r, q) && m.teclas(q) & DER && j.x - q.x - q.w >= 0 && j.x - q.x - q.w < 4 && q.y < j.y + j.h && j.y < q.y + q.h);
  return vuela(apura ? j.x + 60 : lugar, sigue[0] - j.x < 130 ? y : j.y);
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
  const s = Math.sin(m.rondas * 71.3 + m.tick * 0.37 + j.id * 12.99 + m.jugadores.reduce((t, q) => t + q.x * 3.17 + q.y, 0)) * 43758.5, a = 2 * (s - Math.floor(s)) - 1;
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
  const nivel = c.y + c.h;
  // Quien se cayó del piso de arriba no llega: en la ronda que viene vuelve a su lugar.
  if (pies(j) > nivel) return 0;
  // Espera al lado, del lado que esté libre, y lo pisa cuando cree que es el momento.
  const lados = [c.x - 14, c.x + c.w + 4], tapado = (x: number) => van.some((q) => q !== j && Math.abs(pies(q) - nivel) < 20 && Math.abs(q.x - x) < 12);
  const x = lados.find((q) => !tapado(q)) ?? lados[0], n = m.cronometros.length;
  if (c.frenado || m.tachado) return 0;
  const meta = regla.margen * 30 / n + azar(m, j) * Math.max(6, 28 * 0.62 ** m.rondas), lejos = Math.max(0, j.x < c.x ? c.x - j.x - j.w : j.x - c.x - c.w);
  // Los primeros pasos son para tomar velocidad.
  if (c.t - lejos - 3 <= Math.max(-20, meta)) return pasar(m, j, c.x + 2);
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
  if (j.h > CHICO - 2) {
    // El botón acepta a uno solo: el que sigue espera al lado.
    const antes = van.filter((q) => q !== j && q.piso && (menos2.de === q.id || (menos2.de !== j.id && q !== g && q.h > CHICO - 2 && !subio(q) && (q.x > j.x || (q.x === j.x && q.id > j.id))))).length;
    return centro(menos2.x + 8 - (antes ? 4 + 14 * antes : 0), 2);
  }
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
