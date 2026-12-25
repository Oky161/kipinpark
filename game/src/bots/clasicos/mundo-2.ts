// "Clásicos", mundo 2: la solución de cada nivel.
import { PISO_AVISO } from '../../sim/constantes';
import type { Jugador, Mundo } from '../../sim/mundo';
import { hacia, ir, lleva, montar, pasar, pulso } from '../andar';
import { DER, IZQ, SALTAR, T } from '../equipo';
import { alFinal, andar, Bloque, cadena, CORRE, encimaDe, encimaDeAlguien, hace, Hace, Lift, memoria, persona, pies, quieto, Reparto, salta, sobre, sube, toma, trepar, va, vivos } from './comun';
import { atadosEnFila, ceder, enSoga, lejosDe, puntas, relevo } from './soga';

// ---------- 2-1: cruzar el pozo atados, y bajar a alguien hasta la lámpara ----------
/** Quién sube a la plataforma lo elige la persona. El bot le hace de escalón; si ella se queda quieta contra la pared, es ella el escalón y sube él. */
function eligeLaPersona(m: Mundo, r: Reparto, orilla: number, alto: number, piso: number): void {
  const van = vivos(m), ultimo = van.length - 1, deBot = puntas.get(m) ? ultimo : 0, primero = van[deBot], otro = van[ultimo - deBot];
  if (van.some((q) => q.cuelga || (pies(q) > piso + 2 && q.x > orilla - 40))) return;
  const arriba = (q: Jugador) => q.piso && pies(q) <= alto && q.x > orilla - 14;
  // Subió el de la otra punta: los que se tiran son los que quedaron abajo.
  if (arriba(otro) && !arriba(primero)) { puntas.set(m, !puntas.get(m)); return; }
  // Mientras uno está saltando a la plataforma ya está decidido.
  if (van.length > 2 || van.some((q) => q.x > orilla - 9 || pies(q) < piso - 16) || van.filter(r.son).length !== 1) return;
  const bot = van.find(r.son)!, ella = van.find((q) => q !== bot)!, espera = quieto(m, ella);
  if (van.some((q) => q.x < orilla - 9 * T)) return;
  const sube = encimaDe(ella, bot) || !ella.piso ? true : espera > 150 && ella.x > orilla - 60 && pies(ella) === piso ? false : null;
  const antes = memoria(m, r).quien.get('sube') ?? ella.id, ahora = sube === null ? antes : sube ? ella.id : bot.id;
  memoria(m, r).quien.set('sube', ahora);
  puntas.set(m, van[ultimo].id === ahora);
}

const colgados: Hace = (m, j, r) => {
  const alto = 4 * T, orilla = 41 * T, fin = 55 * T, piso = 6 * T, dos = m.nivel.mapa[7][30] !== '#', x0 = 432, x1 = dos ? 512 : 464;
  const van = vivos(m), arriba = (q: Jugador) => pies(q) <= alto && q.x > orilla - 14, hondo = Math.round((m.cuna.y - alto) / (3 * T));
  const empezo = van.some((q) => q.x > x0 - 14), llegaron = van.every((q) => q.x >= x1 - 11);
  if (llegaron && r.sala) eligeLaPersona(m, r, orilla, alto, piso);
  const { fila, p } = atadosEnFila(m, j, empezo), n = fila.length, a = fila[p - 1], b = fila[p + 1], cuelgan = Math.min(hondo, n - 1), sostiene = n - cuelgan - 1;
  if (van.every((q) => pies(q) <= piso && q.x > fin - 14)) return m.abierto || m.farol.de < 0 || van.length < 3 ? alFinal(m, j) : m.farol.de === j.id ? pasar(m, j, m.portal.x + 2) : ceder(j, b, false, 67 * T - 13 - 13 * p, 1);
  const cruzo = (q: Jugador) => q.x >= x1 - 11 && (q.piso || q.x >= x1);
  if (!van.every(cruzo) && !van.some(arriba)) {
    // El pozo, de a uno: el de adelante hace lugar y el de atrás se arrima.
    if (salta.has(j)) { if (!j.piso) return DER; salta.delete(j); }
    const cubo = (q: Jugador) => dos && q.x > 452 && q.x < 480 && pies(q) <= piso;
    // Quedó colgado de un escalón antes del pozo: se trepa.
    if (j.cuelga && j.x < x0 - 40) return DER;
    // Se quedó corto en el pozo: se agarra del filo para el lado del que lo sostiene.
    if (!j.piso && j.x > x0 - 11 && !cruzo(j) && (a ? cruzo(a) || cubo(a) : false)) return DER;
    if (j.cuelga || (!j.piso && pies(j) > piso + 2 && j.x > x0 - 12)) return 0;
    // Se cayó alguien: lo suben caminando para atrás o para adelante.
    const caido = [a, b].find((q) => q && !cruzo(q) && (q.cuelga || pies(q) > piso + 4) && q.x > x0 - 12);
    // Si cayó uno del medio, lo suben los que ya pasaron, y los de atrás le aflojan la soga.
    if (caido && caido === a && fila[p - 2] && cruzo(fila[p - 2])) return j.x < x0 - 14 ? DER : 0;
    if (caido) return cubo(j) ? 0 : caido.x > j.x ? IZQ : DER;
    // Los de los costados hacen lugar para que lo puedan subir.
    if (!cruzo(j) && a && j.piso && van.some((q) => q.cuelga)) return hacia(j, Math.min(a.x - 24, x0 - 17), 3);
    if (cruzo(j) && b && van.some((q) => q.cuelga)) return hacia(j, Math.min(b.x + 24, orilla - 13 - 13 * p), 3);
    if (cruzo(j)) return b && !cruzo(b) ? va(m, j, dos ? x1 + 7 : x1 + 20, 1) : enSoga(m, j, fila, p, orilla - 13);
    if (cubo(j)) {
      if (b && !cubo(b)) return j.piso ? hacia(j, 476, 0) : hacia(j, 470);
      if (a && !(cruzo(a) && a.x > x1 + 4)) return j.piso ? hacia(j, 454, 0) : 0;
      if (j.x < 477) return DER;
      salta.add(j);
      return DER | pulso(m, SALTAR);
    }
    if (j.x < x0 - 60 || !j.piso) return enSoga(m, j, fila, p, x0 - 17, 1, x0 - 17);
    const libre = !a || (dos ? cubo(a) && a.x > 474 && a.piso : a.piso && a.x >= x1 + 18), junto = !b || (b.piso && j.x - b.x < 26);
    if (!a || cruzo(a) || cubo(a)) {
      // Camina hasta la punta sin saltar, y ahí espera a que los dos de al lado estén en su lugar.
      if (j.x < x0 - 19) return enSoga(m, j, fila, p, x0 - 17, 1, x0 - 17) || (libre ? DER : 0);
      if (j.x < x0 - 4) return b && lejosDe(j, b) > 30 ? 0 : DER;
      if (!libre || !junto) return 0;
      salta.add(j);
      return DER | pulso(m, SALTAR);
    }
    return enSoga(m, j, fila, p, x0 - 17, 1, x0 - 17);
  }
  const paso = (q: Jugador) => q.x > fin - 13 && pies(q) <= piso && q.piso;
  const c = fila.findIndex((q, i) => i <= sostiene && !arriba(q) && !paso(q));
  if (c >= 0 && !fila.some((q) => q.x > orilla && pies(q) > piso + 2)) {
    // La persona hace de escalón donde se haya parado: se sube desde ahí.
    const pie = fila[c + 1];
    if (r.sala && n === 2 && p === c && !r.son(pie) && pies(pie) === piso && quieto(m, pie) > 60 && pie.x > orilla - 60) {
      if (!encimaDe(j, pie) || !j.piso) return salta.has(j) && !j.piso ? DER : (salta.delete(j), pies(j) < pie.y || !j.piso ? hacia(j, pie.x + 2) : montar(m, j, pie));
      if (j.x < Math.min(pie.x + 6, orilla - 13)) return DER;
      if (j.x < orilla - 34) return 0;
      salta.add(j);
      return DER | pulso(m, SALTAR);
    }
    if (p < c) return va(m, j, orilla + 18 + 16 * (c - 1 - p), 3);
    if (p <= c + 1) return relevo(m, j, fila, p, c, piso, { espera: orilla - 13, pie: orilla - 28, borde: orilla - 14, salto: orilla - 13 }, r.sala);
    const x = orilla - 28 - 15 * (p - c - 1);
    // Tapa el lugar de otro: vuelve a la fila.
    if (j.piso && j.x > x + 8 && !lleva(m, j)) return pasar(m, j, x);
    // Quedó arriba de otro que espera: se baja, si no nadie puede saltarlos.
    const sigue = enSoga(m, j, fila, p, 0);
    return j.piso && encimaDeAlguien(m, j) ? IZQ : sigue && andar(m, j, x, 3);
  }
  const quien = fila[sostiene], bajo = (q?: Jugador) => !!q && !paso(q) && (!q.piso || pies(q) > piso);
  if (p > sostiene) {
    // Los que cuelgan: se dejan caer cuando el de arriba está cerca, y después dependen de él.
    if (paso(j)) return b && !paso(b) ? DER : ceder(j, b, false, 67 * T - 13, 1);
    if (!j.piso) return 0;
    if (a && !a.piso) return DER;
    return quien.x >= orilla + 16 && (quien.x < orilla + 50 || !r.son(quien)) ? DER : 0;
  }
  if (p < sostiene) {
    // Se le adelantó uno que va después: lo pasa.
    if (j.piso && fila.some((q, i) => i > p && q.piso && pies(q) === pies(j) && q.x > j.x && q.x - j.x < 20)) return pasar(m, j, j.x + 40);
    // La soga le queda corta para saltar al que viene atrás: vuelve un poco.
    if (j.piso && b && pies(b) === pies(j) && j.x - b.x > 48) return IZQ;
    const atras = fila.filter((q, i) => i > p && pies(q) === pies(j)).sort((q, o) => o.x - q.x)[0];
    // Hasta tener la lámpara nadie baja de la plataforma: puede hacer falta volver.
    return ceder(j, atras && b && atras.x > b.x ? atras : b, false, m.farol.de < 0 ? 54 * T - 14 * p : 67 * T - 13 - 13 * p, 1);
  }
  // El que sostiene: espera a que bajen todos, y pasa con ellos por la lámpara.
  if (fila.some((q, i) => i > p && q.piso && q.x < orilla)) return hacia(j, orilla + 22, 4);
  if (m.farol.de < 0) { const ultimo = fila[n - 1], falta = m.farol.x - 1 - ultimo.x; return Math.abs(falta) < 2 ? 0 : falta > 0 ? DER : IZQ; }
  return ceder(j, b, bajo(b), 67 * T - 13 - 13 * p, 1);
};

// ---------- 2-3: la lámpara a la izquierda, la vuelta por la derecha y todos adentro ----------
/** Desde cuándo cuelga quien se tiró a buscar la lámpara. */
const colgando = new WeakMap<Jugador, { tick: number; desde: number }>();
const anillo: Hace = (m, j, r) => {
  const techo = 4 * T, izq = 4 * T, der = 22 * T, suelo = 11 * T, escalon = 10 * T, escalonFin = 9 * T, meseta = 8 * T, van = vivos(m);
  const encimaDelAnillo = (q: Jugador) => pies(q) <= techo && q.x > izq - 12 && q.x < der;
  // De a dos, el que se quedó quieto en la punta hace de escalón, y el que se subió a la cabeza del otro es el que se tira.
  if (van.length === 2 && m.farol.de < 0 && m.tick > 60) {
    const { fila: [abajo, cuelga] } = atadosEnFila(m, j, true);
    if (van.every(encimaDelAnillo) && (encimaDe(abajo, cuelga) || (j === abajo && cuelga.piso && cuelga.x < izq + 12 && !encimaDe(cuelga, abajo) && quieto(m, cuelga) > 90))) puntas.set(m, !puntas.get(m));
  }
  const { fila, p } = atadosEnFila(m, j, m.tick > 1), n = fila.length, a = fila[p - 1], b = fila[p + 1], cuelgan = n < 4 ? 1 : 2, sostiene = n - cuelgan - 1;
  const adentro = (q: Jugador) => pies(q) <= meseta && pies(q) > techo + 8 && q.x > 11 * T - 12 && q.x < 20 * T;
  // Ya adentro, el que quedó lejos se arrima: si no, la soga frena al que tiene que pasar.
  const lejano = [a, b].find((q) => q && !q.dentro && lejosDe(j, q) > m.reglas.cuerda! * T - 12);
  if (van.every(adentro) && lejano && j.piso && m.farol.de !== j.id) return hacia(j, lejano.x);
  // Los que están entre la lámpara y el portal se quedan quietos: si saltan todos a la vez, se chocan en el aire.
  const luz = van.find((q) => q.id === m.farol.de);
  if (van.every(adentro) && !m.abierto && luz && luz !== j && !encimaDe(j, luz) && j.x > luz.x && j.x < m.portal.x - 6) return 0;
  // Entrar corta la soga: nadie entra hasta que todos hacen pie bien adentro.
  if (van.every((q) => adentro(q) && q.piso && q.x > 11 * T - 4) || (m.abierto && n < m.jugadores.length)) return alFinal(m, j);
  // Primero la lámpara: se descuelgan los de la punta de atrás.
  if (m.farol.de < 0) {
    if (cuelgan === 1 && p >= sostiene) {
      // Dejarse caer no alcanza: el último se tira desde la cabeza del que sostiene.
      if (p === sostiene) {
        if (!encimaDelAnillo(j)) return 0;
        if (pies(b) <= techo) return va(m, j, izq + 1, 1);
        // No llegó: lo sube y se prueba de nuevo.
        const v = colgando.get(b) ?? { tick: -9, desde: 0 };
        if (v.tick < m.tick - 2) v.desde = m.tick;
        v.tick = m.tick; colgando.set(b, v);
        return m.tick - v.desde > 100 ? DER : 0;
      }
      if (!j.piso) return j.cuelga ? 0 : a.x > izq + 12 && j.x < izq + 4 ? DER : (j.apoyo ?? 1e6) < techo ? (j.x > izq - 13 ? IZQ : 0) : hacia(j, a.x);
      if (encimaDe(j, a)) return a.x < izq + 6 ? IZQ : 0;
      // Recién subido: lo dejan pasar por arriba y no se cruzan en el aire.
      if (a.x > j.x) return 0;
      return a.piso && a.x < izq + 6 ? montar(m, j, a) : va(m, j, izq + 44, 3);
    }
    if (p > sostiene) {
      if (!j.piso) return j.cuelga ? 0 : IZQ;
      const cayo = !b || pies(b) > techo + 4;
      return cayo && (p === sostiene + 1 ? fila[sostiene].x < izq + 44 : a.x < izq + 44) ? IZQ : va(m, j, izq + 2 + 14 * (n - 1 - p), 2);
    }
    if (cuelgan === 1 && b && b.x > izq + 12) return ceder(j, b, false, der - 30, 1);
    return b && (!b.piso || pies(b) > techo) ? hacia(j, izq + 14 * (sostiene - p), 1) : (n < 5 ? va : andar)(m, j, izq + 4 + 14 * (n - 1 - p), 2);
  }
  const subiendo = fila.find((q) => q.x < izq + 4 && pies(q) > techo);
  if (subiendo || (encimaDelAnillo(j) && j.x < izq + 60 && van.some((q) => q.x < izq && !encimaDelAnillo(q)))) {
    if (!j.piso) return 0;
    return ceder(j, b, !!b && b.x < izq + 4 && pies(b) > techo, der - 16 - 14 * p, 1);
  }
  if (pies(j) <= techo && j.x < der) {
    // Por arriba hasta la punta, y para abajo de a uno.
    if (!j.piso) return DER;
    if (a && encimaDelAnillo(a)) return enSoga(m, j, fila, p, 0);
    if (b && encimaDelAnillo(b) && j.x - b.x > m.reglas.cuerda! * T - 10) return 0;
    return DER;
  }
  if (j.x >= 20 * T - 12 && !adentro(j) && pies(j) < suelo - 2 && !(j.piso && encimaDeAlguien(m, j))) return pies(j) - j.h >= 9 * T ? IZQ : 0;
  // Abajo del labio no se puede pasar por arriba de nadie: el que se adelantó sube al escalón y deja el lugar.
  if (j.piso && j.x < 12 * T + 4 && !adentro(j) && fila.some((q, i) => i < p && !adentro(q) && q.x > j.x && q.x < 14 * T && pies(q) > escalon - 14 && (q.x > 9 * T || !q.piso))) return pasar(m, j, 98);
  if (j.x > 10 * T + 4 && !adentro(j)) {
    // Abajo del anillo, en fila para la izquierda.
    if (!j.piso) return IZQ;
    const delante = van.filter((q) => q !== j && !adentro(q) && q.x < j.x && pies(q) > techo + 40);
    // Al caer juntos pueden quedar apilados: los de arriba van con él, no lo tapan.
    const enTorre = (q: Jugador) => encimaDe(q, j) || (q.piso && pies(q) < j.y + 2 && Math.abs(q.x - j.x) < 12 && lleva(m, j));
    const c0 = fila.findIndex((q) => !adentro(q));
    // De a uno por arriba: si ya hay otro cruzando, se baja para atrás.
    const otro = van.some((q) => q !== j && pies(q) < suelo && pies(q) > meseta && q.x > escalonFin && Math.abs(q.x - j.x) < 30 && encimaDeAlguien(m, q));
    if (otro && encimaDeAlguien(m, j) && van.some((q) => q.x < j.x && pies(q) === pies(j) && j.x - q.x < 15)) return DER;
    if (encimaDeAlguien(m, j) && van.some((q) => encimaDe(j, q) && fila.indexOf(q) < p)) return j.x < 21 * T ? DER : 0;
    // Se le adelantó uno que va después: lo salta.
    if (delante.some((q) => j.x - q.x < 20 && fila.indexOf(q) > p && !enTorre(q))) return otro && pies(j) === suelo ? 0 : pasar(m, j, j.x - 60);
    // El que sigue de escalón entra; los demás esperan abajo.
    if (p > c0 + 1) return enSoga(m, j, fila, p, 0, -1) && (delante.some((q) => j.x - q.x < 15 && !enTorre(q)) ? 0 : j.x > 150 + 14 * (p - c0 - 2) ? IZQ : 0);
    if (b && lejosDe(j, b) > m.reglas.cuerda! * T - 4) return 0;
    return delante.some((q) => j.x - q.x < 14 && pies(q) === pies(j)) ? 0 : ir(m, j, -1);
  }
  const c = fila.findIndex((q) => !adentro(q)), sube = fila[c];
  if (c < 0) return van.some((q) => persona(m, r, q) && !(q.piso && q.x > 11 * T - 4)) ? 0 : alFinal(m, j);
  if (p < c) {
    // Ya entraron: hacen lugar, y el último de ellos sube al que falta.
    const tira = c === n - 1 && sube.x > 120 && !sube.piso;
    if (p < c - 1) return ceder(j, fila[p + 1], tira, 20 * T - 13 - 13 * p, 1, 2, 18);
    // Mientras el último viene por abajo, le da soga desde la punta.
    if (c === n - 1) return tira ? DER : pies(sube) > escalon ? hacia(j, m.reglas.cuerda! < 5 ? 168 : 190, 2) : hacia(j, Math.min(m.portal.x - 18, sube.x + m.reglas.cuerda! * T - 14), 3);
    const listo = encimaDe(sube, fila[c + 1]) && fila[c + 1].x > 134;
    return hacia(j, listo || salta.has(sube) ? 196 : 168, 2);
  }
  if (c === n - 1) {
    // El último no tiene de quién treparse: salta y lo suben.
    if (salta.has(j)) { if (!j.piso) return DER; salta.delete(j); }
    if (pies(j) > escalon) return pasar(m, j, 130);
    if (j.x < 141) return DER;
    if (!fila[c - 1].piso || fila[c - 1].x < sube.x + (m.reglas.cuerda! < 5 ? 34 : 76)) return 0;
    salta.add(j);
    return DER | pulso(m, SALTAR);
  }
  if (p <= c + 1) return relevo(m, j, fila, p, c, escalon, { espera: 119, pie: 133, borde: 140, salto: 1e6 });
  return 0;
};

// ---------- 2-2: uno camina con todos encima ----------
const sinFrenar: Hace = (m, j, r) => {
  const piso = 10 * T, borde = 21 * T, fin = 48 * T, van = vivos(m), mem = memoria(m, { son: siempre, espera: 0 });
  const vuelta = sinSalida(m, j, borde, fin, piso);
  if (vuelta !== null) return vuelta;
  // Una persona parada en la punta hace de base, y se le suben ahí. Si nadie se pone, a un bot solo le toca a él después de un rato.
  const deBase = !r.sala ? undefined : van.find((q) => !r.son(q) && q.piso && pies(q) === piso && q.x > borde - 40 && q.x <= borde - 4 && quieto(m, q) > 45), x = deBase ? deBase.x : borde - 18;
  const hay = cadena(m, x, piso, 1);
  // Con personas arriba, arranca cuando están quietas: la que pasa saltando todavía no se subió.
  if (hay.length === van.length && !mem.desde.has('sale') && van.filter((q) => q === hay[0] || r.son(q) || quieto(m, q) > 20).length === van.length) { mem.desde.set('sale', m.tick); mem.quien.set('punta', hay[hay.length - 1].id); }
  const sale = mem.desde.get('sale');
  if (sale === undefined) {
    if (salta.has(j)) { if (!j.piso) return DER; salta.delete(j); }
    // La persona se puso adelante: le deja la base y se le sube.
    if (hay.includes(j) && !(deBase && hay[0] === j)) return 0;
    if (r.sala && !hay.length && van.length === 2 && van.filter(r.son).length === 1 && !hace(m, r, 'ofrece', 240)) return va(m, j, x - 64, 4);
    const faltan = van.filter((q) => !hay.includes(q)).sort((p, q) => q.x - p.x || p.id - q.id), sube = faltan.find((q) => hay.length && pies(q) < piso && Math.abs(q.x - x) < 90);
    if (toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'escala', sube ? [sube] : faltan) === j.id) return pies(j) > piso ? pasar(m, j, hay.length ? x - 14 : x) : trepar(m, j, hay, x, piso, 1);
    return j.piso && j.x < x - 60 ? (j.x < 15 * T - 14 * faltan.indexOf(j) ? andar(m, j, 15 * T - 14 * faltan.indexOf(j), 4) : 0) : pasar(m, j, x - 70);
  }
  const base = van.filter((q) => pies(q) >= piso - 2).sort((p, q) => q.x - p.x)[0];
  if (j.x > fin - 8 && pies(j) >= piso) {
    // Del otro lado: el de abajo espera a que se bajen.
    if (lleva(m, j)) return j.x < fin + 12 ? DER : 0;
    return van.every((q) => q.x > fin - 8 && pies(q) >= piso) || j.x < fin + 5 * T ? alFinal(m, j) : 0;
  }
  if (j === base) return m.tick - sale > 30 || j.x > x + 6 ? DER : 0;
  // Los del medio no hacen nada, tampoco mientras el de arriba está en el aire.
  if (base && base.x > fin + 6) return lleva(m, j) ? 0 : DER;
  if (j.id !== mem.quien.get('punta')) return 0;
  // El de arriba: salta a cada cubo, camina por encima y se deja caer en la torre, que pasó por abajo.
  const alto = Math.min(...m.nivel.mapa.map((f, y) => ('#='.includes(f[47]) ? y * T : 1e6)).filter((y) => y < piso)), cubos = [31, 39, 47].filter((k) => '#='.includes(m.nivel.mapa[alto / T][k])).map((k) => k * T);
  if (!j.piso) return DER;
  if (pies(j) === alto && cubos.some((k) => j.x + j.w > k && j.x < k + T)) return DER;
  const abajo = van.filter((q) => encimaDe(j, q)).sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x))[0];
  if (base && base.x > fin + 6) return DER;
  if (!abajo) return DER;
  const cubo = cubos.find((k) => k + T > j.x), lejos = (cubo ?? 1e6) - j.x - j.w;
  if (lejos >= 0 && lejos <= 15) return DER | pulso(m, SALTAR);
  return hacia(j, abajo.x + CORRE, 1);
};
const siempre = () => true;
/** El piso ya se cayó y quedó atrás alguien, la lámpara o una caja que hacía falta: no hay forma de seguir. Los bots se tiran, así empieza de nuevo. `null`, si se puede seguir. */
function sinSalida(m: Mundo, j: Jugador, borde: number, fin: number, piso: number, cajas: Bloque[] = []): number | null {
  const mem = memoria(m, { son: siempre, espera: 0 }), van = vivos(m);
  const falta = m.pisos.filter((q) => q.t >= PISO_AVISO).length > 3 && (van.some((q) => q.x < borde - 8) || (m.farol.de < 0 && m.farol.x < fin && van.every((q) => q.x > fin - 30)) || cajas.some((b) => b.x < borde - 8 || (b.x < fin && b.y > piso)));
  // El piso no vuelve: una vez que no se puede, no se puede más.
  if (!mem.desde.has('perdido')) { if (!falta) return null; mem.desde.set('perdido', m.tick); }
  if (m.tick - mem.desde.get('perdido')! < 60) return 0;
  if (j.x > (borde + fin) / 2) return j.x > fin + T ? pasar(m, j, fin) : IZQ;
  return j.x > borde - 24 ? DER : m.bloques.length && j.x < 14 * T ? pasarHoyo(m, j, borde) : pasar(m, j, borde);
}

// ---------- 2-4: con las cajas, o entre todos, a lo sumo de a tres de alto ----------
const aCuestas: Hace = (m, j, r) => {
  const piso = 9 * T, borde = 20 * T, bloque = 42 * T, a = m.ascensores[0], van = vivos(m), mem = memoria(m, { son: siempre, espera: 0 });
  const vuelta = a.trabado ? null : sinSalida(m, j, borde, bloque, piso, m.bloques);
  if (vuelta !== null) return vuelta;
  if (a.trabado || a.y > a.base + 2) return enLaSala(m, j, r, a);
  const cajas = [...m.bloques].sort((p, q) => q.x - p.x), tapa = (q: Jugador, b: Bloque) => Math.min(q.x + q.w, b.x + b.w) - Math.max(q.x, b.x), sobreCabeza = (b: Bloque) => van.filter((q) => b.y + b.h === q.y && sobre(q, b)).sort((p, q) => tapa(q, b) - tapa(p, b))[0], base = cajas.length ? cajas.map(sobreCabeza).find((q) => q) : undefined;
  const lleno = (q: Jugador) => { const v: { x: number; y: number; w: number; h: number }[] = [q]; for (let i = 0; i < v.length; i++) for (const o of [...van, ...m.bloques]) if (!v.includes(o) && o.y + o.h === v[i].y && o.x < v[i].x + v[i].w && v[i].x < o.x + o.w) v.push(o); return v.length; };
  /** Los de abajo, del de adelante al de atrás. */
  const abajo = van.filter((q) => q.piso && pies(q) === piso).sort((p, q) => q.x - p.x), pies2 = van.length > 6 ? 2 : 1, total = van.length + cajas.length;
  if (!mem.desde.has('sale')) {
    const arriba = van.filter((q) => pies(q) < piso && q.piso && !(cajas.length ? false : pies(q) === piso - T));
    if (arriba.length + abajo.length === van.length && abajo.length === (cajas.length ? 1 : pies2) && (!cajas.length || lleno(abajo[0]) === total) && van.every((q) => q.piso && (cajas.length > 0 || pies(q) >= piso - 2 * 14))) mem.desde.set('sale', m.tick);
  }
  const sale = mem.desde.get('sale');
  if (sale !== undefined) {
    // Una caja se cayó justo antes del ascensor: un bot se baja y la termina de empujar.
    const resto = cajas.find((b) => b.y + b.h === piso && b.x > bloque && b.x < a.x);
    if (resto && r.sala && !lleva(m, j)) return pies(j) < piso && j.piso ? IZQ : j.x + j.w > resto.x + 1 ? pasar(m, j, resto.x - 14) : DER;
    if (!abajo.includes(j)) return 0;
    if (m.tick - sale < 30 && j.x < borde - 40) return 0;
    // El de adelante marca el paso; el de atrás lo empuja sin separarse.
    const meta = a.x + (cajas.length ? 26 : pies2 === 2 ? 28 : 26);
    // Si atrás viene una persona, no la deja.
    if (r.sala && j === abajo[0] && abajo[1] && j.x - abajo[1].x > 14 && abajo[1].x < borde) return 0;
    return j === abajo[0] ? (j.x < meta ? DER : 0) : j.x < abajo[0].x - 13 || abajo[0].x < meta ? DER : 0;
  }
  return cajas.length ? conResorte(m, j, r, cajas, base) : piramide(m, j, r, pies2);
};
/** Si lleva encima a alguien que no se apoya también en otro. */
const carga = (m: Mundo, j: Jugador) => vivos(m).some((o) => o !== j && pies(o) <= j.y + 1 && pies(o) > j.y - 5 && Math.abs(o.x - j.x) < 12 && !vivos(m).some((q) => q !== j && q !== o && q.y === j.y && Math.abs(o.x - q.x) < 12));
/** Hace rato que falta un bot y la torre no avanza: se bajan todos, vuelven atrás del bloque y empiezan de nuevo. */
function desarma(m: Mundo, r: Reparto, van: number, falta: boolean): boolean {
  if (!r.sala) return false;
  const v = torres.get(m) ?? { van: 0, desde: m.tick, hasta: -1 };
  torres.set(m, v);
  if (m.tick < v.hasta) return true;
  if (van > v.van || !falta || v.hasta > 0) { v.van = v.hasta > 0 ? 0 : van; v.desde = m.tick; v.hasta = -1; }
  if (m.tick - v.desde < 360) return false;
  v.hasta = m.tick + 200;
  return true;
}
const torres = new WeakMap<Mundo, { van: number; desde: number; hasta: number }>();
/** La torre se arma donde se paró la persona, si está cerca del bloque: cuánto se corre de su lugar de siempre. */
function corrida(m: Mundo, r: Reparto, pies2: number): number {
  const p = vivos(m).filter((q) => persona(m, r, q) && q.piso && pies(q) === 9 * T && q.x >= 14 * T && q.x <= (pies2 === 2 ? 266 : 256) && (quieto(m, q) > 15 || lleva(m, q))).sort((a, b) => b.x - a.x)[0];
  // Pegada al bloque no entran dos en su cabeza: la torre va adelante, sin taparle el salto.
  return !p ? 0 : p.x < 226 ? p.x + 19 - (pies2 === 2 ? 220 : 233) : p.x - (pies2 === 2 && p.x >= 239 ? 246 : 233);
}
/** Al lado del bloque: los de abajo caminan, los del medio salen caminando del bloque y los de arriba saltan desde ahí. */
function piramide(m: Mundo, j: Jugador, r: Reparto, pies2: number): number {
  const piso = 9 * T, van = vivos(m), medio = pies2 === 2 ? 3 : Math.min(2, van.length - 2), arriba = van.length - pies2 - medio;
  const dx = corrida(m, r, pies2);
  const xs = (k: number, nivel: number) => (nivel === 0 ? (pies2 === 2 ? [246, 233] : [233]) : (nivel === 1 || k === medio ? (medio === 3 ? [253, 240, 227] : [240, 227]).slice(0, k) : k === 3 ? [247, 234, 221] : k === 1 ? [medio === 3 ? 240 : 234] : [247, 234]));
  const lugares = [...xs(pies2, 0).map((x) => ({ x: x + dx, y: piso })), ...xs(medio, 1).map((x) => ({ x: x + Math.max(-3, dx), y: piso - 14 })), ...xs(arriba, 2).map((x) => ({ x: x + Math.max(-3, dx), y: piso - 28 }))];
  const puesto = (l: { x: number; y: number }) => van.find((q) => q.piso && pies(q) === l.y && Math.abs(q.x - l.x) <= (persona(m, r, q) ? 6 : 4));
  // En las filas de arriba también manda dónde se paró la persona: los demás se corren con ella.
  for (const y of [piso - 14, piso - 28]) {
    const fila = lugares.filter((l) => l.y === y), corre = van.filter((q) => persona(m, r, q) && q.piso && pies(q) === y).map((q) => fila.map((l) => q.x - l.x).sort((a, b) => Math.abs(a) - Math.abs(b))[0]).find((d) => Math.abs(d) <= 8);
    if (corre) for (const l of fila) l.x += corre;
    // Que igual se apoye en la base, aunque queden pegados.
    const base = pies2 === 1 && corre && y === piso - 14 ? puesto(lugares[0]) : undefined;
    if (base) for (const l of fila) l.x = Math.max(base.x - 11, 14 * T, Math.min(base.x + 11, l.x));
  }
  const k = lugares.findIndex((l) => !puesto(l));
  const mio = lugares.findIndex((l) => puesto(l) === j);
  if (desarma(m, r, lugares.filter(puesto).length, k >= 0 && van.some((q) => r.son(q) && !lugares.some((l) => puesto(l) === q))))
    return pies(j) < piso && j.x < 224 ? IZQ : carga(m, j) ? 0 : j.x > 190 ? pasar(m, j, 170) : andar(m, j, 10 * T - 15 * van.indexOf(j), 9);
  if (mio >= 0 && dx && lugares[mio].y === piso && j.piso) return hacia(j, lugares[mio].x, 1);
  // Falta el de al lado: se acomoda justo, así entran los dos.
  if (mio >= 0 && (k < 0 || mio < k)) return k >= 0 && j.piso && lugares[k].y === lugares[mio].y ? hacia(j, lugares[mio].x, 1) : 0;
  if (k < 0) return 0;
  const l = lugares[k], quietos = lugares.slice(0, k).map(puesto), faltan = van.filter((q) => !quietos.includes(q) && !lugares.some((o) => puesto(o) === q && (persona(m, r, q) || (r.sala && o.y === l.y && carga(m, q))))).sort((p, q) => q.x - p.x || p.id - q.id);
  // Con alguien en la cabeza no puede saltar: espera a que se baje. Y si lo tapan, sale primero para adelante.
  if (r.sala && carga(m, j)) return 0;
  if (r.sala && mio < 0 && j.piso && j.x > 200 && pies(j) < piso && faltan.some((q) => q !== j && pies(j) === q.y && Math.abs(q.x - j.x) < 12)) return pasar(m, j, 170);
  if (r.sala && l.y < piso && pies(j) === piso && j.x > 224 && van.some((o) => o !== j && o.piso && pies(o) <= j.y && pies(o) > j.y - 30 && Math.abs(o.x - j.x) < 12)) return DER;
  // Falta uno de los de abajo y quedó en la cabeza de otro: se baja para el lado libre.
  if (l.y === piso && j.piso && pies(j) < piso && j.x > 224 && mio < 0) return DER;
  // El que ya está abajo, corrido unos píxeles, se acomoda él: si no, tapa el lugar.
  const casi = l.y === piso ? faltan.find((q) => q.piso && pies(q) === piso && q.x > 224 && Math.abs(q.x - l.x) < 16) : undefined;
  if (casi ? casi !== j : toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'arma', faltan) !== j.id) {
    // Cada uno a su lugar de la fila, según cómo están parados: no se cruzan ni se corrigen de a un píxel.
    const elegido = memoria(m, r).quien.get('arma'), i = faltan.filter((q) => q.id !== elegido).indexOf(j);
    if (j.x > 224 && pies(j) >= piso) return va(m, j, 290 + 14 * i, 6);
    return !j.piso ? 0 : pies(j) < piso && j.x < 190 ? IZQ : j.x < 190 ? andar(m, j, 10 * T - 15 * i, 9) : pasar(m, j, 10 * T - 15 * i);
  }
  // Se pasó para el otro lado: vuelve saltando el bloque.
  if (l.y === piso) return Math.abs(j.x - l.x) < 3 && pies(j) === piso ? 0 : pies(j) === piso && j.x > 224 ? hacia(j, l.x, 2) : j.x < 224 ? pasar(m, j, l.x) & (j.x > 190 ? ~SALTAR : -1) : hacia(j, l.x, 1);
  if (pies(j) > piso - T && j.x < 224) return pasar(m, j, 200);
  if (pies(j) > piso - 14) return j.x > 270 ? pasar(m, j, 200) : pasar(m, j, 190);
  // En la cabeza de otro, del lado de atrás: el bloque le queda dos píxeles más alto.
  if (j.piso && j.x < 212 && pies(j) > piso - T) return pasar(m, j, 200);
  if (l.y === piso - 14) return hacia(j, l.x, pies(j) === l.y ? 1 : 0) | ((dx > 0 || van.some((q) => q !== j && pies(q) === l.y && q.x > j.x && q.x < l.x)) && j.piso && pies(j) === piso - T && j.x > 203 ? pulso(m, SALTAR) : 0);
  // Arriba de todo: toma envión en el bloque.
  if (!j.piso) return hacia(j, l.x, 1);
  if (pies(j) <= l.y) return hacia(j, l.x, pies(j) === l.y ? 1 : 0);
  return j.x < 206 ? DER : j.x > 218 ? IZQ : DER | pulso(m, SALTAR);
}
/** Dos bots que se cruzan saltan a la vez y chocan siempre: salta uno solo. */
const cede = (m: Mundo, j: Jugador, r: Reparto, teclas: number): number => r.sala && j.piso && teclas & SALTAR && vivos(m).some((q) => q.id < j.id && !persona(m, r, q) && Math.abs(q.x - j.x) < 18 && Math.abs(pies(q) - pies(j)) < 20 && (q.x - j.x) * (teclas & DER ? 1 : -1) > 0) ? 0 : teclas;
/** Las que ya están en la cabeza de `carga`, también si quedaron una arriba de la otra. */
function apiladas(cajas: Bloque[], piso: number, carga: Jugador | undefined): Bloque[] {
  const van = cajas.filter((b) => b.y + b.h < piso && carga && b.y + b.h === carga.y);
  return cajas.filter((b) => van.includes(b) || van.some((o) => o !== b && b.y + b.h === o.y && b.x < o.x + o.w && o.x < b.x + b.w));
}
/** Una empuja las cajas al resorte, otra las recibe en la cabeza, y los demás suben con el mismo resorte. */
function conResorte(m: Mundo, j: Jugador, r: Reparto, cajas: Bloque[], carga: Jugador | undefined): number {
  const piso = 9 * T, hoyo = 13 * T, cae = 247, van = vivos(m), dos = cajas.length === 2, puestas = apiladas(cajas, piso, carga), faltan = cajas.filter((b) => !puestas.includes(b));
  const mem = memoria(m, { son: siempre, espera: 0 });
  // Quién las recibe: el que ya lleva una o el primero que está del otro lado.
  const cruzo = van.filter((q) => q.x > hoyo + T && pies(q) === piso && q.piso).sort((p, q) => Math.abs(p.x - cae) - Math.abs(q.x - cae));
  // Si una persona ya está del otro lado, las recibe ella: con la torre armada no podría ni subirse ni volver.
  const ella = cruzo.find((q) => persona(m, r, q)), estaba = van.find((q) => q.id === mem.quien.get('base'));
  if (carga) mem.quien.set('base', carga.id);
  else if (ella && !(estaba && persona(m, r, estaba) && estaba.x > hoyo - 20)) mem.quien.set('base', ella.id);
  else if (!van.some((q) => q.id === mem.quien.get('base') && q.x > hoyo - 20) && cruzo[0]) mem.quien.set('base', cruzo[0].id);
  const base = van.find((q) => q.id === mem.quien.get('base')) ?? null, cuatro = !dos && van.length === 4, x = cuatro ? cae - 5 : !dos ? cae + 2 : !puestas.length ? cae - 6 : carga && persona(m, r, carga) ? Math.min(cae + 15, cae + 17 - Math.max(...puestas.map((b) => b.x)) + carga.x) : cae + 11;
  // Al revés: la persona le quedó arriba queriendo ese lugar. Se lo deja.
  const arriba = faltan.length && !puestas.length && r.sala && van.find((q) => persona(m, r, q) && q.x > hoyo + T && encimaDe(q, j));
  if (arriba && hace(m, r, 'suLugar', 60)) { mem.quien.set('base', arriba.id); return IZQ; }
  // Quedó parado arriba de la persona, que espera las cajas: se baja y vuelve a buscarlas.
  if (r.sala && faltan.length && j.piso && j.x > hoyo && van.some((q) => persona(m, r, q) && Math.abs(pies(j) - q.y) < 4 && Math.abs(j.x - q.x) < j.w)) return IZQ;
  if (!base) { const va1 = toma(m, r, 'base', [...van].sort((p, q) => q.x - p.x || p.id - q.id)); if (va1 === j.id) return pasarHoyo(m, j, x); }
  // La caja le cayó encima a uno que estaba en la cabeza de otro: así chocan arriba. Se baja, y se vuelve a tirar.
  if (base && base.piso && pies(base) < piso && van.some((q) => encimaDe(base, q))) return pies(j) < piso ? IZQ : 0;
  // Una caja quedó en el piso de este lado: le deja lugar a quien va a devolverla.
  const suelta = faltan.find((q) => q.x > hoyo && q.y + q.h === piso);
  if (j === base && suelta && !lleva(m, j)) return j.x < suelta.x ? pasarHoyo(m, j, hoyo - 5 * T) : j.piso && j.x < suelta.x + 32 ? DER : 0;
  // Quedó sobre un bot y la persona a la vez: el bot se corre, y se empieza de nuevo.
  if (j === base && r.sala && carga === j && j.x < hoyo + 4) return DER;
  // Le cayó a un bot con una persona adelante, que ya no puede volver a subirse: la suelta en el hueco, y se empieza de nuevo.
  if (j === base && r.sala && carga === j && !persona(m, r, j) && van.some((q) => persona(m, r, q) && pies(q) === piso && q.x > j.x + 8) && hace(m, r, 'adelante', 60)) return IZQ;
  if (j === base && r.sala && carga === j && j.piso && j.x < x - 14 && hace(m, r, 'apretado', 120)) return IZQ;
  if (j === base) return !j.piso ? hacia(j, x) : cajas.some((b) => b.y + b.h < piso && !puestas.includes(b)) && Math.abs(j.x - x) < 3 ? 0 : j.x < hoyo + T ? pasarHoyo(m, j, x) : va(m, j, x, 1);
  if (faltan.length) {
    const b = faltan[0], atras = faltan[faltan.length - 1], empuja = toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'empuja', van.filter((q) => q !== base).sort((p, q) => Math.abs(p.x - atras.x) - Math.abs(q.x - atras.x)));
    if (empuja !== j.id) return j.x > hoyo - 10 ? pasarHoyo(m, j, hoyo - 6 * T) : va(m, j, Math.min(...faltan.map((q) => q.x)) - 50 - 14 * van.indexOf(j), 5);
    // Se cayó del otro lado: la devuelve al hueco.
    const perdida = faltan.find((q) => q.x > hoyo && q.y + q.h === piso);
    // Hay una persona entre él y la caja: le hace lugar y después la pasa por arriba.
    const medio = perdida && van.find((q) => q !== j && persona(m, r, q) && pies(q) === piso && q.x >= perdida.x + perdida.w - 2 && q.x < j.x);
    if (perdida && medio) return j.x < medio.x + 28 && medio.x < perdida.x + perdida.w + 16 ? DER : pasar(m, j, perdida.x + perdida.w + 2);
    if (perdida) return j.x < perdida.x + perdida.w ? pasarHoyo(m, j, perdida.x + perdida.w + 3) : IZQ;
    if (!j.piso && j.x > hoyo - 12 && j.x < hoyo + T && b.cae) return IZQ;
    if (b.y + b.h < piso - 2 && b.x > hoyo && !cajas.some((o) => o !== b && o.y === b.y + b.h && o.x < b.x + b.w && b.x < o.x + o.w)) return 0;
    // Quedó parado arriba de una caja: se baja por atrás.
    if (pies(j) < piso && j.piso) return IZQ;
    if (j.x > atras.x - j.w + 2) return pasar(m, j, atras.x - 30);
    const listo = base && Math.abs(base.x - x) < 4 && base.piso, cerquita = b.x > hoyo - 8;
    // A la persona se las tira de a una apenas está del otro lado: ella se acomoda mirando por dónde viene. Si no la ataja, la devuelve y prueba de nuevo.
    if (cerquita && base && van.some((q) => encimaDe(q, base) || (q !== base && pies(q) === piso && q.x > hoyo + T))) return r.sala && m.tick % 150 < 4 ? pulso(m, SALTAR) : 0;
    if (cerquita && base && persona(m, r, base)) { if (faltan.some((q) => q !== b && q.x > hoyo + T) || !hace(m, r, `tira${puestas.length}`, r.sala ? 60 : 1)) return 0; }
    else if (cerquita && !listo && !hace(m, r, `espera${puestas.length}`, 400)) return 0;
    // Hay alguien entre él y la caja: lo pasa.
    return atras.x - j.x - j.w > 13 ? pasar(m, j, atras.x - j.w - 2) : DER;
  }
  // Con cuatro, uno va al lado de la caja, en la misma cabeza: si no, la torre no pasa por debajo del pilar.
  const alLado = (q: Jugador) => !!base && q !== base && q.piso && pies(q) === base.y && sobre(q, base), junto = cuatro && base ? van.find(alLado)?.id ?? toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'junto', van.filter((q) => q !== base).sort((p, q) => q.x - p.x || p.id - q.id)) : undefined;
  if (junto === j.id) return alLado(j) ? 0 : pies(j) <= puestas[0].y && j.piso ? IZQ : pies(j) >= piso && j.x < hoyo + T ? pasarHoyo(m, j, hoyo + T + 2) : !j.piso ? (pies(j) >= piso - 2 ? 0 : hacia(j, base!.x - 7, 0)) : pies(j) === piso && j.x > hoyo + T ? DER | pulso(m, SALTAR) : DER;
  if (cuatro && !van.some(alLado)) return j.piso && pies(j) < piso ? IZQ : va(m, j, hoyo - 50 - 14 * van.indexOf(j), 5);
  // Están todas: con el resorte, arriba de las cajas, de a uno.
  const suben = van.filter((q) => q !== base && q.id !== junto && !(q.piso && puestas.some((b) => pies(q) === b.y && sobre(q, b))));
  if (!suben.includes(j)) { const i = van.filter((q) => q !== base && q.id !== junto).sort((p, q) => p.x - q.x || p.id - q.id).indexOf(j), b = puestas[0]; return dos ? 0 : hacia(j, b.x + (i ? 9 : -5), 1); }
  // Un poco corrida también sirve, si es la persona o si alguien no la deja acomodarse.
  if (!base || Math.abs(base.x - x) > (persona(m, r, base) ? 40 : 14) || (Math.abs(base.x - x) > 4 && !persona(m, r, base) && !hace(m, r, 'corrida', 90))) return 0;
  const vuela = !j.piso && j.x > hoyo - 14 && pies(j) < piso, medio = puestas.reduce((t, b) => t + b.x + b.w / 2, 0) / puestas.length - 6, i = van.filter((q) => q !== base && q.id !== junto).sort((p, q) => p.x - q.x || p.id - q.id).indexOf(j);
  if (vuela) return pies(j) > puestas[0].y && j.vy < 0 ? hacia(j, hoyo + 2, 0) : hacia(j, dos ? medio : medio + (van.length > 2 ? (i ? 7 : -7) : 0), 0);
  if (pies(j) > piso) return 0;
  // Otro está por usar el resorte: le deja lugar.
  const primeroEl = suben.find((q) => q !== j && !r.son(q) && Math.abs(q.x - hoyo - 2) < Math.min(40, Math.abs(j.x - hoyo - 2) + 1));
  if (primeroEl && r.espera) return j.x < hoyo ? va(m, j, hoyo - 3 * T, 4) : 0;
  // Tiene a otro adelante, contra el hueco: sube ese.
  const antes = suben.find((q) => q !== j && r.son(q) && pies(q) === pies(j) && q.x > j.x && q.x - j.x < 16 && q.x < hoyo + 2);
  if (antes && memoria(m, r).quien.get('sube') === j.id) memoria(m, r).quien.set('sube', antes.id);
  if (toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'sube', suben.sort((p, q) => q.x - p.x || p.id - q.id)) !== j.id) return 0;
  return hacia(j, hoyo + 2);
}
/** Pasa por encima del hueco del resorte sin caer adentro. */
function pasarHoyo(m: Mundo, j: Jugador, x: number): number {
  const hoyo = 13 * T, s = x > j.x ? 1 : -1, adelante = s > 0 ? DER : IZQ;
  if (!j.piso) return pies(j) < 7 * T && Math.abs(x - j.x) < 50 ? hacia(j, x) : adelante;
  const falta = s > 0 ? hoyo - j.x - j.w : j.x - hoyo - T;
  return falta >= -10 && falta <= 6 ? adelante | pulso(m, SALTAR) : pasar(m, j, x);
}
/** Abajo: uno busca la lámpara, los demás dejan libre el camino y todos al portal. */
function enLaSala(m: Mundo, j: Jugador, r: Reparto, a: Lift): number {
  const suelo = 13 * T, van = vivos(m), cajas = m.bloques, sobreAscensor = pies(j) <= a.y;
  // Mientras baja, el de abajo termina de meter la torre.
  if (!a.trabado && pies(j) === a.y && j.piso) { const meta = a.x + (van.length > 6 && van.some((q) => q !== j && pies(q) === a.y && q.x < j.x) ? 28 : cajas.length || van.length < 7 ? 26 : 15); return j.x < meta ? DER : 0; }
  if (!a.trabado) return 0;
  // Los de abajo esperan a que se bajen; los del medio salen con quien lleven.
  if (lleva(m, j)) return sobreAscensor && pies(j) < a.y ? DER : 0;
  // Quedó arriba, al costado del hueco: se tira.
  if (pies(j) <= a.base + 2 && (j.x < a.x || j.x + j.w > a.x + a.w)) return j.x < a.x ? DER : IZQ;
  // Todavía asoma del hueco, arriba de los demás: espera a que se corran.
  if (j.y < 10 * T && sobreAscensor) return hacia(j, a.x + 26, 14);
  const sacando = (q: Jugador) => cajas.some((b) => b.y + b.h === q.y && sobre(q, b));
  // El que trae la lámpara llega al portal antes que a nadie: los demás esperan del otro lado, contra la pared.
  const alFondo = () => {
    const pared = 57 * T, lugar = pared - 13 - 13 * van.filter((q) => q !== j && q.x > j.x && pies(q) === suelo).length;
    return pies(j) === suelo && lugar > m.portal.x + 15 ? va(m, j, lugar, 2) : j.x < m.portal.x + 18 ? pasar(m, j, m.portal.x + 34) : 0;
  };
  if (m.farol.de < 0) {
    const busca1 = toma(m, r, 'lampara', van.filter((q) => pies(q) >= a.y).sort((p, q) => p.x - q.x || p.id - q.id));
    if (busca1 === j.id) return sobreAscensor ? IZQ : pasar(m, j, m.farol.x);
    return sacando(j) ? (cajas.length ? DER : 0) : sobreAscensor ? DER : j.x > a.x ? alFondo() : 0;
  }
  return m.abierto ? alFinal(m, j) : m.farol.de === j.id ? pasar(m, j, m.portal.x + 2) : alFondo();
}

export const MUNDO_2: Record<string, Hace> = { 'clasico-2-1': colgados, 'clasico-2-2': sinFrenar, 'clasico-2-3': anillo, 'clasico-2-4': (m, j, r) => m.bloques.length ? cede(m, j, r, aCuestas(m, j, r)) : aCuestas(m, j, r) };
