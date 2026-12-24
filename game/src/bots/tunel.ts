// "Escudo a oscuras": uno va por la galería y sostiene la puerta; los demás van por el túnel, en fila atrás del escudo. Hacen el camino que la persona no toma.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, ir, pasar, pulso } from './andar';
import { pies, Propio } from './comun';
import { BAJAR, DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';

/** La boca del túnel, la puerta que se sostiene desde arriba, la que abre el otro botón y hasta dónde va el del escudo. */
const BOCA = 22.6 * T, PUERTA = 35 * T, SALIDA = 45 * T, FONDO = 54.3 * T;
const enGaleria = (q: Jugador) => pies(q) <= 7 * T + 2 && q.x > BOCA && q.x < SALIDA;
export const enTunel = (q: Jugador) => q.x > BOCA && !enGaleria(q);
const pozo = (m: Mundo, x: number) => m.nivel.mapa[11][Math.floor(x / T)] === '.';
/** En fila atrás del escudo, que lo lleva el primero. Cada pozo se salta recién frenado un tiro, y de a uno. */
const enFilaDelEscudo = (m: Mundo, j: Jugador, fila: Jugador[]): number => {
  const k = fila.indexOf(j), previo = fila[k - 1];
  if (j.x < BOCA) {
    if (previo && previo.x < 23.5 * T && (j.x < 18 * T || previo.x < j.x)) return pasar(m, j, 17 * T - (fila.slice(0, k).filter((q) => q.x < 18 * T).length - 1) * 14);
    // Quedó sobre el piso fino que lleva a la galería: ahí no se pasa.
    return pies(j) <= 8 * T && j.piso ? pulso(m, BAJAR) : pies(j) <= 9 * T && j.x > 20 * T ? DER : pasar(m, j, BOCA + T);
  }
  if (!j.piso) return DER;
  // Darse vuelta deja el frente sin cubrir.
  if (j.x >= FONDO - 1) return 0;
  if (!pozo(m, j.x + 13)) return previo && previo.x - j.x < 14 ? 0 : DER;
  if (previo ? previo.x - j.x < 58 || !previo.piso : m.tiros.some((t) => t.x > j.x && t.x - j.x < 40 * (1 + t.vel)) || m.jugadores.some((q) => q !== j && vivo(q) && enTunel(q) && !q.piso)) return 0;
  return DER | pulso(m, SALTAR);
};
/** Sube a la galería, sostiene el botón hasta que `pasaron` los de abajo y baja del otro lado cuando ya `cubren`. */
const porLaGaleria = (m: Mundo, j: Jugador, pasaron: boolean, cubren: boolean): number => {
  if (j.x < BOCA) {
    if (pies(j) > 9 * T || j.x < 20 * T) return pasar(m, j, BOCA);
    if (pies(j) === 9 * T && j.piso) return hacia(j, 20.5 * T) || pulso(m, SALTAR);
    return !j.piso && j.x < 21 * T && j.vy > 0 ? 0 : DER | pulso(m, SALTAR);
  }
  const x = !pasaron ? m.botones[0].x + 2 : m.compuertas.find((c) => c.canal === 'w')!.abierta && cubren ? SALIDA + 4 : 42 * T;
  return Math.abs(j.x - x) < 3 ? 0 : ir(m, j, j.x < x ? 1 : -1);
};
/** Lo que hacen todos una vez repartidos: `fila`, los del túnel en orden, con el del escudo adelante. */
export const cubiertos = (m: Mundo, j: Jugador, fila: Jugador[], galeria: boolean): number => {
  const [guia] = fila;
  if (galeria && j.x < SALIDA) return porLaGaleria(m, j, fila.length > 0 && fila.every((q) => q.x > PUERTA + T), !!guia && guia.x > 49 * T && fila.every((q) => q.x > SALIDA + 2 * T));
  // Bajó de la galería: se suma al final.
  if (galeria) { const [ultimo] = fila.slice(-1); return !j.piso ? hacia(j, SALIDA + 4) : ultimo.x - j.x > 14 || pies(j) < 11 * T ? DER : 0; }
  return enFilaDelEscudo(m, j, fila);
};
/** Primero el del escudo y después los demás, de adelante para atrás. */
export const filaDelTunel = (m: Mundo, quienes: Jugador[]): Jugador[] => {
  const de = m.escudos[0].de;
  return [...quienes].sort((p, q) => +(q.id === de) - +(p.id === de) || q.x - p.x || p.id - q.id);
};

export const escudoYGaleria: NonNullable<Propio['antes']> = (m, j, e: Equipo) => {
  if (m.canones[0].apagado && !m.tiros.length) return null;
  const gente = e.gente(m), suyos = e.suyos(m), escudo = m.jugadores.find((q) => vivo(q) && q.id === m.escudos[0].de);
  const era = gente.find((q) => q.id === e.tareas.get('galeria'));
  // Volvió para ir por abajo.
  if (era && enTunel(era) && !m.compuertas.find((c) => c.canal === 'w')!.abierta) e.tareas.delete('galeria');
  if (gente.some(enGaleria)) e.tareas.set('galeria', gente.find(enGaleria)!.id);
  const espera = (c: number) => e.seguir(m, j, 0, c * T, c * T), abajo = gente.some(enTunel), sube = e.tareas.get('galeria');
  // Nadie eligió por dónde ir. El escudo es de la persona, salvo que lo deje para ir por arriba.
  if (!abajo && sube === undefined) return espera(escudo ? 17 : 8);
  const dePersona = gente.some((q) => q.id === sube);
  if (!escudo) return dePersona && e.toma('escudo', j, [...suyos].sort((p, q) => q.x - p.x)) ? e.pasar(m, j, m.escudos[0].x) : j.x < 11 * T ? espera(8) : 0;
  // Va por arriba el de más atrás.
  if (!dePersona && !suyos.some((q) => q.id === sube)) {
    const [ultimo] = suyos.filter((q) => !enTunel(q) && q !== escudo).sort((p, q) => p.x - q.x || q.id - p.id);
    if (ultimo) e.tareas.set('galeria', ultimo.id);
  }
  const mio = e.tareas.get('galeria') === j.id, fila = filaDelTunel(m, m.jugadores.filter((q) => vivo(q) && q.id !== e.tareas.get('galeria') && (e.esBot(q) || enTunel(q))));
  if (j.piso && e.sobre(m, j) && j.x < 18 * T) return e.despejar(m, j);
  if (mio && j.x < 18 * T && fila.some((q) => e.esBot(q) && q.x < BOCA)) return espera(15);
  // La persona vuelve para atrás: le hace lugar.
  const empuja = e.empuja(m, j);
  if (!mio && j.piso && j.x > BOCA && empuja && empuja.x > j.x && !pozo(m, j.x - 5)) return IZQ;
  return cubiertos(m, j, fila, mio);
};
