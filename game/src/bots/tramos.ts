// Partes de un nivel que se resuelven igual donde sea. Cada una dice qué aprieta el bot ahí, o `null` si no le toca.
// Ninguna empieza sin una persona: ella elige de qué lado va, o arranca primero.
import type { Jugador, Mundo } from '../sim/mundo';
import type { Bicho, Pelota } from '../sim/tipos';
import { cazar, conducir, hacia, pasar, patear, pulso } from './andar';
import { enFila, huecos, pies, pisa, previa, Propio, salta } from './comun';
import { DER, BAJAR, IZQ, quedaAbajo, SALTAR, T, vivo } from './equipo';

type Tramo = NonNullable<Propio['antes']>;
/** El primero de estos tramos al que le toque. */
export const primero = (...tramos: Tramo[]): Tramo => (m, j, e) => {
  for (const t of tramos) { const pide = t(m, j, e); if (pide !== null) return pide; }
  return null;
};

/** Ascensores que ya llegaron arriba y de los que se está bajando la gente. */
const bajan = new WeakSet<Mundo>(), salen = new WeakSet<Mundo>();
/** Arriba del ascensor, salen todos juntos cuando arranca una persona: baja al ratito de que se va el primero. */
export const sube: Tramo = (m, j, e) => {
  const a = m.ascensores[0], fin = a.x + a.w, vivos = m.jugadores.filter(vivo);
  // Se metió en el hueco, abajo del ascensor: sale por donde entró. Y si no está abajo, lo espera antes del hueco.
  if (j.x < fin && j.x + j.w > a.x && pies(j) > a.base && a.y < a.base) return IZQ | (j.piso ? pulso(m, SALTAR) : 0);
  if (j.piso && a.y < a.base - 2 && pies(j) === a.base && j.x + j.w > a.x - 4 && j.x < a.x) return j.x + j.w > a.x - 2 ? IZQ : 0;
  // También cuenta el que está en el aire, un poco más arriba.
  const encima = (q: Jugador) => q.x + q.w > a.x && q.x < fin && pies(q) <= a.y + 2 && pies(q) > a.y - 3 * T;
  if (a.y === a.tope && e.gente(m).some((q) => encima(q) && e.teclas(q.id) & DER)) bajan.add(m);
  else if (a.y > a.tope && vivos.every((q) => q.x < fin && encima(q))) { bajan.delete(m); salen.delete(m); }
  const faltan = vivos.filter(encima).map((q) => q.x).sort((p, q) => q - p);
  if (!bajan.has(m)) return null;
  // Alguien no llegó a salir: vuelven a buscarlo, que solo no puede subir.
  const abajo = quedaAbajo(m);
  if (abajo && j.x + j.w > fin && pies(j) <= a.tope + 2 * T && j.x < fin + 8 * T) return IZQ;
  if (abajo || !faltan.length) return null;
  if (encima(j)) {
    if (a.y > a.tope + 2 * T) return null;
    // El primero espera a que los de atrás estén a mano. Caminan a la vez, sin saltarse por encima: el que salta cae sobre otro y se queda.
    if (vivos.some((q) => q.x >= fin) || faltan.every((x, i) => x > fin - 40 || (i > 0 && faltan[i - 1] - x < 24))) salen.add(m);
    if (!salen.has(m)) return hacia(j, fin - 14 - faltan.indexOf(j.x) * 13);
    const tapa = vivos.some((q) => q !== j && q.x > j.x && q.x - j.x < 14 && Math.abs(q.y - j.y) < 12);
    return DER | (a.y > a.tope && !tapa && j.x + j.w > fin - 6 ? pulso(m, SALTAR) : 0);
  }
  // Ya se bajó: les hace lugar a los que faltan.
  if (j.x + j.w <= fin || pies(j) > a.tope + 2 * T) return null;
  const fila = vivos.filter((q) => q !== j && q.x < fin + 8 * T && (q.x > j.x || (q.x === j.x && q.id < j.id))).length;
  return hacia(j, fin + 7 * T - fila * 13);
};

/** Un puente que dura poco: cuando una persona sale a cruzarlo, cruzan todos sin guardar distancia y se aprietan del otro lado. En casillas: dónde empieza y termina, y hasta dónde hay piso después. */
export const corre = (desde: number, hasta: number, piso: number): Tramo => (m, j, e) => {
  const vivos = m.jugadores.filter(vivo);
  if (!e.gente(m).some((q) => q.x > (desde - 1) * T) || j.x > piso * T || !vivos.some((q) => q.x + q.w <= hasta * T)) return null;
  if (!m.puentes[0].firme) return j.x < desde * T ? e.seguir(m, j, 0, desde * T - 20) : null;
  const bots = e.suyos(m).filter((q) => q.x < piso * T).sort((p, q) => q.x - p.x || p.id - q.id);
  const x = huecos(hasta * T, piso * T - 18, j.w, e.gente(m).filter((q) => q.x > hasta * T && e.quieto(q) > 5).map((q) => q.x))[bots.indexOf(j)] ?? hasta * T;
  return j.piso && e.sobre(m, j) ? DER : j.x >= hasta * T - 4 ? e.pasar(m, j, x) : hacia(j, x);
};

/** Una pared que se abre con un botón de cada lado, mientras lo pisan. Si las personas sostienen el de acá, un bot pasa al otro; si pasan ellas, los bots lo sostienen. `borde`: enseguida hay algo que cruzar, y esperan en fila hasta que les toque. */
export const puerta = (aca: number, alla: number, pared: number, borde = false, firme = false): Tramo => (m, j, e) => {
  const a = m.botones[aca], b = m.botones[alla], x = pared * T, vivos = m.jugadores.filter(vivo), gente = e.gente(m);
  // Un rayo quema mientras no se lo pasa del todo.
  const fin = Math.max(m.camara() >= 0 ? x + T : 0, ...m.rayos.filter((r) => r.canal && r.x >= x).map((r) => r.x + r.w)), pasado = fin ? fin + 2 : x - 4, entra = fin ? fin + 6 : x + 2;
  if (borde && !vivos.some((q) => q.x < pasado)) {
    if (!j.piso || j.x > b.x + b.w + 4) return null;
    const fila = e.suyos(m).filter((q) => q.x < b.x + b.w + 4).sort((p, q) => q.x - p.x || p.id - q.id);
    return e.sobre(m, j) ? e.despejar(m, j) : enFila(m, j, e, huecos(x + 2, b.x + b.w + 2, j.w, gente.filter((q) => q.x > x && q.x < b.x + b.w + T && e.quieto(q) > 5).map((q) => q.x))[fila.indexOf(j)] ?? x + 2);
  }
  // Ya pasaron todos: no vuelven a meterse en la abertura mientras las personas no sigan.
  if (!vivos.some((q) => q.x < pasado)) return !m.abierto && j.piso && j.x < b.x + b.w + 4 && !e.sobre(m, j) && !gente.some((q) => q.x > b.x + b.w + T) ? (j.x < entra ? DER : 0) : null;
  if (j.x >= x - 4) {
    const pasaron = e.suyos(m).filter((q) => q.x >= x).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x));
    if (gente.some((q) => pisa(q, b))) e.tareas.delete('alla'); else if (e.toma('alla', j, pasaron)) return e.pasar(m, j, b.x + 4);
    if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
    // Los demás se aprietan de los dos lados del botón, para que entren todos.
    const otros = pasaron.filter((q) => q.id !== e.tareas.get('alla')).sort((p, q) => q.x - p.x || p.id - q.id), k = otros.indexOf(j);
    // Cuenta también a los que faltan pasar, que si no se traban en la abertura.
    const antes = huecos(entra, b.x - 14, j.w, gente.filter((q) => q.x > x).map((q) => q.x)), sobran = borde ? 0 : Math.max(1, e.suyos(m).length - antes.length);
    const lugar = [...huecos(b.x + b.w + 2, b.x + b.w + 2 + (sobran - 1) * 13, j.w, []), ...antes][k] ?? entra;
    // Al que ya está apretando se lo pasa por encima: no se va a correr.
    return !borde && j.x < b.x && lugar > b.x && !otros.some((q) => q.x > j.x && q.x < b.x) ? e.pasar(m, j, lugar) : enFila(m, j, e, lugar);
  }
  if (b.activo) return e.pasar(m, j, x + 3 * T);
  const sobre = gente.filter((q) => pisa(q, a) || salta(q, a, e)), pasa = gente.some((q) => q.x > a.x + a.w + 4);
  if (!sobre.length && !pasa) return e.seguir(m, j, 0, a.x - 20, Math.min(previa(m), a.x - 20));
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  // Se quedan apretando los de más atrás; los demás esperan contra la pared, en el orden en que llegan.
  // `firme`: van llegando de a uno, y quien ya lo aprieta sigue. Si se turnan, el rayo se prende un momento y quema a quien está pasando.
  const sigue = (q: Jugador) => +(firme && pisa(q, a));
  const bots = e.suyos(m).filter((q) => q.x < x && pies(q) < a.y + a.h + 2 * T).sort((p, q) => sigue(q) - sigue(p) || p.x - q.x || p.id - q.id), k = bots.indexOf(j), faltan = Math.max(0, a.pide - sobre.length);
  if (k < faltan) return enFila(m, j, e, huecos(a.x - 6, a.x + a.w - 6, j.w, sobre.map((q) => q.x))[Math.min(faltan, bots.length) - 1 - k] ?? a.x);
  const espera = x - 20 - (bots.length - 1 - k) * 13;
  return a.activo ? e.pasar(m, j, x + 3 * T) : enFila(m, j, e, espera);
};

/** Una plataforma que solo avanza mientras pisan un botón, uno en cada orilla. El que sostiene el de acá cruza último, y se lo aprietan del otro lado. */
export const muelle = (borde: number, orilla: number): Tramo => (m, j, e) => {
  const [aca, alla] = m.botones, p = m.plataformas[0], fin = borde * T, otra = orilla * T, gente = e.gente(m), vivos = m.jugadores.filter(vivo);
  const quieta = p.x === p.desde, viaja = (q: Jugador) => q.x + q.w > fin + 4 && q.x < otra, falta = vivos.filter((q) => q.x < otra);
  if (j.x >= otra) {
    if (!falta.length) return null;
    const llegaron = e.suyos(m).filter((q) => q.x >= otra), uno = e.toma('alla', j, llegaron);
    // Apretado sin querer, la plataforma no vuelve a buscar a los demás.
    if (!uno && pisa(j, alla)) return e.pasar(m, j, alla.x - 40);
    // En fila desde el botón para atrás, así entran todos los que faltan bajar.
    if (!uno || gente.some((q) => pisa(q, alla))) {
      const k = vivos.filter((q) => q !== j && q.x >= otra && q.x < alla.x && (q.x > j.x || (q.x === j.x && q.id < j.id))).length;
      return j.piso && e.sobre(m, j) ? DER : hacia(j, Math.max(otra + 1, alla.x - 20 - k * 13), 2);
    }
    return e.pasar(m, j, falta.every(viaja) ? alla.x + 4 : alla.x - 16);
  }
  const sostiene = gente.some((q) => q.x + q.w > aca.x && q.x < aca.x + aca.w && pies(q) > aca.y - 3 * T), encara = gente.some((q) => q.x + q.w > fin - 4);
  // Esperan arriba, que todavía no avanza. Si sube una persona, uno baja a sostenerle el botón.
  const orden = e.suyos(m).filter((q) => q.x < fin || (quieta && viaja(q))).sort((q, r) => q.x - r.x), quedan = falta.filter((q) => q !== j);
  if (!sostiene && encara && (!viaja(j) || quieta) && e.toma('aca', j, orden) && quedan.length) {
    // Lo aprieta mientras lleve a alguien: si no, la plataforma no vuelve a buscar a los que quedaron.
    const x = quedan.some(viaja) ? aca.x + 4 : aca.x + aca.w + 8;
    return j.piso && e.sobre(m, j) ? e.despejar(m, j) : quieta && j.x > fin - 4 * T ? pasar(m, j, x) : e.pasar(m, j, x);
  }
  if (viaja(j)) {
    if (p.x === p.hasta) return DER;
    // Se corre hasta donde lo deje el de adelante.
    const adelante = Math.min(p.x + p.w, ...vivos.filter((q) => q !== j && viaja(q) && q.x > j.x).map((q) => q.x));
    return j.x + j.w < adelante - 2 ? DER : 0;
  }
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  const fila = orden.filter((q) => q !== j && (q.x > j.x || (q.x === j.x && q.id < j.id))).length;
  return quieta ? e.pasar(m, j, fin + p.w - 14) : e.pasar(m, j, fin - j.w - 2 - fila * 14);
};

/** Una plataforma que sube y baja sola sobre un hueco: espera en el borde a que esté abajo. */
export const montacargas = (cual: number): Tramo => (m, j, e) => {
  const v = m.plataformas[cual];
  if ((!m.abierto && !e.gente(m).some((q) => q.x > v.x - 2 * T)) || j.x + j.w < v.x - 4 * T || j.x >= v.x + v.w || pies(j) < v.hasta - 4) return null;
  const encima = j.x + j.w > v.x && j.x < v.x + v.w;
  // Quedó en el hueco, abajo de la plataforma: sale por donde vino.
  if (encima && pies(j) > v.y + 2) return IZQ | pulso(m, SALTAR);
  if (encima) return DER;
  const fila = e.suyos(m).filter((q) => q !== j && q.x < v.x && q.x > j.x).length;
  return v.y === v.desde && !m.jugadores.some((q) => q !== j && q.piso && q.x >= v.x && q.x < v.x + 14) ? DER : e.pasar(m, j, v.x - j.w - 3 - fila * 14);
};

/** El corral de un bicho: entre los dos escalones que lo encierran. */
const corral = (m: Mundo, b: Bicho): [number, number] => {
  const fila = m.nivel.mapa[Math.floor((b.y + b.h - 1) / T)];
  let a = Math.floor(b.x / T), c = a;
  while (a > 0 && fila[a - 1] !== '#') a--;
  while (c < fila.length - 1 && fila[c + 1] !== '#') c++;
  return [a * T, (c + 1) * T];
};
/** No entra donde anda un bicho hasta que la persona lo pise. Si ella ya pasó de largo, va uno solo. */
export const bichos: Tramo = (m, j, e) => {
  for (const b of m.bichos) {
    const [a, c] = corral(m, b);
    if (j.x + j.w > a - T && j.x < c) return cazar(m, j);
    if (j.x >= c) continue;
    // O lo dejó atrás sin pisarlo: con los dos en un corral largo, no va a volver.
    if (e.gente(m).some((q) => q.x > c || (q.piso && q.x > b.x + 4 * T && q.x > a + 4 * T)) && e.toma('caza', j, e.suyos(m).filter((q) => q.x < c).sort((p, q) => q.x - p.x))) return cazar(m, j);
    if (e.gente(m).some((q) => q.x > a - 6 * T)) return e.seguir(m, j, 0, a - 3 * T);
  }
  return null;
};

/** Mientras tira el cañón se queda antes del escudo, que es de la persona; cuando ella lo lleva, van en fila atrás, pegados: es ahí donde no llegan los tiros. */
export const detras: Tramo = (m, j, e) => {
  const k = m.canones[0], x = (m.nivel.mapa.find((f) => f.includes(')'))!.indexOf(')') - 1.5) * T;
  const lleva = e.gente(m).find((g) => m.escudos.some((q) => q.de === g.id));
  if (k.apagado && !m.tiros.length) return null;
  if (lleva && lleva.x > x) {
    if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
    const fila = e.suyos(m).sort((p, q) => q.x - p.x || p.id - q.id).indexOf(j), meta = lleva.x - 14 - fila * 13;
    return j.x > lleva.x - 12 ? IZQ : meta - j.x > 40 ? e.pasar(m, j, meta) : hacia(j, meta, 3);
  }
  return j.x > x + 4 * T ? null : e.seguir(m, j, 0, x, Math.min(previa(m), x));
};

/** Mientras tira el cañón espera en la casilla `espera`, antes de lo que haya que saltar: un tiro o unas espinas reinician a todos. Cruza la persona. `hasta`: desde dónde ya no vuelve. */
export const cubierto = (espera: number, hasta: number): Tramo => (m, j, e) => {
  const k = m.canones[0], x = espera * T;
  return (k.apagado && !m.tiros.length) || j.x > hasta * T || j.x < x - 12 * T || !e.gente(m).some((q) => q.x > x - 12 * T) ? null : e.seguir(m, j, 0, x, x);
};

const suyas = new WeakMap<Jugador, Pelota>();
/** Hay una pelota por jugador: cuando una persona patea, cada bot se ocupa de una que ella no haya tocado. `pozo`: a dónde hay que tirarlas primero, en casillas. */
export const cadaUna = (pozo: number): Tramo => (m, j, e) => {
  if (!m.pelotas.length || m.abierto) return null;
  // Si las personas pararon hace rato, ellos también.
  if (j.piso && e.gente(m).every((g) => e.quieto(g) > 300)) return e.sobre(m, j) ? e.despejar(m, j) : 0;
  if (!m.pelotas.some((p) => p.toques) || (j.vy > 0 && j.y < 5 * T)) return j.vy > 0 && j.y < 5 * T ? 0 : null;
  const de = (q: Jugador) => { const p = suyas.get(q); return p && m.pelotas.includes(p) ? p : undefined; };
  let q = de(j);
  if (!q) {
    // De a cuatro: con más, las pelotas rebotan entre ellos y corren de un lado al otro.
    const tomadas = e.suyos(m).map(de).filter(Boolean);
    if (tomadas.length > 3) return null;
    q = m.pelotas.filter((p) => !tomadas.includes(p) && !e.gente(m).some((g) => g.id === p.de && Math.abs(g.x - p.x) < 6 * T)).sort((a, b) => Math.abs(a.x - j.x) - Math.abs(b.x - j.x))[0];
    if (!q) return null;
    suyas.set(j, q);
  }
  // Una persona parada en el camino: rebotaría en ella.
  const tuya = q;
  if (j.piso && e.gente(m).some((g) => !(e.teclas(g.id) & (DER | IZQ)) && g.x > tuya.x && g.x < pozo * T)) return null;
  // Viene rápido para atrás: espera a que frene, que si no la corre de un lado al otro.
  if (j.piso && tuya.vx < -0.13) return 0;
  const pide = patear(m, j, q, 1), s = pide & DER ? 1 : -1;
  // Si tarda, a veces primero la patea para atrás: si no, puede repetir para siempre la misma patada al pozo.
  if (pide & IZQ && m.tick > 2400 && Math.floor(m.tick / 600) % 2) return IZQ;
  const tapa = m.jugadores.some((p) => p !== j && vivo(p) && (p.x - j.x) * s > 0 && Math.abs(p.x - j.x) < 16 && Math.abs(p.y - j.y) < 12);
  return pide | (pide && tapa && (Math.floor(m.tick / 30) + j.id) % 3 ? pulso(m, SALTAR) : 0);
};

/** Una pelota que cruza un puente que alguien tiene que sostener. Si la persona lleva la pelota, un bot pisa el botón; si lo pisa ella, un bot la lleva. Entre qué casillas está el puente. */
export const pase = (desde: number, hasta: number): Tramo => (m, j, e) => {
  const [p] = m.pelotas, [d] = m.dianas, b = m.botones[0], gente = e.gente(m);
  if (d.activo || !p) return null;
  // Se quedó quieta al lado del botón: es para ella, aunque se mueva un poco para acomodarse.
  const ahi = gente.filter((q) => Math.abs(q.x - b.x - 8) < 2.5 * T && Math.abs(q.x - p.x) > 2.2 * T);
  if (ahi.some((q) => e.quieto(q) > 15)) e.tareas.set('quiso', m.tick);
  const sostiene = ahi.length > 0 && m.tick - (e.tareas.get('quiso') ?? -999) < 200, lleva = p.toques > 0 && p.x > b.x + b.w;
  // Se les fue para atrás: los que quedaron adelante le hacen lugar, que si no la dejan apretada en el medio.
  const delante = e.suyos(m).filter((q) => q.x > p.x - 4 && q.x < b.x).sort((a, c) => c.x - a.x || a.id - c.id);
  if (!sostiene && !lleva && p.x < p.x0 - 24) return j.x > hasta * T ? 0 : j.piso && e.sobre(m, j) ? e.despejar(m, j) : delante.includes(j) ? e.pasar(m, j, b.x - 24 - delante.indexOf(j) * 14) : e.seguir(m, j, 0, Math.max(4, p.x - 40), Math.max(4, p.x - 40));
  if (!sostiene && !lleva) return j.x > hasta * T ? 0 : e.seguir(m, j, 0, p.x0 - 24, Math.min(previa(m), p.x0 - 24));
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  const cerca = (x: number) => e.suyos(m).filter((q) => q.x < hasta * T).sort((a, c) => Math.abs(a.x - x) - Math.abs(c.x - x));
  if (sostiene) { e.tareas.delete('sostiene'); if (e.toma('lleva', j, e.suyos(m).sort((a, c) => Math.abs(a.x - p.x) - Math.abs(c.x - p.x)))) return j.piso && p.x - j.x > 26 ? e.pasar(m, j, p.x - 20) : conducir(m, j, p, 1); }
  else { e.tareas.delete('lleva'); if (lleva && e.toma('sostiene', j, cerca(b.x))) return e.pasar(m, j, b.x + 8); }
  // Los demás dejan libre el camino de la pelota: esperan atrás, o ya del otro lado.
  const fila = e.suyos(m).filter((q) => q !== j && q.x < desde * T && (q.x > j.x || (q.x === j.x && q.id < j.id))).length;
  return j.x > hasta * T ? 0 : e.pasar(m, j, Math.max(4, Math.min(p.x0, p.x) - 40 - fila * 13));
};

/** Lo que le quedaba a cada uno, para darse cuenta de que ya agarró su reloj. */
const agarro = new WeakMap<Jugador, { queda: number; ya: boolean }>();
/** Un reloj por cabeza: agarra el suyo, de los más lejanos, cuando la persona ya llegó a donde están. */
export const relojes: Tramo = (m, j, e) => {
  for (const q of e.suyos(m)) { const v = agarro.get(q) ?? { queda: q.queda, ya: false }; if (q.queda > v.queda) v.ya = true; v.queda = q.queda; agarro.set(q, v); }
  const sin = e.suyos(m).filter((q) => !agarro.get(q)!.ya).sort((p, q) => p.id - q.id), k = sin.indexOf(j);
  if (k < 0 || !m.relojes.length) return null;
  const orden = [...m.relojes].sort((p, q) => q.x - p.x), mio = orden[k], primeroX = orden[orden.length - 1].x;
  if (!mio || j.x < primeroX - 5 * T || (!e.gente(m).some((q) => q.x > primeroX - 5 * T) && j.queda > 22 * 60)) return null;
  return Math.abs(j.x - mio.x) < 20 && pies(j) > mio.y + 20 ? hacia(j, mio.x) | pulso(m, SALTAR) : e.pasar(m, j, mio.x);
};

/** Un cañón que hay que ir a apagar: esperan arriba de la pared, donde no llega. Va la persona; si se queda ahí arriba, va un bot. Entre qué casillas esperan. */
export const canon = (cual: number, boton: number, desde: number, hasta: number): Tramo => (m, j, e) => {
  const k = m.canones[cual], b = m.botones[boton], gente = e.gente(m).filter((q) => q.x > desde * T);
  if ((k.apagado && !m.tiros.length) || !gente.length || j.x < (desde - 4) * T) return null;
  if (gente.every((q) => q.x < hasta * T && e.quieto(q) > 180) && e.toma('apaga', j, e.suyos(m).sort((p, q) => q.x - p.x))) return pasar(m, j, b.x + 4);
  if (j.x > hasta * T) return e.tareas.get('apaga') === j.id ? pasar(m, j, b.x + 4) : j.piso ? pasar(m, j, (hasta - 1) * T) : null;
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  const bots = e.suyos(m).sort((p, q) => q.x - p.x || p.id - q.id);
  return e.pasar(m, j, huecos(desde * T + 2, (hasta - 1) * T, j.w, gente.filter((q) => e.quieto(q) > 5).map((q) => q.x))[bots.indexOf(j)] ?? desde * T + 2);
};

/** Uno va por el techo con el imán y abre desde ahí. Los demás esperan abajo cada cosa que abre, y aprietan el último botón. */
export const iman: Tramo = (m, j, e) => {
  const [primera] = [...m.compuertas].sort((a, b) => a.x - b.x);
  const [, sostiene, ultimo] = m.botones, techo = m.jugadores.find((q) => vivo(q) && m.poder(q) === 'techo'), gente = e.gente(m);
  if (m.poder(j) === 'techo') {
    if (!primera.abierta) return hacia(j, m.botones[0].x + 8);
    if (!ultimo.activo) return gente.some((q) => q.x > 22 * T) || m.puentes[0].firme ? hacia(j, sostiene.x + 8) : null;
    return j.x > 56 * T ? pulso(m, BAJAR) : DER;
  }
  if (ultimo.activo && !techo) return null;
  // El imán lo agarra una persona: antes no lo tocan.
  if (!techo) return e.seguir(m, j, 0, 8 * T, 8 * T);
  if (j.piso && e.sobre(m, j)) return e.despejar(m, j);
  const lejos = !primera.abierta ? 20 * T - 20 : !m.puentes[0].firme && j.x < 36 * T ? 36 * T - 22 : 0;
  if (lejos) { const fila = e.suyos(m).filter((q) => q !== j && q.x < 36 * T && (q.x > j.x || (q.x === j.x && q.id < j.id))).length; return j.x > lejos ? (j.x > lejos + 14 ? hacia(j, lejos) : 0) : e.pasar(m, j, lejos - fila * 14); }
  const cruzaron = e.suyos(m).filter((q) => q.x > 46 * T).sort((p, q) => q.x - p.x);
  if (!ultimo.activo && j.x > 46 * T && !gente.some((q) => pisa(q, ultimo)) && e.toma('ultimo', j, cruzaron)) return e.pasar(m, j, ultimo.x + 4);
  const antes = m.jugadores.filter((q) => q !== j && q !== techo && vivo(q) && (q.x > j.x || (q.x === j.x && q.id < j.id))).length;
  return e.pasar(m, j, ultimo.activo ? 62 * T - antes * 14 : ultimo.x - 16 - antes * 13);
};
