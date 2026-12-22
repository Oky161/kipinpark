// Lo que se guarda para los logros y las medallas: cómo es, cómo se lee aunque esté roto y cómo se le suma lo de un nivel. Sin tocar el navegador.
import type { Suceso } from './cuenta';
import { Medalla, medallaDe } from './medallas';
import type { Nivel } from '../../sim/mundo';

/** Sube si cambia la forma de lo guardado. */
export const FORMATO = 1;

const CONTADORES = ['llevar', 'techo', 'torre', 'semillas', 'duelos'] as const;
const LISTAS = ['hechos', 'limpios', 'juntos', 'cantidades', 'jugados', 'rivales'] as const;
/** `torre`: segundos de la que más duró. `llevar` y `techo`: casillas. `duelos`: los ganados. */
export type Contador = typeof CONTADORES[number];
/** `hechos`: logros conseguidos. `limpios`: niveles sin fallar. `juntos`: niveles con todos al portal a la vez. `jugados` y `rivales`: duelos terminados y ganados. */
export type Lista = typeof LISTAS[number];
/** La mejor medalla de un nivel (0 si ninguna) y el mejor tiempo, en pasos, con cuántos eran. */
export interface Marca { m: 0 | Medalla; t: number; n: number }
export type Guardado = { formato: number; marcas: Record<string, Marca> } & Record<Contador, number> & Record<Lista, string[]>;

const esObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const positivo = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
const textos = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);
const esMarca = (v: unknown): v is Marca => esObjeto(v) && [0, 1, 2, 3].includes(v.m as number) && positivo(v.t) > 0 && positivo(v.n) > 0;

/** Lee lo guardado. Lo que falta o está roto queda vacío, sin perder el resto. */
export function leer(texto: string | null): Guardado {
  let v: unknown;
  try { v = JSON.parse(texto ?? ''); } catch { /* vacío o roto */ }
  const o = esObjeto(v) ? v : {};
  return {
    formato: FORMATO,
    marcas: Object.fromEntries(Object.entries(esObjeto(o.marcas) ? o.marcas : {}).filter((e): e is [string, Marca] => esMarca(e[1])).map(([id, { m, t, n }]) => [id, { m, t, n }])),
    ...Object.fromEntries(CONTADORES.map((k) => [k, positivo(o[k])])),
    ...Object.fromEntries(LISTAS.map((k) => [k, textos(o[k])])),
  } as Guardado;
}

const con = (lista: string[], x: string, si = true) => (si && !lista.includes(x) ? [...lista, x] : lista);
/** Dos decimales alcanzan, y no se guardan números larguísimos. */
const redondo = (v: number) => Math.round(v * 100) / 100;

/** Lo guardado más lo que pasó en un nivel, sin tocar lo de antes. */
export function sumar(g: Guardado, s: Suceso, niveles: Nivel[]): Guardado {
  const r: Guardado = { ...g, llevar: redondo(g.llevar + s.llevar), techo: redondo(g.techo + s.techo), torre: Math.max(g.torre, redondo(s.torre)) };
  if (s.duelo) {
    r.jugados = con(g.jugados, s.duelo.id);
    r.rivales = con(g.rivales, s.duelo.id, s.duelo.gano);
    if (s.duelo.gano) r.duelos++;
  }
  const v = s.victoria;
  if (!v) return r;
  r.semillas += v.semillas;
  r.limpios = con(g.limpios, v.id, v.limpio);
  r.juntos = con(g.juntos, v.id, v.juntos);
  r.cantidades = con(g.cantidades, String(v.cuantos));
  const antes = g.marcas[v.id], m = medallaDe(niveles.find((n) => n.id === v.id)?.tiempos, v.cuantos, v.pasos);
  // La medalla no se pierde: ni por jugar más lento ni porque después cambie el límite.
  r.marcas = { ...g.marcas, [v.id]: {
    m: Math.max(m, antes?.m ?? 0) as Marca['m'], ...(antes && antes.t <= v.pasos ? { t: antes.t, n: antes.n } : { t: v.pasos, n: v.cuantos }) } };
  return r;
}
