/** La hora de la partida: corre con la real y se frena en pausa, así todo lo del nivel se congela junto y sigue sin saltos. */
export class Reloj {
  private perdido = 0;
  /** Desde cuándo está frenado, en hora real; -1 si corre. */
  private desde = -1;

  constructor(private real: () => number = () => performance.now()) {}

  get frenado(): boolean { return this.desde >= 0; }
  ahora(): number { return (this.frenado ? this.desde : this.real()) - this.perdido; }
  frenar(si: boolean): void {
    if (si === this.frenado) return;
    if (si) this.desde = this.real(); else { this.perdido += this.real() - this.desde; this.desde = -1; }
  }
}
