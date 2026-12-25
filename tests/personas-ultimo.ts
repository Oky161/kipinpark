// Personas simuladas de "El último tramo". Se suman a las de `personas.ts`: lo que haría alguien que ya sabe la solución.
import { ACCION, BAJAR, DER, IZQ, Jugador, Mundo, SALTAR, T } from '../game/src/sim/mundo';
import type { Hace } from '../game/src/bots/compartido';
import { hacia, pasar, pulso } from '../game/src/bots/andar';
import { arriba, aSalvo, botones, camina, leToca, PUERTAS, sitios } from '../game/src/bots/a-ciegas';
import { lugar } from '../game/src/bots/mitades';
import { esChico } from '../game/src/bots/chicos';
import { desdeHombros } from '../game/src/bots/repisa';
import { cayo, enfrente, llevaA, paso } from '../game/src/bots/guardados';
import { cruzoBarra, enPlataforma, porAbajo, vueltaPorAbajo } from '../game/src/bots/barra';
import { aBordo, colgando, seVe, tirar } from '../game/src/bots/empujados';
import { enTira } from '../game/src/bots/cuerda';
import { donde, enElBorde, guarda, hayLugar, ISLAS, sueltos } from '../game/src/bots/cadena';
import { dosCajas } from '../game/src/bots/dos-cajas';
import { conSalto, cruzo, desdeElBorde, esperanBotas, lasBotas } from '../game/src/bots/turnarse';
import { contraTragon, Papel } from '../game/src/bots/tragon';
import * as cab from '../game/src/bots/lanzar-girar';
import { camino, conCampana, obra, porLampara, sostienen, empuja, encima, enObra, Persona, PERSONAS, salir, Tramo, vivos } from './personas';

/** Una acción cada tanto: apretarla seguido corta la anterior. */
const accion = (m: Mundo) => (m.tick % 40 < 2 ? ACCION : 0);

/** Va hasta ahí y se queda: por unos píxeles no se acomoda. */
const cerca = (m: Mundo, j: Jugador, x: number, margen = 5) => (j.piso && Math.abs(j.x - x) <= margen ? 0 : pasar(m, j, x));

/** "Mitad y mitad": una sí y una no, sostienen o cruzan. Cuando los del otro lado les abren, siguen. */
const enBoton = (m: Mundo, j: Jugador, b: { x: number; w: number }) => (j.piso && j.y + j.h === 10 * T && j.x + j.w > b.x + 1 && j.x < b.x + b.w - 1 ? 0 : pasar(m, j, lugar(m, j, b)));
const porMitades = (cruza: number, conCaja = false): Tramo => (m, j, yo) => {
  for (const [canal, de, a] of [['a', 18, 19], ['c', 42, 49], ['f', 100, 101]] as const) {
    if (conCaja !== (canal === 'f')) continue;
    const [x, y] = m.botones.filter((b) => b.canal === canal).sort((p, q) => p.x - q.x), alla = j.x > a * T;
    if (vivos(m).every((q) => q.x > a * T) && (!conCaja || y.activo)) continue;
    if (alla) return conCaja ? (y.activo ? 0 : DER) : enBoton(m, j, y);
    if (y.activo) return DER | (encima(m, j) ? pulso(m, SALTAR) : pasar(m, j, j.x + 40));
    if (yo % 2 !== cruza) return enBoton(m, j, x);
    return x.activo ? pasar(m, j, (a + 2) * T) : pasar(m, j, de * T - 16 - (yo >> 1) * 13);
  }
  return null;
};
const pared198: Tramo = (m, j, yo, bots) => {
  if (j.x < 60 * T || vivos(m).every((q) => q.x > 76 * T)) return j.x < 60 * T ? pasar(m, j, 62 * T) : null;
  const b = m.botones.find((q) => q.canal === 'd')!;
  if (j.x > 77 * T) return pasar(m, j, b.x + 4 + yo * 13);
  return b.activo ? pasar(m, j, 80 * T) : obra(76, () => false, { meta: b.x + 4, aparta: 2, cerca: true })(m, j, yo, bots);
};

/** "Alguien que empuje": guarda a un bot y lo pasa, o muestra que se puede y espera que la pasen a ella. Las demás esperan atrás. */
const mostro = new WeakSet<Mundo>();
const porElHueco = (lleva: boolean): Tramo => (m, j, yo, bots) => {
  if (j.en) { const q = m.jugadores.find((p) => p.id === j.en)!; return paso(q) && q.piso && !q.andando ? pulso(m, BAJAR) : 0; }
  if (cayo(m)) return null;
  const llevo = llevaA(m, j);
  if (yo) return paso(j) ? null : pasar(m, j, 4 * T - yo * 16);
  if (paso(j)) return llevo ? pasar(m, j, 18 * T) : esChico(j) ? pasar(m, j, 16.5 * T) : empuja(() => 0, 99 * T, cayo)(m, j, yo, bots);
  if (lleva && llevo) return pasar(m, j, 18 * T);
  if (!lleva && llevo) return j.dir < 0 && j.x > 9 * T ? (mostro.add(m), accion(m)) : j.x < 9.9 * T ? pasar(m, j, 10 * T) : IZQ;
  if (!lleva && mostro.has(m)) return cerca(m, j, 9.4 * T);
  const [q] = vivos(m).filter((p) => p !== j && bots.has(p.id) && !p.en).sort((a, b) => b.x - a.x);
  if (!q) return 0;
  if (j.piso && encima(m, j)) return pasar(m, j, q.x + 20);
  // Está a otra altura, sobre el piso fino.
  if (j.piso && q.piso && j.y < q.y - 8) return pulso(m, BAJAR);
  const s = q.x > j.x ? 1 : -1;
  return enfrente(m, j, s) !== q || Math.abs(q.x - j.x) > 6 * T ? pasar(m, j, q.x - 16 * s) : j.dir !== s ? (s > 0 ? DER : IZQ) : accion(m);
};

/** Las que ya están subiendo por alguien. */
const subiendo = new WeakMap<Jugador, Jugador>();
/** Una lámpara sobre un piso fino: salta abajo hasta que alguien se le pone de escalón, o se queda quieta para que suban por ella. Las demás esperan atrás. */
const aLaRepisa = (x: number, piso: number, suelo: number, ofrece: boolean, espera = x - 5 * T): Tramo => (m, j, yo) => {
  if (m.farol.de >= 0) return null;
  if (yo) return cerca(m, j, espera - yo * 14);
  if (j.y + j.h <= piso) return hacia(j, m.farol.x - 1) | (j.piso ? pulso(m, SALTAR) : 0);
  if (ofrece) return encima(m, j) ? IZQ : pasar(m, j, x);
  const pie = vivos(m).find((q) => q !== j && q.piso && q.y + q.h === suelo && Math.abs(q.x - j.x) < 20 && Math.abs(q.x - j.x) >= 6 && !q.andando);
  if (pie && Math.abs(j.x - x) < 26) subiendo.set(j, pie); else if ((j.piso && !encima(m, j)) || Math.abs((subiendo.get(j)?.x ?? x) - x) > 30) subiendo.delete(j);
  enObra.set(j, m.tick);
  if (subiendo.has(j)) return desdeHombros(m, j, subiendo.get(j)!, piso);
  return Math.abs(j.x - x) > 6 ? pasar(m, j, x) : m.tick % 40 < 20 ? pulso(m, SALTAR) : 0;
};

/** "El casco no cruza": la primera se pone el casco y cruza desde los hombros de quien esté en el borde; después rompe. Las demás cruzan de a una y sueltan las botas en el aire. */
const conElCasco: Tramo = (m, j, yo) => {
  const p = lasBotas(m), c = m.poderes.find((q) => q.da === 'romper')!, mias = m.poder(j) === 'salto', borde = 13 * T;
  if (mias || c.de === j.id) enObra.set(j, m.tick);
  if (cruzo(j)) {
    if (mias && esperanBotas(m, j).length) return IZQ | (j.piso ? 0 : pulso(m, BAJAR));
    return !m.grietas.length ? null : yo ? cerca(m, j, 18.4 * T - yo * 14) : c.de === j.id ? pasar(m, j, 24 * T) : 0;
  }
  if (mias) return yo ? (j.piso && j.x < borde - 24 ? pasar(m, j, borde - 12) : conSalto(m, j, 1, esperanBotas(m, j).length > 0)) : pulso(m, BAJAR);
  if (!yo) return c.de === j.id ? desdeElBorde(m, j) : pasar(m, j, c.x);
  if (!j.piso && j.x + j.w > borde + 2) return DER;
  return !p.de && !vivos(m).some((q) => q.id < j.id && q.id > 1 && q.id <= yo && !cruzo(q)) && p.y > 8 * T ? pasar(m, j, p.x) : cerca(m, j, 7.4 * T - yo * 14);
};
/** Con las botas, desde los hombros de otro. Si las tiene un bot, se las pide saltando abajo, o se queda quieta para que suba él. */
const aLaRepisaConBotas = (ofrece: boolean): Tramo => (m, j, yo, bots) => {
  if (m.farol.de >= 0) return null;
  const p = lasBotas(m);
  // El casco ya no hace falta: lo deja apenas pasa.
  if (!ofrece && m.poder(j) === 'romper') return j.x > 24 * T && j.piso ? (m.tick % 20 ? 0 : BAJAR) : pasar(m, j, 25 * T);
  if (!ofrece && !yo && !m.poder(j) && !p.de && p.x > 21 * T) return pasar(m, j, p.x);
  // Si las tiene otra persona, sube ella.
  const suya = vivos(m).find((q) => q.id === p.de && !bots.has(q.id));
  if (suya) return aLaRepisa(29 * T, 3 * T, 8 * T, false, 37 * T)(m, j, suya === j ? 0 : 1 + yo, bots);
  return aLaRepisa(29 * T, 3 * T, 8 * T, ofrece, 37 * T)(m, j, yo, bots);
};

/** "Barra corta, camino largo": la primera va al botón cuando los demás están en la plataforma y después cruza por abajo, o se sube ella y espera. */
const conBarra = (sostiene: boolean): Tramo => (m, j, yo) => {
  if (m.abierto) return null;
  enObra.set(j, m.tick);
  // Ya cruzaron con la lámpara: el botón no hace falta más.
  if (cruzoBarra(j)) return m.farol.de >= 0 && vivos(m).every(cruzoBarra) ? null : cerca(m, j, Math.min(35 * T, m.botones.find((b) => b.canal === 'vidrio')!.x + m.botones.find((b) => b.canal === 'vidrio')!.w - 14) - yo * 13, 6);
  if (porAbajo(j)) return vueltaPorAbajo(m, j);
  const p = m.plataformas[0], otros = vivos(m).filter((q) => q !== j && !porAbajo(q));
  if (sostiene && !yo) return otros.every(cruzoBarra) ? DER : cerca(m, j, otros.every((q) => cruzoBarra(q) || enPlataforma(m, q)) ? 1 * T + 2 : 3 * T);
  if (j.x + 6 >= p.x + p.w) return DER;
  if (enPlataforma(m, j)) return p.x > 24 * T - 2 ? DER : p.x > 14 * T + 1 ? 0 : encima(m, j) ? 0 : cerca(m, j, 14 * T + 2 + yo * 14, 8);
  return p.x > 14 * T + 1 ? cerca(m, j, 12.5 * T - yo * 14) : pasar(m, j, 14 * T + 2 + yo * 14);
};
/** "Lanzados en verde": en las islas grandes, la primera lanza al que tiene más cerca o, si ya mostró que se puede, espera en el borde que la lancen. En las chicas trae al que falta y lo pasa. */
const deIslaEnIsla = (pide: boolean): Tramo => (m, j, yo, bots) => {
  const fin = ISLAS.length - 1, sola = (q: Jugador) => !bots.has(q.id);
  if (j.en) { const q = m.jugadores.find((p) => p.id === j.en)!, k = donde(q); return k > 0 && q.piso && !ISLAS[k].chica && (k === fin || (q.x < ISLAS[k].a + 40 && sueltos(m).filter((v) => donde(v) === k).length > 1)) ? pulso(m, BAJAR) : 0; }
  if (j.tiro || (!j.piso && donde(j) < 0)) return 0;
  const k = donde(j), isla = ISLAS[k], en = (n: number) => sueltos(m).filter((q) => donde(q) === n).sort((p, q) => q.x - p.x);
  enObra.set(j, m.tick);
  if (!isla || (k === fin && sueltos(m).every((q) => donde(q) === fin) && m.jugadores.every((q) => !q.en))) return null;
  const aca = en(k), antes = en(k - 1), lejos = sueltos(m).some((q) => { const d = donde(q); return d >= 0 && d < k - 1; }), borde = isla.b - 14, tira = m.tick % 40 < 2 ? ACCION : 0;
  const mirando = (s: 1 | -1, x: number) => j.piso && Math.abs(j.x - x) <= 6 && j.dir === s, ve = (x: number, s: 1 | -1) => (encima(m, j) && j.piso && Math.abs(j.x - x) > 5 ? hacia(j, x) | pulso(m, SALTAR) : Math.abs(j.x - x) > 5 ? pasar(m, j, x) : j.dir !== s ? (s > 0 ? DER : IZQ) : 0);
  if (guarda(m, j)) return mirando(1, borde) ? (hayLugar(m, j, k) ? tira : 0) : ve(borde, 1);
  const solo = antes.length === 1 && !lejos;
  if (antes.length && !antes.some((q) => guarda(m, q)) && (isla.chica ? aca.length === 1 && (solo || !ISLAS[k - 1].chica) : solo && aca[aca.length - 1] === j && aca.every(sola)))
    return mirando(-1, isla.a + 5) ? (enElBorde(antes[0], k - 1) ? tira : 0) : ve(isla.a + 5, -1);
  const primera = aca.filter(sola).sort((p, q) => p.id - q.id)[0] === j, atras = aca.filter((q) => sola(q) && q.id < j.id).length;
  if (isla.chica) return aca.length > 1 && aca[0] === j ? (mirando(-1, borde) ? tira : ve(borde, -1)) : aca.length > 1 ? 0 : ve(borde, 1);
  if (k === fin) return ve(124 * T - atras * 16, 1);
  const empieza = primera && !antes.length && !lejos && !en(k + 1).length && !m.jugadores.some((q) => q.tiro) && aca.length > 1;
  if (empieza && !(pide && k > 0 && aca.some((q) => bots.has(q.id)))) return mirando(-1, borde) ? tira : ve(borde, -1);
  // Las demás no se le ponen adelante.
  const guia = aca.filter((q) => sola(q) && q.id < j.id).sort((p, q) => q.id - p.id)[0];
  // Si la que lo pide es otra persona y la tiene justo adelante, la lanza ella.
  if (pide && guia && k > 0 && !antes.length && !lejos && !en(k + 1).length && enElBorde(guia, k) && guia.x - j.x < 30 && guia.x > j.x && j.piso && !m.jugadores.some((q) => q.tiro)) return j.dir > 0 ? tira : DER;
  // Ni a quien tiene que llegar al borde con otra guardada; y sobre otro no se queda.
  const x = Math.min(aca.some((q) => q !== j && guarda(m, q)) ? borde - 40 : borde, guia ? guia.x - 16 : borde);
  return j.piso && encima(m, j) && Math.abs(j.x - x) < 14 ? IZQ : ve(x, 1);
};
/** Con un personaje para todos: aprieta lo suyo, y cada cambio le lleva `tarda` pasos. */
const aSuRitmo = (hace: Hace, tarda: number): Persona => {
  const colas = new WeakMap<Jugador, { t: number; c: number[] }>();
  return (m) => {
    const q = colas.get(m.jugadores[0]) ?? { t: -1, c: [] };
    colas.set(m.jugadores[0], q);
    if (q.t !== m.tick) { q.t = m.tick; q.c.push(hace(m)); }
    const p = q.c[Math.max(0, q.c.length - 1 - tarda)];
    return (p & ~SALTAR) | pulso(m, p & SALTAR);
  };
};

/** Cuánto hace que están todos a salvo. */
const juntos = new WeakMap<Mundo, number>();
/** "Techo a ciegas": la primera da vuelta a todos cuando nadie quedó sin piso ni techo; en las compuertas pasa, o se queda en el botón. Las demás van con ella. */
const aOscuras = (sostiene: boolean): Tramo => (m, j, yo, bots) => {
  enObra.set(j, m.tick);
  const quieto = vivos(m).length === m.jugadores.length && vivos(m).every((q) => q.piso && !q.andando && aSalvo(m, q));
  if (!quieto) juntos.set(m, m.tick);
  const gira = !yo && quieto && m.tick - (juntos.get(m) ?? 0) > 25 ? pulso(m, ACCION) : 0, toca = leToca(j), a = botones(m, 0), b = botones(m, 1);
  // Si otro le ocupa el lugar, se queda donde está.
  const ve = (x: number, y = gira, sirve = true) => {
    const ocupado = sirve && Math.abs(j.x - x) < 8 * T && vivos(m).some((q) => q !== j && q.s === j.s && q.piso && !q.andando && Math.abs(q.x - x) < 12);
    return Math.abs(j.x - x) > (arriba(j) ? 1 : 6) && !(ocupado && !arriba(j) && aSalvo(m, j)) ? (ocupado && arriba(j) ? IZQ : camina(m, j, x, arriba(j) ? 1 : 5)) : arriba(j) ? IZQ : y;
  };
  /** Su lugar entre dos casillas o, si se lo ocuparon, el primero libre. */
  const lugar = (de: number, a: number) => {
    const suyo = sitios(de, a)[yo], otros = vivos(m).filter((q) => q !== j && q.s === j.s && q.piso && !q.andando && !arriba(q)).map((q) => q.x);
    if (!otros.some((x) => Math.abs(x - suyo) < 12)) return suyo;
    const libre = sitios(de, a, otros)[0] ?? suyo;
    return libre < j.x + 14 && j.x >= de * T - 10 && !arriba(j) ? j.x : libre;
  };
  /** Entre las personas que están de `x` para allá, la que está más cerca del botón. */
  const turnoDe = (x: number, boton: number) => vivos(m).filter((q) => !bots.has(q.id) && q.x > x * T).sort((p, q) => Math.abs(p.x - boton) - Math.abs(q.x - boton) || p.id - q.id).indexOf(j);
  // Con dos ya no queda mucho lugar: las otras van un lugar atrás.
  if (toca) return yo > 1 && toca.es[2] - toca.es[1] < 3 ? (vivos(m).some((q) => q.x > toca.es[2] * T + 40) ? ve(sitios(toca.es[1], toca.es[2])[yo - 2]) : 0) : ve(sitios(toca.es[1], toca.es[2])[yo]);
  // En cada compuerta: `k`, cuál es.
  const compuerta = (k: 0 | 1): number => {
    const p = PUERTAS[k], c = botones(m, k).sostiene, paso = (q: Jugador) => q.x >= p.de * T - 10;
    // Si un bot ya sostiene el botón, pasa ella.
    const suyo = vivos(m).some((q) => q !== j && bots.has(q.id) && q.s === j.s && q.piso && !q.andando && q.x + q.w > c.x && q.x < c.x + c.w);
    if (sostiene && !yo && !(suyo && (arriba(j) || j.x < c.x - 6))) return vivos(m).every((q) => q === j || paso(q)) ? ve(p.espera * T, gira, false) : ve(c.x + 4, 0, false);
    return paso(j) || m.compuertas[k].abierta || j.x > m.compuertas[k].x - 14 ? ve(lugar(p.de, p.a), gira, false) : ve(m.compuertas[k].x - 18 - yo * 14, 0, false);
  };
  if (j.s > 0) {
    if (b.fija.activo && j.x > 97 * T) return null;
    if (j.x < 84 * T) return !a.fija.activo && vivos(m).some((q) => q.x < 56 * T) ? ve(68 * T - yo * 14) : a.fija.activo ? ve(lugar(78, 84)) : compuerta(0);
    if (j.x < 97 * T) return a.fija.activo ? (vivos(m).some((q) => q.x < 77.3 * T) ? 0 : gira) : turnoDe(86, a.fija.x) ? 0 : ve(a.fija.x, 0, false);
    return j.x < 103 * T ? 0 : ve(b.fija.x + 8 - turnoDe(103, b.fija.x) * 14, 0, false);
  }
  if (j.x < 74 * T) return gira;
  if (!a.fija.activo) return j.x < 77.3 * T ? (vivos(m).some((q) => q !== j && q.x > 77.3 * T && q.x < 87.2 * T) ? 0 : gira) : ve(lugar(88, 96), vivos(m).some((q) => q.x > 77.3 * T && q.x < 87.2 * T) ? 0 : gira);
  return compuerta(1);
};

/** "Atados y empujados": la primera salta al botón del pozo, se deja colgar para que la suban y espera la plataforma. Las demás la siguen de cerca, y suben a quien tengan colgado al lado. */
const atadas: Tramo = (m, j, _yo, bots) => {
  enObra.set(j, m.tick);
  const esBot = (q: Jugador) => bots.has(q.id), SUELO = 8 * T, pies = j.y + j.h, prendido = m.puentes[0].firme, p = m.plataformas[0];
  const firme = (x: number) => { const c = Math.floor(x / T); return m.nivel.mapa[8][c] === '#' || (prendido && c >= 26 && c < 32) || (x >= p.x && x < p.x + p.w); };
  const caido = colgando(m, SUELO);
  if (caido === j) return 0;
  if (caido && j.piso && pies <= SUELO) return tirar(m, j, caido, esBot);
  if (pies > SUELO + 4) return !j.piso ? (prendido || j.x < 25 * T ? 0 : hacia(j, 26.6 * T)) : prendido ? IZQ : hacia(j, 26.6 * T);
  if (!j.piso) return DER;
  const [guia, atras] = enTira(m, j, esBot);
  // Tira de la cuerda: espera a que el de atrás esté a mano.
  const lejos = atras && !atras.dentro && j.x - atras.x > 44;
  if (guia && !guia.dentro) {
    const x = guia.x - 15, sube = aBordo(m, j, m.jugadores.find((q) => !esBot(q))!, esBot);
    if (sube !== null) return sube;
    if (guia.y + guia.h > SUELO + 4) return 0;
    if (j.x < x && !firme(j.x + 8)) return guia.piso && guia.x > j.x + 1.5 * T && !lejos && seVe(m, j) && pulso(m, SALTAR) ? DER | SALTAR : 0;
    return j.x < x - 4 && !lejos ? pasar(m, j, x) : 0;
  }
  // Recién subida queda en el borde: se mete, y sale cuando el de atrás está pegado.
  const alBorde = !firme(j.x + 11);
  if (lejos || (alBorde && atras && !atras.dentro && (!atras.piso || j.x - atras.x > 30))) return j.x > 23.4 * T && j.x < 26 * T - 12 && prendido ? IZQ : 0;
  if (j.x < 24 * T && !prendido) return j.x < 24 * T - 13 ? pasar(m, j, 24 * T - 12) : m.camara() < 6 * T ? 0 : pulso(m, SALTAR) && DER | SALTAR;
  // Espera a que la plataforma llegue y a que estén todos al lado.
  if (j.x < 51 * T && j.x > 49 * T - 4 && !(p.x < 50 * T + 3 && m.jugadores.every((q) => q.dentro || j.x - q.x < m.jugadores.length * 15))) return 0;
  // Arriba de la plataforma se corre hasta la punta y espera.
  if (j.x >= p.x - 8 && j.x < p.x + p.w && p.x < 57 * T) return hacia(j, p.x + p.w - 14, 1);
  return firme(j.x + 8) ? DER : seVe(m, j) && pulso(m, SALTAR) ? DER | SALTAR : 0;
};

/** Con los dientes, la primera se pone el casco o sube a lanzar; si son varias, la segunda hace lo otro. Si el casco lo tiene otro, lanza una sola. */
const vence = (roles: [Papel, Papel]): Persona => (m, j, yo, bots) => {
  if (m.jefe!.vencido) return salir(m, j);
  const casco = m.jugadores.find((q) => m.poder(q) === 'romper'), tira = casco && m.jugadores.find((q) => q !== casco && !bots.has(q.id));
  return contraTragon(m, j, casco === j ? 'casco' : casco ? (tira === j ? 'tira' : 'espera') : roles[yo] ?? 'espera', accion(m));
};

/** "Lanzar de cabeza": en cada orilla decide la primera que haya. Lanza a los demás o, si ya mostró que se puede, espera en el borde que la lancen; al final sostiene el puente colgada, o cruza y trae a quien lo sostiene. */
const deCabeza = (pide: boolean): Persona => { const hace = camino(porOrillas(pide)); return (m, j, yo, bots) => cab.sinEntrar(m, j, hace(m, j, yo, bots)); };
const porOrillas = (pide: boolean): Tramo => (m, j, yo, bots) => {
  enObra.set(j, m.tick);
  const tira = accion(m), sola = (q: Jugador) => !bots.has(q.id);
  if (j.en) return cab.llego(m, j) ? cab.sale(m, j) : 0;
  if (j.tiro) return 0;
  const k = cab.orilla(j), isla = cab.ORILLAS[k], [cuelga, boton] = m.botones;
  if (!isla) return j.piso ? cab.camina(m, j, j.x < cab.ORILLAS[2].a ? 60 * T : 110 * T) : cab.enElAire(j);
  const todos = cab.libres(m), aca = todos.filter((q) => cab.orilla(q) === k).sort((p, q) => q.x - p.x || p.id - q.id), borde = isla.b - 14;
  const jefa = aca.filter(sola).sort((p, q) => p.id - q.id)[0], soy = jefa === j, tras = aca.filter((q) => sola(q) && q.id < j.id).length;
  if (cab.guardado(m, j) && (k >= 3 || j.s !== isla.s)) return 0;
  if (cab.guardado(m, j)) return cab.mirando(j, borde, 1) ? (cab.cabe(m, j, k) ? tira : 0) : cab.mira(m, j, borde, 1);
  if (k === cab.FIN && j.s > 0 && !cab.faltan(m, k) && m.jugadores.every((q) => !q.en)) { enObra.delete(j); return null; }
  if (cab.loEspera(m, j)) return 0;
  const [de, hasta] = cab.firme(m, j, k), a = k === cab.FIN && j.s > 0 ? 115 * T : hasta, alTecho = !k && j.x < cab.POZO.b && (soy || aca.some((q) => sola(q) && q !== j && (q.s < 0 || q.x > cab.POZO.a)));
  if (cab.montado(m, j) && !alTecho) return cab.rumbo(j, !k && j.x < cab.POZO.b ? 3 * T : m.tick % 1000 < 700 || (k > 0 && j.x < de + 2 * T) ? a - 15 : de + 15) | (m.tick % 60 < 20 ? pulso(m, SALTAR) : 0);
  if (!j.piso) return cab.enElAire(j);
  const corre = cab.estorba(m, j);
  if (corre) return cab.camina(m, j, corre);
  // Con alguien de cada lado, se va a la punta: ahí no tiene a nadie enfrente.
  const medio = cab.enfrente(m, j, j.dir) && cab.enfrente(m, j, -j.dir, 12), punta = [j.x < cab.POZO.b ? 12.6 * T : 26.4 * T, 51 * T, 74.5 * T, 100.5 * T, 109.5 * T][k];
  const vuelta = (s: number, x: number) => (j.s === s ? null : cab.daVuelta(m, j, !k && j.x > cab.POZO.b + 8 ? 4 : undefined) && !medio ? cab.girar(m, j, s as 1 | -1, tira) : cab.camina(m, j, medio ? punta - (k < cab.FIN && j.x > cab.POZO.a ? tras * 16 : 0) : x));
  // Las demás hacen lo que hace la primera, un poco atrás.
  const atras = (x: number, s: number) => vuelta(s, k ? (isla.a + isla.b) / 2 : 24 * T) ?? cab.camina(m, j, x - tras * 16, 5);
  if (!k && j.x < cab.POZO.b) return alTecho ? (j.s > 0 && j.x < (j.dir < 0 ? 4 : 6) * T ? cab.camina(m, j, 7 * T) : vuelta(-1, 13 * T - 6) ?? cab.camina(m, j, 26 * T)) : cab.camina(m, j, 11 * T - tras * 16, 5);
  if (!k && j.s < 0 && j.x < (j.dir < 0 ? 22.5 : 24) * T - tras * 16) return cab.camina(m, j, 26 * T - tras * 16);
  const antes = k ? todos.filter((q) => cab.orilla(q) === k - 1) : [], lejos = m.jugadores.some((q) => q.muerto) || (k > 1 && cab.faltan(m, k - 1));
  // Quedó uno solo del otro lado y no hay ningún bot de este: lo trae ella.
  if (k && k !== 2 && k < cab.FIN && antes.length === 1 && !lejos && soy && !aca.some((q) => bots.has(q.id)) && !cab.guardado(m, antes[0]))
    return vuelta(cab.ORILLAS[k - 1].s, isla.a + 3 * T) ?? (cab.mirando(j, isla.a + 5, -1) ? (cab.alBorde(antes[0], k - 1) ? tira : 0) : cab.mira(m, j, isla.a + 5, -1));
  if (k === cab.FIN) {
    const quedan = todos.filter((q) => cab.orilla(q) < cab.FIN), [u] = quedan;
    if (soy && quedan.length === 1 && u.s < 0 && !m.jugadores.some((q) => q.muerto) && (bots.has(u.id) || !aca.some((q) => bots.has(q.id))))
      return vuelta(-1, 111 * T) ?? (cab.mirando(j, 108 * T + 7, -1) ? tira : cab.mira(m, j, 108 * T + 7, -1));
    const abajo = vuelta(1, 112 * T);
    if (abajo !== null) return abajo;
    if (quedan.length || m.jugadores.some((q) => q.muerto || q.en)) return cab.camina(m, j, soy ? 110.5 * T : 116 * T - tras * 16, 5);
    enObra.delete(j);
    return null;
  }
  if (k === 3) {
    const x = 98 * T;
    if (cab.faltan(m, 3)) return cab.camina(m, j, x - 16 - tras * 16, 5);
    if (soy && (!pide || !aca.some((q) => bots.has(q.id))) && !aca.some((q) => q !== j && q.s < 0 && q.x > 99 * T)) return vuelta(-1, 96 * T) ?? cab.camina(m, j, cab.CUELGA);
    const abajo = vuelta(1, 96 * T);
    if (abajo !== null) return abajo;
    if (cuelga.activo && m.puentes.every((p) => p.firme)) return cab.camina(m, j, 112 * T);
    return soy ? cab.camina(m, j, 101 * T) : cab.camina(m, j, x - tras * 16, 5);
  }
  if (k === 2 && !boton.activo) return soy ? vuelta(1, 62 * T) ?? cab.camina(m, j, boton.x + 8) : cab.camina(m, j, 72 * T - tras * 16, 5);
  if (k === 1 && boton.activo) return vuelta(1, 46 * T) ?? cab.camina(m, j, 61 * T);
  // Espera a que estén todos de este lado.
  if (cab.faltan(m, k)) return cab.camina(m, j, isla.b - 5 * T - tras * 16, 5);
  if (!soy) {
    // Se lo pide otra persona y la tiene justo adelante: la lanza ella.
    if (pide && k && jefa.x > borde - 10 && jefa.dir > 0 && jefa.piso && j.s === isla.s && jefa.s === j.s && jefa.x - j.x < 8 * T && !aca.some((q) => q.x > j.x && q !== jefa)) return j.dir > 0 ? tira : DER;
    return atras(borde - 3 * T, isla.s);
  }
  const gira = vuelta(isla.s, k ? (isla.a + isla.b) / 2 : 26.4 * T);
  if (gira !== null) return gira;
  // Otro lleva a alguien guardado y no llega al borde: le deja el lugar.
  if (aca.some((q) => q !== j && cab.guardado(m, q))) return cab.camina(m, j, borde - 44, 5);
  if (aca.length === 1 || (pide && k > 0 && aca.some((q) => bots.has(q.id)))) return cab.mirando(j, borde, 1) ? 0 : cab.mira(m, j, borde, 1);
  return cab.mirando(j, borde, -1) ? (cab.cabe(m, j, k) && aca[1].s === j.s && aca[1].piso ? tira : 0) : cab.mira(m, j, borde, -1);
};

Object.assign(PERSONAS, {
  '109-lanzar-de-cabeza': { 'lanza a los demás': deCabeza(false), 'pide que la lancen': deCabeza(true) },
  '117-el-tragon': { 'se pone el casco': vence(['casco', 'tira']), 'sube a lanzar': vence(['tira', 'casco']) },
  '198-mitad-y-mitad': { 'sostiene primero': camino(porMitades(0), pared198, porMitades(0, true), porLampara(126)), 'pasa primero': camino(porMitades(1), pared198, porMitades(1, true), porLampara(126)) },
  '114-atados-y-empujados': { 'baja al pozo': camino((m, j, yo, bots) => (m.abierto && j.x > 97 * T ? null : atadas(m, j, yo, bots))) },
  '111-techo-a-ciegas': { 'pasa primero': camino(aOscuras(false)), 'sostiene los botones': camino(aOscuras(true)) },
  '115-lanzados-en-verde': { 'lanza primero': camino(deIslaEnIsla(false)), 'pide que la lancen': camino(deIslaEnIsla(true)) },
  '193-el-casco-no-cruza': { 'lleva el casco y sostiene': camino(conElCasco, conCampana(false)), 'lleva el casco y va a la lámpara': camino(conElCasco, conCampana(true)) },
  '194-un-tuki-y-dos-cajas': { 'aprieta lo suyo': aSuRitmo(dosCajas, 0), 'tarda en reaccionar': aSuRitmo(dosCajas, 12) },
  '195-barra-corta-camino-largo': { 'sostiene y va por abajo': camino(conBarra(true)), 'se sube a la plataforma': camino(conBarra(false)) },
  '196-alguien-que-empuje': { 'pasa a un bot': camino(sostienen, porElHueco(true), aLaRepisa(35 * T, 8 * T, 10 * T, false)), 'espera que la pasen': camino(sostienen, porElHueco(false), aLaRepisa(35 * T, 8 * T, 10 * T, true)) },
} as Record<string, Record<string, Persona>>);
