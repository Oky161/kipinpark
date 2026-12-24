// Lo que un bot aprende mirando por dónde fue una persona, y los rayos que no conviene cruzar.
import type { Jugador, Mundo } from '../sim/mundo';
import { alPortal, hacia, pulso } from './andar';
import { DER, Equipo, IZQ, Paso, SALTAR, T, vivo } from './equipo';

/** Caminando: no entra en un rayo que no llega a cruzar. */
export function cuida(m: Mundo, j: Jugador, pide: number): number {
  const s = pide & DER ? 1 : pide & IZQ ? -1 : 0;
  if (!s || !m.rayos.length) return pide;
  // Cayendo de arriba de otro también frena, si abajo hay piso.
  if (!j.piso && !m.nivel.mapa.some((f, y) => y * 16 >= j.y + j.h - 1 && y * 16 < j.y + j.h + 32 && f[Math.floor((j.x + j.w / 2) / 16)] === '#')) return pide;
  for (const r of m.rayos) {
    const falta = s > 0 ? r.x - j.x - j.w : j.x - r.x - r.w;
    if (falta < -1 || falta > 6 || j.y >= r.y + r.h || j.y + j.h <= r.y) continue;
    // Del otro lado no entra: se quedaría en el medio.
    const pasa = s > 0 ? r.x + r.w : r.x - j.w;
    if (m.jugadores.some((q) => q !== j && !q.dentro && !q.muerto && q.y < j.y + j.h && j.y < q.y + q.h && q.x < pasa + j.w + 2 && pasa - 2 < q.x + q.w && (q.x - j.x) * s > j.w - 1)) return 0;
    if (r.canal) { if (r.e) return 0; continue; }
    for (let t = Math.max(0, falta - 2); t < falta + r.w + j.w + 4; t += 2) if ((m.tick + Math.floor(t)) % (r.prendido + r.apagado) >= r.apagado - 2) return 0;
  }
  return pide;
}

/** Por qué parte del camino va cada bot. */
const van = new WeakMap<Jugador, { c: Paso[]; k: number }>();
/** Donde se aletea: sigue la curva por la que voló la persona, a unos pasos. Nunca va por donde ella no pasó. */
export function vuela(m: Mundo, j: Jugador, e: Equipo): number | null {
  const x = m.portal.x + 2, pies = j.y + j.h;
  if (m.abierto && Math.abs(j.x - x) < 5 * T) return Math.abs(j.x - x) < 8 ? alPortal(m, j) : hacia(j, x);
  // Sin más pozos hasta el portal ya no se vuela: camina, como en cualquier nivel.
  const firme = (a: number) => { for (let q = a; q < x; q += T / 2) if (!e.suelo(m, q)) return false; return true; };
  if (j.piso && j.x < x && firme(j.x)) return null;
  // Primero la que ya entró al portal, después la que va adelante.
  const [g] = m.jugadores.filter((q) => e.camino.get(q.id)?.length).sort((p, q) => +q.dentro - +p.dentro || q.x - p.x);
  if (!g) return null;
  const lejos = (p: Paso) => Math.abs(p.x - j.x) + Math.abs(p.pies - pies) / 2, suyo = e.camino.get(g.id)!, sirve = (q: Paso[]) => q.some((p) => lejos(p) < 5 * T);
  const c = sirve(suyo) ? suyo : e.viejos.find(sirve) ?? suyo;
  // Todavía no voló: la esperan antes del primer pozo.
  if (c.every((p) => p.piso)) return null;
  // Sigue desde donde iba, sin volver atrás; si quedó lejos, busca de nuevo la parte más cercana.
  const v = van.get(j), iba = v && v.c === c && v.k < c.length && lejos(c[v.k]) < 5 * T ? v.k : -1;
  let k = Math.max(0, iba);
  for (let i = iba < 0 ? c.length - 1 : Math.min(iba + 30, c.length - 1), menos = Infinity; i >= Math.max(0, iba); i--) {
    const d = lejos(c[i]);
    if (d < menos) { menos = d; k = i; }
    if (d < 14) break;
  }
  van.set(j, { c, k });
  const cerca = (!g.dentro || c !== suyo) && c.length - k < 40;
  if (cerca && (j.piso || c[c.length - 1].piso)) return j.piso ? 0 : null;
  // Salen de a uno.
  if (j.piso && m.jugadores.some((q) => q !== j && vivo(q) && Math.abs(q.x - j.x) < 5 * T && (!q.piso || !e.esBot(q) ? q.x > j.x - 2 : q.x > j.x || (q.x === j.x && q.id < j.id)))) return 0;
  const va = c[Math.min(k + 4, c.length - 1)];
  return (cerca ? 0 : hacia(j, va.x)) | (pies > va.pies + 2 && j.vy > -0.33 ? pulso(m, SALTAR) : 0);
}
