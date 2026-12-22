// El bot que juega a encastrar piezas.
import { celdas, Pieza } from '../game/src/sim/encastre';
import { DER, ENTRAR, IZQ, Mundo, SALTAR } from '../game/src/sim/mundo';
import { pulso } from './bots';

/** Lleva su pieza donde el tablero queda más parejo, contando con las de los demás que ya van en caída directa. */
export const encastrador = () => {
  const metas = new Map<number, { pieza: Pieza; x: number; giro: number; vio: string; ocupa: number[]; baja: boolean }>();
  return (m: Mundo, id: number): number => {
    const e = m.encastre!, p = e.turnos.find((t) => t.id === id)!.pieza;
    if (!p) { metas.delete(id); return 0; }
    let g = metas.get(id);
    if (g?.pieza === p && g.baja) return ENTRAR;
    const base = [...e.fijas];
    metas.forEach((q, de) => { if (de !== id && q.baja) q.ocupa.forEach((c) => { base[c] = 9; }); });
    // Si el tablero cambió, lo piensa de nuevo desde donde está.
    const vio = base.join('');
    if (g?.pieza !== p || g.vio !== vio) {
      const parte = e.w / e.turnos.length, medio = parte * (e.turnos.findIndex((t) => t.id === id) + 0.5);
      let mejor = Infinity;
      g = undefined;
      const cabe = (x: number, y: number, giro: number) => celdas(p.forma, giro).every(([a, b]) => x + a >= 0 && x + a < e.w && y + b < e.h
        && !(y + b >= 0 && base[(y + b) * e.w + x + a]));
      for (let giro = 0; giro < 4; giro++) for (let x = -1; x < e.w; x++) {
        const cs = celdas(p.forma, giro), xs = cs.map(([a]) => x + a);
        // Cada uno trabaja cerca de su lugar, para no cruzarse en el aire.
        if (Math.min(...xs) < 0 || Math.max(...xs) >= e.w || xs.some((v) => Math.abs(v + 0.5 - medio) > parte / 2 + 5)) continue;
        // Tiene que poder llegar de costado, a la altura en la que está.
        let y = p.y, llega = cabe(p.x, y, giro);
        for (let v = p.x; llega && v !== x; v += Math.sign(x - v)) llega = cabe(v + Math.sign(x - v), y, giro);
        if (!llega) continue;
        while (cabe(x, y + 1, giro)) y++;
        const ocupa = cs.map(([a, b]) => (y + b) * e.w + x + a), t = [...base];
        ocupa.forEach((c) => { t[c] = 9; });
        // Cuentan los huecos, los cambios de lleno a vacío, los pozos angostos y la altura; completar filas suma.
        const hay = (k: number, f: number) => k < 0 || k >= e.w || f >= e.h || (f >= 0 && t[f * e.w + k] > 0);
        let nota = 4.5 * (e.h - y - cs.reduce((q, [, v]) => q + v, 0) / cs.length);
        for (let f = 0; f < e.h; f++) {
          let llenas = 0, cambios = 0;
          for (let k = 0; k <= e.w; k++) { if (hay(k, f)) llenas++; if (hay(k, f) !== hay(k - 1, f)) cambios++; }
          nota += cambios * 3.2 - (llenas === e.w + 1 ? 3.4 * 4 : 0);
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
        if (nota < mejor) { mejor = nota; g = { pieza: p, x, giro, vio, ocupa, baja: false }; }
      }
      if (!g) return ENTRAR;
      metas.set(id, g);
    }
    if (p.giro !== g.giro) return pulso(m, SALTAR);
    if (p.x !== g.x) return m.tick % 3 ? 0 : p.x < g.x ? DER : IZQ;
    g.baja = true;
    return 0;
  };
};
