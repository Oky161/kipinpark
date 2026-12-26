// Todo lo que llega de afuera se revisa acá, de los dos lados: nadie confía en que el otro mande datos bien formados.
import { CUANTAS_FORMAS, columnas } from '../sim/encastre';
import { PINTABLES, PODERES } from '../sim/mundo';
import { limpiarCodigo } from './codigo';
import type { Paquete } from './host';
import { OTRA_VERSION, VERSION } from './version';

export const MAX = 8;
export const MAX_NOMBRE = 8;
/** Cuántos cambios de teclas entran en un mensaje. */
export const MAX_CAMBIOS = 16;

/** `bot`: lo maneja el navegador del host. `muertes`: las que lleva desde que entró a la sala; `aca`: las de este nivel. */
export interface Persona { id: number; nombre: string; color: number; muertes: number; aca: number; bot?: true }
export interface Sala { codigo: string; yo: number; host: number; gente: Persona[];
  /** Nivel que tiene marcado el host; -1 si ninguno. */
  elegido: number }

export const esObjeto = (m: unknown): m is Record<string, any> => !!m && typeof m === 'object' && !Array.isArray(m);
export const esColor = (c: unknown): c is number => Number.isInteger(c) && (c as number) >= 0 && (c as number) < MAX;
/** Corto y solo con letras, números y algunos signos: se dibuja arriba del personaje. */
export const limpiarNombre = (n: unknown) => [...(typeof n === 'string' ? n.slice(0, 200) : '').normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu, '').trim()]
  .slice(0, MAX_NOMBRE).join('').trim();
export const SIN_NOMBRE = 'Tuki';
/** Los bots no tienen nombre propio: esto es lo que se lee donde haga falta uno. */
export const NOMBRE_BOT = 'Bot';
export const hayBots = (s: Sala | null): boolean => !!s?.gente.some((g) => g.bot);

const num = (...v: unknown[]) => v.every((x) => typeof x === 'number' && Number.isFinite(x));
const lista = (v: unknown, max: number, ok: (o: Record<string, any>) => boolean) =>
  Array.isArray(v) && v.length <= max && v.every((o) => esObjeto(o) && ok(o));

export const entero = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const esEncastre = (e: unknown) => esObjeto(e) && num(e.x, e.y, e.faltan) && entero(e.w, 1, columnas(MAX)) && entero(e.h, 1, 20)
  && typeof e.fijas === 'string' && e.fijas.length === e.w * e.h && /^[0-8]*$/.test(e.fijas)
  && lista(e.piezas, MAX, (p) => entero(p.id, 1, MAX) && entero(p.forma, 0, CUANTAS_FORMAS - 1) && entero(p.giro, 0, 3) && entero(p.x, -4, 40) && entero(p.y, -20, 20))
  && (e.bocas === undefined || (e.bocas === true && e.w === 15 && e.h === 18));

const esVehiculo = (v: unknown) => esObjeto(v) && num(v.x, v.y, v.w, v.h, v.vx, v.inclina) && entero(v.faltan, 0, MAX)
  && Array.isArray(v.partes) && v.partes.length === 3 && v.partes.every((e) => entero(e, 0, 2));

const esJefe = (q: unknown) => esObjeto(q) && num(q.x, q.y, q.w, q.h, q.dir, q.va, q.vidas) && entero(q.fase, 1, 20) && entero(q.golpes, 0, 20) && entero(q.faltan, 0, MAX)
  && ['normal', 'avisa', 'ataca', 'mareado'].includes(q.estado) && typeof q.vencido === 'boolean'
  && (q.hace === null || ['embiste', 'dispara', 'suelta', 'flota', 'aspira', 'lengua'].includes(q.hace))
  && lista(q.ojos, 10, (o) => num(o.y, o.h) && typeof o.cerrado === 'boolean') && Array.isArray(q.pases) && q.pases.length <= 20 && num(...q.pases);

/** Lado del invitado: por qué no se puede entrar, o null si el mensaje no lo impide. */
export function rechazo(m: Record<string, any>): string | null {
  // Un host de antes de este control no manda versión.
  if (m.t === 'sala' ? m.v !== VERSION : m.t === 'error' && m.motivo === 'version') return OTRA_VERSION;
  if (m.t !== 'error') return null;
  if (m.motivo === 'nombre') return 'Ya hay alguien con ese nombre en la sala. Elegí otro.';
  if (m.motivo === 'expulsado') return 'Has sido expulsado de la sala.';
  return m.motivo === 'llena' ? 'La sala está llena.' : 'No se pudo entrar a la sala.';
}

/** Lado del invitado: no confía en que el host mande datos bien formados. */
export function leerSala(m: unknown): Sala | null {
  if (!esObjeto(m) || typeof m.codigo !== 'string' || !Number.isInteger(m.yo) || !Number.isInteger(m.host) || !Number.isInteger(m.elegido)) return null;
  if (!lista(m.gente, MAX, (g) => Number.isInteger(g.id) && g.id >= 1 && g.id <= MAX && typeof g.nombre === 'string' && esColor(g.color))) return null;
  return {
    codigo: limpiarCodigo(m.codigo), yo: m.yo, host: m.host, elegido: m.elegido,
    gente: m.gente.map((g: Persona) => ({ id: g.id, nombre: limpiarNombre(g.nombre) || SIN_NOMBRE, color: g.color, muertes: entero(g.muertes, 0, 1e6) ? g.muertes : 0, aca: entero(g.aca, 0, 1e6) ? g.aca : 0, ...(g.bot === true ? { bot: true as const } : {}) })),
  };
}

/** El número de un eco, o null si no es uno. Lo usan los dos lados. */
export const leerEco = (m: unknown): number | null => (esObjeto(m) && m.t === 'eco' && entero(m.n, 1, Number.MAX_SAFE_INTEGER) ? m.n : null);

export function leerPaquete(p: unknown, niveles: number): Paquete | null {
  if (!esObjeto(p)) return null;
  if (p.k === 'espera') return { k: 'espera' };
  if (p.k === 'nivel') return Number.isInteger(p.n) && p.n >= 0 && p.n < niveles ? { k: 'nivel', n: p.n } : null;
  if (p.k === 'pausa') return Number.isInteger(p.de) && p.de >= 0 && p.de <= MAX ? { k: 'pausa', de: p.de } : null;
  const f = p.f;
  if (p.k !== 'foto' || !esObjeto(f) || !num(f.tick) || !['jugando', 'derrota', 'victoria', 'fin'].includes(f.fase)) return null;
  const ok = esObjeto(f.farol) && num(f.farol.x, f.farol.y, f.farol.de, f.farol.campana ?? 0)
    && (f.vidrio === null || (esObjeto(f.vidrio) && num(f.vidrio.x, f.vidrio.y)))
    && lista(f.js, MAX, (o) => num(o.id, o.x, o.y, o.dir, o.posta, o.w, o.h, o.en, o.queda, o.s) && (o.vuelve === undefined || (esObjeto(o.vuelve) && num(o.vuelve.x, o.vuelve.y))))
    && lista(f.bloques, 50, (o) => num(o.x, o.y, o.w, o.h, o.pide, o.hay, o.de, o.inclina) && Array.isArray(o.empujan) && o.empujan.length <= MAX * 4 && num(...o.empujan))
    && lista(f.ascensores, 50, (o) => num(o.x, o.y, o.w, o.h, o.pide, o.hay))
    && lista(f.botones, 50, (o) => num(o.x, o.y, o.w, o.pide, o.hay, o.suma ?? 0))
    && lista(f.compuertas, 50, (o) => num(o.x, o.y, o.w, o.h, o.queda))
    && lista(f.pisos, 300, (o) => num(o.x, o.y, o.e))
    && lista(f.puentes, 50, (o) => num(o.x, o.y, o.w, o.h, o.queda) && (o.sale === undefined || num(o.sale, o.largo)) && (o.huecos === null || (Array.isArray(o.huecos) && o.huecos.length <= 200 && num(...o.huecos))))
    && lista(f.plataformas, 50, (o) => num(o.x, o.y, o.w, o.h))
    && lista(f.canones, 50, (o) => num(o.x, o.y, o.dir))
    && lista(f.tiros, 300, (o) => num(o.id, o.x, o.y))
    && lista(f.bichos, 50, (o) => num(o.id, o.x, o.y, o.dir, o.clase))
    && (f.brotes === null || lista(f.brotes, MAX, (o) => num(o.de, o.dir, o.largo, o.trae)))
    && lista(f.fantasmas, 20, (o) => num(o.x, o.y))
    && lista(f.vientos, 50, (o) => num(o.x, o.y, o.w, o.h, o.queda ?? 0) && ['arriba', 'izq', 'der'].includes(o.dir))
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
    && (f.jefe === null || esJefe(f.jefe))
    && lista(f.relojes, 50, (o) => num(o.x, o.y))
    && lista(f.rocas, 50, (o) => num(o.id, o.x, o.y, o.w, o.h))
    && lista(f.marcador, MAX, (o) => num(o.id, o.p))
    && Array.isArray(f.ganan) && f.ganan.length <= MAX && num(...f.ganan)
    && lista(f.semillas, 100, (o) => num(o.x, o.y, o.de))
    && lista(f.mandos, MAX, (o) => num(o.id, o.b, o.ya))
    && (f.relevo === undefined || num(f.relevo?.de, f.relevo?.quedan))
    && (f.dormido === undefined || num(f.dormido?.x, f.dormido?.y, f.dormido?.w, f.dormido?.h, f.dormido?.ruido, f.dormido?.e))
    && (f.plantas === undefined || lista(f.plantas, 20, (o) => num(o.x, o.y, o.w, o.h, o.sale)))
    && num(f.total, f.resta, f.senal, f.niebla, f.camara, f.borde ?? 0, f.energia, f.puntos);
  return ok ? { k: 'foto', f: f as any } : null;
}
