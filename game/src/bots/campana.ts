// La campana de vidrio: unos la sostienen con su botón mientras otro agarra la lámpara. Sirve para cualquier nivel que la tenga.
import type { Jugador, Mundo } from '../sim/mundo';
import type { Boton } from '../sim/tipos';
import { afuera, hacia, lleva, pulso } from './andar';
import { huecos, pisa, salta } from './comun';
import { DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';

/** Pasos que espera a que la persona vaya por la lámpara. */
const ESPERA = 360;
/** Lo que cambia de un nivel a otro. */
export interface Campana {
  /** Cómo llega a la lámpara el bot al que le toca; si falta, caminando. */
  busca?: (m: Mundo, j: Jugador, e: Equipo) => number;
  /** Cuándo la pueden soltar, si hay que sostener algo más que la campana. */
  hasta?: (m: Mundo) => boolean;
  /** A cuántas casillas del botón o de la lámpara se tiene que acercar una persona para que empiecen. */
  cerca?: number;
  /** Desde qué casilla tienen que estar todos antes de repartirse, si para llegar hay que ayudarse. */
  desde?: number;
  /** Solo la sostienen: a la lámpara se llega con lo propio del nivel. */
  solo?: boolean;
  /** Dónde espera quien la busca hasta que se levante, si antes de la lámpara falta el piso. */
  espera?: number;
  /** Qué tiene que haber pasado antes de repartirse. */
  si?: (m: Mundo) => boolean;
  /** Cómo llegan al botón los que la sostienen; si falta, caminando. */
  va?: (m: Mundo, j: Jugador, x: number) => number;
}
const TAREA = 'campana';
export const botonDeCampana = (m: Mundo): Boton | undefined => (m.reglas.campana ? m.botones.find((b) => b.canal === m.reglas.campana) : undefined);
/** ¿Está sosteniendo la campana? Entonces no cuenta para una escalera. */
export const conCampana = (e: Equipo, j: Jugador): boolean => [...e.tareas].some(([k, id]) => id === j.id && k.startsWith(TAREA));

/** Ya pesa en el botón, parado en él o arriba de otro. */
function pesa(m: Mundo, j: Jugador, e: Equipo, b: Boton): boolean {
  let q: Jugador | undefined = j;
  while (q && q.piso && !pisa(q, b)) { q = e.sobre(m, q); if (q && e.esBot(q) && (!conCampana(e, q) || e.tareas.get('campana-busca') === q.id)) return false; }
  return !!q?.piso;
}

/** El botón está sobre un piso fino, más arriba: abajo de él, salta. */
export const trepa = (m: Mundo, j: Jugador, b: Boton, x: number): number | null =>
  (j.y + j.h > b.y + b.h + 4 && j.y + j.h < b.y + b.h + 24 && Math.abs(j.x - x) < 12 ? hacia(j, x) | pulso(m, SALTAR) : null);

/** Va una persona a buscarla: la sostienen los que hagan falta. Si las personas se quedan en el botón, la busca un bot. */
export function campana(m: Mundo, j: Jugador, e: Equipo, { busca, hasta, cerca = 7, desde = 0, solo, si, espera, va: llega }: Campana = {}): number | null {
  const b = botonDeCampana(m);
  e.ocupados.clear();
  const sueltan = () => { for (const k of [...e.tareas.keys()]) if (k.startsWith(TAREA)) e.tareas.delete(k); return null; };
  // Con algunas cantidades entran todos en la escalera y no la sostiene nadie.
  if (!b?.pide || m.abierto || (m.farol.de >= 0 && (hasta?.(m) ?? true))) return sueltan();
  if (m.jugadores.some((q) => q.x < desde * T) || si?.(m) === false) return sueltan();
  const gente = e.gente(m), en = gente.filter((q) => pesa(m, q, e, b) || salta(q, b, e)), medio = b.x + b.w / 2;
  const llego = gente.some((q) => Math.abs(q.x - medio) < b.w / 2 + cerca * T || Math.abs(q.x - m.farol.x) < cerca * T);
  if (llego) e.tareas.set('va-campana', -1);
  if (!e.tareas.has('va-campana')) return null;
  // Una persona que quedó afuera del botón, quieta y sin ir a la lámpara, tampoco la busca.
  const suyos = e.suyos(m), sostiene = (q: Jugador) => [...Array(8).keys()].some((k) => e.tareas.get(TAREA + k) === q.id), porLampara = (p: Jugador, q: Jugador) => Math.abs(p.x - m.farol.x) - Math.abs(q.x - m.farol.x) || p.id - q.id;
  const arriba = (q: Jugador) => q.x + q.w > b.x && q.x < b.x + b.w && q.y + q.h <= b.y + b.h + 2 && q.y > b.y - 3 * T;
  // Parada del lado de la lámpara es que va por ella.
  const paso = (q: Jugador) => (q.x + q.w / 2 - medio) * (m.farol.x - medio) > 0 && Math.abs(q.x + q.w / 2 - medio) > b.w / 2 && Math.abs(q.y - m.farol.y) < 2 * T;
  const ellas = gente.some((q) => !en.includes(q) && !arriba(q) && (e.quieto(q) < 150 || (q.piso && paso(q)) || Math.abs(q.x - m.farol.x) < 4 * T)) || en.some((q) => e.quieto(q) < 30 && !e.sobre(m, q));
  // Lleva rato levantado y la persona no fue por ella: quería sostener. Se cambian las tareas un rato.
  const t = e.tareas.get('campana-t') ?? m.tick;
  if (!b.activo && m.tick - t < ESPERA || m.farol.de >= 0 || m.tick - t > 2 * ESPERA || !e.tareas.has('campana-t')) e.tareas.set('campana-t', m.tick);
  const basta = m.tick - (e.tareas.get('campana-t') ?? m.tick) > ESPERA;
  // Desde el piso no la alcanza ni saltando: primero hay que subir.
  const baja = (q: Jugador) => !busca && q.piso && q.y + q.h - m.farol.y > 50;
  if (!solo && e.tareas.get('campana-busca') === j.id && baja(j)) { e.tareas.delete('campana-busca'); return null; }
  const va = !solo && e.papel(m, 'campana-busca', j, ellas && !basta, suyos.filter((q) => !baja(q)).sort(porLampara));
  if (va) for (let k = 0; k < 8; k++) if (e.tareas.get(TAREA + k) === j.id) e.tareas.delete(TAREA + k);
  // Hasta que no esté levantada, espera donde está.
  if (va || (m.farol.de === j.id && m.farol.de >= 0)) {
    // Con el vidrio arriba va derecho, también por encima de los demás.
    if ((!b.activo || m.tick - (e.tareas.get('busca-t') ?? m.tick) > 30) && j.piso && e.sobre(m, j)) return e.despejar(m, j);
    // Tiene a alguien parado encima y así no salta: se corre para que baje.
    if (b.activo && !busca && j.piso && lleva(m, j) && m.tick - (e.tareas.get('busca-t') ?? m.tick) > 30) return m.farol.x > j.x ? IZQ : DER;
    if (m.farol.de === j.id) return hasta ? e.llevar(m, j, m.portal.x + 2) : null;
    // Le tapa el paso uno de los que sostienen: se cambian las tareas. Vale acercarse, no moverse en el lugar.
    const lejos = Math.abs(j.x - m.farol.x), menos = e.tareas.get('busca-x');
    if (lejos <= 2 * T || menos === undefined || lejos < menos - 2 || !b.activo) { e.tareas.set('busca-x', lejos); e.tareas.set('busca-t', m.tick); }
    else if (m.tick - e.tareas.get('busca-t')! > 90) {
      for (let k = 0; k < 8; k++) e.tareas.delete(TAREA + k);
      for (const t of ['campana-busca', 'busca-x', 'busca-t']) e.tareas.delete(t);
    }
    // Con alguien parado encima no puede volar: camina hasta que se baje.
    if (busca && lleva(m, j)) return hacia(j, m.farol.x);
    if (busca) return busca(m, j, e);
    // Mientras tanto espera al lado, sin saltar ni pisar el botón.
    if (!b.activo) return e.pasar(m, j, espera ? espera * T : m.farol.x > medio ? Math.max(m.farol.x, b.x + b.w + 7) : Math.min(m.farol.x, b.x - j.w - 7));
    // Quedó parado sobre alguien y la lámpara está más abajo: se baja del otro lado del botón.
    if (j.piso && e.sobre(m, j) && j.y + j.h <= m.farol.y + 2) return hacia(j, m.farol.x + (m.farol.x > medio ? 10 : -10));
    return lejos < 8 && afuera(m, j, m.farol.x - 1) === m.farol.x - 1 ? hacia(j, m.farol.x - 1) | pulso(m, SALTAR) : e.pasar(m, j, m.farol.x - 1);
  }
  // Cada lugar es de uno, y se lo queda; los más cercanos primero.
  // Contra una pared no se puede asomar.
  const muro = (x: number) => (m.nivel.mapa[Math.floor(b.y / T)]?.[Math.floor(x / T)] === '#' ? -2 : 3);
  const faltan = b.pide - en.length, lugares = huecos(b.x - muro(b.x - 1), Math.min(b.x + b.w + muro(b.x + b.w), m.ancho) - j.w, j.w, en.map((q) => q.x)), tiene = (q: Jugador, menos: number) => [...Array(8).keys()].some((k) => k !== menos && e.tareas.get(TAREA + k) === q.id);
  // Arriba de otro también pesa, pero si le tapa el paso a quien va por la lámpara se baja.
  const pasa = m.jugadores.find((q) => q.id === e.tareas.get('campana-busca')), tira = m.farol.x > j.x ? DER : IZQ,
    estorba = solo || (!!pasa && Math.abs(pasa.x - j.x) < 2 * T) || gente.some((q) => Math.abs(q.x - j.x) < 2 * T && e.teclas(q.id) & tira);
  for (let k = Math.max(0, faltan); k < 8; k++) e.tareas.delete(TAREA + k);
  // Cada uno a un lugar según el orden en que ya están: así no se cruzan.
  const fila = [...Array(Math.max(0, faltan)).keys()].map((k) => m.jugadores.find((q) => q.id === e.tareas.get(TAREA + k))).filter((q): q is Jugador => !!q).sort((p, q) => q.x - p.x || q.id - p.id);
  for (let k = 0; k < faltan; k++) {
    const quienes = suyos.filter((q) => vivo(q) && !q.en && q.id !== m.farol.de && q.id !== e.tareas.get('campana-busca') && !tiene(q, k)).sort((p, q) => (solo ? p.x - q.x : Math.abs(p.x - medio) - Math.abs(q.x - medio)) || p.id - q.id);
    if (!e.toma(TAREA + k, j, quienes)) continue;
    // Ya entraron todos: nadie se mueve para acomodarse mejor.
    if (!estorba && !e.empuja(m, j) && fila.length >= faltan && fila.every((q) => q.piso && pesa(m, q, e, b) && !gente.some((p) => e.quieto(p) < 60 && e.sobre(m, q) === p))) return 0;
    // Del lado de la lámpara, para que por atrás todavía entre alguien.
    const corre = m.farol.x > medio && !suyos.some((q) => q.x > medio) ? Math.max(0, lugares.length - fila.length) : 0, x = lugares[corre + Math.max(0, fila.indexOf(j))] ?? medio - 6;
    return !estorba && !pisa(j, b) && e.sobre(m, j) && pesa(m, j, e, b) ? 0 : j.piso && e.sobre(m, j) ? e.despejar(m, j) : trepa(m, j, b, x) ?? (llega ? llega(m, j, x) : e.pasar(m, j, x));
  }
  if (solo) for (const [k, id] of e.tareas) if (/^campana\d/.test(k)) e.ocupados.add(id);
  return null;
}
