// Planes de bots del mundo "A saltos".
import { encima, montar } from '../../game/src/bots/andar';
import { ACCION, BAJAR, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { acompanan, alPortal, avanzar, bajarse, Bot, Etapa, fin, vidrioAlFinal, llevarla, hacia, ir, lleva, lugar, pasar, Planes, pulso } from '../bots';
import { porSuSemilla } from '../../game/src/bots/lejos';

/** Por la izquierda de cada semilla propia: el dueño salta debajo y, si está alta, otro le hace de escalón. */
const propias = (alta: (y: number) => boolean, hasta: number): Etapa => ({
  bot: (m, j) => {
    const s = [...m.semillas].sort((a, b) => a.x - b.x)[0], dueno = m.jugadores.find((q) => q.id === s.de)!;
    if (j.muerto || dueno.muerto) return 0;
    const x = s.x - 2, sube = alta(s.y) ? m.jugadores.filter((q) => q !== dueno).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] : undefined;
    // Los demás hacen lugar atrás.
    if (j !== dueno && j !== sube) return j.x > x - 40 && j.x < x + 40 && j.piso ? pasar(m, j, x - 60) : bajarse(m, j);
    if (j === sube) return pasar(m, j, x);
    if (sube && !(sube.piso && Math.abs(sube.x - x) < 3)) return Math.abs(j.x - x) < 24 ? hacia(j, j.x < x ? x - 40 : x + 40) : 0;
    const d = x - j.x;
    return Math.abs(d) > 26 ? pasar(m, j, x) : hacia(j, x) | pulso(m, SALTAR);
  }, hasta: (m) => !m.semillas.some((s) => s.x < hasta * T) });

/** El de más adelante guarda al que lo sigue, toma el impulsor de la columna `c` y lo lanza cuando ya baja, entre las alturas `alto` y `bajo`. */
const lanzarEnVuelo = (c: number, alto: number, bajo: number, hasta: Etapa['hasta']): Etapa => ({
  bot: (m, j) => {
    const fila = m.jugadores.filter((q) => !q.muerto && !q.en && q.x < (c + 1) * T).sort((a, b) => b.x - a.x || a.id - b.id);
    const lleva = m.jugadores.find((q) => q.en), primero = lleva ? m.jugadores.find((q) => q.id === lleva.en)! : fila[0];
    if (j.muerto || j.en || (j !== primero && !j.piso)) return 0;
    if (j !== primero) return j.x > (c + 1) * T ? DER : pasar(m, j, (c - 2) * T - 4 - fila.indexOf(j) * 13);
    if (!j.piso) return lleva && j.envion && j.vy > 0 && j.y + j.h > alto && j.y + j.h < bajo ? pulso(m, ACCION) : 0;
    if (lleva) return DER;
    // Espera en su lugar, mirando para atrás.
    const d = (c - 2) * T - j.x;
    return Math.abs(d) > 6 ? pasar(m, j, (c - 2) * T) : j.dir > 0 ? IZQ : fila[1]?.piso ? pulso(m, ACCION) : 0;
  }, hasta });
/** Ya sumó al menos un reloj. */
const conReloj = (m: Mundo, j: Jugador) => j.queda + m.tick > m.reglas.relojes! * 60 + 60;
/** Nivel 84: quien cayó al pozo vuelve por la escalera, y para los demás todavía no está. */
const cayo = new WeakSet<Jugador>();
const subeDelPozo = (plan: Etapa[]): Etapa[] => plan.map((e) => ({ ...e, bot: (m, j, i) => {
  if (!j.en && j.y + j.h > 10 * T) cayo.add(j); else if (j.en || j.muerto || j.x < 11 * T - j.w) cayo.delete(j);
  // Arriba, salta el impulsor para no volver a volar.
  return cayo.has(j) ? (!j.piso ? (j.y + j.h <= 10 * T && j.x > 12 * T + 4 && j.x < 13 * T - 4 ? 0 : IZQ | SALTAR) : IZQ | (j.y + j.h > 10 * T || j.x < 12 * T + 3 ? pulso(m, SALTAR) : 0)) : e.bot(m, j, i);
} }));
/** En la torre: sube por el tronco hasta el piso `f` y de ahí va hasta `x` saltando el hueco entre el tronco y la rama. */
/** En "40", el de adelante hace de escalón contra la pared, el segundo sube y los demás sostienen el vidrio. */
const puestos = new WeakMap<Mundo, number[]>();
const vidrioYPared: Etapa = { bot: (m, j) => {
  if (!puestos.has(m)) puestos.set(m, [...m.jugadores].sort((p, q) => q.x - p.x || p.id - q.id).map((q) => q.id));
  const orden = puestos.get(m)!, k = orden.indexOf(j.id), x = 70 * T - 12, base = m.jugadores.find((q) => q.id === orden[0])!, b = m.botones.find((q) => q.canal === 'vidrio');
  if (k > 1) return pasar(m, j, b!.x + b!.w - 12 - (k - 2) * 14);
  if (!k) return pasar(m, j, x);
  if (b && !b.activo || Math.abs(base.x - x) > 3 || !base.piso) return pasar(m, j, x - 28);
  return j.y + j.h > base.y && j.piso && j.x < x - 16 ? DER : DER | (j.piso ? pulso(m, SALTAR) : 0);
}, hasta: (m) => m.farol.de >= 0 };

const trepar = (m: Mundo, j: Jugador, x: number, f: number): number => {
  // Cada uno por su carril, para no taparse.
  const carril = (14.8 + (j.id - 1) * 0.8) * T, pies = j.y + j.h, en = pies <= f * T, dentro = j.x > 14 * T - 6 && j.x < 22 * T - 6, d = hacia(j, x, 2);
  // Recién llegado al piso, primero apoya.
  if (en && !j.piso && j.x > 230 && j.x < 334) return hacia(j, carril, 2);
  if (en || (pies > 27 * T && f > 27)) {
    // Con el piso cortado adelante, salta.
    const c = m.nivel.mapa[Math.floor((pies + 2) / T)]?.[Math.floor((d & DER ? j.x + j.w + 3 : j.x - 4) / T)];
    return d | (d && j.piso && c === '.' ? pulso(m, SALTAR) : 0);
  }
  if (!dentro) { const v = hacia(j, carril), c = m.nivel.mapa[Math.floor((pies + 2) / T)]?.[Math.floor((v & DER ? j.x + j.w + 3 : j.x - 4) / T)]; return v | (j.piso && c === '.' ? pulso(m, SALTAR) : 0); }
  // Por la abertura del medio, y de ahí a un costado.
  const medio = f < 19 && pies < 21 * T && (pies > 18 * T || (pies > 16 * T && !j.piso && j.x > 15 * T && j.x < 20 * T));
  return hacia(j, !medio ? carril : pies > 19 * T + 1 ? Math.min(19 * T, Math.max(16.2 * T, carril)) : (j.id % 2 ? 14.8 : 20.4) * T, 2) | (j.piso ? pulso(m, SALTAR) : 0);
};
/** El último sostiene el botón de abajo hasta que el primero aprieta el de arriba; cada uno junta lo suyo de abajo para arriba. */
const torre = (m: Mundo, j: Jugador, i: number): number => {
  const abierto = m.botones[0].activo, [s] = m.semillas.filter((q) => q.de === j.id).sort((a, b) => b.y - a.y), baja = s && s.y > 18 * T;
  if (baja) return trepar(m, j, s.x - 2, Math.ceil(s.y / T));
  if (!abierto && i === m.jugadores.length - 1) return j.y + j.h > 25 * T ? pasar(m, j, 28.5 * T) : hacia(j, 22.6 * T, 2);
  if (!m.compuertas[0].abierta && j.y > 18 * T) return j.y + j.h > 25 * T ? hacia(j, (12 - i * 0.8) * T) : hacia(j, 12.6 * T, 2);
  if (!abierto && !i) return j.y + j.h > 18 * T ? trepar(m, j, 16 * T, 18) : hacia(j, 5.5 * T);
  if (s) return trepar(m, j, s.x - 2, Math.ceil(s.y / T));
  return j.y + j.h <= 6 * T ? avanzar(m, j, i) : trepar(m, j, 18 * T, 6);
};
/** Vuelan de a uno desde el impulsor de la columna `c`; el último prende la zona parado en el botón de la repisa `b` y la suelta cuando el que vuela pasa la columna `corte`. */
const volarCon = (c: number, b: number, corte: (m: Mundo) => number, hasta: Etapa['hasta']): Etapa => ({
  bot: (m, j) => {
    const prende = m.jugadores[m.jugadores.length - 1], arriba = prende.y + prende.h <= 11 * T, borde = (b + 2) * T - 5;
    const vuela = m.jugadores.find((q) => q !== prende && !q.muerto && q.x > (b + 4) * T && q.x < (c + 17) * T);
    if (j.muerto) return 0;
    if (j === prende && j.x < (c + 1) * T) {
      if (!arriba) return pasar(m, j, borde) | (Math.abs(j.x - borde) < 14 && j.piso ? pulso(m, SALTAR) : 0);
      return hacia(j, vuela?.envion && vuela.x > corte(m) * T ? (b + 3) * T : borde);
    }
    if (!j.piso || j.x > (c + 1) * T) return 0;
    if (bajarse(m, j)) return bajarse(m, j);
    const fila = m.jugadores.filter((q) => q !== prende && !q.muerto && q.piso && q.x < (c + 1) * T).sort((x, y) => y.x - x.x || x.id - y.id);
    if (j === vuela || (j === fila[0] && !vuela && arriba && Math.abs(prende.x - borde) < 3)) return ir(m, j, 1);
    // Quien subió sin querer a la repisa se baja.
    return pasar(m, j, j.y + j.h <= 11 * T ? (b - 2) * T : (b - 0.8) * T - fila.indexOf(j) * 13);
  }, hasta });
const ultimo = (m: Mundo) => m.jugadores[m.jugadores.length - 1];
/** ¿Tiene los pies en la fila `f` o más arriba? */
const arribaDe = (j: Jugador, f: number) => j.y + j.h <= f * T;
/** Ya cayó a la cueva. */
const abajo = (j: Jugador) => !j.muerto && j.y > 11 * T;
/** De los que cumplen, le toca al que está más cerca de `x`: van de a uno. */
const leToca = (m: Mundo, x: number, falta: (q: Jugador) => boolean) =>
  m.jugadores.filter(falta).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x) || a.id - b.id)[0];
/** Va hasta `x` sin bajarse del piso donde está: salta si adelante se corta o hay un escalón. */
const porArriba = (m: Mundo, j: Jugador, x: number): number => {
  const d = hacia(j, x), en = (y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor((d & DER ? j.x + j.w + 2 : j.x - 3) / T)] ?? '.';
  return d | (d && j.piso && (!'#-'.includes(en(j.y + j.h + 2)) || en(j.y + j.h - 2) === '#') ? pulso(m, SALTAR) : 0);
};
/** Se sube a la cabeza de `pie`, que está quieto, y de ahí salta derecho hasta la fila `f`. */
const porCabeza = (m: Mundo, j: Jugador, pie: Jugador, f: number): number => {
  if (arribaDe(j, f)) return 0;
  if (j.y + j.h <= pie.y && Math.abs(j.x - pie.x) < 14) return hacia(j, pie.x) | (j.piso ? pulso(m, SALTAR) : 0);
  if (!pie.piso) return 0;
  return Math.abs(pie.x - j.x) > 26 ? pasar(m, j, pie.x) : hacia(j, pie.x) | pulso(m, SALTAR);
};
const planes: Planes = {
  '39-cada-uno-la-suya': acompanan([propias((y) => y < 7 * T, 99), fin]),
  // La escalera va debajo de lo liviano, lejos de la pared; el que llega prende lo de abajo para el resto.
  '170-liviano-arriba': [
    { bot: (m, j, i) => {
      const pie = ultimo(m), x = 13 * T;
      if (j === pie) return pasar(m, j, x);
      if (i) return j.x > 8 * T ? pasar(m, j, 7 * T) : 0;
      if (arribaDe(j, 6)) return hacia(j, 20 * T + 8);
      return !j.piso && arribaDe(j, 8) ? DER | SALTAR : j.x > 14 * T ? DER : porCabeza(m, j, pie, 5);
    }, hasta: (m) => m.botones[0].activo && m.jugadores[0].piso },
    { bot: (m, j, i) => (!i ? hacia(j, 20 * T + 8) : arribaDe(j, 6) ? pasar(m, j, (22 + i * 0.8) * T) : !j.piso ? (arribaDe(j, 7) ? DER : 0) | SALTAR
      : j.x > 14 * T - 12 ? IZQ : j.x < 13 * T - 2 ? pasar(m, j, 13 * T) : pulso(m, SALTAR)), hasta: (m) => m.jugadores.every((j) => j.piso && arribaDe(j, 6)) }, vidrioAlFinal, fin],
  '40-un-reloj-cada-uno': [
    { bot: (m, j, i) => { // cada uno el suyo, el de adelante el más lejano
      const n = m.jugadores.length;
      if (j.queda > 15 * 60 && conReloj(m, j)) return j.x < 38 * T - (n - i) * 13 ? DER : 0;
      const x = (20 + 2 * i) * T;
      return Math.abs(j.x - x) < 24 && j.x > 18 * T ? hacia(j, x) | pulso(m, SALTAR) : ir(m, j, 1);
    }, hasta: (m) => m.jugadores.every((j) => conReloj(m, j)) },
    // La mitad de atrás sostiene la pared; la de adelante pasa y la sostiene del otro lado.
    { bot: (m, j, i) => { const n = m.jugadores.length, a = Math.ceil(n / 2); return i < a ? hacia(j, lugar(40, i)) : m.compuertas[0].abierta
      || j.x < 44 * T ? hacia(j, lugar(52, i - a)) : 0; },
      hasta: (m) => m.botones[1].activo },
    { bot: (m, j, i) => { const a = Math.ceil(m.jugadores.length / 2); return i < a ? DER : hacia(j, lugar(52, i - a)); },
      hasta: (m) => m.jugadores.every((j) => j.x > 48 * T) },
    // Otro reloj cada uno: con el primero solo no llegan.
    { bot: (m, j, i) => { const x = (52 + 2 * i) * T, esta = m.relojes.some((r) => Math.abs(r.x - x) < T); return !esta ? pasar(m, j, 68 * T - i * 13) : Math.abs(j.x - x) < 20 ? hacia(j, x) | pulso(m, SALTAR) : pasar(m, j, x); },
      hasta: (m) => m.relojes.filter((r) => r.x > 50 * T && r.x < 70 * T).length <= 8 - m.jugadores.length }, vidrioYPared, fin],
  // Suben por la cabeza del último; el primero espera en el poste y lo ataja.
  '171-se-pasa-de-largo': [
    { bot: (m, j, i) => {
      const n = m.jugadores.length;
      if (i === n - 1) return pasar(m, j, 7 * T);
      if (abajo(j)) return j.x > 6 * T + 2 + 13 * m.jugadores.filter((q) => abajo(q) && q.x < j.x).length ? IZQ : 0;
      if (j.x < 11 * T && !arribaDe(j, 8)) return j === leToca(m, 7 * T, (q) => q !== ultimo(m) && q.x < 11 * T && !abajo(q) && !arribaDe(q, 8)) ? porCabeza(m, j, ultimo(m), 8) : j.x > 5 * T ? pasar(m, j, 4 * T) : 0;
      if (i) return j.x < 13 * T ? porArriba(m, j, 14 * T) : DER;
      return j.x < 13 * T || j.piso ? porArriba(m, j, 16 * T) : hacia(j, 16 * T);
    }, hasta: (m) => Math.abs(m.jugadores[0].x - 16 * T) < 2 && m.jugadores[0].piso && m.jugadores.slice(1, -1).every((j) => j.y > 11 * T) },
    { bot: (m, j, i) => (abajo(j) ? (j.x > 6 * T + 2 + 13 * m.jugadores.filter((q) => abajo(q) && q.x < j.x).length ? IZQ : 0) : i ? DER : abajo(ultimo(m)) ? hacia(j, 15 * T + 2, 0) : 0), hasta: (m) => m.jugadores.every((j) => j.piso && abajo(j)) }, vidrioAlFinal, llevarla, fin],
  // Los impares cruzan alto, por la cabeza del 2; los pares, por abajo. Del otro lado cada par sube por la de su impar.
  '43-semillas-en-el-aire': [{ bot: (m, j) => porSuSemilla(m, j, { x: 7, fila: 8, muro: 16, espera: 33 }, true) ?? 0, hasta: (m) => !m.semillas.length }, fin],
  // Uno lanza en vuelo al que tiene detrás; ese, ya arriba, pesca en el aire a todos los demás.
  '84-lanzar-en-pleno-vuelo': subeDelPozo([
    lanzarEnVuelo(11, 0, 7 * T, (m) => m.jugadores.some((j) => !j.en && j.piso && j.x > 20 * T - 12)),
    { bot: (m, j, i) => {
      const sube = m.jugadores.filter((q) => !q.en && !q.muerto && q.x > 20 * T - 12).sort((a, b) => a.x - b.x || a.id - b.id), pesca = sube[0], trae = m.jugadores.find((q) => q.en);
      // Al que ya habían guardado abajo lo sueltan: ahora se cruza de a uno.
      if (j.en) return (j.x > 20 * T - 12 || j.x < 11 * T) && !m.brotes.length ? pulso(m, BAJAR) : 0;
      if (j.x > 20 * T - 12) {
        if (j !== pesca || trae) return j.piso && j !== pesca ? DER : 0;
        const vuela = m.jugadores.find((q) => q.envion && q.vy > -1 && Math.abs(q.y - j.y) < 10 && q.x < 19 * T);
        return j.x > 20 * T + 2 ? IZQ : j.dir > 0 ? IZQ : vuela ? pulso(m, ACCION) : 0;
      }
      // Van de a uno, con el que pesca listo.
      const abajo = m.jugadores.filter((q) => !q.en && !q.muerto && q.x < 12 * T).sort((a, b) => b.x - a.x || a.id - b.id);
      return !j.piso || j.muerto ? 0 : j === abajo[0] && pesca?.piso && pesca.x < 20 * T + 3 && !trae && !m.jugadores.some((q) => q.envion) ? DER : j.x < 9 * T - abajo.indexOf(j) * 13 ? DER : 0;
    }, hasta: (m) => m.jugadores.every((j) => !j.en && !j.muerto && j.piso && j.x > 20 * T - 12) }, vidrioAlFinal, fin]),
  // Primero dos relojes de abajo: uno hace de escalón y el otro los agarra desde su cabeza.
  '85-quien-agarra-el-reloj': [{ bot: (m, j, i) => {
    const pie = m.jugadores[0], r = m.relojes.filter((q) => q.x < 6 * T && q.y > 18 * T).sort((a, b) => b.x - a.x)[0], x = r ? r.x - 1 : 0;
    if (i > 1) return pasar(m, j, (21 + i * 0.85) * T);
    if (j.y + j.h > 24 * T || j.x > 11 * T) return trepar(m, j, 7 * T, 24);
    if (!i) return j.piso ? hacia(j, x, 1) : 0;
    return encima(j, pie) ? (Math.abs(pie.x - x) < 3 ? pulso(m, SALTAR) : 0) : montar(m, j, pie);
  }, hasta: (m) => m.relojes.filter((q) => q.x < 6 * T && q.y > 18 * T).length === 0 }, { bot: (m, j, i) => {
    // Si se cruza de frente con otro, el de número más bajo lo salta.
    const t = torre(m, j, i), d = t & DER ? 1 : t & IZQ ? -1 : 0, frente = d && m.jugadores.some((q) => q.id > j.id && Math.abs(q.y - j.y) < 4 && (q.x - j.x) * d > 0 && Math.abs(q.x - j.x) < 14);
    return t | (frente && j.piso ? pulso(m, SALTAR) : 0);
  }, hasta: fin.hasta }],
  // Al primero le cortan el aire para que caiga en la isla de la lámpara; los demás cruzan enteros. El último necesita que le aprieten el de allá.
  '86-largo-o-corto': (() => {
    const cruce = volarCon(15, 8, (m) => (m.farol.de > 0 ? 38 : 21.7), (m) => m.farol.de > 0 && m.jugadores.every((j) => !j.muerto && j.piso && j.x > 32 * T));
    return [{ bot: (m, j, i) => {
      if (j.x > 25 * T && j.x < 30 * T) return m.farol.de > 0 ? DER : j.piso ? hacia(j, 26.6 * T, 2) | pulso(m, SALTAR) : 0;
      // El que va más adelante prende del otro lado; los demás hacen fila detrás.
      if (j.x > 32 * T) {
        const vuela = m.jugadores.some((q) => q.envion && q.x > 21.7 * T && q.x < 32 * T);
        const k = m.jugadores.filter((q) => q.x > j.x || (q.x === j.x && q.id > j.id)).length;
        return j.piso ? bajarse(m, j) || hacia(j, k ? 40.6 * T - k * 13 : (m.farol.de < 1 && vuela ? 41.2 : 40.6) * T) : 0;
      }
      const ultimo = m.jugadores.length - 1;
      return i === ultimo && m.jugadores.every((q) => q === j || q.x > 32 * T) && m.botones.some((q) => q.x > 34 * T && q.activo) ? ir(m, j, 1) : cruce.bot(m, j, i);
    }, hasta: cruce.hasta }, fin];
  })(),
  // El último abre y espera; los demás saltan los relojes, que son para él.
  '172-dos-relojes-en-el-camino': [{ bot: (m, j, i) => {
    const queda = j === ultimo(m), arriba = arribaDe(j, 8), b = m.botones.find((q) => q.fijo)!, falta = m.jugadores.some((q) => q !== ultimo(m) && q.x < 21 * T && !arribaDe(q, 8));
    if (!arriba && queda && j.x < 17 * T && (falta || !b.activo)) return falta ? pasar(m, j, 9 * T + 8) : hacia(j, 15 * T);
    if (!arriba) {
      const r = m.relojes.find((q) => q.y > 8 * T && q.x > j.x && q.x - j.x < 20);
      if (j.x > 36 * T - 8) return hacia(j, 36 * T + 4) | (j.piso ? pulso(m, SALTAR) : 0);
      return pasar(m, j, 38 * T) | (r && !queda && r.x - j.x < 19 ? pulso(m, SALTAR) : 0);
    }
    const r = m.relojes.find((q) => q.y < 8 * T && q.x < j.x && j.x - q.x < 20);
    // Se acomodan en el orden en que llegan.
    const antes = m.jugadores.filter((q) => q !== j && arribaDe(q, 8) && (q.x < j.x || (q.x === j.x && q.id < j.id))).length;
    return pasar(m, j, b.activo ? 5 * T + antes * 14 : b.x) | (r && !queda ? pulso(m, SALTAR) : 0);
  }, hasta: (m) => m.botones.some((q) => q.fijo && q.activo) && m.jugadores.every((q) => q.piso && arribaDe(q, 8) && q.x < 13 * T) }, vidrioAlFinal,
  { bot: (m, j) => (m.abierto ? (Math.abs(j.x - m.portal.x - 2) < 8 ? alPortal(m, j) : pasar(m, j, m.portal.x + 2)) : m.farol.de === j.id ? pasar(m, j, m.portal.x + 2) : 0), hasta: fin.hasta }],
};
export default planes;
