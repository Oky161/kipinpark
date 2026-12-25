// Cuánto tarda el bot en cada nivel y qué límites pone el nivel. Lo corre `tools/tiempos.js`, repartido en varios hilos.
import { ANCHO_VISTA, jefeDe, Mundo, Nivel, T, Tiempos, turnoDe } from '../game/src/sim/mundo';
import { CAMARA_ESPERA, PRISA, RELOJ_SUMA, VEL } from '../game/src/sim/constantes';
import { CANTIDADES, limites } from '../game/src/cliente/logros/medallas';
import type { Etapa } from './bots';
import { completar, encastrarTodo } from './completar';
import { enOrden } from './marco';
import { planes } from './planes/indice';

export { CANTIDADES, limites };
const campana = enOrden().filter((n) => !n.modo);
export const lista = campana.map((n) => n.id);
/** Partidas de cada nivel de piezas: se toma la del medio de las que gana. */
const PARTIDAS = 21;
const decima = (s: number) => Math.round(s * 10) / 10;

/** Los segundos del bot con `n` jugadores. */
export function medir(id: string, n: number): number {
  const nivel = campana.find((q) => q.id === id)!, plan = (planes as Record<string, Etapa[] | 'tablero' | undefined>)[id];
  if (!plan) throw new Error(`${id} no tiene plan de bots en tests/planes`);
  if (plan !== 'tablero') return decima(completar(nivel, n, plan).tick / 60);
  const ganadas = Array.from({ length: PARTIDAS }, (_, i) => encastrarTodo(nivel, n, i + 1)).filter((m) => m.fase === 'victoria').map((m) => m.tick).sort((a, b) => a - b);
  if (!ganadas.length) throw new Error(`${id} con ${n}: no se ganó nunca`);
  return decima(ganadas[Math.floor(ganadas.length / 2)] / 60);
}

/** Lo que se tarda sí o sí con `n`: caminar derecho hasta el portal, y lo que hacen esperar la cámara, el semáforo y los turnos. */
function minimo(nivel: Nivel, n: number): number {
  const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1)), { camara, semaforo, turnos } = m.reglas;
  const camina = Math.abs(m.portal.x - m.inicio.x) / VEL / 60, esperas = [camina];
  if (typeof camara === 'object' && camara.parejo) return Math.max(0, m.portal.x - ANCHO_VISTA) / T / camara.avance;
  if (typeof camara === 'object') esperas.push(CAMARA_ESPERA / 60 + Math.max(0, m.portal.x - ANCHO_VISTA) / T / Math.max(camara.avance, PRISA.tope));
  // Justo al terminar un verde ya no hace falta esperar el rojo.
  if (semaforo) esperas.push(camina + Math.max(0, Math.ceil(camina / semaforo.verde) - 1) * semaforo.rojo);
  if (turnos) {
    // El último grupo espera a los demás antes de cada turno suyo.
    const { grupos, pasos } = turnoDe(turnos, n, 0), turno = pasos / 60;
    esperas.push(camina + Math.ceil(camina / turno) * (grupos - 1) * turno);
  }
  return Math.max(...esperas);
}

/** Lo que se anota de un nivel, con los segundos del bot en cada cantidad. */
export function anotar(id: string, bot: number[]): Tiempos {
  const nivel = campana.find((q) => q.id === id)!, r = nivel.reglas ?? {}, t: Tiempos = { bot };
  if (typeof r.camara === 'object' || r.niebla || r.semaforo || r.turnos) t.minimo = CANTIDADES.map((n, i) => decima(Math.min(bot[i], minimo(nivel, n))));
  // Los relojes del mapa suman, al equipo o a cada uno; los botones que suman, al equipo.
  const limite = r.tiempo ?? r.relojes;
  if (limite) t.tope = limite + nivel.mapa.join('').split('@').slice(1).length * RELOJ_SUMA + new Mundo(nivel, [1, 2]).botones.reduce((s, b) => s + b.suma, 0);
  if (nivel.mundo === 'Sin ayuda') t.unico = true;
  if (jefeDe(nivel)) t.jefe = true;
  return t;
}
