// "Cada uno lo suyo": botas, casco, guantes y alas. Lo que lleva la persona es de ella; los bots toman lo otro o esperan lo que ella abre.
import type { Jugador, Mundo } from '../sim/mundo';
import { montar, pasar, pulso } from './andar';
import { enFila, huecos, pies, pisa, previa, Propio } from './comun';
import { BAJAR, DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';
import { turno, va } from './salas';

type Tramo = NonNullable<Propio['antes']>;

/** "Un solo par de botas": la pared que se sube con ellas. */
const PARED = 15 * T, ALTO = 10 * T;
export const subio = (q: Jugador) => pies(q) <= ALTO && q.x > 12 * T;
/** Los que ya pisaron arriba y salen a devolver las botas. */
const devuelve = new WeakSet<Jugador>();
/** Con las botas puestas: sube y, si queda alguien abajo, salta para afuera, las suelta en el aire y vuelve. */
export const conBotas = (m: Mundo, j: Jugador): number => {
  const queda = m.jugadores.some((q) => q !== j && vivo(q) && !(q.piso && subio(q)));
  if (!devuelve.has(j)) {
    if (subio(j) && j.piso) { if (queda) devuelve.add(j); return m.compuertas[0].abierta ? pasar(m, j, m.portal.x + 2) : j.x < m.botones[0].x + 3 ? DER : 0; }
    return j.piso && j.x < PARED - 20 ? pasar(m, j, PARED - 13) : DER | (j.piso ? pulso(m, SALTAR) : SALTAR);
  }
  if (j.piso) return pies(j) > ALTO ? (devuelve.delete(j), 0) : (j.x > PARED + 4 ? pasar(m, j, PARED) : IZQ | pulso(m, SALTAR));
  return j.x < PARED - 19 ? pulso(m, BAJAR) | SALTAR : IZQ | SALTAR;
};
/** Acaba de soltarlas en el aire: vuelve a caer arriba. */
export const vuelveArriba = (m: Mundo, j: Jugador): number | null => (m.poder(j) || !subio(j) || j.x > PARED + (j.piso ? 1 : 2) * T ? null : DER);

export const unPar: Tramo = (m, j, e: Equipo) => {
  const p = m.poderes[0], suyos = e.suyos(m), gente = e.gente(m), abajo = suyos.filter((q) => !subio(q));
  if (m.poder(j)) return m.compuertas[0].abierta && subio(j) ? null : conBotas(m, j);
  devuelve.delete(j);
  const cae = vuelveArriba(m, j);
  if (cae !== null) return cae;
  if (subio(j)) { const b = m.botones[0]; return m.compuertas[0].abierta ? null : va(m, j, e, huecos(b.x, b.x + b.w - 13, 13, gente.filter((q) => subio(q) && q.piso && e.quieto(q) > 5).map((q) => q.x))[turno(j, suyos.filter((q) => subio(q)), 1e6)] ?? b.x); }
  // La primera en usarlas es una persona. Después, de a uno, dejándolas si ella las va a buscar.
  const toca = !p.de && p.y > 11 * T && gente.some(subio) && !gente.some((q) => !subio(q) && Math.abs(q.x - p.x) < 4 * T);
  if (toca && turno(j, abajo, p.x) === 0) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : pasar(m, j, p.x);
  return va(m, j, e, (gente.some(subio) || p.de ? 11 * T : 8 * T) - turno(j, abajo, 1e6) * 13);
};

/** "Botas y guantes": la repisa con el botón, los guantes, el botón que hay que sostener y la caja. */
const REPISA = 6 * T;
export const aLaRepisa = (m: Mundo, j: Jugador): number =>
  pies(j) <= REPISA ? DER : j.x < 12 * T ? pasar(m, j, 12 * T + 2) : j.x > 13 * T + 5 ? IZQ : j.piso ? pulso(m, SALTAR) : 0;
export const cajaLista = (m: Mundo) => m.botones[2].activo;
/** Empuja la caja a la derecha, en fila con los demás; a quien sostiene el botón se lo pasa por encima. */
export const empujarla = (m: Mundo, j: Jugador): number => {
  const b = m.bloques[0], falta = b.x - j.x - j.w;
  if (falta < 0) return pasar(m, j, b.x - j.w - 30);
  // Arriba de los que empujan no sirve: se baja para atrás.
  if (falta < 7 * T && pies(j) < b.y + b.h && m.jugadores.some((q) => q !== j && vivo(q) && q.x > 31 * T && q.y >= pies(j) - 2 && Math.abs(q.x - j.x) < j.w)) return IZQ;
  const tapa = m.jugadores.some((q) => q !== j && vivo(q) && !pisa(q, m.botones[1]) && q.x > j.x && q.x < b.x && q.x - j.x < j.w + 6 && Math.abs(q.y - j.y) < 8);
  return falta < 6 || (tapa && falta < 8 * T) ? DER : pasar(m, j, b.x - j.w) & (j.piso || j.vy < 0 ? ~0 : ~SALTAR);
};
export const botasYGuantes: Tramo = (m, j, e: Equipo) => {
  const h = m.botones[1], gente = e.gente(m), suyos = e.suyos(m), puerta = m.compuertas[0];
  if (cajaLista(m) || !gente.length) return null;
  // Las botas son de la persona. Si le quedaron puestas a un bot, las deja.
  if (!puerta.abierta) return m.poder(j) ? (j.piso && gente.every((q) => m.poder(q) !== 'salto') ? pulso(m, BAJAR) : 0) : null;
  const sostiene = gente.some((q) => pisa(q, h) && e.quieto(q) > 15), empuja = gente.some((q) => q.x > h.x + h.w + 8);
  if (!sostiene && !empuja) return null;
  if (m.poder(j) === 'salto' && j.piso) return pulso(m, BAJAR);
  if (sostiene) {
    e.tareas.delete('sostiene');
    const libre = m.poderes.find((p) => p.da === 'fuerza' && !p.de);
    if (libre && e.toma('guantes', j, suyos.filter((q) => !m.poder(q)).sort((p, q) => Math.abs(p.x - libre.x) - Math.abs(q.x - libre.x)))) return va(m, j, e, libre.x);
    return empujarla(m, j);
  }
  if (!e.toma('sostiene', j, suyos.sort((p, q) => +(m.poder(p) === 'fuerza') - +(m.poder(q) === 'fuerza') || Math.abs(p.x - h.x) - Math.abs(q.x - h.x)))) return null;
  // Los guantes hacen falta en la caja: los deja antes de llegar, donde otro los pueda levantar.
  if (m.poder(j) === 'fuerza' && j.piso) return pulso(m, BAJAR);
  return pisa(j, h) && j.x > h.x && !e.sobre(m, j) ? 0 : va(m, j, e, h.x + 12);
};

/** "Casco": lo que se rompe es de quien lo lleva puesto, la persona. Mientras queda piso agrietado esperan antes, y si uno levantó un casco sin querer, lo deja. */
const pisoRoto = (m: Mundo) => !m.grietas.some((g) => g.y === 10 * T);
export const casco: Tramo = (m, j, e: Equipo) => {
  if (m.poder(j) === 'romper' && j.piso) return pulso(m, BAJAR);
  const b = m.botones.find((q) => q.y > 10 * T)!, gente = e.gente(m), abajo = (q: Jugador) => pies(q) > 11 * T;
  if (!pisoRoto(m) || m.compuertas[0].abierta || !gente.some(abajo)) return null;
  // En el botón entran justos, entre las dos paredes.
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  const lugares = huecos(b.x, b.x + b.w - j.w - 3, j.w, gente.filter((q) => abajo(q) && e.quieto(q) > 5).map((q) => q.x)), orden = e.suyos(m).sort((p, q) => q.x - p.x || p.id - q.id);
  return enFila(m, j, e, lugares[orden.indexOf(j)] ?? b.x);
};
export const hastaElCasco = (m: Mundo, j: Jugador, e: Equipo): [number, number] => (!pisoRoto(m) ? [0, e.gente(m).some((q) => m.poder(q) === 'romper') ? 21 * T : 8 * T] : [j.x > 32 * T ? 32 * T : 0, Infinity]);
/** Rompe el piso desde arriba y, ya abajo, de costado lo que quedó. */
export const romperPiso = (m: Mundo, j: Jugador): number | null => {
  if (pisoRoto(m)) return null;
  if (pies(j) <= 10 * T) return j.x < 24 * T + 6 ? DER : j.x > 31 * T ? IZQ : pulso(m, SALTAR);
  const g = m.grietas.filter((q) => q.y === 10 * T).sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x))[0], lado = g.x > j.x ? 1 : -1, x = lado > 0 ? g.x - j.w - 3 : g.x + T + 3;
  if (!j.piso) return pies(j) < 11 * T ? (lado > 0 ? DER : IZQ) : 0;
  return Math.abs(j.x - x) < 3 ? pulso(m, SALTAR) : j.x < x ? DER : IZQ;
};

/** "Con alas": el primer pozo, que se cruza con otro encima, el botón de a dos, y la loma desde donde se planea. */
const POZO = 16 * T, BORDE = 14 * T + 6, LOMA = 42 * T + 8;
export const alas = (m: Mundo, q: Jugador) => m.poder(q) === 'planear';
const arribaDe = (m: Mundo, j: Jugador) => m.jugadores.some((q) => q !== j && vivo(q) && q.piso && Math.abs(pies(q) - j.y) < 2 && q.x < j.x + j.w && j.x < q.x + q.w);
/** Desde cuándo tiene a alguien encima: uno que solo pasa saltando no cuenta. */
const cargado = new WeakMap<Jugador, number>(), regresa = new WeakSet<Jugador>();
/** Con alas: espera en el borde a que se le suba alguien y cruza planeando. */
export const llevarCruzando = (m: Mundo, j: Jugador): number => {
  if (!arribaDe(m, j)) cargado.set(j, m.tick);
  const lleva = m.tick - (cargado.get(j) ?? m.tick) > 12;
  if (!j.piso) return j.x > POZO - 13 ? DER | SALTAR : arribaDe(m, j) ? 0 : pasar(m, j, BORDE);
  if (j.x > POZO + 3 * T) return 0;
  if (!lleva && j.x < POZO) return Math.abs(j.x - BORDE) < 3 ? 0 : pasar(m, j, BORDE);
  return DER | (j.x > POZO - 10 ? pulso(m, SALTAR) : 0);
};
/** Cruzó sin nadie: vuelve a buscarlo. */
export const regresar = (m: Mundo, j: Jugador): number | null => {
  if (j.x > 21 * T && j.piso && !m.jugadores.some((q) => q !== j && vivo(q) && q.x > POZO + 2 * T)) regresa.add(j); else if (j.piso && j.x < POZO) regresa.delete(j);
  return regresa.has(j) ? IZQ | (j.piso ? (j.x < 21 * T + 4 ? pulso(m, SALTAR) : 0) : SALTAR) : null;
};
/** Desde lo alto de la loma, hasta el botón que les pone el puente a los demás. */
export const planear = (m: Mundo, j: Jugador): number =>
  (j.x < LOMA ? pasar(m, j, LOMA + 4) : j.x > 56 * T && j.piso ? pasar(m, j, 58 * T + 6) : DER | (j.piso ? (j.x > 43 * T + 4 ? pulso(m, SALTAR) : 0) : SALTAR));
export const conAlas: Tramo = (m, j, e: Equipo) => {
  const [uno, dos] = [m.botones[0], m.botones[1]], gente = e.gente(m), suyos = e.suyos(m), va1 = (q: Jugador) => q.x < POZO + 3 * T;
  if (!gente.length) return null;
  const vuela = m.jugadores.find((q) => vivo(q) && alas(m, q) && !e.esBot(q)) ?? suyos.find((q) => alas(m, q) && q.id === e.tareas.get('alas')) ?? suyos.find((q) => alas(m, q));
  if (!uno.activo) {
    // Arriba de quien vuela no toca nada hasta que hay piso del otro lado.
    if (vuela && vuela !== j && e.sobre(m, j) === vuela) return vuela.piso && j.x > 21 * T + 4 ? DER : 0;
    const sola = vuela === j ? regresar(m, j) : null;
    if (sola !== null) return sola;
    if (!va1(j)) return j.piso ? va(m, j, e, uno.x + (alas(m, j) ? 14 : 1)) : DER | SALTAR;
    // Sin que lo lleven no cruza nadie, aunque del otro lado hagan falta dos.
    const espera = () => e.seguir(m, j, 0, hastaLasAlas(m)[1], Math.min(previa(m), hastaLasAlas(m)[1]));
    if (!vuela) {
      // La persona fue al borde sin alas: quiere que la lleven.
      const p = m.poderes.find((q) => !q.de);
      return p && gente.some((q) => q.x > 12 * T && e.quieto(q) > 30) && e.toma('alas', j, [...suyos].sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))) ? va(m, j, e, p.x) : espera();
    }
    if (vuela === j) return e.sobre(m, j) && j.piso ? e.despejar(m, j) : llevarCruzando(m, j);
    // Se frenó en el borde: se le sube uno, y arriba no toca nada.
    if (e.esBot(vuela)) return espera();
    if (va1(vuela) && (vuela.x > 13 * T && e.quieto(vuela) > 10 || !j.piso) && e.toma('monta', j, suyos.filter(va1).sort((p, q) => Math.abs(p.x - vuela.x) - Math.abs(q.x - vuela.x)))) return montar(m, j, vuela);
    return espera();
  }
  // El segundo pozo lo cruza solo quien tiene las alas; si es un bot, cuando la persona llega a la loma.
  if (!dos.activo && vuela === j && (j.x > LOMA || gente.some((q) => q.x > 38 * T && e.quieto(q) > 10))) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : planear(m, j);
  return null;
};
export const hastaLasAlas = (m: Mundo): [number, number] => (!m.botones[0].activo ? [0, m.jugadores.some((q) => alas(m, q)) ? 12.5 * T : 8 * T] : !m.botones[1].activo ? [0, 41 * T] : [0, Infinity]);

/** "El montacargas": el piso de arriba, dónde se para el que hace de escalón y dónde se deja el casco para que suba solo. */
const PISO = 8 * T, FONDO = 13 * T;
export const PIE = 13 * T, CARGA = 2 * T;
export const elCasco = (m: Mundo) => m.poderes.find((p) => p.da === 'romper')!;
export const enPiso = (q: Jugador) => pies(q) <= PISO + 2;
export const cascoArriba = (m: Mundo) => !elCasco(m).de && elCasco(m).y < PISO;
export const enPie = (q: Jugador) => !!q.piso && pies(q) === FONDO && Math.abs(q.x - PIE) < 5;
/** Con las botas, desde los hombros del que hace de escalón. */
export const conEscalon = (m: Mundo, j: Jugador, base: Jugador): number =>
  (j.piso && Math.abs(pies(j) - base.y) < 2 ? pulso(m, SALTAR) : !j.piso && pies(j) < base.y - 2 ? (j.vy < 0 ? SALTAR : 0) : montar(m, j, base));
/** Arriba: cambia las botas por el casco, rompe, trae la lámpara y baja por el piso fino. */
export const porArriba = (m: Mundo, j: Jugador): number => {
  const c = elCasco(m);
  // Tardó y el casco volvió a bajar: baja con él, y a empezar de nuevo.
  if (c.de !== j.id && c.y > PISO + T) return IZQ;
  if (m.poder(j) === 'romper') return m.farol.de < 0 ? DER : j.x > 13 * T ? IZQ : j.x < 10 * T + 4 ? DER : j.piso ? pulso(m, BAJAR) : 0;
  // Una sola vez: apretando seguido suelta también el casco, que se levanta solo.
  if (m.poder(j)) return j.x > c.x + 3 ? IZQ : j.piso && m.tick % 12 === 0 ? BAJAR : 0;
  return c.dejo === j.id ? DER : j.x > c.x + 3 ? IZQ : j.x < c.x - 6 ? DER : 0;
};
export const montacargas: Tramo = (m, j, e: Equipo) => {
  const gente = e.gente(m), suyos = e.suyos(m), c = elCasco(m), botas = m.poderes.find((p) => p.da === 'salto')!;
  if (m.abierto || !gente.length) return null;
  if (enPiso(j)) return porArriba(m, j);
  if (m.farol.de >= 0) return null;
  // Las levantó al pasar: las deja cerca del botón, a mano de la persona.
  if (m.poder(j) === 'salto' && j.x > 14 * T && j.piso && !gente.some(enPie)) return pulso(m, BAJAR);
  if (m.poder(j) === 'romper') return j.piso ? pulso(m, BAJAR) : 0;
  const cerca = (x: number) => [...suyos].sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x));
  // En fila entre la plataforma y las botas, dejando lugar de los dos lados.
  const fila = () => { const x = 10 * T + 4 - 13 * suyos.filter((q) => q.id > j.id && q.x < 12 * T).length; return j.piso && e.sobre(m, j) ? e.despejar(m, j) : Math.abs(x - j.x) < 4 ? 0 : pasar(m, j, x); };
  const espera = () => (j.piso && e.sobre(m, j) ? e.despejar(m, j) : j.x > 15 * T ? 0 : fila());
  // Mandar el casco solo es idea de la persona: hasta entonces, antes de las cosas.
  if (!cascoArriba(m)) return c.x < 3 * T && !c.de ? null : m.jugadores.some((q) => vivo(q) && enPiso(q)) ? espera() : fila();
  if (gente.some(enPiso)) return espera();
  const base = gente.find((q) => enPie(q) && m.poder(q) !== 'salto');
  if (gente.some((q) => m.poder(q) === 'salto')) return e.toma('base', j, cerca(PIE)) ? (enPie(j) ? 0 : va(m, j, e, PIE)) : espera();
  if (base && e.quieto(base) > 10 && e.toma('sube', j, m.poder(j) === 'salto' ? [j] : botas.de ? suyos.filter((q) => m.poder(q)) : cerca(botas.x))) return m.poder(j) === 'salto' ? conEscalon(m, j, base) : pasar(m, j, botas.x - 1);
  return espera();
};
