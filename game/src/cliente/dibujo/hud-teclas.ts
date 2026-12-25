// Las teclas que se reparten entre todos: una sola fila, con el color y la carita de quien maneja cada una.
import type { Foto } from '../../sim/mundo';
import { DER, IZQ, SALTAR } from '../../sim/teclas';
import { ACCIONES } from '../asignacion';
import { lienzoTexto } from './fuente';
import { colorNombre, mezclar, pintarEn, pintarMini, SIGNOS } from './sprites';

export const ALTO_TECLAS = 32;
const TINTA = '#1b1730';
/** Tapa y sombra: suelta, apretada pero faltan, y funcionando. */
const TAPAS = [['#ffffff', '#9fb0c8'], ['#ffd76a', '#d99a36'], ['#6fcf6a', '#3d8f56']];

interface Dueno { id: number; color: number; bot: boolean; ya: boolean }
export interface Tecla { signo: string; duenos: Dueno[]; estado: number; mia: boolean }

/** `quien`: el color de cada jugador y si es un bot. */
export function teclasDe(f: Foto, yo: number, quien: (id: number) => { color: number; bot: boolean }): Tecla[] {
  // Si pasa de mano en mano, en vez de las teclas va la ronda, con quien lo tiene encendido.
  if (f.relevo) {
    const duenos = f.mandos.map((m) => ({ id: m.id, ...quien(m.id), ya: m.id === f.relevo!.de })), mia = f.relevo.de === yo;
    return [{ signo: 'saltar', duenos, estado: mia ? 2 : 0, mia }];
  }
  return ACCIONES.flatMap(({ id: signo, bit }) => {
    const duenos = f.mandos.filter((m) => m.b & bit).map((m) => ({ id: m.id, ...quien(m.id), ya: (m.ya & bit) > 0 }));
    // En el carro hace falta la mitad de los que manejan esa parte; en el personaje compartido, todos los que la tienen.
    const parte = f.vehiculo?.partes[[DER, IZQ, SALTAR].indexOf(bit)];
    return duenos.length ? [{ signo, duenos, estado: parte ?? (duenos.every((d) => d.ya) ? 2 : duenos.some((d) => d.ya) ? 1 : 0), mia: duenos.some((d) => d.id === yo) }] : [];
  });
}

/** Acción no tiene un dibujo que se entienda solo: va el nombre de la tecla que eligió cada uno. */
const letra = (t: Tecla, nombre: string) => (t.signo === 'accion' ? lienzoTexto(nombre, TINTA, 'transparent', 1) : null);
export const anchoTecla = (t: Tecla, nombre: string): number => Math.max(21, t.duenos.length * 8 + 3, (letra(t, nombre)?.width ?? 0) + 8);

/** `nombre`: cómo se llama esa tecla en este teclado. */
export function pintarTecla(g: CanvasRenderingContext2D, t: Tecla, x: number, nombre: string): void {
  const w = anchoTecla(t, nombre), dice = letra(t, nombre), baja = t.estado ? 2 : 0, [tapa, sombra] = TAPAS[t.estado], y = 5 + baja;
  const r = (c: string, a: number, b: number, an: number, al: number) => { g.fillStyle = c; g.fillRect(x + a, b, an, al); };
  // Una flechita marca las propias.
  if (t.mia) for (let i = 0; i < 4; i++) { r(TINTA, w / 2 - 4.5 + i, i, 9 - i * 2, 1); if (i < 3) r('#ffd76a', w / 2 - 3.5 + i, i, 7 - i * 2, 1); }
  r(TINTA, 0, 5, w, ALTO_TECLAS - 5);
  // El borde, del color de quien la maneja; si son varios, un tramo cada uno.
  const n = t.duenos.length, tramo = (w - 2) / n;
  t.duenos.forEach((d, i) => { const a = Math.round(i * tramo), b = Math.round((i + 1) * tramo); r(colorNombre(d.color), 1 + a, y + 1, b - a, 16 - baja); });
  r(sombra, 3, y + 3, w - 6, 12 - baja); r(tapa, 3, y + 3, w - 6, 10);
  // Si es de varios, también la tapa se parte: cada uno ve su pedazo.
  if (n > 1 && !t.estado) t.duenos.forEach((d, i) => { const a = Math.max(3, 1 + Math.round(i * tramo)), b = Math.min(w - 3, 1 + Math.round((i + 1) * tramo)); r(mezclar(colorNombre(d.color), '#ffffff', 0.55), a, y + 3, b - a, 10); });
  if (dice) g.drawImage(dice, x + Math.round((w - dice.width) / 2), y + 3); else pintarEn(g, SIGNOS[t.signo], x + Math.floor((w - 7) / 2), y + 5);
  // Debajo, la carita de cada uno. Mientras alguno aprieta se apagan los que no: así se ve quién la está usando.
  t.duenos.forEach((d, i) => {
    g.globalAlpha = t.duenos.some((q) => q.ya) && !d.ya ? 0.35 : 1;
    pintarMini(g, d.color, d.bot, x + Math.round((w - n * 8 + 1) / 2) + i * 8, ALTO_TECLAS - 9);
    g.globalAlpha = 1;
  });
}
