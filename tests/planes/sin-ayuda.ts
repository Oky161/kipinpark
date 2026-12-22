// Planes de bots del mundo "Sin ayuda".
import { ACCION, DER, ENTRAR, Jugador, Mundo, SALTAR, SOLIDOS, T } from '../../game/src/sim/mundo';
import { Etapa, hacia, Planes, pulso } from '../bots';

/** Niveles de pruebas individuales: sale uno cuando los de adelante ya entraron. `antes`: a cuántos píxeles reacciona. */
type Solo = (m: Mundo, j: Jugador, antes?: number) => number;
/** `lejos`: casilla que tienen que haber pasado los de adelante; si no se pone, tienen que haber entrado. */
const deAUno = (solo: Solo, lejos = Infinity): Etapa[] => [{ bot: (m, j, i) =>
  (m.jugadores.slice(i + 1).every((q) => q.dentro || q.x > lejos * T) ? solo(m, j) : 0), hasta: (m) => m.fase === 'victoria' }];
/** Entra al portal si ya está abierto y lo tiene delante. */
const llego = (m: Mundo, j: Jugador) => m.abierto && Math.abs(m.portal.x + 2 - j.x) < 8;
/** Nivel 56: de a uno. Salta apenas antes de cada botón prohibido o escalón, y entra al portal. */
export const saltaCalaveras: Solo = (m, j, antes = 4) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return pulso(m, ENTRAR);
  const punta = j.x + j.w, cerca = (x: number) => x >= punta - 1 && x - punta <= antes;
  const muro = SOLIDOS.includes(m.nivel.mapa[Math.floor((j.y + j.h - 2) / T)][Math.floor((punta + 3) / T)]);
  return DER | (j.piso && (muro || m.prohibidos.some((p) => cerca(p.x))) ? SALTAR : 0);
};
/** Nivel 57: frena pegado a cada rayo hasta que le queda apagado lo que tarda en cruzarlo, más `antes`. */
const cruzaRayos: Solo = (m, j, antes = 4) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return pulso(m, ENTRAR);
  const r = m.rayos.filter((q) => q.x + 12 > j.x).sort((a, b) => a.x - b.x)[0];
  if (!r || r.x + 4 - j.x - j.w > 2 || j.x + j.w > r.x + 4) return DER;
  const t = m.tick % (r.prendido + r.apagado);
  return t > 1 && t < r.apagado - 16 - antes ? DER : 0;
};
/** Nivel 58: salta al borde del foso y, en el aire, se acomoda sobre el gomoso o el pilar que sigue. */
const rebota: Solo = (m, j, antes = 2) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return pulso(m, ENTRAR);
  const casilla = (k: number) => m.nivel.mapa[9][k], punta = Math.floor((j.x + j.w + antes) / T);
  if (j.piso) return DER | (casilla(punta) === '^' ? SALTAR : 0);
  const pilares = [...m.nivel.mapa[9]].flatMap((c, k, f) => (c === '#' && f[k - 1] === '^' && !m.bichos.some((q) => Math.abs(q.x - k * T) < T)
    ? [{ x: k * T + 2 }] : []));
  const b = [...m.bichos, ...pilares].filter((q) => q.x > j.x + (j.vy < 0 ? 14 : -10)).sort((p, q) => p.x - q.x)[0];
  const meta = b && b.x - j.x < 4 * T ? b.x : j.x + 99;
  return SALTAR | hacia(j, meta);
};
/** Nivel 59: camina sin parar y salta desde el borde de cada piso. */
const noFrena: Solo = (m, j, antes = 2) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return pulso(m, ENTRAR);
  if (!j.piso) return DER;
  const pies = j.y + j.h, sigue = (x: number) => m.pisos.some((p) => p.y === pies && x >= p.x && x < p.x + T)
    || SOLIDOS.includes(m.nivel.mapa[pies / T]?.[Math.floor(x / T)] ?? '.');
  return DER | (sigue(j.x + j.w + antes) ? 0 : SALTAR);
};
/** Nivel 60: como el 56, pero solo empieza lo que puede terminar en verde. */
const enVerde: Solo = (m, j) => {
  const s = m.reglas.semaforo!, t = m.tick % ((s.verde + s.rojo) * 60), queda = s.verde * 60 - t;
  if (j.dentro) return 0;
  if (llego(m, j)) return pulso(m, ENTRAR);
  if (queda <= 2) return 0;
  const cinta = (x: number) => '<>'.includes(m.nivel.mapa[10][Math.floor(x / T)]);
  // Antes de una cinta o de una calavera, espera si no llega a terminar.
  if (j.piso && !cinta(j.x + 6)) {
    if (cinta(j.x + j.w + 4) && queda < 170) return 0;
    if (m.prohibidos.some((p) => p.x > j.x && p.x - j.x - j.w < 8) && queda < 45) return 0;
  }
  return saltaCalaveras(m, j);
};
/** Nivel 61: gira antes de las espinas de la superficie por la que va. */
const gira: Solo = (m, j, antes = 14) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return pulso(m, ENTRAR);
  const riesgo = m.espinas.some((e) => (e.y > 100) === j.s > 0 && e.x + e.w > j.x && e.x - j.x - j.w <= antes);
  const baja = m.portal.x - j.x < 3 * T;
  return DER | (j.piso && (riesgo || (baja && j.s < 0)) ? pulso(m, ACCION) : 0);
};

const planes: Planes = {
  '57-rayos-seguidos': deAUno(cruzaRayos),
  '59-piso-que-se-va': deAUno(noFrena),
  '58-rebotes': deAUno(rebota),
  '56-con-cuidado': deAUno(saltaCalaveras),
  '60-quietos-y-calaveras': deAUno(enVerde, 40),
  '61-al-derecho-y-al-reves': deAUno(gira),
};
export default planes;
