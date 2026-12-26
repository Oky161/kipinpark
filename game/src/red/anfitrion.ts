// Lado del host: admite gente, reparte la lista y las fotos, y recibe teclas. Sin saber cómo viajan los mensajes.
import { Foto, TECLAS } from '../sim/mundo';
import { Cambios, comparar } from './cambios';
import { Freno, Gesto, leerGesto } from './gestos';
import type { Paquete } from './host';
import { MAX, MAX_CAMBIOS, NOMBRE_BOT, Persona, SIN_NOMBRE, Sala, entero, esColor, esObjeto, leerEco, limpiarNombre } from './validacion';
import { VERSION } from './version';

const MAX_CANALES = 16;
/** Por el canal confiable, pasarse es abuso. */
const MENSAJES_POR_SEGUNDO = 120;
/** Por el rápido, un corte corto los junta: los que sobran se ignoran, y recién muchos más son abuso. */
const RAPIDOS_POR_SEGUNDO = 200, RAPIDOS_ABUSO = 1000;
const SILENCIO = 12000;
const ENTRE_PAUSAS = 400;
/** Sin noticias por el canal rápido en este tiempo, en ms, se vuelve al confiable. */
export const CALLADO = 3000;
/** Hasta cuántas fotos atrás puede estar la que se usa de base: un segundo. */
export const ATRAS = 60;

/** Sin orden ni reenvíos: lo que se pierde, se pierde. */
export interface CanalRapido { abierto(): boolean; enviar(m: unknown): boolean }
/** `enviar` devuelve si el mensaje salió: lo prescindible se saltea cuando la conexión viene cargada. */
export interface Canal { enviar(m: unknown, prescindible?: boolean): boolean; cerrar(): void; rapido?: CanalRapido }

/** Una foto con el número con que se le mandó a alguien. */
interface Mandada { n: number; f: Foto }
interface Invitado { canal: Canal; persona: Persona | null; visto: number; ventana: number; mensajes: number; pauso: number; freno: Freno;
  /** Fotos que se le mandaron. */
  fotos: number;
  /** Última que salió por el canal confiable: ahí llega todo y en orden, y la siguiente lleva solo lo que cambió. */
  base: Mandada | null;
  /** Por el rápido no se sabe qué llegó: la base es la última que confirmó. */
  confirmada: Mandada | null; sinConfirmar: Map<number, Foto>;
  /** Último mensaje suyo por el canal rápido, y cuántos van en este segundo. */
  rapidoVisto: number; rapidos: number; ventanaRapida: number;
  /** Último cambio de teclas que se le aplicó. */
  tecla: number }

/** De 10 a 99: siempre dos cifras. */
const tukiAlAzar = () => `${SIN_NOMBRE}${10 + Math.floor(Math.random() * 90)}`;

export class Anfitrion {
  private invitados = new Map<Canal, Invitado>();
  private yo: Persona;
  private bots: Persona[] = [];
  private elegido = -1;
  /** Cambia con cada nivel que empieza: una foto demorada de la partida anterior no se confunde con las nuevas. */
  private partida = 0;
  /** El nivel que se está jugando, para quien entra a la mitad. */
  private nivel: { k: 'nivel'; n: number } | null = null;
  private pausado = 0;
  /** Quiénes estaban muertos en la última foto. */
  private muertos = new Set<number>();
  /** De qué nivel son las muertes de `aca`: se conservan al reintentar. */
  private contando = -1;

  constructor(readonly codigo: string, nombre: string,
    private alCambiar: (s: Sala) => void, private alTeclear: (id: number, b: number) => void, private alPausar: (id: number) => void = () => {},
    private alGesto: (id: number, g: Gesto) => void = () => {}) {
    this.yo = { id: 1, nombre: limpiarNombre(nombre) || tukiAlAzar(), color: 0, muertes: 0, aca: 0 };
  }

  private get gente(): Persona[] { return [this.yo, ...this.dentro.map((i) => i.persona!), ...this.bots]; }

  /** Cada color es de uno solo: si ya lo tiene una persona, no cambia nada; un bot lo cede y toma otro. */
  private pintar(p: Persona, color: unknown): void {
    const de = this.gente.find((q) => q.color === color);
    if (!esColor(color) || (de && !de.bot)) return;
    const antes = p.color;
    p.color = color;
    if (de) de.color = this.colorAlAzar() ?? antes;
    this.anunciar();
  }
  /** Uno que no tenga nadie. */
  private colorAlAzar(): number | undefined {
    const libres = Array.from({ length: MAX }, (_, i) => i).filter((c) => !this.gente.some((g) => g.color === c));
    return libres[Math.floor(Math.random() * libres.length)];
  }
  private idLibre(): number {
    const usados = new Set(this.gente.map((g) => g.id));
    let id = 2;
    while (usados.has(id)) id++;
    return id;
  }
  /** Ocupa un lugar de la sala, como una persona. */
  agregarBot(): void {
    const color = this.colorAlAzar();
    if (this.gente.length >= MAX || color === undefined) return;
    this.bots.push({ id: this.idLibre(), nombre: NOMBRE_BOT, color, muertes: 0, aca: 0, bot: true });
    this.anunciar();
  }
  /** Saca un bot o expulsa a una persona, que se entera por qué. */
  sacar(id: number): void {
    const i = this.dentro.find((x) => x.persona!.id === id);
    if (i) { i.canal.enviar({ t: 'error', motivo: 'expulsado' }); this.echar(i.canal); return; }
    const quedan = this.bots.filter((b) => b.id !== id);
    if (quedan.length === this.bots.length) return;
    this.bots = quedan;
    this.anunciar();
  }

  /** Sin distinguir mayúsculas: de lejos, dos nombres así son el mismo. */
  private usado(nombre: string): boolean { return this.gente.some((g) => !g.bot && g.nombre.toLowerCase() === nombre.toLowerCase()); }
  /** Para quien no puso nombre: Tuki y un número que nadie tenga en la sala. */
  private nombreLibre(): string {
    let nombre = tukiAlAzar();
    while (this.usado(nombre)) nombre = tukiAlAzar();
    return nombre;
  }
  color(c: number): void { this.pintar(this.yo, c); }
  pausa(): void { this.alPausar(this.yo.id); }
  gesto(g: Gesto): void { this.repartirGesto(this.yo.id, g); }
  /** A todos menos a quien lo mandó, que ya lo vio. */
  private repartirGesto(de: number, g: Gesto): void {
    for (const i of this.dentro) if (i.persona!.id !== de) i.canal.enviar({ t: 'gesto', de, g });
  }
  elegir(n: number): void { if (n !== this.elegido) { this.elegido = n; this.anunciar(); } }

  private get dentro(): Invitado[] { return [...this.invitados.values()].filter((i) => i.persona); }

  abrir(canal: Canal, ahora: number): void {
    if (this.invitados.size >= MAX_CANALES) { canal.cerrar(); return; }
    this.invitados.set(canal, { canal, persona: null, visto: ahora, ventana: ahora, mensajes: 0, pauso: -ENTRE_PAUSAS, freno: new Freno(0.6), fotos: 0,
      base: null, confirmada: null, sinConfirmar: new Map(), rapidoVisto: -Infinity, rapidos: 0, ventanaRapida: ahora, tecla: 0 });
  }

  recibir(canal: Canal, m: unknown, ahora: number): void {
    const i = this.invitados.get(canal);
    if (!i) return;
    if (ahora - i.ventana >= 1000) { i.ventana = ahora; i.mensajes = 0; }
    if (++i.mensajes > MENSAJES_POR_SEGUNDO || !esObjeto(m)) { this.echar(canal); return; }
    i.visto = ahora;
    if (m.t === 'hola' && !i.persona) {
      if (m.v !== VERSION) { canal.enviar({ t: 'error', motivo: 'version' }); this.invitados.delete(canal); return; }
      if (this.gente.length >= MAX) { canal.enviar({ t: 'error', motivo: 'llena' }); this.invitados.delete(canal); return; }
      const nombre = limpiarNombre(m.nombre);
      if (nombre && this.usado(nombre)) { canal.enviar({ t: 'error', motivo: 'nombre' }); this.invitados.delete(canal); return; }
      const id = this.idLibre();
      let color = 0;
      while (this.gente.some((g) => g.color === color)) color++;
      i.persona = { id, nombre: nombre || this.nombreLibre(), color, muertes: 0, aca: 0 };
      this.anunciar();
      // Con la partida empezada, mira: le falta saber qué nivel es. Las fotos ya le llegan como a los demás.
      if (this.nivel) {
        canal.enviar({ t: 'host', d: { ...this.nivel, p: this.partida } });
        if (this.pausado) canal.enviar({ t: 'host', d: { k: 'pausa', de: this.pausado } });
      }
    } else if (m.t === 'teclas') this.teclear(i, m);
    else if (m.t === 'entera') i.base = i.confirmada = null;
    else if (m.t === 'eco' && i.persona) { const n = leerEco(m); if (n !== null) canal.enviar({ t: 'eco', n }); }
    else if (m.t === 'color' && i.persona) this.pintar(i.persona, m.c);
    else if (m.t === 'pausa' && i.persona && ahora - i.pauso >= ENTRE_PAUSAS) { i.pauso = ahora; this.alPausar(i.persona.id); }
    else if (m.t === 'gesto' && i.persona && this.nivel) {
      const g = leerGesto(m.g);
      if (g && i.freno.pasa(g, ahora)) { this.alGesto(i.persona.id, g); this.repartirGesto(i.persona.id, g); }
    }
  }

  /** Por el canal rápido llega un solo tipo de mensaje: la última foto que armó (`f`) y sus teclas sin confirmar. */
  recibirRapido(canal: Canal, m: unknown, ahora: number): void {
    const i = this.invitados.get(canal);
    if (!i) return;
    if (ahora - i.ventanaRapida >= 1000) { i.ventanaRapida = ahora; i.rapidos = 0; }
    if (++i.rapidos > RAPIDOS_ABUSO || !esObjeto(m)) { this.echar(canal); return; }
    if (i.rapidos > RAPIDOS_POR_SEGUNDO || m.t !== 'va') return;
    i.visto = i.rapidoVisto = ahora;
    const f = i.sinConfirmar.get(m.f);
    if (f) {
      i.confirmada = { n: m.f, f };
      for (const n of i.sinConfirmar.keys()) if (n <= m.f) i.sinConfirmar.delete(n);
    }
    this.teclear(i, m);
  }

  /** `b` es lo que tiene apretado o, con el número `s` del último, la lista de sus cambios: los que ya se aplicaron no cuentan. */
  private teclear(i: Invitado, { s, b }: Record<string, any>): void {
    if (!i.persona) return;
    if (Number.isInteger(b)) { this.alTeclear(i.persona.id, b & TECLAS); return; }
    if (!entero(s, 0, Number.MAX_SAFE_INTEGER) || !Array.isArray(b) || b.length > MAX_CAMBIOS || !b.every((x) => entero(x, 0, TECLAS))) return;
    const primero = s - b.length + 1;
    // Falta alguno de antes: viene por el confiable, más demorado. Este mensaje se va a repetir.
    if (primero > i.tecla + 1) return;
    b.forEach((x, k) => { if (primero + k > i.tecla) this.alTeclear(i.persona!.id, x); });
    i.tecla = Math.max(i.tecla, s);
  }

  cerrar(canal: Canal): void {
    const i = this.invitados.get(canal);
    this.invitados.delete(canal);
    if (i?.persona) this.anunciar();
  }

  private echar(canal: Canal): void { canal.cerrar(); this.cerrar(canal); }

  /** Una vez por segundo: señal de vida y limpieza de los que no responden. */
  latido(ahora: number): void {
    for (const i of [...this.invitados.values()]) {
      if (ahora - i.visto > SILENCIO) { this.echar(i.canal); continue; }
      i.canal.enviar({ t: 'vivo' });
      if (i.canal.rapido?.abierto()) i.canal.rapido.enviar({ t: 'vivo' });
    }
  }

  /** Suma una a cada uno que murió desde la foto anterior. Con un personaje para todos, a todos. */
  private contarMuertes(f: Foto): void {
    let hay = false;
    for (const { id, muerto } of f.js) {
      if (!muerto) { this.muertos.delete(id); continue; }
      if (this.muertos.has(id)) continue;
      this.muertos.add(id);
      const quienes = f.vehiculo || !f.mandos.length ? [id] : f.mandos.map((m) => m.id);
      for (const g of this.gente) if (quienes.includes(g.id)) { g.muertes++; g.aca++; hay = true; }
    }
    if (hay) this.anunciar();
  }

  publicar(p: Paquete, ahora = 0): void {
    if (p.k === 'nivel' || p.k === 'espera') { this.nivel = p.k === 'nivel' ? p : null; this.pausado = 0; }
    if (p.k === 'pausa') this.pausado = p.de;
    if (p.k === 'nivel') {
      this.partida++; this.muertos.clear();
      if (p.n !== this.contando) { this.contando = p.n; for (const g of this.gente) g.aca = 0; this.anunciar(); }
    }
    if (p.k === 'foto') this.contarMuertes(p.f);
    if (p.k !== 'foto') {
      const d = p.k === 'nivel' ? { ...p, p: this.partida } : p;
      for (const i of this.dentro) {
        if (p.k === 'nivel') { i.base = i.confirmada = null; i.sinConfirmar.clear(); }
        i.canal.enviar({ t: 'host', d });
      }
      return;
    }
    // Casi todos parten de la misma foto: se compara una sola vez.
    const hechos = new Map<Foto, Cambios>();
    const desde = (f: Foto) => { let c = hechos.get(f); if (!c) hechos.set(f, c = comparar(f, p.f) ?? {}); return c; };
    for (const i of this.dentro) {
      const n = i.fotos + 1, rapido = i.canal.rapido;
      // La última de la partida no puede faltar: va por el confiable.
      if (p.f.fase === 'jugando' && rapido?.abierto() && ahora - i.rapidoVisto < CALLADO) {
        const base = i.confirmada && n - i.confirmada.n <= ATRAS ? i.confirmada : null;
        const d = base ? { k: 'cambios', de: base.n, c: desde(base.f) } : { k: 'foto', f: p.f };
        if (!rapido.enviar({ t: 'host', d: { ...d, n, p: this.partida, s: i.tecla } })) continue;
        i.base = null;
        i.sinConfirmar.set(n, p.f);
        i.sinConfirmar.delete(n - ATRAS);
      } else {
        const d = i.base ? { k: 'cambios', n, c: desde(i.base.f) } : { k: 'foto', n, f: p.f };
        // Una foto vieja no le sirve a nadie: si la conexión viene cargada, se saltea, y la próxima se compara con la última que salió.
        if (!i.canal.enviar({ t: 'host', d }, p.f.fase === 'jugando')) continue;
        i.base = { n, f: p.f };
      }
      i.fotos = n;
    }
  }

  anunciar(): void {
    const s = (yo: number): Sala => ({ codigo: this.codigo, yo, host: 1, elegido: this.elegido, gente: this.gente.map((g) => ({ ...g })) });
    for (const i of this.dentro) i.canal.enviar({ t: 'sala', v: VERSION, s: s(i.persona!.id) });
    this.alCambiar(s(1));
  }
}
