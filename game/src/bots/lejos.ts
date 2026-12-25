// Salas de "A saltos": alguien hace pie para que otro llegue arriba, e impulsores que lanzan siempre igual de lejos.
import type { Jugador, Mundo } from '../sim/mundo';
import { alPortal, encima, hacia, lleva, pasar, pulso } from './andar';
import { pies, previa, Propio } from './comun';
import { DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';
import { turno } from './salas';

type Tramo = NonNullable<Propio['antes']>;
/** ¿Tiene los pies en la fila `f` o más arriba? */
export const arribaDe = (j: Jugador, f: number) => pies(j) <= f * T;
/** Se sube a la cabeza de `pie`, que está quieto, y de ahí salta derecho hasta la fila `f`. */
export const porCabeza = (m: Mundo, j: Jugador, pie: Jugador, f: number): number => {
  if (arribaDe(j, f)) return 0;
  if (pies(j) <= pie.y && Math.abs(j.x - pie.x) < 14) return hacia(j, pie.x) | (j.piso ? pulso(m, SALTAR) : 0);
  if (!pie.piso) return 0;
  return Math.abs(pie.x - j.x) > 26 ? pasar(m, j, pie.x) : hacia(j, pie.x) | pulso(m, SALTAR);
};
/** Quién hace pie en `x`: una persona que se planta ahí o, si ella salta en el lugar sin llegar, un bot. Devuelve también a quién le toca subirse, si no es ella. `suelo`: de quienes todavía están abajo. */
export function piesDe(m: Mundo, e: Equipo, x: number, suelo: (q: Jugador) => boolean): { pie?: Jugador; sube?: Jugador } {
  const gente = e.gente(m).filter(suelo), suyos = e.suyos(m).filter(suelo).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x) || p.id - q.id);
  const sube = (nombre: string, quienes: Jugador[]) => quienes.find((q) => e.toma(nombre, q, quienes));
  const firme = gente.find((q) => q.piso && Math.abs(q.x - x) < 12 && !e.sobre(m, q) && e.quieto(q) > 25 && e.salto(q) > 60);
  if (firme) { e.tareas.delete('pie'); return { pie: firme, sube: sube('sube', suyos) }; }
  if (gente.some((q) => !q.piso && Math.abs(q.x - x) < 30 && !(e.teclas(q.id) & (DER | IZQ)))) e.tareas.set('salta', 0);
  if (suyos.length > 1 && e.gente(m).every((q) => q.piso && !suelo(q))) e.tareas.set('salta', 0);
  if (!e.tareas.has('salta')) return {};
  // Si las personas ya pasaron, los que quedan se ayudan entre ellos.
  if (gente.length) { e.tareas.delete('sube'); return { pie: sube('pie', suyos) }; }
  const pie = sube('pie', suyos);
  return { pie, sube: sube('sube', suyos.filter((q) => q !== pie)) };
}
/** El que hace pie: va a su lugar y, con alguien encima, no se mueve. */
const hacePie = (m: Mundo, j: Jugador, e: Equipo, x: number): number =>
  (j.piso && e.sobre(m, j) ? e.despejar(m, j) : lleva(m, j) && Math.abs(j.x - x) < 10 ? 0 : e.pasar(m, j, x));

/** El de arriba prende lo liviano para los demás. Sube quien se para en la cabeza de otro, en `x`. En casillas: dónde se arma, la fila de arriba y dónde empieza ese piso. */
export const livianoArriba = (x: number, fila: number, borde: number): Tramo => (m, j, e) => {
  const b = m.botones[0], arriba = (q: Jugador) => arribaDe(q, fila), vivos = m.jugadores.filter(vivo);
  if (vivos.every((q) => arriba(q) && (q.piso || q.x > borde * T + 4 * T))) return null;
  if (arriba(j)) {
    if (!j.piso) return DER;
    // Aprieta uno solo, si no hay una persona; los demás hacen lugar.
    if (!e.gente(m).some((q) => arriba(q) && q.x < b.x + 2 * T) && e.toma('prende', j, e.suyos(m).filter(arriba).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x)))) return hacia(j, b.x + 8, 3);
    return j.piso && e.sobre(m, j) ? e.despejar(m, j) : e.pasar(m, j, b.x + 3 * T + turno(j, e.suyos(m).filter((q) => arriba(q) && q.id !== e.tareas.get('prende')), 1e6) * 13);
  }
  if (b.activo) return subeLiviano(m, j, x, borde);
  if (vivos.some(arriba)) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : lleva(m, j) || Math.abs(j.x - x * T) < 14 ? 0 : e.seguir(m, j, 0, (x - 5) * T, (x - 5) * T);
  const { pie, sube } = piesDe(m, e, x * T, (q) => !arriba(q));
  if (j === pie) return hacePie(m, j, e, x * T);
  if (j === sube && pie) return trepaLiviano(m, j, pie, fila, x);
  return e.seguir(m, j, 0, (x - 5) * T, Math.min(previa(m), (x - 5) * T));
};
/** Desde la cabeza de otro, por lo liviano, hasta el piso de arriba. */
export const trepaLiviano = (m: Mundo, j: Jugador, pie: Jugador, fila: number, x: number): number =>
  (!j.piso && arribaDe(j, fila + 2) ? DER | SALTAR : j.x > (x + 1) * T ? IZQ : porCabeza(m, j, pie, fila - 1));
/** Con lo de abajo prendido alcanza con saltar en su lugar e irse para el piso de arriba. */
export const subeLiviano = (m: Mundo, j: Jugador, x: number, borde: number): number =>
  (!j.piso ? (arribaDe(j, 7) ? DER : 0) | SALTAR : j.x > (borde - 4) * T - 12 ? IZQ : j.x < x * T - 2 ? pasar(m, j, x * T) : pulso(m, SALTAR));

/** Va hasta `x` sin bajarse del piso donde está: salta si adelante se corta o hay un escalón. */
export const sinBajar = (m: Mundo, j: Jugador, x: number): number => {
  const d = hacia(j, x), en = (y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor((d & DER ? j.x + j.w + 2 : j.x - 3) / T)] ?? '.';
  return d | (d && j.piso && (!'#-'.includes(en(pies(j) + 2)) || en(pies(j) - 2) === '#') ? pulso(m, SALTAR) : 0);
};
/** Un impulsor que se pasa del pozo: suben por la cabeza de otro, uno se para en el poste para atajar al que llega volando y el que hizo pie cruza último. En casillas: dónde se hace pie, la fila del piso de arriba, el poste y la fila desde la que ya es el pozo. */
export const atajar = (x: number, fila: number, poste: number, pozo: number): Tramo => (m, j, e) => {
  const abajo = (q: Jugador) => pies(q) > pozo * T && q.x < poste * T, arriba = (q: Jugador) => !abajo(q) && (arribaDe(q, fila) || q.x > (poste - 2) * T), suelo = (q: Jugador) => !abajo(q) && !arriba(q);
  const vivos = m.jugadores.filter(vivo), enPoste = (q: Jugador) => q.piso && Math.abs(q.x - poste * T) < 8 && pies(q) <= (fila - 1) * T;
  if (abajo(j)) return m.jugadores.every((q) => q.dentro || abajo(q)) ? null : IZQ;
  if (j.envion) return 0;
  // Quedó apoyado en la punta del poste, al lado de quien lo atajó.
  const tope = vivos.some((q) => q !== j && enPoste(q));
  if (tope && j.x > (poste - 1.5) * T) return hacia(j, (poste - 1) * T + 2, 0);
  if (arriba(j)) {
    if (!e.gente(m).some(enPoste) && e.toma('poste', j, e.suyos(m).filter(arriba).sort((p, q) => Math.abs(p.x - poste * T) - Math.abs(q.x - poste * T)))) {
      // Una persona quedó del otro lado del poste y lo empuja para bajar: le hace lugar.
      const pide = e.empuja(m, j);
      if (pide && pide.x > j.x) e.tareas.set('cede', m.tick);
      const cede = m.tick - (e.tareas.get('cede') ?? -999) < 90;
      if (vivos.every((q) => q === j || abajo(q) || (cede && !e.esBot(q) && q.x > j.x)) && m.jugadores.every((q) => !q.muerto)) return hacia(j, (poste - 1) * T + 2, 0);
      return j.piso || j.x < (poste - 3) * T ? sinBajar(m, j, poste * T) : hacia(j, poste * T);
    }
    // Los demás bajan cuando ya bajó una persona o hay quien ataje.
    return j.x < (poste - 3) * T ? sinBajar(m, j, (poste - 2) * T) : e.gente(m).some(abajo) || vivos.some(enPoste) ? DER : 0;
  }
  // Pasó el impulsor sin que lo lanzara: lo pisa de nuevo cuando hay quien ataje.
  if (j.x > (poste - 4) * T) return tope ? IZQ : 0;
  const { pie, sube } = piesDe(m, e, x * T, suelo), solo = vivos.filter(suelo).length === 1;
  // Ya subieron todos: cruza cuando hay alguien en el poste, y si no, espera.
  if (solo) return vivos.some((q) => enPoste(q) && (e.esBot(q) || e.quieto(q) > 20)) ? (j.piso && e.sobre(m, j) ? e.despejar(m, j) : pasar(m, j, poste * T)) : e.pasar(m, j, x * T);
  if (j === pie) return hacePie(m, j, e, x * T);
  if (j === sube && pie) return porCabeza(m, j, pie, fila);
  return e.seguir(m, j, 0, (x - 3) * T, Math.min(previa(m), (x - 3) * T));
};

/** Va hacia `x` saltando los relojes que tiene adelante, para dejárselos a otro. Toma carrera a la distancia justa y espera a que no haya nadie encima ni pegado adelante. */
const sinReloj = (m: Mundo, j: Jugador, x: number): number => {
  const d = Math.sign(x - j.x), r = m.relojes.find((q) => Math.abs(q.y + q.h - pies(j)) < 2 * T && (q.x - j.x) * d > 0 && (q.x - j.x) * d < 58), va = pasar(m, j, x);
  if (!r) return va;
  const falta = (r.x + r.w / 2 - j.x - j.w / 2) * d;
  // En el aire: si va a caer encima, frena antes.
  if (!j.piso) return j.vy < 0 ? va | (falta < 21 ? SALTAR : 0) : falta > 9 && falta < 26 ? 0 : va & ~SALTAR;
  if (falta > 19) return va & ~SALTAR;
  if (falta < 9) return d > 0 ? IZQ : DER;
  return m.jugadores.some((q) => q !== j && vivo(q) && Math.abs(q.x - j.x) < 26 && (q.x - j.x) * d > -11 && q.y < pies(j)) ? 0 : (d > 0 ? DER : IZQ) | pulso(m, SALTAR);
};
/** Ida por abajo, escalera en la punta y vuelta por arriba, saltando los relojes si son de otro. En casillas: la escalera, la fila de arriba y adónde se vuelve. */
export const idaYVuelta = (m: Mundo, j: Jugador, punta: number, fila: number, hasta: number, deja: boolean): number => {
  if (arribaDe(j, fila)) return Math.abs(j.x - hasta * T) < 3 ? 0 : (deja ? sinReloj : pasar)(m, j, hasta * T);
  if (j.x > punta * T - 8) return hacia(j, punta * T + 4) | (j.piso ? pulso(m, SALTAR) : 0);
  return (deja ? sinReloj : pasar)(m, j, (punta + 2) * T);
};
/** Cada uno con su reloj: quien sostiene el puente cruza último y con lo justo, así que los demás le dejan los relojes. En casillas: el borde del puente, su otra orilla, la escalera de la punta y la fila de arriba. */
export const relojesParaOtro = (borde: number, orilla: number, punta: number, fila: number): Tramo => (m, j, e) => {
  const a = m.botones.find((q) => !q.fijo)!, b = m.botones.find((q) => q.fijo)!, gente = e.gente(m), suyos = e.suyos(m);
  const arriba = (q: Jugador) => arribaDe(q, fila), aca = (q: Jugador) => !arriba(q) && q.x < borde * T, va = (q: Jugador) => (arriba(q) ? 2 * punta * T - q.x : q.x);
  const pisa = gente.some((q) => q.piso && !arriba(q) && q.x + q.w > a.x && q.x < a.x + a.w && e.quieto(q) > 15);
  if (pisa) e.tareas.delete('puente');
  // Las personas pasaron de largo del botón, o alguna espera del otro lado: se lo sostiene un bot.
  else if (!b.activo && (gente.every((q) => arriba(q) || q.x > a.x + a.w + 8) || gente.some((q) => !arriba(q) && q.x > a.x + a.w + 8 && !a.activo && e.quieto(q) > 40) || e.tareas.has('puente')) && e.toma('puente', j, suyos.filter(aca).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x) || p.id - q.id)))
    return j.piso && e.sobre(m, j) ? e.despejar(m, j) : e.pasar(m, j, a.x + 8);
  if (arriba(j) && b.activo && j.x < b.x + 2 * T) {
    // Espera a la persona al lado del portal, pero con el reloj por agotarse entra: ahí se frena.
    const x = m.portal.x + 2, apuro = suyos.some((q) => q.queda < 10 * 60) || gente.some((q) => arriba(q) && Math.abs(q.x - x) < 5 * T) || m.jugadores.some((q) => q.dentro);
    if (j.piso && e.sobre(m, j) && !m.abierto) return e.despejar(m, j);
    if (m.farol.de < 0 || !apuro) return Math.abs(j.x - (x + 2 * T)) < T && m.farol.de >= 0 ? 0 : pasar(m, j, x + 2 * T);
    return m.abierto && Math.abs(j.x - x) < 8 ? alPortal(m, j) : m.abierto || m.farol.de === j.id ? pasar(m, j, x) : 0;
  }
  const ultimo = e.tareas.get('puente') === j.id, lejos = Math.max(...gente.map(va));
  if (aca(j)) {
    // Cruza con el puente armado, detrás de una persona o mientras ella lo sostiene.
    const puede = b.activo || a.activo && (pisa || lejos > orilla * T);
    if (!puede) return e.seguir(m, j, 0, a.x + a.w + T, Math.min(previa(m), a.x - 16));
  } else if (!pisa && !b.activo && !gente.some(aca) && va(j) > lejos - T && !m.abierto) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : 0;
  // Arriba, el primero aprieta el botón y los demás se corren.
  return j.piso && e.sobre(m, j) ? e.despejar(m, j) : idaYVuelta(m, j, punta, fila, b.activo ? b.x / T - 4 + turno(j, suyos, 0) * 0.9 : b.x / T, !ultimo);
};

/** Medidas de una sala de semillas propias con dos impulsores, en casillas: dónde se hace pie, la fila del de arriba, el muro y dónde esperan los que terminaron. */
interface EnElAire { x: number; fila: number; muro: number; espera: number }
/** Los impares cruzan por el impulsor de arriba, y para subir les hace pie el segundo; los pares, por el de abajo. Del otro lado se da vuelta: cada impar le pone la cabeza a su par debajo de las semillas altas. */
export const porSuSemilla = (m: Mundo, j: Jugador, { x, fila, muro, espera }: EnElAire, sigue: boolean): number | null => {
  const k = m.jugadores.indexOf(j), dos = m.jugadores[1], borde = (muro - 5) * T;
  const sube = (q: Jugador) => !q.muerto && !(m.jugadores.indexOf(q) % 2) && q.x < borde, suben = m.jugadores.filter(sube);
  const suyas = (q: Jugador) => m.semillas.filter((s) => s.de === q.id && s.x > (muro + 1) * T);
  if (j.envion) return 0;
  // De a uno: chocarse en vuelo deja una semilla atrás.
  const vuela = m.jugadores.some((q) => q !== j && !!q.envion), sale = (q: Jugador) => q !== j && !sube(q) && q.x > (x + 3.6) * T && q.x < muro * T;
  if (j.x < muro * T) {
    const abajo = suben.filter((q) => !arribaDe(q, fila));
    if (sube(j)) {
      if (arribaDe(j, fila)) return j.piso && (vuela || m.jugadores.some(sale)) ? 0 : DER | (j.piso && m.jugadores.some((q) => q.x > j.x && q.x < j.x + 14 && pies(q) === pies(j)) ? pulso(m, SALTAR) : 0);
      // De a uno; los que siguen esperan atrás.
      const turnoDe = abajo.reduce((p, q) => (pies(q) < pies(p) - 2 || (Math.abs(pies(q) - pies(p)) <= 2 && q.x > p.x) ? q : p));
      return j === turnoDe && Math.abs(dos.x - x * T) < 3 && dos.piso ? porCabeza(m, j, dos, fila) : hacia(j, (x - 2) * T - 2 - abajo.filter((q) => q.x > j.x || (q.x === j.x && q.id < j.id)).length * 13);
    }
    // Quedó arriba sin que le toque: baja por la punta.
    if (arribaDe(j, fila) && j.x < borde) return IZQ;
    if (j === dos && suben.length) return lleva(m, j) && Math.abs(j.x - x * T) < 8 ? 0 : pasar(m, j, x * T);
    const libre = !vuela && !suben.some((q) => arribaDe(q, fila)) && m.jugadores.every((q) => q === j || (q.x > muro * T && !q.envion) || sube(q) || q.x < j.x || (q.x === j.x && q.id < j.id));
    return !j.piso ? 0 : sigue && libre ? pasar(m, j, muro * T) : hacia(j, (x + 3.4) * T - turno(j, m.jugadores.filter((q) => q !== dos && !sube(q) && q.x < muro * T), 1e6) * 13);
  }
  const par = m.jugadores[k % 2 ? k - 1 : k + 1], [mia] = suyas(j);
  if (k % 2 && mia) {
    const pie = mia.x - 2;
    return Math.abs(par.x - pie) > 3 || !par.piso ? (Math.abs(j.x - pie) < 20 && j.piso && !lleva(m, j) ? hacia(j, pie - 22) : 0) : Math.abs(j.x - par.x) < 14 ? hacia(j, par.x) | pulso(m, SALTAR) : pasar(m, j, par.x);
  }
  if (mia) return Math.abs(mia.x - 2 - j.x) < 14 ? hacia(j, mia.x - 2) | pulso(m, SALTAR) : pasar(m, j, mia.x - 2);
  const alta = par && !(k % 2) ? suyas(par)[0] : undefined;
  if (alta) return Math.abs(j.x - alta.x + 2) < 2 ? 0 : lleva(m, j) ? hacia(j, alta.x - 2) : pasar(m, j, alta.x - 2);
  return m.semillas.length ? (j.x < (espera + k * 0.8) * T - 3 ? (lleva(m, j) ? DER : pasar(m, j, (espera + k * 0.8) * T)) : 0) : null;
};
/** Los bots con su semilla, sin cruzar el muro antes que una persona, salvo el que tiene que subir primero. */
export const semillasEnElAire = (sala: EnElAire): Tramo => (m, j, e) => {
  if (!m.semillas.length) return null;
  if (m.jugadores.some((q) => !e.esBot(q) && (q.dentro || q.x > sala.muro * T || !!q.envion))) e.tareas.set('paso', 0);
  if (e.gente(m).some((q) => q.x > 2 * T)) e.tareas.set('cerca', 0);
  const paso = e.tareas.has('paso');
  // A otro solo se le sube encima cuando le hace pie.
  const k = m.jugadores.indexOf(j), dos = m.jugadores[1], par = m.jugadores[k - 1];
  const enLugar = j.x > sala.muro * T ? k % 2 === 1 && encima(j, par) : Math.abs(dos.x - sala.x * T) < 3 && encima(j, dos);
  if (j.piso && e.sobre(m, j) && !enLugar) return e.despejar(m, j);
  // Nadie arranca hasta que una persona se acerca.
  if (!paso && j.x < sala.muro * T && !e.tareas.has('cerca')) return e.seguir(m, j, 0, (sala.x - 1) * T, (sala.x - 1) * T);
  return porSuSemilla(m, j, sala, paso);
};
