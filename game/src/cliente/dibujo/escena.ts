// Coordina el dibujo: solo muestra las fotos que publica el host. Cada familia de piezas se dibuja en su archivo.
import Phaser from 'phaser';
import { cambia, enFase, Foto, Nivel, T, talloDe } from '../../sim/mundo';
import { escuchar } from '../sonido/oido';
import { sonar } from '../sonido/sonidos';
import { Camara } from './camara';
import { cronometros, medidas } from './cuentas';
import { Cortina } from './cortina';
import { Cuadro, Quien } from './cuadro';
import { Bajas } from './bajas';
import { Efectos } from './efectos';
import { encastrar } from './encastrar';
import { Farol } from './farol';
import { Fondo } from './fondo';
import type { Gesto } from '../../red/gestos';
import { Gestos } from './gestos';
import { giros, vientos, zonas } from './gravedad';
import { Lanzadores, resortesDe } from './lanzadores';
import { Imagenes } from './imagenes';
import { flecha, jefe, pases } from './jefe';
import { Juntadas } from './juntadas';
import { alCambiarTema, tono } from '../tema';
import { carteles, cartelesDe } from './carteles';
import { Suaves } from './marcas';
import { ascensores, botones, cajas, cintas, cintasDe, compuertas, pisos, plataformas, prohibidos, prohibidosDe, puentes, tamanos } from './mecanismos';
import { banderines, escudos, poderes, portal, postasDe, relojes, semillas } from './objetos';
import { Niebla, Oscuridad } from './oscuridad';
import { bichos, canones, dormido, fantasmas, plantas, rayos, rocas } from './peligros';
import { dianas, pelotas, pintadas, rompibles } from './pelotas';
import { Reventadas } from './reventadas';
import { Personajes } from './personajes';
import { Reloj } from './reloj';
import { Reproductor } from './reproductor';
import { BLANCO, COLORES, crearSprites, crearTallos } from './sprites';
import { vehiculo } from './vehiculo';

export class Escena extends Phaser.Scene {
  private nivel: Nivel | null = null;
  /** El nivel en la fase del jefe que se está jugando; sin jefe, el mismo. */
  private visto!: Nivel;
  private fase = 1;
  /** Para cuántos se armó lo que se ve: con `crece`, las alturas dependen de eso. */
  private cuantos = 0;
  private yo = 0;
  private gente: ReadonlyMap<number, Quien> = new Map();
  private fotos = new Reproductor();
  private efectos = new Efectos();
  private reventadas = new Reventadas();
  private bajas = new Bajas();
  private juntadas = new Juntadas();
  private suaves = new Suaves();
  private reloj = new Reloj();
  /** Hasta qué foto ya se escuchó. */
  private oida: Foto | null = null;
  private cuadros: number[] = [];
  private carteles: ReturnType<typeof cartelesDe> = [];
  private cintas: ReturnType<typeof cintasDe> = [];
  private prohibidos: ReturnType<typeof prohibidosDe> = [];
  private postas: ReturnType<typeof postasDe> = [];

  // Todo lo que sigue se crea al arrancar Phaser.
  private im!: Imagenes;
  private fondo!: Fondo;
  private camara!: Camara;
  private personajes!: Personajes;
  private gestos!: Gestos;
  private niebla!: Niebla;
  private lanzadores = new Lanzadores();
  private resortes: ReturnType<typeof resortesDe> = [];
  private oscuridad!: Oscuridad;
  private farol!: Farol;
  private cortina!: Cortina;
  private movil!: Phaser.GameObjects.Graphics;
  private detras!: Phaser.GameObjects.Graphics;
  private frente!: Phaser.GameObjects.Graphics;

  constructor() { super('juego'); }

  create(): void {
    crearSprites(this);
    this.cameras.main.setBackgroundColor(tono().cielo);
    alCambiarTema(() => { this.cameras.main.setBackgroundColor(tono().cielo); this.fondo.vestir(); });
    // A igual profundidad, lo que se agrega después tapa a lo de antes: este orden importa.
    this.im = new Imagenes(this);
    this.fondo = new Fondo(this, this.im);
    this.movil = this.add.graphics();
    this.detras = this.add.graphics().setDepth(-1.4);
    this.frente = this.add.graphics().setDepth(4);
    this.niebla = new Niebla(this);
    this.farol = new Farol(this);
    this.oscuridad = new Oscuridad(this);
    this.personajes = new Personajes(this);
    this.gestos = new Gestos(this);
    this.cortina = new Cortina(this);
    this.camara = new Camara(this.cameras.main);
    if (this.nivel) this.armar(this.nivel);
  }

  ponerNivel(n: Nivel, yo: number): void {
    this.nivel = n; this.yo = yo; this.reanudar();
    // Puede llegar antes de que Phaser arranque.
    if (this.fondo) this.armar(n);
  }

  ponerGente(g: ReadonlyMap<number, Quien>): void { this.gente = g; }

  /** Después de un corte los tiempos viejos ya no sirven. */
  reanudar(): void { this.fotos.limpiar(); this.oida = null; }

  /** En pausa se congela todo, también entre qué fotos se estaba: al seguir continúa desde ahí. */
  pausar(si: boolean): void { this.reloj.frenar(si); }

  ponerFoto(f: Foto): void { this.fotos.agregar(f, this.reloj.ahora()); }

  ponerGesto(de: number, g: Gesto): void { this.gestos?.poner(de, g, this.reloj.ahora()); }

  /** El punto del nivel que está en ese lugar del lienzo, de 0 a 1. */
  punto(x: number, y: number): { x: number; y: number } | null {
    if (!this.nivel || !this.cameras?.main) return null;
    const v = this.cameras.main.worldView;
    return { x: Math.round(v.x + v.width * x), y: Math.round(v.y + v.height * y) };
  }

  private armar(n: Nivel): void {
    crearTallos(this, talloDe(n.reglas));
    this.personajes.limpiar();
    this.efectos.limpiar();
    this.bajas.limpiar();
    this.juntadas.limpiar();
    this.reventadas.limpiar();
    this.farol.limpiar();
    this.cortina.limpiar();
    this.gestos.limpiar();
    // Cuántos juegan se sabe recién con la primera foto: hasta ahí, los de la sala.
    this.armarFase(n, 1, this.gente.size || 2);
    this.camara.soltar();
  }

  /** `cuantos`: los que juegan. */
  private armarFase(n: Nivel, fase: number, cuantos: number): void {
    this.fase = fase; this.cuantos = cuantos;
    this.visto = enFase(n, fase, cuantos);
    this.fondo.armar(this.visto);
    this.suaves.limpiar();
    this.lanzadores.limpiar();
    this.resortes = resortesDe(this.visto);
    this.cintas = cintasDe(this.visto);
    this.postas = postasDe(this.visto.mapa);
    this.carteles = cartelesDe(this.visto);
    this.prohibidos = prohibidosDe(this.visto);
  }

  /** Cuadros por segundo de los últimos segundos; 0 si todavía no hay ninguno. */
  fps(): number {
    const c = this.cuadros;
    return c.length ? Math.round(1000 * c.length / c.reduce((a, b) => a + b, 0)) : 0;
  }
  /** Lo que muestra F3. */
  medir(): string {
    const c = [...this.cuadros].sort((a, b) => a - b);
    if (!c.length) return 'sin datos';
    return `${this.fps()} fps\npeor cuadro ${c[c.length - 1].toFixed(0)} ms\natraso ${this.fotos.atraso().toFixed(0)} ms`;
  }

  update(): void {
    this.cuadros.push(this.game.loop.rawDelta);
    if (this.cuadros.length > 240) this.cuadros.shift();
    const ahora = this.reloj.ahora(), v = this.fotos.mirar(ahora);
    if (!v || !this.nivel) return;
    const { b: f, k } = v;
    // Entre una fase del jefe y otra cambian las piezas: no hay de dónde venir.
    const a = v.a.jefe?.fase === f.jefe?.fase ? v.a : f;
    const cuantos = this.nivel.reglas?.compartido ? f.mandos.length : f.js.length;
    if (f.jefe && f.jefe.fase !== this.fase) {
      const antes = this.visto, sigue = f.jefe.fase === this.fase + 1 && v.a.jefe?.fase === this.fase;
      this.armarFase(this.nivel, f.jefe.fase, cuantos);
      if (sigue) this.efectos.cambiarFase(antes, this.visto, v.a, f, ahora);
    } else if ((this.nivel.crece || cambia(this.nivel)) && cuantos !== this.cuantos) this.armarFase(this.nivel, this.fase, cuantos);
    // El personaje que manejan entre todos es blanco: el mismo para todos, y de nadie.
    const entreTodos = !!this.nivel.reglas?.compartido, elegido = (id: number) => (this.gente.get(id)?.color ?? id - 1) % COLORES.length;
    const tallo = talloDe(this.nivel.reglas);
    // Si pasa de mano en mano, es del color de quien lo tiene.
    const tiene = (id: number) => f.relevo?.de ?? id, blanco = entreTodos && !f.relevo;
    const c: Cuadro = {
      a, f, ahora, nivel: this.visto, yo: this.yo, im: this.im, camara: this.cameras.main,
      mezcla: (p, q) => (Math.abs(q - p) > 48 ? q : p + (q - p) * k),
      foco: f.js.find((j) => j.id === this.yo) ?? f.js[0],
      g: this.movil.clear(), detras: this.detras.clear(), frente: this.frente.clear(),
      elegido, color: (id) => (blanco ? BLANCO : elegido(tiene(id))),
      cuerpo: (id) => (blanco ? `tuki${BLANCO}-${tallo}` : `${this.gente.get(tiene(id))?.bot ? 'robot' : 'tuki'}${elegido(tiene(id))}-${tallo}`),
    };
    this.im.empezar();
    this.suaves.empezar(ahora);
    this.dibujar(c);
    this.im.terminar();
    this.oir(f, this.nivel);
  }

  /** Las etapas de un cuadro. Lo que va después tapa a lo de antes. */
  private dibujar(c: Cuadro): void {
    portal(c, this.suaves);
    carteles(c, this.carteles);
    pintadas(c);
    encastrar(c);
    cintas(c, this.cintas);
    puentes(c);
    plataformas(c);
    jefe(c);
    canones(c);
    bichos(c);
    zonas(c);
    this.lanzadores.dibujar(c, this.resortes);
    giros(c);
    vientos(c);
    rayos(c);
    tamanos(c);
    dianas(c);
    rompibles(c);
    poderes(c);
    vehiculo(c);
    plantas(c);
    dormido(c);
    fantasmas(c);
    pelotas(c);
    pases(c);
    relojes(c);
    escudos(c);
    rocas(c);
    semillas(c);
    compuertas(c);
    botones(c, this.suaves);
    medidas(c, this.suaves);
    cronometros(c, this.suaves);
    prohibidos(c, this.prohibidos, this.suaves);
    cajas(c);
    ascensores(c);
    pisos(c);
    banderines(c, this.postas);
    const todos = this.personajes.caen(c);
    this.gestos.empezar();
    this.personajes.dibujar(todos, this.gente, this.camara.lejos, this.postas, this.gestos);
    // La cámara va detrás de los jugadores ya puestos, y el fondo, detrás de la cámara.
    const encuadre = this.camara.enfocar(todos, this.personajes.lugares, this.reloj.frenado ? 0 : this.game.loop.rawDelta);
    this.efectos.temblar(c.camara, c.ahora);
    this.fondo.mover(encuadre, c.f.tick);
    this.bajas.dibujar(c);
    this.juntadas.dibujar(c);
    this.reventadas.dibujar(c);
    this.efectos.dibujar(c);
    flecha(c);
    this.farol.dibujar(todos, this.personajes.tukis);
    this.niebla.acechar(c);
    this.oscuridad.cubrir(c, this.personajes.tukis, this.farol.imagen);
    this.gestos.dibujar(todos, this.personajes, this.camara.lejos);
    this.cortina.dibujar(c, this.personajes.lugares, encuadre);
  }

  /** Hace sonar lo que cambió desde la última foto escuchada. */
  private oir(f: Foto, nivel: Nivel): void {
    if (this.oida && this.oida.tick < f.tick) {
      const c = this.cameras.main.worldView;
      escuchar(this.oida, f, !!nivel.reglas?.vuelo, (x) => x > c.x - T && x < c.right + T).forEach(sonar);
    }
    if (this.oida?.tick !== f.tick || this.oida.fase !== f.fase) this.oida = f;
  }
}
