// Ayudar a pasar una pared o a subir a una plataforma. La persona muestra lo que quiere: si salta contra ella, le hacen de escalera;
// si se queda quieta contra ella, es el primer escalón y sube un bot.
import { Jugador, Mundo, SOLIDOS, T } from '../sim/mundo';
import { conCampana } from './campana';
import { hacia, lleva, pasar, pulso } from './andar';
import { Equipo, SALTAR } from './equipo';
import { armada, creceEn, escalera, muroEn, reparto, torre, trepar } from './torre';

/** Pasos quieta contra la pared para que se le suban, y desde el último salto contra ella para que le hagan de escalón. */
const OFRECE = 45, INTENTA = 300;
/** Lo mismo para una escalera de varios, que tarda en armarse. */
const PACIENCIA = 900;
const pies = (j: Jugador) => j.y + j.h;

/** `varios`: crece con la cantidad y pide más de uno abajo. */
export interface Muro { x: number; alto: number; suelo: number; hueca: boolean; varios: boolean }
/** ¿Todavía hace falta subir a lo que crece? Hay algo para juntar arriba, o es una compuerta cerrada. */
function pide(m: Mundo, { de, a }: { de: number; a: number }): boolean {
  const en = (s: { x: number }) => s.x > de * T - 4 && s.x < (a + 1) * T;
  return (m.farol.de < 0 && en(m.farol)) || m.semillas.some((s) => !s.de && en(s)) || m.compuertas.some((c) => !c.abierta && en(c));
}
/** El muro que alguien tiene a la derecha, a menos de cuatro casillas. Solo los que un salto no pasa: de un hombro o, si crecen con la cantidad, de una escalera. */
export function pared(m: Mundo, q: Jugador, suelo: number, cerca = 4): Muro | null {
  const salto = 24 / Math.min(1, m.reglas.gravedad ?? 1);
  for (let k = 0; k < cerca; k++) {
    const c = Math.floor((q.x + q.w + 1) / T) + k, muro = muroEn(m, c, suelo);
    if (!muro) continue;
    if (m.nivel.crece?.some((q) => c >= q.de && c <= q.a && !pide(m, q))) return null;
    return muro.alto > salto && (muro.alto <= salto + 14 || creceEn(m, c)) ? { x: c * T, suelo, ...muro, varios: creceEn(m, c) && escalera(muro.alto).length > 1 } : null;
  }
  return null;
}
/** Dónde está parado, o donde estaba antes de saltar: abajo de todos los que pisa. */
function sueloDe(m: Mundo, e: Equipo, g: Jugador): number {
  const caja = m.bloques.find((b) => g.x + g.w > b.x && g.x < b.x + b.w && pies(g) <= b.y);
  if (caja) return caja.y;
  let q = g;
  for (let abajo = e.sobre(m, q); abajo; abajo = e.sobre(m, q)) q = abajo;
  let suelo = Math.ceil(pies(q) / T) * T;
  while (suelo < m.alto && !SOLIDOS.includes(m.nivel.mapa[suelo / T]?.[Math.floor((g.x + 6) / T)] ?? '#')) suelo += T;
  return suelo;
}

/** Lo que pidió cada persona: contra qué muro saltó, y cuándo. */
interface Pedido { muro: Muro; tick: number }
const pedidos = new WeakMap<Equipo, Map<number, Pedido>>();
const abajoDe = (q: Jugador, { x, alto, suelo, hueca, varios }: Muro) => pies(q) > suelo - alto && (hueca ? q.x < x + 6 * T : q.x + q.w <= x + 2) && q.x > x - (varios ? 12 : 9) * T;

/** Lo que hace un bot si alguna persona está con un muro; `null` si no le toca. `desde`: de dónde no vuelven los que esperan. */
export function hombro(m: Mundo, j: Jugador, e: Equipo, desde = 0): number | null {
  const gente = e.gente(m).filter((g) => g.s > 0), suyos = pedidos.get(e) ?? new Map<number, Pedido>();
  pedidos.set(e, suyos);
  const premio = buscar(m, j, e);
  if (premio !== null) return premio;
  // En una sala, si salta lejos de la pared y arriba de otro, sigue pidiendo lo mismo: si no, la escalera se arma y se desarma con cada salto.
  for (const g of gente) {
    const muro = pared(m, g, sueloDe(m, e, g)), era = suyos.get(g.id);
    if (muro && abajoDe(g, muro) && e.salto(g) < INTENTA) suyos.set(g.id, { muro, tick: Math.max(m.tick - e.salto(g), era?.muro.x === muro.x ? era.tick : 0) });
    else if (era && (m.tick - era.tick > (era.muro.varios ? PACIENCIA * (m.reglas.turnos ? 3 : 1) : INTENTA) || (!abajoDe(g, era.muro) && (g.piso || m.reglas.camara !== 'sala' || g.x + g.w > era.muro.x - T)) || muroEn(m, era.muro.x / T, era.muro.suelo)?.alto !== era.muro.alto)) suyos.delete(g.id);
  }
  // La que se quedó quieta en un puesto ya no pide subir: es parte de la escalera.
  for (const g of gente) { const p = suyos.get(g.id); if (p?.muro.varios && e.quieto(g) > 20 && g.x > p.muro.x - 3.5 * g.w && pies(g) > p.muro.suelo - p.muro.alto) suyos.delete(g.id); }
  for (const g of gente) {
    const visto = pared(m, g, sueloDe(m, e, g)), contra = visto ? visto.x - g.x - g.w : 99;
    const libre = !gente.some((q) => q !== g && e.sobre(m, q) === g);
    // Se ofrece de escalón, y nadie más quiere subir.
    // Arriba de una caja no hace falta que esté justo contra la pared: con que esté cerca, desde sus hombros se llega igual.
    const sobreCaja = m.bloques.some((b) => pies(g) === b.y && g.x + g.w > b.x && g.x < b.x + b.w);
    if (visto && g.piso && contra <= (sobreCaja ? 9 : 3) && e.quieto(g) > OFRECE && e.salto(g) > 90) {
      if ((!libre && !visto.varios) || [...suyos].some(([id, p]) => id !== g.id && p.muro.x === visto.x)) continue;
      const va = sube(m, j, e, visto, g, desde);
      if (va !== null) return va;
      continue;
    }
    const p = suyos.get(g.id);
    if (!p || (p.muro.varios ? !libre : visto?.x !== p.muro.x)) continue;
    const va = arma(m, j, e, p.muro, g, desde);
    if (va !== null) return va;
  }
  return null;
}
const filaDe = (m: Mundo, e: Equipo, { x, hueca }: Muro) => e.suyos(m).filter((q) => (hueca || q.x <= x) && !conCampana(e, q)).sort((a, b) => Math.abs(x - a.x) - Math.abs(x - b.x));

/** La persona es el primer escalón: los que hacen falta completan la escalera y sube el que sigue. */
function sube(m: Mundo, j: Jugador, e: Equipo, muro: Muro, g: Jugador, desde: number): number | null {
  const { x, alto, suelo, varios } = muro, fila = filaDe(m, e, muro);
  if (j.x > x && pies(j) <= suelo - alto) return null;
  if (varios) {
    const va = torre(m, j, e, g.x, alto, fila, suelo, true);
    if (va !== null) return va;
  }
  const puestos = varios ? reparto(m, g.x, suelo, alto, fila, e.gente(m).filter((q) => e.quieto(q) > 20)) : new Map(), quedan = fila.filter((q) => !puestos.has(q.id));
  // Del otro lado no puede: la escalera ya le cierra el paso.
  if (varios && quedan.some((q) => q.x < g.x)) quedan.sort((p, q) => +(p.x > g.x) - +(q.x > g.x));
  // Mientras nadie subió, le toca al que está más cerca: si no, el elegido podría quedar atrás de otro.
  if (varios && !quedan.some((q) => q.id === e.tareas.get('sube') && pies(q) < suelo)) e.tareas.delete('sube');
  if (!e.toma('sube', j, quedan.filter((q) => !lleva(m, q)))) return varios && quedan.includes(j) ? aparte(m, j, e, g.x, alto, desde) : null;
  if (varios && pies(j) >= suelo && !armada(m, g.x, suelo, alto)) return aparte(m, j, e, g.x, alto, desde);
  e.subiendo(j);
  return trepar(m, j, g.x, suelo, alto, (w, q, a) => e.pasar(w, q, a), true);
}
/** Los que no tienen puesto esperan atrás, sin tapar el primer escalón. */
function aparte(m: Mundo, j: Jugador, e: Equipo, x: number, alto: number, desde: number): number {
  const izq = x - Math.max(...escalera(alto).map(([c]) => c)) * (j.w + 1);
  return e.seguir(m, j, desde, izq - 3 * T);
}

/** Una persona quiere pasar: le hacen de escalón. */
function arma(m: Mundo, j: Jugador, e: Equipo, muro: Muro, g: Jugador, desde: number): number | null {
  const { x, alto, suelo } = muro, fila = filaDe(m, e, muro), clave = `pie${x}`, { varios } = muro;
  if (!varios && escalera(alto).length !== 1) return null;
  const caja = m.bloques.find((b) => b.y === suelo && b.x < x && b.x + b.w > x - 5 * T);
  // Se planta: con la persona en el aire o parada encima no se corre. Si ella está justo contra la pared, un poco antes.
  const contra = x - g.x - g.w, abajo = g.piso && !e.sobre(m, g), tapa = abajo && contra <= j.w && contra > -3;
  // Otra persona ya hace de primer escalón.
  const base = e.gente(m).find((q) => q !== g && q.piso && pies(q) === suelo && e.quieto(q) > 20 && Math.abs(x - q.x - q.w) < 4);
  const en = base ? base.x : tapa ? g.x - 13 : x - j.w - +(varios || muro.hueca);
  if (!e.tareas.has(clave) || (abajo && Math.abs(e.tareas.get(clave)! - en) > 3)) e.tareas.set(clave, en);
  const pie = e.tareas.get(clave)!;
  if (!varios) {
    if (base) return null;
    // Le toca al que está más cerca: si otro ya está justo ahí, no lo saltan para ocupar su lugar.
    const cerca = fila.filter((q) => q.piso && !e.sobre(m, q)).sort((a, b) => Math.abs(a.x - pie) - Math.abs(b.x - pie))[0], tiene = fila.find((q) => q.id === e.tareas.get('torre0-0'));
    if (cerca && (!tiene || (Math.abs(tiene.x - pie) > 14 && Math.abs(cerca.x - pie) < 14))) e.tareas.set('torre0-0', cerca.id);
  }
  if (e.tareas.get('torre0-0') === j.id && e.sobre(m, j) && caja && !e.sobre(m, j)!.piso) return 0;
  // Con ella entre la pared y la escalera no podría subir: hasta que salga, solo se paran los de abajo.
  const va = torre(m, j, e, pie, alto, fila, suelo, varios, varios && pie < x - j.w - 4 && !base);
  return va ?? (varios && fila.includes(j) && pies(j) > suelo - alto ? aparte(m, j, e, pie, alto, desde) : null);
}

/** Llegó arriba y ella no: junta la lámpara o la semilla que está ahí. */
function buscar(m: Mundo, j: Jugador, e: Equipo): number | null {
  const q = m.nivel.crece?.find((c) => j.x + j.w > c.de * T && j.x < (c.a + 1) * T);
  if (!q || !e.gente(m).length) return null;
  const alto = muroEn(m, q.de, (q.fila + 1) * T)?.alto;
  if (!alto || pies(j) > (q.fila + 1) * T - alto + 2) return null;
  const cosa = [...(m.farol.de < 0 ? [m.farol] : []), ...m.semillas.filter((s) => !s.de)].find((s) => s.x > q.de * T - 4 && s.x < (q.a + 1) * T);
  return cosa ? (Math.abs(cosa.x - j.x) < 10 ? hacia(j, cosa.x - 2) | pulso(m, SALTAR) : pasar(m, j, cosa.x - 2)) : null;
}

/** Hasta dónde acompañan cuando lo que sigue pide una escalera: atrás de la pared, para no tapar el lugar donde se arma ni quedar del otro lado. */
export function antesDelMuro(m: Mundo, e: Equipo): number {
  const gente = e.gente(m), queda = m.nivel.crece?.find((c) => gente.every((g) => g.x < c.de * T) && pide(m, c));
  return queda ? (queda.de - 4) * T : Infinity;
}
