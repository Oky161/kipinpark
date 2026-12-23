// Lo que se saca del nivel sin armar una partida: cantidades, reparto de teclas, zonas y rampas.
import { ANCHO_VISTA, SOLIDOS, T } from './constantes';
import { ACCION, BAJAR, DER, IZQ, SALTAR } from './teclas';
import type { Caja, Cantidad, Nivel, Rampa, Reglas } from './tipos';

export function escalar(c: Cantidad, n: number): number {
  if (c === 'todos') return n;
  if (c === 'doble') return n * 2;
  if (c === 'mitad') return Math.ceil(n / 2);
  // Los que sobran cuando la mitad hace otra cosa.
  if (c === 'resto') return Math.floor(n / 2);
  if (c === 'cuarto') return Math.ceil(n / 4);
  return Math.min(c, n);
}

/** ¿La tecla Acción hace algo en este nivel? */
export const usaAccion = (r?: Reglas): boolean => !!r?.mano || !!r?.girar;

/** Reparte las teclas de un personaje o un vehículo para todos: parejo, y distinto con cada `azar`. Si sobran jugadores, se repiten. */
export function repartirTeclas(ids: number[], reglas: Reglas, vehiculo: boolean, azar: number): Map<number, number> {
  const mezclar = <V>(xs: V[]): V[] => {
    for (let i = xs.length - 1; i > 0; i--) {
      azar = (Math.imul(azar, 1664525) + 1013904223) >>> 0;
      const k = (azar >>> 8) % (i + 1);
      [xs[i], xs[k]] = [xs[k], xs[i]];
    }
    return xs;
  };
  const otras = [SALTAR, ...(!vehiculo && usaAccion(reglas) ? [ACCION] : []), ...(reglas.encastre ? [BAJAR] : [])];
  // Con menos jugadores que teclas, izquierda y derecha nunca son del mismo. En el vehículo, quien frena salta.
  const teclas = ids.length > otras.length + 2 ? mezclar([IZQ, DER, ...otras]) : [...(vehiculo ? [IZQ, DER] : mezclar([IZQ, DER])), ...mezclar(otras)];
  const quienes = mezclar([...ids]), sale = new Map(ids.map((id) => [id, 0]));
  for (let i = 0; i < Math.max(teclas.length, ids.length); i++) {
    const id = quienes[i % ids.length];
    sale.set(id, sale.get(id)! | teclas[i % teclas.length]);
  }
  return sale;
}

/** ¿El grupo tiene que ir junto? Es lo normal en la campaña. No si el nivel elige otra cámara, si hay jefe o si entra entero en la pantalla. */
export const vaJunto = (n: Nivel): boolean => !n.modo && !n.reglas?.camara && !n.reglas?.oscuro && !n.reglas?.encastre
  && n.mapa[0].length * T > ANCHO_VISTA && !Object.values(n.objetos).some((o) => o.tipo === 'jefe');

/** Rectángulo de cada letra del mapa, en píxeles. */
export function zonasDe(nivel: Nivel): Map<string, Caja> {
  const zonas = new Map<string, Caja>();
  nivel.mapa.forEach((fila, f) => [...fila].forEach((c, k) => {
    if (!nivel.objetos[c]) return;
    const x = k * T, y = f * T, z = zonas.get(c);
    if (!z) { zonas.set(c, { x, y, w: T, h: T }); return; }
    const x2 = Math.max(z.x + z.w, x + T), y2 = Math.max(z.y + z.h, y + T);
    z.x = Math.min(z.x, x); z.w = x2 - z.x; z.h = y2 - z.y;
  }));
  return zonas;
}

/** Las rampas no cambian en todo el nivel: el dibujo las saca de acá y no de la foto. */
export function rampasDe(nivel: Nivel): Rampa[] {
  return [...zonasDe(nivel)].flatMap(([letra, z]) => {
    const o = nivel.objetos[letra];
    return o.tipo === 'rampa' ? [{ ...z, sube: o.dir === 'izq' ? -1 : 1, pend: z.w > z.h ? 2 : 1, resbala: !!o.resbala }] : [];
  });
}

/** ¿Hay algo en el nivel que dé vuelta la gravedad? */
export const invertible = (n: Nivel): boolean => !!n.reglas?.girar || Object.values(n.objetos).some((o) => o.tipo === 'giro'
  || (o.tipo === 'gravedad' && o.fuerza < 0) || (o.tipo === 'poder' && o.da === 'techo'));

/** Donde se camina por el techo, lo que está pegado arriba y no tiene suelo abajo va dado vuelta: espinas, resortes, botones e impulsores. */
export function cuelga(n: Nivel, f: number, k: number): boolean {
  const es = (y: number) => SOLIDOS.includes(n.mapa[y]?.[k] || '.');
  return invertible(n) && es(f - 1) && !es(f + 1);
}

/** De a cuántos van los turnos, qué grupo juega y cuánto le queda, de 1 a 0 y en pasos. Con más de cuatro grupos cada turno se acorta: si no, se espera demasiado. */
export function turnoDe(t: NonNullable<Reglas['turnos']>, n: number, tick: number): { de: number; grupo: number; grupos: number; queda: number; pasos: number } {
  const de = escalar(t.de, n), grupos = Math.ceil(n / de), dura = Math.round(t.segundos * 60 * Math.max(0.6, Math.min(1, 4 / grupos)));
  return { de, grupos, grupo: Math.floor(tick / dura) % grupos, queda: 1 - (tick % dura) / dura, pasos: dura - tick % dura };
}

/** Lo que muestra el tallo: la habilidad que da el nivel a todos. */
export type Tallo = 'nada' | 'mano' | 'girar' | 'mano-girar' | 'vuelo';
export function talloDe(r?: Reglas): Tallo {
  if (r?.vuelo) return 'vuelo';
  if (r?.mano) return r.girar ? 'mano-girar' : 'mano';
  return r?.girar ? 'girar' : 'nada';
}
