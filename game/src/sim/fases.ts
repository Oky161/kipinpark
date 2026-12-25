// El nivel tal como se juega: en cada fase de su jefe y con las alturas que piden los que son. Sin jefe y sin `crece`, es siempre el mismo.
import { escalar } from './nivel';
import type { Crece, Nivel, Objeto, ObjetoJefe } from './tipos';

export const jefeDe = (n: Nivel): ObjetoJefe | undefined => Object.values(n.objetos).find((o): o is ObjetoJefe => o.tipo === 'jefe');

/** Una lista en cualquier parámetro es un valor por fase. */
function valores(o: Objeto, fase: number): Objeto {
  return Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'fases')
    .map(([k, v]) => [k, Array.isArray(v) ? v[fase - 1] : v])) as unknown as Objeto;
}

/** Casillas de alto que se pasan con todos menos uno haciendo de escalera. De un salto se sube a uno solo, así que una torre de k pide otra
 * de k - 1 al lado, y así: k(k+1)/2 en total. Con una de k se pasan k + 1 casillas. */
export function altoDeEscalera(n: number): number {
  let k = 1;
  while ((k + 1) * (k + 2) / 2 <= n - 1) k++;
  return k + 1;
}

/** Lo que cambia según cuántos juegan: en `con`, desde cuántos y qué parámetros le cambian. Un `simbolo` termina siendo esa casilla del mapa: así aparece o se va una pieza. */
export function conCuantos(nivel: Nivel, n: number): Nivel {
  if (!cambia(nivel)) return nivel;
  const objetos: Nivel['objetos'] = {}, es = new Map<string, string>();
  for (const [letra, { con, ...o }] of Object.entries(nivel.objetos)) {
    const p = Object.entries(con ?? {}).filter(([k]) => Number(k) <= n).reduce((q, [, v]) => ({ ...q, ...v }), o) as Objeto;
    // Con jefe, los símbolos se resuelven en cada fase.
    if (p.tipo === 'simbolo' && !jefeDe(nivel)) es.set(letra, p.es); else objetos[letra] = p;
  }
  const mapa = nivel.mapa.map((f) => [...f].map((c) => es.get(c) ?? c).join(''));
  // La pieza que pone un símbolo solo con otra cantidad no está en este mapa.
  for (const o of Object.values(nivel.objetos)) if (o.tipo === 'simbolo') for (const c of [o.es, ...Object.values(o.con ?? {}).map((q) => (q as { es?: string }).es)]) if (c && objetos[c] && !mapa.some((f) => f.includes(c))) delete objetos[c];
  if (!nivel.reglas?.con) return { ...nivel, objetos, mapa };
  const { con, ...reglas } = nivel.reglas;
  return { ...nivel, objetos, mapa, reglas: Object.entries(con).filter(([k]) => Number(k) <= n).reduce((q, [, v]) => ({ ...q, ...v }), reglas) };
}
/** ¿Tiene piezas que cambian con la cantidad de jugadores? */
export const cambia = (nivel: Nivel): boolean => !!nivel.reglas?.con || Object.values(nivel.objetos).some((o) => o.con);

/** En las columnas de cada tramo que crece, repite su fila tantas veces como haga falta: lo de arriba sube junto. El mapa dibuja el alto para 2. */
export function crecer(nivel: Nivel, n: number): Nivel {
  const sube = altoDeEscalera(n) - 2;
  if (!nivel.crece || !sube) return nivel;
  const mapa = nivel.mapa.map((f) => [...f]);
  const tramo = ({ de, a, fila }: Crece) => { for (let x = de; x <= a; x++) for (let y = 0; y < fila; y++) mapa[y][x] = mapa[Math.min(y + sube, fila)][x]; };
  nivel.crece.forEach(tramo);
  return { ...nivel, mapa: mapa.map((f) => f.join('')) };
}

/** Saca las piezas de otras fases y pone los símbolos donde van. `n`: cuántos juegan. */
export function enFase(entero: Nivel, fase: number, n: number): Nivel {
  const nivel = crecer(conCuantos(entero, n), n);
  if (!jefeDe(nivel)) return nivel;
  const objetos: Nivel['objetos'] = {};
  const mapa = nivel.mapa.map((f) => [...f]);
  for (const [letra, o] of Object.entries(nivel.objetos)) {
    if (o.tipo === 'jefe') { objetos[letra] = o; continue; }
    const esta = !o.fases || o.fases.includes(fase), p = valores(o, fase);
    if (esta && p.tipo !== 'simbolo') { objetos[letra] = p; continue; }
    // Con `cuantos` quedan los primeros, de izquierda a derecha.
    mapa.flatMap((f, y) => f.flatMap((c, x) => (c === letra ? [{ x, y }] : []))).sort((a, b) => a.x - b.x)
      .forEach(({ x, y }, i) => { mapa[y][x] = esta && p.tipo === 'simbolo' && (p.cuantos === undefined || i < escalar(p.cuantos, n)) ? p.es : '.'; });
  }
  return { ...nivel, mapa: mapa.map((f) => f.join('')), objetos };
}
