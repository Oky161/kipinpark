// Planes de bots de los dos últimos jefes: Doble Cara y El Tragón.
import { ACCION, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { PELOTA } from '../../game/src/sim/constantes';
import { Bot, conducir, fin, hacia, pasar, patear, Planes, pulso } from '../bots';
import { aplastar, caen, esquivar, reunirse } from './jefes';

/** Qué parte del piso o del techo quema el ataque de ahora, o el que sigue si ya le dieron. */
const quema = (m: Mundo, s: number): Mundo['rayos'] => {
  const q = m.jefe!, { patron } = q.datos.fases[q.fase - 1], a = patron[(q.turno + +(q.estado === 'mareado')) % patron.length];
  return a?.tipo === 'flota' && a.canal ? m.rayos.filter((r) => r.canal === a.canal && (r.y > q.y) === s > 0) : [];
};
const todo = (m: Mundo, s: number) => quema(m, s).reduce((t, r) => t + r.w, 0) > 20 * T;
/** De qué lado del jefe conviene estar: -1, izquierda; 1, derecha; 0, da igual. */
const sano = (m: Mundo, s: number) => { const r = todo(m, s) ? [] : quema(m, s); return r.length ? (r[0].x > 0 ? -1 : 1) : 0; };
/** Se reparten entre piso y techo, se ponen frente a cada cara y giran todos a la vez. Después del golpe cada grupo quedó del otro lado. */
export const doble: Bot = (m, j) => {
  const q = m.jefe!, n = m.jugadores.length, a = q.datos.fases[q.fase - 1].patron[0];
  if (q.pausa) return 0;
  // Hasta dónde puede llegar flotando: más afuera se cruza sin tocarlo.
  const va = a?.tipo === 'flota' ? a.mueve * T : 0, izq = q.cero - va - 22, der = q.cero + q.w + va + 10;
  // Ya le pegaron: unos se bajan por la izquierda y otros por la derecha, bien lejos, para dejar lugar a los que siguen.
  if (!j.piso) {
    if (!q.caras.has(j.id) || j.x < q.x - 74 || j.x > q.x + q.w + 62) return 0;
    return hacia(j, (sano(m, -j.s) || sano(m, j.s) || -j.s) < 0 ? 0 : 999);
  }
  // En orden desde el borde que les queda más cerca: los primeros son los que sobran y cruzan por ahí.
  const fila = (s: number) => m.jugadores.filter((p) => p.s === s).sort((b, c) => b.x - c.x || b.id - c.id);
  const lado = fila(j.s), medio = Math.round(q.x + q.w / 2), c = q.cero + q.w / 2 - 6;
  const e = lado.reduce((t, p) => t + p.x - c, 0) < 0 ? -1 : 1, k = e < 0 ? lado.indexOf(j) : lado.length - 1 - lado.indexOf(j);
  const sobran = todo(m, j.s) ? lado.length : lado.length - Math.ceil(n / 2);
  if (k < sobran) {
    const x = e < 0 ? izq - 2 - (sobran - 1 - k) * 13 : der + 2 + (sobran - 1 - k) * 13;
    if (Math.abs(j.x - x) > 2) return hacia(j, x);
    return !todo(m, -j.s) && sano(m, -j.s) * e >= 0 ? pulso(m, ACCION) : 0;
  }
  const lugar = (p: Jugador): number => {
    const f = fila(p.s), i = f.indexOf(p), s = sano(m, p.s);
    return s < 0 ? medio - (f.length - i) * 12 : s > 0 ? medio + i * 12 : medio + i * 13 - Math.round(f.length * 6.5);
  };
  // Todos o ninguno: la misma cuenta para los dos grupos.
  const mitad = Math.ceil(n / 2), listos = lado.length < n && lado.length <= mitad && n - lado.length <= mitad && q.estado !== 'mareado'
    && !todo(m, 1) && !todo(m, -1) && m.jugadores.every((p) => p.piso && Math.abs(p.x - lugar(p)) < 5);
  return listos ? pulso(m, ACCION) : hacia(j, lugar(j));
};

const ataque = (m: Mundo): string => { const q = m.jefe!, { patron } = q.datos.fases[q.fase - 1]; return q.estado === 'mareado' ? '' : patron[q.turno % patron.length].tipo; };

/** Fase 1: esperan detrás de la caja y, cuando abre la boca, la empujan todos juntos. */
const caja: Bot = (m, j) => {
  const q = m.jefe!, b = m.bloques[0], fila = [...m.jugadores].sort((a, c) => a.x - c.x || a.id - c.id), borde = b.x + b.w;
  const falta = b.x - q.x - q.w, empuja = ataque(m) === 'aspira' && (q.estado === 'ataca' ? q.t > falta + 20 : q.estado === 'avisa' && q.t < falta - 10);
  // Recién tragada vuelve del cielo: esperan que caiga y la saltan.
  if (b.y + b.h !== q.base && j.x < borde) return j.x + j.w > b.x - 4 ? IZQ : 0;
  if (j.x < borde) return pasar(m, j, borde + 8);
  if (empuja && b.y + b.h === q.base) return IZQ;
  const cerca = m.bichos.filter((p) => !p.vuelo).sort((a, c) => Math.abs(a.x - j.x) - Math.abs(c.x - j.x))[0];
  if (cerca && (Math.abs(cerca.x - j.x) < 34 || m.jugadores.every((p) => Math.abs(p.x - cerca.x) >= Math.abs(j.x - cerca.x)))) return aplastar(m, j, cerca);
  const cae = m.bichos.map((p) => p.vuelo?.x1).find((x) => x !== undefined && Math.abs(x - j.x) < 24);
  if (cae !== undefined) return pasar(m, j, j.x + (j.x >= cae ? 40 : -40));
  let x = borde + 6 + fila.indexOf(j) * 13;
  while (caen(m).some((c) => Math.abs(c - x) < 24)) x += 6;
  return hacia(j, x);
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
const pelota: Bot = (m, j) => {
  const q = m.jefe!, piso = q.base - j.h, pared = q.x + q.w, escudo = m.escudos.find((e) => e.de === j.id);
  if (!j.piso && j.y < 3 * T) return 0;
  const alto = m.tiros.some((t) => t.y < q.base - T && t.x < j.x + 20 && j.x - t.x < 110) || (ataque(m) === 'dispara' && q.estado === 'ataca' && j.x < pared + 90);
  const sin = (e: number): number => (alto ? e & ~SALTAR : esquivar(m, j, e));
  // La que quedó en el rincón la saca él, mientras no hay tiros.
  if (escudo && !m.tiros.length && ataque(m) !== 'dispara' && m.pelotas.some((p) => p.x > j.x && p.x < pared + 44 && p.y + 10 > q.base - 8)) return DER;
  if (escudo) { const r = m.escudos.filter((e) => e.de && e.de < j.id).length; return j.x > pared + 6 + r * 14 ? sin(pasar(m, j, pared + 4 + r * 14)) : j.x < pared ? DER : j.dir > 0 ? IZQ : 0; }
  // Arriba de otro queda a la altura de los tiros: se baja.
  if (j.piso && j.y < piso) return j.x < pared + 60 ? DER : m.tick % 160 < 80 ? DER : IZQ;
  const libres = m.jugadores.filter((p) => !m.escudos.some((e) => e.de === p.id)), van = new Map<number, number>();
  m.pelotas.forEach((p, k) => {
    const { de } = q.pelotas.get(p) ?? { de: new Set<number>() }, lejos = (o: Jugador): number => Math.abs(o.x - p.x) + (de.size < q.pide && de.has(o.id) ? 200 : 0);
    const [o] = libres.filter((l) => !van.has(l.id)).sort((a, b) => lejos(a) - lejos(b));
    if (o) van.set(o.id, k);
  });
  const k = van.get(j.id), suelto = m.escudos.find((e) => !e.de);
  if (suelto && k === undefined) return sin(pasar(m, j, suelto.x));
  if (k === undefined) return sin(hacia(j, 22 * T - libres.indexOf(j) * 13));
  const p = m.pelotas[k], cp = p.x + 5, cj = j.x + j.w / 2, de = q.pelotas.get(p)?.de ?? new Set<number>(), falta = de.size < q.pide;
  // Si él ya la tocó y falta otro, se la manda a quien está contra la pared.
  const pasa = falta && de.has(j.id);
  if (p.y + 10 > q.base - 8 && Math.abs(p.vy) < 1) {
    // Ya la tocaron los que hacían falta: la deja quieta hasta que abre.
    if (!falta && !(ataque(m) === 'aspira' && q.estado === 'ataca' && q.t > 60)) return sin(j.x < p.x + 8 ? patear(m, j, p, -1) : hacia(j, p.x + 26));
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

/** Fase 3: uno se pone el casco, otro lo lanza desde la tarima; rompe los dientes y vuelve caminando por la lengua. */
const lengua: Bot = (m, j, i) => {
  const q = m.jefe!, casco = m.jugadores.find((p) => m.poder(p) === 'romper'), tarima = 8 * T - j.h, peldano = 9 * T - j.h;
  const tira = m.jugadores.find((p) => p !== (casco ?? m.jugadores[0]))!, tiran = m.tiros.some((t) => t.x < j.x + j.w) || (ataque(m) === 'dispara' && (q.estado !== 'normal' || q.t < 90));
  if (j.en) return 0;
  /** Sube por el peldaño y se para en `x` de la tarima. */
  const subir = (x: number): number => {
    if (j.y > peldano) return Math.abs(j.x - 20 * T) > 6 ? pasar(m, j, 20 * T) : pulso(m, SALTAR);
    if (j.y > tarima && j.piso) return tiran ? hacia(j, 19 * T + 4 + (j === tira ? 0 : 20)) : j.x > 19 * T + 6 ? IZQ : SALTAR | IZQ;
    return tiran ? DER : j.piso && j.y === tarima ? hacia(j, x) : IZQ;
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
  if (!casco && i === 0) return pasar(m, j, m.poderes[0].x);
  if (j === tira) {
    if (m.jugadores.some((p) => p.en === j.id)) return j.x > 15 * T - 6 ? IZQ : j.dir > 0 ? IZQ : pulso(m, ACCION);
    if (casco && casco.x < 12 * T && !tiran) return subir(16 * T);
    if (casco && casco.piso && casco.y === j.y && j.y === tarima && casco.x > j.x) return j.dir < 0 ? DER : pulso(m, ACCION);
    return tiran && j.piso && j.y === tarima ? DER : subir(15 * T + 4);
  }
  // Quien va a la tarima pasa primero: si saltaran los dos a la vez se chocarían siempre.
  if (Math.abs(tira.x - j.x) < 24 && tira.y > tarima) return 0;
  return pasar(m, j, i < 5 ? 402 - (i - 2) * 13 : 11 * T + (i - 5) * 13);
};
export const tragon: Bot = (m, j, i) => (m.jefe!.pausa ? reunirse(m, j, i) : [caja, pelota, lengua][m.jefe!.fase - 1](m, j, i));

const planes: Planes = {
  '117-el-tragon': [{ bot: tragon, hasta: (m) => m.jefe!.vencido }, fin],
  '93-doble-cara': [{ bot: doble, hasta: (m) => m.jefe!.vencido },
    { bot: (m, j) => (j.s < 0 && j.piso ? pulso(m, ACCION) : 0), hasta: (m) => m.jugadores.every((j) => j.s > 0 && j.piso) }, fin],
};
export default planes;
