// Planes de bots del mundo "Sin ayuda".
import { ACCION, CINTAS, DER, IZQ, Jugador, Mundo, SALTAR, SOLIDOS, T } from '../../game/src/sim/mundo';
import { alPortal, Etapa, hacia, Planes, pulso } from '../bots';

/** Niveles de pruebas individuales: sale uno cuando los de adelante ya entraron. `antes`: a cuántos píxeles reacciona. */
type Solo = (m: Mundo, j: Jugador, antes?: number) => number;
/** `lejos`: casilla que tienen que haber pasado los de adelante; si no se pone, tienen que haber entrado. */
const deAUno = (solo: Solo, lejos = Infinity): Etapa[] => [{ bot: (m, j, i) =>
  (m.abierto && !j.dentro && j.x > m.portal.x + 9 ? IZQ : m.jugadores.slice(i + 1).every((q) => q.dentro || q.x > lejos * T) ? solo(m, j) : 0), hasta: (m) => m.fase === 'victoria' }];
/** Todos juntos, en fila: cada uno sale cuando el de adelante le sacó `aire` casillas, y de ahí sigue por su cuenta. */
const enFila = (solo: Solo, aire = 2.5): Etapa[] => [{ bot: (m, j, i) => {
  const q = m.jugadores[i + 1];
  // El que pasó de largo antes de que abriera el portal vuelve.
  if (m.abierto && !j.dentro && j.x > m.portal.x + 9) return IZQ;
  return !q || q.dentro || q.x - j.x > aire * T || j.x > m.inicio.x + i * 13 + 1 ? solo(m, j) : 0;
}, hasta: (m) => m.fase === 'victoria' }];
/** Entra al portal si ya está abierto y lo tiene delante. */
const llego = (m: Mundo, j: Jugador) => m.abierto && Math.abs(m.portal.x + 2 - j.x) < 8;
/** Nivel 56: de a uno. Salta apenas antes de cada botón prohibido o escalón, y entra al portal. */
export const saltaCalaveras: Solo = (m, j, antes = 4) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return alPortal(m, j);
  const punta = j.x + j.w, cerca = (x: number) => x >= punta - 1 && x - punta <= antes;
  const muro = SOLIDOS.includes(m.nivel.mapa[Math.floor((j.y + j.h - 2) / T)][Math.floor((punta + 3) / T)]);
  return DER | (j.piso && (muro || m.prohibidos.some((p) => cerca(p.x))) ? SALTAR : 0);
};
/** Nivel 57: frena pegado a cada rayo hasta que le queda apagado lo que tarda en cruzarlo, más `antes`. */
export const cruzaRayos: Solo = (m, j, antes = 4) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return alPortal(m, j);
  const r = m.rayos.filter((q) => q.x + 12 > j.x).sort((a, b) => a.x - b.x)[0];
  if (!r || r.x + 4 - j.x - j.w > 2 || j.x + j.w > r.x + 4) return DER;
  // Del otro lado tiene que haber lugar, y el último no puede haber quedado lejos: el borde lo frenaría justo en el rayo.
  if (m.jugadores.some((q) => q !== j && !q.dentro && (q.x > r.x - 8 && q.x < r.x + 2 * T || j.x - q.x > 19 * T))) return 0;
  const t = m.tick % (r.prendido + r.apagado);
  return t > 1 && t < r.apagado - 16 - antes ? DER : 0;
};
/** Nivel 58: salta al borde del foso y, en el aire, se acomoda sobre el gomoso o el pilar que sigue. */
export const rebota: Solo = (m, j, antes = 2) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return alPortal(m, j);
  const casilla = (k: number) => m.nivel.mapa[9][k], punta = Math.floor((j.x + j.w + antes) / T);
  if (j.piso) return DER | (casilla(punta) === '^' ? SALTAR : 0);
  const pilares = [...m.nivel.mapa[9]].flatMap((c, k, f) => (c === '#' && f[k - 1] === '^' && !m.bichos.some((q) => Math.abs(q.x - k * T) < T)
    ? [{ x: k * T + 2 }] : []));
  const b = [...m.bichos, ...pilares].filter((q) => q.x > j.x + (j.vy < 0 ? 14 : -10)).sort((p, q) => p.x - q.x)[0];
  const meta = b && b.x - j.x < 4 * T ? b.x : j.x + 99;
  return SALTAR | hacia(j, meta);
};
/** Nivel 59: camina sin parar y salta desde el borde de cada piso. */
export const noFrena: Solo = (m, j, antes = 2) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return alPortal(m, j);
  if (!j.piso) return DER;
  const pies = j.y + j.h, sigue = (x: number) => m.pisos.some((p) => p.y === pies && x >= p.x && x < p.x + T)
    || SOLIDOS.includes(m.nivel.mapa[pies / T]?.[Math.floor(x / T)] ?? '.');
  return DER | (sigue(j.x + j.w + antes) ? 0 : SALTAR);
};
/** Nivel 60: como el 56, pero solo empieza lo que puede terminar en verde. */
export const enVerde: Solo = (m, j) => {
  const s = m.reglas.semaforo!, t = m.tick % ((s.verde + s.rojo) * 60), queda = s.verde * 60 - t;
  if (j.dentro) return 0;
  if (llego(m, j)) return alPortal(m, j);
  if (queda <= 2) return 0;
  const cinta = (x: number) => '<>'.includes(m.nivel.mapa[10][Math.floor(x / T)]);
  // Antes de una cinta o de una calavera, espera si no llega a terminar.
  if (j.piso && !cinta(j.x + 6)) {
    if (cinta(j.x + j.w + 4) && queda < 255) return 0;
    if (m.prohibidos.some((p) => p.x > j.x && p.x - j.x - j.w < 8) && queda < 45) return 0;
  }
  return saltaCalaveras(m, j);
};
/** Nivel 61: gira antes de las espinas de la superficie por la que va. */
export const gira: Solo = (m, j, antes = 14) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return alPortal(m, j);
  const riesgo = m.espinas.some((e) => (e.y > 100) === j.s > 0 && e.x + e.w > j.x && e.x - j.x - j.w <= antes);
  const baja = m.portal.x - j.x < 19 * T;
  return DER | (j.piso && (riesgo || (baja && j.s < 0)) ? pulso(m, ACCION) : 0);
};

/** Nivel 94: como el 59, con calaveras. Al piso frágil sube si está entero o si acaba de subir el de adelante. */
export const sinFrenar: Solo = (m, j, antes = 4) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return alPortal(m, j);
  const punta = j.x + j.w, piso = (x: number) => m.nivel.mapa[10][Math.floor(x / T)];
  const borde = m.camara() + 24 * T;
  if (j.piso && piso(j.x) === '#') {
    // Contra el borde de la cámara no hay lugar para saltar, y al piso frágil no se sube si no se ve dónde termina.
    if (punta > borde - 3.5 * T && borde < m.ancho && piso(punta) === '#' && piso(j.x - T) === '#') return 0;
    const tramo = piso(punta + 3) !== '#' ? m.pisos.filter((p) => p.x > punta - 3 && p.x < punta + 7 * T) : [];
    if (tramo.some((p, k) => (p.t > (k ? 0 : 16) && p.t < 258 - k * 15) || p.x + 4 * T > borde)) return 0;
    // Del otro lado tiene que haber lugar.
    const fin = tramo.length ? tramo[tramo.length - 1].x + T : 0;
    if (fin && m.jugadores.some((q) => q !== j && !q.dentro && q.piso && q.x > fin - T && q.x < fin + 2 * T)) return 0;
    if (m.jugadores.filter((q) => fin && q !== j && !q.dentro && q.x + q.w > punta + 3 && q.x < fin).length > 1) return 0;
  }
  const calavera = m.prohibidos.some((p) => p.x >= punta - 1 && p.x - punta <= antes);
  // Deja lugar para caer del otro lado de la calavera.
  if (j.piso && m.prohibidos.some((p) => p.x >= punta - 1 && p.x - punta <= antes + 8) && m.jugadores.some((q) => q !== j && !q.dentro && q.x > j.x && q.x - j.x < 3.5 * T)) return 0;
  if (j.x > m.portal.x + 9 && m.abierto) return IZQ;
  return DER | (j.piso && (calavera || piso(punta + 2) === '.') ? SALTAR : 0);
};
/** Nivel 95: aletea para ir por el medio del pasillo y, sin avanzar, para esperar los rayos. */
export const vuelaBajo: Solo = (m, j, antes = 4) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return alPortal(m, j);
  const libre = (x: number) => {
    const c = m.nivel.mapa.map((f) => f[Math.min(m.ancho / T - 1, Math.floor(x / T))]), a = c.findIndex((q) => q !== '#');
    let b = a; while (c[b] !== '#' && c[b] !== '^') b++;
    return [a * T, b * T];
  };
  const zona = [j.x, j.x + j.w, j.x + 2 * T].map(libre), baja = Math.min(...zona.map((z) => z[1]));
  const aire = j.x > 12.5 * T && j.x < 82 * T;
  const r = m.rayos.filter((q) => q.h > q.w && q.x + 12 > j.x).sort((a, b) => a.x - b.x)[0];
  let x = DER;
  if (r && r.x + 4 - j.x - j.w <= 3 && j.x + j.w <= r.x + 4) {
    const t = m.tick % (r.prendido + r.apagado);
    if (t < 2 || t > r.apagado - 18 - antes) x = 0;
  }
  return x | (aire && j.y + j.h + j.vy * 4.5 > baja - (libre(j.x + 3 * T)[1] > baja ? 10 : 20) ? pulso(m, SALTAR) : 0);
};
/** Nivel 96: en verde camina y esquiva; antes del rojo se pone del lado que no tiene espinas hasta donde lo lleva la cinta. */
export const eligeLado: Solo = (m, j, antes = 14) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return alPortal(m, j);
  const s = m.reglas.semaforo!, t = m.tick % ((s.verde + s.rojo) * 60), queda = s.verde * 60 - t;
  if (queda <= 0) return 0;
  const mapa = m.nivel.mapa, cinta = mapa[10][Math.floor((j.x + 6) / T)];
  // Hasta dónde lo llevan las cintas de un lado, que cambian de velocidad en el camino.
  const lleva = (lado: number) => { let x = j.x; for (let k = s.rojo * 60 + queda + 12; k > 0; k--) x += CINTAS[mapa[lado > 0 ? 10 : 3][Math.floor((x + 6) / T)]] ?? 0; return x; };
  const pega = (lado: number, a: number, b: number): boolean => m.espinas.some((e) => (e.y > 100) === lado > 0 && e.x < b && e.x + e.w > a);
  const mal = (lado: number) => { const f = lleva(lado); return pega(lado, Math.min(j.x, f) - 6, Math.max(j.x, f) + j.w + 6); };
  // Quieto desde ahora hasta que vuelva el verde: de este lado y del otro.
  // Solo entra a una cinta si le alcanza el verde para pasar lo primero.
  const entra = CINTAS[mapa[10][Math.floor((j.x + j.w + 4) / T)]];
  if (cinta === '#' && entra && queda < (entra < 0 ? 338 : 200)) return 0;
  if (queda < 60 && !mal(j.s)) return 0;
  if (queda < 60 && queda > 4 && j.piso && !mal(-j.s)) return pulso(m, ACCION);
  // En la rápida se llega antes a las espinas: cambia de lado con más tiempo.
  const rapida = CINTAS[mapa[j.s > 0 ? 10 : 3][Math.floor((j.x + 6) / T)]] === 1;
  const frente = pega(j.s, j.x, j.x + j.w + antes + (rapida ? 48 : 12));
  const baja = m.portal.x - j.x < 14 * T && j.s < 0;
  return DER | (j.piso && (frente || baja) ? pulso(m, ACCION) : 0);
};

const planes: Planes = {
  '57-rayos-seguidos': enFila(cruzaRayos),
  '59-piso-que-se-va': deAUno(noFrena, 56),
  '58-rebotes': deAUno(rebota, 60),
  '56-con-cuidado': enFila(saltaCalaveras),
  '60-quietos-y-calaveras': enFila(enVerde),
  '61-al-derecho-y-al-reves': enFila(gira),
  '94-sin-frenar': [{ bot: (m, j) => sinFrenar(m, j), hasta: (m) => m.fase === 'victoria' }],
  '95-vuelo-rasante': deAUno(vuelaBajo, 44),
  '96-elegir-antes-del-rojo': deAUno(eligeLado, 45),
};
export default planes;
