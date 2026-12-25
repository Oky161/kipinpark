// Atados con una cuerda: cada bot sigue al que tiene atado adelante, y no a la persona que va primera, para que la fila no se enrede.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, pasar, pulso } from './andar';
import { huecos, pies, pisa, previa, Propio } from './comun';
import { DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';
import { va } from './salas';

type Tramo = NonNullable<Propio['antes']>;
/** Píxeles entre uno y otro cuando están parados en fila. */
const PEGADO = 14;
/** Los que están atados a `j`: el de adelante, del lado de las personas, y el de atrás. */
const atados = (m: Mundo, j: Jugador): (Jugador | undefined)[] => { const i = m.jugadores.indexOf(j); return [m.jugadores[i - 1], m.jugadores[i + 1]].map((q) => (q && vivo(q) ? q : undefined)); };
/** Para qué lado de la fila atada está la persona más cerca: -1, 1, o 0 si es la que va adelante. El orden de salida se sortea, así que puede estar en cualquiera de las dos puntas. */
export const ladoGuia = (m: Mundo, j: Jugador, esBot: (q: Jugador) => boolean): number => {
  const k = m.jugadores.indexOf(j), son = (si: (q: Jugador) => boolean) => m.jugadores.map((q, i) => (!esBot(q) && si(q) ? i : -1)).filter((i) => i >= 0), afuera = son(vivo), ellas = afuera.length ? afuera : son((q) => q.dentro);
  if (!esBot(j)) return k === ellas[0] ? 0 : -1;
  return ellas.length ? Math.sign(ellas.sort((p, q) => Math.abs(p - k) - Math.abs(q - k) || p - q)[0] - k) : -1;
};
/** El que tiene adelante, del lado de la persona, y el de atrás. */
export const enTira = (m: Mundo, j: Jugador, esBot: (q: Jugador) => boolean): (Jugador | undefined)[] => {
  const k = m.jugadores.indexOf(j), s = ladoGuia(m, j, esBot), q = m.jugadores;
  return s ? [q[k + s], q[k - s]] : [undefined, [q[k + 1], q[k - 1]].filter((p) => p && vivo(p)).sort((a, b) => a.x - b.x)[0]];
};
/** Está en un pozo, colgado o subiendo: mientras sube, por momentos no cuelga. */
const enElPozo = (m: Mundo, e: Equipo, q: Jugador, suelo: number) => q.cuelga || (!q.piso && q.vy >= 0 && pies(q) > suelo - 3 && !e.suelo(m, q.x));

/** Al que cuelga lo suben caminando para el otro lado, y los que están en el medio hacen lugar. Con dos colgados, primero el de más atrás. Quien cuelga no hace nada: depende de los demás. */
export const colgados: Tramo = (m, j, e) => {
  if (j.cuelga) return 0;
  if (!j.piso) return null;
  for (const c of [...m.jugadores].reverse()) {
    if (!vivo(c) || !enElPozo(m, e, c, pies(j))) continue;
    const tira = (p: Jugador | undefined) => !!p && p.piso, lado = (p: Jugador) => (c.x > p.x ? -1 : 1), [antes, despues] = atados(m, c);
    // Tira uno solo: el de adelante, salvo que sea una persona que no camina para ese lado. El otro afloja.
    const p = tira(antes) && (!tira(despues) || e.esBot(antes!) || e.teclas(antes!.id) & (lado(antes!) > 0 ? DER : IZQ)) ? antes! : tira(despues) ? despues! : undefined;
    if (!p) continue;
    if (j === (p === antes ? despues : antes) && lado(p) !== lado(j)) return e.suelo(m, j.x - lado(j) * 4) ? (lado(j) > 0 ? IZQ : DER) : 0;
    const s = lado(p);
    // Quien lo sube, o el que le tapa el camino, si no se tira a otro pozo.
    if (p === j || ((j.x - p.x) * s > 0 && Math.abs(j.x - p.x) < 5 * T && Math.abs(pies(j) - pies(p)) < T)) return !e.suelo(m, j.x + s * 2) ? 0 : e.sobre(m, j) ? pasar(m, j, j.x + s * 40) : s > 0 ? DER : IZQ;
  }
  return null;
};
/** Sigue de cerca, siempre por atrás, al que tiene atado del lado de las personas. `aire`: a cuánto deja que se aleje antes de seguirlo. */
export const enCordada = (aire: number): Tramo => (m, j, e: Equipo) => {
  const pide = colgados(m, j, e);
  if (pide !== null) return pide;
  const [guia, sigue] = enTira(m, j, (q) => e.esBot(q)).map((q) => (q && vivo(q) ? q : undefined)), clave = `fila${j.id}`;
  // Donde se juntan todos, o con el portal abierto, cada uno a su lugar.
  if (!guia || (m.abierto && Math.abs(j.x - m.portal.x) < 5 * T)) return null;
  const junta = m.botones.find((b) => !b.activo && b.pide > 1 && (e.gente(m).some((g) => pisa(g, b)) || m.tick - (e.tareas.get('junta') ?? -999) < 120));
  if (junta && e.gente(m).some((g) => pisa(g, junta))) e.tareas.set('junta', m.tick);
  if (junta) return va(m, j, e, huecos(junta.x - 8, junta.x + junta.w - 4, j.w, e.gente(m).filter((g) => pisa(g, junta)).map((g) => g.x))[e.suyos(m).sort((p, q) => p.id - q.id).indexOf(j)] ?? junta.x - 8);
  // Si la persona todavía no salió, van hasta el primer obstáculo.
  const meta = !e.esBot(guia) && guia.x < previa(m) ? Math.min(previa(m), guia.x + (m.reglas.cuerda! - 0.5) * T) + PEGADO : guia.x, lejos = meta - j.x;
  // Quedó arriba de otro: cae en su lugar, atrás del guía, o lo espera sobre el que sigue si todavía hay alguien.
  const x = meta - PEGADO, ocupado = (margen: number) => m.jugadores.some((q) => q !== j && vivo(q) && Math.abs(q.x - x) < 11 && pies(q) > pies(j) + margen);
  const atras = () => {
    // Si pisa a una persona no la deja saltar: sale por atrás.
    const abajo = e.gente(m).filter((q) => pies(j) === q.y && j.x < q.x + q.w && q.x < j.x + j.w).map((q) => q.x - 13);
    return hacia(j, ocupado(4) ? Math.min(x - 13, ...abajo) : x);
  };
  const quieto = () => { if (j.piso && e.sobre(m, j)) return lejos > -8 && lejos <= aire + 14 ? atras() : e.despejar(m, j); e.paro(j); return 0; };
  // Quedó adelante de él: lo espera ahí, y cuando el otro encontró su lugar va atrás. Así se ordenan de a uno. Si se fue lejos para atrás, vuelve.
  if (lejos < 8) { e.tareas.set(clave, 1); return lejos < -3 * T ? e.pasar(m, j, meta + aire) : quieto(); }
  if (e.tareas.has(clave) && (!guia.piso || e.sobre(m, guia) || (guia.andando && lejos < 4 * T))) return quieto();
  e.tareas.delete(clave);
  if (lejos > aire) e.tareas.set(`va${j.id}`, 1); else if (lejos <= PEGADO + 1) e.tareas.delete(`va${j.id}`);
  if (j.piso && e.suelo(m, j.x) && (!e.tareas.has(`va${j.id}`) || (lejos <= aire + 14 && !e.sobre(m, j) && ocupado(-4)))) return quieto();
  // Bajándose de otro, sigue para atrás hasta tocar el piso.
  if (!j.piso && j.vy > 0 && lejos <= aire + 14 && e.suelo(m, j.x) && m.jugadores.some((q) => q !== j && vivo(q) && Math.abs(q.x - j.x) < 16 && q.y > j.y + 1)) return atras();
  // Parado sobre otro sigue por arriba hasta que haya lugar.
  if (j.piso && e.sobre(m, j)) return lejos <= aire + (e.esBot(e.sobre(m, j)!) ? 14 : 34) ? atras() : e.alBorde(m, j) ? e.despejar(m, j) : pasar(m, j, x);
  // Cruza cuando el de adelante ya hizo pie del otro lado y el de atrás está a mano: si no, la cuerda lo frena en el aire.
  // El de atrás todavía se está acomodando: con la cuerda tirante no podría saltar.
  if (j.piso && sigue && j.x - sigue.x > 3 * T && e.suelo(m, j.x)) return guia.andando && lejos > 4.8 * T ? IZQ : quieto();
  const borde = j.piso && [8, 16].some((d) => !e.suelo(m, j.x + d));
  if (borde && (!guia.piso || (sigue && sigue.piso && j.x - sigue.x > 40 && lejos < 4.5 * T))) return 0;
  return e.pasar(m, j, x);
};

/** Con la cuerda corta nadie puede pasar de punta a punta: cada uno queda en el lugar en que está y caminan a la par de la persona, sin parar arriba de una calavera ni justo antes. */
export const alMismoPaso: Tramo = (m, j, e) => {
  const fila = m.jugadores.filter(vivo).sort((p, q) => p.x - q.x || p.id - q.id), [guia] = e.gente(m).sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x));
  if (!guia || (m.abierto && Math.abs(j.x - m.portal.x) < 5 * T)) return null;
  const s = fila.indexOf(j) > fila.indexOf(guia) ? 1 : -1;
  let x = guia.x;
  for (let k = fila.indexOf(guia); k !== fila.indexOf(j);) {
    const previo = x;
    k += s; x += s * 16;
    const p = m.prohibidos.find((q) => x + j.w + 3 > q.x && x < q.x + q.w + 2);
    // El de adelante ya la pasó y la cuerda no lo deja alejarse más: la salta también, aunque caiga arriba de él.
    const salto = previo === guia.x && !guia.piso && guia.x + guia.w > (p?.x ?? 1e6) - 8;
    if (p) x = s > 0 || salto || previo > p.x + p.w + 2 ? p.x + p.w + 2 : p.x - j.w - 3;
  }
  if (!j.piso) return hacia(j, x);
  const calavera = m.prohibidos.some((p) => p.x > j.x && p.x - j.x - j.w < 6);
  return j.x < x - 2 ? DER | (calavera ? pulso(m, SALTAR) : 0) : j.x > x + 3 && !m.prohibidos.some((p) => p.x < j.x && j.x - p.x - p.w < 6) ? IZQ : 0;
};
