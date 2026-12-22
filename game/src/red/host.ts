// Corre solo en el navegador del host: simula y publica fotos del mundo.
import { Mundo, Nivel, Foto } from '../sim/mundo';

export type Paquete = { k: 'nivel'; n: number } | { k: 'foto'; f: Foto } | { k: 'espera' };

const PASO = 1000 / 60;
const PAUSA_FIN = 1500;

export class Host {
  private mundo: Mundo | null = null;
  private entradas = new Map<number, number>();
  private ids: number[] = [];
  private n = 0;
  private resto = 0;
  private antes = performance.now();
  private finEn = 0;
  private reloj: Worker;

  constructor(private niveles: Nivel[], private publicar: (p: Paquete) => void) {
    // El reloj va en un Worker para que no se frene si el host cambia de pestaña.
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${PASO})`], { type: 'text/javascript' }));
    this.reloj = new Worker(url);
    URL.revokeObjectURL(url);
    this.reloj.onmessage = () => this.latido();
  }

  get jugando(): boolean { return !!this.mundo; }
  tecla(id: number, b: number): void { this.entradas.set(id, b); }
  cerrar(): void { this.reloj.terminate(); }

  /** Cualquier cambio de gente reinicia el nivel, readaptado a los que están. */
  gente(ids: number[]): void {
    const cambio = ids.join() !== this.ids.join();
    this.ids = ids;
    for (const id of this.entradas.keys()) if (!ids.includes(id)) this.entradas.delete(id);
    if (!cambio || !this.mundo) return;
    if (ids.length < 2) this.esperar(); else this.empezar(this.n);
  }

  empezar(n: number): void {
    if (this.ids.length < 2 || !this.niveles[n]) return;
    this.n = n;
    this.mundo = new Mundo(this.niveles[n], [...this.ids].sort((a, b) => a - b));
    this.finEn = 0;
    this.publicar({ k: 'nivel', n });
    this.publicar({ k: 'foto', f: this.mundo.foto() });
  }

  reiniciar(): void { if (this.mundo) this.empezar(this.n); }
  esperar(): void { this.mundo = null; this.publicar({ k: 'espera' }); }

  private latido(): void {
    const ahora = performance.now();
    this.resto = Math.min(this.resto + ahora - this.antes, PASO * 10);
    this.antes = ahora;
    const m = this.mundo;
    if (!m) { this.resto = 0; return; }
    let publicar = false;
    for (; this.resto >= PASO; this.resto -= PASO) {
      m.paso(this.entradas);
      publicar = publicar || m.tick % 2 === 0 || m.fase !== 'jugando';
    }
    if (m.fase === 'jugando') { if (publicar) this.publicar({ k: 'foto', f: m.foto() }); return; }
    if (!this.finEn) { this.finEn = ahora + PAUSA_FIN; this.publicar({ k: 'foto', f: m.foto() }); }
    else if (ahora >= this.finEn) {
      if (m.fase === 'derrota') this.empezar(this.n);
      else if (this.n + 1 < this.niveles.length) this.empezar(this.n + 1);
      else this.esperar();
    }
  }
}
