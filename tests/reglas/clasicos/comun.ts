// Lo común de las pruebas de cada mundo de "Clásicos".
import assert from 'assert';
import type { DelMundo } from '../../personas-clasicos/comun';
import { jugar } from '../../personas';
import { enOrden, prueba } from '../../marco';

/** Lo que se le pide a cada forma de jugar: con cuántos bots se prueba, en cuántos intentos tienen que ganar y qué más se revisa. `luz`: quién agarró primero la lámpara. `segundos`, si 150 no alcanzan. */
export interface Pide { bots: number[]; intentos: number; revisa?: (luz: number) => void; segundos?: number }

/** La persona elige qué le toca, y el bot hace lo otro. Cada forma va con la persona adelante y atrás en la fila. */
export function deciden({ deciden: niveles }: DelMundo, pide: (id: string, como: string) => Pide): void {
  for (const [clave, formas] of Object.entries(niveles)) for (const [como, persona] of Object.entries(formas)) {
    const id = clave.replace('+', ''), { bots: cuantos, intentos, revisa, segundos = 150 } = pide(id, como);
    for (const atras of [false, true]) for (const bots of cuantos) prueba(`bots en ${clave}, ${como}${atras ? ', con la persona adelante' : ''}: 1 y ${bots}`, () => {
      let luz = 0;
      const r = jugar(enOrden().find((n) => n.id === id)!, id, persona, 1, bots, 1, 60 * segundos, 2, (m) => { if (m.farol.de >= 0) luz ||= m.farol.de; }, atras);
      assert(r.gano && r.intentos <= intentos, `ganó: ${r.gano}, con ${r.intentos} intentos`);
      revisa?.(luz);
    });
  }
}
