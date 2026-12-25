// Lo común de los niveles con soga de "Clásicos": el lugar de cada uno en la fila, no quedar tirante y el relevo para subir.
import type { Jugador, Mundo } from '../../sim/mundo';
import { hacia, lleva, montar, pasar, pulso } from '../andar';
import { DER, IZQ, SALTAR, T } from '../equipo';
import { andar, bajar, cerca, encimaDe, encimaDeAlguien, pies, salta, sube, va, vivos } from './comun';

// ---------- Con soga: cada uno tiene su lugar en la fila ----------
/** Qué punta de la soga va adelante: la que está más a la derecha. Se decide una vez, antes de colgarse. */
export const puntas = new WeakMap<Mundo, boolean>();
/** De la punta de adelante hacia atrás, y el lugar de `j`. `fijo`: ya no se elige de nuevo. */
export function atadosEnFila(m: Mundo, j: Jugador, fijo: boolean): { fila: Jugador[]; p: number } {
  const van = vivos(m), ultima = puntas.get(m);
  const ahora = fijo && ultima !== undefined ? ultima : van[van.length - 1].x >= van[0].x;
  puntas.set(m, ahora);
  const fila = ahora ? [...van].reverse() : van;
  return { fila, p: fila.indexOf(j) };
}
export const lejosDe = (a: Jugador, b: Jugador) => Math.hypot(a.x - b.x, pies(a) - pies(b));
/** Camina atrás del que tiene adelante, hacia `s`, sin dejar atrás al que viene. El primero va a `x`. */
export function enSoga(m: Mundo, j: Jugador, fila: Jugador[], p: number, x: number, s: 1 | -1 = 1, tope = 1e6): number {
  const a = fila[p - 1], b = fila[p + 1], largo = m.reglas.cuerda! * T, meta = Math.min(tope, a ? a.x - s * 16 : x);
  if (!j.piso) return hacia(j, meta);
  // Quedó adelante de quien tendría que ir primero: lo espera. Si la soga no le da para saltarlo, vuelve él.
  const tapo = fila.find((q, i) => i > 0 && i < p && q.piso && pies(q) === pies(j) && (j.x - q.x) * s > 0 && (j.x - q.x) * s < 20 && lejosDe(q, fila[i - 1]) > largo - 6);
  if (tapo && !lleva(m, j)) return pasar(m, j, tapo.x - s * 24);
  if ((meta - j.x) * s < 3) return encimaDeAlguien(m, j) && (meta - j.x) * s > -40 ? bajar(-s) : 0;
  if (b && (j.x - b.x) * s > 0 && lejosDe(j, b) > largo - 8) return 0;
  // El de atrás tiene a otro adelante y la soga no lo deja saltarlo: le afloja.
  // Con el que viene atrás en la cabeza, lo lleva.
  if (s < 0 && b && encimaDe(b, j)) return IZQ;
  const suelta = aflojar(m, j, b, s);
  if (suelta !== null) return suelta;
  // Se le adelantó el que viene atrás: lo salta para recuperar el lugar.
  if (b && (b.x - j.x) * s > 0 && (b.x - j.x) * s < 20 && !encimaDe(b, j)) return pasar(m, j, meta);
  return andar(m, j, meta, 3);
}
/** ¿Tiene `q` a otro pegado adelante, a su altura? */
export const tapado = (m: Mundo, q: Jugador, s: number) => vivos(m).some((o) => o !== q && o.piso && pies(o) === pies(q) && (o.x - q.x) * s > 0 && (o.x - q.x) * s < 20);
const aflojando = new WeakSet<Jugador>();
/** Le da soga al de atrás mientras tenga a otro adelante; `null`, si no hace falta. */
export function aflojar(m: Mundo, j: Jugador, b: Jugador | undefined, s: number): number | null {
  const largo = m.reglas.cuerda! * T;
  if (!b || !j.piso || !tapado(m, b, s) || (!aflojando.has(j) && (!b.piso || lejosDe(j, b) <= largo - 8))) { aflojando.delete(j); return null; }
  aflojando.add(j);
  return lejosDe(j, b) > largo - 26 ? (s > 0 ? IZQ : DER) : 0;
}
/** Los que vienen haciendo lugar: arrancan cuando falta un paso largo y siguen hasta llegar, para no andar a saltitos. */
const cediendo = new WeakSet<Jugador>();
/** Al que cuelga de él lo sube caminando para el otro lado; los demás le hacen lugar, sin que la soga quede tirante. */
export const ceder = (j: Jugador, atras: Jugador | undefined, cuelga: boolean, tope: number, s: 1 | -1, arranca = 8, aire = 24): number => {
  if (!atras) return 0;
  if (cuelga) return s > 0 ? DER : IZQ;
  const x = s > 0 ? Math.min(tope, atras.x + aire) : Math.max(tope, atras.x - aire);
  const falta = (x - j.x) * s;
  if (falta <= (arranca > 2 ? 0 : 2)) cediendo.delete(j); else if (falta > arranca) cediendo.add(j);
  return cediendo.has(j) ? (s > 0 ? DER : IZQ) : 0;
};
/** Sube a la cabeza del que sigue y desde ahí salta. `espera`: dónde se para mientras; `pie`: dónde se pone el otro, y `borde`, hasta dónde lo lleva después. */
export function relevo(m: Mundo, j: Jugador, fila: Jugador[], p: number, c: number, piso: number, lugares: { espera: number; pie: number; borde: number; salto: number }, sala = false): number {
  const sube = fila[c], base = fila[c + 1], arriba = encimaDe(sube, base) && sube.piso;
  if (j === sube) {
    if (salta.has(j)) { if (!j.piso) return p && j.x > fila[p - 1].x - 14 && j.x > lugares.borde + 6 && pies(fila[p - 1]) < piso ? 0 : DER; salta.delete(j); }
    if (arriba) {
      if (base.x < lugares.borde - 2 || pies(base) > piso) return 0;
      if (j.x < Math.min(base.x + 6, lugares.salto)) return DER;
      salta.add(j);
      return DER | pulso(m, SALTAR);
    }
    if (cerca(base, lugares.pie, 4) && pies(base) === piso) return pies(j) < base.y || !j.piso ? hacia(j, base.x + 2) : montar(m, j, base);
    return j.piso && pies(j) <= piso ? va(m, j, lugares.espera, 2) : pasar(m, j, lugares.espera);
  }
  // De a dos, si la persona viene atrás, el bot va igual a hacerle de escalón.
  if (sala && fila.length === 2 && !arriba && sube.piso && pies(j) === piso && pies(sube) === piso) return va(m, j, lugares.pie, 2);
  // Quedó arriba de alguien: baja a su lugar, si está libre.
  if (j.piso && pies(j) < piso) return hacia(j, fila.some((q, i) => i > c + 1 && pies(q) === piso && Math.abs(q.x - lugares.pie) < 13) ? lugares.espera : lugares.pie, 0);
  // Con alguien en la cabeza lo lleva hasta el borde.
  if (arriba) return j.x < lugares.borde ? DER : 0;
  if (salta.has(sube) && !sube.piso) return 0;
  const suelta = j.x > fila[p + 1]?.x === lugares.espera > lugares.pie ? aflojar(m, j, fila[p + 1], lugares.espera > lugares.pie ? 1 : -1) : null;
  if (suelta !== null) return suelta;
  return cerca(sube, lugares.espera, 6) || pies(sube) <= base.y ? va(m, j, lugares.pie, 2) : pies(j) === piso ? enSoga(m, j, fila, p, lugares.pie, lugares.espera > lugares.pie ? 1 : -1) : 0;
}
