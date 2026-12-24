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

/** Una pared que se cierra al soltar el botón, sin otro del otro lado. Con alguien parado en la abertura no se cierra: si la persona sostiene el botón, un bot se queda ahí; si se queda ella, el que sostenía pasa. */
export const umbral = (boton: number, puerta: number): Tramo => (m, j, e) => {
  const b = m.botones[boton], d = m.compuertas[puerta], fin = d.x + d.w, vivos = m.jugadores.filter(vivo), gente = e.gente(m), suyos = e.suyos(m);
  if (!vivos.some((q) => q.x < d.x || (!q.piso && q.x < fin))) return null;
  const firme = gente.filter((q) => (pisa(q, b) || salta(q, b, e)) && (e.quieto(q) > 8 || gente.length === 1)), sostiene = firme.length > 0, pasa = gente.some((q) => q.x > b.x + b.w), enMedio = (q: Jugador) => !!q.piso && enX(q, d);
  if (!sostiene && !pasa && !e.tareas.has('umbral')) return e.seguir(m, j, 0, b.x - 20, Math.min(previa(m), b.x - 20));
  // Si ya la traba un bot, sigue él aunque una persona se pare al lado.
  const mia = suyos.some((q) => enMedio(q) && q.id === e.tareas.get('umbral')), trabada = !mia && gente.some((q) => enMedio(q) && e.quieto(q) > 8), pasaron = suyos.filter((q) => q.x >= d.x), listo = trabada || mia;
  // Con lo que pide el botón, aprietan los más cercanos que hagan falta; cada uno se queda con su lugar hasta que haya alguien en la abertura.
  const cuantos = Array.from({ length: Math.max(0, b.pide - firme.length) }, (_, k) => k), clave = (k: number) => `sostiene${k}`, tiene = (q: Jugador, menos = -1) => cuantos.some((k) => k !== menos && e.tareas.get(clave(k)) === q.id);
  if (listo) cuantos.forEach((k) => e.tareas.delete(clave(k)));
  else for (const k of cuantos) {
    const cerca = suyos.filter((q) => q.x < d.x && q.id !== e.tareas.get('umbral') && !tiene(q, k)).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x));
    if (e.toma(clave(k), j, cerca)) return va(m, j, e, huecos(b.x + 1, b.x + b.w - 7, j.w, firme.map((q) => q.x))[k] ?? b.x + 6);
  }
  // El que está en la abertura se queda hasta que pasen todos; quien ya cruzó no vuelve y les hace lugar.
  if (!sostiene && !suyos.some((q) => enMedio(q) && q.id === e.tareas.get('umbral'))) e.tareas.delete('umbral');
  if (!trabada && (sostiene || e.tareas.has('umbral')) && e.toma('umbral', j, [...pasaron.filter((q) => q.x < fin), ...suyos.filter((q) => q.x < fin && !tiene(q)).sort((p, q) => q.x - p.x),
    // Si de este lado no queda quien vaya, vuelve uno de los que ya cruzaron.
    ...pasaron.filter((q) => q.x >= fin).sort((p, q) => p.x - q.x)])) return va(m, j, e, d.abierta || j.x >= d.x - 2 ? d.x + 2 : d.x - 20);
  if (j.x >= fin) return va(m, j, e, masAlla(m, j, e, fin, fin + 9 * T));
  return d.abierta && (listo || sostiene) ? e.pasar(m, j, fin + 2 * T) : va(m, j, e, d.x - 20);
};

/** Un sótano al que se entra por un piso fino y del que se sale por una escalera que alguien sostiene. Si la persona se queda en el botón, un bot baja por la lámpara; si baja ella, un bot lo aprieta. `suelo`: la fila del piso de arriba. */
export const sotano = (boton: number, suelo: number): Tramo => (m, j, e) => {
  const botones = [...m.botones].sort((p, q) => q.x - p.x), b = botones[boton], abajo = (q: Jugador) => pies(q) > suelo * T + 4 && !(q.vy < 0 && q.x > b.x), gente = e.gente(m), bajo = e.suyos(m).find(abajo);
  const hayAbajo = m.jugadores.some((q) => vivo(q) && abajo(q));
  if (abajo(j)) return m.farol.de < 0 && !gente.some(abajo) ? e.pasar(m, j, m.farol.x - 1) : m.puentes.every((p) => p.firme) ? DER | (j.piso ? pulso(m, SALTAR) : SALTAR) : 0;
  if (!hayAbajo && m.farol.de >= 0) return null;
  // Cada tramo de la escalera tiene su botón: los que no aprieta una persona, los aprietan bots desde que alguna se decide.
  const pisado = (q: typeof b) => gente.some((p) => pisa(p, q) || salta(p, q, e)), empezo = hayAbajo || botones.some((q) => gente.some((p) => pisa(p, q) && e.quieto(p) > 30));
  for (const q of botones) {
    if (q === b) continue;
    const clave = `tramo${q.x}`;
    if (pisado(q) || !empezo) e.tareas.delete(clave);
    else if (e.toma(clave, j, e.suyos(m).filter((p) => !abajo(p) && p.id !== e.tareas.get('sostiene') && p.id !== e.tareas.get('baja')).sort((p, r) => Math.abs(p.x - q.x) - Math.abs(r.x - q.x)))) return va(m, j, e, q.x + 8);
  }
  const libres = e.suyos(m).filter((q) => !botones.some((p) => e.tareas.get(`tramo${p.x}`) === q.id));
  const sostiene = pisado(b), firme = botones.some((q) => gente.some((p) => pisa(p, q) && e.quieto(p) > 30)) && (botones.length < 2 || gente.every((q) => e.quieto(q) > 30));
  if ((hayAbajo || (botones.length > 1 && empezo)) && !sostiene && e.toma('sostiene', j, libres.filter((q) => !abajo(q)).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x)))) return va(m, j, e, b.x + 8);
  if (!hayAbajo && firme && !bajo && e.toma('baja', j, libres.sort((p, q) => Math.abs(p.x - m.farol.x) - Math.abs(q.x - m.farol.x)))) {
    const x = m.farol.x - 1;
    return j.piso && e.sobre(m, j) ? e.despejar(m, j) : Math.abs(j.x - x) < 3 ? (j.piso ? pulso(m, BAJAR) : 0) : e.pasar(m, j, x);
  }
  return e.seguir(m, j, 0, b.x - 20, Math.min(previa(m), b.x - 20));
};

/** Un ascensor que tapa algo: cuando la persona se tira a buscarlo, los demás se quedan arriba hasta que vuelva a subirse. */
export const quietosArriba: Tramo = (m, j, e) => {
  const a = m.ascensores[0], encima = (q: Jugador) => enX(q, a) && pies(q) <= a.y + 2;
  return encima(j) && a.y < a.base && e.gente(m).some((q) => !encima(q) && pies(q) > a.y + T && q.x < a.x + a.w) ? 0 : null;
};

/** Dos caminos, uno encima del otro, en los que cada uno le sostiene el piso al de enfrente: primero los de abajo a los de arriba y después al revés. En píxeles: los pies de los de arriba y de los de abajo, y desde dónde se salta para subir, según la altura de los pies. */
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
    // Va adelante de una persona: le hace lugar, sin alejarse.
    const atras = cruzan.slice(k + 1).find((q) => !e.esBot(q));
    const x = !e.esBot(socio) ? socio.x : k ? guia.x - 13 * k : atras ? atras.x + 14 * (cruzan.indexOf(atras) - k) : Math.max(...gente.map((g) => g.x), salida);
    // Pisa solo lo que está puesto.
    const firme = m.puentes.some((p) => p.firme && p.x < j.x + j.w + 2 && j.x + j.w < p.x + p.w) || !m.puentes.some((p) => p.y >= pies(j) - 2 && p.y < pies(j) + 4 && p.x < j.x + j.w + 2 && j.x + j.w < p.x + p.w);
    return !firme ? (x < j.x ? hacia(j, x) : 0) : atras && e.empuja(m, j) ? DER : hacia(j, x);
  }
  const k = sostienen.indexOf(j), socio = cruzan[k];
  if (!socio) return espera();
  // Una persona viene atrás y lo empuja: le hace lugar.
  if ((e.empuja(m, j)?.x ?? 1e6) < j.x) return DER;
  // Un poco adelante, para que vea aparecer el que sigue, pero sin soltar el que está pisando.
  const pisado = (primera ? uno : dos).find((p) => p.x <= socio.x && socio.x < p.x + p.w);
  return hacia(j, Math.max(primera ? 0 : corte + 4, Math.min(socio.x + 10, pisado ? pisado.x + pisado.w - 1 : 1e6)));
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
  const pie = pies(j), boton = m.botones.find((b) => ladoDe(m, b.x + b.w / 2) === s && Math.abs(b.y + b.h - pie) < 4), pone = boton && m.puentes.find((q) => q.canal === boton.canal);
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
