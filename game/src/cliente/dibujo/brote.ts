// El brote que agarra a un compañero: a los tukis les sale de la planta y a los robots, de la antena.
import { Cuadro } from './cuadro';

export interface Punta { x: number; y: number; k: number }

/** Dibuja los brotes y dice por dónde viene cada uno de los atrapados. `k`: cuánto falta para que llegue, de 0 a 1. */
export function brotes({ a, f, mezcla, frente: g, cuerpo }: Cuadro): Map<number, Punta> {
  const vienen = new Map<number, Punta>();
  for (const b of f.brotes ?? []) {
    const j = f.js.find((q) => q.id === b.de), p = a.js.find((q) => q.id === b.de) ?? j;
    if (!j || !p || j.muerto || j.dentro) continue;
    const largo = Math.max(0, mezcla(a.brotes?.find((q) => q.de === b.de)?.largo ?? 0, b.largo));
    const x0 = mezcla(p.x, j.x) + j.w / 2, y = mezcla(p.y, j.y), cabeza = j.s > 0 ? y - 1 : y + j.h + 1, y1 = y + j.h / 2 - 2 * j.s, fin = x0 + b.dir * largo, x1 = fin - (b.trae ? b.dir * Math.min(7, largo) : 0);
    const robot = cuerpo(b.de).startsWith('robot'), [tallo, punta] = robot ? [0x5a6b8c, 0x9fb0c8] : [0x3d8f56, 0x6fcf6a];
    if (b.trae) vienen.set(b.trae, { x: fin, y: y1, k: Math.min(1, largo / 40) });
    // Ya recogido no tapa la cara.
    if (largo < 8) continue;
    // Sale para arriba y se dobla hacia adelante.
    const punto = (t: number) => ({ x: x0 + (x1 - x0) * t * t, y: cabeza - 5 * j.s * Math.sin(Math.PI * Math.min(1, t * 1.2)) + (y1 - cabeza) * t * t });
    g.lineStyle(2, tallo);
    for (let i = 0; i < 10; i++) { const m = punto(i / 10), n = punto((i + 1) / 10); g.lineBetween(m.x, m.y, n.x, n.y); }
    // Dos hojas abiertas, o una pinza; cerradas sobre quien trae.
    const abre = b.trae ? 5 : 3;
    g.fillStyle(punta);
    for (const s of [-1, 1]) { g.fillRect(x1 - 1, y1 + s * abre - 1, 3, 3); g.fillRect(x1 + b.dir * 2 - 1, y1 + s * (abre + 1) - 1, 4, 2); }
    g.fillRect(x1 - 1, y1 - abre, 2, abre * 2);
  }
  return vienen;
}
