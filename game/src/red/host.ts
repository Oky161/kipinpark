// Corre solo en el navegador del host: simula y publica fotos del mundo.
import { Desde, Mundo, Nivel, Foto } from '../sim/mundo';
import { Cerebro, sabenJugar } from '../bots/cerebro';
import { ColaTeclas } from './cola';

export type Paquete = { k: 'nivel'; n: number } | { k: 'foto'; f: Foto } | { k: 'espera' } | { k: 'pausa'; de: number };

const PASO = 1000 / 60;
/** Cada cuánto se mira el reloj, en ms: más seguido que un paso, para que cada foto salga apenas toca. */
const LATIDO = 4;
const PAUSA_FIN = 1500;
/** Al ganar se leen el tiempo y la medalla. */
const PAUSA_VICTORIA = 3000;
const PAUSA_PUNTAJE = 5000;

export class Host {
  private mundo: Mundo | null = null;
  private teclas = new ColaTeclas();
  private ids: number[] = [];
  private bots: number[] = [];
  /** Decide las teclas de los bots. Uno nuevo por intento. */
  private cerebro: Cerebro | null = null;
  private n = 0;
  /** Las teclas que tuvo cada uno en el último intento. */
  private reparto = new Map<number, number>();
  private resto = 0;
  private antes = performance.now();
  private finEn = 0;
  /** Quién pausó; 0 si la partida corre. */
  private pausa = 0;
  private reloj: Worker;

  constructor(private niveles: Nivel[], private publicar: (p: Paquete) => void) {
    // El reloj va en un Worker para que no se frene si el host cambia de pestaña.
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${LATIDO})`], { type: 'text/javascript' }));
    this.reloj = new Worker(url);
    URL.revokeObjectURL(url);
    this.reloj.onmessage = () => this.latido();
  }

  get jugando(): boolean { return !!this.mundo; }
  tecla(id: number, b: number): void { this.teclas.poner(id, b); }
  cerrar(): void { this.reloj.terminate(); }

  /** Cualquiera pausa y cualquiera reanuda, para todos. */
  pausar(id: number): void {
    if (this.mundo?.fase !== 'jugando') return;
    this.pausa = this.pausa ? 0 : id;
    this.publicar({ k: 'pausa', de: this.pausa });
  }

  /** Cualquier cambio de gente reinicia el nivel, readaptado a los que están. */
  gente(ids: number[], bots: number[] = []): void {
    const cambio = ids.join() !== this.ids.join() || bots.join() !== this.bots.join();
    this.ids = ids; this.bots = bots;
    this.teclas.dejar(ids);
    if (!cambio || !this.mundo) return;
    if (ids.length < 2 || !this.sirve(this.n)) this.esperar(); else this.empezar(this.n);
  }

  /** Con bots, solo los niveles que saben jugar. */
  private sirve(n: number): boolean { return !this.bots.length || sabenJugar(this.niveles[n].id); }
  /** El que sigue en la campaña o, desde un piloto, entre los pilotos; -1 si no hay más. */
  private proximo(): number { return this.niveles.findIndex((q, i) => i > this.n && !q.modo && !q.piloto === !this.niveles[this.n].piloto && this.sirve(i)); }

  /** `desde`: la fase del jefe a la que se vuelve; si falta, desde el principio. */
  empezar(n: number, desde?: Desde): void {
    if (this.ids.length < 2 || !this.niveles[n] || !this.sirve(n)) return;
    this.n = n;
    this.mundo = this.armar(this.niveles[n], desde);
    this.cerebro = this.bots.length ? new Cerebro(this.niveles[n].id, this.bots) : null;
    this.finEn = 0;
    this.pausa = 0;
    this.publicar({ k: 'nivel', n });
    this.publicar({ k: 'foto', f: this.mundo.foto() });
  }

  /** Si las teclas se reparten, prueba varios sorteos y se queda con el que menos le repite a cada uno lo del intento anterior. */
  private armar(nivel: Nivel, desde?: Desde): Mundo {
    const ids = [...this.ids].sort((a, b) => a - b), nuevo = () => new Mundo(nivel, ids, Math.floor(Math.random() * 2 ** 31), desde);
    const repite = (m: Mundo) => ids.filter((id) => m.reparto.get(id) === this.reparto.get(id)).length;
    let m = nuevo();
    for (let i = 0; i < 20 && m.reparto.size && repite(m); i++) { const otro = nuevo(); if (repite(otro) < repite(m)) m = otro; }
    this.reparto = m.reparto;
    return m;
  }

  reiniciar(): void { if (this.mundo) this.empezar(this.n); }
  esperar(): void { this.mundo = null; this.publicar({ k: 'espera' }); }

  private latido(): void {
    const ahora = performance.now();
    this.resto = Math.min(this.resto + ahora - this.antes, PASO * 10);
    this.antes = ahora;
    const m = this.mundo;
    if (!m || this.pausa) { this.resto = 0; this.teclas.avanzar(); return; }
    let publicar = false;
    for (; this.resto >= PASO; this.resto -= PASO) {
      const teclas = this.teclas.avanzar();
      m.paso(this.cerebro ? new Map([...teclas, ...this.cerebro.pensar(m, teclas)]) : teclas);
      publicar = true;
    }
    if (m.fase === 'jugando') { if (publicar) this.publicar({ k: 'foto', f: m.foto() }); return; }
    if (!this.finEn) { this.finEn = ahora + { fin: PAUSA_PUNTAJE, victoria: PAUSA_VICTORIA, derrota: PAUSA_FIN }[m.fase]; this.publicar({ k: 'foto', f: m.foto() }); }
    else if (ahora >= this.finEn) {
      if (m.fase !== 'victoria') this.empezar(this.n, m.vuelta());
      else if (this.proximo() >= 0) this.empezar(this.proximo());
      else this.esperar();
    }
  }
}
