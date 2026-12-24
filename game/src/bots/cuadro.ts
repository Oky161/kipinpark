// "Un tuki en cuadro": un personaje para todos con la cámara que avanza sola. Se corre lo más adelante posible, así una pausa se perdona, y mira dónde va a caer antes de saltar.
import { CAIDA_MAX, GRAVEDAD, LENTO, SALTO, VEL } from '../sim/constantes';
import type { Mundo } from '../sim/mundo';
import { alPortal, ir } from './andar';
import type { Hace } from './compartido';
import { DER, IZQ, SALTAR, T } from './equipo';

/** Hasta dónde se adelanta, contando desde el borde derecho del cuadro: pegado a él, el salto queda corto. */
const AIRE = 7 * T, CUADRO = 24 * T;
/** Con menos que esto hasta el borde de atrás ya no hay tiempo de esperar a un bicho. */
const APURO = 5 * T;
const hay = (m: Mundo, x: number, y: number): boolean => '#~'.includes(m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.');
/** ¿Termina bien si desde acá, subiendo a `vy`, sigue para `s`? Bien es caer en el piso o arriba de un bicho. `dx`: lo mismo, corrido unos píxeles. */
const cae = (m: Mundo, vy: number, s: number, dx: number): boolean => {
  const j = m.jugadores[0];
  let x = j.x + dx, { y } = j;
  for (let t = 1; t < 150 && y < m.alto; t++) {
    vy = Math.min(vy + GRAVEDAD, CAIDA_MAX);
    if (s && !hay(m, s > 0 ? x + j.w : x - 1, y + 1) && !hay(m, s > 0 ? x + j.w : x - 1, y + j.h - 1)) x += s * VEL;
    const pies = y + j.h, apoya = (q: number) => hay(m, x, q) || hay(m, x + j.w - 1, q);
    y += vy;
    const b = m.bichos.find((q) => { const bx = q.x + (q.dir * t) / LENTO; return x < bx + q.w && bx < x + j.w && y < q.y + q.h && q.y < y + j.h; });
    if (b) return vy > 0 && y + j.h - b.y <= 7;
    // Pegado adelante de uno tampoco: no da tiempo a saltarlo.
    if (vy > 0 && apoya(y + j.h)) return !apoya(pies - 1) && !m.bichos.some((q) => { const lejos = q.x + (q.dir * t) / LENTO - x; return lejos > 0 && lejos < 30 && Math.abs(q.y + q.h - y - j.h) < 8; });
  }
  return false;
};
/** Con aire a los dos lados: las teclas llegan cuando llegan. */
const caeBien = (m: Mundo, vy: number, s: number, aire = 4): boolean => [-aire, 0, aire].every((dx) => cae(m, vy, s, dx));
export const enCuadro: Hace = (m) => {
  // Con saltar siempre a la vista: apretarlo de a pulsos es cosa de cada uno.
  const j = m.jugadores[0], vista = Object.create(m, { tick: { value: m.tick | 1 } }) as Mundo, borde = m.camara() + CUADRO;
  if (j.dentro) return 0;
  // Primero la semilla que quedó atrás, en el arranque.
  if (m.semillas.some((s) => s.x < j.x) && j.piso) return IZQ;
  if (m.abierto && Math.abs(j.x - m.portal.x - 2) < 8) return alPortal(vista, j);
  if (m.abierto && j.x > m.portal.x) return ir(vista, j, -1);
  // En el aire sigue, salvo que así caiga mal y soltando no.
  if (!j.piso) {
    for (const aire of [4, 0]) for (const [s, tecla] of [[1, DER], [0, 0], [-1, IZQ]]) if (caeBien(m, j.vy, s, aire)) return tecla;
    return DER;
  }
  const b = m.bichos.find((q) => q.x > j.x && q.x - j.x < 70 && Math.abs(q.y - j.y) < 20), d = b ? b.x - j.x : 99, apura = j.x - m.camara() < APURO;
  if (borde < m.ancho && borde - j.x < AIRE && d > 40) return 0;
  // El que viene se pisa de más lejos que el que se va.
  if (b && d < (b.dir < 0 ? 34 : 24)) return DER | SALTAR;
  // Una pared se salta pegado a ella. Un pozo, recién con medio cuerpo afuera: saltando antes llega justo, y si alguien aprieta tarde no llega.
  const pies = j.y + j.h, pozo = !hay(m, j.x + 7, pies + 2) && !hay(m, j.x + 7, pies + T + 2);
  if (pozo && !apura && !caeBien(m, -SALTO, 1)) return 0;
  return DER | (pozo || hay(m, j.x + j.w + 2, pies - 2) ? SALTAR : 0);
};
