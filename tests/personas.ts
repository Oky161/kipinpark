// Personas simuladas para jugar con los bots de la sala: cada nivel, con las formas en que lo encararía alguien.
// La primera lleva la partida; las demás la acompañan. Reaccionan tarde y cada tanto se quedan quietas.
import { ACCION, DER, ENTRAR, IZQ, Jugador, Mundo, parte, SALTAR, T } from '../game/src/sim/mundo';
import { Cerebro } from '../game/src/bots/cerebro';
import { hacia, ir, montar, pasar, pulso } from '../game/src/bots/andar';
import { rodador } from '../game/src/bots/rodador';

/** `yo`: su lugar entre las personas. */
export type Persona = (m: Mundo, j: Jugador, yo: number, bots: ReadonlySet<number>) => number;

const vivos = (m: Mundo) => m.jugadores.filter((q) => !q.dentro && !q.muerto);
const subido = (m: Mundo, j: Jugador) => vivos(m).find((q) => q !== j && j.y + j.h === q.y && j.x < q.x + q.w && q.x < j.x + j.w);
/** Al portal: agarra la lámpara si está suelta, lo abre si la tiene y entra. */
const salir = (m: Mundo, j: Jugador): number => {
  const x = m.portal.x + 2;
  if (m.farol.de < 0) return Math.abs(m.farol.x - j.x) < 8 ? pulso(m, SALTAR) : pasar(m, j, m.farol.x);
  return m.abierto && Math.abs(j.x - x) < 8 ? pulso(m, ENTRAR) : pasar(m, j, x);
};
const detras = (m: Mundo, j: Jugador, yo: number, bots: ReadonlySet<number>): number => {
  const guia = m.jugadores.filter((q) => !bots.has(q.id))[yo - 1];
  return Math.abs(guia.x - 20 - j.x) < 14 ? 0 : pasar(m, j, guia.x - 20);
};

const PARED = 14 * T;
/** Las que saltan desde arriba de otro. */
const trepo = new WeakSet<Jugador>();
const cruzar = (m: Mundo, j: Jugador, yo: number, bots: ReadonlySet<number>, primera: Persona): number => {
  const faltan = vivos(m).some((q) => q.x < PARED);
  if (j.x > PARED) return !faltan ? salir(m, j) : vivos(m).some((q) => q !== j && q.x > PARED && q.x > 19 * T && q.x < 22 * T) ? pasar(m, j, 24 * T + 2) : pasar(m, j, 20 * T);
  if (m.compuertas[0].abierta) return DER;
  if (vivos(m).some((q) => q.x > PARED)) return pasar(m, j, PARED - 14);
  return yo ? detras(m, j, yo, bots) : primera(m, j, yo, bots);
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
  const v = m.vehiculo!, i = m.jugadores.indexOf(j), mia = parte(i, m.jugadores.length);
  if (v.x > 79.5 * T && !v.vx) return j.auto > 0 ? pulso(m, ENTRAR) : vivos(m).every((q) => q.auto <= 0) ? salir(m, j) : 0;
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

export const PERSONAS: Record<string, Record<string, Persona>> = {
  '01-un-hombro-amigo': {
    'se ofrece de escalón': (m, j, yo, b) => cruzar(m, j, yo, b, (_m, q) => (q.x + q.w < PARED ? DER : 0)),
    'salta la pared': (m, j, yo, b) => cruzar(m, j, yo, b, (_m, q) => {
      const pie = vivos(m).find((p) => p !== q && b.has(p.id) && PARED - p.x - p.w < 20 && p.y + p.h === 10 * T);
      if (subido(m, q)) trepo.add(q); else if (q.piso) trepo.delete(q);
      if (trepo.has(q)) return DER | pulso(m, SALTAR);
      return pie ? montar(m, q, pie) : q.x + q.w < PARED - 2 ? DER : pulso(m, SALTAR) | DER;
    }),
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
    if (m.abierto && Math.abs(j.x - m.portal.x - 2) < 8) return pulso(m, ENTRAR);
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
        c.push(p || (j.dentro && !m.mandos.length) || j.muerto ? 0 : persona(m, j, i - 1, suyos));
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
