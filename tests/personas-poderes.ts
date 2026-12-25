// Personas simuladas de "En equipo", "Poderes" y "Cada uno lo suyo". Mismo trato que en `personas.ts`: cada nivel, con las formas en que lo encararía alguien que ya sabe.
import { trepa } from '../game/src/bots/campana';
import { ACCION, BAJAR, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../game/src/sim/mundo';
import { hacia, montar, pasar, pulso } from '../game/src/bots/andar';
import { alMedio, cajaPuesta, enElPortal, enElPozo, enEscalon, ESCALON, porElEscalon, porLaCajaAlta } from '../game/src/bots/altas';
import { pisa } from '../game/src/bots/comun';
import { botonera, enTecho } from '../game/src/bots/cabina';
import { cajaEn, enBase, esChico, esGrande, HUECO, porElGrande, porElHueco, porElPozo, porLaCaja, tocar } from '../game/src/bots/chicos';
import { alas, aLaRepisa, cajaLista, CARGA, cascoArriba, conBotas, conEscalon, elCasco, enPie, enPiso, PIE, porArriba as porArribaConCasco, empujarla, llevarCruzando, planear, regresar, romperPiso, subio, vuelveArriba } from '../game/src/bots/cosas';
import { porArriba, sostener } from '../game/src/bots/despierto';
import { agarra, alLado, enElBoton, llevado } from '../game/src/bots/guardar';
import { trepar } from '../game/src/bots/torre';
import { conCasco, conEscudo, cruzaron, porElPuente } from '../game/src/bots/puente';
import { alBoton, alCuarto, alFinal, aLaLampara, alPortalBajo, cajaArriba, cajaTapa, cuartos, juntar, llevarCaja, porAbajo, PUAS, queda, sueltas, volar } from '../game/src/bots/vuelo';
import { conLasAlas, cruzarDeAUno, cruzoElPozo, planeando, prender } from '../game/src/bots/viento';
import { camino, conCampana, sostienen, encima, enObra, obra, para, Persona, porLampara, Tramo, vivos } from './personas';

const abre = (m: Mundo) => m.compuertas[0].abierta;
/** Con una cuerda: si alguien atado a ella cuelga, camina para el otro lado; y no salta un pozo hasta que el de atrás está cerca. */
const tira: Tramo = (m, j) => {
  const i = m.jugadores.indexOf(j), suyos = [m.jugadores[i - 1], m.jugadores[i + 1]].filter((q) => q && !q.dentro), hondo = (x: number) => m.nivel.mapa[10][Math.floor(x / T)] !== '#';
  const caido = suyos.find((q) => q.cuelga || (!q.piso && q.vy >= 0 && q.y > j.y - 3 && j.piso && hondo(q.x + 6) && q.y + q.h > 10 * T - 3));
  if (j.cuelga || caido && j.piso) return j.cuelga ? 0 : pasar(m, j, caido!.x > j.x ? j.x - 40 : j.x + 40);
  if (!j.piso || !hondo(j.x + j.w + 8)) return null;
  enObra.set(j, m.tick);
  return suyos.some((q) => j.x - q.x > 40 || (q.x > j.x && !q.piso)) ? 0 : pasar(m, j, j.x + 4 * T);
};
/** Con la cuerda corta: camina sin parar y salta cada calavera al llegar, sin pasar por encima de nadie. Si justo tiene a alguien adelante, lo espera. */
const marcha: Tramo = (m, j) => {
  if (j.x > 57 * T && j.piso) return null;
  enObra.set(j, m.tick);
  // Si el de atrás se quedó, frena donde no moleste: tirando de la cuerda lo metería en una calavera.
  const atras = vivos(m).filter((q) => q.x < j.x).sort((p, q) => q.x - p.x)[0];
  if (j.piso && atras && j.x - atras.x > 21 && !m.prohibidos.some((p) => p.x < j.x + j.w + 3 && j.x < p.x + p.w + 3)) return 0;
  const cerca = m.prohibidos.some((p) => p.x > j.x && p.x - j.x - j.w < (j.x > 45 * T ? 9 : 7));
  return DER | (j.piso && cerca ? pulso(m, SALTAR) : 0);
};
/** Las que saltan desde arriba de otro. */
const monto = new WeakSet<Jugador>();
/** Una pared de un hombro que tienen que pasar todas menos una: suben de a una por el que esté de escalón en `x`. Mientras no haya nadie, la primera salta contra ella. `null` si ya subió. */
const deAUna = (m: Mundo, j: Jugador, x: number, suelo: number, alto: number, yo: number, bots: ReadonlySet<number>, arriba: (q: Jugador) => boolean): number | null => {
  if (arriba(j) && j.piso) return null;
  if (vivos(m).some((q) => !bots.has(q.id) && q.id < j.id && !arriba(q))) return pasar(m, j, vivos(m).some((q) => bots.has(q.id) && !arriba(q)) ? x - 5 * T - yo * 20 : x - 16);
  const pie = vivos(m).find((q) => q !== j && q.piso && q.y + q.h === suelo && Math.abs(q.x - x) < 8) ?? vivos(m).find((q) => q !== j && q.piso && q.y + q.h === suelo && x - q.x > 0 && x - q.x < 26 && Math.abs(j.x - q.x) >= q.w - 2);
  if (encima(m, j)) monto.add(j); else if (j.piso) monto.delete(j);
  enObra.set(j, m.tick);
  if (monto.has(j)) return trepar(m, j, pie?.x ?? x, suelo, alto, pasar, true);
  return pie ? montar(m, j, pie) : Math.abs(j.x - x + 2) > 3 ? pasar(m, j, x - 2) : m.tick % 40 < 20 ? pulso(m, SALTAR) : 0;
};
/** Quería ser el escalón y otro le ganó el lugar: sube. */
const cedio = new WeakSet<Jugador>();
/** Desde arriba maneja las puertas mirando por dónde va el de abajo, o hace de escalón y va ella por abajo. */
const enCabina = (maneja: boolean): Tramo => (m, j, yo, bots) => {
  const x = 10 * T - 13, abajo = vivos(m).filter((q) => !enTecho(q) && q.x < 32 * T);
  if (!abajo.length) return null;
  if (!yo && Math.abs(j.x - x) > 13 && vivos(m).some((q) => q !== j && q.piso && Math.abs(q.x - x) < 5 && q.y + q.h === 10 * T)) cedio.add(j);
  // Los bots ya subieron todos: va una de las que acompañan.
  if (maneja && yo && abajo.length === 1 && !enTecho(j)) return DER;
  if (maneja || yo || cedio.has(j)) {
    const sube = enTecho(j) ? null : deAUna(m, j, x, 10 * T, 2 * T, maneja || !yo ? yo : yo - 1, new Set([...bots, ...(maneja || !yo ? [] : [1])]), enTecho);
    if (sube !== null) return sube;
    if (yo) return pasar(m, j, 18 * T + yo * 16);
    return abajo.length > 1 || abajo[0].x < 10 * T ? pasar(m, j, 11 * T) : hacia(j, botonera(abajo[0].x), 0);
  }
  return abajo.length > 1 ? (Math.abs(j.x - x) < 4 ? 0 : pasar(m, j, x)) : j.x < 32 * T ? DER : null;
};
/** Una acción cada tanto: apretarla seguido corta la anterior. */
const accion = (m: Mundo) => (m.tick % 40 ? 0 : ACCION);
/** "Poca energía": guarda a quien tiene al lado y lo lleva al botón, o espera que la lleven. */
const dePares = (lleva: boolean): Tramo => (m, j, yo) => {
  const b = m.botones[0], carga = llevado(m, j), x = b.x + 6 + yo * 20;
  if (b.activo && !j.en) return null;
  if (j.en) { const q = m.jugadores.find((p) => p.id === j.en)!; return enElBoton(m, q) && q.piso ? pulso(m, BAJAR) : 0; }
  if (enElBoton(m, j)) return pasar(m, j, x);
  if (carga) return pasar(m, j, x);
  // Una de por medio guarda a la de al lado; a la que le toca que la lleven, espera.
  if (yo % 2 === +!lleva || (yo && m.tick > 420)) { const q = alLado(m, j, vivos(m).filter((p) => !p.en && !llevado(m, p) && !enElBoton(m, p))); if (q) return agarra(m, j, q); return m.jugadores.some((p) => p.en) || m.tick > 420 ? pasar(m, j, x) : 0; }
  return m.tick < 1200 ? 0 : pasar(m, j, x);
};
/** Por turnos: una sostiene el botón, o suben todas y lo sostiene un bot. */
const porTurnos = (cuida: boolean): Tramo => (m, j, yo) => {
  const listo = m.botones.some((b) => b.fijo && b.activo);
  if (listo && j.x > 23 * T) return null;
  enObra.set(j, m.tick);
  return cuida && !yo && !listo ? sostener(m, (x) => pasar(m, j, x)) : porArriba(m, j, (x) => pasar(m, j, x));
};
/** Baja al túnel apenas pasa un tiro y se queda mirando al cañón hasta que se lo apagan. Las demás bajan atrás de ella. */
const cubre: Tramo = (m, j, yo) => {
  if (m.botones[0].activo && !m.tiros.length) return j.x < 25 * T + yo * 14 ? pasar(m, j, 26 * T + yo * 14) : null;
  const g = vivos(m).find((q) => q.id === m.escudos[0].de), alto = j.y + j.h <= 7 * T + 2;
  enObra.set(j, m.tick);
  if (yo) return !g ? pasar(m, j, 4.6 * T - yo * 22) : alto ? (g.y + g.h > 10 * T && g.x < 11 * T && g.piso ? DER : pasar(m, j, 8 * T - yo * 20)) : j.x < 24 * T + 2 + (yo - 1) * 14 ? DER : 0;
  if (alto) return j.x < 11 * T - 7 ? pasar(m, j, 11 * T - 6) : j.x < 11 * T + 6 && (j.x > 11 * T - 2 || (m.tick % 48 > 2 && m.tick % 48 < 8)) ? DER : 0;
  return j.x > 9 * T + 6 ? IZQ : 0;
};
/** Se achica y entra por el hueco, o lleva la caja, sube y espera arriba a que alguien entre. Las demás suben atrás. */
const deTamanos = (entra: boolean): Tramo => (m, j, yo) => {
  const alto = j.y + j.h <= 9 * T && j.x > 18 * T - 3, abierta = m.compuertas[0].abierta, llega = cajaEn(m) >= HUECO || vivos(m).some((q) => q !== j && q.piso && q.y + q.h <= 9 * T && q.x > 18 * T);
  if (vivos(m).every((q) => q.y + q.h <= 9 * T && q.x > 26 * T)) return null;
  if (entra && !yo && !esChico(j)) return Math.abs(j.x - 7 * T - 2) < 4 ? pulso(m, SALTAR) : pasar(m, j, 7 * T + 2);
  if (entra && !yo) { enObra.set(j, m.tick); return porElHueco(m, j); }
  if (alto) return abierta || j.x > 26 * T ? pasar(m, j, 28 * T + 2 + yo * 18) : pasar(m, j, 24 * T - yo * 16);
  if (!llega) return !entra && !yo ? (j.x > m.bloques[0].x - 11 ? pasar(m, j, m.bloques[0].x - 30) : encima(m, j) ? IZQ : DER) : !entra && vivos(m).some((q) => (q.id < j.id || esChico(q)) && j.x > q.x && j.x - q.x < 17) ? DER : 0;
  if (vivos(m).some((q) => q.id < j.id && q.id <= yo && !esChico(q) && q.y + q.h > 9 * T)) return 0;
  enObra.set(j, m.tick);
  return j.x > 3 * T && j.x < 10 * T ? DER : porLaCaja(m, j);
};
/** Se agranda y hace de escalón, o pide uno y pasa por arriba a tirar la caja. Las demás van por el hueco. */
const paredConHueco = (escalon: boolean): Tramo => (m, j, yo) => {
  const paso = vivos(m).some((q) => q.x > 19 * T && !esChico(q)), base = vivos(m).find((q) => q !== j && enBase(q)), cayo = m.bloques[0].y > 10 * T + 2;
  if (j.x > 19 * T) return cayo ? (esChico(j) || j.x > 33 * T ? null : (enObra.set(j, m.tick), porElPozo(m, j))) : esChico(j) ? hacia(j, 19 * T + 6 + 9 * vivos(m).filter((q) => q.x > 19 * T && q.x < j.x).length) : DER;
  enObra.set(j, m.tick);
  if (!paso && !yo && j.x < 7.5 * T) return vivos(m).some((q) => q.x > j.x && q.x < 7.5 * T) ? pasar(m, j, 8 * T) : DER;
  if (yo || (escalon && paso)) return !paso ? 0 : esChico(j) ? DER : j.piso && encima(m, j) ? IZQ : tocar(m, j, 9);
  if (escalon) return esGrande(j) ? hacia(j, 17 * T - j.w, 0) : tocar(m, j, 12);
  return base ? porElGrande(m, j, base) : j.x < 14 * T ? DER : m.tick % 60 < 30 && j.x > 15 * T ? IZQ : 0;
};
/** Hace de escalón para la lámpara, o la va a buscar; después lleva la caja y sube por ella. Las demás esperan y suben atrás. */
const entreParedes = (escalon: boolean): Tramo => (m, j, yo) => {
  const b = m.bloques[0], base = vivos(m).find((q) => q !== j && enEscalon(q));
  if (enElPortal(j)) return m.abierto ? null : m.farol.de === j.id ? pasar(m, j, m.portal.x + 2) : pasar(m, j, 5 * T - yo * 13);
  enObra.set(j, m.tick);
  // Salen del pozo de a una.
  if (yo && m.farol.de >= 0 && enElPozo(j) && vivos(m).some((q) => q.id < j.id && enElPozo(q))) return pasar(m, j, 28.5 * T + yo * 14);
  if (cajaPuesta(m)) return m.farol.de === j.id || !vivos(m).some((q) => q.id < j.id && !enElPortal(q)) ? porLaCajaAlta(m, j) : 0;
  if (m.farol.de < 0) return yo ? 0 : escalon && !base ? pasar(m, j, ESCALON) : base ? porElEscalon(m, j, base) : pasar(m, j, 29 * T);
  if (yo) return b.y > 8 * T ? alMedio(m, j) ?? 0 : pasar(m, j, 29 * T + yo * 14);
  if (b.y <= 8 * T) return alMedio(m, j) ?? (j.x < b.x + b.w ? pasar(m, j, b.x + b.w + 3) : IZQ);
  return j.y + j.h <= 9 * T ? IZQ : j.x < b.x + b.w ? (j.piso ? j.x < b.x - 16 || j.y + j.h <= b.y ? DER : pulso(m, SALTAR) | (j.x > b.x - 14 ? IZQ : DER) : DER) : IZQ;
};
/** Lleva la caja por el puente y la tira adelante del cañón, o sostiene el botón mientras la lleva otro. Después, la lámpara y el portal. */
const conLaCaja = (lleva: boolean): Tramo => (m, j, yo) => {
  const b = m.botones.find((q) => q.canal === 'a')!;
  enObra.set(j, m.tick);
  if (cajaTapa(m)) return m.farol.de < 0 ? (yo ? trepa(m, j, m.botones.find((q) => q.canal === m.reglas.campana)!, 2 * T + 4 + (yo - 1) * 15) ?? porAbajo(m, j, 2 * T + 4 + (yo - 1) * 15) : aLaLampara(m, j)) : m.abierto || m.farol.de === j.id ? alPortalBajo(m, j) : 0;
  if (lleva && !yo) return llevarCaja(m, j);
  if (!cajaArriba(m)) return porAbajo(m, j, 7 * T - yo * 16);
  const k = lleva ? yo - 1 : yo;
  return k < b.pide ? porAbajo(m, j, b.x + 4 + k * 15) : 0;
};
/** Junta las semillas sueltas; en los dos cuartos, sostiene el botón o entra a buscarlas. Las demás juntan las sueltas. */
/** Como `conCampana`, pero llega volando. */
const vidrioVolando = (va: boolean): Tramo => (m, j, yo, bots) => {
  const b = m.botones.find((q) => q.canal === m.reglas.campana)!;
  if (m.farol.de >= 0) return null;
  enObra.set(j, m.tick);
  if (!yo && va) return b.activo ? aLaLampara(m, j, PUAS) : volar(m, j, 16, 12, PUAS);
  return j.y < 13 * T || j.y > 15 * T || j.x > 13 * T ? volar(m, j, 6, 13, PUAS) : conCampana(va)(m, j, yo, bots);
};
const aTientas = (sostiene: boolean): Tramo => (m, j, yo) => {
  enObra.set(j, m.tick);
  if (m.abierto || m.farol.de === j.id) return alFinal(m, j, PUAS);
  // Primero la de arriba de las puntas: ahí una distracción cuesta caro, y va una sola.
  const s = sueltas(m).sort((p, q) => Math.abs(p.x - 54 * T) - Math.abs(q.x - 54 * T)), mia = s.filter((q) => !yo || q.x < 50 * T || q.y > 16 * T)[yo ? yo - 1 : 0], c = cuartos(m).find((k) => queda(m, k) || vivos(m).some((q) => k.adentro(q)));
  if (!yo && c && s.length < 5) return c.adentro(j) || !sostiene ? alCuarto(m, j, c) : alBoton(m, j, c);
  if (mia) return juntar(m, j, mia);
  return m.semillas.length ? (j.y < 13 * T || j.x > 12 * T ? volar(m, j, 4 + (yo % 6), 13, PUAS) : 0) : null;
};
/** Toma las botas, sube, las devuelve en el aire y espera arriba, en el botón. Las demás hacen lo mismo cuando no las tiene nadie. */
const devuelveBotas: Tramo = (m, j, yo) => {
  const p = m.poderes[0];
  if (m.compuertas[0].abierta) return null;
  enObra.set(j, m.tick);
  if (m.poder(j)) return conBotas(m, j);
  if (subio(j)) return vuelveArriba(m, j) ?? pasar(m, j, m.botones[0].x + m.botones[0].w - 16 - yo * 14);
  const antes = vivos(m).some((q) => q.id < j.id && !subio(q));
  return !p.de && p.y > 11 * T && !antes ? pasar(m, j, p.x) : pasar(m, j, 9 * T - yo * 16);
};
/** Una sube con las botas; después empuja con los guantes, o sostiene el botón para que empujen los demás. */
const repartirCosas = (empuja: boolean): Tramo => (m, j, yo) => {
  const h = m.botones[1], b = m.bloques[0];
  if (cajaLista(m)) return null;
  if (!m.compuertas[0].abierta) { enObra.set(j, m.tick); return yo ? 0 : m.poder(j) ? aLaRepisa(m, j) : pasar(m, j, 12 * T); }
  // La que no empuja es la última, o la única.
  if (!empuja && !yo) return Math.abs(j.x - h.x - 12) < 5 && j.piso ? 0 : pasar(m, j, h.x + 12);
  if (m.poder(j) === 'salto') return j.piso ? pulso(m, BAJAR) : 0;
  const libre = m.poderes.find((p) => p.da === 'fuerza' && !p.de);
  if (libre && !m.poder(j) && !vivos(m).some((q) => q.id < j.id && !m.poder(q))) return pasar(m, j, libre.x);
  return j.x < b.x - 60 && !vivos(m).some((q) => pisa(q, h)) && j.x > 32 * T ? 0 : empujarla(m, j);
};
/** La del casco rompe la pared y el piso; las demás esperan a que haya por dónde bajar. */
const rompe: Tramo = (m, j, yo) => {
  if (m.compuertas[0].abierta) return null;
  if (!yo && !m.poder(j)) return pasar(m, j, 10 * T);
  const pide = yo ? (m.grietas.some((g) => g.y === 10 * T) ? 0 : null) : romperPiso(m, j);
  // Si le ocuparon el lugar, va al que queda en la otra punta.
  if (pide === null && encima(m, j)) cedio.add(j);
  return pide ?? pasar(m, j, cedio.has(j) ? 24 * T + 2 : Math.min(29 * T, m.botones.find((b) => b.canal === 'a')!.x + m.botones.find((b) => b.canal === 'a')!.w - 16) - yo * 14);
};
/** Lleva las alas y cruza con otro encima, o espera en el borde a que la lleven. Las demás esperan los puentes. */
const deAlas = (lleva: boolean): Tramo => (m, j, yo) => {
  const [uno, dos] = m.botones, otro = vivos(m).filter((q) => q !== j && alas(m, q)).sort((p, q) => q.x - p.x)[0];
  if (dos.activo) return null;
  if (uno.activo) return alas(m, j) ? (enObra.set(j, m.tick), planear(m, j)) : pasar(m, j, 40 * T - yo * 16);
  if (yo) return 0;
  enObra.set(j, m.tick);
  const sola = alas(m, j) ? regresar(m, j) : null;
  if (sola !== null) return sola;
  if (j.x > 19 * T) return !j.piso ? (alas(m, j) ? DER | SALTAR : 0) : encima(m, j) ? 0 : pasar(m, j, uno.x + 8);
  if (lleva) return alas(m, j) ? llevarCruzando(m, j) : pasar(m, j, 10 * T);
  // Pasó por arriba de las alas y las levantó: las deja.
  if (alas(m, j)) return j.x > 11 * T && j.piso ? pulso(m, BAJAR) : pasar(m, j, 12 * T);
  if (!otro) return pasar(m, j, 14 * T);
  return encima(m, j) ? 0 : Math.abs(otro.x - 14 * T - 6) < 4 && otro.piso ? montar(m, j, otro) : j.piso ? pasar(m, j, 12.5 * T) : 0;
};
/** Toma el escudo y va adelante, o salta por encima, toma el casco y va atrás. Si ya los tienen otros, los sigue. */
const alPuente = (escudo: boolean): Tramo => (m, j, yo) => {
  const e = conEscudo(m), c = conCasco(m), h = m.poderes[0];
  if (cruzaron(m)) return null;
  enObra.set(j, m.tick);
  if (e === j && c === j) return j.piso ? pulso(m, BAJAR) : 0;
  if (e && c) return porElPuente(m, j) || (!yo && j.x < 8 * T && e !== j && c !== j ? pasar(m, j, 7 * T + 8) : 0);
  if (yo || e === j || c === j) return 0;
  if (escudo && !e) return pasar(m, j, 4 * T + 6);
  if (c || h.de) return 0;
  // El escudo se salta: si no, se lo lleva puesto.
  return !e && j.x < 5 * T ? DER | (j.x > 2.7 * T || !j.piso ? SALTAR : pasar(m, j, 3 * T)) : pasar(m, j, h.x);
};
/** Manda el casco solo en la plataforma. Después sube con las botas, o las deja y hace de escalón. Las demás van al botón. */
const mandaCasco = (sube: boolean): Tramo => (m, j, yo) => {
  const c = elCasco(m), base = vivos(m).find((q) => q !== j && enPie(q));
  if (m.abierto || (m.farol.de >= 0 && !enPiso(j))) return null;
  enObra.set(j, m.tick);
  if (enPiso(j)) return porArribaConCasco(m, j);
  if (yo && m.poder(j) && j.x > 14 * T && j.piso) return pulso(m, BAJAR);
  if (vivos(m).some(enPiso)) return 0;
  if (!cascoArriba(m)) {
    if (c.de === j.id) return Math.abs(j.x - CARGA) < 4 && j.piso ? pulso(m, BAJAR) : pasar(m, j, CARGA);
    if (c.x < 3 * T && !c.de) return pasar(m, j, m.botones[0].x + m.botones[0].w - (encima(m, j) ? 60 : 16) - yo * 14);
    // Las botas se saltan, que si no se las lleva puestas; si las levantó igual, las deja.
    if (yo) return 0;
    if (m.poder(j)) return j.piso ? pulso(m, BAJAR) : 0;
    return j.x > 10.6 * T && j.x < 12.6 * T ? DER | SALTAR : pasar(m, j, c.x);
  }
  if (yo) return pasar(m, j, 25 * T + yo * 14);
  if (sube) return m.poder(j) !== 'salto' ? pasar(m, j, m.poderes.find((p) => p.da === 'salto')!.x) : base ? conEscalon(m, j, base) : pasar(m, j, 15 * T);
  return m.poder(j) ? (j.x < 17 * T && j.piso ? pulso(m, BAJAR) : pasar(m, j, 16 * T)) : enPie(j) ? 0 : pasar(m, j, PIE);
};
/** Planea ella, o prende el viento para que planee otro. Las demás esperan su turno. */
const entreVientos = (planea: boolean): Tramo => (m, j, yo) => {
  const a = conLasAlas(m);
  if (vivos(m).every(cruzoElPozo)) return null;
  enObra.set(j, m.tick);
  if (a && cruzoElPozo(a)) return cruzarDeAUno(m, j);
  if (a === j) return planea || yo ? planeando(m, j) : j.x > 7 * T && j.piso ? pulso(m, BAJAR) : pasar(m, j, 8 * T);
  if (yo) return 0;
  return planea && !a ? pasar(m, j, m.poderes[0].x - 1) : prender(m, j);
};


/** Una función, y no una tabla: se arma cuando `personas.ts` ya cargó sus ayudas. */
export const dePoderes = (): Record<string, Record<string, Persona>> => ({
  '11-atados': { 'va adelante': camino(tira, para(42 * T + 2, abre)) },
  '131-el-de-la-cabina': { 'maneja las puertas': camino(enCabina(true), conCampana(false)), 'va por abajo': camino(enCabina(false), conCampana(true)) },
  '29-poca-energia': { 'guarda a otro': camino(dePares(true)), 'espera que la lleven': camino(dePares(false)) },
  '155-uno-despierto-por-vez': { 'sostiene el botón': camino(porTurnos(true), conCampana(false)), 'se deja llevar': camino(porTurnos(false), conCampana(true)) },
  '78-aleteo-a-oscuras': { 'sostiene los botones': camino(aTientas(true), vidrioVolando(false)), 'entra a los cuartos': camino(aTientas(false), vidrioVolando(true)) },
  '129-un-hueco-chiquito': { 'entra por el hueco': camino(deTamanos(true), conCampana(true)), 'lleva la caja': camino(deTamanos(false), conCampana(false)) },
  '160-dos-paredes-altas': { 'hace de escalón': camino(sostienen, entreParedes(true)), 'busca la lámpara': camino(sostienen, entreParedes(false)) },
  '161-por-arriba-o-por-abajo': { 'hace de escalón': camino(paredConHueco(true), conCampana(false)), 'pasa por arriba': camino(paredConHueco(false), conCampana(true)) },
  '162-la-caja-no-sube': { 'lleva la caja': camino(conLaCaja(true)), 'sostiene el botón': camino(conLaCaja(false)) },
  '176-un-solo-par-de-botas': { 'devuelve las botas': camino(devuelveBotas) },
  '44-botas-y-guantes': { 'empuja la caja': camino(repartirCosas(true)), 'sostiene el botón': camino(repartirCosas(false)) },
  '45-casco': { 'rompe todo': camino(rompe, obra(42, (m) => m.compuertas[1].abierta, { meta: 48 * T + 8 })) },
  '46-con-alas': { 'lleva a otro': camino(deAlas(true), porLampara(72)), 'se deja llevar': camino(deAlas(false), porLampara(72)) },
  '130-puente-agrietado': { 'lleva el escudo': camino(alPuente(true), conCampana(false)), 'lleva el casco': camino(alPuente(false), conCampana(true)) },
  '175-el-montacargas': { 'sube con las botas': camino(mandaCasco(true)), 'hace de escalón': camino(mandaCasco(false)) },
  '90-alas-y-viento': { 'planea': camino(entreVientos(true), conCampana(true)), 'prende el viento': camino(entreVientos(false), conCampana(false)) },
  '163-tiros-por-la-espalda': { 'cubre a los demás': camino(cubre, conCampana(false)) },
  '123-al-mismo-paso': { 'marca el paso': camino(marcha) },
});
