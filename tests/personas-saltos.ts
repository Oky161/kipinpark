// Personas simuladas de "Patas para arriba", "A saltos", "Bajo presión" y "Pelotas y piezas". Se suman a las de `personas.ts`.
import { ACCION, BAJAR, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../game/src/sim/mundo';
import { conducir, hacia, pasar, pulso } from '../game/src/bots/andar';
import { colgado, trepaPie } from '../game/src/bots/techo';
import { arribaDe, idaYVuelta, porCabeza, porSuSemilla, sinBajar, subeLiviano, trepaLiviano } from '../game/src/bots/lejos';
import { deAbajo, deArriba } from '../game/src/bots/pelota';
import { desdeArriba, porAbajo, porArriba, porElPozo, porLaCaja, viaja } from '../game/src/bots/presion';
import { camino, empuja, encima, enObra, Persona, PERSONAS, sinPausa, Tramo, vivos } from './personas';

/** Un puente con un botón de cada lado: `sostiene` el de acá, o cruza primera y aprieta el de allá. */
const orillas = (aca: number, alla: number, borde: number, orilla: number, sostiene: boolean): Tramo => (m, j, yo) => {
  const a = m.botones[aca], b = m.botones[alla], paso = (q: Jugador) => q.x >= orilla * T - 2 && !q.muerto;
  if (m.jugadores.every((q) => q.dentro || paso(q))) return null;
  if (paso(j)) return yo ? pasar(m, j, b.x + b.w + 6 + yo * 14) : pasar(m, j, b.x + 6);
  if (j.x + j.w > borde * T + 4) return DER;
  if (sostiene && !yo) return b.activo ? pasar(m, j, orilla * T + T) : pasar(m, j, a.x + 6);
  return m.puentes.every((p) => p.firme) ? pasar(m, j, orilla * T + T) : pasar(m, j, borde * T - 16 - yo * 26);
};
/** La caja del techo: la lleva ella hasta el hueco y vuelve, o se queda en el botón de abajo para que vaya otro. */
const porElTecho = (sube: boolean): Tramo => (m, j, yo) => {
  const b = m.bloques[0], puesta = b.y < 2 * T, flecha = 17 * T - 6, vuelta = 4 * T + 2;
  if (b.s > 0) return null;
  if (j.s < 0) return puesta || yo || !sube ? (Math.abs(j.x - vuelta) < 3 && j.piso ? pulso(m, SALTAR) : colgado(m, j, vuelta)) : j.y > 3 * T ? IZQ : j.x + j.w > b.x + 2 ? colgado(m, j, b.x - 20) : DER;
  if (puesta && vivos(m).every((q) => q.s > 0)) return null;
  if (yo) return pasar(m, j, 10 * T - yo * 20);
  if (!sube || puesta) return pasar(m, j, m.botones[1].x + 6);
  return Math.abs(j.x - flecha) < 3 ? pulso(m, SALTAR) : j.piso ? pasar(m, j, flecha) : hacia(j, flecha);
};
/** Abajo de una flecha no salta. */
const sinSaltar = (de: number, a: number, t: Tramo): Tramo => (m, j, yo, b) => { const p = t(m, j, yo, b); return p !== null && j.s > 0 && j.x > de && j.x < a ? p & ~SALTAR : p; };
const conCaja = (sube: boolean) => camino(empuja(() => 0, 99 * T, (m) => m.bloques[0].s < 0), porElTecho(sube), sinSaltar(14 * T + 8, 19 * T, orillas(1, 2, 24, 32, !sube)));
/** Todos se dan vuelta a la vez: `sostiene` el botón que apaga el rayo o pasa primera y tira la caja. Gira ella, con todos en su lugar. */
const deCabeza = (sostiene: boolean): Tramo => (m, j, yo) => {
  const a = m.botones[0], b = m.bloques[0], [r] = m.rayos, cayo = b.y > 5 * T, alto = (q: Jugador) => q.y + q.h <= 5 * T, gira = pulso(m, ACCION), hoyo = (q: Jugador) => q.x >= 20 * T && q.x + q.w <= 22 * T;
  if (cayo && j.s > 0) return alto(j) ? DER : null;
  if (j.s < 0) {
    enObra.set(j, m.tick);
    if (!cayo) return !alto(j) || j.x < b.x ? 0 : yo && vivos(m).some((q) => q !== j && alto(q) && q.x > b.x && q.id < j.id) ? 0 : IZQ;
    if (!alto(j)) return 0;
    return j.x < 16 * T - yo * 16 ? colgado(m, j, 16 * T - yo * 16) : !yo && vivos(m).every((q) => q.piso && (!alto(q) || q.x > 14 * T + 2)) ? gira : 0;
  }
  const lado = vivos(m).filter((q) => q.x < r.x + r.w + 2);
  if (sostiene && !yo || lado.length === 1 && lado[0] === j) return Math.abs(j.x - a.x - 8) < 3 ? (lado.length === 1 && vivos(m).some((q) => q.y > 13 * T && hoyo(q)) && vivos(m).every((q) => q.piso) ? gira : 0) : pasar(m, j, a.x + 8);
  if (j.x < r.x + r.w + 2) return r.e ? pasar(m, j, r.x - 24 - yo * 20) : pasar(m, j, 20 * T + 4);
  if (j.y < 13 * T) return DER;
  if (yo) return pasar(m, j, 22 * T + yo * 16);
  return Math.abs(j.x - 20 * T - 4) > 3 ? pasar(m, j, 20 * T + 4) : lado.length === 1 && vivos(m).every((q) => q.piso) ? gira : 0;
};
/** Va hasta cada pared y, con todos a salvo, da vuelta a todos. En casillas: dónde espera y desde dónde no lastima. */
const giraTodos = (lugares: [1 | -1, number, number][]): Tramo => (m, j, yo) => {
  const mio = lugares.find(([s, , a]) => s === j.s && j.x < a * T);
  if (!mio) return null;
  const [, de, a] = mio, x = a * T - 14 - yo * 26;
  if (j.s < 0) enObra.set(j, m.tick);
  if (Math.abs(j.x - x) > (vivos(m).some((q) => q !== j && q.x > j.x && q.x - j.x < 15) ? 20 : 4)) return j.s > 0 ? pasar(m, j, x) : colgado(m, j, x);
  return !yo && vivos(m).every((q) => q.piso && q.x > de * T) ? pulso(m, ACCION) : 0;
};
/** La primera agarra el casco, rompe el techo de más allá y suben todos; vuelven por arriba hasta atrás de la caja y la empujan. */
const rompeElTecho: Tramo = (m, j, yo, bots) => {
  const b = m.bloques[0], rota = !m.grietas.some((q) => q.x >= 22 * T), alto = (q: Jugador) => q.y + q.h / 2 < 6 * T, x = 23 * T - 6, gira = pulso(m, ACCION);
  if (b.y > 6 * T) return j.s < 0 ? gira : alto(j) ? hacia(j, x) : null;
  if (alto(j)) {
    enObra.set(j, m.tick);
    if (j.s < 0) return Math.abs(j.x - 7 * T - 2 + yo * 26) > 2 ? colgado(m, j, 7 * T + 2 - yo * 26, 2) : j.piso ? gira : 0;
    return j.x > b.x ? gira : vivos(m).every((q) => alto(q) && q.s > 0 && q.x < b.x) ? DER : 0;
  }
  if (j.s < 0) return rota ? hacia(j, x) : j.x < 15 * T ? DER : j.piso ? gira : 0;
  const suyo = vivos(m).find((q) => m.poder(q) && !bots.has(q.id)), lleva = suyo ?? vivos(m).find((q) => !bots.has(q.id));
  if (!suyo) return j === lleva ? pasar(m, j, m.poderes[0].x) : pasar(m, j, 4 * T - yo * 16);
  yo = j === suyo ? 0 : yo || 1;
  if (j.y + j.h > 11 * T + 2) return gira;
  if (j.x > 12 * T && j.x < 15 * T && (!yo || rota)) return DER | (!j.piso ? SALTAR : j.x + j.w > 13 * T - 9 ? pulso(m, SALTAR) : 0);
  if (yo && (!rota || vivos(m).some((q) => q !== j && q.id < j.id && !alto(q)))) return pasar(m, j, rota ? 20 * T - yo * 16 : 10 * T - yo * 20);
  return Math.abs(j.x - x) > 1 || !j.piso ? pasar(m, j, x) : gira;
};
/** Como `empuja`, sin aflojar aunque adelante haya un pozo para la caja. */
const lleva = (listo: (m: Mundo) => boolean, k = 0): Tramo => (m, j, yo, b) => { const pide = empuja(() => k, 99 * T, listo)(m, j, yo, b); if (pide === DER) enObra.set(j, m.tick); return pide; };
/** Una caja que sube por una rampa de hielo. Si quedó alguien abajo, aflojan todos para que baje y empezar de nuevo. */
const quietas = new WeakMap<object, { x: number; desde: number }>();
const porLaRampa = (k: number, listo: (m: Mundo) => boolean): Tramo => (m, j, yo, b) => {
  const c = m.bloques[k], hielo = m.rampas.find((r) => r.resbala)!, v = quietas.get(c) ?? { x: c.x, desde: m.tick }, adentro = c.x + c.w > hielo.x && c.x < hielo.x + hielo.w;
  quietas.set(c, v);
  if (v.x !== c.x) { v.x = c.x; v.desde = m.tick; }
  if (c.x + c.w > hielo.x) sinPausa.set(j, m.tick);
  return listo(m) ? null : adentro && (m.tick - v.desde) % 500 > 260 ? 0 : lleva(listo, k)(m, j, yo, b);
};
/** Una rampa de hielo: `primera` salta contra ella hasta que alguien le hace pie, o se planta ella y sube última, con el imán. */
const porElHielo = (primera: boolean): Tramo => (m, j, yo, bots) => {
  const alto = (q: Jugador) => q.s > 0 && q.y + q.h <= 10 * T + 2 && q.x > 16 * T - 8, pie = 14 * T - 12, abajo = vivos(m).filter((q) => !alto(q));
  if (!abajo.length) return null;
  if (m.poder(j)) return j.x > 18 * T ? pulso(m, BAJAR) : colgado(m, j, 18 * T + 4);
  if (alto(j)) return pasar(m, j, 22 * T + yo * 16);
  const ocupado = vivos(m).some((q) => bots.has(q.id) && !alto(q) && Math.abs(q.x - pie) < 7);
  if (!primera && !yo && !ocupado) return abajo.length === 1 && j.piso ? pasar(m, j, m.poderes[0].x) : pasar(m, j, pie);
  if (abajo.length === 1) return pasar(m, j, m.poderes[0].x);
  const base = vivos(m).find((q) => q !== j && !alto(q) && q.piso && Math.abs(q.x - pie) < 7), antes = vivos(m).some((q) => !bots.has(q.id) && q.id < j.id && !alto(q) && (primera || ocupado || q.id > 1));
  if (antes) return pasar(m, j, 10 * T - yo * 20);
  enObra.set(j, m.tick);
  if (base) return trepaPie(m, j, base);
  return Math.abs(j.x - pie + 16) > 4 ? pasar(m, j, pie - 16) : m.tick % 40 < 12 ? pulso(m, SALTAR) : 0;
};

/** Un botón del otro lado del pozo sostiene el puente para la caja: `salta` y lo aprieta, o la empuja ella. */
const porElPuente = (salta: boolean): Tramo => (m, j, yo, bots) => {
  const c = m.bloques[0], paso = (q: Jugador) => q.x > 24 * T || (q.y + q.h <= 8 * T && q.x > 21.5 * T);
  if (paso(j)) return j.x < 24 * T ? DER : null;
  if (!yo || c.x > 16 * T) enObra.set(j, m.tick);
  if (c.x >= 21 * T) return porLaCaja(m, j, 22, 13, 15, (q) => paso(q) || bots.has(q.id));
  if (yo) return c.x > 16 * T ? porElPozo(m, j, c.x - 42 - yo * 13, 13, 15) : pasar(m, j, Math.max(m.camara() + 20, c.x - 40 - yo * 14));
  if (salta) return c.x < 262 ? porElPozo(m, j, 282, 13, 15) : viaja(m, j);
  if (j.x + j.w > c.x) return j.piso && j.y + j.h === c.y ? IZQ : pasar(m, j, c.x - 34);
  return c.x + c.w > 13 * T - 3 && c.x < 14 * T && !m.puentes[0].firme ? 0 : c.x - j.x > 60 ? pasar(m, j, c.x - 20) : DER;
};

/** El reloj: hace pie o salta debajo hasta que alguien le ponga la cabeza. Después, una semilla: por arriba o por el túnel. */
const relojYSemillas = (pie: boolean, sube: boolean): Tramo => (m, j, yo) => {
  const [r] = m.relojes, base = r && vivos(m).find((q) => q !== j && q.piso && Math.abs(q.x - r.x + 1) < 5 && q.y + q.h > 8 * T);
  if (yo) return r || m.semillas.length ? pasar(m, j, 19 * T + yo * 14) : null;
  if (r) { if (!pie && base) { enObra.set(j, m.tick); return desdeArriba(m, j, base, r.x - 1); } return pasar(m, j, r.x - 1) | (pie && !encima(m, j) || Math.abs(j.x - r.x) > 8 || m.tick % 50 > 12 ? 0 : pulso(m, SALTAR)); }
  if (sube) return m.semillas.some((s) => s.x < 20 * T) || j.y + j.h < 9 * T && j.x < 13 * T ? porArriba(m, j) : m.semillas.length ? pasar(m, j, 18 * T) : null;
  return m.semillas.some((s) => s.x > 20 * T) || j.y + j.h > 9 * T || j.x > 28 * T ? porAbajo(m, j) : m.semillas.length ? pasar(m, j, 24 * T) : null;
};

/** Se planta donde hay que armar la escalera, o salta ahí hasta que le pongan la cabeza. */
const liviana = (pie: boolean): Tramo => (m, j, yo) => {
  const arriba = (q: Jugador) => arribaDe(q, 6), b = m.botones[0], x = 13 * T, vivas = vivos(m), base = vivas.find((q) => q !== j && q.piso && !arriba(q) && Math.abs(q.x - x) < 4 && q.y + q.h > 9 * T);
  if (vivas.every((q) => arriba(q) && q.piso)) return null;
  if (arriba(j)) return !j.piso ? DER : vivas.some((q) => q !== j && arriba(q) && Math.abs(q.x - b.x - 8) < 12) ? pasar(m, j, 25 * T + yo * 14) : hacia(j, b.x + 8, 3);
  if (b.activo) { enObra.set(j, m.tick); return subeLiviano(m, j, 13, 18); }
  if (yo || vivas.some(arriba)) return j.x > 11 * T && !yo ? 0 : pasar(m, j, 6 * T - yo * 14);
  if (pie) return pasar(m, j, x);
  enObra.set(j, m.tick);
  return base || !j.piso && arribaDe(j, 8) ? trepaLiviano(m, j, base ?? j, 6, 13) : pasar(m, j, x) | (Math.abs(j.x - x) < 3 && m.tick % 36 < 12 ? pulso(m, SALTAR) : 0);
};

/** Hace pie para todos y cruza última, o sube y se para en el poste. */
const alPoste = (deBase: boolean): Tramo => (m, j, yo, bots) => {
  const abajo = (q: Jugador) => q.y > 11 * T && q.x < 16 * T, arriba = (q: Jugador) => arribaDe(q, 8) || q.x > 14 * T, x = 7 * T, vivas = vivos(m), suelo = vivas.filter((q) => !abajo(q) && !arriba(q)), enPoste = vivas.find((q) => q.piso && Math.abs(q.x - 16 * T) < 8 && arribaDe(q, 7));
  // Si ya hay un bot en su lugar, usa su cabeza.
  const pie = deBase && !suelo.some((q) => bots.has(q.id) && q.piso && Math.abs(q.x - x) < 12 && q.y + q.h > 9 * T && Math.abs(j.x - x) > 3);
  if (j.envion) return 0;
  if (abajo(j)) return m.jugadores.every((q) => q.dentro || q.y > 11 * T) ? null : IZQ;
  if (enPoste && enPoste !== j && j.x > 14.5 * T) return hacia(j, 15 * T + 2, 0);
  if (arriba(j)) {
    if (!yo && (!deBase || !enPoste && !suelo.length)) return vivas.every((q) => q === j || abajo(q)) && !m.jugadores.some((q) => q.muerto) ? hacia(j, 15 * T + 2, 0) : j.piso || j.x < 13 * T ? sinBajar(m, j, 16 * T) : hacia(j, 16 * T);
    // Si subió de casualidad, vuelve a hacer pie.
    if (pie && !yo && suelo.length > 1 && j.x < 11 * T) return hacia(j, 4 * T);
    return j.x < 13 * T ? sinBajar(m, j, 14 * T) : DER;
  }
  if (j.x > 12 * T) return enPoste ? IZQ : 0;
  if (suelo.length === 1) return enPoste ? pasar(m, j, 16 * T) : pasar(m, j, x);
  if (pie && !yo) return pasar(m, j, x);
  const base = suelo.find((q) => q !== j && q.piso && Math.abs(q.x - x) < 12), espera = suelo.some((q) => !bots.has(q.id) && q.id < j.id && q !== base);
  if (espera) return pasar(m, j, 4 * T - yo * 14);
  enObra.set(j, m.tick);
  return base ? porCabeza(m, j, base, 8) : pasar(m, j, x) | (Math.abs(j.x - x) < 3 && m.tick % 36 < 12 ? pulso(m, SALTAR) : 0);
};

/** Sostiene el puente y junta los relojes, o cruza saltándolos y aprieta el botón de arriba. */
const conRelojes = (sostiene: boolean): Tramo => (m, j, yo) => {
  const a = m.botones.find((q) => !q.fijo)!, b = m.botones.find((q) => q.fijo)!, arriba = arribaDe(j, 8), queda = sostiene && !yo;
  if (b.activo && arriba && j.x < 9 * T) return null;
  if (queda && !arriba && j.x < 17 * T && !b.activo) return pasar(m, j, a.x + 8);
  if (!arriba && j.x < 17 * T && !a.activo && !b.activo) return pasar(m, j, (yo < 2 ? 12.4 : 9) * T - yo * 14);
  // Un reloj se salta de una vez.
  if (!queda && m.relojes.some((r) => Math.abs(r.x - j.x) < 40)) sinPausa.set(j, m.tick);
  return idaYVuelta(m, j, 36, 8, b.activo ? 4 : 7, !queda);
};

/** Cada una por la semilla de su color: el lugar lo da el nivel, no se elige. */
const porLaSuya: Tramo = (m, j) => (m.semillas.length ? porSuSemilla(m, j, { x: 5, fila: 8, muro: 14, alta: 21 }, true) : null);

/** Se queda arriba con la pelota, o baja y rompe los ladrillos. Las demás bajan y dejan lugar. */
const conLaPelota = (arriba: boolean): Tramo => (m, j, yo) => {
  if (m.dianas[0].activo) return null;
  const abajo = j.y + j.h > 11 * T, hace = yo === (arriba && abajo ? 1 : 0);
  if (hace && arriba && !abajo) return !vivos(m).some((q) => q.y > 11 * T) && m.pelotas[0]?.x > 14 * T && m.pelotas[0].y < 10 * T ? 0 : deArriba(m, j, 10, 18);
  return !abajo ? pasar(m, j, 18.6 * T) : hace ? deAbajo(m, j, 10, 18) : m.pelotas[0]?.y > 11 * T && m.pelotas[0].x > 20 * T && m.pelotas[0].x < j.x && yo === (arriba ? 2 : 1) ? conducir(m, j, m.pelotas[0], -1) : pasar(m, j, 27 * T + 2 - (yo - 1) * 14);
};

/** Con el tragón atrás nadie se distrae. */
const apurada = (p: Persona): Persona => (m, j, yo, b) => { sinPausa.set(j, m.tick); return p(m, j, yo, b); };

Object.assign(PERSONAS, {
  '168-la-pelota-vuelve': { 'se queda arriba': camino(conLaPelota(true)), 'rompe los ladrillos': camino(conLaPelota(false)) },
  '43-semillas-en-el-aire': { 'busca las de su color': camino(porLaSuya) },
  '172-dos-relojes-en-el-camino': { 'sostiene el puente': camino(conRelojes(true)), 'cruza primero': camino(conRelojes(false)) },
  '171-se-pasa-de-largo': { 'hace pie': camino(alPoste(true)), 'se para en el poste': camino(alPoste(false)) },
  '170-liviano-arriba': { 'hace pie': camino(liviana(true)), 'sube y prende': camino(liviana(false)) },
  '31-contra-reloj': { 'hace pie y va por arriba': camino(relojYSemillas(true, true)), 'salta y va por abajo': camino(relojYSemillas(false, false)) },
  '19-camara-en-movimiento': { 'salta y sostiene el puente': camino(porElPuente(true)), 'empuja la caja': camino(porElPuente(false)) },
  '124-con-la-caja-a-cuestas': { 'empuja las dos': apurada(camino(lleva((m) => m.bloques[0].x + m.bloques[0].w >= 26 * T), lleva((m) => m.bloques[1].x + m.bloques[1].w >= 58 * T, 1))) },
  '50-cuesta-arriba': { 'empuja las dos': camino(lleva((m) => m.botones[0].activo), porLaRampa(1, (m) => m.botones[1].activo)) },
  '51-hagan-pie': { 'salta la rampa': camino(porElHielo(true), lleva((m) => m.bloques[0].y > 9 * T)), 'hace pie': camino(porElHielo(false), lleva((m) => m.bloques[0].y > 9 * T)) },
  '92-romper-el-techo': { 'rompe el techo y empuja': camino(rompeElTecho) },
  '132-espinas-de-los-dos-lados': { 'gira cuando están todos': camino(giraTodos([[1, 4, 11], [-1, 13, 20], [1, 23, 30], [-1, 32, 39]])) },
  '55-todos-de-cabeza': { 'sostiene el botón': camino(deCabeza(true)), 'pasa primero': camino(deCabeza(false)) },
  '53-unos-arriba-otros-abajo': { 'lleva la caja por el techo': conCaja(true), 'se queda en el botón': conCaja(false) },
});
