// Solo lo que cambió entre dos fotos, para que el host no mande todo 60 veces por segundo. Sin red.

/** Un valor nuevo va entero, adentro de una lista de uno: `[valor]`. Si no, son los cambios de cada campo o posición. */
export type Cambios = [unknown] | { [campo: string]: Cambios };

const esGrupo = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';
const tiene = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/** Lo que hay que cambiarle a `a` para que sea `b`; nada si son iguales. */
export function comparar(a: unknown, b: unknown): Cambios | undefined {
  if (a === b) return undefined;
  if (!esGrupo(a) || !esGrupo(b) || Array.isArray(a) !== Array.isArray(b)) return [b];
  const claves = Object.keys(b);
  if (claves.length !== Object.keys(a).length || claves.some((k) => !tiene(a, k))) return [b];
  const r: { [campo: string]: Cambios } = {};
  let hay = false;
  for (const k of claves) {
    const c = comparar(a[k], b[k]);
    if (c) { r[k] = c; hay = true; }
  }
  return hay ? r : undefined;
}

/** Copia de `a` con los cambios puestos, sin tocar `a`. Solo cambia campos que ya existen: si no coincide, falla. */
export function aplicarCambios(a: unknown, c: unknown): unknown {
  if (Array.isArray(c)) return c[0];
  if (!esGrupo(a) || !esGrupo(c)) throw new Error('cambios inválidos');
  const r: any = Array.isArray(a) ? [...a] : { ...a };
  for (const k of Object.keys(c)) {
    if (!tiene(a, k) || (Array.isArray(a) && k === 'length')) throw new Error('cambios inválidos');
    r[k] = aplicarCambios(a[k], c[k]);
  }
  return r;
}
