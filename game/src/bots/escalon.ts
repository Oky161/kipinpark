// "Escalón": hacer de escalón, treparse a quien lo ofrece y sostener el botón hasta que pasen todos.
import { DER, SALTAR } from '../sim/mundo';
import type { Jugador } from '../sim/mundo';
import { hacia, pulso } from './andar';
import { Juega, T, vivo } from './equipo';

const PARED = 14 * T, BOTON = 19 * T, SUELO = 10 * T;
/** Hasta dónde se acercan los que no tienen tarea: al lado de la pared van las personas. */
const ESPERA = 10 * T;
/** Desde dónde se considera que una persona está con la pared, y cuánto tiene que esperar quieta contra ella para que se le suban. */
const CERCA = 11 * T, OFRECE = 45, INTENTA = 300;

export const escalon: Juega = (m, j, e) => {
  const vivos = m.jugadores.filter(vivo), alla = (q: Jugador) => q.x > PARED;
  const abierta = m.compuertas[0].abierta, bots = e.suyos(m);
  if (alla(j)) {
    // Cruzan el pozo cuando la persona ya les dejó dónde caer.
    if (vivos.every(alla) && m.jugadores.every((q) => !q.muerto)) return e.final(m, j) ?? e.seguir(m, j, 0, e.gente(m).some((q) => q.x > 27 * T) ? Infinity : 17 * T);
    // Falta gente del otro lado: uno se queda en el botón y los demás dejan lugar.
    const fila = bots.filter(alla).sort((a, b) => Math.abs(a.x - BOTON - 8) - Math.abs(b.x - BOTON - 8));
    if (e.toma('boton', j, fila)) return e.pasar(m, j, BOTON - 3);
    const k = fila.filter((q) => q.id !== e.tareas.get('boton')).indexOf(j);
    return e.pasar(m, j, 18 * T - k * 13);
  }
  // Pasan cuando ya hay alguna persona del otro lado.
  if (abierta && e.gente(m).some(alla)) return e.pasar(m, j, 16 * T);
  if (vivos.some(alla)) return e.seguir(m, j, 0, ESPERA);
  const frente = e.gente(m).filter((q) => q.x > CERCA).sort((a, b) => b.x - a.x);
  const ofrece = frente.find((q) => q.y + q.h === SUELO && PARED - q.x - q.w <= 2 && e.quieto(q) > OFRECE && e.salto(q) > 90);
  const fila = bots.sort((a, b) => b.x - a.x);
  if (ofrece) {
    if (!e.toma('sube', j, fila)) return e.seguir(m, j, 0, ESPERA);
    if (!j.piso || j.y + j.h <= ofrece.y) return j.y + j.h <= ofrece.y || Math.abs(j.x - ofrece.x) < 8 ? DER | (j.piso ? pulso(m, SALTAR) : 0) : hacia(j, ofrece.x);
    return Math.abs(ofrece.x - j.x) > 26 ? e.pasar(m, j, ofrece.x) : hacia(j, ofrece.x) | pulso(m, SALTAR);
  }
  // Una persona salta contra la pared: le falta un escalón.
  if (frente.some((q) => e.salto(q) < INTENTA)) {
    if (!e.toma('escalon', j, fila)) return e.seguir(m, j, 0, ESPERA);
    if (e.sobre(m, j)) return e.despejar(m, j);
    const pegado = frente.find((q) => PARED - q.x - q.w < 13 && q.x > j.x - 4);
    return e.pasar(m, j, pegado ? pegado.x - 13 : PARED - j.w);
  }
  return e.seguir(m, j, 0, ESPERA);
};
