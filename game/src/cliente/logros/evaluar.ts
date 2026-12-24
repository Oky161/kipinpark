// Cuánto va de cada logro, con lo que hay guardado. Sin tocar el navegador.
import { jefeDe, Nivel } from '../../sim/mundo';
import type { Guardado } from './datos';
import { LOGROS, Logro } from './lista';

export interface Datos { niveles: Nivel[]; ganados: ReadonlySet<string>; record(id: string): number; guardado: Guardado }
export interface Avance { id: string; titulo: string; texto: string; va: number; meta: number; hecho: boolean }

function medir({ fuente: f }: Logro, { niveles, ganados, record, guardado: g }: Datos): { va: number; hay: number } {
  const campana = niveles.filter((n) => !n.modo && !n.piloto);
  const contar = (ns: Nivel[], esta: (id: string) => boolean) => ({ va: ns.filter((n) => esta(n.id)).length, hay: ns.length });
  const del = (mundo?: string) => campana.filter((n) => !mundo || n.mundo === mundo);
  switch (f.de) {
    case 'ganados': return contar(del(f.mundo), (id) => ganados.has(id));
    case 'nivel': return contar(campana.filter((n) => n.id === f.id), (id) => ganados.has(id));
    case 'limpios': return contar(del(f.mundo).filter((n) => !f.jefe || jefeDe(n)), (id) => g.limpios.includes(id));
    case 'medallas': return contar(campana, (id) => (g.marcas[id]?.m ?? 0) >= f.desde);
    case 'record': return { va: record(f.id), hay: 0 };
    case 'cuenta': return { va: g[f.cual], hay: 0 };
    case 'distintos': return { va: g[f.cual].length, hay: 0 };
  }
}

/** Todos, en el orden de la lista. */
export const avances = (d: Datos): Avance[] => LOGROS.map((l) => {
  const { va, hay } = medir(l, d), meta = l.meta ?? hay;
  // Un mundo que todavía no tiene niveles no se da por completo.
  const hecho = d.guardado.hechos.includes(l.id) || (meta > 0 && va >= meta);
  return { id: l.id, titulo: l.titulo, texto: l.texto.replace('#', String(meta)), va: hecho ? meta : Math.floor(va), meta, hecho };
});

/** Los que se cumplen y todavía no estaban anotados. */
export const nuevos = (d: Datos): Avance[] => avances(d).filter((a) => a.hecho && !d.guardado.hechos.includes(a.id));

/** Para mostrar: primero los que están más cerca de completarse; los hechos, al final. */
export const ordenados = (as: Avance[]): Avance[] => {
  const cerca = (a: Avance) => (a.hecho ? -1 : a.meta ? a.va / a.meta : 0);
  return [...as].sort((a, b) => cerca(b) - cerca(a));
};
