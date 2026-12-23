// Cuándo parpadea cada tuki y por dónde va el párpado. Sin pantalla: lo usan el juego y los menús.

export type Ojo = '' | 'medio' | 'casi' | 'cerrado';
/** El párpado baja, se queda y vuelve a subir: cada paso y cuánto dura, en ms. */
const PASOS: [Ojo, number][] = [['medio', 50], ['casi', 50], ['cerrado', 90], ['casi', 50], ['medio', 60]];
/** Entre un parpadeo y el siguiente, en ms: en el juego. */
export const ESPERA = { min: 4000, max: 10000 };
/** En el inicio y la sala es algo raro de ver. */
export const ESPERA_MENU = { min: 20000, max: 60000 };

export class Parpadeos {
  /** `t`: cuándo le toca o, si `va`, cuándo empezó. */
  private de = new Map<number, { t: number; va: boolean }>();

  constructor(private azar: () => number = Math.random, private espera = ESPERA) {}

  /** Cómo tiene el ojo. Sin `libre` no empieza ninguno: el que toca queda esperando. */
  ojo(id: number, libre: boolean, ahora: number): Ojo {
    let p = this.de.get(id);
    if (!p) this.de.set(id, p = this.proximo(ahora));
    if (!p.va) {
      if (!libre || ahora < p.t) return '';
      p.t = ahora; p.va = true;
    }
    let resta = ahora - p.t;
    for (const [ojo, dura] of PASOS) if ((resta -= dura) < 0) return ojo;
    this.de.set(id, this.proximo(ahora));
    return '';
  }

  /** Corta el que esté en curso y vuelve a sortear desde cero. */
  olvidar(id: number): void { this.de.delete(id); }
  limpiar(): void { this.de.clear(); }

  private proximo(ahora: number) {
    return { t: ahora + this.espera.min + this.azar() * (this.espera.max - this.espera.min), va: false };
  }
}
