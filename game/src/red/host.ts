// Corre solo en el navegador del host: simula y publica fotos del mundo.
import { Desde, Mundo, Nivel, Foto } from '../sim/mundo';
import { Cerebro, sabenJugar } from '../bots/cerebro';
import { delMismoGrupo } from '../sim/nivel';
import { ColaTeclas } from './cola';
import { mezclar, Repartos } from './repartos';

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
  /** Los que juegan este nivel. Quien entra a la mitad mira hasta el próximo. */
  private juegan: number[] = [];
  private bots: number[] = [];
  /** Decide las teclas de los bots. Uno nuevo por intento. */
  private cerebro: Cerebro | null = null;
  private n = 0;
  private repartos = new Repartos();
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

  /** Si alguien se va, el nivel se reinicia, readaptado a los que están. Quien entra no corta la partida: mira hasta el próximo nivel, o hasta que el host reinicie. */
  gente(ids: number[], bots: number[] = []): void {
    this.ids = ids; this.bots = bots;
    this.teclas.dejar(ids);
    if (!this.mundo || this.juegan.every((id) => ids.includes(id))) return;
    if (ids.length < 2 || !this.sirve(this.n)) this.esperar(); else this.empezar(this.n);
  }

  /** Con bots, solo los niveles que saben jugar. */
  private sirve(n: number): boolean { return !this.bots.length || sabenJugar(this.niveles[n].id); }
  /** El que sigue en la campaña o, desde un piloto u otra colección, ahí mismo; -1 si no hay más. */
  private proximo(): number { return this.niveles.findIndex((q, i) => i > this.n && !q.modo && delMismoGrupo(q, this.niveles[this.n]) && this.sirve(i)); }

  /** `desde`: la fase del jefe a la que se vuelve; si falta, desde el principio. */
  /** `quienes`: los que juegan; si falta, todos los de la sala. */
  empezar(n: number, desde?: Desde, quienes = this.ids): void {
    if (quienes.length < 2 || !this.niveles[n] || !this.sirve(n)) return;
    this.n = n;
    this.juegan = quienes;
    this.mundo = this.armar(this.niveles[n], desde);
    this.cerebro = this.bots.length ? new Cerebro(this.niveles[n].id, this.bots) : null;
    this.finEn = 0;
    this.pausa = 0;
    this.publicar({ k: 'nivel', n });
    this.publicar({ k: 'foto', f: this.mundo.foto() });
  }

  /** Salen en fila en un orden distinto cada vez. Si las teclas se reparten, elige entre varios sorteos. */
  private armar(nivel: Nivel, desde?: Desde): Mundo {
    const ids = mezclar(this.juegan), nuevo = () => new Mundo(nivel, ids, Math.floor(Math.random() * 2 ** 31), desde);
    const m = nuevo();
    return m.reparto.size ? this.repartos.elegir([m, ...Array.from({ length: 7 }, nuevo)]) : m;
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
      if (m.fase !== 'victoria') this.empezar(this.n, m.vuelta(), this.juegan);
      else if (this.proximo() >= 0) this.empezar(this.proximo());
      else this.esperar();
    }
  }
}
