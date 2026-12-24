// Salas que se resuelven sosteniendo algo para otro: un puente, una esclusa de dos puertas, una vuelta de una sola mano y dos plataformas que se encuentran a la mitad.
// Los papeles los elige la persona y los bots toman los otros. Ninguna empieza sin ella.
import { trepa } from './campana';
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, ir, pasar, pulso } from './andar';
import { huecos, pies, pisa, previa, Propio, salta } from './comun';
import { DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';
import { enX, masAlla, turno, va } from './salas';
import { aprieta } from './techo';

type Tramo = NonNullable<Propio['antes']>;
/** Hasta un botón que puede estar arriba de un piso fino. */
const alBoton = (m: Mundo, j: Jugador, e: Equipo, x: number, piso: number): number =>
  (pies(j) <= piso && j.piso && !e.sobre(m, j) ? hacia(j, x) : Math.abs(j.x - x) > 6 ? e.pasar(m, j, x) : hacia(j, x) | (j.piso ? pulso(m, SALTAR) : SALTAR));

/** Cruza un puente de dos mitades para la derecha: camina por la que está y salta la que falta. */
export const porMedioPuente = (m: Mundo, j: Jugador): number => {
  const [cerca, lejos] = [...m.puentes].sort((p, q) => p.x - q.x), fin = lejos.x + lejos.w, falta = !cerca.firme ? cerca : !lejos.firme ? lejos : null;
  if (!falta || j.x + j.w >= fin + 2 || !(cerca.firme || lejos.firme)) return pasar(m, j, fin + 3 * T);
  // Bajando del piso fino del botón todavía no saltó: cae en la orilla.
  if (!j.piso) return j.vy > 0 && j.x + j.w < falta.x + 6 ? 0 : DER | SALTAR;
  if (j.x + j.w < falta.x - 3 || j.x > falta.x + falta.w) return pasar(m, j, fin + 3 * T);
  // Donde va a caer tiene que haber lugar.
  if (m.jugadores.some((q) => q !== j && vivo(q) && q.x > j.x + 8 && q.x < falta.x + falta.w + 14)) return 0;
  return DER | pulso(m, SALTAR);
};
/** Un botón de cada lado, y cada uno sostiene la mitad del puente que le queda más lejos. El que aprieta el de acá cruza último, cuando ya le aprietan el otro. */
export const mediosPuentes = (aca: number, alla: number): Tramo => (m, j, e) => {
  const a = m.botones[aca], b = m.botones[alla], [cerca, lejos] = [...m.puentes].sort((p, q) => p.x - q.x), fin = lejos.x + lejos.w, gente = e.gente(m);
  const paso = (q: Jugador) => vivo(q) && q.x >= fin - 2;
  if (m.jugadores.every((q) => q.dentro || paso(q))) return null;
  if (paso(j)) {
    if (gente.some((q) => pisa(q, b) || salta(q, b, e))) e.tareas.delete('alla');
    else if (e.toma('alla', j, e.suyos(m).filter(paso).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x)))) return va(m, j, e, b.x + 6);
    return va(m, j, e, masAlla(m, j, e, b.x + b.w + 4, b.x + b.w + 6 * T));
  }
  if (j.x + j.w > cerca.x + 2) return porMedioPuente(m, j);
  const sostiene = aprieta(m, e, a), encara = gente.some((q) => q.x > a.x + a.w - 4);
  if (!b.activo && !sostiene && !encara) { e.tareas.delete('aca'); return e.seguir(m, j, 0, a.x - 20, Math.min(previa(m), a.x - 20)); }
  if (b.activo || sostiene) e.tareas.delete('aca');
  else if (e.toma('aca', j, e.suyos(m).filter((q) => !paso(q)).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x)))) return alBoton(m, j, e, a.x + 10, a.y + a.h);
  if (j.piso && e.sobre(m, j) && !pisa(e.sobre(m, j)!, a)) return e.despejar(m, j);
  if (cerca.firme || lejos.firme) return porMedioPuente(m, j);
  return va(m, j, e, a.x - 20 - turno(j, e.suyos(m).filter((q) => !paso(q) && q.id !== e.tareas.get('aca')), 1e6) * 14);
};

/** Una esclusa: el mismo canal abre la primera puerta y cierra la segunda, con un botón de cada lado. Unos entran mientras otro sostiene; al soltar siguen, y desde el otro lado le abren al que quedó. */
export const esclusa = (aca: number, alla: number): Tramo => (m, j, e) => {
  const a = m.botones[aca], b = m.botones[alla], d = m.compuertas[0], p = m.compuertas[1], vivos = m.jugadores.filter(vivo), gente = e.gente(m), suyos = e.suyos(m);
  const lado = (q: Jugador) => (q.x < d.x + d.w - 2 ? 0 : q.x + q.w <= p.x + 2 ? 1 : 2), en = (k: number) => vivos.filter((q) => lado(q) === k);
  const izq = en(0), der = en(2), mio = lado(j);
  // Pasaron todos: ya no se vuelve a armar, aunque alguno retroceda.
  if (!izq.length && !en(1).length) e.tareas.set('esclusa', 1);
  if (e.tareas.has('esclusa')) return null;
  // Quien pasa caminando por arriba no lo está sosteniendo.
  const firme = gente.filter((q) => (pisa(q, a) || salta(q, a, e)) && (e.quieto(q) > 8 || gente.length === 1)), sobre = firme.length > 0, entra = gente.some((q) => q.x > a.x + a.w);
  if (!sobre && !entra && izq.length === vivos.length) return e.seguir(m, j, 0, a.x - 20, Math.min(previa(m), a.x - 20));
  const fila = (k: number, x: number) => va(m, j, e, x - turno(j, suyos.filter((q) => lado(q) === k), 1e6) * 14);
  /** El lugar de `j` en un botón que pide a varios, contando a las personas que ya están; nada si no hace falta. */
  const puesto = (q: typeof a, ya: Jugador[], cuales: Jugador[]): number | undefined => {
    const clave = (k: number) => `esclusa${q === a ? 'aca' : 'alla'}${k}`, libres = (k: number) => cuales.filter((r) => !cuantos.some((o) => o !== k && e.tareas.get(clave(o)) === r.id));
    const cuantos = Array.from({ length: Math.max(0, q.pide - ya.length) }, (_, k) => k), cerca = [...cuales].sort((r, s) => +pisa(s, q) - +pisa(r, q) || Math.abs(r.x - q.x) - Math.abs(s.x - q.x) || r.id - s.id);
    // Cada uno se queda con su lugar: si no, se lo pasan entre ellos y no para ninguno.
    const k = cuantos.find((o) => e.toma(clave(o), j, cerca.filter((r) => libres(o).includes(r))));
    return k === undefined ? undefined : huecos(q.x + 1, q.x + q.w - 7, j.w, ya.map((r) => r.x))[k];
  };
  if (mio === 2) {
    const x = izq.length ? puesto(b, gente.filter((q) => pisa(q, b)), suyos.filter((q) => lado(q) === 2)) : undefined;
    if (x !== undefined) return va(m, j, e, x);
    return va(m, j, e, masAlla(m, j, e, b.x + b.w + 4, b.x + 11 * T));
  }
  if (mio === 1) return !p.abierta ? fila(1, p.x - 16) : e.pasar(m, j, b.x + 3 * T);
  // De este lado: sostienen los que hacen falta hasta que entraron los demás; después sueltan y esperan que les abran.
  if (der.length + en(1).length < b.pide || !der.length) {
    const x = izq.length > a.pide || (sobre && a.pide > firme.length) || gente.some((q) => lado(q) === 1 && q.x < d.x + 3 * T && e.quieto(q) < 60) ? puesto(a, firme, suyos.filter((q) => lado(q) === 0)) : undefined;
    if (x !== undefined) return va(m, j, e, x);
    if (izq.length <= a.pide && !sobre) return fila(0, a.x - 20);
  }
  return d.abierta && (j.x > d.x - 40 || !pisa(j, a)) ? pasar(m, j, d.x + 4 * T) : fila(0, d.x - 20);
};

/** Los que ya dieron la vuelta. */
const vuelven = new WeakSet<Jugador>();
/** Un botón para la mitad que abre la salida de un camino de una sola mano. Si la persona se queda en el botón, un bot da la vuelta; si va ella, los bots completan la mitad. `sube`: por qué columnas de pisos finos se entra; `alto`: los pies de los que van por arriba. En casillas. */
export const deUnaMano = (boton: number, sube: number, alto: number, fondo: number): Tramo => (m, j, e) => {
  const b = m.botones[boton], d = m.compuertas[0], gente = e.gente(m), suyos = e.suyos(m), va1 = (q: Jugador) => q.x > d.x || (pies(q) <= alto * T + 2 && q.x > sube * T - 20), baja = (q: Jugador) => q.x > fondo * T && pies(q) > d.y;
  for (const q of m.jugadores) if (baja(q)) vuelven.add(q);
  const en = (q: Jugador) => q.piso && pies(q) <= b.y + b.h + 2 && q.x + q.w > b.x && q.x < b.x + b.w, sobre = gente.filter(en), firme = gente.length > 0 && gente.every((q) => en(q) && e.quieto(q) > 150) && m.jugadores.length > b.pide, fue = e.tareas.has('vuelta'), van = gente.some(va1);
  if (m.farol.de >= 0 && !m.jugadores.some(va1)) return e.final(m, j) ?? e.seguir(m, j);
  if (!fue && !firme && !van) return e.seguir(m, j, 0, (sube - 1) * T - 14, (sube - 1) * T - 14);
  if (!van && e.toma('vuelta', j, suyos)) {
    if (vuelven.has(j)) return ir(m, j, -1);
    if (pies(j) <= (alto - 1) * T && j.x > (sube + 1) * T) return DER;
    if (pies(j) <= alto * T) return DER | (j.piso ? pulso(m, SALTAR) : SALTAR);
    const x = (sube + 1) * T;
    return Math.abs(j.x - x) > 10 ? e.pasar(m, j, x) : hacia(j, x) | (j.piso ? pulso(m, SALTAR) : SALTAR);
  }
  if (va1(j)) return vuelven.has(j) ? ir(m, j, -1) : DER;
  // En el botón, la mitad; los demás, cerca y sin estorbar.
  const quedan = suyos.filter((q) => q.id !== e.tareas.get('vuelta') && !va1(q)).sort((p, q) => p.x - q.x || p.id - q.id), k = quedan.indexOf(j), faltan = Math.max(0, b.pide - sobre.length);
  const libres = [...Array(Math.max(4, Math.floor(b.w / 14))).keys()].map((q) => b.x + 2 + q * (b.w > 5 * T ? 14 : 15)).filter((x) => !sobre.some((q) => Math.abs(q.x - x) < 12));
  const lugar = libres[k % Math.max(1, libres.length)] ?? b.x + 20;
  return k < faltan ? trepa(m, j, b, lugar) ?? e.pasar(m, j, lugar) : va(m, j, e, b.x + b.w + 8 + (k - faltan) * 14);
};

/** Dos plataformas del mismo canal: con un botón apretado se encuentran a la mitad y al soltarlo siguen, una para arriba y otra para abajo. Hay que cambiar de una a la otra a tiempo. Un botón está abajo y el otro arriba. */
export const aLaMitad: Tramo = (m, j, e) => {
  const [c, b] = m.botones.filter((q) => q.canal === 'a').sort((p, q) => p.y - q.y), [i, f] = [...m.plataformas].sort((p, q) => p.desde - q.desde), gente = e.gente(m), suyos = e.suyos(m), vivos = m.jugadores.filter(vivo);
  const enF = (q: Jugador) => enX(q, f) && pies(q) <= f.y + 4 && pies(q) > f.y - (q.piso ? 34 : 6), enI = (q: Jugador) => q.x + q.w > i.x && q.x < i.x + i.w && !enF(q) && Math.abs(pies(q) - i.y) < 30, llego = (q: Jugador) => q.x >= i.x + i.w - 2 && pies(q) <= i.desde + 2;
  if (vivos.every(llego)) return null;
  // Se quedó al lado del botón de abajo: lo va a sostener ella.
  const junto = f.y === f.hasta && i.y === i.hasta, viajan = vivos.some(enF), ofrece = gente.some((q) => q.x < b.x + b.w + 16 && pies(q) > f.desde && e.quieto(q) > 15), monta = gente.some((q) => enF(q) || enI(q) || llego(q));
  if (ofrece) e.tareas.set('ofrece', m.tick);
  const sobre = m.tick - (e.tareas.get('ofrece') ?? -999) < 240;
  // Apretados y en orden, contando a las personas que ya se pararon.
  const puesto = (p: { x: number; w: number }, en: (q: Jugador) => boolean) => huecos(p.x + 2, p.x + p.w - 14, j.w, gente.filter((q) => en(q) && e.quieto(q) > 5).map((q) => q.x))[turno(j, suyos.filter(en), 1e6)] ?? p.x + 2;
  // Atrás de la plataforma, sin llegar a pisar el botón.
  const espera = (quienes: Jugador[]) => va(m, j, e, huecos(b.x + b.w + 2, f.x - (quienes.length > 4 ? 16 : 36), j.w, gente.filter((q) => e.quieto(q) > 5).map((q) => q.x))[turno(j, quienes, 1e6)] ?? b.x + b.w + 2);
  if (llego(j)) {
    // Le trae la plataforma al que quedó abajo y lo suelta cuando ya cambió.
    const quedan = vivos.filter((q) => !llego(q)), listos = quedan.length > 0 && viajan && quedan.every((q) => enF(q) || enI(q)) && !gente.some((q) => pisa(q, c));
    if (listos && e.toma('c', j, suyos.filter(llego).sort((p, q) => q.x - p.x))) return va(m, j, e, c.x + 6);
    return va(m, j, e, masAlla(m, j, e, i.x + i.w + 4, c.x - 14));
  }
  if (enI(j)) return i.y === i.desde ? e.pasar(m, j, i.x + i.w + 3 * T) : !vivos.some(enF) || !junto ? 0 : hacia(j, puesto(i, enI));
  if (enF(j)) {
    if (junto) return hacia(j, i.x + 20);
    return j.piso && e.sobre(m, j) ? e.despejar(m, j) : hacia(j, puesto(f, enF));
  }
  if (!sobre && !monta) return espera(suyos);
  // Uno sostiene el de abajo mientras suben los demás, si no lo hace la persona.
  const quedan = suyos.filter((q) => !enF(q) && !enI(q) && !llego(q)), solo = vivos.some(llego) && !vivos.some((q) => enF(q) || enI(q)) && quedan.length === 1;
  if (!sobre && !solo && e.toma('b', j, quedan.sort((p, q) => p.x - q.x))) {
    const suben = vivos.filter((q) => enF(q) || enI(q)), otros = vivos.filter((q) => q !== j && !llego(q) && !suben.includes(q));
    // Suelta recién cuando cambiaron todos, y lo aprieta cuando ya están arriba.
    return (suben.length && !otros.length && viajan) || (pisa(j, b) && viajan) ? va(m, j, e, b.x + 6) : va(m, j, e, b.x + b.w + 6);
  }
  if (f.y !== f.desde) return espera(quedan);
  // Sube a la plataforma por el borde.
  return Math.abs(j.x + j.w - f.x) < 12 || (!j.piso && j.x < f.x + 8) ? DER | (j.piso ? pulso(m, SALTAR) : SALTAR) : e.pasar(m, j, f.x + 20);
};

/** Un fantasma que sale de un túnel solo si nadie lo mira. Le dan la espalda con la persona; cuando ya salió, los que quedan lo frenan mirándolo y los demás le pasan por arriba. Quien pasó lo frena desde el otro lado. `piso`: el piso fino por el que se pasa, de dónde a dónde, en casillas. */
export const deEspaldas = (aca: number, alla: number, piso: [number, number]): Tramo => (m, j, e) => {
  const b = m.botones[aca], c = m.botones[alla], f = m.fantasmas[0], fin = m.compuertas[0].x + T, gente = e.gente(m), suyos = e.suyos(m), paso = (q: Jugador) => q.x > fin, salio = f.x < (piso[1] - 2.5) * T;
  if (m.jugadores.every((q) => q.dentro || paso(q))) return null;
  // Se para y mira para ese lado. Darse vuelta lo corre un poco: recién se acomoda de nuevo si lo movieron.
  const parado = (x: number, s: 1 | -1) => {
    const clave = `parado${j.id}`, lejos = Math.abs(j.x - x);
    if (lejos < 2) e.tareas.set(clave, 1); else if (lejos > 14) e.tareas.delete(clave);
    if (!j.piso || !e.tareas.has(clave)) return e.pasar(m, j, x);
    return e.sobre(m, j) ? e.despejar(m, j) : j.dir === s ? 0 : s > 0 ? DER : IZQ;
  };
  if (paso(j)) {
    const alli = suyos.filter(paso), x = gente.some((q) => pisa(q, c)) ? masAlla(m, j, e, c.x + c.w + 4, c.x + 8 * T) : e.toma('c', j, alli) ? c.x + 4 : c.x + c.w + 4 + turno(j, alli.filter((q) => q.id !== e.tareas.get('c')), 0) * 14;
    return parado(x, -1);
  }
  // Se quedó a mitad de camino, justo donde termina el piso: si lo frenan del otro lado, igual se le pasa saltando.
  const cerca = f.x < (piso[1] + 1.5) * T;
  const frenan = cerca && ((salio && gente.some((q) => !paso(q) && q.x < f.x && q.dir > 0 && e.quieto(q) > 25)) || m.jugadores.some((q) => paso(q) && q.dir < 0 && q.piso && pisa(q, c)));
  // En camino por arriba ya no se frena.
  if (frenan) e.tareas.set(`cruza${j.id}`, 1); else if (j.piso && j.x < piso[0] * T - T) e.tareas.delete(`cruza${j.id}`);
  if (frenan || e.tareas.has(`cruza${j.id}`)) return porEncima(m, j, e, piso);
  const espalda = gente.some((q) => q.dir < 0 && e.quieto(q) > 25 && q.x < piso[0] * T), va1 = gente.some((q) => q.x > f.x || pies(q) < b.y - T / 2 || (salio && q.dir > 0));
  if (!espalda && !salio && !e.tareas.has('espalda')) return e.seguir(m, j, 0, (piso[0] - 1) * T);
  e.tareas.set('espalda', 1);
  // Uno aprieta el botón si no lo hace la persona; los demás, al lado. Todos para el mismo lado que ella.
  const x = huecos(b.x + 4, piso[0] * T + 8, j.w, gente.filter((q) => q.x < f.x).map((q) => q.x)).reverse()[turno(j, suyos.filter((q) => !paso(q) && q.x < f.x), 0)];
  // Ya salió: el que lo frena no se mueve, salvo para apretar el botón si lo dejaron. Si no entran todos, el que sobra se queda donde está.
  if (salio && !m.jugadores.some((q) => pisa(q, b)) && e.toma('b', j, suyos.filter((q) => !paso(q) && q.x < f.x).sort((p, q) => p.x - q.x))) e.tareas.set('aprieta', j.id);
  // Llega hasta el medio del botón: en el borde, al darse vuelta lo soltaría otra vez.
  if (e.tareas.get('aprieta') === j.id) { if (Math.abs(j.x - b.x - 16) < 3) e.tareas.delete('aprieta'); else return e.pasar(m, j, b.x + 16); }
  if (x === undefined || salio || (suyos.length > 5 && e.sobre(m, j))) { const s = va1 && salio ? 1 : -1; return j.dir === s || !j.piso ? 0 : s > 0 ? DER : IZQ; }
  return parado(x, va1 && salio ? 1 : -1);
};
/** Al piso fino de un salto y por ahí hasta el final. */
const porEncima = (m: Mundo, j: Jugador, e: Equipo, [de, a]: [number, number]): number => {
  const x = de * T - T - 8, suelo = m.botones[0].y + m.botones[0].h;
  const f = m.fantasmas[0], delante = f.x + f.w > j.x && f.x - j.x < 26 && pies(j) <= suelo - 2 * T;
  if (delante && j.x > (a - 3) * T) return DER | (j.piso ? pulso(m, SALTAR) : SALTAR);
  if (j.x > a * T - 2) return e.pasar(m, j, m.compuertas[0].abierta ? m.compuertas[0].x + 4 * T : m.compuertas[0].x - 20);
  if (j.piso && pies(j) >= suelo) return Math.abs(j.x - x) < 6 ? pulso(m, SALTAR) : pasar(m, j, x);
  if (j.piso && pies(j) > suelo - 1.5 * T && j.x >= (de - 1) * T) return DER | pulso(m, SALTAR);
  // Parado sobre otro, sigue para el escalón.
  if (j.piso && pies(j) > suelo - 2 * T && e.sobre(m, j)) return DER | pulso(m, SALTAR);
  return j.piso || pies(j) <= suelo - 2 * T || j.x >= (de - 1) * T ? DER : hacia(j, x);
};

/** Un viento que sopla con el botón de abajo, que pide a la mitad, y con dos de arriba que duran poco y están detrás de pisos frágiles. Una mitad sube con el de abajo; después uno de arriba corre de un botón al otro y suben los demás. */
export const relevoDeAire: Tramo = (m, j, e) => {
  const a = m.botones.find((q) => q.canal && q.pide >= 1 && !q.dura && !q.fijo && q.y > m.vientos[0].y + m.vientos[0].h - 2 * T)!, [c, d] = m.botones.filter((q) => q !== a).sort((p, q) => p.x - q.x), w = m.vientos[0], techo = c.y + c.h;
  const gente = e.gente(m), suyos = e.suyos(m), vivos = m.jugadores.filter(vivo), arriba = (q: Jugador) => pies(q) <= techo + 1 && q.x >= w.x, enW = (q: Jugador) => q.x + q.w >= w.x + 2 && q.x <= w.x + w.w - 4 && !arriba(q);
  // Subieron todos y nadie está a mitad de camino: siguen como en cualquier nivel.
  if (vivos.every((q) => arriba(q) && !!q.piso) && !e.suyos(m).some((q) => q.x > c.x - 11 && q.x < d.x + d.w) && !m.pisos.some((p) => p.t) || vivos.every((q) => q.x > c.x - 4)) e.tareas.set('listo', 1);
  if (e.tareas.get('vuelve') === j.id && (j.x <= c.x - j.w || j.x >= d.x + d.w)) e.tareas.delete('vuelve');
  if (vivos.some((q) => q.piso && pies(q) > techo + 6 * T)) e.tareas.delete('listo');
  if (e.tareas.has('listo')) return null;
  const ida = c.x - j.w - 1, vuelta = d.x + d.w + 2, abajo = vivos.filter((q) => !arriba(q)), listos = abajo.length > 0 && abajo.every((q) => q.piso && enW(q));
  if (arriba(j)) {
    if (!j.piso && j.x < w.x + w.w) return DER;
    // Corre uno solo, si la persona no está ya en la punta.
    if (j.x > ida + 1 && j.x < vuelta - 1) {
      // Con el lugar de llegada ocupado, pega la vuelta.
      if (j.dir < 0 && vivos.some((q) => q !== j && q.piso && q.x < j.x && j.x - q.x < 16 && Math.abs(q.y - j.y) < 4 && q.x <= ida + 1)) return DER;
      if (j.dir < 0) e.tareas.set('vuelve', j.id);
      return j.dir > 0 ? DER : IZQ;
    }
    const elige = !gente.some((q) => arriba(q) && q.x > ida - 6), corre = (j.x >= c.x || elige) && e.toma('corre', j, suyos.filter(arriba).sort((p, q) => q.x - p.x));
    if (corre) {
      if (j.x < ida - 1) return e.pasar(m, j, ida);
      // No falta nadie: deja lugar para que crucen.
      if (!abajo.length && j.x >= vuelta - 1) return va(m, j, e, vuelta + 30);
      return !listos || m.pisos.some((p) => p.t && p.x > ida && p.x < vuelta) ? 0 : j.x <= ida + 1 ? DER : IZQ;
    }
    const fila = suyos.filter((q) => arriba(q) && !(elige && q.id === e.tareas.get('corre'))), x = huecos(w.x + w.w + 2, ida - 13, j.w, gente.filter((q) => arriba(q) && e.quieto(q) > 5).map((q) => q.x))[turno(j, fila, 1e6)] ?? w.x + w.w + 2;
    return va(m, j, e, x);
  }
  if (!j.piso && pies(j) <= techo + 1) return DER;
  // Cuenta también a quien quedó parado sobre otro ahí arriba.
  const pisan = gente.filter((q) => q.piso && q.x + q.w > a.x && q.x < a.x + a.w && e.quieto(q) > 10), sube = gente.some((q) => q.x > a.x + a.w + 2), ahora = (pisan.length || e.tareas.set('suelto', m.tick), m.tick - (e.tareas.get('suelto') ?? 0)), firme = ahora > 40;
  if (!sube && !firme && !e.tareas.has('sube')) return e.seguir(m, j, 0, a.x - 20, Math.min(previa(m), a.x - 20));
  e.tareas.set('sube', 1);
  const quedan = suyos.filter((q) => !arriba(q)), sitios = huecos(w.x - 7, w.x + w.w - 13, j.w, gente.filter((q) => enW(q) && e.quieto(q) > 5).map((q) => q.x)), puesto = sitios[turno(j, quedan, 1e6) % (sitios.length || 1)] ?? w.x + 2;
  // Ya subió la mitad: los de abajo se meten en la corriente y esperan que se la prendan.
  const mitad = vivos.filter((q) => arriba(q) && q.piso && q.x > w.x + w.w - 6).length >= Math.max(1, vivos.length - a.pide), soltaron = !gente.some((q) => !arriba(q) && !enW(q));
  if (mitad && soltaron) e.tareas.set('segunda', 1);
  // Alguno se cayó y ya no hay media sala arriba: de nuevo.
  else if (!w.activo && !mitad) e.tareas.delete('segunda');
  if (e.tareas.has('segunda')) return j.piso && e.sobre(m, j) && !w.activo && quedan.length < 4 ? e.despejar(m, j) : enW(j) && w.activo ? hacia(j, puesto) : e.pasar(m, j, puesto);
  // La persona que lo pisaba se movió: esperan afuera de la corriente.
  if (!sube && !firme && j.piso) return va(m, j, e, w.x - 16 - 13 * turno(j, quedan, 1e6));
  // Los que faltan en el botón, primero los que ya lo pisan, repartidos sin cruzarse.
  const faltan = Math.max(0, a.pide - pisan.length), van = quedan.filter((q) => q.piso || !enW(q)).sort((p, q) => +pisa(q, a) - +pisa(p, a) || p.x - q.x || p.id - q.id).slice(0, faltan).sort((p, q) => q.x - p.x || p.id - q.id), k = van.indexOf(j);
  if (k >= 0) return va(m, j, e, huecos(a.x + 2, a.x + a.w - 14, j.w, pisan.map((q) => q.x))[k] ?? a.x + 20);
  return enW(j) && w.activo ? hacia(j, puesto) : j.x < a.x + a.w ? va(m, j, e, puesto) : e.pasar(m, j, puesto);
};
