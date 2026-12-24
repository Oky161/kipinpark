// "El casco no cruza": un par de botas para que crucen todos, de a uno. El casco lo pasa la persona, saltando desde los hombros de un bot: el que tiene las botas, que así cruza último sin ayuda.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, pasar, pulso } from './andar';
import { huecos, pies, Propio } from './comun';
import { BAJAR, DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';
import { turno, va } from './salas';

type Tramo = NonNullable<Propio['antes']>;
/** El borde de acá, el de enfrente y la fila de cada piso. */
const BORDE = 13 * T, OTRO = 15 * T, ESPERA = 8 * T;
export const cruzo = (q: Jugador) => q.x > OTRO - 12 && pies(q) <= 8 * T;
export const lasBotas = (m: Mundo) => m.poderes.find((p) => p.da === 'salto')!;
/** Quiénes necesitan todavía las botas para cruzar. */
export const esperanBotas = (m: Mundo, j: Jugador) => m.jugadores.filter((q) => q !== j && !q.dentro && !cruzo(q) && q.posta < 0);
/** Con las botas puestas: salta el pozo hacia `s` y, si alguien más las espera, las suelta en el aire para que vuelvan a su lugar. */
export const conSalto = (m: Mundo, j: Jugador, s: 1 | -1, suelta: boolean): number =>
  s < 0 ? IZQ | (j.piso && j.x < OTRO + 3 ? pulso(m, SALTAR) : j.piso ? 0 : SALTAR)
    : suelta && !j.piso && j.x > BORDE + 4 ? DER | pulso(m, BAJAR) : DER | (j.piso && j.x + j.w > BORDE - 6 ? pulso(m, SALTAR) : j.piso ? 0 : SALTAR);

/** Con el casco puesto: se sube a quien está de escalón en el borde y salta desde ahí. Mientras no haya nadie, espera al lado. */
export const desdeElBorde = (m: Mundo, j: Jugador): number => {
  const pie = m.jugadores.find((q) => q !== j && vivo(q) && q.piso && Math.abs(q.x - BORDE + q.w) <= 2 && pies(q) === 10 * T), arriba = !!pie && pies(j) <= pie.y;
  if (!pie) return j.piso ? pasar(m, j, BORDE - 44) : DER | SALTAR;
  if (arriba) return DER | (!j.piso ? SALTAR : j.x > pie.x + 7 ? pulso(m, SALTAR) : 0);
  if (j.x > pie.x + 6) return j.piso ? IZQ : DER | SALTAR;
  return j.piso ? (j.x < pie.x - 18 ? pasar(m, j, pie.x - 16) : j.x > pie.x - 13 ? IZQ : pulso(m, SALTAR)) : SALTAR | (pies(j) < pie.y + 3 ? DER : 0);
};

export const deAUnoConBotas: Tramo = (m, j, e: Equipo) => {
  const p = lasBotas(m), gente = e.gente(m), suyos = e.suyos(m), espera = esperanBotas(m, j), mias = m.poder(j) === 'salto';
  // El casco es de la persona: si lo levantó sin querer, lo deja donde estaba. Con la pared ya rota no le hace falta a nadie.
  if (m.poder(j) === 'romper' && !(cruzo(j) && !m.grietas.length)) return j.piso ? pulso(m, BAJAR) : 0;
  // Una persona con el casco puesto: el de las botas se planta en el borde, y ella salta desde sus hombros.
  const conCasco = gente.some((q) => m.poder(q) === 'romper' && !cruzo(q)), aca = suyos.filter((q) => vivo(q) && !cruzo(q));
  if (cruzo(j)) {
    // Del otro lado no quedó nadie que le haga de escalón: vuelve uno.
    if (conCasco && !aca.length && e.toma('vuelve', j, suyos.filter(cruzo).sort((a, b) => a.x - b.x))) return conSalto(m, j, -1, false);
    // Se quedó con las botas y falta alguien: se tira con ellas y las suelta, que así vuelven a su lugar.
    if (mias && espera.length) return j.piso ? e.pasar(m, j, OTRO - 30) & ~SALTAR : pulso(m, BAJAR);
    // Hasta que no crucen todos, las botas son para eso.
    if (!m.grietas.length) return espera.length ? e.seguir(m, j, 0, 26 * T, 26 * T) : null;
    // Adelante va quien rompe.
    const orden = turno(j, suyos.filter(cruzo), 1e6), x = huecos(OTRO, 19.2 * T, j.w, [])[orden] ?? OTRO + 2;
    return j.piso && e.sobre(m, j) ? e.despejar(m, j) : Math.abs(j.x - x) < 5 ? 0 : e.pasar(m, j, x);
  }
  if (conCasco && e.toma('escalon', j, [...aca].sort((a, b) => +(m.poder(b) === 'salto') - +(m.poder(a) === 'salto') || Math.abs(a.x - p.x) - Math.abs(b.x - p.x)))) {
    if (m.jugadores.some((q) => e.sobre(m, q) === j)) return 0;
    if (!mias && !p.de && p.x < BORDE) return va(m, j, e, p.x);
    const x = BORDE - j.w;
    // Cerca del pozo camina derecho: buscando el camino, lo saltaría.
    return !j.piso ? hacia(j, x) : Math.abs(j.x - x) <= 1 ? 0 : j.x > x - 20 && !e.sobre(m, j) ? hacia(j, x) : va(m, j, e, x);
  }
  if (mias) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : j.piso && j.x < BORDE - 24 ? e.pasar(m, j, BORDE - 12) : conSalto(m, j, 1, espera.length > 0);
  if (!j.piso && j.x + j.w > BORDE + 2) return DER;
  // Primero, las personas; después, de a uno.
  const libre = !p.de && p.x < BORDE && gente.every(cruzo) && !m.jugadores.some((q) => q.muerto && !e.esBot(q));
  if (libre && e.toma('botas', j, aca.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)))) return va(m, j, e, p.x);
  return e.seguir(m, j, 0, ESPERA, ESPERA);
};
