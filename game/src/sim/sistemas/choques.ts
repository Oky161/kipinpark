// Qué ocupa lugar y qué choca con qué.
import { PISO_AVISO, SOLIDOS, T, VIDRIO } from '../constantes';
import { entra, solapeX, toca } from '../geometria';
import { cuerpo } from './cuerpo';
import type { Mundo } from '../mundo';
import type { Caja, Jefe, Jugador, Movil, Puente } from '../tipos';

/** Ni en el portal, ni guardado por otro, ni en el vehículo, ni esperando reaparecer. */
export const enJuego = (j: Jugador): boolean => !j.dentro && !j.muerto && !j.en && j.auto <= 0;

/** Lo que se mueve y no es una persona. */
export const cosas = (w: Mundo): Movil[] => [...w.bloques, ...w.ascensores, ...w.plataformas];
export const moviles = (w: Mundo): Movil[] => [...w.presentes(), ...cosas(w)];
/** Todo lo que ocupa lugar, con el vehículo. */
export const cuerpos = (w: Mundo): Caja[] => (w.vehiculo && !w.vehiculo.muerto ? [...moviles(w), w.vehiculo] : moviles(w));

export function solido(w: Mundo, f: number, k: number): boolean {
  const c = w.nivel.mapa[f]?.[k];
  return !!c && SOLIDOS.includes(c);
}

const BORDE = VIDRIO.borde;
const tapa = (j: Jefe, c: Caja): boolean => { const q = cuerpo(j); return !!q && toca(c, q); };

/** ¿Toca alguna de las casillas del puente que ya aparecieron? */
function sobrePuente(p: Puente, c: Caja): boolean {
  if (p.sale) return toca(c, { x: p.sale > 0 ? p.x : p.x + p.w - p.largo, y: p.y, w: p.largo, h: p.h });
  if (!toca(c, p)) return false;
  if (!p.huecos.length) return true;
  for (let k = Math.max(0, Math.floor((c.x - p.x) / T)); k * T < Math.min(p.w, c.x + c.w - p.x); k++) if (!p.huecos.includes(k)) return true;
  return false;
}

/** El vidrio de la lámpara es hueco y le falta el piso: dos paredes finas y un techo. */
const tocaVidrio = ({ x, y, w, h }: Caja, c: Caja): boolean => toca(c, { x, y, w, h })
  && (c.y < y + BORDE || c.x < x + BORDE || c.x + c.w > x + w - BORDE);

/** `firme`: sin contar las rampas resbalosas, que no alcanzan para hacer pie. */
export function paredEn(w: Mundo, c: Caja, firme = false): boolean {
  // Volando, el borde de arriba es techo: si no, se pasa por encima de todo. En nave, el de abajo también.
  if (c.x < 0 || c.x + c.w > w.ancho || ((w.reglas.vuelo || w.reglas.naves) && c.y < 0) || (w.reglas.naves && c.y + c.h > w.alto)) return true;
  for (let f = Math.floor(c.y / T); f <= Math.floor((c.y + c.h - 1) / T); f++)
    for (let k = Math.floor(c.x / T); k <= Math.floor((c.x + c.w - 1) / T); k++)
      if (solido(w, f, k)) return true;
  return w.compuertas.some((d) => !d.abierta && toca(c, d))
    || w.medios.some((m) => toca(c, m))
    || w.ladrillos.some((l) => toca(c, l))
    || w.grietas.some((l) => toca(c, l))
    || w.puentes.some((p) => p.firme && sobrePuente(p, c))
    || (w.vidrio !== null && tocaVidrio(w.vidrio, c))
    || w.canones.some((k) => toca(c, k))
    || w.pisos.some((p) => p.t < PISO_AVISO && toca(c, p))
    || w.rampas.some((r) => !(firme && r.resbala) && entra(c, r))
    || (w.jefe !== null && tapa(w.jefe, c));
}

/** ¿La caja choca con algo, sin contar los móviles de `sin`? Es lo que más se llama: no arma listas ni mide huecos que no hagan falta. */
export function ocupado(w: Mundo, c: Caja, sin: Movil[]): boolean {
  if (paredEn(w, c)) return true;
  // El hueco bajo una caja nunca es más alto que su ancho: lo que ni así se toca queda descartado.
  const hueco = w.rampas.length ? 1 : 0;
  let b: Caja | undefined;
  const choca = (m: Movil) => c.x < m.x + m.w && m.x < c.x + c.w && c.y < m.y + m.h + m.w * hueco && m.y < c.y + c.h + c.w * hueco
    && !sin.includes(m) && toca(b ??= bulto(w, c), bulto(w, m));
  return w.jugadores.some((j) => enJuego(j) && choca(j)) || w.bloques.some((b) => !b.cayendo && choca(b)) || w.ascensores.some(choca) || w.plataformas.some(choca);
}

/** Las cajas de choque no se inclinan: en una rampa apoyan una punta y la otra queda en el aire. Cuánto le falta a esa hasta el suelo. */
export function falda(w: Mundo, c: Caja): number {
  const r = w.rampas.find((q) => entra({ x: c.x, y: c.y + 1, w: c.w, h: c.h }, q));
  if (!r) return 0;
  const x = r.sube > 0 ? c.x : c.x + c.w - 1, tope = Math.ceil(c.w / r.pend);
  let f = 0;
  while (f < tope && !paredEn(w, { x, y: c.y + c.h + f, w: 1, h: 1 })) f++;
  return f;
}

/** Lo que ocupa contando ese hueco: si no, el de atrás se metería debajo de la caja que empuja. */
export function bulto(w: Mundo, c: Caja): Caja {
  const f = w.rampas.length ? falda(w, c) : 0;
  return f ? { x: c.x, y: c.y, w: c.w, h: c.h + f } : c;
}

/** ¿Bajar `dy` lo apoya en un piso traspasable? Solo cuenta si tenía los pies por encima. */
export function apoya(w: Mundo, m: Caja, dy: number): boolean {
  const pies = m.y + m.h;
  return dy > 0 && w.pasables.some((p) => pies <= p.y && pies + dy > p.y && solapeX(m, p) > 0);
}

export function libre(w: Mundo, m: Movil, dx: number, dy: number, sin: Movil[] = [m]): boolean {
  // Los ascensores y las plataformas los atraviesan; lo que llevan encima se queda apoyado.
  if ((m.tipo === 'jugador' || m.tipo === 'bloque') && apoya(w, m, dy)) return false;
  const c = { x: m.x + dx, y: m.y + dy, w: m.w, h: m.h };
  // Las cajas chocan con el vehículo; los jugadores se suben.
  if (m.tipo === 'bloque' && w.vehiculo && !w.vehiculo.muerto && toca(c, w.vehiculo)) return false;
  if (m.tipo === 'bloque' && w.rojas.some((r) => toca(c, r))) return false;
  // El jefe parado tampoco las deja pasar.
  if (m.tipo === 'bloque' && w.jefe && !w.jefe.vencido && !w.jefe.viaje && toca(c, w.jefe)) return false;
  return !ocupado(w, c, sin);
}

/** ¿El bicho puede dar un paso hacia `s`? No, si hay algo o se termina el piso. */
export function sigue(w: Mundo, b: Caja, s: number, objetos: Movil[] = cosas(w)): boolean {
  const cerrado = (c: Caja) => paredEn(w, c) || objetos.some((o) => toca(c, o));
  const punta = { x: s > 0 ? b.x + b.w : b.x - 1, y: b.y + b.h, w: 1, h: 1 };
  return !cerrado({ x: b.x + s, y: b.y, w: b.w, h: b.h }) && (cerrado(punta) || w.pasables.some((p) => toca(punta, p)));
}

/** Cayó fuera del mapa: por abajo o, al revés, hacia el cielo. */
export const afuera = (w: Mundo, c: Caja, s: number): boolean => c.y > w.alto || (s < 0 && c.y + c.h < -T);
