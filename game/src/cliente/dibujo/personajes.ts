// Los tukis: cuerpo, nombre, reloj propio, lo que llevan puesto, la cuerda que los une, la caída de quien muere y cómo vuelve.
import Phaser from 'phaser';
import { ALTO, ANCHO, ANCHO_VISTA, T, talloDe } from '../../sim/mundo';
import { Cuadro, JugadorFoto, Quien } from './cuadro';
import { nombreTecla } from '../teclas';
import { brotes, Punta } from './brote';
import { lienzoTexto } from './fuente';
import { Parpadeos } from './parpadeo';
import { lugarDelPortal, postasDe } from './objetos';
import type { Gestos } from './gestos';
import { barra, parados, ROJO, VERDE } from './marcas';
import { colorNombre, subir, TONOS } from './sprites';
import { Brillo, brillar, brotar, esAire } from './vueltas';
import { pintarNave } from './piezas/vehiculo';

type Imagen = Phaser.GameObjects.Image;
interface Punto { x: number; y: number }
interface Caida extends Punto { t: number; dir: number }
/** Quien vuelve: desde cuándo y cuánto más arriba se lo dibuja al empezar; 0 si tiene un techo encima. */
interface Llegada { t: number; alto: number }

/** Tamaño de los nombres: píxeles del juego por punto de la letra, y píxeles de la textura por punto. */
const LETRA = 0.5, FINO = 4;
/** Cuánto dura la caída de quien murió, en ms. */
const CAIDA = 1100;
/** Al perder, cuánto después de quien murió caen los demás, en ms: primero se tiene que ver quién fue. */
const CONTAGIO = 220;
/** Cuánto tarda en alcanzar su lugar quien entra desde el borde de arriba, en ms, y en asomar quien vuelve bajo un techo. */
const LLEGADA = 450, ASOMA = 180;
/** Cuánto tarda en brotar del piso cada uno al arrancar el nivel, y en desaplastarse quien volvió, en ms. */
const ENTRA = 340, REBOTA = 240;
/** Cuánto tarda en meterse en la puerta y en salir, en ms: va hacia el medio del hueco dando una vuelta y media mientras se achica. */
const CRUZA = 380;
/** Cuánto tarda en cambiar de tamaño, en ms, y de qué color brilla al hacerse chico, normal o grande. */
const CAMBIA = 420, TONO_TAMANO = [0x7cc6ff, 0x8ccb3f, 0xff8a5c];

export class Personajes {
  /** La imagen de cada uno: la cámara y la luz van con ella. */
  readonly tukis = new Map<number, Imagen>();
  private nombres = new Map<number, Imagen>();
  /** Dónde está cada uno de verdad: la cámara no sigue al que todavía viene bajando. */
  readonly lugares = new Map<number, Punto>();
  private caidas = new Map<number, Caida>();
  private llegadas = new Map<number, Llegada>();
  /** Los que están brotando al arrancar el nivel: desde cuándo. */
  private entran = new Map<number, number>();
  /** Los que volvieron: -1 mientras caen, estirados, y después desde cuándo tocaron el piso. */
  private vuelven = new Map<number, number>();
  private brillos = new Map<number, Brillo>();
  /** Desde cuándo está perdida la partida; 0 si no. */
  private perdida = 0;
  /** Desde cuándo está apoyado cada uno de los grandes: al caer se aplastan y levantan polvo. */
  private pisadas = new Map<number, number>();
  /** El último tamaño de cada uno, desde cuál cambió y cuándo. */
  private medidas = new Map<number, { w: number; h: number; w0: number; h0: number; t: number }>();
  /** Si cada uno está adentro de la puerta y desde cuándo. */
  private cruces = new Map<number, { dentro: boolean; t: number }>();
  private aviso: Imagen | null = null;
  private parpadeos = new Parpadeos();

  /** Cuánto está inclinado cada uno por colgar de la soga, en grados. */
  private inclinados = new Map<number, number>();
  /** Delante de las piezas y detrás de los tukis. */
  private soga: Phaser.GameObjects.Graphics;

  constructor(private escena: Phaser.Scene) { this.soga = escena.add.graphics().setDepth(1.9); }

  limpiar(): void {
    for (const m of [this.tukis, this.nombres]) { m.forEach((i) => i.destroy()); m.clear(); }
    this.caidas.clear(); this.llegadas.clear(); this.pisadas.clear(); this.lugares.clear();
    this.entran.clear(); this.vuelven.clear(); this.brillos.clear(); this.medidas.clear(); this.cruces.clear(); this.inclinados.clear();
    this.perdida = 0;
    this.parpadeos.limpiar();
    this.aviso?.destroy(); this.aviso = null;
  }

  /** Si se perdió, el mismo cuadro con todos muertos: el nivel se reinicia para el equipo entero. */
  caen(c: Cuadro): Cuadro {
    if (c.f.fase !== 'derrota') return c;
    this.perdida ||= c.ahora;
    // Si nadie en particular hizo perder, caen todos juntos.
    if (c.f.js.some((j) => j.muerto) && c.ahora - this.perdida < CONTAGIO) return c;
    return { ...c, f: { ...c.f, js: c.f.js.map((j) => (j.dentro ? j : { ...j, muerto: true })) } };
  }

  /** `lejos`: cuánto más ancho que lo normal ve la cámara. */
  dibujar(c: Cuadro, gente: ReadonlyMap<number, Quien>, lejos: number, postas: ReturnType<typeof postasDe>, gestos: Gestos): void {
    const { a, f, mezcla, ahora, color, cuerpo } = c;
    this.soga.clear();
    if (c.nivel.reglas?.cuerda) this.atar(c, c.nivel.reglas.cuerda * T);
    const vienen = brotes(c);
    this.aviso?.setVisible(false);
    f.js.forEach((j) => {
      let s = this.tukis.get(j.id);
      if (!s) { this.tukis.set(j.id, s = this.escena.add.image(0, 0, 'farol').setOrigin(0).setDepth(2)); this.entran.set(j.id, ahora); }
      const p = a.js.find((q) => q.id === j.id) ?? j;
      const dormido = !j.activo && (j.piso || !!c.nivel.reglas?.naves);
      // En el hielo mueve los pies en el lugar: se ve que quiere y no puede.
      const nave = !!c.nivel.reglas?.naves, pose = dormido ? 'dormido' : j.resbala && j.piso ? (Math.floor(ahora / 70) % 2 ? 'paso' : 'aire') : nave ? 'quieto' : !j.piso ? 'aire' : j.andando && Math.floor(ahora / 110) % 2 ? 'paso' : 'quieto';
      const v = vienen.get(j.id), ropa = cuerpo(j.id);
      // Parpadea quien no camina ni salta, aunque algo lo lleve. Los bots no.
      let ojo = '';
      if (pose === 'quieto' && !j.andando && !j.muerto && !j.dentro && !j.auto && !v && ropa.startsWith('tuki')) {
        ojo = this.parpadeos.ojo(j.id, true, ahora);
      } else this.parpadeos.olvidar(j.id);
      // En vuelo, la hélice gira.
      const vuela = pose === 'aire' && !!c.nivel.reglas?.vuelo && Math.floor(ahora / 60) % 2 > 0;
      // Con el ojo cerrado del todo es el mismo dibujo que dormido.
      s.setOrigin(0).setAngle(0).setTexture(`${ropa}-${ojo === 'cerrado' ? 'dormido' : ojo || (vuela ? 'gira' : pose)}`).setFlip(j.dir < 0, j.s < 0).setVisible(!j.dentro && !j.muerto);
      // Quien va guardado por otro se ve chiquito arriba de su cabeza.
      const mide = f.medidas ? { w: mezcla(p.w, j.w), h: mezcla(p.h, j.h) } : j;
      const k = j.en ? 0.6 : mide.w / ANCHO, x = mezcla(p.x, j.x), real = mezcla(p.y, j.y);
      this.lugares.set(j.id, { x, y: real });
      if (!j.muerto && this.caidas.delete(j.id)) this.vuelven.set(j.id, -1), this.llegadas.set(j.id, { t: ahora, alto: bajoTecho(c, j) ? 0 : Math.max(0, j.y + j.h - c.camara.worldView.y) });
      const ll = this.llegadas.get(j.id), va = ll ? (ahora - ll.t) / (ll.alto ? LLEGADA : ASOMA) : 1;
      if (va >= 1 || j.muerto) this.llegadas.delete(j.id);
      const y = ll && va < 1 ? real - ll.alto * (1 - va) : real, asoma = ll && !ll.alto && va < 1 ? va : 1;
      s.setScale(k, (j.en ? k : mide.h / ALTO) * asoma).setAlpha(j.activo ? 1 : 0.75)
        .setPosition(j.en ? x + 2 : x, j.en ? y - 12 : j.s > 0 ? y - 3 * mide.h / ALTO : y);
      if (!v && !j.en) { this.crecer(c, j, s, x, y); this.llegar(c, j, s); }
      if (j.w > ANCHO && !j.en && !v) this.aplastar(c, j, p.piso, s, x);
      if (v) traer(s, v); else if (j.en && j.id === c.yo) this.avisar(x + ANCHO / 2, y - 27, lejos);
      if (j.muerto && !this.caidas.has(j.id)) {
        this.caidas.set(j.id, { t: ahora, x: p.x + j.w / 2, y: Math.max(8, Math.min(p.y, c.nivel.mapa.length * T - 4)), dir: j.dir });
      }
      if (j.resbala && j.piso && !j.muerto && !j.dentro) escarcha(c, j, x, y);
      if (!v) vestir(c, j, x, y);
      if (nave && !j.muerto && !j.dentro) navegar(c, j, x, y);
      if (c.nivel.reglas?.mece) this.inclinar(c, j, s);
      gestos.mover(c, j, s);
      this.cruzar(c, j, s);
      this.nombrar(c, j, x, y, gente.get(f.relevo?.de ?? j.id), lejos);
      this.contar(c, j, x, y);
      // Los saltos que quedan, arriba del nombre.
      if (f.relevo && !j.dentro && !j.muerto) c.im.numero(x + j.w / 2, y - 18, f.relevo.quedan, f.relevo.quedan ? 'ocre' : 'rojo', 1);
    });
    this.caidas.forEach((q, id) => {
      caer(c, q, color(id), cuerpo(id));
      const j = f.js.find((p) => p.id === id);
      if (j) brotar(c, j, ahora - q.t, postas);
    });
    this.brillos.forEach((b, id) => { if (!brillar(c, b, color(id))) this.brillos.delete(id); });
  }

  /** Quien cuelga se inclina para donde tira la soga, salvo que tenga una pared de ese lado. */
  private inclinar(c: Cuadro, j: JugadorFoto, s: Imagen): void {
    const { js } = c.f, i = js.indexOf(j), largo = c.nivel.reglas!.cuerda! * T;
    const de = j.piso || j.muerto || j.dentro ? undefined : [js[i - 1], js[i + 1]].find((q) => q && !q.muerto && !q.dentro && q.y < j.y - 6 && Math.hypot(q.x - j.x, q.y - j.y) > largo * 0.6);
    // Casi derecho no se inclina: con el de arriba saltando, iba y venía de un lado al otro.
    const lado = de && Math.abs(de.x - j.x) > 12 ? Math.sign(de.x - j.x) : 0, junto = Math.floor((lado > 0 ? j.x + j.w + 1 : j.x - 2) / T);
    const va = de && lado && esAire(c, Math.floor((j.y + 7) / T), junto) ? Math.max(-28, Math.min(28, Math.atan2(de.x - j.x, j.y - de.y) * 180 / Math.PI)) : 0;
    const antes = this.inclinados.get(j.id) ?? 0, giro = antes + (va - antes) * (j.piso ? 0.4 : 0.12);
    this.inclinados.set(j.id, Math.abs(giro) < 0.3 ? 0 : giro);
    if (Math.abs(giro) < 0.3 || j.muerto || j.dentro) return;
    const { x, y } = s.getCenter();
    s.setOrigin(0.5).setPosition(x, y).setAngle(giro);
  }

  /** Entrar a la puerta y salir: lo mismo, al revés. */
  private cruzar({ ahora, nivel }: Cuadro, j: JugadorFoto, s: Imagen): void {
    let q = this.cruces.get(j.id);
    if (!q || j.muerto) this.cruces.set(j.id, q = { dentro: j.dentro, t: ahora - CRUZA });
    // Quien sale a mitad de camino vuelve desde donde estaba.
    if (q.dentro !== j.dentro) this.cruces.set(j.id, q = { dentro: j.dentro, t: ahora - Math.max(0, CRUZA - (ahora - q.t)) });
    const t = (ahora - q.t) / CRUZA, puerta = t < 1 && lugarDelPortal(nivel.mapa);
    if (!puerta) return;
    const k = j.dentro ? t : 1 - t, va = k * k * (3 - 2 * k), { x, y } = s.getCenter();
    s.setVisible(true).setOrigin(0.5).setScale(s.scaleX * (1 - va), s.scaleY * (1 - va)).setAngle(540 * va * j.dir)
      .setPosition(x + (puerta.x + T / 2 - x) * va, y + (puerta.y + T + 2 - y) * va);
  }

  /** Al arrancar el nivel brota del piso; al volver baja estirado y se aplasta al llegar. En los dos casos brilla con su color. */
  private llegar({ ahora }: Cuadro, j: JugadorFoto, s: Imagen): void {
    if (j.muerto || j.dentro) { this.vuelven.delete(j.id); this.entran.delete(j.id); return; }
    const pies = j.s > 0 ? j.y + j.h : j.y, brillar = () => this.brillos.set(j.id, { x: j.x + j.w / 2, y: pies, t: ahora, s: j.s });
    // Siempre apoyado en los pies: lo que cambia es la cabeza.
    const deformar = (ancho: number, alto: number) => {
      const w = s.displayWidth, h = s.displayHeight;
      s.setScale(s.scaleX * ancho, s.scaleY * alto).setX(s.x - w * (ancho - 1) / 2);
      if (j.s > 0) s.setY(s.y - h * (alto - 1));
    };
    const entra = this.entran.get(j.id), vuelve = this.vuelven.get(j.id);
    if (entra !== undefined) {
      const t = (ahora - entra) / ENTRA, q = t - 1;
      if (!t) brillar();
      // Se pasa un poco de alto y vuelve.
      if (t < 1) deformar(1, Math.max(0.05, 1 + 2.7 * q * q * q + 1.7 * q * q)); else this.entran.delete(j.id);
    }
    if (vuelve === undefined) return;
    if (vuelve < 0 && !j.piso) { deformar(0.82, 1.22); return; }
    if (vuelve < 0) { this.vuelven.set(j.id, ahora); brillar(); }
    const t = vuelve < 0 ? 0 : (ahora - vuelve) / REBOTA;
    if (t < 1) deformar(1 + 0.32 * (1 - t), 1 - 0.32 * (1 - t)); else this.vuelven.delete(j.id);
  }

  /** Al cambiar de tamaño se estira de uno al otro, se pasa un poco y vuelve. Agrandarse echa chispas para afuera; achicarse, para adentro. */
  private crecer({ frente: g, ahora, f: nivel }: Cuadro, j: JugadorFoto, s: Imagen, x: number, y: number): void {
    let m = this.medidas.get(j.id);
    if (!m || j.muerto || j.dentro) { this.medidas.set(j.id, { w: j.w, h: j.h, w0: j.w, h0: j.h, t: -CAMBIA }); return; }
    // De a poco no hay golpe: va creciendo solo.
    if (nivel.medidas?.length) { Object.assign(m, { w: j.w, h: j.h, w0: j.w, h0: j.h }); return; }
    if (m.w !== j.w) this.medidas.set(j.id, m = { w: j.w, h: j.h, w0: m.w, h0: m.h, t: ahora });
    const t = (ahora - m.t) / CAMBIA;
    if (t >= 1) return;
    const va = 1 - Math.exp(-6 * t) * Math.cos(9 * t), w = m.w0 + (j.w - m.w0) * va, h = m.h0 + (j.h - m.h0) * va;
    s.setScale(w / ANCHO, h / ALTO).setX(x + (j.w - w) / 2);
    if (j.s > 0) s.setY(y + j.h - h - 3 * h / ALTO);
    const crece = j.w > m.w0, k = crece ? t : 1 - t, cx = x + j.w / 2, cy = y + j.h / 2, radio = Math.max(m.h0, j.h) / 2 + 2;
    const tono = TONO_TAMANO[j.w < ANCHO ? 0 : j.w > ANCHO ? 2 : 1];
    g.lineStyle(2, tono, 0.8 * (1 - t)).strokeCircle(cx, cy, radio + 14 * k);
    g.fillStyle(tono, 1 - t);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.4, d = radio + 4 + 16 * k, lado = 4 - 2 * t;
      g.fillRect(cx + Math.cos(a) * d - lado / 2, cy + Math.sin(a) * d - lado / 2, lado, lado);
    }
  }

  /** El grande pesa: al caer se achata un momento y levanta polvo a los costados. */
  private aplastar({ g, ahora }: Cuadro, j: JugadorFoto, antes: boolean, s: Imagen, x: number): void {
    if (j.piso && !antes && !this.pisadas.has(j.id)) this.pisadas.set(j.id, ahora);
    else if (!j.piso) this.pisadas.delete(j.id);
    const t = (ahora - (this.pisadas.get(j.id) ?? -999)) / 260;
    if (t >= 1 || j.muerto || j.dentro) return;
    const k = 0.22 * (1 - t), pies = j.s > 0 ? j.y + j.h : j.y;
    const alto = s.displayHeight;
    s.setScale(s.scaleX * (1 + k), s.scaleY * (1 - k)).setX(x - j.w * k / 2);
    if (j.s > 0) s.setY(s.y + alto * k);
    g.fillStyle(0xffffff, 0.8 * (1 - t));
    for (const lado of [-1, 1]) for (let i = 0; i < 3; i++) {
      const m = (4 - i) * (1 - t * 0.6);
      g.fillRect(x + j.w / 2 + lado * (j.w / 2 + 2 + i * 4 + t * 10) - m / 2, pies - j.s * (m + i * t * 4) - (j.s > 0 ? 0 : -m), m, m);
    }
  }

  /** Arriba del nombre de quien lo lleva, a quien va guardado le dice cómo soltarse. Lo ve solo él. */
  private avisar(x: number, y: number, lejos: number): void {
    const { textures } = this.escena, texto = `${nombreTecla('bajar')}: soltarte`, clave = `aviso-${texto}`;
    if (!textures.exists(clave)) subir(textures.addCanvas(clave, lienzoTexto(texto, '#ffd76a', '#1b1730', FINO))!).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.aviso ??= this.escena.add.image(0, 0, clave).setOrigin(0.5, 1).setDepth(5);
    this.aviso.setTexture(clave).setScale(1.5 * LETRA / FINO * Math.min(1.6, lejos)).setPosition(x, y).setVisible(true);
  }

  /** Nombre chico sobre cada uno, menos los bots, y en el que pasa de mano en mano, el de quien lo tiene si es una persona; se corre si lleva a alguien guardado y se esconde si tiene a alguien parado encima. */
  private nombrar({ f, im, nivel, yo }: Cuadro, j: JugadorFoto, x: number, y: number, quien: Quien | undefined, lejos: number): void {
    const { textures } = this.escena;
    let t = this.nombres.get(j.id);
    if (!t) this.nombres.set(j.id, t = this.escena.add.image(0, 0, 'farol').setOrigin(0.5, 1).setDepth(5));
    const tapado = f.js.some((q) => q !== j && !q.dentro && !q.muerto && !q.en && q.s === j.s
      && Math.abs(j.s > 0 ? q.y + q.h - j.y : j.y + j.h - q.y) < 3 && q.x < j.x + j.w && j.x < q.x + q.w);
    const guarda = f.js.some((q) => q.en === j.id);
    t.setVisible(!j.dentro && !j.muerto && !j.en && !!quien && !quien.bot && (!!f.relevo || !nivel.reglas?.compartido) && (!j.auto || j.id === yo));
    t.setData('va', false);
    if (!t.visible || !quien) return;
    // En fila, los nombres se alternan en dos alturas para no taparse.
    const fila = f.js.filter((q) => !q.dentro && !q.muerto && !q.en && Math.abs(q.y - j.y) < 9).sort((p, q) => p.x - q.x || p.id - q.id);
    // Su puesto entre los que están pegados, contando desde la punta: así alterna aunque la fila sea larga.
    let puesto = 0;
    for (let i = fila.indexOf(j); i > 0 && fila[i].x - fila[i - 1].x < 24; i--) puesto++;
    const apretado = puesto % 2 > 0;
    // En el vehículo, arriba de todos: solo se ve el propio.
    if (j.auto) y = Math.min(y, ...f.js.filter((q) => q.auto).map((q) => q.y + y - j.y));
    const aire = 3 + (apretado && !j.auto ? 5 : 0) + (guarda ? 9 : 0);
    const clave = `nombre-${quien.color}-${quien.nombre}`;
    if (!textures.exists(clave)) {
      subir(textures.addCanvas(clave, lienzoTexto(quien.nombre, colorNombre(quien.color), '#1b1730', FINO))!).setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    // Si la cámara se aleja, crece un poco para que se siga leyendo.
    t.setTexture(clave).setScale(LETRA / FINO * Math.min(1.6, lejos)).setAlpha(j.activo ? 1 : 0.5);
    // El de quien va por el techo queda debajo, del lado de la cabeza.
    const alto = j.s > 0 ? y - aire : y + j.h + aire + t.displayHeight;
    // Escondido sigue teniendo su lugar: la barra de tiempo va con él y no salta cuando alguien se le sube.
    t.setPosition(x + j.w / 2, alto).setData('va', true).setVisible(!tapado);
    if (tapado) return;
    const puntos = f.marcador.find((m) => m.id === j.id), duelo = nivel.reglas?.duelo;
    if (puntos && duelo !== 'reloj' && duelo !== 'ultimo') im.numero(x + j.w / 2, alto - 12, puntos.p, 'ocre', 1);
  }

  /** Desde dónde queda libre arriba de cada uno, pasando el nombre y la barra; de cabeza, abajo. */
  tope({ f, nivel }: Cuadro, j: JugadorFoto, y: number): number {
    const t = this.nombres.get(j.id), va = !j.dentro && !!t?.getData('va'), barra = j.queda < 0 || j.dentro ? 0 : 8, saltos = f.relevo && !j.dentro ? 16 : 0;
    const puntos = va && nivel.reglas?.duelo && f.marcador.some((m) => m.id === j.id) ? 14 : 0, extra = Math.max(barra, saltos, puntos);
    if (j.s > 0) return (va ? t!.y - t!.displayHeight : y - 4) - extra;
    return (va ? t!.y : y + j.h + 4) + extra;
  }

  /** Reloj propio, en una barra sobre la cabeza. Si alguien se le para encima queda en el mismo lugar, por detrás de él; quien va guardado la tiene al lado. */
  private contar(c: Cuadro, j: JugadorFoto, x: number, y: number): void {
    if (j.queda < 0 || j.dentro || j.muerto) return;
    const color = j.queda <= 5 ? ROJO : VERDE, t = this.nombres.get(j.id), k = j.queda / (c.nivel.reglas?.relojes ?? j.queda);
    const w = 14, lleno = Math.min(1, k), tapado = parados(c, { x: j.x, y: j.y, w: j.w, h: j.h }, j.s).length > 0, capa = tapado ? { ...c, frente: c.g } : c;
    if (j.en) barra(c, x + j.w + 2 + w / 2, y - 8, lleno, color, w);
    else if (t?.getData('va')) barra(capa, t.x, j.s > 0 ? t.y - t.displayHeight - 7 : t.y + 2, lleno, color, w);
    else barra(capa, x + j.w / 2, j.s > 0 ? y - 9 : y + j.h + 4, lleno, color, w);
  }

  /** La cuerda une a cada uno con el que sigue. */
  private atar({ a, f, mezcla }: Cuadro, largo: number): void {
    const puntas = f.js.map((j) => {
      const p = a.js.find((q) => q.id === j.id) ?? j;
      return { fuera: j.dentro || j.muerto, x: mezcla(p.x, j.x) + ANCHO / 2, y: mezcla(p.y, j.y) + 9 };
    });
    puntas.slice(1).forEach((q, i) => { if (!q.fuera && !puntas[i].fuera) cuerda(this.soga, puntas[i], q, largo); });
  }
}

/** Atrapado por un brote: viene en la punta y se achica al llegar. */
function traer(s: Imagen, { x, y, k }: Punta): void {
  const e = 0.6 + 0.4 * k;
  s.setScale(e).setPosition(x - 6 * e, y - 10 * e);
}

/** La nave: un plato con el color de quien va adentro y, si avanza, el fuego que sale por abajo. */
function navegar({ im, g, ahora, color, nivel, f }: Cuadro, j: JugadorFoto, x: number, y: number): void {
  // Donde el nivel pasa solo, van siempre volando hacia adelante, hasta que frena.
  const cam = nivel.reglas?.camara, corre = typeof cam === 'object' && !!cam.parejo && f.camara < nivel.mapa[0].length * T - ANCHO_VISTA;
  if (j.andando || corre) {
    const l = 3 + Math.floor(ahora / 70) % 3;
    g.fillStyle(0xff9f43).fillRect(x + 3, y + 14, 6, l).fillStyle(0xffd76a).fillRect(x + 4, y + 14, 4, l - 2);
  }
  const de = color(j.id);
  im.pieza(`nave-${de}`, 18, 7, () => pintarNave(de), x - 3, y + 8).setDepth(2.5);
}

/** Astillas de hielo que saltan de los pies de quien resbala. */
function escarcha({ g, ahora }: Cuadro, j: JugadorFoto, x: number, y: number): void {
  for (let i = 0; i < 4; i++) {
    const t = (ahora / 320 + i / 4) % 1, lado = i % 2 ? 1 : -1;
    g.fillStyle(0xffffff, 1 - t).fillRect(x + j.w / 2 + lado * (3 + t * 9), y + j.h - 2 - 10 * t * (1 - t) * 2, 1.5, 1.5);
  }
}

/** Lo que lleva puesto por su habilidad. */
function vestir({ f, im, ahora, nivel, cuerpo }: Cuadro, j: JugadorFoto, x: number, y: number): void {
  const da = f.poderes.find((p) => p.de === j.id)?.da;
  if (!da || j.dentro || j.muerto || j.en) return;
  // Con otro tamaño, todo crece o se achica con el cuerpo.
  const k = j.w / ANCHO, atras = j.dir < 0;
  const poner = (clave: string, dx: number, dy: number, ancho: number, espejo: boolean) => {
    const q = im.figura(clave, x + (espejo ? ANCHO - dx - ancho : dx) * k, y + dy * k, espejo).setScale(k).setDepth(2.5);
    if (j.s < 0) q.setFlipY(true).setY(y + j.h - dy * k - q.displayHeight);
  };
  if (da === 'salto') poner('lleva-salto', 0, 10, 13, atras);
  else if (da === 'fuerza') for (const dx of [-3, 10]) poner('lleva-fuerza', dx, j.andando && Math.floor(ahora / 110) % 2 ? 6 : 7, 5, atras);
  else if (da === 'techo') poner('lleva-techo', 0, 12, 12, false);
  else if (da === 'romper') {
    poner('lleva-romper', 0, -2, 12, atras);
    // El tallo asoma por arriba del casco: sigue diciendo qué sabe hacer.
    poner(`tallo-${talloDe(nivel.reglas)}-${cuerpo(j.id).startsWith('robot') ? 'robot' : 'tuki'}`, 0, -5, 12, atras);
  }
  else for (const lado of [false, true]) {
    if (j.planea) poner('lleva-planear-abre', -10, 3 + (Math.floor(ahora / 150) % 2), 11, lado); else poner('lleva-planear', -4, 5, 5, lado);
  }
}

/** ¿Hay algo del mapa entre quien vuelve y el cielo? Entonces no puede venir desde el borde de la pantalla. */
function bajoTecho(c: Cuadro, j: JugadorFoto): boolean {
  for (let f = Math.floor(j.y / T) - 1; f >= 0; f--)
    for (const x of [j.x, j.x + j.w - 1]) if (!esAire(c, f, Math.floor(x / T))) return true;
  return false;
}

/** Muerte: salta dando vueltas con el ojo en cruz y cae fuera de la pantalla, entre gotas de su color. */
function caer({ im, g, ahora }: Cuadro, c: Caida, color: number, cuerpo: string): void {
  const t = (ahora - c.t) / 1000;
  if (t * 1000 > CAIDA) return;
  const quieto = Math.max(0, t - 0.12);
  im.figura(`${cuerpo}-golpe`, c.x - c.dir * quieto * 30, c.y + 5 - 170 * quieto + 330 * quieto * quieto, c.dir < 0)
    .setOrigin(0.5).setAngle(-c.dir * quieto * 420).setScale(t < 0.12 ? 1.25 : 1).setDepth(5);
  g.fillStyle(TONOS[color]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, d = 46 * Math.min(t, 0.5), lado = Math.max(0, 3 - t * 5);
    if (lado) g.fillRect(c.x + Math.cos(a) * d - 1, c.y + 7 + Math.sin(a) * d + 60 * t * t, lado, lado);
  }
}

function cuerda(g: Phaser.GameObjects.Graphics, p: Punto, q: Punto, largo: number): void {
  const caida = Math.max(0, largo - Math.hypot(q.x - p.x, q.y - p.y)) * 0.12;
  const punto = (t: number) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t + Math.sin(Math.PI * t) * caida });
  g.lineStyle(2, 0x8d6249);
  for (let i = 0; i < 8; i++) { const m = punto(i / 8), n = punto((i + 1) / 8); g.lineBetween(m.x, m.y, n.x, n.y); }
}
