// "Clásicos", mundo 1: la solución de cada nivel.
import type { Jugador, Mundo } from '../../sim/mundo';
import { hacia, lleva, montar, pasar, pulso } from '../andar';
import { DER, IZQ, SALTAR, T } from '../equipo';
import { alFinal, andar, Bloque, Boton, busca, cadena, cerca, CORRE, encimaDe, enFila, enFilaDer, enLift, entrar, escalera, Hace, memoria, pies, punta, Reparto, salir, salta, sobre, sube, subirse, toma, trepar, va, vivos } from './comun';

// ---------- 1-1: el puente, el ascensor y la lámpara al costado ----------
/** Con cuatro, la loma tiene un escalón más. */
const loma = (m: Mundo) => (m.nivel.mapa[9][30] === '#' ? 9 : 10) * T;
const primero: Hace = (m, j, r) => {
  const a = m.ascensores[0], b = m.botones[0], alto = 6 * T;
  const u = m.puentes[0], van = vivos(m), borde = 34 * T, paso = (q: Jugador) => q.x > 44 * T - 12 || (q.x + q.w > u.x + u.w - u.largo && pies(q) >= 11 * T - 2);
  if (u.largo < u.w) {
    if (paso(j)) return !b.activo ? pasar(m, j, b.x + 8) : 0;
    // El primer pozo, de a uno: en el aire se chocarían.
    if (j.x < 21 * T - 8 && (j.piso || j.x < 19 * T)) {
      const delante = van.filter((q) => q !== j && (q.x > j.x || (q.x === j.x && q.id < j.id)) && q.x < 21 * T + 2), cerca1 = Math.min(1e6, ...delante.map((q) => q.x));
      if (j.piso && delante.length) return cerca1 - j.x > 18 && j.x < 19 * T - 40 ? DER : 0;
      return DER | (j.x >= 19 * T - 7 && j.piso ? SALTAR : 0);
    }
    if (j.x < 28 * T || (!j.piso && pies(j) > loma(m) && !salta.has(j))) return j.piso && j.x > 27 * T - 40 && van.some((q) => q !== j && q.x > j.x && q.x < 28 * T) ? DER | pulso(m, SALTAR) : pasar(m, j, 29 * T);
    if (b.activo) return j.piso ? 0 : salta.has(j) ? DER : 0;
    // Antes de armarla, que estén todos en la loma.
    return escalera(m, j, r, borde - 2, loma(m), 1, van.length, van.filter((q) => q.x > 27 * T), 10, true);
  }
  if (busca.has(j)) { if (pies(j) > alto + 12 || !van.some((q) => pies(q) > alto + 12)) busca.delete(j); else return hacia(j, a.x + 30); }
  const fila = a.x - 20;
  if (m.farol.de < 0) {
    // Ya saltó a buscarla: sigue hasta caer.
    if (!j.piso && pies(j) < a.base - 2 * T && memoria(m, r).quien.get('lampara') === j.id && pies(j) < a.y + 40 && j.x < a.x + 8) return IZQ;
    if (!enLift(m, j, a)) return j.x < a.x - 60 ? enFila(m, j, a.x - 50) : subirse(m, j, a, fila);
    const todos = vivos(m).every((q) => enLift(m, q, a));
    // Recién a esa altura el salto pasa por la lámpara.
    if (todos && a.y <= 8 * T) {
      const fuera = vivos(m).filter((q) => !lleva(m, q)).sort((p, q) => p.x - q.x || p.id - q.id);
      if (punta(m, r, 'lampara', fuera) === j.id) return IZQ | (j.x <= a.x + 3 && a.y <= 7.5 * T ? SALTAR : 0);
    }
    return todos ? 0 : subirse(m, j, a, fila);
  }
  if (pies(j) <= alto && j.x > a.x + a.w - 6) return entrar(m, j, a, alto, r);
  return salir(m, j, a, alto) ?? subirse(m, j, a, fila);
};

// ---------- 1-2: paredes que se corren ----------
const segundo: Hace = (m, j, r) => {
  const [p, q] = m.bloques.filter((b) => b.h > 3 * T).sort((x, y) => x.x - y.x), c = m.bloques.find((b) => b.h === 2 * T)!, van = vivos(m), piso = 9 * T;
  if (m.farol.de < 0) {
    const lista = p.x <= T + 1, luz = m.farol.x - 2;
    const izq = [...van].sort((x, y) => x.x - y.x || x.id - y.id);
    if (!lista) return j.x > p.x + p.w + 14 * van.length ? pasar(m, j, p.x + p.w + 6) : IZQ;
    // Uno, o dos con la lámpara más alta, hacen de escalera, y el de arriba salta.
    const k = Math.round((piso - m.farol.y) / T) - 3, hay = cadena(m, luz + CORRE * k, piso, -1, 9).slice(0, k), ultimo = hay[k - 1];
    if (ultimo && ultimo !== j && (pies(j) <= ultimo.y && Math.abs(j.x - luz) < 14)) return hacia(j, Math.max(luz, ultimo.x - 9)) | (j.piso ? pulso(m, SALTAR) : 0);
    if (hay.includes(j)) return 0;
    // El que quedó apretado entre la torre y la pared no puede salir: sube otro.
    const faltan = izq.filter((o) => !hay.includes(o) && !(hay.length > 1 && pies(o) === piso && o.x < hay[0].x)), sube = faltan.find((o) => pies(o) < piso && hay.length && o.x < hay[0].x + 26);
    return toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'escala', sube ? [sube] : faltan) === j.id ? trepar(m, j, hay, luz + CORRE * k, piso, -1) : enFilaDer(m, j, luz + CORRE * k + 44);
  }
  // Todos contra la segunda pared, hasta que cae al pozo y hace de puente.
  if (q.y < 7 * T) return j.x + j.w < q.x - 14 * van.length ? pasar(m, j, q.x) : DER;
  // La caja grande: se pasa desde los hombros de uno, y del otro lado se la acercan para que cruce el último.
  const cruzo = (o: Jugador) => o.x > c.x + c.w - 8 || (pies(o) <= c.y && sobre(o, c)), faltan = van.filter((o) => !cruzo(o)), loma = 21 * T;
  if (cruzo(j)) {
    if (pies(j) <= c.y && sobre(j, c)) return DER;
    const atras = van.filter((o) => cruzo(o) && !(pies(o) <= c.y && sobre(o, c))).sort((x, y) => x.x - y.x);
    // Los que hacen falta para correrla se la acercan, y se quedan contra ella: si alguien la mueve no salen a buscarla de nuevo.
    const pisan = atras.filter((o) => pies(o) >= piso), van2 = [...pisan, ...atras.filter((o) => !pisan.includes(o))].slice(0, c.pide);
    if (faltan.length === 1 && van2.includes(j)) {
      if (c.x <= 24 * T) return 0;
      // Arriba de otro no empuja: se baja.
      if (!pisan.includes(j)) return pisan.some((o) => encimaDe(j, o) || (j.x < o.x + 13 && o.x < 33 * T)) ? DER : IZQ;
      return j.x > c.x + c.w + 14 * c.pide + 6 ? pasar(m, j, c.x + c.w + 4) : IZQ;
    }
    return faltan.length ? va(m, j, Math.max(c.x + c.w + 3 * T, 32 * T) + 14 * atras.indexOf(j), 6) : alFinal(m, j);
  }
  if (faltan.length === 1 && faltan[0] === j) {
    // Último: vuelve a la loma y cruza por arriba de la caja.
    if (c.x > 24 * T) return va(m, j, loma + 1);
    if (j.piso) salta.delete(j); else if (salta.has(j)) return DER;
    if (pies(j) > 7 * T + 1 || !j.piso) return pasar(m, j, loma + 1);
    if (j.x + j.w < loma + T - 2) return DER;
    salta.add(j);
    return DER | SALTAR;
  }
  const contra = c.x - j.w - 1, pie = faltan.find((o) => cerca(o, contra, 4) && pies(o) === piso);
  if (pie === j) return 0;
  if (!pie) return toma(m, r, 'pie', faltan.sort((x, y) => y.x - x.x || x.id - y.id)) === j.id ? pasar(m, j, contra) : enFila(m, j, contra - 3 * T);
  if (toma(m, r, 'arriba', faltan.filter((o) => o !== pie).sort((x, y) => y.x - x.x || x.id - y.id)) !== j.id) return enFila(m, j, contra - 3 * T);
  if (j.piso && encimaDe(j, pie)) return DER | pulso(m, SALTAR);
  return pies(j) <= pie.y && !j.piso ? (pies(j) <= c.y ? DER : hacia(j, pie.x)) : j.x < pie.x - 60 ? pasar(m, j, pie.x - 40) : montar(m, j, pie);
};
// ---------- 1-3: uno arriba y otro abajo ----------
const arriba = (q: Jugador) => pies(q) <= 3 * T && q.x > 14 * T + 9;
const tercero: Hace = (m, j, r) => {
  const van = vivos(m), alto = van.find(arriba), piso = 10 * T, cajas = [...m.bloques].sort((p, q) => p.x - q.x), [e, f, h] = cajas;
  const abajo = m.botones.filter((b) => b.canal !== 'p').sort((p, q) => p.x - q.x), b1 = abajo[0], b4 = abajo[abajo.length - 1], listo = m.compuertas.every((d) => d.canal === 'p' || d.abierta);
  if (m.abierto && pies(j) > 3 * T) return alFinal(m, j);
  if (arriba(j)) {
    const b = m.botones.find((q) => q.canal === 'p')!;
    if (!b.activo) return pasar(m, j, b.x + b.w / 2 - j.w / 2);
    if (m.farol.de < 0) return pasar(m, j, m.farol.x);
    return listo || j.x > 32 * T - 10 ? DER : va(m, j, 31 * T - 6);
  }
  // Bajó con la lámpara, o ya pasó todo.
  if (j.x > 33 * T && m.farol.de === j.id) return alFinal(m, j);
  if (!m.puentes[0].firme && cajas.length < 3) {
    // Sin caja para la cabeza, la escalera la hacen entre todos desde el borde.
    const orilla = m.puentes[0].x, enBloque = j.piso && pies(j) < piso && (piso - pies(j)) % T === 0;
    if (enBloque) { salta.add(j); return porEscalones(m, j); }
    return alto || van.some((q) => q !== j && salta.has(q)) ? 0 : escalera(m, j, r, orilla - 8, piso, 1, van.length, van);
  }
  if (!m.puentes[0].firme) {
    const bajoCaja = (q: Jugador) => cajas.some((c) => c.y + c.h === q.y && sobre(q, c)), carga = van.filter(bajoCaja).sort((p, q) => q.x - p.x)[0], caja = cajas.find((c) => carga && c.y + c.h === carga.y && sobre(carga, c));
    if (pies(j) < piso - 40 || (j.x > 10 * T && pies(j) < piso)) return porEscalones(m, j);
    if (!carga || !caja) return 0;
    if (carga === j) return 0;
    const libres = van.filter((q) => q !== carga && !bajoCaja(q)), sube = toma(m, r, 'sube', (libres.length ? libres : van.filter((q) => q !== carga)).sort((p, q) => q.x - p.x));
    if (sube !== j.id) return 0;
    if (pies(j) === caja.y && j.piso) return DER | (j.x + j.w >= caja.x + caja.w + 6 ? SALTAR : 0);
    if (j.piso && pies(j) === carga.y) { salta.add(j); return DER | pulso(m, SALTAR); }
    if (j.piso) salta.delete(j); else if (salta.has(j)) return DER;
    // Quien la lleva no deja punta libre: se sube antes a la cabeza del de al lado.
    const base = Math.min(...van.filter(bajoCaja).map((q) => q.x)) >= caja.x && van.filter((q) => q !== carga && q !== j && pies(q) === pies(carga)).sort((p, q) => q.x - p.x)[0];
    if (base) return montar(m, j, base);
    // Al lado de la caja, en la punta libre de la cabeza de quien la lleva.
    if (pies(j) <= carga.y) return pies(j) <= caja.y ? DER : hacia(j, caja.x - j.w, 0);
    return j.piso ? pulso(m, SALTAR) : pies(j) < carga.y ? hacia(j, caja.x - j.w, 0) : 0;
  }
  return cajas.length < 3 ? conPocas(m, j, r, cajas, abajo, !!alto) : conCajas(m, j, r, e, f, h, b1, b4, !!alto);
};
const porEscalones = (m: Mundo, j: Jugador): number => (j.piso ? DER | pulso(m, SALTAR) : DER);
/** Con una o dos cajas: van a los primeros botones, empujadas desde la de atrás, y cada uno pisa otro. */
function conPocas(m: Mundo, j: Jugador, r: Reparto, cajas: Bloque[], botones: Boton[], falta: boolean): number {
  const van = vivos(m).filter((q) => !arriba(q)).sort((p, q) => q.x - p.x || p.id - q.id), piso = 10 * T, b1 = botones[0], otros = botones.slice(cajas.length), c = cajas[0], h = cajas[cajas.length - 1];
  // Quedó en los escalones, con la puerta de arriba ya cerrada: baja.
  if ((j.piso ? pies(j) < piso - 2 && pies(j) % T === 0 : pies(j) < piso - 3 * T) && j.x < 16 * T && j.x > 10 * T) return IZQ;
  if (!falta && !m.abierto) return va(m, j, 46 * T - 14 * van.indexOf(j), 5);
  if (c.x > b1.x + 9) return j.x > h.x + h.w - 2 ? IZQ : pasar(m, j, h.x + h.w + 4);
  if (c.x >= b1.x - 7) {
    // Las personas eligen; los bots, los que quedan libres, desde el más lejano.
    const pisado = (b: Boton) => van.some((q) => !r.son(q) && pies(q) === piso && q.x + q.w > b.x && q.x < b.x + b.w), libres = otros.filter((b) => !pisado(b)).reverse(), b = libres[van.filter(r.son).indexOf(j)];
    return b ? va(m, j, b.x + 2, 3) : j.x > c.x ? va(m, j, 46 * T, 5) : enFila(m, j, c.x - 2 * T);
  }
  const empuja = toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'empuja', van.filter((q) => r.son(q) && pies(q) === piso).sort((p, q) => Math.abs(p.x + 13 - c.x) - Math.abs(q.x + 13 - c.x)).slice(0, 1));
  // Antes del bloque del techo: abajo de él no se puede pasar por arriba de nadie.
  if (empuja !== j.id) return j.x > c.x ? pasar(m, j, c.x - 40) : enFila(m, j, Math.min(c.x - 2 * T, 20 * T));
  if (j.x + j.w > c.x + 2) return pasar(m, j, c.x - 24);
  return c.x - j.x - j.w > 6 ? pasar(m, j, c.x - j.w - 4) : DER;
}
/** Con el puente puesto: las tres cajas juntas sobre los tres primeros botones y alguien en el último. */
function conCajas(m: Mundo, j: Jugador, r: Reparto, e: Bloque, f: Bloque, h: Bloque, b1: Boton, b4: Boton, falta: boolean): number {
  const van = vivos(m).filter((q) => !arriba(q)), piso = 10 * T, puestas = [e, f, h].every((c, i) => c.y + c.h === piso && c.x + c.w > b1.x + i * 24 && c.x < b1.x + i * 24 + b1.w), traigo = e.y + e.h <= j.y && sobre(j, e);
  if (!falta && !m.abierto) return va(m, j, 37 * T + 14 * van.indexOf(j), 5);
  if (puestas) {
    const ultimo = van.find((q) => q.x + q.w > b4.x && q.x < b4.x + b4.w && pies(q) === piso);
    if (ultimo === j) return 0;
    const va4 = ultimo ? null : toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'cuarto', van.sort((p, q) => q.x - p.x || p.id - q.id));
    if (va4 === j.id) return j.x > b4.x + 6 && pies(j) === piso ? IZQ : pasar(m, j, b4.x);
    return j.x > h.x ? va(m, j, 36 * T + 14 * van.indexOf(j), 5) : enFila(m, j, e.x - 2 * T);
  }
  // Se pasó: la fila vuelve empujada desde el otro lado.
  if (e.x >= b1.x + b1.w || h.x >= b1.x + 48 + b1.w) return j.x > h.x + h.w - 2 ? IZQ : pasar(m, j, h.x + h.w + 4);
  // Con la caja en la cabeza camina hasta que el bloque se la tira.
  if (traigo) return DER;
  if (e.y + e.h < piso) return j.x > e.x - 4 ? 0 : van.length > 1 ? enFila(m, j, Math.min(e.x, 16 * T) - 2 * T) : DER;
  // Alguien quedó entre la caja y el bloque: le dejan lugar para que la corra y salga.
  const metido = van.find((q) => q.x > e.x + 3 && q.x + q.w > e.x + e.w + 2 && q.x < 24 * T && pies(q) > e.y && e.x + e.w > 21 * T - 10);
  if (metido) return metido === j ? IZQ : j.x > e.x ? 0 : enFila(m, j, e.x - 4 * T);
  const empuja = toma(m, { ...r, espera: r.espera / 3, son: r.son }, 'empuja', van.filter((q) => pies(q) === piso || !q.piso).sort((p, q) => Math.abs(p.x + 13 - e.x) - Math.abs(q.x + 13 - e.x)));
  if (j.piso && pies(j) < piso) return IZQ;
  if (empuja !== j.id) return j.x > e.x ? pasar(m, j, e.x - 40) : enFila(m, j, e.x - 2 * T);
  if (pies(j) <= e.y && sobre(j, e)) return IZQ;
  // Quedó del otro lado de la caja: la corre un poco y la salta.
  if (j.x + j.w > e.x + 2) {
    return IZQ | (j.x < e.x + e.w + 6 && (j.x + j.w < 22 * T || j.x >= 23 * T) ? pulso(m, SALTAR) : 0);
  }
  return e.x - j.x - j.w > 6 ? pasar(m, j, e.x - j.w - 4) : DER;
}

// ---------- 1-4: el que baja y vuelve con todos, y la pared que empuja ----------
const cuarto: Hace = (m, j, r) => {
  const chica = m.plataformas.find((p) => !p.pared)!, pared = m.plataformas.find((p) => p.pared)!, [baja, sube] = m.ascensores, van = vivos(m), alto = 5 * T;
  const tengo = m.farol.de >= 0, borde = baja.x + baja.w, arriba = (q: Jugador) => pies(q) <= alto + 20;
  if (busca.has(j)) { if (pies(j) > alto + 12 || !van.some((q) => pies(q) > alto + 12)) busca.delete(j); else return hacia(j, sube.x + 30); }
  if (j.x > 48 * T - 6 && pies(j) <= alto) return entrar(m, j, sube, alto, r);
  // Pasados los escalones, todos al último ascensor.
  const cruzaron = tengo && van.every((q) => q.x > borde - 4);
  if (j.x > 36 * T || (cruzaron && arriba(j))) {
    if (j.x < 41 * T) return pasar(m, j, 41 * T + 2);
    // Pide a dos: el que queda solo espera a que bajen a buscarlo.
    return salir(m, j, sube, alto) ?? subirse(m, j, sube, sube.x - 20);
  }
  // Ya salió del otro lado, y los que faltan pueden solos: sigue.
  const quedan = van.filter((q) => q !== j && q.x <= borde - 4);
  if (tengo && arriba(j) && j.x > borde - 5 && quedan.every((q) => enLift(m, q, baja) && q.x > pared.x)) return pasar(m, j, 41 * T + 2);
  // Con la lámpara ya no hace falta bajar: el que pasó deja el lugar libre y espera de ese lado. Con uno menos el ascensor sube solo con los demás.
  const yaFuera = pies(j) < alto && j.x > borde - 20 && van.some((q) => encimaDe(j, q) && q.x > borde - 5);
  if (tengo && arriba(j) && j.piso && (j.x > borde - 5 || yaFuera)) {
    const puestos = van.filter((q) => q !== j && arriba(q) && (q.x > j.x || (q.x === j.x && q.id < j.id))).length;
    return va(m, j, borde + 70 - 14 * Math.min(puestos, 4), 6);
  }
  const abajoDerecha = j.x >= borde - 4 && !arriba(j), viaja = enLift(m, j, baja) || (sobre(j, baja) && pies(j) <= baja.y + 2 && !(j.piso && baja.y > alto + 1 && pies(j) <= alto));
  if (abajoDerecha && !viaja) {
    if (!tengo) return pasar(m, j, m.farol.x) | (Math.abs(m.farol.x - j.x) < 12 ? pulso(m, SALTAR) : 0);
    // Sigue abajo con los demás: vuelve a subirse.
    if (baja.y > baja.tope - 8) return subirse(m, j, baja, baja.x - 20);
    return volver(m, j, chica);
  }
  if (!viaja && (!arriba(j) || (j.x < chica.x + chica.w && j.x + j.w > chica.x && pies(j) <= chica.y))) return volver(m, j, chica);
  const todos = van.filter((q) => enLift(m, q, baja)).length >= baja.pide, atras = (q: Jugador) => q.x > pared.x;
  if (viaja) {
    // La torre llega al techo y no lo deja subir: el de la punta se tira para el lado libre.
    if (j.piso && baja.y > alto && baja.y < alto + 20 && j.y < T + 3 && pies(j) < baja.y) return DER;
    // Asomado abajo de la repisa la traba.
    if (j.piso && baja.y > alto + 14 && j.x + j.w > borde && tengo) return IZQ;
    // Si ya fue uno, los demás se quedan: sin su peso, el ascensor sube y no hay cómo volver.
    if (!tengo && baja.y > 8 * T && todos && !van.some((q) => q !== j && q.x > borde && q.x < 36 * T && !arriba(q))) {
      // El del piso que está más cerca. Si lleva a otro justo en la punta, va ese, que si no faltaría peso; los demás de arriba chocan contra la repisa y se quedan.
      const piden = van.filter((q) => pies(q) === baja.y && sobre(q, baja)).sort((p, q) => q.x - p.x), enPunta = van.find((q) => q.piso && piden[0] && encimaDe(q, piden[0]) && q.x > borde - 6 && q.y > 6 * T && !lleva(m, q));
      if (punta(m, r, 'lampara', enPunta ? [enPunta] : piden) === j.id) return DER;
    }
    const yaSalio = van.some((q) => arriba(q) && q.x >= borde - 4), libreArriba = pared.x < baja.x - 4 && van.every((q) => enLift(m, q, baja) || (q.x >= borde - 4 ? arriba(q) || q.x > 36 * T : !q.piso));
    const fuera = salir(m, j, baja, alto);
    if (tengo && fuera !== null && j.x > pared.x) return fuera;
    // Con la pared del otro lado, saltan todos a la vez: en el aire no pesan, y el ascensor sube.
    if (tengo && baja.y > alto && baja.y < 9 * T - 1 && !yaSalio && libreArriba && j.piso && !lleva(m, j)) return pulso(m, SALTAR);
    if (tengo && baja.y >= 9 * T - 1 && libreArriba && j.piso && !lleva(m, j)) return pulso(m, SALTAR);
    if (baja.y > alto + 2) return j.piso ? (pies(j) === baja.y && j.x < baja.x + 2 ? DER : 0) : hacia(j, Math.min(Math.max(j.x, baja.x + 4), borde - 16));
    if (atras(j) && j.x < baja.x + 3) return DER;
    // Hace lugar si el de al lado no termina de entrar.
    return atras(j) ? (j.x > borde - 16 || (j.x > pared.x + 22 && j.x > baja.x + 2 && van.some((q) => q.x > j.x && q.x + q.w > borde && q.x - j.x < 28 && pies(q) <= alto)) ? IZQ : 0) : detras(m, j, pared, borde - 14);
  }
  // Del lado de la salida, esperando: vuelve al ascensor en cuanto la pared deja.
  if (atras(j)) return j.x > borde - 14 ? pasar(m, j, borde - 16) : subirse(m, j, baja, 23 * T);
  // Ya bajó con los demás: se deja caer con ellos.
  if (baja.y > alto + 1) return pared.x > baja.x + 20 || pared.x < 21 * T ? hacia(j, baja.x + 20) : detras(m, j, pared, 23 * T + 3);
  if (pared.x < baja.x + 24) return detras(m, j, pared, 23 * T + 3);
  return subirse(m, j, baja, 23 * T);
};
/** Va para la derecha detrás de la pared, sin pegarse ni saltarse a los de adelante. */
const detras = (m: Mundo, j: Jugador, p: { x: number }, x: number): number => {
  const tope = Math.min(x, p.x - 15), fila = vivos(m).filter((q) => q !== j && pies(q) === 5 * T && q.x > 19 * T - 8 && q.x < p.x), izq = 19 * T - 4;
  if (pies(j) < 5 * T && j.piso) return 0;
  const delante = fila.filter((q) => q.x > j.x || (q.x === j.x && q.id < j.id)).length, lugar = tope - 13 * delante;
  if (lugar >= izq) return cerca(j, lugar) ? 0 : pies(j) < 5 * T ? hacia(j, lugar) : andar(m, j, lugar, 3);
  // No entra en el piso: arriba de otro.
  const base = fila.filter((q) => !lleva(m, q)).sort((a, b) => Math.abs(a.x - j.x) - Math.abs(b.x - j.x))[0];
  return base && p.x > 19 * T + 30 ? montar(m, j, base) : hacia(j, izq);
};
/** De abajo hasta la repisa por la plataforma chica: de a tres, y de a uno por vez el salto. Con la pared en la punta esperan, porque los tiraría. */
function volver(m: Mundo, j: Jugador, p: { x: number; y: number; w: number }): number {
  const alto = 5 * T, borde = p.x + p.w, pared = m.plataformas.find((q) => q.pared)!, otros = vivos(m).filter((q) => q !== j);
  const van = otros.filter((q) => pies(q) <= p.y && pies(q) > alto + 4 && q.x + q.w > p.x && q.x < 19 * T);
  if (pies(j) <= p.y && j.x + j.w > p.x && j.x < 19 * T) {
    if (!j.piso) return salta.has(j) ? DER : hacia(j, Math.min(borde - 14, ...van.filter((q) => q.x > j.x).map((q) => q.x - 13)));
    // Sin refugio, solo detrás de la pared cuando recién sale: así llegan todos en la misma vuelta.
    const justo = pared.desde > 20 * T || (pared.ida && pared.x < pared.desde + (otros.some((q) => pies(q) <= alto && q.x > 19 * T) ? 170 : 110) && otros.every((q) => (van.includes(q) && q.piso) || (pies(q) <= alto && q.x < pared.x)));
    const listo = justo && p.y <= alto + 22 && pared.x > pared.desde + 32 && (pared.ida || pared.x > pared.desde + 80) && !van.some((q) => (q.x > j.x && !encimaDe(j, q)) || (!q.piso && q.x + q.w > borde - 6))
      && !otros.some((q) => !encimaDe(q, j) && q.x > borde - 12 && q.x < 19 * T + 24 && pies(q) <= alto + 20);
    salta.delete(j);
    if (listo && j.x + j.w >= borde - 1) { salta.add(j); return DER | pulso(m, SALTAR); }
    if (listo) return DER;
    const delante = van.filter((q) => pies(q) === pies(j) && q.x > j.x).length;
    return pies(j) === p.y ? va(m, j, borde - 13 - 13 * delante, 2) : 0;
  }
  if (!j.piso && j.x > p.x - 30 && j.x < p.x) return DER;
  if (j.x > p.x - 12) return pasar(m, j, p.x - 40);
  const tapa = otros.some((q) => q.x > j.x && q.x - j.x < 16 && Math.abs(q.y - j.y) < 14);
  if (p.y >= 8 * T - 4 && van.length < p.w / 16 && !van.some((q) => q.x < p.x + 15) && j.x > p.x - 70) return tapa ? 0 : DER | (j.x + j.w >= p.x - 8 && j.piso && !lleva(m, j) ? pulso(m, SALTAR) : 0);
  return enFila(m, j, p.x - 44);
}

export const MUNDO_1: Record<string, Hace> = { 'clasico-1-1': primero, 'clasico-1-2': segundo, 'clasico-1-3': tercero, 'clasico-1-4': cuarto };
