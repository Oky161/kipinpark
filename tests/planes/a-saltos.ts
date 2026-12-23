// Planes de bots del mundo "A saltos".
import { ACCION, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { acompanan, avanzar, bajarse, Bot, Etapa, fin, hacia, ir, lleva, lugar, pasar, Planes, pulso } from '../bots';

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

/** Hacen fila en el orden en el que llegan, el primero en la columna `c`. */
const enFila = (c: number): Bot => (m, j) => {
  const x = c * T - m.jugadores.filter((q) => q.x > j.x || (q.x === j.x && q.id > j.id)).length * 13;
  return j.muerto || j.x > x - 2 ? 0 : ir(m, j, 1);
};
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
/** En la torre: sube por el tronco hasta el piso `f` y de ahí va hasta `x` saltando el hueco entre el tronco y la rama. */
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
    const vuela = m.jugadores.find((q) => q !== prende && !q.muerto && q.x > (b + 4) * T && q.x < (c + (c > 40 ? 17 : 19)) * T);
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
/** Relojes y turnos: cada uno junta su parte en la cinta y en el corredor, no se larga a un pozo con poco turno, y el primero hace de escalón para el último. */
const dormir = (m: Mundo, j: Jugador, i: number): number => {
  const n = m.jugadores.length, parte = Math.ceil(8 / n), cuota = Math.floor(16 / n), turno = 450 - m.tick % 450, pies = j.y + j.h, c = (j.x + j.w) / T;
  const junto = Math.round((j.queda + m.tick) / 900 - m.reglas.relojes! / 15);
  if (j.muerto) return 0;
  const cerca = (d: number) => m.relojes.some((r) => r.x + r.w > j.x - 2 && r.x < j.x + j.w + d);
  if (c < 30) return pasar(m, j, 110 * T) | (junto >= parte && c > 12 && pies > 8 * T && cerca(16) ? pulso(m, SALTAR) : 0);
  // Los pozos, con turno de sobra: el segundo lleva a la cinta en contra.
  if (j.piso && ((c > 31.4 && c < 33 && turno < 40) || (c > 65.3 && c < 67 && turno < 245))) return 0;
  if (c < 67) {
    // Del corredor no se va sin su parte.
    const [r] = junto < cuota ? m.relojes.filter((q) => q.x > 36 * T && q.x < 64 * T).sort((a, b) => Math.abs(a.x - j.x) - Math.abs(b.x - j.x)) : [];
    return r && Math.abs(r.x - j.x) < 6 ? pulso(m, SALTAR) : pasar(m, j, r ? r.x : 110 * T);
  }
  if (c < 83.5) return pasar(m, j, 110 * T) | pulso(m, SALTAR);
  if (m.farol.de > 0) return avanzar(m, j, i);
  const pie = m.jugadores[0], borde = 94 * T - j.w;
  if (!i) return Math.abs(j.x - borde) < 4 ? hacia(j, borde, 0) : pasar(m, j, borde);
  // Se acomodan en el orden en que llegan, ya a la izquierda del portal: correrse después, dormidos de a ratos, lleva un minuto.
  const orden = 1 + m.jugadores.filter((q, k) => k && k < n - 1 && k !== i && (q.x > j.x || (q.x === j.x && k < i))).length;
  if (i < n - 1) return j.piso ? bajarse(m, j) || pasar(m, j, (88 - orden * 0.8) * T) : 0;
  if (pies <= 7 * T) return DER;
  if (pie.x < borde - 1) return pasar(m, j, 90 * T);
  // Sube al que duerme y de ahí salta.
  return pies <= pie.y ? DER | pulso(m, SALTAR) : j.piso ? (j.x < borde - 34 ? pasar(m, j, borde - 24) : j.x > borde - 20 ? IZQ : DER | pulso(m, SALTAR)) : DER;
};
const planes: Planes = {
  '39-cada-uno-la-suya': acompanan([propias((y) => y < 7 * T, 99), fin]),
  '41-liviano-y-pesado': [
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? pasar(m, j, 10 * T + 4) : m.botones.some((b) => !b.fijo && b.activo) ? pasar(m, j, 29 * T - 6) : 0),
      hasta: (m) => m.botones.some((b) => b.fijo && b.activo) },
    { bot: (m, j) => (j.x < 44 * T - 20 ? ir(m, j, 1) : DER), hasta: (m) => m.bloques[0].x + m.bloques[0].w === 52 * T }, fin],
  '40-un-reloj-cada-uno': [
    { bot: (m, j, i) => { // cada uno el suyo, el de adelante el más lejano
      const n = m.jugadores.length;
      if (j.queda > 45 * 60) return j.x < 38 * T - (n - i) * 13 ? DER : 0;
      const x = (20 + 2 * i) * T;
      return Math.abs(j.x - x) < 24 && j.x > 18 * T ? hacia(j, x) | pulso(m, SALTAR) : ir(m, j, 1);
    }, hasta: (m) => m.jugadores.every((j) => j.queda > 30 * 60 && m.relojes.length <= 8 - m.jugadores.length) },
    // La mitad de atrás sostiene la pared; la de adelante pasa y la sostiene del otro lado.
    { bot: (m, j, i) => { const n = m.jugadores.length, a = Math.ceil(n / 2); return i < a ? hacia(j, lugar(40, i)) : m.compuertas[0].abierta
      || j.x < 44 * T ? hacia(j, lugar(52, i - a)) : 0; },
      hasta: (m) => m.botones[1].activo },
    { bot: (m, j, i) => { const a = Math.ceil(m.jugadores.length / 2); return i < a ? DER : hacia(j, lugar(52, i - a)); },
      hasta: (m) => m.jugadores.every((j) => j.x > 48 * T) }, fin],
  '42-por-el-aire': acompanan([
    { bot: (m, j) => (j.x < 21 * T ? ir(m, j, 1) : 0), hasta: (m) => m.jugadores.every((j) => !j.muerto && j.piso && j.x > 18 * T) },
    { bot: (m, j, i) => { // el último lleva encima al anterior, que salta en lo más alto
      const n = m.jugadores.length, abajo = m.jugadores[n - 1], x = 30 * T;
      if (i === n - 1) return j.muerto || j.x > 33 * T ? 0 : lleva(m, j) ? DER : pasar(m, j, x);
      if (i !== n - 2 || j.muerto) return j.x > 26 * T && !j.muerto ? pasar(m, j, 25 * T) : bajarse(m, j);
      if (j.x > 42 * T) return hacia(j, 44 * T + 4);
      if (j.piso && j.y + j.h === abajo.y && Math.abs(j.x - abajo.x) < 12) return abajo.envion && abajo.vy > -0.67 ? pulso(m, SALTAR) : 0;
      if (!abajo.piso || Math.abs(abajo.x - x) > 2) return 0;
      if (j.vy > 0 && j.y + j.h <= abajo.y) return hacia(j, x);
      return Math.abs(x - j.x) > 26 ? pasar(m, j, x) : hacia(j, x) | pulso(m, SALTAR);
    }, hasta: (m) => m.botones[0].activo }, fin]),
  '43-semillas-en-el-aire': [
    { bot: (m, j, i) => { // uno sostiene el botón mientras el dueño salta
      const s = [...m.semillas].sort((a, b) => a.x - b.x)[0], d = m.jugadores.find((q) => q.id === s.de)!;
      const q = m.jugadores.filter((p) => p !== d).sort((a, b) => Math.abs(a.x - 10.5 * T) - Math.abs(b.x - 10.5 * T))[0];
      if (j === q) return pasar(m, j, 10 * T + 8);
      if (j !== d) return j.x > 9 * T && j.x < 14 * T ? pasar(m, j, 15 * T) : 0;
      if (!m.botones[0].activo) return bajarse(m, j);
      return Math.abs(s.x - 2 - j.x) < 20 ? hacia(j, s.x - 2) | pulso(m, SALTAR) : pasar(m, j, s.x - 2);
    }, hasta: (m) => !m.semillas.some((s) => s.x < 28 * T) },
    { bot: (m, j, i) => { // cada uno su reloj
      const x = (30 + 2 * i) * T;
      if (j.queda > 75 * 60 || !m.relojes.some((r) => Math.abs(r.x - x) < T)) return bajarse(m, j);
      return Math.abs(j.x - x) < 24 ? hacia(j, x) | pulso(m, SALTAR) : pasar(m, j, x);
    }, hasta: (m) => m.relojes.length <= 8 - m.jugadores.length },
    { bot: (m, j, i) => (j.x < 55 * T + i * 13 ? ir(m, j, 1) : 0), hasta: (m) => m.jugadores.every((j) => !j.muerto && j.piso && j.x > 53 * T - 8) },
    propias(() => false, 99),
    { bot: (m, j, i) => pasar(m, j, lugar(66, i)), hasta: (m) => m.compuertas[0].abierta }, fin],
  '84-lanzar-en-pleno-vuelo': acompanan([
    lanzarEnVuelo(13, 0, 6.6 * T, (m) => m.botones[0].activo),
    { bot: enFila(41), hasta: (m) => m.jugadores.every((j) => !j.muerto && j.piso && j.x > 33 * T) },
    lanzarEnVuelo(43, 6 * T, 7 * T, (m) => m.compuertas[0].abierta),
    { bot: enFila(68), hasta: (m) => m.jugadores.every((j) => !j.muerto && j.piso && j.x > 60 * T) },
    lanzarEnVuelo(70, 0, 6.6 * T, (m) => m.farol.de > 0),
    { bot: (m, j) => (m.farol.de === j.id && j.x > 70 * T ? DER : 0), hasta: (m) => m.jugadores.every((j) => !j.muerto && j.x < 71 * T) }, fin]),
  '85-quien-agarra-el-reloj': [{ bot: torre, hasta: fin.hasta }],
  '86-largo-o-corto': (() => {
    // Primero el pozo de más cerca, sin prender; después el del medio, cortando, y el último entero.
    const pozos = volarCon(14, 7, (m) => (!m.compuertas[0].abierta ? 0 : !m.compuertas[1].abierta ? 20.4 : 40), (m) => m.puentes.every((p) => p.firme));
    const cruce = volarCon(47, 40, (m) => (m.farol.de > 0 ? 70 : 53.7), (m) => m.farol.de > 0 && m.jugadores.every((j) => !j.muerto && j.piso && j.x > 64 * T));
    const enPozo = (j: Jugador) => !j.muerto && j.y > 13 * T && j.x < 33 * T;
    return [
      { bot: (m, j, i) => (enPozo(j) ? IZQ : pozos.bot(m, j, i)), hasta: pozos.hasta },
      { bot: (m, j, i) => (j.muerto ? 0 : enPozo(j) ? IZQ : j.x < (39 - i * 0.5) * T ? pasar(m, j, 43 * T) : 0), hasta: (m) => m.jugadores.every((j) => !j.muerto && j.piso && j.x > 33.5 * T) },
      { bot: (m, j, i) => {
        if (j.x > 57 * T && j.x < 62 * T) return m.farol.de > 0 ? DER : j.piso ? hacia(j, 58.6 * T, 2) | pulso(m, SALTAR) : 0;
        // El que va más adelante prende del otro lado; los demás hacen fila detrás.
        if (j.x > 64 * T) {
          const vuela = m.jugadores.some((q) => q.envion && q.x > 53.7 * T && q.x < 64 * T);
          const k = m.jugadores.filter((q) => q.x > j.x || (q.x === j.x && q.id > j.id)).length;
          return j.piso ? bajarse(m, j) || hacia(j, k ? 72.6 * T - k * 13 : (m.farol.de < 1 && vuela ? 73.2 : 72.6) * T) : 0;
        }
        const ultimo = m.jugadores.length - 1;
        return i === ultimo && m.jugadores.every((q) => q === j || q.x > 64 * T) && m.botones.some((q) => q.x > 66 * T && q.activo) ? ir(m, j, 1) : cruce.bot(m, j, i);
      }, hasta: cruce.hasta }, fin];
  })(),
  '87-dormir-con-el-reloj-andando': acompanan([{ bot: dormir, hasta: fin.hasta }]),
};
export default planes;
