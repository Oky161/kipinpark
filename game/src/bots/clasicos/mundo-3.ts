// "Clásicos", mundo 3: la solución de cada nivel.
import type { Jugador, Mundo } from '../../sim/mundo';
import { hacia, lleva, montar, pasar, pulso } from '../andar';
import { DER, IZQ, SALTAR, T } from '../equipo';
import { alFinal, encimaDe, encimaDeAlguien, escalera, Hace, Memoria, memoria, persona, pies, punta, quieto, Reparto, salta, toma, vivos } from './comun';

type Semilla = Mundo['semillas'][number];
const medio = (c: { x: number; w: number }) => c.x + c.w / 2;
const solido = (m: Mundo, x: number, y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] === '#';
/** Camina hasta `x` y salta solo paredes y compañeros: las semillas las busca cada nivel a su manera. */
function camina(m: Mundo, j: Jugador, x: number, margen = 1): number {
  if (Math.abs(j.x - x) <= margen) return 0;
  const s = j.x < x ? 1 : -1, tapa = vivos(m).find((q) => q !== j && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 17 && q.y < pies(j) && j.y < pies(q));
  // De frente saltarían los dos a la vez y chocarían siempre: salta uno y el otro espera.
  if (tapa && tapa.dir === -s && tapa.id < j.id && Math.floor(m.tick / 90) % 3) return 0;
  return (s > 0 ? DER : IZQ) | (tapa || solido(m, s > 0 ? j.x + j.w + 3 : j.x - 4, pies(j) - 2) || (encimaDeAlguien(m, j) && solido(m, s > 0 ? j.x + j.w + 3 : j.x - 4, j.y + 2)) ? pulso(m, SALTAR) : 0);
}

/** Lo que cada uno fue a buscar. Lo recuerda para no cambiar de idea en el camino. */
const metas = new WeakMap<Memoria, Map<number, Semilla>>();
/** Reparte las semillas: cada uno va a la que le queda más cerca y lejos de las de los demás. A las personas no se les elige: se supone que van a la más cercana. */
function reparte(m: Mundo, r: Reparto, hay: Semilla[], cuesta: (j: Jugador, s: Semilla) => number, separa: number): Map<number, Semilla> {
  const de = memoria(m, r), v = metas.get(de) ?? new Map<number, Semilla>(), van = vivos(m);
  metas.set(de, v);
  for (const [id, s] of v) if (!hay.includes(s) || !van.some((q) => q.id === id)) v.delete(id);
  for (const j of [...van].sort((p, q) => Number(persona(m, r, q)) - Number(persona(m, r, p)) || p.id - q.id)) {
    if (v.has(j.id) && !persona(m, r, j)) continue;
    v.delete(j.id);
    let mejor: Semilla | undefined, vale = Infinity;
    for (const s of hay) {
      let c = cuesta(j, s);
      for (const [id, o] of v) if (id !== j.id && Math.abs(o.x - s.x) < 5 * T && Math.abs(o.y - s.y) < 3 * T) c += separa;
      if (c < vale) { vale = c; mejor = s; }
    }
    if (mejor) v.set(j.id, mejor);
  }
  return v;
}

// ---------- 3-1: juntar todo en dos pisos, y las más altas de a dos ----------
const CENTRO = 18 * T, PISO_ALTO = 5 * T, ALTA = 2 * T;
/** Lados del nivel: por la loma del medio se pasa de uno a otro y de abajo a arriba. */
const lado = (x: number) => (x < CENTRO ? -1 : 1);
/** Va al piso de arriba, del lado `s`, subiendo por la loma. */
function subirA(m: Mundo, j: Jugador, s: number): number {
  const x = medio(j), va = s > 0 ? DER : IZQ;
  if (salta.has(j)) { if (!j.piso) return va; salta.delete(j); }
  if (pies(j) <= 6 * T && j.piso && lado(x) === s && Math.abs(x - CENTRO) >= 8 && Math.abs(x - CENTRO) < 24) {
    if (!(m.tick % 2)) return va;
    salta.add(j);
    return va | SALTAR;
  }
  return camina(m, j, CENTRO - 6 + s * 16);
}
const arribaEn = (j: Jugador) => pies(j) <= PISO_ALTO + 2 && Math.abs(medio(j) - CENTRO) > 1.8 * T;
/** Junta una que está al alcance de un salto. */
function aSemilla(m: Mundo, j: Jugador, s: Semilla): number {
  const x = medio(j), sx = medio(s), alta = s.y < 5 * T, l = lado(sx);
  if (alta && !arribaEn(j) && Math.abs(sx - CENTRO) > 1.5 * T) return subirA(m, j, l);
  if (!alta && (lado(x) !== l || pies(j) <= PISO_ALTO + 2)) return camina(m, j, CENTRO + l * 5 * T - 6);
  // Las del hueco del medio se alcanzan desde lo más alto de la loma.
  if (j.piso && pies(j) > s.y + 50) return camina(m, j, CENTRO + l * 6 - 6);
  const d = sx - x;
  if (j.piso && Math.abs(d) <= 19 && s.y < j.y + 1) return hacia(j, sx - 6) | pulso(m, SALTAR);
  return j.piso ? camina(m, j, sx - 6) : hacia(j, sx - 6);
}
/** De a dos: cada persona con un bot, y los que sobran entre ellos. Da lo mismo visto desde la persona o desde el bot. */
function parejas(m: Mundo, r: Reparto, van: Jugador[]): Jugador[] {
  const v = [...van].sort((p, q) => p.id - q.id), a = v.filter((q) => persona(m, r, q) === persona(m, r, v[0])), b = v.filter((q) => !a.includes(q)), k = Math.min(a.length, b.length);
  return [...a.slice(0, k).flatMap((q, i) => [q, b[i]]), ...a.slice(k), ...b.slice(k)];
}
/** Una persona que se quedó parada lejos de las altas: no cuenta para armar parejas hasta que vuelva a moverse. */
const ausente = (m: Mundo, r: Reparto, q: Jugador, altas: Semilla[]) => quieto(m, q) > 120 && persona(m, r, q) && !encimaDeAlguien(m, q) && !altas.some((s) => Math.abs(medio(s) - medio(q)) < 11);
/** De una pareja mezclada, el bot de la sala o la persona. */
const conSala = (m: Mundo, r: Reparto, dos: Jugador[], bot: boolean) => dos.find((q) => persona(m, r, q) !== bot) ?? dos[bot ? 1 : 0];
/** Los de arriba bajan por el hueco de la derecha; los demás caminan. */
const baja = (m: Mundo, j: Jugador, x: number) => (pies(j) <= 6 * T && medio(j) > CENTRO - 8 ? camina(m, j, CENTRO + T + 2, 0) : camina(m, j, x));
/** En la loma del medio se cruzan los que suben y los que bajan. Si se traban, sigue el que está más arriba y los demás se corren un rato. */
const loma = new WeakMap<Jugador, { desde: number; cede: number }>();
function cedePaso(m: Mundo, j: Jugador): number | null {
  const ahi = (q: Jugador) => Math.abs(medio(q) - CENTRO) < 3.4 * T, v = loma.get(j) ?? { desde: m.tick, cede: 0 };
  loma.set(j, v);
  if (!ahi(j)) v.desde = m.tick;
  if (m.tick - v.desde > 150) {
    const primero = vivos(m).filter(ahi).sort((p, q) => pies(p) - pies(q) || p.id - q.id)[0];
    v.desde = m.tick;
    if (primero !== j) v.cede = m.tick + 110;
  }
  return m.tick < v.cede && pies(j) > PISO_ALTO + 2 ? camina(m, j, CENTRO - 6 + lado(medio(j)) * 6 * T) : null;
}
const monedas: Hace = (m, j, r) => {
  const cede = cedePaso(m, j);
  if (cede !== null) return cede;
  const van = vivos(m);
  if (!m.semillas.length) {
    // La lámpara la busca el que está más cerca; los demás van al portal.
    const cerca = [...van].sort((p, q) => Math.abs(p.x - m.cuna.x) - Math.abs(q.x - m.cuna.x) || p.id - q.id);
    if (m.farol.de < 0 && !m.abierto && toma(m, r, 'luz', cerca) === j.id) return Math.abs(j.x - m.farol.x) > 2 ? camina(m, j, m.farol.x) : pulso(m, SALTAR);
    return pies(j) <= 6 * T || medio(j) < CENTRO + 2 * T ? baja(m, j, CENTRO + 3 * T) : alFinal(m, j);
  }
  const bajas = m.semillas.filter((s) => s.y >= ALTA), metros = (q: Jugador, s: Semilla) => {
    const x = medio(q), sx = medio(s), alto = s.y < 5 * T, mismo = lado(x) === lado(sx) && (Math.abs(sx - CENTRO) < 3 * T || alto === (pies(q) <= PISO_ALTO + 2));
    return mismo ? Math.abs(x - sx) : Math.abs(x - CENTRO) + Math.abs(sx - CENTRO) + 40;
  };
  const meta = reparte(m, r, bajas, metros, 160).get(j.id);
  if (meta) return aSemilla(m, j, meta);
  // Las que quedan van de a dos: uno hace de base, camina con el otro arriba y se para justo debajo.
  const altas = m.semillas.filter((s) => s.y < ALTA), libres = van.filter((q) => persona(m, r, q) || !bajas.length || !metas.get(memoria(m, r))!.has(q.id));
  const orden = parejas(m, r, libres.filter((q) => !ausente(m, r, q, altas))), k = orden.indexOf(j), socio = orden[k ^ 1];
  // El que quedó sin pareja baja y espera cerca del portal, sin estorbar arriba.
  if (!socio) return baja(m, j, CENTRO + 9 * T);
  // Trabajan hasta dos parejas, una de cada lado: con más se cortan el paso. La primera elige; si es una persona, el lado es el que ella pisa.
  const pareja = [j, socio], humano = pareja.find((q) => persona(m, r, q)), guia0 = conSala(m, r, orden.slice(0, 2), false), lados = memoria(m, r).quien;
  if (!lados.has('lado') || arribaEn(guia0)) lados.set('lado', lado(medio(guia0)));
  const suyo = lados.get('lado')! * (k < 2 ? 1 : -1), mia = altas.filter((s) => libres.length < 4 || lado(medio(s)) === suyo);
  if (k > 3 || !mia.length) return baja(m, j, CENTRO + (9 + k) * T);
  // Con una persona, el bot hace de base; si ella se para debajo de una, sube el bot.
  const guia = conSala(m, r, pareja, false), debajo = !!humano && !encimaDe(guia, guia === j ? socio : j) && mia.some((s) => Math.abs(medio(s) - medio(guia)) < 11) && arribaEn(guia) && quieto(m, guia) > 40;
  // Si ya hizo de base una vez, sigue siendo la base.
  if (debajo) lados.set('base', guia.id);
  const base = humano && pareja.some((q) => !persona(m, r, q)) ? (lados.get('base') === guia.id ? guia : conSala(m, r, pareja, true)) : k & 1 ? j : socio, sube = base === j ? socio : j;
  const juntos = encimaDe(sube, base) || (!sube.piso && pies(sube) < base.y + 4 && Math.abs(sube.x - base.x) < 14);
  const ancla = juntos ? base : humano ? guia : sube, s = [...mia].sort((p, q) => metros(ancla, p) - metros(ancla, q))[0], l = lado(medio(s));
  // Con alguien en la cabeza no se puede saltar: para cruzar la loma va cada uno por su lado.
  // Tampoco si alguien está parado en el camino: se baja, lo pasan de a uno y se juntan del otro lado.
  const tapa = van.some((q) => q !== j && q !== socio && pies(q) === pies(base) && quieto(m, q) > 40 && Math.abs(q.x - base.x) < 30 && (q.x - base.x) * (medio(s) - medio(base)) > 0 && Math.abs(medio(s) - medio(base)) > 8);
  if (tapa && arribaEn(base) && lado(medio(base)) === l) return j === base && juntos ? 0 : camina(m, j, medio(s) - 6);
  if (juntos && arribaEn(base)) {
    const listo = Math.abs(medio(base) - medio(s)) < 3;
    if (j === base) return sube.piso ? (l === lado(j.x) ? hacia(j, medio(s) - 6) : l > 0 ? DER : IZQ) : 0;
    return sube.piso ? (listo && base.piso ? pulso(m, SALTAR) : hacia(j, base.x, 3)) : hacia(j, base.x);
  }
  // Se encuentran arriba, debajo de la semilla.
  if (!arribaEn(j) || lado(medio(j)) !== l) return arribaEn(j) ? camina(m, j, CENTRO + l * 3 * T) : subirA(m, j, l);
  if (j === base) return hacia(j, medio(s) - 6, 2);
  return arribaEn(base) && Math.abs(medio(base) - medio(s)) < 6 ? montar(m, j, base) : camina(m, j, medio(s) - 6 + (j.x < base.x ? -26 : 26), 3);
};

// ---------- 3-2: por arriba y por el medio, sumando segundos ----------
const SUELO = 9 * T;
const alto = (j: Jugador) => (SUELO - pies(j)) / T;
/** Al portal por el pasillo de abajo: entre el resorte y la pared queda una casilla libre, y se baja o se salta hasta ahí. */
function alPasillo(m: Mundo, j: Jugador): number {
  if (j.x > 16 * T - 12 && !m.abierto && m.farol.de !== j.id) {
    // Esperan atrás del portal, en fila desde el fondo: quien trae la lámpara encuentra el paso libre.
    const x = m.nivel.mapa[0].length * T - T - 13 - 13 * (vivos(m).filter((q) => q !== j && q.x > 16 * T - 12 && (q.x > j.x || (q.x === j.x && q.id < j.id))).length % 4);
    return j.x < 33 * T ? DER : j.piso && Math.abs(j.x - x) > 3 ? pasar(m, j, x) : 0;
  }
  if (j.x > 16 * T - 12 || j.x < 11 * T) return alFinal(m, j);
  // De a uno: el pasillo es bajo, y con alguien en la cabeza no se entra.
  const ocupada = vivos(m).some((q) => q !== j && q.x > 14 * T + 4 && q.x < 16 * T + 2 && pies(q) > pies(j) + 2);
  if (ocupada && (!j.piso || encimaDeAlguien(m, j))) return hacia(j, 13 * T - 4);
  if (ocupada) return j.x < 13 * T ? 0 : camina(m, j, 13 * T - 4);
  if (!j.piso) return hacia(j, 15 * T + 2, 0);
  if (alto(j) > 0.8 || j.x >= 14.8 * T) return alto(j) > 0.8 ? camina(m, j, 15 * T + 2) : DER;
  return j.x < 13 * T - 4 ? camina(m, j, 13 * T) : DER | pulso(m, SALTAR);
}
const reloj: Hace = (m, j, r) => {
  const h = alto(j), van = vivos(m);
  if (salta.has(j)) { if (!j.piso) return DER; salta.delete(j); }
  // La pantalla es una para todos: el que se adelanta mucho no deja volver a los de atrás.
  if (j.piso && j.x > 20 * T && van.some((q) => q.x < j.x - 310)) return 0;
  const trae = van.find((q) => q.id === m.farol.de), falta = !trae || (trae !== j && trae.x > 14 * T && alto(trae) > 0.8 && alto(trae) < 5);
  if (falta && j.piso && j.x > 33.5 * T && !m.abierto) return 0;
  // La pieza de la izquierda: se sale de la caja y el resorte lo lleva arriba de todo.
  if (j.x < 8 * T && h < 5.9) {
    if (h > 3.5 && h < 4.8 && j.x >= 3 * T - 2) return DER;
    if (j.x > 2 * T) return camina(m, j, T + 2);
    return hacia(j, T + 1);
  }
  // Por arriba.
  if (h > 5.9 && j.x < 10 * T) return j.piso && j.x + j.w > 8 * T - 4 ? DER : camina(m, j, 10 * T);
  if (h > 2.4 && j.x < 13 * T) {
    if (!j.piso || m.nivel.mapa[5][12] === '#') return DER | (j.piso && j.x > 10 * T ? pulso(m, SALTAR) : 0);
    if (solido(m, 12.5 * T, 5.5 * T) || m.bloques.length) return pasar(m, j, 14 * T);
    const gente = van.filter((q) => alto(q) > 2.4 && q.x > 7 * T && q.x < 12 * T + 4), vienen = van.some((q) => q.x < 8 * T);
    return gente.length > 1 || vienen ? escalera(m, j, r, 12 * T - 13, 6 * T, 1, 2, gente) : DER;
  }
  if (h > 4.4 && j.x < 34 * T) return pasar(m, j, 35 * T);
  if (j.x >= 33 * T) return alPasillo(m, j);
  // Por el medio: uno trae la lámpara y vuelve.
  if (h > 1.9 && j.x > 15 * T - 4) return m.farol.de < 0 ? camina(m, j, m.farol.x) : camina(m, j, 15 * T + 2);
  const abajo = van.filter((q) => alto(q) < 2 && q.x >= 8 * T && q.x < 16 * T).sort((p, q) => q.x - p.x || p.id - q.id);
  const suelto = m.botones.find((b) => b.suma && !b.activo && b.y > 8 * T && b.x < 11 * T);
  if (suelto && j.x < 12 * T && abajo[abajo.length - 1] === j) return hacia(j, suelto.x + suelto.w / 2 - 6);
  if (m.farol.de < 0 && j.x < 16 * T) {
    const trepan = van.some((q) => q.x > 13 * T && alto(q) > 0.8 && alto(q) < 5 && q !== j);
    if (!trepan && punta(m, { ...r, espera: r.espera / 4 }, 'luz', abajo) === j.id) return !j.piso && h > 2 ? DER : j.x < 13 * T ? camina(m, j, 14 * T + 2) : hacia(j, 14 * T + 2);
  }
  return alPasillo(m, j);
};

// ---------- 3-4: pisos en escalera ----------
const BORDES = [14 * T, 18 * T, 22 * T, 26 * T], BASE = 12 * T;
const pisos: Hace = (m, j, r) => {
  const van = vivos(m), piso = (q: Jugador) => Math.max(0, Math.min(4, Math.floor((BASE - pies(q) + 2) / (2 * T))));
  if (salta.has(j)) { if (!j.piso) return DER; salta.delete(j); }
  if (j.piso && j.x > 20 * T && van.some((q) => q.x < j.x - 285)) return 0;
  const f = piso(j), sobra = () => (f < 4 && (j.piso || van.some((q) => pies(j) === q.y && Math.abs(q.x - j.x) < 15)) && j.x < BORDES[f] && pies(j) < BASE - 2 * T * f - 2 ? IZQ : j.x > 38 * T ? alFinal(m, j) : camina(m, j, 39 * T));
  if (m.farol.de >= 0 || m.abierto) return m.farol.de === j.id || f || j.x > 14 * T ? sobra() : alFinal(m, j);
  if (f === 4) return camina(m, j, m.farol.x);
  // Con cajas alcanzan dos. Sin cajas queda uno de escalón en cada piso. Los que sobran, y los que ya ayudaron, pisan los botones del suyo.
  // Bajo el piso de arriba no se puede saltar: el que ya entró ahí sigue de largo si los que quedan alcanzan para subir. Si no, vuelve.
  const paso = (q: Jugador) => piso(q) < 4 && q.x > BORDES[piso(q)] - 11;
  let suben = 0;
  for (let k = 0; k < 4; k++) { suben += van.filter((q) => piso(q) === k && !paso(q)).length; if (!m.bloques.length) suben = Math.max(0, suben - 1); }
  const alcanzan = suben > (m.bloques.length ? 1 : 0) || van.some((q) => piso(q) === 4);
  if (paso(j)) return alcanzan ? sobra() : j.piso ? camina(m, j, BORDES[f] - 3 * T) : 0;
  if (!alcanzan && van.some((q) => paso(q) && piso(q) === f && q.x < BORDES[f] + 4 * T)) return camina(m, j, BORDES[f] - 6 * T);
  const orden = van.filter((q) => q.x < 38 * T && !paso(q)).sort((p, q) => piso(q) - piso(p) || (piso(p) ? p.x - q.x : q.x - p.x) || p.id - q.id);
  const borde = BORDES[f], suelo = BASE - 2 * T * f, caja = m.bloques.some((b) => b.x < borde + 4 * T && b.x > borde - 3 * T && b.y + b.h < suelo - 2 && b.y + b.h > suelo - 2 * T - 3);
  if (orden.indexOf(j) >= (m.bloques.length ? 2 : 5 - f)) return sobra();
  // Recién subido: si abajo quedó alguien, le tira la caja.
  const mia = m.bloques.find((b) => f > 0 && Math.abs(b.y + b.h - suelo) < 3 && b.x > BORDES[f - 1] - 17 && b.x < BORDES[f - 1] + 3 * T);
  if (mia && van.some((q) => q !== j && piso(q) === f - 1 && q.x < 20 * T + f * 4 * T)) return j.x > mia.x + 4 && (j.piso || j.x > mia.x + mia.w - 2) ? (j.x < mia.x + mia.w ? DER : IZQ) : DER | (j.piso ? pulso(m, SALTAR) : 0);
  // Todavía lejos: van caminando.
  if (j.x < borde - 6 * T && f === 0) return camina(m, j, borde - 5 * T);
  // La caja que cayó es el escalón.
  const escalon = m.bloques.find((b) => Math.abs(b.y + b.h - suelo) < 3 && b.x < borde && b.x > borde - 3 * T);
  if (escalon) return pies(j) < suelo - T + 2 ? DER | (j.piso && !lleva(m, j) ? pulso(m, SALTAR) : 0) : pasar(m, j, borde + 6);
  const gente = van.filter((q) => piso(q) === f && q.x < borde + T && !paso(q));
  // De frente se empujarían para siempre: le salta por encima.
  if (j.piso && j.x < borde - 32 && gente.some((q) => q.x > j.x && q.x - j.x < 15 && q.x < borde - 32 && quieto(m, q) > 40)) return DER | pulso(m, SALTAR);
  // Una persona parada atrás, sin subirse: se le sube él, y ella lo lleva hasta el borde.
  const base = persona(m, r, j) ? undefined : gente.find((q) => q !== j && persona(m, r, q) && q.x < borde - 20 && q.x > borde - 5 * T && Math.abs(q.x - j.x) < 40 && (q.x < j.x || pies(j) <= q.y + 2) && (quieto(m, q) > 90 || encimaDe(j, q)));
  const intento = memoria(m, r).desde;
  if (base && encimaDe(j, base) && base.x < borde - 34 && quieto(m, base) > 60) intento.set('subido', m.tick);
  // Si no lo lleva, es que ella quiere subir: baja y le hace de base.
  if (base && !encimaDe(base, j) && m.tick - (intento.get('subido') ?? -999) > 480) return encimaDe(j, base) ? (base.x < borde - 34 ? 0 : escalera(m, j, r, borde - 28, suelo, 1, 2, gente)) : montar(m, j, base);
  if (caja && van.some((q) => q !== j && piso(q) === f + 1 && q.x < borde + 5 * T)) return hacia(j, borde - 3 * T);
  if (pies(j) > suelo) return hacia(j, borde - 28);
  if (gente.length > 1 || van.some((q) => piso(q) < f && q.x < borde)) return escalera(m, j, r, borde - 28, suelo, 1, 2, gente);
  return sobra();
};

// ---------- 3-3: todo el piso rebota ----------
const CUBO = 5 * T, LOSA = 3 * T, MITAD = 12.5 * T;
/** Subido a un cubo, espera al del medio para pasar a la plataforma; sin él, se sube al hombro de otro. */
const junta33: Hace = (m, j, r) => {
  const van = vivos(m), x = medio(j), y = pies(j), centro = (c: number) => c * T + 2;
  const altas = m.semillas.filter((s) => s.y < LOSA), sueltas = m.semillas.filter((s) => !altas.includes(s));
  // Al portal, por el costado: desde ahí ya no rebota.
  if (!m.semillas.length) return m.abierto && Math.abs(x - MITAD) < 8 && y > 9.5 * T ? alFinal(m, j) : hacia(j, centro(12), 0);
  const junta = (s: Semilla) => {
    const c = Math.floor(medio(s) / T);
    // Quedó más alto que un cubo y la que busca está debajo: baja por la columna de al lado.
    if (y < CUBO + 6 && s.y > CUBO && solido33(m, medio(s), CUBO + 2)) return hacia(j, centro(x < c * T + 8 ? c - 1 : c + 1), 0);
    // Las de la columna del portal se tocan rebotando al lado: ahí no hay resorte.
    return hacia(j, c === 12 ? centro(12) + (x < MITAD ? -8 : 8) : centro(c), 0);
  };
  // Arriba de las plataformas se barren las dos.
  if (y <= LOSA + 1) {
    const s = altas.filter((a) => lado33(medio(a)) === lado33(x)).sort((p, q) => Math.abs(medio(p) - x) - Math.abs(medio(q) - x))[0];
    if (s) {
      const d = medio(s) < x ? IZQ : DER, borde = solido33(m, d === DER ? j.x + j.w + 2 : j.x - 3, LOSA + 2);
      return d | (j.piso && !borde ? pulso(m, SALTAR) : 0);
    }
  }
  // Los papeles: hasta dos por lado; con los cubos del medio alcanza uno.
  // Los bots van primero: si la persona no quiere subir, igual se junta todo.
  const gente = [...van].sort((p, q) => Number(persona(m, r, p)) - Number(persona(m, r, q)) || p.id - q.id);
  const solos = m.puentes.length > 0, orden = gente, k = orden.indexOf(j), por = solos ? 1 : 2, equipo = Math.floor(k / por);
  const lados = [-1, 1].filter((l) => altas.some((s) => lado33(medio(s)) === l));
  const equipos = Math.floor(van.length / por);
  const antes = !sueltas.length || van.length > 4;
  const l = equipo < 2 && equipo < equipos && antes ? (lados.length > 1 ? (equipo ? 1 : -1) : equipos > 1 && van.length > por ? (equipo === 0 ? lados[0] : undefined) : lados[0]) : undefined;
  if (l !== undefined) return porArriba(m, j, l, solos ? undefined : orden[k ^ 1]);
  if (sueltas.length) {
    const meta = reparte(m, r, sueltas, (q, s) => Math.abs(medio(q) - medio(s)) + (Math.abs(medio(s) - MITAD) < 6 ? 20 : 0), 120).get(j.id);
    if (meta) return junta(meta);
  }
  // Los que esperan no se quedan en los cubos: ahí se arma la escalera.
  return hacia(j, centro(y < CUBO + 8 && Math.abs(x - MITAD) < 2.8 * T ? (x < MITAD ? 11 : 13) : x < MITAD ? 6 : 18));
};
/** Rebotando todos a la vez, dos que se cruzan quedan empujándose en el aire: uno retrocede un poco y el otro pasa por abajo. */
const choque = new WeakMap<Jugador, { x: number; desde: number; hasta: number; k: number }>();
const rebote: Hace = (m, j, r) => {
  const k = junta33(m, j, r), v = choque.get(j) ?? { x: j.x, desde: m.tick, hasta: -1, k: 0 };
  choque.set(j, v);
  if (m.tick < v.hasta) return v.k;
  if (!(k & (DER | IZQ)) || Math.abs(j.x - v.x) > 3) { v.x = j.x; v.desde = m.tick; }
  if (m.tick - v.desde < 60 + (j.id % 4) * 25) return k;
  v.desde = m.tick; v.hasta = m.tick + 24 + (j.id % 3) * 14; v.k = k & DER ? IZQ : DER;
  return v.k;
};
const lado33 = (x: number) => (x < MITAD ? -1 : 1);
const solido33 = (m: Mundo, x: number, y: number) => '#='.includes(m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.');
/** Del cubo de adentro del lado `l` a la plataforma. */
function porArriba(m: Mundo, j: Jugador, l: number, socio?: Jugador): number {
  const y = pies(j), cubo = MITAD + l * 2 * T - 6, adelante = l > 0 ? DER : IZQ;
  const d = (j.x - cubo) * l;
  const sale = sale33.get(j) ?? -99;
  // Decidido el salto, lo sostiene hasta hacer pie más arriba.
  if (m.tick - sale < 60 && y < CUBO + 8) { if (!j.piso) return adelante; if (y === CUBO || (socio && y === socio.y)) { if (m.tick - sale < 14) return adelante | (lleva(m, j) ? 0 : pulso(m, SALTAR)); } }
  const vuela = () => { sale33.set(j, m.tick); return adelante | (lleva(m, j) ? 0 : pulso(m, SALTAR)); };
  // En el cubo del medio: sigue de largo.
  if (j.piso && y < CUBO - 8 && !socio) return vuela();
  const enCubo = (q: Jugador) => q.piso && pies(q) === CUBO && Math.abs(q.x - cubo) < 15;
  if (socio) {
    if (encimaDe(j, socio) && enCubo(socio)) return vuela();
    if (enCubo(j)) {
      const primero = !enCubo(socio) || (j.x - socio.x) * l > 0;
      if (primero) return encimaDe(socio, j) ? 0 : hacia(j, cubo + l * 9);
      return Math.abs(socio.x - cubo - l * 9) < 4 ? montar(m, j, socio) : hacia(j, cubo - l * 6);
    }
    if (!j.piso && enCubo(socio) && y <= socio.y + 1 && Math.abs(j.x - cubo) < 20) return hacia(j, socio.x, 0);
    // Se pasó al otro cubo y su compañero le tapa la vuelta: baja por afuera.
    if (y < CUBO + 8 && enCubo(socio) && (j.x - socio.x) * l > 0 && !encimaDe(j, socio)) return hacia(j, MITAD + l * 5 * T - 6, 0);
    if (!j.piso && enCubo(socio) && y < CUBO + 2 && Math.abs(j.x - cubo) < 20) return hacia(j, (socio.x - cubo) * l > 4 ? cubo - l * 5 : socio.x);
  } else if (enCubo(j)) {
    if (d < 5) return adelante;
    // Sale un poco antes de que aparezca, o recién aparecido: tiene que durar hasta que salte de nuevo.
    const p = m.puentes.find((q) => lado33(q.x + 8) === l)!, fase = m.tick % (p.prendido + p.apagado) - p.apagado;
    return fase > -15 && fase < 12 ? vuela() : 0;
  }
  // Rebota en la columna de al lado y se corre al cubo cuando ya está más alto.
  const espera = MITAD + l * T - 6;
  if (!j.piso && y < CUBO - 1 && Math.abs(j.x - espera) < 18) return hacia(j, cubo, 2);
  return hacia(j, espera, 0);
}
/** Cuándo saltó cada uno hacia la plataforma. */
const sale33 = new WeakMap<Jugador, number>();

/** Por nivel, 'clasico-3-1' a 'clasico-3-4'. */
export const MUNDO_3: Record<string, Hace> = { 'clasico-3-1': monedas, 'clasico-3-2': reloj, 'clasico-3-3': rebote, 'clasico-3-4': pisos };
