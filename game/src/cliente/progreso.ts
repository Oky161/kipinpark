// Niveles ganados en este navegador. Cada uno guarda los suyos, sea host o invitado.
import type { Nivel } from '../sim/mundo';

const CLAVE = 'tukipark.ganados', PRACTICAS = 'tukipark.practicas';
function leer(clave: string): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(clave) ?? '[]');
    return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  } catch { return new Set(); }
}

/** Sin bots: de acá salen los logros. */
export const ganados = () => leer(CLAVE);
/** Con algún bot en la sala: dan la medalla de práctica y abren niveles, pero no cuentan para los logros. */
export const practicas = () => leer(PRACTICAS);
export function ganar(id: string, bots = false): void {
  const clave = bots ? PRACTICAS : CLAVE, g = leer(clave); // Se relee: puede haber otra pestaña jugando.
  if (g.has(id)) return;
  localStorage.setItem(clave, JSON.stringify([...g.add(id)]));
}
/** Récord de este navegador en un modo sin fin. */
export function recordDe(id: string): number {
  let v = 0;
  try { v = Number(localStorage.getItem(`tukipark.record.${id}`)); } catch { /* sin almacenamiento */ }
  return Number.isFinite(v) ? Math.max(0, v) : 0;
}
/** Con bots en la sala, cuáles saben jugar. Sin bots no se pasa. */
export type Juegan = (id: string) => boolean;
type Puesto = Pick<Nivel, 'id' | 'modo' | 'mundo' | 'piloto'>;
/** Está abierto el primero de cada mundo, lo ya ganado y lo que sigue a un ganado. Los modos aparte y los pilotos, siempre. */
const normal = (niveles: Puesto[], i: number, g: Set<string>): boolean =>
  !!niveles[i].modo || !!niveles[i].piloto || !i || niveles[i].mundo !== niveles[i - 1].mundo || g.has(niveles[i].id) || g.has(niveles[i - 1].id);
/** Lo que decide qué está abierto. Con bots vale todo lo ganado. Sin bots, una práctica vale recién cuando se llega a ese nivel: haber salteado los de antes no los da por hechos. */
export function hechos(niveles: Puesto[], juegan?: Juegan): Set<string> {
  const g = ganados(), p = practicas();
  niveles.forEach((n, i) => { if (p.has(n.id) && (juegan || normal(niveles, i, g))) g.add(n.id); });
  return g;
}
/** Con bots se abren todos los que saben jugar, sin orden, y se cierran los demás. Es solo mientras estén: nada de esto se guarda. */
export function abierto(niveles: Puesto[], i: number, g: Set<string>, juegan?: Juegan): boolean {
  return juegan ? !niveles[i].modo && juegan(niveles[i].id) : normal(niveles, i, g);
}
/** El primero abierto sin ganar; si están todos, el primero. Con `desde`, se busca primero de ahí en adelante. */
export function siguiente(niveles: Puesto[], g: Set<string>, desde = 0, juegan?: Juegan): number {
  const toca = (n: Puesto, i: number) => !n.modo && !n.piloto && !g.has(n.id) && abierto(niveles, i, g, juegan);
  const adelante = niveles.findIndex((n, i) => i >= desde && toca(n, i));
  if (adelante >= 0) return adelante;
  const otro = niveles.findIndex(toca);
  // Todo ganado: el primero que se pueda jugar.
  return otro >= 0 ? otro : Math.max(0, niveles.findIndex((_, i) => abierto(niveles, i, g, juegan)));
}
