// El ping de un invitado: cada tanto manda un número, el host lo devuelve igual y se mira cuánto tardó. Sin saber cómo viajan los mensajes.
import { leerEco } from './validacion';

/** Cuánto pesa cada medida nueva: una demora suelta no hace saltar el número. */
const PESO = 0.25;

export class Eco {
  private n = 0;
  /** Cuándo salió el que todavía no volvió; NaN si no hay ninguno en camino. */
  private salio = NaN;
  private suave = NaN;

  constructor(private mandar: (m: unknown) => void) {}

  /** Una vez por segundo. De a uno: van por el canal donde todo llega, así que el que tarda va a volver. */
  latido(ahora: number): void {
    if (!Number.isNaN(this.salio)) return;
    this.salio = ahora;
    this.mandar({ t: 'eco', n: ++this.n });
  }

  /** Lo que contestó el host; si no es el que se espera, no cuenta. */
  leer(m: unknown, ahora: number): void {
    if (Number.isNaN(this.salio) || leerEco(m) !== this.n) return;
    const tardo = ahora - this.salio;
    this.salio = NaN;
    this.suave = Number.isNaN(this.suave) ? tardo : this.suave + (tardo - this.suave) * PESO;
  }

  /** Ida y vuelta en ms, o null si todavía no se midió. Si el que está en camino ya tardó más, vale eso: un corte se ve mientras pasa. */
  ping(ahora: number): number | null {
    if (Number.isNaN(this.suave)) return null;
    const espera = ahora - this.salio;
    return espera > this.suave ? espera : this.suave;
  }
}
