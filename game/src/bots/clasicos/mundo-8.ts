// Mundo 8 de "Clásicos": piezas que caen en un tablero común y pelotas que se devuelven con la cabeza.
import type { Jugador, Mundo } from '../../sim/mundo';
import { cx } from '../../sim/geometria';
import { SALTAR } from '../../sim/teclas';
import { cabecear } from '../cabeceo';
import { acomodar } from '../piezas';
import { alFinal, encimaDe, Hace, Reparto, toma, va, vivos } from './comun';

const piezas: Hace = (m, j) => (m.abierto ? alFinal(m, j) : acomodar(m, j.id));

/** Rotos los ladrillos, uno sin nadie arriba salta a buscar la lámpara; los demás le dejan lugar. */
function pelotas(m: Mundo, j: Jugador, r: Reparto): number {
  if (m.abierto) return alFinal(m, j);
  if (m.ladrillos.length) return cabecear(m, j, r);
  // Con la lámpara al costado del portal, el que quede en el medio traba al que la trae.
  if (m.farol.de >= 0) return alFinal(m, j);
  const lejos = (q: Jugador) => Math.abs(cx(q) - m.farol.x - 5);
  if (toma(m, r, 'luz', vivos(m).filter((q) => !vivos(m).some((o) => o !== q && encimaDe(o, q))).sort((a, b) => lejos(a) - lejos(b))) !== j.id) return 0;
  return lejos(j) > 3 ? va(m, j, m.farol.x - 1, 2) : j.piso ? (m.tick % 2 ? SALTAR : 0) : SALTAR;
}

export const MUNDO_8: Record<string, Hace> = { 'clasico-8-1': piezas, 'clasico-8-2': pelotas, 'clasico-8-3': piezas, 'clasico-8-4': pelotas };
