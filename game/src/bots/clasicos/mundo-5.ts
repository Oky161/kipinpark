// "Clásicos", mundo 5: la solución de cada nivel. Hay un solo personaje, así que acá no se reparten papeles.
import { GRAVEDAD } from '../../sim/constantes';
import type { Jugador, Mundo } from '../../sim/mundo';
import { alPortal, hacia, pulso } from '../andar';
import { DER, IZQ, SALTAR, T } from '../equipo';
import { Hace, pies } from './comun';

const lado = (s: number) => (s > 0 ? DER : IZQ);
/** La altura de un piso: `h` casillas sobre el fondo de púas, que es la fila `base`. */
const alto = (base: number, h: number) => (base + 1 - h) * T;
const celda = (m: Mundo, x: number, y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.';
const firme = (c: string) => '#='.includes(c);
/** ¿Queda poco piso para ese lado? Salta recién del borde, para que el salto alcance. */
const borde = (m: Mundo, j: Jugador, s: number) => [s > 0 ? j.x + 5 : j.x + j.w - 5, s > 0 ? j.x + j.w - 1 : j.x].every((x) => !firme(celda(m, x, pies(j) + 2))) && !baja(m, j, s);
/** Un escalón para abajo se baja caminando. */
const baja = (m: Mundo, j: Jugador, s: number) => {
  const x = s > 0 ? j.x + j.w : j.x, y = pies(j) + 2;
  return [x, x + 18 * s].every((k) => celda(m, k, y) === '.' && firme(celda(m, k, y + T)));
};
/** Un escalón adelante. */
const pared = (m: Mundo, j: Jugador, s: number) => firme(celda(m, s > 0 ? j.x + j.w + 3 : j.x - 4, pies(j) - 2));

/** ¿Hace pie si sigue en el aire para ese lado (o derecho, con 0)? Mira el mapa y las plataformas como están ahora. */
export function pisa(m: Mundo, j: Jugador, s: number): boolean {
  let x = j.x, y = pies(j), vy = j.vy;
  for (let i = 0; i < 90; i++) {
    const va = x + s, lado = s > 0 ? va + j.w - 1 : va;
    if (![y - 1, y - j.h + 1].some((k) => firme(celda(m, lado, k)))) x = va;
    const antes = y; y += vy += GRAVEDAD;
    if ([x, x + j.w - 1].some((k) => celda(m, k, y) === '^')) return false;
    const cruza = (tope: number) => antes <= tope + 1 && y >= tope;
    if (vy > 0 && ([x, x + j.w - 1].some((k) => firme(celda(m, k, y)) && cruza(Math.floor(y / T) * T)) || m.plataformas.some((p) => x + j.w > p.x && x < p.x + p.w && cruza(p.y)))) return true;
  }
  return false;
}
/** Quienes ya tuvieron al bicho a tiro. */
const listos = new WeakSet<Jugador>();
/** Camina para ese lado y salta en los bordes y en los escalones. Al bicho le cae encima. */
export function corre(m: Mundo, j: Jugador, s: number): number {
  const medio = j.x + j.w / 2, c = m.bichos.filter((b) => Math.abs(b.y + b.h - pies(j)) < 2.5 * T && Math.abs(b.x + b.w / 2 - medio) < 5 * T).sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x))[0];
  if (c) {
    const d = c.x + c.w / 2 - medio, a = Math.abs(d), arriba = pies(j) < c.y + c.h - 4;
    if (!j.piso) return hacia(j, c.x + c.w / 2 - j.w / 2, 2);
    // Corre hasta tenerlo a tiro. Si le toca saltar a otro, lo espera quieto y no lo sigue de a pasitos: arranca de nuevo cuando se alejó.
    if (a <= 36) listos.add(j); else if (a > 60) listos.delete(j);
    // Desde un escalón se le tira encima cuando pasa cerca.
    if (arriba) return a < 34 ? lado(d) | pulso(m, SALTAR) : listos.has(j) || borde(m, j, s) ? 0 : lado(s);
    return a > 36 ? (pared(m, j, s) ? lado(s) | pulso(m, SALTAR) : listos.has(j) ? 0 : lado(s)) : a < 16 ? lado(-d) | pulso(m, SALTAR) : lado(d) | pulso(m, SALTAR);
  }
  // Cae en un cubo angosto y se pasaría: frena arriba.
  if (!j.piso && j.vy > 0 && [10, 26].some((k) => firme(celda(m, medio, pies(j) + k)) && !firme(celda(m, medio + 6 * s, pies(j) + k)))) return 0;
  // Si alguien saltó antes de tiempo y no se llega, cae donde está.
  if (!j.piso && !pisa(m, j, s) && pisa(m, j, 0)) return 0;
  return lado(s) | (j.piso && (borde(m, j, s) || pared(m, j, s)) ? pulso(m, SALTAR) : 0);
}
/** Parado en el portal abierto, entra; si no, se acomoda. */
const entra = (m: Mundo, j: Jugador) => alPortal(m, j) || hacia(j, m.portal.x + 2);

// ---------- 5-1: hasta la lámpara, pasando el portal, y de vuelta ----------
const primero: Hace = (m, j) => {
  if (m.farol.de >= 0) return Math.abs(j.x - m.portal.x) < 12 ? entra(m, j) : corre(m, j, j.x < m.portal.x ? 1 : -1);
  if (j.x < 38 * T - 6) return corre(m, j, 1);
  return hacia(j, m.farol.x) | (j.piso && Math.abs(j.x - m.farol.x) < 10 ? pulso(m, SALTAR) : 0);
};

// ---------- 5-3: plataformas, el tubo y el camino para abajo ----------
const tercero: Hace = (m, j) => {
  const h = (n: number) => alto(12, n), y = pies(j), [q, u] = [...m.plataformas].sort((p, o) => p.x - o.x), enc = (p: { x: number; w: number; y: number }) => j.piso && Math.abs(y - p.y) < 3 && j.x + j.w > p.x && j.x < p.x + p.w;
  if (m.farol.de < 0) {
    // La primera plataforma: se sube cuando está a mano y se baja cuando llegó a la altura de la bandeja.
    if (enc(q)) return q.y > h(3.2) || q.y < h(4.6) ? hacia(j, q.x + q.w - 10) : DER | (j.x + 5 > q.x + q.w ? pulso(m, SALTAR) : 0);
    if (j.piso && y === h(2) && j.x > 11.5 * T && j.x < 14 * T) return j.x < 12 * T + 9 ? DER : q.y >= h(3) && q.y <= h(1.5) && (q.y > h(2.6) || !q.ida) ? DER | pulso(m, SALTAR) : 0;
    // El tubo: se cruza con el rayo apagado, si alcanza el tiempo. Si una persona ya está saliendo del borde, salta igual.
    if (j.piso && y === h(6) && j.x > 33.5 * T && j.x < 35.5 * T) return cruza(m) && j.x > 34 * T + 3 || (j.andando && j.dir > 0 && j.x > 34 * T + 12) ? DER | pulso(m, SALTAR) : j.x < 34 * T + 9 ? DER : 0;
    // De la repisa se deja caer a la segunda plataforma, cuando está abajo, y arriba de todo salta a los bloques.
    if (enc(u)) return u.y > h(6.4) ? hacia(j, u.x + 10) : DER | pulso(m, SALTAR);
    if (j.piso && y === h(6) && j.x > 40 * T) return j.x < 44 * T - 8 || u.y > h(2.4) ? DER : 0;
    if (!j.piso && y > h(6) && j.x > 44 * T - 2 && j.x < 48 * T) return hacia(j, u.x + 10);
    if (j.x < 50 * T) return corre(m, j, 1);
    if (y <= h(7) && j.x < 55 * T) return DER;
    // Sale del último piso y vuelve por abajo.
    return y < h(4) ? IZQ : hacia(j, m.farol.x) | pulso(m, SALTAR);
  }
  // Baja por la izquierda del piso de la lámpara y vuelve por abajo.
  if (y <= h(4)) return IZQ;
  return j.piso ? entra(m, j) : hacia(j, m.portal.x + 2);
};
/** ¿Alcanza lo que queda apagado para pasar? */
const cruza = (m: Mundo) => apagado(m) > 0 && apagado(m) < 70;
/** Pasos que lleva apagado el rayo del tubo, o 0 si está prendido. */
const desde = new WeakMap<Mundo['rayos'][number], number>();
function apagado(m: Mundo): number {
  const r = m.rayos[0];
  if (r.e) { desde.set(r, m.tick); return 0; }
  return m.tick - (desde.get(r) ?? -1e6);
}

// ---------- Con saltos contados: sigue una línea de vuelo y gasta uno cada vez que cae por debajo ----------
/** ¿Tiene piso abajo, a menos de tres casillas? */
const sobrePiso = (m: Mundo, j: Jugador) => [0, 1, 2].some((k) => firme(celda(m, j.x + j.w / 2, pies(j) + 2 + k * T)));
/** Salta al bajar de `linea`. En el piso camina hasta el borde y sale de ahí; si tiene dónde caer, cae y recarga. */
function vuela(m: Mundo, j: Jugador, x: number, linea: number): number {
  const s = j.x < x ? 1 : -1, pide = hacia(j, x);
  if (j.piso) return pide | (borde(m, j, s) || pared(m, j, s) ? pulso(m, SALTAR) : 0);
  return pide | (j.vy > 0 && !sobrePiso(m, j) && pies(j) + j.vy >= linea ? pulso(m, SALTAR) : 0);
}

// ---------- 5-2: dos botones que dan más saltos, la lámpara y la repisa ----------
const segundo: Hace = (m, j) => {
  const piso = 12 * T, [a, b] = m.botones, y = pies(j);
  if (!a.activo) return vuela(m, j, a.x + 4, piso - 4);
  if (!b.activo) return j.x < 14 * T ? vuela(m, j, 16 * T, piso - 4) : vuela(m, j, b.x + 4, piso - 12);
  if (m.farol.de < 0) return vuela(m, j, m.farol.x - 2, j.piso ? 0 : m.farol.y + 14);
  if (y <= 5 * T && j.x > 47 * T) return entra(m, j);
  // Con la lámpara y sin saltos para llegar a la repisa, vuelve al piso.
  const faltan = Math.ceil((y - 5 * T) / 22);
  if (!j.piso && j.x > 36 * T && (y > 5 * T || j.x < 45 * T) && m.relevo!.quedan < Math.max(faltan, (47 * T - j.x) / 34)) return vuela(m, j, 34 * T, piso - 6);
  // Contra la repisa no se puede subir: primero la altura, después el costado.
  if (!j.piso && y > 5 * T && j.x > 46 * T - 4) return hacia(j, 46 * T) | (j.vy > -0.4 ? pulso(m, SALTAR) : 0);
  return j.piso ? vuela(m, j, 49 * T, 0) : DER | ((y > 5 * T + 4 ? j.vy > -0.2 : j.vy > 0 && y >= 5 * T - 4) ? pulso(m, SALTAR) : 0);
};

// ---------- 5-4: el primer pozo, la lámpara y por abajo del bloque que cuelga ----------
const cuarto: Hace = (m, j) => {
  const h = (n: number) => alto(11, n), y = pies(j);
  // Pegado a la pared, para arriba.
  if (j.x < 7 * T) return DER | (y > h(6) && (j.piso ? pared(m, j, 1) : j.vy > -0.4) ? pulso(m, SALTAR) : 0);
  if (j.x < 21 * T) return vuela(m, j, 23 * T, h(6.1));
  if (m.farol.de < 0) return vuela(m, j, m.farol.x + 2, h(6.4));
  if (j.piso && y <= h(6)) return vuela(m, j, 47 * T, h(6));
  if (j.piso && y === h(4)) return entra(m, j);
  // Con la lámpara: baja, pasa por debajo sin tocar las de arriba y sube a la salida.
  if (y < h(3.8) && j.x + j.w > 31 * T + 8 && j.x < 33 * T) return j.x + j.w < 32 * T + 12 ? DER : 0;
  return DER | (j.vy > 0 && y + j.vy >= h(j.x < 38 * T ? 2.1 : 3.4) ? pulso(m, SALTAR) : 0);
};

/** Por nivel, 'clasico-5-1' a 'clasico-5-4'. */
export const MUNDO_5: Record<string, Hace> = { 'clasico-5-1': primero, 'clasico-5-2': segundo, 'clasico-5-3': tercero, 'clasico-5-4': cuarto };
