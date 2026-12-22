// El nivel tal como es en cada fase de su jefe. Sin jefe, es siempre el mismo.
import { escalar } from './nivel';
import type { Nivel, Objeto, ObjetoJefe } from './tipos';

export const jefeDe = (n: Nivel): ObjetoJefe | undefined => Object.values(n.objetos).find((o): o is ObjetoJefe => o.tipo === 'jefe');

/** Una lista en cualquier parámetro es un valor por fase. */
function valores(o: Objeto, fase: number): Objeto {
  return Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'fases')
    .map(([k, v]) => [k, Array.isArray(v) ? v[fase - 1] : v])) as unknown as Objeto;
}

/** Saca las piezas de otras fases y pone los símbolos donde van. `n`: cuántos juegan. */
export function enFase(nivel: Nivel, fase: number, n: number): Nivel {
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
