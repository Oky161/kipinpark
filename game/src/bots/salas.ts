// Partes de las salas de una pantalla, donde el papel de cada uno depende del que tome la persona. Ninguna empieza sin ella.
import type { Jugador, Mundo } from '../sim/mundo';
import type { Caja } from '../sim/tipos';
import { hacia, pasar, pulso } from './andar';
import { huecos, pies, pisa, previa, Propio, salta } from './comun';
import { BAJAR, DER, Equipo, IZQ, SALTAR, T, vivo } from './equipo';

type Tramo = NonNullable<Propio['antes']>;
export const enX = (q: Jugador, c: Caja) => q.x + q.w > c.x && q.x < c.x + c.w;
/** Parado sobre otro se baja; si no, va a `x`. */
export const va = (m: Mundo, j: Jugador, e: Equipo, x: number): number => (j.piso && e.sobre(m, j) ? e.despejar(m, j) : e.pasar(m, j, x));
/** El lugar de `j` entre los que cumplen, del más cercano a `x` al más lejano. */
export const turno = (j: Jugador, quienes: Jugador[], x: number): number => [...quienes].sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x) || p.id - q.id).indexOf(j);

/** Ya cruzó: se corre para el fondo, en el orden en que están, para que entren los que faltan. */
export const masAlla = (m: Mundo, j: Jugador, e: Equipo, de: number, a: number): number =>
  huecos(de, a, j.w, e.gente(m).filter((q) => q.x >= de && e.quieto(q) > 5).map((q) => q.x))[turno(j, e.suyos(m).filter((q) => q.x >= de - 4 && Math.abs(pies(q) - pies(j)) < 3 * T), 1e6)] ?? de;

/** Un sótano al que se entra por un piso fino y del que se sale por una escalera que sostienen todos los demás. Si las personas se quedan en el botón, un bot baja por la lámpara; si baja una, los bots lo aprietan. `suelo`: la fila del piso de arriba. */
export const sotano = (suelo: number): Tramo => (m, j, e) => {
  const [b] = m.botones, abajo = (q: Jugador) => pies(q) > suelo * T + 4 && !(q.vy < 0 && q.x > b.x), gente = e.gente(m), hay = m.jugadores.some((q) => vivo(q) && abajo(q));
  // Se cayó de la escalera: vuelve hasta antes del primer escalón, con carrera.
  const p0 = m.puentes.reduce((p, q) => (q.x < p.x ? q : p)), vuelve = abajo(j) && j.piso && pies(j) > p0.y + 4 && m.farol.de === j.id && j.x > p0.x - 4;
  if (vuelve) return IZQ;
  if (abajo(j)) return m.farol.de < 0 && !gente.some(abajo) ? e.pasar(m, j, m.farol.x - 1) : m.puentes.every((p) => p.firme) ? DER | (j.piso ? pulso(m, SALTAR) : SALTAR) : hacia(j, p0.x - 2 * T);
  if (!hay && m.farol.de >= 0) return null;
  const en = gente.filter((p) => pisa(p, b) || salta(p, b, e));
  if (!hay && !en.some((p) => e.quieto(p) > 30)) return e.seguir(m, j, 0, b.x - 20, Math.min(previa(m), b.x - 20));
  // Ninguna persona baja: le toca al bot que está más cerca.
  if (!hay && en.length === gente.length && gente.every((p) => e.quieto(p) > 30) && e.toma('baja', j, e.suyos(m).sort((p, q) => Math.abs(p.x - m.farol.x) - Math.abs(q.x - m.farol.x)))) {
    const x = m.farol.x - 1;
    return j.piso && e.sobre(m, j) ? e.despejar(m, j) : Math.abs(j.x - x) < 3 ? (j.piso ? pulso(m, BAJAR) : 0) : e.pasar(m, j, x);
  }
  const fila = e.suyos(m).filter((q) => !abajo(q) && q.id !== e.tareas.get('baja')).sort((p, q) => q.x - p.x || p.id - q.id);
  // Alguien quedó del otro lado del primer escalón: uno suelta el botón para que pueda volver.
  if (j === fila[fila.length - 1] && m.jugadores.some((q) => q.id === m.farol.de && pies(q) > p0.y + 4 && q.x > p0.x - 14 && (q.x > p0.x + p0.w - 4 || !b.activo))) return va(m, j, e, b.x - 2 * T);
  return va(m, j, e, huecos(b.x - 6, b.x + b.w - 6, j.w, en.map((q) => q.x))[fila.indexOf(j)] ?? b.x);
};

/** Un ascensor que tapa algo: cuando la persona se tira a buscarlo, los demás se quedan arriba hasta que vuelva a subirse. */
export const quietosArriba: Tramo = (m, j, e) => {
  const a = m.ascensores[0], encima = (q: Jugador) => enX(q, a) && pies(q) <= a.y + 2;
  return encima(j) && a.y < a.base && e.gente(m).some((q) => !encima(q) && pies(q) > a.y + T && q.x < a.x + a.w) ? 0 : null;
};

/** Dos caminos, uno encima del otro, en los que cada uno le sostiene el piso al de enfrente: primero los de abajo a los de arriba y después al revés. En píxeles: los pies de los de arriba y de los de abajo, y desde dónde se salta para subir, según la altura de los pies. */
/** Pisos con botones separados: al pasar de un botón al otro el piso se va un momento, así que quien cruza da un saltito justo ahí. Desde qué píxel de cada piso. */
const BRINCO = 18;
type Piso = { x: number; w: number; firme: boolean };
const bajo = (q: Jugador, tramo: Piso[]) => tramo.find((p) => q.x + 6 >= p.x && q.x + 6 < p.x + p.w);
/** El que va por arriba de los pisos: avanza hasta el borde y salta cuando `va`, o sea cuando quien lo sostiene está por cambiar de botón. */
export const cruza1 = (m: Mundo, j: Jugador, socio: Jugador, tramo: Piso[], sigue: boolean): number => {
  if (!j.piso) return DER;
  const p = bajo(j, tramo);
  if (!p) return j.x < tramo[0].x && !tramo[0].firme ? hacia(j, tramo[0].x - j.w) : DER;
  if (j.x < p.x + BRINCO) return DER;
  return sigue && socio.x >= p.x + BRINCO ? DER | pulso(m, SALTAR) : 0;
};
/** El que lo sostiene: se queda al final del botón y pasa al siguiente recién cuando el otro está en el aire. */
export const sostiene1 = (j: Jugador, socio: Jugador, tramo: Piso[], salto: boolean): number => {
  const p = bajo(socio, tramo), x = p ? p.x + 28 + (!socio.piso && salto && socio.x >= p.x + 14 ? p.w - 14 : 0) : socio.x < tramo[0].x ? tramo[0].x + 4 : socio.x;
  return Math.abs(x - j.x) < 2 ? 0 : hacia(j, x);
};
export interface Pares { arriba: number; abajo: number; borde: number; saltos: [number, number][] }
/** Quién va por arriba, decidido cuando eligió la persona. */
const trepan = new WeakSet<Jugador>(), vanArriba = new WeakMap<Equipo, Map<number, boolean>>();
export const enPares = ({ arriba, abajo, borde, saltos }: Pares): Tramo => (m, j, e) => {
  // Los pisos prestados, por tramo: `sube`, los que sostienen desde arriba.
  const de = (sube: boolean) => m.puentes.filter((p) => (p.y > (arriba + abajo) / 2) === sube).sort((p, q) => p.x - q.x);
  const uno = de(false), dos = de(true), corte = uno[uno.length - 1].x + uno[uno.length - 1].w, fin = dos[dos.length - 1].x + dos[dos.length - 1].w, entra = uno[0].x;
  const vivos = m.jugadores.filter(vivo), gente = e.gente(m), va1 = vanArriba.get(e) ?? new Map<number, boolean>();
  vanArriba.set(e, va1);
  // Ya cruzaron: que no vuelvan a meterse mientras la persona no siga.
  const sigue = () => (j.x >= fin && gente.length && gente.every((q) => q.x < fin + 6 * T) ? e.seguir(m, j, fin) : null);
  if (!vivos.some((q) => q.x < fin)) return sigue();
  const alto = (q: Jugador) => pies(q) <= arriba + 2 || (!q.piso && q.x > borde && pies(q) < abajo - 2 * T);
  for (const g of gente) if (g.piso && g.x < corte) { if (alto(g)) va1.set(g.id, true); else if (pies(g) === abajo && g.x > borde + 2 * T) va1.set(g.id, false); }
  const eligio = gente.filter((g) => va1.has(g.id));
  if (!eligio.length) return e.seguir(m, j, 0, previa(m), previa(m));
  // Se reparten mitad y mitad; el que sobra va con la persona.
  const bots = m.jugadores.filter((q) => e.esBot(q)).sort((p, q) => p.id - q.id);
  if (vivos.every((q) => q.x < entra)) for (const q of bots) va1.delete(q.id);
  for (const q of bots) if (!va1.has(q.id)) {
    const si = [...va1.values()].filter(Boolean).length, no = va1.size - si;
    va1.set(q.id, si === no ? va1.get(eligio[0].id)! : si < no);
  }
  // Se cayó de arriba: sigue por abajo.
  for (const q of bots) if (q.piso && pies(q) === abajo && q.x > entra && q.x < fin) va1.set(q.id, false);
  const subo = va1.get(j.id)!;
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  if (subo && j.x < entra && !alto(j)) {
    // De a uno: el que ya está subiendo, primero.
    const k = bots.filter((q) => va1.get(q.id) && vivo(q) && !alto(q) && q.x < entra).sort((p, q) => pies(p) - pies(q) || q.x - p.x).indexOf(j);
    if (k > 0) return e.pasar(m, j, saltos[0][0] - T - k * 14);
    // En el aire sigue solo si saltó para subir, y no para pasar por encima de otro.
    if (!j.piso) return trepan.has(j) ? DER : e.pasar(m, j, saltos[0][0]);
    const x = (saltos.find(([, p]) => p === pies(j)) ?? saltos[0])[0], salta1 = Math.abs(j.x - x) < 4;
    if (salta1) trepan.add(j); else trepan.delete(j);
    return salta1 ? pulso(m, DER | SALTAR) : e.pasar(m, j, x);
  }
  // En cada tramo, los que sostienen y los que cruzan, del más adelantado al más atrasado: van de a dos.
  const orden = (si: boolean, a: number) => vivos.filter((q) => (va1.get(q.id) ?? false) === si && q.x < a).sort((p, q) => q.x - p.x || p.id - q.id);
  const primera = orden(true, corte).length > 0, cruza = primera ? subo : !subo, tope = primera ? corte : fin;
  // El de atrás no arranca hasta que tenga quien lo sostenga.
  const cruzan = orden(primera, tope), lejos = (q: Jugador) => Math.min(...cruzan.map((c) => Math.abs(c.x - q.x)));
  const sostienen = vivos.filter((q) => (va1.get(q.id) ?? false) !== primera).sort((p, q) => lejos(p) - lejos(q) || p.id - q.id).slice(0, cruzan.length).sort((p, q) => q.x - p.x || p.id - q.id);
  if (!cruzan.length) return sigue();
  const salida = (primera ? entra : dos[0].x) - j.w;
  // Los que ya pasaron, y los que no tienen a quién sostener, esperan del otro lado, sin meterse en el tramo que sigue.
  const espera = () => { const a = primera && !subo ? dos[0].x - j.w - 2 : tope + 14 * (2 + vivos.filter((q) => (va1.get(q.id) ?? false) === subo).length), x = masAlla(m, j, e, tope + 2, a); return x === tope + 2 && j.x < tope && !subo && primera ? 0 : e.pasar(m, j, x); };
  if (cruza) {
    const k = cruzan.indexOf(j);
    if (k < 0) return espera();
    const socio = sostienen[k], [guia] = cruzan;
    if (!socio) return j.x > salida + 2 ? 0 : hacia(j, salida - 13 * (k - sostienen.length + 1));
    if (j.x > salida + 2 || primera || j.x > salida - 40) return cruza1(m, j, socio, primera ? uno : dos, e.esBot(socio) || !!(e.teclas(socio.id) & DER));
    return hacia(j, salida);
  }
  const k = sostienen.indexOf(j), socio = cruzan[k];
  if (!socio) return espera();
  return sostiene1(j, socio, primera ? uno : dos, e.esBot(socio) || !!(e.teclas(socio.id) & DER));
};

/** Una caja arriba de una repisa, contra la que después se sube: la tira quien llegó primero. Si es la persona, los demás esperan lejos de donde cae; si ella se quedó abajo, corrida y quieta, la tira un bot. En casillas: dónde empieza la repisa y dónde esperan. */
export const tirarCaja = (borde: number, espera: number): Tramo => (m, j, e) => {
  const b = m.bloques[0], alto = b.y + b.h, enAlto = (q: Jugador) => pies(q) <= alto + 2 && q.x + q.w > borde * T, gente = e.gente(m);
  // Ya no está arriba.
  if (b.x + b.w <= borde * T) return null;
  const alguna = gente.some(enAlto);
  if (!enAlto(j)) return alguna ? va(m, j, e, espera * T - turno(j, e.suyos(m).filter((q) => !enAlto(q)), 1e6) * 14) : null;
  if (alguna) return j.x < b.x + b.w ? e.pasar(m, j, b.x + b.w + 3) : null;
  const tira = gente.length > 0 && gente.every((q) => q.x < (borde - 2.5) * T && e.quieto(q) > 120);
  if (tira || e.tareas.has('tira')) return e.toma('tira', j, e.suyos(m).filter(enAlto)) ? (j.x >= b.x + b.w ? IZQ : e.pasar(m, j, b.x + b.w + 3)) : 0;
  return e.pasar(m, j, b.x + b.w + 3 + turno(j, e.suyos(m).filter(enAlto), 0) * 14);
};

/** Un botón que pide el peso de todos, con una caja que hace por uno: se quedan encima mientras el que sobra va a la salida. Va la persona; si se queda parada arriba del botón, va un bot. */
export const contrapeso = (boton: number, salida: number, puerta = 0): Tramo => (m, j, e) => {
  const a = m.botones[boton], s = m.botones[salida], d = m.compuertas[puerta], b = m.bloques.find((q) => enX({ ...q, w: q.w - 6 } as unknown as Jugador, a)), gente = e.gente(m);
  if (s.activo || !b || gente.some((g) => e.teclas(g.id) & IZQ && Math.abs(g.x - b.x - b.w) < 3)) return null;
  const encima = (q: Jugador) => enX(q, a), va1 = gente.some((g) => g.x > a.x + a.w + 2 * T);
  if (va1) e.tareas.delete('sale');
  else if (e.tareas.has('sale') || (a.activo && gente.every((g) => encima(g) && e.quieto(g) > 45))) {
    if (e.toma('sale', j, e.suyos(m).sort((p, q) => q.x - p.x))) return e.pasar(m, j, d.abierta || j.x > d.x ? s.x + 4 : d.x - 20);
  }
  if (a.activo && j.piso && encima(j)) return 0;
  // Lugares a los dos lados de la caja; si no alcanzan, arriba.
  const fijas = [b.x, b.x + b.w - 12, ...gente.filter((g) => encima(g) && pies(g) > b.y).map((g) => g.x)], suyos = e.suyos(m).filter((q) => q.id !== e.tareas.get('sale'));
  return va(m, j, e, huecos(a.x, a.x + a.w - 4, j.w, fijas)[suyos.sort((p, q) => p.id - q.id).indexOf(j)] ?? b.x + 2 + (j.id % 2) * 14);
};

/** De qué lado está cada uno en dos subidas que se turnan: -1, izquierda; 1, derecha; 0, en el medio. */
export const ladoDe = (m: Mundo, x: number): number => { const c = m.nivel.mapa[0].length * T / 2; return x < c - 6 * T ? -1 : x > c + 6 * T ? 1 : 0; };
/** Hacia dónde salió en el último salto de la subida. */
const enSalto = new WeakMap<Jugador, number>();
/** Dos subidas, una de cada lado: el botón de un piso pone el escalón que falta enfrente. Aprieta mientras los de enfrente lo necesiten y después sube con el que le ponen ellos. `k`: su lugar entre los de su lado. `null`, arriba de todo. */
export const subeDeUnLado = (m: Mundo, j: Jugador, s: number, k: number): number | null => {
  const pie = pies(j), boton = m.botones.find((b) => ladoDe(m, b.x + b.w / 2) === s && (Math.abs(b.y + b.h - pie) < 4 || (b.y + b.h - pie === T && !!j.piso))), pone = boton && m.puentes.find((q) => q.canal === boton.canal);
  if (!j.piso && enSalto.has(j)) return hacia(j, enSalto.get(j)!);
  // En el piso se cruzan: se saltan.
  const camina = (x: number) => { enSalto.delete(j); return Math.abs(x - j.x) > 6 ? pasar(m, j, x) : hacia(j, x); };
  if (boton && pone && m.jugadores.some((q) => vivo(q) && ladoDe(m, q.x + 6) !== s && pies(q) > pone.y - 2 * T)) return camina(s < 0 ? boton.x + boton.w - 14 - Math.min(k, 2) * 13 : boton.x + 2 + Math.min(k, 2) * 13);
  const u = m.puentes.filter((q) => ladoDe(m, q.x + q.w / 2) === s && q.y - 2 * T < pie).sort((p, q) => q.y - p.y)[0];
  if (!u) { enSalto.delete(j); return null; }
  // Del piso al escalón fijo, al que ponen, al otro fijo y al piso de arriba.
  const fijo = s < 0 ? u.x + u.w + T - 6 : u.x - T - 6, medio = u.x + u.w / 2 - 6, alto = pie - u.y;
  if (alto > 0 && !u.firme) return alto > T ? camina(fijo - s * k * 13)
    // Si asoma del escalón, el otro no puede aparecer: pasa por encima del que se lo tapa.
    : hacia(j, fijo) | ((j.x - fijo) * s > 4 ? pulso(m, SALTAR) : 0);
  const x = alto === T ? medio : fijo;
  if (alto > T && Math.abs(j.x - fijo) > 20) return camina(fijo);
  enSalto.set(j, x);
  return (alto === T || alto === 0 || Math.abs(j.x - fijo) < 7 ? pulso(m, SALTAR) : 0) | hacia(j, x);
};
/** Lo mismo para los bots: miran de qué lado va la persona y toman el otro; siendo varios, se reparten. */
export const dosSubidas: Tramo = (m, j, e) => {
  const suyos = e.suyos(m), clave = `lado${j.id}`, primero = m.puentes.reduce((y, q) => Math.max(y, q.y), 0), gente = e.gente(m).filter((q) => ladoDe(m, q.x + 6));
  // Mientras siguen todos abajo puede cambiar de idea con ella. El otro lado lo toman los que están más cerca.
  if (gente.length && [j, ...gente].every((q) => pies(q) > primero && (q === j || e.quieto(q) > 20))) {
    const otro = gente.filter((q) => ladoDe(m, q.x + 6) > 0).length * 2 > gente.length ? -1 : 1;
    if (e.tareas.get('otro') !== otro) {
      e.tareas.set('otro', otro);
      [...suyos].sort((p, q) => (q.x - p.x) * otro || p.id - q.id).forEach((q, i) => e.tareas.set(`lado${q.id}`, i * 2 < suyos.length ? otro : -otro));
    }
  }
  const s = e.tareas.get(clave);
  if (!s) return null;
  return subeDeUnLado(m, j, s, suyos.filter((q) => q.id < j.id && ladoDe(m, q.x + 6) === s && Math.abs(pies(q) - pies(j)) < 4).length + gente.filter((q) => ladoDe(m, q.x + 6) === s && Math.abs(pies(q) - pies(j)) < 4).length);
};
