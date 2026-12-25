// Personas simuladas de "Mezclas". Se suman a las de `personas.ts`.
import { ACCION, BAJAR, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../game/src/sim/mundo';
import { pasar } from '../game/src/bots/andar';
import { alFinal, aLaRepisa, enRepisa, fijo, grupo, OTRA } from '../game/src/bots/aterrizar';
import { conIman, cruzar, lista, paso, patea, porPatear, soltar } from '../game/src/bots/cabezazo';
import { enCinta, viajar } from '../game/src/bots/cinta';
import { esChico, esGrande } from '../game/src/bots/chicos';
import { pisa } from '../game/src/bots/comun';
import { adentro, pendientes, porAbajo, porArriba } from '../game/src/bots/duenos';
import { enCuadro } from '../game/src/bots/cuadro';
import { contraViento, cruzaron, despierto, HASTA } from '../game/src/bots/dormidos';
import { aRomper, FIN, manejo, subir } from '../game/src/bots/luna';
import { cuelga, enPozo, enSoga, llevaAlPortal, orilla, tirar, tirarse, vecinos } from '../game/src/bots/soga';
import { cubiertos, enTunel, filaDelTunel } from '../game/src/bots/tunel';
import { camino, conCampana, empuja, enObra, Persona, PERSONAS, sinPausa, subido, Tramo, vivos } from './personas';

/** Toma el escudo y va adelante por el túnel, o lo salta y va por la galería. Quien lo tenga va adelante; las demás se suman a la fila de abajo. */
const conEscudo = (galeria: boolean): Tramo => (m, j, yo) => {
  if (m.canones[0].apagado) return null;
  enObra.set(j, m.tick);
  const escudo = vivos(m).find((q) => q.id === m.escudos[0].de), arriba = galeria && !yo && escudo !== j;
  // Toma carrera y lo pasa de un salto.
  if (arriba && !escudo && j.x < 10.8 * T) return !j.piso ? DER | SALTAR : j.x < 8.85 * T ? pasar(m, j, 12 * T) : j.x < 9 * T ? DER | SALTAR : IZQ;
  if (!arriba && escudo !== j && (yo || escudo) && !(escudo && enTunel(escudo) && escudo.x > 24 * T)) return pasar(m, j, (escudo ? 15 : 7) * T - yo * 16);
  return cubiertos(m, j, filaDelTunel(m, vivos(m).filter((q) => q === j ? !arriba : arriba || enTunel(q))), arriba);
};

const mira = (j: Jugador, s: 1 | -1) => (j.dir === s ? 0 : s > 0 ? DER : IZQ);
/** Empuja las dos cajas, o se queda mirando al fantasma y viaja de espaldas en la cinta. Las demás empujan. */
const deEspaldas = (cuida: boolean): Tramo => (m, j, yo, bots) => {
  const [, dos] = m.bloques, [a, f] = ['a', 'f'].map((c) => m.botones.find((b) => b.canal === c)!), mio = cuida && !yo;
  if (j.x > dos.x + dos.w && dos.y + dos.h > 10 * T) return null;
  enObra.set(j, m.tick);
  if (!a.activo) return mio ? mira(j, -1) : empuja(() => 0, 90 * T)(m, j, yo, bots);
  if (dos.y + dos.h > 10 * T) return pasar(m, j, 62 * T);
  if (mio && f.activo) return mira(j, -1);
  // Primero se juntan cerca de la caja.
  if (mio) return enCinta(j) || j.x > 38 * T ? viajar(m, j) : pasar(m, j, 41 * T);
  return empuja(() => 1, 90 * T)(m, j, yo, bots);
};

/** Sabe que tiene que crecer; o entra chica a mirar, sostiene la puerta un rato y, si nadie pudo entrar, sale a crecer. */
const duena = (chica: boolean): Tramo => (m, j, yo) => {
  const [b, e1, f1] = ['d', 'e', 'f'].map((c) => m.botones.find((q) => q.canal === c)!), faltan = pendientes(m), soy = m.bloques[0].de === j.id ? 0 : m.bloques[1].de === j.id ? 1 : 2;
  if (adentro(j) && f1.activo) return null;
  enObra.set(j, m.tick);
  const listo = soy < 2 && [e1, f1][soy].activo, v = visto.get(j) ?? 0;
  if (adentro(j) && b.activo && pisa(j, b)) visto.set(j, v + 1);
  const miro = v > 200 || !chica || yo > 1 || e1.activo, turno = soy === 0 || (soy === 1 && e1.activo);
  if (chica && !miro && !listo && !(adentro(j) && !esChico(j))) return yo && m.jugadores.some((q) => q !== j && esChico(q)) ? espera(m, j, yo) : porAbajo(m, j, b.x + 4);
  // El primer dueño ya es grande y espera arriba de la pared: le abre.
  if (soy === 1 && !e1.activo && !vivos(m).some((q) => q !== j && esChico(q)) && vivos(m).some((q) => q.id === m.bloques[0].de && esGrande(q))) return porAbajo(m, j, b.x + 4);
  if (soy < 2 && !listo && !(adentro(j) && esGrande(j))) return turno ? porArriba(m, j) : espera(m, j, yo);
  if (adentro(j)) {
    // Ya empujó lo suyo: si falta alguien, le sostiene la puerta.
    const otra = faltan.some((q) => q !== j);
    if (soy < 2 && !listo) return soy && !e1.activo ? pasar(m, j, 16 * T) : pasar(m, j, m.bloques[soy].x - j.w - 1) || DER;
    return otra ? (m.jugadores.some((q) => q !== j && pisa(q, b)) ? 0 : pasar(m, j, b.x + 2)) : pasar(m, j, 21 * T - yo * 16);
  }
  return e1.activo ? porAbajo(m, j, 20 * T) : espera(m, j, yo);
};
/** Atrás de lo que achica, sin pararse sobre nadie. */
const espera = (m: Mundo, j: Jugador, yo: number) => (j.x < 4.2 * T && !subido(m, j) ? 0 : pasar(m, j, 4 * T - yo * 13));
const visto = new WeakMap<Jugador, number>();

/** Con las botas cruza primero, sube a los demás y busca la lámpara. Las otras van atadas atrás. */
const conBotas: Tramo = (m, j, yo) => {
  if (orilla(j) === 2 && vivos(m).every((q) => orilla(q) === 2 && !enPozo(q))) return null;
  enObra.set(j, m.tick);
  if (llevaAlPortal(m, j)) return pasar(m, j, m.portal.x + 2);
  if (yo) return enSoga(m, j);
  if (!m.poder(j)) return pasar(m, j, m.poderes[0].x);
  const sube = tirar(m, j), va = m.farol.de < 0 ? -1 : 1, aca = orilla(j), n = vecinos(m, j)[1];
  if (sube !== null) return sube;
  if (cuelga(j)) return 0;
  if (!j.piso) return (m.farol.de < 0 ? IZQ : DER) | SALTAR;
  // Espera a que crucen todas antes de seguir.
  if (vivos(m).some((q) => (orilla(q) - aca) * va < 0 || !q.piso && q !== j)) return n && orilla(n) === aca ? 0 : Math.abs(j.x - (va < 0 ? 9 : 14.5) * T - (aca === 2 ? 15 * T : 0)) < 6 ? 0 : pasar(m, j, (va < 0 ? 9 : 14.5) * T + (aca === 2 ? 15 * T : 0));
  if (va < 0 && !aca) return pasar(m, j, m.farol.x);
  return aca === 2 ? pasar(m, j, m.portal.x) : tirarse(m, j, va, SALTAR);
};

/** Se pone el casco y se baja a romper cada muro; o lo deja y solo maneja. */
const enLaLuna = (casco: boolean): Tramo => (m, j, yo) => {
  const v = m.vehiculo!, p = m.poderes[0];
  if (v.muerto || j.muerto) return 0;
  // Manejando no se distrae: frena tarde quien no mira.
  if (v.vx) sinPausa.set(j, m.tick);
  const baja = m.tick % 30 < 6 ? BAJAR : 0;
  if (v.x >= FIN && !v.vx) return j.auto > 0 ? baja : null;
  if (v.x >= FIN && j.auto <= 0 && j.x > FIN) return null;
  enObra.set(j, m.tick);
  if (casco && !yo && !p.de && v.x < 20 * T) return pasar(m, j, p.x);
  if (yo && !p.de && casco && v.x < 20 * T) return 0;
  const r = m.poder(j) === 'romper' ? aRomper(m, j) : null;
  if (r !== null) return j.auto > 0 ? baja : r;
  // Sin casco lo salta de lejos, para no llevárselo.
  if (j.auto <= 0) return !p.de && j.x < 11 * T ? (j.x < 7.4 * T && j.piso ? pasar(m, j, 7.6 * T) : DER | (j.x > 7.4 * T ? SALTAR : 0)) : subir(m, j);
  // Si el carro no arranca, prueba sus teclas.
  return m.jugadores.every((q) => q.auto > 0) ? (manejo(m) | (!v.vx && m.tick % 40 < 4 ? SALTAR | IZQ : 0)) & m.reparto.get(j.id)! : 0;
};

/** Guarda a quien duerme al lado y cruza; `vuelve`: además busca a los que quedaron. */
const cargando = (vuelve: boolean): Tramo => (m, j) => {
  if (m.abierto || cruzaron(m)) return j.en ? (m.tick % 30 < 4 ? BAJAR : 0) : null;
  enObra.set(j, m.tick);
  if (!vuelve && j.y + j.h === 9 * T && j.x >= HASTA + 13 * m.jugadores.length && !j.en && !m.jugadores.some((q) => q.en === j.id)) return 0;
  const t = contraViento(m, j);
  // Una apretada por vez, no una por cuadro.
  return t & (ACCION | BAJAR) || (t === 0 && despierto(m, j) && j.en) ? (m.tick % 30 < 4 ? (j.en ? BAJAR : ACCION) : 0) : t;
};

/** Vuela hasta la primera repisa; después cruza su grupo, o se queda sosteniendo el puente. */
const volando = (cruza: boolean): Tramo => (m, j, yo) => {
  if (j.x > OTRA - 10 && (j.piso || fijo(m))) return fijo(m) ? (m.jugadores.every((q) => q.dentro || q.x > OTRA - 14) ? (yo && m.farol.de >= 0 && m.farol.de !== j.id && !m.abierto ? pasar(m, j, m.portal.x + 34 + yo * 14) : null) : pasar(m, j, m.portal.x - 14)) : pasar(m, j, OTRA + 2);
  enObra.set(j, m.tick);
  // En el aire nadie se distrae.
  if (!j.piso) sinPausa.set(j, m.tick);
  if (fijo(m)) return alFinal(m, j);
  const van = (cruza && !grupo(m, j)) || j.x > 20 * T;
  if (j.x < 11 * T || (!enRepisa(j) && j.x < 20 * T && !van)) return aLaRepisa(m, j, 14 * T + yo * 16, 13 * T);
  // Sale cuando ya hay quien sostenga.
  if (!van || (j.piso && j.x < 20 * T && !m.jugadores.some((q) => enRepisa(q) && grupo(m, q)))) return 0;
  return j.x < 24 * T ? aLaRepisa(m, j, 26 * T + yo * 16, 8 * T) : aLaRepisa(m, j, OTRA + 4, 13 * T);
};

/** La primera lleva el imán, o patea la pelota y vuelve al botón; las demás sostienen. */
const alTecho = (iman: boolean): Tramo => (m, j, yo) => {
  const [q] = m.poderes, todos = m.compuertas.find((c) => c.canal === 'todos')!, baja = m.tick % 30 < 4 ? BAJAR : 0;
  if (todos.abierta) return m.poder(j) ? baja : null;
  enObra.set(j, m.tick);
  if (lista(m)) {
    if (m.poder(j)) { const t = soltar(m, j); return t & (DER | IZQ) ? t : baja; }
    return j.x > 40 * T || m.jugadores.every((v) => m.poder(v) !== 'techo' || v.x > 43 * T) ? cruzar(m, j, 65 * T - yo * 14) : 0;
  }
  // El imán lo lleva la primera; patea la segunda, o la primera si no lo lleva.
  if (iman && !yo && (!q.de || q.de === j.id)) return m.poder(j) || paso(j) ? conIman(m, j) : pasar(m, j, q.x);
  // Lo levantó al pasar: se hace cargo.
  if (m.poder(j)) return conIman(m, j);
  const patear = !yo;
  // Hasta que alguien lo tenga, espera al lado de la pelota; el imán lo pasa de un salto.
  if (patear && !q.de && !m.jugadores.some(paso)) return j.x > 20.2 * T ? 0 : j.x > 15.6 * T ? DER | SALTAR : pasar(m, j, 16 * T);
  if (patear && porPatear(m)) return m.jugadores.some((v) => v.id === q.de && v.s < 0) ? patea(m, j) : 0;
  return pasar(m, j, 12 * T + Math.min(41, m.botones.find((b) => b.canal === 'x')!.w - 8) - yo * 13);
};

/** Aprieta lo suyo. Si salta otro, frena en el borde hasta ver el salto; en el aire no se distrae. */
const enElCuadro: Persona = (m, j, yo) => {
  const p = enCuadro(m), mias = m.mandos[yo].b;
  if (!j.piso) sinPausa.set(j, m.tick);
  return p & SALTAR && j.piso && !(mias & SALTAR) && !m.mandos.some((q) => q.ya & SALTAR) ? 0 : p;
};

Object.assign(PERSONAS, {
  '100-escudo-a-oscuras': { 'lleva el escudo': camino(conEscudo(false)), 'va por la galería': camino(conEscudo(true)) },
  '104-de-espaldas-en-la-cinta': { 'empuja las cajas': camino(deEspaldas(false)), 'mira y viaja': camino(deEspaldas(true)) },
  '101-el-dueno-tiene-que-crecer': { 'crece y empuja': camino(duena(false), conCampana(false)), 'entra chica a mirar': camino(duena(true), conCampana(true)) },
  '103-botas-y-cuerda': { 'cruza con las botas': camino(conBotas) },
  '102-cargar-al-dormido': { 'carga y vuelve': camino(cargando(true), conCampana(false)), 'carga y espera': camino(cargando(false), conCampana(true)) },
  '105-cabezazo-desde-el-techo': { 'lleva el imán': camino(alTecho(true)), 'patea la pelota': camino(alTecho(false)) },
  '106-aterrizar-antes-de-dormir': { 'cruza': camino(volando(true), conCampana(true)), 'sostiene el puente': camino(volando(false), conCampana(false)) },
  '107-un-tuki-en-cuadro': { 'aprieta lo suyo': enElCuadro },
  '108-carro-en-la-luna': { 'lleva el casco': camino(enLaLuna(true)), 'deja el casco': camino(enLaLuna(false)) },
});
