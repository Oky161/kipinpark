// Simulación pura: sin Phaser, sin red, sin reloj. Coordenadas enteras en píxeles.

export const T = 16;
export const ANCHO = 12;
export const ALTO = 14;

const VEL = 1.5;
const GRAVEDAD = 0.4;
const SALTO = 5.5;
const RESORTE = 9.4;
const CAIDA_MAX = 6;
const COYOTE = 6;
const BUFFER = 6;
const PISO_AVISO = 30;
const PISO_AUSENTE = 150;
const REBOTE = 4.4;
const TIRO = 2;
const AVISO = 60;
const GRACIA = 24;
const NIEBLA_ESPERA = 180;
const REAPARECE = 60;
const CEDE = 60;
const CAMARA_ESPERA = 180;
/** Ancho de lo que se ve sin alejar la cámara. */
export const ANCHO_VISTA = 384;
/** Distancia entre centros para pasarse el farol: alcanza a través de una pared de una casilla. */
const ALCANCE = 30;
/** Símbolos del mapa que son pared: suelo y cintas. */
export const SOLIDOS = '#<>';

export const IZQ = 1;
export const DER = 2;
export const SALTAR = 4;
export const ENTRAR = 8;

/** Cantidad de jugadores: fija o relativa a los que hay en la partida. */
export type Cantidad = number | 'todos' | 'mitad';

export type Objeto =
  | { tipo: 'boton'; canal: string; requiere: Cantidad | 'bloque'; modo: 'mantener' | 'fijo' | 'tiempo'; segundos?: number }
  | { tipo: 'compuerta'; canal: string }
  | { tipo: 'bloque'; empuje: Cantidad }
  | { tipo: 'ascensor'; carga: Cantidad; sube: number; traba?: boolean }
  | { tipo: 'puente'; canal: string }
  | { tipo: 'plataforma'; dx?: number; dy?: number; canal?: string }
  | { tipo: 'canon'; dir: 'izq' | 'der'; cada: number; canal?: string };

/** Modificadores que valen para todo el nivel. */
export interface Reglas {
  /** Largo de la cuerda que une a cada jugador con el siguiente, en casillas. */
  cuerda?: number;
  /** Segundos para terminar. */
  tiempo?: number;
  /** Segundos de cada luz; en rojo nadie puede tocar las teclas de movimiento. */
  semaforo?: { verde: number; rojo: number };
  /** Casillas que ve cada uno a su alrededor. */
  oscuro?: number;
  /** Multiplica la gravedad. */
  gravedad?: number;
  /** Casillas por segundo que avanza la niebla desde la izquierda. */
  niebla?: number;
  /** Un solo personaje; cada jugador maneja algunas teclas. */
  compartido?: boolean;
  /** Quien muere vuelve en su último punto de control, sin reiniciar el nivel. */
  reaparecer?: boolean;
  /**
   * `grupo` (por defecto): todos ven lo mismo y se aleja para que entren todos. `propia`: cada uno se sigue a sí mismo.
   * `avance`: se mueve sola, a tantas casillas por segundo; nadie puede adelantarse y quien queda atrás pierde.
   */
  camara?: 'grupo' | 'propia' | { avance: number };
}

export interface Nivel {
  id: string;
  nombre: string;
  pista: string;
  mapa: string[];
  objetos: Record<string, Objeto>;
  reglas?: Reglas;
}

export interface Caja { x: number; y: number; w: number; h: number }
export interface Jugador extends Caja {
  tipo: 'jugador'; id: number; vy: number; restoX: number; restoY: number;
  dir: number; piso: boolean; coyote: number; buffer: number; previo: number;
  andando: boolean; dentro: boolean; cuelga: boolean;
  /** Pasos que faltan para reaparecer; 0 si está en juego. */
  muerto: number;
  /** Último punto de control que tocó; -1 es el inicio. */
  posta: number;
}
interface Bloque extends Caja { tipo: 'bloque'; vy: number; restoY: number; pide: number; hay: number }
interface Ascensor extends Caja { tipo: 'ascensor'; base: number; tope: number; pide: number; hay: number; traba: boolean; trabado: boolean; cede: number }
interface Boton extends Caja { canal: string; caja: boolean; pide: number; hay: number; fijo: boolean; activo: boolean; dura: number; queda: number }
interface Compuerta extends Caja { canal: string; abierta: boolean }
interface Puente extends Caja { canal: string; firme: boolean }
interface Plataforma extends Caja { tipo: 'plataforma'; eje: 'x' | 'y'; desde: number; hasta: number; canal: string; ida: boolean; pausa: number }
interface Canon extends Caja { dir: number; cada: number; canal: string; apagado: boolean }
interface Tiro extends Caja { id: number; dir: number }
interface Bicho extends Caja { id: number; dir: number }
interface Piso extends Caja { t: number }
type Movil = Jugador | Bloque | Ascensor | Plataforma;

export type Fase = 'jugando' | 'derrota' | 'victoria';

/** Lo único que viaja por la red y lo único que mira el dibujo. */
export interface Foto {
  tick: number; fase: Fase; abierto: boolean;
  js: { id: number; x: number; y: number; dir: number; piso: boolean; andando: boolean; dentro: boolean; muerto: boolean; posta: number }[];
  farol: { x: number; y: number; de: number };
  bloques: { x: number; y: number; w: number; h: number; pide: number; hay: number }[];
  ascensores: { x: number; y: number; w: number; h: number; pide: number; hay: number; traba: boolean; trabado: boolean }[];
  botones: { x: number; y: number; w: number; pide: number; hay: number; activo: boolean; queda: number; caja: boolean; fijo: boolean }[];
  compuertas: { x: number; y: number; w: number; h: number; abierta: boolean }[];
  /** `e`: 0 firme, 1 por romperse, de 2 a 3 roto y volviendo. */
  pisos: { x: number; y: number; e: number }[];
  puentes: { x: number; y: number; w: number; h: number; firme: boolean }[];
  plataformas: { x: number; y: number; w: number; h: number }[];
  canones: { x: number; y: number; dir: number; apagado: boolean }[];
  tiros: { id: number; x: number; y: number }[];
  bichos: { id: number; x: number; y: number; dir: number }[];
  semillas: { x: number; y: number }[];
  /** Semillas que tenía el nivel al empezar. */
  total: number;
  /** Segundos que quedan; -1 si no hay límite. */
  resta: number;
  /** Semáforo: -1 no hay, 0 verde, 1 aviso, 2 rojo. */
  senal: number;
  /** Borde derecho de la niebla en píxeles; -1 si no hay. */
  niebla: number;
  /** Borde izquierdo de la cámara que avanza sola; -1 si no es ese tipo. */
  camara: number;
  /** Con control compartido, las teclas de cada uno. */
  mandos: { id: number; b: number }[];
}

export function escalar(c: Cantidad, n: number): number {
  if (c === 'todos') return n;
  if (c === 'mitad') return Math.ceil(n / 2);
  return Math.min(c, n);
}

/** Teclas que maneja el jugador `i` de `n` cuando comparten un personaje. */
export function mando(i: number, n: number): number {
  if (n === 1) return IZQ | DER | SALTAR | ENTRAR;
  if (n === 2) return i ? DER | ENTRAR : IZQ | SALTAR;
  if (n === 3) return [IZQ, DER, SALTAR | ENTRAR][i];
  return [IZQ, DER, SALTAR, ENTRAR][i % 4];
}

const toca = (a: Caja, b: Caja) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const solapeX = (a: Caja, b: Caja) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);

export class Mundo {
  jugadores: Jugador[] = [];
  bloques: Bloque[] = [];
  ascensores: Ascensor[] = [];
  botones: Boton[] = [];
  compuertas: Compuerta[] = [];
  pisos: Piso[] = [];
  resortes: Caja[] = [];
  espinas: Caja[] = [];
  puentes: Puente[] = [];
  plataformas: Plataforma[] = [];
  canones: Canon[] = [];
  tiros: Tiro[] = [];
  bichos: Bicho[] = [];
  semillas: Caja[] = [];
  readonly total: number;
  readonly reglas: Reglas;
  readonly mandos: { id: number; b: number }[] = [];
  private tirados = 0;
  /** Puntos de control, de izquierda a derecha. */
  postas: Caja[] = [];
  private inicio = { x: T, y: T };
  private pase = 0;
  farol = { x: 0, y: 0, de: -1 };
  portal: Caja = { x: 0, y: 0, w: T, h: T };
  abierto = false;
  fase: Fase = 'jugando';
  tick = 0;
  readonly ancho: number;
  readonly alto: number;

  constructor(readonly nivel: Nivel, ids: number[]) {
    this.ancho = nivel.mapa[0].length * T;
    this.alto = nivel.mapa.length * T;
    this.reglas = nivel.reglas ?? {};
    if (this.reglas.compartido) {
      this.mandos = ids.map((id, i) => ({ id, b: mando(i, ids.length) }));
      ids = ids.slice(0, 1);
    }
    const n = ids.length;
    const zonas = new Map<string, Caja>();
    nivel.mapa.forEach((fila, f) => [...fila].forEach((c, k) => {
      const x = k * T, y = f * T;
      if (c === 'P') this.inicio = { x, y };
      else if (c === '!') this.postas.push({ x, y, w: T, h: T });
      else if (c === 'L') this.farol = { x: x + 3, y: y + 3, de: -1 };
      else if (c === 'G') this.portal = { x, y: y - T, w: T, h: T * 2 };
      else if (c === '^') this.espinas.push({ x: x + 2, y: y + 8, w: T - 4, h: 8 });
      else if (c === 'S') this.resortes.push({ x: x + 1, y: y + 9, w: T - 2, h: 7 });
      else if (c === '~') this.pisos.push({ x, y, w: T, h: 6, t: 0 });
      else if (c === '*') this.semillas.push({ x: x + 4, y: y + 4, w: 8, h: 8 });
      else if (c === '%') this.bichos.push({ id: this.bichos.length, x: x + 2, y: y + 6, w: 12, h: 10, dir: -1 });
      else if (nivel.objetos[c]) {
        const z = zonas.get(c);
        if (!z) zonas.set(c, { x, y, w: T, h: T });
        else {
          const x2 = Math.max(z.x + z.w, x + T), y2 = Math.max(z.y + z.h, y + T);
          z.x = Math.min(z.x, x); z.w = x2 - z.x; z.h = y2 - z.y;
        }
      }
    }));
    this.postas.sort((a, b) => a.x - b.x);
    zonas.forEach((z, letra) => {
      const o = nivel.objetos[letra];
      if (o.tipo === 'boton') this.botones.push({ x: z.x, y: z.y + z.h - 4, w: z.w, h: 4, canal: o.canal, caja: o.requiere === 'bloque', pide: o.requiere === 'bloque' ? 1 : escalar(o.requiere, n), hay: 0, fijo: o.modo === 'fijo', activo: false, dura: o.modo === 'tiempo' ? Math.round((o.segundos ?? 3) * 60) : 0, queda: 0 });
      if (o.tipo === 'compuerta') this.compuertas.push({ ...z, canal: o.canal, abierta: false });
      if (o.tipo === 'bloque') this.bloques.push({ ...z, tipo: 'bloque', vy: 0, restoY: 0, pide: escalar(o.empuje, n), hay: 0 });
      if (o.tipo === 'ascensor') this.ascensores.push({ ...z, h: 8, tipo: 'ascensor', base: z.y, tope: z.y - o.sube * T, pide: escalar(o.carga, n), hay: 0, traba: !!o.traba, trabado: false, cede: 0 });
      if (o.tipo === 'puente') this.puentes.push({ ...z, h: 8, canal: o.canal, firme: false });
      if (o.tipo === 'plataforma') {
        const eje = o.dx ? 'x' : 'y';
        this.plataformas.push({ ...z, h: 8, tipo: 'plataforma', eje, desde: z[eje], hasta: z[eje] + (o.dx || o.dy || 0) * T, canal: o.canal ?? '', ida: true, pausa: 0 });
      }
      if (o.tipo === 'canon') this.canones.push({ ...z, dir: o.dir === 'izq' ? -1 : 1, cada: Math.round(o.cada * 60), canal: o.canal ?? '', apagado: false });
    });
    this.total = this.semillas.length;
    // Salen en fila desde P hacia la derecha; el mapa deja 8 lugares libres.
    ids.forEach((id, i) => this.jugadores.push({
      tipo: 'jugador', id, x: this.inicio.x + i * (ANCHO + 1), y: this.inicio.y + T - ALTO, w: ANCHO, h: ALTO,
      vy: 0, restoX: 0, restoY: 0, dir: 1, piso: true, coyote: 0, buffer: 0, previo: 0, andando: false, dentro: false, cuelga: false, muerto: 0, posta: -1,
    }));
  }

  /** Los que están en juego: ni en el portal ni esperando reaparecer. */
  private presentes(): Jugador[] { return this.jugadores.filter((j) => !j.dentro && !j.muerto); }

  private moviles(): Movil[] {
    return [...this.presentes(), ...this.bloques, ...this.ascensores, ...this.plataformas];
  }

  private solido(f: number, k: number): boolean {
    const c = this.nivel.mapa[f]?.[k];
    return !!c && SOLIDOS.includes(c);
  }

  private activo(canal: string): boolean {
    return this.botones.some((b) => b.canal === canal && b.activo);
  }

  private paredEn(c: Caja): boolean {
    if (c.x < 0 || c.x + c.w > this.ancho) return true;
    for (let f = Math.floor(c.y / T); f <= Math.floor((c.y + c.h - 1) / T); f++)
      for (let k = Math.floor(c.x / T); k <= Math.floor((c.x + c.w - 1) / T); k++)
        if (this.solido(f, k)) return true;
    return this.compuertas.some((d) => !d.abierta && toca(c, d))
      || this.puentes.some((p) => p.firme && toca(c, p))
      || this.canones.some((k) => toca(c, k))
      || this.pisos.some((p) => p.t < PISO_AVISO && toca(c, p));
  }

  /** ¿La caja choca con algo, sin contar los móviles de `sin`? */
  private ocupado(c: Caja, sin: Movil[]): boolean {
    return this.paredEn(c) || this.moviles().some((m) => !sin.includes(m) && toca(c, m));
  }

  private libre(m: Movil, dx: number, dy: number, sin: Movil[] = [m]): boolean {
    return !this.ocupado({ x: m.x + dx, y: m.y + dy, w: m.w, h: m.h }, sin);
  }

  /** Móviles apoyados en `m`; si alguien pisa dos cosas, cuenta la que más lo sostiene. */
  private encima(m: Movil): Movil[] {
    const todos = this.moviles();
    return todos.filter((r) => {
      if (r === m || r.tipo === 'ascensor' || r.tipo === 'plataforma' || r.y + r.h !== m.y || solapeX(r, m) <= 0) return false;
      return !todos.some((o) => o !== m && o !== r && o.y === m.y && solapeX(r, o) > solapeX(r, m));
    });
  }

  private pila(m: Movil): Movil[] {
    const s: Movil[] = [m];
    for (let i = 0; i < s.length; i++) for (const r of this.encima(s[i])) if (!s.includes(r)) s.push(r);
    return s;
  }

  private moverX(m: Movil, s: number): boolean {
    if (!this.libre(m, s, 0)) return false;
    const carga = this.encima(m).sort((a, b) => (b.x - a.x) * s);
    m.x += s;
    for (const r of carga) this.moverX(r, s);
    return true;
  }

  private subir(m: Movil): boolean {
    const p = this.pila(m);
    if (!p.every((q) => this.libre(q, 0, -1, p))) return false;
    for (const q of p) q.y--;
    return true;
  }

  private bajarConCarga(m: Movil): boolean {
    const p = this.pila(m);
    if (!this.libre(m, 0, 1)) return false;
    for (const q of p) if (q === m || this.libre(q, 0, 1)) q.y++;
    return true;
  }

  /** Compañeros atados a `j`. */
  private atados(j: Jugador): Jugador[] {
    if (!this.reglas.cuerda) return [];
    const i = this.jugadores.indexOf(j);
    return [this.jugadores[i - 1], this.jugadores[i + 1]].filter((v) => v && !v.dentro && !v.muerto);
  }

  /** Tirante, la cuerda frena a quien se aleja; si el otro está en el aire, lo arrastra. */
  private cuerdaDeja(j: Jugador, s: number): boolean {
    const largo = (this.reglas.cuerda ?? 0) * T;
    return this.atados(j).every((v) => {
      const d = (j.x + s - v.x) * s;
      return d <= largo || (!v.piso && this.cuerdaDeja(v, s) && this.moverX(v, s));
    });
  }

  /** Quien sostiene a `j` con la cuerda: un compañero más arriba, apoyado o también colgado. */
  private ancla(j: Jugador, distancia: number): Jugador | undefined {
    return this.atados(j).find((v) => (v.piso || v.cuelga) && j.y - v.y >= distancia);
  }

  /** Colgado y con saltar apretado, trepa hasta pasar el borde. Devuelve si sigue trepando. */
  private trepar(j: Jugador, e: number): boolean {
    if (!j.cuelga || j.piso || !(e & SALTAR)) return false;
    j.vy = 0; j.restoY = 0;
    if (!this.ancla(j, -2)) { j.cuelga = false; j.vy = -2.5; return false; }
    return this.subir(j);
  }

  private caer(m: Jugador | Bloque): void {
    m.vy = Math.min(m.vy + GRAVEDAD * (this.reglas.gravedad ?? 1), CAIDA_MAX);
    if (m.tipo === 'jugador') m.cuelga = false;
    m.restoY += m.vy;
    let pasos = Math.trunc(m.restoY);
    m.restoY -= pasos;
    for (; pasos !== 0; pasos -= Math.sign(pasos)) {
      if (m.tipo === 'jugador' && pasos > 0 && this.libre(m, 0, 1) && this.ancla(m, (this.reglas.cuerda ?? 0) * T)) {
        m.cuelga = true; m.vy = 0; m.restoY = 0; return;
      }
      const ok = pasos > 0 ? this.libre(m, 0, 1) : this.subir(m);
      if (!ok) { m.vy = 0; m.restoY = 0; return; }
      if (pasos > 0) m.y++;
    }
  }

  /** Fila de jugadores pegados a `b` del lado que lo empujaría hacia `s`, del más cercano al más lejano. */
  private contacto(b: Bloque, s: number, entradas: Map<number, number>): Jugador[] {
    const contra = s > 0 ? IZQ : DER;
    const fila: Jugador[] = [];
    const cajas: Caja[] = [b];
    for (let i = 0; i < cajas.length; i++) {
      const c = cajas[i];
      for (const j of this.presentes()) {
        if (!j.piso || fila.includes(j) || (entradas.get(j.id) ?? 0) & contra) continue;
        const pegado = s > 0 ? j.x + j.w === c.x : j.x === c.x + c.w;
        if (pegado && j.y < c.y + c.h && c.y < j.y + j.h) { fila.push(j); cajas.push(j); }
      }
    }
    return fila;
  }

  private mecanismos(): void {
    for (const b of this.botones) {
      const pisan = this.moviles().filter((m) => m.tipo !== 'ascensor' && m.tipo !== 'plataforma' && m.y + m.h === b.y + b.h && solapeX(m, b) > 0);
      const pesan = new Set<Movil>();
      for (const m of pisan) this.pila(m).forEach((q) => pesan.add(q));
      b.hay = b.caja ? Math.min(1, [...pesan].filter((m) => m.tipo === 'bloque').length) : pesan.size;
      const lleno = b.hay >= b.pide;
      b.queda = lleno ? b.dura : Math.max(0, b.queda - 1);
      b.activo = lleno || b.queda > 0 || (b.fijo && b.activo);
    }
    for (const d of this.compuertas) {
      const abre = this.activo(d.canal);
      // No se cierra encima de nadie.
      if (abre) d.abierta = true;
      else if (d.abierta && !this.moviles().some((m) => toca(m, d))) d.abierta = false;
    }
    for (const p of this.puentes) {
      // No aparece encima de nadie.
      if (!this.activo(p.canal)) p.firme = false;
      else if (!p.firme && !this.moviles().some((m) => toca(m, p))) p.firme = true;
    }
    for (const p of this.plataformas) this.viajar(p);
    for (const a of this.ascensores) {
      a.hay = this.pila(a).filter((m) => m.tipo === 'jugador').length;
      if (a.cede) a.cede--;
      if (a.hay >= a.pide || a.trabado || a.cede) { if (a.y > a.tope) this.subir(a); }
      // Si hay algo debajo, sube un momento para dejarlo salir.
      else if (a.y < a.base && this.tick % 2 === 0 && !this.bajarConCarga(a)) a.cede = CEDE;
      if (a.traba && a.y === a.tope) a.trabado = true;
    }
    for (const p of this.pisos) {
      if (p.t > 0) {
        p.t++;
        if (p.t > PISO_AVISO + PISO_AUSENTE) p.t = this.moviles().some((m) => toca(m, p)) ? p.t - 1 : 0;
      } else if (this.moviles().some((m) => m.y + m.h === p.y && solapeX(m, p) > 0)) p.t = 1;
    }
  }

  /** Con canal va mientras el botón está activo y vuelve si no; sin canal va y viene sola. */
  private viajar(p: Plataforma): void {
    if (p.canal) p.ida = this.activo(p.canal);
    else if (p[p.eje] === (p.ida ? p.hasta : p.desde) && ++p.pausa > 60) { p.ida = !p.ida; p.pausa = 0; }
    const s = Math.sign((p.ida ? p.hasta : p.desde) - p[p.eje]);
    if (!s || this.tick % 2) return;
    if (p.eje === 'x') this.moverX(p, s);
    else if (s < 0) this.subir(p);
    else if (!this.bajarConCarga(p) && !p.canal) p.ida = !p.ida;
  }

  /** Las cintas llevan a jugadores y bloques a la mitad de la velocidad de caminar. */
  private arrastrar(): void {
    if (this.tick % 4 === 0) return;
    const cinta = (m: Caja) => {
      const c = (m.y + m.h) % T ? '' : this.nivel.mapa[(m.y + m.h) / T]?.[Math.floor((m.x + m.w / 2) / T)];
      return c === '>' ? 1 : c === '<' ? -1 : 0;
    };
    [...this.bloques, ...this.presentes()].map((m) => ({ m, s: cinta(m) })).filter((c) => c.s)
      .sort((a, b) => a.s - b.s || (b.m.x - a.m.x) * a.s).forEach(({ m, s }) => this.moverX(m, s));
  }

  /** Mueve bichos y tiros. Los tiros mueren contra cualquier cosa sólida, así que un bloque sirve de escudo. */
  private peligros(): void {
    const objetos: Caja[] = [...this.bloques, ...this.ascensores, ...this.plataformas];
    const cerrado = (c: Caja) => this.paredEn(c) || objetos.some((o) => toca(c, o));
    this.bichos = this.bichos.filter((b) => !this.bloques.some((o) => toca(b, o)));
    if (this.tick % 2) for (const b of this.bichos) {
      const punta = { x: b.dir > 0 ? b.x + b.w : b.x - 1, y: b.y + b.h, w: 1, h: 1 };
      if (cerrado({ ...b, x: b.x + b.dir }) || !cerrado(punta)) b.dir = -b.dir;
      else b.x += b.dir;
    }
    for (const c of this.canones) {
      c.apagado = !!c.canal && this.activo(c.canal);
      if (!c.apagado && this.tick % c.cada === 0) this.tiros.push({ id: this.tirados++, dir: c.dir, x: c.dir > 0 ? c.x + c.w : c.x - 8, y: c.y + 5, w: 8, h: 6 });
    }
    for (const t of this.tiros) t.x += t.dir * TIRO;
    this.tiros = this.tiros.filter((t) => !cerrado(t));
  }

  /** Semáforo: 0 verde, 1 por cambiar, 2 rojo. */
  senal(): number {
    const s = this.reglas.semaforo;
    if (!s) return -1;
    const t = this.tick % ((s.verde + s.rojo) * 60);
    return t >= s.verde * 60 ? 2 : t >= s.verde * 60 - AVISO ? 1 : 0;
  }

  /** Borde de la niebla. Se detiene antes del portal. */
  niebla(): number {
    const v = this.reglas.niebla;
    if (!v) return -1;
    return Math.min(Math.floor(Math.max(0, this.tick - NIEBLA_ESPERA) * v * T / 60), this.portal.x - 4 * T);
  }

  /** Borde izquierdo de la cámara que avanza sola. */
  camara(): number {
    const c = this.reglas.camara;
    if (typeof c !== 'object') return -1;
    return Math.min(Math.max(0, this.tick - CAMARA_ESPERA) * c.avance * T / 60, Math.max(0, this.ancho - ANCHO_VISTA));
  }

  /** Con la cámara que avanza sola, no se puede pasar el borde derecho. */
  private enCuadro(j: Jugador, s: number): boolean {
    const c = this.camara();
    return c < 0 || s < 0 || j.x + j.w < c + ANCHO_VISTA;
  }

  /** ¿Alguna regla del nivel hizo perder al equipo? */
  private reglasRotas(entradas: Map<number, number>): boolean {
    const { tiempo, semaforo } = this.reglas;
    if (tiempo && this.tick >= tiempo * 60) return true;
    const activos = this.presentes();
    const niebla = this.niebla();
    if (niebla > 0 && activos.some((j) => j.x + j.w / 2 < niebla)) return true;
    const camara = this.camara();
    if (camara > 0 && activos.some((j) => j.x + j.w / 2 < camara)) return true;
    if (!semaforo || this.senal() !== 2) return false;
    const enRojo = this.tick % ((semaforo.verde + semaforo.rojo) * 60) - semaforo.verde * 60;
    if (enRojo <= GRACIA) return false;
    return activos.filter((j) => (entradas.get(j.id) ?? 0) & (IZQ | DER | SALTAR)).some((j) => !this.morir(j));
  }

  /** Si el nivel lo permite, saca al jugador para que reaparezca; si no, devuelve false y se pierde. */
  private morir(j: Jugador): boolean {
    if (!this.reglas.reaparecer) return false;
    j.muerto = REAPARECE;
    return true;
  }

  /** Vuelve a su punto de control; si hay gente parada ahí, encima de ellos. */
  private revivir(): void {
    for (const j of this.jugadores) {
      if (!j.muerto || --j.muerto) continue;
      const p = this.postas[j.posta] ?? this.inicio;
      j.muerto = 1;
      for (let k = 0; k < 8; k++) {
        const y = p.y + T - ALTO * (k + 1);
        if (this.ocupado({ x: p.x + 2, y, w: j.w, h: j.h }, [j])) continue;
        Object.assign(j, { x: p.x + 2, y, vy: 0, restoX: 0, restoY: 0, buffer: 0, cuelga: false, muerto: 0 });
        break;
      }
    }
  }

  /** Le da el farol al compañero más cercano, si hay uno al alcance. */
  private pasarFarol(j: Jugador): void {
    if (this.farol.de !== j.id || this.abierto || this.tick - this.pase < 15) return;
    const lejos = (q: Jugador) => Math.max(Math.abs(q.x - j.x), Math.abs(q.y - j.y));
    const [q] = this.presentes().filter((v) => v !== j && lejos(v) <= ALCANCE).sort((a, b) => lejos(a) - lejos(b));
    if (q) { this.farol.de = q.id; this.pase = this.tick; }
  }

  paso(entradas: Map<number, number>): void {
    if (this.fase !== 'jugando') return;
    this.tick++;
    if (this.reglas.compartido) {
      const juntas = this.mandos.reduce((e, m) => e | ((entradas.get(m.id) ?? 0) & m.b), 0);
      entradas = new Map([[this.jugadores[0].id, juntas]]);
    }
    this.revivir();
    this.mecanismos();
    this.arrastrar();
    this.peligros();

    for (const b of this.bloques) {
      const der = this.contacto(b, 1, entradas), izq = this.contacto(b, -1, entradas);
      const hacen = (cs: Jugador[], tecla: number) => cs.filter((j) => (entradas.get(j.id) ?? 0) & tecla).length;
      const a = hacen(der, DER), c = hacen(izq, IZQ);
      // Las fuerzas opuestas se restan.
      b.hay = Math.abs(a - c);
      if (b.hay >= b.pide && !this.libre(b, 0, 1)) {
        const s = Math.sign(a - c), tecla = s > 0 ? DER : IZQ;
        const [atras, frente] = s > 0 ? [der, izq] : [izq, der];
        if (a && c) for (const j of [...frente].reverse()) this.moverX(j, s);
        // Quien está quieto entre la caja y los que empujan se mueve con ellos.
        if (this.moverX(b, s)) atras.forEach((j, i) => {
          if (!((entradas.get(j.id) ?? 0) & tecla) && hacen(atras.slice(i + 1), tecla)) this.moverX(j, s);
        });
      }
      this.caer(b);
    }

    // Primero los de adelante, para que una fila avance sin abrir huecos.
    const orden = (j: Jugador) => { const e = entradas.get(j.id) ?? 0; return e & DER ? -j.x : e & IZQ ? j.x : 0; };
    const activos = this.presentes().sort((a, b) => b.y - a.y || orden(a) - orden(b) || a.id - b.id);
    for (const j of activos) {
      const e = entradas.get(j.id) ?? 0;
      const nuevo = e & ~j.previo;
      j.previo = e;
      const s = (e & DER ? 1 : 0) - (e & IZQ ? 1 : 0);
      j.andando = s !== 0;
      if (s) {
        j.dir = s;
        j.restoX += s * VEL;
        for (; Math.abs(j.restoX) >= 1; j.restoX -= s) {
          if (Math.sign(j.restoX) !== s || !this.enCuadro(j, s) || !this.cuerdaDeja(j, s) || !this.moverX(j, s)) { j.restoX = 0; break; }
        }
      } else j.restoX = 0;

      j.piso = j.vy >= 0 && !this.libre(j, 0, 1);
      j.coyote = j.piso ? COYOTE : Math.max(0, j.coyote - 1);
      j.buffer = nuevo & SALTAR ? BUFFER : Math.max(0, j.buffer - 1);
      const cargado = this.encima(j).some((m) => m.tipo === 'jugador');
      if (j.buffer && j.coyote && !cargado) {
        j.vy = -SALTO; j.restoY = 0; j.buffer = 0; j.coyote = 0; j.piso = false;
      }
      if (!this.trepar(j, e)) this.caer(j);

      const pisado = !j.piso && j.vy > 0 ? this.bichos.find((b) => toca(j, b) && j.y + j.h - b.y <= 7) : undefined;
      if (pisado) {
        this.bichos = this.bichos.filter((b) => b !== pisado);
        j.vy = -REBOTE; j.restoY = 0;
      }
      this.semillas = this.semillas.filter((x) => !toca(j, x));
      if (j.vy >= 0 && this.resortes.some((r) => toca(j, r))) { j.vy = -RESORTE; j.restoY = 0; j.coyote = 0; }
      if (j.y > this.alto || [...this.espinas, ...this.bichos, ...this.tiros].some((p) => toca(j, p))) {
        if (this.morir(j)) continue;
        this.fase = 'derrota';
        return;
      }
      const posta = this.postas.findIndex((p) => toca(j, p));
      if (posta >= 0) j.posta = posta;
      if (nuevo & ENTRAR) this.pasarFarol(j);
      if (this.farol.de < 0 && toca(j, { x: this.farol.x, y: this.farol.y, w: 10, h: 12 })) this.farol.de = j.id;
      if (toca(j, this.portal)) {
        if (this.farol.de === j.id && !this.semillas.length) this.abierto = true;
        if (this.abierto && nuevo & ENTRAR) j.dentro = true;
      }
    }
    const p = this.jugadores.find((j) => j.id === this.farol.de);
    if (p) { this.farol.x = p.x + 1; this.farol.y = p.y - 13; }
    if (this.jugadores.every((j) => j.dentro)) this.fase = 'victoria';
    else if (this.reglasRotas(entradas)) this.fase = 'derrota';
  }

  foto(): Foto {
    return {
      tick: this.tick, fase: this.fase, abierto: this.abierto, farol: { ...this.farol },
      // Con la fracción acumulada: la física va por píxeles enteros, el dibujo no.
      js: this.jugadores.map(({ id, x, y, restoX, restoY, dir, piso, andando, dentro, muerto, posta }) => ({
        id, x: x + restoX, y: piso ? y : y + Math.round(restoY * 100) / 100, dir, piso, andando, dentro, muerto: muerto > 0, posta,
      })),
      bloques: this.bloques.map(({ x, y, w, h, pide, hay }) => ({ x, y, w, h, pide, hay })),
      ascensores: this.ascensores.map(({ x, y, w, h, pide, hay, traba, trabado }) => ({ x, y, w, h, pide, hay, traba, trabado })),
      botones: this.botones.map(({ x, y, w, pide, hay, activo, caja, fijo, queda }) => ({ x, y, w, pide, hay, activo, caja, fijo, queda: Math.ceil(queda / 60) })),
      compuertas: this.compuertas.map(({ x, y, w, h, abierta }) => ({ x, y, w, h, abierta })),
      pisos: this.pisos.map(({ x, y, t }) => ({ x, y, e: t === 0 ? 0 : t < PISO_AVISO ? 1 : 2 + Math.min(1, (t - PISO_AVISO) / PISO_AUSENTE) })),
      puentes: this.puentes.map(({ x, y, w, h, firme }) => ({ x, y, w, h, firme })),
      plataformas: this.plataformas.map(({ x, y, w, h }) => ({ x, y, w, h })),
      canones: this.canones.map(({ x, y, dir, apagado }) => ({ x, y, dir, apagado })),
      tiros: this.tiros.map(({ id, x, y }) => ({ id, x, y })),
      bichos: this.bichos.map(({ id, x, y, dir }) => ({ id, x, y, dir })),
      semillas: this.semillas.map(({ x, y }) => ({ x, y })),
      total: this.total,
      resta: this.reglas.tiempo ? Math.max(0, Math.ceil(this.reglas.tiempo - this.tick / 60)) : -1,
      senal: this.senal(), niebla: this.niebla(), camara: this.camara(), mandos: this.mandos,
    };
  }
}

/** Símbolos con significado propio: no se pueden usar como letra de un objeto. */
const FIJOS = `${SOLIDOS}.PLG^S~*%!`;
const REGLAS = ['cuerda', 'tiempo', 'semaforo', 'oscuro', 'gravedad', 'niebla', 'compartido', 'reaparecer', 'camara'];

/** Devuelve los problemas de un archivo de nivel; vacío si está bien. */
export function validar(n: Nivel): string[] {
  const e: string[] = [];
  const texto = n.mapa.join('');
  if (n.mapa.some((f) => f.length !== n.mapa[0].length)) e.push('las filas no miden lo mismo');
  for (const c of 'PLG') if (texto.split(c).length !== 2) e.push(`tiene que haber exactamente un ${c}`);
  for (const c of new Set(texto)) if (!FIJOS.includes(c) && !n.objetos[c]) e.push(`símbolo sin definir: ${c}`);
  for (const [letra, o] of Object.entries(n.objetos)) {
    const celdas = n.mapa.flatMap((f, y) => [...f].flatMap((c, x) => (c === letra ? [{ x, y }] : [])));
    const xs = celdas.map((c) => c.x), ys = celdas.map((c) => c.y);
    const area = (Math.max(...xs) - Math.min(...xs) + 1) * (Math.max(...ys) - Math.min(...ys) + 1);
    if (!celdas.length || area !== celdas.length) e.push(`${letra} tiene que ser un rectángulo completo`);
    if (FIJOS.includes(letra)) e.push(`${letra} es un símbolo reservado`);
    if (o.tipo === 'plataforma' && !o.dx === !o.dy) e.push(`${letra} necesita dx o dy, uno solo`);
    if (o.tipo === 'canon' && (area !== 1 || !(o.cada > 0))) e.push(`${letra} tiene que ocupar una casilla y tener cada > 0`);
    if (o.tipo !== 'boton' && 'canal' in o && !Object.values(n.objetos).some((b) => b.tipo === 'boton' && b.canal === o.canal)) e.push(`${letra} no tiene botón en su canal`);
  }
  for (const [r, v] of Object.entries(n.reglas ?? {})) {
    if (r === 'camara' && typeof v === 'string') { if (v !== 'grupo' && v !== 'propia') e.push('cámara desconocida'); continue; }
    const numeros = r === 'camara' ? [v?.avance] : r === 'semaforo' ? [v.verde, v.rojo] : r === 'compartido' || r === 'reaparecer' ? [] : [v];
    if (!REGLAS.includes(r) || numeros.some((x) => !(x > 0))) e.push(`regla inválida: ${r}`);
  }
  if (n.reglas?.niebla && n.reglas.reaparecer) e.push('con niebla no se puede reaparecer: el punto de control queda tapado');
  if (typeof n.reglas?.camara === 'object' && (n.reglas.reaparecer || n.reglas.oscuro)) e.push('la cámara que avanza no se combina con reaparecer ni oscuro');
  if (n.reglas?.oscuro && n.reglas.camara) e.push('a oscuras la cámara siempre es propia');
  if (texto.includes('!') && !n.reglas?.reaparecer) e.push('hay puntos de control pero falta la regla reaparecer');
  return e;
}
