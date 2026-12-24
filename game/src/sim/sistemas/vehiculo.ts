// El vehículo: subirse, manejarlo entre todos y bajar.
import { ANCHO, BUFFER, CAIDA_MAX, CARRO, COYOTE, CUESTA, GRAVEDAD, REAPARECE, RELOJ_SUMA, SALTO, T } from '../constantes';
import { entra, toca } from '../geometria';
import { DER, IZQ, SALTAR } from '../teclas';
import { apoya, falda, ocupado, paredEn } from './choques';
import { alcanzaFarol, perderFarol } from './farol';
import { fuerza } from './gravedad';
import { mortales } from './peligros';
import type { Mundo } from '../mundo';
import type { Jugador, Rampa, Vehiculo } from '../tipos';

/** Anda solo con todos arriba; cada parte responde si la aprieta al menos la mitad de los que la manejan. */
export function manejar(w: Mundo): void {
  const v = w.vehiculo;
  if (!v) return;
  if (v.muerto) {
    if (--v.muerto) return;
    const p = w.postas[v.posta];
    Object.assign(v, { x: p ? p.x : v.x0, y: p ? p.y + p.h - v.h : v.y0, vx: 0, vy: 0, restoX: 0, restoY: 0, buffer: 0, coyote: 0 });
  }
  for (const j of w.presentes()) {
    const cerca = toca(j, v);
    if (!cerca) j.auto = 0; else if (!j.auto) j.auto = 1;
  }
  v.partes = partes(w);
  const [avanza, frena, salta] = v.partes.map((e) => e === 2);
  acelerar(w, v, avanza, frena);
  rodar(w, v);
  saltarYCaer(w, v, salta);
  sentar(w, v);
  const arriba = w.jugadores.filter((j) => j.auto > 0);
  if (!arriba.length) return;
  juntar(w, v, arriba);
  chocar(w, v, arriba);
}

/** Avanzar, frenar y saltar: 0 nadie aprieta, 1 no alcanzan, 2 funciona. */
function partes(w: Mundo): number[] {
  const todos = w.jugadores.every((j) => j.auto > 0);
  return [DER, IZQ, SALTAR].map((tecla) => {
    const suyos = w.jugadores.filter((j) => w.reparto.get(j.id)! & tecla), aprietan = suyos.filter((j) => j.auto > 0 && w.teclas(j) & tecla).length;
    return !aprietan ? 0 : todos && aprietan * 2 >= suyos.length ? 2 : 1;
  });
}

function acelerar(w: Mundo, v: Vehiculo, avanza: boolean, frena: boolean): void {
  v.quieto = frena && !v.vx ? v.quieto + 1 : 0;
  if (frena && v.vx > 0) v.vx = Math.max(0, v.vx - CARRO.freno);
  // Frenado del todo y siguiendo apretado, retrocede despacio: si no, no habría cómo tomar carrera otra vez.
  else if (frena && (v.vx < 0 || v.quieto > 30)) v.vx = Math.max(-CARRO.atras, v.vx - CARRO.acelera);
  // Lo que ganó en una bajada lo pierde de a poco.
  else if (avanza) v.vx = v.vx > CARRO.vel ? Math.max(CARRO.vel, v.vx - CARRO.roce) : Math.min(CARRO.vel, v.vx + CARRO.acelera);
  else v.vx = Math.sign(v.vx) * Math.max(0, Math.abs(v.vx) - (v.vx < 0 ? CARRO.freno : CARRO.roce));
  const cuesta = v.vx > 0 && falda(w, v) ? rampaEn(w, v, 0, 1) : undefined;
  if (cuesta && cuesta.sube > 0 && v.vx > CUESTA.vel) v.vx = Math.max(CUESTA.vel, v.vx - CUESTA.pierde);
  if (cuesta && cuesta.sube < 0 && !frena) v.vx = Math.min(CARRO.vel + 0.67, v.vx + CUESTA.gana);
  if (v.vx && !libreCarro(w, v, Math.sign(v.vx), 0) && !subeCarro(w, v, Math.sign(v.vx))) v.vx = 0;
}

function rodar(w: Mundo, v: Vehiculo): void {
  v.restoX = v.vx ? v.restoX + v.vx : 0;
  for (const s = Math.sign(v.restoX); Math.abs(v.restoX) >= 1; v.restoX -= s) {
    const apoyado = w.rampas.length > 0 && v.vy >= 0 && !libreCarro(w, v, 0, 1);
    if (!libreCarro(w, v, s, 0)) {
      if (!subeCarro(w, v, s)) { v.vx = 0; v.restoX = 0; break; }
      v.y--;
    }
    v.x += s;
    if (apoyado && libreCarro(w, v, 0, 1) && rampaEn(w, v, 0, 2)) v.y++;
  }
}

function saltarYCaer(w: Mundo, v: Vehiculo, salta: boolean): void {
  const piso = pisaCarro(w, v);
  v.coyote = piso ? COYOTE : Math.max(0, v.coyote - 1);
  v.buffer = salta && !v.previo ? BUFFER : Math.max(0, v.buffer - 1);
  v.previo = salta;
  if (v.buffer && v.coyote) { v.vy = -SALTO; v.restoY = 0; v.buffer = 0; v.coyote = 0; }
  v.vy = Math.min(v.vy + GRAVEDAD * (w.reglas.gravedad ?? 1) * fuerza(w, v), CAIDA_MAX);
  v.restoY += v.vy;
  for (const s = Math.sign(v.restoY); Math.abs(v.restoY) >= 1; v.restoY -= s) {
    if (!libreCarro(w, v, 0, s)) { v.vy = 0; v.restoY = 0; break; }
    v.y += s;
  }
}

/** Dónde va sentado cada uno de los que subieron: hasta cuatro adelante y el resto atrás, un poco más arriba. */
function sentar(w: Mundo, v: Vehiculo): void {
  const cols = Math.min(w.jugadores.length, 4);
  w.jugadores.filter((j) => j.auto > 0).forEach((j, i) => {
    Object.assign(j, { x: v.x + (v.w - cols * ANCHO) / 2 + (i % 4) * ANCHO, y: v.y + (i < 4 ? 6 : -4), restoX: v.restoX, restoY: v.restoY,
      vy: 0, dir: 1, piso: true, andando: false, cuelga: false, tiro: 0, envion: 0, inercia: 0, planea: false });
  });
}

/** Lo que toca el vehículo lo tocan todos los que van arriba. */
function juntar(w: Mundo, v: Vehiculo, arriba: Jugador[]): void {
  w.semillas = w.semillas.filter((x) => !(toca(v, x) && (!x.de || arriba.some((j) => j.id === x.de))));
  w.extra += w.relojes.filter((x) => toca(v, x)).length * RELOJ_SUMA;
  w.relojes = w.relojes.filter((x) => !toca(v, x));
  if (alcanzaFarol(w, v)) w.farol.de = arriba[0].id;
  const posta = w.postas.findIndex((p) => toca(v, p));
  if (posta >= 0) { v.posta = posta; for (const j of arriba) j.posta = posta; }
}

function chocar(w: Mundo, v: Vehiculo, arriba: Jugador[]): void {
  // Cayéndole encima, a un bicho común lo aplasta.
  if (v.vy > 0) w.bichos = w.bichos.filter((b) => b.clase || !toca(v, b) || v.y + v.h - b.y > 7);
  const vacio = v.y > w.alto;
  if (!vacio && ![...mortales(w), ...w.bichos].some((p) => toca(v, p))) return;
  for (const j of arriba) perderFarol(w, j);
  if (vacio && w.reglas.reaparecer) { v.muerto = REAPARECE; return; }
  for (const j of arriba) j.muerto = REAPARECE;
  w.fase = 'derrota';
}

/** Baja del vehículo al primer lugar libre, de adelante hacia los costados. */
export function bajar(w: Mundo, j: Jugador): void {
  const v = w.vehiculo!, y = v.y + v.h - j.h;
  if (v.vx || libreCarro(w, v, 0, 1)) return;
  for (const dx of [36, 24, 12, 0, 48, -12, 60, -24, 72, -36, 84, -48]) {
    if (ocupado(w, { x: v.x + dx, y, w: j.w, h: j.h }, [j])) continue;
    Object.assign(j, { x: v.x + dx, y, auto: -1, restoX: 0, restoY: 0, buffer: 0, coyote: 0 });
    return;
  }
}

const corrido = (v: Vehiculo, dx: number, dy: number) => ({ x: v.x + dx, y: v.y + dy, w: v.w, h: v.h });
const rampaEn = (w: Mundo, v: Vehiculo, dx: number, dy: number): Rampa | undefined => w.rampas.find((r) => entra(corrido(v, dx, dy), r));

/** ¿Avanza subiendo un píxel? Solo por las rampas suaves. */
function subeCarro(w: Mundo, v: Vehiculo, s: number): boolean {
  const suyas = w.rampas.filter((r) => entra(corrido(v, s, 0), r));
  return suyas.length > 0 && suyas.every((r) => r.pend > 1) && libreCarro(w, v, s, -1);
}

/** ¿Tiene algo debajo? */
export const pisaCarro = (w: Mundo, v: Vehiculo): boolean => v.vy >= 0 && !libreCarro(w, v, 0, 1);

function libreCarro(w: Mundo, v: Vehiculo, dx: number, dy: number): boolean {
  const c = corrido(v, dx, dy);
  return !paredEn(w, c) && !apoya(w, v, dy) && !w.bloques.some((b) => toca(c, b));
}
