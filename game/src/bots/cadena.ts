// "Lanzados en verde": islas que solo se cruzan lanzado. En cada isla chica queda uno, que trae a los de atrás y los lanza para adelante; en las grandes se juntan todos. Los bots no usan la mano hasta que una persona mostró para qué sirve, y siempre pasan primero las personas.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, pulso } from './andar';
import { ACCION, acompana, BAJAR, DER, Equipo, IZQ, Juega, T, vivo } from './equipo';

export interface Isla { a: number; b: number; chica: boolean }
export const ISLAS: Isla[] = [[0, 14], [20, 24], [30, 43], [49, 53], [59, 62], [68, 81], [87, 91], [97, 100], [106, 109], [115, 144]].map(([a, b]) => ({ a: a * T, b: b * T, chica: b - a < 6 }));
export const donde = (j: Jugador) => ISLAS.findIndex((q) => j.x + j.w > q.a && j.x < q.b);
export const sueltos = (m: Mundo) => m.jugadores.filter((q) => vivo(q) && !q.en);
export const guarda = (m: Mundo, j: Jugador) => m.jugadores.find((q) => q.en === j.id);
/** ¿Hay lugar en la isla `k` donde cae el que se lanza, y nadie en el aire? */
export const hayLugar = (m: Mundo, j: Jugador, k: number) => !!ISLAS[k + 1] && !m.jugadores.some((q) => q.tiro) && sueltos(m).every((q) => q === j || q.x + q.w < ISLAS[k].b - 14 || (q.x < ISLAS[k].b && Math.abs(q.y - j.y) > 12) || q.x > ISLAS[k + 1].a + 25);
/** Quietos al borde, para que los traigan de la isla que sigue. */
export const enElBorde = (q: Jugador, k: number) => q.piso && !q.tiro && q.x > ISLAS[k].b - 20;
/** Pasos quieta para entender que espera que la lancen o la traigan. */
const PIDE = 50, LISTA = 12;

/** Lo que haría, sin caminar nunca hacia afuera de su isla. */
export const cadena: Juega = (m, j, e) => {
  const pide = porIslas(m, j, e), isla = ISLAS[donde(j)];
  if (!isla || j.en || j.tiro) return pide;
  if (pide & IZQ && j.x < isla.a + (j.piso ? 1 : 6)) return j.x < isla.a - 2 ? DER : 0;
  return pide & DER && j.x > isla.b - (j.piso ? 13 : 18) && isla.b < ISLAS[ISLAS.length - 1].b ? (j.x > isla.b - 10 ? IZQ : 0) : pide;
};
const porIslas: Juega = (m, j, e: Equipo) => {
  // Con lo que queda de verde no llega a terminar lo que empiece.
  if (m.senal() > 0 && j.piso) return 0;
  const ultima = ISLAS.length - 1;
  if (j.en) {
    const q = m.jugadores.find((p) => p.id === j.en)!, k = donde(q);
    // Del otro lado esperan para traer a quien lo lleva, que así no puede salir: se baja.
    if (q.piso && ISLAS[k + 1] && sueltos(m).some((p) => p.piso && p.dir < 0 && !p.andando && Math.abs(p.x - ISLAS[k + 1].a - 5) < 9 && !guarda(m, p))) return pulso(m, BAJAR);
    if (k < 0) return 0;
    // En una grande pasan primero las personas: si a un bot lo agarró otro, se baja.
    if (q.piso && !ISLAS[k].chica && e.esBot(q) && sueltos(m).some((p) => !e.esBot(p) && donde(p) === k)) return pulso(m, BAJAR);
    if (k < 1) return 0;
    // Llegó a una isla grande con quien lo trajo: sale, si ya hay alguien más o es la última.
    return q.piso && !ISLAS[k].chica && (k === ultima || (q.x < ISLAS[k].a + 40 && sueltos(m).filter((v) => donde(v) === k).length > 1)) ? pulso(m, BAJAR) : 0;
  }
  if (j.tiro || (!j.piso && donde(j) < 0)) return 0;
  const k = donde(j), isla = ISLAS[k];
  if (!isla) return 0;
  // Parado sobre otro se baja, todos para el mismo lado para no trabarse; junto al pozo, para adentro.
  const abajo = j.piso && !guarda(m, j) ? e.sobre(m, j) : undefined;
  if (abajo) return j.x < isla.a + (j.dir > 0 ? 5 : 1.5) * T ? DER : IZQ;
  if (k === ultima && sueltos(m).every((q) => donde(q) === ultima)) return acompana(m, j, e);
  const en = (n: number) => sueltos(m).filter((q) => donde(q) === n).sort((p, q) => q.x - p.x), aca = en(k), antes = en(k - 1), sigue = en(k + 1);
  const lejos = sueltos(m).some((q) => { const d = donde(q); return d >= 0 && d < k - 1; }), borde = isla.b - 14, gente = aca.filter((q) => !e.esBot(q));
  /** Va hasta `x` y se queda mirando hacia `s`. Ya mirando para ahí, por unos píxeles no se acomoda. */
  const mira = (x: number, s: 1 | -1) => { const d = Math.abs(j.x - x); return d > 14 ? e.pasar(m, j, x) : d > (j.dir === s ? 5 : 3) ? hacia(j, x, 3) : j.dir !== s ? (s > 0 ? DER : IZQ) : 0; };
  const mirando = (s: 1 | -1, x: number) => j.piso && Math.abs(j.x - x) <= 5 && j.dir === s;
  if (guarda(m, j)) return mirando(1, borde) ? (hayLugar(m, j, k) ? pulso(m, ACCION) : 0) : mira(borde, 1);
  // Lo pide: quieta en el borde, mirando para adelante y sin nadie guardado.
  const pide = (q: Jugador) => e.quieto(q) > PIDE && q.dir > 0 && enElBorde(q, k) && !aca.some((p) => guarda(m, p));
  const lanzaA = (q: Jugador) => (Math.abs(q.x - j.x) > 7 * T ? e.pasar(m, j, q.x - 20) : q.x < j.x ? (j.dir > 0 ? IZQ : pulso(m, ACCION)) : j.dir < 0 ? DER : pulso(m, ACCION));
  // Con uno guardado allá, primero lo lanzan: se corre de donde cae.
  if (e.mano && antes.length && !antes.some((q) => guarda(m, q))) {
    // Trae de la isla de atrás: en una chica, a todos; en una grande, al último que quedó.
    const q = antes[0], solo = antes.length === 1 && !lejos, personas = antes.some((p) => !e.esBot(p));
    const toca = isla.chica ? aca.length === 1 && (solo || !ISLAS[k - 1].chica) : solo && aca.filter((p) => e.esBot(p)).pop() === j;
    if (toca) {
      const lista = enElBorde(q, k - 1) && (e.esBot(q) ? !personas : e.quieto(q) > LISTA && q.dir > 0);
      return mirando(-1, isla.a + 5) ? (lista ? pulso(m, ACCION) : 0) : mira(isla.a + 5, -1);
    }
  }
  if (isla.chica) {
    if (aca.length > 1) {
      const otro = aca[0] === j ? aca[1] : aca[0];
      // Adelante, lanza al de atrás; atrás, a la persona que se lo pide.
      if (e.mano && (aca[0] === j ? e.esBot(otro) ? aca.every((q) => e.esBot(q)) || !gente.length : e.quieto(otro) > LISTA : pide(otro))) return aca[0] === j ? (mirando(-1, borde) ? pulso(m, ACCION) : mira(borde, -1)) : lanzaA(otro);
      return 0;
    }
    return mira(antes.length ? borde + 1 : borde, antes.length ? -1 : 1);
  }
  // En una grande el borde es de las personas: esperan atrás.
  const bots = aca.filter((q) => e.esBot(q)), i = bots.indexOf(j), listo = !antes.length && !lejos;
  if (k === ultima) return e.pasar(m, j, 127 * T - 14 * i);
  if (gente.length && !sigue.length) {
    const q = gente.find(pide);
    if (e.mano && listo && q && bots.find((p) => p.x < q.x) === j && !gente.some((p) => p !== q && p.x > j.x && p.x < q.x)) return lanzaA(q);
    return e.seguir(m, j, isla.a, borde - 3.5 * T, borde - 3.5 * T);
  }
  // Ya no quedan personas, o alguien del otro lado los trae: hacen fila.
  if (gente.length) return e.seguir(m, j, isla.a, borde - 3.5 * T, borde - 3.5 * T);
  if (e.mano && listo && !sigue.length && !m.jugadores.some((q) => q.tiro) && i === 0 && aca.length > 1) return mirando(-1, borde) ? pulso(m, ACCION) : mira(borde, -1);
  return hacia(j, borde - i * 14, 2);
};
