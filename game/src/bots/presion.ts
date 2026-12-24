// Salas en las que algo apura: la cámara que avanza, el tragón y el reloj.
import type { Jugador, Mundo } from '../sim/mundo';
import { encima, hacia, lleva, montar, pasar, pulso } from './andar';
import { contacto } from '../sim/sistemas/bloques';
import { pies, previa, Propio } from './comun';
import { DER, IZQ, SALTAR, T, vivo } from './equipo';
import { turno } from './salas';

type Tramo = NonNullable<Propio['antes']>;

/** Con el tragón atrás la siguen pegados, sin dejar aire entre uno y otro. Mientras haya que empujar una caja, se encarga lo común. En casillas: hasta dónde va cada caja. */
export const pegados = (topes: number[]): Tramo => (m, j, e) => {
  const [guia] = e.gente(m).sort((p, q) => q.x - p.x);
  const llego = m.bloques.map((b, i) => b.x + b.w >= topes[i] * T);
  if (!guia || !llego[0] || m.bloques.some((b, i) => !llego[i] && contacto(m, b, 1, 3).some((q) => !e.esBot(q)))) return null;
  const van = (q: Jugador) => e.suyos(m).filter((p) => p.x < q.x);
  if (j.x > guia.x || m.abierto) return null;
  return e.pasar(m, j, guia.x - 14 - turno(j, van(guia).filter(vivo), guia.x) * 13);
};

/** Salta el pozo de la caja aunque el puente no esté; no se tira si del otro lado no hay lugar. En casillas: entre dónde está. */
export const porElPozo = (m: Mundo, j: Jugador, x: number, de: number, a: number): number => {
  const cerca = (de - 0.7) * T;
  if (x <= de * T || j.x <= (de - 2) * T || j.x >= a * T) return pasar(m, j, x);
  if ((j.piso || j.x < cerca) && m.jugadores.some((q) => q !== j && vivo(q) && q.x > Math.max(j.x, de * T) && q.x < (a + 1.5) * T)) return 0;
  // Parado en otro o en la caja, salta desde ahí.
  const c = m.bloques[0], alto = j.piso && pies(j) < c.y + c.h - 4 && j.x < a * T;
  if (alto) return DER | (pies(j) > c.y || j.x > c.x + c.w - 5 ? pulso(m, SALTAR) : 0);
  return DER | (j.x < cerca ? 0 : j.piso ? pulso(m, SALTAR) : SALTAR);
};
/** Va arriba de la caja que llega al botón, para no quedar del lado de la pared. */
export const viaja = (m: Mundo, j: Jugador): number => {
  const c = m.bloques[0], en = hacia(j, c.x + 2, j.piso && pies(j) === c.y ? 5 : 1);
  return j.piso && pies(j) === c.y ? en : en | (pies(j) > c.y ? pulso(m, SALTAR) : 0);
};
/** De a uno por arriba de la caja que quedó contra la pared: a quién le toca y dónde esperan los demás. */
export const porLaCaja = (m: Mundo, j: Jugador, muro: number, de: number, a: number, paso: (q: Jugador) => boolean): number => {
  const k = m.jugadores.filter((q) => vivo(q) && !paso(q)).sort((p, q) => q.x - p.x || p.id - q.id).indexOf(j), base = (muro - 3) * T;
  return porElPozo(m, j, k ? (k < 4 ? base - (k - 1) * 13 : (de - 3) * T - (k - 4) * 13) : (muro + 4) * T, de, a);
};
/** Un puente que hace falta para la caja y un botón del otro lado del pozo. Si una persona lo sostiene, uno le lleva la caja; si ella la empuja, uno salta y sostiene. En casillas: el pozo y la pared. */
export const cajaPorElPuente = (de: number, a: number, muro: number): Tramo => (m, j, e) => {
  const c = m.bloques[0], b = m.botones[0], gente = e.gente(m), paso = (q: Jugador) => q.x > (muro + 2) * T || (pies(q) <= 8 * T && q.x > (muro - 0.5) * T);
  // Arriba de la pared espera a que pase una persona.
  if (paso(j)) return m.jugadores.some((q) => !e.esBot(q) && paso(q)) ? (j.x < (muro + 2) * T ? DER : null) : j.x < (muro + 0.3) * T ? DER : 0;
  if (j.piso && pies(j) !== c.y && e.tareas.get('puente') !== j.id && e.sobre(m, j)) return j.x < m.camara() + 6 ? 0 : e.despejar(m, j);
  if (c.x + c.w >= muro * T) {
    // Primero pasa una persona.
    if (m.jugadores.some((q) => !e.esBot(q) && paso(q))) e.tareas.set('paso', 0);
    const primera = gente.sort((p, q) => q.x - p.x)[0];
    return e.tareas.has('paso') || !primera || j.x < primera.x ? porLaCaja(m, j, muro, de, a, paso) : j.x > (muro - 2) * T ? pasar(m, j, (muro - 5) * T) : 0;
  }
  if (!e.tareas.has('caja')) e.tareas.set('caja', c.x);
  const suyos = e.suyos(m).filter((q) => !paso(q)), sostiene = gente.some((q) => q.x > Math.max(a * T, c.x - 4)), empuja = contacto(m, c, 1, 3).some((q) => !e.esBot(q));
  if (sostiene) e.tareas.delete('puente'); else if (empuja && c.x > e.tareas.get('caja')! + 5) e.tareas.set('empuja', 0);
  // Mejor alguien que ya esté atrás de la caja, en el piso.
  const atras = suyos.filter((q) => q.x + q.w <= c.x + 2 && pies(q) >= c.y + c.h - 2);
  if (sostiene && e.toma('lleva', j, (atras.length ? atras : suyos.filter((q) => q.x < c.x + 4)).sort((p, q) => Math.abs(p.x - c.x) - Math.abs(q.x - c.x)))) {
    if (j.x + j.w > c.x + 6) return j.piso && pies(j) === c.y ? IZQ : pasar(m, j, c.x - 34);
    return c.x + c.w > de * T - 3 && c.x < (a - 1) * T && !m.puentes[0].firme ? 0 : c.x - j.x > 60 ? pasar(m, j, c.x - 20) : DER;
  }
  if (!sostiene && e.tareas.has('empuja') && e.toma('puente', j, suyos.sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x)))) return c.x < b.x - 10 ? porElPozo(m, j, b.x + 10, de, a) : viaja(m, j);
  const k = turno(j, suyos.filter((q) => q.id !== e.tareas.get('puente') && q.id !== e.tareas.get('lleva')), 1e6);
  // Con la caja del otro lado, atrás de quien la empuja.
  if (c.x > (a + 1) * T) return porElPozo(m, j, c.x - 42 - k * 13, de, a);
  const hasta = Math.max(m.camara() + 20, c.x - 48);
  return e.seguir(m, j, 0, hasta, Math.min(previa(m), hasta));
};

/** Salta a lo que está justo arriba de `abajo`, parado en su cabeza. */
export const desdeArriba = (m: Mundo, j: Jugador, abajo: Jugador, x: number): number =>
  (encima(j, abajo) || (!j.piso && pies(j) < abajo.y) ? hacia(j, x) | (j.piso ? pulso(m, SALTAR) : 0) : montar(m, j, abajo));
/** Por la escalera de la punta al piso de arriba, y se cae del otro lado. */
export const porArriba = (m: Mundo, j: Jugador): number => (pies(j) <= 4 * T ? DER : j.x > 3 * T - 4 ? pasar(m, j, 2 * T) : pulso(m, SALTAR));
/** Se tira al pozo de la punta y vuelve por el túnel. */
export const porAbajo = (m: Mundo, j: Jugador): number => {
  const falta = m.semillas.some((s) => s.x > 20 * T);
  if (falta) return pies(j) <= 9 * T ? pasar(m, j, 37 * T) : DER;
  return pies(j) <= 9 * T || j.x > 28 * T ? IZQ : hacia(j, 27 * T) | pulso(m, SALTAR);
};
/** Un reloj que se alcanza subido a otro y dos semillas en caminos opuestos: hace pie o se sube, según lo que haga la persona, y después va para el lado que ella no eligió. */
export const relojYSemillas: Tramo = (m, j, e) => {
  const [r] = m.relojes, gente = e.gente(m), suyos = e.suyos(m), izq = m.semillas.some((s) => s.x < 20 * T), der = m.semillas.some((s) => s.x > 20 * T);
  if (r) {
    const x = r.x - 1, cerca = (q: Jugador) => pies(q) > 7 * T && Math.abs(q.x - x) < 12, ordenados = () => suyos.sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x) || p.id - q.id);
    const base = gente.find((q) => cerca(q) && q.piso && e.quieto(q) > 20 && e.salto(q) > 60), salta = gente.some((q) => !q.piso && Math.abs(q.x - x) < 24 && !(e.teclas(q.id) & (DER | IZQ)));
    if (base) { e.tareas.delete('pie'); if (e.toma('sube', j, ordenados())) return desdeArriba(m, j, base, x); }
    else if (salta || e.tareas.has('pie')) { e.tareas.delete('sube'); if (e.toma('pie', j, ordenados())) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : lleva(m, j) ? 0 : pasar(m, j, x); }
    return e.seguir(m, j, 0, x - 34, Math.min(previa(m), x - 34));
  }
  const arriba = gente.some((q) => q.x < 12 * T), abajo = gente.some((q) => q.x > 24 * T);
  if (arriba) e.tareas.set('persona arriba', 0);
  if (abajo) e.tareas.set('persona abajo', 0);
  if (e.tareas.has('persona arriba') && !e.tareas.has('persona abajo') && e.toma('abajo', j, suyos.sort((p, q) => q.x - p.x)) && (der || pies(j) > 9 * T || j.x > 28 * T)) return porAbajo(m, j);
  if (e.tareas.has('persona abajo') && !e.tareas.has('persona arriba') && e.toma('arriba', j, suyos.sort((p, q) => p.x - q.x)) && (izq || pies(j) < 8 * T)) return porArriba(m, j);
  return izq || der ? (j.piso && e.sobre(m, j) ? e.despejar(m, j) : e.pasar(m, j, 18 * T - turno(j, suyos, 1e6) * 14)) : null;
};
