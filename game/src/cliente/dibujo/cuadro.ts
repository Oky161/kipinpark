// Lo que comparten la escena y las partes del dibujo.
import type Phaser from 'phaser';
import { ANCHO_VISTA, Foto, Nivel, T } from '../../sim/mundo';
import type { Imagenes } from './imagenes';

export const VISTA = { w: ANCHO_VISTA, h: 216 };
/** El mismo cuadro para todos: cambia la cantidad de píxeles reales, nunca cuánto nivel se ve. */
export function medidas(w: number, h: number): { w: number; h: number } {
  const k = Math.max(1, Math.min(w / VISTA.w, h / VISTA.h) * devicePixelRatio);
  return { w: Math.round(VISTA.w * k), h: Math.round(VISTA.h * k) };
}

/** Cuánto se prolongan hacia arriba las paredes que llegan al borde del mapa. */
export const FILAS_CIELO = 25;
export const CIELO = FILAS_CIELO * T;
/** Lo que toca el borde de arriba del mapa sigue: si no, parece que se puede pasar por encima. */
export const hastaElCielo = <C extends { y: number; h: number }>(c: C): C => (c.y ? c : { ...c, y: -CIELO, h: c.h + CIELO });

/** El sistema pide que nada tiemble ni destelle. */
export const menosMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Quien { nombre: string; color: number; bot?: true }
export type JugadorFoto = Foto['js'][number];

/** Todo lo que hace falta para dibujar un cuadro. Cada parte del dibujo es una función que lo recibe. */
export interface Cuadro {
  /** Las dos fotos entre las que se está: `a` es la de antes y `f`, la que vale. */
  a: Foto;
  f: Foto;
  /** Un valor entre las dos; si saltó lejos, el último. */
  mezcla(p: number, q: number): number;
  /** La hora de la partida, para lo que se mueve solo: en pausa no corre. */
  ahora: number;
  nivel: Nivel;
  yo: number;
  /** Quien se sigue: el propio o, si no está, el primero. */
  foco: JugadorFoto | undefined;
  im: Imagenes;
  /** Trazos sueltos, al nivel de las piezas, detrás del suelo y delante de todo. */
  g: Phaser.GameObjects.Graphics;
  detras: Phaser.GameObjects.Graphics;
  frente: Phaser.GameObjects.Graphics;
  /** Lo que muestra la cámara, en píxeles del juego. */
  camara: Phaser.Cameras.Scene2D.Camera;
  /** Color de cada jugador, por su número. Si manejan todos al mismo, el blanco. */
  color(id: number): number;
  /** El color que cada uno eligió en la sala, aunque manejen todos al mismo. */
  elegido(id: number): number;
  /** Con qué empieza el nombre de sus imágenes: `tuki3-nada`, o `robot3-nada` si es un bot; lo último es el tallo del nivel. */
  cuerpo(id: number): string;
}
