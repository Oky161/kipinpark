// "Escalón": hacer de escalón, treparse a quien lo ofrece y sostener el botón hasta que pasen todos.
import type { Jugador } from '../sim/mundo';
import { Juega, T, vivo } from './equipo';
import { hombro } from './hombro';

const PARED = 14 * T, BOTON = 19 * T;
/** Hasta dónde se acercan los que no tienen tarea: al lado de la pared van las personas. */
const ESPERA = 10 * T;

export const escalon: Juega = (m, j, e) => {
  const vivos = m.jugadores.filter(vivo), alla = (q: Jugador) => q.x > PARED;
  const abierta = m.compuertas[0].abierta, bots = e.suyos(m);
  if (alla(j)) {
    // Cruzan el pozo cuando la persona ya les dejó dónde caer.
    if (vivos.every(alla) && m.jugadores.every((q) => !q.muerto)) {
      const fin = e.final(m, j);
      const cruzo = e.gente(m).some((q) => q.x > 27 * T), pozo = j.x < 22 * T;
      if ((cruzo || fin !== null) && !(pozo && j.piso && e.espera(m, j, 22.5 * T))) return fin ?? e.seguir(m, j, PARED + 1);
      // Mientras ella toma carrera, quietos. Después cruzan de a uno.
      return e.sobre(m, j) ? e.despejar(m, j) : 0;
    }
    // Falta gente del otro lado: el de más adelante se queda en el botón, salvo que lo tenga una persona, y los demás dejan lugar.
    const fila = bots.filter(alla).sort((a, b) => b.x - a.x || a.id - b.id);
    const persona = e.gente(m).some((q) => q.piso && q.x > BOTON - q.w && q.x < BOTON + 2 * T);
    if (e.papel(m, 'boton', j, persona, fila.slice(0, 1))) return e.pasar(m, j, BOTON - 6);
    // Si son muchos, bien juntos: tienen que entrar todos entre la pared y el botón.
    const uno = e.tareas.has('boton') ? 1 : 0, k = fila.indexOf(j) - uno, atras = fila.length - uno - 1 - k + vivos.filter((q) => !alla(q)).length;
    return e.pasar(m, j, Math.max(PARED + 2 + atras * j.w, 17 * T - k * 13));
  }
  // Pasan cuando ya hay alguna persona del otro lado.
  if (abierta && e.gente(m).some(alla)) return e.pasar(m, j, 16 * T);
  // Del otro lado ya hay alguien: esperan al pie de la pared, sin volverse cada vez que se cierra.
  if (vivos.some(alla)) return e.sobre(m, j) ? e.despejar(m, j) : e.pasar(m, j, e.lugarLibre(m, PARED - 14, bots.filter((q) => !alla(q) && (q.x > j.x || (q.x === j.x && q.id < j.id))).length));
  return hombro(m, j, e) ?? e.seguir(m, j, 0, ESPERA, ESPERA);
};
