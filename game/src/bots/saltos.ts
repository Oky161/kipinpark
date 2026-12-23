// Partes que se resuelven saltando: semillas altas que piden un escalón, gomosos y erizos, y pisos finos que se suben de a uno.
// Como en el resto, primero va una persona o muestra lo que quiere.
import { JUNTOS } from '../sim/constantes';
import { alcanza, Jugador, Mundo } from '../sim/mundo';
import { cabe, estira } from '../sim/sistemas/camara';
import { encima, hacia, ir, lleva, montar, pasar, pulso } from './andar';
import { enFila, pies, previa, Propio } from './comun';
import { DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';

type Tramo = NonNullable<Propio['antes']>;
type Semilla = Mundo['semillas'][number];
/** Hasta dónde llega la cabeza en un salto desde el piso, en píxeles. */
const LLEGA = 38;
/** Cuánto tiene que esperar quieta una persona abajo de la semilla para que se le suban, y cuánto dura el pedido de quien salta. */
const OFRECE = 45, INTENTA = 300;
/** Hasta dónde se adelanta un bot para buscar la suya. */
const CERCA = 6 * T;

/** El piso que hay abajo de la semilla o, si está sobre un pozo, el de al lado. */
export const pisoDe = (m: Mundo, s: Semilla): number => {
  const c = Math.floor((s.x + 4) / T), mapa = m.nivel.mapa;
  for (let d = 0; d < 6; d++) for (const x of [c - d, c + d]) for (let y = Math.floor(s.y / T); y < mapa.length; y++) if (mapa[y][x] === '#') return y * T;
  return m.alto;
};
/** A dónde ir para juntar una que está a mano: sobre un pozo, del otro lado. */
export const junto = (m: Mundo, j: Jugador, s: Semilla): number => {
  const pozo = m.nivel.mapa.every((f, y) => y * T < s.y || f[Math.floor((s.x + 4) / T)] !== '#');
  return pozo ? (j.x < s.x ? s.x + 2.5 * T : s.x - 3.5 * T) : s.x - 2;
};
/** ¿Hace falta subirse a alguien para juntarla? */
export const esAlta = (m: Mundo, s: Semilla): boolean => pisoDe(m, s) - LLEGA >= s.y + s.h;
/** Dónde se planta quien hace de escalón en cada semilla. */
const plantado = new WeakMap<Semilla, number>();
/** Las que ya se pueden ir a buscar: alguna persona llegó hasta ahí. */
const aMano = new WeakSet<Semilla>();

/** Salta a juntarla desde arriba de `abajo`. */
const desde = (m: Mundo, j: Jugador, abajo: Jugador, x: number): number =>
  (encima(j, abajo) || (!j.piso && pies(j) < abajo.y) ? hacia(j, x) | (j.piso ? pulso(m, SALTAR) : 0) : montar(m, j, abajo));

/** Semillas: hace de escalón para quien salta abajo de una alta, se sube a quien espera quieto y junta las suyas. */
export const semillas: Tramo = (m, j, e) => {
  if (!m.semillas.length) return null;
  const gente = e.gente(m), libres = new Set(e.suyos(m));
  const cercano = (x: number) => [...libres].sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x) || p.id - q.id);
  let solo: number | null = null;
  for (const s of [...m.semillas].sort((p, q) => p.x - q.x)) {
    const x = s.x - 2, suelo = pisoDe(m, s), dueno = e.suyos(m).find((q) => q.id === s.de), clave = `${s.x},${s.y}`;
    const quieta = gente.find((q) => q.piso && pies(q) === suelo && Math.abs(q.x - x) < 9 && e.quieto(q) > OFRECE && e.salto(q) > 90);
    if (gente.some((q) => q.x > x - CERCA)) aMano.add(s);
    if (!esAlta(m, s)) {
      // Le deja libre el lugar al dueño, que viene a buscarla.
      if (dueno && dueno !== j && libres.has(j) && j.piso && Math.abs(j.x - x) < 28 && Math.abs(dueno.x - x) < 5 * T && aMano.has(s)) return e.sobre(m, j) ? e.despejar(m, j) : e.pasar(m, j, x + 32);
      if (!dueno || !libres.delete(dueno) || dueno !== j || !aMano.has(s)) continue;
      return j.piso && e.sobre(m, j) ? e.despejar(m, j) : junto(m, j, s) === x && Math.abs(j.x - x) < 20 ? hacia(j, x) | pulso(m, SALTAR) : e.pasar(m, j, junto(m, j, s));
    }
    if (dueno) {
      if (!aMano.has(s)) continue;
      if (!libres.delete(dueno)) continue;
      // Se sube a la persona que se ofrece o a otro bot.
      const otro = quieta ? undefined : [...libres].find((q) => e.toma(`pie${clave}`, q, cercano(x)));
      // Nadie le hace de escalón: espera al lado, salvo que lo necesiten en otra.
      if (otro) libres.delete(otro); else if (!quieta) libres.add(dueno);
      // Por arriba de los demás va derecho hasta ahí.
      if (j === otro) return j.piso && e.sobre(m, j) && Math.abs(j.x - x) < 14 ? e.despejar(m, j) : lleva(m, j) ? 0 : e.pasar(m, j, x);
      if (j !== dueno) continue;
      const abajo = quieta ?? (otro && otro.piso && pies(otro) === suelo && Math.abs(otro.x - x) < 3 ? otro : undefined);
      if (abajo) return desde(m, j, abajo, x);
      if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
      const espera = e.pasar(m, j, j.x < x ? x - 34 : x + 34);
      if (otro) return espera;
      solo = solo ?? espera;
      continue;
    }
    // Una persona salta y no llega: le falta un escalón.
    const pide = gente.filter((q) => (!s.de || s.de === q.id) && Math.abs(q.x - x) < 30 && e.salto(q) < INTENTA);
    if (pide.length) {
      const pie = [...libres].find((q) => e.toma(`pie${clave}`, q, cercano(x)));
      if (!pie) continue;
      libres.delete(pie);
      if (j !== pie) continue;
      if (lleva(m, j)) return 0;
      // Si ella está justo abajo, se planta pegado a su lado y no se corre: así tiene dónde caer.
      const abajo = pide.find((q) => q.piso && pies(q) === suelo), en = abajo && Math.abs(abajo.x - x) < 13 ? abajo.x + (abajo.x < x || (abajo.x === x && j.x > x) ? 13 : -13) : x;
      if (!plantado.has(s) || (abajo && Math.abs(plantado.get(s)! - en) > 5 && Math.abs(plantado.get(s)! - abajo.x) < 12)) plantado.set(s, en);
      return j.piso && e.sobre(m, j) ? e.despejar(m, j) : e.pasar(m, j, plantado.get(s)!);
    }
    if (quieta && !s.de) {
      const sube = [...libres].find((q) => e.toma(`sube${clave}`, q, cercano(x).filter((p) => !lleva(m, p))));
      if (sube) libres.delete(sube);
      if (j === sube) return desde(m, j, quieta, x);
    }
  }
  return solo;
};

/** Pasa por arriba de un gomoso, rebotando hasta `fin`, o de un erizo. `c`: el escalón desde donde se lo mira. */
export const brinca = (m: Mundo, j: Jugador, c: number, fin: number, rebota: boolean): number => {
  const b = m.bichos.find((q) => q.x > c * T && q.x < fin * T);
  if (j.x < c * T + 1) return pasar(m, j, c * T + 3);
  if (!b) return ir(m, j, 1);
  const d = b.x - j.x;
  // Espera a que venga, para caerle encima o del otro lado.
  if (j.x < (c + 1) * T && j.piso) return d > 22 && d < 36 && b.dir < 0 ? DER | pulso(m, SALTAR) : 0;
  if (!rebota) return ir(m, j, 1);
  const alto = pies(j) - 14;
  return SALTAR | ((j.vy < 0 && alto < 9 * T && j.x > (fin - 2.6) * T) || (alto < 7 * T - 10 && j.x > (fin - 2) * T) ? DER : hacia(j, b.x));
};
/** Pasan de a uno detrás de una persona: entran cuando el de adelante ya casi salió, y mientras tanto se acercan. */
export const corral = (c: number, fin: number, rebota: boolean): Tramo => (m, j, e) => {
  if (j.x >= fin * T) return null;
  const x = c * T, casi = (rebota ? fin : fin - 2) * T, adentro = (q: Jugador) => q !== j && vivo(q) && q.x >= x + 1 && q.x < casi;
  if (j.x < x + 1) {
    const espera = x - 5 * T;
    if (!m.abierto && !e.gente(m).some((q) => q.x > casi)) return e.seguir(m, j, 0, espera, Math.min(previa(m), espera));
    if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
    const fila = m.jugadores.filter((q) => q !== j && vivo(q) && q.x < x + 1 && (q.x > j.x || (q.x === j.x && q.id < j.id))).length;
    // Tampoco entra si quedó alguien tan atrás que el borde lo frenaría en el medio.
    if (fila || m.jugadores.some(adentro) || !alcanza(m, j, fin * T)) return enFila(m, j, e, espera - fila * 14);
  }
  return brinca(m, j, c, fin, rebota);
};

/** Escalones finos en zigzag, a los lados de un rayo, hasta una repisa a la derecha. `x`: columna del primer escalón; `arriba`: altura de la repisa, en casillas. */
export const sube = (m: Mundo, j: Jugador, x: number, arriba: number): number => {
  const r = m.rayos.find((q) => !q.canal)!, medio = Math.floor(r.x / T) * T, fila = Math.ceil(pies(j) / T), va = (fila - arriba) % 2 ? 1 : -1;
  // Los impares, contando desde la repisa, están a la derecha del rayo: de ahí se salta a la izquierda, menos del último.
  const derecha = va > 0;
  if (!j.piso) return pies(j) > (arriba + 5) * T + 1 ? 0 : j.dir < 0 && fila <= arriba + 5 ? IZQ : DER;
  // El rayo que llega al piso se cruza caminando, también recién apagado.
  if (fila > arriba + 5 && r.y + r.h > j.y && j.x + j.w <= r.x + 2 && m.tick % (r.prendido + r.apagado) > r.apagado - 70) return hacia(j, medio - T, 3);
  if (fila > arriba + 5) return hacia(j, x * T + 6) || pulso(m, SALTAR);
  if (fila <= arriba + 1) return DER | (j.x > (x + 1) * T ? pulso(m, SALTAR) : 0);
  // Si el borde de la cámara lo frenaría en medio del rayo, no salta: tira para ese lado, así los de adelante vuelven o el borde afloja.
  if (derecha && m.junto && !m.tiron.cede && m.jugadores.some((q) => q !== j && estira(m, q) && q.x + q.w - (medio - j.w) > JUNTOS.largo + JUNTOS.salto)) return cabe(m, j, -1) ? 0 : IZQ;
  // Cruza recién apagado, para que alcance el tiempo. Camina y salta en el mismo paso: si no, se corre, vuelve a acomodarse y no salta nunca.
  return hacia(j, derecha ? medio + T : medio - j.w, 3) || (m.tick % (r.prendido + r.apagado) > r.apagado - 70 ? 0 : pulso(m, (derecha ? IZQ : DER) | SALTAR));
};
/** Suben detrás de una persona, dos escalones más abajo: cada uno arranca cuando el de adelante ya dejó lugar. */
export const repisa = (x: number, borde: number, arriba: number): Tramo => (m, j, e) => {
  const llego = (q: Jugador) => q.x >= borde * T - 8 && (pies(q) <= arriba * T || q.x > (borde + 1) * T);
  if (llego(j)) return null;
  const espera = (x - 4.5) * T, trepa = (q: Jugador) => !llego(q) && (q.x > (x - 1) * T || pies(q) < (arriba + 5) * T), fila = (q: Jugador) => Math.ceil(pies(q) / T);
  const otros = m.jugadores.filter((q) => q !== j && vivo(q) && trepa(q)), guia = m.abierto || e.gente(m).some((q) => llego(q) || (trepa(q) && fila(q) <= arriba + 3));
  if (trepa(j)) {
    // Con alguien justo arriba espera en su escalón. Si la persona se cayó, sigue: parado ahí le taparía el paso.
    if (j.piso && fila(j) <= arriba + 5 && otros.some((q) => fila(q) < fila(j) && fila(q) > fila(j) - 2)) return e.sobre(m, j) ? e.despejar(m, j) : 0;
    return pies(j) > (arriba + 5) * T && j.piso && j.x < x * T - 3 ? e.pasar(m, j, x * T) : sube(m, j, x, arriba);
  }
  if (!guia) return e.seguir(m, j, 0, espera, espera);
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  const k = e.suyos(m).filter((q) => !llego(q) && !trepa(q)).sort((p, q) => q.x - p.x || p.id - q.id).indexOf(j);
  if (k || otros.some((q) => fila(q) > arriba + 3)) return j.x < espera - 3 * T ? e.pasar(m, j, espera - k * 14) : hacia(j, espera - k * 14);
  // Sin saltar: abajo de la pared no hay lugar para pasar por encima de otro.
  if (j.x >= espera - 3 * T) return j.piso ? DER : 0;
  return e.pasar(m, j, x * T);
};

/** Antes de un rayo le dejan lugar al dueño de la caja, que va primero. `rayo`: después de qué casilla ya pasó. */
export const suCaja = (rayo: number): Tramo => (m, j, e) => {
  const dueno = e.suyos(m).find((q) => q.id === m.bloques[0].de);
  return dueno && j !== dueno && dueno.x < rayo * T && j.x < rayo * T ? e.seguir(m, j, 0, (rayo - 6) * T, (rayo - 6) * T) : null;
};
