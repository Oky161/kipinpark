// Devolver con la cabeza las pelotas de la regla `fronton`: dónde baja cada una, quién va y con qué parte de la cabeza le pega.
import { pasar } from './andar';
import { Reparto } from './clasicos/comun';
import { FRONTON, T } from '../sim/constantes';
import { cx, toca } from '../sim/geometria';
import { paredEn } from '../sim/sistemas/choques';
import { SALTAR } from '../sim/teclas';
import type { Jugador, Mundo } from '../sim/mundo';
import type { Caja, Pelota } from '../sim/tipos';

const ALTO = 14, LEJOS = 900, APUNTES = [-9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9];
interface Vuelo { x: number; pasos: number; /** Pasos hasta el primer ladrillo que rompe; `LEJOS` si ninguno. */ rompe: number }
interface Plan { clave: string; sube: boolean; vuelo: Vuelo; corrida: number; de: number }
const planes = new WeakMap<Mundo, Map<Pelota, Plan>>();
/** Cuántas devoluciones van desde el último ladrillo roto. */
const vanas = new WeakMap<Mundo, { ladrillos: number; van: number }>();

/** Sigue el vuelo hasta la altura de la cabeza de quien está parado en el piso. */
function seguir(m: Mundo, x: number, y: number, vx: number, vy: number): Vuelo {
  const suelo = m.alto - T - ALTO, c: Caja = { x, y, w: 10, h: 10 };
  let quedan = m.ladrillos, rx = 0, ry = 0, rompe = LEJOS;
  const pega = (dx: number, dy: number, n: number): boolean => {
    const q = { ...c, x: c.x + dx, y: c.y + dy }, dan = quedan.filter((l) => toca(q, l));
    if (!dan.length) return paredEn(m, q);
    const roce = (l: Caja) => (dx ? Math.min(q.y + q.h, l.y + l.h) - Math.max(q.y, l.y) : Math.min(q.x + q.w, l.x + l.w) - Math.max(q.x, l.x));
    const uno = dan.sort((a, b) => roce(b) - roce(a))[0];
    quedan = quedan.filter((l) => l !== uno);
    rompe = Math.min(rompe, n);
    return true;
  };
  for (let n = 1; n < LEJOS; n++) {
    rx += vx; ry += vy;
    while (Math.abs(rx) >= 1) { const s = Math.sign(rx); rx -= s; if (pega(s, 0, n)) { vx *= -1; rx = 0; } else c.x += s; }
    while (Math.abs(ry) >= 1) { const s = Math.sign(ry); ry -= s; if (pega(0, s, n)) { vy *= -1; ry = 0; } else c.y += s; }
    if (vy > 0 && c.y + c.h > suelo) return { x: c.x + 5, pasos: n, rompe };
  }
  return { x: c.x + 5, pasos: LEJOS, rompe };
}

/** Cuánto correrse del medio de la pelota para que vuelva hacia un ladrillo y baje cerca. Tras varias devoluciones sin romper nada, prueba otro ángulo: si no, el mismo rebote se repite para siempre. */
function apuntar(m: Mundo, x: number, y: number, enVano: number): number {
  const v = m.reglas.fronton!.vel * T / 60 * m.veloz;
  const notas = APUNTES.map((lejos) => {
    const angulo = Math.sign(lejos) * Math.max(FRONTON.minimo, Math.abs(lejos) / FRONTON.borde * FRONTON.angulo);
    const f = seguir(m, x - 5, y, v * Math.sin(angulo), -v * Math.cos(angulo));
    return { lejos, nota: f.rompe * 2 + Math.abs(f.x - x) * 0.5 + Math.abs(lejos) };
  }).sort((a, b) => a.nota - b.nota);
  return notas[enVano < 6 ? 0 : enVano % 5].lejos;
}

const quieta = (p: Pelota) => !p.vx && !p.vy;
/** Desde cuándo juegan las personas: los bots no largan solos. */
const arranco = new WeakMap<Mundo, number>();

/** Las teclas de quien juega a devolverlas. */
export function cabecear(m: Mundo, j: Jugador, r: Reparto): number {
  if (!planes.has(m)) planes.set(m, new Map());
  const hay = planes.get(m)!, vivos = m.presentes().filter((q) => !q.dentro), vuelan = m.pelotas.filter((p) => !quieta(p));
  let vana = vanas.get(m);
  if (vana?.ladrillos !== m.ladrillos.length) vanas.set(m, vana = { ladrillos: m.ladrillos.length, van: 0 });
  for (const p of vuelan) {
    const clave = `${p.vx},${p.vy},${m.ladrillos.length}`, antes = hay.get(p);
    if (antes?.clave === clave) { antes.vuelo.pasos--; continue; }
    if (p.vy < 0 && (hay.get(p)?.sube ?? true) === false) vana!.van++;
    const vuelo = seguir(m, p.x, p.y, p.vx, p.vy);
    hay.set(p, { clave, vuelo, corrida: apuntar(m, vuelo.x, m.alto - T - ALTO - 10, vana!.van), sube: p.vy < 0, de: antes?.de ?? 0 });
  }
  // La que baja primero elige a quien la tiene más cerca. A una persona se le deja si ya va para ahí.
  const libres = [...vivos], mias = new Map<Jugador, Pelota>();
  for (const p of [...vuelan].sort((a, b) => hay.get(a)!.vuelo.pasos - hay.get(b)!.vuelo.pasos)) {
    const plan = hay.get(p)!, x = plan.vuelo.x, d = (q: Jugador) => Math.abs(cx(q) - x) - (plan.de === q.id ? 16 : 0);
    const va = (q: Jugador) => r.son(q) || Math.abs(cx(q) - x) < 14 || (q.s !== 0 && Math.sign(x - cx(q)) === q.s && Math.abs(cx(q) - x) < plan.vuelo.pasos);
    const [q] = libres.filter(va).sort((a, b) => d(a) - d(b));
    if (!q) continue;
    plan.de = q.id;
    libres.splice(libres.indexOf(q), 1);
    mias.set(q, p);
  }
  const mia = mias.get(j);
  if (mia) {
    const { vuelo, corrida } = hay.get(mia)!, x = vuelo.x - corrida - j.w / 2;
    return Math.abs(j.x - x) < 1 ? 0 : pasar(m, j, x);
  }
  return largar(m, j, r, libres, vuelan.length, Math.min(...vuelan.map((p) => hay.get(p)!.vuelo.pasos)));
}

/** Larga otra de las que esperan, si no hay demasiadas en el aire ni una por caer. */
function largar(m: Mundo, j: Jugador, r: Reparto, libres: Jugador[], van: number, cae: number): number {
  const esperan = m.pelotas.filter(quieta);
  if (!esperan.length || van >= m.presentes().length || (van && cae < 60)) return 0;
  if (r.sala && !m.pelotas.some((p) => p.toques) && m.pelotas.length === 4) {
    if (!arranco.has(m)) arranco.set(m, m.tick);
    if (m.tick - arranco.get(m)! < r.espera * 4) return 0;
  }
  const mios = libres.filter(r.son), par = mios.flatMap((q) => esperan.map((p) => ({ q, p, d: Math.abs(cx(q) - cx(p)) }))).sort((a, b) => a.d - b.d)[0];
  if (par?.q !== j) return 0;
  const x = cx(par.p) - j.w / 2 + (cx(par.p) < m.ancho / 2 ? -3 : 3);
  return Math.abs(j.x - x) > 2 ? pasar(m, j, x) : j.piso ? (m.tick % 2 ? SALTAR : 0) : SALTAR;
}
