// Planes de bots del mundo "El último tramo".
import { ACCION, DER, IZQ, Jugador, Mundo, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { PELOTA } from '../../game/src/sim/constantes';
import type { Pelota } from '../../game/src/sim/tipos';
import { avanzar, Bot, Etapa, fin, hacia, ir, pasar, patear, Planes, pulso, escalar } from '../bots';

const lleva = (m: Mundo, j: Jugador) => m.jugadores.some((q) => q.en === j.id);
const activos = (m: Mundo) => m.jugadores.filter((q) => !q.dentro && !q.muerto && !q.en);
/** Cuántos tiene adelante. */
const puesto = (m: Mundo, j: Jugador) => activos(m).filter((q) => q.x > j.x || (q.x === j.x && q.id > j.id)).length;

// ---------- 109: lanzar y girar ----------

/** Se da vuelta hacia `s` sin nadie enfrente, porque si no Acción atrae: de a uno, desde los extremos. */
const girar = (m: Mundo, j: Jugador, s: 1 | -1): number => {
  if (j.s === s || !j.piso) return 0;
  const enfrente = (d: number) => activos(m).some((q) => q !== j && (q.x - j.x) * d > 0 && (q.x - j.x) * d <= 8 * T + 2 && Math.abs(q.y - j.y) < 14);
  if (!enfrente(j.dir)) return pulso(m, ACCION);
  return enfrente(-j.dir) ? 0 : j.dir > 0 ? IZQ : DER;
};
/** Todos en fila hasta `x`, sin cambiar el orden, y dados vuelta hacia `s`. */
const formar = (x: number, s: 1 | -1): Etapa => ({
  bot: (m, j) => { const d = x - puesto(m, j) * 14; return Math.abs(j.x - d) > 4 ? hacia(j, d) : girar(m, j, s); },
  hasta: (m) => m.jugadores.every((j) => j.s === s && j.piso && Math.abs(j.x - x + puesto(m, j) * 14) < 6) });
/** Cruzan lanzados de `a` a `b`: el de adelante atrae y lanza a los demás, y a él lo trae uno del otro lado. Del otro lado hacen fila hasta `x`. */
const lanzados = (a: number, b: number, x: number): Etapa => ({
  bot: (m, j) => {
    if (j.en) return j.x > b * T - 12 ? pulso(m, BAJAR) : 0;
    if (j.tiro) return 0;
    const aca = activos(m).filter((q) => q.x < a * T).sort((p, q) => q.x - p.x), alla = activos(m).filter((q) => q.x > b * T - 12).sort((p, q) => p.x - q.x);
    if (j.x > b * T - 12) {
      const [ultimo] = aca;
      if (aca.length === 1 && !lleva(m, ultimo) && j === alla[0] && alla.length === m.jugadores.length - 1)
        return j.x > b * T + 3 ? IZQ : j.dir > 0 ? IZQ : ultimo.x > a * T - 18 && ultimo.piso ? pulso(m, ACCION) : 0;
      return j.piso ? hacia(j, x - puesto(m, j) * 14) : j.x < b * T + 6 ? DER : 0;
    }
    if (j !== aca[0]) return j.x < aca[0].x - 20 ? DER : 0;
    const borde = a * T - 14;
    if (lleva(m, j)) return j.x < borde ? DER : j.dir < 0 ? DER : alla.every((q) => q.x > b * T + 28) ? pulso(m, ACCION) : 0;
    if (aca.length === 1) return hacia(j, borde);
    return j.x < borde - (j.dir < 0 ? 16 : 4) ? DER : j.dir > 0 ? IZQ : pulso(m, ACCION);
  },
  hasta: (m) => m.jugadores.every((j) => !j.en && j.piso && j.x > b * T - 12) });

/** El que se queda en el techo; si no hay, el de más atrás. */
const ultimo = (m: Mundo) => activos(m).sort((p, q) => p.s - q.s || p.x - q.x)[0];

// ---------- 110: pelota y turnos ----------

const mitad = (m: Mundo) => Math.ceil(m.jugadores.length / 2);
/** Con turnos de 4 segundos: si el jugador `i` está despierto y cuántos pasos le quedan. */
const despierto = (m: Mundo, i: number) => Math.floor(m.tick / 360) % 2 === (i < mitad(m) ? 0 : 1);
const queda = (m: Mundo) => 360 - m.tick % 360;
/** Dónde va a estar la pelota cuando baje hasta la cabeza de alguien parado en `piso`. */
const baja = (m: Mundo, p: Pelota, piso: number) => {
  let { x, y, vx, vy } = p;
  for (let t = 0; t < 150; t++) {
    vy += PELOTA.cae; x += vx; y += vy;
    if (vy > 0 && y + 10 >= piso - 14 && y + 10 < piso - 6) return { x: x + 5, t };
    if (y + 10 >= piso && Math.floor((x + 5) / T) >= 0) { if (m.nivel.mapa[piso / T]?.[Math.floor((x + 5) / T)] !== '#') return undefined; y = piso - 10; vy *= -0.55; vx *= 0.9; if (Math.abs(vy) < 1.27) return undefined; }
  }
  return undefined;
};
/** Se pone debajo de la pelota y la cabecea contra el ladrillo de `grupo` que le queda más cerca; si está lejos, la lleva a cabezazos hasta abajo. */
const cabecear = (m: Mundo, j: Jugador, p: Pelota, grupo: string, espera: number, desde: number, hasta: number): number => {
  const c = baja(m, p, 10 * T), ls = m.ladrillos.filter((l) => l.grupo === grupo);
  if (!c || !ls.length || c.x < desde * T - 14 || c.x > hasta * T) return hacia(j, espera);
  const l = ls.sort((a, b) => Math.abs(a.x + 8 - c.x) - Math.abs(b.x + 8 - c.x))[0], lejos = l.x + 8 - c.x, v = Math.max(-1.4, Math.min(1.4, lejos / (Math.abs(lejos) < 8 ? 7 : 16))), s = Math.abs(v) > 0.9 ? Math.sign(v) : 0;
  const x = c.x - Math.max(-8, Math.min(8, (v - 1.6 * s) / 0.08)) - 6;
  return c.t < 2 && s ? (s > 0 ? DER : IZQ) : hacia(j, Math.max(desde * T - 10, Math.min(hasta * T - 5, x)));
};

// ---------- 111: todos se dan vuelta juntos ----------

/** Salta a los compañeros que tenga pegados adelante, también por el techo. */
const saltando = (m: Mundo, j: Jugador, pide: number): number => {
  const s = pide & DER ? 1 : pide & IZQ ? -1 : 0;
  return pide | (s && activos(m).some((q) => q !== j && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 17 && Math.abs(q.y - j.y) < 14) ? pulso(m, SALTAR) : 0);
};
/** Cada uno va a su lugar `x` y, cuando están todos, uno da vuelta al equipo hacia `s`. Sin `s`, solo caminan. */
const juntos = (x: (m: Mundo, i: number) => number, s?: 1 | -1): Etapa => {
  const listo = (m: Mundo) => m.jugadores.every((j, i) => j.piso && !j.muerto && Math.abs(j.x - x(m, i)) < 3);
  return { bot: (m, j, i) => (Math.abs(j.x - x(m, i)) > 2 ? saltando(m, j, hacia(j, x(m, i))) : !i && s && j.s !== s && listo(m) ? pulso(m, ACCION) : 0),
    hasta: (m) => listo(m) && (!s || m.jugadores.every((j) => j.s === s)) };
};

const planes: Planes = {
  '109-lanzar-de-cabeza': [
    formar(12 * T, -1), formar(27 * T, 1), lanzados(32, 38, 49 * T), formar(50 * T, -1),
    // El primero que llega por el techo baja y prende el puente; los demás bajan y cruzan caminando.
    { ...lanzados(52, 58, 66 * T), hasta: (m) => m.jugadores.some((j) => j.x > 58 * T && !j.tiro && j.piso) },
    { bot: (m, j) => (j.en || j.x < 58 * T ? 0 : j.x < 67 * T ? DER : girar(m, j, 1)), hasta: (m) => m.compuertas.some((d) => d.abierta) },
    { bot: (m, j) => (j.en ? 0 : j.s < 0 ? girar(m, j, 1) : DER), hasta: (m) => m.jugadores.every((j) => j.s > 0 && j.piso) },
    formar(75 * T, -1), lanzados(76, 82, 98 * T), formar(98 * T, 1),
    // El último cuelga del botón mientras los demás cruzan; después lo traen de techo a techo.
    { bot: (m, j) => (j === ultimo(m) ? girar(m, j, -1) : hacia(j, 97 * T - puesto(m, j) * 14)), hasta: (m) => ultimo(m).s < 0 && ultimo(m).piso },
    { bot: (m, j) => (j === ultimo(m) ? hacia(j, 101 * T) : j.x < 99 * T && !m.puentes.every((p) => p.firme) ? 0 : pasar(m, j, 118 * T - puesto(m, j) * 14)), hasta: (m) => activos(m).every((j) => j === ultimo(m) || j.x > 109 * T) },
    { bot: (m, j) => {
      const u = activos(m).find((q) => q.x < 102 * T), trae = activos(m).filter((q) => q !== u).sort((p, q) => p.x - q.x)[0];
      if (!u && !j.en) return j.x < 110 * T ? DER : 0;
      if (j !== trae || j.en) return j.en ? pulso(m, BAJAR) : j === u ? 0 : j.x < 112 * T ? DER : 0;
      return j.s > 0 ? hacia(j, 109 * T) || girar(m, j, -1) : j.x > 108 * T + 8 || j.dir > 0 ? IZQ : pulso(m, ACCION);
    }, hasta: (m) => m.jugadores.every((j) => j.x > 107 * T && !j.en && j.piso) },
    { bot: (m, j) => girar(m, j, 1), hasta: (m) => m.jugadores.every((j) => j.s > 0 && j.piso) }, fin,
  ],
  '110-pase-entre-dormidos': (() => {
    const pies = (j: Jugador) => j.y + j.h;
    /** Por arriba: sube los dos escalones que terminan en la casilla `c` y sigue por el pasillo hasta caer en `x`. */
    const porArriba = (m: Mundo, j: Jugador, c: number, x: number): number => {
      if (pies(j) > 8 * T) return j.x > (c + 24) * T || Math.abs(j.x - (c + 1) * T) < 8 && j.piso ? (j.x > (c + 24) * T ? 0 : pulso(m, SALTAR)) : pasar(m, j, (c + 1) * T);
      if (pies(j) > 6 * T || pies(j) > 5 * T && !j.piso && j.x < (c + 1) * T && j.dir < 0) return j.x > (c - 1) * T + 4 ? IZQ | (j.piso ? pulso(m, SALTAR) : 0) : j.piso ? pulso(m, SALTAR) : 0;
      return j.x < x ? DER | (pies(j) > 5 * T && j.piso ? pulso(m, SALTAR) : 0) : 0;
    };
    /** Por la escalera de `x`, un escalón justo encima del otro, y por arriba hasta caer en `hasta`. */
    const escalera = (m: Mundo, j: Jugador, x: number, hasta: number): number => {
      if (pies(j) <= 6 * T && (j.piso || j.x > x + T - 6) || j.x > x + 2 * T) return j.x < hasta ? DER | (j.piso && pies(j) > 5 * T && j.x > x + T - 4 ? pulso(m, SALTAR) : 0) : 0;
      return Math.abs(j.x - x) > 6 ? (pies(j) > 9 * T ? pasar(m, j, x) : hacia(j, x)) : j.piso ? pulso(m, SALTAR) : 0;
    };
    /** Solo en su turno, y sin empezar un salto sobre un pozo que no llega a terminar. */
    const enTurno = (b: Bot): Bot => (m, j, i) => {
      if (!despierto(m, i)) return 0;
      const pide = b(m, j, i), s = pide & DER ? 1 : -1, x = s > 0 ? j.x + j.w + 3 : j.x - 4;
      return j.piso && queda(m) < 60 && pide & (DER | IZQ) && m.nivel.mapa[Math.floor((pies(j) + 2) / T)]?.[Math.floor(x / T)] === '.' ? 0 : pide;
    };
    const quieta = (p: Pelota) => Math.abs(p.vx) < 0.05 && Math.abs(p.vy) < 0.5;
    /** Sobre el final del turno, y con el otro listo, el primero patea la pelota hacia `s` y se aparta. */
    const patea = (m: Mundo, j: Jugador, p: Pelota, s: 1 | -1, listo: boolean, sale = p.x0) => {
      const x = s > 0 ? p.x - 20 : p.x + 18;
      if (quieta(p) && Math.abs(p.x - sale) > 12 && s > 0 === p.x < sale) return patear(m, j, p, s);
      return listo && quieta(p) && queda(m) < (Math.abs(j.x - x) > 20 ? 70 : 45) && Math.abs(j.x - x) < 32 ? patear(m, j, p, s) : pasar(m, j, s > 0 ? Math.min(x, sale - 20) : Math.max(x, sale + 18));
    };
    const a = (m: Mundo, i: number) => i < mitad(m), k = (m: Mundo, i: number) => (a(m, i) ? i : i - mitad(m));
    /** El primero del grupo `b` está quieto en su lugar para recibir. */
    const espera = (m: Mundo, grupoA: boolean, x: number) => { const q = m.jugadores[grupoA ? 0 : mitad(m)]; return q.piso && Math.abs(q.x - x) < 4; };
    return [
      // La primera mitad patea; la otra pasa por arriba, y el primero vuelve a la isla a recibir.
      { bot: enTurno((m, j, i) => {
        const p = m.pelotas[0];
        if (a(m, i)) return k(m, i) ? 0 : patea(m, j, p, 1, espera(m, false, 21 * T));
        if (pies(j) < 7.5 * T && j.x < 28 * T || j.x < 17 * T) return porArriba(m, j, 7, 28 * T + 4);
        // Si se pasó de largo, la devuelve quien quedó más cerca de la compuerta.
        const vuelve = p.x > 28 * T - 8 && quieta(p) && queda(m) > 135;
        const otros = m.jugadores.filter((_q, l) => !a(m, l) && k(m, l)), cerca = otros.filter((q) => q.x > p.x).sort((q, r) => q.x - r.x)[0] ?? otros[0];
        if (j === cerca && vuelve) return patear(m, j, p, -1);
        if (k(m, i)) return pasar(m, j, 33 * T - k(m, i) * 14);
        if (pies(j) < 7 * T) return hacia(j, 28 * T + 8);
        if (vuelve && m.jugadores.length < 4) return patear(m, j, p, -1);
        return j.x > 26 * T - 12 ? ir(m, j, -1) : cabecear(m, j, p, 'u', 21 * T, 20, 26);
      }), hasta: (m) => m.compuertas[0].abierta },
      // Los de la isla siguen hasta el otro lado y ahora patean ellos, para atrás.
      { bot: enTurno((m, j, i) => {
        const p = m.pelotas.find((q) => q.x0 === 50 * T + 3)!;
        if (!a(m, i)) return j.x < 50 * T || pies(j) < 7 * T ? escalera(m, j, 36 * T, 51 * T + 8) : k(m, i) ? pasar(m, j, 57 * T - k(m, i) * 14) : patea(m, j, p, -1, espera(m, true, 708));
        if (pies(j) < 7.5 * T && j.x < 28 * T || j.x < 17 * T) return porArriba(m, j, 7, 28 * T + 4);
        if (k(m, i)) return pasar(m, j, 34 * T - k(m, i) * 14);
        if (p.x < 46 * T && quieta(p)) return patear(m, j, p, -1);
        return j.x < 36 * T ? pasar(m, j, 36 * T + 2) : j.x < 40 * T - 4 ? ir(m, j, 1) : cabecear(m, j, p, 'v', 708, 40, 46);
      }), hasta: (m) => m.compuertas[1].abierta },
      // Un pase largo hasta la isla del medio, donde se queda quieta; de ahí, el último pase a los que siguieron por arriba.
      { bot: enTurno((m, j, i) => {
        const p = m.pelotas.find((q) => q.x0 === 68 * T + 3)!;
        const patean = !a(m, i) && !k(m, i);
        if (patean) {
          if (p.x === p.x0 && pies(j) < 7.5 * T) return (j.x > 62 * T ? IZQ : 0) | pulso(m, BAJAR);
          if (p.x === p.x0) return j.x < p.x0 - 16 ? pasar(m, j, p.x0 - 14) : patear(m, j, p, 1);
          if (pies(j) > 9 * T && j.x > 74 * T) return patea(m, j, p, 1, espera(m, true, p.x + 89), 1348);
          return j.x < 77 * T ? escalera(m, j, 61.5 * T, 77 * T + 4) : 0;
        }
        if (j.x < 37 * T || (j.x < 50 * T && pies(j) <= 6 * T)) return escalera(m, j, 36 * T, 51 * T + 8);
        if (j.x < 47 * T) return pasar(m, j, 37 * T - 6);
        if (j.x < 97 * T && pies(j) <= 5 * T) return DER | (j.piso && j.x > 77 * T - 6 && j.x < 77 * T ? pulso(m, SALTAR) : 0);
        // Quien se cayó a la isla del medio se tira al pozo, para no taparle el paso a la pelota.
        if (j.x > 73 * T && j.x < 88 * T && pies(j) > 7 * T) return IZQ;
        if (j.x < 88 * T) return p.x === p.x0 ? 0 : escalera(m, j, 61.5 * T, 99 * T);
        // La que se pasó de largo vuelve a la isla de una patada.
        if (quieta(p) && p.x > 96 * T && (j.x > 95 * T || a(m, i) && !k(m, i))) {
          const [cerca] = m.jugadores.filter((q, l) => (a(m, l) || k(m, l)) && q.x > p.x && pies(q) > 9 * T).sort((q, r) => q.x - r.x);
          return j === cerca && queda(m) > 120 ? patear(m, j, p, -1) : !cerca && a(m, i) && !k(m, i) && queda(m) > 120 ? patear(m, j, p, -1) : 0;
        }
        if (k(m, i) || !a(m, i)) return pasar(m, j, 102 * T - i * 13);
        return pies(j) < 7 * T ? 0 : j.x > 95 * T - 12 ? ir(m, j, -1) : cabecear(m, j, p, 'w', quieta(p) ? p.x + 89 : 90 * T, 89, 95);
      }), hasta: (m) => m.puentes[0].firme },
      { bot: enTurno(avanzar), hasta: fin.hasta },
    ];
  })(),
  // En tandas de tres: cada tanda va dos lugares detrás de la otra, siempre con piso y techo en los dos lados cuando se dan vuelta.
  '111-techo-a-ciegas': (() => {
    const lugares = [33, 39, 45, 51, 57];
    const atras = (m: Mundo, i: number) => m.jugadores.length - 1 - i;
    const tanda = (t: number) => (m: Mundo, i: number) => {
      const k = atras(m, i), g = Math.floor(k / 3), z = Math.max(0, t - 2 * g);
      if (!z) return 33 * T - (k - Math.max(0, Math.ceil(t / 2)) * 3) * 13;
      return z > 4 ? 69 * T - k * 14 : lugares[z] * T + 8 - (k % 3) * 13;
    };
    const fila = (x: number) => (m: Mundo, i: number) => x * T - atras(m, i) * 13;
    /** Uno queda en `x` y los demás hacen fila hasta `resto`. */
    const menos = (quien: number, x: number, resto: number) => (m: Mundo, i: number) => {
      const k = atras(m, i);
      return k === quien ? x * T : resto * T - (k > quien ? k - 1 : k) * 13;
    };
    return [
      juntos(fila(20), -1), juntos(fila(33), 1),
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((t) => juntos(tanda(t), t % 2 && t < 9 ? -1 : t < 9 ? 1 : undefined)),
      // El de adelante sostiene la compuerta y los demás lo saltan. Para darse vuelta se corre: justo encima del botón no hay techo.
      juntos(menos(0, 72, 69)), juntos(menos(0, 72, 84)), juntos(menos(0, 75, 84), -1), juntos(menos(0, 75, 94.5), 1),
      // Los de adelante abren para siempre con el otro botón. Después es al revés: el botón está en el techo y abajo hay un pozo.
      juntos(menos(0, 75, 94.5), -1),
      juntos(menos(1, 97, 96)), juntos(menos(1, 97, 111)), juntos(menos(1, 101, 111), 1), juntos(menos(1, 101, 119)), fin,
    ];
  })(),
  // El primero va por arriba y deja caer las botas y el casco; el segundo los usa abajo.
  '112-pasar-los-poderes': (() => {
    const poder = (m: Mundo, da: string) => m.poderes.find((p) => p.da === da)!;
    const firme = (m: Mundo, canal: string) => m.puentes.some((p) => p.canal === canal && p.firme);
    const abierta = (m: Mundo, canal: string) => m.compuertas.some((d) => d.canal === canal && d.abierta);
    /** Camina hasta `x` saltando pozos, también los que tienen piso abajo, y escalones. */
    const alBorde = (m: Mundo, j: Jugador, x: number) => {
      const hueco = (d: number) => { const c = m.nivel.mapa[(j.y + j.h) / T]?.[Math.floor((j.x + d) / T)] ?? '#'; return c === '.' || (c === 'E' && !firme(m, 'a')) || (c === 'F' && !firme(m, 'd')); };
      return j.x > x ? 0 : hueco(16) ? DER | (j.piso && hueco(6) ? pulso(m, SALTAR) : 0) : ir(m, j, 1);
    };
    /** Sigue por arriba y, al pasar sobre el hueco que empieza en `c`, suelta lo que lleva. */
    const suelta = (m: Mundo, j: Jugador, c: number, x: number) => (j.x > c * T && j.x < (c + 1) * T + 4 && m.poder(j) ? pulso(m, BAJAR) : 0) | alBorde(m, j, x * T);
    /** Uno solo va a buscar la habilidad `da`, que cayó a la derecha de `x`, y sigue hasta `sigue`; los demás esperan en `x`. */
    const recibe = (m: Mundo, j: Jugador, i: number, da: string, x: number, sigue: number) => {
      const p = poder(m, da);
      if (i !== 1 || (p.de && p.de !== j.id) || p.y < 5 * T) return pasar(m, j, x * T - (i - 1) * 13);
      return m.poder(j) === da ? alBorde(m, j, sigue * T) : m.poder(j) ? pulso(m, BAJAR) : Math.abs(p.x - j.x) > 20 ? pasar(m, j, p.x) : hacia(j, p.x, 0);
    };
    return [
      { bot: (m, j, i) => (!i ? alBorde(m, j, 28 * T) | (j.x < 10 * T ? pulso(m, SALTAR) : 0) : m.jugadores[0].x < 20 * T ? 0 : j.x < 21 * T ? DER : pasar(m, j, 28 * T - i * 13)), hasta: (m) => m.jugadores[0].x > 24 * T && m.jugadores[0].piso },
      { bot: (m, j, i) => (!i ? suelta(m, j, 31, 46) : j.x < 21 * T ? DER : recibe(m, j, i, 'salto', 29.5, 46)), hasta: (m) => firme(m, 'a') },
      { bot: (m, j, i) => (!i ? suelta(m, j, 57, 69) : recibe(m, j, i, 'romper', 55, 71)), hasta: (m) => abierta(m, 'b') },
      // El que rompió vuelve por las botas, si nadie más las trajo.
      { bot: (m, j, i) => {
        const botas = poder(m, 'salto');
        if (!i || botas.de === j.id) return alBorde(m, j, 105 * T) | (j.x < 90 * T ? pasar(m, j, 90 * T) : 0);
        if (botas.de || i > 1) return pasar(m, j, 82 * T - i * 13);
        return m.poder(j) ? pulso(m, BAJAR) : pasar(m, j, botas.x);
      }, hasta: (m) => firme(m, 'd') },
      fin,
    ];
  })(),
  // La mitad sube con el aire que le dan los de abajo, y desde arriba les abre el suyo.
  '113-el-aire-es-gratis': (() => {
    const sube = (m: Mundo, i: number) => i < mitad(m);
    /** Lugar en la fila de su mitad, que termina en `x`, sin cambiar el orden. */
    const fila = (m: Mundo, i: number, x: number) => x - 13 * m.jugadores.filter((q, k) => sube(m, k) === sube(m, i) && q.x > m.jugadores[i].x).length;
    /** Entra a la corriente en `x`, sube hasta pasar el piso de la fila `piso` y ahí sale hacia `sigue`. */
    const flota = (j: Jugador, x: number, piso: number, sigue: number) => hacia(j, j.y + j.h <= piso * T - (j.piso ? 0 : 6) ? sigue : x);
    /** Hasta `x`, salta a los que tenga pegados adelante. */
    const pasaPor = (m: Mundo, j: Jugador, x: number) => (j.vy >= 0 && j.x <= x + 13
      && activos(m).some((q) => q.x > j.x && q.x - j.x < 17 && q.y < j.y + j.h && j.y < q.y + q.h) ? pulso(m, SALTAR) : 0);
    /** De corriente en corriente por el pozo, desde la casilla `c`: en cada una espera a estar alto. */
    const cruza = (m: Mundo, j: Jugador, x: number) => {
      const v = m.vientos.find((q) => q.activo && j.x + 6 >= q.x && j.x + 6 < q.x + q.w);
      return v && j.y + j.h > 9 * T ? hacia(j, Math.floor((j.x / T - 69) / 3) * 3 * T + 69 * T + 18) : hacia(j, x) | (!v && !j.piso && j.x < 87 * T && j.vy > 0 && j.y + j.h > 13 * T ? pulso(m, SALTAR) : 0);
    };
    const pasaron = (x: number, quien: (m: Mundo, i: number) => boolean) => (m: Mundo) => m.jugadores.every((j, i) => !quien(m, i) || (j.x > x * T && j.piso && !j.muerto));
    const todos = () => true;
    return [
      { bot: (m, j, i) => (!sube(m, i) ? hacia(j, fila(m, i, 7 * T)) : (m.vientos.some((v) => v.canal === 'a' && v.activo) || j.x > 9 * T ? flota(j, 11 * T + 2, 4, fila(m, i, 23 * T)) : hacia(j, fila(m, i, 9 * T))) | pasaPor(m, j, 7 * T)), hasta: (m) => m.botones.find((b) => b.canal === 'b')!.activo },
      { bot: (m, j, i) => (sube(m, i) ? hacia(j, fila(m, i, 23 * T)) : flota(j, 12 * T + 14, 4, fila(m, i, 18 * T))), hasta: pasaron(14, todos) },
      { bot: (m, j, i) => (sube(m, i) ? hacia(j, fila(m, i, 39 * T - 20)) : hacia(j, fila(m, i, 35 * T))), hasta: (m) => m.jugadores.every((j) => j.x > 27 * T && j.piso) },
      { bot: (m, j, i) => (sube(m, i) ? flota(j, 39 * T + 2, 10, fila(m, i, 36 * T)) : hacia(j, fila(m, i, 35 * T))), hasta: (m) => m.botones.find((b) => b.canal === 'd')!.activo },
      { bot: (m, j, i) => (sube(m, i) ? hacia(j, fila(m, i, 36 * T)) : j.y > 10 * T && j.x < 40 * T ? DER : flota(j, 41 * T + 14, 4, fila(m, i, 48 * T))), hasta: (m) => m.botones.find((b) => b.canal === 'e')!.activo && pasaron(43, (q, i) => !sube(q, i))(m) },
      { bot: (m, j, i) => (sube(m, i) ? flota(j, 40 * T + 2, 4, fila(m, i, 55 * T)) : hacia(j, fila(m, i, 48 * T))), hasta: pasaron(43, todos) },
      { bot: (m, j, i) => (sube(m, i) ? hacia(j, fila(m, i, 68 * T)) | pasaPor(m, j, 64 * T) : hacia(j, fila(m, i, 64 * T))), hasta: (m) => m.jugadores.every((j) => j.x > 57 * T && j.piso) && m.botones.find((b) => b.canal === 'f')!.activo },
      { bot: (m, j, i) => (sube(m, i) ? cruza(m, j, fila(m, i, 94 * T)) | pasaPor(m, j, 64 * T) : hacia(j, fila(m, i, 64 * T))), hasta: (m) => m.botones.find((b) => b.canal === 'g')!.activo },
      { bot: (m, j, i) => (sube(m, i) ? hacia(j, fila(m, i, 94 * T)) : cruza(m, j, fila(m, i, 90 * T + 8))), hasta: pasaron(87, todos) }, fin,
    ];
  })(),
  // El de adelante baja al pozo a prender el puente y los demás lo suben caminando para atrás.
  '114-atados-y-empujados': (() => {
    const atras = (m: Mundo, i: number) => m.jugadores.length - 1 - i;
    const pies = (j: Jugador) => j.y + j.h;
    /** Avanza sin dejar lejos al de atrás; si alguien quedó colgado, lo suben. */
    const atado: Bot = (m, j, i) => {
      const previo = m.jugadores[i - 1];
      if (j.cuelga) return 0;
      const caido = m.jugadores.find((q) => q !== j && !q.dentro && pies(q) > 8 * T);
      if (caido && j.piso) {
        // Tiran todos para el lado donde hay más.
        const izq = m.jugadores.filter((q) => q.x < caido.x).length > m.jugadores.filter((q) => q.x > caido.x).length;
        return caido.x > j.x === izq ? (izq ? IZQ : DER) : 0;
      }
      // Cerca del borde de la cámara no salta: lo frenaría en el aire.
      return j.piso && (previo && !previo.dentro && (!m.abierto || j.x < 112 * T) && j.x - previo.x > 46 || (j.x < 112 * T && j.x > m.camara() + 19 * T)) ? 0
        // En el borde, primero salta: si da un paso antes, se cae.
        : j.piso && j.x > 22 * T && m.nivel.mapa[14][Math.floor((j.x + 14) / T)] === '^' && !pulso(m, SALTAR) ? 0
        : avanzar(m, j, i) | (j.piso && m.nivel.mapa[14][Math.floor((j.x + 14) / T)] === '^' ? pulso(m, SALTAR) : 0);
    };
    const enFila = (x: number): Etapa => ({ bot: (m, j, i) => (j.x < x * T - 14 - atras(m, i) * 13 ? atado(m, j, i) : 0), hasta: (m) => m.jugadores.every((j, i) => j.piso && Math.abs(j.x - x * T + 14 + atras(m, i) * 13) < 4) });
    const bucear = (x: number, puente: number): Etapa[] => [enFila(x),
      // Espera a que la cámara muestre el pozo entero.
      { bot: (m, j, i) => (m.camara() < (x - 18) * T || atras(m, i) > 1 ? 0 : atras(m, i) ? hacia(j, Math.min(m.jugadores[i + 1].x - 13, x * T - 5))
        : hacia(j, (x + 2) * T + 8) | (j.x > x * T - 8 && j.x - m.jugadores[i - 1].x < 16 ? pulso(m, SALTAR) : 0)), hasta: (m) => m.puentes[puente].firme },
      { bot: (m, _j, i) => (atras(m, i) ? IZQ : 0), hasta: (m) => pies(m.jugadores[m.jugadores.length - 1]) === 8 * T && m.jugadores[m.jugadores.length - 1].piso }];
    return [
      ...bucear(24, 0), enFila(50),
      // Suben todos juntos a la plataforma, recién llegada.
      { bot: (m, j, i) => {
        const p = m.plataformas[0], cerca = !p.ida && p.x < 50 * T + 3 && m.camara() > 34 * T;
        return p.x > 57 * T && j.x > 51 * T ? DER : cerca || j.x > 50 * T - 10 || p.pausa && m.jugadores.some((q) => q.x > 50 * T) ? hacia(j, p.x + 7 * T - 14 - atras(m, i) * 13) : 0;
      }, hasta: (m) => m.jugadores.every((j) => j.x > 65 * T && j.piso) },
      ...bucear(83, 1), { bot: atado, hasta: fin.hasta },
    ];
  })(),
  // En cada isla chica queda uno, que trae a los de atrás y los lanza para adelante. En las grandes se juntan todos.
  '115-lanzados-en-verde': (() => {
    const islas = [[0, 14], [20, 24], [30, 43], [49, 53], [59, 62], [68, 81], [87, 91], [97, 100], [106, 109], [115, 128]].map(([a, b]) => ({ a: a * T, b: b * T, chica: b - a < 6 }));
    const donde = (j: Jugador) => islas.findIndex((q) => j.x + j.w > q.a && j.x < q.b);
    const verde = (b: Bot): Bot => (m, j, i) => (m.tick % 390 > 250 ? 0 : b(m, j, i));
    /** Va hasta `x` y se queda mirando hacia `s`. */
    const mira = (j: Jugador, x: number, s: 1 | -1) => (Math.abs(j.x - x) > 3 ? hacia(j, x, 3) : j.dir !== s ? (s > 0 ? DER : IZQ) : 0);
    const cadena: Bot = (m, j) => {
      // Recién rescatado en una isla grande donde hay más gente, sale; si no, sigue viaje guardado.
      if (j.en) { const e = donde(j), q = islas[e]; return e === islas.length - 1 || (e > 0 && !q.chica && j.x < q.a + 40 && activos(m).filter((v) => donde(v) === e).length > 1) ? pulso(m, BAJAR) : 0; }
      if (j.tiro || !j.piso) return 0;
      const k = donde(j), isla = islas[k], en = (f: (n: number) => boolean) => activos(m).filter((q) => f(donde(q)));
      const aca = en((n) => n === k).sort((p, q) => q.x - p.x), antes = en((n) => n === k - 1).sort((p, q) => q.x - p.x), lejos = en((n) => n >= 0 && n < k - 1);
      const quieto = (q?: Jugador) => !!q && q.piso && !q.tiro && !lleva(m, q);
      const mirando = (s: 1 | -1, x: number) => Math.abs(j.x - x) <= 4 && j.dir === s;
      const borde = isla.b - 14, alla = islas[k + 1];
      if (lleva(m, j)) {
        if (k > 0 && !isla.chica && j.x < isla.a + 8 && aca.length > 1) return 0;
        const libre = !!alla && activos(m).every((q) => q === j || q.x + q.w < isla.b - 14 || q.x > alla.a + 30) && !m.jugadores.some((q) => q.tiro);
        return mirando(1, borde) ? (libre ? pulso(m, ACCION) : 0) : mira(j, borde, 1);
      }
      // Trae de la isla de atrás: en una chica, a todos; en una grande, solo al último que quedó.
      const trae = isla.chica ? aca.length === 1 && antes.length > 0 && !(islas[k - 1].chica && lleva(m, antes[0])) && (antes.length > 1 || !lejos.length) : antes.length === 1 && !lejos.length && !lleva(m, antes[0]) && j === aca[aca.length - 1];
      if (trae && !(isla.chica && islas[k - 1].chica && lejos.length)) return mirando(-1, isla.a + 2) ? (quieto(antes[0]) && antes[0].x > islas[k - 1].b - 18 ? pulso(m, ACCION) : 0) : mira(j, isla.a + 2, -1);
      if (isla.chica) {
        if (aca.length > 1 && j === aca[0]) return mirando(-1, borde) ? (quieto(aca[1]) ? pulso(m, ACCION) : 0) : mira(j, borde, -1);
        return aca.length > 1 ? 0 : mira(j, antes.length ? borde + 1 : borde, antes.length ? -1 : 1);
      }
      if (!alla) return hacia(j, 126 * T - aca.indexOf(j) * 14);
      const espera = borde - aca.indexOf(j) * 14;
      if (antes.length || lejos.length) return hacia(j, espera, 2);
      // El primero lanza a uno a la isla vacía; después espera que lo lleven.
      if (j === aca[0] && aca.length > 1 && !en((n) => n === k + 1).length && !m.jugadores.some((q) => q.tiro)) return mirando(-1, borde) ? (quieto(aca[1]) ? pulso(m, ACCION) : 0) : mira(j, borde, -1);
      return hacia(j, espera, 2);
    };
    return [{ bot: verde(cadena), hasta: (m) => m.jugadores.every((j) => !j.en && j.piso && j.x > 115 * T - 12) }, { bot: verde(avanzar), hasta: fin.hasta }];
  })(),
  // Los pares van por arriba: el primero usa el imán y después el escudo. Los impares, por el túnel.
  '116-cada-uno-a-su-puesto': [{ bot: (m, j, i) => {
    const abierta = (canal: string) => m.compuertas.some((d) => d.canal === canal && d.abierta), pies = j.y + j.h;
    const salta = (si: boolean) => (si && j.piso ? pulso(m, SALTAR) : 0);
    if (j.x > 88 * T && j.s > 0) return hacia(j, 92 * T - puesto(m, j) * 14);
    // Si levantó el imán que dejó el primero, lo deja donde está.
    if (i && m.poder(j)) return pulso(m, BAJAR);
    // Los huecos del techo.
    if (j.s < 0 && !(m.poder(j) && j.x > 39 * T)) return DER | salta(m.nivel.mapa[1][Math.floor((j.x + 15) / T)] === '.');
    if (i % 2) {
      // Al salir del túnel esperan el puente, y recién ahí crecen, de a uno.
      if (j.x > 68 * T && !m.puentes[0].firme) return hacia(j, 69 * T - puesto(m, j) * 9);
      return activos(m).some((q) => q.x > j.x && q.x - j.x < (j.x > 68 * T ? 20 : 9) && Math.abs(q.y - j.y) < 14) ? 0 : j.x > 69 * T ? ir(m, j, 1) : DER;
    }
    if (j.x < 20 * T && pies > 10 * T) {
      if (i && m.poder(m.jugadores[0]) === undefined && !abierta('a')) return 0;
      return pies > 11 * T ? (j.x < 13 * T ? pasar(m, j, 13 * T + 4) : hacia(j, 15 * T)) | (j.x > 13 * T ? pulso(m, SALTAR) : 0) : DER | salta(j.x > 17 * T);
    }
    if (i) return !m.canones[0].apagado ? pasar(m, j, (abierta('b') ? 40 : 28) * T - puesto(m, j) * 13) : ir(m, j, 1);
    if (m.poder(j)) return j.x > 39 * T ? pulso(m, BAJAR) : 0;
    if (!abierta('a')) return hacia(j, 23 * T);
    if (!m.escudos[0].de) return hacia(j, 32 * T);
    // El escudo solo tapa de frente: baja del escalón y salta los pinchos entre tiro y tiro.
    if (!abierta('b')) return 0;
    if (m.canones[0].apagado) return ir(m, j, 1);
    const obstaculo = [[42, 43], [51, 52]].some(([a, b]) => j.x > a * T - (a === 51 ? 15 : 16) && j.x < b * T), viene = m.tiros.some((t) => t.x > j.x && t.x - j.x < 150);
    return obstaculo && j.piso && viene ? 0 : DER | salta(obstaculo && j.x < (j.x < 45 * T ? 42 : 51) * T);
  }, hasta: (m) => m.jugadores.every((j) => j.x > 82 * T && j.s > 0 && j.piso) }, escalar(102, (m) => m.farol.de >= 0, { piso: 13, lejos: true }), fin],
};
export default planes;
