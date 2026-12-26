// Bichos, tiros, rayos, fantasmas y obstáculos de la oleada: cómo se mueven y qué mata a quien lo toca.
import { ANCHO_VISTA, FANTASMA, HUECO, LADRON, LADRON_ESPERA, LENTO, NIEBLA_ESPERA, T } from '../constantes';
import { cx, cy, toca } from '../geometria';
import { cosas, paredEn, sigue } from './choques';
import { cinta } from './cintas';
import { sinRayo } from './cuerpo';
import { correrDibujo } from './dibujo';
import { quema } from './escudos';
import { activo } from './mecanismos';
import { pelotear } from './fronton';
import { moverPelotas } from './pelotas';
import { muerden } from './plantas';
import type { Mundo } from '../mundo';
import type { Caja, Jugador, Movil, Tiro } from '../tipos';

export function peligros(w: Mundo): void {
  const objetos = cosas(w), cerrado = (c: Caja) => paredEn(w, c) || objetos.some((o) => toca(c, o));
  moverBichos(w, objetos);
  dispararCanones(w, cerrado);
  for (const r of w.rayos) {
    const t = w.tick % (r.prendido + r.apagado);
    r.e = r.canal && activo(w, r.canal) ? 0 : t >= r.apagado ? 2 : t >= r.apagado - 45 ? 1 : 0;
    if (w.jefe) r.e = sinRayo(w.jefe, r);
  }
  perseguir(w);
  if (w.reglas.fronton) pelotear(w); else moverPelotas(w);
  if (w.reglas.oleada) soltar(w);
}

/** Lo que mata a jugadores y vehículo, sin contar bichos, rocas ni jefes. Entre dos fases, nada. */
export const mortales = (w: Mundo): Caja[] => (w.jefe?.pausa ? [] : [...w.espinas, ...w.tiros, ...w.prohibidos, ...w.fantasmas, ...muerden(w), ...w.rayos.filter((r) => r.e === 2).map((r) => quema(w, r)), ...w.rojas]);

/** Van y vienen: dan la vuelta en paredes y bordes. */
function moverBichos(w: Mundo, objetos: Movil[]): void {
  w.bichos = w.bichos.filter((b) => b.clase || !w.bloques.some((o) => toca(b, o)));
  const va = w.tick % LENTO / LENTO;
  if (!va && w.reglas.chocan) chocar(w.bichos.filter((b) => !b.vuelo));
  for (const b of w.bichos) {
    if (b.vuelo) continue;
    if (va) { if (sigue(w, b, b.dir, objetos)) correrDibujo(w, b, b.dir * va); continue; }
    // Si lo frena algo sobre una cinta que lo empuja para ahí, se queda: dándose vuelta no llegaría a ningún lado.
    if (!sigue(w, b, b.dir, objetos)) { if (Math.sign(cinta(w, b)) !== b.dir) b.dir = -b.dir; } else b.x += b.dir;
  }
}

/** Los que en este paso se van a tocar de frente se dan vuelta los dos. */
function chocar(bs: Mundo['bichos']): void {
  const va = (b: Mundo['bichos'][number]) => ({ x: b.x + b.dir, y: b.y, w: b.w, h: b.h });
  bs.forEach((a, i) => bs.slice(i + 1).forEach((b) => {
    if ((cx(b) - cx(a)) * a.dir <= 0 || a.dir === b.dir || !toca(va(a), va(b))) return;
    a.dir = -a.dir; b.dir = -b.dir;
  }));
}

/** ¿Hay un escudo contra la boca por donde sale? Pegado a ella queda un poco adentro del cañón o del jefe, detrás de donde nace el tiro. */
export const tapado = (w: Mundo, t: Tiro): boolean => {
  const boca = { x: t.x - (t.dir > 0 ? 4 : 0), y: t.y, w: t.w + 4, h: t.h };
  return w.escudos.some((e) => e.de && toca(boca, e));
};

/** Los tiros mueren contra cualquier cosa sólida, así que un bloque sirve de escudo. */
function dispararCanones(w: Mundo, cerrado: (c: Caja) => boolean): void {
  for (const c of w.canones) {
    c.apagado = !!c.canal && activo(w, c.canal);
    if (c.apagado || w.tick % c.cada) continue;
    const tiro = { id: w.tirados++, dir: c.dir, x: c.dir > 0 ? c.x + c.w : c.x - 8, y: c.y + 5, w: 8, h: 6, vel: c.vel };
    if (!tapado(w, tiro)) w.tiros.push(tiro);
  }
  for (const t of w.tiros) t.x += t.dir * t.vel;
  const escudos = w.escudos.filter((e) => e.de);
  w.tiros = w.tiros.filter((t) => !cerrado(t) && !escudos.some((e) => toca(t, e)));
}

/** Los fantasmas van hacia el jugador más cercano, salvo que alguien los esté mirando. Atraviesan paredes. */
function perseguir(w: Mundo): void {
  const js = w.presentes(), apagado = !!w.reglas.ladron && w.tick < LADRON_ESPERA;
  for (const f of w.fantasmas) {
    f.quieto = apagado || js.some((j) => (cx(f) - cx(j)) * j.dir > 0 && Math.abs(cx(f) - cx(j)) < ANCHO_VISTA);
    const lejos = (j: Jugador) => Math.hypot(cx(j) - cx(f), cy(j) - cy(f));
    const [j] = [...js].sort((a, b) => lejos(a) - lejos(b));
    if (f.quieto || !j || (!w.reglas.ladron && w.tick < NIEBLA_ESPERA)) continue;
    f.resto += w.reglas.ladron ? LADRON : FANTASMA;
    if (f.resto < 1) continue;
    // El ladrón que pasa cerca de la lámpara suelta va por ella.
    const luz = w.reglas.ladron && !w.ladron && w.farol.de < 0 && Math.abs(w.farol.x - f.x) < 7 * T, x = luz ? w.farol.x + 5 : cx(j), y = luz ? w.farol.y + 6 : cy(j);
    for (; f.resto >= 1; f.resto--) {
      f.x += Math.sign(Math.round(x - cx(f)));
      if (w.reglas.ladron || w.tick % 2) f.y += Math.sign(Math.round(y - cy(f)));
    }
  }
}

/** Suelta obstáculos cada vez más seguidos y rápidos, y suma puntos por los que pasan. */
function soltar(w: Mundo): void {
  const o = w.reglas.oleada!, suelo = w.alto - T;
  const ritmo = 1 + Math.min(1.2, w.tick / 60 / 60);
  if (w.tick >= w.lanzadas) {
    w.lanzadas = w.tick + Math.round(o.cada * 60 / ritmo);
    const id = w.tick, v = o.vel * ritmo;
    if (o.tipo === 'columnas') {
      const hueco = Math.round(((o.hueco ?? HUECO) + 1 - ritmo) * T), y = Math.round(T + w.sorteo() * (suelo - 2 * T - hueco));
      w.rocas.push({ id, x: w.ancho, y: 0, w: 22, h: y, vx: -v, resto: 0, cuenta: true });
      w.rocas.push({ id: id + 0.5, x: w.ancho, y: y + hueco, w: 22, h: suelo - y - hueco, vx: -v, resto: 0, cuenta: false });
    } else {
      const s = w.sorteo() < 0.5 ? 1 : -1, ancho = w.sorteo() < 0.3 ? 16 : 12;
      w.rocas.push({ id, x: s > 0 ? -ancho : w.ancho, y: suelo - 10, w: ancho, h: 10, vx: s * v, resto: 0, cuenta: true });
    }
  }
  for (const c of w.rocas) { c.resto += c.vx; const p = Math.trunc(c.resto); c.x += p; c.resto -= p; }
  w.rocas = w.rocas.filter((c) => {
    const sigue = c.vx > 0 ? c.x < w.ancho : c.x + c.w > 0;
    if (!sigue && c.cuenta) w.puntos++;
    return sigue;
  });
}
