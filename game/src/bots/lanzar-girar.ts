// "Lanzar de cabeza": pozos que se cruzan lanzado por el piso o por el techo. Los bots van por donde va la persona, y no usan la mano hasta que ella mostró para qué sirve.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, pasar, pulso } from './andar';
import { ACCION, acompana, BAJAR, DER, Equipo, IZQ, Juega, SALTAR, T, vivo } from './equipo';
import { colgado } from './techo';

/** Cada orilla, en píxeles, y por dónde se sale de ella lanzado: 1 por el piso, -1 por el techo. */
export interface Orilla { a: number; b: number; s: 1 | -1 }
export const ORILLAS: Orilla[] = ([[0, 32, 1], [38, 52, -1], [58, 76, -1], [82, 102, 1], [108, 152, 1]] as [number, number, 1 | -1][]).map(([a, b, s]) => ({ a: a * T, b: b * T, s }));
export const FIN = ORILLAS.length - 1;
/** El pozo de la primera orilla, que se pasa caminando por el techo, y dónde se cuelga el que sostiene el puente. */
export const POZO = { a: 14 * T, b: 20 * T }, CUELGA = 101 * T + 6;
export const orilla = (j: Jugador) => ORILLAS.findIndex((q) => j.x + j.w > q.a && j.x < q.b);
export const libres = (m: Mundo) => m.jugadores.filter((q) => vivo(q) && !q.en);
export const guardado = (m: Mundo, j: Jugador) => m.jugadores.find((q) => q.en === j.id);
/** Entre dónde se puede estar parado en su orilla, según si va por el piso o por el techo. Debajo de la compuerta cerrada no se puede saltar. */
export const firme = (m: Mundo, j: Jugador, k: number): [number, number] => [k === 3 && j.s > 0 ? 90 * T : k === 1 && j.s < 0 ? 40 * T : k === 2 && !m.botones[1].activo ? 60 * T : ORILLAS[k].a, k === FIN && j.s < 0 ? 118 * T : ORILLAS[k].b];
/** ¿Falta alguien por llegar a la orilla `k`? */
export const faltan = (m: Mundo, k: number) => m.jugadores.some((q) => !q.dentro && (q.muerto || (!q.en && q.x < (k ? ORILLAS[k].a - q.w : POZO.b))));
const mismo = (p: Jugador, q: Jugador) => p.s === q.s && Math.abs(p.y - q.y) < 13;
/** Parado sobre otro, también de cabeza. */
export const montado = (m: Mundo, j: Jugador) => m.jugadores.find((q) => q !== j && vivo(q) && !q.en && j.piso && (j.s > 0 ? j.y + j.h === q.y : j.y === q.y + q.h) && j.x < q.x + q.w && q.x < j.x + j.w);
/** Uno cae para arriba y el otro para abajo, y se frenan entre ellos: se corre el del techo y el otro lo espera. */
export const loEspera = (m: Mundo, j: Jugador): boolean => { if (j.s < 0 || !j.piso) return false; const q = libres(m).find((p) => p !== j && p.s < 0 && p.piso && p.y === j.y + j.h && j.x < p.x + p.w && p.x < j.x + j.w); return !!q && !libres(m).some((p) => p !== j && p !== q && p.y === j.y + j.h && j.x < p.x + p.w && p.x < j.x + j.w); };
/** ¿Hay lugar donde cae el que se lanza, y nadie en el aire? */
export const cabe = (m: Mundo, j: Jugador, k: number) => !!ORILLAS[k + 1] && !m.jugadores.some((q) => q.tiro)
  && libres(m).every((q) => q === j || !mismo(q, j) || q.x + q.w <= j.x || q.x > ORILLAS[k + 1].a + 28);
/** Parado en el borde, por donde se sale, para que lo lancen o lo traigan. */
export const alBorde = (q: Jugador, k: number) => !!q.piso && !q.tiro && q.x > ORILLAS[k].b - 24 && q.s === ORILLAS[k].s;
/** Hacia dónde iba cada uno, para seguir en el aire. */
const destino = new WeakMap<Jugador, { x: number; s: number }>();
export const rumbo = (j: Jugador, x: number): number => { destino.set(j, { x, s: j.s }); return j.x < x ? DER : IZQ; };
export const enElAire = (j: Jugador): number => { const d = destino.get(j); return d && d.s === j.s ? hacia(j, d.x, 2) : 0; };
/** Colgado justo donde vuelve a caer uno que murió, no lo deja aparecer: dónde se corre. */
export const estorba = (m: Mundo, j: Jugador, x = j.x): number | null => { const p = j.s < 0 && m.jugadores.some((q) => q.muerto) && m.postas.find((q) => Math.abs(q.x + 2 - x) < 15); return p ? p.x + 34 : null; };
/** Camina por el piso o por el techo, por encima de los demás. */
export const camina = (m: Mundo, j: Jugador, a: number, margen = 2, x = estorba(m, j, a) ?? a): number => (destino.set(j, { x, s: j.s }), Math.abs(j.x - x) <= margen ? 0 : j.s < 0 ? colgado(m, j, x, margen) : pasar(m, j, x));
/** Va hasta `x` y se queda mirando hacia `s`. */
export const mira = (m: Mundo, j: Jugador, x: number, s: 1 | -1): number => (Math.abs(j.x - x) > 5 ? camina(m, j, x) : j.dir !== s ? (s > 0 ? DER : IZQ) : 0);
export const mirando = (j: Jugador, x: number, s: 1 | -1) => !!j.piso && Math.abs(j.x - x) <= 6 && j.dir === s;
/** ¿Tiene a alguien al alcance de la mano hacia `d`? */
export const enfrente = (m: Mundo, j: Jugador, d: number, mas = 4) => libres(m).some((q) => q !== j && (q.x - j.x) * d >= 0 && (q.x - j.x) * d <= 8 * T + mas && Math.abs(q.y - j.y) < 14);
/** Se da vuelta sin nadie enfrente, porque si no Acción lo atrae: de a uno, desde las puntas. */
export const girar = (m: Mundo, j: Jugador, s: 1 | -1, accion = pulso(m, ACCION)): number => {
  if (j.s === s || !j.piso) return 0;
  if (!enfrente(m, j, j.dir)) return accion;
  return enfrente(m, j, -j.dir, 12) ? 0 : j.dir > 0 ? IZQ : DER;
};
/** ¿Hay techo y piso acá, para darse vuelta? */
export const daVuelta = (m: Mundo, j: Jugador, aire = enfrente(m, j, j.dir) ? 8 : 2) => [j.x - aire, j.x + j.w + aire - 1].every((x) => { const c = Math.floor(x / T); return m.nivel.mapa[0][c] === '#' && m.nivel.mapa[10][c] === '#'; }) && !m.compuertas.some((d) => !d.abierta && d.x < j.x + j.w + 2 && j.x - 2 < d.x + d.w);
/** Se baja de quien lo trajo, y en el aire va para adentro. */
export const sale = (m: Mundo, j: Jugador): number => { const k = orilla(j); destino.set(j, { x: k > 0 ? Math.max(j.x, ORILLAS[k].a + 3 * T) : j.x, s: j.s }); return pulso(m, BAJAR); };
/** Lo acaban de traer, o lo agarraron sin querer donde no se lanza. */
export const llego = (m: Mundo, j: Jugador) => { const q = m.jugadores.find((p) => p.id === j.en)!, k = orilla(q); return k >= 0 && !!q.piso && (k >= 3 || q.s !== ORILLAS[k].s || (k > 0 && q.x < ORILLAS[k].a + 60)) && !m.brotes.some((b) => b.trae === j.id); };

/** Pasos quieta para entender que espera que la lancen, que la traigan o que le sostengan el puente. */
const PIDE = 50, LISTA = 12, SOSTIENE = 30, CAMBIA = 15;
/** Por dónde va la persona en cada orilla, y desde cuándo parece lo contrario. */
const lados = new WeakMap<Equipo, Map<number, { s: number; duda: number }>>();
const porDonde = (m: Mundo, e: Equipo, k: number, s: number): number => {
  if (!lados.has(e)) lados.set(e, new Map());
  const v = lados.get(e)!, p = v.get(k) ?? { s, duda: m.tick };
  v.set(k, p);
  if (p.s === s) p.duda = m.tick; else if (m.tick - p.duda > CAMBIA) { p.s = s; p.duda = m.tick; }
  return p.s;
};

/** Se baja de quien pisa, para el lado que tenga lugar más cerca. */
const baja = (m: Mundo, j: Jugador, q: Jugador, k: number): number => {
  // Arriba del pozo del principio no se queda.
  const [desde, b] = firme(m, j, k), a = !k && j.s < 0 ? POZO.b : desde;
  const tapado = (x: number) => x < a + 2 || x > b - 14 || libres(m).some((p) => p !== j && (Math.abs(p.y - q.y) < 13 || Math.abs(p.y - j.y) < 13) && Math.abs(p.x - x) < 12);
  for (let d = 0; d < 9 * T; d++) for (const s of [1, -1]) if (!tapado(j.x + s * d)) return camina(m, j, j.x + s * (d + 4));
  return camina(m, j, (a + b) / 2);
};

/** Con alguien sin cruzar no salta delante del portal, que es como se entra: lo dejaría solo. */
export const sinEntrar = (m: Mundo, j: Jugador, pide: number): number => ((m.abierto || m.farol.de === j.id) && Math.abs(j.x - m.portal.x) < 20 && libres(m).some((q) => orilla(q) < FIN) ? pide & ~SALTAR : pide);
export const lanzaYGira: Juega = (m, j, e) => { const pide = porOrillas(m, j, e); return libres(m).filter((q) => e.esBot(q) && orilla(q) === FIN).length > 1 ? pide : sinEntrar(m, j, pide); };
const porOrillas: Juega = (m, j, e) => {
  if (j.en) {
    const q = m.jugadores.find((p) => p.id === j.en)!, k = orilla(q);
    if (llego(m, j)) return sale(m, j);
    // Lo agarraron sin querer, lejos de donde se lanza.
    return q.piso && k >= 0 && q.x < ORILLAS[k].b - 40 && (e.esBot(q) || e.quieto(q) > 120) ? sale(m, j) : 0;
  }
  if (j.tiro) return 0;
  const k = orilla(j), isla = ORILLAS[k], [cuelga, boton] = m.botones;
  // Arriba de un puente sigue; cayendo, no hay nada que hacer.
  if (!isla) return j.piso ? camina(m, j, j.x > ORILLAS[2].a ? 110 * T : e.tareas.get('vuelve') === j.id ? 46 * T : 60 * T) : enElAire(j);
  // Cruzaron todos: al portal.
  if (k === FIN && j.s > 0 && !faltan(m, FIN) && m.jugadores.every((q) => !q.en)) return acompana(m, j, e);
  const gente = e.gente(m).filter((q) => !q.en), aca = libres(m).filter((q) => orilla(q) === k).sort((p, q) => q.x - p.x || p.id - q.id);
  const suya = gente.filter((q) => orilla(q) === k).sort((p, q) => q.x - p.x), adelante = gente.some((q) => orilla(q) > k), guia = suya[0];
  const bots = aca.filter((q) => e.esBot(q)), i = bots.indexOf(j), borde = isla.b - 14, cruza = isla.s;
  // Lo trajo, o lo agarró sin querer donde no se lanza: espera a que se baje.
  if (guardado(m, j) && (k >= 3 || j.s !== cruza)) return 0;
  if (guardado(m, j)) return mirando(j, borde, 1) ? (cabe(m, j, k) ? pulso(m, ACCION) : 0) : mira(m, j, borde, 1);
  const pisa = montado(m, j);
  // A una persona se le corre él.
  if (pisa && e.esBot(pisa) && loEspera(m, j)) return 0;
  const corre = estorba(m, j);
  if (corre) return camina(m, j, corre);
  // Con una persona de cada lado no se puede dar vuelta: el de más atrás pasa para atrás de todos.
  const enFila = aca.filter((q) => mismo(q, j) || Math.abs(q.y - j.y) < 14), ultima = enFila[enFila.length - 1];
  const encerrado = enfrente(m, j, j.dir) && enfrente(m, j, -j.dir, 12) && !e.esBot(ultima) && !enFila.some((q) => q.x < j.x && e.esBot(q)) && ultima.x > isla.a + 2 * T;
  const vuelta = (s: number, x: number) => (j.s === s ? null : daVuelta(m, j) && !encerrado ? girar(m, j, s as 1 | -1) : camina(m, j, encerrado ? ultima.x - 20 : x));
  const alTecho = !k && j.x < POZO.b && gente.some((q) => q.x > POZO.a - 4);
  if (pisa && !alTecho) {
    // Ya van todos por abajo: se da vuelta desde ahí.
    const cae = k === 3 && j.s < 0 && pisa.s < 0 && suya.some((q) => q.s < 0 && q.x > cuelga.x - 2 * T) ? vuelta(1, 95 * T) : 0;
    // Si otro se está bajando para acá, lo espera.
    const choca = bots.some((q) => q.id < j.id && mismo(q, j) && Math.abs(q.x - j.x) < 18 && montado(m, q));
    return cae || (choca && m.tick % 90 < 60 ? 0 : baja(m, j, pisa, k));
  }
  // Al principio, por el piso, lo lleva `seguir`, también en el aire.
  if (!j.piso && (k || j.s < 0 || j.x > POZO.a)) return enElAire(j);
  // Con una persona parada encima no se mueve.
  if (!pisa && gente.some((q) => montado(m, q) === j)) return 0;
  const fila = (x: number, n = i) => camina(m, j, e.lugarLibre(m, x, n, 14), 4);

  // ---------- Al principio: por el techo, por arriba del pozo ----------
  if (!k && j.x < POZO.b) {
    const pasaron = alTecho, arriba = suya.some((q) => q.x < POZO.b && q.s < 0);
    if (j.s > 0) return pasaron || (arriba && porDonde(m, e, -1, -1) < 0) ? vuelta(-1, 10 * T)! : e.seguir(m, j, 0, POZO.a - 40, POZO.a - 40);
    return pasaron ? fila(25.5 * T, bots.filter((q) => q.s < 0 && q.x > j.x).length) || (pisa ? baja(m, j, pisa, k) : 0) : 0;
  }

  // ---------- Los que faltan de la orilla anterior ----------
  const antes = k ? libres(m).filter((q) => orilla(q) === k - 1) : [], lejos = m.jugadores.some((q) => q.muerto) || (k > 1 && faltan(m, k - 1));
  if ((k === 1 || k === 3) && antes.length === 1 && !lejos && e.mano) {
    const [q] = antes, llega = ORILLAS[k - 1].s, trae = bots.filter((p) => p.s === llega).pop() ?? bots[bots.length - 1];
    if (trae === j && !guardado(m, q) && !m.jugadores.some((p) => p.tiro)) {
      const lista = alBorde(q, k - 1) && (e.esBot(q) || (e.quieto(q) > LISTA && q.dir > 0));
      const va = vuelta(llega, isla.a + 3 * T);
      return va ?? (mirando(j, isla.a + 5, -1) ? (lista ? pulso(m, ACCION) : 0) : lista || Math.abs(j.x - isla.a) < 26 ? mira(m, j, isla.a + 5, -1) : 0);
    }
  }

  // ---------- El puente que alguien sostiene colgado ----------
  if (k === 3 && !faltan(m, 3)) {
    const sostiene = suya.some((q) => q.s < 0 && q.x > cuelga.x - 2 * T), firme = m.puentes.every((p) => p.firme) && cuelga.activo;
    const pide = suya.some((q) => q.s > 0 && q.x > cuelga.x - 8 && e.quieto(q) > SOSTIENE);
    if (sostiene) e.tareas.delete('cuelga');
    else if ((pide || e.tareas.has('cuelga')) && e.toma('cuelga', j, [...bots].reverse())) return vuelta(-1, 96 * T) ?? camina(m, j, CUELGA);
    if (adelante || sostiene || e.tareas.has('cuelga')) {
      const va = vuelta(1, 95 * T);
      if (va !== null) return va;
      return firme && (adelante || sostiene) ? camina(m, j, 110 * T) : fila(98 * T, bots.filter((q) => q.id !== e.tareas.get('cuelga')).indexOf(j));
    }
    const s = guia ? porDonde(m, e, k, guia.x > 90 * T ? guia.s : -1) : j.s;
    if (guia && guia.x < 90 * T) return 0;
    return vuelta(s, 93 * T) ?? fila(Math.min(98 * T, guia ? guia.x - 16 : 98 * T));
  }
  if (k === FIN) {
    const u = libres(m).filter((q) => q !== j && orilla(q) < FIN);
    // Quedó una persona colgada del botón, o un bot y las personas ya entraron: lo traen por el techo.
    if (u.length === 1 && u[0].s < 0 && (e.esBot(u[0]) ? !gente.length : e.quieto(u[0]) > LISTA) && !m.jugadores.some((q) => q.muerto) && bots[bots.length - 1] === j) {
      const x = 108 * T + 7;
      return vuelta(-1, 111 * T) ?? (mirando(j, x, -1) ? pulso(m, ACCION) : mira(m, j, x, -1));
    }
    const abajo = vuelta(1, 112 * T);
    if (abajo !== null) return abajo;
    return fila(122.5 * T);
  }

  // ---------- Cada pozo que se cruza lanzado ----------
  // Cruzó primero y no hay ninguna persona de este lado: baja y prende el puente.
  if (k === 2 && !boton.activo && !guia && e.toma('prende', j, bots)) return vuelta(1, 62 * T) ?? camina(m, j, boton.x + 8);
  // Quedó alguien al principio, y por el puente se puede volver: va uno a buscarlo.
  const solo = libres(m).some((q) => !orilla(q)) && boton.activo && !libres(m).some((q) => orilla(q) === 1 && e.tareas.get('vuelve') !== q.id);
  if (!solo) e.tareas.delete('vuelve'); else if (k === 2 && e.toma('vuelve', j, bots.slice(-1))) return vuelta(1, 62 * T) ?? camina(m, j, 46 * T);
  if (k === 1 && boton.activo && libres(m).some((q) => !orilla(q))) return vuelta(1, 46 * T) ?? fila(47 * T);
  if (k === 1 && boton.activo) {
    const va = vuelta(1, 46 * T);
    if (va !== null) return va;
    return guia && !adelante ? fila(Math.min(guia.x - 16, borde)) : camina(m, j, 61 * T);
  }
  if (k === 3) return fila(j.s < 0 ? 89 * T : 98 * T);
  const s = guia ? porDonde(m, e, k, guia.s) : adelante ? cruza : j.s, gira = vuelta(s, k ? (isla.a + isla.b) / 2 : 24 * T);
  // Con gente de los dos lados no se da vuelta: mientras, le hace lugar al que viene por arriba del pozo.
  if (gira !== null && (gira || k || !faltan(m, 0))) return gira;
  const listo = e.mano && !faltan(m, k) && !libres(m).some((q) => orilla(q) === k + 1 && q.tiro) && j.s === cruza;
  if (listo && guia) {
    const q = suya.find((p) => p.piso && p.x > isla.b - 3 * T && p.s === cruza && p.dir > 0 && e.quieto(p) > PIDE);
    // Se lo pide: la lanza el que tiene justo atrás.
    if (q && !aca.some((p) => guardado(m, p)) && !m.brotes.length && aca.filter((p) => mismo(p, q) && p.x < q.x)[0] === j) return j.x < q.x - 6 * T ? camina(m, j, q.x - 60) : j.dir < 0 ? DER : pulso(m, ACCION);
  }
  if (listo && !guia && adelante && i === 0) {
    const otro = bots[1];
    return !otro || !mismo(otro, j) || Math.abs(otro.x - borde) > 7 * T ? mira(m, j, borde, otro ? -1 : 1) : mirando(j, borde, -1) ? (cabe(m, j, k) ? pulso(m, ACCION) : 0) : mira(m, j, borde, -1);
  }
  // Atrás de la persona; el borde es de ella.
  return fila(!guia && adelante && !faltan(m, k) ? borde - 2 : Math.min(borde - 3.5 * T, guia && !k && guia.s < 0 ? Math.max(25 * T, POZO.b + 8 + 14 * (bots.length - 1)) : borde));
};
