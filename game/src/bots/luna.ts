// "Carro en la luna": cada uno maneja su parte a la par de las personas; quien lleva el casco se baja a romper los muros y los demás lo esperan arriba.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, pasar, pulso } from './andar';
import { comun, pies } from './comun';
import { BAJAR, DER, IZQ, Juega, SALTAR, T, vivo } from './equipo';

/** Los muros agrietados, desde qué columna se rompe cada uno y a qué altura está el piso. */
const MUROS: [number, number][] = [[54, 10], [124, 6], [156, 10]];
/** Los bordes desde los que se salta, y dónde hay que frenar porque después no hay carrera. */
const BORDES = [32, 85, 96, 137], PARADAS = [90.3, 132.2, 161];
export const FIN = 157 * T;
/** El muro que frena al carro ahora. */
const muro = (m: Mundo) => MUROS.find(([c]) => m.grietas.some((g) => g.x >= (c - 1) * T && g.x < (c + 3) * T));
const enMuro = (m: Mundo): boolean => { const q = muro(m), v = m.vehiculo!; return !!q && Math.abs(v.x - (q[0] - 3) * T) < 4 && !v.vx; };
/** Rompe el muro desde abajo del carro y vuelve a subir. `null` si ya no queda nada. */
export const aRomper = (m: Mundo, j: Jugador): number | null => {
  const q = muro(m);
  if (!q || !enMuro(m)) return null;
  if (j.auto > 0) return pulso(m, BAJAR);
  const [c, suelo] = q, quedan = m.grietas.filter((g) => g.x < (c + 3) * T), der = Math.max(...quedan.map((g) => g.x + T)) + 2;
  // El de abajo lo rompe caminando; al de arriba le pega de vuelta, saltando.
  if (quedan.some((g) => g.y === (suelo - 1) * T)) return DER;
  return pies(j) > suelo * T - 6 ? (j.x < der ? DER : pulso(m, SALTAR)) : IZQ | SALTAR;
};
/** Sube al carro. Quien se bajó tiene que salir de él primero: hacia adelante, que el muro ya no está. */
export const subir = (m: Mundo, j: Jugador): number => {
  const v = m.vehiculo!;
  if (j.auto < 0) return muro(m) && v.x > 40 * T ? IZQ : DER;
  return Math.abs(v.x + 18 - j.x) < 30 ? hacia(j, v.x + 18) : pasar(m, j, v.x + 18);
};
/** Las paradas en las que ya frenaron. */
const hechas = new WeakMap<object, Set<number>>();
/** Lo que hay que apretar para llegar: frenar donde no va a haber carrera, saltar en los bordes, y si no, avanzar. */
export const manejo = (m: Mundo): number => {
  const v = m.vehiculo!;
  // Con la lámpara ya no se avanza más: se bajan.
  if (v.x > 160 * T && !v.vx) return 0;
  const ya = hechas.get(v) ?? new Set<number>();
  hechas.set(v, ya);
  const p = PARADAS.find((c) => !ya.has(c) && v.x < (c + 6) * T);
  if (p !== undefined && v.x > (p - 1) * T && !v.vx && !v.vy) ya.add(p);
  const frena = p !== undefined && !ya.has(p) && v.x > (p - 14) * T && v.x + (v.vx * v.vx) / 0.106 >= p * T;
  return (frena ? (v.vx > 0 ? IZQ : 0) : DER) | (BORDES.some((c) => v.x > (c - 0.9) * T && v.x < c * T) ? SALTAR : 0);
};
/** Pasos que alguien dejó de acelerar para entender que quiere frenar. */
const SOLTO = 6;
export const carroEnLaLuna: Juega = (m, j, e) => {
  const v = m.vehiculo!, gente = e.gente(m), casco = m.poderes[0], todos = m.jugadores.every((q) => q.auto > 0);
  if (v.muerto || j.muerto) return 0;
  const llega = v.x > FIN && (m.abierto || m.farol.de >= 0 && gente.some((q) => q.auto <= 0)), sinCasco = !casco.de && gente.some((q) => q.auto > 0 || q.x > casco.x + 2 * T);
  // El casco es de una persona; si lo dejó y se subió, lo toma un bot.
  if (!casco.de && casco.x < 12 * T && sinCasco && e.toma('casco', j, e.suyos(m).sort((p, q) => Math.abs(p.x - casco.x) - Math.abs(q.x - casco.x)))) return j.auto > 0 ? pulso(m, BAJAR) : j.auto < 0 && Math.abs(j.x - casco.x) < 2 ? 0 : pasar(m, j, casco.x);
  if (m.poder(j) === 'romper') { const r = aRomper(m, j); if (r !== null) return r; }
  if (j.auto <= 0) {
    if (llega) return resto(m, j, e);
    // Nadie se puso el casco todavía: en fila antes de él, sin saltarse el lugar.
    if (!casco.de && !sinCasco) return j.x < 7.5 * T && !m.jugadores.some((q) => q !== j && vivo(q) && q.x > j.x && q.x < j.x + 16) ? DER : 0;
    return subir(m, j);
  }
  if (llega) return v.vx ? 0 : pulso(m, BAJAR);
  if (!todos) return 0;
  const mia = m.reparto.get(j.id)!, con = (tecla: number) => gente.filter((q) => m.reparto.get(q.id)! & tecla), plan = manejo(m);
  const aprieta = (tecla: number) => con(tecla).some((q) => e.teclas(q.id) & tecla);
  let teclas = 0;
  for (const tecla of [DER, IZQ, SALTAR]) {
    if (!(mia & tecla)) continue;
    // Si una persona maneja lo mismo, decide ella.
    if (con(tecla).length) { if (aprieta(tecla)) teclas |= tecla; }
    // Parado, arranca recién cuando una persona toca algo: quien salta tiene que estar mirando.
    else if (tecla === DER) { if (!v.vx && !gente.some((q) => e.toco(q.id) < (BORDES.some((c) => c * T > v.x && c * T < v.x + 8 * T) ? 20 : 90))) continue; if (con(IZQ).length ? !aprieta(IZQ) && (v.x < FIN || !!muro(m)) : plan & DER) teclas |= DER; }
    // Frena cuando la persona suelta; si ninguna acelera, donde hace falta.
    else if (tecla === IZQ) { if (v.vx > 0 && (con(DER).length ? !aprieta(DER) && con(DER).every((q) => e.toco(q.id) > SOLTO) : plan & IZQ)) teclas |= IZQ; }
    else if (plan & SALTAR && (!con(DER).length || aprieta(DER))) teclas |= pulso(m, SALTAR);
  }
  return teclas;
};
const resto = comun();
