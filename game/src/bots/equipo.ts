// Lo que un bot sabe de los demás: a quién acompaña, qué están haciendo las personas y cómo ir con ellas sin estorbar.
import { ACCION, DER, ENTRAR, IZQ, Jugador, Mundo, SALTAR, T } from '../sim/mundo';
import { hacia, lleva, pasar, pulso } from './andar';

/** Las teclas de un bot en este paso. */
export type Juega = (m: Mundo, j: Jugador, e: Equipo) => number;

/** Lo que hizo cada persona, en pasos. */
interface Visto { x: number; y: number; quieto: number; salto: number; teclas: number; toco: number }
const NUNCA = 1e6;
/** Píxeles entre uno y otro al acompañar, y cuánto se tiene que alejar la persona para que el bot arranque. */
const AIRE = 18, ARRANCA = 16;
/** Pasos que aguanta tapando el camino antes de pasar por encima. */
const TRABA = 25;

export const vivo = (j: Jugador) => !j.dentro && !j.muerto;

export class Equipo {
  private visto = new Map<number, Visto>();
  private camina = new Set<number>();
  /** Hacia dónde caminaba cada bot. */
  private iba = new Map<number, number>();
  /** Pasos que lleva cada bot tapándole el camino a una persona, y hacia dónde se corre el que cede el lugar. */
  private trabado = new Map<number, { x: number; cuanto: number }>();
  private cede = new Map<number, { s: number; queda: number }>();
  /** Alguna persona ya usó la tecla Acción sobre un compañero: recién ahí los bots también la usan. */
  mano = false;
  /** Quién cumple cada tarea que dura varios pasos. */
  readonly tareas = new Map<string, number>();

  constructor(readonly bots: ReadonlySet<number>) {}

  esBot(j: { id: number }): boolean { return this.bots.has(j.id); }
  gente(m: Mundo): Jugador[] { return m.jugadores.filter((j) => !this.esBot(j) && vivo(j)); }
  suyos(m: Mundo): Jugador[] { return m.jugadores.filter((j) => this.esBot(j) && vivo(j)); }

  /** Una vez por paso, antes de decidir. `entradas`: lo que aprieta cada persona. */
  mirar(m: Mundo, entradas: ReadonlyMap<number, number>): void {
    for (const id of this.cede.keys()) if (m.jugadores.some((j) => j.id === id && !vivo(j))) this.cede.delete(id);
    const ids = m.mandos.length ? m.mandos.map((q) => q.id) : m.jugadores.map((j) => j.id);
    for (const id of ids) {
      if (this.bots.has(id)) continue;
      const j = m.jugadores.find((q) => q.id === id) ?? m.jugadores[0], t = entradas.get(id) ?? 0;
      const v = this.visto.get(id) ?? { x: j.x, y: j.y, quieto: 0, salto: NUNCA, teclas: 0, toco: NUNCA };
      const igual = v.x === j.x && v.y === j.y && !t;
      this.visto.set(id, { x: j.x, y: j.y, quieto: igual ? v.quieto + 1 : 0, teclas: t,
        salto: t & SALTAR && !(v.teclas & SALTAR) ? 0 : v.salto + 1, toco: t ? 0 : v.toco + 1 });
      if (m.jugadores.some((q) => q.en === id)) this.mano = true;
    }
  }
  private de(id: number): Visto { return this.visto.get(id) ?? { x: 0, y: 0, quieto: 0, salto: NUNCA, teclas: 0, toco: NUNCA }; }
  /** Pasos que lleva quieta y sin apretar nada. */
  quieto(j: Jugador): number { return this.de(j.id).quieto; }
  /** Pasos desde que apretó saltar. */
  salto(j: Jugador): number { return this.de(j.id).salto; }
  teclas(id: number): number { return this.de(id).teclas; }
  /** Pasos desde que apretó algo. */
  toco(id: number): number { return this.de(id).toco; }

  /** Le da la tarea al primero de `quienes` y se la deja mientras pueda seguir. */
  toma(tarea: string, j: Jugador, quienes: Jugador[]): boolean {
    const era = this.tareas.get(tarea);
    if (!quienes.some((q) => q.id === era)) {
      if (quienes.length) this.tareas.set(tarea, quienes[0].id); else this.tareas.delete(tarea);
    }
    return this.tareas.get(tarea) === j.id;
  }

  /** Acompaña a la persona que va adelante, sin pasarla. `desde` y `hasta`: de dónde a dónde puede ir. */
  seguir(m: Mundo, j: Jugador, desde = 0, hasta = Infinity): number {
    const [guia] = this.gente(m).sort((a, b) => b.x - a.x);
    if (!guia) return 0;
    // Con alguien parado encima no se mueve: lo está usando de escalón.
    if (lleva(m, j)) return 0;
    // Del lado en que ya está, salvo que adelante no pueda ir.
    const lado = j.x < guia.x || guia.x + AIRE > hasta ? -1 : 1;
    const antes = this.suyos(m).filter((q) => q !== j && (q.x < guia.x || guia.x + AIRE > hasta ? -1 : 1) === lado && this.cerca(q, guia) < this.cerca(j, guia)).length;
    const x = this.apoyo(m, j, Math.max(desde, Math.min(hasta, guia.x + lado * AIRE) + lado * AIRE * antes)), falta = Math.abs(x - j.x);
    // Parado sobre alguien se baja, para no trabarle el salto.
    if (j.piso && this.sobre(m, j)) return this.despejar(m, j);
    const empuja = this.empuja(m, j), s = empuja && empuja.x > j.x ? -1 : 1, sigue = j.x + s * 4 >= desde && j.x + s * 4 <= hasta && this.hayPiso(m, j, s);
    const t = this.trabado.get(j.id), cuanto = empuja && t?.x === j.x ? t.cuanto + 1 : 0;
    this.trabado.set(j.id, { x: j.x, cuanto });
    // Una persona camina hacia él: le hace lugar y, si no tiene para dónde, le pasa por encima. De a uno, empezando por el que está pegado a ella.
    if (empuja && cuanto > TRABA && this.salto(empuja) > 60 && !this.cede.size && Math.abs(empuja.x - j.x) < 17) this.cede.set(j.id, { s: -s, queda: 150 });
    if (empuja && sigue && !this.cede.has(j.id)) return s > 0 ? DER : IZQ;
    const cede = this.cede.get(j.id);
    if (cede && --cede.queda) {
      const pasados = this.gente(m).every((q) => (q.x - j.x) * cede.s < -10 || Math.abs(q.x - j.x) > 60);
      if (!pasados || !j.piso) return (cede.s > 0 ? DER : IZQ) | (j.piso ? pulso(m, SALTAR) : 0);
    }
    if (cede) this.cede.delete(j.id);
    if (falta > ARRANCA || j.x < desde || j.x > hasta) this.camina.add(j.id); else if (falta <= 2) this.camina.delete(j.id);
    // Sobre un pozo sigue para donde iba.
    if (!j.piso) return this.suelo(m, j.x) || !this.iba.get(j.id) ? hacia(j, x, 2) : this.iba.get(j.id)! > 0 ? DER : IZQ;
    if (this.camina.has(j.id)) return this.pasar(m, j, x);
    this.iba.delete(j.id);
    return 0;
  }
  /** La persona que camina hacia él, pegada o con otros en el medio. */
  empuja(m: Mundo, j: Jugador): Jugador | undefined {
    const fila = m.jugadores.filter((q) => vivo(q) && Math.abs(q.y - j.y) < 10);
    for (const s of [1, -1]) for (let q: Jugador | undefined = j; q;) {
      const de: Jugador = q;
      q = fila.filter((p) => (de.x - p.x) * s > 0 && (de.x - p.x) * s < 17).sort((a, b) => Math.abs(a.x - de.x) - Math.abs(b.x - de.x))[0];
      if (q && !this.esBot(q) && this.teclas(q.id) & (s > 0 ? DER : IZQ)) return q;
    }
    return undefined;
  }
  private cerca(j: Jugador, q: Jugador): number { return Math.abs(j.x - q.x) * 10 + j.id; }
  /** ¿Hay piso abajo de alguien parado en `x`? */
  private suelo(m: Mundo, x: number): boolean {
    return [x, x + 11].every((q) => { const c = Math.floor(q / T); return c < 0 || m.nivel.mapa.some((f, y) => y * T > m.alto / 3 && f[c] === '#'); });
  }
  /** El lugar con piso más cercano a `x`, del lado del que viene. */
  private apoyo(m: Mundo, j: Jugador, x: number): number {
    const s = j.x < x ? -1 : 1;
    for (let k = 0; k < 8 * T && !this.suelo(m, x); k += 2) x += 2 * s;
    return x;
  }
  private hayPiso(m: Mundo, j: Jugador, s: 1 | -1): boolean {
    const c = Math.floor((s > 0 ? j.x + j.w + 4 : j.x - 5) / T);
    return m.nivel.mapa.some((f, y) => y * T >= j.y + j.h - 1 && f[c] === '#');
  }
  /** El compañero que tiene debajo de los pies. */
  sobre(m: Mundo, j: Jugador): Jugador | undefined {
    return m.jugadores.find((q) => q !== j && vivo(q) && q.s === j.s && (j.s > 0 ? j.y + j.h === q.y : j.y === q.y + q.h) && j.x < q.x + q.w && q.x < j.x + j.w);
  }
  /** Al borde de un pozo: ¿lo está cruzando otro? Se cruza de a uno, para no chocar en el aire. */
  private enElPozo(m: Mundo, j: Jugador, s: 1 | -1): boolean {
    const borde = [6, 14].some((d) => !this.suelo(m, j.x + s * d));
    return borde && m.jugadores.some((q) => q !== j && vivo(q) && !q.piso && (q.x - j.x) * s > -14 && (q.x - j.x) * s < 5 * T);
  }
  /** Con otro adelante y un pozo enseguida no lo salta: caería justo en el borde. Espera que cruce. */
  private antesDelPozo(m: Mundo, j: Jugador, s: 1 | -1, x: number): boolean {
    const tapa = m.jugadores.some((q) => q !== j && vivo(q) && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 20 && q.y < j.y + j.h && j.y < q.y + q.h);
    return tapa && [16, 28, 40, 52].some((d) => d < (x - j.x) * s && !this.suelo(m, j.x + s * d));
  }
  /** Como `pasar`, sin que dos bots que van para lados opuestos salten a la vez y se traben: uno espera. */
  pasar(m: Mundo, j: Jugador, x: number): number {
    const va = pasar(m, j, x), s = va & DER ? 1 : va & IZQ ? -1 : 0;
    const tapa = s && j.piso ? this.suyos(m).find((q) => q.id > j.id && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 20 && Math.abs(q.y - j.y) < 30 && this.iba.get(q.id) === -s) : undefined;
    this.iba.set(j.id, s);
    if (s && j.piso && this.antesDelPozo(m, j, s, x)) return 0;
    return tapa || (s && j.piso && this.enElPozo(m, j, s)) ? 0 : va;
  }
  /** Se baja del compañero que pisa, por donde haya lugar en el piso más cerca. */
  despejar(m: Mundo, j: Jugador): number {
    const q = this.sobre(m, j);
    if (!q) return 0;
    const libre = (x: number) => x >= 0 && this.suelo(m, x) && !this.pared(m, x, q) && !m.jugadores.some((p) => p !== j && vivo(p) && Math.abs(p.x - x) < p.w && Math.abs(p.y - q.y) < 10);
    const lados = new Set([-1, 1]);
    for (let d = 2; d < 14 * T; d += 2) for (const s of [...lados]) if (!this.suelo(m, j.x + s * d)) lados.delete(s); else if (libre(j.x + s * d)) return (s > 0 ? DER : IZQ) | (this.choca(m, j, s) ? pulso(m, SALTAR) : 0);
    return j.x < q.x ? IZQ : DER;
  }
  private choca(m: Mundo, j: Jugador, s: number): boolean {
    return m.jugadores.some((q) => q !== j && vivo(q) && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 14 && Math.abs(q.y - j.y) < 12);
  }
  private pared(m: Mundo, x: number, q: Jugador): boolean {
    const f = m.nivel.mapa[Math.floor((q.y + 6) / T)] ?? '';
    return [x, x + 11].some((v) => f[Math.floor(v / T)] === '#') || m.compuertas.some((c) => !c.abierta && c.x < x + 12 && x < c.x + c.w && c.y < q.y + q.h && q.y < c.y + c.h);
  }

  /** Con el portal a mano: quien lleva la lámpara la acerca cuando ya hay una persona ahí, y con el portal abierto, entra. */
  final(m: Mundo, j: Jugador): number | null {
    const x = m.portal.x + 2, llego = this.gente(m).some((q) => Math.abs(q.x - x) < 5 * T);
    if (m.abierto) return Math.abs(j.x - x) < 8 && j.piso ? pulso(m, ENTRAR) : this.pasar(m, j, x);
    return m.farol.de === j.id && llego ? this.pasar(m, j, x) : null;
  }
}

/** Acompaña y, al final, entra. */
export const acompana: Juega = (m, j, e) => e.final(m, j) ?? e.seguir(m, j);
export { ACCION, DER, ENTRAR, IZQ, SALTAR, T };
