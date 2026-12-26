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
  // Todos menos uno.
  if (c === 'otros') return Math.max(1, n - 1);
  // Los que quedan sin lugar en la escalera más alta que se arma entre todos. Con 2, 4 y 7 no sobra nadie.
  if (c === 'sobran') { let k = 1; while ((k + 1) * (k + 2) / 2 <= n - 1) k++; return Math.max(0, n - 1 - k * (k + 1) / 2); }
  // Todos menos los dos que hacen otra cosa. De a dos no queda nadie.
  if (c === 'todos-2') return Math.max(0, n - 2);
  // Uno más de los que son: hace falta una caja.
  if (c === 'todos+1') return n + 1;
  if (c === 'cuarto') return Math.ceil(n / 4);
  return Math.min(c, n);
}

/** ¿Van uno después del otro? La campaña, los pilotos y cada colección son grupos aparte. */
export const delMismoGrupo = (a: Nivel, b?: Nivel): boolean => !!b && !a.piloto === !b.piloto && a.coleccion === b.coleccion;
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
  // En el vehículo, con menos jugadores que teclas, acelerar y frenar nunca son del mismo, y quien frena salta. A pie, cualquiera puede tener cualquiera.
  const teclas = vehiculo && ids.length <= otras.length + 2 ? [IZQ, DER, ...mezclar(otras)] : mezclar([IZQ, DER, ...otras]);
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

/** En qué tramo de suelo está cada columna: los separan los pozos sin fondo, que valen -1. */
export function tramosDe({ mapa }: Nivel): number[] {
  let van = 0;
  const fondo = mapa[mapa.length - 1], hay = (k: number) => SOLIDOS.includes(fondo[k]);
  return [...fondo].map((_, k) => { if (!hay(k)) return -1; if (k && !hay(k - 1)) van++; return van; });
}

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

/**
 * De dónde se agarra cada punta de un rayo, para que no quede en el aire: el soporte que va de la punta al suelo, el techo o la pared, o `null` si no llega.
 * `z`, su zona en casillas. Primero busca siguiendo el rayo, también detrás de espinas o de otro rayo, y si no, pegado a un costado.
 */
export function soportesDe({ mapa, objetos }: Nivel, z: Caja): (Caja | null)[] {
  const ac = z.w > z.h, dx = ac ? 1 : 0, dy = ac ? 0 : 1;
  // Más allá del borde sigue la pared, y lo que toca el cielo sigue para arriba.
  const que = (x: number, y: number) => mapa[y]?.[x] ?? '#';
  const firme = (x: number, y: number) => `${SOLIDOS}-=`.includes(que(x, y)) || objetos[que(x, y)]?.tipo === 'compuerta';
  const estorba = (x: number, y: number) => '^_'.includes(que(x, y)) || objetos[que(x, y)]?.tipo === 'rayo';
  return [-1, 1].map((s) => {
    const x = s < 0 ? z.x : z.x + z.w - 1, y = s < 0 ? z.y : z.y + z.h - 1;
    for (let k = 1; k < 4; k++) {
      const a = x + s * k * dx, b = y + s * k * dy;
      if (firme(a, b)) return s < 0 ? { x: a + dx, y: b + dy, w: ac ? k - 1 : 1, h: ac ? 1 : k - 1 } : { x: x + dx, y: y + dy, w: ac ? k - 1 : 1, h: ac ? 1 : k - 1 };
      if (!estorba(a, b)) break;
    }
    // De costado, medio soporte: del medio de la casilla a lo que tiene pegado.
    for (const c of [-1, 1]) if (firme(x + c * dy, y + c * dx)) {
      return ac ? { x, y: c < 0 ? y : y + 0.5, w: 1, h: 0.5 } : { x: c < 0 ? x : x + 0.5, y, w: 0.5, h: 1 };
    }
    return null;
  });
}

/** Medio de la lámpara, en píxeles. Sobre una plataforma chica con una cantidad par de casillas va al medio, entre dos, y no pegada a una. */
export function medioDeLampara({ mapa, objetos }: Nivel, f: number, k: number): number {
  const sostiene = (c = '.') => `${SOLIDOS}-=`.includes(c) || ['ascensor', 'plataforma', 'puente', 'viento'].includes(objetos[c]?.tipo);
  const abajo = mapa.slice(f + 1, f + 4).find((r) => sostiene(r[k]));
  if (!abajo) return k * T + T / 2;
  let a = k, b = k;
  while (sostiene(abajo[a - 1])) a--;
  while (sostiene(abajo[b + 1])) b++;
  const medio = (a + b + 1) * T / 2, x = k * T + T / 2;
  return b - a < 8 && Math.abs(medio - x) <= T / 2 ? medio : x;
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

/** Donde se camina por el techo, y en las colecciones, lo que está pegado arriba y no tiene suelo abajo va dado vuelta: espinas, resortes, botones e impulsores. */
export function cuelga(n: Nivel, f: number, k: number): boolean {
  const es = (y: number) => SOLIDOS.includes(n.mapa[y]?.[k] || '.');
  return (!!n.coleccion || invertible(n)) && es(f - 1) && !es(f + 1);
}

/** De a cuántos van los turnos, qué grupo juega y cuánto le queda, de 1 a 0 y en pasos. Con más de cuatro grupos cada turno se acorta: si no, se espera demasiado. */
export function turnoDe(t: NonNullable<Reglas['turnos']>, n: number, tick: number): { de: number; grupo: number; grupos: number; queda: number; pasos: number } {
  const de = escalar(t.de, n), grupos = Math.ceil(n / de), dura = Math.round(t.segundos * 60 * Math.max(0.6, Math.min(1, 4 / grupos)));
  return { de, grupos, grupo: Math.floor(tick / dura) % grupos, queda: 1 - (tick % dura) / dura, pasos: dura - tick % dura };
}

/** En qué luz va el semáforo: los pasos que lleva y los que le quedan. */
export function luzDe(s: NonNullable<Reglas['semaforo']>, tick: number): { rojo: boolean; va: number; queda: number } {
  const verde = s.verde * 60, todo = verde + s.rojo * 60, t = (tick + (s.verde - (s.primero ?? s.verde)) * 60) % todo;
  return t >= verde ? { rojo: true, va: t - verde, queda: todo - t } : { rojo: false, va: t, queda: verde - t };
}

/** Lo que muestra el tallo: la habilidad que da el nivel a todos. */
export type Tallo = 'nada' | 'mano' | 'girar' | 'mano-girar' | 'vuelo';
export function talloDe(r?: Reglas): Tallo {
  if (r?.vuelo) return 'vuelo';
  if (r?.mano) return r.girar ? 'mano-girar' : 'mano';
  return r?.girar ? 'girar' : 'nada';
}
