// Cronómetros que se frenan pisando su botón, con la suma arriba de todo, y los botones que cambian de a poco el tamaño.
import { T } from '../../sim/mundo';
import type { Cuadro } from './cuadro';
import type { Suaves } from './marcas';
import { pintarBase, pintarSigno, pintarTapaDe, pintarTapaMedida, pintarVisor, TAPA } from './piezas/mecanismos';
import { CIFRA, COLORES, ColorNumero, hex } from './sprites';

/** Para abajo: el total es la suma de lo que se lee en cada reloj. */
const centesimas = (pasos: number) => Math.floor(Math.max(0, pasos) * 100 / 60);
const reloj = (pasos: number) => escribir(centesimas(pasos));
/** Segundos y centésimas, siempre con dos cifras adelante. */
const escribir = (c: number) => `${String(Math.floor(c / 100)).padStart(2, '0')},${String(c % 100).padStart(2, '0')}`;
/** Cuánto más arriba del botón va su reloj: alcanza para uno que salta. */
const ALZA = 50;

function cuenta(c: Cuadro, texto: string, x: number, y: number, color: ColorNumero, k: number): void {
  const paso = (CIFRA - 1) * k;
  [...texto].forEach((q, i) => c.im.figura(`n${q}-${color}`, x + (i - texto.length / 2) * paso, y - 4.5 * k).setScale(k).setDepth(1.2));
}
function visor(c: Cuadro, texto: string, x: number, y: number, color: ColorNumero, borde: string, k: number): void {
  const w = Math.round(texto.length * (CIFRA - 1) * k + 8), h = Math.round(9 * k + 6);
  c.im.pieza(`visor-${borde}`, w, h, () => pintarVisor(borde), Math.round(x - w / 2), Math.round(y - h / 2));
  cuenta(c, texto, x, y, color, k);
}

export function cronometros(c: Cuadro, suaves: Suaves): void {
  const q = c.f.cronometros, regla = c.nivel.reglas?.cronometros;
  if (!q || !regla) return;
  // En rojo va solo el que falló; el total, si fallaron todos.
  const todos = q.estado === 1 && q.lista.every((r) => r.mal);
  const color: ColorNumero = q.estado === 2 ? 'azul' : todos ? 'rojo' : 'blanco', borde = q.estado === 2 ? '#7cc6ff' : todos ? '#ff4d6d' : '#8496b5';
  q.lista.forEach((r, i) => {
    const de = c.color(r.de), alto = suaves.ir(`cronometro${i}`, r.frenado ? 2 : TAPA);
    c.im.pieza(`tapa-de-${de}`, r.w - 4, TAPA, () => pintarTapaDe(de), r.x + 2, r.y + 4).setOrigin(0, 1).setScale(1, alto / TAPA);
    c.im.pieza('base-false-false', r.w + 2, 8, () => pintarBase(false, false), r.x - 1, r.y - 4);
    visor(c, reloj(r.t), r.x + r.w / 2, r.y - ALZA, q.estado === 1 && r.mal ? 'rojo' : r.frenado && !q.estado ? 'ocre' : color, hex(COLORES[de]), 1);
  });
  const x = c.nivel.mapa[0].length * T / 2, y = T * 2.2, k = 1.5, total = q.lista.reduce((t, r) => t + centesimas(r.t), 0);
  visor(c, escribir(total), x, y, color, borde, k);
  for (const lado of [-1, 1]) {
    cuenta(c, '<', x + lado * 40, y, color, k);
    cuenta(c, lado < 0 ? '00,00' : reloj(regla.margen * 60), x + lado * 76, y, color, k);
  }
}

export function medidas(c: Cuadro, suaves: Suaves): void {
  c.f.medidas?.forEach((m, i) => {
    const alto = suaves.ir(`medida${i}`, m.de ? 2 : TAPA);
    c.im.pieza(`tapa-medida-${m.s}`, m.w - 4, TAPA, () => pintarTapaMedida(m.s), m.x + 2, m.y + 4).setOrigin(0, 1).setScale(1, alto / TAPA);
    c.im.pieza('base-false-false', m.w + 2, 8, () => pintarBase(false, false), m.x - 1, m.y - 4);
    c.im.pieza(`signo-${m.s}`, 10, 10, () => pintarSigno(m.s), m.x + m.w / 2 - 5, m.y - 24);
  });
}
