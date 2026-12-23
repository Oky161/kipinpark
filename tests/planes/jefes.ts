// Planes de bots de los niveles con jefe, el último de su mundo.
import { DER, IZQ, Jugador, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { aplastar, caen, rodador as sostenerOPisar } from '../../game/src/bots/rodador';
import { Bot, fin, hacia, ir, pasar, patear, Planes, pulso } from '../bots';

export { aplastar, caen };
/** Entre dos fases vuelven al principio en fila, sin cruzarse. */
export const reunirse: Bot = (m, j) => hacia(j, m.inicio.x + fila(m).indexOf(j) * 13, 2);
const fila = (m: Mundo): Jugador[] => [...m.jugadores].sort((a, b) => a.x - b.x || a.id - b.id);
export const rodador: Bot = (m, j) => sostenerOPisar(m, j);

type Pateada = { x: number; y: number };
/** ¿Una pelota que sale así le pega a un ojo abierto o al ladrillo que lo tapa? */
const acierta = (m: Mundo, p: Pateada, vx: number, vy: number): boolean => {
  const q = m.jefe!, ojos = q.ojos.filter((o) => !o.queda), tapa = (c: { y: number; h: number }, y: number) => c.y < y + 10 && y < c.y + c.h;
  for (let { x, y } = p, t = 0; vx > 0 && t < 90 && y + 10 < q.base; t++) {
    vy += 0.2; x += vx; y += vy;
    const l = m.ladrillos.find((b) => b.x < x + 10 && x < b.x + b.w && tapa(b, y));
    if (l) return ojos.some((o) => o.y < l.y + l.h && l.y < o.y + o.h);
    if (x + 10 >= q.x) return ojos.some((o) => tapa(o, y));
  }
  return false;
};
/** Cada pelota, con el más cercano de los que no llevan escudo; si todavía tiene que pasar por varios, mejor quien no la tocó. */
const reparto = (m: Mundo): Map<number, number> => {
  const libres = m.jugadores.filter((p) => !m.escudos.some((e) => e.de === p.id)), van = new Map<number, number>();
  m.pelotas.forEach((p, k) => {
    const { de } = m.jefe!.pelotas.get(p) ?? { de: new Set<number>() }, lejos = (j: Jugador): number => Math.abs(j.x - p.x) + (de.size < m.jefe!.pide && de.has(j.id) ? 60 : 0);
    const [j] = libres.filter((q) => !van.has(q.id)).sort((a, b) => lejos(a) - lejos(b));
    if (j) van.set(j.id, k);
  });
  return van;
};
/** Si un compañero le corta el paso, lo salta. Si vienen de frente, primero uno y después el otro: los dos a la vez se chocarían siempre. */
export const esquivar = (m: Mundo, j: Jugador, e: number): number => {
  const s = e & DER ? 1 : e & IZQ ? -1 : 0;
  const turno = (q: Jugador): boolean => !q.andando || q.dir === s || (m.tick % 80 < 40) === j.id < q.id;
  return m.jugadores.some((q) => q !== j && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 17 && Math.abs(q.y - j.y) < 12 && turno(q)) ? e | pulso(m, SALTAR) : e;
};
/** Uno frena los tiros con el escudo pegado a la pared; los demás le pasan las pelotas y las cabecean al ojo. */
export const muro: Bot = (m, j, i) => {
  const q = m.jefe!, piso = q.base - j.h;
  if (q.pausa) return reunirse(m, j, i);
  if ((!j.piso && j.y < 3 * T)) return 0;
  // Los tiros altos pasan por encima de quien no salta; cerca de la pared salen sin tiempo de verlos.
  const alto = (q.estado === 'ataca' && j.x > q.x - 90) || m.tiros.some((t) => t.y < q.base - T && t.x > j.x - 20 && t.x - j.x < 140), sin = (e: number): number => (alto ? e & ~SALTAR : esquivar(m, j, e));
  if (m.escudos.some((e) => e.de === j.id)) return Math.abs(j.x - (q.x - 14)) > 1 ? sin(pasar(m, j, q.x - 14)) : j.dir < 0 ? DER : 0;
  // Arriba de otro queda a la altura de los tiros: se baja.
  if (j.piso && j.y < piso && (m.tiros.length || q.estado !== 'normal')) return m.jugadores.some((o) => o.y === piso && o.x > j.x && o.x - j.x < 12) ? IZQ : DER;
  const k = reparto(m).get(j.id);
  // Los que quedan sin pelota esperan atrás.
  if (k === undefined) return sin(hacia(j, 20 + m.jugadores.indexOf(j) * 13));
  const p = m.pelotas[k], cp = p.x + 5, cj = j.x + j.w / 2;
  // En el piso la patea: hacia la pared si acierta o si está lejos; si no, la aleja.
  if (p.y + 10 > q.base - 8 && Math.abs(p.vy) < 1.5) return sin(patear(m, j, p, acierta(m, p, 3, -3.5) || p.x < q.x - 90 ? 1 : -1));
  // En el aire se pone abajo.
  let { x, y, vx, vy } = p;
  while (y + 10 < piso && vx * vx < 99) { vy += 0.2; y += vy; x += vx; if (x < 0 || x + 10 > q.x) { x -= vx; vx *= -0.7; } }
  if (Math.abs(cp - cj) < 12 && p.vy > 0 && j.y - p.y < 26 && p.y < j.y) {
    const s = [1, 0, -1].find((d) => acierta(m, p, d * 1.6 + (cp - cj) * 0.08, -4.6)) ?? (cp > q.x - 45 ? -1 : cp < q.x - 100 ? 1 : 0);
    return s > 0 ? DER : s < 0 ? IZQ : 0;
  }
  const salta = j.piso && p.vy > 0 && Math.abs(cp - cj) < 14 && j.y - p.y < 60 && j.y - p.y > 30 && acierta(m, { x: p.x, y: piso - 40 }, 1.6, -4.6);
  return sin(hacia(j, x + 5 - j.w / 2, 2) | (salta ? SALTAR : 0));
};
const planes: Planes = {
  '70-el-rodador': [{ bot: rodador, hasta: (m) => m.jefe!.vencido }, fin],
  '83-el-muro': [{ bot: muro, hasta: (m) => m.jefe!.vencido }, fin],
};
export default planes;
