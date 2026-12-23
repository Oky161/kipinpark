// Planes de bots del mundo "Pelotas y piezas".
import { BAJAR, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { PELOTA, ROMPE } from '../../game/src/sim/constantes';
import type { Pelota } from '../../game/src/sim/tipos';
import { acompanan, bajarse, conducir, fin, hacia, ir, pasar, patear, Planes, pulso, escalar } from '../bots';

type Vuelo = { x: number; y: number };
/** ¿Una pelota que sale así le pega con envión a algún ladrillo de `grupo`, o cae en una diana si no se pide ninguno? */
const pega = (m: Mundo, p: Vuelo, vx: number, vy: number, grupo: string): boolean => {
  const hay = (c: { x: number; y: number; w: number; h: number }, x: number, y: number) => c.x < x + 10 && x < c.x + c.w && c.y < y + 10 && y < c.y + c.h;
  for (let { x, y } = p, t = 0; t < 90; t++) {
    vy += PELOTA.cae;
    if (vy > 0 && m.nivel.mapa[Math.floor((y + 10 + vy) / T)]?.[Math.floor((x + 5) / T)] === '-') return false;
    // Primero de costado y después para arriba, como en la simulación.
    for (const [dx, dy] of [[vx, 0], [0, vy]]) {
      x += dx; y += dy;
      if (!grupo && m.dianas.some((d) => !d.activo && hay(d, x, y))) return true;
      const l = m.ladrillos.find((b) => hay(b, x, y));
      if (l) return l.grupo === grupo && Math.abs(dx || dy) >= ROMPE;
      if ([...m.compuertas.filter((c) => !c.abierta), ...m.canones].some((c) => hay(c, x, y)) || [[x, y], [x + 9, y], [x, y + 9], [x + 9, y + 9]].some(([a, b]) => m.nivel.mapa[Math.floor(b / T)]?.[Math.floor(a / T)] === '#')) return false;
    }
  }
  return false;
};
/** ¿Dónde se queda quieta si la patean para `s`? Rueda y rebota como en la simulación; nada si se cae. */
const rueda = (m: Mundo, q: Pelota, s: number): number | undefined => {
  let { x, y } = q, vx = s * PELOTA.lejos, vy = -PELOTA.sube;
  const choca = (a: number, b: number) => [[a, b], [a + 9, b], [a, b + 9], [a + 9, b + 9]].some(([c, d]) => /[#kq]/.test(m.nivel.mapa[Math.floor(d / T)]?.[Math.floor(c / T)] ?? '.'));
  for (let t = 0; t < 400 && Math.abs(vx) > 0.2; t++) {
    vy += PELOTA.cae;
    if (choca(x + vx, y)) vx *= -0.7; else x += vx;
    if (choca(x, y + vy)) { vy = Math.abs(vy) < 0.67 ? 0 : vy * -0.55; vx *= 0.9; } else y += vy;
    if (y > m.alto) return undefined;
  }
  return x;
};
/** ¿Para qué lado hay que llevar rodando la pelota para poder acertarle a `grupo` desde ahí? El lugar más cercano, sin paredes en el medio. */
const lugar = (m: Mundo, q: Pelota, grupo: string): 1 | -1 | undefined => {
  const f = Math.floor((q.y + 5) / T), libre = { 1: true, [-1]: true } as Record<number, boolean>;
  for (let d = 4; d < 240; d += 4) for (const a of [1, -1] as const) {
    const x = q.x + a * d, c = Math.floor((x + 5) / T);
    libre[a] = libre[a] && !'#kq'.includes(m.nivel.mapa[f]?.[c] ?? '#') && '#<>-='.includes(m.nivel.mapa[f + 1]?.[c] ?? '.') && !m.compuertas.some((p) => !p.abierta && x + 10 > p.x && x < p.x + p.w && q.y < p.y + p.h && q.y + 10 > p.y) && !m.ladrillos.some((l) => x + 10 > l.x && x < l.x + l.w && q.y < l.y + l.h && q.y + 10 > l.y);
    if (libre[a] && [1, -1].some((s) => pega(m, { x, y: q.y }, s * PELOTA.lejos, -PELOTA.sube, grupo))) return a;
  }
  return undefined;
};
/** Lleva la pelota `q` contra los ladrillos de `grupo`, que quedan para el lado `s` de `cx` (en píxeles): la patea si acierta, la acerca si no, y la cabecea cuando baja. */
const apuntar = (m: Mundo, j: Jugador, q: Pelota, grupo: string, x: number, piso: number): number => {
  const cp = q.x + 5, cj = j.x + j.w / 2, lado = cp < x ? 1 : -1;
  // Quedó apoyada en el escalón o en el borde del hueco: sube a sacarla.
  if (q.y + 10 < piso - 8 && Math.abs(q.vy) < 1 && Math.abs(q.vx) < 0.3) {
    const pies = Math.floor(j.y + j.h);
    return pies === q.y + 10 ? DER : pies < q.y + 10 && j.piso ? hacia(j, q.x) | (Math.abs(q.x - j.x) < 16 ? BAJAR : 0) : alHueco(m, j);
  }
  if (q.y + 10 > piso - 8 && Math.abs(q.vy) < 1) {
    const bien = grupo === '>' ? ((rueda(m, q, 1) ?? 0) > q.x + 40 ? 1 : undefined) : ([1, -1] as const).find((s) => pega(m, q, s * PELOTA.lejos, -PELOTA.sube, grupo));
    if (grupo === '>' && !bien && Math.abs(q.vx) > 0.6) return 0;
    const va = bien || grupo === '>' ? undefined : lugar(m, q, grupo);
    if (va) return conducir(m, j, q, va);
    // Si no hay desde dónde, la mueve; de a ratos para atrás, para no repetir siempre el mismo rebote.
    const s = bien ?? (Math.floor(m.tick / 200) % 3 && grupo !== '>' ? lado : -lado as 1 | -1), x0 = s > 0 ? q.x - 13 : q.x + 22;
    const pared = x0 < 0 || /[#k=]/.test(m.nivel.mapa[Math.floor((q.y + 5) / T)][Math.floor(x0 / T)]) || m.compuertas.some((c) => !c.abierta && c.x < x0 && x0 < c.x + c.w && c.y + c.h > q.y)
      || m.jugadores.some((o) => o !== j && Math.abs(o.x + o.w / 2 - x0) < 12);
    // Sin lugar para ponerse atrás, la patea contra la pared y la deja volver por abajo.
    if (pared && q.vx * s > 1.2) return j.piso && (cp - cj) * s < 0 && Math.abs(cp - cj) < 40 ? SALTAR : 0;
    // Subido a un escalón con la pelota abajo, se baja del lado que conviene.
    const abajo = [j.x, j.x + j.w - 1].some((a) => m.nivel.mapa[Math.floor((j.y + j.h + 3) / T)]?.[Math.floor(a / T)] !== '.');
    if (abajo && Math.abs(cp - cj) < 24 && Math.abs(j.vy) < 1 && j.y + j.h < piso - 4) {
      const baja = pared ? s : -s, choca = m.nivel.mapa[Math.floor((j.y + 7) / T)][Math.floor((cj + baja * 28) / T)] === '#';
      return (choca ? -baja : baja) > 0 ? DER : IZQ;
    }
    const e = bien && !pared && grupo !== '>' ? patear(m, j, q, s, true) : conducir(m, j, q, pared ? -s as 1 | -1 : s);
    // Apretar cayendo guarda el salto: rebotaría sobre el escalón.
    return j.piso ? e : e & ~SALTAR;
  }
  if (grupo === '>') return 0;
  // Donde la va a poder cabecear.
  let { x: a, y: b, vx, vy } = q;
  while (b + 10 < piso - j.h) { vy += PELOTA.cae; b += vy; a += vx; }
  if (Math.abs(cp - cj) < 12 && q.vy > 0 && j.y - q.y < 26 && q.y < j.y) {
    const s = [0, 1, -1].find((d) => pega(m, q, d * PELOTA.guia + (cp - cj) * 0.053, -PELOTA.cabeza, grupo)) ?? (Math.floor(m.tick / 300) % 2 ? lado : -lado);
    return s > 0 ? DER : s < 0 ? IZQ : 0;
  }
  // Cada tanto se queda quieto, para cortar un ida y vuelta que se repite.
  if (Math.floor(m.tick / 300) % 4 === 3) return 0;
  // Si de cabeza no sirve, espera del otro lado a que baje para patearla.
  const sirve = [0, 1, -1].some((d) => pega(m, { x: a, y: b }, d * PELOTA.guia, -PELOTA.cabeza, grupo));
  return hacia(j, a + 5 - j.w / 2 - (sirve ? 0 : lado * 26), 2);
};
/** Del piso al escalón, del escalón al borde y por el hueco. */
const alHueco = (m: Mundo, j: Jugador): number => {
  // Mientras sube no suelta, para que el salto sea entero.
  if (!j.piso && j.vy < 0) return SALTAR | (j.y + j.h < 9.4 * T ? DER : 0);
  if (j.y + j.h > 10 * T) return hacia(j, 22.6 * T, 6) | (Math.abs(j.x - 22.6 * T) < 20 ? pulso(m, SALTAR) : 0);
  return DER | (j.piso && ((j.y + j.h === 10 * T && j.x > 22.8 * T) || (j.y + j.h === 9 * T && j.x > 25.5 * T)) ? pulso(m, SALTAR) : 0);
};
/** Si un compañero le corta el paso, lo salta. */
const saltando = (m: Mundo, j: Jugador, e: number): number => {
  const s = e & DER ? 1 : -1;
  return e & (DER | IZQ) && m.jugadores.some((p) => p !== j && (p.x - j.x) * s > 0 && Math.abs(p.x - j.x) < 17 && Math.abs(p.y - j.y) < 14
    // De a turnos, para que no salten los dos a la vez.
    && (Math.floor(m.tick / 40) % 2 > 0) === j.id < p.id) ? e | pulso(m, SALTAR) : e;
};
/** En "Un lado cada uno", los de la segunda mitad pasan por el hueco. */
const pasa = (m: Mundo, i: number): boolean => i >= Math.ceil(m.jugadores.length / 2);
/** ¿Es el que tiene la pelota más cerca, de los de su lado? */
const cercano = (m: Mundo, i: number, q: Pelota, lado?: boolean): boolean => {
  const lejos = (k: number) => Math.abs(m.jugadores[k].x - q.x) + k / 9;
  return m.jugadores.every((_, k) => (lado !== undefined && pasa(m, k) !== lado) || lejos(k) >= lejos(i));
};
const quedan = (m: Mundo, grupo: string): boolean => m.ladrillos.some((l) => l.grupo === grupo);

/** Los tiros altos pasan por encima de quien no salta. */
const sinTiros = (m: Mundo, j: Jugador, e: number): number => (m.tiros.some((t) => t.y < j.y + j.h - 20 && t.x > j.x - 20 && t.x - j.x < 140) ? e & ~SALTAR : e);
/** Camina de frente a los tiros y salta solo por el terreno; baja los escalones entre uno y otro. */
const conEscudo = (m: Mundo, j: Jugador): number => {
  const c = (x: number, y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.', x = j.x + j.w, y = j.y + j.h;
  const viene = m.tiros.some((t) => t.x > j.x && t.x - j.x < 115), borde = c(x + 2, y + 2) === '.' && c(j.x - 1, y + 2) === '#', pozo = borde && c(x + 2, y + 34) === '.';
  if (!j.piso) return DER;
  // Al escalón del cañón sube recién disparado: pegado a la boca, el escudo no alcanza.
  if (c(x + 22, y - 2) === 'k') return m.tiros.some((t) => t.y > j.y && t.x > j.x + 20 && t.x - j.x < 90) ? 0 : m.canones[0] && m.tick % 132 > 12 && m.tick % 132 < 75 ? DER | pulso(m, SALTAR) : 0;
  if ((borde || c(x + 3, y - 2) === '#') && viene) return 0;
  return DER | (c(x + 3, y - 2) === '#' || pozo ? pulso(m, SALTAR) : 0);
};
/** Adelante espera el del escudo, cerca del pedestal; si le quedó una pelota contra el cañón, la saca. */
const cubrir = (m: Mundo, j: Jugador): number => {
  if (j.x < 882) return conEscudo(m, j);
  const der = j.x < 890 ? DER : 0;
  if (!j.piso) return der;
  if (m.pelotas.some((p) => p.x > 895 && p.y > 8 * T && Math.abs(p.vx) < 0.3)) return der | pulso(m, SALTAR);
  // La que le cae en la cabeza va para la diana.
  if (m.pelotas.some((p) => (p.x > j.x + 8 && p.y > 7 * T) || (Math.abs(p.x - j.x) < 14 && p.vy > 0 && p.y < j.y && j.y - p.y < 20)) && j.x < 889) return DER;
  return j.x > 889 && !m.tiros.some((t) => t.x > j.x && t.x - j.x < 60) && m.tick % 108 > 12 && m.tick % 108 < 60 ? IZQ : j.dir < 0 ? DER : 0;
};
/** Cada uno lleva siempre la misma pelota: hasta la segunda parte, pateando; ahí la cabecea a la diana sin adelantarse al escudo. */
const llevar = (m: Mundo, j: Jugador): number => {
  const q = m.pelotas.find((p) => p.x0 === (22 + m.jugadores.indexOf(j)) * T + 3) ?? (j.x > 45 * T ? m.pelotas.find((p) => p.x > 45 * T) : undefined), cubre = m.jugadores[m.jugadores.length - 1];
  // Quien se queda sin pelota espera lejos de la pared, para no tapar las que vuelven.
  if (!q) return j.x > 45 * T ? hacia(j, 868 - m.jugadores.indexOf(j) * 13) : bajarse(m, j) || hacia(j, 14 * T - 4 - m.jugadores.indexOf(j) * 13);
  if (j.piso && m.jugadores.some((o) => o !== j && !o.dentro && o.y === j.y + j.h && o.x < j.x + j.w && j.x < o.x + o.w)) return DER | pulso(m, SALTAR);
  // Arrinconada contra el escalón: la empuja cayéndole por arriba.
  if (q.x > 45 * T - 2 && q.x < 46 * T && j.x < q.x && j.x > 42 * T) return DER | pulso(m, SALTAR);
  let f = Math.floor((q.y + 5) / T);
  while (f < 10 && ![q.x, q.x + 9].some((x) => /[#k]/.test(m.nivel.mapa[f][Math.floor(x / T)]))) f++;
  const lejos = q.x < 45 * T, e = apuntar(m, j, q, lejos ? '>' : '', lejos ? 999 * T : 58 * T, f * T);
  if (j.x > cubre.x - 14 && cubre.x > 53 * T) return IZQ;
  const pared = m.nivel.mapa[Math.floor((j.y + 12) / T)]?.[Math.floor((j.x + (e & DER ? 15 : -4)) / T)] === '#';
  return sinTiros(m, j, saltando(m, j, e) | (pared ? pulso(m, SALTAR) : 0));
};
const planes: Planes = {
  // Uno se queda en el botón con la pelota; los demás cruzan, él se la pasa por arriba del pozo y otro la recibe.
  '32-pelota': [
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? (j.x < 16 * T + 4 ? DER : 0) : 0), hasta: (m) => m.botones[0].activo },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? 0 : pasar(m, j, (31 + i) * T)), hasta: (m) => m.jugadores.slice(0, -1).every((j) => j.x > 29 * T && j.piso) },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 && m.pelotas[0].x < 27 * T ? conducir(m, j, m.pelotas[0], 1) : 0), hasta: (m) => m.pelotas[0].x > 27 * T && m.pelotas[0].vy === 0 },
    { bot: (m, j, i) => (i === m.jugadores.length - 2 && m.pelotas[0] ? conducir(m, j, m.pelotas[0], 1) : 0), hasta: (m) => m.dianas[0].activo }, ...acompanan([escalar(48, (m) => m.farol.de >= 0)]), fin],
  // Uno solo patea.
  '35-ladrillos': acompanan([{ bot: (m, j, i) => (i === m.jugadores.length - 1 ? patear(m, j, m.pelotas[0], 1) : 0),
    hasta: (m) => m.ladrillos.filter((l) => l.grupo === 'b').length < 2 },
    { bot: (m, j, i) => {
      const n = m.jugadores.length;
      const q = [...m.pelotas].sort((a, b) => b.x - a.x)[0], l = m.ladrillos.filter((x) => x.grupo === 'c')
        .sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0];
      if (!l) return 0;
      return i === n - 1 ? apuntar(m, j, q, 'c', l.x + 8, 10 * T) : 0;
    }, hasta: (m) => m.compuertas[0].abierta }, { bot: (m, j, i) => (j.x > (33.5 + i * 0.9) * T ? 0 : ir(m, j, 1)), hasta: (m) => m.jugadores.every((j) => j.x > 33 * T && j.piso) }, escalar(44, (m) => m.farol.de >= 0, { lejos: true }), fin], 10, 12),
  // Cada uno lleva la suya.
  '36-una-para-cada-uno': [{ bot: (m, j, i) => {
    // Recién reaparecido, espera a tocar el piso.
    if (j.y < 5 * T) return 0;
    const q = m.pelotas.find((p) => p.x0 === (9 + 2 * i) * T + 3), e = q ? conducir(m, j, q, 1) : j.x < 48 * T ? ir(m, j, 1) : 0;
    // Si otro le corta el paso, lo salta.
    const s = e & DER ? 1 : -1, tapa = m.jugadores.some((p) => p !== j && (p.x - j.x) * s > 0 && Math.abs(p.x - j.x) < 16 && Math.abs(p.y - j.y) < 12);
    return e | (e && tapa && (Math.floor(m.tick / 30) + j.id) % 3 ? pulso(m, SALTAR) : 0);
  }, hasta: (m) => m.dianas[0].activo }, escalar(62, (m) => m.farol.de >= 0, { lejos: true }), fin],
  '37-a-encastrar': 'tablero',
  '79-una-pieza-para-todos': 'tablero',
  '80-filas-contra-reloj': 'tablero',
  // La segunda mitad pasa al otro lado, cada lado rompe lo suyo y al final van las dos pelotas a la diana.
  '81-un-lado-cada-uno': [
    { bot: (m, j, i) => {
      if (!pasa(m, i)) return hacia(j, 10 * T + i * 13);
      if (j.x > 36 * T - 8) return j.y > 11 * T ? hacia(j, 37 * T + (i % 4) * 9) : DER;
      return alHueco(m, j);
    }, hasta: (m) => m.jugadores.every((j, i) => !pasa(m, i) || (j.x > 36 * T && j.y > 11 * T)) },
    { bot: (m, j, i) => {
      const n = m.jugadores.length, der = pasa(m, i), q = m.pelotas.find((p) => (p.x > 30 * T) === der);
      // De este lado, los que no patean esperan adentro del hueco; del otro va el más cercano.
      if (!der && i !== Math.ceil(n / 2) - 1) return j.w < 12 && j.x > 28 * T ? hacia(j, 34 * T - i * 10) : alHueco(m, j);
      if (!q || (der && !cercano(m, i, q, der))) return der ? pasar(m, j, 51 * T - 12 - (n - 2 - i) * 13) : 0;
      const grupo = der ? (quedan(m, 'r') ? 'r' : 'u') : quedan(m, 'l') ? 'l' : 't';
      const tapados = grupo === 'u' ? quedan(m, 'l') : grupo === 't' && quedan(m, 'r');
      if (tapados || !quedan(m, grupo)) return 0;
      return saltando(m, j, apuntar(m, j, q, grupo, { l: 28, t: 5, r: 36, u: 48 }[grupo] * T, 12 * T));
    }, hasta: (m) => !quedan(m, 't') && !quedan(m, 'u') },
    { bot: (m, j, i) => {
      const q = m.pelotas.find((p) => cercano(m, i, p));
      // Los demás van detrás de la última, sin taparla; si está contra la pared, le dejan lugar.
      if (!q && m.pelotas[0].x < 5 * T) return hacia(j, 10 * T + i * 13);
      return q ? saltando(m, j, apuntar(m, j, q, '', 61 * T, 12 * T)) : pasar(m, j, Math.max(0, Math.min(...m.pelotas.map((p) => p.x)) - 60 - i * 13));
    }, hasta: (m) => m.dianas[0].activo }, fin],
  // El del escudo apaga el primer cañón y después cubre al pie del pedestal; los demás llevan las pelotas.
  '82-patear-bajo-tiros': [
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? conEscudo(m, j) : hacia(j, i * 13)), hasta: (m) => m.botones[0].activo },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? cubrir(m, j) : llevar(m, j)), hasta: (m) => m.dianas[0].activo },
    // De a uno al puente, que hay que tomar desde afuera.
    // El del escudo sostiene la compuerta hasta que otro aprieta el botón del otro lado.
    { bot: (m, j, i) => (i === m.jugadores.length - 1 && !m.botones[2].activo ? hacia(j, 885) : j.x > 57 * T ? hacia(j, 64 * T + i * 13) : j.y + j.h <= 7 * T ? DER | (j.x > 55.6 * T ? pulso(m, SALTAR) : 0)
      : j.x > 53.7 * T ? IZQ : pasar(m, j, 53.5 * T) | (j.x > 53 * T ? pulso(m, SALTAR) | DER : 0)), hasta: (m) => m.jugadores.every((j) => j.x > 60 * T) }, fin],
};
export default planes;
