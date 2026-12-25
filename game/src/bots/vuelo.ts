// Las salas de "Poderes" donde se vuela: ir de un lado a otro sin chocar, y los papeles de cada una.
import type { Jugador, Mundo } from '../sim/mundo';
import { alPortal, hacia, pasar, pulso } from './andar';
import { pies, pisa, Propio } from './comun';
import { DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';
import { turno } from './salas';

type Tramo = NonNullable<Propio['antes']>;
/** Casillas `[desde x, hasta x, fila]` por las que no conviene pasar aunque estén libres. */
type Evita = [number, number, number][];
const mapas = new WeakMap<Mundo, Map<number, number[]>>();
/** A cuántas casillas está cada una de `x, y`. Los puentes cuentan como pared; las compuertas no: se espera ahí. */
function pasos(m: Mundo, x: number, y: number, evita: Evita): number[] {
  const { mapa } = m.nivel, ancho = mapa[0].length, v = m.vidrio, cerrado = !!v && v.y === v.base && (x + 1) * T <= v.x || !!v && v.y === v.base && x * T >= v.x + v.w, meta = (y * ancho + x) * 2 + +cerrado, suyos = mapas.get(m) ?? new Map<number, number[]>();
  mapas.set(m, suyos);
  const listo = suyos.get(meta);
  if (listo) return listo;
  const libre = mapa.map((fila, f) => [...fila].map((c, k) => c !== '#' && c !== '^' && mapa[f + 1]?.[k] !== '^'));
  const tapa = (a: number, b: number) => { if (libre[b]?.[a]) libre[b][a] = false; };
  for (const p of m.puentes) for (let a = p.x; a < p.x + p.w; a += T) tapa(a / T, Math.floor(p.y / T));
  for (const c of m.canones) tapa(Math.floor(c.x / T), Math.floor(c.y / T));
  for (const [a, b, f] of evita) for (let k = a; k <= b; k++) tapa(k, f);
  // Cerrado, el vidrio es una pared, salvo para quien va justo ahí.
  if (cerrado) for (let a = Math.floor(v!.x / T); a * T < v!.x + v!.w; a++) for (let b = Math.floor(v!.y / T); b * T < v!.y + v!.h; b++) tapa(a, b);
  const d = libre.flatMap((fila) => fila.map(() => Infinity)), cola = [[x, y]];
  d[y * ancho + x] = 0;
  for (const [a, b] of cola) for (const [p, q] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (libre[q]?.[p] && d[q * ancho + p] === Infinity) {
    d[q * ancho + p] = d[b * ancho + a] + 1;
    cola.push([p, q]);
  }
  suyos.set(meta, d);
  return d;
}
/** Vuela hasta la casilla `x, y` por el camino más corto; si se cruza de frente con otro, uno pasa por arriba. */
export const volar = (m: Mundo, j: Jugador, x: number, y: number, evita: Evita = []): number => {
  const d = pasos(m, x, y, evita), ancho = m.nivel.mapa[0].length, en = (a: number, b: number) => d[b * ancho + a] ?? Infinity;
  let a = Math.floor((j.x + j.w / 2) / T), b = Math.floor((j.y + j.h / 2) / T);
  // Quedó en una casilla tapada, como el hueco de un puente: a la libre de al lado que esté más cerca de donde va.
  for (let r = 1; r < 4 && en(a, b) === Infinity; r++) {
    const [p, q] = [[a + r, b], [a - r, b], [a, b + r], [a, b - r]].sort((v, w) => en(v[0], v[1]) - en(w[0], w[1]))[0];
    if (en(p, q) < Infinity) { a = p; b = q; }
  }
  for (let i = 0; i < 2; i++) for (const [p, q] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (en(p, q) < en(a, b)) { a = p; b = q; break; }
  // Parado en el techo del vidrio: despega.
  if (j.piso && m.vidrio && pies(j) === m.vidrio.y) return hacia(j, x * T, 2) | pulso(m, SALTAR);
  const cruce = m.tick % 128 < 64 && !evita.some(([p, q]) => j.x > (p - 1) * T && j.x < (q + 1) * T) && m.jugadores.find((q) => q !== j && !q.dentro && Math.abs(q.x - j.x) < 16 && Math.abs(q.y - j.y) < 14);
  const s = hacia(j, a * T + 2, 2);
  // En el piso, con otro adelante: aletea para pasarlo.
  if (j.piso && s && m.jugadores.some((q) => q !== j && vivo(q) && Math.abs(pies(q) - pies(j)) < 14 && (s === DER ? q.x - j.x : j.x - q.x) > 0 && Math.abs(q.x - j.x) < j.w + 3)) return s | pulso(m, SALTAR);
  return s | ((cruce ? cruce.id < j.id : j.y > b * T + 4) && j.vy > -0.33 ? pulso(m, SALTAR) : 0);
};
/** Hasta el portal, y entra. */
export const alFinal = (m: Mundo, j: Jugador, evita: Evita = []): number => {
  const { x, y, h } = m.portal;
  return m.abierto && Math.abs(j.x - x - 2) < 8 && Math.abs(y + h - pies(j)) < 20 ? alPortal(m, j) : volar(m, j, Math.floor(x / T), Math.floor((y + h - 1) / T), evita);
};

/** "La caja no sube": por delante del cañón se pasa por arriba. */
const TIROS: Evita = [[15, 22, 14], [15, 21, 13], [16, 19, 12]];
export const cajaArriba = (m: Mundo) => m.bloques[0].y <= 5 * T;
export const cajaTapa = (m: Mundo) => m.bloques[0].y > 10 * T;
/** Por el piso de abajo hasta `x`, sin volar más que para pasar por encima de otro. */
export const porAbajo = (m: Mundo, j: Jugador, x: number): number => (pies(j) <= 10 * T ? volar(m, j, 8, 13) : pasar(m, j, x) & (pies(j) < 13.4 * T ? ~SALTAR : ~0));
/** Quien lleva la caja: por el puente mientras se lo sostienen, y después para atrás, cuando ya no está. */
export const llevarCaja = (m: Mundo, j: Jugador): number => {
  const b = m.bloques[0], firme = m.puentes.some((p) => p.firme);
  if (cajaArriba(m)) return pies(j) === 5 * T && j.x < b.x ? (firme || j.x + j.w < b.x - 3 ? DER : 0) : volar(m, j, 6, 4);
  return j.piso && j.x > b.x && pies(j) === 10 * T ? (!firme ? IZQ : 0) : volar(m, j, Math.max(24, Math.floor(b.x / T) + 2), 9);
};
export const alPortalBajo = (m: Mundo, j: Jugador): number => alFinal(m, j, TIROS);
/** A la lámpara; si la tapa el vidrio, por el costado: arriba tiene techo. */
export const aLaLampara = (m: Mundo, j: Jugador, evita: Evita = []): number => {
  const v = m.vidrio, c = Math.floor(m.farol.x / T), f = Math.floor(m.farol.y / T);
  if (v && m.farol.de < 0 && pies(j) < v.y + v.h + 12 && Math.abs(j.x + j.w / 2 - v.x - v.w / 2) < 3 * T && !(Math.abs(j.x + j.w / 2 - v.x - v.w / 2) < 14 && j.y > v.y))
    return volar(m, j, c + (j.x > m.farol.x ? 2 : -2), f, evita);
  return volar(m, j, c, f, evita);
};

export const cajaNoSube: Tramo = (m, j, e: Equipo) => {
  const b = m.botones.find((q) => q.canal === 'a')!, gente = e.gente(m), suyos = e.suyos(m);
  const quieto = () => (pies(j) < 15 * T && j.x > 9 * T && !(j.piso && pies(j) === 10 * T) ? 0 : e.sobre(m, j) && j.piso ? e.despejar(m, j) : porAbajo(m, j, e.lugarLibre(m, 8.4 * T, turno(j, suyos, 1e6), 14)));
  if (cajaTapa(m)) {
    if (m.abierto || !gente.length || m.farol.de === j.id) return m.tiros.some((t) => t.x > m.bloques[0].x + T) ? quieto() : alPortalBajo(m, j);
    // Lámpara y portal son de la persona; si se fue derecho al portal, uno la busca.
    return m.farol.de < 0 && gente.some((q) => q.x > 20 * T && pies(q) > 11 * T) && e.toma('lampara', j, suyos) ? aLaLampara(m, j) : quieto();
  }
  const pisan = gente.filter((q) => pisa(q, b)), sube = gente.some((q) => pies(q) <= 10 * T);
  // La persona se quedó en el botón: uno lleva la caja. Si la lleva ella, sostienen los que falten.
  if (!sube && (pisan.some((q) => e.quieto(q) > 15) || e.tareas.has('caja')) && e.toma('caja', j, suyos)) return llevarCaja(m, j);
  if (!cajaArriba(m)) return quieto();
  const resto = suyos.filter((q) => q.id !== e.tareas.get('caja')), k = turno(j, resto, b.x + b.w);
  // Con lugar justo, el primero va hasta el fondo.
  if ((sube || pisan.length) && k < b.pide - pisan.length) return pisa(j, b) && j.piso && !e.sobre(m, j) && (b.activo || resto.length < 2 || pisan.length) ? 0 : porAbajo(m, j, e.lugarLibre(m, b.x + b.w - 14, k, 15));
  return quieto();
};

/** "Aleteo a oscuras": cada botón abre un cuarto con una semilla, en la otra punta. */
/** Arriba de las puntas, con lugar. */
export const PUAS: Evita = [[51, 58, 12]];
export interface Cuarto { boton: Mundo['botones'][number]; adentro: (q: { x: number; y: number }) => boolean; puerta: number; lado: number }
export const cuartos = (m: Mundo): Cuarto[] => m.botones.filter((q) => m.compuertas.some((c) => c.canal === q.canal)).map((boton) => {
  const { x, w } = m.compuertas.find((c) => c.canal === boton.canal)!, lado = x < 32 * T ? -1 : 1;
  return { boton, puerta: x, lado, adentro: (q) => q.y > 16 * T && (lado < 0 ? q.x < x + w : q.x + 12 > x) };
});
const casilla = (q: { x: number; y: number }): [number, number] => [Math.floor((q.x + 4) / T), Math.floor((q.y + 4) / T)];
export const queda = (m: Mundo, c: Cuarto) => m.semillas.some((s) => !s.de && c.adentro(s));
export const sueltas = (m: Mundo) => m.semillas.filter((s) => !s.de && !cuartos(m).some((c) => c.adentro(s)));
/** Afuera de la puerta, donde se espera a que abra. */
const alaPuerta = (m: Mundo, j: Jugador, c: Cuarto): number => volar(m, j, Math.floor(c.puerta / T) - c.lado * 3, 19, PUAS);
export const alCuarto = (m: Mundo, j: Jugador, c: Cuarto): number => {
  const s = m.semillas.find((q) => !q.de && c.adentro(q));
  return s && c.boton.activo ? volar(m, j, ...casilla(s), PUAS) : c.adentro(j) || s ? alaPuerta(m, j, c) : 0;
};
export const alBoton = (m: Mundo, j: Jugador, c: Cuarto): number => (pisa(j, c.boton) && j.piso ? 0 : volar(m, j, Math.floor((c.boton.x + c.boton.w / 2) / T), Math.floor(c.boton.y / T), PUAS));
export const juntar = (m: Mundo, j: Jugador, s: { x: number; y: number }): number => volar(m, j, ...casilla(s), PUAS);

export const aletea: Tramo = (m, j, e: Equipo) => {
  const gente = e.gente(m), suyos = e.suyos(m), cerca = (x: number, y: number) => [...suyos].sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y) || p.id - q.id);
  if (m.abierto || !gente.length || m.farol.de === j.id) return alFinal(m, j, PUAS);
  const ocupados = new Set<number>();
  for (const [k, c] of cuartos(m).entries()) {
    const entra = `entra${k}`, sostiene = `sostiene${k}`;
    if (!queda(m, c) && !m.jugadores.some((q) => vivo(q) && c.adentro(q))) { e.tareas.delete(entra); e.tareas.delete(sostiene); continue; }
    if (gente.some((q) => pisa(q, c.boton) && e.quieto(q) > 20)) e.tareas.delete(sostiene);
    // Se quedó en el botón: uno entra. Se quedó en la puerta: uno va al botón, y lo suelta cuando salieron todos.
    if (gente.some((q) => (Math.abs(q.x - c.puerta) < 5 * T || c.adentro(q)) && q.y > 16 * T)) {
      if (e.toma(sostiene, j, cerca(c.boton.x, c.boton.y))) return alBoton(m, j, c);
    } else if (!e.tareas.has(sostiene) && (gente.some((q) => pisa(q, c.boton) && e.quieto(q) > 20) || suyos.some((q) => c.adentro(q)))) {
      if (e.toma(entra, j, cerca(c.puerta, 19 * T))) return alCuarto(m, j, c);
    }
    for (const t of [entra, sostiene]) if (e.tareas.has(t)) ocupados.add(e.tareas.get(t)!);
  }
  // Las sueltas las junta la persona; cuando ya va por la segunda, unos pocos la ayudan con las que no tiene cerca.
  if (m.total - m.semillas.length > 1) for (const s of sueltas(m)) {
    const t = `junta${s.x},${s.y}`;
    if (!e.tareas.has(t) && (ocupados.size > 2 || gente.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 12 * T))) continue;
    if (e.toma(t, j, cerca(s.x, s.y).filter((q) => !ocupados.has(q.id)))) return juntar(m, j, s);
    if (e.tareas.has(t)) ocupados.add(e.tareas.get(t)!);
  }
  // Los demás, en fila cerca del portal, cada uno en su lugar para no cruzarse.
  const x = 10.5 * T - 13 * m.jugadores.filter((q) => e.esBot(q) && q.id > j.id).length;
  if (j.x > 12 * T || j.y < 11 * T) return volar(m, j, Math.floor((x + 6) / T), 13, PUAS);
  return j.piso && e.sobre(m, j) ? e.despejar(m, j) : Math.abs(x - j.x) < 8 ? 0 : hacia(j, x);
};
