// Reglas de la sala, sin saber cómo viajan los mensajes. Todo lo que llega de afuera se valida acá.
import type { Paquete } from './host';

export const MAX = 8;
const MAX_CANALES = 16;
const MENSAJES_POR_SEGUNDO = 120;
const SILENCIO = 12000;

export interface Persona { id: number; nombre: string }
export interface Sala { codigo: string; yo: number; host: number; gente: Persona[] }
export interface Canal { enviar(m: unknown, prescindible?: boolean): void; cerrar(): void }

export const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const LARGO_CODIGO = 6;
export const limpiarCodigo = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, LARGO_CODIGO);

const esObjeto = (m: unknown): m is Record<string, any> => !!m && typeof m === 'object' && !Array.isArray(m);
const limpiarNombre = (n: unknown) => (typeof n === 'string' ? n : '').trim().slice(0, 12) || 'Kipin';

interface Invitado { canal: Canal; persona: Persona | null; visto: number; ventana: number; mensajes: number }

/** Lado del host: admite gente, reparte la lista y recibe teclas. */
export class Anfitrion {
  private invitados = new Map<Canal, Invitado>();
  private yo: Persona;

  constructor(readonly codigo: string, nombre: string,
    private alCambiar: (s: Sala) => void, private alTeclear: (id: number, b: number) => void) {
    this.yo = { id: 1, nombre: limpiarNombre(nombre) };
  }

  private get dentro(): Invitado[] { return [...this.invitados.values()].filter((i) => i.persona); }

  abrir(canal: Canal, ahora: number): void {
    if (this.invitados.size >= MAX_CANALES) { canal.cerrar(); return; }
    this.invitados.set(canal, { canal, persona: null, visto: ahora, ventana: ahora, mensajes: 0 });
  }

  recibir(canal: Canal, m: unknown, ahora: number): void {
    const i = this.invitados.get(canal);
    if (!i) return;
    if (ahora - i.ventana >= 1000) { i.ventana = ahora; i.mensajes = 0; }
    if (++i.mensajes > MENSAJES_POR_SEGUNDO || !esObjeto(m)) { this.echar(canal); return; }
    i.visto = ahora;
    if (m.t === 'hola' && !i.persona) {
      const usados = new Set([1, ...this.dentro.map((x) => x.persona!.id)]);
      if (usados.size >= MAX) { canal.enviar({ t: 'error', motivo: 'llena' }); this.invitados.delete(canal); return; }
      let id = 2;
      while (usados.has(id)) id++;
      i.persona = { id, nombre: limpiarNombre(m.nombre) };
      this.anunciar();
    } else if (m.t === 'teclas' && i.persona && Number.isInteger(m.b)) this.alTeclear(i.persona.id, m.b & 15);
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
    // Una foto vieja no le sirve a nadie: si la conexión viene cargada, se saltea.
    for (const i of this.dentro) i.canal.enviar({ t: 'host', d: p }, p.k === 'foto' && p.f.fase === 'jugando');
  }

  anunciar(): void {
    const gente = [this.yo, ...this.dentro.map((i) => i.persona!)];
    const s = (yo: number): Sala => ({ codigo: this.codigo, yo, host: 1, gente });
    for (const i of this.dentro) i.canal.enviar({ t: 'sala', s: s(i.persona!.id) });
    this.alCambiar(s(1));
  }
}

const num = (...v: unknown[]) => v.every((x) => typeof x === 'number' && Number.isFinite(x));
const lista = (v: unknown, max: number, ok: (o: Record<string, any>) => boolean) =>
  Array.isArray(v) && v.length <= max && v.every((o) => esObjeto(o) && ok(o));

/** Lado del invitado: no confía en que el host mande datos bien formados. */
export function leerSala(m: unknown): Sala | null {
  if (!esObjeto(m) || typeof m.codigo !== 'string' || !Number.isInteger(m.yo) || !Number.isInteger(m.host)) return null;
  if (!lista(m.gente, MAX, (g) => Number.isInteger(g.id) && g.id >= 1 && g.id <= MAX && typeof g.nombre === 'string')) return null;
  return {
    codigo: limpiarCodigo(m.codigo), yo: m.yo, host: m.host,
    gente: m.gente.map((g: Persona) => ({ id: g.id, nombre: limpiarNombre(g.nombre) })),
  };
}

export function leerPaquete(p: unknown, niveles: number): Paquete | null {
  if (!esObjeto(p)) return null;
  if (p.k === 'espera') return { k: 'espera' };
  if (p.k === 'nivel') return Number.isInteger(p.n) && p.n >= 0 && p.n < niveles ? { k: 'nivel', n: p.n } : null;
  const f = p.f;
  if (p.k !== 'foto' || !esObjeto(f) || !num(f.tick) || !['jugando', 'derrota', 'victoria'].includes(f.fase)) return null;
  const ok = esObjeto(f.farol) && num(f.farol.x, f.farol.y, f.farol.de)
    && lista(f.js, MAX, (o) => num(o.id, o.x, o.y, o.dir, o.posta))
    && lista(f.bloques, 50, (o) => num(o.x, o.y, o.w, o.h, o.pide, o.hay))
    && lista(f.ascensores, 50, (o) => num(o.x, o.y, o.w, o.h, o.pide, o.hay))
    && lista(f.botones, 50, (o) => num(o.x, o.y, o.w, o.pide, o.hay))
    && lista(f.compuertas, 50, (o) => num(o.x, o.y, o.w, o.h))
    && lista(f.pisos, 300, (o) => num(o.x, o.y, o.e))
    && lista(f.puentes, 50, (o) => num(o.x, o.y, o.w, o.h))
    && lista(f.plataformas, 50, (o) => num(o.x, o.y, o.w, o.h))
    && lista(f.canones, 50, (o) => num(o.x, o.y, o.dir))
    && lista(f.tiros, 300, (o) => num(o.id, o.x, o.y))
    && lista(f.bichos, 50, (o) => num(o.id, o.x, o.y, o.dir))
    && lista(f.semillas, 100, (o) => num(o.x, o.y))
    && lista(f.mandos, MAX, (o) => num(o.id, o.b))
    && num(f.total, f.resta, f.senal, f.niebla);
  return ok ? { k: 'foto', f: f as any } : null;
}
