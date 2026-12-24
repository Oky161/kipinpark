// "Techo a ciegas": se dan vuelta todos a la vez, donde hay piso y techo, y entran de a pocos. Da vuelta siempre la persona; los bots se ponen a salvo cerca de ella, y en las dos compuertas hacen el papel que ella deja libre.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia } from './andar';
import { comun, previa, Propio } from './comun';
import { DER, IZQ, Juega, T, vivo } from './equipo';
import { enX } from './salas';
import { colgado } from './techo';

type Tramo = NonNullable<Propio['antes']>;
/** Dónde se dan vuelta: para dónde caen los que llegan caminando, y entre qué casillas hay piso y techo. */
const LUGARES: [1 | -1, number, number][] = [[1, 14, 21], [-1, 26, 34], [1, 38, 40], [-1, 44, 46], [1, 50, 52], [-1, 56, 58]];
/** ¿Tiene donde caer, para arriba y para abajo? */
export const aSalvo = (m: Mundo, q: Jugador): boolean => [2, 10].some((d) => { const c = Math.floor((q.x + d) / T); return m.nivel.mapa[3][c] === '#' && m.nivel.mapa[9][c] === '#'; });
/** Las dos compuertas: el botón que las sostiene, dónde espera quien lo soltó y dónde se juntan los que pasaron. */
export const PUERTAS = [{ s: 1, puerta: 0, espera: 75, de: 78, a: 84 }, { s: -1, puerta: 1, espera: 101, de: 104, a: 111 }] as const;
/** El que la sostiene y el que la abre para siempre. */
export const botones = (m: Mundo, k: 0 | 1) => { const canal = m.compuertas[k].canal, suyos = m.botones.filter((b) => b.canal === canal).sort((p, q) => p.x - q.x); return { sostiene: suyos[0], fija: suyos[1] }; };
/** Los lugares de una fila que va para atrás desde `x`, salteando los ocupados. En píxeles. */
const fila = (x: number, hasta: number, fijas: number[]): number[] => {
  const xs: number[] = [];
  while (x >= hasta && xs.length < 8) {
    const f = fijas.filter((q) => Math.abs(q - x) < 13);
    if (f.length) x = Math.min(x - 1, ...f.map((q) => q - 13)); else { xs.push(x); x -= 13; }
  }
  return xs;
};
/** Los que entran entre dos casillas, del más lejano al más cercano. */
export const sitios = (de: number, a: number, fijas: number[] = []): number[] => fila(a * T - 12, de * T - 9, fijas);
/** Parado sobre otro, en el piso o en el techo. */
export const arriba = (j: Jugador): boolean => j.piso && (j.s > 0 ? j.y + j.h < 9 * T - 3 : j.y > 4 * T + 3);
/** Dónde le toca darse vuelta, y dónde espera si ahí no entra. */
export const leToca = (j: Jugador) => { const k = LUGARES.findIndex(([s, , a]) => s === j.s && j.x < a * T); return k < 0 ? null : { es: LUGARES[k], antes: LUGARES[k - 1] }; };
/** Hacia dónde iba cada uno y de qué lado, para seguir en el aire si saltó a otro. */
const iban = new WeakMap<Jugador, { x: number; s: number; t: number }>();
export const camina = (m: Mundo, j: Jugador, x: number, margen = 1): number => {
  if (Math.abs(j.x - x) <= margen) { iban.delete(j); return 0; }
  iban.set(j, { x, s: j.s, t: m.tick });
  // Dos que van uno para cada lado saltarían a la vez, sin fin: salta uno solo.
  const s = x > j.x ? 1 : -1, frente = m.jugadores.some((q) => { const v = iban.get(q); return q.id < j.id && v && m.tick - v.t < 45 && v.s === j.s && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 20 && (v.x - q.x) * s < -1; });
  return frente && j.piso ? 0 : colgado(m, j, x);
};

const puerta = (k: 0 | 1): Tramo => (m, j, e) => {
  const { espera, de, a, s } = PUERTAS[k], d = m.compuertas[k], { sostiene: b } = botones(m, k), gente = e.gente(m).filter((q) => q.s === s), clave = `puerta${k}`;
  const paso = (q: Jugador) => q.x >= de * T - 10;
  const alFondo = () => {
    const quienes = e.suyos(m).filter((q) => q.s === s && q.id !== e.tareas.get(clave)).sort((p, q) => q.x - p.x || p.id - q.id);
    return camina(m, j, sitios(de, a, gente.filter((q) => paso(q)).map((q) => q.x))[quienes.indexOf(j)] ?? de * T);
  };
  const sola = botones(m, k).fija.activo;
  if (sola) { e.tareas.delete(clave); return k ? null : alFondo(); }
  if (paso(j)) return alFondo();
  const ahi = gente.some((q) => q.piso && !arriba(q) && enX(q, b) && e.quieto(q) > 8), resto = (yo: Jugador) => m.jugadores.every((q) => q === yo || (vivo(q) && paso(q)));
  if (ahi) e.tareas.set(`suya${k}`, 0);
  // La sostuvo una persona y la soltó cuando ya habían pasado todos: se queda ella.
  const suya = ahi || (e.tareas.has(`suya${k}`) && gente.some((q) => !paso(q) && resto(q))), pasa = gente.some((q) => q.x > b.x + b.w + 2);
  if (!suya && !pasa) {
    // Se juntan antes del botón, sin pasarse de la persona.
    const x = fila(Math.min(b.x - 20, ...gente.map((q) => q.x + 40)), 0, gente.map((q) => q.x))[e.suyos(m).filter((q) => q.s === s && !paso(q)).sort((p, q) => q.x - p.x || p.id - q.id).indexOf(j)];
    return x > j.x || x < j.x - 40 ? camina(m, j, x) : 0;
  }
  if (suya) e.tareas.delete(clave);
  else if (e.toma(clave, j, e.suyos(m).filter((q) => q.s === s && !paso(q)).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x)))) return resto(j) ? camina(m, j, espera * T) : camina(m, j, b.x + 4, 5);
  return d.abierta || j.x > d.x - 14 ? alFondo() : camina(m, j, d.x - 16 - e.suyos(m).filter((q) => q.s === s && !paso(q) && q.id !== e.tareas.get(clave) && q.x > j.x).length * 13);
};

const juntosALaPersona: Tramo = (m, j, e) => {
  const fijas = botones(m, 0).fija.activo, gente = e.gente(m), toca = leToca(j);
  if (j.piso && j.s > 0 && e.sobre(m, j)) return e.despejar(m, j);
  // En el aire sigue solo si venía saltando a otro: dándose vuelta o volviendo a caer, no.
  const iba = iban.get(j);
  if (!j.piso) return iba && iba.s === j.s && m.tick - iba.t < 45 ? hacia(j, iba.x) : 0;
  iban.delete(j);
  if (toca) {
    const { es: [s, de, a], antes } = toca, adelante = gente.some((q) => q.x > de * T - 10 && (q.s === s || q.x > a * T));
    if (!adelante) return de === 14 ? e.seguir(m, j, 0, a * T - 20, Math.min(previa(m), a * T - 20)) : 0;
    // Primero las personas; de los bots, los que están más cerca. Los que no entran se quedan donde estaban.
    const van = e.suyos(m).filter((q) => q.s === s && leToca(q)?.es === toca.es).sort((p, q) => q.x - p.x || p.id - q.id), suyas = gente.filter((q) => q.s === s && leToca(q)?.es === toca.es);
    // El de adelante es para ella, que llega última.
    const punta = a * T - 12, libres = sitios(de, a, [...(suyas.some((q) => q.x > punta - 13) ? [] : [punta]), ...suyas.filter((q) => q.x > de * T - 10).map((q) => q.x)]), faltan = Math.max(0, suyas.filter((q) => q.x <= de * T - 10).length - 1), k = van.indexOf(j);
    if (k < libres.length - faltan) return camina(m, j, libres[k]);
    return antes && !aSalvo(m, j) ? camina(m, j, sitios(antes[1], antes[2], m.jugadores.filter((q) => q !== j && q.s === s).map((q) => q.x))[0] ?? j.x) : 0;
  }
  if (j.s > 0) {
    if (j.x < 84 * T) return puerta(0)(m, j, e);
    if (j.x < 97 * T) {
      const { fija } = botones(m, 0);
      // El que abre para siempre lo aprieta la persona; si se quedó del otro lado, un bot.
      return !fijas && !gente.some((q) => q.x > 86 * T) && e.toma('fija', j, e.suyos(m).filter((q) => q.x > 86 * T).sort((p, q) => Math.abs(p.x - fija.x) - Math.abs(q.x - fija.x))) ? camina(m, j, fija.x) : 0;
    }
    const { fija } = botones(m, 1);
    if (fija.activo) return null;
    if (j.x < 103 * T) return 0;
    return gente.some((q) => q.x > 103 * T) ? e.seguir(m, j, 104 * T, fija.x - 8) : e.toma('ultima', j, e.suyos(m).filter((q) => q.x > 103 * T).sort((p, q) => q.x - p.x)) ? camina(m, j, fija.x) : 0;
  }
  if (j.x < 74 * T) return 0;
  if (!fijas) {
    if (j.x < 77.3 * T || !gente.some((q) => q.s < 0 && (q.x > 86 * T || q.x < 77.3 * T))) return 0;
    const van = e.suyos(m).filter((q) => q.s < 0 && q.x >= 77.3 * T).sort((p, q) => q.x - p.x || p.id - q.id);
    return camina(m, j, sitios(88, 96, gente.filter((q) => q.x > 86 * T).map((q) => q.x))[van.indexOf(j)] ?? 88 * T);
  }
  return puerta(1)(m, j, e);
};

const suelto = comun();
/** No vuelve a buscar los banderines que pasó por el techo: trabaría a los que van para el otro lado. */
export const aCiegas: Juega = (m, j, e) => {
  const pide = juntosALaPersona(m, j, e) ?? suelto(m, j, e);
  // En el techo, quien quedó arriba de otro se corre.
  return j.s < 0 && arriba(j) && !(pide & (IZQ | DER)) ? IZQ : pide;
};
