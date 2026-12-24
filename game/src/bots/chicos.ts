// Los tamaños en "Poderes": alguien chico pasa por el hueco y los demás van por arriba. Los bots hacen lo que la persona no hace.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, pasar, pulso } from './andar';
import { pies, pisa, Propio } from './comun';
import { DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';
import { turno, va } from './salas';

type Tramo = NonNullable<Propio['antes']>;
export const esChico = (q: Jugador) => q.w < 12;

/** "Un hueco chiquito": la repisa, hasta dónde se lleva la caja para que el chico entre y salga, y la puerta. */
const REPISA = 18 * T, PUERTA = 26 * T, CHICO = 7 * T + 2;
export const HUECO = REPISA - 21;
const enRepisa = (q: Jugador) => pies(q) <= 9 * T && q.x >= REPISA - 2;
const enHueco = (q: Jugador) => pies(q) > 9 * T && q.x >= REPISA - 2;
export const cajaEn = (m: Mundo) => m.bloques[0].x + m.bloques[0].w;
const adentro = (m: Mundo) => m.botones.find((b) => b.y > 9 * T)!;
const delOtroLado = (m: Mundo) => m.botones.find((b) => b.y < 9 * T)!;
/** Los que saltaron desde arriba de la caja. */
const salto = new WeakSet<Jugador>();
/** Por arriba de la caja hasta la repisa; con `cae`, hasta el hueco que queda del otro lado. Quien cayó ahí sin querer vuelve a subirse. */
export const porLaCaja = (m: Mundo, j: Jugador, cae = false): number => {
  const c = m.bloques[0], fin = cajaEn(m), encima = j.piso && pies(j) <= c.y && j.x < fin && j.x + j.w > c.x;
  if (j.piso) salto.delete(j);
  if (encima) { if (cae || j.x < fin - 6) return DER; salto.add(j); return DER | SALTAR; }
  if (salto.has(j) || (j.piso && pies(j) <= 9 * T && j.x + j.w > REPISA)) return DER;
  if (pies(j) > c.y && j.x + j.w > fin + 2) return cae ? DER : IZQ | (j.piso ? pulso(m, SALTAR) : 0);
  if (!j.piso && j.x + j.w > c.x + 4) return j.x + j.w / 2 > fin - 10 && !cae ? IZQ : pies(j) <= c.y ? 0 : DER;
  return c.x - j.x - j.w < 6 ? DER | (j.piso ? pulso(m, SALTAR) : 0) : pasar(m, j, c.x);
};
/** El chico: entra, sostiene el botón y sale cuando le sostienen la puerta del otro lado. */
export const porElHueco = (m: Mundo, j: Jugador): number => {
  const afuera = delOtroLado(m).activo;
  if (enRepisa(j)) return afuera || j.x > PUERTA ? pasar(m, j, 30 * T) : IZQ;
  if (enHueco(j)) return afuera ? IZQ : j.x < adentro(m).x + 3 ? DER : 0;
  return porLaCaja(m, j, !afuera);
};
export const hueco: Tramo = (m, j, e: Equipo) => {
  const vivos = m.jugadores.filter(vivo), gente = e.gente(m), c = m.bloques[0], b = delOtroLado(m), suyos = e.suyos(m), puerta = m.compuertas[0];
  const pasados = vivos.filter((q) => enRepisa(q) && q.x >= PUERTA);
  if (pasados.length === vivos.length || !gente.length) return null;
  const chica = gente.some(esChico);
  // La persona se ocupa de la caja o ya subió: uno se achica y entra.
  if (chica) e.tareas.delete('chico');
  else if (cajaEn(m) > 14 * T + 6 || gente.some(enRepisa)) e.toma('chico', j, [...suyos].sort((p, q) => p.w - q.w || p.x - q.x));
  if (e.tareas.get('chico') === j.id) return esChico(j) ? porElHueco(m, j) : Math.abs(j.x - CHICO) < 5 ? pulso(m, SALTAR) : va(m, j, e, CHICO);
  if (enRepisa(j)) {
    if (j.x < PUERTA) return puerta.abierta ? va(m, j, e, 28 * T) : va(m, j, e, PUERTA - 2 * T - turno(j, suyos.filter((q) => enRepisa(q) && q.x < PUERTA), 1e6) * 14);
    if (!gente.some((q) => pisa(q, b)) && e.toma('puerta', j, suyos.filter((q) => pasados.includes(q)))) return va(m, j, e, b.x + 2);
    return va(m, j, e, 31 * T + turno(j, suyos.filter((q) => pasados.includes(q)), 1e6) * 14);
  }
  // Mientras la persona no hizo nada, en fila antes de lo que achica: si saltan ahí, se achican sin querer. Si ella los empuja caminando, van adelante, y si queda la caja en la punta, la empujan con ella.
  const espera = () => {
    if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
    if ((e.empuja(m, j)?.x ?? 1e6) < j.x || (j.x > 6.5 * T && j.x < 9 * T)) return DER;
    const x = 5.9 * T - turno(j, vivos.filter((q) => q.x < 7 * T && pies(q) > 9 * T), 1e6) * 13;
    return Math.abs(x - j.x) < 7 || j.x > 7 * T ? 0 : x < j.x ? IZQ : DER;
  };
  // Hay alguien adentro: la caja la lleva un bot. Si no, la persona.
  if (cajaEn(m) < HUECO && !esChico(j) && !enRepisa(j) && (e.empuja(m, j)?.x ?? 1e6) < j.x && j.x < c.x) return DER;
  const abajo = suyos.filter((q) => !enRepisa(q) && q.id !== e.tareas.get('chico'));
  const dentro = gente.some((q) => esChico(q) && enHueco(q));
  if (cajaEn(m) < HUECO && !gente.some(enRepisa)) {
    if (dentro && e.toma('caja', j, abajo.filter((q) => !esChico(q)).sort((p, q) => q.x - p.x))) return j.x > c.x - j.w ? va(m, j, e, c.x - 20) : c.x - j.x - j.w > 4 ? va(m, j, e, c.x - j.w) : DER;
    if (!dentro && !e.tareas.has('chico')) return espera();
  } else if (dentro || gente.some(enRepisa)) {
    if (!turno(j, abajo, REPISA)) return j.piso && e.sobre(m, j) && pies(j) > c.y ? e.despejar(m, j)
      // Quedó corta: primero la termina de llevar.
      : cajaEn(m) < HUECO && j.piso && pies(j) > c.y && Math.abs(c.x - j.x - j.w) < 8 && !vivos.some((q) => !enRepisa(q) && !enHueco(q) && q.x + q.w > c.x + 1) ? DER : porLaCaja(m, j);
  } else if (!e.tareas.has('chico')) return espera();
  // Por debajo de lo que achica se pasa sin saltar.
  const x = e.lugarLibre(m, c.x - 40, turno(j, abajo, 1e6), 14);
  if (Math.abs(x - j.x) < 20 && j.piso && !e.sobre(m, j)) return 0;
  return j.x > 4 * T && j.x < 9 * T && x > j.x ? DER : va(m, j, e, x);
};

/** "Por arriba o por abajo": la pared, dónde ya se la pasó, y las columnas de lo que achica y lo que agranda. */
const PARED = 17 * T, PASADA = 19 * T, ACHICA = 9, AGRANDA = 12;
export const esGrande = (q: Jugador) => q.w > 16;
const cayo = (m: Mundo) => m.bloques[0].y > 10 * T + 2;
/** Salta abajo de la zona de la columna `c`. A lo que está en el medio llega caminando: saltando tocaría la otra. */
export const tocar = (m: Mundo, j: Jugador, c: number): number => {
  const x = c * T + 8 - j.w / 2;
  return Math.abs(j.x - x) < 5 ? pulso(m, SALTAR) : c === ACHICA ? pasar(m, j, x) : j.x > x ? IZQ : DER;
};
/** Desde arriba del grande, por encima de la pared. */
export const porElGrande = (m: Mundo, j: Jugador, base: Jugador): number => {
  if ((pies(j) <= 9 * T && j.x > PARED - 14) || j.x > PARED) return DER;
  if (pies(j) <= base.y) return DER | (j.piso ? pulso(m, SALTAR) : 0);
  if (!j.piso) return j.x + j.w > base.x + 2 ? 0 : DER;
  return j.x + j.w > base.x - 1 ? IZQ : j.x < base.x - 32 ? DER : DER | pulso(m, SALTAR);
};
export const enBase = (q: Jugador) => esGrande(q) && !!q.piso && Math.abs(q.x + q.w - PARED) < 3;
/** Los que se alejan de la caja para saltarla. */
const carrera = new WeakSet<Jugador>();
/** Por arriba de la caja que tapó el pozo, con carrera: si la empuja, queda un hueco del que no se sale. */
export const porElPozo = (m: Mundo, j: Jugador): number => {
  const b = m.bloques[0], falta = b.x - j.x - j.w;
  if (!j.piso || pies(j) <= b.y || falta < -j.w) return DER;
  if (falta < 6) carrera.add(j); else if (falta > 24) carrera.delete(j);
  return carrera.has(j) ? IZQ : DER | (falta < 14 ? pulso(m, SALTAR) : 0);
};
export const porArribaOAbajo: Tramo = (m, j, e: Equipo) => {
  const vivos = m.jugadores.filter(vivo), gente = e.gente(m), suyos = e.suyos(m), pasados = vivos.filter((q) => q.x > PASADA), aca = suyos.filter((q) => q.x <= PASADA);
  if (!gente.length) return null;
  const alguien = pasados.some((q) => !esChico(q)), suya = gente.find((q) => esGrande(q) && q.x <= PASADA);
  if (j.x > PASADA) {
    if (cayo(m) && !esChico(j) && j.x < 33 * T) return porElPozo(m, j);
    // Ya cruzó el pozo y las personas no: las espera ahí.
    if (cayo(m) && m.farol.de === j.id && !m.abierto && gente.every((q) => q.x < 30 * T)) return 0;
    if (cayo(m)) return pasados.length === vivos.length || gente.some((q) => q.x > PASADA + 8 * T) ? null : j.x < 26 * T ? hacia(j, 21 * T + 9 * suyos.indexOf(j)) : 0;
    // Uno sin achicar es el que puede con la caja: si no pasó una persona así, va él.
    if (!esChico(j) && !gente.some((q) => q.x > PASADA && !esChico(q))) return DER;
    return hacia(j, PASADA + 13 + 9 * suyos.indexOf(j));
  }
  if (j.x > PARED - j.w && (pies(j) <= 9 * T || esChico(j))) return DER;
  // Ya pasó uno por arriba: los demás, por el hueco.
  if (alguien || cayo(m) || gente.some(esChico)) return esChico(j) ? DER : e.sobre(m, j) && j.piso ? e.despejar(m, j) : tocar(m, j, ACHICA);
  // La persona se agrandó: sube uno. Si está contra la pared sin agrandarse, se agranda uno.
  const quiere = gente.some((q) => q.x > 13.5 * T && !esGrande(q) && q.x <= PASADA);
  if (suya) {
    e.tareas.delete('base');
    if (e.toma('sube', j, aca.filter((q) => !esGrande(q)).sort((p, q) => q.x - p.x)) && enBase(suya)) return porElGrande(m, j, suya);
  } else if (quiere || e.tareas.has('base')) {
    if (e.toma('base', j, [...aca].sort((p, q) => q.w - p.w || Math.abs(p.x - AGRANDA * T) - Math.abs(q.x - AGRANDA * T)))) return !esGrande(j) ? (e.sobre(m, j) && j.piso ? e.despejar(m, j) : tocar(m, j, AGRANDA)) : hacia(j, PARED - j.w, 0);
  }
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  // En fila antes de las zonas: la persona los pasa por arriba y sigue caminando.
  const x = 6.2 * T - turno(j, vivos.filter((q) => q.x < 14 * T && !esGrande(q)), 1e6) * 13;
  return Math.abs(x - j.x) < 7 ? 0 : x < j.x ? IZQ : DER;
};
