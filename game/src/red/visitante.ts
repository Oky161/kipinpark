// Lado del invitado con dos canales: por cuál sale cada cosa y qué se repite. Sin saber cómo viajan los mensajes.
import { CALLADO, CanalRapido } from './anfitrion';
import type { Paquete } from './host';
import { Lector } from './lector';
import { MAX_CAMBIOS, esObjeto } from './validacion';

/** Cada cuánto, en ms, se repiten las teclas que el host todavía no confirmó. */
export const REPETIR = 25;
/** Cuántas veces se repiten por el canal rápido antes de asegurarlas por el confiable. */
const VECES = 10;
/** Cada cuántas fotos se confirma la última. */
const CONFIRMAR = 3;

export class Visitante {
  private lector: Lector;
  private rapidoVisto = -Infinity;
  /** Cambios de teclas sin confirmar, en orden, y el número del último. */
  private cambios: number[] = [];
  private s = 0;
  private veces = 0;
  private avisada = 0;

  constructor(niveles: number, private confiable: (m: unknown) => void, private rapido: CanalRapido) {
    this.lector = new Lector(niveles, () => confiable({ t: 'entera' }));
  }

  /** Lo que mandó el host para la partida, por cualquiera de los dos canales. */
  leer(d: unknown): Paquete | null {
    if (esObjeto(d) && Number.isInteger(d.s)) this.confirmar(d.s);
    const p = this.lector.leer(d);
    // La primera se confirma enseguida: hasta entonces el host manda fotos enteras.
    if (this.lector.ultima >= this.avisada + CONFIRMAR || (p?.k === 'foto' && (d as any).k === 'foto')) this.avisar();
    return p;
  }

  /** Llegó algo por el canal rápido: anda. */
  llegoRapido(ahora: number): void { this.rapidoVisto = ahora; }

  teclas(b: number, ahora: number): void {
    this.s++;
    this.cambios.push(b);
    if (!this.rapido.abierto() || ahora - this.rapidoVisto >= CALLADO || this.cambios.length >= MAX_CAMBIOS) this.asegurar(); else this.avisar();
  }

  /** Cada `REPETIR` ms. */
  repetir(): void {
    if (!this.cambios.length) return;
    if (++this.veces >= VECES) this.asegurar(); else this.avisar();
  }

  /** Una vez por segundo: así el host sabe que el canal rápido anda. */
  latido(): void { this.avisar(); }

  private avisar(): void {
    if (!this.rapido.abierto()) return;
    this.avisada = this.lector.ultima;
    this.rapido.enviar({ t: 'va', f: this.avisada, s: this.s, b: this.cambios });
  }

  /** Por el confiable llegan seguro. Si alguno ya había llegado, el host lo reconoce por el número. */
  private asegurar(): void {
    this.confiable({ t: 'teclas', s: this.s, b: this.cambios });
    this.cambios = [];
    this.veces = 0;
  }

  private confirmar(s: number): void {
    const quedan = Math.max(0, this.s - s);
    if (quedan >= this.cambios.length) return;
    this.cambios = quedan ? this.cambios.slice(-quedan) : [];
    this.veces = 0;
  }
}
