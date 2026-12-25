// Cronómetros que se frenan pisando su botón, con la suma arriba de todo, y los botones que cambian de a poco el tamaño.
import { T } from '../../sim/mundo';
import type { Cuadro } from './cuadro';
import type { Suaves } from './marcas';
import { pintarBase, pintarMedida, pintarTapaDe, pintarVisor, TAPA } from './piezas/mecanismos';
import { CIFRA, COLORES, ColorNumero, hex } from './sprites';

/** Segundos y centésimas, siempre con dos cifras adelante. */
const reloj = (pasos: number) => { const c = Math.round(Math.max(0, pasos) * 100 / 60); return `${String(Math.floor(c / 100)).padStart(2, '0')},${String(c % 100).padStart(2, '0')}`; };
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
  const color: ColorNumero = q.estado === 2 ? 'azul' : q.estado === 1 ? 'rojo' : 'blanco', borde = q.estado === 2 ? '#7cc6ff' : q.estado === 1 ? '#ff4d6d' : '#8496b5';
  q.lista.forEach((r, i) => {
    const de = c.color(r.de), alto = suaves.ir(`cronometro${i}`, r.frenado ? 2 : TAPA);
    c.im.pieza(`tapa-de-${de}`, r.w - 4, TAPA, () => pintarTapaDe(de), r.x + 2, r.y + 4).setOrigin(0, 1).setScale(1, alto / TAPA);
    c.im.pieza('base-false-false', r.w + 2, 8, () => pintarBase(false, false), r.x - 1, r.y - 4);
    visor(c, reloj(r.t), r.x + r.w / 2, r.y - ALZA, r.frenado && !q.estado ? 'ocre' : color, hex(COLORES[de]), 1);
  });
  const x = c.nivel.mapa[0].length * T / 2, y = T * 2.2, k = 1.5, total = q.lista.reduce((t, r) => t + Math.max(0, r.t), 0);
  visor(c, reloj(total), x, y, color, borde, k);
  for (const lado of [-1, 1]) {
    cuenta(c, '<', x + lado * 40, y, color, k);
    cuenta(c, lado < 0 ? '00,00' : reloj(regla.margen * 60), x + lado * 76, y, color, k);
  }
}

export function medidas(c: Cuadro, suaves: Suaves): void {
  c.f.medidas?.forEach((m, i) => {
    const pisan = c.f.js.some((j) => !j.dentro && !j.muerto && j.piso && Math.abs(j.y + j.h - m.y - 4) < 2 && j.x < m.x + m.w && m.x < j.x + j.w);
    const alto = suaves.ir(`medida${i}`, pisan ? 0.5 : 1);
    c.im.pieza(`medida-${m.s}`, m.w, 9, () => pintarMedida(m.s), m.x, m.y + 4).setOrigin(0, 1).setScale(1, alto);
  });
}
