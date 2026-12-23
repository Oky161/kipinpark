// "El Rodador": sostener la caja si faltan manos o saltarle a la panza. Lo usan los bots de la sala y los de las pruebas.
import { BAJAR, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../sim/mundo';
import { hacia, ir, pasar, pulso } from './andar';

/** Va hasta el bicho y le cae encima. */
export const aplastar = (m: Mundo, j: Jugador, b: { x: number; y?: number }): number =>
  // Desde un escalón se deja caer encima: saltando, el escalón lo ataja.
  (j.piso && (b.y ?? 0) >= j.y + j.h - 4 && Math.abs(b.x - j.x) < 30 ? hacia(j, b.x) || pulso(m, BAJAR) : !j.piso || Math.abs(b.x - j.x) < 30 ? hacia(j, b.x) | (j.piso || j.vy < 0 ? pulso(m, SALTAR) : 0) : ir(m, j, b.x > j.x ? 1 : -1));
/** Dónde van a caer los bichos que está por soltar, o que ya vienen en el aire. */
export const caen = (m: Mundo): number[] => {
  const q = m.jefe!, { patron } = q.datos.fases[q.fase - 1], a = patron[q.turno % patron.length];
  return [...m.bichos.flatMap((b) => (b.vuelo ? [b.vuelo.x1] : [])), ...(a.tipo === 'suelta' && q.estado === 'avisa' ? a.en.map((k) => k * T) : [])];
};

/** Entre dos fases, en fila detrás de la caja con la que van a frenarlo primero. */
const esperar = (m: Mundo, j: Jugador): number => {
  const fila = [...m.jugadores].sort((a, b) => a.x - b.x || a.id - b.id);
  return pasar(m, j, Math.max(...m.bloques.map((b) => b.x)) - 20 - (fila.length - 1 - fila.indexOf(j)) * 13);
};

/** El reparto de cada partida; con personas, de cada grupo de bots. */
const repartos = new WeakMap<object, number[]>();
/** Los más cercanos a la caja del lado por el que viene la sostienen; el resto espera atrás y le salta a la panza cuando queda tirado. */
export const rodador = (m: Mundo, j: Jugador, bots?: ReadonlySet<number>): number => {
  const q = m.jefe!, n = m.jugadores.length, s = -q.dir, sostienen = Math.ceil(n / 2);
  if (q.pausa) return esperar(m, j);
  const de = bots ?? m;
  const contra = s > 0 ? DER : IZQ, atras = s > 0 ? IZQ : DER;
  const caja = [...m.bloques].sort((a, b) => (b.x - a.x) * s)[0], borde = s > 0 ? caja.x - j.w : caja.x + caja.w;
  const lejos = (p: Jugador): number => (borde - p.x) * s, subido = (p: Jugador): boolean => !!p.piso && p.y + p.h < q.base;
  // Primero los que ya están del lado de empujar, del más cercano al más lejano; quien quedó arriba de otro, al final.
  const puesto = (p: Jugador): number => (lejos(p) < 0 ? 1000 : 0) + Math.abs(lejos(p)) + (subido(p) ? 300 : 0) + p.id / 100;
  // Con personas: primero los que ya están contra la caja, después los demás bots y al final las demás personas, que van a pisar.
  const turno = (p: Jugador): number => (!bots || (lejos(p) >= 0 && lejos(p) < 40 && !subido(p)) ? 0 : bots.has(p.id) ? 1 : 2);
  // Una vez tirado, los que lo frenaron siguen sosteniendo.
  if (q.estado !== 'mareado' || !repartos.has(de)) repartos.set(de, [...m.jugadores].sort((a, b) => turno(a) - turno(b) || puesto(a) - puesto(b)).map((p) => p.id));
  const i = repartos.get(de)!.indexOf(j.id), afuera = q.estado === 'mareado' ? m.jugadores.filter((p) => m.bloques.some((b) => (b === caja ? lejos(p) < 0 : (b.x + b.w / 2 - p.x - p.w / 2) * s > 0)) && p.y + p.h > caja.y && !q.pisaron.has(p.id)).length : 0;
  // Ya tirado no hace falta frenarlo: si alguno quedó del otro lado de la caja, el último que sostiene va por él.
  const sostiene = i < Math.max(1, sostienen - afuera);
  // Con personas empujan todos los que están en la fila: si una se distrae, igual lo frenan.
  if (q.estado === 'ataca' && (sostiene || (bots && lejos(j) >= 0 && lejos(j) < 13 * n && !subido(j)))) return contra;
  if (m.foto().jefe!.faltan && !sostiene && !q.pisaron.has(j.id)) return hacia(j, q.x + q.w / 2 - 6) | pulso(m, SALTAR);
  // Ya le cayó encima: se corre al fondo de la panza, así entran los que faltan.
  if (m.foto().jefe!.faltan && !sostiene && q.estado === 'mareado' && lejos(j) < -caja.w) return hacia(j, s > 0 ? q.x + q.w - j.w - 2 : q.x + 2);
  const suelos = m.bichos.filter((p) => !p.vuelo).sort((a, b) => Math.abs(a.x - j.x) - Math.abs(b.x - j.x)), cerca = suelos[0];
  // Rebotando de un bicho no va a caer justo adelante del que sigue.
  if (cerca && !j.piso && Math.abs(cerca.x - j.x) >= 34 && Math.abs(cerca.x - j.x) < 60 && !q.pausa && q.estado !== 'mareado') return 0;
  if (cerca && Math.abs(cerca.x - j.x) < 34) return aplastar(m, j, cerca);
  // Se corre de donde está por caer un bicho.
  const cae = m.bichos.map((b) => b.vuelo?.x1).find((x) => x !== undefined && Math.abs(x - j.x) < 24);
  if (cae !== undefined) return pasar(m, j, j.x + (j.x >= cae ? 40 : -40));
  if (lejos(j) < 0) {
    // Quedó del lado del jefe: la caja es alta, así que vuelve subiendo primero al escalón.
    const pies = j.y + j.h, e = m.pasables.find((p) => (s > 0 ? p.x + p.w > caja.x + caja.w : p.x < caja.x));
    if (e && pies > e.y && pies > caja.y) {
      const x = s > 0 ? Math.max(caja.x + caja.w, e.x) : Math.min(caja.x - j.w, e.x + e.w - j.w);
      return hacia(j, x) | (Math.abs(j.x - x) < 8 ? pulso(m, SALTAR) : 0);
    }
    return pasar(m, j, borde - s * 8);
  }
  if (j.y + j.h < q.base && lejos(j) < 13 * n) return atras;
  if (sostiene) {
    if (lejos(j) > 4 + i * 13) return contra;
    // Mientras vuelve de un salto no hay que meterle la caja en su lugar.
    return q.viaje && (s > 0 ? caja.x + caja.w > q.viaje.x1 - 32 : caja.x < q.viaje.x1 + q.w + 32) ? 0 : contra;
  }
  // A los que andan lejos va uno solo, el que está más cerca.
  const [caza] = cerca ? m.jugadores.filter((p) => p !== j && Math.abs(p.x - cerca.x) < Math.abs(j.x - cerca.x)) : [j];
  if (!caza && q.estado !== 'ataca') return aplastar(m, j, cerca);
  let x = borde - s * (i * 13 + 8);
  while (caen(m).some((c) => Math.abs(c - x) < 24)) x -= s * 6;
  // Con personas no se acomoda por poco: si no, iría y vendría cada vez que cambia la fila.
  return hacia(j, x, bots && !caen(m).some((c) => Math.abs(c - j.x) < 24) ? 14 : 1);
};
