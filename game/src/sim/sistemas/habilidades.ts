// Lo que lleva o cambia cada jugador: habilidades, escudos, tamaño, la mano y el giro de la gravedad.
import { CAIDA_MAX, DISPARO, GOLPE, GRAVEDAD, T, TAMANOS } from '../constantes';
import { cx, cy, toca } from '../geometria';
import { afuera, apoya, cosas, ocupado, paredEn } from './choques';
import { fuerza } from './gravedad';
import type { Mundo } from '../mundo';
import type { Jugador, Tamano } from '../tipos';

/** Suelta la habilidad que lleva, a sus pies. */
export function soltarPoder(w: Mundo, j: Jugador): void {
  const p = w.poderes.find((q) => q.de === j.id);
  if (p) Object.assign(p, { x: Math.round(cx(j)) - 5, y: j.s > 0 ? j.y + j.h - 10 : j.y, de: 0, dejo: j.id, vy: 0 });
}

/** Las habilidades sueltas caen hasta apoyarse; en el vacío o las espinas vuelven a su lugar. */
export function moverPoderes(w: Mundo): void {
  for (const p of w.poderes) {
    const j = w.jugadores.find((q) => q.id === p.de);
    if (j) { p.x = j.x; p.y = j.y; continue; }
    const choca = (dy: number) => { const c = { ...p, y: p.y + dy }; return paredEn(w, c) || cosas(w).some((o) => toca(c, o)); };
    // En una zona invertida queda pegada al techo, al alcance de los que caminan por ahí.
    const s = fuerza(w, p) < 0 ? -1 : 1;
    // Lo que sube por abajo la levanta.
    for (let i = 0; i < 3 && choca(0); i++) p.y -= s;
    p.vy = Math.min(p.vy + GRAVEDAD, CAIDA_MAX);
    for (let i = Math.floor(p.vy) || 1; i > 0; i--) { if (choca(s) || apoya(w, p, s)) { p.vy = 0; break; } p.y += s; }
    if (afuera(w, p, s) || w.espinas.some((q) => toca(p, q))) Object.assign(p, { x: p.x0, y: p.y0, vy: 0, dejo: 0 });
    const cerca = w.presentes().filter((q) => toca(q, p));
    // Quien la soltó tiene que separarse antes de volver a agarrarla.
    if (!cerca.some((q) => q.id === p.dejo)) p.dejo = 0;
    const toma = cerca.find((q) => q.id !== p.dejo && !w.poder(q));
    if (toma) { p.de = toma.id; p.dejo = 0; }
  }
}

/** Con el casco, rompe los bloques agrietados que tocaría al moverse. */
export function golpear(w: Mundo, j: Jugador, dx: number, dy: number): void {
  if (j.golpe || w.poder(j) !== 'romper') return;
  const c = { x: j.x + dx, y: j.y + dy, w: j.w, h: j.h }, quedan = w.grietas.filter((g) => !toca(c, g));
  if (quedan.length < w.grietas.length) { w.grietas = quedan; j.golpe = GOLPE; }
}

/** El escudo va delante de quien lo lleva. */
export function llevarEscudos(w: Mundo): void {
  for (const x of w.escudos) {
    const j = w.jugadores.find((q) => q.id === x.de);
    if (j) Object.assign(x, { x: j.dir > 0 ? j.x + j.w : j.x - 4, y: j.s > 0 ? j.y - 2 : j.y, w: 4, h: j.h + 2 });
  }
}

/** Cambia de tamaño si entra donde está. */
export function agrandar(w: Mundo, j: Jugador, a: Tamano): void {
  const { w: ancho, h } = TAMANOS[a];
  if (j.w === ancho) return;
  // En una rampa, al ensancharse, tiene que apoyar más arriba.
  for (let sube = 0; sube <= (w.rampas.length ? 8 : 0); sube++) for (const dx of [0, -4, 4, -8, 8]) {
    const c = { x: Math.round(cx(j) - ancho / 2) + dx, y: (j.s > 0 ? j.y + j.h - h : j.y) - sube, w: ancho, h };
    if (!ocupado(w, c, [j])) { Object.assign(j, c); return; }
  }
}

/** La tecla Acción, según las reglas y la situación: lanza a quien lleva, atrae a quien tiene enfrente o gira. */
export function accionar(w: Mundo, j: Jugador, cargado: boolean): void {
  const { mano, girar: gira } = w.reglas, lleva = mano ? w.jugadores.find((q) => q.en === j.id) : undefined;
  // Quien lleva a alguien y no lo puede lanzar no gira: apretó para otra cosa.
  if (lleva ? lanzar(w, j, lleva) : (mano && atraer(w, j)) || (gira && girar(w, j, cargado))) w.accionaron.push(j);
}

/** Lanza en línea recta a quien lleva guardado. Devuelve si había lugar. */
function lanzar(w: Mundo, j: Jugador, lleva: Jugador): boolean {
  const x = j.dir > 0 ? j.x + j.w : j.x - lleva.w, lejos = Math.round((w.reglas.mano! - 1) * T / DISPARO);
  if (ocupado(w, { x, y: j.y, w: lleva.w, h: lleva.h }, [lleva])) return false;
  Object.assign(lleva, { x, y: j.y, en: 0, vy: 0, restoX: 0, restoY: 0, dir: j.dir, envion: 0, tiro: j.dir * lejos });
  return true;
}

/** Guarda al compañero que tiene enfrente, si está al alcance y sin nada en el medio. Devuelve si pudo. */
function atraer(w: Mundo, j: Jugador): boolean {
  const alcance = w.reglas.mano!;
  const lejos = (q: Jugador) => (cx(q) - cx(j)) * j.dir;
  const [q] = w.presentes().filter((v) => v !== j && lejos(v) > 0 && lejos(v) <= alcance * T && Math.abs(cy(v) - cy(j)) < 12)
    .sort((a, b) => lejos(a) - lejos(b));
  if (!q || w.jugadores.some((v) => v.en === q.id)) return false;
  const x = Math.min(cx(j), cx(q));
  if (paredEn(w, { x, y: j.y + 4, w: Math.abs(cx(q) - cx(j)), h: 6 })) return false;
  q.en = j.id; q.tiro = 0; q.envion = 0; q.planea = false;
  return true;
}

/** Suelta a quien `j` llevaba guardado, justo donde está. */
export function soltarA(w: Mundo, j: Jugador): void {
  for (const q of w.jugadores) if (q.en === j.id) { q.en = 0; q.x = j.x; q.y = j.y; q.vy = 0; }
}

/** Regla `girar`: da vuelta su gravedad o la de todos. Devuelve si pudo. */
function girar(w: Mundo, j: Jugador, cargado: boolean): boolean {
  // Con alguien encima no se puede girar, igual que no se puede saltar. Dentro de una zona invertida, tampoco: ahí manda la zona.
  if (!j.piso || cargado || j.s < 0 !== j.vuelta) return false;
  const vuelta = !j.vuelta, todos = w.reglas.girar === 'todos';
  if (todos) w.volteado = vuelta;
  for (const q of todos ? w.jugadores : [j]) q.vuelta = vuelta;
  return true;
}
