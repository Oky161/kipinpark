// Lo que se junta o se busca: portal, semillas, relojes, escudos, habilidades sueltas y banderines.
import { T } from '../../sim/mundo';
import type { Cuadro } from './cuadro';
import { cara, Suaves } from './marcas';
import { ARBOL, HOJA, hueco, MAX_HUECOS, pintarArbol, pintarBandera, pintarCartelSemilla, pintarHoja, pintarHueco, pintarRelleno, RELLENO } from './piezas/fondo';
import { TONOS } from './sprites';

/** Dónde está el portal: la casilla de su esquina de arriba. `null` en los modos con puntaje, que no tienen. */
export function lugarDelPortal(mapa: string[]): { x: number; y: number } | null {
  const fila = mapa.findIndex((r) => r.includes('G'));
  return fila < 0 ? null : { x: mapa[fila].indexOf('G') * T, y: (fila - 1) * T };
}

/** Árbol hueco: cerrado con un portón mientras falten semillas, oscuro después y encendido cuando llega el farol. */
export function portal(c: Cuadro, suaves: Suaves): void {
  const { f, g, im, ahora, nivel: { mapa } } = c, lugar = lugarDelPortal(mapa);
  if (!lugar) return;
  const { x, y } = lugar;
  im.pieza(`arbol-${f.abierto}`, ARBOL.w, ARBOL.h, () => pintarArbol(f.abierto), x + ARBOL.x, y + ARBOL.y);
  if (f.total) porton(c, x + ARBOL.x, y + ARBOL.y, suaves.ir('porton', f.semillas.length ? 0 : 1, 170));
  if (!f.abierto) return;
  // Chispas que suben por el hueco.
  for (let i = 0; i < 6; i++) {
    const t = (ahora / 1400 + i / 6) % 1;
    g.fillStyle(i % 2 ? 0xffffff : 0xffd76a, 1 - t).fillRect(x + 2 + (i * 5) % 13, y + 30 - t * 34, 1.5, 1.5);
  }
}

/** Las dos hojas, con un hueco por semilla que se llena al juntarla. `abre`: de 0, cerrado, a 1, contra los costados. */
function porton(c: Cuadro, x: number, y: number, abre: number): void {
  const { f, g, im, color } = c, ancho = 1 - 0.8 * abre;
  im.pieza('hoja', HOJA.w, HOJA.h, () => pintarHoja, x + HOJA.x, y + HOJA.y).setScale(ancho, 1);
  im.pieza('hoja', HOJA.w, HOJA.h, () => pintarHoja, x + HOJA.x + HOJA.w * (2 - ancho), y + HOJA.y, true).setScale(ancho, 1);
  if (abre > 0.03) { // al abrirse, chispas para los dos lados
    const medio = x + HOJA.x + HOJA.w;
    for (let i = 0; i < 8 && abre < 0.97; i++) {
      const lado = i % 2 ? 1 : -1, m = 2.5 * (1 - abre);
      g.fillStyle(i % 3 ? 0xffd76a : 0xff9f43, 1).fillRect(medio + lado * abre * (10 + i * 2) - m / 2, y + HOJA.y + 4 + i * 2.6 - 8 * abre, m, m);
    }
    return;
  }
  const medio = x + HOJA.x + HOJA.w, suyas = deCadaUno(c);
  // Las que tienen dueño no van en el portón: arriba del árbol, la cara de cada uno con sus semillas abajo. Apagada, le faltan.
  const cols = suyas.length > 4 ? Math.ceil(suyas.length / 2) : suyas.length;
  suyas.forEach(({ id, total: hay, faltan }, i) => {
    const fila = Math.floor(i / cols), son = Math.min(cols, suyas.length - fila * cols);
    const px = Math.round(medio + (i % cols - (son - 1) / 2) * 13), py = y - 16 - (Math.ceil(suyas.length / cols) - 1 - fila) * 15;
    cara(c, id, px, py, !faltan);
    for (let k = 0; k < hay; k++) {
      const w = hay > 3 ? 2 : 3, lleno = k < hay - faltan;
      g.fillStyle(0x1c1a2e, 0.55).fillRect(px + (k - (hay - 1) / 2) * (w + 1) - w / 2 - 0.5, py + 9, w + 1, 4);
      g.fillStyle(lleno ? TONOS[color(id)] : 0xf3f8f5, lleno ? 1 : 0.85).fillRect(px + (k - (hay - 1) / 2) * (w + 1) - w / 2, py + 9.5, w, 3);
    }
  });
  // Las de todos: un hueco por cada una.
  const total = f.total - suyas.reduce((t, s) => t + s.total, 0), van = total - f.semillas.filter((s) => !s.de).length;
  if (total > MAX_HUECOS) {
    // Son muchas para un hueco por cada una: el portón se llena de abajo hacia arriba, con un cartel en la copa que dice de qué. Solo se ve lleno cuando están todas.
    const llena = van ? Math.min(RELLENO - 1, Math.max(1, Math.round((RELLENO * van) / total))) + (van === total ? 1 : 0) : 0;
    im.pieza(`relleno-${llena}`, HOJA.w * 2, HOJA.h, () => pintarRelleno(llena), x + HOJA.x, y + HOJA.y);
    im.pieza('cartel-semilla', 14, 14, () => pintarCartelSemilla, medio - 7, y + 2);
    im.figura('semilla', medio - 4, y + 5);
    return;
  }
  for (let i = 0; i < total; i++) {
    const { x: dx, y: dy, w } = hueco(i, total);
    im.pieza(`hueco-${i < van}`, w, w, () => pintarHueco(i < van), medio + dx, y + HOJA.y + dy);
  }
}

/** Con semillas propias, cuántas tiene cada uno en el nivel y cuántas le faltan. El reparto es el de `armar.ts`: si sobran dueños, se vuelve a empezar por el primero. */
function deCadaUno({ f, nivel: { mapa, objetos } }: Cuadro): { id: number; total: number; faltan: number }[] {
  const total = new Map<number, number>();
  for (const [letra, o] of Object.entries(objetos)) if (o.tipo === 'semilla' && f.js.length) {
    const { id } = f.js[(o.dueno - 1) % f.js.length];
    total.set(id, (total.get(id) ?? 0) + mapa.reduce((t, fila) => t + fila.split(letra).length - 1, 0));
  }
  return f.js.flatMap(({ id }) => (total.has(id) ? [{ id, total: total.get(id)!, faltan: f.semillas.filter((s) => s.de === id).length }] : []));
}

export function semillas({ f, im, ahora, color }: Cuadro): void {
  f.semillas.forEach((s, i) => im.figura(s.de ? `semilla${color(s.de)}` : 'semilla', s.x, s.y + Math.round(Math.sin(ahora / 260 + i))));
}

export function relojes({ f, im, ahora }: Cuadro): void {
  for (const r of f.relojes) im.figura('reloj', r.x, r.y + Math.round(Math.sin(ahora / 260)));
}

/** Las que nadie lleva puestas. */
export function poderes({ f, im, ahora }: Cuadro): void {
  f.poderes.forEach((q, i) => { if (!q.de) im.figura(`poder-${q.da}`, q.x, q.y - 1 + Math.round(Math.sin(ahora / 260 + i))); });
}

/** Flotando o, si alguien lo lleva, adelante suyo. */
export function escudos({ a, f, mezcla, im, ahora }: Cuadro): void {
  for (const e of f.escudos) {
    const j = f.js.find((q) => q.id === e.de);
    if (!j) { im.figura('escudo', e.x + 1, e.y - 2 + Math.round(Math.sin(ahora / 260))); continue; }
    if (j.dentro || j.muerto || j.en) continue;
    const p = a.js.find((q) => q.id === j.id) ?? j;
    if (e.arriba) {
      // El mismo escudo, acostado sobre la cabeza.
      im.figura('escudo', mezcla(p.x, j.x) + j.w / 2, mezcla(p.y, j.y) + (j.s > 0 ? -2 : j.h + 2)).setOrigin(0.5).setAngle(j.s > 0 ? -90 : 90).setDepth(3);
      continue;
    }
    im.figura('escudo', mezcla(p.x, j.x) + (j.dir > 0 ? j.w - 1 : -4), mezcla(p.y, j.y) - (j.s > 0 ? 2 : 0), j.dir < 0).setFlipY(j.s < 0).setDepth(3);
  }
}

/** Puntos de control: encendido, y del color que elegiste, el banderín en el que te toca reaparecer. Cada uno ve el suyo. */
export const postasDe = (mapa: string[]) =>
  mapa.flatMap((fila, f) => [...fila].flatMap((c, k) => (c === '!' && mapa[f + 1]?.[k] !== '!' ? [{ x: k * T, y: f * T }] : []))).sort((a, b) => a.x - b.x);
export function banderines({ im, ahora, foco, yo, elegido }: Cuadro, postas: ReturnType<typeof postasDe>): void {
  postas.forEach((p, i) => {
    const color = foco?.posta === i ? elegido(yo) : -1, onda = Math.floor(ahora / 220) % 2;
    im.pieza(`bandera-${color}-${onda}`, T, 22, () => pintarBandera(color, onda), p.x, p.y - 6);
  });
}
