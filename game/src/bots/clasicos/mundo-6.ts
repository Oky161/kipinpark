// "Clásicos", mundo 6: la solución de cada nivel.
import { GRAVEDAD, SALTO } from '../../sim/constantes';
import type { Jugador, Mundo } from '../../sim/mundo';
import { hacia, lleva, montar, pasar, pulso } from '../andar';
import { DER, IZQ, SALTAR, T } from '../equipo';
import { busca, alFinal, Bloque, encimaDe, enFila, enLift, entrar, Hace, hace, Lift, persona, pies, quieto, Reparto, salta, sobre, sube, subirse, toma, vivos } from './comun';

/** Pasos que faltan para que los pies bajen hasta `y`; `null` si no llegan a esa altura. `vy`: con la que va, o la de un salto. */
const cae = (j: Jugador, y: number, vy = j.vy): number | null => {
  const d = vy * vy + 2 * GRAVEDAD * (y - pies(j));
  return d < 0 ? null : (Math.sqrt(d) - vy) / GRAVEDAD;
};
const antes = (q: Jugador, j: Jugador) => q !== j && (q.x > j.x || (q.x === j.x && q.id < j.id));

/** Ya están todos y llegó arriba: empieza la salida, y sigue mientras se alcance la repisa. */
const salen = new WeakSet<Lift>();

// ---------- 6-1: las cajas chicas se tiran sobre la grande, que alguien lleva por abajo ----------
const SUELO = 11 * T, MURO = 17 * T, CIMA = 8 * T, PAREDON = 42 * T;
/** Las tres plataformas, y desde dónde se caen sus cajas. */
const PISOS = [{ x: 22 * T, fin: 27 * T, y: 8 * T }, { x: 29 * T, fin: 34 * T, y: 7 * T }, { x: 36 * T, fin: 39 * T, y: 5 * T }];
/** De abajo hacia arriba: si conviene tirarla con impulso o despacito, y a cuánto del borde de su plataforma tiene que estar la base. */
const TIRO = [{ fuerte: false, base: 4 }, { fuerte: true, base: 4 }, { fuerte: false, base: 12 }, { fuerte: true, base: 12 }, { fuerte: true, base: 11 }];
/** Cuánto más allá del borde cae una caja desde `y` hasta `hasta`, con todo el impulso. Despacito, casi derecha. */
const vuela = (y: number, hasta: number) => Math.floor(Math.sqrt(2 * Math.max(0, hasta - y) / GRAVEDAD) / 2) - 1;
/** Cayeron con una caja todavía por tirar. */
const vuelve = new WeakSet<Jugador>();
/** Las cajas apiladas arriba de `base`, con ella primero. */
function torre(m: Mundo, base: Bloque): Bloque[] {
  const hay = [base];
  for (;;) {
    const b = hay[hay.length - 1], q = m.bloques.find((o) => o !== b && o.y + o.h === b.y && sobre(b, o));
    if (!q) return hay;
    hay.push(q);
  }
}
/** En las plataformas salta las cajas que no le toca tirar ahora. */
const primero: Hace = (m, j, r) => {
  const pide = tirar(m, j, r), s = pide & DER ? 1 : pide & IZQ ? -1 : 0;
  if (!s || !j.piso || (pies(j) > CIMA && j.x < MURO)) return pide;
  const sig = m.bloques.filter((b) => b.h === 15 && b.y + b.h <= CIMA && PISOS.some((p) => b.y + b.h === p.y && b.x < p.fin)).sort((a, b) => b.w - a.w)[0];
  const b = m.bloques.find((q) => q.y + q.h === pies(j) && (pies(j) === CIMA && j.x < 20 * T || PISOS.some((p) => pies(j) === p.y && q.x > p.x - q.w && q.x < p.fin)) && (s > 0 ? q.x - j.x - j.w > -1 && q.x - j.x - j.w < 7 : j.x - q.x - q.w > -1 && j.x - q.x - q.w < 7));
  const tapa = vivos(m).find((q) => q !== j && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < j.w + 5 && q.y < pies(j) && j.y < pies(q) && !lleva(m, q));
  // Si dos se cruzan, salta el que va a la derecha y el otro espera.
  if (tapa && !tapa.piso && s > 0) return 0;
  if (tapa) return s < 0 && m.tick % 90 > 30 ? 0 : pide | pulso(m, SALTAR);
  return b && !(s > 0 && b === sig && b.de === j.id) && !(b.w === 12 && b.h === 12) ? pide | pulso(m, SALTAR) : pide;
};
const tirar: Hace = (m, j, r) => {
  const caja = (w: number, h = 15) => m.bloques.find((b) => b.w === w && b.h === h)!, van = vivos(m), a = caja(24, 14), b = caja(12, 12), base = caja(22, 14);
  const afuera = (q: Jugador) => q.x > MURO + 2 || (pies(q) <= CIMA && q.x > MURO - 11);
  if (salta.has(j)) { if (!j.piso) return DER; salta.delete(j); }
  const apilada = b.y + b.h === a.y;
  const orden = [caja(18), caja(16), caja(14), caja(11), caja(8)], pila = torre(m, base), falta = orden.filter((c) => !pila.includes(c)), sig = falta[0];
  const suya = (q: Jugador) => falta.find((c) => c.de === q.id), donde = (c: Bloque) => PISOS[orden.indexOf(c) >> 1];
  /** A quién le toca pasar la pared: a quien lleva la base, a quien tira la próxima y al que le sigue. Los demás esperan, y así no se amontonan arriba. */
  const cruza = (q: Jugador) => { const c = suya(q); return q.id === base.de || (c ? falta.indexOf(c) < 2 : base.x >= PISOS[0].fin - 20); };
  if (!apilada && b.y < CIMA) {
    // La primera subida, desde una cabeza arriba de la caja.
    const trepa = van.find((q) => q.id === b.de), pie = van.find((q) => q.id === a.de), contra = a.x + a.w >= MURO;
    // Quien quedó arriba de otros se baja para atrás: si no, los dos que faltan no pueden saltarlos.
    if (j !== trepa && j !== pie && j.piso && !afuera(j) && van.some((q) => encimaDe(j, q)) && [trepa, pie].some((q) => q && !afuera(q) && (q.x < j.x || encimaDe(j, q)))) return IZQ;
    // Los demás se adelantan un poco y no siguen hasta que pasó el que sube primero.
    if (j !== trepa && j !== pie && trepa && trepa.x < j.x) return contra ? (j.x > a.x - 50 ? IZQ : 0) : j.x < 110 ? DER : 0;
    if (j === trepa && afuera(j)) return j.x >= b.x + b.w - 1 && pies(j) > b.y ? (j.piso ? IZQ : 0) : pies(j) <= b.y && j.piso ? DER : pasar(m, j, b.x + b.w + 3);
    // Saltó de más y quedó arriba de la caja: se baja para el lado de donde la empuja.
    if (j === pie && !contra && j.piso && pies(j) === a.y && sobre(j, a)) return IZQ;
    if (!contra) return j === pie ? (j.x + j.w < a.x - 2 || j.x > a.x - 4 ? pasar(m, j, a.x - j.w) : DER) : enFila(m, j, a.x - 44);
    if (j === trepa) {
      if (pie && encimaDe(j, pie) && pies(pie) === a.y) { if (m.tick % 2) return DER; salta.add(j); return DER | SALTAR; }
      if (!j.piso && pies(j) < a.y && pie && pies(pie) === a.y) return hacia(j, pie.x + 3);
      if (pies(j) === a.y && j.piso) return j.x < MURO - j.w ? DER : pie && pie.piso && pies(pie) === a.y ? pulso(m, SALTAR) : 0;
      return pasar(m, j, MURO - j.w);
    }
    // Le está por caer en la cabeza: se queda.
    if (j === pie && trepa && j.piso && pies(j) === a.y && pies(trepa) < a.y && Math.abs(trepa.x - j.x) < 14) return 0;
    if (j === pie && trepa && !afuera(trepa) && pies(trepa) <= a.y && trepa.x > a.x) return j.x + j.w >= trepa.x && pies(j) === a.y ? 0 : j.piso && pies(j) === a.y ? DER : j.x < a.x - 14 || !j.piso ? pasar(m, j, a.x - 9) : pulso(m, SALTAR | DER);
    return enFila(m, j, a.x - (j === pie ? 14 : 44));
  }
  if (!afuera(j)) {
    if (!apilada) return j.x > a.x - 30 && pies(j) > CIMA ? IZQ : 0;
    // Quien ya no tiene nada que tirar cruza cuando la base dejó lugar.
    if (pies(j) === SUELO && !cruza(j)) return enFila(m, j, a.x - 44);
    const fila = van.filter((q) => !afuera(q) && pies(q) === SUELO && antes(q, j) && cruza(q));
    if (pies(j) === b.y && j.piso) return DER | pulso(m, SALTAR);
    if (pies(j) < b.y) return DER;
    return pies(j) === SUELO && fila.length && !(fila.every((q) => persona(m, r, q)) && hace(m, r, 'sube', 120)) ? enFila(m, j, a.x - 14) : escalones(m, j, [a, b]);
  }
  // Ya del otro lado: cada uno a su caja.
  const c = suya(j);
  if (pies(j) <= 4 * T && j.x > PAREDON - 11) {
    // Quien trae la lámpara sigue en la torre: nadie vuelve a buscarlo, le hacen lugar.
    const luz = van.find((q) => q.id === m.farol.de);
    if (luz && luz !== j && luz.x < PAREDON - 2 && !m.abierto) {
      // Si no entran todos, el último se sube a otro: el borde queda libre para que caiga.
      const lugar = 47 * T - 13 - 13 * van.filter((q) => pies(q) === 4 * T && antes(q, j)).length, otro = van.find((q) => q !== j && pies(q) === 4 * T && q.x > PAREDON + 13 && !lleva(m, q) && !encimaDe(j, q));
      if (pies(j) < 4 * T && j.piso) return 0;
      return lugar < PAREDON + 14 && otro ? montar(m, j, otro) : hacia(j, Math.max(PAREDON + 2, lugar));
    }
    return alFinal(m, j);
  }
  if (!falta.length && base.x + base.w >= PAREDON) {
    if (pies(j) === pila[5].y && j.piso) return DER | pulso(m, SALTAR);
    if (pies(j) < pila[5].y && j.x > base.x - 40) return DER;
    // Subido a una cabeza al pie de la torre, sigue desde ahí: abajo suyo no pueden saltar.
    if (pies(j) < SUELO && (j.x > base.x - 14 || (j.piso && j.x > base.x - 40 && van.some((q) => encimaDe(j, q))))) return escalones(m, j, pila);
    const fila = van.filter((q) => pies(q) === SUELO && antes(q, j));
    if (j.x < PISOS[2].fin && pies(j) <= PISOS[2].y) return DER;
    return fila.length && !(fila.every((q) => persona(m, r, q)) && hace(m, r, 'torre', 120)) ? enFila(m, j, base.x - 14) : escalones(m, j, pila);
  }
  if (j.id === base.de && pies(j) >= CIMA) {
    if (pies(j) < SUELO && j.x < PISOS[0].x + 4) return DER;
    if (j.x + j.w < base.x - 2) return pasar(m, j, base.x - j.w);
    if (j.x > base.x - 11) return pasar(m, j, base.x - j.w - 4);
    // Un poco antes del borde, así las cajas asoman y el paredón las empareja: del otro lado quedan los escalones. No se corre hasta que esté arriba el que la tira.
    const suyo = sig && van.find((q) => q.id === sig.de), listo = !sig || !suyo || (suyo.piso && pies(suyo) <= donde(sig).y && suyo.x > donde(sig).x - 12);
    const hasta = sig ? donde(sig).fin - TIRO[orden.indexOf(sig)].base : 1e6;
    // Si la última cayó más adelante que de costumbre, frena antes: la que sigue tiene que llegar a apoyarse.
    const punta = pila[pila.length - 1], llega = sig ? donde(sig).fin + vuela(donde(sig).y, punta.y) - 1 : 1e6;
    return listo && base.x < hasta && punta.x < llega && !van.some((q) => pila.some((c) => pies(q) === c.y && sobre(q, c))) ? DER : 0;
  }
  if (c) {
    const p = donde(c), k = PISOS.indexOf(p);
    if (pies(j) <= p.y && j.x > p.x - 11 && j.x < p.fin) {
      const punta = pila[pila.length - 1], lejos = vuela(p.y, punta.y);
      // Tiene que quedar corrida para la derecha de la de abajo, y bien apoyada. Si como conviene no va, de la otra manera.
      const queda = (fuerte: boolean) => { const x = p.fin + (fuerte ? lejos : 0) - punta.x; return x >= 1 && x <= punta.w - 4; };
      const como = TIRO[orden.indexOf(c)].fuerte, fuerte = queda(como) ? como : !como, va = c === sig && queda(fuerte) && (r.sala ? hace(m, r, `tira${c.w}`, 25) : true);
      // Parado en la cabeza de alguien no lo deja saltar: se corre.
      if (c !== sig && j.piso && van.some((q) => q !== j && encimaDe(j, q))) return IZQ;
      if (j.x > c.x - j.w + 1) return pasar(m, j, c.x - j.w - 3);
      // Ya cae: si la sigue empujando en el aire, se pasa de largo.
      if (c.cae || c.y + c.h > p.y) return 0;
      if (pies(j) < p.y && j.x + j.w > c.x - 20) return hacia(j, c.x - j.w - 3);
      // Despacito: cerca del borde, de a empujoncitos.
      if (va && !fuerte && c.x > p.fin - 14 && Math.abs(c.va ?? 0) > 0.1) return 0;
      return va ? DER : j.x < c.x - j.w - 2 ? DER : 0;
    }
    // Cada uno espera una plataforma antes, así no se amontonan donde se está tirando.
    const aguarda = k === 2 && pila.length < 5 ? (pila.length < 3 ? 0 : 1) : k === 2 && van.some((q) => q !== j && !suya(q) && pies(q) <= PISOS[1].y && q.x > PISOS[1].x - 14 && q.x < PISOS[1].fin) ? 1 : k === 1 && pila.length < 3 ? 0 : -1;
    if (aguarda === 0 && pies(j) <= CIMA && j.x < PISOS[0].x) return pasar(m, j, 20 * T - 16 - 14 * (orden.indexOf(c) - 2));
    // Para esperar se baja de la cabeza del otro, que si no queda clavado.
    const abajo = j.piso && van.find((q) => q !== j && encimaDe(j, q));
    if (aguarda === 1 && abajo && pies(j) < CIMA && j.x > PISOS[0].x - 6 && j.x < PISOS[0].fin) return abajo.x > PISOS[0].x + 12 ? IZQ : DER;
    if (aguarda === 1 && pies(j) <= PISOS[0].y && j.x > PISOS[0].x - 6) return pasar(m, j, PISOS[0].x + 12);
    // Se cayó: vuelve por los escalones de la primera pared.
    if (j.piso) { if (pies(j) > CIMA) vuelve.add(j); else vuelve.delete(j); } else if (vuelve.has(j)) return IZQ;
    // En la segunda plataforma espera antes de las cajas que falta tirar, y no las pasa de largo.
    const retiro = m.bloques.some((q) => q !== c && q.y + q.h === PISOS[1].y && q.x < PISOS[1].fin && q.x > PISOS[1].x) ? 76 : 30;
    if (!j.piso && k === 2 && pila.length < 5 && j.x > PISOS[1].x - 10 && pies(j) < CIMA) return hacia(j, PISOS[1].fin - retiro);
    // Ya saltó desde la punta de la torre: sigue de largo hasta la última plataforma.
    if (!j.piso) return k === 2 && pila.length === 5 && j.x > PISOS[1].fin - 40 && !(j.x > pila[4].x + pila[4].w - 6 && pies(j) < pila[4].y) ? hacia(j, pila[4].x - 1) : DER;
    // Cayó sobre unas cabezas, al lado de la primera plataforma: de ahí llega de un salto.
    if (pies(j) > CIMA && pies(j) < CIMA + 22 && j.x >= PISOS[0].fin && !lleva(m, j)) return IZQ | pulso(m, SALTAR);
    // Con alguien encima no salta la pared: se baja del escalón y lo deja ahí.
    if (pies(j) > CIMA) return lleva(m, j) && pies(j) < SUELO && j.x > 20 * T ? DER : pasar(m, j, 19 * T);
    if (j.x < 20 * T) return DER | (j.x + j.w >= 20 * T - 2 ? pulso(m, SALTAR) : 0);
    const borde = PISOS.find((q) => j.x < q.fin && pies(j) === q.y)?.fin;
    // Arriba de otro, contra una plataforma: salta desde la cabeza.
    if (abajo && !borde && !lleva(m, j)) return DER | pulso(m, SALTAR);
    // De a uno: si otro está en pleno salto al lado, chocan y caen los dos.
    if (borde && j.x > borde - 30 && van.some((q) => q !== j && !q.piso && pies(q) < pies(j) + 14 && q.x > j.x - 24 && q.x < borde + 30)) return 0;
    if (k < 2) return DER | (borde && j.x > borde - 4 ? pulso(m, SALTAR) : 0);
    // A la última se llega por la torre, y de paso agarra la lámpara.
    const punta = pila[pila.length - 1];
    if (pies(j) === punta.y) { if (j.x < punta.x + punta.w - 5 || m.tick % 2) return DER; salta.add(j); return DER | SALTAR; }
    if (borde === PISOS[1].fin) return pila.length < 5 || Math.abs(punta.x - borde) > 14 ? pasar(m, j, borde - retiro) : DER | (j.x > borde - 16 ? pulso(m, SALTAR) : 0);
    return DER | (borde && j.x > borde - 4 ? pulso(m, SALTAR) : 0);
  }
  // Si alguien que se cayó está volviendo por los escalones, le deja libre el paso: encima de su cabeza no lo dejaría saltar.
  if (pies(j) < SUELO && j.x > MURO - 4 && j.x < PISOS[0].x && van.some((q) => q !== j && vuelve.has(q) && pies(q) > CIMA && q.x > 19 * T - 4 && q.x < PISOS[0].x + 14)) return pasar(m, j, 18 * T);
  // Hasta que esté abajo quien lleva la base, espera arriba: ahí no hay lugar para todos.
  const guia = van.find((q) => q.id === base.de);
  if (guia && guia !== j && pies(guia) < SUELO && base.x < PISOS[0].fin - 20 && pies(j) <= CIMA && j.x < PISOS[0].x) { const q = j.piso && van.find((o) => o !== j && encimaDe(j, o)); return q ? (q.x < 18 * T + 6 ? DER : IZQ) : pasar(m, j, 18 * T); }
  // Sin nada que tirar: baja y espera detrás de la torre.
  if (pies(j) <= CIMA) return j.x < PISOS[0].x - 14 ? DER : IZQ;
  if (pies(j) < SUELO && j.x < PISOS[0].x) return DER;
  // Arriba de otro que quiere volver se baja para adelante; y de quien lleva la base, para atrás.
  if (j.piso && pies(j) > CIMA && j.x + j.w < base.x && van.some((q) => encimaDe(j, q))) return van.some((q) => vuelve.has(q) && encimaDe(j, q)) ? DER : IZQ;
  return !j.piso ? 0 : enFila(m, j, Math.max(PISOS[0].x + 2, base.x - 44));
};

// ---------- 6-2: ocho tablas, cada una de alguien, que asoman como escalones ----------
/** Sube por lo que asoma de cada caja, sin empujarla: contra ella salta derecho y recién en el aire avanza. `pila`, de abajo hacia arriba. */
function escalones(m: Mundo, j: Jugador, pila: Bloque[]): number {
  const falta = pila.find((b) => b.y < pies(j) - 1);
  if (!falta) return 0;
  const d = falta.x - j.x - j.w;
  if (!j.piso) return d > 0 || pies(j) <= falta.y + 1 ? DER : 0;
  if (d > 0) return d > 14 ? pasar(m, j, falta.x - j.w) : DER;
  if (d < 0) return IZQ;
  // El que va adelante, dos escalones más arriba: si no, choca contra sus pies.
  return lleva(m, j) || vivos(m).some((q) => q !== j && pies(q) < pies(j) && pies(q) > pies(j) - 40 && q.x > j.x - 13 && q.x < j.x + 26) ? 0 : pulso(m, SALTAR);
}
const segundo: Hace = (m, j, r) => {
  const van = vivos(m), a = m.ascensores[0], alto = 7 * T, fosa = 21 * T, orilla = 27 * T, salieron = van.every((q) => q.x > a.x + a.w - 4 && (pies(q) <= alto || q.x > orilla));
  // Bajaba a buscar a alguien: sigue hasta caer.
  if (busca.has(j)) { if (pies(j) > alto + 12 || !van.some((q) => pies(q) > alto + 12 && q.x < fosa)) busca.delete(j); else if (j.x < fosa) return hacia(j, a.x + 30); }
  if (!salieron && j.x < fosa - 4) {
    // Mientras falte alguien, espera en el bloque: después vienen las púas.
    if (pies(j) <= alto && j.x > a.x + a.w - 6) { const k = entrar(m, j, a, alto, r); return k & DER && j.x > fosa - 16 && j.x < fosa - 4 ? hacia(j, fosa - 14) : k; }
    if (a.y === a.tope && a.hay >= a.pide) salen.add(a); else if (a.y > a.tope + 10) salen.delete(a);
    // Queda un poco más abajo que el bloque: se sale saltando.
    if (salen.has(a) && sobre(j, a) && pies(j) <= a.y) return DER | (j.x + j.w > a.x + a.w - 14 && !lleva(m, j) ? pulso(m, SALTAR) : 0);
    // Lleno, y desde el piso no se llega a una cabeza: el de más a la izquierda se sube a otro y deja su lugar.
    const cubierta = van.filter((q) => q.piso && pies(q) === a.y && sobre(q, a)).sort((p, q) => p.x - q.x), libre = cubierta.slice(1).find((q) => !lleva(m, q));
    if (cubierta[0] === j && libre && j.x - a.x < 11 && !lleva(m, j) && van.some((q) => !enLift(m, q, a))) { sube.add(j); return montar(m, j, libre); }
    // Lleno en los dos pisos, y al que falta no le da el salto: el primero de arriba se sube a otro, y así el de abajo puede dejarle su lugar.
    const falta = van.filter((q) => q.piso && pies(q) > a.base + 8 && quieto(m, q) > 40 && !enLift(m, q, a)).length > 0;
    if (a.y === a.base && cubierta.length > 2 && cubierta[0].x < a.x + 2 && cubierta.every((q) => lleva(m, q)) && falta) {
      const altos = van.filter((q) => q.piso && pies(q) === a.y - j.h && sobre(q, a)).sort((p, q) => p.x - q.x);
      if (altos[0] === j && altos[1] && !lleva(m, j) && !lleva(m, altos[1])) return montar(m, j, altos[1]);
    }
    // Los de arriba se corren a la derecha: así queda lugar para otro.
    if (j.piso && a.y === a.base && pies(j) === a.y - j.h) return Math.min(a.x + a.w - 13, ...van.filter((q) => q !== j && pies(q) === pies(j) && q.x > j.x).map((q) => q.x - 13)) - j.x >= 1 ? DER : 0;
    // Caminando se mete abajo, y con gente encima desde ahí no salta.
    if (j.piso && pies(j) > a.base && j.x + j.w > a.x - 1 && van.some((q) => pies(q) <= a.y && sobre(q, { x: j.x - 2, w: j.w + 14 }))) return IZQ;
    // Queda una puntita y ninguna cabeza libre: entra asomado para afuera.
    const punta = cubierta.length ? cubierta[0].x - 13 : a.x;
    if (cubierta.length > 2 && !enLift(m, j, a) && a.y >= a.base - 1 && cubierta.every((q) => lleva(m, q)) && punta + j.w > a.x + 1 && punta < a.x) return j.piso ? (Math.abs(j.x - a.x + 14) > 2 ? pasar(m, j, a.x - 14) : pulso(m, SALTAR)) : hacia(j, punta, 0);
    return subirse(m, j, a, a.x - 20);
  }
  const pila = [...m.bloques].sort((p, q) => q.y - p.y), pared = 59 * T;
  // Las púas, de a uno: salta del borde, y recién cuando adelante quedó libre.
  if (j.x < orilla + 4) {
    const borde = j.x < fosa ? fosa : 25 * T;
    // Venía saltando por arriba de otros: si no llega al otro lado, cae antes del borde.
    if (!j.piso) return j.x + j.w < borde + 2 && j.x + j.w + (cae(j, alto) ?? 0) < borde + 2 * T + 2 ? hacia(j, borde - 14) : DER;
    const d = borde - j.x - j.w, delante = van.filter((q) => q.x > j.x && q !== j && q.x < orilla + 20);
    if (d >= 0 && j.x < orilla - 12) return delante.some((q) => q.x < j.x + 15 && Math.abs(pies(q) - pies(j)) < 14) ? 0 : DER;
    if (j.x > orilla - 12) return DER;
    return lleva(m, j) || delante.some((q) => q.x < borde + 52 && q.x > j.x + 3 && !(q.piso && q.x < borde && pies(q) > pies(j))) ? 0 : DER | pulso(m, SALTAR);
  }
  if (j.x > pared - 4 && pies(j) <= 4 * T) return alFinal(m, j);
  const [base] = pila, luz = m.jugadores.find((q) => q.id === m.farol.de), lista = pila[6].x + pila[6].w >= pared - 1, arriba = pies(j) < base.y;
  const cruzaron = van.every((q) => q.x > orilla);
  if (!lista) {
    // La lámpara queda sobre la pila antes de correrla.
    if (!luz && toma(m, r, 'luz', van.filter((q) => q.id !== base.de && q.x > orilla).sort((p, q) => q.x - p.x || p.id - q.id)) === j.id) {
      return escalones(m, j, pila);
    }
    if (arriba && j.x > base.x - 40) return pies(j) <= pila[7].y ? hacia(j, pila[7].x + 15) : j.id === m.farol.de ? escalones(m, j, pila) : IZQ;
    if (j.id === base.de && luz && cruzaron) {
      const listo = !van.some((q) => q !== j && pies(q) > pila[7].y && pies(q) < base.y && sobre(q, { x: base.x - 12, w: 80 }));
      return j.x + j.w < base.x - 2 ? pasar(m, j, base.x - j.w) : listo ? DER : 0;
    }
    // Encima del que tiene que empujar no se queda: así no salta.
    if (j.piso && van.some((q) => q.id === base.de && encimaDe(j, q))) return IZQ;
    return enFila(m, j, base.x - 44);
  }
  if (arriba) return pies(j) <= pila[7].y ? DER : escalones(m, j, pila);
  // Subido a una cabeza, ya tiene medio escalón hecho.
  if (j.piso && pies(j) < SUELO) return escalones(m, j, pila);
  // De a uno, primero el que está más cerca.
  const fila = van.filter((q) => pies(q) > base.y && antes(q, j));
  return fila.length && !(fila.every((q) => persona(m, r, q)) && hace(m, r, 'sube', 120)) ? enFila(m, j, base.x - 14) : escalones(m, j, pila);
};

// ---------- 6-3: tres ascensores que piden a todos y no llegan a la altura del bloque ----------
const REPISA = 8 * T, ADELANTE = 22;
/** Ya salió por la derecha, o está más adelante todavía. */
const paso = (q: Jugador, a: Lift) => q.x > a.x + a.w && (pies(q) <= a.tope || q.x > a.x + a.w + 3 * T);
/** Dónde empieza el bloque que sigue a cada ascensor. */
const bloque = (a: Lift) => [17, 26, 36].map((c) => c * T).find((x) => x >= a.x + a.w)!;
/** Vuelve a buscar a los que quedaron: salta el hueco para atrás. */
const regresa = new WeakSet<Jugador>();
const tercero: Hace = (m, j, r) => {
  const van = vivos(m), lifts = [...m.ascensores].sort((p, q) => p.x - q.x), falta = m.jugadores.some((q) => q.muerto),
    // Si uno se cayó, los demás siguen con lo suyo mientras vuelve; lo único que no hacen es irse por la salida.
    a = lifts.find((l) => van.some((q) => !paso(q, l) || (!q.piso && q.x < bloque(l) + 14))) ?? (falta ? lifts[lifts.length - 1] : undefined);
  if (!a) return alFinal(m, j);
  const borde = a.x + a.w, otra = bloque(a);
  if (j.piso) salta.delete(j); else if (salta.has(j)) return j.x < otra + 30 ? DER : 0;
  if (a.y === a.tope && a.hay >= a.pide) salen.add(a);
  else if (a.y > a.tope + 14 || !van.some((q) => sobre(q, a))) salen.delete(a);
  if (paso(j, a)) {
    const quedo = !salen.has(a) && !falta && van.some((q) => !paso(q, a) && q.piso && !salta.has(q)), sigue = lifts[lifts.indexOf(a) + 1];
    // Con muchos no hay lugar para todos en el bloque: los primeros bajan al ascensor que sigue. Si falta alguien, de ahí no se vuelve: se tiran y aparecen atrás.
    if (sigue && j.x > sigue.x - 14) {
      if (quedo && j.piso && hace(m, r, 'tirarse', 60)) return IZQ;
      if (!j.piso && pies(j) >= sigue.y) return IZQ;
      const lado = van.filter((q) => antes(q, j) && sobre(q, sigue)).length;
      return j.x < sigue.x + sigue.w - 13 - 13 * lado ? DER : 0;
    }
    if (!j.piso) return regresa.has(j) ? IZQ : sigue && j.x > otra + 62 ? DER : 0;
    regresa.delete(j);
    // Falta alguien y ya no llega: el ascensor los necesita a todos.
    if (quedo && hace(m, r, 'vuelve', r.espera / 3 + 20)) {
      // De a uno, primero el de más atrás y el de más arriba.
      if (lleva(m, j) || van.some((q) => q !== j && regresa.has(q) && !q.piso && paso(q, a))) return 0;
      if (j.x > otra + 2) return van.some((q) => q.piso && pies(q) === pies(j) && q.x < j.x && q.x > j.x - 15) ? 0 : IZQ;
      regresa.add(j);
      return pulso(m, IZQ | SALTAR);
    }
    // Contra el pozo que sigue: donde caen los que faltan queda libre.
    const delante = van.filter((q) => antes(q, j) && pies(q) === pies(j) && q.x > otra - j.w && q.x < otra + 5 * T).sort((p, q) => p.x - q.x), n = delante.length;
    if (sigue && van.length > 4 && !quedo && !falta && !n && van.filter((q) => q.x > sigue.x - 14).length < 3) return DER;
    // En el último bloque, los que no entran se suben.
    const libre = !sigue && n >= 5 && pies(j) === REPISA && delante.find((q) => !lleva(m, q) && q.x > j.x);
    if (libre) return montar(m, j, libre) & ~IZQ;
    return j.x < Math.max(otra + 4, otra + (sigue ? 50 : 64) - 13 * n) - 1 ? DER : 0;
  }
  const abajo = van.filter((q) => q !== j && q.piso && pies(q) === a.y && sobre(q, a));
  if (enLift(m, j, a) && j.piso) {
    if (salen.has(a)) {
      // Con lugar arriba y adelante: si choca con otro en el aire, se queda corto.
      if (lleva(m, j) || van.some((q) => q !== j && !q.piso && q.x > j.x - 13 && q.x < j.x + ADELANTE && pies(q) > j.y - 30)) return 0;
      const t = cae(j, REPISA, -SALTO);
      if (!(t !== null && j.x + j.w + t - 10 > otra) && j.x < borde - 3 || !(m.tick % 2)) return DER;
      salta.add(j);
      return DER | SALTAR;
    }
    // Si la columna de al lado es más baja, se pasa: una torre alta no sale a tiempo.
    if (pies(j) < a.y && !lleva(m, j)) for (const s of [-1, 1]) {
      const col = abajo.find((q) => (q.x - j.x) * s > 6 && (q.x - j.x) * s < 19);
      if (col && Math.min(...van.filter((q) => q !== j && Math.abs(q.x - col.x) < 8 && enLift(m, q, a)).map((q) => q.y)) > pies(j) + 2) return s < 0 ? IZQ : DER;
    }
    // Se junta contra la derecha, al lado de los de su altura, y así entran más.
    const nivel = van.filter((q) => q !== j && q.piso && pies(q) === pies(j) && q.x > j.x && sobre(q, a)), tope = Math.min(borde - 12, ...nivel.map((q) => q.x - 13));
    if (pies(j) < a.y && abajo.length < 3) return Math.min(...abajo.map((q) => q.x)) - a.x > 8 && !nivel.length ? IZQ : 0;
    return tope - j.x > 1 ? DER : j.x > borde - 12 ? IZQ : 0;
  }
  // Se deja caer sobre el ascensor y suelta antes de pasarse.
  if (!j.piso && j.x + j.w > a.x - T) {
    if (j.x > borde - 12) return IZQ;
    return j.x < (abajo.length < 3 ? Math.min(borde, ...abajo.map((q) => q.x)) - 13 : a.x + 14) ? DER : 0;
  }
  const orilla = a.x - T, fila = van.filter((q) => antes(q, j) && !paso(q, a) && !enLift(m, q, a) && !encimaDe(j, q));
  // De a uno, y con el ascensor abajo.
  if (j.x < orilla - 40) return enFila(m, j, orilla - 16);
  if (a.y < a.base - 8 || (fila.length && !(fila.every((q) => q.piso && persona(m, r, q)) && hace(m, r, 'pasa', 120)))) return j.x < orilla - 16 ? enFila(m, j, orilla - 16) : 0;
  return fila.length ? pasar(m, j, orilla) : DER;
};

// ---------- 6-4: los botones que no se tocan ----------
const ALTA = 10 * T, BAJA = 11 * T, ESCALON = 25 * T;
/** De qué altura saltó cada uno. */
const desde = new WeakMap<Jugador, number>();
/** Cruza hacia la derecha de a un botón hasta `x`: no salta hasta que del otro lado haya lugar, y en el aire solo pasa si llega. */
function cruza(m: Mundo, j: Jugador, r: Reparto, x: number): number {
  const lista = [...m.prohibidos].sort((p, q) => p.x - q.x), b = lista.find((q) => q.x + q.w + 2 > j.x), antesDe = b ? b.x - j.w - 4 : 1e6;
  if (j.piso) desde.set(j, pies(j));
  if (!j.piso) {
    // El escalón es angosto: hay un botón apenas empieza.
    if (desde.get(j)! > ALTA && j.x > ESCALON - 40 && j.x < ESCALON + 6) return hacia(j, ESCALON - 3);
    const t = cae(j, (j.x + j.w > ESCALON ? ALTA : BAJA) - 5) ?? 0, pasa = b && j.x + t >= b.x + b.w + 2;
    if (b && j.x > antesDe) return pasa || j.x - t > b.x - j.w ? DER : IZQ;
    return pasa && x > b!.x ? DER : hacia(j, Math.min(antesDe, x));
  }
  const otro = vivos(m).find((q) => q !== j && encimaDe(j, q)), sube = pies(j) > ALTA && j.x < ESCALON && j.x > 20 * T, meta = sube ? ESCALON - j.w - 1 : antesDe;
  // Parado en alguien, justo arriba de un botón.
  if (otro && b && j.x > antesDe + 2) return DER | (lleva(m, j) ? 0 : pulso(m, SALTAR));
  if (j.x >= x - 1) return j.x > x + 2 ? IZQ : 0;
  // Un poco pasado y con alguien pegado atrás, salta desde ahí igual.
  const junto = (s: number) => vivos(m).some((q) => q !== j && Math.abs(pies(q) - pies(j)) < 8 && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 14);
  if (j.x > meta + 1 && !(j.x < meta + 4 && junto(-1))) return IZQ;
  if (j.x < meta - 1 && j.x > meta - 16 && junto(1)) return 0;
  if (j.x < meta - 1) return Math.min(meta, x) - j.x > 40 ? pasar(m, j, Math.min(meta, x)) : DER;
  if (lleva(m, j)) return 0;
  const largo = sube ? 24 : 46, ocupado = vivos(m).some((q) => q !== j && q !== otro && q.x > j.x + 4 && q.x < j.x + largo && Math.abs(pies(q) - pies(j)) < 40);
  return ocupado && !hace(m, r, `cruza${j.id}`, 200) ? 0 : pulso(m, DER | SALTAR);
}
const cuarto: Hace = (m, j, r) => {
  const [izq, der] = [...m.prohibidos].sort((p, q) => p.x - q.x).slice(4, 6), luz = m.farol.x - 1, hueco = (q: Jugador) => q.x > izq.x + izq.w - 4 && q.x + q.w < der.x + 4;
  if (m.farol.de >= 0) {
    const fin = Math.max(...m.prohibidos.map((b) => b.x + b.w));
    return j.x > fin ? alFinal(m, j) : cruza(m, j, r, 1e5);
  }
  const quedan = [...vivos(m)].sort((p, q) => q.x - p.x || p.id - q.id), pie = quedan.find((q) => hueco(q) && q.piso && pies(q) === ALTA);
  if (pie === j) return lleva(m, j) || Math.abs(j.x - luz - 4) < 3 ? 0 : hacia(j, luz + 4);
  if (!pie) {
    if (toma(m, r, 'pie', quedan) === j.id) return cruza(m, j, r, luz + 4);
  } else if (toma(m, r, 'luz', quedan.filter((q) => q !== pie)) === j.id) {
    if (encimaDe(j, pie) && j.piso) return Math.abs(j.x - luz) < 8 ? pulso(m, SALTAR) : hacia(j, luz);
    if (!j.piso && pies(j) <= pie.y + 2 && Math.abs(j.x - luz) < 24) return hacia(j, luz, 3);
    if (hueco(j)) return montar(m, j, pie);
    // Desde el hueco de atrás cae justo en su cabeza; el que ya pasó, vuelve desde el de adelante.
    if (j.x < izq.x) return j.piso && j.x >= izq.x - j.w - 5 ? pulso(m, DER | SALTAR) : j.piso || j.x < izq.x - 30 ? cruza(m, j, r, luz) : hacia(j, luz + 2, 2);
    if (j.x > der.x) return j.piso && j.x > der.x + der.w + 5 ? IZQ : j.piso ? pulso(m, IZQ | SALTAR) : IZQ;
    return hacia(j, luz + 2, 2);
  }
  // Los demás, antes de la fila de botones.
  // El que ya pasó alguno se queda donde está: volver sería pisarlo.
  if (j.x < 26 * T + 20 || !j.piso || hueco(j) || j.x > der.x) return cruza(m, j, r, 1e5);
  return j.x > 36 * T - 12 ? 0 : enFila(m, j, 36 * T - 14);
};

/** Por nivel, 'clasico-6-1' a 'clasico-6-4'. */
export const MUNDO_6: Record<string, Hace> = { 'clasico-6-1': primero, 'clasico-6-2': segundo, 'clasico-6-3': tercero, 'clasico-6-4': cuarto };
