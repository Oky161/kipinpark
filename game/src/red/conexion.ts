import type { Sala } from './sala';
import type { Gesto } from './gestos';
import type { Paquete } from './host';

export interface Eventos {
  sala(s: Sala): void;
  paquete(p: Paquete): void;
  teclas(id: number, b: number): void;
  pausa(id: number): void;
  /** Otro mandó un gesto de la rueda o señaló un punto. */
  gesto(id: number, g: Gesto): void;
  fin(motivo: string): void;
}
export interface Conexion { teclas(b: number): void; color(c: number): void; pausa(): void; gesto(g: Gesto): void; elegir(n: number): void; publicar(p: Paquete): void; cerrar(): void;
  /** Ida y vuelta hasta el host, en ms; null si todavía no se midió o si el host es uno mismo. */
  ping(): number | null;
  /** Solo hacen algo para el host. */
  agregarBot(): void; sacar(id: number): void }

/** Una forma de conectarse: directa (p2p.ts) o por túnel (tunel.ts). */
export interface Transporte {
  crear(nombre: string, ev: Eventos): Conexion;
  entrar(codigo: string, nombre: string, niveles: number, ev: Eventos): Conexion;
}

export const COLA_MAX = 64 * 1024;
export const ESPERA = 15000;
export const SILENCIO = 12000;
