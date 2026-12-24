// Salas en las que se camina también por el techo: flechas que dan vuelta, girar a uno o a todos, un imán y rampas de hielo. El papel de cada uno sale del que tomó la persona.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, lleva, pasar, pulso } from './andar';
import { huecos, pies, pisa, previa, Propio, salta } from './comun';
import { ACCION, BAJAR, DER, Equipo, IZQ, Juega, SALTAR, T, vivo } from './equipo';
import { enX, masAlla, turno, va } from './salas';

type Tramo = NonNullable<Propio['antes']>;
/** ¿Una persona se quedó sosteniendo este botón? Pasar caminando por arriba no cuenta; moverse un poco después, tampoco. */
export const aprieta = (m: Mundo, e: Equipo, b: Mundo['botones'][number]): boolean => {
  // Parada arriba del bot que lo aprieta: lo quiere ella.
  const encimaDe = (q: Jugador) => q.piso && q.s > 0 && enX(q, b) && pies(q) < b.y && pies(q) > b.y - 2 * T;
  const clave = `suyo${b.x}`, ahi = e.gente(m).filter((q) => pisa(q, b) || salta(q, b, e) || encimaDe(q));
  if (!ahi.length) e.tareas.delete(clave); else if (ahi.some((q) => q.piso && e.quieto(q) > 8)) e.tareas.set(clave, 0);
  return e.tareas.has(clave);
};
/** Camina hasta `x` por el techo, o por un piso liso: salta para pasar a otro o para salir de un hueco. */
export const colgado = (m: Mundo, j: Jugador, x: number, margen = 1): number => {
  const d = hacia(j, x, margen), s = d & DER ? 1 : -1;
  const tapa = d && m.jugadores.some((q) => q !== j && vivo(q) && q.s === j.s && (q.x - j.x) * s > 0 && (x - q.x) * s > 4 && Math.abs(q.x - j.x) < 17 && Math.abs(q.y - j.y) < 12);
  const punta = s > 0 ? j.x + j.w + 3 : j.x - 4, pared = m.nivel.mapa[Math.floor((j.y + 7) / T)]?.[Math.floor(punta / T)] === '#' || m.bloques.some((b) => b.x <= punta && punta < b.x + b.w && b.y < j.y + j.h && j.y < b.y + b.h);
  return d | (d && (tapa || pared) ? pulso(m, SALTAR) : 0);
};

/** Un puente que está mientras pisan un botón, uno de cada lado. El que sostiene el de acá cruza último, cuando ya se lo aprietan del otro lado. En casillas: dónde empieza y termina, y dónde espera la fila. */
export const orillas = (aca: number, alla: number, borde: number, orilla: number, fila = borde): Tramo => (m, j, e) => {
  const a = m.botones[aca], b = m.botones[alla], fin = orilla * T, gente = e.gente(m), paso = (q: Jugador) => q.x >= fin - 2 && !q.muerto;
  // Quien se cayó también falta.
  if (m.jugadores.every((q) => q.dentro || paso(q))) return null;
  if (paso(j)) {
    const persona = gente.some((q) => pisa(q, b) || salta(q, b, e)), quienes = e.suyos(m).filter(paso);
    if (persona) e.tareas.delete('alla'); else if (e.toma('alla', j, quienes.sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x)))) return va(m, j, e, b.x + 6);
    return va(m, j, e, masAlla(m, j, e, b.x + b.w + 4, b.x + b.w + 5 * T));
  }
  const firme = m.puentes.every((p) => p.x >= fin || p.x + p.w <= borde * T || p.firme);
  // Ya está arriba del puente: sigue.
  if (j.x + j.w > borde * T + 4) return DER;
  const sostiene = aprieta(m, e, a), encara = gente.some((q) => q.x > a.x + a.w + T);
  if (!b.activo && !sostiene && !encara) { e.tareas.delete('aca'); return e.seguir(m, j, 0, a.x - 20, Math.min(previa(m), a.x - 20)); }
  if (b.activo || sostiene) e.tareas.delete('aca');
  else if (e.toma('aca', j, e.suyos(m).filter((q) => !paso(q)).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x)))) return va(m, j, e, a.x + 6);
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  const k = turno(j, e.suyos(m).filter((q) => !paso(q) && q.id !== e.tareas.get('aca')), 1e6);
  return firme ? e.pasar(m, j, fin + T) : e.pasar(m, j, fila * T - j.w - 2 - k * 13 - gente.filter((q) => q.x > (fila - 2) * T && q.x < fila * T && e.quieto(q) > 5).length * 13);
};

/** Una caja que hay que llevar por el techo hasta que se mete en un hueco. Va la persona; si ella se queda en el botón de abajo, va un bot. `sube` y `baja`: dónde se salta para tocar la flecha que da vuelta para arriba y la que da vuelta para abajo. */
export const cajaColgada = (boton: number, sube: number, baja: number): Tramo => (m, j, e) => {
  const b = m.bloques[0], puesta = b.s < 0 && b.y < 2 * T, gente = e.gente(m), a = m.botones[boton];
  if (j.s < 0) {
    // Del otro lado de la caja no hay por dónde volver: le deja lugar hasta que esté puesta.
    if (!puesta && j.y < 3 * T && j.x > b.x + b.w / 2) return colgado(m, j, 23 * T);
    if (!puesta && b.s < 0 && gente.every((q) => q.s > 0)) return j.y > 3 * T ? IZQ : j.x + j.w > b.x + 2 ? colgado(m, j, b.x - 20) : DER;
    return Math.abs(j.x - baja) < 3 && j.piso ? pulso(m, SALTAR) : colgado(m, j, baja);
  }
  if (b.s > 0 || puesta) { e.tareas.delete('colgada'); return null; }
  if (gente.some((q) => q.s < 0)) { e.tareas.delete('colgada'); return null; }
  if (!e.tareas.has('colgada') && !gente.some((q) => (pisa(q, a) && e.quieto(q) > 20) || q.x > sube + 2 * T)) return null;
  if (!e.toma('colgada', j, e.suyos(m).sort((p, q) => Math.abs(p.x - sube) - Math.abs(q.x - sube)))) return null;
  return j.piso && e.sobre(m, j) ? e.despejar(m, j) : Math.abs(j.x - sube) < 3 ? pulso(m, SALTAR) : j.piso ? e.pasar(m, j, sube) : hacia(j, sube);
};
/** Debajo de una flecha no salta nadie más que el que tiene que darse vuelta: `sube`, el nombre de su tarea. Entre qué casillas. */
export const bajoFlecha = (de: number, a: number, sube: string, hace: Juega): Juega => (m, j, e) => {
  const pide = hace(m, j, e), s = pide & DER ? 1 : pide & IZQ ? -1 : 0, adentro = (q: Jugador) => q.s > 0 && q.x > de * T && q.x < a * T;
  if (!adentro(j) || e.tareas.get(sube) === j.id) return pide;
  // Como no se pueden saltar, si se encuentran de frente uno vuelve para atrás.
  const empuja = e.empuja(m, j), frente = empuja ?? m.jugadores.find((q) => q !== j && vivo(q) && q.dir === (q.x < j.x ? 1 : -1) && Math.abs(q.x - j.x) < 16 && Math.abs(q.y - j.y) < 10 && e.esBot(q) && q.id < j.id && (!s || (q.x - j.x) * s > 0));
  return frente ? (frente.x < j.x ? DER : IZQ) : pide & ~SALTAR;
};

/** Un botón que apaga un rayo y no tiene par: quien lo sostiene queda de este lado, y del otro se cae a un hoyo. Al darse vuelta todos, desde el hoyo se llega a una caja que tapa el techo, y por ahí pasa el que faltaba. Girar, gira la persona. En casillas: el estante de la caja y el hoyo. */
export const deCabeza = (boton: number, estante: number, hoyo: number): Tramo => (m, j, e) => {
  const a = m.botones[boton], b = m.bloques[0], [r] = m.rayos, gente = e.gente(m), vivos = m.jugadores.filter(vivo), cayo = b.y > 5 * T, alto = (q: Jugador) => pies(q) <= 5 * T, pasado = r.x + r.w + 2;
  if (j.s < 0) {
    // Con el paso libre van todos hasta arriba del estante; antes, los de este lado esperan lejos de donde cae la caja.
    if (cayo) return alto(j) ? colgado(m, j, (hoyo + 1) * T - turno(j, vivos.filter(alto), 1e6) * 13) : 0;
    if (alto(j) && j.x < b.x) return colgado(m, j, (estante - 3) * T - 16);
    // La caja la tira una persona o, si ninguna llegó hasta ahí, el que esté más cerca.
    // Quedó en el camino cuando giraron: se mete en el hoyo, y si nadie llegó arriba, también uno de los de abajo.
    if (!alto(j)) return j.x < hoyo * T ? (j.x > pasado ? DER : 0) : !vivos.some((q) => alto(q) && q.x > b.x) && !turno(j, vivos.filter((q) => !alto(q) && q.x >= hoyo * T), hoyo * T) ? colgado(m, j, hoyo * T + 10) : 0;
    // Si quedó entre ella y la caja, va con ella.
    if (gente.some((q) => alto(q) && q.x > b.x) && !e.empuja(m, j)) return 0;
    return turno(j, vivos.filter((q) => alto(q) && q.x > b.x), b.x) && !e.empuja(m, j) ? 0 : IZQ;
  }
  if (cayo && alto(j)) return DER;
  if (cayo && vivos.every((q) => q.x > pasado || alto(q))) return null;
  if (j.x > pasado) {
    if (pies(j) < 12 * T) return DER;
    if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
    // Uno se queda justo abajo del hoyo, salvo que ya haya una persona; los demás, más allá.
    const k = turno(j, e.suyos(m).filter((q) => q.x > pasado), hoyo * T) + +gente.some((q) => q.x >= hoyo * T && q.x < (hoyo + 1.5) * T);
    return e.pasar(m, j, hoyo * T + 4 + k * 14);
  }
  const sostiene = aprieta(m, e, a), pasa = gente.some((q) => q.x > a.x + a.w + 4);
  if (!sostiene && !pasa) { e.tareas.delete('aca'); return e.seguir(m, j, 0, a.x - 20, Math.min(previa(m), a.x - 20)); }
  if (sostiene) e.tareas.delete('aca');
  else if (e.toma('aca', j, e.suyos(m).filter((q) => q.x < pasado).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x)))) return va(m, j, e, a.x + 8);
  const k = turno(j, e.suyos(m).filter((q) => q.x <= pasado && q.id !== e.tareas.get('aca')), 1e6);
  return r.e ? va(m, j, e, r.x - 24 - k * 13 - gente.filter((q) => q.x > r.x - 3 * T && q.x < r.x && e.quieto(q) > 5).length * 13) : va(m, j, e, hoyo * T + 4);
};

/** Giran todos a la vez y gira la persona: la siguen de cerca hasta la pared, y esperan solo donde darse vuelta no lastima. Cada lugar: para qué lado se cae ahí y entre qué casillas. */
export const giranJuntos = (lugares: [1 | -1, number, number][]): Tramo => (m, j, e) => {
  const mio = lugares.find(([s, , a]) => s === j.s && j.x < a * T), [guia] = e.gente(m).sort((p, q) => q.x - p.x);
  if (!mio || !guia) return null;
  const [, de, a] = mio, junta = guia.s === j.s && guia.x > de * T;
  if (!junta) return j.s > 0 && mio === lugares[0] ? null : 0;
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  // Atrás de ella; si no alcanza, también adelante.
  const fijas = e.gente(m).filter((q) => q !== guia).map((q) => q.x), sitios = [...huecos(de * T + 2, guia.x - 14, j.w, fijas), ...huecos(guia.x + 14, a * T - 14, j.w, fijas).reverse()];
  const suyos = e.suyos(m).filter((q) => q.x < a * T);
  // El que está más adelante, al lugar de más adelante: así no se saltan entre ellos.
  return colgado(m, j, sitios.slice(0, suyos.length).sort((p, q) => q - p)[turno(j, suyos, 1e6)] ?? de * T + 2);
};

/** Un pozo con fondo, del que caminando no se sale: lo salta cuando una persona ya está del otro lado, y si se cae se da vuelta para salir. En casillas: entre dónde y dónde está. */
export const foso = (de: number, a: number): Tramo => (m, j, e) => {
  const suelo = (Math.floor(m.inicio.y / T) + 1) * T, hondo = pies(j) > suelo + 2 && j.x > (de - 1) * T && j.x < a * T;
  if (j.s < 0 && j.y > suelo - 5 * T && j.x > (de - 1) * T && j.x < (a + 1) * T) return DER;
  if (hondo && j.s > 0) return j.piso ? pulso(m, ACCION) : 0;
  if (j.s < 0 || pies(j) < suelo - 4 * T || j.x >= a * T) return null;
  const pasaron = m.jugadores.some((q) => vivo(q) && q.x >= a * T);
  if (!j.piso && j.x + j.w > de * T - 4) return DER | SALTAR;
  if (e.gente(m).some((q) => q.x >= a * T)) e.tareas.set('foso', 0);
  if (!e.tareas.has('foso')) return e.seguir(m, j, 0, de * T - 40, Math.min(previa(m), de * T - 40));
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  // De a uno: espera a que el de adelante haga pie.
  const lleno = pasaron && m.jugadores.some((q) => q !== j && vivo(q) && q.x + q.w > de * T - 8 && q.x < (a + 1.5) * T && q.x > j.x);
  return j.x + j.w >= de * T - 3 ? (lleno ? 0 : DER | pulso(m, SALTAR)) : lleno && j.x > de * T - 40 ? 0 : e.pasar(m, j, de * T);
};
/** Un piso de arriba al que se entra por un hueco que rompió una persona: se dan vuelta de a uno abajo del hueco, vuelven por el techo y se paran atrás de la caja. Recién cuando ella ya subió. En casillas: el hueco, la fila del piso de arriba y dónde se para el primero. */
export const porElHueco = (hueco: number, fila: number, atras: number): Tramo => (m, j, e) => {
  const b = m.bloques[0], alto = (q: Jugador) => q.y + q.h / 2 < fila * T, gente = e.gente(m), x = hueco * T + 10;
  // Quedó de este lado de la caja que cayó: se da vuelta, sube por el hueco y le cae arriba.
  if (b.y > fila * T && !alto(j) && j.x + j.w <= b.x + 2) return j.s > 0 ? (j.x < b.x - 3 * T ? null : pulso(m, ACCION)) : hacia(j, x);
  if (m.grietas.some((q) => q.x >= hueco * T) || b.y > fila * T) return j.s < 0 ? pulso(m, ACCION) : b.y > fila * T && alto(j) ? hacia(j, x) : null;
  if (alto(j)) {
    const llegaron = e.suyos(m).filter((q) => alto(q) && q.id < j.id).length + gente.length;
    if (j.s < 0) { const en = atras * T + 2 - llegaron * 13; return Math.abs(j.x - en) > 2 || !j.piso ? colgado(m, j, en, 2) : pulso(m, ACCION); }
    return j.x > b.x ? pulso(m, ACCION) : null;
  }
  if (!gente.some(alto)) return null;
  if (j.s < 0) return hacia(j, x);
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  // De a uno: el que sigue espera al lado.
  const k = turno(j, m.jugadores.filter((q) => vivo(q) && !alto(q)), x), sube = m.jugadores.some((q) => q !== j && vivo(q) && Math.abs(q.x - x) < 16 && !alto(q) && (q.s < 0 || k > 0));
  if (k || sube) return e.pasar(m, j, x - 24 - Math.max(0, k - 1) * 13);
  return !j.piso ? hacia(j, x) : Math.abs(j.x - x) > 1 ? e.pasar(m, j, x) : pulso(m, ACCION);
};

/** Un poder que hay uno solo y lo agarra una persona: hasta entonces la esperan antes de donde está. Si un bot lo tocó sin querer, lo aparta y lo deja. */
export const delPrimero: Tramo = (m, j, e) => {
  if (e.gente(m).some((q) => m.poder(q))) e.tareas.set('agarrado', 0);
  if (e.tareas.has('agarrado')) return null;
  const lejos = Math.min(previa(m) + 14, Math.max(...m.jugadores.filter((q) => q !== j).map((q) => q.x)) + 30), x = Math.min(...m.poderes.map((p) => p.x)) - 14;
  if (m.poder(j)) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : lleva(m, j) ? pulso(m, BAJAR) : Math.abs(j.x - lejos) > 4 && j.x < lejos ? e.pasar(m, j, lejos) : j.piso && !e.suyos(m).some((q) => q !== j && Math.abs(q.x - j.x) < 18) ? pulso(m, BAJAR) : 0;
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  // El que arrancó más adelante sigue hasta el primer obstáculo; los otros hacen fila.
  const pasado = (q: Jugador) => q.x > x + 6, mios = e.suyos(m).filter((q) => pasado(q) === pasado(j) && !m.poder(q));
  return e.pasar(m, j, (pasado(j) ? previa(m) : x) - turno(j, mios, 1e6) * 14);
};

/** Una rampa de hielo que se sube por la cabeza de otro, y un imán para el último. Si la persona se planta al pie, suben por ella; si salta o ya subió, uno hace pie para los demás y después cruza por el techo con el imán. En casillas: dónde empieza y termina la rampa, y la fila de arriba. */
export const hacerPie = (rampa: number, borde: number, fila: number): Tramo => (m, j, e) => {
  const alto = (q: Jugador) => q.s > 0 && pies(q) <= fila * T + 2 && q.x > borde * T - 8, abajo = m.jugadores.filter((q) => vivo(q) && !alto(q)), pie = rampa * T - 12, gente = e.gente(m);
  if (!abajo.length) return null;
  if (m.poder(j) === 'techo') return j.x > (borde + 2) * T ? pulso(m, BAJAR) : colgado(m, j, (borde + 2) * T + 4);
  // Arriba esperan corridos, para que el que sube tenga dónde caer.
  if (alto(j)) {
    const sitios = huecos((borde + 2.5) * T, (borde + 9) * T, 15, gente.filter(alto).map((q) => q.x)), k = turno(j, e.suyos(m).filter(alto), 1e6);
    return j.s < 0 || !j.piso ? DER : e.sobre(m, j) ? e.despejar(m, j) : Math.abs(j.x - (sitios[k] ?? (borde + 2.5) * T)) < 4 ? 0 : e.pasar(m, j, sitios[k] ?? (borde + 2.5) * T);
  }
  const cerca = (q: Jugador) => !alto(q) && q.x > pie - 40, firme = gente.find((q) => !alto(q) && q.piso && Math.abs(q.x - pie) < 7 && e.quieto(q) > 30);
  if (firme || !gente.length) e.tareas.delete('pie');
  if (gente.some(alto) || gente.some((q) => cerca(q) && e.salto(q) < 90)) e.tareas.set('suben', m.tick);
  if (firme) e.tareas.delete('suben');
  if (!firme && !e.tareas.has('suben')) return e.seguir(m, j, 0, pie - 3 * T, Math.min(previa(m), pie - 3 * T));
  const suyos = e.suyos(m).filter((q) => !alto(q));
  if (!firme && e.toma('pie', j, suyos.sort((p, q) => Math.abs(p.x - pie) - Math.abs(q.x - pie)))) {
    // No queda nadie más abajo: busca el imán.
    if (abajo.length === 1) return m.poderes.length && !m.poderes[0].de ? va(m, j, e, m.poderes[0].x) : 0;
    return j.piso && e.sobre(m, j) ? e.despejar(m, j) : lleva(m, j) && Math.abs(j.x - pie) < 7 ? 0 : Math.abs(j.x - pie) < 5 ? hacia(j, pie) : e.pasar(m, j, pie);
  }
  const base = firme ?? m.jugadores.find((q) => q.id === e.tareas.get('pie')), resto = suyos.filter((q) => q !== base);
  // Primero suben las personas que quieren, y después de a uno.
  const k = turno(j, resto, pie) + gente.filter((q) => !alto(q) && q !== firme && cerca(q)).length;
  if (k || !base || !base.piso || Math.abs(base.x - pie) > 7) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : e.pasar(m, j, pie - 3 * T - Math.max(0, k - 1) * 13);
  return trepaPie(m, j, base);
};
/** Por la cabeza de quien está al pie de la rampa, y de ahí para arriba. */
export const trepaPie = (m: Mundo, j: Jugador, base: Jugador): number => {
  if (pies(j) <= base.y && j.x > base.x - j.w) return DER | (j.piso ? pulso(m, SALTAR) : SALTAR);
  return base.x - j.x > 26 ? pasar(m, j, base.x - 20) : DER | pulso(m, SALTAR);
};
