// El jefe: su turno, qué lo lastima y cómo pasa de fase. Los ataques están en `ataques.ts` y lo que dice cada nivel, en su objeto `jefe`.
import { JEFE, REBOTE, ROMPE, T } from '../constantes';
import { cx, solapeX, toca } from '../geometria';
import { escalar } from '../nivel';
import { atacar, dura, lanzarCaja, pasos, punta } from './ataques';
import { emboca, mordida, perdioDiente, traga } from './boca';
import { carasJuntas, carasPisadas, faltanCaras, pisarCara } from './caras';
import { abierta, ataqueDe, bocaDe, cuerpo, faseDe, tirado } from './cuerpo';
import { devolver } from './pelotas';
import type { Mundo } from '../mundo';
import type { Caja, Foto, Jefe, Jugador, ObjetoJefe, Pelota, Viaje } from '../tipos';

/** Lo que tarda en volver a su lugar al cambiar de fase: lo mismo que la pausa. Si durara más, nunca llegaría y se lo vería quieto ahí toda la fase. */
const VUELVE = JEFE.descanso / 2;

/** `n`: cuántos juegan. */
export function nacer(o: ObjetoJefe, z: Caja, fase: number, n: number): Jefe {
  const f = o.fases[fase - 1], alto = (f.ojos?.mide ?? 0) * T, { muerte } = o;
  return { ...z, datos: o, fase, golpes: f.golpes, pide: escalar(f.pide ?? 1, n), estado: 'normal', t: pasos(f.ritmo), dura: pasos(f.ritmo), turno: 0,
    dir: o.mira === 'der' ? 1 : -1, base: z.y + z.h, desde: z.x, viaje: null, vuelve: null, pausa: 0, vencido: false, pisaron: new Set(), suelto: 0,
    ojos: (f.ojos?.altos ?? []).map((a) => ({ alto: a, y: Math.round(z.y + z.h - a * T - alto / 2), h: alto, queda: 0 })), pelotas: new Map(), cajas: new Map(),
    vidas: typeof muerte === 'object' ? muerte.vidas + escalar(muerte.mas ?? 0, n) : -1, cero: z.x, rumbo: 1, resto: 0, caras: new Map(), dientes: [], enteros: 0 };
}

/** Un paso del jefe. */
export function moverJefe(w: Mundo): void {
  const j = w.jefe;
  if (!j) return;
  if (j.vencido) { j.t = Math.max(0, j.t - 1); return; }
  if (!j.cajas.size) for (const b of w.bloques) j.cajas.set(b, { x: b.x, y: b.y });
  if (j.pausa) {
    if (--j.pausa === JEFE.descanso / 2) { w.pasarFase(j.fase + 1); return; }
    if (j.vuelve && ++j.vuelve.t >= VUELVE) j.vuelve = null;
    return;
  }
  // Lastiman también en el aire. Recién caídos se quedan quietos por un momento.
  for (const b of w.bichos) {
    if (!b.vuelo) continue;
    if (b.vuelo.t < JEFE.salto) volar(b, b.vuelo, JEFE.salto);
    else if (++b.vuelo.t > JEFE.salto + JEFE.aterriza) b.vuelo = undefined;
  }
  moverOjos(w, j);
  destrabar(w, j);
  if (j.viaje) {
    // Si cae sobre una caja, la saca del medio.
    if (j.viaje.t < JEFE.salto) { if (volar(j, j.viaje, JEFE.salto)) for (const b of w.bloques) if (toca(b, j)) lanzarCaja(j, b); }
    else if (++j.viaje.t > JEFE.salto + JEFE.aterriza) { j.viaje = null; descansar(j); }
    return;
  }
  if (tragar(w, j)) return;
  if (!faseDe(j).patron.length && j.estado === 'normal') return;
  j.t--;
  if (j.estado === 'mareado') { if (j.t <= 0 || despierta(w, j)) seguir(w, j); return; }
  const a = ataqueDe(j);
  if (j.estado === 'ataca') { if (atacar(w, j, a, j.dura - j.t - 1) || j.t <= 0) seguir(w, j); return; }
  if (j.t > 0) return;
  j.desde = j.x; j.suelto = 0;
  if (j.estado === 'avisa') cambiar(j, 'ataca', dura(a));
  else if (!saltar(w, j)) cambiar(j, 'avisa', pasos(a.aviso));
}

function cambiar(j: Jefe, estado: Jefe['estado'], t: number): void { j.estado = estado; j.t = j.dura = t; }
const descansar = (j: Jefe) => cambiar(j, 'normal', pasos(faseDe(j).ritmo));

/** Lo que le pasa en la boca: la caja que le llega y los dientes que le rompen. Devuelve si le dolió. */
function tragar(w: Mundo, j: Jefe): boolean {
  const b = mordida(w, j);
  const come = !!b && abierta(j) && toca(bocaDe(j)!, b);
  if (b) lanzarCaja(j, b);
  if (come) { golpear(w, j); return true; }
  if (!perdioDiente(w, j)) return false;
  if (!w.grietas.length) golpear(w, j);
  if (j.pausa) return true;
  // Saca la lengua, y con ella a quien lo mordió: también vencido.
  j.turno = faseDe(j).patron.findIndex((a) => a.tipo === 'lengua');
  if (j.vencido) return true;
  cambiar(j, 'mareado', dura(ataqueDe(j)));
  return true;
}

/** Terminó un ataque o se le pasó el mareo: le toca el que sigue. */
function seguir(w: Mundo, j: Jefe): void {
  const estaba = j.estado === 'mareado';
  j.turno++;
  j.estado = 'normal'; // tirado sería un obstáculo para él mismo
  if (!saltar(w, j, estaba)) descansar(j);
}

/** Si la próxima embestida sale de otro lado, va hasta ahí de un salto, sin lastimar. `siempre`: aunque ya esté, para dejar salir a los que tiene encima. */
function saltar(w: Mundo, j: Jefe, siempre = false): boolean {
  const { patron } = faseDe(j), a = patron.map((_, i) => patron[(j.turno + i) % patron.length]).find((q) => q.tipo === 'embiste');
  if (a?.tipo !== 'embiste') return false;
  const s = a.desde === 'der' ? 1 : -1, x = punta(w, j, s);
  j.dir = -s;
  if (x === j.x && !siempre) return false;
  j.viaje = { x0: j.x, y0: j.y, x1: x, y1: j.y, t: 0 };
  cambiar(j, 'mareado', JEFE.salto);
  return true;
}

/** Por dónde va un salto en arco. */
const arco = (v: Viaje, total: number): { x: number; y: number } => {
  const k = v.t / total;
  return { x: Math.round(v.x0 + (v.x1 - v.x0) * k), y: Math.round(v.y0 + (v.y1 - v.y0) * k - 4 * k * (1 - k) * 5 * T) };
};
/** Un paso del salto. Devuelve si llegó. */
function volar(c: Caja, v: Viaje, total: number): boolean {
  v.t++;
  Object.assign(c, arco(v, total));
  return v.t >= total;
}

/** Sigue tirado mientras alguien sostenga la caja que lo frenó. */
function despierta(w: Mundo, j: Jefe): boolean {
  if (faseDe(j).debil !== 'pisar') return false;
  const c = cuerpo(j)!, cerca = { x: c.x - 10, y: c.y, w: c.w + 20, h: c.h };
  j.suelto = w.bloques.some((b) => b.lado === -j.dir && b.hay >= b.pide && toca(b, cerca)) ? 0 : j.suelto + 1;
  return j.suelto > JEFE.suelta;
}

// ---------- Lo que lo lastima ----------

/** Le cae en la panza: rebota y cuenta una vez cada uno. */
export function pisarJefe(w: Mundo, j: Jefe, p: Jugador): void {
  pisarCara(w, j, p);
  const c = faseDe(j).debil === 'pisar' && tirado(j) ? cuerpo(j) : null;
  if (!c || p.s < 0 || p.vy < 0 || p.y + p.h !== c.y || solapeX(p, c) <= 0) return;
  Object.assign(p, { vy: -REBOTE, restoY: 0, coyote: 0, buffer: 0, envion: 0, inercia: 0, salto: 0, piso: false });
  j.pisaron.add(p.id);
}

/** Cada pelota recuerda quiénes la tocaron: para lastimarlo tienen que ser varios. */
export function anotarToque(j: Jefe, p: Pelota, id: number): void {
  if (!j.pelotas.has(p)) j.pelotas.set(p, { de: new Set(), quieta: 0 });
  j.pelotas.get(p)!.de.add(id);
}
const pases = (j: Jefe, p: Pelota): number => (faseDe(j).debil === 'pelota' ? Math.max(0, j.pide - (j.pelotas.get(p)?.de.size ?? 0)) : 0);

/** La pelota pegó de costado en `c`: cierra el ojo que tenga adelante. */
export function pelotazo(w: Mundo, j: Jefe, p: Pelota, c: Caja): void {
  if (faseDe(j).debil !== 'pelota' || j.pausa || j.vencido || j.estado === 'mareado' || !toca(c, j) || pases(j, p)) return;
  if (faseDe(j).boca) {
    if (!emboca(j, c)) return;
    devolver(p);
    for (const q of j.pelotas.values()) q.de.clear();
    golpear(w, j);
    return;
  }
  if (Math.abs(p.vx) < ROMPE) return;
  const o = j.ojos.find((q) => !q.queda && c.y < q.y + q.h && q.y < c.y + c.h);
  if (!o) return;
  o.queda = pasos(faseDe(j).ojos!.dura ?? 1);
  if (j.ojos.some((q) => !q.queda)) return;
  // La que ya pasó por varios sigue sirviendo hasta que el golpe entra.
  for (const q of j.pelotas.values()) q.de.clear();
  golpear(w, j);
}

function golpear(w: Mundo, j: Jefe): void {
  cambiar(j, 'mareado', JEFE.aturdido);
  if (--j.golpes) return;
  w.tiros = []; w.bichos = [];
  if (j.fase < j.datos.fases.length) { j.pausa = JEFE.descanso; return; }
  j.vencido = true;
  // Las cajas se van con él: si no, el último se quedaría sin nadie que lo ayude a pasarlas.
  w.bloques = [];
  j.t = j.dura = JEFE.cae;
}

/** Al final de cada paso, ya con todos movidos. */
export function contarPisadas(w: Mundo): void {
  const j = w.jefe;
  if (j && carasJuntas(w, j)) { golpear(w, j); return; }
  if (!j || !tirado(j) || faseDe(j).debil !== 'pisar' || j.pisaron.size < j.pide) return;
  golpear(w, j);
  if (!j.pausa && !j.vencido) seguir(w, j);
}

function moverOjos(w: Mundo, j: Jefe): void {
  const { mueve = 0 } = faseDe(j).ojos ?? {};
  for (const o of j.ojos) {
    if (o.queda) o.queda--;
    // Sube y vuelve en 9 segundos.
    if (mueve) o.y = Math.round(j.base - (o.alto + mueve * (1 - Math.cos(w.tick * Math.PI / 270)) / 2) * T - o.h / 2);
  }
}

/** Una pelota que se queda arriba de los ladrillos no la alcanza nadie: vuelve a su lugar. */
function destrabar(w: Mundo, j: Jefe): void {
  for (const p of w.pelotas) {
    if (!j.pelotas.has(p)) j.pelotas.set(p, { de: new Set(), quieta: 0 });
    const q = j.pelotas.get(p)!, sobreLadrillo = Math.abs(p.vy) < 1 && w.ladrillos.some((l) => toca({ ...p, y: p.y + 1 }, l));
    q.quieta = sobreLadrillo ? q.quieta + 1 : 0;
    if (q.quieta > JEFE.trabada) { devolver(p); q.quieta = 0; }
  }
}

/** ¿Alcanza a `p` con la boca, los costados o las púas? Con púas es redondo: las esquinas no lastiman. */
export function hiere(j: Jefe, p: Caja): boolean {
  if (traga(j, p) || (j.datos.filos && j.estado !== 'mareado' && !j.pausa && !j.vencido && toca(p, { x: j.x - 1, y: j.y, w: j.w + 2, h: j.h }))) return true;
  if (!j.datos.puas || j.estado === 'mareado' || j.pausa || j.vencido) return false;
  const r = j.w / 2 - 3, x = cx(j), y = j.y + j.h / 2;
  return Math.hypot(Math.max(p.x - x, 0, x - p.x - p.w), Math.max(p.y - y, 0, y - p.y - p.h)) < r;
}

export function fotoJefe(w: Mundo, j: Jefe): NonNullable<Foto['jefe']> {
  const { w: ancho, h, dir, fase, golpes, estado, vencido, vidas } = j, { debil, boca } = faseDe(j);
  const { x, y } = j.vuelve ? arco(j.vuelve, VUELVE) : j;
  // Las caras se muestran como ojos: cerrado, el que ya recibió.
  const ojos = debil === 'caras' ? carasPisadas(w, j).map((cerrado, i) => ({ y: y + i * h / 2, h: h / 2, cerrado }))
    : j.ojos.map((o) => ({ y: o.y, h: o.h, cerrado: o.queda > 0 }));
  return { x: x + (debil === 'caras' ? j.resto : 0), y, w: ancho, h, dir, fase, golpes, estado, vencido, va: j.dura === Infinity || !j.dura ? 0 : Math.round((1 - j.t / j.dura) * 100) / 100,
    faltan: debil === 'pisar' && tirado(j) ? Math.max(0, j.pide - j.pisaron.size) : faltanCaras(w, j), vidas, ojos, pases: w.pelotas.map((p) => pases(j, p)),
    hace: boca && (estado === 'avisa' || estado === 'ataca') ? ataqueDe(j).tipo : null };
}
