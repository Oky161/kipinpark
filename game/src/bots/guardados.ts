// "Alguien que empuje": guardar a un compañero, achicarse y pasarlo por el hueco. Si la persona pasa a un bot, él empuja; si espera que la pasen, la pasa un bot. Los demás la imitan recién cuando ya cruzó alguien así.
import type { Jugador, Mundo } from '../sim/mundo';
import { pulso } from './andar';
import { esChico } from './chicos';
import { pies, Propio } from './comun';
import { ACCION, BAJAR, DER, Equipo, IZQ, T, vivo } from './equipo';
import { va } from './salas';

type Tramo = NonNullable<Propio['antes']>;
/** Dónde esperan, lo que agranda y lo que achica, dónde termina el hueco y hasta dónde se lo lleva. */
const ESPERA = 8 * T, FUERA = 15 * T, DEJA = 18 * T;
/** Pasos quieta para entender que espera que la lleven. */
const PIDE = 90;
export const llevaA = (m: Mundo, j: Jugador) => m.jugadores.find((q) => q.en === j.id);
export const cayo = (m: Mundo) => pies(m.bloques[0] as unknown as Jugador) > 10 * T;
export const paso = (q: Jugador) => q.x > FUERA - 4;
/** El primero que alcanzaría hacia `s`, a la misma altura. */
export const enfrente = (m: Mundo, j: Jugador, s: number) => m.jugadores.filter((q) => q !== j && vivo(q) && !q.en && (q.x - j.x) * s > 0 && Math.abs(q.y + q.h / 2 - j.y - j.h / 2) < 12).sort((a, b) => Math.abs(a.x - j.x) - Math.abs(b.x - j.x))[0];
/** Quiénes esperan que alguien haga fuerza: ya del otro lado, de tamaño normal. */
const fuertes = (m: Mundo) => m.jugadores.filter((q) => vivo(q) && !esChico(q) && (q.en ? paso(m.jugadores.find((p) => p.id === q.en)!) : paso(q)));

export const guardados: Tramo = (m, j, e: Equipo) => {
  if (j.en) {
    const q = m.jugadores.find((p) => p.id === j.en)!;
    // Ya cruzaron y quien lo trae se frenó: sale.
    return q.x > FUERA + 8 && q.piso && (e.esBot(q) ? q.x > DEJA - 6 : e.quieto(q) > 12) ? pulso(m, BAJAR) : 0;
  }
  if (cayo(m)) return null;
  const b = m.bloques[0], gente = e.gente(m), llevo = llevaA(m, j), hay = fuertes(m);
  if (llevo) return va(m, j, e, DEJA);
  if (paso(j)) {
    if (j.tiro) return 0;
    if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
    // Quedó arriba de la caja, o está por caerle encima: se baja para atrás.
    if (pies(j) < b.y + b.h && j.x + j.w > b.x - (j.piso ? 0 : 14)) return IZQ;
    // Los chicos no hacen fuerza: dejan el lugar pegado a la caja.
    if (esChico(j)) return e.pasar(m, j, FUERA + 6 + 9 * e.suyos(m).filter((q) => paso(q) && esChico(q) && q.x < j.x).length);
    const k = hay.filter((q) => !q.en && q !== j && q.x > j.x && q.x < b.x).length, x = b.x - j.w - k * (j.w + 1), persona = gente.some((q) => paso(q) && (!esChico(q) ? q.x + q.w >= b.x - 3 && e.teclas(q.id) & DER : e.quieto(q) > 20 || q.x > DEJA));
    if (j.x > b.x - j.w + 2) return e.pasar(m, j, b.x - j.w - 20);
    return Math.abs(j.x - x) > 14 ? e.pasar(m, j, x) : persona && hay.length >= b.pide ? DER : x - j.x > 3 ? DER : 0;
  }
  if (j.tiro) return 0;
  // Se achicó de este lado: vuelve a pasar por lo que agranda.
  if (esChico(j)) return e.pasar(m, j, ESPERA);
  const aca = e.suyos(m).filter((q) => !paso(q) && !esChico(q) && !q.en && !q.tiro && !llevaA(m, q));
  const pide = gente.find((q) => !paso(q) && !q.en && q.piso && !esChico(q) && e.mano && e.quieto(q) > PIDE && q.x > 5 * T && aca.every((p) => p.x < q.x));
  const quieren = hay.length && !hay.some((q) => q.en) && hay.length < b.pide && !m.jugadores.some((q) => vivo(q) && !paso(q) && llevaA(m, q));
  const lleva1 = (q: Jugador) => (j.piso && e.sobre(m, j) ? e.despejar(m, j) : enfrente(m, j, Math.sign(q.x - j.x) || 1) !== q || Math.abs(q.x - j.x) > 6 * T ? e.pasar(m, j, q.x - 16 * (Math.sign(q.x - j.x) || 1)) : j.dir !== Math.sign(q.x - j.x) ? (q.x > j.x ? DER : IZQ) : j.piso && q.piso ? pulso(m, ACCION) : 0);
  if (pide && !m.jugadores.some((q) => llevaA(m, q)) && e.toma('lleva', j, [...aca].sort((p, q) => q.x - p.x))) return lleva1(pide);
  if (!pide && quieren && aca.length > 1) {
    const [uno, dos] = [...aca].sort((p, q) => q.x - p.x || p.id - q.id);
    if (j === uno) return lleva1(dos);
    if (j === dos) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : 0;
  }
  // Sobre el piso fino no lo alcanzan: baja.
  if (j.piso && pies(j) < 10 * T && !e.ocupados.has(j.id)) return e.sobre(m, j) ? e.despejar(m, j) : pulso(m, BAJAR);
  // En fila antes de lo que achica, a mano de quien ya cruzó.
  return e.seguir(m, j, 0, ESPERA, ESPERA);
};
