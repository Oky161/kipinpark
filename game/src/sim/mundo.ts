// Simulación pura: sin Phaser, sin red, sin reloj. Coordenadas enteras en píxeles.

export const T = 16;
export const ANCHO = 12;
export const ALTO = 14;

const VEL = 1.5;
const GRAVEDAD = 0.25;
const SALTO = 4.5;
const RESORTE = 7;
const CAIDA_MAX = 5;
const COYOTE = 6;
const BUFFER = 6;
const PISO_AVISO = 30;
const PISO_AUSENTE = 150;

export const IZQ = 1;
export const DER = 2;
export const SALTAR = 4;
export const ENTRAR = 8;

/** Cantidad de jugadores: fija o relativa a los que hay en la partida. */
export type Cantidad = number | 'todos' | 'mitad';

export type Objeto =
  | { tipo: 'boton'; canal: string; requiere: Cantidad; modo: 'mantener' | 'fijo' }
  | { tipo: 'compuerta'; canal: string }
  | { tipo: 'bloque'; empuje: Cantidad }
  | { tipo: 'ascensor'; carga: Cantidad; sube: number; traba?: boolean };

export interface Nivel {
  id: string;
  nombre: string;
  pista: string;
  mapa: string[];
  objetos: Record<string, Objeto>;
}

export interface Caja { x: number; y: number; w: number; h: number }
export interface Jugador extends Caja {
  tipo: 'jugador'; id: number; vy: number; restoX: number; restoY: number;
  dir: number; piso: boolean; coyote: number; buffer: number; previo: number;
  andando: boolean; dentro: boolean;
}
interface Bloque extends Caja { tipo: 'bloque'; vy: number; restoY: number; pide: number; hay: number }
interface Ascensor extends Caja { tipo: 'ascensor'; base: number; tope: number; pide: number; hay: number; traba: boolean; trabado: boolean }
interface Boton extends Caja { canal: string; pide: number; hay: number; fijo: boolean; activo: boolean }
interface Compuerta extends Caja { canal: string; abierta: boolean }
interface Piso extends Caja { t: number }
type Movil = Jugador | Bloque | Ascensor;

export type Fase = 'jugando' | 'derrota' | 'victoria';

/** Lo único que viaja por la red y lo único que mira el dibujo. */
export interface Foto {
  tick: number; fase: Fase; abierto: boolean;
  js: { id: number; x: number; y: number; dir: number; piso: boolean; andando: boolean; dentro: boolean }[];
  farol: { x: number; y: number; de: number };
  bloques: { x: number; y: number; w: number; h: number; pide: number; hay: number }[];
  ascensores: { x: number; y: number; w: number; h: number; pide: number; hay: number; trabado: boolean }[];
  botones: { x: number; y: number; w: number; pide: number; hay: number; activo: boolean }[];
  compuertas: { x: number; y: number; w: number; h: number; abierta: boolean }[];
  pisos: { x: number; y: number; e: number }[];
}

export function escalar(c: Cantidad, n: number): number {
  if (c === 'todos') return n;
  if (c === 'mitad') return Math.ceil(n / 2);
  return Math.min(c, n);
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
    const n = ids.length;
    const zonas = new Map<string, Caja>();
    let inicio = { x: T, y: T };
    nivel.mapa.forEach((fila, f) => [...fila].forEach((c, k) => {
      const x = k * T, y = f * T;
      if (c === 'P') inicio = { x, y };
      else if (c === 'L') this.farol = { x: x + 3, y: y + 3, de: -1 };
      else if (c === 'G') this.portal = { x, y: y - T, w: T, h: T * 2 };
      else if (c === '^') this.espinas.push({ x: x + 2, y: y + 8, w: T - 4, h: 8 });
      else if (c === 'S') this.resortes.push({ x: x + 1, y: y + 9, w: T - 2, h: 7 });
      else if (c === '~') this.pisos.push({ x, y, w: T, h: 6, t: 0 });
      else if (nivel.objetos[c]) {
        const z = zonas.get(c);
        if (!z) zonas.set(c, { x, y, w: T, h: T });
        else {
          const x2 = Math.max(z.x + z.w, x + T), y2 = Math.max(z.y + z.h, y + T);
          z.x = Math.min(z.x, x); z.w = x2 - z.x; z.h = y2 - z.y;
        }
      }
    }));
    zonas.forEach((z, letra) => {
      const o = nivel.objetos[letra];
      if (o.tipo === 'boton') this.botones.push({ x: z.x, y: z.y + z.h - 4, w: z.w, h: 4, canal: o.canal, pide: escalar(o.requiere, n), hay: 0, fijo: o.modo === 'fijo', activo: false });
      if (o.tipo === 'compuerta') this.compuertas.push({ ...z, canal: o.canal, abierta: false });
      if (o.tipo === 'bloque') this.bloques.push({ ...z, tipo: 'bloque', vy: 0, restoY: 0, pide: escalar(o.empuje, n), hay: 0 });
      if (o.tipo === 'ascensor') this.ascensores.push({ ...z, h: 8, tipo: 'ascensor', base: z.y, tope: z.y - o.sube * T, pide: escalar(o.carga, n), hay: 0, traba: !!o.traba, trabado: false });
    });
    // Salen en fila desde P hacia la derecha; el mapa deja 8 lugares libres.
    ids.forEach((id, i) => this.jugadores.push({
      tipo: 'jugador', id, x: inicio.x + i * (ANCHO + 1), y: inicio.y + T - ALTO, w: ANCHO, h: ALTO,
      vy: 0, restoX: 0, restoY: 0, dir: 1, piso: true, coyote: 0, buffer: 0, previo: 0, andando: false, dentro: false,
    }));
  }

  private moviles(): Movil[] {
    return [...this.jugadores.filter((j) => !j.dentro), ...this.bloques, ...this.ascensores];
  }

  private paredEn(c: Caja): boolean {
    if (c.x < 0 || c.x + c.w > this.ancho) return true;
    for (let f = Math.floor(c.y / T); f <= Math.floor((c.y + c.h - 1) / T); f++)
      for (let k = Math.floor(c.x / T); k <= Math.floor((c.x + c.w - 1) / T); k++)
        if (this.nivel.mapa[f]?.[k] === '#') return true;
    return this.compuertas.some((d) => !d.abierta && toca(c, d))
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
      if (r === m || r.tipo === 'ascensor' || r.y + r.h !== m.y || solapeX(r, m) <= 0) return false;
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

  private caer(m: Jugador | Bloque): void {
    m.vy = Math.min(m.vy + GRAVEDAD, CAIDA_MAX);
    m.restoY += m.vy;
    let pasos = Math.trunc(m.restoY);
    m.restoY -= pasos;
    for (; pasos !== 0; pasos -= Math.sign(pasos)) {
      const ok = pasos > 0 ? this.libre(m, 0, 1) : this.subir(m);
      if (!ok) { m.vy = 0; m.restoY = 0; return; }
      if (pasos > 0) m.y++;
    }
  }

  /** Jugadores que empujan `b` hacia `s`, directamente o en cadena. */
  private empujando(b: Bloque, s: number, entradas: Map<number, number>): number {
    const tecla = s > 0 ? DER : IZQ;
    const cadena: Caja[] = [b];
    for (let i = 0; i < cadena.length; i++) {
      const c = cadena[i];
      for (const j of this.jugadores) {
        if (j.dentro || !j.piso || cadena.includes(j) || !((entradas.get(j.id) ?? 0) & tecla)) continue;
        const pegado = s > 0 ? j.x + j.w === c.x : j.x === c.x + c.w;
        if (pegado && j.y < c.y + c.h && c.y < j.y + j.h) cadena.push(j);
      }
    }
    return cadena.length - 1;
  }

  private mecanismos(): void {
    for (const b of this.botones) {
      const pisan = this.moviles().filter((m) => m.tipo !== 'ascensor' && m.y + m.h === b.y + b.h && solapeX(m, b) > 0);
      const pesan = new Set<Movil>();
      for (const m of pisan) this.pila(m).forEach((q) => pesan.add(q));
      b.hay = [...pesan].some((m) => m.tipo === 'bloque') ? b.pide : pesan.size;
      b.activo = b.hay >= b.pide || (b.fijo && b.activo);
    }
    for (const d of this.compuertas) {
      const abre = this.botones.some((b) => b.canal === d.canal && b.activo);
      // No se cierra encima de nadie.
      if (abre) d.abierta = true;
      else if (d.abierta && !this.moviles().some((m) => toca(m, d))) d.abierta = false;
    }
    for (const a of this.ascensores) {
      a.hay = this.pila(a).filter((m) => m.tipo === 'jugador').length;
      if (a.hay >= a.pide || a.trabado) { if (a.y > a.tope) this.subir(a); }
      else if (a.y < a.base && this.tick % 2 === 0) this.bajarConCarga(a);
      if (a.traba && a.y === a.tope) a.trabado = true;
    }
    for (const p of this.pisos) {
      if (p.t > 0) {
        p.t++;
        if (p.t > PISO_AVISO + PISO_AUSENTE) p.t = this.moviles().some((m) => toca(m, p)) ? p.t - 1 : 0;
      } else if (this.moviles().some((m) => m.y + m.h === p.y && solapeX(m, p) > 0)) p.t = 1;
    }
  }

  paso(entradas: Map<number, number>): void {
    if (this.fase !== 'jugando') return;
    this.tick++;
    this.mecanismos();

    for (const b of this.bloques) {
      const der = this.empujando(b, 1, entradas), izq = this.empujando(b, -1, entradas);
      b.hay = Math.max(der, izq);
      const s = der >= b.pide ? 1 : izq >= b.pide ? -1 : 0;
      if (s && der !== izq && !this.libre(b, 0, 1)) this.moverX(b, s);
      this.caer(b);
    }

    const activos = this.jugadores.filter((j) => !j.dentro).sort((a, b) => b.y - a.y || a.id - b.id);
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
          if (Math.sign(j.restoX) !== s || !this.moverX(j, s)) { j.restoX = 0; break; }
        }
      } else j.restoX = 0;

      j.piso = j.vy >= 0 && !this.libre(j, 0, 1);
      j.coyote = j.piso ? COYOTE : Math.max(0, j.coyote - 1);
      j.buffer = nuevo & SALTAR ? BUFFER : Math.max(0, j.buffer - 1);
      const cargado = this.encima(j).some((m) => m.tipo === 'jugador');
      if (j.buffer && j.coyote && !cargado) {
        j.vy = -SALTO; j.restoY = 0; j.buffer = 0; j.coyote = 0; j.piso = false;
      }
      this.caer(j);

      if (j.vy >= 0 && this.resortes.some((r) => toca(j, r))) { j.vy = -RESORTE; j.restoY = 0; j.coyote = 0; }
      if (j.y > this.alto || this.espinas.some((p) => toca(j, p))) { this.fase = 'derrota'; return; }
      if (this.farol.de < 0 && toca(j, { x: this.farol.x, y: this.farol.y, w: 10, h: 12 })) this.farol.de = j.id;
      if (toca(j, this.portal)) {
        if (this.farol.de === j.id) this.abierto = true;
        if (this.abierto && nuevo & ENTRAR) j.dentro = true;
      }
    }
    const p = this.jugadores.find((j) => j.id === this.farol.de);
    if (p) { this.farol.x = p.x + 1; this.farol.y = p.y - 13; }
    if (this.jugadores.every((j) => j.dentro)) this.fase = 'victoria';
  }

  foto(): Foto {
    return {
      tick: this.tick, fase: this.fase, abierto: this.abierto, farol: { ...this.farol },
      // Con la fracción acumulada: la física va por píxeles enteros, el dibujo no.
      js: this.jugadores.map(({ id, x, y, restoX, restoY, dir, piso, andando, dentro }) => ({
        id, x: x + restoX, y: piso ? y : y + Math.round(restoY * 100) / 100, dir, piso, andando, dentro,
      })),
      bloques: this.bloques.map(({ x, y, w, h, pide, hay }) => ({ x, y, w, h, pide, hay })),
      ascensores: this.ascensores.map(({ x, y, w, h, pide, hay, trabado }) => ({ x, y, w, h, pide, hay, trabado })),
      botones: this.botones.map(({ x, y, w, pide, hay, activo }) => ({ x, y, w, pide, hay, activo })),
      compuertas: this.compuertas.map(({ x, y, w, h, abierta }) => ({ x, y, w, h, abierta })),
      pisos: this.pisos.map(({ x, y, t }) => ({ x, y, e: t === 0 ? 0 : t < PISO_AVISO ? 1 : 2 })),
    };
  }
}

/** Devuelve los problemas de un archivo de nivel; vacío si está bien. */
export function validar(n: Nivel): string[] {
  const e: string[] = [];
  const texto = n.mapa.join('');
  if (n.mapa.some((f) => f.length !== n.mapa[0].length)) e.push('las filas no miden lo mismo');
  for (const c of 'PLG') if (texto.split(c).length !== 2) e.push(`tiene que haber exactamente un ${c}`);
  for (const c of new Set(texto)) if (!'#.PLG^S~'.includes(c) && !n.objetos[c]) e.push(`símbolo sin definir: ${c}`);
  for (const [letra, o] of Object.entries(n.objetos)) {
    const celdas = n.mapa.flatMap((f, y) => [...f].flatMap((c, x) => (c === letra ? [{ x, y }] : [])));
    const xs = celdas.map((c) => c.x), ys = celdas.map((c) => c.y);
    const area = (Math.max(...xs) - Math.min(...xs) + 1) * (Math.max(...ys) - Math.min(...ys) + 1);
    if (!celdas.length || area !== celdas.length) e.push(`${letra} tiene que ser un rectángulo completo`);
    if (o.tipo === 'compuerta' && !Object.values(n.objetos).some((b) => b.tipo === 'boton' && b.canal === o.canal)) e.push(`${letra} no tiene botón en su canal`);
  }
  return e;
}
