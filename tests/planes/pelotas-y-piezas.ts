// Planes de bots del mundo "Pelotas y piezas".
import { BAJAR, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { PELOTA, ROMPE } from '../../game/src/sim/constantes';
import type { Pelota } from '../../game/src/sim/tipos';
import { vidrioAlFinal, acompanan, avanzar, bajarse, conducir, Etapa, fin, hacia, ir, pasar, patear, Planes, pulso, escalar } from '../bots';

type Vuelo = { x: number; y: number };
/** ¿Una pelota que sale así le pega con envión a algún ladrillo de `grupo`? */
const pega = (m: Mundo, p: Vuelo, vx: number, vy: number, grupo: string): boolean => {
  const hay = (c: { x: number; y: number; w: number; h: number }, x: number, y: number) => c.x < x + 10 && x < c.x + c.w && c.y < y + 10 && y < c.y + c.h;
  for (let { x, y } = p, t = 0; t < 90; t++) {
    vy += PELOTA.cae;
    if (vy > 0 && m.nivel.mapa[Math.floor((y + 10 + vy) / T)]?.[Math.floor((x + 5) / T)] === '-') return false;
    // Primero de costado y después para arriba, como en la simulación.
    for (const [dx, dy] of [[vx, 0], [0, vy]]) {
      x += dx; y += dy;
      const l = m.ladrillos.find((b) => hay(b, x, y));
      if (l) return l.grupo === grupo && Math.abs(dx || dy) >= ROMPE;
      if ([...m.compuertas.filter((c) => !c.abierta), ...m.canones].some((c) => hay(c, x, y)) || [[x, y], [x + 9, y], [x, y + 9], [x + 9, y + 9]].some(([a, b]) => m.nivel.mapa[Math.floor(b / T)]?.[Math.floor(a / T)] === '#')) return false;
    }
  }
  return false;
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
    const bien = ([1, -1] as const).find((s) => pega(m, q, s * PELOTA.lejos, -PELOTA.sube, grupo));
    const va = bien ? undefined : lugar(m, q, grupo);
    if (va) return conducir(m, j, q, va);
    // Si no hay desde dónde, la mueve; de a ratos para atrás, para no repetir siempre el mismo rebote.
    const s = bien ?? (Math.floor(m.tick / 200) % 3 ? lado : -lado as 1 | -1), x0 = s > 0 ? q.x - 13 : q.x + 22;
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
    const e = bien && !pared ? patear(m, j, q, s, true) : conducir(m, j, q, pared ? -s as 1 | -1 : s);
    // Apretar cayendo guarda el salto: rebotaría sobre el escalón.
    return j.piso ? e : e & ~SALTAR;
  }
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
/** Lleva la pelota rodando hasta que quede entre `a` y `b`, y desde ahí la patea hacia `s`. */
const enLugar = (m: Mundo, j: Jugador, q: Pelota, a: number, b: number, s: 1 | -1): number => {
  if (Math.abs(q.vy) > 1 || q.espera) return 0;
  return q.x < a ? conducir(m, j, q, 1) : q.x > b ? conducir(m, j, q, -1) : patear(m, j, q, s, true);
};
/** Los que están pasando la pelota por arriba. */
const cruzan = new WeakSet<Jugador>();
/** La lleva hacia `s` o, con `fuerte`, la patea. Del lado equivocado, primero la salta entera, sin rozarla. */
const mover = (m: Mundo, j: Jugador, q: Pelota, s: 1 | -1, fuerte = false): number => {
  const d = (q.x + 5 - j.x - j.w / 2) * s, va = s > 0 ? DER : IZQ, vuelve = s > 0 ? IZQ : DER;
  if (j.piso) cruzan.delete(j);
  if (cruzan.has(j)) return vuelve | (j.vy < 0 ? SALTAR : 0);
  if (!j.piso) return va;
  if (d > 40) return ir(m, j, s);
  if (d > 0) return va | (fuerte && d < 14 ? pulso(m, SALTAR) : 0);
  if (d < -20) return pasar(m, j, q.x + 5 - j.w / 2 + 18 * s);
  if (d > -16) return va;
  cruzan.add(j);
  return vuelve | SALTAR;
};
/** La patea hacia `s` desde el lugar más cercano, entre `a` y `b`, donde le pega a algún ladrillo que quede. */
const aLadrillos = (m: Mundo, j: Jugador, s: 1 | -1, a: number, b: number): number => {
  const q = m.pelotas[0];
  // Mientras vuela o vuelve sola, la espera sin meterse abajo.
  if (!q) return 0;
  if (q.espera || Math.abs(q.vy) > 1 || Math.abs(q.vx) > 1.1 || m.ladrillos.some((l) => q.y < l.y && q.x + q.w > l.x && q.x < l.x + l.w)) {
    // Si le va a caer en la cabeza, se corre.
    const d = j.x + j.w / 2 - q.x - q.w / 2;
    return q.y < j.y && Math.abs(d) < 16 ? (d * s < 0 || j.x * s > (s > 0 ? b : -a) ? -s : s) > 0 ? DER : IZQ : j.x < a ? DER : j.x > b ? IZQ : 0;
  }
  // Contra la compuerta no hay lugar para ponerse atrás: apretada, salta sola para el otro lado.
  if (m.compuertas.some((c) => !c.abierta && q.y < c.y + c.h && (s > 0 ? q.x - c.x - c.w : c.x - q.x - q.w) < 11 && (q.x - c.x) * s > 0)) return s > 0 ? IZQ : DER;
  const sirve = (x: number) => x >= a && x <= b && pega(m, { x, y: q.y }, s * PELOTA.lejos, -PELOTA.sube, 'c');
  // Donde va a parar rodando.
  const fin = q.x + q.vx * 40;
  if (sirve(fin)) return Math.abs(q.vx) > 0.15 ? 0 : mover(m, j, q, s, true);
  for (let d = 2; d < 30 * T; d += 2) for (const k of [1, -1] as const) if (sirve(fin + k * d)) return mover(m, j, q, k);
  return 0;
};
/** Tapa la diana en el hueco y, si la pelota quedó pegada a la pared, la saca. */
const arquero = (m: Mundo, j: Jugador): number => {
  const q = m.pelotas[0];
  return q && q.x < 17 * T && q.x > j.x && Math.abs(q.vy) < 1 && Math.abs(q.vx) < 1.1 ? DER : hacia(j, 14 * T + 2);
};
/** El portal está atrás: primero llega quien trae la lámpara. */
const conLampara: Etapa = { bot: (m, j, i) => (m.abierto ? avanzar(m, j, i) : j.id === m.farol.de ? pasar(m, j, m.portal.x + 2) : bajarse(m, j) && DER), hasta: fin.hasta };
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
  '37-a-encastrar': 'tablero',
  '79-una-pieza-para-todos': 'tablero',
  // Uno patea, otro cuida la diana; con la lámpara, la pelota va a la diana.
  '165-el-arquero': [
    { bot: (m, j, i) => {
      const n = m.jugadores.length, q = m.pelotas[0], arco = m.jugadores[n - 2];
      if (i < n - 1) return i === n - 2 ? arquero(m, j) : pasar(m, j, 11 * T - (n - 3 - i) * 13);
      return arco.x < 13 * T ? pasar(m, j, 17 * T) : (q?.x < 17 * T && j.x > 18 * T) ? 0 : q?.x > 21.5 * T ? conducir(m, j, q, -1) : aLadrillos(m, j, 1, 17 * T, 21 * T);
    }, hasta: (m) => !m.ladrillos.length },
    { bot: (m, j, i) => pasar(m, j, 24 * T + i * 13), hasta: (m) => m.jugadores.every((j) => j.x > 23 * T) },
    escalar(35, (m) => m.farol.de >= 0, { lejos: true }),
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? conducir(m, j, m.pelotas[0], -1) : pasar(m, j, 7 * T + m.jugadores.slice(0, -1).filter((q) => q.x < j.x).length * 13)), hasta: (m) => m.dianas[0].activo }, conLampara],
  // Cruzan todos por la lámpara, vuelven con ella y recién ahí rompen el puente.
  '166-puente-de-ladrillos': [
    escalar(32, (m) => m.farol.de >= 0, { piso: 9, lejos: true }),
    // Quien patea sube al escalón de la pelota; los demás esperan abajo, donde les pasa por arriba.
    { bot: (m, j, i) => pasar(m, j, i === m.jugadores.length - 1 ? 9 * T : 14 * T + 2 + i * 13), hasta: (m) => m.jugadores.every((j, i) => j.piso && j.x < (i === m.jugadores.length - 1 ? 13 : 19.5) * T) },
    { bot: (m, j, i) => {
      const n = m.jugadores.length, q = m.pelotas[0], baja = q.y > 9 * T;
      // Si quedó abajo, uno la empuja al pozo y vuelve sola arriba.
      if (i === n - 2 && baja && q.x < 20 * T) return j.x > 19.5 * T ? 0 : j.x > q.x - 2 * T && j.x < q.x ? DER : pasar(m, j, q.x - 14);
      // La que le rebota en la cabeza va para el puente.
      if (i < n - 1 && q.y < j.y && Math.abs(q.x - j.x) < 12) return j.x < 18.5 * T ? DER : IZQ;
      return i < n - 1 ? pasar(m, j, 14 * T + 2 + i * 13) : baja ? hacia(j, 9 * T) : aLadrillos(m, j, 1, 6 * T, 14 * T - 5);
    }, hasta: (m) => !m.ladrillos.length }, conLampara],
  // La pelota va primero, por arriba de la caja, y después empujan todos.
  '167-la-caja-y-la-pelota': [
    { bot: (m, j, i) => (i === m.jugadores.length - 1 && m.pelotas[0].x < 17 * T ? enLugar(m, j, m.pelotas[0], 12 * T, 13 * T + 12, 1) : pasar(m, j, 6 * T + 2 + i * 13)),
      hasta: (m) => m.pelotas[0].x > m.bloques[0].x + m.bloques[0].w && m.pelotas[0].vy === 0 && Math.abs(m.pelotas[0].vx) < 0.3 },
    { bot: () => DER, hasta: (m) => m.dianas[0].activo },
    { bot: (m, j, i) => (m.farol.de < 0 ? (i ? 0 : ir(m, j, -1)) : m.abierto ? avanzar(m, j, i) : j.id === m.farol.de ? pasar(m, j, m.portal.x + 2) : 0), hasta: fin.hasta }],
  // Uno se queda arriba: tira la pelota por el agujero y, cuando vuelve del vacío, la lleva a la diana.
  '168-la-pelota-vuelve': [
    { bot: (m, j, i) => (!i ? 0 : j.y < 9 * T ? ir(m, j, 1) : pasar(m, j, 21 * T + i * 13)), hasta: (m) => m.jugadores.every((j, i) => !i || (j.piso && j.x > 21 * T)) },
    { bot: (m, j, i) => {
      const q = m.pelotas[0], arriba = q.y < 9 * T;
      if (!i) return arriba && !q.espera && (q.x < 16 * T || m.compuertas[0].abierta) ? conducir(m, j, q, m.compuertas[0].abierta ? -1 : 1) : 0;
      return i > 1 || arriba ? 0 : m.ladrillos.length ? aLadrillos(m, j, -1, 9 * T, 17 * T) : q.x < 7 * T ? 0 : conducir(m, j, q, -1);
    }, hasta: (m) => m.dianas[0].activo }, vidrioAlFinal, fin],
};
export default planes;
