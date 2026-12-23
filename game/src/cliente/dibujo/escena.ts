// Coordina el dibujo: solo muestra las fotos que publica el host. Cada familia de piezas se dibuja en su archivo.
import Phaser from 'phaser';
import { enFase, Foto, Nivel, T, talloDe } from '../../sim/mundo';
import { escuchar } from '../sonido/oido';
import { sonar } from '../sonido/sonidos';
import { Camara } from './camara';
import { Cuadro, Quien } from './cuadro';
import { Bajas } from './bajas';
import { Efectos } from './efectos';
import { encastrar } from './encastrar';
import { Fondo } from './fondo';
import { giros, impulsores, vientos, zonas } from './gravedad';
import { Imagenes } from './imagenes';
import { flecha, jefe, pases } from './jefe';
import { carteles, cartelesDe } from './carteles';
import { ascensores, botones, cajas, cintas, cintasDe, compuertas, pisos, plataformas, puentes, tamanos } from './mecanismos';
import { banderines, escudos, poderes, portal, postasDe, relojes, semillas } from './objetos';
import { Niebla, Oscuridad } from './oscuridad';
import { bichos, canones, fantasmas, rayos, rocas } from './peligros';
import { dianas, pelotas, pintadas, rompibles } from './pelotas';
import { Personajes } from './personajes';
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
  private bajas = new Bajas();
  /** Hasta qué foto ya se escuchó. */
  private oida: Foto | null = null;
  private cuadros: number[] = [];
  private carteles: ReturnType<typeof cartelesDe> = [];
  private cintas: ReturnType<typeof cintasDe> = [];
  private postas: ReturnType<typeof postasDe> = [];

  // Todo lo que sigue se crea al arrancar Phaser.
  private im!: Imagenes;
  private fondo!: Fondo;
  private camara!: Camara;
  private personajes!: Personajes;
  private niebla!: Niebla;
  private oscuridad!: Oscuridad;
  private farol!: Phaser.GameObjects.Image;
  private movil!: Phaser.GameObjects.Graphics;
  private detras!: Phaser.GameObjects.Graphics;
  private frente!: Phaser.GameObjects.Graphics;

  constructor() { super('juego'); }

  create(): void {
    crearSprites(this);
    this.cameras.main.setBackgroundColor(0xdff3ea);
    // A igual profundidad, lo que se agrega después tapa a lo de antes: este orden importa.
    this.im = new Imagenes(this);
    this.fondo = new Fondo(this, this.im);
    this.movil = this.add.graphics();
    this.detras = this.add.graphics().setDepth(-1.4);
    this.frente = this.add.graphics().setDepth(4);
    this.niebla = new Niebla(this);
    this.farol = this.add.image(0, 0, 'farol').setOrigin(0).setDepth(3).setVisible(false);
    this.oscuridad = new Oscuridad(this);
    this.personajes = new Personajes(this);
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

  ponerFoto(f: Foto): void { this.fotos.agregar(f, performance.now()); }

  private armar(n: Nivel): void {
    crearTallos(this, talloDe(n.reglas));
    this.personajes.limpiar();
    this.efectos.limpiar();
    this.bajas.limpiar();
    // Cuántos juegan se sabe recién con la primera foto: hasta ahí, los de la sala.
    this.armarFase(n, 1, this.gente.size || 2);
    this.camara.soltar();
  }

  /** `cuantos`: los que juegan. */
  private armarFase(n: Nivel, fase: number, cuantos: number): void {
    this.fase = fase; this.cuantos = cuantos;
    this.visto = enFase(n, fase, cuantos);
    this.fondo.armar(this.visto);
    this.cintas = cintasDe(this.visto.mapa);
    this.postas = postasDe(this.visto.mapa);
    this.carteles = cartelesDe(this.visto);
  }

  /** Lo que muestra F3. */
  medir(): string {
    const c = [...this.cuadros].sort((a, b) => a - b);
    if (!c.length) return 'sin datos';
    const media = c.reduce((a, b) => a + b, 0) / c.length;
    return `${Math.round(1000 / media)} fps\npeor cuadro ${c[c.length - 1].toFixed(0)} ms\natraso ${this.fotos.atraso().toFixed(0)} ms`;
  }

  update(): void {
    this.cuadros.push(this.game.loop.rawDelta);
    if (this.cuadros.length > 240) this.cuadros.shift();
    const ahora = performance.now(), v = this.fotos.mirar(ahora);
    if (!v || !this.nivel) return;
    const { b: f, k } = v;
    // Entre una fase del jefe y otra cambian las piezas: no hay de dónde venir.
    const a = v.a.jefe?.fase === f.jefe?.fase ? v.a : f;
    const cuantos = this.nivel.reglas?.compartido ? f.mandos.length : f.js.length;
    if (f.jefe && f.jefe.fase !== this.fase) {
      const antes = this.visto, sigue = f.jefe.fase === this.fase + 1 && v.a.jefe?.fase === this.fase;
      this.armarFase(this.nivel, f.jefe.fase, cuantos);
      if (sigue) this.efectos.cambiarFase(antes, this.visto, v.a, f, ahora, this.cameras.main);
    } else if (this.nivel.crece && cuantos !== this.cuantos) this.armarFase(this.nivel, this.fase, cuantos);
    // El personaje que manejan entre todos es blanco: el mismo para todos, y de nadie.
    const entreTodos = !!this.nivel.reglas?.compartido, elegido = (id: number) => (this.gente.get(id)?.color ?? id - 1) % COLORES.length;
    const tallo = talloDe(this.nivel.reglas);
    const c: Cuadro = {
      a, f, ahora, nivel: this.visto, yo: this.yo, im: this.im, camara: this.cameras.main,
      mezcla: (p, q) => (Math.abs(q - p) > 48 ? q : p + (q - p) * k),
      foco: f.js.find((j) => j.id === this.yo) ?? f.js[0],
      g: this.movil.clear(), detras: this.detras.clear(), frente: this.frente.clear(),
      elegido, color: (id) => (entreTodos ? BLANCO : elegido(id)),
      cuerpo: (id) => (entreTodos ? `tuki${BLANCO}-${tallo}` : `${this.gente.get(id)?.bot ? 'robot' : 'tuki'}${elegido(id)}-${tallo}`),
    };
    this.im.empezar();
    this.dibujar(c);
    this.im.terminar();
    this.oir(f, this.nivel);
  }

  /** Las etapas de un cuadro. Lo que va después tapa a lo de antes. */
  private dibujar(c: Cuadro): void {
    portal(c);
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
    impulsores(c);
    giros(c);
    vientos(c);
    rayos(c);
    tamanos(c);
    dianas(c);
    rompibles(c);
    poderes(c);
    vehiculo(c);
    fantasmas(c);
    pelotas(c);
    pases(c);
    relojes(c);
    escudos(c);
    rocas(c);
    semillas(c);
    compuertas(c);
    botones(c);
    cajas(c);
    ascensores(c);
    pisos(c);
    banderines(c, this.postas);
    const todos = this.personajes.caen(c);
    this.personajes.dibujar(todos, this.gente, this.camara.lejos);
    // La cámara va detrás de los jugadores ya puestos, y el fondo, detrás de la cámara.
    this.fondo.mover(this.camara.enfocar(todos, this.personajes.lugares, this.game.loop.rawDelta), c.f.tick);
    this.bajas.dibujar(c);
    this.efectos.dibujar(c);
    flecha(c);
    this.alumbrar(todos);
    this.niebla.acechar(c);
    this.oscuridad.cubrir(c, c.foco && this.personajes.tukis.get(c.foco.id), this.farol);
  }

  /** El farol desaparece al abrir el portal y mientras quien lo lleva espera reaparecer. */
  private alumbrar({ a, f, mezcla, ahora }: Cuadro): void {
    const flota = f.farol.de < 0 ? Math.sin(ahora / 300) * 2 : 0;
    const oculto = f.abierto || f.farol.oculto || f.js.find((j) => j.id === f.farol.de)?.muerto;
    this.farol.setVisible(!oculto).setPosition(mezcla(a.farol.x, f.farol.x), mezcla(a.farol.y, f.farol.y) + flota);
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
