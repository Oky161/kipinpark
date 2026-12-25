// Planes de bots del mundo "Cada uno lo suyo".
import { DER, IZQ, Jugador, Mundo, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { acompanan, avanzar, bajarse, Bot, dejar, encima, filaEn, fin, hacia, ir, llegar, lugar, montar, pasar, Planes, pulso, tiene, escalar, vidrioAlFinal } from '../bots';

/** Quien lleva las alas cruza el pozo que empieza en `c` con otro encima, y los dos pisan el botón de `b`. */
const cruzarCon = (c: number, b: number): Bot => (m, j) => {
  const abajo = tiene(m, 'planear').sort((p, q) => q.x - p.x || p.id - q.id)[0], x = (c - 1.6) * T;
  const sube = m.jugadores.filter((q) => q !== abajo).sort((p, q) => q.id - p.id)[0];
  if (j.muerto) return 0;
  if (j === abajo) {
    if (!j.piso && j.x < (c - 0.7) * T) return 0;
    if (j.x > (b - 2) * T && j.piso) return hacia(j, lugar(b, 1));
    if (!j.piso || j.x > (c + 3) * T) return DER | SALTAR;
    if (j.x < x - 2 || !encima(sube, j) && j.x < x + 6) return j.x > x + 2 ? hacia(j, x) : pasar(m, j, x);
    return j.x > (c - 0.6) * T ? DER | pulso(m, SALTAR) : DER;
  }
  if (j !== sube) return j.x > (c - 5) * T ? pasar(m, j, (c - 5.5) * T) : bajarse(m, j);
  if (j.x > (c + 3) * T) return encima(j, abajo) && j.x < (b - 0.5) * T ? 0 : hacia(j, lugar(b, 0));
  if (encima(j, abajo)) return 0;
  return Math.abs(abajo.x - x) < 4 && abajo.piso ? montar(m, j, abajo) : 0;
};
/** Uno sostiene el botón de `h` y los demás empujan la caja. */
const empujar = (h: number): Bot => (m, j) => {
  const quien = m.jugadores.find((q) => m.poder(q) !== 'fuerza')!, b = m.bloques[0];
  if (j === quien) return pasar(m, j, h * T + 6);
  return j.x < (h + 2) * T ? pasar(m, j, (h + 2) * T + 4) || DER : j.y + j.h < 10 * T ? IZQ : DER;
};
/** Sube al vehículo, avanza y salta cuando está en alguno de los tramos; frena en `alto`. */
export const manejar = (saltos: number[][], alto = 1e9): Bot => (m, j, i) => {
  const v = m.vehiculo!;
  if (v.muerto || j.muerto) return 0;
  if (j.auto <= 0) return v.x > j.x ? ir(m, j, 1) : IZQ;
  const frena = v.x + (v.vx * v.vx) / 0.106 >= alto;
  return m.reparto.get(m.jugadores[i].id)! & ((frena ? (v.vx > 0 ? IZQ : 0) : DER) | (saltos.some(([a, b]) => v.x > a && v.x < b) ? SALTAR : 0));
};
/** Salta con las ruedas de atrás en el borde de la casilla `c`: con la punta en el borde no alcanza para los pozos largos. */
export const borde = (c: number) => [(c - 0.9) * T, c * T];
export const bajen: Bot = (m, j) => (j.auto > 0 ? (m.vehiculo!.vx ? 0 : pulso(m, BAJAR)) : avanzar(m, j, 0));

/** Nivel 176: los que ya subieron con las botas y las tienen que devolver. */
const sale = new WeakSet<Jugador>();

const planes: Planes = {
  '44-botas-y-guantes': [
    { bot: (m, j, i) => { // las botas suben a la repisa
      const n = m.jugadores.length;
      if (i < n - 1) return 0;
      if (j.y < 6 * T) return hacia(j, 14 * T + 8);
      return j.x < 12 * T ? DER : j.piso ? pulso(m, SALTAR) : j.y + j.h <= 6 * T ? DER : 0;
    }, hasta: (m) => m.compuertas[0].abierta },
    { bot: (m, j, i) => dejar(m, j, ['fuerza']) | filaEn(m, j, i, 35 * T), hasta: (m) => tiene(m, 'fuerza').length > 0
      && m.jugadores.every((j, i) => Math.abs(j.x - (35 * T - (m.jugadores.length - 1 - i) * 13)) < 3) },
    { bot: empujar(28), hasta: (m) => m.botones[2].activo }, fin],
  '45-casco': [
    { bot: (m, j, i) => (j.x < 21.5 * T - (m.jugadores.length - 1 - i) * 13 ? DER : 0),
      hasta: (m) => m.jugadores.every((j, i) => j.x >= 21.5 * T - (m.jugadores.length - 1 - i) * 13) },
    { bot: (m, j, i) => { // rompe el piso: primero hacia la derecha y después lo que quedó atrás
      if (i < m.jugadores.length - 1) return 0;
      const quedan = m.grietas.filter((g) => g.y === 10 * T);
      if (j.y < 10 * T) return j.x < 25 * T ? DER | (j.x > 23 * T ? pulso(m, SALTAR) : 0) : pulso(m, SALTAR);
      // Se pone al lado del bloque y le pega de costado, saltando.
      const g = quedan[0], lado = g.x > j.x + 6 ? 1 : -1, x = lado > 0 ? g.x - j.w - 3 : g.x + T + 3;
      if (!j.piso) return j.y + j.h < 11 * T ? (lado > 0 ? DER : IZQ) : 0;
      return Math.abs(j.x - x) < 3 ? pulso(m, SALTAR) : hacia(j, x);
    }, hasta: (m) => !m.grietas.some((g) => g.y === 10 * T) },
    { bot: (m, j, i) => pasar(m, j, lugar(24, i)), hasta: (m) => m.compuertas[0].abierta },
    // El del casco rompe la ventana desde los hombros de otro.
    ...acompanan([escalar(42, (m) => m.compuertas[1].abierta, { meta: 48 * T + 8, quien: (m) => m.jugadores[m.jugadores.length - 1], espera: 3, lejos: true })]), fin],
  '46-con-alas': acompanan([
    { bot: (m, j, i) => filaEn(m, j, i, 14 * T), hasta: (m) => tiene(m, 'planear').length > 0 && m.jugadores[m.jugadores.length - 1].x > 13.5 * T },
    { bot: cruzarCon(16, 24), hasta: (m) => m.botones[0].activo },
    { bot: (m, j, i) => (j.x < 31 * T - (m.jugadores.length - 1 - i) * 13 ? pasar(m, j, 31 * T - (m.jugadores.length - 1 - i) * 13) : 0),
      hasta: (m) => m.jugadores.every((j, i) => j.piso && j.x > 22 * T) },
    { bot: (m, j) => { // planea desde lo alto y prende el puente para los demás
      const a = tiene(m, 'planear').sort((p, q) => q.x - p.x)[0];
      if (j !== a) return 0;
      if (j.x < 42 * T) return pasar(m, j, 42.5 * T);
      return j.x > 57 * T && j.piso ? hacia(j, 58 * T + 6) : DER | (j.piso ? (j.x > 43.3 * T ? pulso(m, SALTAR) : 0) : SALTAR);
    }, hasta: (m) => m.botones[1].activo }, escalar(72, (m) => m.farol.de >= 0, { lejos: true }), fin]),
  '89-carro-a-oscuras': [
    { bot: manejar([borde(28)]), hasta: (m) => m.vehiculo!.x === 63 * T && !m.vehiculo!.vx },
    { bot: (m, j, i) => { // la mitad baja al sótano que el carro pasó de largo: ahí están la semilla y el botón
      if (i >= m.jugadores.length / 2) return 0;
      if (j.auto > 0) return pulso(m, BAJAR);
      return j.y > 10.5 * T ? llegar(m, j, lugar(60, i)) : hacia(j, 48 * T);
    }, hasta: (m) => m.compuertas[0].abierta },
    { bot: (m, j) => {
      if (j.auto > 0) return 0;
      if (!j.piso && j.dir < 0) return IZQ;
      if (j.y < 10 * T) return j.x > 46 * T + 4 && j.x < 47 * T ? DER | pulso(m, SALTAR) : DER;
      return j.y + j.h <= 12 * T ? (j.piso ? pulso(m, SALTAR) : 0) | IZQ : ir(m, j, -1) | (j.x < 49.5 * T ? pulso(m, SALTAR) : 0);
    }, hasta: (m) => m.jugadores.every((j) => j.auto > 0) },
    { bot: manejar([borde(79), borde(96), [112 * T - 84, 112 * T - 72], [118 * T - 84, 118 * T - 72]]), hasta: (m) => m.vehiculo!.x === 121 * T && !m.vehiculo!.vx },
    { bot: bajen, hasta: (m) => m.fase === 'victoria' }],
  '90-alas-y-viento': (() => {
    const alas = (m: Mundo) => tiene(m, 'planear')[0];
    /** Quien prende los vientos: el último que no lleva las alas. */
    const ayuda = (m: Mundo) => m.jugadores.filter((j) => j !== alas(m)).pop()!;
    const sopla = (m: Mundo, canal: string) => m.vientos.some((v) => v.canal === canal && v.activo);
    const cruzo = (j: Jugador) => j.x > 38 * T - 11 && j.piso;
    /** Entra a la primera corriente y flota hasta arriba de todo. */
    const arriba = (j: Jugador) => j.y + j.h < 4.2 * T;
    const flota = (j: Jugador) => (j.x < 17 * T ? DER : hacia(j, 18 * T));
    return [
      { bot: (m, j, i) => (j === ayuda(m) && alas(m) ? pasar(m, j, 9 * T + 2) : !alas(m) && i === m.jugadores.length - 1 ? hacia(j, 5 * T) : 0),
        hasta: (m) => !!alas(m) && ayuda(m).piso && Math.abs(ayuda(m).x - 9 * T - 2) < 3 },
      { bot: (m, j) => { // prende el viento de subida y, cuando el de las alas llega arriba, el que lo empuja
        const a = alas(m);
        if (j === ayuda(m)) return hacia(j, (a.x > 17 * T && (arriba(a) || a.x > 20 * T || j.x > 9.5 * T) ? 11 : 9) * T + 2);
        if (j !== a || cruzo(j)) return 0;
        return j.piso ? pasar(m, j, 40 * T) : SALTAR | (sopla(m, 'b') ? DER : flota(j));
      }, hasta: (m) => cruzo(alas(m)) },
      { bot: (m, j) => { // del otro lado cambian el viento para los demás, que cruzan de a uno sin alas
        const a = alas(m), llegaron = m.jugadores.filter(cruzo), otro = llegaron.filter((q) => q !== a).pop();
        const va = m.jugadores.filter((q) => !cruzo(q)).sort((p, q) => q.x - p.x || p.id - q.id)[0];
        if (j === a) return pasar(m, j, (!otro && va && va.x > 17 * T && (arriba(va) || va.x > 19.5 * T || j.x > 42.5 * T) ? 44 : 42) * T + 2);
        if (j === otro) return a.x > 43 * T && a.x > j.x && a.x - j.x < 20 ? 0 : pasar(m, j, 44 * T + 2);
        if (cruzo(j)) return pasar(m, j, 46 * T + llegaron.indexOf(j) * 13);
        if (j !== va && !(otro && va.x > 21 * T && m.jugadores.every((q) => q === j || cruzo(q) || q.x > 21 * T || q.x < j.x || (q.x === j.x && q.id > j.id)))) return 0;
        if (j.piso) return sopla(m, 'a') ? pasar(m, j, 16 * T) : 0;
        return j.x > 17 * T && !sopla(m, 'a') || j.x > 20 * T || otro && j.x > 17 * T ? DER : flota(j);
      }, hasta: (m) => m.jugadores.every(cruzo) },
      vidrioAlFinal, fin];
  })(),
  // La mitad se baja del carro y lleva la caja para atrás, hasta el botón: si se queda alguien pisándolo, el carro no anda.
  '48-todos-al-carro': [
    { bot: manejar([]), hasta: (m) => m.jugadores.every((j) => j.auto > 0) },
    { bot: (m, j, i) => (i >= m.bloques[0].pide ? 0 : j.auto > 0 ? pulso(m, BAJAR) : IZQ), hasta: (m) => m.bloques[0].y > 9 * T },
    { bot: manejar([borde(25)], 36 * T), hasta: (m) => m.vehiculo!.x > 31 * T && !m.vehiculo!.vx },
    { bot: bajen, hasta: (m) => m.fase === 'victoria' }],
  // Cada uno sube con las botas, salta para afuera, las suelta en el aire y vuelve a caer arriba.
  '176-un-solo-par-de-botas': [
    { bot: (m, j) => {
      const p = m.poderes[0], arriba = (q: Jugador) => q.y + q.h <= 10 * T, abajo = m.jugadores.filter((q) => !(q.piso && arriba(q))), queda = abajo.filter((q) => q !== j).length;
      if (arriba(j) && j.x > 12 * T && m.poder(j) !== 'salto') return j.x < 16 * T ? DER : pasar(m, j, 25 * T + 2 - m.jugadores.indexOf(j) * 13);
      if (m.poder(j) === 'salto') {
        // Todavía abajo: contra la pared y para arriba.
        if (!sale.has(j)) {
          if (j.y + j.h <= 10 * T && j.piso) { if (queda) sale.add(j); return DER; }
          return j.x < 14 * T - 4 && j.piso ? pasar(m, j, 14 * T + 3) : DER | (j.piso ? pulso(m, SALTAR) : SALTAR);
        }
        if (j.piso) return j.x > 15 * T + 4 ? IZQ : IZQ | pulso(m, SALTAR);
        if (j.x < 14 * T - 3) return pulso(m, BAJAR) | SALTAR;
        return IZQ | SALTAR;
      }
      sale.delete(j);
      const va = abajo.filter((q) => !m.poder(q)).sort((a, b) => b.x - a.x || a.id - b.id)[0];
      return !p.de && j === va && p.y > 11 * T ? pasar(m, j, p.x) : j.x > 12 * T && j.piso ? pasar(m, j, 11 * T - 13 * abajo.indexOf(j)) : 0;
    }, hasta: (m) => m.compuertas[0].abierta }, fin],
  // El casco viaja solo en la plataforma, porque el botón los pide a todos. Arriba se cambian las botas por el casco.
  '175-el-montacargas': (() => {
    const botas = (m: Mundo) => m.jugadores[0], casco = (m: Mundo) => m.jugadores[1], base = (m: Mundo) => m.jugadores[m.jugadores.length - 1];
    return [
      { bot: (m, j) => (j === botas(m) && !m.poder(j) ? pasar(m, j, 13 * T) : j === casco(m) && !m.poder(j) && m.poder(botas(m)) ? pasar(m, j, 15 * T) : 0),
        hasta: (m) => m.poder(botas(m)) === 'salto' && m.poder(casco(m)) === 'romper' },
      { bot: (m, j) => (j === casco(m) ? (j.x > 2 * T + 4 ? pasar(m, j, 2 * T) : pulso(m, BAJAR)) : 0), hasta: (m) => !m.poder(casco(m)) },
      { bot: (m, j, i) => pasar(m, j, lugar(18, i)), hasta: (m) => m.plataformas[0].ida },
      { bot: (m, j) => {
        const a = botas(m), b = base(m);
        if (j === b) return pasar(m, j, 13 * T);
        if (j !== a) return 0;
        if (j.y + j.h > 8 * T) return Math.abs(b.x - 13 * T) < 3 && b.piso ? montar(m, j, b) | (encima(j, b) ? pulso(m, SALTAR) : !j.piso && j.y + j.h < b.y ? SALTAR : 0) : 0;
        return j.x > 2 * T + 2 ? IZQ : m.poder(j) === 'salto' ? pulso(m, BAJAR) : 0;
      }, hasta: (m) => m.poder(botas(m)) === 'romper' },
      { bot: (m, j) => (j === botas(m) ? (m.farol.de < 0 ? DER : IZQ) : 0), hasta: (m) => m.farol.de >= 0 && botas(m).x < 13 * T },
      { bot: (m, j) => (j === botas(m) ? (j.piso ? pulso(m, BAJAR) : 0) : 0), hasta: (m) => botas(m).y > 11 * T },
      fin];
  })(),
};
export default planes;
