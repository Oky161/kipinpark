// El cerebro común: sirve para cualquier nivel que se resuelva empujando, juntándose, repartiéndose dos botones o acompañando.
// Nada de esto empieza sin una persona: ella empuja primero, pisa el botón primero o elige de qué lado va.
import { contacto } from '../sim/sistemas/bloques';
import { JUNTOS, PISO_AUSENTE, PISO_AVISO } from '../sim/constantes';
import { estira, sostiene } from '../sim/sistemas/camara';
import { CINTAS, Jugador, Mundo, turnoDe } from '../sim/mundo';
import type { Bloque, Caja } from '../sim/tipos';
import { hacia, lleva, paraCaja } from './andar';
import { antesDelMuro, hombro } from './hombro';
import { cuida } from './rastro';
import { DER, Equipo, IZQ, Juega, SALTAR, T } from './equipo';

/** Lo poco que cambia de un nivel a otro. */
export interface Propio {
  /** Dos botones, por su lugar en `m.botones`: uno abre el paso mientras lo pisan y el otro lo deja abierto. `va`: cómo se llega al segundo. `espera`: entre qué casillas se aprietan los demás, si no hay lugar para acompañar de lejos. */
  par?: { suelta: number; fija: number; va?: (m: Mundo, j: Jugador, e: Equipo) => number; espera?: [number, number] };
  /** De dónde no vuelve para atrás cuando acompaña, en casillas: el borde de un puente que se va. */
  desde?: number;
  /** Entre dónde acompaña, en píxeles, cuando depende de cómo va el nivel: no baja a un pozo ni pasa una caja antes de tiempo. */
  entre?: (m: Mundo, j: Jugador, e: Equipo) => [number, number];
  /** Un tramo con reglas propias; `null` si no le toca. */
  antes?: (m: Mundo, j: Jugador, e: Equipo) => number | null;
  /** Los botones que piden a varios ya no hacen falta: aunque una persona pise uno, no se juntan ahí. */
  sobran?: (m: Mundo, e: Equipo) => boolean;
}

/** Pasos que sigue empujando después de que la persona afloja, y los que espera a que una caja trabada se mueva. */
const SIGUE = 12, TRABADA = 60, FIRMES = 150;
/** Una caja que va por una rampa de hielo, o que recién salió: si aflojan, se resbalan los que vienen atrás. */
const enHielo = (m: Mundo, b: Mundo['bloques'][number]) => m.rampas.some((r) => r.resbala && b.x + b.w > r.x && b.x < r.x + r.w + 8 * T);
export const pies = (j: Jugador) => j.y + j.h;
export const pisa = (q: Jugador, b: Caja) => !!q.piso && q.x + q.w > b.x && q.x < b.x + b.w && Math.abs(pies(q) - b.y - b.h) < 4;
/** Salta en el lugar, justo encima de donde estaba parado: no se fue. */
export const salta = (q: Jugador, b: Caja, e: Equipo) => !q.piso && !(e.teclas(q.id) & (DER | IZQ)) && q.x + q.w > b.x && q.x < b.x + b.w && pies(q) <= b.y + b.h && pies(q) > b.y - 3 * T;
export const arriba = (q: Jugador, b: Caja) => !!q.piso && q.x + q.w > b.x && q.x < b.x + b.w && pies(q) === b.y;

/** Lo último que se vio de cada caja: hacia dónde y cuándo la empujó una persona, y desde cuándo no se mueve. */
interface Vista { s: number; toco: number; x: number; quieta: number; lista: boolean }
const vistas = new WeakMap<Bloque, Vista>();

/** Va hasta la caja y la empuja hacia `s`, a la par de los que ya están. */
export function arrimado(m: Mundo, j: Jugador, e: Equipo, b: Bloque, s: number): number {
  const tecla = s > 0 ? DER : IZQ, lejos = s > 0 ? b.x - j.x - j.w : j.x - b.x - b.w;
  // Quedó arriba de la caja: se baja para atrás.
  if (j.piso && pies(j) === b.y && j.x < b.x + b.w && j.x + j.w > b.x) return e.pasar(m, j, s > 0 ? b.x - j.w - 40 : b.x + b.w + 40);
  // Del lado al que va la caja: se corre.
  if (lejos < 0) return e.pasar(m, j, s > 0 ? b.x - j.w - 1 : b.x + b.w + 1);
  // Se está bajando de la caja: que no vuelva a subirse en el aire.
  if (!j.piso && lejos < j.w + 2 && pies(j) <= b.y + j.h) return s > 0 ? IZQ : DER;
  if (j.piso && e.sobre(m, j) && !(b.de && lejos > 3 * T)) return e.despejar(m, j);
  if (b.de) return lejos > 8 ? e.pasar(m, j, b.x - j.w) : tecla;
  // Se suma atrás de los que ya empujan, sin pasarles por encima.
  const fila = contacto(m, b, s, 3).filter((q) => q !== j).reduce((t, q) => t + q.w + 1, 0);
  const tapa = m.jugadores.some((q) => q !== j && !q.dentro && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < j.w + 6 && Math.abs(q.y - j.y) < 8);
  return lejos <= fila + T || (tapa && lejos < 8 * T) ? tecla : e.pasar(m, j, s > 0 ? b.x - j.w - fila : b.x + b.w + fila);
}
/** Empuja la caja que empuja una persona, o la suya, si ella ya llegó hasta ahí. */
function empujar(m: Mundo, j: Jugador, e: Equipo): number | null {
  for (const b of m.bloques) {
    if (b.de && b.de !== j.id) continue;
    const v = vistas.get(b) ?? { s: 0, toco: -SIGUE, x: b.x, quieta: m.tick, lista: false };
    vistas.set(b, v);
    if (v.x !== b.x) { v.x = b.x; v.quieta = m.tick; }
    // Llegó: apretó su botón, o la empujan los que hacen falta y no se mueve más.
    const puesta = m.botones.some((q) => q.activo && q.x < b.x + b.w && b.x < q.x + q.w && paraCaja(m, q));
    if (b.hay < b.pide) v.quieta = m.tick;
    v.lista = puesta || (m.tick - v.quieta > TRABADA) || (v.lista && (!b.lado || (!!b.de && b.x === v.x)));
    if (v.lista) continue;
    if (b.de) {
      if (!e.gente(m).some((p) => p.x > b.x - 8 * T)) continue;
      v.s = 1; v.toco = m.tick;
    } else for (const s of [1, -1]) if (contacto(m, b, s, 3).some((p) => !e.esBot(p) && e.teclas(p.id) & (s > 0 ? DER : IZQ))) { v.s = s; v.toco = m.tick; }
    if (m.tick - v.toco >= (enHielo(m, b) ? FIRMES : SIGUE)) continue;
    const s = v.s;
    if (!b.de && Math.abs(b.y + b.h - pies(j)) > 3 * T && j.piso) continue;
    return arrimado(m, j, e, b, s);
  }
  return null;
}

/** Lugares entre `de` y `a`, de derecha a izquierda, salteando donde ya hay alguien. */
export function huecos(de: number, a: number, w: number, fijas: number[]): number[] {
  const libres: number[] = [];
  for (let x = a; x >= de;) {
    const tapa = fijas.find((q) => Math.abs(q - x) < w);
    if (tapa !== undefined) { x = tapa - w; continue; }
    libres.push(x); x -= w + 1;
  }
  return libres;
}

/** Va a su lugar de una fila en la que ya están en orden: entre bots no se saltan, porque el de adelante también se corre. */
export function enFila(m: Mundo, j: Jugador, e: Equipo, x: number): number {
  const s = Math.sign(x - j.x), fila = m.jugadores.some((q) => q !== j && e.esBot(q) && !q.dentro && !q.muerto && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 17 && Math.abs(q.y - j.y) < 12);
  return fila ? hacia(j, x) : e.pasar(m, j, x);
}

/** Donde hacen falta todos, se acomoda alrededor de la persona que ya está ahí. */
function juntarse(m: Mundo, j: Jugador, e: Equipo): number | null {
  const lugares = [
    ...m.botones.filter((b) => b.pide > 1 && !(b.activo && b.fijo) && !(b.canal === m.reglas.campana && (b.activo || m.farol.de >= 0))).map((b) => ({ de: b.x - 8, a: b.x + b.w - 4, sobre: (q: Jugador) => pisa(q, b) || salta(q, b, e) })),
    ...m.ascensores.filter((a) => a.pide > 1 && !a.trabado).map((a) => ({ de: a.x, a: a.x + a.w - j.w - 2, sobre: (q: Jugador) => q.x + q.w > a.x && q.x < a.x + a.w && pies(q) <= a.y && pies(q) > a.y - 3 * T }))];
  const z = lugares.find((q) => e.gente(m).some(q.sobre));
  if (!z) return null;
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  // Con alguien parado encima se queda quieto: si se corre, se lo lleva puesto y ninguno de los dos termina de acomodarse.
  const carga = (q: Jugador) => q.piso && q.x + q.w > z.de && q.x < z.a + j.w && lleva(m, q);
  if (carga(j)) return 0;
  // Tampoco le hace lugar a una persona que está arriba de un bot: no ocupa el piso.
  const encima = (g: Jugador) => e.suyos(m).some((q) => pies(g) <= q.y && g.x < q.x + q.w && q.x < g.x + g.w);
  const bots = e.suyos(m).filter((q) => !carga(q)).sort((a, b) => b.x - a.x || a.id - b.id);
  const fijas = [...e.gente(m).filter((g) => z.sobre(g) && !encima(g)), ...e.suyos(m).filter(carga)].map((q) => q.x);
  return enFila(m, j, e, huecos(z.de, z.a, j.w, fijas)[bots.indexOf(j)] ?? z.de);
}

/** Quedó del otro lado de una compuerta cerrada, sin ninguna persona: va al botón que la abre. */
function abre(m: Mundo, j: Jugador, e: Equipo): number | null {
  const gente = e.gente(m);
  for (const c of m.compuertas) {
    if (c.alReves) continue;
    // Quedó parado arriba de la compuerta: baja del otro lado.
    if (!c.abierta && j.piso && pies(j) === c.y && j.x + j.w > c.x && j.x < c.x + c.w) return DER;
    if (c.abierta && !m.botones.some((b) => b.canal === c.canal && !b.fijo && b.activo && pisa(j, b)) || j.x < c.x + c.w || !gente.length || gente.some((q) => q.x > c.x)) continue;
    const b = m.botones.find((q) => q.canal === c.canal && q.x > c.x);
    if (b && e.toma(`abre${c.x}`, j, e.suyos(m).filter((q) => q.x > c.x).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x)))) return e.pasar(m, j, b.x + 4);
  }
  return null;
}

/** Dos botones: si la persona sostiene uno, un bot va al otro; si ella encara el paso, un bot se lo sostiene. */
function repartirse(m: Mundo, j: Jugador, e: Equipo, { suelta, fija, va, espera }: NonNullable<Propio['par']>, previa: number, desde: number): number | null {
  const a = m.botones[suelta], b = m.botones[fija], gente = e.gente(m), hasta = a.x - 20;
  if (b.activo) return null;
  const pasa = gente.some((q) => q.x > a.x + a.w);
  // Con otra persona ya adelante, quien solo pasa caminando por el botón no lo está sosteniendo.
  const sostiene = gente.some((q) => (pisa(q, a) || salta(q, a, e)) && (!pasa || e.quieto(q) > 15));
  const cerca = e.suyos(m).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x)), punta = espera ? [...cerca].sort((p, q) => q.x - p.x) : cerca;
  if (sostiene) e.tareas.delete('sostiene'); else if (pasa) e.tareas.delete('cruza');
  if (e.tareas.get('cruza') === j.id && !pasa || (sostiene && e.toma('cruza', j, punta))) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : va ? va(m, j, e) : e.pasar(m, j, b.x + 4);
  if (pasa && !sostiene && e.toma('sostiene', j, cerca)) return e.pasar(m, j, a.x + 4);
  if (espera && j.x > espera[0] * T - 13 && j.x < espera[1] * T) {
    const bots = e.suyos(m).filter((q) => q.x > espera[0] * T - 13 && q.x < espera[1] * T && q.id !== e.tareas.get('cruza') && q.id !== e.tareas.get('sostiene')).sort((p, q) => q.x - p.x || p.id - q.id);
    const x = huecos(espera[0] * T, espera[1] * T - 18, j.w, gente.filter((q) => e.quieto(q) > 5).map((q) => q.x))[bots.indexOf(j)];
    if (x !== undefined) return j.piso && e.sobre(m, j) ? e.despejar(m, j) : e.pasar(m, j, x);
  }
  return e.seguir(m, j, desde, hasta, Math.min(previa, hasta));
}

/** Dónde esperar antes de lo primero que haya que resolver, mirando el mapa desde el inicio. */
const previas = new WeakMap<Mundo, number>();
export function previa(m: Mundo): number {
  const ya = previas.get(m);
  if (ya !== undefined) return ya;
  const fila = Math.floor(m.inicio.y / T), { mapa, objetos } = m.nivel;
  let c = Math.floor(m.inicio.x / T) + 1;
  const libre = (k: number) => mapa[fila + 1]?.[k] === '#' && [fila, fila - 1].every((y) => { const q = mapa[y]?.[k] ?? '.'; return '.!*P'.includes(q) || ['gravedad', 'cartel', 'adorno'].includes(objetos[q]?.tipo); });
  while (c < mapa[0].length && libre(c)) c++;
  // Con poca gravedad los saltos son largos: más lugar para tomar carrera. Antes de unas espinas también: si alguien los empuja, caen ahí. Y donde cada uno junta lo suyo, que van y vienen.
  const x = Math.max(m.inicio.x, c * T - (m.reglas.gravedad! < 1 ? 7 : '^_'.includes(mapa[fila][c]) || m.semillas.some((s) => s.de) ? 6 : 2.5) * T);
  previas.set(m, x);
  return x;
}

/** Pasos que faltan para que se corte el turno o la luz verde. */
export const queda = (m: Mundo): number => {
  const { turnos: t, semaforo: s } = m.reglas;
  return t ? turnoDe(t, m.jugadores.length, m.tick).pasos : s ? s.verde * 60 - m.tick % ((s.verde + s.rojo) * 60) : Infinity;
};
/** Cuánto tiene que quedar para animarse a cruzar algo: con semáforo, una luz roja en el medio es una caída segura. */
export const apuro = (m: Mundo) => (m.reglas.semaforo ? 85 : 60);
/** Al borde de unos pisos frágiles que una persona ya pasó: sale si ninguno se va a romper antes de que llegue al otro lado. */
function fragiles(m: Mundo, j: Jugador, e: Equipo): number | null {
  // El que corre de vuelta para la izquierda no espera a nadie: lo lleva su tramo.
  if (e.tareas.get('vuelve') === j.id) return null;
  // Parado sobre otro, cuenta el piso del de abajo.
  let base = j;
  for (let q = e.sobre(m, j); q; q = e.sobre(m, q)) base = q;
  const suelo = pies(base), fila = m.nivel.mapa[Math.floor((suelo + 2) / T)] ?? '', fin = Math.floor((j.x + j.w + 5) / T);
  if (!j.piso || fila[fin] !== '~' || (base === j && fila[Math.floor((j.x + 2) / T)] === '~')) return null;
  const asoma = base === j && fila[Math.floor((j.x + j.w - 1) / T)] === '~';
  let a = fin;
  while (fila[a - 1] === '~') a--;
  let b = fin;
  while (fila[b] === '~') b++;
  if (!m.abierto && !e.gente(m).some((q) => q.x > b * T - 4)) return null;
  // Que haya lugar del otro lado: si no, queda parado arriba.
  // Si no se corren, pasa igual y se baja adelante: esperando se trabarían los dos.
  const lleno = m.jugadores.some((q) => q !== j && !q.dentro && q.piso && !q.andando && q.x > j.x && q.x < b * T + 14), desdeCuando = lleno ? e.tareas.get(`lleno${j.id}`) ?? m.tick : undefined;
  if (desdeCuando === undefined) e.tareas.delete(`lleno${j.id}`); else e.tareas.set(`lleno${j.id}`, desdeCuando);
  if (desdeCuando !== undefined && (m.reglas.semaforo || m.tick - desdeCuando < 150)) return 0;
  const llega = (x: number) => Math.max(0, x - j.x);
  const firme = m.pisos.every((p) => p.x < a * T || p.x >= b * T || p.y !== suelo || !p.t
    || (p.t < PISO_AVISO ? p.t + llega(p.x + T) < PISO_AVISO - 2 : p.t + llega(p.x - j.w) > PISO_AVISO + PISO_AUSENTE + 2));
  // Con la punta del pie ya lo rompe: si no va a cruzar, se corre.
  return firme && queda(m) > apuro(m) ? DER : asoma ? IZQ : 0;
}

/** Si pasó un punto de control sin tocarlo, vuelve: al caerse quedaría del otro lado de lo que ya se cerró. */
function bandera(m: Mundo, j: Jugador, e: Equipo): number | null {
  const falta = m.reglas.reaparecer && !m.reglas.vuelo && m.postas.find((p, i) => i > j.posta && p.x + p.w <= j.x && j.x - p.x < 6 * T && Math.abs(p.y + p.h - pies(j)) < 2 * T);
  return falta && j.piso ? e.pasar(m, j, falta.x) : null;
}

/** En rojo no se mueve y, si se le acaba el turno, no arranca un salto que no va a terminar. */
function obedece(m: Mundo, j: Jugador, pide: number): number {
  const s = m.senal(), celda = (x: number) => m.nivel.mapa[Math.floor((pies(j) + 2) / T)]?.[Math.floor(x / T)] ?? '.';
  const fragil = m.pisos.some((p) => p.y === pies(j) && p.x < j.x + j.w && j.x < p.x + T);
  // Los pisos frágiles y las cintas no esperan: ahí sigue hasta el último momento.
  if (s === 2 || (s === 1 && j.piso && !fragil && !(celda(j.x + 6) in CINTAS))) return 0;
  const s1 = pide & IZQ ? -1 : 1, pie = celda(s1 < 0 ? j.x : j.x + j.w - 1), sigue = celda(s1 < 0 ? j.x - 6 : j.x + j.w + 6);
  // Los pisos frágiles, enteros y sin saltar por encima de nadie: si no, cae por donde pasó otro.
  if (sigue === '~' && j.piso && pide & (IZQ | DER) && pie !== '~') {
    pide &= ~SALTAR;
  }
  if (queda(m) < apuro(m) && j.piso && '.~'.includes(sigue) && pie === '#') return 0;
  return pide;
}

/** ¿Se llega caminando y saltando hasta `x`, sin nada en el medio que lo pueda matar ni un pozo muy ancho? */
function despejado(m: Mundo, j: Jugador, x: number): boolean {
  const s = x > j.x ? 1 : -1, fila = Math.floor(pies(j) / T), cerca = (q: Caja, v: number) => q.x < v + j.w + T && v - T < q.x + q.w && Math.abs(q.y + q.h - pies(j)) < 3 * T;
  const pozo = (v: number) => { const c = Math.floor((v + j.w / 2) / T); return !m.nivel.mapa.some((f, y) => y >= fila && '#-<>='.includes(f[c] ?? '#')) && !m.puentes.some((p) => p.firme && p.x <= v + 6 && v + 6 < p.x + p.w); };
  // Una pared de dos casillas no se salta.
  const pared = (v: number) => [1, 2].every((k) => m.nivel.mapa[fila - k]?.[Math.floor((v + (s > 0 ? j.w : 0)) / T)] === '#');
  // Cerca de un bicho o de un erizo se pasa de a uno: ahí manda la fila, no el apuro.
  if (m.bichos.some((b) => (b.x - j.x) * s > 0 && (b.x - x) * s < 10 * T)) return false;
  let hueco = 0;
  for (let v = j.x; (x - v) * s >= 0; v += 4 * s) {
    if (pared(v) || m.rayos.some((r) => cerca({ ...r, y: j.y, h: j.h }, v)) || m.compuertas.some((c) => !c.abierta && cerca({ ...c, y: j.y, h: j.h }, v))) return false;
    hueco = pozo(v) ? hueco + 4 : 0;
    if (hueco > 3.5 * T) return false;
  }
  return true;
}
/** De qué lado del grupo está el que se arrima. Mientras lo hace no cambia: justo en el medio iría y vendría. */
const ATRAS = -1, ADELANTE = -2;
/** Es la punta que frena a los demás: se acerca hasta que puedan seguir, aunque le tocara esperar. Quien sostiene algo o ya tiene una tarea, no. */
function arrimarse(m: Mundo, j: Jugador, e: Equipo): number | null {
  const clave = `arrima${j.id}`, js = m.jugadores.filter((q) => estira(m, q)), era = e.tareas.get(clave), va = era !== undefined;
  e.tareas.delete(clave);
  // De una semilla que ya se juntó no queda nada que hacer.
  const ocupado = [...e.tareas].some(([k, id]) => id === j.id && !(k.startsWith('pie') && !m.semillas.some((q) => k === `pie${q.x},${q.y}`)));
  if (!m.junto || js.length < 2 || !js.includes(j) || sostiene(m, j) || ocupado || m.canones.some((k) => !k.apagado)) return null;
  const x1 = Math.min(...js.map((q) => q.x)), x2 = Math.max(...js.map((q) => q.x + q.w)), { t, lado } = m.tiron, s = va ? (era === ATRAS ? 1 : -1) : j.x - x1 < x2 - j.x ? 1 : -1, marca = s > 0 ? ATRAS : ADELANTE;
  // De atrás, si adelante quieren seguir; de adelante, si atrás quieren volver.
  if (!va && !(t > 10 && lado & (s > 0 ? 2 : 1))) return null;
  const x = s > 0 ? x2 - JUNTOS.largo + 5.5 * T : x1 + JUNTOS.largo - 5.5 * T;
  // Ya llegó: se queda ahí mientras sigan tirando, que si no va y viene.
  if (va && Math.abs(x - j.x) < 4 && m.tiron.t > 10 && !lleva(m, j)) { e.tareas.set(clave, marca); return 0; }
  if ((x - j.x) * s < 4 || !despejado(m, j, x)) return null;
  e.tareas.set(clave, marca);
  // Arriba de otro se baja para ese lado: para el otro no lo dejaría el borde.
  return j.piso && e.sobre(m, j) ? e.bajaPara(m, j, s) : e.pasar(m, j, x);
}

export const comun = (propio: Propio = {}): Juega => (m, j, e) => {
  e.cuidado = true;
  const [de, a] = propio.entre?.(m, j, e) ?? [0, Infinity], ida = previa(m), x = m.farol.de >= 0 && m.portal.x < ida ? 0 : Math.min(ida, a), desde = Math.max(de, propio.desde && j.x > propio.desde * T - 13 ? propio.desde * T : 0);
  const pide = bandera(m, j, e) ?? fragiles(m, j, e) ?? arrimarse(m, j, e) ?? propio.antes?.(m, j, e) ?? resorte(m, j, e) ?? ((e.alBorde(m, j) || e.seBaja(m, j)) && e.sobre(m, j) ? e.despejar(m, j) : null) ?? (m.abierto ? e.final(m, j) : null) ?? empujar(m, j, e) ?? (propio.sobran?.(m, e) ? null : juntarse(m, j, e)) ?? abre(m, j, e) ?? hombro(m, j, e, desde)
    ?? (propio.par ? repartirse(m, j, e, propio.par, x, desde) : null) ?? e.final(m, j) ?? e.abrePaso(m, j) ?? e.seguir(m, j, desde, Math.min(a, antesDelMuro(m, e)), x);
  return obedece(m, j, cuida(m, j, pide));
};

/** Cuando una persona ya creció, crecen los bots: van a la zona, aunque ya la hayan pasado, y entran hasta que haya lugar. En casillas: la zona y hasta dónde sirve. */
export const crecer = (zona: number, hasta: number): NonNullable<Propio['antes']> => (m, j, e) => {
  if (j.w >= 20 || j.x > hasta * T || !e.gente(m).some((q) => q.w >= 20 || q.x > hasta * T)) return null;
  return j.piso && e.sobre(m, j) ? e.despejar(m, j) : e.pasar(m, j, zona * T + 8 + (j.id % 3) * 8);
};

/** Contra una pared alta con un resorte atrás: vuelve a pisarlo. */
export const resorte: NonNullable<Propio['antes']> = (m, j) => {
  const r = m.resortes.find((q) => q.x + q.w <= j.x + 1 && j.x - q.x < 4 * T && Math.abs(q.y + q.h - pies(j)) < 4), c = Math.floor((r?.x ?? 0) / T);
  const alta = r && [1, 2, 3, 4].some((d) => [1, 2, 3].every((h) => m.nivel.mapa[Math.floor(pies(j) / T) - h]?.[c + d] === '#'));
  return alta && j.piso ? IZQ : null;
};

/** Cruza en la plataforma cuando la persona ya se subió: hace fila en el borde, suben los que entren y bajan del otro lado. */
export const plataforma = (borde: number, otra: number): NonNullable<Propio['antes']> => (m, j, e) => {
  const p = m.plataformas[0], fin = borde * T;
  if (j.x > otra * T) return null;
  // Con la puerta abierta cruza igual: las personas pueden haber entrado ya.
  if (!m.abierto && !e.gente(m).some((q) => q.x > fin - 4)) return e.seguir(m, j, 0, fin - 34, previa(m));
  if (j.piso && j.x + j.w < fin && e.sobre(m, j)) return e.despejar(m, j);
  const arribaDe = m.jugadores.filter((q) => q !== j && q.x + q.w > p.x && q.x < p.x + p.w && q.x + q.w > fin && q.x < otra * T);
  if (j.x + j.w > fin + 4) {
    if (p.x === p.hasta) return DER;
    // Se corre hasta donde lo deje el de adelante.
    const adelante = Math.min(p.x + p.w, ...arribaDe.filter((q) => q.x > j.x).map((q) => q.x));
    return j.x + j.w < adelante - 4 ? DER : 0;
  }
  const fila = m.jugadores.filter((q) => q !== j && q.x + q.w <= fin + 4 && (q.x > j.x || (q.x === j.x && q.id < j.id))).length;
  const entra = p.x === p.desde && p.pausa < 40 && (arribaDe.length + fila + 1) * (j.w + 3) < p.w && !arribaDe.some((q) => q.x - j.x < 14);
  return entra ? DER : e.pasar(m, j, fin - j.w - 1 - fila * 14);
};
