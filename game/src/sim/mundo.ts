// Simulación pura: sin Phaser, sin red, sin reloj. Coordenadas enteras en píxeles.
// Acá está el estado y el orden de cada paso. Lo que hace cada etapa está en `sistemas/`, como funciones que reciben el mundo (`w`).

import { Encastre } from './encastre';
import { CINTAS, PASE, T } from './constantes';
import { invertible, rampasDe, tramosDe, vaJunto } from './nivel';
import { armar } from './armar';
import { enFase } from './fases';
import { sacarFoto } from './foto';
import { moverJugadores } from './jugador';
import { empujarBloques } from './sistemas/bloques';
import { aflojar, avanzarCamara } from './sistemas/camara';
import { enJuego } from './sistemas/choques';
import { moverBrotes } from './sistemas/brote';
import { arrastrar } from './sistemas/cintas';
import { tironear } from './sistemas/cuerda';
import { orientar } from './sistemas/gravedad';
import { llevarEscudos, moverPoderes } from './sistemas/habilidades';
import { llevarFarol, moverVidrio, pasarFarol, robarFarol } from './sistemas/farol';
import { empezarFase } from './sistemas/cambio-fase';
import { cronometrar } from './sistemas/cronometros';
import { contarPisadas, moverJefe } from './sistemas/jefe';
import { mecanismos } from './sistemas/mecanismos';
import { medir } from './sistemas/medidas';
import { peligros } from './sistemas/peligros';
import { cansar, dormir } from './sistemas/ruido';
import { encastrar, niebla, prohibidoApretado, repartir, senal, terminar } from './sistemas/reglas';
import { revivir } from './sistemas/reaparecer';
import { manejar } from './sistemas/vehiculo';
import type {
  Ascensor, Bicho, Bloque, Boton, Brote, Caja, Canon, Compuerta, Cronometro, Da, Diana, Dormido, Escudo, Fantasma, Fase, Foto, Impulsor, Jefe, Jugador, Ladrillo, Medida, Nivel, Pelota, Piso, Planta,
  Plataforma, Poder, Puente, Rampa, Rayo, Reglas, Roca, Tamano, Tiro, Vehiculo, Vidrio, Viento, Zona,
} from './tipos';

export { ACCION, BAJAR, DER, IZQ, SALTAR, TECLAS } from './teclas';
export { ALTO, ANCHO, ANCHO_VISTA, CINTAS, MUESTRAS, PARTES, PINTABLES, PODERES, SOLIDOS, T, TAMANOS } from './constantes';
export { acostado } from './geometria';
export { altoDeEscalera, cambia, crecer, enFase, jefeDe } from './fases';
export { alcanza } from './sistemas/camara';
export { cuelga, escalar, invertible, luzDe, rampasDe, soportesDe, repartirTeclas, talloDe, turnoDe, usaAccion, vaJunto } from './nivel';
export type { Tallo } from './nivel';
export { validar } from './validar';
export type { Caja, Cantidad, Da, Fase, Foto, Jugador, Muestra, Nivel, Objeto, ObjetoJefe, Rampa, Reglas, Tamano, Tiempos } from './tipos';

/** Desde dónde se arma un nivel con jefe: en qué fase y cuántos pasos van desde que empezó. */
export interface Desde { fase: number; tick: number }

export class Mundo {
  readonly ancho: number;
  readonly alto: number;
  readonly reglas: Reglas;
  /** Con jefe, solo lo que hay en esta fase. */
  readonly nivel: Nivel;
  fase: Fase = 'jugando';
  /** Pasos desde que empezó el nivel, contando los intentos anteriores si se volvió a una fase. */
  tick = 0;
  /** Las teclas de cada uno en este paso, ya repartidas. */
  entradas = new Map<number, number>();

  // Los que se mueven y chocan entre sí.
  jugadores: Jugador[] = [];
  bloques: Bloque[] = [];
  ascensores: Ascensor[] = [];
  plataformas: Plataforma[] = [];
  vehiculo: Vehiculo | null = null;

  // Mecanismos y pisos.
  botones: Boton[] = [];
  compuertas: Compuerta[] = [];
  puentes: Puente[] = [];
  pisos: Piso[] = [];
  readonly rampas: Rampa[];
  medios: Caja[] = [];
  /** Pisos que se traspasan desde abajo: solo frenan a quien cae sobre ellos. */
  pasables: Caja[] = [];
  /** `vy`: a cuánto despide. */
  resortes: (Caja & { s: number; vy: number })[] = [];
  impulsores: Impulsor[] = [];

  // Peligros.
  espinas: Caja[] = [];
  prohibidos: Caja[] = [];
  canones: Canon[] = [];
  tiros: Tiro[] = [];
  /** Cuántos tiros salieron: numera al que sigue. */
  tirados = 0;
  bichos: Bicho[] = [];
  fantasmas: Fantasma[] = [];
  /** Con la regla `ladron`: el que se llevó la lámpara. */
  ladron: Fantasma | null = null;
  dormido: Dormido | null = null;
  plantas: Planta[] = [];
  rayos: Rayo[] = [];
  rocas: Roca[] = [];
  /** Paredes rojas: matan a quien las toca y frenan a las cajas. */
  rojas: Caja[] = [];
  jefe: Jefe | null = null;
  /** Paso en el que sale el próximo obstáculo de la oleada. */
  lanzadas = 0;

  // Gravedad y viento.
  vientos: Viento[] = [];
  gravedades: Zona[] = [];
  giros: (Caja & { arriba: boolean })[] = [];
  /** Con la regla `girar: "todos"`, si están todos dados vuelta. */
  volteado = false;
  readonly invierte: boolean;
  /** ¿Hay alguna cinta? */
  readonly cintas: boolean;
  /** El grupo va junto: el borde de la pantalla frena a quien se aleja. */
  readonly junto: boolean;

  // Lo que se junta o se lleva.
  semillas: (Caja & { de: number })[] = [];
  /** Dónde puede aparecer la semilla en el duelo de cosecha. */
  lugares: (Caja & { de: number })[] = [];
  /** Semillas que tenía el nivel al empezar. */
  total = 0;
  relojes: Caja[] = [];
  escudos: Escudo[] = [];
  poderes: Poder[] = [];
  /** Bloques que solo rompe quien tiene la habilidad. */
  grietas: Caja[] = [];
  tamanos: (Caja & { a: Tamano })[] = [];
  /** Botones que agrandan (1) o achican (-1) de a poco. */
  medidas: Medida[] = [];

  // Cronómetros: pasos que falta mostrar la ronda que salió mal, cuántas salieron mal y si ya acertaron.
  cronometros: Cronometro[] = [];
  tachado = 0;
  rondas = 0;
  acertaron = false;

  // Pelotas.
  pelotas: Pelota[] = [];
  dianas: Diana[] = [];
  ladrillos: Ladrillo[] = [];
  /** Con `fronton`, por cuánto va multiplicada la velocidad de las pelotas. */
  veloz = 1;
  /** Los que se rompieron y van a volver, y en cuántos pasos. */
  rotos: { l: Ladrillo; t: number }[] = [];
  /** Grupos de ladrillos que activan un canal al romperse todos. */
  muros: { grupo: string; canal: string }[] = [];
  pintadas = new Map<number, number>();

  // Lámpara, portal y puntos de control. Fuera del mapa: los modos con puntaje no tienen lámpara ni portal.
  farol = { x: -999, y: -999, de: -1 };
  /** De dónde sale la lámpara, y a dónde vuelve si muere quien la lleva. */
  cuna = { x: -999, y: -999 };
  /** El vidrio que tapa la lámpara; `null` si no hay. Es macizo por arriba y a los costados, y sigue ahí cuando ya se la llevaron. */
  vidrio: Vidrio | null = null;
  portal: Caja = { x: -999, y: -999, w: T, h: T };
  abierto = false;
  /** Pares de jugadores que se están tocando. */
  pegados = new Set<string>();
  /** Último paso en el que la lámpara cambió de manos. */
  pase = -PASE;
  inicio = { x: T, y: T };
  /** Puntos de control, de izquierda a derecha. */
  postas: Caja[] = [];
  /** En qué tramo de suelo está cada columna, contando los pozos sin fondo que tiene a la izquierda; -1 si es un pozo. */
  readonly tramos: number[];

  // Puntajes y cuentas de las reglas.
  puntos = 0;
  marcador = new Map<number, number>();
  ganan: number[] = [];
  /** Los que en este paso movieron a alguien con Acción: en rojo hace perder. */
  accionaron: Jugador[] = [];
  /** Dónde estaba cada uno al empezar el paso, si en rojo cuenta cualquier movimiento. */
  antes = new Map<number, { x: number; y: number }>();
  brotes: Brote[] = [];
  /** Pasos de movimiento gastados por el equipo. */
  gasto = 0;
  /** Segundos que sumaron los relojes. */
  extra = 0;
  /** Borde de la niebla que persigue. */
  acecho = 0;
  /** Borde izquierdo de la cámara que avanza sola. */
  encuadre = 0;
  /** Cuánto se apuró, de 0 (lo que dice el nivel) a 1 (lo más rápido). */
  prisa = 0;
  /** De qué lados frenó el borde a alguien en este paso, como en la foto. */
  borde = 0;
  /** Cuánto hace que alguien tira del borde y dónde estaba la otra punta; `cede`: aflojó, hasta que se junten. */
  tiron = { t: 0, atras: 0, adelante: 0, cede: false, lado: 0 };
  mandos: Foto['mandos'] = [];
  /** Con `relevo`: quién lo maneja y quién dio el último salto, por su lugar en `mandos`, y los saltos que quedan. */
  relevo: { de: number; salto: number; quedan: number } | null = null;
  /** Con un personaje o un vehículo para todos, qué teclas maneja cada uno. */
  reparto = new Map<number, number>();
  encastre: Encastre | null = null;

  /** Lo que se mueve un píxel cada tantos pasos avanza a tirones: cuánto correr el dibujo en este paso para que se vea parejo. */
  corrido = new Map<Caja, { x: number; y: number }>();

  constructor(private entero: Nivel, ids: number[], private azar = 1, readonly desde: Desde = { fase: 1, tick: 0 }) {
    const nivel = this.nivel = enFase(entero, desde.fase, ids.length);
    this.tick = desde.tick;
    this.ancho = nivel.mapa[0].length * T;
    this.alto = nivel.mapa.length * T;
    this.reglas = nivel.reglas ?? {};
    this.rampas = rampasDe(nivel);
    this.invierte = invertible(nivel);
    this.cintas = nivel.mapa.some((f) => [...f].some((c) => c in CINTAS));
    this.junto = vaJunto(nivel);
    this.tramos = tramosDe(nivel);
    armar(this, ids, azar);
  }

  /** Número entre 0 y 1, siempre el mismo para la misma semilla. */
  sorteo(): number {
    this.azar = (Math.imul(this.azar, 1664525) + 1013904223) >>> 0;
    return (this.azar >>> 8) / 0x1000000;
  }

  /** Los que están en juego: ni en el portal, ni guardados por otro, ni en el vehículo, ni esperando reaparecer. */
  presentes(): Jugador[] { return this.jugadores.filter(enJuego); }

  /** La habilidad que lleva. */
  poder(j: Jugador): Da | undefined { return this.poderes.find((p) => p.de === j.id)?.da; }

  /** Las teclas que aprieta en este paso. */
  teclas(j: Jugador): number { return this.entradas.get(j.id) ?? 0; }

  /** Semáforo: 0 verde, 1 por cambiar, 2 rojo; -1 si no hay. */
  senal(): number { return senal(this); }

  /** Borde de la niebla; -1 si no hay. */
  niebla(): number { return niebla(this); }

  /** Borde izquierdo de la cámara que avanza sola; -1 si no es de esas. */
  camara(): number { return typeof this.reglas.camara === 'object' ? this.encuadre : -1; }

  /** Al morir, desde dónde se sigue; nada si es desde el principio. */
  vuelta(): Desde | undefined { return this.jefe?.datos.muerte === 'fase' ? { fase: this.jefe.fase, tick: this.tick } : undefined; }

  /** Arma todo de nuevo en otra fase del jefe, sin cortar la partida. */
  pasarFase(fase: number): void {
    const { jugadores, entradas, volteado } = this, jefe = this.jefe!;
    Object.assign(this, new Mundo(this.entero, jugadores.map((j) => j.id), this.azar, { fase, tick: this.tick }), { entradas });
    empezarFase(this, { jugadores, jefe, volteado });
  }

  foto(): Foto { return sacarFoto(this); }

  /** Un paso de 1/60 de segundo. El orden de las etapas define la física: cambiarlo cambia el juego. */
  paso(entradas: Map<number, number>): void {
    if (this.fase !== 'jugando') return;
    this.tick++;
    this.entradas = repartir(this, entradas);
    if (this.encastre && encastrar(this)) return;
    this.corrido.clear();
    this.accionaron = [];
    if (this.reglas.semaforo?.todo) for (const j of this.jugadores) this.antes.set(j.id, { x: j.x, y: j.y });
    revivir(this);
    avanzarCamara(this);
    aflojar(this);
    mecanismos(this);
    cronometrar(this);
    medir(this);
    moverVidrio(this);
    arrastrar(this);
    orientar(this);
    peligros(this);
    const firmes = empujarBloques(this);
    moverJefe(this);
    manejar(this);
    if (this.fase !== 'jugando') return;
    tironear(this);
    if (!moverJugadores(this, firmes)) return;
    moverBrotes(this);
    contarPisadas(this);
    if (prohibidoApretado(this)) { this.fase = 'derrota'; return; }
    pasarFarol(this);
    moverPoderes(this);
    llevarEscudos(this);
    robarFarol(this);
    llevarFarol(this);
    cansar(this);
    dormir(this);
    terminar(this);
  }
}
