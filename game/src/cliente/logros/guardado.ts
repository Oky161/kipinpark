// Logros, medallas y tiempos guardados en este navegador. Lo único de esta carpeta que lo toca.
import type { Nivel } from '../../sim/mundo';
import { ganados, recordDe } from '../progreso';
import type { Suceso } from './cuenta';
import { Guardado, leer, sumar } from './datos';
import { Avance, avances, Datos, nuevos } from './evaluar';

const CLAVE = 'tukipark.logros';
/** Sin almacenamiento, dura lo que la página. */
let memoria: string | null = null;

export function guardado(): Guardado {
  try { return leer(localStorage.getItem(CLAVE) ?? memoria); } catch { return leer(memoria); }
}
function guardar(g: Guardado): void {
  memoria = JSON.stringify(g);
  try { localStorage.setItem(CLAVE, memoria); } catch { /* sin lugar o sin permiso */ }
}
const datos = (niveles: Nivel[], g = guardado()): Datos => ({ niveles, ganados: ganados(), record: recordDe, guardado: g });

export const misLogros = (niveles: Nivel[]): Avance[] => avances(datos(niveles));

/** Suma lo de un nivel y devuelve los logros recién conseguidos. Sin suceso, anota los que salen de lo ganado antes. */
export function anotar(niveles: Nivel[], s?: Suceso): Avance[] {
  // Se relee: puede haber otra pestaña jugando.
  const antes = guardado(), g = s ? sumar(antes, s, niveles) : antes, van = nuevos(datos(niveles, g));
  guardar({ ...g, hechos: [...g.hechos, ...van.map((a) => a.id)] });
  return van;
}
