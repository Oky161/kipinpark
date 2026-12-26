// Lo que se dice sin escribir: un gesto o un texto de la rueda, o un punto señalado del nivel.
// Por la red viaja solo el número o el punto, nunca texto. No toca la simulación.
import { entero, esObjeto } from './validacion';

/** Los emotes, en el orden de la rueda. Los números viajan: los nuevos van al final. */
export const EMOTES = ['risa', 'lengua', 'ojos', 'enojo', 'bostezo', 'llanto', 'pulgar', 'gracias', 'esmalte', 'calavera',
  'perfecto', 'fuego', 'rosa', 'corazon', 'dedos'] as const;
export type Emote = typeof EMOTES[number];
/** Los textos se numeran desde acá, para que sumar un emote no los corra. */
export const DESDE_TEXTOS = 100;
export const TEXTOS = ['¡Perdón!', '¡Bien!', '¡Gracias!', '¡Ayuda!', '¡Saltá!', 'Pedilo', 'Nashe', '3, 2, 1'];
/** El último es especial: en vez de su nombre salen estos globos, uno atrás del otro. */
export const CUENTA = DESDE_TEXTOS + TEXTOS.length - 1, CONTEO = ['3', '2', '1', '¡Vamos!'];

/** `g`, un gesto de la rueda; `x` e `y`, un punto del nivel. */
export type Gesto = { g: number } | { x: number; y: number };

const LEJOS = 100000;
export const esGesto = (g: unknown): g is number => entero(g, 0, EMOTES.length - 1) || entero(g, DESDE_TEXTOS, DESDE_TEXTOS + TEXTOS.length - 1);

/** Lo que llegó, limpio; null si no es un gesto. */
export function leerGesto(m: unknown): Gesto | null {
  if (!esObjeto(m)) return null;
  if (esGesto(m.g)) return { g: m.g };
  return entero(m.x, -LEJOS, LEJOS) && entero(m.y, -LEJOS, LEJOS) ? { x: m.x, y: m.y } : null;
}

/** Cada cuánto puede mandar uno, en ms. Las ondas van tan seguidas como se quiera: el tope es solo para no ahogar la red. */
export const ENTRE_GESTOS = 700, ENTRE_ONDAS = 50;
/** Para que nadie llene la pantalla. Con `margen` menor que 1 perdona lo que la red junta. */
export class Freno {
  private gesto = -Infinity;
  private onda = -Infinity;
  constructor(private margen = 1) {}
  pasa(g: Gesto, ahora: number): boolean {
    if ('g' in g) {
      if (ahora - this.gesto < ENTRE_GESTOS * this.margen) return false;
      this.gesto = ahora;
    } else {
      if (ahora - this.onda < ENTRE_ONDAS * this.margen) return false;
      this.onda = ahora;
    }
    return true;
  }
}
