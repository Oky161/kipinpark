// Acomodar la pieza propia en el tablero con bocas. Cada uno decide la suya y cuenta con las de los bots que ya van cayendo derecho.
import { celdas, Encastre, muro, Pieza } from '../sim/encastre';
import { BAJAR, DER, IZQ, SALTAR } from '../sim/teclas';
import type { Mundo } from '../sim/mundo';

interface Meta { pieza: Pieza; x: number; giro: number; vio: string; ocupa: number[]; baja: boolean; entro: number;
  /** Cuándo eligió: los que eligen después cuentan con su lugar ocupado. */
  turno: number;
  /** Dónde estaba y hace cuántos pasos que empuja sin correrse. */
  estaba: number; trabada: number }
const metas = new WeakMap<Encastre, Map<number, Meta>>();
/** Primera fila libre de muros. */
const SALE = 4;

export function acomodar(m: Mundo, id: number): number {
  const e = m.encastre!, p = e.turnos.find((t) => t.id === id)?.pieza;
  if (!metas.has(e)) metas.set(e, new Map());
  const todas = metas.get(e)!;
  if (!p) { todas.delete(id); return 0; }
  let g = todas.get(id);
  if (g?.pieza === p && g.baja) return BAJAR;
  if (g?.pieza !== p) { g = { pieza: p, x: p.x, giro: p.giro, vio: '', ocupa: [], baja: false, entro: p.x + 1, turno: Infinity, estaba: p.x, trabada: 0 }; todas.set(id, g); }
  // Adentro de la boca no hay para dónde ir: baja hasta salir.
  if (Math.min(...celdas(p.forma, p.giro).map(([, b]) => p.y + b)) < SALE) return p.y + 2 < SALE ? BAJAR : 0;
  if (g.turno === Infinity) g.turno = m.tick * 10 + e.turnos.findIndex((t) => t.id === id);
  const base = [...e.fijas], yo = g.turno;
  todas.forEach((q, de) => { if (de !== id && q.vio && q.turno < yo) q.ocupa.forEach((c) => { base[c] = 9; }); });
  const vio = base.join('');
  const antes = [...todas.values()].filter((q) => q !== g && q.vio && q.turno < yo);
  if (g.vio !== vio) { g.vio = vio; elegir(e, p, base, g, antes); }
  // En pasos impares se aprieta y en los pares se suelta: cada toque cuenta como uno nuevo.
  if (p.giro !== g.giro) return m.tick % 6 ? 0 : SALTAR;
  if (p.x !== g.x) {
    // Otra le tapa el paso: elige de nuevo sin contar con pasar por ahí.
    g.trabada = g.estaba === p.x ? g.trabada + 1 : 0;
    g.estaba = p.x;
    if (g.trabada > 30) { g.trabada = 0; elegir(e, p, base, g, antes, e.turnos.flatMap((t) => (t.pieza && t.pieza !== p ? celdas(t.pieza.forma, t.pieza.giro).map(([a, b]) => (t.pieza!.y + b) * e.w + t.pieza!.x + a) : []))); }
  }
  if (p.x !== g.x) return m.tick % 5 ? 0 : p.x < g.x ? DER : IZQ;
  // Si apoya sobre una que todavía no llegó, la espera: si no, caería en el lugar de la otra.
  const debajo = (q: Meta) => q.ocupa.some((c) => g!.ocupa.some((d) => c % e.w === d % e.w && c > d));
  if (antes.some(debajo)) return 0;
  g.baja = true;
  return 0;
}

/** Donde el tablero queda más parejo: cuentan los huecos, los cambios de lleno a vacío, los pozos angostos y la altura; completar filas suma. */
function elegir(e: Encastre, p: Pieza, base: number[], g: Meta, antes: Meta[], tapadas: number[] = []): void {
  // En el aire no se atraviesan: mejor quedar del lado de las otras en el que ya está. Y lejos de las bocas, que taparlas pierde.
  const cruza = (x: number) => antes.some((q) => Math.abs(q.pieza.y - p.y) < 6 && (q.pieza.x < p.x ? x < q.x + 1 : x > q.x - 1));
  const cabe = (x: number, y: number, giro: number) => celdas(p.forma, giro).every(([a, b]) => x + a >= 0 && x + a < e.w && y + b < e.h && !muro(x + a, y + b) && !(y + b >= 0 && base[(y + b) * e.w + x + a]));
  const lejos = e.turnos.length > 4 ? 6 : 2;
  let mejor = Infinity;
  for (let giro = 0; giro < 4; giro++) for (let x = -1; x < e.w; x++) {
    let y = p.y, llega = cabe(p.x, y, giro);
    for (let v = p.x; llega && v !== x; v += Math.sign(x - v)) llega = cabe(v + Math.sign(x - v), y, giro) && !(tapadas.length && celdas(p.forma, giro).some(([a, b]) => tapadas.includes((y + b) * e.w + v + Math.sign(x - v) + a)));
    if (!llega ) continue;
    while (cabe(x, y + 1, giro)) y++;
    const cs = celdas(p.forma, giro), ocupa = cs.map(([a, b]) => (y + b) * e.w + x + a), t = [...base];
    ocupa.forEach((c) => { t[c] = 9; });
    const hay = (k: number, f: number) => k < 0 || k >= e.w || f >= e.h || (f >= 0 && t[f * e.w + k] > 0);
    // Entre dos lugares parecidos, el de más cerca: así no se cruzan en el aire.
    let nota = 4.5 * (e.h - y - cs.reduce((q, [, v]) => q + v, 0) / cs.length) + Math.abs(x + 1 - g.entro) * lejos + (cruza(x) ? 40 : 0) + 3 * Math.max(0, 11 - Math.min(...cs.map(([, v]) => y + v))) ** 2;
    for (let f = 0; f < e.h; f++) {
      let llenas = 0, cambios = 0;
      for (let k = 0; k <= e.w; k++) { if (hay(k, f)) llenas++; if (hay(k, f) !== hay(k - 1, f)) cambios++; }
      nota += cambios * 3.2 - (llenas === e.w + 1 ? 13.6 : 0);
    }
    for (let k = 0; k < e.w; k++) {
      let tapa = false, pozo = 0;
      for (let f = 0; f < e.h; f++) {
        const lleno = hay(k, f);
        if (lleno !== hay(k, f - 1)) nota += 9.3;
        if (lleno) tapa = true; else if (tapa) nota += 7.9;
        pozo = !lleno && hay(k - 1, f) && hay(k + 1, f) ? pozo + 1 : 0;
        nota += pozo * 3.4;
      }
    }
    if (nota < mejor) { mejor = nota; Object.assign(g, { x, giro, ocupa }); }
  }
}
