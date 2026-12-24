// "Botas y cuerda": quien tiene las botas cruza primero; los demás, de a uno, se tiran atrás del que tienen atado y los suben caminando.
import type { Jugador, Mundo } from '../sim/mundo';
import { pasar, pulso } from './andar';
import { pies, Propio } from './comun';
import { BAJAR, DER, IZQ, SALTAR, T, vivo } from './equipo';

type Tramo = NonNullable<Propio['antes']>;
/** Las tres orillas, de dónde a dónde. */
const ORILLAS: [number, number][] = [[0, 10 * T], [14 * T, 25 * T], [29 * T, 38 * T]];
export const orilla = (q: Jugador): number => (q.x + q.w / 2 < 12 * T ? 0 : q.x + q.w / 2 < 27 * T ? 1 : 2);
export const enPozo = (q: Jugador) => vivo(q) && !q.piso && ORILLAS.every(([a, b]) => q.x >= b || q.x + q.w <= a);
/** Colgado o cayendo. */
export const cuelga = (q: Jugador) => vivo(q) && (q.cuelga || (!q.piso && pies(q) > 9 * T + 3));
/** Se cayó: cuenta hasta que vuelve a hacer pie, que asomando todavía le falta el último tirón. */
const caidos = new WeakSet<Jugador>();
const colgo = (q: Jugador): boolean => { if (cuelga(q)) caidos.add(q); else if (q.piso) caidos.delete(q); return caidos.has(q) && vivo(q); };
/** Quién va primero: la que tiene las botas o, si no las tiene nadie, la primera de la cuerda. */
export const punta = (m: Mundo): number => Math.max(0, m.jugadores.findIndex((q) => m.poder(q) === 'salto'));
/** El que tiene atado del lado de la punta, y el del otro. */
export const vecinos = (m: Mundo, j: Jugador): [Jugador | undefined, Jugador | undefined] => {
  const i = m.jugadores.indexOf(j), k = punta(m), s = i > k ? -1 : 1;
  return i === k ? [undefined, m.jugadores[i + 1] ?? m.jugadores[i - 1]] : [m.jugadores[i + s], m.jugadores[i - s]];
};
/** Al que cuelga lo sube caminando para el otro lado el que va adelante de él; los que están atrás de ese le hacen lugar. */
export const tirar = (m: Mundo, j: Jugador): number | null => {
  // Al que viene atrás lo ayuda aunque todavía esté en el aire: si aflojara al asomar, se volvería a caer.
  const k = punta(m), c = m.jugadores.find((q, i) => (i === k ? colgo(q) : enPozo(q)));
  if (!c || c === j || !j.piso) return null;
  const [g, n] = vecinos(m, c), p = g && g.piso ? g : n && n.piso ? n : undefined;
  if (!p || orilla(p) !== orilla(j)) return null;
  const s = p.x > c.x ? 1 : -1, [a, b] = ORILLAS[orilla(j)];
  // Se corren los que ya tienen a alguien pegado.
  if (p !== j && !m.jugadores.some((q) => q !== j && vivo(q) && q.piso && (j.x - q.x) * s > 0 && Math.abs(j.x - q.x) < 19 && (q.x - p.x) * s >= 0)) return (j.x - p.x) * s > 0 && Math.abs(j.x - p.x) < 9 * T ? 0 : null;
  // La fila llegó a la pared y no alcanza: el anteúltimo se sube al último, que hace lugar.
  const fila = m.jugadores.filter((q) => vivo(q) && q.piso && pies(q) === 9 * T && (q.x - p.x) * s >= 0).sort((q, r) => (r.x - q.x) * s);
  if (orilla(j) === 2 && fila.length > 2 && fila[1] === j && j !== p && fila[0].x + fila[0].w > b - 3 && Math.abs(fila[fila.length - 1].x - fila[0].x) < fila.length * 13) return DER | pulso(m, SALTAR);
  // Contra la pared, o al borde de otro pozo, no hay más lugar.
  return (s > 0 ? j.x + j.w > b - 3 : j.x < a + 3) ? 0 : s > 0 ? DER : IZQ;
};
/** Cerca del borde va caminando: `pasar` saltaría antes de llegar. */
export const caminar = (m: Mundo, j: Jugador, x: number): number => (Math.abs(x - j.x) < 3 ? 0 : Math.abs(x - j.x) > 30 ? pasar(m, j, x) : x > j.x ? DER : IZQ);
/** Hacia dónde se tiró cada uno. */
const salto = new WeakMap<Jugador, number>();
/** Se tira hacia `s` desde el borde, cuando el que viene atrás está a mano. */
export const tirarse = (m: Mundo, j: Jugador, s: number, sostiene = 0): number => {
  const [a, b] = ORILLAS[orilla(j)], x = s > 0 ? b - 2 : a - 10, va = s > 0 ? DER : IZQ, n = vecinos(m, j)[1];
  if (!j.piso) return va | sostiene;
  // Antes del borde espera al que viene atrás.
  if (n && orilla(n) === orilla(j) && Math.abs(n.x - j.x) > 17 && (x - j.x) * s < 10) return 0;
  if ((x - j.x) * s > 0) return caminar(m, j, x + 3 * s);
  salto.set(j, s);
  return va | pulso(m, SALTAR);
};
/** El que no va primero. */
export const enSoga = (m: Mundo, j: Jugador): number => {
  const [g, n] = vecinos(m, j), sube = tirar(m, j);
  if (j.cuelga) return 0;
  if (sube !== null) return sube;
  const s0 = salto.get(j);
  if (!j.piso && s0) return s0 > 0 ? DER : IZQ;
  salto.delete(j);
  if (!g) return 0;
  const aca = orilla(j), alla = orilla(g), [a, b] = ORILLAS[aca], s = alla > aca ? 1 : -1;
  // Está saltando el de adelante: hasta el borde, para que la soga le alcance.
  if (enPozo(g)) { const x = Math.abs(g.x - a) < Math.abs(g.x - b) ? a - 5 : b - 7; return caminar(m, j, x); }
  if (alla !== aca) {
    // De a uno: el de adelante ya hizo pie y no hay nadie en el aire.
    if (g.piso && !m.jugadores.some((q) => q !== j && vivo(q) && enPozo(q))) return tirarse(m, j, s);
    return 0;
  }
  // Falta que cruce el que viene atrás: lo espera cerca del borde.
  if (n && orilla(n) !== aca) { const x = orilla(n) > aca ? b - 20 : a + 8; return caminar(m, j, x); }
  // El de atrás tiene la soga tirante y así no puede saltar por encima de nadie: afloja.
  if (n && j.piso && Math.abs(n.x - j.x) > 4.3 * T && g.piso) return n.x > j.x ? DER : IZQ;
  // La sigue de cerca, siempre por atrás si está por saltar, y sin pisar las botas ni tapar los bordes.
  const libres = m.poderes.some((p) => !p.de && p.x > a && p.x < b) && aca === 1 ? 16.4 * T : 0, borde = g.x > b - 2.5 * T ? 1 : g.x < a + 2.5 * T && a ? -1 : 0;
  const lado = borde ? -borde : j.x > g.x ? 1 : -1, lejos = Math.abs(g.x - j.x);
  if (j.piso && !m.jugadores.some((q) => q !== j && vivo(q) && pies(j) === q.y && Math.abs(q.x - j.x) < 12)) {
    if (borde ? (j.x - g.x) * lado > 0 && lejos < 16 : lejos < 2 * T && j.x > Math.max(libres, a && a + 2 * T) && j.x < b - 2 * T) return 0;
  }
  const x = Math.max(libres, a, Math.min(b - j.w, g.x + lado * 13));
  return caminar(m, j, x);
};
/** Tiene la lámpara de este lado y no es quien está subiendo a otro. */
export const llevaAlPortal = (m: Mundo, j: Jugador): boolean => {
  const n = vecinos(m, j)[1];
  return m.farol.de === j.id && orilla(j) === 2 && !m.abierto && (!n || !vivo(n) || (orilla(n) === 2 && n.piso)) && Math.abs(j.x - m.portal.x - 2) > 4;
};
export const botasYCuerda: Tramo = (m, j, e) => {
  if (orilla(j) === 2 && m.jugadores.every((q) => !vivo(q) || (orilla(q) === 2 && !enPozo(q)))) {
    // Se juntan en el portal: la lámpara pasa de mano en mano hasta quien llegó.
    const x = m.portal.x + 2;
    return m.abierto || !e.gente(m).some((q) => Math.abs(q.x - x) < 3 * T) || Math.abs(j.x - x) < 10 ? null : j.piso && e.sobre(m, j) && Math.abs(j.x - x) > 2 * T ? e.despejar(m, j) : pasar(m, j, x);
  }
  // Ya no sostiene a nadie: entra al portal y hace lugar.
  if (m.abierto && orilla(j) === 2 && j.piso && vecinos(m, j).every((q) => !q || !vivo(q) || (orilla(q) === 2 && q.piso))) return null;
  // Todavía falta alguien y ya no hay lugar para tirar: quien tiene la lámpara abre, que los que entran hacen lugar.
  if (llevaAlPortal(m, j) && e.gente(m).some((q) => orilla(q) === 2)) return pasar(m, j, m.portal.x + 2);
  // Las botas son de una persona.
  if (m.poder(j)) return j.piso ? pulso(m, BAJAR) : 0;
  if (!e.gente(m).length && !m.abierto) return 0;
  // Nadie tomó las botas: en fila para el lado del portal, cada uno en su lugar, mientras la soga alcance.
  if (!m.jugadores.some((q) => m.poder(q)) && m.farol.de < 0 && orilla(j) === 1) {
    const [g] = vecinos(m, j), x = Math.min(23.3 * T - (m.jugadores.length - 1 - m.jugadores.indexOf(j)) * 13, 17.2 * T + m.jugadores.indexOf(j) * 20);
    if (!g || Math.abs(g.x - j.x) < 4 * T) return j.piso && e.sobre(m, j) ? e.despejar(m, j)
      // Con otro en el medio alcanza con quedar al lado.
      : Math.abs(x - j.x) < 6 || (Math.abs(x - j.x) < 2 * T && m.jugadores.some((q) => q !== j && vivo(q) && (q.x - j.x) * (x - j.x) > 0 && Math.abs(q.x - j.x) < 17)) ? 0 : pasar(m, j, x);
  }
  return enSoga(m, j);
};
