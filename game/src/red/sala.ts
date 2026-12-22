// Reglas de la sala, sin saber cómo viajan los mensajes. Todo lo que llega de afuera se valida acá.
import { CUANTAS_FORMAS, columnas } from '../sim/encastre';
import { Foto, PINTABLES, PODERES } from '../sim/mundo';
import { Cambios, aplicarCambios, comparar } from './cambios';
import type { Paquete } from './host';
import { OTRA_VERSION, VERSION } from './version';

export const MAX = 8;
const MAX_CANALES = 16;
const MENSAJES_POR_SEGUNDO = 120;
const SILENCIO = 12000;
const ENTRE_PAUSAS = 400;
export const MAX_NOMBRE = 8;

export interface Persona { id: number; nombre: string; color: number }
export interface Sala { codigo: string; yo: number; host: number; gente: Persona[];
  /** Nivel que tiene marcado el host; -1 si ninguno. */
  elegido: number }
/** `enviar` devuelve si el mensaje salió: lo prescindible se saltea cuando la conexión viene cargada. */
export interface Canal { enviar(m: unknown, prescindible?: boolean): boolean; cerrar(): void }

export const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const LARGO_CODIGO = 6;
/** El código, aunque venga con espacios, en minúscula o adentro del link de la sala. */
export const limpiarCodigo = (s: string) => (/[?&]sala=([^&#\s]*)/i.exec(s)?.[1] ?? s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, LARGO_CODIGO);
/** El código que trae un texto pegado, o nada si no es uno: ni una frase ni un código a medias. */
export function codigoPegado(s: string): string | null {
  const partes = (/[?&]sala=([^&#\s]*)/i.exec(s)?.[1] ?? s).trim().toUpperCase().split(/\s+/), c = partes.join('');
  // De corrido o letra por letra, como sale al copiarlo de algunos lados.
  const entero = partes.length === 1 || partes.length === LARGO_CODIGO;
  return entero && c.length === LARGO_CODIGO && [...c].every((l) => LETRAS.includes(l)) ? c : null;
}

const esObjeto = (m: unknown): m is Record<string, any> => !!m && typeof m === 'object' && !Array.isArray(m);
const esColor = (c: unknown): c is number => Number.isInteger(c) && (c as number) >= 0 && (c as number) < MAX;
/** Corto y solo con letras, números y algunos signos: se dibuja arriba del personaje. */
const limpiarNombre = (n: unknown) => [...(typeof n === 'string' ? n.slice(0, 200) : '').normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu, '').trim()]
  .slice(0, MAX_NOMBRE).join('').trim();
const SIN_NOMBRE = 'Tuki';

interface Invitado { canal: Canal; persona: Persona | null; visto: number; ventana: number; mensajes: number; pauso: number;
  /** Última foto que se le mandó y cuántas van: las siguientes llevan solo lo que cambió. */
  base: Foto | null; fotos: number }

/** Lado del host: admite gente, reparte la lista y recibe teclas. */
export class Anfitrion {
  private invitados = new Map<Canal, Invitado>();
  private yo: Persona;
  private elegido = -1;

  constructor(readonly codigo: string, nombre: string,
    private alCambiar: (s: Sala) => void, private alTeclear: (id: number, b: number) => void, private alPausar: (id: number) => void = () => {}) {
    this.yo = { id: 1, nombre: limpiarNombre(nombre) || SIN_NOMBRE, color: 0 };
  }

  private get gente(): Persona[] { return [this.yo, ...this.dentro.map((i) => i.persona!)]; }

  /** Cada color es de una sola persona: si ya está tomado, no cambia nada. */
  private pintar(p: Persona, color: unknown): void {
    if (!esColor(color) || this.gente.some((q) => q.color === color)) return;
    p.color = color;
    this.anunciar();
  }
  /** Sin distinguir mayúsculas: de lejos, dos nombres así son el mismo. */
  private usado(nombre: string): boolean { return this.gente.some((g) => g.nombre.toLowerCase() === nombre.toLowerCase()); }
  /** Para quien no puso nombre: Tuki, Tuki 2, Tuki 3… */
  private nombreLibre(): string {
    let nombre = SIN_NOMBRE;
    for (let i = 2; this.usado(nombre); i++) nombre = `${SIN_NOMBRE} ${i}`;
    return nombre;
  }
  color(c: number): void { this.pintar(this.yo, c); }
  pausa(): void { this.alPausar(this.yo.id); }
  elegir(n: number): void { if (n !== this.elegido) { this.elegido = n; this.anunciar(); } }

  private get dentro(): Invitado[] { return [...this.invitados.values()].filter((i) => i.persona); }

  abrir(canal: Canal, ahora: number): void {
    if (this.invitados.size >= MAX_CANALES) { canal.cerrar(); return; }
    this.invitados.set(canal, { canal, persona: null, visto: ahora, ventana: ahora, mensajes: 0, pauso: -ENTRE_PAUSAS, base: null, fotos: 0 });
  }

  recibir(canal: Canal, m: unknown, ahora: number): void {
    const i = this.invitados.get(canal);
    if (!i) return;
    if (ahora - i.ventana >= 1000) { i.ventana = ahora; i.mensajes = 0; }
    if (++i.mensajes > MENSAJES_POR_SEGUNDO || !esObjeto(m)) { this.echar(canal); return; }
    i.visto = ahora;
    if (m.t === 'hola' && !i.persona) {
      if (m.v !== VERSION) { canal.enviar({ t: 'error', motivo: 'version' }); this.invitados.delete(canal); return; }
      const usados = new Set([1, ...this.dentro.map((x) => x.persona!.id)]);
      if (usados.size >= MAX) { canal.enviar({ t: 'error', motivo: 'llena' }); this.invitados.delete(canal); return; }
      const nombre = limpiarNombre(m.nombre);
      if (nombre && this.usado(nombre)) { canal.enviar({ t: 'error', motivo: 'nombre' }); this.invitados.delete(canal); return; }
      let id = 2;
      while (usados.has(id)) id++;
      let color = 0;
      while (this.gente.some((g) => g.color === color)) color++;
      i.persona = { id, nombre: nombre || this.nombreLibre(), color };
      this.anunciar();
    } else if (m.t === 'teclas' && i.persona && Number.isInteger(m.b)) this.alTeclear(i.persona.id, m.b & 15);
    else if (m.t === 'entera') i.base = null;
    else if (m.t === 'color' && i.persona) this.pintar(i.persona, m.c);
    else if (m.t === 'pausa' && i.persona && ahora - i.pauso >= ENTRE_PAUSAS) { i.pauso = ahora; this.alPausar(i.persona.id); }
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
      if (ahora - i.visto > SILENCIO) this.echar(i.canal); else i.canal.enviar({ t: 'vivo' });
    }
  }

  publicar(p: Paquete): void {
    if (p.k !== 'foto') { for (const i of this.dentro) i.canal.enviar({ t: 'host', d: p }); return; }
    // Casi todos parten de la misma foto: se compara una sola vez.
    const hechos = new Map<Foto, Cambios>();
    for (const i of this.dentro) {
      let c = i.base ? hechos.get(i.base) : undefined;
      if (i.base && !c) hechos.set(i.base, c = comparar(i.base, p.f) ?? {});
      const d = c ? { k: 'cambios', n: i.fotos + 1, c } : { k: 'foto', n: i.fotos + 1, f: p.f };
      // Una foto vieja no le sirve a nadie: si la conexión viene cargada, se saltea, y la próxima se compara con la última que salió.
      if (i.canal.enviar({ t: 'host', d }, p.f.fase === 'jugando')) { i.base = p.f; i.fotos++; }
    }
  }

  anunciar(): void {
    const s = (yo: number): Sala => ({ codigo: this.codigo, yo, host: 1, elegido: this.elegido, gente: this.gente.map((g) => ({ ...g })) });
    for (const i of this.dentro) i.canal.enviar({ t: 'sala', v: VERSION, s: s(i.persona!.id) });
    this.alCambiar(s(1));
  }
}

const num = (...v: unknown[]) => v.every((x) => typeof x === 'number' && Number.isFinite(x));
const lista = (v: unknown, max: number, ok: (o: Record<string, any>) => boolean) =>
  Array.isArray(v) && v.length <= max && v.every((o) => esObjeto(o) && ok(o));

const entero = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const esEncastre = (e: unknown) => esObjeto(e) && num(e.x, e.y, e.faltan) && entero(e.w, 1, columnas(MAX)) && entero(e.h, 1, 20)
  && typeof e.fijas === 'string' && e.fijas.length === e.w * e.h && /^[0-8]*$/.test(e.fijas)
  && lista(e.piezas, MAX, (p) => entero(p.id, 1, MAX) && entero(p.forma, 0, CUANTAS_FORMAS - 1) && entero(p.giro, 0, 3) && entero(p.x, -4, 40) && entero(p.y, -20, 20));

const esVehiculo = (v: unknown) => esObjeto(v) && num(v.x, v.y, v.w, v.h, v.vx, v.inclina) && entero(v.faltan, 0, MAX)
  && Array.isArray(v.partes) && v.partes.length === 3 && v.partes.every((e) => entero(e, 0, 2));

/** Lado del invitado: por qué no se puede entrar, o null si el mensaje no lo impide. */
export function rechazo(m: Record<string, any>): string | null {
  // Un host de antes de este control no manda versión.
  if (m.t === 'sala' ? m.v !== VERSION : m.t === 'error' && m.motivo === 'version') return OTRA_VERSION;
  if (m.t !== 'error') return null;
  if (m.motivo === 'nombre') return 'Ya hay alguien con ese nombre en la sala. Elegí otro.';
  return m.motivo === 'llena' ? 'La sala está llena.' : 'No se pudo entrar a la sala.';
}

/** Lado del invitado: no confía en que el host mande datos bien formados. */
export function leerSala(m: unknown): Sala | null {
  if (!esObjeto(m) || typeof m.codigo !== 'string' || !Number.isInteger(m.yo) || !Number.isInteger(m.host) || !Number.isInteger(m.elegido)) return null;
  if (!lista(m.gente, MAX, (g) => Number.isInteger(g.id) && g.id >= 1 && g.id <= MAX && typeof g.nombre === 'string' && esColor(g.color))) return null;
  return {
    codigo: limpiarCodigo(m.codigo), yo: m.yo, host: m.host, elegido: m.elegido,
    gente: m.gente.map((g: Persona) => ({ id: g.id, nombre: limpiarNombre(g.nombre) || SIN_NOMBRE, color: g.color })),
  };
}

export function leerPaquete(p: unknown, niveles: number): Paquete | null {
  if (!esObjeto(p)) return null;
  if (p.k === 'espera') return { k: 'espera' };
  if (p.k === 'nivel') return Number.isInteger(p.n) && p.n >= 0 && p.n < niveles ? { k: 'nivel', n: p.n } : null;
  if (p.k === 'pausa') return Number.isInteger(p.de) && p.de >= 0 && p.de <= MAX ? { k: 'pausa', de: p.de } : null;
  const f = p.f;
  if (p.k !== 'foto' || !esObjeto(f) || !num(f.tick) || !['jugando', 'derrota', 'victoria', 'fin'].includes(f.fase)) return null;
  const ok = esObjeto(f.farol) && num(f.farol.x, f.farol.y, f.farol.de)
    && lista(f.js, MAX, (o) => num(o.id, o.x, o.y, o.dir, o.posta, o.w, o.h, o.en, o.queda, o.s))
    && lista(f.bloques, 50, (o) => num(o.x, o.y, o.w, o.h, o.pide, o.hay, o.de, o.inclina))
    && lista(f.ascensores, 50, (o) => num(o.x, o.y, o.w, o.h, o.pide, o.hay))
    && lista(f.botones, 50, (o) => num(o.x, o.y, o.w, o.pide, o.hay))
    && lista(f.compuertas, 50, (o) => num(o.x, o.y, o.w, o.h, o.queda))
    && lista(f.pisos, 300, (o) => num(o.x, o.y, o.e))
    && lista(f.puentes, 50, (o) => num(o.x, o.y, o.w, o.h, o.queda))
    && lista(f.plataformas, 50, (o) => num(o.x, o.y, o.w, o.h))
    && lista(f.canones, 50, (o) => num(o.x, o.y, o.dir))
    && lista(f.tiros, 300, (o) => num(o.id, o.x, o.y))
    && lista(f.bichos, 50, (o) => num(o.id, o.x, o.y, o.dir, o.clase))
    && lista(f.fantasmas, 20, (o) => num(o.x, o.y))
    && lista(f.vientos, 50, (o) => num(o.x, o.y, o.w, o.h) && ['arriba', 'izq', 'der'].includes(o.dir))
    && lista(f.gravedades, 50, (o) => num(o.x, o.y, o.w, o.h, o.fuerza))
    && lista(f.impulsores, 50, (o) => num(o.x, o.y, o.w, o.h, o.dir))
    && lista(f.giros, 50, (o) => num(o.x, o.y, o.w, o.h))
    && lista(f.poderes, 50, (o) => num(o.x, o.y, o.de) && PODERES.includes(o.da))
    && lista(f.grietas, 300, (o) => num(o.x, o.y))
    && (f.vehiculo === null || esVehiculo(f.vehiculo))
    && lista(f.rayos, 50, (o) => num(o.x, o.y, o.w, o.h, o.e))
    && lista(f.tamanos, 50, (o) => num(o.x, o.y, o.w, o.h) && ['chico', 'normal', 'grande'].includes(o.a))
    && lista(f.escudos, 20, (o) => num(o.x, o.y, o.de))
    && lista(f.pelotas, 20, (o) => num(o.x, o.y, o.de, o.toques))
    && lista(f.dianas, 20, (o) => num(o.x, o.y, o.w, o.h, o.faltan))
    && lista(f.ladrillos, 300, (o) => num(o.x, o.y, o.golpes))
    && lista(f.pintadas, PINTABLES, (o) => num(o.c, o.de))
    && (f.encastre === null || esEncastre(f.encastre))
    && lista(f.relojes, 50, (o) => num(o.x, o.y))
    && lista(f.rocas, 50, (o) => num(o.id, o.x, o.y, o.w, o.h))
    && lista(f.marcador, MAX, (o) => num(o.id, o.p))
    && Array.isArray(f.ganan) && f.ganan.length <= MAX && num(...f.ganan)
    && lista(f.semillas, 100, (o) => num(o.x, o.y, o.de))
    && lista(f.mandos, MAX, (o) => num(o.id, o.b))
    && num(f.total, f.resta, f.senal, f.niebla, f.camara, f.energia, f.puntos);
  return ok ? { k: 'foto', f: f as any } : null;
}

/** Lado del invitado: arma cada foto con la anterior y lo que cambió. Si se perdió alguna, pide una entera con `pedir`. */
export class Lector {
  private base: Foto | null = null;
  private n = 0;
  private perdidas = 0;

  constructor(private niveles: number, private pedir: () => void) {}

  leer(d: unknown): Paquete | null {
    if (!esObjeto(d)) return null;
    let entera: unknown = d;
    if (d.k === 'cambios') {
      if (!this.base || d.n !== this.n + 1) return this.perder();
      try { entera = { k: 'foto', f: aplicarCambios(this.base, d.c) }; } catch { return this.perder(); }
    }
    const p = leerPaquete(entera, this.niveles);
    if (p?.k === 'foto') { this.base = p.f; this.n = d.n; this.perdidas = 0; }
    return p ?? (d.k === 'cambios' ? this.perder() : null);
  }

  /** Pide de nuevo cada tanto, por si también se perdió el pedido. */
  private perder(): null {
    this.base = null;
    if (this.perdidas++ % 60 === 0) this.pedir();
    return null;
  }
}
