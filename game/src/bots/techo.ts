// "Unos arriba, otros abajo": va por el lado que las personas dejaron libre y sostiene el botón que les abre el paso.
import type { Jugador } from '../sim/mundo';
import { hacia, pulso } from './andar';
import { acompana, DER, IZQ, Juega, SALTAR, T, vivo } from './equipo';

/** Dónde esperan antes de la primera flecha, la flecha que da vuelta para arriba, los dos botones y las dos paredes. */
const PRIMERA = 11 * T - 4, FLECHA = 34 * T + 2, ARRIBA = 48 * T + 10, ABAJO = 57 * T + 10, PARED = 53 * T, FIN = 60 * T;

export const techo: Juega = (m, j, e) => {
  const vivos = m.jugadores.filter(vivo), subidos = vivos.filter((q) => q.s < 0 && q.x > 30 * T && q.x < 64 * T);
  const zona = (q: Jugador) => q.x > 25 * T;
  if (subidos.some((q) => !e.esBot(q))) e.tareas.delete('arriba');
  // Al dejar el techo cae sobre el entrepiso: sigue hasta bajar del todo.
  if (j.s > 0 && j.x > PARED && j.y < 6 * T) return DER;
  if (j.s < 0) {
    if (j.x < 24 * T) return DER;
    // Con una persona ya arriba no hace falta: vuelve por la flecha de atrás. Si ella subió después, vuelve igual mientras nadie vaya por abajo.
    const tarea = e.tareas.get('arriba') === j.id, sobra = subidos.some((q) => !e.esBot(q)) && !vivos.some((q) => q.s > 0 && zona(q));
    if (!tarea && (j.x < 40 * T || (sobra && j.x < PARED - 12))) return IZQ;
    if (j.x < PARED - 12) {
      const abajo = vivos.filter((q) => q.s > 0 && q.x < PARED + 14);
      if (abajo.length || !m.compuertas.find((c) => c.y < 5 * T)!.abierta) return hacia(j, ARRIBA - 3);
    }
    return DER;
  }
  if (!zona(j)) return e.seguir(m, j, 0, Infinity, PRIMERA);
  if (j.x > PARED) {
    // Espera a los de arriba sosteniendo el botón, y recién después sigue.
    const atras = subidos.some((q) => q.x < 56 * T), fila = e.suyos(m).filter((q) => q.s > 0 && q.x > PARED).sort((a, b) => Math.abs(a.x - ABAJO) - Math.abs(b.x - ABAJO));
    if (!atras) return acompana(m, j, e);
    const persona = e.gente(m).some((q) => q.s > 0 && q.piso && Math.abs(q.x - ABAJO) < 14);
    if (e.papel(m, 'abajo', j, persona, fila)) return e.pasar(m, j, ABAJO);
    return j.x < FIN + 14 ? e.pasar(m, j, FIN + fila.indexOf(j) * 14) : 0;
  }
  // Alguna persona encaró por abajo y nadie va arriba: sube uno.
  const encara = e.gente(m).some((q) => q.s > 0 && q.x > 38 * T && q.x < PARED), hay = subidos.some((q) => !e.esBot(q));
  const yaVa = e.tareas.has('arriba') && vivos.some((q) => q.id === e.tareas.get('arriba'));
  if (!hay && (encara || yaVa) && e.toma('arriba', j, e.suyos(m).filter((q) => q.x < PARED && zona(q)).sort((a, b) => Math.abs(a.x - FLECHA) - Math.abs(b.x - FLECHA)))) {
    if (e.sobre(m, j)) return e.despejar(m, j);
    return Math.abs(j.x - FLECHA) < 10 ? hacia(j, FLECHA) | pulso(m, SALTAR) : e.pasar(m, j, FLECHA);
  }
  const abierta = m.compuertas.find((c) => c.y > 5 * T)!.abierta, paso = e.gente(m).some((q) => q.s > 0 && q.x > PARED - 14);
  // Con una persona arriba, los bots van a esperar a la pared, que ella les abre.
  if (hay && subidos.some((q) => !e.esBot(q) && q.x > 40 * T)) {
    const k = e.suyos(m).filter((q) => q.s > 0 && q.x <= PARED && q.x > j.x).length;
    return abierta ? DER : e.pasar(m, j, PARED - 14 - k * 14);
  }
  if (abierta && paso) return DER;
  return e.seguir(m, j, 25 * T, PARED - 13);
};
