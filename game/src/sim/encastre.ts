// Piezas que caen y se encastran: cada jugador es la suya, todas en el mismo tablero. Pura, como el resto de la simulación.
import { DER, BAJAR, IZQ, SALTAR } from './teclas';

/** Lado de cada casilla del tablero, en píxeles. */
export const LADO = 12;
/** Pasos entre que se completa una fila y desaparece. */
const BRILLO = 14;
/** Pasos que una pieza apoyada todavía se puede acomodar. */
const APOYO = 30;
const APOYO_RAPIDO = 6;
/** Tecla mantenida: cuánto tarda en repetir y cada cuánto repite. */
const REPITE_ESPERA = 11;
const REPITE = 4;
const RAPIDO = 2;

/** Formas de tres y cuatro casillas, ninguna de más de tres de largo: así entran ocho a la vez. */
const FORMAS = [
  ['...', '###', '...'], ['#.', '##'], ['##', '##'], ['.#.', '###', '...'],
  ['#..', '###', '...'], ['..#', '###', '...'], ['##.', '.##', '...'], ['.##', '##.', '...'],
];
/** Tablero con bocas: columnas de cada una, filas que ocupan, filas del tablero y lado de sus casillas. */
export const BOCAS = 4;
const ANCHO_BOCA = 3, ALTO_BOCA = 4, ALTO_POZO = 18, LADO_POZO = 8;
/** En el tablero con bocas solo caen las de tres casillas. */
const CORTAS = [0, 0, 1, 1];
export const CUANTAS_FORMAS = FORMAS.length;
type Celda = [x: number, y: number];
const girar = (cs: Celda[], n: number): Celda[] => cs.map(([x, y]) => [n - 1 - y, x]);
/** Casillas de cada forma en sus cuatro giros. */
const GIROS: Celda[][][] = FORMAS.map((f) => {
  const giros = [f.flatMap((fila, y) => [...fila].flatMap((c, x): Celda[] => (c === '#' ? [[x, y]] : [])))];
  for (let i = 1; i < 4; i++) giros.push(girar(giros[i - 1], f.length));
  return giros;
});
/** Casillas que ocupa una pieza, desde su esquina. */
export const celdas = (forma: number, giro: number): Celda[] => GIROS[forma][giro];

export interface Pieza { id: number; forma: number; giro: number; x: number; y: number }
interface Turno {
  id: number; pieza: Pieza | null; bolsa: number[]; previo: number;
  /** Pasos con la tecla de costado apretada. */
  lado: number; caida: number; apoyo: number;
  /** Lo más abajo que llegó: subir al girar no da más tiempo. */
  fondo: number;
  /** Se prende al apretar, para que mantener la tecla no apure también a la pieza siguiente. */
  rapido: boolean;
}
export interface FotoEncastre {
  x: number; y: number; w: number; h: number;
  /** Filas que faltan; -1 si no hay meta. */
  faltan: number;
  /** Una cifra por casilla, fila por fila: 0 vacía o el jugador que la puso. */
  fijas: string;
  piezas: Pieza[];
  /** Las piezas entran por bocas separadas por muros. */
  bocas?: true;
}

/** Dónde termina el tablero con bocas, en píxeles: debajo de él queda una fila de suelo y el pasillo. */
export const PISO_POZO = 160;
/** Lado de cada casilla de este tablero, en píxeles. */
export const ladoDe = (e: { bocas?: boolean }): number => (e.bocas ? LADO_POZO : LADO);
/** ¿Hay un muro entre dos bocas en esta casilla? */
export const muro = (x: number, y: number): boolean => y >= 0 && y < ALTO_BOCA && x % (ANCHO_BOCA + 1) === ANCHO_BOCA;

/** Columnas del tablero: con más jugadores es más ancho y a cada uno le toca el mismo trabajo. */
export const columnas = (n: number) => 4 + 3 * n;

/** `cada`: segundos que tarda en bajar una casilla al empezar. `apura`: cuánto más rápido va con cada fila. */
export interface OpcionesEncastre { cada: number; apura?: number; bocas?: boolean }

export class Encastre {
  readonly w: number;
  readonly fijas: number[];
  readonly turnos: Turno[];
  filas = 0;
  /** Alguien no tuvo lugar para entrar. */
  lleno = false;
  private brillo = 0;

  readonly h: number;
  /** Quién entra después por las bocas, cuando son más que ellas. */
  private sigue = 0;

  /** `alto`: filas del tablero; el de bocas trae el suyo. */
  constructor(ids: number[], alto: number, private op: OpcionesEncastre, private sorteo: () => number) {
    this.h = op.bocas ? ALTO_POZO : alto;
    this.w = op.bocas ? BOCAS * (ANCHO_BOCA + 1) - 1 : columnas(ids.length);
    this.fijas = Array(this.w * this.h).fill(0);
    this.turnos = ids.map((id) => ({ id, pieza: null, bolsa: [], previo: 0, lado: 0, caida: 0, apoyo: 0, fondo: 0, rapido: false }));
    this.entrar();
  }

  /** ¿La pieza corrida así choca con el borde o con algo ya puesto? */
  private choca(p: Pieza): boolean {
    return celdas(p.forma, p.giro).some(([a, b]) => {
      const x = p.x + a, y = p.y + b;
      return x < 0 || x >= this.w || y >= this.h || (y >= 0 && this.fijas[y * this.w + x] > 0) || (!!this.op.bocas && muro(x, y));
    });
  }

  private volando(): Pieza[] { return this.turnos.flatMap((t) => (t.pieza ? [t.pieza] : [])); }

  /** Otras piezas en el aire que se superponen con `p`. */
  private tapan(p: Pieza): Pieza[] {
    const mias = new Set(celdas(p.forma, p.giro).map(([a, b]) => `${p.x + a},${p.y + b}`));
    return this.volando().filter((q) => q.id !== p.id && celdas(q.forma, q.giro).some(([a, b]) => mias.has(`${q.x + a},${q.y + b}`)));
  }

  private intentar(t: Turno, cambio: Partial<Pieza>): boolean {
    const p = { ...t.pieza!, ...cambio };
    if (this.choca(p) || this.tapan(p).length) return false;
    Object.assign(t.pieza!, p);
    return true;
  }

  private sacar(t: Turno): number {
    if (!t.bolsa.length) {
      t.bolsa = this.op.bocas ? [...CORTAS] : FORMAS.map((_, i) => i);
      for (let i = t.bolsa.length - 1; i > 0; i--) {
        const k = Math.floor(this.sorteo() * (i + 1));
        [t.bolsa[i], t.bolsa[k]] = [t.bolsa[k], t.bolsa[i]];
      }
    }
    return t.bolsa[t.bolsa.length - 1];
  }

  /** Cada uno entra por su lugar. Si lo tapa otra pieza en el aire, espera; si lo tapa la pila, se terminó. */
  private entrar(): void {
    const n = this.turnos.length;
    if (!this.op.bocas) { this.turnos.forEach((t, i) => this.poner(t, this.w / n * i, this.w / n)); return; }
    // Hasta cuatro, cada uno por su boca, del medio hacia afuera. Con más van por tandas: sale otra cuando se apoyó toda la anterior.
    if (n <= BOCAS) { this.turnos.forEach((t, i) => this.poner(t, (Math.floor((BOCAS - n) / 2) + i) * (ANCHO_BOCA + 1), ANCHO_BOCA)); return; }
    if (this.volando().length) return;
    for (let i = 0; i < BOCAS; i++) this.poner(this.turnos[(this.sigue + i) % n], i * (ANCHO_BOCA + 1), ANCHO_BOCA);
    this.sigue = (this.sigue + BOCAS) % n;
  }

  /** Pone la pieza que le toca en el medio de su parte del tablero. */
  private poner(t: Turno, desde: number, parte: number): void {
    if (t.pieza) return;
    const forma = this.sacar(t), p: Pieza = { id: t.id, forma, giro: 0, x: Math.floor(desde + (parte - FORMAS[forma].length) / 2 + 0.5), y: 0 };
    if (this.choca(p)) { this.lleno = true; return; }
    if (this.tapan(p).length) return;
    t.bolsa.pop();
    Object.assign(t, { pieza: p, caida: 0, apoyo: 0, fondo: 0, rapido: false });
  }

  /** Baja una casilla. Sobre otra pieza en el aire espera, salvo que estén trabadas entre sí: ahí bajan juntas. */
  private bajar(t: Turno): 'baja' | 'espera' | 'apoya' {
    const abajo = (q: Pieza) => ({ ...q, y: q.y + 1 });
    if (this.choca(abajo(t.pieza!))) return 'apoya';
    const grupo = [t.pieza!];
    let vuelve = false;
    for (let i = 0; i < grupo.length; i++) for (const q of this.tapan(abajo(grupo[i]))) {
      if (q === t.pieza) vuelve = true;
      if (!grupo.includes(q)) grupo.push(q);
    }
    if (grupo.length > 1 && (!vuelve || grupo.some((q) => this.choca(abajo(q))))) return 'espera';
    for (const q of grupo) q.y++;
    return 'baja';
  }

  private fijar(t: Turno): void {
    const p = t.pieza!;
    for (const [a, b] of celdas(p.forma, p.giro)) if (p.y + b >= 0) this.fijas[(p.y + b) * this.w + p.x + a] = p.id;
    t.pieza = null;
    if (!this.brillo && this.completas().length) this.brillo = BRILLO;
  }

  private completas(): number[] {
    return Array.from({ length: this.h }, (_, y) => y).filter((y) => this.fijas.slice(y * this.w, (y + 1) * this.w).every((c) => c > 0));
  }

  private borrar(): void {
    for (const y of this.completas()) {
      this.fijas.splice(y * this.w, this.w);
      this.fijas.unshift(...Array(this.w).fill(0));
      this.filas++;
    }
    // La pila bajó: a quien quedó adentro se lo sube hasta que entre, empezando por los de abajo.
    const listas: Pieza[] = [];
    for (const p of this.volando().sort((a, b) => b.y - a.y)) {
      while (this.choca(p) || this.tapan(p).some((q) => listas.includes(q))) p.y--;
      listas.push(p);
    }
  }

  paso(entradas: Map<number, number>): void {
    if (this.brillo && !--this.brillo) this.borrar();
    this.entrar();
    // Cada fila completada apura un poco a todos, hasta el triple.
    const baja = this.op.cada * 60 / Math.min(3, 1 + this.filas * (this.op.apura ?? 0.05));
    for (const t of [...this.turnos].sort((a, b) => (b.pieza?.y ?? 0) - (a.pieza?.y ?? 0))) {
      const e = entradas.get(t.id) ?? 0, nuevo = e & ~t.previo;
      t.previo = e;
      const s = (e & DER ? 1 : 0) - (e & IZQ ? 1 : 0);
      t.lado = s && !(nuevo & (IZQ | DER)) ? t.lado + 1 : 0;
      if (!t.pieza) continue;
      if (s && (!t.lado || (t.lado >= REPITE_ESPERA && (t.lado - REPITE_ESPERA) % REPITE === 0))) this.intentar(t, { x: t.pieza.x + s });
      if (nuevo & SALTAR) {
        const { x, y } = t.pieza, giro = (t.pieza.giro + 1) % 4;
        // Contra una pared o la pila, se corre un lugar para poder girar.
        for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1]]) if (this.intentar(t, { giro, x: x + dx, y: y + dy })) break;
      }
      if (nuevo & BAJAR) t.rapido = true;
      if (!(e & BAJAR)) t.rapido = false;
      if (this.choca({ ...t.pieza, y: t.pieza.y + 1 })) {
        t.caida = 0;
        if (++t.apoyo >= (t.rapido ? APOYO_RAPIDO : APOYO)) this.fijar(t);
      } else if (++t.caida >= (t.rapido ? RAPIDO : baja)) {
        t.caida = 0;
        if (this.bajar(t) === 'baja' && t.pieza.y > t.fondo) { t.fondo = t.pieza.y; t.apoyo = 0; }
      }
    }
  }

  foto(ancho: number, piso: number, meta: number): FotoEncastre {
    const lado = ladoDe(this.op);
    return {
      x: Math.round((ancho - this.w * lado) / 2), y: piso - this.h * lado, w: this.w, h: this.h,
      faltan: meta ? Math.max(0, meta - this.filas) : -1, fijas: this.fijas.join(''),
      piezas: this.volando().map((p) => ({ ...p })), ...(this.op.bocas ? { bocas: true as const } : {}),
    };
  }
}
