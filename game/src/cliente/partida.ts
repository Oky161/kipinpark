// El estado que comparten las pantallas: sala, host, conexión, nivel y pausa. Se lee y se cambia solo con estas funciones.
import type { Foto, Nivel } from '../sim/mundo';
import type { Conexion, Eventos, Transporte } from '../red/conexion';
import { Freno, Gesto } from '../red/gestos';
import { Host, Paquete } from '../red/host';
import { Persona, Sala, hayBots } from '../red/sala';
import { sabenJugar } from '../bots/cerebro';
import { delMismoGrupo } from '../sim/nivel';
import { sonar } from './sonido/sonidos';

/** Lo que las pantallas hacen con cada novedad. Las conecta `main.ts`. */
export interface Oyentes {
  /** Se entró a una sala, propia o ajena. */
  entro(): void;
  /** Cambió la gente, un color o el nivel marcado. */
  sala(s: Sala): void;
  /** Empieza el nivel `n`. */
  nivel(n: number): void;
  foto(f: Foto): void;
  /** `de`: quién pausó, o 0 si la partida sigue. */
  pausa(de: number): void;
  /** Alguien mandó un gesto o señaló un punto; también uno mismo. */
  gesto(de: number, g: Gesto): void;
  /** De vuelta en la sala; `n` es el nivel que se jugaba, o -1. */
  espera(n: number): void;
  /** Se terminó la conexión. */
  fin(motivo: string): void;
}

let niveles: Nivel[] = [];
let transporte: Transporte;
let sala: Sala | null = null;
let host: Host | null = null;
let conexion: Conexion | null = null;
/** El que se está jugando; -1 si ninguno. */
let nivelActual = -1;
let pausado = 0;
/** De quiénes no se ven ni se oyen los gestos. Es de cada uno: a los demás no les cambia nada, ni se enteran. */
const callados = new Set<number>();
let avisar: Oyentes;

// ---------- Preparar ----------

export const escucharPartida = (o: Oyentes) => { avisar = o; };
/** Lo que se trae del servidor antes de poder jugar. */
export function cargar(n: Nivel[], t: Transporte): void { niveles = n; transporte = t; }

// ---------- Leer ----------

export const losNiveles = (): Nivel[] => niveles;
export const laSala = () => sala;
export const persona = (id: number): Persona | undefined => sala?.gente.find((g) => g.id === id);
export const callado = (id: number) => callados.has(id);
export const soyHost = () => !!sala && sala.host === sala.yo;
/** Ida y vuelta hasta el host, en ms; null si no se midió o si el host es uno mismo. */
export const ping = (): number | null => conexion?.ping() ?? null;
export const conectado = () => !!conexion;
export const jugando = (): Nivel | undefined => niveles[nivelActual];
/** ¿Hay algún bot en la sala? */
export const conBots = (): boolean => hayBots(sala);
/** Si después del que se juega no queda otro de campaña; con bots, otro que sepan jugar. */
export const esElUltimo = () => !niveles.some((n, i) => i > nivelActual && !n.modo && delMismoGrupo(n, niveles[nivelActual]) && (!conBots() || sabenJugar(n.id)));

// ---------- Conectarse ----------

export const crearSala = (nombre: string) => conectar((ev) => transporte.crear(nombre, ev));
export const entrarASala = (codigo: string, nombre: string) => conectar((ev) => transporte.entrar(codigo, nombre, niveles.length, ev));

function conectar(abrir: (ev: Eventos) => Conexion): void {
  if (conexion) return;
  conexion = abrir({
    fin: salir,
    paquete: aplicar,
    teclas: (id, b) => host?.tecla(id, b),
    pausa: (id) => host?.pausar(id),
    gesto: (id, g) => { if (nivelActual >= 0 && !callados.has(id)) avisar.gesto(id, g); },
    sala(s) {
      const nueva = !sala, eran = sala?.gente.length ?? 0;
      if (eran && s.gente.length !== eran) sonar(s.gente.length > eran ? 'entra' : 'sale');
      sala = s;
      for (const id of callados) if (!persona(id)) callados.delete(id);
      if (nueva) avisar.entro();
      if (soyHost()) {
        host ??= new Host(niveles, (p) => { aplicar(p); conexion?.publicar(p); });
        host.gente(s.gente.map((g) => g.id), s.gente.filter((g) => g.bot).map((g) => g.id));
      }
      avisar.sala(s);
    },
  });
}

/** Corta todo y vuelve al inicio; `motivo` es lo que se le muestra a quien juega. */
export function salir(motivo: string): void {
  host?.cerrar(); host = null; sala = null; nivelActual = -1; callados.clear();
  conexion?.cerrar(); conexion = null;
  ponerPausa(0);
  avisar.fin(motivo);
}
/** Al cerrar la pestaña: avisa a los demás, sin tocar la pantalla. */
export const cortar = () => conexion?.cerrar();

// ---------- Lo que manda el host ----------

function aplicar(p: Paquete): void {
  if (p.k === 'espera') {
    const n = nivelActual;
    nivelActual = -1;
    ponerPausa(0);
    avisar.espera(n);
  } else if (p.k === 'nivel') {
    nivelActual = p.n;
    ponerPausa(0);
    avisar.nivel(p.n);
  } else if (nivelActual < 0) return;
  else if (p.k === 'pausa') { sonar('pausa'); ponerPausa(p.de); }
  else avisar.foto(p.f);
}
function ponerPausa(de: number): void {
  pausado = de;
  avisar.pausa(de);
}

// ---------- Lo que hace quien juega ----------

/** Pausa o reanuda, para todos. */
export const pausar = () => { if (nivelActual >= 0) conexion?.pausa(); };
export function teclear(b: number): void {
  if (!sala) return;
  if (host) host.tecla(sala.yo, b); else conexion?.teclas(b);
}
const freno = new Freno();
/** Lo propio se ve en el momento, sin esperar al host. Devuelve si salió. */
export function gesticular(g: Gesto): boolean {
  if (!sala || nivelActual < 0 || !freno.pasa(g, performance.now())) return false;
  avisar.gesto(sala.yo, g);
  conexion?.gesto(g);
  return true;
}
/** Deja de mostrar los gestos y las ondas de alguien, o los vuelve a mostrar, hasta que uno de los dos salga de la sala. */
export const callar = (id: number, si: boolean): void => { if (si) callados.add(id); else callados.delete(id); };
export const pedirColor = (c: number) => conexion?.color(c);
/** Muestra a los invitados el nivel marcado. */
export const marcarNivel = (n: number) => { if (soyHost()) conexion?.elegir(n); };
export const agregarBot = () => conexion?.agregarBot();
/** Saca un bot o expulsa a una persona. */
export const sacar = (id: number) => conexion?.sacar(id);
export const empezar = (n: number) => host?.empezar(n);
export const reiniciar = () => host?.reiniciar();
export const volverALaSala = () => host?.esperar();
