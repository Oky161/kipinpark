// "Poca energía": el que va guardado no gasta, así que cruzan de a pares. Si la persona guarda a un bot, los demás la imitan; si espera quieta un buen rato, la lleva uno.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, pulso } from './andar';
import { huecos, pies, pisa } from './comun';
import { acompana, ACCION, BAJAR, DER, Equipo, IZQ, Juega, vivo } from './equipo';

/** Pasos quieta para entender que espera que la lleven. */
const ESPERA = 240;
export const llevado = (m: Mundo, j: Jugador) => m.jugadores.find((q) => q.en === j.id);
/** Llegó al botón de todos, o ya se apretó: ahí se baja. */
export const enElBoton = (m: Mundo, q: Jugador) => pisa(q, m.botones[0]) || q.x > m.botones[0].x + m.botones[0].w;
/** Mira hacia `q` y, cuando está de frente, tira. */
export const agarra = (m: Mundo, j: Jugador, q: Jugador): number => { const s = q.x > j.x ? 1 : -1; return j.dir !== s ? (s > 0 ? DER : IZQ) : m.brotes.some((b) => b.de === j.id) ? 0 : pulso(m, ACCION); };
/** El compañero de al lado, a mano y sin otro en el medio. */
export const alLado = (m: Mundo, j: Jugador, quienes: Jugador[]): Jugador | undefined =>
  quienes.filter((q) => q !== j && Math.abs(q.x - j.x) < 6 * 16 && Math.abs(pies(q) - pies(j)) < 8 && !m.jugadores.some((p) => p !== q && p !== j && vivo(p) && !p.en && (p.x - j.x) * (p.x - q.x) < 0)).sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x) || p.id - q.id)[0];

export const guardar: Juega = (m, j, e: Equipo) => {
  const b = m.botones[0], gente = e.gente(m);
  if (j.en) { const q = m.jugadores.find((p) => p.id === j.en)!; return q.piso && pisa(q, b) && (b.activo || m.tick % 40 === 0) || (q.piso && pisa(q, b) && !m.brotes.length) ? pulso(m, BAJAR) : 0; }
  if (j.tiro) return 0;
  if (b.activo) return acompana(m, j, e);
  const suyos = e.suyos(m).filter((q) => !q.en), carga = llevado(m, j);
  // Ya están en camino: el que carga, y el que quedó sin par cuando arranca la persona.
  const arranco = gente.some((g) => g.x > 11 * 16 && !g.en) || gente.some((g) => g.en);
  const solos = suyos.filter((q) => !llevado(m, q) && !enElBoton(m, q));
  if (!enElBoton(m, j) && !carga) {
    // Alguien lo está por agarrar: se queda.
    if ((e.mano || m.jugadores.some((q) => q.en)) && solos.length > 1) {
      const orden = [...solos].sort((p, q) => q.x - p.x || p.id - q.id), k = orden.indexOf(j);
      if (k % 2 === 0 && orden[k + 1]) { const q = alLado(m, j, [orden[k + 1]]); return q ? agarra(m, j, q) : e.pasar(m, j, orden[k + 1].x + 14); }
      if (k % 2 === 1) return 0;
    }
    // Con todos ya de a pares, el que sobra se lleva a la persona que se quedó atrás.
    const pares = e.mano || m.jugadores.some((q) => q.en), pide = gente.find((g) => e.quieto(g) > (pares ? 60 : ESPERA) && !enElBoton(m, g) && g.piso && !llevado(m, g) && alLado(m, j, [g]));
    if (pide && e.toma('lleva', j, suyos.filter((q) => alLado(m, q, [pide])))) return agarra(m, j, pide);
    if (!arranco) return 0;
  }
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  const fijas = gente.filter((g) => !g.en && pisa(g, b) && e.quieto(g) > 5).map((g) => g.x);
  const x = huecos(b.x, b.x + b.w - j.w, j.w, fijas)[[...suyos].sort((p, q) => q.x - p.x || p.id - q.id).indexOf(j)] ?? b.x;
  // Cada paso cuesta: con pisar el botón alcanza, salvo que tape a los de atrás.
  return Math.abs(j.x - x) < 3 ? 0 : pisa(j, b) ? hacia(j, x) : e.pasar(m, j, x);
};
