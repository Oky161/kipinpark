// Lo que se junta o se busca: portal, semillas, relojes, escudos, habilidades sueltas y banderines.
import { T } from '../../sim/mundo';
import type { Cuadro } from './cuadro';
import { ARBOL, pintarArbol, pintarBandera } from './piezas/fondo';

/** Árbol hueco: se ilumina cuando llega el farol. */
export function portal({ f, g, im, ahora, nivel: { mapa } }: Cuadro): void {
  const fila = mapa.findIndex((r) => r.includes('G'));
  // Los modos con puntaje no tienen portal.
  if (fila < 0) return;
  const x = mapa[fila].indexOf('G') * T, y = (fila - 1) * T;
  im.pieza(`arbol-${f.abierto}`, ARBOL.w, ARBOL.h, () => pintarArbol(f.abierto), x + ARBOL.x, y + ARBOL.y);
  if (!f.abierto) return;
  // Chispas que suben por el hueco.
  for (let i = 0; i < 6; i++) {
    const t = (ahora / 1400 + i / 6) % 1;
    g.fillStyle(i % 2 ? 0xffffff : 0xffd76a, 1 - t).fillRect(x + 2 + (i * 5) % 13, y + 30 - t * 34, 1.5, 1.5);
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
