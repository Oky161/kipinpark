// "Atados y empujados": la fila atada sigue a la persona. Los pozos tienen fondo, con espinas, así que los saltan como si no lo tuvieran, y suben a la plataforma recién cuando ella está arriba.
import type { Jugador, Mundo } from '../sim/mundo';
import { ANCHO_VISTA } from '../sim/constantes';
import { pulso } from './andar';
import { pies, Propio } from './comun';
import { enCordada, enTira } from './cuerda';
import { DER, IZQ, SALTAR, T, vivo } from './equipo';

type Tramo = NonNullable<Propio['antes']>;
/** ¿Hay piso a la altura del camino? */
export const camino = (m: Mundo, x: number): boolean => {
  const fila = Math.floor(m.inicio.y / T) + 1;
  return m.nivel.mapa[fila][Math.floor(x / T)] === '#' || m.puentes.some((p) => p.firme && x >= p.x && x < p.x + p.w) || m.plataformas.some((p) => x >= p.x && x < p.x + p.w);
};
const sigue = enCordada(22);
/** ¿El salto entra en el cuadro? El borde de la cámara lo frenaría en el aire. */
export const seVe = (m: Mundo, j: Jugador): boolean => j.x + 4.5 * T < m.camara() + ANCHO_VISTA;
/** Los que quedaron colgando, hasta que vuelven a hacer pie arriba: cerca del borde, por momentos no cuelgan. */
const cayeron = new WeakSet<Jugador>();
/** A quién hay que subir. */
export const colgando = (m: Mundo, suelo: number): Jugador | undefined => {
  for (const q of m.jugadores) if (q.cuelga) cayeron.add(q); else if (q.piso || !vivo(q)) cayeron.delete(q);
  return m.jugadores.find((q) => vivo(q) && (cayeron.has(q) || (!q.piso && pies(q) > suelo + 4 && m.puentes.every((p) => p.firme))));
};
/** Tiran de un solo lado: del de adelante, si ya hizo pie; si no, del de atrás. Los del otro lado aflojan. */
export const tirar = (m: Mundo, j: Jugador, cae: Jugador, esBot: (q: Jugador) => boolean): number => {
  const [q] = enTira(m, cae, esBot), adelante = !!q && vivo(q) && q.piso && q.x > cae.x;
  return adelante ? (camino(m, j.x + j.w + 3) ? DER : 0) : camino(m, j.x - 3) ? IZQ : 0;
};
/** La plataforma espera poco: cuando la persona está en la orilla se aprietan, y cuando sube, suben todos juntos. `null` si no es el momento. */
export const aBordo = (m: Mundo, j: Jugador, sube: Jugador, esBot: (q: Jugador) => boolean): number | null => {
  const [p] = m.plataformas, orilla = Math.floor(p.x / T), i = (() => { let k = 0; for (let [q] = enTira(m, j, esBot); q && k < 8; [q] = enTira(m, q, esBot)) k++; return k; })(), va = (x: number, margen: number) => (Math.abs(j.x - x) <= margen ? 0 : j.x < x ? DER : IZQ);
  const punta = p.x + p.w, arriba = sube.x + sube.w > p.x && sube.x < punta && pies(sube) <= p.y;
  if (!j.piso || pies(j) > p.y || j.x > punta) return null;
  // Ella ya bajó del otro lado: bajan todos juntos, antes de que vuelva.
  if (sube.x > 64.5 * T && j.x + j.w > p.x) return camino(m, j.x + j.w + 3) ? DER : 65 * T - j.x - j.w < 2.5 * T && pulso(m, SALTAR) ? DER | SALTAR : 0;
  if (orilla > 57) return null;
  if (!arriba) return sube.x > 48 * T && sube.x < 50 * T && j.x > 44 * T ? va(50 * T - 14 - i * 13, 2) : null;
  if (camino(m, j.x + j.w + 3) || j.x > p.x) return va(punta - 14 - i * 13, 2);
  // Ya salió: la alcanza de un salto o la espera.
  return p.x - j.x - j.w < 2 * T && pulso(m, SALTAR) ? DER | SALTAR : 0;
};

export const empujados: Tramo = (m, j, e) => {
  const suelo = (Math.floor(m.inicio.y / T) + 1) * T, esBot = (q: Jugador) => e.esBot(q), [guia, atras] = enTira(m, j, esBot);
  if (colgando(m, suelo) === j) return 0;
  // Quedó abajo: con el puente puesto, se descuelga del lado por el que lo pueden subir.
  if (j.piso && pies(j) > suelo + 4) return m.puentes.every((p) => p.firme) ? IZQ : 0;
  if (!guia || !vivo(guia)) return sigue(m, j, e);
  const falta = guia.x - j.x, borde = !camino(m, j.x + 8);
  if (!j.piso) return pies(j) <= suelo + 4 && [0, j.w].some((d) => !camino(m, j.x + d)) && j.vy > -9 && falta > 0 ? DER : sigue(m, j, e);
  // Suben entre todos, caminando para el otro lado y sin saltar: quien salta no sostiene a nadie.
  const cae = colgando(m, suelo);
  if (cae) return tirar(m, j, cae, esBot);
  // Uno se está cayendo: todavía no se sabe para qué lado tirar.
  if (m.jugadores.some((q) => vivo(q) && !q.piso && q.vy > 0 && pies(q) > suelo - 3 && !camino(m, q.x) && !camino(m, q.x + q.w))) return 0;
  const [persona] = e.gente(m).sort((p, q) => q.x - p.x), bordo = persona && aBordo(m, j, persona, esBot);
  if (bordo !== null) return bordo;
  // Quedó adelante de la persona, tapándole la salida: vuelve atrás por arriba.
  if (persona && j.x > persona.x + 8 && persona.x > 33 * T && falta < 0 && guia.piso && pies(guia) <= suelo && !e.sobre(m, j)) return e.pasar(m, j, guia.x - 2 * T);
  // La persona bajó al pozo: la espera en el borde, que es de donde la va a subir.
  if (pies(guia) > suelo + 4 && falta < 5 * T) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : 0;
  if (borde && falta > 0) {
    // Cruza cuando el de adelante hizo pie del otro lado, y el de atrás está a mano.
    const llego = guia.piso && guia.x > j.x + 1.5 * T && camino(m, guia.x + 6) && pies(guia) <= suelo && seVe(m, j), suelto = !atras || !vivo(atras) || j.x - atras.x < 44;
    return llego && suelto && e.sobre(m, j) === undefined && pulso(m, SALTAR) ? DER | SALTAR : 0;
  }
  return sigue(m, j, e);
};
