// "El Tragón": los bots empujan la caja cuando la persona empuja, tapan los tiros y devuelven las pelotas que ella tocó, y en los dientes hacen el papel que ella no eligió. Cuándo le pegan lo decide ella.
import { PELOTA } from '../sim/constantes';
import { ACCION, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../sim/mundo';
import { conducir, hacia, pasar, patear, pulso } from './andar';
import { Equipo, vivo } from './equipo';
import { aplastar, caen } from './rodador';

/** Quien está del lado al que va se corre o lo salta: de a uno, para no saltar los dos. */
const esquivar = (m: Mundo, j: Jugador, e: number): number => {
  const s = e & DER ? 1 : e & IZQ ? -1 : 0;
  const turno = (q: Jugador): boolean => !q.andando || q.dir === s || (m.tick % 80 < 40) === j.id < q.id;
  return m.jugadores.some((q) => q !== j && q.piso && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 17 && Math.abs(q.y - j.y) < 12 && turno(q)) ? e | pulso(m, SALTAR) : e;
};
/** Entre dos fases, en fila donde empezaron. */
const reunirse = (m: Mundo, j: Jugador): number => hacia(j, m.inicio.x + [...m.jugadores].sort((a, b) => a.x - b.x || a.id - b.id).indexOf(j) * 13, 2);
const ataque = (m: Mundo): string => { const q = m.jefe!, { patron } = q.datos.fases[q.fase - 1]; return q.estado === 'mareado' ? '' : patron[q.turno % patron.length].tipo; };

/** Fase 1: esperan detrás de la caja y, cuando abre la boca, la empujan todos juntos. */
const caja = (m: Mundo, j: Jugador, e?: Equipo): number => {
  const q = m.jefe!, b = m.bloques[0], fila = [...m.jugadores].sort((a, c) => a.x - c.x || a.id - c.id), borde = b.x + b.w;
  const falta = b.x - q.x - q.w, empuja = ataque(m) === 'aspira' && (q.estado === 'ataca' ? q.t > falta + 20 : q.estado === 'avisa' && q.t < falta - 10);
  // Recién tragada vuelve del cielo: esperan que caiga y la saltan.
  if (b.y + b.h !== q.base && j.x < borde) return j.x + j.w > b.x - 4 ? IZQ : 0;
  // Arriba de otro no empuja: sigue caminando por arriba hasta el final de la fila.
  if (e && j.piso && e.sobre(m, j)) return DER;
  if (j.x < borde) return pasar(m, j, borde + 8);
  // Los bots empujan mientras empuja una persona, y con la boca cerrada también: es ella la que sabe cuándo.
  const empujan = e ? e.gente(m).some((p) => p.x - borde < 13 * fila.length + 4 && p.x >= borde - 2 && e.teclas(p.id) & IZQ) : empuja;
  if (empujan && b.y + b.h === q.base) return IZQ;
  const cerca = m.bichos.filter((p) => !p.vuelo).sort((a, c) => Math.abs(a.x - j.x) - Math.abs(c.x - j.x))[0];
  if (cerca && (Math.abs(cerca.x - j.x) < 34 || m.jugadores.every((p) => Math.abs(p.x - cerca.x) >= Math.abs(j.x - cerca.x)))) return aplastar(m, j, cerca);
  const cae = m.bichos.map((p) => p.vuelo?.x1).find((x) => x !== undefined && Math.abs(x - j.x) < 24);
  if (cae !== undefined) return pasar(m, j, j.x + (j.x >= cae ? 40 : -40));
  let x = borde + 6 + fila.indexOf(j) * 13;
  while (caen(m).some((c) => Math.abs(c - x) < 24)) x += 6;
  // Mientras aspira, los bots no se acomodan por poco: si no, irían y vendrían todo el tiempo.
  return hacia(j, x, e && ataque(m) === 'aspira' && q.estado !== 'normal' ? 14 : 1);
};

/** ¿Una pelota que sale así le entra en la boca? */
const entra = (m: Mundo, p: { x: number; y: number }, vx: number, vy: number): boolean => {
  const q = m.jefe!, { alto, mide } = q.datos.fases[1].boca!, piso = q.base - alto * T;
  if (ataque(m) !== 'aspira' || q.estado !== 'ataca') return false;
  for (let { x, y } = p, t = 0; t < q.t - 2 && y + 10 < q.base; t++) {
    vy += PELOTA.cae; vx -= 0.03; x += vx; y += vy;
    if (x <= q.x + q.w) return y + 5 < piso - 2 && y + 5 > piso - mide * T + 2;
  }
  return false;
};
/** Fase 2: los escudos tapan la salida de los tiros de abajo; los demás tocan las pelotas de a dos y se las cabecean a la boca abierta. */
const pelota = (m: Mundo, j: Jugador, e?: Equipo): number => {
  const q = m.jefe!, piso = q.base - j.h, pared = q.x + q.w, escudo = m.escudos.find((e) => e.de === j.id);
  if (!j.piso && j.y < 3 * T) return 0;
  const alto = m.tiros.some((t) => t.y < q.base - T && t.x < j.x + 20 && j.x - t.x < 110) || (ataque(m) === 'dispara' && q.estado === 'ataca' && j.x < pared + 90);
  const sin = (t: number): number => (alto ? t & ~SALTAR : esquivar(m, j, t));
  // La que quedó en el rincón la saca él, mientras no hay tiros.
  if (escudo && !m.tiros.length && ataque(m) !== 'dispara' && m.pelotas.some((p) => p.x > j.x && p.x < pared + 44 && p.y + 10 > q.base - 8)) return DER;
  // Si a una pelota le falta un toque y los que están sin escudo ya la tocaron, sale a dárselo mientras no hay tiros.
  const sueltos = m.jugadores.filter((p) => !m.escudos.some((s) => s.de === p.id));
  const pide = escudo && e && sueltos.length < 2 && !m.tiros.length && ataque(m) === 'aspira' && m.pelotas.find((p) => { const t = q.pelotas.get(p)?.de; return t && t.size < q.pide && !t.has(j.id) && sueltos.every((o) => t.has(o.id)); });
  if (pide) return sin(pasar(m, j, pide.x));
  if (escudo) { const r = m.escudos.filter((e) => e.de && e.de < j.id).length; return j.x > pared + 6 + r * 14 ? sin(pasar(m, j, pared + 4 + r * 14)) : j.x < pared ? DER : j.dir > 0 ? IZQ : 0; }
  // Arriba de otro queda a la altura de los tiros: se baja.
  if (j.piso && j.y < piso) return j.x < pared + 60 ? DER : m.tick % 160 < 80 ? DER : IZQ;
  // Sin nadie que tape los tiros, no se queda adelante de la boca.
  if (ataque(m) === 'dispara' && q.estado !== 'normal' && !m.escudos.some((s) => s.de) && j.x < pared + 7 * T && !m.escudos.some((s) => Math.abs(s.x - j.x) < 2 * T)) return sin(pasar(m, j, pared + 8 * T));
  const libres = m.jugadores.filter((p) => !m.escudos.some((e) => e.de === p.id)), van = new Map<number, number>();
  m.pelotas.forEach((p, k) => {
    const { de } = q.pelotas.get(p) ?? { de: new Set<number>() }, lejos = (o: Jugador): number => Math.abs(o.x - p.x) + (de.size < q.pide && de.has(o.id) ? 200 : 0);
    const [o] = libres.filter((l) => !van.has(l.id)).sort((a, b) => lejos(a) - lejos(b));
    if (o) van.set(o.id, k);
  });
  // Una pelota que ninguna persona tocó todavía no es asunto de los bots, salvo que todas estén con los escudos: ahí van a una sola.
  const suya = van.get(j.id), k = e && suya !== undefined && (suya || e.gente(m).some((p) => libres.includes(p))) && !e.gente(m).some((p) => q.pelotas.get(m.pelotas[suya])?.de.has(p.id)) ? undefined : suya, suelto = m.escudos.find((s) => !s.de);
  if (suelto && k === undefined) return sin(pasar(m, j, suelto.x));
  if (k === undefined) return sin(hacia(j, 22 * T - libres.indexOf(j) * 13));
  const p = m.pelotas[k], cp = p.x + 5, cj = j.x + j.w / 2, de = q.pelotas.get(p)?.de ?? new Set<number>(), falta = de.size < q.pide;
  // Si él ya la tocó y falta otro, se la manda a quien está contra la pared.
  const pasa = falta && de.has(j.id);
  if (p.y + 10 > q.base - 8 && Math.abs(p.vy) < 1) {
    // Ya la tocaron los que hacían falta: la deja quieta hasta que abre.
    const abierta = ataque(m) === 'aspira' && q.estado === 'ataca' && q.t > 60;
    // Lejos no llega a tiempo: la acerca mientras tiene la boca cerrada.
    if (!falta && !abierta && p.x > pared + 100 && m.escudos.every((s) => s.de)) return sin(conducir(m, j, p, -1));
    if (!falta && !abierta) return sin(j.x < p.x + 8 ? patear(m, j, p, -1) : hacia(j, p.x + 26));
    // A buena distancia de la boca la patea alta; de lejos, la acerca caminando.
    if (!falta && p.x < pared + 110 && p.x > pared + 24) return sin(patear(m, j, p, -1, true));
    return sin(pasa || p.x > pared + 60 ? conducir(m, j, p, -1) : patear(m, j, p, 1));
  }
  let { x, y, vx, vy } = p;
  while (y + 10 < piso && vx * vx < 99) { vy += PELOTA.cae; y += vy; x += vx; if (x < pared || x + 10 > 26 * T) { x -= vx; vx *= -0.7; } }
  if (Math.abs(cp - cj) < 12 && p.vy > 0 && j.y - p.y < 26 && p.y < j.y) {
    const s = pasa ? -1 : [-1, 0, 1].find((d) => entra(m, p, d * PELOTA.guia + (cp - cj) * 0.053, -PELOTA.cabeza)) ?? (cp < pared + 45 ? 1 : cp > pared + 100 ? -1 : 0);
    return s > 0 ? DER : s < 0 ? IZQ : 0;
  }
  return sin(hacia(j, x + 5 - j.w / 2, 2));
};

/** Lo que hace cada uno en la última fase. */
export type Papel = 'casco' | 'tira' | 'espera';
/** Fase 3: uno se pone el casco, otro lo lanza desde la tarima; rompe los dientes y vuelve caminando por la lengua. */
const lengua = (m: Mundo, j: Jugador, papel: Papel, quienes?: ReadonlySet<number>, accion = pulso(m, ACCION)): number => {
  const q = m.jefe!, casco = m.jugadores.find((p) => m.poder(p) === 'romper'), tarima = 8 * T - j.h, peldano = 9 * T - j.h;
  const tiran = m.tiros.some((t) => t.x < j.x + j.w) || (ataque(m) === 'dispara' && (q.estado !== 'normal' || q.t < 90));
  if (j.en) return 0;
  /** Sube por el peldaño y se para en `x` de la tarima. */
  const subir = (x: number): number => {
    if (j.y > peldano) return Math.abs(j.x - 20 * T) > 6 ? pasar(m, j, 20 * T) : pulso(m, SALTAR);
    // Si el otro le quedó del lado equivocado, lo pasa por arriba.
    const al = (x: number): number => (Math.abs(j.x - x) < 3 ? 0 : hacia(j, x) | (m.jugadores.some((p) => p !== j && !p.en && Math.abs(p.y - j.y) < 12 && (p.x - j.x) * (x - j.x) > 0 && Math.abs(p.x - j.x) < 15 && (p.x - x) * (j.x - x) > 0) ? pulso(m, SALTAR) : 0));
    if (j.y > tarima && j.piso) return tiran ? al(19 * T + 4 + (papel === 'tira' ? 0 : 20)) : j.x > 19 * T + 6 ? IZQ : SALTAR | IZQ;
    return tiran ? DER : j.piso && j.y === tarima ? al(x) : IZQ;
  };
  if (casco === j) {
    if (j.tiro) return IZQ;
    if (j.x < 11 * T) {
      const d = [...m.grietas].sort((a, b) => b.x - a.x || b.y - a.y)[0];
      if (!d || ataque(m) === 'dispara') return DER | (j.piso && j.x > m.plataformas[0].x + m.plataformas[0].w - 14 ? SALTAR : 0);
      // Los de arriba, saltando pegado al diente.
      if (d.y + d.h > j.y && d.y < j.y + j.h && j.piso) return IZQ;
      return j.piso ? hacia(j, d.x + d.w + 1) || pulso(m, SALTAR) : SALTAR | IZQ;
    }
    return tiran && j.piso && j.y === tarima ? DER : subir(17 * T);
  }
  if (papel === 'casco') return casco || !m.poderes.length ? subir(17 * T) : pasar(m, j, m.poderes[0].x);
  if (papel === 'tira') {
    if (m.jugadores.some((p) => p.en === j.id)) return j.x > 15 * T - 6 ? IZQ : j.dir > 0 ? IZQ : accion;
    if (casco?.tiro) return 0;
    if (casco && casco.x < 12 * T && !tiran) return subir(16 * T);
    if (casco && casco.piso && casco.y === j.y && j.y === tarima && casco.x > j.x) return j.dir < 0 ? DER : accion;
    return tiran && j.piso && j.y === tarima ? DER : subir(15 * T + 4);
  }
  // Abajo de la tarima, sin acercarse al casco: con tocarlo se lo pondría. En el orden en que llegaron, para no cruzarse.
  const fila = m.jugadores.filter((p) => vivo(p) && p !== casco && p.y + p.h > 9 * T && (!quienes || quienes.has(p.id))).sort((a, b) => b.x - a.x || a.id - b.id), x = 17 * T - fila.indexOf(j) * 16;
  // Quien quedó en la tarima se baja por la punta: ahí solo entran los dos que lanzan.
  if (!fila.includes(j) && j.y + j.h <= 9 * T) return j.y + j.h > 8 * T ? pasar(m, j, 14 * T) : j.x > 17 * T ? DER : IZQ;
  if (!j.piso || Math.abs(j.x - x) < 6) return j.piso ? 0 : hacia(j, x);
  // De frente contra otro se quedaría saltando a la par: el que espera se queda quieto y el otro lo pasa por arriba.
  const s = x > j.x ? 1 : -1, viene = m.jugadores.some((p) => p !== j && vivo(p) && (p.x - j.x) * s > 0 && Math.abs(p.x - j.x) < 26 && Math.abs(p.y - j.y) < 30 && (!fila.includes(p) || (p.id < j.id && p.dir === -s)));
  return viene ? 0 : pasar(m, j, x);
};
/** Un bot se pone el casco si la persona ya está arriba, en la tarima, esperando para lanzar; si es ella quien lo tiene, uno solo sube a lanzarla. */
const papel = (m: Mundo, j: Jugador, e: Equipo): Papel => {
  const casco = m.jugadores.find((p) => m.poder(p) === 'romper'), gente = e.gente(m), suyos = e.suyos(m), sube = (p: Jugador) => p.y + p.h <= 9 * T && p.x > 11 * T;
  if (casco === j) return 'casco';
  const arriba = gente.some((p) => p !== casco && sube(p));
  if (casco) return !arriba && !(e.esBot(casco) && gente.some((p) => p !== casco)) && e.toma('tira', j, suyos.filter((p) => p !== casco)) ? 'tira' : 'espera';
  return arriba && e.toma('casco', j, suyos) ? 'casco' : 'espera';
};
const ultima = (m: Mundo, j: Jugador, e: Equipo): number => {
  const rol = papel(m, j, e);
  // Arriba de otro no lo deja saltar: se baja.
  return rol === 'espera' && j.piso && e.sobre(m, j) ? e.despejar(m, j) : lengua(m, j, rol, e.bots);
};
/** Para qué lado iba cada bot, y desde cuándo. */
const iba = new WeakMap<Jugador, { s: number; desde: number }>();
/** Las pelotas cambian de dueño a cada rato: lejos de la boca y de ellas, no se da vuelta enseguida. */
const firme = (m: Mundo, j: Jugador, t: number): number => {
  const s = t & DER ? 1 : t & IZQ ? -1 : 0, era = iba.get(j);
  if (!s || era?.s === s) return t;
  if (era && m.tick - era.desde < 30 && j.x > m.jefe!.x + m.jefe!.w + 3 * T && !m.pelotas.some((p) => Math.abs(p.x - j.x) < 2 * T)) return 0;
  iba.set(j, { s, desde: m.tick });
  return t;
};
/** Lo que hace una persona que sabe; `rol`, su papel con los dientes. */
export const contraTragon = (m: Mundo, j: Jugador, rol: Papel, accion: number): number => (m.jefe!.pausa ? reunirse(m, j) : m.jefe!.fase < 2 ? caja(m, j) : m.jefe!.fase < 3 ? pelota(m, j) : lengua(m, j, rol, undefined, accion));
export const tragon = (m: Mundo, j: Jugador, e: Equipo): number => (m.jefe!.pausa ? reunirse(m, j) : m.jefe!.fase < 2 ? caja(m, j, e) : m.jefe!.fase < 3 ? firme(m, j, pelota(m, j, e)) : ultima(m, j, e));
