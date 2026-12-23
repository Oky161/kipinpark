// Planes de bots del mundo "Mezclas".
import { ACCION, DER, IZQ, Jugador, Mundo, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { avanzar, bajarse, Etapa, fin, hacia, ir, lugar, pasar, patear, Planes, pulso } from '../bots';
import { bajen, borde, manejar } from './cada-uno-lo-suyo';
import { lanzar } from './en-equipo';

/** Qué hay en la casilla del mapa que toca el punto `x, y`. */
const casilla = (m: Mundo, x: number, y: number): string => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '#';
/** Lugar en la fila contando desde el último de la lista, que sale adelante. */
const puesto = (m: Mundo, i: number): number => m.jugadores.length - 1 - i;
const abierta = (m: Mundo, canal: string): boolean => m.compuertas.find((c) => c.canal === canal)!.abierta;

/** Nivel 100: el primero lleva el escudo y salta cada pozo recién frenado un tiro; los demás lo siguen de a uno. */
const trasEscudo = (m: Mundo, j: Jugador, k: number, fila: Jugador[], x: number): number => {
  const meta = x - k * 13, pozo = (d: number) => casilla(m, j.x + d, j.y + 18) === '.';
  if (!j.piso) return DER;
  // Darse vuelta deja el frente sin cubrir.
  if (j.x >= meta - 1) return 0;
  if (!pozo(13)) return k && fila[k - 1].x - j.x < 14 ? 0 : DER;
  // En el borde.
  if (k ? fila[k - 1].x - j.x < 58 || !fila[k - 1].piso : m.tiros.some((t) => t.x > j.x && t.x - j.x < 40 * (1 + t.vel)) || fila.some((q) => !q.piso)) return 0;
  return DER | pulso(m, SALTAR);
};
/** Por la galería, saltando los pinchos. */
const galeria = (m: Mundo, j: Jugador, x: number): number => (Math.abs(j.x - x) < 2 ? 0 : ir(m, j, j.x < x ? 1 : -1));

/** Nivel 101: a quién le toca la caja `d`. */
const dueno = (m: Mundo, d: number): Jugador => m.jugadores[(d - 1) % m.jugadores.length];
/** Sube al pasillo de arriba, que empieza en la columna `c`, por los dos pisos que lo tienen al lado. */
const alPasillo = (m: Mundo, j: Jugador, c: number): number =>
  (j.x >= c * T || j.y + j.h <= 8 * T ? DER : Math.abs(j.x - (c - 2) * T) < 20 && j.y + j.h > 8 * T ? (j.y + j.h <= 9 * T ? DER : hacia(j, (c - 2) * T)) | pulso(m, SALTAR) : pasar(m, j, (c - 2) * T));
/** El dueño de la caja `d` va por su pasillo y la empuja al pozo; los demás esperan antes de la columna `c`. */
const empujaDueno = (d: number, canal: string, c: number, arriba = false): Etapa => ({
  bot: (m, j) => (j === dueno(m, d) ? (arriba ? alPasillo(m, j, c) : j.x < c * T ? pasar(m, j, c * T + 2) || DER : DER) : j.x < (c - 5) * T ? bajarse(m, j) : 0),
  hasta: (m) => m.botones.some((b) => b.canal === canal && b.activo) });
/** Cuántos tiene detrás: el que va adelante deja lugar para todos. */
const detras = (m: Mundo, j: Jugador): number => m.jugadores.filter((q) => q.x < j.x || (q.x === j.x && q.id < j.id)).length;
/** Todos por abajo hasta la columna `x`; donde no hay lugar para saltar, caminan. */
const porAbajo = (x: number): Etapa => ({ bot: (m, j) => (j.x >= x * T + detras(m, j) * 13 + 4 ? 0 : casilla(m, j.x + 6, j.y - 20) === '#' ? DER : ir(m, j, 1)),
  hasta: (m) => m.jugadores.every((j) => j.x >= x * T) });

/** Con `turnos`: ¿está despierto?, y cuántos pasos le quedan al turno. */
const despierto = (m: Mundo, j: Jugador): boolean => {
  const n = m.jugadores.length, de = Math.ceil(n / 2);
  return Math.floor(m.jugadores.indexOf(j) / de) === Math.floor((m.tick + 1) / largoTurno(m)) % 2;
};
const largoTurno = (m: Mundo): number => m.reglas.turnos!.segundos * 60;
const queda = (m: Mundo): number => largoTurno(m) - (m.tick + 1) % largoTurno(m);
/** Mira hacia `q` y aprieta Acción para guardarlo. */
const guardar = (m: Mundo, j: Jugador, q: Jugador): number => ((q.x - j.x) * j.dir > 0 ? pulso(m, ACCION) : q.x > j.x ? DER : IZQ);
const libre = (m: Mundo, q: Jugador): boolean => !q.en && !q.muerto && !m.jugadores.some((c) => c.en === q.id);
/** Está parado sobre un compañero. */
const encimado = (m: Mundo, j: Jugador): boolean => j.piso && m.jugadores.some((q) => q !== j && !q.en && j.y + j.h === q.y && Math.abs(q.x - j.x) < 12);
/** De los de la lista, los que puede guardar: el primero que tiene a cada lado, empezando por el más cercano. */
const alcance = (m: Mundo, j: Jugador, de: Jugador[]): Jugador[] => {
  const lejos = (q: Jugador) => Math.abs(q.x + q.w / 2 - j.x - j.w / 2);
  const cerca = m.presentes().filter((q) => q !== j && Math.abs(q.y - j.y) < 12 && lejos(q) > 0 && lejos(q) < m.reglas.mano! * T - 4).sort((p, q) => lejos(p) - lejos(q));
  return [cerca.find((q) => q.x < j.x), cerca.find((q) => q.x > j.x)].filter((q): q is Jugador => !!q && de.includes(q)).sort((p, q) => lejos(p) - lejos(q));
};
/** Nivel 102: cruzan el viento de a pares, del lugar calmo que termina en `a` al que empieza en `b`. El despierto guarda a un dormido y, al cambiar el turno, al revés. */
const contraViento = (a: number, b: number): Etapa => ({
  bot: (m, j) => {
    if (j.muerto || !despierto(m, j)) return 0;
    if (j.en) return pulso(m, BAJAR);
    const carga = m.jugadores.some((q) => q.en === j.id), duermen = m.jugadores.filter((q) => libre(m, q) && !despierto(m, q));
    const faltan = m.jugadores.filter((q) => !q.en && !q.muerto && q.x < b * T), encima = encimado(m, j);
    if (j.x >= b * T) {
      if (encima) return DER;
      // Si quedó alguien del otro grupo atrás, lo atrae o vuelve a buscarlo.
      const [q] = carga ? [] : alcance(m, j, duermen.filter((v) => v.x < b * T));
      if (q) return guardar(m, j, q);
      const vuelve = !carga && faltan.length && !faltan.some((v) => despierto(m, v))
        && j === m.jugadores.filter((v) => despierto(m, v) && v.x >= b * T && libre(m, v)).sort((p, v) => p.x - v.x)[0];
      return vuelve ? (queda(m) > (j.dir < 0 ? 130 : 165) ? IZQ : 0) : j.x < b * T + 4 + detras(m, j) * 13 ? DER : 0;
    }
    if (carga) return j.x < a * T - 18 || j.x > a * T - 10 || queda(m) > 158 ? pasar(m, j, m.ancho) : 0;
    if (!j.piso) return j.dir > 0 ? DER : IZQ;
    const cerca = alcance(m, j, duermen.filter((q) => q.x < b * T && (j.x < a * T || q.x > a * T)));
    if (j.y > 10 * T) return pulso(m, SALTAR) | (cerca.length ? 0 : DER);
    if (j.x < a * T) {
      // Se juntan cerca del borde.
      const x = a * T - 20 - m.jugadores.filter((q) => q !== j && !q.en && q.x > j.x && q.x < a * T).length * 13;
      return encima ? (j.x > (a - 9) * T ? IZQ : DER) : cerca.length ? guardar(m, j, cerca[0]) : pasar(m, j, x);
    }
    // Ya en el viento: se pone adelante de los dormidos y guarda al más cercano.
    if (encima) return DER;
    if (cerca.length) return guardar(m, j, cerca[0]);
    // Quien ya había llegado y vuelve por el último.
    if (j.dir < 0 && j.x > (b - 5) * T && faltan.length === 2 && duermen.some((q) => q.x < j.x && q.x > a * T) && queda(m) > 195) return IZQ;
    return duermen.some((q) => q.x < b * T) && !duermen.some((q) => q.x > a * T && q.x < b * T) ? ir(m, j, -1) : DER;
  }, hasta: (m) => m.jugadores.every((j) => !j.en && !j.muerto && j.piso && j.x >= b * T) });

/** Nivel 102: del otro lado del pozo, entre `a` y `b`, sopla hasta `c`. Al dormido se lo lanza justo antes del cambio, para que caiga despierto; el último pasa atraído. */
const caerDespierto = (a: number, b: number, c0: number): Etapa => ({
  bot: (m, j) => {
    if (j.muerto || !despierto(m, j)) return 0;
    if (j.en) { const c = m.jugadores.find((q) => q.id === j.en)!; return !despierto(m, c) || c.x >= c0 * T ? pulso(m, BAJAR) : 0; }
    // Del fondo se sale por la izquierda.
    if (j.y + j.h > 10 * T + 2 && j.x < b * T - 4) return IZQ | pulso(m, SALTAR);
    if (!j.piso) return j.tiro ? 0 : j.x < a * T - 26 && j.dir > 0 || j.x > a * T ? DER : IZQ;
    const carga = m.jugadores.find((q) => q.en === j.id), quedan = m.jugadores.filter((q) => !q.muerto && !q.en && (q.x < a * T || q.y > 10 * T));
    if (j.x > a * T) {
      const trae = !carga && quedan.length === 1 && !m.jugadores.some((q) => q.en || q !== j && q.x > a * T && q.x < j.x);
      if (trae && (j.x < b * T + 14 || queda(m) > 240 || j.dir < 0 && j.x < c0 * T)) return j.x > b * T + 12 ? IZQ : guardar(m, j, quedan[0]);
      return j.x < (c0 + 1) * T + detras(m, j) * 13 ? DER : 0;
    }
    const borde = a * T - 13;
    if (encimado(m, j)) return j.x > (a - 9) * T ? IZQ : DER;
    const listo = m.jugadores.filter((q) => !q.muerto && !q.en && q.x < a * T && despierto(m, q)).sort((p, q) => q.x - p.x || p.id - q.id)[0];
    // Si alguien quieto le corta el paso, lo salta.
    const traba = m.jugadores.some((q) => !q.en && !q.andando && q.y === j.y && q.x > j.x && q.x < j.x + 14);
    if (carga) return j.x < borde ? (traba ? pasar(m, j, borde + 1) : DER) : j.dir < 0 ? DER : m.jugadores.some((q) => !q.en && q.x > b * T - 20 && q.x < (b + 3) * T) ? 0
      : (despierto(m, carga) ? queda(m) > 202 : queda(m) < 69 && queda(m) > 45) ? pulso(m, ACCION) : 0;
    if (j !== listo) return pasar(m, j, borde - 31 - quedan.filter((q) => q.x > j.x || (q.x === j.x && q.id > j.id)).length * 13);
    // Si otro ya lleva a alguien, le deja el borde.
    if (m.jugadores.some((q) => q !== j && q.x < a * T && m.jugadores.some((v) => v.en === q.id))) return pasar(m, j, borde - 60);
    const otros = alcance(m, j, quedan).sort((p, q) => +despierto(m, q) - +despierto(m, p));
    return otros.length ? guardar(m, j, otros[0]) : pasar(m, j, borde - 1 - (quedan.length > 1 ? 40 : 0));
  }, hasta: (m) => m.jugadores.every((j) => !j.en && !j.muerto && j.piso && j.x >= c0 * T + 6) });

/** Nivel 103: el lugar de cada uno en la cuerda, contando desde la punta que va adelante. */
const enCuerda = (m: Mundo, j: Jugador, s: 1 | -1): number => (s > 0 ? m.jugadores.length - 1 - m.jugadores.indexOf(j) : m.jugadores.indexOf(j));
/** Cruzan hacia `s` lo que empieza en `borde` y termina en `llega`: primero las botas; después, de a uno, el que cuelga sube con los que ya pasaron caminando. */
const cruzarAtados = (borde: number, llega: number, s: 1 | -1, alto = 10): Etapa => {
  const paso = (q: Jugador) => (s > 0 ? q.x > llega * T - 11 : q.x < llega * T - 1) && q.piso && q.y + q.h <= alto * T;
  const va = s > 0 ? DER : IZQ, orilla = s > 0 ? borde * T - 2 : borde * T - 10;
  return { bot: (m, j) => {
    const k = enCuerda(m, j, s), i = m.jugadores.indexOf(j), previo = m.jugadores[i + s], sigue = m.jugadores[i - s], d = (orilla - j.x) * s;
    // Tira del que cuelga; los que están adelante se corren cuando los alcanza.
    if (paso(j)) return !sigue ? 0 : paso(sigue) ? (Math.abs(j.x - sigue.x) < 15 ? va : 0) : !sigue.piso ? va : (j.x - llega * T) * s < (s > 0 ? -4 : -8) ? va : 0;
    if (!j.piso) return j.cuelga ? 0 : va | (k ? 0 : SALTAR);
    // Mientras uno cuelga, el que sigue espera a un paso del borde.
    if (previo && !paso(previo)) return previo.piso ? (Math.abs(previo.x - j.x) > 14 ? va : 0) : hacia(j, orilla - 9 * s);
    return d > 0 ? va : sigue && Math.abs(sigue.x - j.x) > 15 ? 0 : va | pulso(m, SALTAR);
  }, hasta: (m) => m.jugadores.every(paso) };
};
/** Las botas van de mano en mano hasta el último: quien las tiene las deja y se corre a la izquierda; el siguiente las pisa. */
const pasarBotas: Etapa = { bot: (m, j, i) => {
  const [p] = m.poderes, h = p.de ? m.jugadores.findIndex((q) => q.id === p.de) : m.jugadores.filter((q) => q.x < p.x).length - 1;
  if (!h && p.de && m.jugadores[0].x < 3 * T + 13) return j.x < 3 * T + 14 + i * 14 ? DER : 0;
  if (p.de) return i < h ? IZQ : i > h ? 0 : j.piso ? pulso(m, BAJAR) : 0;
  return i <= h ? IZQ : i === h + 1 ? hacia(j, p.x) : 0;
}, hasta: (m) => m.poder(m.jugadores[m.jugadores.length - 1]) === 'salto' };
/** La fila atada va junta hasta `x`; el de adelante trepa los escalones. */
const enFila = (x: number, s: 1 | -1, hasta: Etapa['hasta']): Etapa => ({ bot: (m, j) => {
  const k = enCuerda(m, j, s), previo = m.jugadores[m.jugadores.indexOf(j) + s];
  return k ? (Math.abs(previo.x - j.x) > 14 ? hacia(j, previo.x - s * 13) : 0) : hacia(j, x) | (j.piso && Math.abs(j.x - x) > 2 && casilla(m, j.x + (s > 0 ? 14 : -2), j.y + 8) === '#' ? pulso(m, SALTAR) : 0);
}, hasta });
/** Nivel 104: `quien` viaja mirando para atrás desde la columna `sube` hasta `baja`; la mitad empuja la caja y los que sobran también miran. */
const deEspaldas = (quien: (m: Mundo) => number, caja: number, sube: number, baja: number, hasta: Etapa['hasta']): Etapa => ({ bot: (m, j) => {
  const q = m.jugadores[quien(m)], b = m.bloques[caja], mira = j.dir > 0 ? IZQ : 0;
  if (q !== j) {
    const lugares = m.jugadores.filter((v) => v !== q).sort((u, v) => v.x - u.x), k = lugares.indexOf(j);
    return k < b.pide ? DER : mira;
  }
  if (j.x > (sube + 3) * T && j.y + j.h < 8 * T) return j.x > baja * T ? 0 : mira;
  // Sube al escalón y de ahí a la cinta.
  if (j.y + j.h > 8 * T) return Math.abs(j.x - (sube + 1) * T) > 12 ? pasar(m, j, (sube + 1) * T) : pulso(m, SALTAR) | hacia(j, (sube + 1) * T);
  return j.piso || j.vy < -1.3 || j.y + j.h < 6.8 * T ? DER | pulso(m, SALTAR) : hacia(j, (sube + 1) * T);
}, hasta });
/** Todos en fila hasta la columna `c`; el que llega mira para atrás. */
const enFilaHasta = (c: number): Etapa => {
  const resto = (m: Mundo, j: Jugador) => c * T - [...m.jugadores].sort((p, q) => q.x - p.x || q.id - p.id).indexOf(j) * 13 - j.x;
  return { bot: (m, j) => (resto(m, j) > 4 ? ir(m, j, 1) : j.dir > 0 ? IZQ : 0), hasta: (m) => m.jugadores.every((j) => j.piso && resto(m, j) < 16) };
};

/** Nivel 105: por el techo hacia `x`, saltando lo que falta o sobresale. */
const porElTecho = (m: Mundo, j: Jugador, x: number): number => {
  if (Math.abs(j.x - x) < 3) return 0;
  const s = x > j.x ? 1 : -1, frente = s > 0 ? j.x + 15 : j.x - 4;
  return (s > 0 ? DER : IZQ) | (j.piso && (casilla(m, frente, j.y - 2) === '.' || casilla(m, frente, j.y + 4) === '#') ? pulso(m, SALTAR) : 0);
};
/** La pelota `b` va por el techo hacia `s` hasta la columna `cae`. El último lleva el imán; el anteúltimo la patea si está de este lado, y los demás sostienen el botón. */
const cabezazo = (b: { c: number; borde: number; compuerta: number; cae: number; diana: number; hueco?: number; s: 1 | -1 }, canal: string): Etapa => ({ bot: (m, j, i) => {
  const n = m.jugadores.length, k = n - 2 - i, p = m.pelotas.find((q) => Math.floor(q.x0 / T) === (b.s > 0 ? b.borde - 2 : b.borde + 1)), va = b.s > 0 ? DER : IZQ, abierto = abierta(m, canal);
  if (!p) return i === n - 1 ? (j.s < 0 ? 0 : IZQ) : 0;
  const falta = (b.compuerta * T - p.x) * b.s, sobre = p.s < 0, bajo = p.s > 0 && (p.x - b.cae * T) * b.s > -20;
  // Con el hueco adelante, la compuerta se abre recién cuando la pelota está quieta.
  const espera = b.hueco && falta > 0 && (!sobre || falta > 4 * T || Math.abs(p.vx) > 0.4);
  if (i < n - 1) {
    if (b.s > 0 && !k && !sobre && !bajo) return j.x < b.borde * T - 45 ? pasar(m, j, b.borde * T) : p.espera === 0 && Math.abs(p.vx) < 0.1 ? patear(m, j, p, 1) : 0;
    if (b.s < 0 && !k && bajo && p.x < b.borde * T - 19 * T) return patear(m, j, p, -1);
    return espera ? (j.x > (b.c + 4) * T ? 0 : j.x > b.c * T - 14 - k * 13 ? IZQ : 0) : pasar(m, j, b.c * T + 41 - k * 13);
  }
  if (j.s > 0) {
    if (b.s < 0 && !sobre && !bajo) return p.x < j.x + 12 && Math.abs(p.vx) < 0.1 ? patear(m, j, p, -1) : 0;
    if (b.s > 0 && bajo) return Math.abs(p.vx) < 0.5 || (p.x - j.x) > 30 ? patear(m, j, p, b.diana * T > p.x ? 1 : -1) : 0;
    const [q] = m.poderes;
    return q.dejo === j.id ? (b.s > 0 ? IZQ : DER) : hacia(j, q.x) | (Math.abs(j.x - q.x) > 12 ? ir(m, j, q.x > j.x ? 1 : -1) : 0);
  }
  if (b.s > 0 ? bajo : !sobre && !bajo) {
    // Se baja: a empujarla a la diana, o a patearla desde el otro lado.
    const x = b.s > 0 ? (b.cae + 1) * T : (b.borde + 5) * T;
    return (j.x - x) * (b.s > 0 ? b.s : 1) > -6 ? pulso(m, BAJAR) : abierto || (j.x - b.compuerta * T) * b.s < -30 || b.s < 0 && j.x > b.compuerta * T ? porElTecho(m, j, x + 4) : 0;
  }
  if (!sobre || bajo) return porElTecho(m, j, (b.borde - 3 * b.s) * T);
  // Atrás de la pelota: la patea cuando está quieta, y con el hueco adelante, solo desde cerca.
  const atras = (p.x - j.x) * b.s;
  if (atras < 0) return porElTecho(m, j, p.x - 30 * b.s) | pulso(m, SALTAR);
  if (Math.abs(p.vx) > 0.5 || b.hueco && falta > 0 && falta < 5 * T && !abierto) return atras > 40 ? porElTecho(m, j, p.x - 40 * b.s) : 0;
  // Con un hueco adelante la patea en vez de llevarla: salta justo antes de tocarla.
  const tope = [12, 28, 40].some((d) => casilla(m, p.x + 5 + d * b.s, p.y - 6) === '.');
  if (tope && j.piso && atras < 34 && Math.abs(p.vx) > 0.1) return 0;
  return tope && j.piso && atras < 14 ? va | pulso(m, SALTAR) : va;
}, hasta: (m) => m.dianas.filter((d) => d.x < (b.diana + 1) * T).every((d) => d.activo) });
/** El del imán pasa la compuerta y se queda en el techo; después cruzan los que sostenían el botón, hasta la columna `x`. */
const juntosEn = (x: number, c: number): Etapa => ({ bot: (m, j, i) => {
  const [q] = m.poderes, n = m.jugadores.length, ultimo = m.jugadores[n - 1];
  if (i < n - 1 && ultimo.x < (x - 16) * T) return pasar(m, j, c * T + 41 - (n - 2 - i) * 13);
  if (i === n - 1 && j.s < 0 && j.x < (x - 14) * T) return porElTecho(m, j, (x - 13) * T);
  if (i < n - 1) return j.x < x * T - (n - 2 - i) * 13 ? pasar(m, j, x * T - (n - 2 - i) * 13) : 0;
  if (q.de === j.id) return 0;
  return m.jugadores.some((v) => v !== j && v.x < (x - 10) * T) || q.dejo === j.id ? hacia(j, q.x - 24) : pasar(m, j, q.x);
}, hasta: (m) => m.jugadores.every((j) => j.x > (x - 15) * T) && !!m.poder(m.jugadores[m.jugadores.length - 1]) });

/** Nivel 106: vuela hasta `x` y se posa a la altura `y`, sin salir si el turno no alcanza. */
const aLaRepisa = (m: Mundo, j: Jugador, x: number, y: number, borde = x): number => {
  if (!despierto(m, j) || j.muerto) return 0;
  // El que se cayó vuelve de repisa en repisa.
  const parada = [[22, 14], [39, 6], [56, 10], [77, 14]].find(([c]) => c * T > j.x && c * T < x - 12 * T);
  if (parada) return aLaRepisa(m, j, parada[0] * T + 40, parada[1] * T);
  const d = Math.abs(x - j.x), suelo = (dx: number) => m.nivel.mapa.slice(Math.floor((j.y + 14) / T)).some((f) => (f[Math.floor((j.x + dx) / T)] ?? '.') !== '.');
  if (d > 5 * T && x > j.x && suelo(6)) {
    // Por el suelo va hasta el borde; si alguien duerme adelante, lo pasa por arriba.
    if (suelo(14)) return DER | (m.jugadores.some((q) => q !== j && q.x > j.x && q.x - j.x < 17 && Math.abs(q.y - j.y) < 14) ? pulso(m, SALTAR) : 0);
    if (queda(m) < borde - j.x + 20) return 0;
  }
  // Quedó debajo de la repisa: sale por la izquierda y sube.
  if (j.y + j.h > y + 2 && j.x > borde - 34 && d < 6 * T) return j.piso && queda(m) < 225 ? 0 : (j.x > borde - 18 ? IZQ : 0) | (j.y > y - 30 && j.vy > -0.33 ? pulso(m, SALTAR) : 0);
  // Llega por arriba y recién ahí baja.
  const alto = d > 10 ? y - 30 : y - 14;
  return (d < 3 ? 0 : hacia(j, x)) | (!(j.piso && d < 4 * T) && j.y > alto && j.vy > -0.33 ? pulso(m, SALTAR) : 0);
};
/** La primera mitad va a la repisa que empieza en `c`, a la altura de la fila `f`, y la segunda a la `g`, cuando ya existe. */
const repisas = (c: number, f: number, g: number, canal: string, pasa: string): Etapa => ({ bot: (m, j, i) => {
  const de = Math.ceil(m.jugadores.length / 2), k = i % de;
  if (i >= de && !m.puentes.find((p) => p.canal === canal)!.firme) return 0;
  return aLaRepisa(m, j, c * T + 6 + k * 15, (i < de ? f : g) * T, c * T + 4);
}, hasta: (m) => abierta(m, pasa) });
const aTierra = (c: number, f: number): Etapa => ({ bot: (m, j, i) => {
  const de = Math.ceil(m.jugadores.length / 2);
  return i >= de || m.jugadores.every((q, k) => k < de || q.x > c * T) ? aLaRepisa(m, j, c * T + 8 + i * 14, f * T, c * T + 8) : 0;
}, hasta: (m) => m.jugadores.every((j) => !j.muerto && j.piso && j.x > c * T) });

/** Nivel 107: el tuki de todos corre a la derecha y pisa o salta a los bichos; en la pared da la vuelta por la repisa de atrás. */
const unTuki: Etapa['bot'] = (m, j, i) => {
  if (j.dentro) return 0;
  const pies = j.y + j.h, b = m.bichos.find((q) => q.x > j.x && q.x - j.x < 70 && Math.abs(q.y - j.y) < 20), d = b ? b.x - j.x : 99;
  if (!j.piso) return DER;
  // Pegado al borde del cuadro el salto queda corto: espera lejos.
  if (m.camara() + 24 * T < m.ancho && m.camara() + 24 * T - j.x < 7 * T && d > 40) return 0;
  if (b && d < (b.dir < 0 ? 34 : 24)) return DER | pulso(m, SALTAR);
  return avanzar(m, j, i);
};

/** Nivel 108: el carro frena contra el muro de la columna `c`; baja el del casco, lo rompe de dos golpes y vuelve a subir. */
const romperYSubir = (c: number): Etapa => ({ bot: (m, j, i) => {
  if (m.poder(j) !== 'romper') return 0;
  const quedan = m.grietas.filter((g) => g.x < (c + 3) * T), der = Math.max(...quedan.map((g) => g.x + T)) + 2;
  if (quedan.length && j.auto > 0) return pulso(m, BAJAR);
  // El de abajo lo rompe caminando; al de arriba le pega de vuelta, saltando.
  if (quedan.some((g) => g.y === (c === 124 ? 5 : 9) * T)) return DER;
  if (quedan.length) return j.y + j.h > (c === 124 ? 6 : 10) * T - 6 ? (j.x < der ? DER : pulso(m, SALTAR)) : IZQ | SALTAR;
  return j.auto ? DER : manejar([])(m, j, i);
}, hasta: (m) => !m.grietas.some((g) => g.x < (c + 3) * T) && m.jugadores.every((j) => j.auto > 0) });
const hastaMuro = (saltos: number[][], c: number): Etapa => ({ bot: manejar(saltos), hasta: (m) => m.vehiculo!.x === (c - 3) * T && !m.vehiculo!.vx });
/** Frena, también en el aire, para quedar en la columna `c`. */
const aLaIsla = (saltos: number[][], c: number): Etapa => ({ bot: manejar(saltos, c * T), hasta: (m) => m.vehiculo!.x > (c - 1) * T && !m.vehiculo!.vx && !m.vehiculo!.vy });

const planes: Planes = {
  '100-escudo-a-oscuras': [
    { bot: (m, j, i) => trasEscudo(m, j, puesto(m, i), [...m.jugadores].reverse(), 38.3 * T), hasta: (m) => abierta(m, 'a') },
    { bot: (m, j, i) => { // pasan de a uno por encima del cañón apagado, el escudo primero
      const fila = [...m.jugadores].reverse(), k = puesto(m, i), previo = fila[k - 1];
      if (j.x < 41 * T && k && !(previo.piso && previo.x > 42 * T)) return 0;
      return j.x < 42 * T ? pasar(m, j, 44 * T) : trasEscudo(m, j, k, fila, 87.3 * T);
    }, hasta: (m) => abierta(m, 'b') },
    // El último va por arriba con la luz y le abre a los del escudo; ellos le abren la salida.
    { bot: (m, j, i) => {
      const fila = [...m.jugadores].reverse().slice(0, -1), bajan = (x: number) => fila.every((q) => q.x > x * T && q.y > 9 * T);
      if (!i) return j.x < 93 * T ? (fila.every((q) => q.x > 96 * T) ? ir(m, j, 1) : 0) : j.y + j.h > 7 * T && j.x < 97 * T ? (j.y + j.h === 9 * T ? hacia(j, 93.5 * T) || pulso(m, SALTAR) : !j.piso && j.x > 93 * T && j.x < 94 * T && j.vy > 0 ? 0 : DER | pulso(m, SALTAR)) : j.x > 127 * T ? pasar(m, j, lugar(130, 0)) : galeria(m, j, (bajan(118) ? abierta(m, 'w') ? 129 : 124 : bajan(108) ? 115 : 105) * T + 2);
      const previo = fila[puesto(m, i) - 1];
      if (j.x < 97 * T) return j.x < 91 * T && previo && previo.x < 96 * T ? 0 : j.y + j.h <= 9 * T && j.x > 93 * T ? DER : ir(m, j, 1);
      return trasEscudo(m, j, puesto(m, i), fila, 136.3 * T);
    }, hasta: (m) => abierta(m, 'c') }, fin],
  '101-el-dueno-tiene-que-crecer': [
    empujaDueno(1, 'a', 15), empujaDueno(2, 'b', 15, true), porAbajo(39),
    empujaDueno(3, 'c', 51), empujaDueno(4, 'd', 51, true), empujaDueno(3, 'e', 51), porAbajo(94),
    // En la sala grande cada uno va a la suya, saltando las de los demás.
    { bot: (m, j) => {
      const d = [5, 6, 7, 8].find((k) => dueno(m, k) === j && !m.botones.some((b) => b.canal === `f${k - 5}` && b.activo));
      if (j.x < 108 * T || j.y + j.h > 13 * T) return ir(m, j, 1);
      // Si no tuvo lugar para crecer, vuelve a la zona.
      // Dos que se cruzan y quedan uno arriba del otro: el de arriba salta y sigue.
      if (j.piso && m.jugadores.some((q) => q !== j && !q.dentro && q.y === j.y + j.h && q.x < j.x + j.w && j.x < q.x + q.w)) return (d && j.w === 20 && [...m.bloques].sort((p, q) => p.x - q.x)[d].x - j.w < j.x ? IZQ : DER) | pulso(m, SALTAR);
      if (j.w < 20 && j.x > 111 * T && m.jugadores.some((q) => q !== j && q.w === 20 && q.x < 113 * T && q.x < j.x && j.x - q.x < 34)) return DER;
      if (j.w < 20 && (j.x > 111 * T || d && j.dir < 0 && j.x > 109 * T)) return ir(m, j, -1) | pulso(m, SALTAR);
      if (!d) return j.w < 20 || j.x < 112 * T + Math.min(3, detras(m, j)) * 21 ? DER : bajarse(m, j);
      const x = [...m.bloques].sort((p, q) => p.x - q.x)[d].x - j.w, s = j.x > x + 2 ? -1 : 1;
      const tapa = m.jugadores.some((q) => (q.x - j.x) * s > 0 && (q.x - j.x) * s < 26 && q.y < j.y + j.h && j.y < q.y + q.h);
      return Math.abs(j.x - x) < 5 ? (j.y + j.h > 11 * T ? (j.piso ? DER : 0) : hacia(j, x, 0)) : j.w < 20 ? DER : ir(m, j, s) | (tapa ? pulso(m, SALTAR) : 0);
    }, hasta: (m) => m.compuertas.filter((c) => c.canal[0] === 'f').every((c) => c.abierta) }, fin],
  '102-cargar-al-dormido': [lanzar(17, 23, true), contraViento(38, 52), caerDespierto(68, 74, 80), contraViento(94, 113), fin],
  '103-botas-y-cuerda': [
    { bot: (_m, _j, i) => (i ? 0 : IZQ), hasta: (m) => m.poder(m.jugadores[0]) === 'salto' }, cruzarAtados(20, 16, -1),
    enFila(1 * T, -1, (m) => m.farol.de > 0), enFila(5 * T, 1, (m) => m.jugadores[0].x > 3 * T && m.jugadores[0].piso && m.jugadores[0].y > 9 * T), pasarBotas,
    cruzarAtados(16, 20, 1), cruzarAtados(42, 46, 1), cruzarAtados(59.3, 60, 1, 6), cruzarAtados(74, 78, 1, 6),
    enFila(91 * T, 1, (m) => abierta(m, 'a')), fin],
  '104-de-espaldas-en-la-cinta': [
    { bot: (_m, j, i) => (i ? DER : j.dir > 0 ? IZQ : 0), hasta: (m) => abierta(m, 'a') }, enFilaHasta(43),
    deEspaldas(() => 0, 1, 40, 58, (m) => abierta(m, 'd')), enFilaHasta(72),
    deEspaldas((m) => m.jugadores.length - 1, 2, 68, 85, (m) => abierta(m, 'f')),
    // La caja sigue hasta el pozo: por arriba no se la pasa.
    { bot: (m, j) => (j.x < m.bloques[2].x ? DER : j.dir > 0 ? IZQ : 0), hasta: (m) => m.bloques[2].y > 8.5 * T }, fin],
  '105-cabezazo-desde-el-techo': [
    { bot: (_m, j, i) => (j.x < 19 * T && i ? DER : 0), hasta: (m) => m.poder(m.jugadores[m.jugadores.length - 1]) === 'techo' },
    cabezazo({ c: 12, borde: 25, compuerta: 42, cae: 44, diana: 49, s: 1 }, 'x'), juntosEn(59, 12),
    cabezazo({ c: 54, borde: 65, compuerta: 79, cae: 86, diana: 91, hueco: 81, s: 1 }, 'y'), juntosEn(100, 54),
    cabezazo({ c: 95, borde: 127, compuerta: 110, cae: 107, diana: 101, s: -1 }, 'z'), fin],
  // Los que sostienen la repisa esperan a que el otro grupo se vaya.
  '106-aterrizar-antes-de-dormir': [repisas(22, 14, 6, 'a', 'b'), repisas(39, 6, 13, 'c', 'd'), aTierra(56, 10), repisas(77, 14, 6, 'e', 'f'), aTierra(94, 11), fin],
  '107-un-tuki-en-cuadro': [{ bot: unTuki, hasta: fin.hasta }],
  '108-carro-en-la-luna': [
    hastaMuro([borde(32)], 54), romperYSubir(54), aLaIsla([borde(85)], 90.3), hastaMuro([borde(96)], 124), romperYSubir(124),
    aLaIsla([], 132.2), hastaMuro([borde(137)], 156), romperYSubir(156), aLaIsla([], 161), { bot: bajen, hasta: fin.hasta }],
};
export default planes;
