// La lámpara: quién la lleva y cómo cambia de manos.
import { ALTO, PASE, SOLIDOS, T, VIDRIO } from '../constantes';
import { cx, solapeX, toca } from '../geometria';
import { cuerpos, moviles } from './choques';
import { posado } from './dibujo';
import { activo } from './mecanismos';
import { subir } from './movimiento';
import { oculto } from './reglas';
import type { Mundo } from '../mundo';
import type { Caja, Jugador } from '../tipos';

/** El vidrio que tapa la lámpara: 1 cerrado, 2 levantado como para pasar por abajo; `null` si no hay. */
export const campana = (w: Mundo): number | null => (w.vidrio && (w.vidrio.base - w.vidrio.y > ALTO ? 2 : 1));

/** Lo pone donde está la lámpara. Sin botón que lo levante, no está. */
export function ponerVidrio(w: Mundo): void {
  const canal = w.reglas.campana, y = w.cuna.y + 13 - VIDRIO.h;
  if (canal && [...w.botones, ...w.dianas].some((b) => b.canal === canal)) w.vidrio = { x: w.cuna.x + 5 - VIDRIO.w / 2, y, w: VIDRIO.w, h: VIDRIO.h, base: y, canal };
}

/** Sube mientras lo sostienen, con lo que tenga encima, y baja cuando lo sueltan. Con la lámpara afuera queda arriba y no estorba. Nunca encierra ni aplasta a nadie. Mientras la lámpara no aparece, tampoco está. */
export function moverVidrio(w: Mundo): void {
  const v = w.vidrio;
  if (!v || oculto(w)) return;
  const sube = activo(w, v.canal) || w.farol.de >= 0;
  for (let i = 0; i < (sube ? VIDRIO.sube : VIDRIO.baja); i++) {
    if (sube) {
      const solido = (x: number) => SOLIDOS.includes(w.nivel.mapa[Math.floor((v.y - 1) / T)]?.[Math.floor(x / T)] ?? '#');
      if (v.base - v.y >= (w.farol.de >= 0 ? VIDRIO.lejos : VIDRIO.alza) || (v.base - v.y >= VIDRIO.alza && (solido(v.x) || solido(v.x + v.w - 1)))) return;
      const encima = moviles(w).filter((m) => (m.tipo === 'jugador' || m.tipo === 'bloque') && m.y + m.h === v.y && solapeX(m, v) > 0);
      if (!encima.every((m) => subir(w, m))) return;
      v.y--;
    } else if (v.y >= v.base || cuerpos(w).some((m) => toca(m, { ...v, y: v.y + 1 }))) return;
    else v.y++;
  }
}

/** ¿`c` la puede agarrar ahora? */
export const alcanzaFarol = (w: Mundo, c: Caja): boolean => w.farol.de < 0 && !oculto(w) && campana(w) !== 1 && toca(c, { x: w.farol.x, y: w.farol.y, w: 10, h: 12 });

/** Al chocar con alguien, la lámpara cambia de manos. Mientras sigan pegados no vuelve a pasar. */
export function pasarFarol(w: Mundo): void {
  const js = w.presentes(), antes = w.pegados;
  w.pegados = new Set();
  let a: Jugador | undefined;
  js.forEach((p, i) => js.slice(i + 1).forEach((q) => {
    const clave = `${Math.min(p.id, q.id)}-${Math.max(p.id, q.id)}`;
    // Para contar como despegados tienen que separarse un poco más que para tocarse.
    const m = antes.has(clave) ? 4 : 1;
    if (!toca({ x: p.x - m, y: p.y - m, w: p.w + 2 * m, h: p.h + 2 * m }, q)) return;
    w.pegados.add(clave);
    if (antes.has(clave)) return;
    if (p.id === w.farol.de) a ??= q; else if (q.id === w.farol.de) a ??= p;
  }));
  if (!a || w.abierto || w.tick - w.pase < PASE) return;
  w.farol.de = a.id;
  w.pase = w.tick;
}

/** Murió quien la llevaba: vuelve a donde estaba al empezar. */
export function perderFarol(w: Mundo, j: Jugador): void {
  if (w.farol.de === j.id && !w.abierto) w.farol = { ...w.cuna, de: -1 };
}

/** Con la regla `ladron`, el fantasma que toca la lámpara suelta se la lleva colgando. Abajo de una repisa de una casilla asoma apenas: se la saca quien salta desde ahí. */
export function robarFarol(w: Mundo): void {
  if (!w.reglas.ladron) return;
  if (w.farol.de >= 0) w.ladron = null;
  else w.ladron ??= w.fantasmas.find((f) => toca(f, { x: w.farol.x - 2, y: w.farol.y - 2, w: 14, h: 16 })) ?? null;
  if (w.ladron) Object.assign(w.farol, { x: w.ladron.x + 2, y: w.ladron.y + w.ladron.h + 12 });
}

/** Va sobre la cabeza de quien la tiene. */
export function llevarFarol(w: Mundo): void {
  const j = w.jugadores.find((q) => q.id === w.farol.de);
  if (j) { w.farol.x = w.medidas.length ? Math.round(cx(j)) - 5 : j.x + 1; w.farol.y = j.s > 0 ? j.y - 13 + posado(w, j).baja : j.y + j.h + 1; }
}
