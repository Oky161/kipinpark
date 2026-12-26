// Qué tecla hace cada cosa. Sin navegador, para poder probarlo.
import { ACCION, BAJAR, DER, IZQ, SALTAR } from '../sim/mundo';

export const ACCIONES = [
  { id: 'izquierda', nombre: 'izquierda', bit: IZQ, base: 'KeyA' },
  { id: 'derecha', nombre: 'derecha', bit: DER, base: 'KeyD' },
  { id: 'saltar', nombre: 'saltar', bit: SALTAR, base: 'KeyW' },
  { id: 'accion', nombre: 'acción', bit: ACCION, base: 'KeyE' },
  { id: 'bajar', nombre: 'bajar', bit: BAJAR, base: 'KeyS' },
  // No mueve al personaje: la atiende la pantalla (`pantallas/rueda.ts`).
  { id: 'rueda', nombre: 'rueda', bit: 0, base: 'Tab' },
] as const;

/** Las que se prueban si la de fábrica ya está en uso: cerca de las demás. Son más que las acciones, así siempre queda una. */
const LIBRES = ['KeyQ', 'KeyF', 'KeyR', 'KeyC', 'KeyX', 'KeyZ'];

/** Las de fábrica con lo que guardó cada uno. Lo guardado manda: una acción que no estaba y encuentra su tecla en uso toma otra. */
export function asignar(guardado: unknown): Record<string, string> {
  const suyas = (guardado && typeof guardado === 'object' ? guardado : {}) as Record<string, unknown>;
  const mapa: Record<string, string> = {};
  for (const { id } of ACCIONES) if (typeof suyas[id] === 'string') mapa[id] = suyas[id] as string;
  for (const { id, base } of ACCIONES) if (!mapa[id]) mapa[id] = [base, ...LIBRES].find((t) => !Object.values(mapa).includes(t))!;
  return mapa;
}
