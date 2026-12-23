// Lo que se junta o se busca: portal, semillas, relojes, escudos, habilidades sueltas y banderines.
import { T } from '../../sim/mundo';
import type { Cuadro } from './cuadro';
import { barra, Suaves } from './marcas';
import { ARBOL, HOJA, hueco, MAX_HUECOS, pintarArbol, pintarBandera, pintarHoja, pintarHueco } from './piezas/fondo';
import { hex, TONOS } from './sprites';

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
  const van = f.total - f.semillas.length, medio = x + HOJA.x + HOJA.w;
  if (f.total > MAX_HUECOS) { barra(c, medio, y + HOJA.y + 12, van / f.total, 0xff9f43, 18); return; }
  for (let i = 0; i < f.total; i++) {
    const { x: dx, y: dy, w } = hueco(i, f.total), de = f.semillas[i - van]?.de, tono = de ? color(de) : -1;
    im.pieza(`hueco-${i < van}-${tono}`, w, w, () => pintarHueco(i < van, tono < 0 ? undefined : hex(TONOS[tono])), medio + dx, y + HOJA.y + dy);
  }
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
