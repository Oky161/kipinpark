// Simulación pura: sin Phaser, sin red, sin reloj. Coordenadas enteras en píxeles.

import { DER, ENTRAR, IZQ, SALTAR } from './teclas';
import { Encastre, FotoEncastre, LADO } from './encastre';

export const T = 16;
export const ANCHO = 12;
export const ALTO = 14;

const VEL = 1.5;
const GRAVEDAD = 0.4;
const SALTO = 5.5;
/** Salto corto: al soltar la tecla subiendo, desde qué parte de la velocidad inicial se corta y cuánta queda. Con un toque sube una casilla. */
const CORTE = { desde: 0.79, queda: 0.36 };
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
/** Pasos que tiene que esperar la lámpara entre un pase y otro. */
const PASE = 30;
/** Rebote sobre un gomoso: normal y manteniendo saltar. */
const REBOTE_ALTO = 6.3;
const ALETEO = 3;
const SALTO_CUESTA = 20;
const RELOJ_SUMA = 10;
const DISPARO = 4;
/** Velocidad con la que la pelota tiene que llegar a un ladrillo para gastarlo: apoyada o rodando no alcanza. */
const ROMPE = 1.2;
/** Casillas que sube un impulsor si el nivel no dice otra cosa. */
const ARCO = 3;
/** Habilidades: velocidad del salto alto, caída máxima planeando y pasos entre un golpe y otro. */
const SALTO_ALTO = 7.6;
const PLANEO = 0.6;
const GOLPE = 12;
export const PODERES = ['salto', 'fuerza', 'romper', 'planear', 'techo'] as const;
export type Da = typeof PODERES[number];
/** Vehículo: lo que mide, en casillas, y cómo acelera, se deja ir, frena y retrocede. */
const CARRO = { w: 3, h: 2, vel: 3, acelera: 0.04, roce: 0.015, freno: 0.12, atras: 0.8 };
/** Píxeles por paso que se resbala un jugador. */
const RESBALA = 2;
/** Vehículo en una rampa: lo más rápido que sube, cuánto pierde subiendo de más y cuánto gana bajando. */
const CUESTA = { vel: 1.8, pierde: 0.08, gana: 0.03 };
/** Alto del hueco entre columnas al empezar, en casillas. */
const HUECO = 4.5;
/** Lo que mide cada tamaño de personaje. */
export const TAMANOS = { chico: { w: 7, h: 8 }, normal: { w: ANCHO, h: ALTO }, grande: { w: 20, h: 26 } };
export type Tamano = keyof typeof TAMANOS;
/** Símbolos del mapa que son pared: suelo y cintas. */
export const SOLIDOS = '#<>';

export { IZQ, DER, SALTAR, ENTRAR };

/** Cantidad de jugadores: fija o relativa a los que hay en la partida. */
export type Cantidad = number | 'todos' | 'mitad' | 'doble';

export type Objeto =
  | { tipo: 'boton'; canal: string; requiere: Cantidad | 'bloque'; modo: 'mantener' | 'fijo' | 'tiempo'; segundos?: number }
  | { tipo: 'compuerta'; canal: string }
  | { tipo: 'bloque'; empuje: Cantidad; dueno?: number }
  | { tipo: 'ascensor'; carga: Cantidad; sube: number; traba?: boolean }
  | { tipo: 'puente'; canal: string }
  | { tipo: 'plataforma'; dx?: number; dy?: number; canal?: string }
  | { tipo: 'canon'; dir: 'izq' | 'der'; cada: number; canal?: string }
  | { tipo: 'viento'; dir: 'arriba' | 'izq' | 'der'; canal?: string }
  | { tipo: 'rayo'; prendido?: number; apagado?: number; canal?: string }
  | { tipo: 'tamano'; a: Tamano }
  | { tipo: 'diana'; canal: string; pide?: Cantidad }
  | { tipo: 'ladrillo'; golpes?: number; canal?: string }
  | { tipo: 'semilla'; dueno: number }
  /** Con `fuerza` negativa se cae hacia arriba. */
  | { tipo: 'gravedad'; fuerza: number; canal?: string }
  /** Marcador: quien lo toca queda cayendo para ese lado hasta tocar otro. */
  | { tipo: 'giro'; a: 'arriba' | 'abajo' }
  /** `dir`: hacia dónde sube. Tan ancha como alta es empinada; el doble de ancha, suave. */
  | { tipo: 'rampa'; dir: 'izq' | 'der'; resbala?: boolean }
  | { tipo: 'impulsor'; dir: 'izq' | 'der'; largo: number; alto?: number }
  | { tipo: 'poder'; da: Da; cuantos?: Cantidad }
  | { tipo: 'grieta' }
  | { tipo: 'vehiculo' };

/** Modificadores que valen para todo el nivel. */
export interface Reglas {
  /** Largo de la cuerda que une a cada jugador con el siguiente, en casillas. */
  cuerda?: number;
  /** Segundos para terminar. */
  tiempo?: number;
  /** Segundos de la cuenta propia de cada jugador; si una se agota, pierden todos. */
  relojes?: number;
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
  /** Quien cae al vacío vuelve a caer del cielo en su último punto de control. Lo demás siempre reinicia el nivel. */
  reaparecer?: boolean;
  /**
   * `grupo` (por defecto): todos ven lo mismo y se aleja para que entren todos. `propia`: cada uno se sigue a sí mismo.
   * `avance`: se mueve sola, a tantas casillas por segundo; nadie puede salir de cuadro y al que se atrasa lo empuja.
   */
  camara?: 'grupo' | 'propia' | { avance: number };
  /** Casillas a las que se puede atraer a un compañero con la tecla de interactuar; otra vez la tecla lo lanza. */
  mano?: number;
  /** Segundos de movimiento por jugador, en una barra de todo el equipo. */
  energia?: number;
  /** Se mueven por grupos: `de` jugadores por vez, durante `segundos`. */
  turnos?: { de: Cantidad; segundos: number };
  /** La lámpara aparece recién al juntar todas las semillas. */
  escondido?: boolean;
  /** Cada toque de saltar da un aleteo, también en el aire. */
  vuelo?: boolean;
  /** Obstáculos que cruzan la pantalla cada vez más rápido. */
  oleada?: { tipo: 'columnas' | 'rodillos'; cada: number; vel: number; hueco?: number };
  /** Todos contra todos: quién gana. */
  duelo?: 'ultimo' | 'altura' | 'reloj' | 'semillas' | 'territorio';
  /** Cuántas de las pelotas del mapa se usan, de izquierda a derecha. */
  pelotas?: Cantidad;
  /** Cada jugador es una pieza que cae. `cada`: segundos por casilla. `meta`: filas para ganar; sin ella no termina. */
  encastre?: { cada: number; meta?: number };
  /** La tecla de interactuar da vuelta la gravedad: la `propia` o la de `todos` los jugadores. */
  girar?: 'propia' | 'todos';
}

export interface Nivel {
  id: string;
  nombre: string;
  pista: string;
  mapa: string[];
  objetos: Record<string, Objeto>;
  reglas?: Reglas;
  /** Sin este campo es un nivel de la campaña. */
  modo?: 'sinfin' | 'duelo';
  /** Grupo del selector; lo pone `niveles.js` según `orden.json`. */
  mundo?: string;
}

export interface Caja { x: number; y: number; w: number; h: number }
/** Lo que puede caer al revés. */
interface Cuerpo extends Caja {
  /** Hacia dónde cae: 1 abajo, -1 arriba. */
  s: number;
  /** Dado vuelta por un marcador o una tecla, fuera de lo que diga la zona donde está. */
  vuelta: boolean;
}
export interface Jugador extends Cuerpo {
  tipo: 'jugador'; id: number; vy: number; restoX: number; restoY: number;
  dir: number; piso: boolean; coyote: number; buffer: number; previo: number;
  andando: boolean; dentro: boolean; cuelga: boolean;
  /** Pasos que faltan para reaparecer; 0 si está en juego. */
  muerto: number;
  /** Último punto de control que tocó; -1 es el inicio. */
  posta: number;
  /** Quién lo lleva guardado (regla `mano`); 0 si nadie. */
  en: number;
  /** Pasos que le quedan volando en línea recta después de un disparo, con signo. */
  tiro: number;
  /** Píxeles por paso hacia un costado mientras vuela por un impulsor; 0 si no. */
  envion: number;
  /** Pasos que le quedan a su reloj (regla `relojes`). */
  queda: number;
  /** Va arriba del vehículo; -1 si se bajó y todavía lo está tocando. */
  auto: number;
  /** Cae despacio, con la habilidad de planear. */
  planea: boolean;
  /** Pasos hasta que puede volver a romper. */
  golpe: number;
  /** Se está yendo por una rampa resbalosa. */
  resbala: boolean;
  /** Velocidad con la que saltó, mientras sube y todavía se puede cortar el salto; 0 si no. */
  salto: number;
}
/** Una habilidad del mapa. `de`: quién la lleva; `dejo`: quién la soltó y todavía la está tocando. */
interface Poder extends Caja { da: Da; de: number; dejo: number; x0: number; y0: number; vy: number }
interface Vehiculo extends Caja { x0: number; y0: number; vx: number; vy: number; restoX: number; restoY: number; coyote: number; buffer: number; previo: boolean; quieto: number; posta: number; muerto: number;
  /** Avanzar, frenar y saltar: 0 nadie aprieta, 1 no alcanzan, 2 funciona. */
  partes: number[] }
interface Bloque extends Cuerpo { tipo: 'bloque'; de: number; vy: number; restoY: number; pide: number; hay: number }
interface Ascensor extends Caja { tipo: 'ascensor'; base: number; tope: number; pide: number; hay: number; traba: boolean; trabado: boolean; cede: number }
interface Boton extends Caja { techo: boolean; canal: string; caja: boolean; pide: number; hay: number; fijo: boolean; activo: boolean; dura: number; queda: number }
interface Compuerta extends Caja { canal: string; abierta: boolean }
interface Puente extends Caja { canal: string; firme: boolean }
interface Plataforma extends Caja { tipo: 'plataforma'; eje: 'x' | 'y'; desde: number; hasta: number; canal: string; ida: boolean; pausa: number }
interface Canon extends Caja { dir: number; cada: number; canal: string; apagado: boolean }
interface Tiro extends Caja { id: number; dir: number }
/** Clase 0: se lo pisa y desaparece. 1: gomoso, invencible, rebota al pisarlo. 2: erizo, invencible y mortal por todos lados. */
interface Bicho extends Caja { id: number; dir: number; clase: number }
interface Viento extends Caja { dir: 'arriba' | 'izq' | 'der'; canal: string; activo: boolean }
interface Zona extends Caja { fuerza: number; canal: string; activo: boolean }
/** `vx` y `vy`: el envión que da. `s`: a quién lanza, a los derechos (1) o a los que van por el techo (-1). */
interface Impulsor extends Caja { vx: number; vy: number; s: number }
/** `sube`: 1 si sube hacia la derecha, -1 si no. `pend`: píxeles de ancho por cada uno de alto. */
export interface Rampa extends Caja { sube: number; pend: number; resbala: boolean }
interface Rayo extends Caja { prendido: number; apagado: number; canal: string; e: number }
interface Pelota extends Cuerpo { x0: number; y0: number; vx: number; vy: number; rx: number; ry: number; espera: number;
  /** Último que la tocó y cuántas veces la tocaron. */
  de: number; toques: number }
/** `grupo`: la letra de su objeto. */
interface Ladrillo extends Caja { golpes: number; grupo: string }
interface Roca extends Caja { id: number; vx: number; resto: number; cuenta: boolean }
interface Piso extends Caja { t: number }
type Movil = Jugador | Bloque | Ascensor | Plataforma;

/** `fin` es el cierre de los modos con puntaje. */
export type Fase = 'jugando' | 'derrota' | 'victoria' | 'fin';

/** Lo único que viaja por la red y lo único que mira el dibujo. */
export interface Foto {
  tick: number; fase: Fase; abierto: boolean;
  js: { id: number; x: number; y: number; dir: number; piso: boolean; andando: boolean; dentro: boolean; muerto: boolean; posta: number; w: number; h: number; en: number; activo: boolean;
    /** Vuela por un impulsor. */
    lanzado: boolean;
    /** Va arriba del vehículo. */
    auto: boolean; planea: boolean;
    /** Hacia dónde cae: 1 abajo, -1 arriba. */
    s: number; resbala: boolean;
    /** Segundos de su propio reloj; -1 si el nivel no los usa. */
    queda: number }[];
  farol: { x: number; y: number; de: number; oculto: boolean };
  /** `de`: el único que puede empujarlo; 0 si puede cualquiera. */
  bloques: { x: number; y: number; w: number; h: number; pide: number; hay: number; de: number;
    /** Cuánto baja o sube por cada píxel a la derecha; 0 si está derecha. */
    inclina: number }[];
  ascensores: { x: number; y: number; w: number; h: number; pide: number; hay: number; traba: boolean; trabado: boolean }[];
  botones: { x: number; y: number; w: number; pide: number; hay: number; activo: boolean; queda: number; caja: boolean; fijo: boolean; techo: boolean }[];
  compuertas: { x: number; y: number; w: number; h: number; abierta: boolean; queda: number }[];
  /** `e`: 0 firme, 1 por romperse, de 2 a 3 roto y volviendo. */
  pisos: { x: number; y: number; e: number }[];
  puentes: { x: number; y: number; w: number; h: number; firme: boolean; queda: number }[];
  plataformas: { x: number; y: number; w: number; h: number }[];
  canones: { x: number; y: number; dir: number; apagado: boolean }[];
  tiros: { id: number; x: number; y: number }[];
  bichos: { id: number; x: number; y: number; dir: number; clase: number }[];
  /** `quieto`: alguien lo está mirando. */
  fantasmas: { x: number; y: number; quieto: boolean }[];
  vientos: { x: number; y: number; w: number; h: number; dir: string; activo: boolean }[];
  gravedades: { x: number; y: number; w: number; h: number; fuerza: number; activo: boolean }[];
  impulsores: { x: number; y: number; w: number; h: number; dir: number; techo: boolean }[];
  giros: { x: number; y: number; w: number; h: number; arriba: boolean }[];
  poderes: { x: number; y: number; da: string; de: number }[];
  grietas: { x: number; y: number }[];
  /** `faltan`: cuántos no subieron. */
  vehiculo: { x: number; y: number; w: number; h: number; vx: number; faltan: number; muerto: boolean; partes: number[]; inclina: number } | null;
  /** `e`: 0 apagado, 1 por prenderse, 2 prendido. */
  rayos: { x: number; y: number; w: number; h: number; e: number }[];
  tamanos: { x: number; y: number; w: number; h: number; a: string }[];
  escudos: { x: number; y: number; de: number }[];
  pelotas: { x: number; y: number; de: number; toques: number }[];
  dianas: { x: number; y: number; w: number; h: number; activo: boolean; faltan: number }[];
  ladrillos: { x: number; y: number; golpes: number }[];
  /** Duelo de territorio: casillas pintadas (fila por ancho del mapa más columna) y de quién son. */
  pintadas: { c: number; de: number }[];
  encastre: FotoEncastre | null;
  relojes: { x: number; y: number }[];
  rocas: { id: number; x: number; y: number; w: number; h: number }[];
  /** De 0 a 1; -1 si no hay. */
  energia: number;
  /** Puntaje del equipo en los modos sin fin. */
  puntos: number;
  /** Puntaje de cada uno en los duelos y quiénes ganaron. */
  marcador: { id: number; p: number }[];
  ganan: number[];
  /** `de`: el único que puede juntarla; 0 si puede cualquiera. */
  semillas: { x: number; y: number; de: number }[];
  /** Semillas que tenía el nivel al empezar. */
  total: number;
  /** Segundos que quedan; -1 si no hay límite y -2 si hay que adivinarlos. */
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
  if (c === 'doble') return n * 2;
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

/** Teclas del vehículo que maneja el jugador `i` de `n`: derecha avanza, izquierda frena, saltar salta. */
export function parte(i: number, n: number): number {
  if (n === 1) return DER | IZQ | SALTAR;
  if (n === 2) return i ? IZQ | SALTAR : DER;
  return [DER, IZQ, SALTAR][i % 3];
}

const toca = (a: Caja, b: Caja) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const peso = (m: { tipo: string; h: number }) => (m.tipo === 'jugador' && m.h > ALTO ? 2 : 1);
const cx = (c: Caja) => c.x + c.w / 2;
const cy = (c: Caja) => c.y + c.h / 2;
/** Un rayo va a lo largo de su zona: acostado si es más ancha que alta. */
export const acostado = (r: { w: number; h: number }) => r.w > r.h;
/** Lo que quema de un rayo: la franja del medio, lo mismo que ocupa el dibujo. */
const filo = (r: Caja): Caja => (acostado(r) ? { x: r.x, y: r.y + r.h / 2 - 4, w: r.w, h: 8 } : { x: r.x + r.w / 2 - 4, y: r.y, w: 8, h: r.h });
const solapeX = (a: Caja, b: Caja) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
/** ¿`c` se mete en la parte maciza de la rampa? Manda la columna más alta que pisa. */
const entra = (c: Caja, r: Rampa) => {
  if (c.x >= r.x + r.w || c.x + c.w <= r.x || c.y >= r.y + r.h) return false;
  const k = r.sube > 0 ? Math.min(c.x + c.w, r.x + r.w) - r.x : r.x + r.w - Math.max(c.x, r.x);
  return c.y + c.h > r.y + r.h - Math.floor(k / r.pend);
};

/** Rectángulo de cada letra del mapa, en píxeles. */
function zonasDe(nivel: Nivel): Map<string, Caja> {
  const zonas = new Map<string, Caja>();
  nivel.mapa.forEach((fila, f) => [...fila].forEach((c, k) => {
    if (!nivel.objetos[c]) return;
    const x = k * T, y = f * T, z = zonas.get(c);
    if (!z) { zonas.set(c, { x, y, w: T, h: T }); return; }
    const x2 = Math.max(z.x + z.w, x + T), y2 = Math.max(z.y + z.h, y + T);
    z.x = Math.min(z.x, x); z.w = x2 - z.x; z.h = y2 - z.y;
  }));
  return zonas;
}
/** Las rampas no cambian en todo el nivel: el dibujo las saca de acá y no de la foto. */
export function rampasDe(nivel: Nivel): Rampa[] {
  return [...zonasDe(nivel)].flatMap(([letra, z]) => {
    const o = nivel.objetos[letra];
    return o.tipo === 'rampa' ? [{ ...z, sube: o.dir === 'izq' ? -1 : 1, pend: z.w > z.h ? 2 : 1, resbala: !!o.resbala }] : [];
  });
}
/** ¿Hay algo en el nivel que dé vuelta la gravedad? */
export const invertible = (n: Nivel): boolean => !!n.reglas?.girar
  || Object.values(n.objetos).some((o) => o.tipo === 'giro' || (o.tipo === 'gravedad' && o.fuerza < 0) || (o.tipo === 'poder' && o.da === 'techo'));
/** Donde se camina por el techo, lo que está pegado arriba y no tiene suelo abajo va dado vuelta: espinas, resortes, botones e impulsores. */
export function cuelga(n: Nivel, f: number, k: number): boolean {
  const es = (y: number) => SOLIDOS.includes(n.mapa[y]?.[k] || '.');
  return invertible(n) && es(f - 1) && !es(f + 1);
}

export class Mundo {
  jugadores: Jugador[] = [];
  bloques: Bloque[] = [];
  ascensores: Ascensor[] = [];
  botones: Boton[] = [];
  compuertas: Compuerta[] = [];
  pisos: Piso[] = [];
  resortes: (Caja & { s: number })[] = [];
  readonly rampas: Rampa[];
  giros: (Caja & { arriba: boolean })[] = [];
  /** Con la regla `girar: "todos"`, si están todos dados vuelta. */
  private volteado = false;
  private readonly invierte: boolean;
  espinas: Caja[] = [];
  puentes: Puente[] = [];
  plataformas: Plataforma[] = [];
  canones: Canon[] = [];
  tiros: Tiro[] = [];
  bichos: Bicho[] = [];
  semillas: (Caja & { de: number })[] = [];
  fantasmas: (Caja & { quieto: boolean; resto: number })[] = [];
  vientos: Viento[] = [];
  gravedades: Zona[] = [];
  impulsores: Impulsor[] = [];
  poderes: Poder[] = [];
  /** Bloques que solo rompe quien tiene la habilidad. */
  grietas: Caja[] = [];
  vehiculo: Vehiculo | null = null;
  rayos: Rayo[] = [];
  tamanos: (Caja & { a: Tamano })[] = [];
  escudos: (Caja & { de: number })[] = [];
  pelotas: Pelota[] = [];
  dianas: (Caja & { canal: string; activo: boolean; faltan: number })[] = [];
  ladrillos: Ladrillo[] = [];
  /** Grupos de ladrillos que activan un canal al romperse todos. */
  private muros: { grupo: string; canal: string }[] = [];
  pintadas = new Map<number, number>();
  readonly encastre: Encastre | null = null;
  relojes: Caja[] = [];
  prohibidos: Caja[] = [];
  medios: Caja[] = [];
  /** Pisos que se traspasan desde abajo: solo frenan a quien cae sobre ellos. */
  pasables: Caja[] = [];
  rocas: Roca[] = [];
  puntos = 0;
  marcador = new Map<number, number>();
  ganan: number[] = [];
  /** Pasos de movimiento gastados por el equipo. */
  gasto = 0;
  private extra = 0;
  private encuadre = 0;
  private lanzadas = 0;
  private lugares: (Caja & { de: number })[] = [];
  /** Pares de jugadores que se están tocando. */
  private pegados = new Set<string>();
  private entradas = new Map<number, number>();
  readonly total: number;
  readonly reglas: Reglas;
  readonly mandos: { id: number; b: number }[] = [];
  private tirados = 0;
  /** Puntos de control, de izquierda a derecha. */
  postas: Caja[] = [];
  private inicio = { x: T, y: T };
  private pase = -PASE;
  // Fuera del mapa: los modos con puntaje no tienen lámpara ni portal.
  farol = { x: -999, y: -999, de: -1 };
  portal: Caja = { x: -999, y: -999, w: T, h: T };
  abierto = false;
  fase: Fase = 'jugando';
  tick = 0;
  readonly ancho: number;
  readonly alto: number;

  constructor(readonly nivel: Nivel, ids: number[], private azar = 1) {
    this.ancho = nivel.mapa[0].length * T;
    this.alto = nivel.mapa.length * T;
    this.reglas = nivel.reglas ?? {};
    if (this.reglas.compartido) {
      this.mandos = ids.map((id, i) => ({ id, b: mando(i, ids.length) }));
      ids = ids.slice(0, 1);
    }
    const n = ids.length;
    this.rampas = rampasDe(nivel);
    this.invierte = invertible(nivel);
    nivel.mapa.forEach((fila, f) => [...fila].forEach((c, k) => {
      const x = k * T, y = f * T;
      if (c === 'P') this.inicio = { x, y };
      else if (c === '!') this.postas.push({ x, y, w: T, h: T });
      else if (c === 'L') this.farol = { x: x + 3, y: y + 3, de: -1 };
      else if (c === 'G') this.portal = { x, y: y - T, w: T, h: T * 2 };
      else if (c === '^') this.espinas.push({ x: x + 2, y: cuelga(nivel, f, k) ? y : y + 8, w: T - 4, h: 8 });
      else if (c === 'S') { const techo = cuelga(nivel, f, k); this.resortes.push({ x: x + 1, y: techo ? y : y + 9, w: T - 2, h: 7, s: techo ? -1 : 1 }); }
      else if (c === '~') this.pisos.push({ x, y, w: T, h: 6, t: 0 });
      else if (c === '*') this.semillas.push({ x: x + 4, y: y + 4, w: 8, h: 8, de: 0 });
      else if ('%$&'.includes(c)) this.bichos.push({ id: this.bichos.length, x: x + 2, y: y + 6, w: 12, h: 10, dir: -1, clase: '%$&'.indexOf(c) });
      else if (c === '?') this.fantasmas.push({ x: x + 1, y: y + 1, w: 14, h: 14, quieto: false, resto: 0 });
      else if (c === ')') this.escudos.push({ x: x + 4, y: y + 2, w: 8, h: 14, de: 0 });
      else if (c === '(') this.pelotas.push({ x: x + 3, y: y + 6, w: 10, h: 10, x0: x + 3, y0: y + 6, vx: 0, vy: 0, rx: 0, ry: 0, espera: 0, de: 0, toques: 0, s: 1, vuelta: false });
      else if (c === '@') this.relojes.push({ x: x + 3, y: y + 3, w: 10, h: 10 });
      else if (c === '_') this.prohibidos.push({ x: x + 1, y: cuelga(nivel, f, k) ? y : y + 12, w: T - 2, h: 4 });
      else if (c === '-') this.pasables.push({ x, y, w: T, h: 6 });
      else if (c === '=') this.medios.push({ x, y, w: T, h: T / 2 });
    }));
    this.postas.sort((a, b) => a.x - b.x);
    zonasDe(nivel).forEach((z, letra) => {
      const o = nivel.objetos[letra], techo = cuelga(nivel, z.y / T, z.x / T);
      if (o.tipo === 'giro') this.giros.push({ ...z, arriba: o.a === 'arriba' });
      if (o.tipo === 'boton') this.botones.push({ x: z.x, y: techo ? z.y : z.y + z.h - 4, w: z.w, h: 4, techo, canal: o.canal, caja: o.requiere === 'bloque', pide: o.requiere === 'bloque' ? 1 : escalar(o.requiere, n), hay: 0, fijo: o.modo === 'fijo', activo: false, dura: o.modo === 'tiempo' ? Math.round((o.segundos ?? 3) * 60) : 0, queda: 0 });
      if (o.tipo === 'compuerta') this.compuertas.push({ ...z, canal: o.canal, abierta: false });
      if (o.tipo === 'bloque') this.bloques.push({ ...z, tipo: 'bloque', s: 1, vuelta: false, vy: 0, restoY: 0, pide: escalar(o.empuje, n), hay: 0, de: o.dueno ? ids[(o.dueno - 1) % n] : 0 });
      if (o.tipo === 'ascensor') this.ascensores.push({ ...z, h: 8, tipo: 'ascensor', base: z.y, tope: z.y - o.sube * T, pide: escalar(o.carga, n), hay: 0, traba: !!o.traba, trabado: false, cede: 0 });
      if (o.tipo === 'puente') this.puentes.push({ ...z, h: 8, canal: o.canal, firme: false });
      if (o.tipo === 'plataforma') {
        const eje = o.dx ? 'x' : 'y';
        this.plataformas.push({ ...z, h: 8, tipo: 'plataforma', eje, desde: z[eje], hasta: z[eje] + (o.dx || o.dy || 0) * T, canal: o.canal ?? '', ida: true, pausa: 0 });
      }
      if (o.tipo === 'canon') this.canones.push({ ...z, dir: o.dir === 'izq' ? -1 : 1, cada: Math.round(o.cada * 60), canal: o.canal ?? '', apagado: false });
      if (o.tipo === 'viento') this.vientos.push({ ...z, dir: o.dir, canal: o.canal ?? '', activo: false });
      if (o.tipo === 'semilla') for (let y = z.y; y < z.y + z.h; y += T) for (let x = z.x; x < z.x + z.w; x += T) this.semillas.push({ x: x + 4, y: y + 4, w: 8, h: 8, de: ids[(o.dueno - 1) % n] });
      if (o.tipo === 'gravedad') this.gravedades.push({ ...z, fuerza: o.fuerza, canal: o.canal ?? '', activo: !o.canal });
      if (o.tipo === 'impulsor') {
        // Envión para subir `alto` y caer a `largo` casillas, a la misma altura y con la gravedad de siempre.
        const vy = GRAVEDAD / 2 + Math.sqrt(2 * GRAVEDAD * (o.alto ?? ARCO) * T), pasos = 2 * vy / GRAVEDAD - 1;
        this.impulsores.push({ x: z.x, y: techo ? z.y : z.y + T - 5, w: z.w, h: 5, s: techo ? -1 : 1, vx: (o.dir === 'izq' ? -1 : 1) * o.largo * T / pasos, vy });
      }
      if (o.tipo === 'poder') {
        const c = o.cuantos === undefined ? Math.ceil(n / 4) : escalar(o.cuantos, n);
        for (let i = 0; i < c; i++) {
          const x = Math.round(z.x + (i + 0.5) * z.w / c - 5), y = z.y + z.h - 10;
          this.poderes.push({ x, y, w: 10, h: 10, x0: x, y0: y, da: o.da, de: 0, dejo: 0, vy: 0 });
        }
      }
      if (o.tipo === 'grieta') for (let y = z.y; y < z.y + z.h; y += T) for (let x = z.x; x < z.x + z.w; x += T) this.grietas.push({ x, y, w: T, h: T });
      if (o.tipo === 'vehiculo') this.vehiculo = { ...z, x0: z.x, y0: z.y, vx: 0, vy: 0, restoX: 0, restoY: 0, coyote: 0, buffer: 0, previo: false, quieto: 0, posta: -1, muerto: 0, partes: [0, 0, 0] };
      if (o.tipo === 'rayo') this.rayos.push({ ...z, prendido: Math.round((o.prendido ?? 1) * 60), apagado: Math.round((o.apagado ?? 0) * 60), canal: o.canal ?? '', e: 0 });
      if (o.tipo === 'tamano') this.tamanos.push({ ...z, a: o.a });
      if (o.tipo === 'diana') this.dianas.push({ ...z, canal: o.canal, activo: false, faltan: escalar(o.pide ?? 1, n) });
      if (o.tipo === 'ladrillo') {
        for (let y = z.y; y < z.y + z.h; y += T) for (let x = z.x; x < z.x + z.w; x += T) this.ladrillos.push({ x, y, w: T, h: T, golpes: o.golpes ?? 1, grupo: letra });
        if (o.canal) this.muros.push({ grupo: letra, canal: o.canal });
      }
    });
    this.pelotas.sort((a, b) => a.x - b.x);
    if (this.reglas.pelotas) this.pelotas.length = Math.min(this.pelotas.length, escalar(this.reglas.pelotas, n));
    this.lugares = this.semillas;
    if (this.reglas.duelo === 'semillas') this.semillas = [this.lugares[Math.floor(this.sorteo() * this.lugares.length)]];
    if (this.reglas.duelo) ids.forEach((id) => this.marcador.set(id, this.reglas.duelo === 'reloj' ? -1 : 0));
    this.total = this.reglas.duelo ? 0 : this.semillas.length;
    // Salen en fila desde P hacia la derecha; el mapa deja 8 lugares libres.
    ids.forEach((id, i) => this.jugadores.push({
      tipo: 'jugador', id, x: this.inicio.x + i * (ANCHO + 1), y: this.inicio.y + T - ALTO, w: ANCHO, h: ALTO,
      vy: 0, restoX: 0, restoY: 0, dir: 1, piso: true, coyote: 0, buffer: 0, previo: 0, andando: false, dentro: false, cuelga: false, muerto: 0, posta: -1, en: 0, tiro: 0, envion: 0, queda: (this.reglas.relojes ?? 0) * 60, auto: 0, planea: false, golpe: 0, s: 1, vuelta: false, resbala: false, salto: 0,
    }));
    if (this.reglas.encastre) {
      // Una fila menos de las que entran: arriba va el cartel.
      this.encastre = new Encastre(ids, Math.floor((this.alto - T) / LADO) - 1, this.reglas.encastre.cada, () => this.sorteo());
      // No hay personajes caminando: cada uno es su pieza.
      for (const j of this.jugadores) j.dentro = true;
    }
  }

  /** Número entre 0 y 1, siempre el mismo para la misma semilla. */
  private sorteo(): number {
    this.azar = (Math.imul(this.azar, 1664525) + 1013904223) >>> 0;
    return (this.azar >>> 8) / 0x1000000;
  }

  /** Los que están en juego: ni en el portal, ni guardados por otro, ni en el vehículo, ni esperando reaparecer. */
  presentes(): Jugador[] { return this.jugadores.filter((j) => !j.dentro && !j.muerto && !j.en && j.auto <= 0); }

  /** La habilidad que lleva. */
  poder(j: Jugador): Da | undefined { return this.poderes.find((p) => p.de === j.id)?.da; }

  private moviles(): Movil[] {
    return [...this.presentes(), ...this.bloques, ...this.ascensores, ...this.plataformas];
  }

  /** Todo lo que ocupa lugar, con el vehículo. */
  private cuerpos(): Caja[] { return this.vehiculo && !this.vehiculo.muerto ? [...this.moviles(), this.vehiculo] : this.moviles(); }

  private solido(f: number, k: number): boolean {
    const c = this.nivel.mapa[f]?.[k];
    return !!c && SOLIDOS.includes(c);
  }

  private activo(canal: string): boolean {
    return this.botones.some((b) => b.canal === canal && b.activo) || this.dianas.some((d) => d.canal === canal && d.activo)
      || this.muros.some((m) => m.canal === canal && !this.ladrillos.some((l) => l.grupo === m.grupo));
  }

  /** Segundos que le quedan a lo que depende de un botón con tiempo; 0 si no está corriendo. */
  private quedan(canal: string): number {
    const bs = this.botones.filter((b) => b.canal === canal && b.activo);
    return bs.length && bs.every((b) => b.dura && b.hay < b.pide) ? Math.ceil(Math.max(...bs.map((b) => b.queda)) / 60) : 0;
  }

  /** `firme`: sin contar las rampas resbalosas, que no alcanzan para hacer pie. */
  private paredEn(c: Caja, firme = false): boolean {
    // Volando, el borde de arriba es techo: si no, se pasa por encima de todo.
    if (c.x < 0 || c.x + c.w > this.ancho || (this.reglas.vuelo && c.y < 0)) return true;
    for (let f = Math.floor(c.y / T); f <= Math.floor((c.y + c.h - 1) / T); f++)
      for (let k = Math.floor(c.x / T); k <= Math.floor((c.x + c.w - 1) / T); k++)
        if (this.solido(f, k)) return true;
    return this.compuertas.some((d) => !d.abierta && toca(c, d))
      || this.medios.some((m) => toca(c, m))
      || this.ladrillos.some((l) => toca(c, l))
      || this.grietas.some((l) => toca(c, l))
      || this.puentes.some((p) => p.firme && toca(c, p))
      || this.canones.some((k) => toca(c, k))
      || this.pisos.some((p) => p.t < PISO_AVISO && toca(c, p))
      || this.rampas.some((r) => !(firme && r.resbala) && entra(c, r));
  }

  /** ¿La caja choca con algo, sin contar los móviles de `sin`? */
  private ocupado(c: Caja, sin: Movil[]): boolean {
    if (this.paredEn(c)) return true;
    const b = this.bulto(c);
    return this.moviles().some((m) => !sin.includes(m) && toca(b, this.bulto(m)));
  }

  /** Las cajas de choque no se inclinan: en una rampa apoyan una punta y la otra queda en el aire. Cuánto le falta a esa hasta el suelo. */
  private falda(c: Caja): number {
    const r = this.rampas.find((q) => entra({ ...c, y: c.y + 1 }, q));
    if (!r) return 0;
    const x = r.sube > 0 ? c.x : c.x + c.w - 1, tope = Math.ceil(c.w / r.pend);
    let f = 0;
    while (f < tope && !this.paredEn({ x, y: c.y + c.h + f, w: 1, h: 1 })) f++;
    return f;
  }
  /** Lo que ocupa contando ese hueco: si no, el de atrás se metería debajo de la caja que empuja. */
  private bulto(c: Caja): Caja {
    const f = this.rampas.length ? this.falda(c) : 0;
    return f ? { x: c.x, y: c.y, w: c.w, h: c.h + f } : c;
  }
  /** Para dibujarlo: cuánto baja hasta apoyar el medio, y su inclinación. Quien va encima baja lo mismo. */
  private posado(m: Caja, vistos: Caja[] = []): { baja: number; inclina: number } {
    if (!this.rampas.length) return { baja: 0, inclina: 0 };
    const f = this.falda(m);
    if (f) {
      const x = Math.floor(cx(m)), r = this.rampas.find((q) => entra({ ...m, y: m.y + 1 }, q))!;
      let baja = 0;
      while (baja < f && !this.paredEn({ x, y: m.y + m.h + baja, w: 1, h: 1 })) baja++;
      return { baja, inclina: -r.sube * f / m.w };
    }
    const base = this.moviles().find((o) => o !== m && !vistos.includes(o) && o.y === m.y + m.h && solapeX(o, m) > 0);
    return { baja: base ? this.posado(base, [...vistos, m]).baja : 0, inclina: 0 };
  }

  /** Hacia dónde se va lo que solo tiene debajo una rampa resbalosa; 0 si hace pie. */
  private resbalon(m: Jugador | Bloque): number {
    if (m.s < 0 || m.vy < 0) return 0;
    const c = { x: m.x, y: m.y + 1, w: m.w, h: m.h }, r = this.rampas.find((q) => q.resbala && entra(c, q));
    if (!r || this.paredEn(c, true) || this.apoya(m, 1) || this.moviles().some((o) => o !== m && toca(c, o))) return 0;
    return -r.sube;
  }

  /** ¿Bajar `dy` lo apoya en un piso traspasable? Solo cuenta si tenía los pies por encima. */
  private apoya(m: Caja, dy: number): boolean {
    const pies = m.y + m.h;
    return dy > 0 && this.pasables.some((p) => pies <= p.y && pies + dy > p.y && solapeX(m, p) > 0);
  }

  private libre(m: Movil, dx: number, dy: number, sin: Movil[] = [m]): boolean {
    // Los ascensores y las plataformas los atraviesan; lo que llevan encima se queda apoyado.
    if ((m.tipo === 'jugador' || m.tipo === 'bloque') && this.apoya(m, dy)) return false;
    const c = { x: m.x + dx, y: m.y + dy, w: m.w, h: m.h };
    // Las cajas chocan con el vehículo; los jugadores se suben.
    if (m.tipo === 'bloque' && this.vehiculo && !this.vehiculo.muerto && toca(c, this.vehiculo)) return false;
    return !this.ocupado(c, sin);
  }

  /** Móviles apoyados en `m`; si alguien pisa dos cosas, cuenta la que más lo sostiene. */
  private encima(m: Movil, lado = 's' in m ? m.s : 1): Movil[] {
    // Un derecho y uno al revés no se sostienen.
    if ('s' in m && m.s !== lado) return [];
    const todos = this.moviles(), cara = (c: Caja) => (lado > 0 ? c.y : c.y + c.h);
    return todos.filter((r) => {
      if (r === m || r.tipo === 'ascensor' || r.tipo === 'plataforma' || r.s !== lado || (lado > 0 ? r.y + r.h : r.y) !== cara(m) || solapeX(r, m) <= 0) return false;
      return !todos.some((o) => o !== m && o !== r && cara(o) === cara(m) && solapeX(r, o) > solapeX(r, m));
    });
  }

  /** `lado`: 1 los que están parados encima, -1 los que cuelgan dados vuelta. */
  private pila(m: Movil, lado = 's' in m ? m.s : 1): Movil[] {
    const s: Movil[] = [m];
    for (let i = 0; i < s.length; i++) for (const r of this.encima(s[i], lado)) if (!s.includes(r)) s.push(r);
    return s;
  }

  private moverX(m: Movil, s: number): boolean {
    // Solo los que caen hacia abajo siguen la forma de las rampas.
    const pisa = this.rampas.length > 0 && 's' in m && m.s > 0, apoyado = pisa && m.vy >= 0 && !this.libre(m, 0, 1);
    if (!this.libre(m, s, 0) && !(pisa && this.trepar(m, s))) return false;
    // Al bajar, su hueco no puede quedar sobre quien viene atrás.
    if (apoyado && this.aplasta(m, s)) return false;
    const carga = ('s' in m ? this.encima(m) : [...this.encima(m, 1), ...this.encima(m, -1)]).sort((a, b) => (b.x - a.x) * s);
    m.x += s;
    for (const r of carga) this.moverX(r, s);
    // Cuesta abajo se sigue pegado al suelo.
    if (apoyado && this.libre(m, 0, 1) && this.rampas.some((r) => entra({ x: m.x, y: m.y + 2, w: m.w, h: m.h }, r))) this.moverY(m, 1);
    return true;
  }

  /** ¿Bajar por la rampa hacia `s` dejaría a alguien metido en el hueco de abajo? Si le queda justo debajo no: ahí se para encima. */
  private aplasta(m: Movil, s: number): boolean {
    const c = { x: m.x + s, y: m.y + 1, w: m.w, h: m.h };
    return !this.paredEn(c) && this.rampas.some((r) => entra({ ...c, y: m.y + 2 }, r)) && !this.moviles().some((o) => o !== m && toca(c, o)) && !this.libre(m, s, 1, this.pila(m));
  }

  /** Sube un píxel si lo que le impide avanzar es solo la rampa. */
  private trepar(m: Movil, s: number): boolean {
    return this.rampas.some((r) => entra({ x: m.x + s, y: m.y, w: m.w, h: m.h }, r)) && this.libre(m, s, -1, this.pila(m)) && this.moverY(m, -1);
  }

  /** Mueve un píxel empujando a los que tenga apoyados de ese lado; los del otro lado lo siguen si pueden. */
  private moverY(m: Movil, d: number): boolean {
    const p = this.pila(m, -d), siguen = this.pila(m, d).slice(1);
    if (!p.every((q) => this.libre(q, 0, d, p))) return false;
    for (const q of p) q.y += d;
    for (const q of siguen) if (this.libre(q, 0, d)) q.y += d;
    return true;
  }
  private subir(m: Movil): boolean { return this.moverY(m, -1); }

  /** Compañeros atados a `j`. */
  private atados(j: Jugador): Jugador[] {
    if (!this.reglas.cuerda) return [];
    const i = this.jugadores.indexOf(j);
    return [this.jugadores[i - 1], this.jugadores[i + 1]].filter((v) => v && !v.dentro && !v.muerto && !v.en);
  }

  /** ¿Moverse así estira la cuerda más de lo que da? */
  private tensa(j: Jugador, v: Jugador, dx: number, dy: number): boolean {
    const x = cx(j) - cx(v), y = cy(j) - cy(v), largo = this.reglas.cuerda! * T;
    const d = (x + dx) ** 2 + (y + dy) ** 2;
    return d > largo * largo && d > x * x + y * y;
  }

  /** ¿Está en el suelo, o cuelga de alguien que lo está? */
  private firme(v: Jugador, desde?: Jugador): boolean {
    return v.piso || this.atados(v).some((w) => w !== desde && w.y <= v.y && this.firme(w, v));
  }

  /** Con la cuerda tirante, `j` arrastra a su compañero: fácil en el aire, apenas si está parado, y nada si hace fuerza en contra. */
  private cuerdaDeja(j: Jugador, dx: number, dy: number, vistos: Jugador[] = [j]): boolean {
    if (this.reglas.vuelo) return true;
    return this.atados(j).every((v) => {
      if (!this.tensa(j, v, dx, dy)) return true;
      if (vistos.includes(v)) return false;
      if (v.piso && (dy || (this.entradas.get(v.id) ?? 0) & (dx > 0 ? IZQ : DER))) return false;
      if (vistos.length === 1 && this.tick % (v.piso ? 3 : v.cuelga ? 2 : 1)) return false;
      for (let i = 0; i < 3 && this.tensa(j, v, dx, dy); i++) if (!this.acercar(v, j, [...vistos, v])) break;
      return !this.tensa(j, v, dx, dy);
    });
  }

  /** Mueve a `v` un píxel hacia `j`: al que cuelga primero lo sube y después lo pasa por el borde. */
  private acercar(v: Jugador, j: Jugador, vistos: Jugador[]): boolean {
    const s = Math.sign(cx(j) - cx(v));
    const alto = () => j.y < v.y && !v.piso && this.cuerdaDeja(v, 0, -1, vistos) && this.subir(v);
    const lado = () => !!s && this.cuerdaDeja(v, s, 0, vistos) && this.moverX(v, s);
    return v.cuelga ? alto() || lado() : lado() || alto();
  }

  /** Al subir o caer con la cuerda tirante, se hamaca hacia quien lo sostiene. Devuelve si puede seguir. */
  private hamaca(j: Jugador, dy: number): boolean {
    return this.atados(j).every((v) => {
      if (!this.firme(v, j)) return true;
      const s = Math.sign(cx(v) - cx(j));
      for (let i = 0; i < 3 && s && this.tensa(j, v, 0, dy); i++) if (!this.moverX(j, s)) break;
      return !this.tensa(j, v, 0, dy);
    });
  }

  /** Volando nadie tiene de dónde sostenerse: la cuerda es elástica y tira por igual de los dos. */
  private tironear(): void {
    if (!this.reglas.cuerda || !this.reglas.vuelo) return;
    const js = this.jugadores;
    for (let i = 1; i < js.length; i++) {
      const a = js[i - 1], b = js[i];
      if (!this.atados(a).includes(b) || a.dentro || a.muerto || a.en) continue;
      const dx = cx(b) - cx(a), dy = cy(b) - cy(a), d = Math.hypot(dx, dy), pasa = d - this.reglas.cuerda * T;
      if (pasa <= 0) continue;
      const fuerza = Math.min(0.7, pasa * 0.12) * dy / d, pasos = Math.round(Math.min(3, pasa / 5) * Math.abs(dx) / d), s = Math.sign(dx);
      a.vy += fuerza; b.vy -= fuerza;
      for (let k = 0; k < pasos; k++) {
        if (this.enCuadro(a, s)) this.moverX(a, s);
        if (this.enCuadro(b, -s)) this.moverX(b, -s);
      }
    }
  }

  /** Cuánto multiplica la gravedad la zona donde está el centro de `c`. Las que llegan al borde de arriba siguen en el cielo. */
  private fuerza(c: Caja): number {
    const x = cx(c), y = cy(c);
    return this.gravedades.find((z) => z.activo && x >= z.x && x < z.x + z.w && y < z.y + z.h && (y >= z.y || !z.y))?.fuerza ?? 1;
  }

  /** Da vuelta a cada uno según la zona donde está, lo último que tocó o lo que lleva. La zona manda. */
  private orientar(): void {
    if (!this.invierte) return;
    for (const m of [...this.presentes(), ...this.bloques, ...this.pelotas]) {
      for (const g of this.giros) if (toca(m, g)) m.vuelta = g.arriba;
      const s = this.fuerza(m) < 0 || m.vuelta || ('tipo' in m && m.tipo === 'jugador' && this.poder(m) === 'techo') ? -1 : 1;
      if (s === m.s) continue;
      m.s = s;
      if ('tipo' in m && m.tipo === 'jugador') Object.assign(m, { piso: false, coyote: 0, planea: false, resbala: false });
    }
  }

  /** Cayó fuera del mapa: por abajo o, al revés, hacia el cielo. */
  private afuera(c: Caja, s: number): boolean { return c.y > this.alto || (s < 0 && c.y + c.h < -T); }

  private caer(m: Jugador | Bloque): void {
    m.vy = m.s * Math.min(m.s * m.vy + GRAVEDAD * (this.reglas.gravedad ?? 1) * Math.abs(this.fuerza(m)), m.tipo === 'jugador' && m.planea ? PLANEO : CAIDA_MAX);
    if (m.tipo === 'jugador') m.cuelga = false;
    m.restoY += m.vy;
    let pasos = Math.trunc(m.restoY);
    m.restoY -= pasos;
    for (; pasos !== 0; pasos -= Math.sign(pasos)) {
      if (m.tipo === 'jugador' && this.reglas.cuerda && !this.reglas.vuelo && this.libre(m, 0, Math.sign(pasos)) && !this.hamaca(m, Math.sign(pasos))) {
        m.cuelga = pasos > 0; m.vy = 0; m.restoY = 0; return;
      }
      const d = Math.sign(pasos), cae = d === m.s, ok = cae ? this.libre(m, 0, d) : this.moverY(m, d);
      if (!ok) { m.vy = 0; m.restoY = 0; return; }
      if (cae) m.y += d;
    }
  }

  /** Fila de jugadores pegados a `b`, o a menos de `margen`, del lado que lo empujaría hacia `s`, del más cercano al más lejano. */
  private contacto(b: Bloque, s: number, entradas: Map<number, number>, margen = 0): Jugador[] {
    const contra = s > 0 ? IZQ : DER;
    const fila: Jugador[] = [];
    const cajas: Caja[] = [b];
    for (let i = 0; i < cajas.length; i++) {
      const c = this.bulto(cajas[i]);
      for (const j of this.presentes()) {
        if ((!j.piso && !margen) || fila.includes(j) || (entradas.get(j.id) ?? 0) & contra) continue;
        const lejos = s > 0 ? c.x - j.x - j.w : j.x - c.x - c.w, pegado = lejos >= 0 && lejos <= margen;
        const q = this.bulto(j);
        if (pegado && q.y < c.y + c.h && c.y < q.y + q.h) { fila.push(j); cajas.push(j); }
      }
    }
    return fila;
  }

  private mecanismos(): void {
    for (const b of this.botones) {
      const pisan = this.moviles().filter((m) => m.tipo !== 'ascensor' && m.tipo !== 'plataforma' && m.s < 0 === b.techo && (b.techo ? m.y === b.y : m.y + m.h === b.y + b.h) && solapeX(m, b) > 0);
      const pesan = new Set<Movil>();
      for (const m of pisan) this.pila(m).forEach((q) => pesan.add(q));
      b.hay = b.caja ? Math.min(1, [...pesan].filter((m) => m.tipo === 'bloque').length) : [...pesan].reduce((t, m) => t + peso(m), 0);
      const lleno = b.hay >= b.pide;
      b.queda = lleno ? b.dura : Math.max(0, b.queda - 1);
      b.activo = lleno || b.queda > 0 || (b.fijo && b.activo);
    }
    for (const d of this.compuertas) {
      const abre = this.activo(d.canal);
      // No se cierra encima de nadie.
      if (abre) d.abierta = true;
      else if (d.abierta && !this.cuerpos().some((m) => toca(m, d))) d.abierta = false;
    }
    for (const p of this.puentes) {
      // No aparece encima de nadie.
      if (!this.activo(p.canal)) p.firme = false;
      else if (!p.firme && !this.cuerpos().some((m) => toca(m, p))) p.firme = true;
    }
    for (const p of this.plataformas) this.viajar(p);
    for (const a of this.ascensores) {
      a.hay = this.pila(a).filter((m) => m.tipo === 'jugador').reduce((t, m) => t + peso(m), 0);
      if (a.cede) a.cede--;
      if (a.hay >= a.pide || a.trabado || a.cede) { if (a.y > a.tope) this.subir(a); }
      // Si hay algo debajo, sube un momento para dejarlo salir.
      else if (a.y < a.base && this.tick % 2 === 0) { if (this.moverY(a, 1)) this.correrDibujo(a, 0, -0.5); else a.cede = CEDE; }
      if (a.traba && a.y === a.tope) a.trabado = true;
    }
    for (const p of this.pisos) {
      if (p.t > 0) {
        p.t++;
        if (p.t > PISO_AVISO + PISO_AUSENTE) p.t = this.cuerpos().some((m) => toca(m, p)) ? p.t - 1 : 0;
      } else if (this.cuerpos().some((m) => ((m as Cuerpo).s < 0 ? m.y === p.y + p.h : m.y + m.h === p.y) && solapeX(m, p) > 0)) p.t = 1;
    }
  }

  /** Lo que se mueve un píxel cada tantos pasos avanza a tirones: cuánto correr el dibujo en este paso para que se vea parejo. */
  private corrido = new Map<Caja, { x: number; y: number }>();
  private correrDibujo(m: Caja, x: number, y = 0): void { const c = this.corrido.get(m); this.corrido.set(m, { x: (c?.x ?? 0) + x, y: (c?.y ?? 0) + y }); }
  /** Fracción de píxel con la que se dibuja, sumando la de aquello que lo lleva. La física sigue en píxeles enteros. */
  private fraccion(m: Movil, vistos: Movil[] = []): { x: number; y: number } {
    const c = this.corrido.get(m) ?? { x: 0, y: 0 };
    if (m.tipo === 'ascensor' || m.tipo === 'plataforma') return c;
    // Contra algo que lo frena no se adelanta: si no, temblaría contra la pared o la caja.
    const propia = m.tipo === 'jugador' && m.restoX && this.libre(m, Math.sign(m.restoX), 0) ? m.restoX : 0;
    const lleva = this.moviles().filter((o) => o !== m && !vistos.includes(o) && (m.s > 0 ? o.y === m.y + m.h : o.y + o.h === m.y) && solapeX(o, m) > 0)
      .sort((a, b) => solapeX(b, m) - solapeX(a, m))[0];
    const de = lleva ? this.fraccion(lleva, [...vistos, m]) : { x: 0, y: 0 };
    return { x: c.x + propia + de.x, y: c.y + de.y };
  }

  /** Con canal va mientras el botón está activo y vuelve si no; sin canal va y viene sola. */
  private viajar(p: Plataforma): void {
    if (p.canal) p.ida = this.activo(p.canal);
    else if (p[p.eje] === (p.ida ? p.hasta : p.desde) && ++p.pausa > 60) { p.ida = !p.ida; p.pausa = 0; }
    const s = Math.sign((p.ida ? p.hasta : p.desde) - p[p.eje]);
    if (!s || this.tick % 2) return;
    const antes = p[p.eje];
    if (p.eje === 'x') this.moverX(p, s);
    else if (s < 0) this.subir(p);
    else if (!this.moverY(p, 1) && !p.canal) p.ida = !p.ida;
    if (p[p.eje] !== antes) this.correrDibujo(p, p.eje === 'x' ? -s / 2 : 0, p.eje === 'y' ? -s / 2 : 0);
  }

  /** Las cintas llevan a jugadores y bloques a la mitad de la velocidad de caminar. */
  private arrastrar(): void {
    for (const z of this.gravedades) z.activo = !z.canal || this.activo(z.canal);
    for (const v of this.vientos) {
      v.activo = !v.canal || this.activo(v.canal);
      if (!v.activo || v.dir === 'arriba' || this.tick % 4 === 0) continue;
      const s = v.dir === 'der' ? 1 : -1;
      this.presentes().filter((j) => toca(j, v)).sort((a, b) => (b.x - a.x) * s).forEach((j) => { if (this.moverX(j, s)) this.correrDibujo(j, -s * (this.tick % 4) / 4); });
    }
    if (this.tick % 4 === 0) return;
    const cinta = (m: Cuerpo) => {
      const pies = m.s > 0 ? m.y + m.h : m.y, c = pies % T ? '' : this.nivel.mapa[m.s > 0 ? pies / T : pies / T - 1]?.[Math.floor((m.x + m.w / 2) / T)];
      return c === '>' ? 1 : c === '<' ? -1 : 0;
    };
    [...this.bloques, ...this.presentes()].map((m) => ({ m, s: cinta(m) })).filter((c) => c.s)
      .sort((a, b) => a.s - b.s || (b.m.x - a.m.x) * a.s).forEach(({ m, s }) => { if (this.moverX(m, s)) this.correrDibujo(m, -s * (this.tick % 4) / 4); });
  }

  /** Mueve bichos y tiros. Los tiros mueren contra cualquier cosa sólida, así que un bloque sirve de escudo. */
  private peligros(): void {
    const objetos: Caja[] = [...this.bloques, ...this.ascensores, ...this.plataformas];
    const cerrado = (c: Caja) => this.paredEn(c) || objetos.some((o) => toca(c, o));
    this.bichos = this.bichos.filter((b) => b.clase || !this.bloques.some((o) => toca(b, o)));
    if (this.tick % 2) for (const b of this.bichos) {
      const punta = { x: b.dir > 0 ? b.x + b.w : b.x - 1, y: b.y + b.h, w: 1, h: 1 };
      if (cerrado({ ...b, x: b.x + b.dir }) || !(cerrado(punta) || this.pasables.some((p) => toca(punta, p)))) b.dir = -b.dir;
      else { b.x += b.dir; this.correrDibujo(b, -b.dir / 2); }
    }
    for (const c of this.canones) {
      c.apagado = !!c.canal && this.activo(c.canal);
      if (!c.apagado && this.tick % c.cada === 0) this.tiros.push({ id: this.tirados++, dir: c.dir, x: c.dir > 0 ? c.x + c.w : c.x - 8, y: c.y + 5, w: 8, h: 6 });
    }
    for (const t of this.tiros) t.x += t.dir * TIRO;
    const escudos = this.escudos.filter((e) => e.de);
    this.tiros = this.tiros.filter((t) => !cerrado(t) && !escudos.some((e) => toca(t, e)));
    for (const r of this.rayos) {
      const t = this.tick % (r.prendido + r.apagado);
      r.e = r.canal && this.activo(r.canal) ? 0 : t >= r.apagado ? 2 : t >= r.apagado - 30 ? 1 : 0;
    }
    this.perseguir();
    this.pelotas.forEach((p) => this.rodar(p));
    this.chocarPelotas();
    this.pelotas = this.pelotas.filter((p) => {
      // Una diana completa ya no se lleva pelotas: pueden hacer falta en otra.
      const d = this.dianas.find((q) => !q.activo && toca(p, q));
      if (d) d.activo = --d.faltan <= 0;
      return !d;
    });
    if (this.reglas.oleada) this.soltar();
  }

  /** Los fantasmas van hacia el jugador más cercano, salvo que alguien los esté mirando. Atraviesan paredes. */
  private perseguir(): void {
    const js = this.presentes();
    for (const f of this.fantasmas) {
      f.quieto = js.some((j) => (cx(f) - cx(j)) * j.dir > 0 && Math.abs(cx(f) - cx(j)) < ANCHO_VISTA);
      const lejos = (j: Jugador) => Math.hypot(cx(j) - cx(f), cy(j) - cy(f));
      const [j] = [...js].sort((a, b) => lejos(a) - lejos(b));
      if (f.quieto || !j || this.tick < NIEBLA_ESPERA) continue;
      f.resto += 0.8;
      if (f.resto < 1) continue;
      f.resto--;
      f.x += Math.sign(Math.round(cx(j) - cx(f)));
      if (this.tick % 2) f.y += Math.sign(Math.round(cy(j) - cy(f)));
    }
  }

  /** Pelota: se la patea de costado o se la cabecea. Si cae al vacío o a las espinas, vuelve al principio. */
  private rodar(p: Pelota): void {
    const choca = (dx: number, dy: number) => {
      const c = { x: p.x + dx, y: p.y + dy, w: p.w, h: p.h };
      return this.paredEn(c) || this.apoya(p, dy) || [...this.bloques, ...this.ascensores, ...this.plataformas].some((o) => toca(c, o));
    };
    if (p.espera) p.espera--;
    const j = p.espera ? undefined : this.presentes().find((q) => toca(q, p));
    if (j) {
      const e = this.entradas.get(j.id) ?? 0, s = (e & DER ? 1 : 0) - (e & IZQ ? 1 : 0);
      // La cabeza de quien va por el techo mira para abajo.
      if (j.s > 0 ? j.y > p.y + 5 : j.y + j.h < p.y + p.h - 5) { p.vy = -4.6 * j.s; p.vx = s * 1.6 + (cx(p) - cx(j)) * 0.08; } else { p.vy = -3.5 * p.s; p.vx = (Math.sign(cx(p) - cx(j)) || j.dir) * 3; }
      p.espera = 12; p.de = j.id; p.toques++;
    }
    p.vy = p.s * Math.min(p.s * p.vy + 0.2 * Math.abs(this.fuerza(p)), CAIDA_MAX);
    const rampa = p.s > 0 ? this.rampas.find((r) => entra({ x: p.x, y: p.y + 1, w: p.w, h: p.h }, r)) : undefined;
    // Rueda cuesta abajo, más rápido en la empinada.
    if (rampa && !this.resto(p, rampa)) p.vx -= rampa.sube * 0.12 / rampa.pend;
    p.rx += p.vx; p.ry += p.vy;
    for (; Math.abs(p.rx) >= 1; p.rx -= Math.sign(p.rx)) {
      const s = Math.sign(p.rx);
      if (choca(s, 0) && this.rampas.some((r) => entra({ x: p.x + s, y: p.y, w: p.w, h: p.h }, r)) && !choca(s, -1)) { p.y--; p.x += s; continue; }
      if (choca(Math.sign(p.rx), 0)) { this.impacto(p, Math.sign(p.rx), 0); p.vx *= -0.7; p.rx = 0; break; }
      p.x += Math.sign(p.rx);
    }
    for (; Math.abs(p.ry) >= 1; p.ry -= Math.sign(p.ry)) {
      if (choca(0, Math.sign(p.ry))) { this.impacto(p, 0, Math.sign(p.ry)); p.vy = Math.abs(p.vy) < 1 ? 0 : p.vy * -0.55; p.vx *= 0.9; p.ry = 0; break; }
      p.y += Math.sign(p.ry);
    }
    if (this.afuera(p, p.s) || this.espinas.some((q) => toca(p, q))) Object.assign(p, { x: p.x0, y: p.y0, vx: 0, vy: 0, rx: 0, ry: 0, espera: 30, de: 0, s: 1, vuelta: false });
  }

  /** ¿Además de la rampa lo sostiene suelo plano? */
  private resto(c: Caja, rampa: Rampa): boolean {
    const abajo = { x: c.x, y: c.y + c.h, w: c.w, h: 1 };
    for (let k = Math.floor(c.x / T); k <= Math.floor((c.x + c.w - 1) / T); k++) if (this.solido(Math.floor(abajo.y / T), k) && (k * T < rampa.x || k * T >= rampa.x + rampa.w)) return true;
    return false;
  }

  /** Lo que hace la pelota donde pega: gasta el ladrillo o, en el duelo de territorio, pinta la casilla. */
  private impacto(p: Pelota, dx: number, dy: number): void {
    const c = { x: p.x + dx, y: p.y + dy, w: p.w, h: p.h };
    const roce = (q: Caja) => (dx ? Math.min(c.y + c.h, q.y + q.h) - Math.max(c.y, q.y) : solapeX(c, q));
    // Si toca dos a la vez cuenta uno solo: el que más de frente le queda.
    const [l] = this.ladrillos.filter((q) => toca(c, q)).sort((a, b) => roce(b) - roce(a));
    if (l && Math.abs(dx ? p.vx : p.vy) >= ROMPE && !--l.golpes) this.ladrillos = this.ladrillos.filter((q) => q !== l);
    if (this.reglas.duelo !== 'territorio' || !p.de) return;
    const casillas: (Caja & { c: number })[] = [];
    for (let f = Math.floor(c.y / T); f <= Math.floor((c.y + c.h - 1) / T); f++) for (let k = Math.floor(c.x / T); k <= Math.floor((c.x + c.w - 1) / T); k++)
      if (this.solido(f, k)) casillas.push({ x: k * T, y: f * T, w: T, h: T, c: f * this.ancho / T + k });
    casillas.sort((a, b) => roce(b) - roce(a));
    if (casillas.length) this.pintadas.set(casillas[0].c, p.de);
  }

  /** Dos pelotas que se encuentran se pasan el envión. */
  private chocarPelotas(): void {
    this.pelotas.forEach((a, i) => this.pelotas.slice(i + 1).forEach((b) => {
      if (!toca(a, b)) return;
      const eje = Math.abs(cx(b) - cx(a)) >= Math.abs(cy(b) - cy(a)) ? 'vx' : 'vy';
      const s = (eje === 'vx' ? Math.sign(cx(b) - cx(a)) : Math.sign(cy(b) - cy(a))) || 1;
      if ((a[eje] - b[eje]) * s > 0) [a[eje], b[eje]] = [b[eje], a[eje]];
      // Quietas y encimadas, se separan solas.
      if (eje === 'vx' && Math.abs(a.vx - b.vx) < 0.5) { a.vx -= s * 0.25; b.vx += s * 0.25; }
    }));
  }

  /** Suelta obstáculos cada vez más seguidos y rápidos, y suma puntos por los que pasan. */
  private soltar(): void {
    const o = this.reglas.oleada!, suelo = this.alto - T;
    const ritmo = 1 + Math.min(1.2, this.tick / 60 / 60);
    if (this.tick >= this.lanzadas) {
      this.lanzadas = this.tick + Math.round(o.cada * 60 / ritmo);
      const id = this.tick, v = o.vel * ritmo;
      if (o.tipo === 'columnas') {
        const hueco = Math.round(((o.hueco ?? HUECO) + 1 - ritmo) * T), y = Math.round(T + this.sorteo() * (suelo - 2 * T - hueco));
        this.rocas.push({ id, x: this.ancho, y: 0, w: 22, h: y, vx: -v, resto: 0, cuenta: true });
        this.rocas.push({ id: id + 0.5, x: this.ancho, y: y + hueco, w: 22, h: suelo - y - hueco, vx: -v, resto: 0, cuenta: false });
      } else {
        const s = this.sorteo() < 0.5 ? 1 : -1, w = this.sorteo() < 0.3 ? 16 : 12;
        this.rocas.push({ id, x: s > 0 ? -w : this.ancho, y: suelo - 10, w, h: 10, vx: s * v, resto: 0, cuenta: true });
      }
    }
    for (const c of this.rocas) { c.resto += c.vx; const p = Math.trunc(c.resto); c.x += p; c.resto -= p; }
    this.rocas = this.rocas.filter((c) => {
      const sigue = c.vx > 0 ? c.x < this.ancho : c.x + c.w > 0;
      if (!sigue && c.cuenta) this.puntos++;
      return sigue;
    });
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
    return typeof c === 'object' ? this.encuadre : -1;
  }

  /** Avanza la cámara y lleva por delante a los que se atrasan. Si alguien está trabado, lo espera. */
  private avanzarCamara(): void {
    const c = this.reglas.camara;
    if (typeof c !== 'object' || this.tick <= CAMARA_ESPERA) return;
    const meta = Math.min(this.encuadre + c.avance * T / 60, Math.max(0, this.ancho - ANCHO_VISTA));
    for (const j of this.presentes().sort((a, b) => b.x - a.x)) while (j.x < meta) if (!this.correr(j)) return;
    this.encuadre = meta;
  }

  /** Corre a `j` un píxel a la derecha, junto con los jugadores que tenga pegados adelante. */
  private correr(j: Jugador): boolean {
    if (this.moverX(j, 1)) return true;
    const delante = this.presentes().filter((q) => q !== j && toca({ ...j, x: j.x + 1 }, q));
    return delante.length > 0 && delante.every((q) => this.correr(q)) && this.moverX(j, 1);
  }

  /** Con la cámara que avanza sola, no se puede salir por los costados. */
  private enCuadro(j: Jugador, s: number): boolean {
    const c = this.camara();
    return c < 0 || (s < 0 ? j.x - 1 >= c : j.x + j.w < c + ANCHO_VISTA);
  }

  /** ¿Alguna regla del nivel hizo perder al equipo? */
  private reglasRotas(entradas: Map<number, number>): boolean {
    const { semaforo, energia } = this.reglas;
    const activos = this.presentes();
    const caen = (js: Jugador[]) => { js.forEach((j) => { j.muerto = 1; }); return js.length > 0; };
    if (this.reglas.tiempo && this.resta() <= 0) return caen(this.jugadores.filter((j) => !j.dentro));
    if (energia && this.gasto >= energia * 60 * this.jugadores.length) return caen(activos);
    // También cuenta para quien va guardado por otro o espera reaparecer.
    if (this.reglas.relojes && caen(this.jugadores.filter((j) => !j.dentro && j.queda <= 0))) return true;
    const niebla = this.niebla();
    if (niebla > 0 && caen(activos.filter((j) => cx(j) < niebla))) return true;
    if (!semaforo || this.senal() !== 2) return false;
    const enRojo = this.tick % ((semaforo.verde + semaforo.rojo) * 60) - semaforo.verde * 60;
    if (enRojo <= GRACIA) return false;
    return caen(activos.filter((j) => (entradas.get(j.id) ?? 0) & (IZQ | DER | SALTAR)));
  }

  /** Segundos que quedan, con lo que sumaron los relojes. */
  private resta(): number { return (this.reglas.tiempo ?? 0) + this.extra - this.tick / 60; }

  /** Caer al vacío deja volver si el nivel lo permite; cualquier otra muerte lo reinicia. Devuelve si la partida sigue. */
  private morir(j: Jugador, vacio: boolean): boolean {
    this.soltarA(j);
    if (this.reglas.duelo === 'ultimo') { j.muerto = Infinity; return true; }
    j.muerto = REAPARECE;
    if (vacio && this.reglas.reaparecer) return true;
    this.fase = this.nivel.modo ? 'fin' : 'derrota';
    return false;
  }

  /** Su punto de control; con la cámara que avanza, el primer lugar con piso dentro del cuadro. */
  private lugarDeVuelta(j: Jugador): { x: number; y: number } {
    const c = this.camara();
    if (c < 0) return this.postas[j.posta] ?? this.inicio;
    for (let k = Math.ceil(c / T) + 3; k < (c + ANCHO_VISTA) / T - 1; k++)
      for (let f = 1; f < this.nivel.mapa.length; f++) if (this.solido(f, k)) return { x: k * T, y: (f - 1) * T };
    return this.inicio;
  }

  /** Vuelve cayendo del cielo sobre su punto de control. */
  private revivir(): void {
    for (const j of this.jugadores) {
      if (!j.muerto || --j.muerto) continue;
      const p = this.lugarDeVuelta(j);
      const c = { x: p.x + 2, y: p.y + T - ALTO, w: ANCHO, h: ALTO }, suelo = c.y;
      while (suelo - c.y < 9 * T && !this.paredEn({ ...c, y: c.y - 1 }) && !this.pasables.some((q) => toca({ ...c, y: c.y - 1 }, q))) c.y--;
      if (this.ocupado(c, [j])) { j.muerto = 1; continue; }
      Object.assign(j, { ...c, vy: 0, restoX: 0, restoY: 0, buffer: 0, coyote: 0, piso: false, cuelga: false, tiro: 0, envion: 0, resbala: false, salto: 0, s: 1, vuelta: this.volteado });
    }
  }

  /** Al chocar con alguien, la lámpara cambia de manos. Mientras sigan pegados no vuelve a pasar. */
  private pasarFarol(): void {
    const js = this.presentes(), antes = this.pegados;
    this.pegados = new Set();
    let a: Jugador | undefined;
    js.forEach((p, i) => js.slice(i + 1).forEach((q) => {
      const clave = `${Math.min(p.id, q.id)}-${Math.max(p.id, q.id)}`;
      // Para contar como despegados tienen que separarse un poco más que para tocarse.
      const m = antes.has(clave) ? 4 : 1;
      if (!toca({ x: p.x - m, y: p.y - m, w: p.w + 2 * m, h: p.h + 2 * m }, q)) return;
      this.pegados.add(clave);
      if (antes.has(clave)) return;
      if (p.id === this.farol.de) a ??= q; else if (q.id === this.farol.de) a ??= p;
    }));
    if (!a || this.abierto || this.tick - this.pase < PASE) return;
    this.farol.de = a.id;
    this.pase = this.tick;
  }

  /** Regla `mano`: atrae al compañero que tiene enfrente; si ya lleva a uno, lo lanza. */
  private usarMano(j: Jugador): void {
    const lleva = this.jugadores.find((q) => q.en === j.id);
    if (lleva) {
      const x = j.dir > 0 ? j.x + j.w : j.x - lleva.w;
      if (this.ocupado({ x, y: j.y, w: lleva.w, h: lleva.h }, [lleva])) return;
      Object.assign(lleva, { x, y: j.y, en: 0, vy: 0, restoX: 0, restoY: 0, dir: j.dir, envion: 0, tiro: j.dir * Math.round((this.reglas.mano! - 1) * T / DISPARO) });
      return;
    }
    const lejos = (q: Jugador) => (cx(q) - cx(j)) * j.dir;
    const [q] = this.presentes().filter((v) => v !== j && lejos(v) > 0 && lejos(v) <= this.reglas.mano! * T && Math.abs(cy(v) - cy(j)) < 12)
      .sort((a, b) => lejos(a) - lejos(b));
    if (!q || this.jugadores.some((v) => v.en === q.id)) return;
    const x = Math.min(cx(j), cx(q));
    if (this.paredEn({ x, y: j.y + 4, w: Math.abs(cx(q) - cx(j)), h: 6 })) return;
    q.en = j.id; q.tiro = 0; q.envion = 0;
  }

  /** Suelta a quien `j` llevaba guardado, justo donde está. */
  private soltarA(j: Jugador): void {
    for (const q of this.jugadores) if (q.en === j.id) { q.en = 0; q.x = j.x; q.y = j.y; q.vy = 0; }
  }

  /** Los que siguen a otro o ya entraron al portal: solo miran si quieren salir. */
  private salir(j: Jugador, nuevo: number): void {
    if (j.en) {
      const p = this.jugadores.find((q) => q.id === j.en)!;
      j.x = p.x; j.y = p.y; j.dir = p.dir;
      // Sale del lado de la cabeza.
      const y = p.s > 0 ? p.y - j.h : p.y + p.h;
      if (nuevo & SALTAR && !this.ocupado({ x: p.x, y, w: j.w, h: j.h }, [j])) Object.assign(j, { en: 0, y, vy: -REBOTE * p.s, salto: 0, restoX: 0, restoY: 0 });
    } else if (j.auto > 0) { if (nuevo & ENTRAR && !this.vehiculo!.muerto) this.bajar(j); } else if (j.dentro && nuevo & ENTRAR) {
      const y = this.portal.y + this.portal.h - j.h;
      // Si la puerta está ocupada, sale por encima de quien la tapa.
      for (let k = 0; k < 3; k++) {
        if (this.ocupado({ x: this.portal.x + 2, y: y - k * ALTO, w: j.w, h: j.h }, [j])) continue;
        Object.assign(j, { dentro: false, x: this.portal.x + 2, y: y - k * ALTO, vy: 0, restoX: 0, restoY: 0, s: 1, vuelta: this.volteado });
        return;
      }
    }
  }

  /** Cambia de tamaño si entra donde está. */
  private agrandar(j: Jugador, a: Tamano): void {
    const { w, h } = TAMANOS[a];
    if (j.w === w) return;
    // En una rampa, al ensancharse, tiene que apoyar más arriba.
    for (let sube = 0; sube <= (this.rampas.length ? 8 : 0); sube++) for (const dx of [0, -4, 4, -8, 8]) {
      const c = { x: Math.round(cx(j) - w / 2) + dx, y: (j.s > 0 ? j.y + j.h - h : j.y) - sube, w, h };
      if (!this.ocupado(c, [j])) { Object.assign(j, c); return; }
    }
  }

  /** Las habilidades sueltas caen hasta apoyarse; en el vacío o las espinas vuelven a su lugar. */
  private soltarPoder(j: Jugador): void {
    const p = this.poderes.find((q) => q.de === j.id);
    if (p) Object.assign(p, { x: Math.round(cx(j)) - 5, y: j.s > 0 ? j.y + j.h - 10 : j.y, de: 0, dejo: j.id, vy: 0 });
  }
  private moverPoderes(): void {
    for (const p of this.poderes) {
      const j = this.jugadores.find((q) => q.id === p.de);
      if (j) { p.x = j.x; p.y = j.y; continue; }
      const choca = (dy: number) => { const c = { ...p, y: p.y + dy }; return this.paredEn(c) || [...this.bloques, ...this.ascensores, ...this.plataformas].some((o) => toca(c, o)); };
      // En una zona invertida queda pegada al techo, al alcance de los que caminan por ahí.
      const s = this.fuerza(p) < 0 ? -1 : 1;
      // Lo que sube por abajo la levanta.
      for (let i = 0; i < 3 && choca(0); i++) p.y -= s;
      p.vy = Math.min(p.vy + GRAVEDAD, CAIDA_MAX);
      for (let i = Math.floor(p.vy) || 1; i > 0; i--) { if (choca(s) || this.apoya(p, s)) { p.vy = 0; break; } p.y += s; }
      if (this.afuera(p, s) || this.espinas.some((q) => toca(p, q))) Object.assign(p, { x: p.x0, y: p.y0, vy: 0, dejo: 0 });
      const cerca = this.presentes().filter((q) => toca(q, p));
      // Quien la soltó tiene que separarse antes de volver a agarrarla.
      if (!cerca.some((q) => q.id === p.dejo)) p.dejo = 0;
      const toma = cerca.find((q) => q.id !== p.dejo && !this.poder(q));
      if (toma) { p.de = toma.id; p.dejo = 0; }
    }
  }

  /** Rompe los bloques agrietados que tocaría al moverse. */
  private golpear(j: Jugador, dx: number, dy: number): void {
    if (j.golpe || this.poder(j) !== 'romper') return;
    const c = { x: j.x + dx, y: j.y + dy, w: j.w, h: j.h }, quedan = this.grietas.filter((g) => !toca(c, g));
    if (quedan.length < this.grietas.length) { this.grietas = quedan; j.golpe = GOLPE; }
  }

  /** Dónde va sentado cada uno de los que subieron: hasta cuatro adelante y el resto atrás, un poco más arriba. */
  private sentar(): void {
    const v = this.vehiculo!, n = this.jugadores.length, cols = Math.min(n, 4);
    this.jugadores.filter((j) => j.auto > 0).forEach((j, i) => {
      Object.assign(j, { x: v.x + (v.w - cols * ANCHO) / 2 + (i % 4) * ANCHO, y: v.y + (i < 4 ? 6 : -4), restoX: v.restoX, restoY: v.restoY, vy: 0, dir: 1, piso: true, andando: false, cuelga: false, tiro: 0, envion: 0, planea: false });
    });
  }

  /** Baja del vehículo al primer lugar libre, de adelante hacia los costados. */
  private bajar(j: Jugador): void {
    const v = this.vehiculo!, y = v.y + v.h - j.h;
    if (v.vx || this.libreCarro(0, 1)) return;
    for (const dx of [36, 24, 12, 0, 48, -12, 60, -24, 72, -36, 84, -48]) {
      if (this.ocupado({ x: v.x + dx, y, w: j.w, h: j.h }, [j])) continue;
      Object.assign(j, { x: v.x + dx, y, auto: -1, restoX: 0, restoY: 0, buffer: 0, coyote: 0 });
      return;
    }
  }

  /** ¿Avanza subiendo un píxel? Solo por las rampas suaves. */
  private subeCarro(s: number): boolean {
    const v = this.vehiculo!, suyas = this.rampas.filter((r) => entra({ x: v.x + s, y: v.y, w: v.w, h: v.h }, r));
    return suyas.length > 0 && suyas.every((r) => r.pend > 1) && this.libreCarro(s, -1);
  }

  private libreCarro(dx: number, dy: number): boolean {
    const v = this.vehiculo!, c = { x: v.x + dx, y: v.y + dy, w: v.w, h: v.h };
    return !this.paredEn(c) && !this.apoya(v, dy) && !this.bloques.some((b) => toca(c, b));
  }

  /** El vehículo anda solo con todos arriba; cada parte responde si la aprieta al menos la mitad de los que la manejan. */
  private manejar(entradas: Map<number, number>): void {
    const v = this.vehiculo;
    if (!v) return;
    if (v.muerto) {
      if (--v.muerto) return;
      const p = this.postas[v.posta];
      Object.assign(v, { x: p ? p.x : v.x0, y: p ? p.y + T - v.h : v.y0, vx: 0, vy: 0, restoX: 0, restoY: 0, buffer: 0, coyote: 0 });
    }
    for (const j of this.presentes()) {
      const cerca = toca(j, v);
      if (!cerca) j.auto = 0; else if (!j.auto) j.auto = 1;
    }
    const n = this.jugadores.length, todos = this.jugadores.every((j) => j.auto > 0);
    v.partes = [DER, IZQ, SALTAR].map((tecla) => {
      const suyos = this.jugadores.filter((_, i) => parte(i, n) & tecla), aprietan = suyos.filter((j) => j.auto > 0 && (entradas.get(j.id) ?? 0) & tecla).length;
      return !aprietan ? 0 : todos && aprietan * 2 >= suyos.length ? 2 : 1;
    });
    const [avanza, frena, salta] = v.partes.map((e) => e === 2);
    v.quieto = frena && !v.vx ? v.quieto + 1 : 0;
    if (frena && v.vx > 0) v.vx = Math.max(0, v.vx - CARRO.freno);
    // Frenado del todo y siguiendo apretado, retrocede despacio: si no, no habría cómo tomar carrera otra vez.
    else if (frena && (v.vx < 0 || v.quieto > 30)) v.vx = Math.max(-CARRO.atras, v.vx - CARRO.acelera);
    // Lo que ganó en una bajada lo pierde de a poco.
    else if (avanza) v.vx = v.vx > CARRO.vel ? Math.max(CARRO.vel, v.vx - CARRO.roce) : Math.min(CARRO.vel, v.vx + CARRO.acelera);
    else v.vx = Math.sign(v.vx) * Math.max(0, Math.abs(v.vx) - (v.vx < 0 ? CARRO.freno : CARRO.roce));
    const cuesta = v.vx > 0 && this.falda(v) ? this.rampas.find((r) => entra({ x: v.x, y: v.y + 1, w: v.w, h: v.h }, r)) : undefined;
    if (cuesta && cuesta.sube > 0 && v.vx > CUESTA.vel) v.vx = Math.max(CUESTA.vel, v.vx - CUESTA.pierde);
    if (cuesta && cuesta.sube < 0 && !frena) v.vx = Math.min(CARRO.vel + 1, v.vx + CUESTA.gana);
    if (v.vx && !this.libreCarro(Math.sign(v.vx), 0) && !this.subeCarro(Math.sign(v.vx))) v.vx = 0;
    v.restoX = v.vx ? v.restoX + v.vx : 0;
    for (const s = Math.sign(v.restoX); Math.abs(v.restoX) >= 1; v.restoX -= s) {
      const apoyado = this.rampas.length > 0 && v.vy >= 0 && !this.libreCarro(0, 1);
      if (!this.libreCarro(s, 0)) { if (!this.subeCarro(s)) { v.vx = 0; v.restoX = 0; break; } v.y--; }
      v.x += s;
      if (apoyado && this.libreCarro(0, 1) && this.rampas.some((r) => entra({ x: v.x, y: v.y + 2, w: v.w, h: v.h }, r))) v.y++;
    }
    const piso = v.vy >= 0 && !this.libreCarro(0, 1);
    v.coyote = piso ? COYOTE : Math.max(0, v.coyote - 1);
    v.buffer = salta && !v.previo ? BUFFER : Math.max(0, v.buffer - 1);
    v.previo = salta;
    if (v.buffer && v.coyote) { v.vy = -SALTO; v.restoY = 0; v.buffer = 0; v.coyote = 0; }
    v.vy = Math.min(v.vy + GRAVEDAD * (this.reglas.gravedad ?? 1) * this.fuerza(v), CAIDA_MAX);
    v.restoY += v.vy;
    for (const s = Math.sign(v.restoY); Math.abs(v.restoY) >= 1; v.restoY -= s) {
      if (!this.libreCarro(0, s)) { v.vy = 0; v.restoY = 0; break; }
      v.y += s;
    }
    this.sentar();
    const arriba = this.jugadores.filter((j) => j.auto > 0);
    if (!arriba.length) return;
    // Lo que toca el vehículo lo tocan todos los que van arriba.
    this.semillas = this.semillas.filter((x) => !(toca(v, x) && (!x.de || arriba.some((j) => j.id === x.de))));
    this.extra += this.relojes.filter((x) => toca(v, x)).length * RELOJ_SUMA;
    this.relojes = this.relojes.filter((x) => !toca(v, x));
    if (this.farol.de < 0 && !this.oculto() && toca(v, { x: this.farol.x, y: this.farol.y, w: 10, h: 12 })) this.farol.de = arriba[0].id;
    const posta = this.postas.findIndex((p) => toca(v, p));
    if (posta >= 0) { v.posta = posta; for (const j of arriba) j.posta = posta; }
    // Cayéndole encima, a un bicho común lo aplasta.
    if (v.vy > 0) this.bichos = this.bichos.filter((b) => b.clase || !toca(v, b) || v.y + v.h - b.y > 7);
    const vacio = v.y > this.alto;
    if (!vacio && ![...this.espinas, ...this.tiros, ...this.prohibidos, ...this.fantasmas, ...this.rayos.filter((x) => x.e === 2).map(filo), ...this.bichos].some((p) => toca(v, p))) return;
    if (vacio && this.reglas.reaparecer) { v.muerto = REAPARECE; return; }
    for (const j of arriba) j.muerto = REAPARECE;
    this.fase = 'derrota';
  }

  /** Los que van parados sobre alguien que vuela por un impulsor o que planea: sobre qué se apoyan y con qué envión van. */
  private montados(): Map<Jugador, { sobre: Movil; envion: number }> {
    const m = new Map<Jugador, { sobre: Movil; envion: number }>();
    for (const v of this.presentes()) if (v.envion || (!v.piso && this.poder(v) === 'planear'))
      for (const sobre of this.pila(v)) for (const r of this.encima(sobre)) if (r.tipo === 'jugador') m.set(r, { sobre, envion: v.envion });
    return m;
  }

  /** Con `turnos`, los que se pueden mover ahora. */
  private leToca(j: Jugador): boolean {
    const t = this.reglas.turnos;
    if (!t) return true;
    const n = this.jugadores.length, de = escalar(t.de, n), grupos = Math.ceil(n / de);
    return Math.floor(this.jugadores.indexOf(j) / de) === Math.floor(this.tick / (t.segundos * 60)) % grupos;
  }

  /** Puntaje de los duelos y cuándo terminan. */
  private competir(): void {
    const { duelo, tiempo = 0 } = this.reglas;
    const vivos = this.jugadores.filter((j) => !j.muerto);
    let fin = tiempo > 0 && this.resta() <= 0;
    if (duelo === 'ultimo') {
      for (const j of vivos) this.marcador.set(j.id, this.puntos);
      fin = vivos.length <= 1;
    } else if (duelo === 'territorio') for (const j of this.jugadores) this.marcador.set(j.id, [...this.pintadas.values()].filter((d) => d === j.id).length);
    else if (duelo === 'altura') for (const j of vivos) this.marcador.set(j.id, Math.max(0, Math.round((this.alto - T - j.y - j.h) / T)));
    else if (duelo === 'reloj') fin = this.tick > (tiempo + 3) * 60 || [...this.marcador.values()].every((p) => p >= 0);
    if (!fin) return;
    this.fase = 'fin';
    const ps = [...this.marcador].filter(([, p]) => p >= 0);
    const mejor = duelo === 'reloj' ? Math.min(...ps.map(([, p]) => p)) : Math.max(...ps.map(([, p]) => p));
    this.ganan = duelo === 'ultimo' && vivos.length ? vivos.map((j) => j.id) : ps.filter(([, p]) => p === mejor).map(([id]) => id);
  }

  /** Con piezas que se encastran no corre nada de la física de los personajes. */
  private encastrar(entradas: Map<number, number>): void {
    const e = this.encastre!, { meta } = this.reglas.encastre!;
    e.paso(entradas);
    if (!meta) this.puntos = e.filas;
    if (meta && e.filas >= meta) this.fase = 'victoria';
    else if (e.lleno || (this.reglas.tiempo && this.resta() <= 0)) this.fase = this.nivel.modo ? 'fin' : 'derrota';
  }

  paso(entradas: Map<number, number>): void {
    if (this.fase !== 'jugando') return;
    this.tick++;
    if (this.reglas.compartido) {
      const juntas = this.mandos.reduce((e, m) => e | ((entradas.get(m.id) ?? 0) & m.b), 0);
      entradas = new Map([[this.jugadores[0].id, juntas]]);
    }
    if (this.reglas.turnos) entradas = new Map(this.jugadores.map((j) => [j.id, this.leToca(j) ? entradas.get(j.id) ?? 0 : 0]));
    this.entradas = entradas;
    if (this.encastre) { this.encastrar(entradas); return; }
    this.corrido.clear();
    this.revivir();
    this.avanzarCamara();
    this.mecanismos();
    this.arrastrar();
    this.orientar();
    this.peligros();

    /** Empujando una caja se hace pie en cualquier rampa. */
    const firmes = new Set<Jugador>();
    for (const b of this.bloques) {
      const der = this.contacto(b, 1, entradas), izq = this.contacto(b, -1, entradas);
      const hacen = (cs: Jugador[], tecla: number) => cs.filter((j) => (!b.de || b.de === j.id) && (entradas.get(j.id) ?? 0) & tecla).reduce((t, j) => t + peso(j) * (this.poder(j) === 'fuerza' ? 2 : 1), 0);
      const a = hacen(der, DER), c = hacen(izq, IZQ);
      // Las fuerzas opuestas se restan.
      b.hay = Math.abs(a - c);
      const cae = this.resbalon(b);
      // Con margen: al avanzar en fila quedan huecos de un píxel o dos, y ahí no tienen que resbalarse.
      if (this.rampas.some((q) => q.resbala)) for (const s of [1, -1]) for (const j of this.contacto(b, s, entradas, 4)) if ((entradas.get(j.id) ?? 0) & (s > 0 ? DER : IZQ)) firmes.add(j);
      if (b.hay >= b.pide && !this.libre(b, 0, b.s)) {
        const s = Math.sign(a - c), tecla = s > 0 ? DER : IZQ;
        const [atras, frente] = s > 0 ? [der, izq] : [izq, der];
        if (a && c) for (const j of [...frente].reverse()) this.moverX(j, s);
        // Quien está quieto entre la caja y los que empujan se mueve con ellos.
        if (this.moverX(b, s)) atras.forEach((j, i) => {
          if (!((entradas.get(j.id) ?? 0) & tecla) && hacen(atras.slice(i + 1), tecla)) this.moverX(j, s);
        });
      } else if (cae) this.moverX(b, cae); // baja sola si nadie la frena con el cuerpo
      this.caer(b);
    }

    this.manejar(entradas);
    if (this.fase !== 'jugando') return;
    this.tironear();
    // Primero los de adelante, para que una fila avance sin abrir huecos.
    const orden = (j: Jugador) => { const e = entradas.get(j.id) ?? 0; return e & DER ? -j.x : e & IZQ ? j.x : 0; };
    const activos = this.presentes().sort((a, b) => b.s - a.s || (b.y - a.y) * a.s || orden(a) - orden(b) || a.id - b.id);
    const montados = this.montados();
    if (this.reglas.relojes) for (const j of this.jugadores) if (!j.dentro) j.queda--;
    for (const j of this.jugadores) if (j.dentro || j.en || j.auto > 0) {
      const e = entradas.get(j.id) ?? 0, nuevo = e & ~j.previo;
      j.previo = e;
      this.salir(j, nuevo);
    }
    for (const j of activos) {
      if (j.en || j.auto > 0) continue;
      const e = entradas.get(j.id) ?? 0;
      const nuevo = e & ~j.previo;
      j.previo = e;
      const da = this.poder(j);
      if (j.golpe) j.golpe--;
      // Colgado de la cuerda no hay de dónde agarrarse: depende de sus compañeros.
      // En el vuelo de un impulsor tampoco: ni él ni quien lleva encima.
      const monta = montados.get(j);
      if (monta) {
        j.envion = 0;
        while ((j.s > 0 ? j.y + j.h < monta.sobre.y : j.y > monta.sobre.y + monta.sobre.h) && this.libre(j, 0, j.s)) j.y += j.s;
      }
      // En una rampa resbalosa se va para abajo haga lo que haga, salvo que algo lo frene: ahí hace pie y puede saltar.
      const cae = this.rampas.length && !firmes.has(j) && !j.tiro ? this.resbalon(j) : 0;
      j.resbala = false;
      for (let i = 0; cae && i < RESBALA && this.enCuadro(j, cae) && this.cuerdaDeja(j, cae, 0) && this.moverX(j, cae); i++) j.resbala = true;
      const s = cae || j.cuelga || j.tiro || j.envion || monta ? 0 : (e & DER ? 1 : 0) - (e & IZQ ? 1 : 0);
      if (this.reglas.energia && s) this.gasto++;
      j.andando = s !== 0;
      if (s) {
        j.dir = s;
        j.restoX += s * VEL;
        for (; Math.abs(j.restoX) >= 1; j.restoX -= s) {
          if (Math.sign(j.restoX) !== s || !this.enCuadro(j, s) || !this.cuerdaDeja(j, s, 0) || !this.moverX(j, s)) { this.golpear(j, s, 0); j.restoX = 0; break; }
        }
      } else if (j.envion) {
        const d = Math.sign(j.envion);
        j.dir = d;
        j.restoX += j.envion;
        for (; Math.abs(j.restoX) >= 1; j.restoX -= d) {
          // La cuerda tirante lo frena; una pared o un compañero le cortan el envión.
          if (!this.cuerdaDeja(j, d, 0)) { j.restoX = 0; break; }
          if (!this.enCuadro(j, d) || !this.moverX(j, d)) { j.restoX = 0; j.envion = 0; break; }
        }
      } else j.restoX = 0;

      j.piso = j.vy * j.s >= 0 && !this.libre(j, 0, j.s);
      if (j.piso || j.cuelga) j.envion = 0;
      // Recién apoyado en la resbalosa todavía no se sabe si algo lo frena: tampoco puede saltar.
      if (!cae && !firmes.has(j) && this.rampas.length && this.resbalon(j)) j.resbala = true;
      j.coyote = j.resbala ? 0 : j.piso ? COYOTE : Math.max(0, j.coyote - 1);
      j.buffer = nuevo & SALTAR ? BUFFER : Math.max(0, j.buffer - 1);
      const cargado = this.encima(j).some((m) => m.tipo === 'jugador');
      if (j.buffer && (j.coyote || this.reglas.vuelo) && (!cargado || this.reglas.vuelo || da === 'planear')) {
        j.vy = -j.s * (this.reglas.vuelo ? ALETEO : da === 'salto' ? SALTO_ALTO : SALTO); j.restoY = 0; j.buffer = 0; j.coyote = 0; j.piso = false;
        j.salto = this.reglas.vuelo ? 0 : Math.abs(j.vy);
        // Quien salta desde arriba de uno que vuela conserva el envión; un aleteo lo corta.
        j.envion = monta?.envion ?? 0;
        if (this.reglas.energia) this.gasto += SALTO_CUESTA;
      }
      // Soltar la tecla corta el salto: un toque es un saltito.
      if (j.salto) {
        const sube = -j.vy * j.s;
        if (sube <= 0) j.salto = 0;
        else if (!(e & SALTAR) && sube <= j.salto * CORTE.desde) { j.vy = -j.s * Math.min(sube, j.salto * CORTE.queda); j.salto = 0; }
      }
      // En la corriente de aire se sube flotando.
      if (this.vientos.some((v) => v.activo && v.dir === 'arriba' && toca(j, v))) { j.vy = Math.max(j.vy - 0.7, -2.4); j.salto = 0; }
      if (j.tiro) {
        const d = Math.sign(j.tiro);
        j.tiro -= d; j.vy = 0;
        for (let i = 0; i < DISPARO; i++) if (!this.moverX(j, d)) { j.tiro = 0; break; }
      } else {
        const caia = j.vy;
        j.planea = da === 'planear' && !j.piso && j.vy * j.s >= 0 && (e & SALTAR) > 0;
        this.caer(j);
        if (caia * j.s > 2 && !j.vy) this.golpear(j, 0, j.s);
      }

      const pisado = !j.piso && j.s > 0 && j.vy > 0 ? this.bichos.find((b) => toca(j, b) && j.y + j.h - b.y <= 7) : undefined;
      const rebota = pisado && pisado.clase < 2;
      if (rebota) {
        if (!pisado.clase) this.bichos = this.bichos.filter((b) => b !== pisado);
        else while (toca(j, pisado) && this.subir(j));
        j.vy = pisado.clase && e & SALTAR ? -REBOTE_ALTO : -REBOTE; j.restoY = 0; j.coyote = 0; j.buffer = 0; j.envion = 0; j.salto = 0;
      }
      const junta = (x: Caja & { de: number }) => (!x.de || x.de === j.id) && toca(j, x);
      if (this.semillas.some(junta)) {
        this.semillas = this.semillas.filter((x) => !junta(x));
        if (this.reglas.duelo === 'semillas') {
          this.marcador.set(j.id, this.marcador.get(j.id)! + 1);
          const otros = this.lugares.filter((x) => !toca(j, x));
          this.semillas = [otros[Math.floor(this.sorteo() * otros.length)]];
        }
      }
      const suma = this.relojes.filter((x) => toca(j, x)).length * RELOJ_SUMA;
      if (suma) { if (this.reglas.relojes) j.queda += suma * 60; else this.extra += suma; this.relojes = this.relojes.filter((x) => !toca(j, x)); }
      const cambia = this.tamanos.find((x) => toca(j, x));
      if (cambia) this.agrandar(j, cambia.a);
      if (!this.escudos.some((x) => x.de === j.id)) { const x = this.escudos.find((q) => !q.de && toca(j, q)); if (x) x.de = j.id; }
      if (this.reglas.duelo === 'reloj' && nuevo & SALTAR && this.marcador.get(j.id)! < 0) this.marcador.set(j.id, Math.round(Math.abs(this.resta()) * 100));
      if (j.vy * j.s >= 0 && this.resortes.some((r) => r.s === j.s && toca(j, r))) { j.vy = -RESORTE * j.s; j.restoY = 0; j.coyote = 0; j.envion = 0; j.salto = 0; }
      const lanza = j.vy * j.s >= 0 ? this.impulsores.find((q) => q.s === j.s && toca(j, q) && cx(j) >= q.x && cx(j) <= q.x + q.w) : undefined;
      if (lanza) Object.assign(j, { vy: -lanza.vy * j.s, envion: lanza.vx, dir: Math.sign(lanza.vx), restoX: 0, restoY: 0, coyote: 0, buffer: 0, tiro: 0, salto: 0 });
      const vacio = this.afuera(j, j.s);
      if (vacio || [...this.espinas, ...this.tiros, ...this.prohibidos, ...this.fantasmas, ...this.rocas, ...this.rayos.filter((x) => x.e === 2).map(filo),
        ...this.bichos.filter((b) => !rebota || b !== pisado)].some((p) => toca(j, p))) {
        if (this.morir(j, vacio)) continue;
        return;
      }
      const posta = this.postas.findIndex((p) => toca(j, p));
      if (posta >= 0) j.posta = posta;
      if (this.farol.de < 0 && !this.oculto() && toca(j, { x: this.farol.x, y: this.farol.y, w: 10, h: 12 })) this.farol.de = j.id;
      if (toca(j, this.portal)) {
        if (this.farol.de === j.id && !this.semillas.length) this.abierto = true;
        if (this.abierto && nuevo & ENTRAR && !this.jugadores.some((q) => q.en === j.id)) { this.soltarPoder(j); j.dentro = true; j.envion = 0; continue; }
      }
      // Con alguien encima no se puede girar, igual que no se puede saltar. Dentro de una zona invertida, tampoco: ahí manda la zona.
      if (this.reglas.girar && nuevo & ENTRAR) {
        if (!j.piso || cargado || j.s < 0 !== j.vuelta) continue;
        const vuelta = !j.vuelta, todos = this.reglas.girar === 'todos';
        if (todos) this.volteado = vuelta;
        for (const q of todos ? this.jugadores : [j]) q.vuelta = vuelta;
      } else if (this.reglas.mano && nuevo & ENTRAR) this.usarMano(j);
      else if (nuevo & ENTRAR) this.soltarPoder(j);
    }
    // Una caja también aprieta los botones prohibidos.
    if (this.prohibidos.some((p) => this.bloques.some((b) => toca(p, b)))) { this.fase = 'derrota'; return; }
    this.pasarFarol();
    this.moverPoderes();
    for (const x of this.escudos) {
      const j = this.jugadores.find((q) => q.id === x.de);
      if (j) Object.assign(x, { x: j.dir > 0 ? j.x + j.w : j.x - 4, y: j.s > 0 ? j.y - 2 : j.y, w: 4, h: j.h + 2 });
    }
    const p = this.jugadores.find((j) => j.id === this.farol.de);
    if (p) { this.farol.x = p.x + 1; this.farol.y = p.s > 0 ? p.y - 13 + this.posado(p).baja : p.y + p.h + 1; }
    if (this.reglas.duelo) this.competir();
    else if (this.jugadores.every((j) => j.dentro)) this.fase = 'victoria';
    else if (this.reglasRotas(entradas)) this.fase = 'derrota';
  }

  private oculto(): boolean { return !!this.reglas.escondido && this.semillas.length > 0; }

  foto(): Foto {
    const { duelo, tiempo = 0, energia } = this.reglas;
    const carro = this.vehiculo && this.posado(this.vehiculo);
    // Los sentados se inclinan con el vehículo.
    const hundido = (j: Jugador) => (j.auto > 0 ? carro!.baja + Math.round((cx(j) - cx(this.vehiculo!)) * carro!.inclina) : j.s > 0 && !j.dentro && !j.muerto ? this.posado(j).baja : 0);
    const quieta = { x: 0, y: 0 }, fina = (m: Movil) => this.fraccion(m), corre = (m: Caja) => this.corrido.get(m) ?? quieta;
    const finos = new Map(this.jugadores.map((j) => [j, j.dentro || j.muerto || j.en ? quieta : j.auto > 0 ? { x: j.restoX, y: 0 } : fina(j)]));
    const conFarol = this.jugadores.find((j) => j.id === this.farol.de), luz = (conFarol && finos.get(conFarol)) ?? quieta;
    return {
      tick: this.tick, fase: this.fase, abierto: this.abierto, farol: { ...this.farol, x: this.farol.x + luz.x, y: this.farol.y + luz.y, oculto: this.oculto() },
      // Con la fracción acumulada: la física va por píxeles enteros, el dibujo no.
      js: this.jugadores.map(({ id, x, y, restoY, dir, piso, andando, dentro, muerto, posta, w, h, en, envion, queda, auto, planea, s, resbala }, i) => ({
        id, x: x + finos.get(this.jugadores[i])!.x, y: (piso ? y + finos.get(this.jugadores[i])!.y : y + Math.round(restoY * 100) / 100) + hundido(this.jugadores[i]), s, resbala, dir, piso, andando, dentro, muerto: muerto > 0 || (auto > 0 && this.vehiculo!.muerto > 0), posta, w, h, en, activo: this.leToca(this.jugadores[i]), lanzado: envion !== 0, auto: auto > 0, planea, queda: this.reglas.relojes ? Math.max(0, Math.ceil(queda / 60)) : -1,
      })),
      bloques: this.bloques.map((b) => { const { x, y, w, h, pide, hay, de } = b, { baja, inclina } = this.posado(b), f = fina(b); return { x: x + f.x, y: y + baja + f.y, w, h, pide, hay, de, inclina }; }),
      ascensores: this.ascensores.map((a) => { const { x, y, w, h, pide, hay, traba, trabado } = a; return { x, y: y + corre(a).y, w, h, pide, hay, traba, trabado }; }),
      botones: this.botones.map(({ x, y, w, pide, hay, activo, caja, fijo, queda, techo }) => ({ x, y, w, pide, hay, activo, caja, fijo, techo, queda: Math.ceil(queda / 60) })),
      compuertas: this.compuertas.map(({ x, y, w, h, abierta, canal }) => ({ x, y, w, h, abierta, queda: this.quedan(canal) })),
      pisos: this.pisos.map(({ x, y, t }) => ({ x, y, e: t === 0 ? 0 : t < PISO_AVISO ? 1 : 2 + Math.min(1, (t - PISO_AVISO) / PISO_AUSENTE) })),
      puentes: this.puentes.map(({ x, y, w, h, firme, canal }) => ({ x, y, w, h, firme, queda: this.quedan(canal) })),
      plataformas: this.plataformas.map((p) => ({ x: p.x + corre(p).x, y: p.y + corre(p).y, w: p.w, h: p.h })),
      canones: this.canones.map(({ x, y, dir, apagado }) => ({ x, y, dir, apagado })),
      tiros: this.tiros.map(({ id, x, y }) => ({ id, x, y })),
      bichos: this.bichos.map((b) => ({ id: b.id, x: b.x + corre(b).x, y: b.y, dir: b.dir, clase: b.clase })),
      fantasmas: this.fantasmas.map(({ x, y, quieto }) => ({ x, y, quieto })),
      vientos: this.vientos.map(({ x, y, w, h, dir, activo }) => ({ x, y, w, h, dir, activo })),
      gravedades: this.gravedades.map(({ x, y, w, h, fuerza, activo }) => ({ x, y, w, h, fuerza, activo })),
      impulsores: this.impulsores.map(({ x, y, w, h, vx, s }) => ({ x, y, w, h, dir: Math.sign(vx), techo: s < 0 })),
      giros: this.giros.map(({ x, y, w, h, arriba }) => ({ x, y, w, h, arriba })),
      poderes: this.poderes.map(({ x, y, da, de }) => ({ x, y, da, de })),
      grietas: this.grietas.map(({ x, y }) => ({ x, y })),
      vehiculo: this.vehiculo && (({ x, y, w, h, vx, restoX, restoY, muerto, partes }) => ({ x: x + restoX, y: y + restoY + carro!.baja, inclina: carro!.inclina, w, h, vx, muerto: muerto > 0, partes, faltan: this.jugadores.filter((j) => j.auto <= 0).length }))(this.vehiculo),
      rayos: this.rayos.map(({ x, y, w, h, e }) => ({ x, y, w, h, e })),
      tamanos: this.tamanos.map(({ x, y, w, h, a }) => ({ x, y, w, h, a })),
      escudos: this.escudos.map(({ x, y, de }) => ({ x, y, de })),
      pelotas: this.pelotas.map(({ x, y, de, toques }) => ({ x, y, de, toques })),
      dianas: this.dianas.map(({ x, y, w, h, activo, faltan }) => ({ x, y, w, h, activo, faltan })),
      ladrillos: this.ladrillos.map(({ x, y, golpes }) => ({ x, y, golpes })),
      pintadas: [...this.pintadas].map(([c, de]) => ({ c, de })),
      encastre: this.encastre && this.encastre.foto(this.ancho, this.alto - T, this.reglas.encastre!.meta ?? 0),
      relojes: this.relojes.map(({ x, y }) => ({ x, y })),
      rocas: this.rocas.map(({ id, x, y, w, h }) => ({ id, x, y, w, h })),
      energia: energia ? Math.max(0, 1 - this.gasto / (energia * 60 * this.jugadores.length)) : -1,
      puntos: this.puntos, ganan: this.ganan,
      // En el duelo del reloj, lo que marcó cada uno se sabe al final.
      marcador: [...this.marcador].map(([id, p]) => ({ id, p: duelo === 'reloj' && this.fase !== 'fin' ? Math.min(p, 0) : p })),
      semillas: this.semillas.map(({ x, y, de }) => ({ x, y, de })),
      total: this.total,
      resta: !tiempo ? -1 : duelo === 'reloj' && this.tick > 180 && this.fase !== 'fin' ? -2 : Math.max(0, Math.ceil(this.resta())),
      senal: this.senal(), niebla: this.niebla(), camara: this.camara(),
      // Arriba del vehículo, cada uno ve sus teclas.
      mandos: this.vehiculo ? this.jugadores.flatMap((j, i) => (j.auto > 0 ? [{ id: j.id, b: parte(i, this.jugadores.length) }] : [])) : this.mandos,
    };
  }
}

/** Símbolos con significado propio: no se pueden usar como letra de un objeto. */
const FIJOS = `${SOLIDOS}.PLG^S~*%!$&?)(@_=-`;
const REGLAS = ['cuerda', 'tiempo', 'relojes', 'semaforo', 'oscuro', 'gravedad', 'niebla', 'compartido', 'reaparecer', 'camara', 'mano', 'energia', 'turnos', 'escondido', 'vuelo', 'oleada', 'duelo', 'pelotas', 'encastre', 'girar'];
const SI_O_NO = ['compartido', 'reaparecer', 'escondido', 'vuelo', 'duelo', 'pelotas', 'girar'];
const CANTIDADES = ['todos', 'mitad', 'doble'];
/** Tope de casillas que puede haber para pintar. */
export const PINTABLES = 400;
/** Lo que activa un canal. */
const activa = (o: Objeto) => o.tipo === 'boton' || o.tipo === 'diana' || o.tipo === 'ladrillo';

/** Devuelve los problemas de un archivo de nivel; vacío si está bien. */
export function validar(n: Nivel): string[] {
  const e: string[] = [];
  const texto = n.mapa.join('');
  if (n.mapa.some((f) => f.length !== n.mapa[0].length)) e.push('las filas no miden lo mismo');
  const encastre = n.reglas?.encastre;
  // Sin personajes no hace falta de dónde salir ni a dónde llegar.
  for (const c of encastre ? '' : n.modo ? 'P' : 'PLG') if (texto.split(c).length !== 2) e.push(`tiene que haber exactamente un ${c}`);
  for (const c of new Set(texto)) if (!FIJOS.includes(c) && !n.objetos[c]) e.push(`símbolo sin definir: ${c}`);
  const zonas: Caja[] = [], invertidas: Caja[] = [], rampas: Caja[] = [];
  const firme = (f: number, k: number) => SOLIDOS.includes(n.mapa[f]?.[k] || '.');
  for (const [letra, o] of Object.entries(n.objetos)) {
    const celdas = n.mapa.flatMap((f, y) => [...f].flatMap((c, x) => (c === letra ? [{ x, y }] : [])));
    const xs = celdas.map((c) => c.x), ys = celdas.map((c) => c.y);
    const area = (Math.max(...xs) - Math.min(...xs) + 1) * (Math.max(...ys) - Math.min(...ys) + 1);
    // La gravedad es un área de fondo: puede tener otras cosas adentro.
    if (!celdas.length || (o.tipo !== 'gravedad' && area !== celdas.length)) e.push(`${letra} tiene que ser un rectángulo completo`);
    if (FIJOS.includes(letra)) e.push(`${letra} es un símbolo reservado`);
    if (o.tipo === 'plataforma' && !o.dx === !o.dy) e.push(`${letra} necesita dx o dy, uno solo`);
    if (o.tipo === 'canon' && (area !== 1 || !(o.cada > 0))) e.push(`${letra} tiene que ocupar una casilla y tener cada > 0`);
    if (o.tipo === 'rayo' && !o.canal && !o.apagado && new Set(ys).size >= new Set(xs).size) e.push(`${letra} necesita apagado o canal: si no, nunca se puede cruzar`);
    if (o.tipo === 'tamano' && !TAMANOS[o.a]) e.push(`${letra} tiene un tamaño desconocido`);
    if (o.tipo === 'semilla' && !(Number.isInteger(o.dueno) && o.dueno >= 1 && o.dueno <= 8)) e.push(`${letra} necesita dueno, de 1 a 8`);
    const z = { x: Math.min(...xs), y: Math.min(...ys), w: new Set(xs).size, h: new Set(ys).size }, columnas = [...new Set(xs)];
    if (o.tipo === 'gravedad') {
      if (!(Math.abs(o.fuerza) >= 0.2 && Math.abs(o.fuerza) <= 3) || o.fuerza === 1) e.push(`${letra} necesita fuerza de 0.2 a 3, distinta de 1, o de -0.2 a -3 para caer hacia arriba`);
      z.w = Math.max(...xs) - z.x + 1; z.h = Math.max(...ys) - z.y + 1;
      zonas.push(z);
      if (o.fuerza < 0) {
        invertidas.push(z);
        // Sin techo ni cielo arriba, al salir volvería a caer adentro y quedaría flotando en el borde.
        if (z.y > 0 && Array.from({ length: z.w }, (_, i) => z.x + i).some((k) => !firme(z.y - 1, k) && !firme(z.y, k))) e.push(`${letra} necesita suelo justo arriba, o llegar al borde de arriba del mapa`);
      }
    }
    if (o.tipo === 'giro' && o.a !== 'arriba' && o.a !== 'abajo') e.push(`${letra} necesita a: arriba o abajo`);
    if (o.tipo === 'rampa') {
      rampas.push(z);
      if (!['izq', 'der'].includes(o.dir) || (z.w !== z.h && z.w !== z.h * 2)) e.push(`${letra} necesita dir y ser tan ancha como alta (empinada) o el doble de ancha (suave)`);
      if (!columnas.every((k) => firme(z.y + z.h, k))) e.push(`${letra} tiene que estar apoyada en el suelo`);
    }
    if (o.tipo === 'impulsor' && (!['izq', 'der'].includes(o.dir) || !(o.largo >= 2 && o.largo <= 12) || !((o.alto ?? ARCO) >= 1 && (o.alto ?? ARCO) <= 6) || new Set(ys).size !== 1)) e.push(`${letra} necesita dir, largo de 2 a 12, alto de 1 a 6 y una sola fila`);
    if (o.tipo === 'poder' && (!PODERES.includes(o.da) || new Set(ys).size !== 1 || (o.cuantos !== undefined && !(CANTIDADES.includes(o.cuantos as string) || (o.cuantos as number) > 0)))) e.push(`${letra} necesita da (${PODERES.join(', ')}), una sola fila y cuantos válido`);
    if (o.tipo === 'vehiculo' && (new Set(xs).size !== CARRO.w || new Set(ys).size !== CARRO.h)) e.push(`${letra} tiene que medir ${CARRO.w} por ${CARRO.h}`);
    if (o.tipo === 'ladrillo' && ![1, 2, 3].includes(o.golpes ?? 1)) e.push(`${letra} tiene que romperse con 1, 2 o 3 golpes`);
    if (!activa(o) && 'canal' in o && !Object.values(n.objetos).some((b) => activa(b) && 'canal' in b && b.canal === o.canal)) e.push(`${letra} no tiene botón en su canal`);
  }
  for (const [r, v] of Object.entries(n.reglas ?? {})) {
    if (r === 'camara' && typeof v === 'string') { if (v !== 'grupo' && v !== 'propia') e.push('cámara desconocida'); continue; }
    const numeros = r === 'camara' ? [v?.avance] : r === 'semaforo' ? [v.verde, v.rojo] : r === 'turnos' ? [v.segundos] : r === 'oleada' ? [v.cada, v.vel, v.hueco ?? 1] : r === 'encastre' ? [v?.cada, v?.meta ?? 1] : SI_O_NO.includes(r) ? [] : [v];
    if (!REGLAS.includes(r) || numeros.some((x) => !(x > 0))) e.push(`regla inválida: ${r}`);
  }
  if (n.reglas?.niebla && n.reglas.reaparecer) e.push('con niebla no se puede reaparecer: el punto de control queda tapado');
  if (typeof n.reglas?.camara === 'object' && n.reglas.oscuro) e.push('la cámara que avanza no se combina con oscuro');
  if (n.reglas?.oscuro && n.reglas.camara) e.push('a oscuras la cámara siempre es propia');
  if (n.reglas?.reaparecer && !n.mapa[n.mapa.length - 1].includes('.')) e.push('con reaparecer tiene que haber algún pozo sin fondo: es la única muerte que deja volver');
  const de = (t: Objeto['tipo']) => Object.values(n.objetos).filter((o) => o.tipo === t);
  if (de('poder').length && (n.modo || ['vuelo', 'mano', 'compartido'].some((r) => r in (n.reglas ?? {})))) e.push('las habilidades son para la campaña y no se combinan con vuelo, mano ni compartido');
  if (de('grieta').length && !de('poder').some((o) => o.tipo === 'poder' && o.da === 'romper')) e.push('hay bloques agrietados pero nadie los puede romper');
  if (de('vehiculo').length) {
    if (de('vehiculo').length > 1) e.push('va un solo vehículo por nivel');
    if (de('ascensor').length || de('plataforma').length) e.push('el vehículo no se combina con ascensores ni plataformas');
    const sirven = ['tiempo', 'gravedad', 'reaparecer', 'oscuro', 'escondido', 'camara'];
    if (n.modo || typeof n.reglas?.camara === 'object' || Object.keys(n.reglas ?? {}).some((r) => !sirven.includes(r))) e.push(`el vehículo es para la campaña y solo se combina con ${sirven.join(', ')}`);
  }
  if (invertidas.some((z) => rampas.some((r) => toca(z, r)))) e.push('no puede haber rampas dentro de una zona invertida');
  if (invertidas.some((z) => n.mapa.some((f) => [...f].some((c, k) => c === '!' && k >= z.x && k < z.x + z.w)))) e.push('un punto de control no puede estar en las columnas de una zona invertida: se vuelve cayendo del cielo');
  if (n.reglas?.girar !== undefined && !['propia', 'todos'].includes(n.reglas.girar)) e.push('girar tiene que ser propia o todos');
  if (n.reglas?.girar && (n.reglas.mano || de('poder').length)) e.push('girar usa la tecla de interactuar: no se combina con mano ni con habilidades');
  if (invertible(n) && (n.modo || n.reglas?.cuerda || n.reglas?.vuelo || de('vehiculo').length)) e.push('la gravedad invertida es para la campaña y no se combina con cuerda, vuelo ni vehículo');
  if (zonas.some((a, i) => zonas.slice(i + 1).some((b) => toca(a, b)))) e.push('las zonas de gravedad no se pueden encimar');
  const propias = Object.values(n.objetos).some((o) => o.tipo === 'semilla');
  if (propias && n.modo) e.push('las semillas de cada jugador son para la campaña');
  if (n.reglas?.relojes && (n.modo || n.reglas.tiempo)) e.push('los relojes propios son para la campaña y no se combinan con tiempo');
  if (n.reglas?.escondido && !propias && !texto.includes('*')) e.push('para esconder la lámpara hacen falta semillas');
  if (texto.includes('@') && !n.reglas?.tiempo && !n.reglas?.relojes) e.push('hay relojes pero falta la regla tiempo o relojes');
  const { pelotas: cuantas, duelo } = n.reglas ?? {}, objetos = Object.values(n.objetos), hay = texto.split('(').length - 1;
  const sirve = duelo === 'territorio' || objetos.some((o) => o.tipo === 'diana' || o.tipo === 'ladrillo');
  if (hay > 0 !== sirve) e.push('las pelotas van con dianas, ladrillos o el duelo de territorio');
  if (cuantas !== undefined && !(hay && (CANTIDADES.includes(cuantas as string) || (cuantas as number) > 0))) e.push('regla inválida: pelotas');
  if (duelo === 'territorio' && (!n.reglas?.tiempo || [...texto].filter((c) => SOLIDOS.includes(c)).length > PINTABLES)) e.push(`el duelo de territorio pide la regla tiempo y hasta ${PINTABLES} casillas de suelo`);
  for (let k = 2; k <= 8; k++) {
    const piden = objetos.reduce((t, o) => t + (o.tipo === 'diana' ? escalar(o.pide ?? 1, k) : 0), 0);
    if (piden > Math.min(hay, cuantas ? escalar(cuantas, k) : hay)) { e.push(`con ${k} jugadores faltan pelotas para las dianas`); break; }
  }
  if (encastre) {
    if (!n.modo === !encastre.meta) e.push('encastre: con meta es de campaña y sin meta es sin fin');
    if (Object.keys(n.reglas!).some((r) => !['encastre', 'tiempo', 'compartido'].includes(r))) e.push('encastre solo se combina con tiempo y compartido');
    if (n.mapa.length < 11 || n.mapa.length > 15 || n.mapa[0].length !== ANCHO_VISTA / T || /[^.#]/.test(texto)) e.push('encastre pide un mapa de 24 de ancho y 11 a 15 de alto, solo con suelo');
  }
  if (texto.includes('!') && !n.reglas?.reaparecer) e.push('hay puntos de control pero falta la regla reaparecer');
  return e;
}
