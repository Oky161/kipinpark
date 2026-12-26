// Las reglas del nivel: reparto de teclas, relojes, cómo se pierde, cómo se gana y los puntajes.
import { AVISO, GRACIA, NIEBLA_ESPERA, PERSIGUE, T } from '../constantes';
import { cx, toca } from '../geometria';
import { escalar, luzDe, turnoDe } from '../nivel';
import { DER, IZQ, SALTAR } from '../teclas';
import { sinPelotas } from './fronton';
import { delDuenio } from './relevo';
import { seMueve, topeEnergia } from './ruido';
import type { Mundo } from '../mundo';
import type { Jugador } from '../tipos';

/** Las teclas que valen para cada personaje: con control compartido se juntan, y con turnos solo cuentan las del grupo que juega. */
export function repartir(w: Mundo, entradas: Map<number, number>): Map<number, number> {
  if (w.reglas.compartido) {
    for (const m of w.mandos) m.ya = (entradas.get(m.id) ?? 0) & m.b;
    // Una tecla de varios anda cuando la aprietan todos los que la tienen.
    const juntas = w.mandos.reduce((e, m) => e & ~(m.b & ~m.ya), w.mandos.reduce((e, m) => e | m.ya, 0));
    entradas = new Map([[w.jugadores[0].id, w.relevo ? delDuenio(w) : juntas]]);
  }
  if (!w.reglas.turnos) return entradas;
  return new Map(w.jugadores.map((j) => [j.id, leToca(w, j) ? entradas.get(j.id) ?? 0 : 0]));
}

/** Con `turnos`, los que se pueden mover ahora. */
export function leToca(w: Mundo, j: Jugador): boolean {
  const t = w.reglas.turnos;
  if (!t) return true;
  const { de, grupo } = turnoDe(t, w.jugadores.length, w.tick);
  return Math.floor(w.jugadores.indexOf(j) / de) === grupo;
}

/** ¿La lámpara sigue escondida? */
export const oculto = (w: Mundo): boolean => !!w.reglas.sinLampara || (!!w.reglas.escondido && w.semillas.length > 0) || (!!w.reglas.fronton && w.ladrillos.length > 0) || (w.cronometros.length > 0 && !w.acertaron);

/** Segundos que quedan, con lo que sumaron los relojes. */
export const resta = (w: Mundo): number => (w.reglas.tiempo ?? 0) + w.extra - w.tick / 60;

/** Semáforo: 0 verde, 1 por cambiar, 2 rojo. */
export function senal(w: Mundo): number {
  const s = w.reglas.semaforo;
  if (!s) return -1;
  const { rojo, queda } = luzDe(s, w.tick);
  return rojo ? 2 : queda <= (s.aviso ? s.aviso * 60 : AVISO) ? 1 : 0;
}

/** Borde de la niebla. Se detiene antes del portal. */
export function niebla(w: Mundo): number {
  const v = w.reglas.niebla;
  if (!v) return -1;
  if (v === 'persigue') return Math.floor(w.acecho);
  return Math.min(Math.floor(Math.max(0, w.tick - NIEBLA_ESPERA) * v * T / 60), w.portal.x - 4 * T);
}

/** Adelanta a la niebla que persigue, según lo lejos que esté del último. */
function perseguir(w: Mundo): void {
  const js = w.presentes();
  if (w.reglas.niebla !== 'persigue' || w.tick < NIEBLA_ESPERA || !js.length) return;
  const { cerca, lejos, lento, rapido } = PERSIGUE;
  const k = Math.max(0, Math.min(1, ((Math.min(...js.map(cx)) - w.acecho) / T - cerca) / (lejos - cerca)));
  w.acecho = Math.min(w.acecho + (lento + (rapido - lento) * k) * T / 60, w.portal.x - 4 * T);
}

/** Una caja también aprieta los botones prohibidos. */
export const prohibidoApretado = (w: Mundo): boolean => w.prohibidos.some((p) => w.bloques.some((b) => toca(p, b)));

/** Al final de cada paso: ¿se ganó, se perdió o terminó el duelo? */
export function terminar(w: Mundo): void {
  perseguir(w);
  if (w.reglas.sinLampara && !w.semillas.length) w.abierto = true;
  if (w.reglas.duelo) competir(w);
  else if (w.jugadores.every((j) => j.dentro)) w.fase = 'victoria';
  else if (reglasRotas(w)) w.fase = 'derrota';
}

/** ¿Moverse ahora hace perder? Al ponerse en rojo hay un momento de gracia. */
export function castiga(w: Mundo): boolean {
  const s = w.reglas.semaforo;
  if (!s) return false;
  const { rojo, va } = luzDe(s, w.tick);
  return rojo && va > GRACIA;
}

/** ¿Alguna regla del nivel hizo perder al equipo? */
function reglasRotas(w: Mundo): boolean {
  const { energia } = w.reglas;
  const activos = w.presentes();
  const caen = (js: Jugador[]) => { js.forEach((j) => { j.muerto = 1; }); return js.length > 0; };
  if (w.reglas.tiempo && resta(w) <= 0) return caen(w.jugadores.filter((j) => !j.dentro));
  if (energia && w.gasto >= topeEnergia(w)) return caen(w.reglas.recarga ? activos.filter((j) => seMueve(w, j)) : activos);
  if (w.dormido?.despierto && caen(activos.filter((j) => toca(j, w.dormido!)))) return true;
  // También cuenta para quien va guardado por otro o espera reaparecer.
  if (w.reglas.relojes && caen(w.jugadores.filter((j) => !j.dentro && j.queda <= 0))) return true;
  const borde = niebla(w);
  if (borde > 0 && caen(activos.filter((j) => cx(j) < borde))) return true;
  if (sinPelotas(w)) return true;
  if (!castiga(w)) return false;
  // Acción cuenta solo si movió a alguien. A quien venía lanzado desde el verde no se lo castiga, salvo con `todo`.
  const llevado = (j: Jugador) => { const a = w.antes.get(j.id); return !!a && (a.x !== j.x || a.y !== j.y); };
  return caen(activos.filter((j) => llevado(j) || w.teclas(j) & (IZQ | DER | SALTAR) || w.accionaron.includes(j)));
}

/** Puntaje de los duelos y cuándo terminan. */
function competir(w: Mundo): void {
  const { duelo, tiempo = 0 } = w.reglas;
  const vivos = w.jugadores.filter((j) => !j.muerto);
  let fin = tiempo > 0 && resta(w) <= 0;
  if (duelo === 'ultimo') {
    for (const j of vivos) w.marcador.set(j.id, w.puntos);
    fin = vivos.length <= 1;
  } else if (duelo === 'territorio') for (const j of w.jugadores) w.marcador.set(j.id, [...w.pintadas.values()].filter((d) => d === j.id).length);
  else if (duelo === 'altura') for (const j of vivos) w.marcador.set(j.id, Math.max(0, Math.round((w.alto - T - j.y - j.h) / T)));
  else if (duelo === 'reloj') fin = w.tick > (tiempo + 3) * 60 || [...w.marcador.values()].every((p) => p >= 0);
  if (!fin) return;
  w.fase = 'fin';
  const ps = [...w.marcador].filter(([, p]) => p >= 0);
  const mejor = duelo === 'reloj' ? Math.min(...ps.map(([, p]) => p)) : Math.max(...ps.map(([, p]) => p));
  w.ganan = duelo === 'ultimo' && vivos.length ? vivos.map((j) => j.id) : ps.filter(([, p]) => p === mejor).map(([id]) => id);
}

/** Con piezas que se encastran no corre nada de la física de los personajes. Dice si el paso termina acá: con bocas, completadas las filas, siguen ellos hasta la puerta. */
export function encastrar(w: Mundo): boolean {
  const e = w.encastre!, { meta, bocas } = w.reglas.encastre!;
  if (w.abierto) return false;
  e.paso(w.entradas);
  if (!meta) w.puntos = e.filas;
  if (meta && e.filas >= meta) {
    if (bocas) w.abierto = true; else w.fase = 'victoria';
  }
  else if (e.lleno || (w.reglas.tiempo && resta(w) <= 0)) w.fase = w.nivel.modo ? 'fin' : 'derrota';
  return true;
}
