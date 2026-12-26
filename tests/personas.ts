// Personas simuladas para jugar con los bots de la sala: cada nivel, con las formas en que lo encararía alguien.
// La primera lleva la partida; las demás la acompañan. Reaccionan tarde y cada tanto se quedan quietas.
import { trepa as subeAlBoton } from '../game/src/bots/campana';
import { porMedioPuente } from '../game/src/bots/caminos';
import { ACCION, CINTAS, DER, IZQ, Jugador, Mundo, SALTAR, T, BAJAR } from '../game/src/sim/mundo';
import { contacto } from '../game/src/sim/sistemas/bloques';
import { Cerebro } from '../game/src/bots/cerebro';
import { afuera, agachate, alPortal, cazar, conducir, hacia, ir, montar, pasar, pulso } from '../game/src/bots/andar';
import { apuro, queda, resorte } from '../game/src/bots/comun';
import { cuida } from '../game/src/bots/rastro';
import { Hace, porElTecho } from '../game/src/bots/compartido';
import { Equipo, quedaAbajo } from '../game/src/bots/equipo';
import { esAlta, junto, pisoDe } from '../game/src/bots/saltos';
import { rodador } from '../game/src/bots/rodador';
import { salida } from '../game/src/bots/salida';
import { cruza1, sostiene1, subeDeUnLado } from '../game/src/bots/salas';
import { armada, escalera, muroEn, trepar } from '../game/src/bots/torre';
import { dePoderes } from './personas-poderes';

/** `yo`: su lugar entre las personas. */
export type Persona = (m: Mundo, j: Jugador, yo: number, bots: ReadonlySet<number>) => number;

const vivos = (m: Mundo) => m.jugadores.filter((q) => !q.dentro && !q.muerto);
const subido = (m: Mundo, j: Jugador) => vivos(m).find((q) => q !== j && j.y + j.h === q.y && j.x < q.x + q.w && q.x < j.x + j.w);
/** Al portal: agarra la lámpara si está suelta, lo abre si la tiene y entra. */
const salir = (m: Mundo, j: Jugador): number => {
  const x = m.portal.x + 2;
  if (m.farol.de < 0) return Math.abs(m.farol.x - j.x) < 8 && afuera(m, j, m.farol.x) === m.farol.x ? pulso(m, SALTAR) : pasar(m, j, m.farol.x);
  // En un portal contra la pared, le deja lugar a quien trae la lámpara.
  if (!m.abierto && x < 3 * T && m.farol.de !== j.id) return pasar(m, j, x + 24 + m.jugadores.indexOf(j) * 14);
  // De a uno por vez nadie la puede pasar por encima: sigue hasta el portal, que al tocarse se la pasan.
  const trae = m.jugadores.find((q) => q.id === m.farol.de);
  if (!m.abierto && x > m.ancho - 2 * T && m.farol.de !== j.id && !(trae && m.reglas.turnos && trae.piso && trae.x < j.x)) return pasar(m, j, x - 24 - m.jugadores.indexOf(j) * 14);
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
/** Quien empuja en el hielo no se distrae: si afloja, se resbalan todos. */
const sinPausa = new WeakMap<Jugador, number>();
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
  // Si para atrás tampoco hay lugar, prueba para adelante, si no hay un rayo.
  if (f.baja) return (Math.floor((m.tick - f.t) / 90) % 2 && !m.rayos.some((q) => q.x > j.x && q.x - j.x < 4 * T) ? DER : IZQ) | (j.piso ? pulso(m, SALTAR) : 0);
  const d = pide & DER ? 1 : -1;
  if (agachate(m, j)) pide &= ~SALTAR;
  if (j.piso && m.tiros.some((t) => (t.x - j.x) * -t.dir > 0 && !m.bloques.some((b) => (b.x - j.x) * (b.x - t.x) < 0 && b.y < t.y && b.y + b.h > t.y) && Math.abs(t.x - j.x) < 38 && t.y < j.y + j.h && t.y > j.y - 4)) pide |= pulso(m, SALTAR);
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
  const empujan = m.bloques.some((b) => b.pide > 1 && contacto(m, b, d, 3).includes(j));
  const pega = !empujan && j.piso && j.s > 0 && pide & (DER | IZQ) && vivos(m).some((q) => q !== j && (!bots.has(q.id) || m.reglas.gravedad! < 1) && (q.x - j.x) * d > 0 && Math.abs(q.x - j.x) < 20 && Math.abs(q.y - j.y) < 10);
  if (pega && [1, 2, 3, 4, 5, 6].some((k) => k * m.reglas.gravedad! < 3.5 || !m.reglas.gravedad && k < 4 ? !(m.reglas.turnos && j.x + 6 + d * k * T >= m.ancho) && '.~'.includes(celda(j.x + 6 + d * k * T)) : false)) return 0;
  // Ni antes de un rayo o de una calavera: caería justo ahí.
  if (pega && [...m.rayos, ...m.prohibidos].some((r) => (r.x - j.x) * d > 0 && Math.abs(r.x - j.x) < 5 * T)) return 0;
  const borde = !empujan && j.piso && j.s > 0 && pide & (DER | IZQ) && '.~'.includes(celda(d > 0 ? j.x + j.w + 6 : j.x - 6)) && bajo === '#' && !hayAbajo(m, j, d > 0 ? j.x + j.w + 6 : j.x - 6);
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
const obra = (col: number, listo: (m: Mundo) => boolean, { ofrece = false, meta, aparta = 5, junta = false, suelo = 10 * T, cerca = false }: { ofrece?: boolean; meta?: number; aparta?: number; junta?: boolean; suelo?: number; cerca?: boolean } = {}): Tramo => (m, j, yo, bots) => {
  if (listo(m)) return null;
  const van = obras.get(m) ?? new Map<number, Obra>();
  obras.set(m, van);
  if (!van.has(col)) van.set(col, { alto: muroEn(m, col, suelo)!.alto, salto: false, sube: false, firme: 0, tick: -1 });
  const o = van.get(col)!, x = col * T - j.w - 1, puestos = escalera(o.alto), izq = x - Math.max(...puestos.map(([c]) => c)) * 13;
  if (o.tick !== m.tick) { o.tick = m.tick; o.firme = armada(m, x, suelo, o.alto) || armada(m, x - 3, suelo, o.alto) ? o.firme + 1 : 0; }
  if (j.y + j.h <= suelo - o.alto && j.x + j.w > col * T) return meta === undefined ? null : Math.abs(j.x - meta) < 8 && junta ? pulso(m, SALTAR) : pasar(m, j, meta);
  if (j.x > col * T + 2) return meta === undefined || muroEn(m, col, suelo)?.hueca ? pasar(m, j, izq - aparta * T) : pasar(m, j, meta);
  // Los bots ocupan los primeros puestos; los que falten, las personas que no suben. Quien se ofrece es siempre el primero.
  const hay = ([a, b]: [number, number]) => vivos(m).some((q) => q !== j && q.piso && Math.abs(q.x - x + a * 13) < 5 && q.y + q.h === suelo - b * 14);
  // Los que sostienen el vidrio de la lámpara no están en la escalera.
  const vidrio = m.botones.find((q) => q.canal === m.reglas.campana)?.pide ?? 0;
  const suyos = Math.max(0, vivos(m).filter((q) => bots.has(q.id)).length - vidrio) - (ofrece ? 1 : 0);
  let k = ofrece && !yo ? 0 : suyos + (ofrece ? 0 : -1) + yo;
  if (k < puestos.length && (yo || ofrece)) {
    // Otro ocupó el suyo: toma el que quede y, si están todos, sube ella.
    if (hay(puestos[k])) k = puestos.findIndex((q) => !hay(q));
    enObra.set(j, m.tick);
    if (k < 0) return trepar(m, j, x, suelo, o.alto, pasar, true);
    const [c, piso] = puestos[k], en = x - c * 13, meta = suelo - piso * j.h, listos = puestos.slice(0, k).every(hay);
    if (!piso) return subido(m, j) && Math.abs(j.x - en) < 20 ? porEncima(m, j, IZQ) : Math.abs(j.x - en) < 4 ? 0 : pasar(m, j, en);
    if (listos && j.y + j.h <= meta) return hacia(j, en);
    return listos ? trepar(m, j, x, suelo, o.alto, pasar, true) : subido(m, j) ? porEncima(m, j, IZQ) : pasar(m, j, izq - 2 * T - yo * 18);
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
  if (o.sube) return trepar(m, j, x, suelo, o.alto, pasar, true);
  if (o.firme === 0 && m.tick % 800 === 799) o.salto = false;
  // Arriba de otro no se va por encima de toda la fila: espera ahí a que se corra.
  return Math.abs(j.x - izq + aparta * T) < 10 || (cerca && subido(m, j) && j.x < izq) ? 0 : pasar(m, j, izq - aparta * T);
};
/** La campana: la primera va por la lámpara cuando se levanta, o se queda en el botón; las demás, siempre en el botón. `suelta`: en qué casilla tiene que estar quien la trae para soltarlo. */
/** En "65" no hay lugar para esperar a la entrada: sigue hasta el fondo. */
const alFondo: Tramo = (m, j, yo) => (yo || m.farol.de >= 0 || m.botones[m.botones.length - 1].activo ? null : pasar(m, j, 39 * T + 4));
/** De qué lado llegó al botón. */
const vino = new WeakMap<Jugador, number>();
export const conCampana = (va: boolean, suelta?: number): Tramo => (m, j, yo) => {
  const b = m.botones.find((q) => q.canal === m.reglas.campana), trae = m.jugadores.find((q) => q.id === m.farol.de);
  if (!b || m.abierto || (trae && (suelta === undefined || trae === j || trae.x < suelta * T))) return null;
  // La agarró de casualidad: va al portal.
  if (trae === j) return null;
  // Ya está levantada: la va a buscar, esté del lado que esté.
  if (!yo && va && b.activo && j.y + j.h - m.farol.y < 40 && (j.x - m.farol.x) * (b.x - m.farol.x) < 0) return Math.abs(j.x - m.farol.x) < 8 && afuera(m, j, m.farol.x - 1) === m.farol.x - 1 ? hacia(j, m.farol.x - 1) | pulso(m, SALTAR) : pasar(m, j, m.farol.x - 1);
  if (!yo && va) return b.activo ? null : pasar(m, j, m.farol.x < b.x ? b.x - 24 : b.x + b.w + 6);
  // La primera va hasta el fondo, para no taparles la entrada a las demás.
  // Ya está apretado y ella adentro: se queda.
  // Quedó arriba de otro y sobra gente: le deja lugar para que salte.
  if (b.hay > b.pide && encima(m, j)) return pasar(m, j, j.x < b.x + b.w / 2 ? b.x - 24 : b.x + b.w + 6);
  if (b.activo && j.piso && j.x + j.w > b.x && j.x < b.x + b.w) return 0;
  const k = yo - +va;
  if (!vino.has(j)) vino.set(j, j.x < b.x + b.w / 2 ? 1 : -1);
  const x = vino.get(j)! < 0 ? b.x + 4 + k * 14 : b.x + b.w - 16 - k * 14;
  return subeAlBoton(m, j, b, x) ?? pasar(m, j, x);
};
/** Todas menos la primera sostienen el vidrio; a la lámpara van ella y un bot. */
export const sostienen: Tramo = (m, j, yo) => {
  const b = m.botones.find((q) => q.canal === m.reglas.campana);
  return yo && b?.pide && m.farol.de < 0 ? subeAlBoton(m, j, b, b.x + 4 + (yo - 1) * 14) ?? pasar(m, j, b.x + 4 + (yo - 1) * 14) : null;
};
/** En "40", recién cuando pasó la pared. */
const alVidrio40: Tramo = (m, j, yo, bots) => (j.x > 53 * T ? sostienen(m, j, yo, bots) : null);
/** Sigue de largo y espera a que lleguen todos. */
const hastaTodos = (col: number): Tramo => (m, j, yo) => (m.jugadores.every((q) => q.x > col * T) ? null : pasar(m, j, (col + 5) * T + yo * 14));
/** Lo mismo cuando arriba está la lámpara. */
const porLampara = (col: number, ofrece = false, aparta = 5, suelo = 10 * T): Tramo => obra(col, (m) => m.farol.de >= 0, { ofrece, aparta, suelo });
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
  // Quedó arrinconada contra la pared de atrás y esta persona le tapa la salida: se corre.
  if (yo && m.pelotas[0].x < 2 * T && m.pelotas[0].x < j.x) return pasar(m, j, 6 * T + yo * 14);
  if (yo) return j.piso && encima(m, j) ? IZQ : pasar(m, j, Math.max(1 + (3 - yo) * 13, Math.min(6 * T - yo * 20, m.pelotas[0].x - 40 - yo * 13)));
  // Alguien quieto justo adelante: por arriba.
  if (lleva && j.piso && vivos(m).some((o) => o !== j && o.x > j.x && o.x - j.x < 17 && Math.abs(o.y - j.y) < 12)) return pasar(m, j, j.x + 40);
  return lleva ? (m.pelotas[0].x > 17 * T && m.pelotas[0].x < 21 * T && !m.puentes[0].firme && j.piso ? 0 : j.piso && m.pelotas[0].x - j.x > 26 ? pasar(m, j, m.pelotas[0].x - 20) : conducir(m, j, m.pelotas[0], 1)) : pasar(m, j, m.botones[0].x + 8);
};
/** Una pared con un botón de cada lado. La primera la sostiene de acá o pasa y la sostiene de allá; las demás, siempre de acá. */
const pared = (casilla: number, encara: boolean, de = 0): Tramo => (m, j, yo) => {
  const a = m.botones[de], b = m.botones[de + 1], x = casilla * T, primera = encara && !yo;
  if (j.x >= x) return primera && vivos(m).some((q) => q.x < (m.rayos.length ? x + 20 : x)) ? pasar(m, j, b.x + 4) : null;
  if (b.activo) return pasar(m, j, x + 3 * T);
  return primera ? ((m.compuertas[de / 2]?.abierta ?? a.activo) ? pasar(m, j, x + 2 * T) : pasar(m, j, x - 30)) : pasar(m, j, a.x + 4 + yo * 16);
};
const tieneReloj = new WeakMap<Jugador, boolean[]>(), quedaba = new WeakMap<Jugador, number>();
/** Agarra un reloj de cada lado de la pared, y uno solo. */
const reloj: Tramo = (m, j, yo) => {
  const muro = m.compuertas[0]?.x ?? Infinity, lado = +(j.x > muro), ya = tieneReloj.get(j) ?? [false, false];
  tieneReloj.set(j, ya);
  if (j.queda > (quedaba.get(j) ?? Infinity)) ya[lado] = true;
  quedaba.set(j, j.queda);
  const r = m.relojes.filter((q) => +(q.x > muro) === lado).sort((p, q) => p.x - q.x)[yo];
  if (ya[lado] || !r) return null;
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
const porSemilla = (ofrece: boolean): Tramo => obra(29, (m) => !m.semillas.some((s) => s.x > 29 * T && s.x < 32 * T), { ofrece, meta: 30 * T + 2, junta: true });
/** El sótano: se queda en el botón mientras otro baja, o baja ella y espera la escalera. */
const alSotano = (baja: boolean): Tramo => (m, j, yo) => {
  // Todas sostienen la escalera, menos la que baja.
  const [b] = m.botones, hondo = (q: Jugador) => q.y + q.h > 7 * T + 4;
  if (m.farol.de >= 0 && !vivos(m).some(hondo)) return null;
  if ((yo || !baja) && b.activo && j.piso && j.x + j.w > b.x) return 0;
  if (yo || !baja) return pasar(m, j, b.x + b.w - 14 - (yo - +baja) * 14);
  if (hondo(j)) return m.farol.de < 0 ? pasar(m, j, m.farol.x - 1) : m.puentes.every((p) => p.firme) ? DER | (j.piso ? pulso(m, SALTAR) : SALTAR) : hacia(j, 13 * T);
  return Math.abs(j.x - m.farol.x + 1) < 3 && j.piso && !encima(m, j) ? pulso(m, BAJAR) : pasar(m, j, m.farol.x - 1);
};
/** La lámpara de abajo del ascensor: con todos arriba, la primera se tira a buscarla, sale antes de que baje y vuelve a subirse. */
const debajo: Tramo = (m, j, yo) => {
  const a = m.ascensores[0], pies = j.y + j.h, suelo = a.base, arriba = pies <= a.y + 2 && j.x + j.w > a.x, tiene = m.farol.de >= 0;
  if (yo) return arriba && a.y < a.base && (!tiene || vivos(m).some((q) => q.y + q.h > a.y + 2)) ? 0 : null;
  if (tiene) return arriba || a.y === a.base ? null : pies > suelo ? IZQ | (j.piso ? pulso(m, SALTAR) : SALTAR) : pasar(m, j, a.x - 3 * T);
  if (a.y < a.tope + T) return arriba ? pasar(m, j, a.x - 3 * T) : pies < suelo - T ? hacia(j, a.x - T) : pasar(m, j, m.farol.x);
  return arriba || a.y === a.base ? null : pies > suelo || a.y < a.tope + 4 * T ? (pies < suelo - T ? hacia(j, a.x - T) : pasar(m, j, m.farol.x)) : 0;
};
/** Dos caminos que se sostienen uno al otro: de a dos, una por cada lado. La que sostiene va un poquito adelante; la otra espera a ver el piso. */
/** Dos personas que se chocan de frente donde no se puede saltar: la segunda retrocede. */
const cede = (t: Tramo): Tramo => (m, j, yo, bots) => {
  const pide = t(m, j, yo, bots);
  return yo && pide === IZQ && vivos(m).some((q) => q.id < j.id && !bots.has(q.id) && Math.abs(q.y - j.y) < 4 && j.x - q.x < 14 && j.x > q.x) ? DER : pide;
};
const enPareja = (arriba: boolean): Tramo => (m, j, yo) => {
  const pies = (q: Jugador) => q.y + q.h, alta = (q: Jugador) => pies(q) <= 7 * T + 2, subo = arriba !== (yo % 2 === 1), fin = 46 * T;
  if (vivos(m).every((q) => q.x >= fin) || (j.x >= fin && (!subo || vivos(m).every((q) => q.x >= fin || alta(q))))) return null;
  if (subo && !alta(j) && j.x < 16 * T) {
    if (vivos(m).some((q) => q !== j && q.id < j.id && q.x > 6 * T && q.x < 12 * T && !alta(q))) return pasar(m, j, 4 * T);
    const x = pies(j) === 10 * T ? 122 : pies(j) === 9 * T ? 144 : 176;
    return !j.piso ? DER : Math.abs(j.x - x) < 4 ? pulso(m, DER | SALTAR) : pasar(m, j, x);
  }
  // Se cayó: sigue por abajo.
  const alto = alta(j), primera = vivos(m).some((q) => alta(q) && q.x < 31 * T && q.x > 12 * T), sostengo = primera !== alto, otras = vivos(m).filter((q) => alta(q) !== alto && (primera ? q.x < 31 * T && q.x > 13 * T : q.x < fin && q.x > 28 * T));
  const libre = otras.filter((q) => !vivos(m).some((p) => p !== j && alta(p) === alto && p.id < j.id && Math.abs(p.x - q.x) < 10));
  const [par] = libre.sort((p, q) => q.x - p.x);
  if (!par && j.x < 15 * T - 6) return pasar(m, j, 15 * T - yo * 7);
  if (!sostengo && j.x > (primera ? 31 : 46) * T) return pasar(m, j, (primera ? 33 : 48) * T);
  if (alto && !primera && vivos(m).every((q) => alta(q) || q.x >= fin) && m.jugadores.every((q) => !q.muerto)) return null;
  if (!par && sostengo) return otras.length ? hacia(j, Math.max(...otras.map((q) => q.x)) - 13) : 0;
  const tramo = m.puentes.filter((p) => (p.y < 9 * T) === primera).sort((p, q) => p.x - q.x);
  if (par && sostengo) {
    // Ve que el de arriba la espera en el borde: sale para el botón que sigue.
    const p = tramo.find((q) => par.x >= q.x + 17 && par.x < q.x + q.w && j.x >= q.x + 20 && j.x < q.x + q.w), e = j.x + j.w + 1;
    return p && !vivos(m).some((q) => q !== j && Math.abs(q.y - j.y) < 12 && q.x > j.x && q.x < e + 1) ? DER : sostiene1(j, par, tramo, true);
  }
  // Una persona no adivina: salta cuando ve que quien la sostiene ya está al final del botón.
  const quien = vivos(m).filter((q) => alta(q) !== alto && Math.abs(q.x - j.x) < 40).sort((p, q) => q.x - p.x)[0];
  return quien ? cruza1(m, j, quien, tramo, true) : j.x < tramo[0].x - j.w || !j.piso ? DER : 0;
};
/** "Ida y vuelta": todas al botón de arriba, la vuelta entera, y ahí vuelven unas por el ascensor y otras por abajo. */
const daLaVuelta = (arriba: boolean): Tramo => (m, j, yo) => {
  const [a, b, c] = ['a', 'b', 'c'].map((k) => m.botones.find((q) => q.canal === k)!), [pozo, aire] = ['b', 'c'].map((k) => m.puentes.find((q) => q.canal === k)!), l = m.ascensores[0];
  const pies = j.y + j.h, alto = (q: Jugador) => q.y + q.h <= 10 * T, repisa = (q: Jugador) => !alto(q) && q.y + q.h <= 13 * T + 2, enPiso = (q: Jugador) => q.y + q.h > 13 * T + 2;
  if (!a.activo) return pies <= 10 * T ? pasar(m, j, 8 * T + 4 + yo * 15) : j.x > 5 * T - 12 ? pasar(m, j, 2 * T) : hacia(j, 1.5 * T + yo * 10) | pulso(m, SALTAR);
  if (m.semillas.length || vivos(m).some(alto)) return m.semillas.length && !yo ? pasar(m, j, 51 * T + 4) : pasar(m, j, 50 * T - yo * 18);
  const subo = arriba !== (yo % 2 === 1), subidas = vivos(m).filter((q) => repisa(q) || q.x + q.w > l.x && q.x < l.x + l.w && q.y + q.h <= l.y);
  if (vivos(m).every((q) => q.x < pozo.x && enPiso(q))) return null;
  if (repisa(j) && !l.trabado) return 0;
  if (repisa(j)) {
    const faltan = vivos(m).filter((q) => enPiso(q) && q.x > pozo.x - 8);
    if (j.x < aire.x || !faltan.length && aire.firme) return IZQ;
    return !faltan.length || vivos(m).some((q) => q !== j && repisa(q) && q.x + q.w > b.x && q.x < b.x + b.w) ? pasar(m, j, 35 * T) : pasar(m, j, faltan.every((q) => q.x < 32 * T) ? b.x + 10 : 35 * T);
  }
  if (j.x < pozo.x) return subidas.length ? (vivos(m).some((q) => q !== j && q.x + q.w > c.x && q.x < c.x + c.w && enPiso(q)) ? pasar(m, j, 17 * T - yo * 14) : pasar(m, j, c.x + 10)) : pasar(m, j, 15 * T);
  if (subidas.includes(j)) return hacia(j, l.x + 6 + yo * 13);
  if (subo && !l.trabado) return !j.piso ? hacia(j, l.x + l.w - 10) : pies < 18 * T && j.x < l.x + l.w + 12 ? IZQ | pulso(m, SALTAR) : pasar(m, j, l.x + l.w + 6) | (j.x < l.x + l.w + 3 * T && pies === 18 * T ? pulso(m, SALTAR) : 0);
  return pozo.firme || j.x < pozo.x + pozo.w - 4 ? pasar(m, j, c.x + 10) : pasar(m, j, pozo.x + pozo.w + 6 + yo * 15);
};
/** Empuja la caja para atrás hasta que se cae. `borde`: de dónde; las demás esperan en `lejos`. */
const paraAtras = (borde: number, lejos: number): Tramo => (m, j, yo) => {
  const b = m.bloques[0];
  if (b.x + b.w <= borde * T) return null;
  // Si la pide entre varios, empujan todas.
  if (yo && b.pide < 2) return pasar(m, j, lejos * T + yo * 16);
  // Quedó parada sobre otra: se baja para atrás.
  if (encima(m, j) && j.x > b.x) baja.add(j); else if (j.piso) baja.delete(j);
  if (baja.has(j)) return DER;
  return j.x >= b.x + b.w ? IZQ : pasar(m, j, b.x + b.w + 3);
};
/** Baja sola a buscar la lámpara; las demás la esperan arriba. `x`: desde dónde ya salió, en casillas. */
const pozoDeLampara = (x: number): Tramo => (m, j, yo) => (yo ? (m.farol.de < 0 ? pasar(m, j, (x + 3) * T + yo * 16) : null) : m.farol.de < 0 ? pasar(m, j, m.farol.x) : j.x < x * T ? pasar(m, j, (x + 1) * T) : null);
/** Se ofrece de escalón hasta que uno sube, y se corre para que le tire la caja. */
const pideLaCaja = (borde: number): Tramo => (m, j, yo) => {
  const b = m.bloques[0];
  if (b.x + b.w <= borde * T) return null;
  // Si el que quedó de escalón es otro, sube ella.
  if (!yo && j.y + j.h <= b.y + b.h && j.x + j.w > borde * T) return null;
  if (encima(m, j) && j.x > borde * T - 24) trepo.add(j); else if (j.piso) trepo.delete(j);
  if (!yo && trepo.has(j)) return DER | pulso(m, SALTAR);
  return vivos(m).some((q) => q.y + q.h <= b.y + b.h && q.x > borde * T) || yo ? pasar(m, j, 5 * T - yo * 16) : pasar(m, j, borde * T - 13);
};
/** Un botón que pide a todos y una caja que hace por uno: la deja encima y va a la salida, o se queda parada y sale un bot. */
const pesaPorUno = (sale: boolean): Tramo => (m, j, yo) => {
  const [a, s] = m.botones, b = m.bloques[0];
  if (s.activo) return null;
  if (b.x + b.w > a.x + a.w) return j.x >= b.x + b.w ? IZQ : pasar(m, j, b.x + b.w + 3 + yo * 14);
  // Si a la izquierda de la caja no entra, se sube.
  if (yo || !sale) return pasar(m, j, b.x - 14 - yo * 14 < a.x ? b.x + 2 + ((yo + 1) % 2) * 15 : b.x - 14 - yo * 14);
  return a.activo && j.x > 12 * T || m.compuertas[0].abierta ? pasar(m, j, s.x + 4) : pasar(m, j, 14 * T);
};
const conducen = new WeakSet<Mundo>();
/** Entre todos abren la puerta con la caja, manejan y se bajan. `antes`: primero suben al carro y después se dan cuenta de la caja. */
const enCarro = (antes: boolean): Tramo => (m, j, yo) => {
  const v = m.vehiculo!, b = m.bloques[0], suben = vivos(m).every((q) => q.auto > 0), pide = !m.compuertas[0].abierta;
  if (v.muerto || j.muerto) return 0;
  if (suben) conducen.add(m);
  if (j.auto > 0) enObra.set(j, m.tick);
  const baja = pulso(m, BAJAR);
  if (pide && (!antes || conducen.has(m))) return j.auto > 0 ? (v.vx ? 0 : baja) : j.x >= b.x + b.w ? IZQ : pasar(m, j, b.x + b.w + 3 + yo * 14);
  if (v.x > 34 * T && !v.vx || v.x > 33 * T && j.auto <= 0) return j.auto > 0 ? baja : null;
  if (j.auto < 0) return IZQ;
  if (j.auto <= 0) return v.x + 18 > j.x ? pasar(m, j, v.x + 18) : hacia(j, v.x + 18);
  const frena = v.x + (v.vx * v.vx) / 0.106 >= 37 * T, salta = v.x > 24.1 * T && v.x < 25 * T;
  return m.reparto.get(j.id)! & ((frena ? (v.vx > 0 ? IZQ : 0) : suben ? DER : 0) | (salta ? SALTAR : 0));
};
/** Hasta un botón que está arriba de un piso fino. */
const trepaA = (m: Mundo, j: Jugador, x: number, piso: number): number => (j.piso && j.y + j.h <= piso && !encima(m, j) ? hacia(j, x) : Math.abs(j.x - x) > 6 ? pasar(m, j, x) : hacia(j, x) | (j.piso ? pulso(m, SALTAR) : SALTAR));
/** Un puente de dos mitades con un botón de cada lado: `sostiene` el de acá hasta que le aprietan el otro, o cruza primero y aprieta el de allá. */
const conMitades = (sostiene: boolean): Tramo => (m, j, yo) => {
  const [a, b] = m.botones, fin = Math.max(...m.puentes.map((p) => p.x + p.w)), paso = (q: Jugador) => q.x >= fin - 2;
  if (j.muerto) return 0;
  if (vivos(m).every(paso) && m.jugadores.every((q) => !q.muerto)) return null;
  if (paso(j)) return yo || sostiene ? pasar(m, j, b.x + b.w + 8 + yo * 16) : pasar(m, j, b.x + 8);
  enObra.set(j, m.tick);
  if (sostiene && !yo) return b.activo ? porMedioPuente(m, j) : trepaA(m, j, a.x + 16, a.y + a.h);
  return m.puentes.some((p) => p.firme) ? porMedioPuente(m, j) : pasar(m, j, yo ? a.x - 20 - yo * 14 : m.puentes[0].x - 24);
};
/** Dos puertas y un botón de cada lado: `sostiene` hasta que entran los demás, o entra primero. */
const dosPuertas = (sostiene: boolean): Tramo => (m, j, yo, bots) => {
  const [a, b] = m.botones, [d, p] = m.compuertas, pasada = (q: Jugador) => q.x >= d.x + d.w - 2;
  if (vivos(m).every((q) => q.x + q.w > p.x + 2)) return null;
  const lugar = vivos(m).filter((q) => !bots.has(q.id) && q.x + q.w > p.x + 2).indexOf(j);
  if (lugar >= 0) return lugar < b.pide && !vivos(m).every(pasada) ? pasar(m, j, b.x + 4 + lugar * 13) : pasar(m, j, b.x + b.w + 8 + yo * 14);
  if (pasada(j)) return !p.abierta ? pasar(m, j, p.x - 16 - yo * 14) : DER;
  const faltan = vivos(m).filter((q) => q !== j && !pasada(q));
  // Si los bots no alcanzan para sostenerlo, se quedan también las últimas personas.
  if (!sostiene && yo && vivos(m).filter((q) => bots.has(q.id) || q === j).length <= a.pide && !vivos(m).some((q) => q.x + q.w > p.x + 2)) return pasar(m, j, vivos(m).some((q) => pasada(q) && q.x > d.x + 2 * T) ? a.x - 20 : a.x + 4);
  if (sostiene && !yo && !vivos(m).some((q) => q.x + q.w > p.x + 2)) return faltan.length >= a.pide || vivos(m).some((q) => q !== j && pasada(q) && q.x < d.x + 1.2 * T) ? pasar(m, j, a.x + 4) : pasar(m, j, a.x - 20);
  return d.abierta ? pasar(m, j, p.x - 16 - yo * 14) : pasar(m, j, d.x - 16 - yo * 14);
};
const dioLaVuelta = new WeakSet<Jugador>();
/** Un camino de una sola mano que vuelve a salir por una puerta: `sostiene` el botón o da toda la vuelta. */
const unaVuelta = (sostiene: boolean): Tramo => (m, j, yo) => {
  const b = m.botones[0], d = m.compuertas[0], pies = j.y + j.h;
  if (pies > 10 * T && j.x > 30 * T) dioLaVuelta.add(j);
  // Se le pasó la lámpara: da otra vuelta.
  if (m.farol.de < 0 && j.x < 14 * T) dioLaVuelta.delete(j);
  if (dioLaVuelta.has(j) && m.farol.de < 0 && j.x > m.farol.x - 8) return IZQ | (j.x - m.farol.x < 24 ? SALTAR : 0);
  // Le deja libre el portal a quien trae la lámpara.
  if (m.farol.de >= 0 && vivos(m).every((q) => q.x < d.x && q.y + q.h > 7 * T)) return m.farol.de === j.id || m.abierto ? null : pasar(m, j, 4 + yo * 14);
  if ((sostiene || yo) && j.piso && pies <= b.y + b.h + 2 && j.x + j.w > b.x && j.x < b.x + b.w) return 0;
  if (sostiene || yo) return trepaA(m, j, b.x + 6 + yo * 14, b.y + b.h);
  if (dioLaVuelta.has(j)) return pasar(m, j, 11 * T);
  if (pies <= 6 * T && j.x > 14 * T) return DER;
  return pies <= 7 * T ? DER | (j.piso ? pulso(m, SALTAR) : SALTAR) : trepaA(m, j, 13 * T, 0);
};
/** Dos plataformas que se encuentran a la mitad: `sube` primero o les sostiene el botón de abajo. */
const enElMedio = (sube: boolean): Tramo => (m, j, yo) => {
  const [c, b] = m.botones.filter((q) => q.canal === 'a').sort((p, q) => p.y - q.y), [i, f] = [...m.plataformas].sort((p, q) => p.desde - q.desde), pies = (q: Jugador) => q.y + q.h, sobre = (q: Jugador, p: { x: number; y: number; w: number }) => q.x + q.w > p.x && q.x < p.x + p.w && pies(q) <= p.y + 4 && pies(q) > p.y - (q.piso ? 34 : 6);
  const arriba = (q: Jugador) => q.x >= i.x + i.w - 2 && pies(q) <= i.desde + 2, junto = f.y === f.hasta;
  if (vivos(m).every(arriba)) return null;
  if (arriba(j)) return !yo && vivos(m).every((q) => arriba(q) || sobre(q, f) || sobre(q, i)) && vivos(m).some((q) => sobre(q, f)) ? pasar(m, j, c.x + 6) : pasar(m, j, i.x + i.w + 2 * T + yo * 14);
  if (sobre(j, i)) return i.y === i.desde ? pasar(m, j, i.x + i.w + 2 * T) : hacia(j, i.x + i.w - 14 - yo * 13);
  if (sobre(j, f)) return junto ? pasar(m, j, i.x + i.w - 14 - yo * 13) : hacia(j, f.x + f.w - 14 - yo * 13);
  const abajo = vivos(m).filter((q) => !arriba(q) && !sobre(q, f) && !sobre(q, i));
  if (!sube && !yo && (abajo.length > 1 || vivos(m).some((q) => sobre(q, f)))) return vivos(m).some((q) => sobre(q, f)) && abajo.length < 2 ? hacia(j, b.x + 6) : pasar(m, j, b.x + b.w + 8);
  if (f.y !== f.desde) return pasar(m, j, f.x - 40);
  return Math.abs(j.x + j.w - f.x) < 12 || (!j.piso && j.x < f.x + 8) ? DER | (j.piso ? pulso(m, SALTAR) : SALTAR) : pasar(m, j, f.x + 20);
};
/** Le dan la espalda al fantasma para que salga. Después lo `frena` mirándolo y pasa última, o pasa primera mientras lo frenan los demás. */
const conFantasma = (frena: boolean): Tramo => (m, j, yo, bots) => {
  const c = m.botones[1], f = m.fantasmas[0], paso = (q: Jugador) => q.x > 26 * T, mira = (s: 1 | -1) => (j.dir === s ? 0 : s > 0 ? DER : IZQ), lugar = T + 4 + yo * 13;
  if (vivos(m).every(paso)) return null;
  if (paso(j)) { const x = c.x + 4 + yo * 14; return Math.abs(j.x - x) < 9 ? mira(-1) : pasar(m, j, x); }
  const cuidan = vivos(m).some((q) => q !== j && paso(q) && q.dir < 0 && q.piso && Math.abs(q.x - c.x - 8) < 20), otra = vivos(m).some((q) => q !== j && !paso(q) && q.x < f.x && q.dir > 0 && q.piso);
  const va = f.x < 12 * T && (cuidan || (frena ? yo > 0 : !yo && otra)) || j.x > f.x || j.y + j.h <= 9 * T;
  if (!va && !yo && vivos(m).some((q) => bots.has(q.id) && q.x < j.x && j.x - q.x < 60) && j.x < 9 * T) return mira(f.x < 12 * T ? 1 : -1);
  if (!va) return Math.abs(j.x - lugar) > (f.x < 12 * T ? (j.dir > 0 ? 26 : 12) : 4) ? pasar(m, j, lugar) : mira(f.x < 12 * T ? 1 : -1);
  enObra.set(j, m.tick);
  if (j.x > 15 * T - 2) return pasar(m, j, m.compuertas[0].abierta ? 29 * T : 24 * T);
  if (j.piso && j.y + j.h >= 10 * T) return Math.abs(j.x - 7 * T - 8) < 6 ? pulso(m, SALTAR) : pasar(m, j, 7 * T + 8);
  if (j.piso && j.y + j.h === 9 * T && j.x >= 8 * T) return DER | pulso(m, SALTAR);
  if (j.piso && j.y + j.h > 8 * T && encima(m, j)) return DER | pulso(m, SALTAR);
  return j.piso || j.y + j.h <= 8 * T || j.x >= 8 * T ? DER : hacia(j, 7 * T + 8);
};
/** Sube por un lado apretando para los de enfrente; de a varias, una para cada lado. */
const subiendo = (s: 1 | -1): Tramo => (m, j, yo) => { enObra.set(j, m.tick); return subeDeUnLado(m, j, yo % 2 ? -s : s, yo >> 1); };
const cruzoElAire = new WeakSet<Mundo>();
/** Un viento que se prende de abajo entre la mitad y de arriba corriendo de un botón al otro: `sube` primero o sostiene el de abajo. */
const conAire = (sube: boolean): Tramo => (m, j, yo, bots) => {
  const w = m.vientos[0], a = m.botones.find((q) => q.y > 14 * T)!, c = m.botones.find((q) => q.y < 6 * T && q.canal === a.canal)!, arriba = (q: Jugador) => q.y + q.h <= 6 * T + 1 && q.x >= w.x;
  const enW = (q: Jugador) => q.x + q.w >= w.x + 2 && q.x <= w.x + w.w - 4;
  if (vivos(m).every((q) => arriba(q) && q.piso)) cruzoElAire.add(m);
  // Alguien se cayó: hay que volver a subirlo.
  if (vivos(m).some((q) => q.piso && q.y > 12 * T)) cruzoElAire.delete(m);
  if (cruzoElAire.has(m)) return null;
  // Si quedó parada sobre otro, se baja como siempre.
  if (!encima(m, j)) enObra.set(j, m.tick);
  if (arriba(j)) {
    if (!j.piso && j.x < w.x + w.w) return DER;
    // Sostiene el de arriba, salvo que ya haya otro.
    const otro = vivos(m).some((q) => q !== j && arriba(q) && q.piso && q.x + q.w > c.x && q.x < c.x + c.w && (bots.has(q.id) || q.id < j.id));
    return otro ? pasar(m, j, c.x + c.w + T + yo * 14) : pasar(m, j, c.x + 10);
  }
  if (!j.piso && j.y + j.h <= 6 * T + 1) return DER;
  // Ya está en la corriente: se acomoda si tiene lugar.
  if (enW(j) && j.x <= w.x + 35 && vivos(m).some((q) => q !== j && q.x > j.x && q.x - j.x < 15 && Math.abs(q.y - j.y) < 14)) return 0;
  // Abajo quedan los del botón hasta que subió la mitad.
  const primera = sube ? !yo : yo > 0, mitad = vivos(m).filter((q) => arriba(q) && q.piso && q.x > w.x + w.w - 6).length >= Math.max(1, vivos(m).length - a.pide);
  if (!primera && !mitad && !c.activo && !(w.activo && enW(j))) return pasar(m, j, a.x + 4 + yo * 14);
  return enW(j) ? hacia(j, w.activo ? w.x + 35 : w.x + 35 - (yo % 4) * 13) : pasar(m, j, w.x + 35 - (yo % 4) * 13);
};
export { camino, detras, empuja, encima, enObra, obra, para, porEncima, porLampara, salir, sinPausa, subido, trepa, vivos };
export type { Tramo };
export const PERSONAS: Record<string, Record<string, Persona>> = {
  ...dePoderes(),
  '03-subida-completa': { 'espera arriba del ascensor': camino(ascensor) },
  '04-pisos-timidos': { 'pisa el botón': camino(pared(17, false)), 'va a la pared': camino(pared(17, true)) },
  '06-puente-apurado': {
    'pisa el segundo botón': camino((m, j, yo) => (j.x > 18 * T || m.puentes[0].firme ? null : pasar(m, j, 11 * T + 4 + yo * 14)), papel(33 * T + 2, (m) => m.botones[2].activo)),
    'cruza adelante': camino((m, j, yo) => (j.x > 18 * T || m.puentes[0].firme ? null : pasar(m, j, 11 * T + 4 + yo * 14)),
      (m, j, yo, b) => (m.botones[2].activo ? null : yo ? detras(m, j, yo, b) : m.puentes[1].firme || j.x > 40 * T ? pasar(m, j, 46 * T + 4) : pasar(m, j, 35 * T + 8))),
  },
  '07-la-ronda': { 'salta abajo de la alta': camino(pisaBichos, porSemilla(false), junta(false)), 'se ofrece de escalón': camino(pisaBichos, porSemilla(true), junta(true)) },
  '39-cada-uno-la-suya': { 'junta las suyas': camino(junta(false)) },
  '08-detras-del-escudo': { 'empuja la caja': camino(empuja(() => 0, 40 * T, (m) => m.botones[0].activo), (m, j) => (j.x > 52 * T && j.x < 54.5 * T && m.tiros.some((t) => t.x > 50 * T && t.x < 62 * T) ? 0 : null), papel(60 * T + 2, (m) => m.botones[1].activo)) },
  '24-rayos': { 'pisa el botón': camino(pared(38, false), porLampara(52)), 'pasa primero': camino(pared(38, true), porLampara(52, true)) },
  '27-aleteo': { 'vuela adelante': camino((m, j, yo) => (yo && m.tick < yo * 150 ? 0 : vuela(m, j, yo, new Set()))) },
  '54-el-iman': { 'lleva el imán': camino(conIman) },
  '73-un-tuki-por-el-techo': { 'aprieta lo suyo': comparte(porElTecho) },
  '09-contra-la-corriente': {
    // Las demás no se quedan justo donde cae el que salta el primer pozo.
    'pisa el botón': camino((m, j, yo, b) => (yo && !abre2(m) && j.piso && j.x > 22 * T && j.x < 25 * T ? pasar(m, j, 26 * T) : null), papel(28 * T + 8, abre2)),
    'cruza el puente': camino((m, j, yo, b) => (abre2(m) ? null : yo ? detras(m, j, yo, b) : pasar(m, j, m.puentes[0].firme || j.x > 44 * T ? 46 * T + 4 : 32 * T))),
  },
  '22-ventiladores': { 'sostiene el botón': camino(papel(10 * T + 4, (m) => m.botones[0].activo)), 'sube': camino(papel(22 * T + 2, (m) => m.botones[0].activo)) },
  '23-escudo': { 'lleva el escudo': camino((m, j, yo) => (m.canones[0].apagado ? null : yo ? pasar(m, j, 7 * T - yo * 20) : pasar(m, j, 39 * T + 2)), porLampara(54)) },
  '32-pelota': { 'lleva la pelota': camino(conPelota(true), porLampara(48)), 'sostiene el puente': camino(conPelota(false), porLampara(48)) },
  '40-un-reloj-cada-uno': { 'pisa el botón': camino(reloj, pared(48, false), reloj, alVidrio40, trepa(70, (m) => m.farol.de >= 0)), 'va a la pared': camino(reloj, pared(48, true), reloj, alVidrio40, trepa(70, (m) => m.farol.de >= 0)) },
  '02-empujon': { 'empuja la caja': camino((m, j, yo, b) => (abre(m) || j.x > 19 * T ? null : empuja(() => 0, 17 * T - 1)(m, j, yo, b)), trepa(19, abre, true), papel(24 * T + 4, abre), porLampara(32)), 'se ofrece de escalón': camino((m, j, yo, b) => (abre(m) || j.x > 19 * T ? null : empuja(() => 0, 17 * T - 1)(m, j, yo, b)), trepa(19, abre, true), papel(24 * T + 4, abre), porLampara(32, true)) },
  '12-quietos': { 'para en rojo': camino(para(39 * T, abre)) },
  '13-a-oscuras': { 'pisa el botón': camino(para(33 * T, abre), porLampara(63, false, 3)), 'se ofrece de escalón': camino(para(33 * T, abre), porLampara(63, true, 3)) },
  '14-se-viene-la-niebla': {
    'pisa el primer botón': camino(trepa(18, abre), papel(23 * T + 4, abre), papel(49 * T + 4, (m) => m.botones[2].activo)),
    'cruza el puente': camino(trepa(18, abre), papel(23 * T + 4, abre), (m, j, yo, b) => (m.botones[2].activo ? null : yo ? detras(m, j, yo, b) : pasar(m, j, m.puentes[0].firme || j.x > 55 * T ? 62 * T + 4 : 52 * T))),
  },
  '21-cajas-de-colores': { 'empuja la suya': camino(suya, porLampara(54)), 'se ofrece de escalón': camino(suya, porLampara(54, true)) },
  '26-chicos-y-grandes': { 'pasa por todas las zonas': camino(grande) },
  '52-por-el-techo': {
    'pisa el botón': camino(papel(11 * T + 8, (m) => m.botones[2].activo), empuja(() => 0, 61 * T, (m) => m.botones[0].activo)),
    'va a la zona': camino((m, j, yo, b) => (m.botones[2].activo ? null : yo ? detras(m, j, yo, b) : !m.botones[1].activo && j.x < 16 * T ? pasar(m, j, 15 * T) : j.s < 0 || j.x < 31 * T ? DER : hacia(j, 33 * T + 8)),
      empuja(() => 0, 61 * T, (m) => m.botones[0].activo)),
  },
  '197-que-nadie-salte': { 'va a buscarla': camino(conCampana(true, 22)), 'sostiene el botón': camino(conCampana(false, 22)) },
  '134-la-lampara-del-sotano': { 'pisa el botón': camino(alSotano(false)), 'baja a buscarla': camino(alSotano(true)) },
  '133-debajo-del-ascensor': { 'se tira a buscarla': camino(debajo, ascensor) },
  '121-piso-prestado': { 'va por arriba': camino(cede(enPareja(true)), porLampara(63)), 'va por abajo': camino(cede(enPareja(false)), porLampara(63, true)) },
  '64-ida-y-vuelta': { 'sube por el ascensor': camino(daLaVuelta(true)), 'vuelve por abajo': camino(daLaVuelta(false)) },
  '125-falta-uno': {
    'sube y tira la caja': camino((m, j, yo, b) => (m.bloques[0].x < 12 * T ? null : trepa(12, () => !!j.piso && j.y + j.h <= 9 * T)(m, j, yo, b)), paraAtras(12, 5), hastaTodos(21), conCampana(true)),
    'se ofrece de escalón': camino(pideLaCaja(12), paraAtras(12, 5), hastaTodos(21), conCampana(false)),
  },
  '127-una-sola-caja': {
    'empuja y sostiene': camino(paraAtras(7, 21), pozoDeLampara(8), pared(25, false)), 'empuja y pasa': camino(paraAtras(7, 21), pozoDeLampara(8), pared(25, true)),
  },
  '126-abajo-esta-la-lampara': {
    'sube a los demás': camino(empuja(() => 0, 99 * T, (m) => m.bloques[0].y > 9 * T), porLampara(24, false, 3, 11 * T)), 'se ofrece de escalón': camino(empuja(() => 0, 99 * T, (m) => m.bloques[0].y > 9 * T), porLampara(24, true, 3, 11 * T)),
  },
  '136-la-lampara-del-pozo': { 'la busca y empuja': camino((m, j, yo) => (m.farol.de >= 0 ? null : yo ? pasar(m, j, 6 * T - yo * 16) : pasar(m, j, m.farol.x)), (m, j, yo, b) => {
    const k = empuja(() => 0, 99 * T, () => m.bloques[0].y > 8 * T)(m, j, yo, b);
    if (k === DER) enObra.set(j, m.tick);
    return k;
  }) },
  '137-el-boton-pide-a-todos': { 'lleva la caja y sale': camino(pesaPorUno(true)), 'lleva la caja y se queda': camino(pesaPorUno(false)) },
  '138-un-solo-viaje': { 'sube con la caja': camino(empuja(() => 0, 99 * T, (m) => m.botones[0].activo)) },
  '48-todos-al-carro': { 'empuja la caja y sube': camino(enCarro(false)), 'sube y después baja a empujar': camino(enCarro(true)) },
  '145-un-banderin-de-cada-lado': { 'sostiene el puente': camino(conMitades(true), porLampara(31)), 'cruza primero': camino(conMitades(false), porLampara(31)) },
  '128-dos-puertas-un-boton': { 'sostiene el botón': camino(dosPuertas(true), porLampara(31, false, 5, 11 * T)), 'entra primero': camino(dosPuertas(false), porLampara(31, true, 5, 11 * T)) },
  '147-de-una-sola-mano': { 'sostiene el botón': camino(unaVuelta(true)), 'da la vuelta': camino(unaVuelta(false)) },
  '146-hasta-la-mitad': { 'sube primero': camino(enElMedio(true), conCampana(true)), 'sostiene el botón': camino(enElMedio(false), conCampana(false)) },
  '25-no-le-des-la-espalda': { 'lo frena y pasa al final': camino(conFantasma(true), conCampana(false)), 'pasa primero': camino(conFantasma(false), conCampana(true)) },
  '63-pisos-que-se-turnan': { 'va por la izquierda': camino(subiendo(-1), conCampana(true)), 'va por la derecha': camino(subiendo(1), conCampana(false)) },
  '65-relevo-de-aire': { 'sube primero': camino(conAire(true), alFondo, conCampana(true)), 'sostiene el de abajo': camino(conAire(false), conCampana(false)) },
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
      // Quedó entre la caja y los que empujan: pasa para atrás.
      const caja = m.bloques[0], empujan = vivos(m).filter((q) => q !== j && q.x < j.x && j.x - q.x < 3 * T);
      if (!yo && m.jefe!.fase === 1 && empujan.length && caja && j.piso && j.x < caja.x) return pasar(m, j, Math.min(...empujan.map((q) => q.x)) - 20);
      return rodador(m, j, yo ? sola(m, j) : otros(m, j));
    },
  },
};

export interface Resultado { muertes: string[]; gano: boolean; pasos: number; intentos: number; mundo: Mundo }
/** Juega hasta ganar o hasta `limite` pasos; si pierden, vuelven a empezar como en el juego. `demora`: pasos que tarda en reaccionar. */
/** Con `atras`, los bots salen primero en la fila y las personas quedan adelante de ellos: en la sala el orden se sortea. */
export function jugar(nivel: ConstructorParameters<typeof Mundo>[0], id: string, persona: Persona, n: number, bots: number, semilla: number, limite = 60 * 240, demora = 2, ver?: (m: Mundo, entradas: Map<number, number>, paso: number) => void, atras = false): Resultado {
  let azar = semilla * 7919 + 1;
  const sorteo = () => { azar = (azar * 1103515245 + 12345) % 2147483648; return azar / 2147483648; };
  const ids = Array.from({ length: n + bots }, (_, i) => i + 1), suyos = new Set(ids.slice(n));
  const muertes: string[] = [];
  let pasos = 0, intentos = 0, m!: Mundo;
  while (pasos < limite) {
    intentos++;
    m = new Mundo(nivel, atras ? [...ids.slice(n), ...ids.slice(0, n)] : ids, semilla);
    const cerebro = new Cerebro(id, suyos), cola = new Map<number, number[]>(), pausa = new Map<number, number>();
    for (; m.fase === 'jugando' && pasos < limite; pasos++) {
      const entradas = new Map<number, number>();
      for (const i of ids.slice(0, n)) {
        const j = m.mandos.length ? m.jugadores[0] : m.jugadores.find((q) => q.id === i)!, c = cola.get(i) ?? Array(demora).fill(0);
        if (!pausa.get(i) && sorteo() < 1 / 900 && !(sinPausa.get(j) === m.tick - 1)) pausa.set(i, 60 + Math.floor(sorteo() * 90));
        const p = pausa.get(i) ?? 0;
        if (p) pausa.set(i, p - 1);
        // Si pasa de mano en mano, aprieta recién cuando ve que le tocó.
        const espera = m.relevo && m.mandos[m.relevo.de].id !== i;
        c.push(p || espera || (j.dentro && !m.mandos.length) ? 0 : salida(m, j) ?? persona(m, j, i - 1, suyos));
        cola.set(i, c);
        // Si pasa de mano en mano, lo sostiene quien saltó.
        entradas.set(i, c.shift()! | (j.salto && j.vy * j.s < 0 && (!m.relevo || m.mandos[m.relevo.salto].id === i) ? SALTAR : 0));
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
/** Para las que están en su propio archivo. */
