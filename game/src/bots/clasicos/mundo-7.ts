// "Clásicos", mundo 7: la solución de cada nivel. En los cuatro hay momentos para moverse y momentos para quedarse quietos.
import type { Jugador, Mundo } from '../../sim/mundo';
import { ANCHO_VISTA, GRAVEDAD, LENTO, SALTO } from '../../sim/constantes';
import { luzDe } from '../../sim/mundo';
import { asomo } from '../../sim/sistemas/plantas';
import { topeEnergia } from '../../sim/sistemas/ruido';
import { alPortal, hacia, ir, lleva, montar, pasar, pulso } from '../andar';
import { DER, IZQ, SALTAR, T } from '../equipo';
import { alFinal, andar, encimaDe, encimaDeAlguien, Hace, hace, persona, pies, punta, Reparto, salir, sobre, subirse, toma, vivos } from './comun';
import { corre, pisa } from './mundo-5';

const celda = (m: Mundo, x: number, y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.';
/** Camina hasta `x`: salta púas, escalones y compañeros, y a los bichos les cae encima. */
function anda(m: Mundo, j: Jugador, x: number): number {
  if (Math.abs(j.x - x) <= 2) return 0;
  const s = j.x < x ? 1 : -1, borde = s > 0 ? j.x + j.w + 1 : j.x - 2;
  if (m.bichos.some((b) => Math.abs(b.y + b.h - pies(j)) < 2.5 * T && (b.x - j.x) * s > -24 && Math.abs(b.x - j.x) < 5 * T)) {
    // Con otro sobre la cabeza el salto sale corto y no le cae encima: lo espera de lejos.
    if (j.piso && vivos(m).some((q) => q !== j && Math.abs(q.x - j.x) < 14 && pies(q) <= j.y + 3 && pies(q) > j.y - 20)) return m.bichos.some((b) => Math.abs(b.x - j.x) < 30) ? (s > 0 ? IZQ : DER) : 0;
    // Si el bicho se aleja, salta de más cerca: si no, cae detrás.
    const k = corre(m, j, s), huye = m.bichos.some((b) => b.dir === s && (b.x - j.x) * s > 24 && (b.x - j.x) * s < 40);
    return j.piso && huye ? k & ~SALTAR : k;
  }
  if (!j.piso && !pisa(m, j, s)) return pisa(m, j, 0) ? 0 : s > 0 ? DER : IZQ;
  return andar(m, j, x, 2) | (j.piso && celda(m, borde, pies(j) + 2) === '^' ? SALTAR : 0);
}
/** Entre moverse y quedarse quietos: arrancan todos con `desde` y frenan con `hasta`. */
const marcha = new WeakMap<Mundo, boolean>();
function toca(m: Mundo, va: number, desde: number, hasta: number): boolean {
  const antes = marcha.get(m) ?? true, sigue = va >= hasta ? false : va <= desde ? true : antes;
  marcha.set(m, sigue);
  return sigue;
}
/** En la sala, lo que se gasta entre todos no lo empiezan a gastar los bots: esperan a que se mueva una persona. */
const arranco = new WeakSet<Mundo>();
function empezo(m: Mundo, r: Reparto): boolean {
  if (!r.sala || arranco.has(m)) return true;
  const gente = m.jugadores.filter((q) => persona(m, r, q));
  if (gente.length && !gente.some((q) => q.dentro || m.teclas(q))) return false;
  arranco.add(m);
  return true;
}
/** En el piso frena; en el aire termina el salto. */
const frena = (j: Jugador, puede: boolean, salta: boolean, k: () => number) => (!j.piso ? k() & ~SALTAR : !puede ? 0 : salta ? k() : k() & ~SALTAR);

// ---------- 7-1: hasta el portal sin despertarlo ----------
const primero: Hace = (m, j, r) => {
  if (!empezo(m, r)) return 0;
  const d = m.dormido!, va = d.ruido / d.aguanta, puede = toca(m, va, 0.05, 0.3);
  const quien = m.farol.de < 0 ? toma(m, r, 'lampara', [...vivos(m)].sort((p, q) => q.x - p.x || p.id - q.id)) : null, trae = vivos(m).find((q) => q.id === quien);
  const k = () => (m.farol.de < 0
    ? (trae === j ? (Math.abs(j.x - m.farol.x) < 5 ? pulso(m, SALTAR) : anda(m, j, m.farol.x - 1)) : trae && j.x > trae.x ? anda(m, j, m.farol.x + 3 * T) : j.x < m.farol.x - 5 * T ? anda(m, j, m.farol.x - 5 * T) : 0)
    : alFinal(m, j));
  // Cada uno que entra lo pone rojo: que no los agarre en el aire.
  // Y aguanta poco: siempre se salta de a uno.
  const van = vivos(m), vuela = (van.some((q) => q !== j && !q.piso) || (m.tick >> 2) % van.length !== van.indexOf(j));
  if (j.piso && puede && !vuela && Math.abs(j.x - m.portal.x - 2) < 6 && alPortal(m, j)) return alPortal(m, j);
  return frena(j, puede, va < 0.2 && !vuela, k);
};

// ---------- 7-2: con la luz azul se mueven ----------
/** Pasos que faltan para la luz roja. */
const azul = (m: Mundo) => { const l = luzDe(m.reglas.semaforo!, m.tick); return l.rojo ? 0 : l.queda; };
/** Empujan todos juntos hacia la derecha. */
function empujar(m: Mundo, j: Jugador, c: Mundo['bloques'][number]): number {
  // El tercero de una pila choca con la repisa: baja y empuja desde atrás.
  if (pies(j) <= c.y + 6 && (sobre(j, c) || (encimaDeAlguien(m, j) && j.x > c.x - 5 * T))) return IZQ;
  return j.x + j.w < c.x - 14 * vivos(m).length - 24 ? anda(m, j, c.x) : DER;
}
/** Los que saltan de la caja grande a la repisa. */
const tiro = new WeakSet<Jugador>();
const segundo: Hace = (m, j, r) => {
  const queda = azul(m), k = porLuces(m, j, r);
  // En la escalera, con otro justo arriba no salta: se chocan y ninguno avanza.
  if (k & SALTAR && j.piso && j.x < 32 * T && vivos(m).some((q) => q !== j && Math.abs(q.x - j.x) < 12 && pies(q) <= j.y + 2 && pies(q) > j.y - 26)) return 0;
  // Los hongos, enteros en una sola azul: con la roja, un rebote cuenta como moverse.
  if (j.piso && j.x > 35 * T && j.x < 38 * T && queda < 340) return 0;
  if (queda < 4) return 0;
  // Apretado abajo de otro, rebota sin parar: se corre antes de la roja.
  if (queda < 120 && j.x < 32 * T && !j.piso && j.vy >= 0 && vivos(m).some((q) => q !== j && sobre(q, j) && pies(q) <= j.y + 2 && pies(q) > j.y - 4)) return IZQ;
  return queda < 50 && j.piso && k & SALTAR ? 0 : k;
};
const porLuces = (m: Mundo, j: Jugador, r: Reparto): number => {
  const van = vivos(m), [chica, a] = [...m.bloques].sort((p, q) => p.w - q.w), repisa = 10 * T, filo = 79 * T, fin = (m.nivel.mapa[0].length - 1) * T;
  // Las púas, de a uno: en el aire se chocan y caen adentro.
  if (j.x > 28 * T && j.x < (j.piso ? 32 : 30) * T) {
    // A quien le cayó otro en la cabeza no puede saltar: primero sale el de arriba.
    const libre = van.filter((q) => q.x > 28 * T && q.x < 30 * T && !lleva(m, q)).sort((p, q) => q.x - p.x || p.id - q.id)[0];
    if (lleva(m, j) || (j.x < 30 * T && libre !== j) || van.some((q) => pies(q) > 8 * T && q.x > j.x && q.x < 35 * T + 8 && !(pies(q) > pies(j) && q.x < j.x + j.w))) return j.piso || j.x < 29 * T ? 0 : IZQ;
    const borde = j.x + j.w >= 32 * T - 3;
    // Con la roja encima no se asoma: el salto no le alcanza.
    if (j.piso && borde && azul(m) < 55) return 0;
    if (j.piso && encimaDeAlguien(m, j)) return DER | (borde ? pulso(m, SALTAR) : 0);
  }
  if (m.farol.de < 0 && toma(m, r, 'lampara', [...van].sort((p, q) => q.x - p.x || p.id - q.id)) === j.id) {
    return Math.abs(j.x - m.farol.x) < 2 * T && !j.piso ? hacia(j, m.farol.x - 1) : anda(m, j, m.farol.x - 1);
  }
  if (a.x + a.w < fin) {
    if (m.farol.de < 0 && a.x - j.x < 5 * T) return 0;
    return empujar(m, j, a);
  }
  if (j.piso) { if (pies(j) <= a.y && sobre(j, a)) tiro.add(j); else tiro.delete(j); } else if (tiro.has(j)) return IZQ;
  const arriba = (q: Jugador) => pies(q) <= repisa && q.x < filo, enCaja = (q: Jugador) => pies(q) <= a.y && q.x + q.w > a.x;
  if (chica.y < repisa) {
    // Uno hace de escalón contra la caja grande, otro sube y tira la chica.
    // Antes de tirarla, que no haya nadie abajo.
    if (arriba(j) && j.x + j.w >= chica.x - 6 && j.x < chica.x && van.some((q) => pies(q) > repisa && q.x > 75 * T)) return j.x + j.w > chica.x - 4 ? IZQ : 0;
    if (arriba(j)) return j.x + j.w <= chica.x ? DER : pies(j) <= chica.y && sobre(j, chica) ? IZQ : anda(m, j, chica.x - 24);
    const sube = van.find(arriba) ?? van.filter((q) => enCaja(q) && q.piso).sort((p, q) => p.x - q.x)[0];
    if (j.piso && (sube === j || (enCaja(j) && !sube))) return IZQ | (j.piso && j.x <= a.x - 6 ? SALTAR : 0);
    // Cada uno a su lugar, en fila: si van todos al mismo se traban.
    const lugar = 73 * T - 14 * van.filter((q) => !arriba(q) && (q.x > j.x || (q.x === j.x && q.id > j.id))).length;
    if (sube && arriba(sube)) return j.x > lugar ? IZQ : 0;
    if (sube) return j.x > a.x - 15 ? 0 : j.x > 74 * T && j.x < a.x - 24 ? anda(m, j, 74 * T) : 0;
    const fila = [...van].sort((p, q) => q.x - p.x || p.id - q.id), base = fila.find((q) => pies(q) > a.y + a.h - 4) ?? fila[0];
    if (base === j) return hacia(j, a.x - 12, 0);
    if (!base.piso || Math.abs(base.x - a.x + 12) > 1) return j.x > 74 * T ? anda(m, j, 74 * T) : 0;
    if (toma(m, r, 'sube', fila.filter((q) => q !== base)) !== j.id) return j.x > 74 * T ? anda(m, j, 74 * T) : 0;
    return encimaDe(j, base) ? DER | pulso(m, SALTAR) : !j.piso && pies(j) <= base.y ? DER : montar(m, j, base);
  }
  if (arriba(j)) return alFinal(m, j);
  if (j.piso && enCaja(j)) return IZQ | (j.piso && j.x <= a.x - 6 ? SALTAR : 0);
  // Quedó entre las dos cajas: vuelve a la chica.
  if (pies(j) <= chica.y && sobre(j, chica)) return DER | pulso(m, SALTAR);
  if (!j.piso) return j.x < chica.x ? DER : pies(j) <= chica.y + 2 ? DER : IZQ;
  if (j.x >= chica.x + chica.w - 2) return IZQ | pulso(m, SALTAR);
  if (encimaDeAlguien(m, j)) return DER | (j.x + j.w >= chica.x - 8 ? pulso(m, SALTAR) : 0);
  // De a uno: en el aire se chocan.
  const cerca = van.filter((q) => q !== j && !arriba(q) && !enCaja(q) && (q.x > j.x || (q.x === j.x && q.id < j.id)));
  return cerca.length ? (j.x > chica.x - 3 * T ? 0 : anda(m, j, chica.x - 3 * T)) : DER | (j.x + j.w >= chica.x - 4 ? pulso(m, SALTAR) : 0);
};

// ---------- 7-3: el ladrón ----------
const mira = (j: Jugador, x: number) => (Math.sign(x - j.x) === j.dir ? 0 : x > j.x ? DER : IZQ);
/** Parado en la punta de un escalón, le tapa la subida a quien viene de abajo: a los de la punta no los levanta nadie de un cabezazo. */
const tapaEscalon = (m: Mundo, j: Jugador) => j.piso && j.x > 40 * T && vivos(m).some((q) => q !== j && j.x - q.x >= 0 && j.x - q.x < 24 && pies(q) > pies(j) + 4 && pies(q) <= pies(j) + 2 * T && celda(m, j.x + j.w - 1, pies(j) + 2) === '#');
const tercero: Hace = (m, j, r) => {
  if (tapaEscalon(m, j)) return DER;
  const f = m.fantasmas[0], a = m.ascensores[0], van = vivos(m), alto = 8 * T, k = robo(m, j, r, alto);
  const luz = m.farol.de < 0 ? null : m.jugadores.find((q) => q.id === m.farol.de)!;
  // Adentro del portal ya no lo mira nadie: el que llega primero lo frena hasta que se acerquen todos.
  const ultimo = m.abierto && van.some((q) => !q.dentro && q.x < m.portal.x - 3 * T), frenado = ultimo && van.find((q) => !q.dentro && q.piso && Math.abs(q.x - m.portal.x) < 2 * T && q.x - f.x < ANCHO_VISTA - 8);
  if (frenado === j) return mira(j, f.x);
  // Sobre la planta no se queda nadie, ni para mirar.
  const p = m.plantas[0], encima = j.x + j.w > p.x - 4 && j.x < p.x + p.w + 4 && m.farol.de < 0;
  if (!frenado && !encima && van.every((q) => q.x >= PASO) && (luz ? luz.x > 72 * T : !m.ladron || !listos(m)) && guarda(m, j)) return mira(j, f.x);
  // Arriba del ascensor, mientras falta alguien, lo frena.
  if (j.piso && !a.trabado && pies(j) <= a.y && j.x > a.x + 2 * T && j.x + j.w < a.x + a.w && Math.abs(f.x - j.x) < 16 * T && !mirado(m, j)) return mira(j, f.x);
  // Antes del pozo, si llega cerca de alguno y nadie lo ve, se da vuelta el bot que va adelante.
  if (j.piso && van.some((q) => q.x < ESC && Math.hypot(f.x - q.x, f.y - q.y) < 5 * T) && !van.some((q) => q !== j && q.piso && !persona(m, r, q) && (q.x > j.x || (q.x === j.x && q.id < j.id)) && q.x < a.x + a.w) && j.x < a.x + a.w && !mirado(m, j)) return mira(j, f.x);
  // Mientras espera, mira al fantasma para que no se acerque; el robo es lo único que se le deja hacer.
  const espera = j.piso && !k && !encima && (j.x < a.x + a.w + 20 * T) && m.farol.de < 0;
  // Lo dejan venir y lo frenan cuando ya está cerca de alguno: si no, no se movería nunca.
  return espera && van.some((q) => Math.hypot(f.x - q.x, f.y - q.y) < 5 * T) ? mira(j, f.x) : k;
};
/** Del pozo del gomoso: el escalón de donde se salta, el de salida, y desde dónde ya cruzaron. */
const ESC = 22 * T, SALE = 34 * T, PASO = SALE - 14;
/** Dónde espera cada uno, después de la planta, a que venga el fantasma con la lámpara. */
const puestoDe = (m: Mundo, j: Jugador) => 70 * T - 13 * [...vivos(m)].sort((x, y) => y.x - x.x || x.id - y.id).indexOf(j);
const listos = (m: Mundo) => vivos(m).every((q) => pies(q) > 8 * T + 4 || (q.x >= 62 * T && pies(q) > 4 * T));
/** ¿Alguno de `son`, sin contar a `j`, está mirando al fantasma, o lo va a ver antes de que llegue hasta `j`? */
const mirado = (m: Mundo, j: Jugador, son: (q: Jugador) => boolean = () => true) => { const f = m.fantasmas[0]; return vivos(m).some((q) => q !== j && son(q) && (f.x - q.x) * q.dir > 0 && Math.min(q.x - f.x, q.x - j.x + 3 * T) < ANCHO_VISTA - 8); };
/** Quién frena al fantasma mientras los demás corren, y desde cuándo. */
const vigia = new WeakMap<Mundo, { id: number; desde: number; tick: number }>();
/** Corre al doble que ellos: si alcanza al último, uno suelto que va delante se da vuelta hasta que el último llega a su lado; ahí se queda ese, hasta que otro le saca ventaja. */
function guarda(m: Mundo, j: Jugador): boolean {
  const f = m.fantasmas[0], [atras, ...resto] = [...vivos(m)].sort((p, q) => p.x - q.x || p.id - q.id);
  const v = vigia.get(m) ?? { id: -1, desde: 0, tick: -1 }, hay = resto.find((q) => q.id === v.id), lejos = atras.x - f.x;
  vigia.set(m, v);
  if (v.tick === m.tick) return v.id === j.id;
  if (v.tick < m.tick - 1) v.id = -1;
  v.tick = m.tick;
  const pone = (q?: Jugador) => { if ((q?.id ?? -1) !== v.id) { v.id = q?.id ?? -1; v.desde = m.tick; } return v.id === j.id; };
  if (!resto.length || lejos > (v.id < 0 ? 9 : 12) * T) return pone();
  if (hay && hay.x - atras.x > (hay.id === m.farol.de ? 7 * T : 16) && hay.x - f.x < 23 * T) return v.id === j.id;
  // Quien trae la lámpara sigue: los demás van detrás. Y encimados se traban.
  const libre = (lejos: number) => resto.find((q) => q.piso && q.x - atras.x > lejos && q.x - f.x < 22 * T && !lleva(m, q) && !encimaDeAlguien(m, q) && (q.id !== m.farol.de || q.x - atras.x > 9 * T));
  const junto = [atras, ...resto].filter((q) => q.x - atras.x <= 16), era = junto.find((q) => q.id === v.id);
  return pone(libre(era && m.tick - v.desde < 60 ? 4 * T : 20) ?? era ?? junto.find((q) => lleva(m, q)) ?? atras);
}
/** Yendo para el lado `s` en el aire: 0, le pega de costado al gomoso; 1, cae en el piso sin tocarlo; 2, le rebota encima o lo pasa. */
function vuela(m: Mundo, j: Jugador, s: number, vy: number): number {
  const b = m.bichos[0], suelo = 8 * T, borde = SALE - T;
  let { x, y } = j, bx = b.x, dir = b.dir;
  for (let i = 1; i < 110; i++) {
    const antes = y + j.h;
    y += vy += GRAVEDAD;
    const bajo = y + j.h > suelo - T;
    x += s;
    // Los escalones de los dos lados: encima se hace pie, y de costado frenan.
    if (bajo && (x < ESC + T || x + j.w > borde)) { if (antes <= suelo - T) return vy > 0 && x > ESC + T ? 2 : 1; x -= s; }
    if ((m.tick + i) % LENTO === 0) { if (bx + dir < ESC + T || bx + b.w + dir > borde) dir = -dir; else bx += dir; }
    if (x < bx + b.w + 1 && bx < x + j.w + 1 && y + j.h > b.y) return vy > 0 && y + j.h - b.y <= 6 && x < bx + b.w - 2 && bx < x + j.w - 2 ? 2 : 0;
    if (y + j.h >= suelo) return x > bx + 20 ? 2 : Math.abs(x - bx) > 22 ? 1 : 0;
  }
  return 0;
}
/** Le caen encima al gomoso y el rebote los deja del otro lado. De a uno. */
function rebota(m: Mundo, j: Jugador): number {
  const b = m.bichos[0], alto = 8 * T, d = b.x - j.x, paso = (q: Jugador) => q.x >= PASO;
  if (!j.piso && j.x > ESC + 4) {
    const [mejor] = [[DER, 1], [0, 0], [IZQ, -1]].map(([k, s]) => ({ k, va: vuela(m, j, s, j.vy) })).sort((p, q) => q.va - p.va);
    return SALTAR | (mejor.va ? mejor.k : hacia(j, b.x));
  }
  if (j.piso && j.x > b.x + 24) return ir(m, j, 1);
  if (j.x <= ESC + 4) {
    const fila = vivos(m).filter((q) => q.x <= ESC + 4 && pies(q) <= alto).sort((p, q) => Number(lleva(m, p)) - Number(lleva(m, q)) || q.x - p.x || p.id - q.id);
    // Vigila quien ya cruzó o alguno de más atrás en la fila: así no se dan vuelta todos a la vez.
    if (j.piso && Math.abs(m.fantasmas[0].x - j.x) < 14 * T && !mirado(m, j, (q) => paso(q) || fila.indexOf(q) > fila.indexOf(j))) return mira(j, m.fantasmas[0].x);
    if (fila[0] !== j || vivos(m).some((q) => q !== j && q.x > ESC + 4 && !paso(q))) return j.x < ESC - 12 && !vivos(m).some((q) => q !== j && q.x >= j.x && q.x - j.x < 15 && pies(q) > j.y) ? DER : 0;
    if (j.x < ESC + 4) return pasar(m, j, ESC + 6);
  }
  if (vuela(m, j, 1, -SALTO) === 2) return m.tick % 2 ? DER | SALTAR : 0;
  // Sobre el escalón espera a que haya lugar para bajar; abajo lo corre, y si se le viene encima se aleja.
  if (pies(j) < alto) return j.x < ESC + T - 1 || (d > 52 && vuela(m, j, 1, 0) > 0) ? DER : 0;
  return d > 30 || b.dir > 0 ? (d > 22 ? DER : 0) : IZQ | (j.x < ESC + T + 6 ? pulso(m, SALTAR) : 0);
}
/** Los que ya pasaron esperan antes de la planta, mirando para atrás. */
const cruza = (m: Mundo, j: Jugador): number => {
  if (j.x < PASO) return rebota(m, j);
  // En cuanto cruza se da vuelta: los que quedaron atrás dependen de eso.
  if (j.piso && !mirado(m, j, (q) => q.x >= PASO && (q.x > j.x || (q.x === j.x && q.id < j.id))) && vivos(m).some((q) => q.x < PASO)) return mira(j, m.fantasmas[0].x);
  const x = 626 - 13 * vivos(m).filter((q) => q !== j && q.x >= PASO && (q.x > j.x || (q.x === j.x && q.id < j.id))).length;
  return j.x < x - (j.dir < 0 ? 14 : 5) ? anda(m, j, x) : j.piso ? mira(j, m.fantasmas[0].x) : 0;
};
const robo = (m: Mundo, j: Jugador, r: Reparto, alto: number): number => {
  const f = m.fantasmas[0], a = m.ascensores[0], p = m.plantas[0], van = vivos(m), loma = 54 * T, fin = 71 * T;
  const arriba = (q: Jugador) => pies(q) <= alto && q.x > a.x + a.w - 6;
  if (!van.every((q) => arriba(q) || q.x > loma)) {
    // Parado sobre el de la punta no lo deja hacerle lugar a quien falta: se corre.
    if (j.piso && pies(j) === a.y - j.h && j.x < a.x + 2 * T && j.x > a.x - 12 && van.some((q) => pies(q) > a.y + 8)) return DER;
    if (!arriba(j)) return a.trabado && pies(j) <= alto + 2 ? cruza(m, j) : subirse(m, j, a, a.x - 20);
    // Alguien quedó abajo y solo no lo sube.
    if (hace(m, r, 'vuelve', 200) && a.y > a.tope + 8) return anda(m, j, a.x + 20);
    return cruza(m, j);
  }
  if (van.some((q) => q.x < PASO)) return cruza(m, j);
  // La planta: pasan cuando queda adentro el tiempo justo.
  const boca = p.x + p.w / 2, falta = boca + T - j.x;
  if (j.x + j.w < boca - 6 && j.x + j.w > p.x - 2 * T) for (let t = 0; t < falta + 12; t += 5) if (asomo(p, m.tick + t) > 0) return j.x + j.w > p.x - 4 ? IZQ : j.x + j.w > p.x - 16 ? 0 : j.piso ? anda(m, j, p.x - 24) : DER;
  if (m.farol.de >= 0) {
    const luz = m.jugadores.find((q) => q.id === m.farol.de)!;
    // Lo siguen mirando hasta que quien la trae se aleja.
    if (luz !== j && !m.abierto && luz.x < fin + T && (pies(j) <= alto ? j.x < fin + T : j.x > luz.x)) return mira(j, f.x);
    return alFinal(m, j);
  }
  const puesto = puestoDe(m, j);
  // Quedó arriba del techo de la salida: se baja.
  if (pies(j) <= 4 * T && j.x > loma) return DER;
  if (j.x < 60 * T && pies(j) <= alto) return anda(m, j, puesto);
  const cerca = m.ladron && f.x > 55 * T && listos(m);
  if (!cerca) return Math.abs(j.x - puesto) > 6 && van.every((q) => q.x > loma) && pies(j) <= alto ? anda(m, j, puesto) : j.dir < 0 ? DER : 0;
  // Todavía cuelga muy alta: si lo miran ahora, nadie llega. Le dan la espalda para que baje.
  if (m.farol.y < 138 && van.every((q) => Math.abs(f.x - q.x) > 156 - m.farol.y || q.y - f.y > 40)) return j.dir < 0 || (pies(j) <= alto && j.x - f.x < 4 * T) || (pies(j) > alto + 4 && Math.abs(f.x - j.x) > 3 * T) ? DER : 0;
  const abajo = van.filter((q) => pies(q) > alto + 4 && q.x < fin + 2 * T).sort((x, y) => Math.abs(x.x - m.farol.x) - Math.abs(y.x - m.farol.x) || x.id - y.id)[0];
  // Están muy cerca para darle la espalda: se alejan mientras otro lo mira.
  if (m.farol.y < 138 && pies(j) <= alto && j.x - f.x < 3 * T && van.some((q) => q !== j && q.x - f.x >= 3 * T && (f.x - q.x) * q.dir > 0)) return DER;
  // Baja uno solo: si bajaron dos, el de más lejos vuelve a la punta.
  if (abajo ? abajo !== j : toma(m, r, 'baja', [...van].sort((x, y) => y.x - x.x || x.id - y.id)) !== j.id) return pies(j) > alto + 4 && j.x < fin ? anda(m, j, fin + 10) : mira(j, f.x);
  if (!van.some((q) => q !== j && (f.x - q.x) * q.dir > 0)) return mira(j, f.x);
  if (pies(j) <= alto) return anda(m, j, fin + 10);
  return Math.abs(j.x - m.farol.x) < 4 ? pulso(m, SALTAR) : j.piso ? pasar(m, j, m.farol.x - 1) : hacia(j, m.farol.x - 1);
};

// ---------- 7-4: la barra es de todos ----------
/** Si salta ahora, ¿le cae encima a uno? Tiene que acertar también si calculó mal por unos píxeles. */
const leCae = (m: Mundo, j: Jugador) => [-5, 0, 5].every((d) => acierta(m, j, d));
function acierta(m: Mundo, j: Jugador, corrido: number): boolean {
  const bs = m.bichos.map((b) => ({ x: b.x + corrido, dir: b.dir, y: b.y, w: b.w, h: b.h }));
  let { x, y } = j, vy = j.piso ? -SALTO : j.vy;
  for (let i = 0; i < 60; i++) {
    const antes = y + j.h, c = [...bs].sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0];
    // El primer paso es para despegar: todavía no avanza.
    if (i || !j.piso) x += Math.sign(Math.abs(c.x - x) > 1 ? c.x - x : 0);
    y += vy += GRAVEDAD;
    for (const b of bs) {
      if ((m.tick + i) % LENTO === 0) {
        const otro = bs.find((q) => q !== b && q.dir !== b.dir && (q.x - b.x) * b.dir > 0 && Math.abs(q.x - b.x) < b.w + 2);
        if (otro) otro.dir = -otro.dir;
        if (otro || b.x + b.dir < 19 * T || b.x + b.dir > 34 * T - b.w) b.dir = -b.dir; else b.x += b.dir;
      }
      if (x < b.x + b.w - 1 && b.x < x + j.w - 1 && y + j.h > b.y) return vy > 0 && antes <= b.y + 3;
    }
    if (y + j.h > 14 * T) return false;
  }
  return false;
}
/** En el piso, o al caer, uno viene encima y no se lo puede pisar: para dónde correrse, o 0. */
function aparta(m: Mundo, j: Jugador): number {
  if (j.piso ? leCae(m, j) : j.vy < 0 || acierta(m, j, 0)) return 0;
  const b = m.bichos.find((q) => Math.abs(q.x - j.x) < (j.piso ? 30 : 44) && pies(j) > q.y - 30 && (j.piso ? q.dir === Math.sign(j.x - q.x) && pies(j) > q.y + 4 : true));
  return !b ? 0 : j.x < b.x ? IZQ : DER;
}
/** Pasos en el aire de un salto. */
const VUELO = 45;
const cuarto: Hace = (m, j, r) => {
  if (!empezo(m, r)) return 0;
  const van = vivos(m), vuelan = van.filter((q) => q !== j && !q.piso).length, tope = topeEnergia(m), s = m.resortes[0];
  // Cada uno gasta lo suyo: guardan lo que falta para que caigan los que están en el aire, y en la sala dejan media barra para la persona.
  const resto = 30 + (r.sala ? 40 : 0), aire = van.filter((q) => !q.piso).length, queda = tope - m.gasto - vuelan * VUELO;
  const puede = toca(m, m.gasto / tope, 0.02, Math.max(0.1, Math.min(r.sala ? 0.5 : 1, 1 - (resto + aire * VUELO + van.length * 2) / tope)));
  const cerca = (q: Jugador) => m.bichos.some((b) => Math.abs(b.x - q.x) < 5 * T && Math.abs(b.y - q.y) < 3 * T), caza = van.find(cerca);
  // Con uno al lado de los bichos, los demás no gastan.
  if (caza && caza !== j && j.piso) return cerca(j) && j.x < 13 * T ? IZQ : cerca(j) && queda > 20 && leCae(m, j) ? SALTAR : 0;
  // Otro también entró a cazar: cae igual sobre el que tiene cerca.
  if (caza && caza !== j && cerca(j)) return hacia(j, [...m.bichos].sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x))[0].x);
  const k = () => sinAliento(m, j, r);
  // Cada bicho que pisa lo vuelve a tirar para arriba: guarda barra para todos los rebotes.
  if (caza === j && aparta(m, j)) return aparta(m, j);
  if (caza === j) return !j.piso ? k() & ~SALTAR : queda > 130 ? k() : queda > 55 + 35 * m.bichos.length && leCae(m, j) ? SALTAR : 0;
  // El vuelo del resorte es largo: sale de a uno y con bastante barra.
  if (j.piso && pies(j) > 12 * T && j.x > s.x - 28 && j.x < s.x + 8 && (queda < 130 || vuelan)) return 0;
  return frena(j, puede, queda > VUELO + resto && (m.tick >> 1) % van.length === van.indexOf(j), k);
};
const sinAliento = (m: Mundo, j: Jugador, r: Reparto): number => {
  const van = vivos(m), c = m.bloques[0], bajo = 14 * T, pozo = 66 * T, s = m.resortes[0], meseta = 43 * T;
  if (m.bichos.length && j.x < 34 * T) {
    // Uno los pisa y los demás esperan antes del bloque.
    if (punta(m, r, 'caza', [...van].sort((p, q) => q.x - p.x || p.id - q.id)) !== j.id) return j.x > 16 * T ? (j.x < 19 * T ? anda(m, j, 15 * T) : corre(m, j, 1)) : j.x < 13 * T ? anda(m, j, 13 * T) : 0;
    // Van y vienen: adentro los espera quieto y salta cuando le queda justo.
    const b = [...m.bichos].sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x))[0];
    if (!j.piso) return hacia(j, j.x > 18 * T - 4 || pies(j) < 12 * T ? b.x : 25 * T);
    if (j.x > 18 * T - 12 && leCae(m, j)) return SALTAR;
    return j.x < 20 * T ? (Math.abs(b.x - j.x) < 4 * T && j.x > 17 * T ? 0 : ir(m, j, 1)) : 0;
  }
  if (c.x < pozo || c.y < 11 * T) {
    // El resorte, de a uno.
    if (pies(j) > 10 * T && j.x < meseta) {
      if (!j.piso && j.x > s.x - 14) return j.x < s.x - 4 && pies(j) > bajo - 6 ? DER : pies(j) < 10 * T + 4 ? DER : hacia(j, s.x + 1);
      const delante = van.some((q) => q !== j && q.x > j.x && q.x < meseta + 4 && q.x > s.x - 2 * T);
      return j.x > s.x - 4 * T && delante ? 0 : anda(m, j, s.x + 1);
    }
    return !van.every((q) => q.x > meseta) && j.x > c.x - 14 * Math.max(2, van.length - 3) ? 0 : empujar(m, j, c);
  }
  return m.farol.de < 0 ? anda(m, j, m.farol.x) : alFinal(m, j);
};

export const MUNDO_7: Record<string, Hace> = { 'clasico-7-1': primero, 'clasico-7-2': segundo, 'clasico-7-3': tercero, 'clasico-7-4': cuarto };
