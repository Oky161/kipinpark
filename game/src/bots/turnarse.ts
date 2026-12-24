// "El casco no cruza": un par de botas para que crucen todos, de a uno. La idea del casco es de la persona: ella toca el banderín, vuelve y se tira al pozo con él puesto. Los bots cruzan cuando a ella ya no le hacen falta las botas.
import type { Jugador, Mundo } from '../sim/mundo';
import { pulso } from './andar';
import { huecos, pies, Propio } from './comun';
import { BAJAR, DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';
import { turno, va } from './salas';

type Tramo = NonNullable<Propio['antes']>;
/** El borde de acá, el de enfrente y la fila de cada piso. */
const BORDE = 13 * T, OTRO = 15 * T, ESPERA = 8 * T;
export const cruzo = (q: Jugador) => q.x > OTRO - 12 && pies(q) <= 8 * T;
export const lasBotas = (m: Mundo) => m.poderes.find((p) => p.da === 'salto')!;
/** Quiénes necesitan todavía las botas para cruzar. A quien ya tocó el banderín le alcanza con caerse. */
export const esperanBotas = (m: Mundo, j: Jugador) => m.jugadores.filter((q) => q !== j && !q.dentro && !cruzo(q) && q.posta < 0);
/** Con las botas puestas: salta el pozo hacia `s` y, si alguien más las espera, las suelta en el aire para que vuelvan a su lugar. */
export const conSalto = (m: Mundo, j: Jugador, s: 1 | -1, suelta: boolean): number =>
  s < 0 ? IZQ | (j.piso && j.x < OTRO + 3 ? pulso(m, SALTAR) : j.piso ? 0 : SALTAR)
    : suelta && !j.piso && j.x > BORDE + 4 ? DER | pulso(m, BAJAR) : DER | (j.piso && j.x + j.w > BORDE - 6 ? pulso(m, SALTAR) : j.piso ? 0 : SALTAR);

export const deAUnoConBotas: Tramo = (m, j, e: Equipo) => {
  const p = lasBotas(m), gente = e.gente(m), suyos = e.suyos(m), espera = esperanBotas(m, j), mias = m.poder(j) === 'salto';
  // El casco es de la persona: si lo levantó sin querer, lo deja donde estaba. Con la pared ya rota no le hace falta a nadie.
  if (m.poder(j) === 'romper' && !(cruzo(j) && !m.grietas.length)) return j.piso ? pulso(m, BAJAR) : 0;
  if (cruzo(j)) {
    // Se quedó con las botas y falta alguien: se tira con ellas y las suelta, que así vuelven a su lugar.
    if (mias && espera.length) return j.piso ? e.pasar(m, j, OTRO - 30) & ~SALTAR : pulso(m, BAJAR);
    if (!m.grietas.length) return null;
    // Adelante va quien rompe.
    const orden = turno(j, suyos.filter(cruzo), 1e6), x = huecos(OTRO, 19.2 * T, j.w, [])[orden] ?? OTRO + 2;
    return j.piso && e.sobre(m, j) ? e.despejar(m, j) : Math.abs(j.x - x) < 5 ? 0 : e.pasar(m, j, x);
  }
  if (mias) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : j.piso && j.x < BORDE - 24 ? e.pasar(m, j, BORDE - 12) : conSalto(m, j, 1, espera.length > 0);
  if (!j.piso && j.x + j.w > BORDE + 2) return DER;
  // Ya tocó el banderín y quedó de este lado: con caerse alcanza.
  if (j.posta >= 0) return DER;
  // Primero, las personas; después, de a uno.
  const libre = !p.de && p.x < BORDE && gente.every((q) => q.posta >= 0) && !m.jugadores.some((q) => q.muerto && !e.esBot(q) && q.posta < 0);
  const aca = suyos.filter((q) => vivo(q) && !cruzo(q));
  if (libre && e.toma('botas', j, aca.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)))) return va(m, j, e, p.x);
  return e.seguir(m, j, 0, ESPERA, ESPERA);
};
