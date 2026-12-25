// "El dueño tiene que crecer": alguien chico entra por el hueco y sostiene la puerta; cada dueño pasa grande por arriba de la pared y empuja lo suyo.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, pasar, pulso } from './andar';
import { esChico, esGrande } from './chicos';
import { arrimado, pies, pisa, Propio } from './comun';
import { DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';

type Tramo = NonNullable<Propio['antes']>;
/** Las columnas de lo que achica y lo que agranda, y dónde termina la pared. */
const ACHICA = 5, AGRANDA = 8, PARED = 14 * T;
export const adentro = (q: Jugador) => q.x >= PARED;
const boton = (m: Mundo, canal: string) => m.botones.find((b) => b.canal === canal)!;
/** Salta debajo de lo que lo cambia de tamaño. */
const cambia = (m: Mundo, j: Jugador, c: number): number => (Math.abs(j.x + j.w / 2 - (c + 0.5) * T) < 5 ? pulso(m, SALTAR) : pasar(m, j, (c + 0.5) * T - j.w / 2));
/** Crece y, con la puerta abierta, pasa por arriba de la pared. Si quedó chico adentro, sale por el hueco. */
export const porArriba = (m: Mundo, j: Jugador): number => {
  if (!esGrande(j)) return esChico(j) && j.x > 9.2 * T ? IZQ : cambia(m, j, AGRANDA);
  if (pies(j) <= 11 * T && j.x > 9 * T) return pies(j) <= 10 * T && j.piso && !boton(m, 'd').activo ? 0 : DER | (j.piso ? pulso(m, SALTAR) : SALTAR);
  return Math.abs(j.x - 10 * T - 4) < 4 ? pulso(m, SALTAR) : pasar(m, j, 10 * T + 4);
};
/** Se achica y va por el hueco hasta `x`. */
export const porAbajo = (m: Mundo, j: Jugador, x: number, ir = pasar): number => {
  if (adentro(j)) return ir(m, j, x);
  if (!esChico(j)) return cambia(m, j, ACHICA);
  // Saltando tocaría lo que agranda, o quedaría arriba de la pared.
  return j.x < 7.2 * T ? ir(m, j, 9 * T) : pies(j) <= 11 * T && j.x > 9.2 * T ? IZQ : DER;
};
/** Los dueños que todavía tienen que entrar grandes. */
export const pendientes = (m: Mundo): Jugador[] => ['e', 'f'].flatMap((canal, k) => (boton(m, canal).activo ? [] : m.jugadores.filter((q) => vivo(q) && q.id === m.bloques[k].de && !(adentro(q) && esGrande(q)))));

/** Espera donde no moleste: ni debajo de lo que cambia el tamaño ni arriba de otro. Con `lugar`, ahí. */
const aUnLado = (m: Mundo, j: Jugador, e: Equipo, lugar?: number): number => {
  if (!j.piso) return lugar !== undefined ? hacia(j, lugar, 4) : 0;
  if (e.sobre(m, j)) return e.despejar(m, j);
  // Uno grande tapa el camino: no espera a que pasen.
  if (lugar !== undefined) return Math.abs(lugar - j.x) < 5 ? 0 : esGrande(j) ? pasar(m, j, lugar) : e.pasar(m, j, lugar);
  return Math.abs(j.x + j.w / 2 - (ACHICA + 0.5) * T) < 13 ? DER : j.x > 6.9 * T && j.x < 11 * T ? IZQ : 0;
};

export const elDueno: Tramo = (m, j, e) => {
  const gente = e.gente(m), suyos = e.suyos(m), b = boton(m, 'd'), faltan = pendientes(m), uno = boton(m, 'e').activo;
  if (!gente.length && !uno) return null;
  // De frente con una persona cede el paso; entre bots, los dos esperarían sin fin.
  const anda = (_: Mundo, q: Jugador, x: number) => (gente.some((g) => g.x > q.x && g.x - q.x < 24) ? e.pasar(m, q, x) : pasar(m, q, x));
  // En el hueco: sigue si la persona entra atrás, y vuelve si está adelante, que quiere salir.
  if (esChico(j) && j.x > 9 * T && !adentro(j) && e.tareas.get('puerta') !== j.id && !faltan.includes(j)) return gente.some((q) => esChico(q) && q.x > j.x && q.x < b.x + 2 * T) ? IZQ : DER;
  // Entró con una persona atrás: le deja el botón.
  if (adentro(j) && !uno && !e.tareas.has('puerta') && !esGrande(j)) return Math.abs(j.x - 16.4 * T) < 3 ? 0 : pasar(m, j, 16.4 * T);
  // La primera caja no es de ninguna persona y ninguna arranca: empieza el dueño.
  if (!uno && gente.every((q) => q.id !== m.bloques[0].de && e.quieto(q) > 90)) e.tareas.set('empieza', 1);
  // Nadie creció ni entró: en fila, sin tapar lo que cambia el tamaño.
  if (!uno && !gente.some((q) => esGrande(q) || adentro(q)) && !e.tareas.has('puerta') && !e.tareas.has('empieza')) {
    const k = [...suyos].sort((p, q) => q.x - p.x || p.id - q.id).indexOf(j);
    return aUnLado(m, j, e, e.lugarLibre(m, 3.9 * T, k, 13));
  }
  const sostiene = (q: Jugador) => pisa(q, b) || (esChico(q) && q.x > 9 * T && q.x < b.x + 2 * T);
  if (faltan.length) {
    // Mejor uno que no tenga que crecer; si no hay, el segundo dueño mientras le toca al primero.
    const pueden = suyos.filter((q) => !faltan.includes(q) || (!uno && q.id !== m.bloques[0].de)).sort((p, q) => +faltan.includes(p) - +faltan.includes(q) || +adentro(q) - +adentro(p) || p.w - q.w || Math.abs(p.x - ACHICA * T) - Math.abs(q.x - ACHICA * T));
    if (e.papel(m, 'puerta', j, gente.some(sostiene), pueden)) return adentro(j) && !esChico(j) ? e.pasar(m, j, b.x + 2) : porAbajo(m, j, b.x + 4, anda);
    if (faltan.includes(j) && (uno || j.id === m.bloques[0].de)) return j.piso && e.sobre(m, j) && pies(j) > 11 * T ? e.despejar(m, j) : porArriba(m, j);
  } else e.tareas.delete('puerta');
  if (adentro(j)) {
    // A alguien grande no se lo pasa de un salto: si la persona viene atrás, camina adelante de ella.
    if (esGrande(j) && (boton(m, 'f').activo || uno) && gente.some((q) => q.x < j.x && j.x - q.x < q.w + 6 && e.teclas(q.id) & DER)) return DER;
    // Con todo abierto, no se queda en el medio si la persona lo viene empujando.
    if (boton(m, 'f').activo) return j.piso && j.x < 33 * T && (e.empuja(m, j)?.x ?? 1e6) < j.x ? DER : null;
    // Cada uno con su caja; los demás esperan lejos de ella.
    const suya = m.bloques.find((q, k) => q.de === j.id && (k ? uno : !uno));
    if (suya && esGrande(j)) return arrimado(m, j, e, suya, 1);
    return uno ? e.seguir(m, j, 0, 18 * T, 18 * T) : null;
  }
  // Los demás entran cuando la primera caja ya tapó el pozo.
  const aca = suyos.filter((q) => !adentro(q));
  if (uno && aca.filter((q) => !faltan.includes(q)).sort((p, q) => p.w - q.w || Math.abs(p.x - ACHICA * T) - Math.abs(q.x - ACHICA * T)).slice(0, 2).includes(j)) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : porAbajo(m, j, 20 * T, anda);
  if (!e.tareas.has('puerta') && !uno) return aUnLado(m, j, e);
  // Dejan libre el camino de lo que achica al hueco.
  const izq = aca.filter((q) => q.id !== e.tareas.get('puerta')).sort((p, q) => q.x - p.x || p.id - q.id);
  return aUnLado(m, j, e, e.lugarLibre(m, 3.9 * T, izq.indexOf(j), 13));
};
