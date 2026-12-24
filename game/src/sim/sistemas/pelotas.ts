// Pelotas, y lo que hacen donde pegan: dianas, ladrillos y casillas pintadas.
import { CAIDA_MAX, JEFE, PELOTA, ROMPE, T } from '../constantes';
import { cx, cy, entra, solapeX, toca } from '../geometria';
import { DER, IZQ } from '../teclas';
import { afuera, apoya, cosas, cuerpos, paredEn, solido } from './choques';
import { fuerza } from './gravedad';
import { anotarToque, pelotazo } from './jefe';
import { sueloAparte } from './rampas';
import { alCielo } from './reaparecer';
import type { Mundo } from '../mundo';
import type { Caja, Jugador, Pelota } from '../tipos';

export function moverPelotas(w: Mundo): void {
  volverLadrillos(w);
  w.pelotas.forEach((p) => rodar(w, p));
  chocarPelotas(w);
  w.pelotas = w.pelotas.filter((p) => {
    // Una diana completa ya no se lleva pelotas: pueden hacer falta en otra.
    const d = w.dianas.find((q) => !q.activo && toca(p, q));
    if (d) d.activo = --d.faltan <= 0;
    return !d;
  });
}

/** Si cae al vacío o a las espinas, vuelve al principio. */
function rodar(w: Mundo, p: Pelota): void {
  const objetos = cosas(w);
  const choca = (dx: number, dy: number) => {
    const c = { x: p.x + dx, y: p.y + dy, w: p.w, h: p.h };
    return paredEn(w, c) || apoya(w, p, dy) || objetos.some((o) => toca(c, o));
  };
  const enRampa = (dx: number, dy: number) => w.rampas.find((r) => entra({ x: p.x + dx, y: p.y + dy, w: p.w, h: p.h }, r));
  // Se le cerró una pared encima o la apretó una caja: sale por donde esté más cerca y, si da lo mismo, para donde iba.
  const va = Math.sign(p.vx) || 1;
  if (choca(0, 0)) sacar: for (let d = 1; d <= T; d++) for (const [dx, dy] of [[0, -p.s], [va, 0], [-va, 0], [0, p.s]]) {
    if (choca(dx * d, dy * d)) continue;
    p.x += dx * d; p.y += dy * d;
    break sacar;
  }
  if (p.espera) p.espera--;
  if (p.pegada) p.pegada--;
  // Quien la viene llevando y salta la patea aunque en ese paso no llegue a rozarla.
  const lleva = (q: Jugador) => p.pegada > 0 && p.de === q.id && !q.piso && q.vy * q.s < 0 && Math.abs(cx(p) - cx(q)) < 16 && Math.abs(q.y + q.h - p.y - p.h) < 6;
  const j = p.espera ? undefined : w.presentes().find((q) => toca(q, p) || lleva(q));
  if (j) patear(w, p, j);
  p.vy = p.s * Math.min(p.s * p.vy + PELOTA.cae * Math.abs(fuerza(w, p)), CAIDA_MAX);
  const rampa = p.s > 0 ? enRampa(0, 1) : undefined;
  // Rueda cuesta abajo, más rápido en la empinada.
  if (rampa && !sueloAparte(w, p, rampa)) p.vx -= rampa.sube * 0.053 / rampa.pend;
  p.rx += p.vx; p.ry += p.vy;
  for (; Math.abs(p.rx) >= 1; p.rx -= Math.sign(p.rx)) {
    const s = Math.sign(p.rx);
    if (choca(s, 0)) {
      if (!enRampa(s, 0) || choca(s, -1)) {
        impacto(w, p, s, 0); p.rx = 0;
        // Llevada contra una pared salta por encima de quien la trae: si no, en un rincón no se la saca más.
        if (p.pegada) Object.assign(p, { vx: -s * PELOTA.guia, vy: -PELOTA.sube * p.s, pegada: 0, espera: 18 }); else p.vx *= -0.7;
        break;
      }
      p.y--;
    }
    p.x += s;
  }
  for (; Math.abs(p.ry) >= 1; p.ry -= Math.sign(p.ry)) {
    const s = Math.sign(p.ry);
    if (choca(0, s)) { impacto(w, p, 0, s); p.vy = Math.abs(p.vy) < 0.67 ? 0 : p.vy * -0.55; p.vx *= 0.9; p.ry = 0; break; }
    p.y += s;
  }
  // Quieta arriba de unos ladrillos no la alcanza nadie: vuelve a su lugar.
  p.quieta = !w.jefe && Math.abs(p.vy) < 0.67 && Math.abs(p.vx) < 0.1 && w.ladrillos.some((l) => toca({ ...p, y: p.y + p.s }, l)) ? p.quieta + 1 : 0;
  if (p.quieta > JEFE.trabada) { devolver(w, p); p.quieta = 0; }
  if (afuera(w, p, p.s) || w.espinas.some((q) => toca(p, q))) devolver(w, p);
}

/** Vuelve como los jugadores: cayendo del cielo sobre el lugar de donde salió. */
export const devolver = (w: Mundo, p: Pelota): void => {
  Object.assign(p, { x: p.x0, y: p.y0, vx: 0, vy: 0, rx: 0, ry: 0, espera: 45, pegada: 0, de: 0, s: 1, vuelta: false });
  alCielo(w, p);
  p.cielo = true;
};

/** Los que tienen `vuelve` aparecen de nuevo, enteros, cuando no hay nada en su lugar. */
function volverLadrillos(w: Mundo): void {
  w.rotos = w.rotos.filter((r) => {
    if (r.t > 0) { r.t--; return true; }
    if ([...cuerpos(w), ...w.pelotas].some((c) => toca(c, r.l))) return true;
    r.l.golpes = r.l.entero;
    w.ladrillos.push(r.l);
    return false;
  });
}

/** Caminando se la lleva, quieto se la frena, en el aire se la patea y con la cabeza se la cabecea. */
function patear(w: Mundo, p: Pelota, j: Jugador): void {
  const e = w.teclas(j), s = (e & DER ? 1 : 0) - (e & IZQ ? 1 : 0);
  // La cabeza de quien va por el techo mira para abajo.
  const cabeza = j.s > 0 ? j.y > p.y + 5 : j.y + j.h < p.y + p.h - 5;
  const lado = Math.sign(cx(p) - cx(j)) || j.dir, nuevo = p.de !== j.id || !p.pegada;
  p.de = j.id; p.cielo = false;
  if (!cabeza && j.piso) {
    // En el piso no sale despedida: va con quien camina hacia ella y para con quien la espera.
    p.vx = s === lado ? s * PELOTA.lleva : p.vx * lado < 0 ? 0 : p.vx;
    p.pegada = 6;
  } else {
    const sube = j.vy * j.s < 0;
    if (cabeza) { p.vy = -PELOTA.cabeza * j.s; p.vx = s * PELOTA.guia + (cx(p) - cx(j)) * 0.053; }
    // Sale para donde se aprieta; sin apretar, para el lado contrario a quien la toca.
    else { p.vy = -(sube ? PELOTA.sube : 0.6) * p.s; p.vx = (s || lado) * (sube ? PELOTA.lejos : PELOTA.rasante); }
    p.espera = 18;
  }
  if (nuevo || p.espera) p.toques++;
  if (w.jefe) anotarToque(w.jefe, p, j.id);
}

/** Lo que hace la pelota donde pega: gasta el ladrillo o, en el duelo de territorio, pinta la casilla. */
function impacto(w: Mundo, p: Pelota, dx: number, dy: number): void {
  const c = { x: p.x + dx, y: p.y + dy, w: p.w, h: p.h };
  const roce = (q: Caja) => (dx ? Math.min(c.y + c.h, q.y + q.h) - Math.max(c.y, q.y) : solapeX(c, q));
  // Si toca dos a la vez cuenta uno solo: el que más de frente le queda.
  const [l] = w.ladrillos.filter((q) => toca(c, q)).sort((a, b) => roce(b) - roce(a));
  // Vuelta del cielo, hasta que alguien la toca no gasta ladrillos.
  if (l && !p.cielo && Math.abs(dx ? p.vx : p.vy) >= ROMPE && !--l.golpes) {
    w.ladrillos = w.ladrillos.filter((q) => q !== l);
    if (l.vuelve) w.rotos.push({ l, t: l.vuelve });
  }
  if (w.jefe && !l && dx) pelotazo(w, w.jefe, p, c);
  if (w.reglas.duelo !== 'territorio' || !p.de) return;
  const casillas: (Caja & { c: number })[] = [];
  for (let f = Math.floor(c.y / T); f <= Math.floor((c.y + c.h - 1) / T); f++)
    for (let k = Math.floor(c.x / T); k <= Math.floor((c.x + c.w - 1) / T); k++)
      if (solido(w, f, k)) casillas.push({ x: k * T, y: f * T, w: T, h: T, c: f * w.ancho / T + k });
  casillas.sort((a, b) => roce(b) - roce(a));
  if (casillas.length) w.pintadas.set(casillas[0].c, p.de);
}

/** Dos pelotas que se encuentran se pasan el envión. */
function chocarPelotas(w: Mundo): void {
  w.pelotas.forEach((a, i) => w.pelotas.slice(i + 1).forEach((b) => {
    if (!toca(a, b)) return;
    const eje = Math.abs(cx(b) - cx(a)) >= Math.abs(cy(b) - cy(a)) ? 'vx' : 'vy';
    const s = (eje === 'vx' ? Math.sign(cx(b) - cx(a)) : Math.sign(cy(b) - cy(a))) || 1;
    if ((a[eje] - b[eje]) * s > 0) [a[eje], b[eje]] = [b[eje], a[eje]];
    // Quietas y encimadas, se separan solas.
    if (eje === 'vx' && Math.abs(a.vx - b.vx) < 0.33) { a.vx -= s * 0.17; b.vx += s * 0.17; }
  }));
}
