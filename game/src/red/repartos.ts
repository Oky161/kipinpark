// Al azar pero parejo: en qué orden salen y qué teclas le tocan a cada uno cuando el personaje o el vehículo es de todos.
import { TECLAS } from '../sim/mundo';

/** Una copia en cualquier orden. */
export function mezclar<V>(xs: readonly V[], azar = Math.random): V[] {
  const r = [...xs];
  for (let i = r.length - 1; i > 0; i--) { const k = Math.floor(azar() * (i + 1)); [r[i], r[k]] = [r[k], r[i]]; }
  return r;
}

type ConReparto = { reparto: ReadonlyMap<number, number> };
const bits = Array.from({ length: 8 }, (_, i) => 1 << i).filter((b) => b & TECLAS);

/** Recuerda cuántas veces tuvo cada uno cada tecla. No obliga a cambiar: solo descarta los sorteos que hacen lo de siempre. */
export class Repartos {
  private veces = new Map<string, number>();
  private ultimo = '';
  private de = (id: number, b: number) => this.veces.get(`${id}-${b}`) ?? 0;

  /** Cuánto se repite: lo que ya tuvo cada uno de cada tecla, contra quien menos la tuvo. Cuesta más cuanto más despareja. */
  private repite(reparto: ReadonlyMap<number, number>): number {
    let r = 0;
    for (const b of bits) {
      const menos = Math.min(...[...reparto.keys()].map((id) => this.de(id, b)));
      for (const [id, suyas] of reparto) if (suyas & b) r += (this.de(id, b) - menos) ** 2;
    }
    return r;
  }
  /** Entre los sorteos, uno cualquiera de los que no repiten de más; nunca dos veces seguidas el mismo si hay otro. */
  elegir<V extends ConReparto>(sorteos: V[]): V {
    const texto = ({ reparto }: V) => [...reparto].sort((p, q) => p[0] - q[0]).join(';');
    const otros = sorteos.filter((s) => texto(s) !== this.ultimo), quedan = otros.length ? otros : sorteos;
    const menos = Math.min(...quedan.map((s) => this.repite(s.reparto)));
    // Los sorteos ya vienen al azar: el primero que esté cerca del más parejo.
    const sale = quedan.find((s) => this.repite(s.reparto) <= menos + 1)!;
    this.ultimo = texto(sale);
    for (const [id, suyas] of sale.reparto) for (const b of bits) if (suyas & b) this.veces.set(`${id}-${b}`, this.de(id, b) + 1);
    return sale;
  }
}
