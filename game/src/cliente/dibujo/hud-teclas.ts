// Las teclas que se reparten entre todos: una sola fila, con el color y la carita de quien maneja cada una.
import type { Foto } from '../../sim/mundo';
import { DER, IZQ, SALTAR } from '../../sim/teclas';
import { ACCIONES } from '../asignacion';
import { colorNombre, pintarEn, pintarMini, SIGNOS } from './sprites';

export const ALTO_TECLAS = 32;
const TINTA = '#1b1730';
/** Tapa y sombra: suelta, apretada pero faltan, y funcionando. */
const TAPAS = [['#ffffff', '#9fb0c8'], ['#ffd76a', '#d99a36'], ['#6fcf6a', '#3d8f56']];

interface Dueno { id: number; color: number; bot: boolean; ya: boolean }
export interface Tecla { signo: string; duenos: Dueno[]; estado: number; mia: boolean }

/** `quien`: el color de cada jugador y si es un bot. */
export function teclasDe(f: Foto, yo: number, quien: (id: number) => { color: number; bot: boolean }): Tecla[] {
  return ACCIONES.flatMap(({ id: signo, bit }) => {
    const duenos = f.mandos.filter((m) => m.b & bit).map((m) => ({ id: m.id, ...quien(m.id), ya: (m.ya & bit) > 0 }));
    // En el carro hace falta la mitad de los que manejan esa parte; en el personaje compartido alcanza con uno.
    const parte = f.vehiculo?.partes[[DER, IZQ, SALTAR].indexOf(bit)];
    return duenos.length ? [{ signo, duenos, estado: parte ?? (duenos.some((d) => d.ya) ? 2 : 0), mia: duenos.some((d) => d.id === yo) }] : [];
  });
}

export const anchoTecla = (t: Tecla): number => Math.max(21, t.duenos.length * 8 + 3);

export function pintarTecla(g: CanvasRenderingContext2D, t: Tecla, x: number): void {
  const w = anchoTecla(t), baja = t.estado ? 2 : 0, [tapa, sombra] = TAPAS[t.estado], y = 5 + baja;
  const r = (c: string, a: number, b: number, an: number, al: number) => { g.fillStyle = c; g.fillRect(x + a, b, an, al); };
  // Una flechita marca las propias.
  if (t.mia) for (let i = 0; i < 4; i++) { r(TINTA, w / 2 - 4.5 + i, i, 9 - i * 2, 1); if (i < 3) r('#ffd76a', w / 2 - 3.5 + i, i, 7 - i * 2, 1); }
  r(TINTA, 0, 5, w, ALTO_TECLAS - 5);
  // El borde, del color de quien la maneja; si son varios, un tramo cada uno.
  const n = t.duenos.length, tramo = (w - 2) / n;
  t.duenos.forEach((d, i) => { const a = Math.round(i * tramo), b = Math.round((i + 1) * tramo); r(colorNombre(d.color), 1 + a, y + 1, b - a, 16 - baja); });
  r(sombra, 3, y + 3, w - 6, 12 - baja); r(tapa, 3, y + 3, w - 6, 10);
  pintarEn(g, SIGNOS[t.signo], x + Math.floor((w - 7) / 2), y + 5);
  // Debajo, la carita de cada uno: si faltan, se apagan los que no aprietan.
  t.duenos.forEach((d, i) => {
    g.globalAlpha = t.estado === 1 && !d.ya ? 0.35 : 1;
    pintarMini(g, d.color, d.bot, x + Math.round((w - n * 8 + 1) / 2) + i * 8, ALTO_TECLAS - 9);
    g.globalAlpha = 1;
  });
}
