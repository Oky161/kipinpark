// Personas simuladas para jugar con los bots de la sala: cada nivel, con las formas en que lo encararía alguien.
// La primera lleva la partida; las demás la acompañan. Reaccionan tarde y cada tanto se quedan quietas.
import { ACCION, alcanza, CINTAS, DER, IZQ, Jugador, Mundo, SALTAR, T, BAJAR } from '../game/src/sim/mundo';
import { contacto } from '../game/src/sim/sistemas/bloques';
import { Cerebro } from '../game/src/bots/cerebro';
import { agachate, alPortal, cazar, conducir, hacia, ir, montar, pasar, patear, pulso, soltarse } from '../game/src/bots/andar';
import { apuro, queda, resorte } from '../game/src/bots/comun';
import { cuida } from '../game/src/bots/rastro';
import { Hace, porElTecho } from '../game/src/bots/compartido';
import { Equipo, quedaAbajo } from '../game/src/bots/equipo';
import { brinca, esAlta, junto, pisoDe, sube } from '../game/src/bots/saltos';
import { rodador } from '../game/src/bots/rodador';
import { armada, escalera, muroEn, trepar } from '../game/src/bots/torre';

/** `yo`: su lugar entre las personas. */
export type Persona = (m: Mundo, j: Jugador, yo: number, bots: ReadonlySet<number>) => number;

const vivos = (m: Mundo) => m.jugadores.filter((q) => !q.dentro && !q.muerto);
const subido = (m: Mundo, j: Jugador) => vivos(m).find((q) => q !== j && j.y + j.h === q.y && j.x < q.x + q.w && q.x < j.x + j.w);
/** Al portal: agarra la lámpara si está suelta, lo abre si la tiene y entra. */
const salir = (m: Mundo, j: Jugador): number => {
  const x = m.portal.x + 2;
  if (m.farol.de < 0) return Math.abs(m.farol.x - j.x) < 8 ? pulso(m, SALTAR) : pasar(m, j, m.farol.x);
  return m.abierto && Math.abs(j.x - x) < 8 ? alPortal(m, j) : pasar(m, j, x);
};
const detras = (m: Mundo, j: Jugador, yo: number, bots: ReadonlySet<number>): number => {
  const guia = m.jugadores.filter((q) => !bots.has(q.id))[yo - 1];
  // Alguien le quedó atrás en un pasillo sin altura para pasar por encima: no le tapa la salida, sigue hasta que haya lugar.
  if (vivos(m).some((q) => !bots.has(q.id) && j.x > q.x && j.x - q.x < 6 * T && m.nivel.mapa[Math.floor((q.y - 6) / T)]?.[Math.floor((q.x + 6) / T)] === '#')) return DER;
  return Math.abs(guia.x - 20 - j.x) < 14 ? 0 : pasar(m, j, guia.x - 20);
};

const PARED = 14 * T;
/** Las que saltan desde arriba de otro. */
const trepo = new WeakSet<Jugador>();
const cruzar = (m: Mundo, j: Jugador, yo: number, bots: ReadonlySet<number>, ofrece: boolean): number => {
  const faltan = vivos(m).some((q) => q.x < PARED);
  if (j.x > PARED) return !faltan ? salir(m, j) : vivos(m).some((q) => q !== j && q.x > PARED && q.x > 19 * T && q.x < 22 * T) ? pasar(m, j, 24 * T + 2) : pasar(m, j, 20 * T);
  if (m.compuertas[0].abierta) return DER;
  if (vivos(m).some((q) => q.x > PARED)) return pasar(m, j, PARED - 14);
  return obra(14, () => false, { ofrece, meta: 20 * T })(m, j, yo, bots) ?? 0;
};
const lanza = (m: Mundo, j: Jugador, yo: number, bots: ReadonlySet<number>, primera: Persona): number => {
  if (j.en) return 0;
  if (subido(m, j)) return DER;
  const faltan = vivos(m).filter((q) => q.x < 23 * T), llevo = m.jugadores.some((q) => q.en === j.id);
  // Quedó uno solo del otro lado: vuelve a buscarlo.
  if (!yo && j.x > 23 * T && (llevo || (faltan.length === 1 && faltan[0].x > 16 * T && m.jugadores.every((q) => !q.muerto && !q.en)))) {
    if (llevo) return j.dir < 0 ? DER : m.tick % 40 ? 0 : ACCION;
    return Math.abs(j.x - 24 * T - 2) > 3 ? pasar(m, j, 24 * T + 2) : j.dir > 0 ? IZQ : m.tick % 40 ? 0 : ACCION;
  }
  if (j.x > 23 * T) return vivos(m).some((q) => q.x < 23 * T) || m.jugadores.some((q) => q.muerto) ? (j.x < 31 * T ? pasar(m, j, 31 * T) : 0) : salir(m, j);
  return primera(m, j, yo, bots);
};
const maneja: Persona = (m, j) => {
  const v = m.vehiculo!, mia = m.reparto.get(j.id)!;
  if (v.x > 79.5 * T && !v.vx) return j.auto > 0 ? pulso(m, BAJAR) : vivos(m).every((q) => q.auto <= 0) ? salir(m, j) : 0;
  if (j.auto <= 0) return ir(m, j, 1);
  if (m.jugadores.some((q) => q.auto <= 0)) return 0;
  let pide = v.x < 80 * T - 8 ? DER : IZQ;
  const cerca = [32 * T, 52 * T - 86, 70 * T].some((b) => v.x > b - 14 && v.x < b);
  if (cerca) pide |= pulso(m, SALTAR);
  if (!v.vx && v.x > 48 * T && v.x < 52 * T) pide |= pulso(m, SALTAR);
  return pide & mia;
};
const PASO = 53 * T;
const reparto = (arriba: boolean): Persona => (m, j, yo, bots) => {
  if (j.s < 0) {
    if (j.x < 24 * T) return DER;
    if (j.x > PASO) return DER;
    const abajo = vivos(m).some((q) => q.s > 0 && q.x < PASO);
    return !abajo && m.compuertas.find((c) => c.y < 5 * T)!.abierta ? DER : hacia(j, 48 * T + 8);
  }
  if (j.x > PASO && j.y < 6 * T) return DER;
  if (j.x < 25 * T) return pasar(m, j, 26 * T);
  if (j.x < PASO) {
    if (yo) return m.compuertas.find((c) => c.y > 5 * T)!.abierta && j.x > 45 * T ? DER : detras(m, j, yo, bots);
    if (arriba) return Math.abs(j.x - 34 * T - 2) < 10 ? hacia(j, 34 * T + 2) | pulso(m, SALTAR) : pasar(m, j, 34 * T + 2);
    return m.compuertas.find((c) => c.y > 5 * T)!.abierta && j.x > 45 * T ? DER : pasar(m, j, PASO - 13);
  }
  const falta = vivos(m).some((q) => q.x < 54 * T);
  return !falta ? salir(m, j) : j.x < 56 * T || vivos(m).some((q) => q.s < 0) ? pasar(m, j, 57 * T + 8) : pasar(m, j, 60 * T);
};

const grupos = new WeakMap<Mundo, Map<number, Set<number>>>();
const solas = new WeakMap<Jugador, Set<number>>();
/** Ella sola: se ve primera en la fila que sostiene. */
const sola = (_m: Mundo, j: Jugador): Set<number> => { if (!solas.has(j)) solas.set(j, new Set([j.id])); return solas.get(j)!; };
/** Todos menos ella, siempre el mismo conjunto en cada partida. */
const otros = (m: Mundo, j: Jugador): Set<number> => {
  if (!grupos.has(m)) grupos.set(m, new Map());
  const g = grupos.get(m)!;
  if (!g.has(j.id)) g.set(j.id, new Set(m.jugadores.filter((q) => q !== j).map((q) => q.id)));
  return g.get(j.id)!;
};

/** Las que están cayendo después de reaparecer. */
const volvio = new WeakSet<Jugador>();
const NADIE = new Equipo(new Set());
/** Cuándo estuvo por última vez en un puesto de la escalera: ahí se queda parada sobre otro a propósito. */
const enObra = new WeakMap<Jugador, number>();
const frenada = new WeakMap<Jugador, { x: number; t: number; baja: boolean; desde: number }>();
const encima = (m: Mundo, j: Jugador) => vivos(m).some((q) => q !== j && j.piso && (j.s > 0 ? j.y + j.h === q.y : j.y === q.y + q.h) && j.x < q.x + q.w && q.x < j.x + j.w);
/** Un tramo del nivel: lo que hace ahí la persona, o `null` si ya está. */
type Tramo = (m: Mundo, j: Jugador, yo: number, bots: ReadonlySet<number>) => number | null;
/** ¿Hay piso más abajo? Entonces es un escalón y no un pozo. */
const hayAbajo = (m: Mundo, j: Jugador, x: number) => m.nivel.mapa.some((f, y) => y * T > j.y + j.h && f[Math.floor(x / T)] === '#');
/** Hace los tramos en orden y después sale. Obedece el semáforo y no salta un pozo con otro en el aire o con el turno por terminar. */
const camino = (...tramos: Tramo[]): Persona => (m, j, yo, bots) => {
  if (j.muerto) volvio.add(j); else if (j.piso) volvio.delete(j);
  if (volvio.has(j)) return 0;
  let pide: number | null = null;
  for (const t of tramos) if ((pide = t(m, j, yo, bots)) !== null) break;
  if (pide === null) pide = salir(m, j);
  pide = cuida(m, j, pide);
  const s = m.senal(), celda = (x: number) => m.nivel.mapa[Math.floor((j.y + j.h + 2) / T)]?.[Math.floor(x / T)] ?? '.', bajo = celda(j.x + 6);
  if (s === 2 || (s === 1 && j.piso && bajo !== '~' && !((CINTAS[bajo] ?? 0) < 0))) return 0;
  if (enObra.get(j) === m.tick) return pide;
  // Quedó un rato parada sobre otro sin avanzar: se baja para atrás, como haría cualquiera.
  const f = frenada.get(j) ?? { x: j.x, t: m.tick, baja: false, desde: 0 };
  frenada.set(j, f);
  if (Math.abs(f.x - j.x) > 3 || !encima(m, j)) { f.x = j.x; f.t = m.tick; }
  if (m.tick - f.t > 60) { if (!f.baja) f.desde = m.tick; f.baja = true; } else if (j.piso && !encima(m, j)) f.baja = false;
  // Tampoco se pasa la vida intentándolo.
  if (f.baja && m.tick - f.desde > 240) { f.baja = false; f.t = m.tick; }
  // Si para atrás tampoco hay lugar, prueba para adelante.
  if (f.baja) return (Math.floor((m.tick - f.t) / 90) % 2 ? DER : IZQ) | (j.piso ? pulso(m, SALTAR) : 0);
  const d = pide & DER ? 1 : -1;
  if (agachate(m, j)) pide &= ~SALTAR;
  if (j.piso && m.tiros.some((t) => (t.x - j.x) * -t.dir > 0 && Math.abs(t.x - j.x) < 38 && t.y < j.y + j.h && t.y > j.y - 4)) pide |= pulso(m, SALTAR);
  // Un rayo va de piso a techo: cerca no se salta, salvo entre escalones finos.
  if (j.piso && pide & (DER | IZQ) && bajo !== '-' && m.rayos.some((q) => q.y + q.h >= j.y + j.h && (q.x - j.x) * d > 0 && Math.abs(q.x - j.x) < 3.5 * T)) pide &= ~SALTAR;
  // Unas espinas, de a una: en el aire chocarían.
  if (j.piso && !m.nivel.mapa.some((f) => f.includes('>')) && m.espinas.some((q) => (q.x - j.x) * d > 0 && Math.abs(q.x - j.x) < 28) && vivos(m).some((q) => q !== j && !q.piso && (q.x - j.x) * d > -8 && Math.abs(q.x - j.x) < 3 * T)) return 0;
  const fragil = (x: number) => m.nivel.mapa.some((f) => f[Math.floor(x / T)] === '~');
  if (j.piso && !fragil(j.x + 6) && fragil(d > 0 ? j.x + j.w + 10 : j.x - 10) && m.pisos.some((p) => p.t && Math.abs(p.x - j.x) < 7 * T)) return 0;
  // En el aire tampoco se mete.
  if (!j.piso && !fragil(j.x + 6) && fragil(d > 0 ? j.x + j.w + 4 : j.x - 4) && m.pisos.some((p) => p.t && Math.abs(p.x - j.x) < 7 * T)) return 0;
  // Reacciona tarde: salta unas espinas un poquito antes de tenerlas encima.
  if (j.piso && pide & (DER | IZQ) && m.espinas.some((q) => (d > 0 ? q.x - j.x - j.w : j.x - q.x - q.w) < 12 && (q.x - j.x) * d > 0 && q.y < j.y + j.h && q.y + q.h > j.y)) pide |= pulso(m, SALTAR);
  // No salta por encima de otra persona justo antes de un pozo.
  const pega = j.piso && j.s > 0 && pide & (DER | IZQ) && vivos(m).some((q) => q !== j && (!bots.has(q.id) || m.reglas.gravedad! < 1) && (q.x - j.x) * d > 0 && Math.abs(q.x - j.x) < 20 && Math.abs(q.y - j.y) < 10);
  if (pega && [1, 2, 3, 4, 5, 6].some((k) => k * m.reglas.gravedad! < 3.5 || !m.reglas.gravedad && k < 4 ? '.~'.includes(celda(j.x + 6 + d * k * T)) : false)) return 0;
  // Ni antes de un rayo o de una calavera: caería justo ahí.
  if (pega && [...m.rayos, ...m.prohibidos].some((r) => (r.x - j.x) * d > 0 && Math.abs(r.x - j.x) < 5 * T)) return 0;
  const borde = j.piso && j.s > 0 && pide & (DER | IZQ) && '.~'.includes(celda(d > 0 ? j.x + j.w + 6 : j.x - 6)) && bajo === '#' && !hayAbajo(m, j, d > 0 ? j.x + j.w + 6 : j.x - 6);
  if (borde && vivos(m).some((q) => q !== j && (q.x - j.x) * d > 0 && (q.x - j.x) * d < (q.piso ? 5 : 6) * T && (!q.piso || (q.x - j.x) * d > 2.2 * T) && !bots.has(q.id))) return 0;
  return borde && queda(m) < apuro(m) ? 0 : resorte(m, j, NADIE) ?? pide;
};
/** Espera en su lugar del ascensor y, cuando llega arriba o ve que otro ya salió, camina hacia la derecha. */
const ascensor: Tramo = (m, j, yo) => {
  const a = m.ascensores[0], fin = a.x + a.w, x = a.x + 16 + yo * 26, sale = a.y === a.tope || vivos(m).some((q) => q.x + q.w > fin && q.y < a.tope + T);
  // Alguien no llegó a salir y solo no puede subir: vuelve a buscarlo.
  if (quedaAbajo(m) && j.x > a.x + a.w / 2 && j.y + j.h < a.y - T) return IZQ;
  if (j.x >= fin) return null;
  if (sale && j.y < a.tope + T && j.y + j.h > a.tope - 3 * T) return DER | (a.y > a.tope && j.x + j.w > fin - 6 ? pulso(m, SALTAR) : 0);
  return Math.abs(j.x - x) < 5 ? 0 : pasar(m, j, x);
};
const baja = new WeakSet<Jugador>();
/** Empuja la caja `k` hasta que su borde de adelante llegue a dos casillas de `x`, o hasta que apriete su botón. */
const empuja = (k: (m: Mundo) => number, x: number, listo: (m: Mundo) => boolean = () => false): Tramo => (m, j) => {
  const b = m.bloques[k(m)];
  if (b.x + b.w >= x + 2 * T || listo(m)) return null;
  if (j.piso && j.y + j.h === b.y && j.x < b.x + b.w && j.x + j.w > b.x) return pasar(m, j, b.x - j.w - 40);
  if (j.x > b.x - 6) return pasar(m, j, b.x - 40);
  // Quedó parada sobre otro: se baja para atrás.
  const pisa = encima(m, j);
  if (pisa && b.x - j.x - j.w < 14) baja.add(j); else if (j.piso && !pisa) baja.delete(j);
  if (baja.has(j)) return IZQ;
  // Con muchos grandes la fila es larga: se suma atrás en vez de saltarlos.
  const fila = contacto(m, b, 1, 3).reduce((t, q) => t + (q === j ? 0 : q.w), 24);
  return b.x - j.x - j.w > (b.de ? 24 : Math.max(90, fila)) ? pasar(m, j, b.x - j.w) : DER;
};
/** Se para en `x` hasta que pase algo. */
const para = (x: number, listo: (m: Mundo) => boolean): Tramo => (m, j, yo) => (listo(m) ? null : pasar(m, j, x + yo * 26));
const abre = (m: Mundo) => m.compuertas[0].abierta;
/** El botón que deja la puerta abierta ya está apretado. */
const abre2 = (m: Mundo) => m.botones[1].activo;
/** La primera va a `x`, su papel, y las demás la siguen de atrás. */
const papel = (x: number, listo: (m: Mundo) => boolean): Tramo => (m, j, yo, b) => (listo(m) ? null : yo ? detras(m, j, yo, b) : pasar(m, j, x));
const suya: Tramo = (m, j, yo) => {
  for (const [k, x] of [[0, 18 * T], [1, 39 * T + 8]]) {
    const b = m.bloques[k];
    if (b.x + b.w < x + 2 * T && !(k && abre(m))) return b.de !== j.id ? pasar(m, j, b.x - 60 - yo * 22) : empuja(() => k, x)(m, j, 0, new Set());
  }
  return null;
};
const monta = new WeakMap<Jugador, Jugador>();
/** Salta contra una pared hasta que alguien se le pone de escalón, y la pasa por arriba. `col`: dónde está; `caja`: se para sobre ella. Las demás esperan atrás. */
const trepa = (col: number, listo: (m: Mundo, j: Jugador) => boolean, caja = false): Tramo => (m, j, yo, bots) => {
  if (j.x >= col * T || listo(m, j)) return null;
  const x = col * T, base = m.jugadores.filter((q) => q !== j && !q.dentro && q.piso && x - q.x - q.w < 6 && q.x < x).sort((a, b) => b.y - a.y)[0];
  if (yo && vivos(m).some((q) => !bots.has(q.id) && q.id < j.id && q.x < x + 4 * T)) return pasar(m, j, x - 6 * T - yo * 20);
  if (subido(m, j)) trepo.add(j); else if (j.piso) trepo.delete(j);
  if (trepo.has(j)) return DER | pulso(m, SALTAR);
  const alto = caja && m.bloques[0] && j.y + j.h > m.bloques[0].y;
  if (alto) return pasar(m, j, m.bloques[0].x + 4);
  const atras = m.jugadores.find((q) => q !== j && !q.dentro && q.piso && x - j.x - j.w < 22 && q.y + q.h === j.y + j.h && j.x - q.x >= q.w && j.x - q.x < 20);
  if (atras) monta.set(j, atras); else if (j.piso) monta.delete(j);
  if (monta.has(j)) return montar(m, j, monta.get(j)!);
  if (base && !caja || base && base.y + base.h === m.bloques[0]?.y) return montar(m, j, base);
  return j.x + j.w < x - 16 ? pasar(m, j, x - 15 - j.w) : m.tick % 40 < 20 ? pulso(m, SALTAR) : 0;
};
const pasadas = new WeakSet<Jugador>();
/** Con alguien adelante, además salta. */
const porEncima = (m: Mundo, j: Jugador, pide: number): number => {
  const s = pide & DER ? 1 : pide & IZQ ? -1 : 0;
  return pide | (s && vivos(m).some((q) => q !== j && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 17 && Math.abs(q.y - j.y) < 12) ? pulso(m, SALTAR) : 0);
};
interface Obra { alto: number; salto: boolean; sube: boolean; firme: number; tick: number }
const obras = new WeakMap<Mundo, Map<number, Obra>>();
/** Una pared o una plataforma que pide escalera. La primera salta contra ella, le hace lugar a los bots y sube cuando está armada; con `ofrece`, hace de primer escalón
 * y sube un bot. Si los bots no alcanzan, las demás completan los puestos que faltan. `meta`: a dónde va la que llegó arriba. */
const obra = (col: number, listo: (m: Mundo) => boolean, { ofrece = false, meta, aparta = 5, junta = false }: { ofrece?: boolean; meta?: number; aparta?: number; junta?: boolean } = {}): Tramo => (m, j, yo, bots) => {
  if (listo(m)) return null;
  const suelo = 10 * T, van = obras.get(m) ?? new Map<number, Obra>();
  obras.set(m, van);
  if (!van.has(col)) van.set(col, { alto: muroEn(m, col, suelo)!.alto, salto: false, sube: false, firme: 0, tick: -1 });
  const o = van.get(col)!, x = col * T - j.w - 1, puestos = escalera(o.alto), izq = x - Math.max(...puestos.map(([c]) => c)) * 13;
  if (o.tick !== m.tick) { o.tick = m.tick; o.firme = armada(m, x, suelo, o.alto) || armada(m, x - 3, suelo, o.alto) ? o.firme + 1 : 0; }
  if (j.y + j.h <= suelo - o.alto && j.x + j.w > col * T) return meta === undefined ? null : Math.abs(j.x - meta) < 8 && junta ? pulso(m, SALTAR) : pasar(m, j, meta);
  if (j.x > col * T + 2) return meta === undefined || muroEn(m, col, suelo)?.hueca ? pasar(m, j, izq - aparta * T) : pasar(m, j, meta);
  // Los bots ocupan los primeros puestos; los que falten, las personas que no suben. Quien se ofrece es siempre el primero.
  const hay = ([a, b]: [number, number]) => vivos(m).some((q) => q !== j && q.piso && Math.abs(q.x - x + a * 13) < 5 && q.y + q.h === suelo - b * 14);
  const suyos = vivos(m).filter((q) => bots.has(q.id)).length - (ofrece ? 1 : 0);
  let k = ofrece && !yo ? 0 : suyos + (ofrece ? 0 : -1) + yo;
  if (k < puestos.length && (yo || ofrece)) {
    // Otro ocupó el suyo: toma el que quede y, si están todos, sube ella.
    if (hay(puestos[k])) k = puestos.findIndex((q) => !hay(q));
    enObra.set(j, m.tick);
    if (k < 0) return trepar(m, j, x, suelo, o.alto, pasar);
    const [c, piso] = puestos[k], en = x - c * 13, meta = suelo - piso * j.h, listos = puestos.slice(0, k).every(hay);
    if (!piso) return subido(m, j) && Math.abs(j.x - en) < 20 ? porEncima(m, j, IZQ) : Math.abs(j.x - en) < 4 ? 0 : pasar(m, j, en);
    if (listos && j.y + j.h <= meta) return hacia(j, en);
    return listos ? trepar(m, j, x, suelo, o.alto, pasar) : subido(m, j) ? porEncima(m, j, IZQ) : pasar(m, j, izq - 2 * T - yo * 18);
  }
  if (yo) return pasar(m, j, izq - 4 * T - yo * 20);
  // La que sube: muestra lo que quiere, sale del medio y espera a que esté armada.
  if (!o.salto) { if (x - j.x < 20 && !j.piso && j.vy < 0) o.salto = true; return Math.abs(j.x - x + 2) > 3 ? pasar(m, j, x - 2) : m.tick % 40 < 20 ? pulso(m, SALTAR) : 0; }
  if (puestos.length === 1) {
    const pie = vivos(m).find((q) => q !== j && q.piso && q.y + q.h === suelo && Math.abs(q.x - x) < 22);
    if (subido(m, j)) trepo.add(j); else if (j.piso) trepo.delete(j);
    if (trepo.has(j)) return DER | (j.piso ? pulso(m, SALTAR) : 0);
    return pie ? montar(m, j, pie) : Math.abs(j.x - x + 2) > 3 ? pasar(m, j, x - 2) : m.tick % 40 < 20 ? pulso(m, SALTAR) : 0;
  }
  if (o.firme > 20) o.sube = true; else if (!o.firme && j.piso && j.y + j.h === suelo) o.sube = false;
  if (o.sube) enObra.set(j, m.tick);
  if (o.sube) return trepar(m, j, x, suelo, o.alto, pasar);
  if (o.firme === 0 && m.tick % 800 === 799) o.salto = false;
  return Math.abs(j.x - izq + aparta * T) < 10 ? 0 : pasar(m, j, izq - aparta * T);
};
/** Lo mismo cuando arriba está la lámpara. */
const porLampara = (col: number, ofrece = false, aparta = 5): Tramo => obra(col, (m) => m.farol.de >= 0, { ofrece, aparta });
/** Crece, vuelve a buscar la caja, la lleva y sube por ella. */
const grande: Tramo = (m, j) => {
  if (j.x > 60 * T) pasadas.add(j);
  if (pasadas.has(j)) return null;
  // Pasó por arriba de la zona que achica: vuelve a pisarla.
  if (j.w === 12 && j.x > 13 * T && j.x < 17 * T) return pasar(m, j, 11 * T);
  if (j.w < 20) return pasar(m, j, 43 * T);
  return empuja(() => 0, 58 * T)(m, j, 0, new Set());
};
/** Lleva la pelota o le sostiene el puente a quien la lleve. */
const conPelota = (lleva: boolean): Tramo => (m, j, yo) => {
  if (m.dianas[0].activo || !m.pelotas.length) return null;
  // Se les vino encima: la acompaña de vuelta para adelante.
  if (yo && m.pelotas[0].x < 9 * T && m.pelotas[0].x > j.x && m.pelotas[0].x - j.x < 34 && !encima(m, j)) return DER;
  if (yo) return j.piso && encima(m, j) ? IZQ : pasar(m, j, Math.max(1 + (3 - yo) * 13, Math.min(6 * T - yo * 20, m.pelotas[0].x - 40 - yo * 13)));
  // Alguien quieto justo adelante: por arriba.
  if (lleva && j.piso && vivos(m).some((o) => o !== j && o.x > j.x && o.x - j.x < 17 && Math.abs(o.y - j.y) < 12)) return pasar(m, j, j.x + 40);
  return lleva ? (m.pelotas[0].x > 17 * T && m.pelotas[0].x < 21 * T && !m.puentes[0].firme && j.piso ? 0 : j.piso && m.pelotas[0].x - j.x > 26 ? pasar(m, j, m.pelotas[0].x - 20) : conducir(m, j, m.pelotas[0], 1)) : pasar(m, j, m.botones[0].x + 8);
};
const enPlataforma: Tramo = (m, j) => {
  const p = m.plataformas[0];
  if (j.x > 38.2 * T) return null;
  if (j.x + j.w < 25 * T - 2) return pasar(m, j, 25 * T - j.w);
  if (j.x + j.w <= 25 * T + 4) return p.x === p.desde && p.pausa < 40 ? DER : 0;
  if (p.x === p.hasta) return DER;
  return j.x < p.x + 34 ? DER : 0;
};
/** A cubierto, espera a que pase el tiro antes de saltar el escalón. */
const alClaro: Tramo = (m, j) => (j.piso && j.x > 61.5 * T && j.x < 65.2 * T && m.tiros.some((t) => t.x > j.x && t.x < 73 * T) ? 0 : null);
/** Una pared con un botón de cada lado. La primera la sostiene de acá o pasa y la sostiene de allá; las demás, siempre de acá. */
const pared = (casilla: number, encara: boolean, de = 0): Tramo => (m, j, yo) => {
  const a = m.botones[de], b = m.botones[de + 1], x = casilla * T, primera = encara && !yo;
  if (j.x >= x) return primera && vivos(m).some((q) => q.x < (m.rayos.length ? x + 20 : x)) ? pasar(m, j, b.x + 4) : null;
  if (b.activo) return pasar(m, j, x + 3 * T);
  return primera ? ((m.compuertas[de / 2]?.abierta ?? a.activo) ? pasar(m, j, x + 2 * T) : pasar(m, j, x - 30)) : pasar(m, j, a.x + 4 + yo * 16);
};
/** La plataforma que avanza con un botón en cada orilla: la primera sostiene el de acá o sube antes. */
const orillas = (sostiene: boolean): Tramo => (m, j, yo) => {
  const [a, b] = m.botones, p = m.plataformas[0], fin = 12 * T, otra = 30 * T, viaja = (q: Jugador) => q.x + q.w > fin + 4 && q.x < otra;
  const falta = vivos(m).filter((q) => q !== j && q.x < otra);
  if (j.x >= otra) {
    if (falta.length) return falta.every(viaja) ? pasar(m, j, b.x + 4 + yo * 14) : pasar(m, j, 42 * T + 6 - yo * 16);
    const v = m.plataformas[1];
    // Quedó en el hueco, debajo de la plataforma: sale, que si no la frena.
    if (j.x + j.w > v.x && j.x < v.x + v.w && j.y + j.h > v.y + 2) return IZQ | pulso(m, SALTAR);
    return j.y > 8 * T && j.x + j.w <= 44 * T && j.x + j.w > 43 * T - 8 && v.y !== v.desde ? 0 : null;
  }
  if (viaja(j)) return p.x === p.hasta ? DER : j.x + j.w < p.x + p.w - 8 - yo * 16 ? DER : 0;
  // Otro ya lo está apretando: sube ella.
  if (sostiene && p.x === p.desde && falta.length === 1 && !viaja(falta[0]) && falta[0].x < 7 * T) return pasar(m, j, 18 * T);
  // No aprieta hasta que estén arriba los demás; si la mandó vacía, la suelta para que vuelva.
  if (sostiene && !yo && falta.length) return pasar(m, j, falta.every(viaja) || (p.x !== p.desde && falta.some(viaja)) ? a.x + 4 : 5 * T);
  return p.x === p.desde ? pasar(m, j, 18 * T - yo * 16) : pasar(m, j, fin - 18 - yo * 16);
};
const tieneReloj = new WeakSet<Jugador>(), quedaba = new WeakMap<Jugador, number>();
/** Agarra un reloj, y uno solo. */
const reloj: Tramo = (m, j, yo) => {
  if (j.queda > (quedaba.get(j) ?? Infinity)) tieneReloj.add(j);
  quedaba.set(j, j.queda);
  const r = [...m.relojes].sort((p, q) => p.x - q.x)[yo];
  if (tieneReloj.has(j) || !r) return null;
  return Math.abs(j.x - r.x) < 20 && j.x > 18 * T ? hacia(j, r.x) | pulso(m, SALTAR) : pasar(m, j, r.x);
};
/** Con un personaje para todos: sabe jugar y aprieta a su ritmo. */
const comparte = (hace: Hace): Persona => (m) => { const p = hace(m), una = SALTAR | SALTAR | ACCION; return (p & ~una) | pulso(m, p & una); };
/** Vuela a la altura de cada hueco. */
const vuela: Tramo = (m, j) => {
  if (j.x > 76 * T) return null;
  const mapa = m.nivel.mapa, k = Math.floor((j.x - 4) / T);
  let c = k; while (c < k + 7 && mapa[0][c] !== '#') c++;
  let alto = 8 * T;
  if (mapa[0][c] === '#') { let y = 0; while (mapa[y][c] === '#') y++; alto = (y + 3.4) * T; }
  if (m.farol.de < 0 && j.x < 50.5 * T && j.x > 46 * T) alto = 6.6 * T;
  return DER | (j.y > alto && j.vy > -0.33 ? pulso(m, SALTAR) : 0);
};
/** La primera va por el techo con el imán; las demás, por abajo. */
const conIman: Tramo = (m, j, yo) => {
  const [a, b, c] = m.botones, cruzaron = vivos(m).every((q) => m.poder(q) || q.x > 45 * T);
  if (m.poder(j)) return !a.activo ? hacia(j, a.x + 8) : !(c.activo && cruzaron) ? hacia(j, b.x + 8) : j.x > 56 * T ? pulso(m, BAJAR) : DER;
  if (c.activo && vivos(m).every((q) => !m.poder(q))) return null;
  if (yo && !m.jugadores.some((q) => m.poder(q))) return j.x < 5 * T ? DER : 0;
  if (!a.activo) return pasar(m, j, yo ? 19 * T - yo * 16 : 12 * T);
  return m.puentes[0].firme || j.x > 46 * T ? pasar(m, j, c.activo ? 52 * T - yo * 16 : c.x + 4 - (yo - 1) * 20) : pasar(m, j, 35 * T - yo * 16);
};
const saltaba = new WeakSet<Jugador>();
/** Junta las semillas en orden. En una alta, salta abajo hasta que alguien le haga de escalón, u `ofrece` la espalda. */
const junta = (ofrece: boolean): Tramo => (m, j, yo, bots) => {
  const suyos = vivos(m).filter((q) => bots.has(q.id));
  const s = [...m.semillas].sort((p, q) => p.x - q.x).find((q) => (q.de ? q.de === j.id || (esAlta(m, q) && suyos.length < 2 && !yo && suyos.some((p) => p.id === q.de)) : !yo || !esAlta(m, q)));
  if (!s) return m.semillas.length ? (yo ? detras(m, j, yo, bots) : pasar(m, j, Math.min(m.portal.x - 60, m.semillas[m.semillas.length - 1].x + 60))) : null;
  if (yo && !s.de) return detras(m, j, yo, bots);
  const x = s.x - 2, bicho = m.bichos.find((q) => q.x < s.x + 8 * T);
  if (bicho && bicho.x < s.x + 5 * T) return porEncima(m, j, cazar(m, j));
  if (!esAlta(m, s)) return junto(m, j, s) !== x ? pasar(m, j, junto(m, j, s)) : Math.abs(j.x - x) < 18 ? hacia(j, x) | pulso(m, SALTAR) : pasar(m, j, x);
  const suelo = pisoDe(m, s);
  if (s.de && s.de !== j.id || (ofrece && !s.de)) return Math.abs(j.x - x) < 5 ? 0 : pasar(m, j, x);
  const pie = vivos(m).find((q) => q !== j && q.piso && q.y + q.h === suelo && Math.abs(q.x - x) < 16);
  if (encima(m, j)) saltaba.add(j); else if (j.piso) saltaba.delete(j);
  if (saltaba.has(j)) return hacia(j, x) | (j.piso ? pulso(m, SALTAR) : 0);
  if (pie && Math.abs(pie.x - j.x) > 6) return montar(m, j, pie);
  return Math.abs(j.x - x) < 8 ? pulso(m, SALTAR) : pasar(m, j, x);
};
const pisaBichos: Tramo = (m, j, yo, b) => (!m.bichos.length ? null : yo ? detras(m, j, yo, b) : porEncima(m, j, cazar(m, j)));
/** Un gomoso o un erizo entre dos escalones: pasan de a una. */
const salvo = (c: number, fin: number, rebota: boolean): Tramo => (m, j, yo) => {
  if (j.x >= fin * T) return null;
  const libre = j.x >= c * T + 1 || !vivos(m).some((q) => q !== j && q.x >= c * T + 1 && q.x < fin * T);
  return libre && (j.x >= c * T + 1 || alcanza(m, j, fin * T)) && (!yo || j.x >= c * T + 1 || m.jugadores.some((q) => q.dentro || (!q.muerto && q.x > fin * T))) ? brinca(m, j, c, fin, rebota) : pasar(m, j, (c - 3) * T - yo * 20);
};
/** Sube por los pisos finos, de a una. */
const trepan: Tramo = (m, j, yo) => {
  if (j.x >= 17 * T - 8 && (j.y + j.h <= 4 * T || j.x > 18 * T)) return null;
  const otra = vivos(m).some((q) => q !== j && q.x > 12 * T && q.x < 17 * T - 8);
  return j.x < 12 * T && otra ? pasar(m, j, (9 - yo) * T) : sube(m, j, 15, 4);
};
/** La caja de color: la empuja su dueña, o espera del otro lado del rayo a que la empuje un bot. */
const deColor: Tramo = (m, j, yo) => {
  const b = m.bloques[0];
  return b.x + b.w >= 26 * T ? null : b.de === j.id ? empuja(() => 0, 24 * T)(m, j, yo, new Set()) : pasar(m, j, b.x - 60 - yo * 20);
};
/** En el pozo de los pisos finos usa Bajar. */
const conBajar = (p: Persona): Persona => (m, j, yo, bots) => soltarse(m, j, p(m, j, yo, bots), 27, 30);
const porSemilla = (ofrece: boolean): Tramo => obra(29, (m) => !m.semillas.some((s) => s.x > 29 * T && s.x < 32 * T), { ofrece, meta: 30 * T + 2, junta: true });
export const PERSONAS: Record<string, Record<string, Persona>> = {
  '03-subida-completa': { 'espera arriba del ascensor': camino(ascensor) },
  '04-pisos-timidos': { 'pisa el botón': camino(pared(17, false)), 'va a la pared': camino(pared(17, true)) },
  '06-puente-apurado': {
    'pisa el segundo botón': camino((m, j, yo) => (j.x > 18 * T || m.puentes[0].firme ? null : pasar(m, j, 11 * T + 4 + yo * 26)), papel(33 * T + 2, (m) => m.botones[2].activo)),
    'cruza adelante': camino((m, j, yo) => (j.x > 18 * T || m.puentes[0].firme ? null : pasar(m, j, 11 * T + 4 + yo * 26)),
      (m, j, yo, b) => (m.botones[2].activo ? null : yo ? detras(m, j, yo, b) : m.puentes[1].firme || j.x > 40 * T ? pasar(m, j, 46 * T + 4) : pasar(m, j, 35 * T + 8))),
  },
  '07-la-ronda': { 'salta abajo de la alta': camino(pisaBichos, porSemilla(false), junta(false)), 'se ofrece de escalón': camino(pisaBichos, porSemilla(true), junta(true)) },
  '20-gomosos-y-erizos': { 'pasa primero': camino(salvo(13, 19, true), salvo(33, 44, false), porLampara(57)), 'se ofrece de escalón': camino(salvo(13, 19, true), salvo(33, 44, false), porLampara(57, true)) },
  '31-contra-reloj': { 'salta abajo de la alta': camino(junta(false)), 'se ofrece de escalón': camino(junta(true)) },
  '34-todo-junto': {
    'sostiene el botón': camino(deColor, papel(38 * T + 4, (m) => m.botones[0].activo), salvo(61, 71, false), ascensor),
    'sube': camino(deColor, papel(49 * T + 2, (m) => m.botones[0].activo), salvo(61, 71, false), ascensor),
  },
  '38-desde-abajo': { 'sostiene el botón': conBajar(camino(trepan, pared(27, false), porLampara(48))), 'pasa primero': conBajar(camino(trepan, pared(27, true), porLampara(48))), 'se ofrece de escalón': conBajar(camino(trepan, pared(27, false), porLampara(48, true))) },
  '39-cada-uno-la-suya': { 'junta las suyas': camino(junta(false)) },
  '08-detras-del-escudo': { 'empuja la caja': camino(empuja(() => 0, 40 * T, (m) => m.botones[0].activo), (m, j) => (j.x > 52 * T && j.x < 54.5 * T && m.tiros.some((t) => t.x > 50 * T && t.x < 62 * T) ? 0 : null), papel(60 * T + 2, (m) => m.botones[1].activo)) },
  '24-rayos': { 'pisa el botón': camino(pared(38, false), porLampara(52)), 'pasa primero': camino(pared(38, true), porLampara(52, true)) },
  '27-aleteo': { 'vuela adelante': camino((m, j, yo) => (yo && m.tick < yo * 150 ? 0 : vuela(m, j, yo, new Set()))) },
  '33-no-tocar': { 'empuja la caja': camino(empuja(() => 0, 29 * T, abre)) },
  '54-el-iman': { 'lleva el imán': camino(conIman) },
  '73-un-tuki-por-el-techo': { 'aprieta lo suyo': comparte(porElTecho) },
  '09-contra-la-corriente': {
    // Las demás no se quedan justo donde cae el que salta el primer pozo.
    'pisa el botón': camino((m, j, yo, b) => (yo && !abre2(m) && j.piso && j.x > 22 * T && j.x < 25 * T ? pasar(m, j, 26 * T) : null), papel(28 * T + 8, abre2)),
    'cruza el puente': camino((m, j, yo, b) => (abre2(m) ? null : yo ? detras(m, j, yo, b) : pasar(m, j, m.puentes[0].firme || j.x > 44 * T ? 46 * T + 4 : 32 * T))),
  },
  '10-el-transbordador': { 'sostiene el botón': camino(orillas(true)), 'sube primero': camino(orillas(false)) },
  '17-puntos-de-control': Object.fromEntries([['pisa el bicho', false], ['se ofrece de escalón', true]].map(([como, ofrece]) => [como, camino((m, j, yo, b) => (!m.bichos.length ? null : yo ? (j.x < 32 * T ? detras(m, j, yo, b) : 0) : j.x > 34 * T ? cazar(m, j) : pasar(m, j, 36 * T)), para(54 * T, abre), porLampara(74, !!ofrece))])),
  '22-ventiladores': { 'sostiene el botón': camino(papel(10 * T + 4, (m) => m.botones[0].activo)), 'sube': camino(papel(22 * T + 2, (m) => m.botones[0].activo)) },
  '23-escudo': { 'lleva el escudo': camino((m, j, yo) => (m.canones[0].apagado ? null : yo ? pasar(m, j, 7 * T - yo * 20) : pasar(m, j, 39 * T + 2))) },
  '32-pelota': { 'lleva la pelota': camino(conPelota(true), porLampara(48)), 'sostiene el puente': camino(conPelota(false), porLampara(48)) },
  '36-una-para-cada-uno': { 'lleva la suya': camino((m, j, yo) => { const q = m.pelotas.find((p) => p.x0 === (9 + 2 * yo) * T + 3) ?? m.pelotas[yo]; return m.dianas[0].activo ? null : q ? patear(m, j, q, 1) : pasar(m, j, 46 * T - yo * 20); }) },
  '40-un-reloj-cada-uno': { 'pisa el botón': camino(reloj, pared(48, false), trepa(70, (m) => m.farol.de >= 0)), 'va a la pared': camino(reloj, pared(48, true), trepa(70, (m) => m.farol.de >= 0)) },
  '02-empujon': { 'empuja la caja': camino((m, j, yo, b) => (abre(m) || j.x > 19 * T ? null : empuja(() => 0, 17 * T - 1)(m, j, yo, b)), trepa(19, abre, true), papel(24 * T + 4, abre), porLampara(32)), 'se ofrece de escalón': camino((m, j, yo, b) => (abre(m) || j.x > 19 * T ? null : empuja(() => 0, 17 * T - 1)(m, j, yo, b)), trepa(19, abre, true), papel(24 * T + 4, abre), porLampara(32, true)) },
  '05-todos-a-una': { 'empuja la caja': camino((m, j, yo, b) => (j.x > 24 * T ? null : empuja(() => 0, 20 * T, abre)(m, j, yo, b)),
    (m, j, yo) => (m.ascensores[0].trabado ? null : j.x < 36 * T ? pasar(m, j, 38 * T) : pasar(m, j, 38 * T + yo * 26))) },
  '12-quietos': { 'para en rojo': camino(para(39 * T, abre)) },
  '13-a-oscuras': { 'pisa el botón': camino(para(34 * T, abre), porLampara(63, false, 3)), 'se ofrece de escalón': camino(para(34 * T, abre), porLampara(63, true, 3)) },
  '14-se-viene-la-niebla': {
    'pisa el primer botón': camino(trepa(18, abre), papel(23 * T + 4, abre), papel(49 * T + 4, (m) => m.botones[2].activo)),
    'cruza el puente': camino(trepa(18, abre), papel(23 * T + 4, abre), (m, j, yo, b) => (m.botones[2].activo ? null : yo ? detras(m, j, yo, b) : pasar(m, j, m.puentes[0].firme || j.x > 55 * T ? 62 * T + 4 : 52 * T))),
  },
  '16-paso-de-luna': { 'pisa el botón': camino(para(38 * T, abre)) },
  '18-cruce-largo': { 'va adelante': camino(enPlataforma, porLampara(52), alClaro), 'se ofrece de escalón': camino(enPlataforma, porLampara(52, true), alClaro) },
  '19-camara-en-movimiento': { 'sostiene los botones': camino(pared(19, false), pared(47, false, 2)), 'va adelante': camino((m, j) => (j.piso && m.camara() + 384 - j.x < 2.5 * T && m.camara() + 384 < m.ancho ? 0 : null), pared(19, true), pared(47, true, 2)) },
  '21-cajas-de-colores': { 'empuja la suya': camino(suya, porLampara(54)), 'se ofrece de escalón': camino(suya, porLampara(54, true)) },
  '26-chicos-y-grandes': { 'pasa por todas las zonas': camino(grande) },
  '30-por-turnos': {
    'pisa el botón': camino(papel(9 * T + 4, abre2), trepa(23, (m) => m.compuertas[1].abierta), papel(26 * T + 4, (m) => m.compuertas[1].abierta)),
    'pasa la puerta': camino((m, j, yo, b) => (abre2(m) ? null : yo ? detras(m, j, yo, b) : pasar(m, j, abre(m) || j.x > 12 * T ? 15 * T + 4 : 11 * T + 4)), trepa(23, (m) => m.compuertas[1].abierta), papel(26 * T + 4, (m) => m.compuertas[1].abierta)),
  },
  '41-liviano-y-pesado': {
    'pisa el botón': camino(papel(10 * T + 4, (m) => m.botones[0].activo), empuja(() => 0, 50 * T)),
    'va al muro': camino(papel(20 * T, (m) => m.botones[1].activo || m.botones[0].activo), papel(28 * T + 4, (m) => m.botones[0].activo), empuja(() => 0, 50 * T)),
  },
  '52-por-el-techo': {
    'pisa el botón': camino(papel(11 * T + 8, (m) => m.botones[2].activo), empuja(() => 0, 61 * T, (m) => m.botones[0].activo)),
    'va a la zona': camino((m, j, yo, b) => (m.botones[2].activo ? null : yo ? detras(m, j, yo, b) : !m.botones[1].activo && j.x < 16 * T ? pasar(m, j, 15 * T) : j.s < 0 || j.x < 31 * T ? DER : hacia(j, 33 * T + 8)),
      empuja(() => 0, 61 * T, (m) => m.botones[0].activo)),
  },
  '01-un-hombro-amigo': {
    'se ofrece de escalón': (m, j, yo, b) => cruzar(m, j, yo, b, true),
    'salta la pared': (m, j, yo, b) => cruzar(m, j, yo, b, false),
  },
  '28-mano-larga': {
    'lanza a los demás': (m, j, yo, b) => lanza(m, j, yo, b, () => {
      const una = m.tick % 40 ? 0 : ACCION;
      if (yo && m.jugadores[0].x < 23 * T) return j.x > 12 * T ? 0 : detras(m, j, yo, b);
      if (yo) return j.x < 17 * T - 8 ? pasar(m, j, 17 * T) : 0;
      const lleva = m.jugadores.some((q) => q.en === j.id), cae = vivos(m).some((q) => q !== j && !q.en && q.x > 18 * T && q.x < 26 * T);
      if (lleva) return j.x < 16.5 * T ? pasar(m, j, 17 * T) : j.dir < 0 ? DER : cae ? 0 : una;
      // Sola de este lado, espera en el borde a que la traigan.
      if (vivos(m).every((q) => q === j || q.x > 18 * T)) return j.x < 17 * T - 8 ? DER : 0;
      const [q] = vivos(m).filter((p) => p !== j && p.x < 18 * T).sort((a, c) => Math.abs(a.x - j.x) - Math.abs(c.x - j.x));
      if (j.x < 13 * T) return DER;
      if (!q) return 0;
      return (q.x - j.x) * j.dir > 0 ? una : q.x < j.x ? IZQ : DER;
    }),
    'pide que la lancen': (m, j, yo, b) => lanza(m, j, yo, b, () => {
      const aca = vivos(m).filter((q) => q.x < 23 * T);
      // Si no quedan bots de este lado, se lanzan entre ellas.
      if (aca.length > 1 && !aca.some((q) => b.has(q.id)) && aca.every((q) => q.id >= j.id)) return PERSONAS['28-mano-larga']['lanza a los demás'](m, j, 0, b);
      if (m.jugadores.some((q) => q.en === j.id)) return j.x < 16.5 * T ? pasar(m, j, 17 * T) : j.dir < 0 ? DER : m.tick % 40 ? 0 : ACCION;
      const van = aca.filter((q) => !b.has(q.id) && q.id < j.id).length;
      if (j.x < 17 * T - 8 - van * 20) return pasar(m, j, 17 * T - 8 - van * 20) || DER;
      // Una vez muestra para qué sirve la tecla.
      return !m.accionaron.length && m.tick % 600 < 300 && !vivos(m).some((q) => q.x > 24 * T) && m.jugadores.every((q) => !q.en) && m.tick < 1200 ? (j.dir > 0 ? IZQ : pulso(m, ACCION)) : j.dir < 0 ? DER : 0;
    }),
  },
  '48-todos-al-carro': { 'maneja con ganas': maneja, 'maneja a los tirones': (m, j, yo, b) => (m.tick % 200 < 60 && m.vehiculo!.x > 12 * T && m.vehiculo!.x < 28 * T ? 0 : maneja(m, j, yo, b)) },
  '53-unos-arriba-otros-abajo': { 'va por el techo': reparto(true), 'va por el piso': reparto(false) },
  '15-un-solo-tuki': { 'aprieta lo suyo': (m) => {
    const j = m.jugadores[0];
    if (m.abierto && Math.abs(j.x - m.portal.x - 2) < 8) return alPortal(m, j);
    const s = m.semillas.some((q) => q.x < j.x - 4) || (m.farol.de < 0 ? j.x > m.farol.x + 14 : m.abierto && j.x > m.portal.x);
    return ir(m, j, s ? -1 : 1) | (m.bichos.some((b) => b.x > j.x && b.x - j.x < 34) ? pulso(m, SALTAR) : 0);
  } },
  '70-el-rodador': {
    'sostiene la caja': (m, j) => (m.jefe!.vencido ? salir(m, j) : rodador(m, j, sola(m, j))),
    'va a pisar': (m, j, yo) => {
      if (m.jefe!.vencido) return salir(m, j);
      // Cree que le toca pisar siempre: como si fuera la última de la fila.
      return rodador(m, j, yo ? sola(m, j) : otros(m, j));
    },
  },
};

export interface Resultado { muertes: string[]; gano: boolean; pasos: number; intentos: number; mundo: Mundo }
/** Juega hasta ganar o hasta `limite` pasos; si pierden, vuelven a empezar como en el juego. `demora`: pasos que tarda en reaccionar. */
export function jugar(nivel: ConstructorParameters<typeof Mundo>[0], id: string, persona: Persona, n: number, bots: number, semilla: number, limite = 60 * 240, demora = 2, ver?: (m: Mundo, entradas: Map<number, number>, paso: number) => void): Resultado {
  let azar = semilla * 7919 + 1;
  const sorteo = () => { azar = (azar * 1103515245 + 12345) % 2147483648; return azar / 2147483648; };
  const ids = Array.from({ length: n + bots }, (_, i) => i + 1), suyos = new Set(ids.slice(n));
  const muertes: string[] = [];
  let pasos = 0, intentos = 0, m!: Mundo;
  while (pasos < limite) {
    intentos++;
    m = new Mundo(nivel, ids, semilla);
    const cerebro = new Cerebro(id, suyos), cola = new Map<number, number[]>(), pausa = new Map<number, number>();
    for (; m.fase === 'jugando' && pasos < limite; pasos++) {
      const entradas = new Map<number, number>();
      for (const i of ids.slice(0, n)) {
        const j = m.mandos.length ? m.jugadores[0] : m.jugadores.find((q) => q.id === i)!, c = cola.get(i) ?? Array(demora).fill(0);
        if (!pausa.get(i) && sorteo() < 1 / 900) pausa.set(i, 60 + Math.floor(sorteo() * 90));
        const p = pausa.get(i) ?? 0;
        if (p) pausa.set(i, p - 1);
        c.push(p || (j.dentro && !m.mandos.length) ? 0 : persona(m, j, i - 1, suyos));
        cola.set(i, c);
        entradas.set(i, c.shift()! | (j.salto && j.vy * j.s < 0 ? SALTAR : 0));
      }
      for (const [i, b] of cerebro.pensar(m, entradas)) entradas.set(i, b);
      ver?.(m, entradas, pasos);
      m.paso(entradas);
    }
    ver?.(m, new Map(), -1);
    if (m.fase === 'victoria') break;
    for (const j of m.jugadores) if (j.muerto) muertes.push(`${suyos.has(j.id) ? 'bot' : 'persona'} en ${Math.round(j.x / T)}`);
  }
  return { muertes, gano: m.fase === 'victoria', pasos, intentos, mundo: m };
}
