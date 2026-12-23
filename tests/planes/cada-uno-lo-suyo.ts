// Planes de bots del mundo "Cada uno lo suyo".
import { ACCION, DER, IZQ, Jugador, Mundo, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { acompanan, avanzar, bajarse, Bot, dejar, encima, filaEn, fin, hacia, ir, llegar, lugar, montar, pasar, Planes, pulso, tiene } from '../bots';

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
/** Con `mano`: `quien` guarda a `otro`, que tiene delante, camina hasta el borde de la casilla `c` y lo lanza. */
const lanza = (m: Mundo, quien: Jugador, otro: Jugador, c: number): number => {
  if (otro.en !== quien.id) return otro.piso && quien.piso && quien.dir > 0 && otro.x > quien.x ? pulso(m, ACCION) : 0;
  return quien.x < c * T - 13 ? DER : pulso(m, ACCION);
};
export const bajen: Bot = (m, j) => (j.auto > 0 ? (m.vehiculo!.vx ? 0 : pulso(m, BAJAR)) : avanzar(m, j, 0));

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
    { bot: (m, j, i) => { // el del casco rompe la ventana desde los hombros de otro
      const n = m.jugadores.length, abajo = m.jugadores[n - 2];
      if (i === n - 2) return pasar(m, j, 42 * T - 13);
      if (i < n - 2) return j.x > 37 * T ? pasar(m, j, 36.5 * T) : filaEn(m, j, i, 38 * T);
      if (j.x > 41.6 * T && j.y < 8 * T + 2) return DER;
      if (j.x > 43 * T) return hacia(j, 48 * T + 8);
      if (j.y + j.h <= 8 * T + 2) return DER;
      if (encima(j, abajo) || (!j.piso && j.x > 40.5 * T && j.y + j.h < abajo.y)) return j.y + j.h <= abajo.y - 18 ? DER : j.piso ? pulso(m, SALTAR)
        : hacia(j, 42 * T - 13);
      return Math.abs(abajo.x - (42 * T - 13)) < 2 && abajo.piso ? montar(m, j, abajo) : j.x < 36 * T ? ir(m, j, 1) : 0;
    }, hasta: (m) => m.compuertas[1].abierta }, fin],
  '48-todos-al-carro': [
    { bot: manejar([borde(32), [52 * T - 48 - 50, 52 * T - 48 - 36], borde(70)]), hasta: (m) => m.vehiculo!.x === 81 * T && !m.vehiculo!.vx },
    { bot: bajen, hasta: (m) => m.fase === 'victoria' }],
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
    }, hasta: (m) => m.botones[1].activo }, fin]),
  '47-cada-uno-lo-suyo': acompanan([
    { bot: (m, j, i) => { // las botas sostienen la pared desde arriba y el casco pasa
      const n = m.jugadores.length, casco = n > 4 ? n - 3 : n - 2;
      if (i === n - 1) {
        if (j.y < 6 * T) return hacia(j, 16 * T + 8);
        return j.x < 14 * T - 2 ? DER : j.piso ? pulso(m, SALTAR) : j.y + j.h <= 6 * T ? DER : 0;
      }
      if (!m.botones[0].activo) return 0;
      if (i === casco) return n > 4 && !m.jugadores[n - 2].piso ? 0 : n > 4 && m.jugadores[n - 2].x < 23 * T - 4 ? 0 : j.x < 24 * T
        ? pasar(m, j, 24.2 * T) : j.x < 31 * T + 6 ? DER : 0;
      return i === n - 2 ? pasar(m, j, 23 * T) : 0;
    }, hasta: (m) => m.botones[1].activo },
    { bot: (m, j, i) => (j.piso ? dejar(m, j, ['fuerza', 'planear']) : 0) | filaEn(m, j, i, 47 * T), hasta: (m) => tiene(m, 'fuerza').length > 0
      && m.jugadores.every((j, i) => !['salto', 'romper'].includes(m.poder(j)!) && Math.abs(j.x - (47 * T - (m.jugadores.length - 1 - i) * 13)) < 3) },
    { bot: empujar(40), hasta: (m) => m.botones[3].activo },
    { bot: (m, j, i) => filaEn(m, j, i, 71 * T), hasta: (m) => tiene(m, 'planear').length > 0
      && m.jugadores.every((j, i) => Math.abs(j.x - (71 * T - (m.jugadores.length - 1 - i) * 13)) < 3) },
    { bot: cruzarCon(73, 81), hasta: (m) => m.botones[4].activo }, fin]),
  '49-frenen-a-tiempo': [
    { bot: manejar([], 23.5 * T), hasta: (m) => m.vehiculo!.x > 22 * T && !m.vehiculo!.vx && m.tick % 312 === 0 },
    { bot: manejar([borde(37)], 48 * T), hasta: (m) => m.vehiculo!.x > 45 * T && !m.vehiculo!.vx },
    { bot: (m, j, i) => { // dos abren la pared: uno desde los hombros del otro
      if (j.auto > 0) return i > 1 ? 0 : pulso(m, BAJAR);
      const [abajo, sube] = m.jugadores;
      if (i > 1) return 0;
      if (j === abajo) return j.y + j.h > 9 * T ? pasar(m, j, 52 * T) || (j.piso ? pulso(m, SALTAR) : 0) : hacia(j, 53 * T - 13);
      if (j.y < 7 * T) return hacia(j, 54 * T + 8);
      if (encima(j, abajo) || (!j.piso && j.x > 51 * T && j.y + j.h < abajo.y)) return j.y + j.h <= 7 * T ? DER : j.piso ? pulso(m, SALTAR)
        : hacia(j, 53 * T - 13);
      return Math.abs(abajo.x - (53 * T - 13)) < 2 && abajo.piso ? montar(m, j, abajo) : 0;
    }, hasta: (m) => m.compuertas[0].abierta },
    { bot: manejar([borde(79), borde(97), [112 * T - 48 - 50, 112 * T - 48 - 36]]), hasta: (m) => m.vehiculo!.x === 119 * T && !m.vehiculo!.vx },
    { bot: bajen, hasta: (m) => m.fase === 'victoria' }],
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
  '88-lanzar-el-casco': acompanan([
    { bot: (m, j, i) => filaEn(m, j, i, 14 * T), hasta: (m) => tiene(m, 'romper')[0] === m.jugadores[m.jugadores.length - 1]
      && m.jugadores.every((j, i) => Math.abs(j.x - (14 * T - (m.jugadores.length - 1 - i) * 13)) < 3) },
    { bot: (m, j, i) => { // lanzan al del casco, que rompe el muro, sostiene los puentes y lo deja en el piso
      const n = m.jugadores.length, casco = m.jugadores[n - 1];
      if (i === n - 2) return casco.x < 17 * T ? lanza(m, j, casco, 17) : 0;
      if (j !== casco || j.en || j.tiro || j.x < 17 * T) return 0;
      return j.x < 33 * T - 8 ? DER : m.poder(j) ? pulso(m, BAJAR) : hacia(j, 34 * T + 2);
    }, hasta: (m) => m.botones[1].activo && m.jugadores[m.jugadores.length - 1].x > 34 * T },
    { bot: (m, j, i) => { // otro lo agarra al pasar y rompe el muro siguiente
      const n = m.jugadores.length;
      return i !== n - 2 ? 0 : pasar(m, j, m.poder(j) ? 61 * T : 33 * T - 8);
    }, hasta: (m) => m.botones[2].activo },
    { bot: (m, j, i) => { // el del casco y uno más suben a la torre
      const n = m.jugadores.length;
      return pasar(m, j, m.poder(j) ? 73 * T : i === n - 1 ? 73 * T - 13 : 66 * T - (n - i) * 13);
    }, hasta: (m) => m.jugadores.every((j, i) => j.piso && (m.poder(j) ? j.x > 73 * T - 3 : i === m.jugadores.length - 1 ? Math.abs(j.x - 73 * T + 13) < 3 : j.x > 57 * T)) },
    { bot: (m, j, i) => {
      const casco = tiene(m, 'romper')[0];
      if (i === m.jugadores.length - 1) return casco.x < 75 * T ? lanza(m, j, casco, 75) : 0;
      return j !== casco || j.en || j.x < 75 * T ? 0 : DER;
    }, hasta: (m) => m.compuertas[0].abierta },
    { bot: (_m, j) => (j.x > 80 * T && j.y < 6 * T ? IZQ : 0), hasta: (m) => m.jugadores.every((j) => j.x <= 80 * T && j.piso) }, fin]),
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
      // El de las alas y otro suben con el viento fijo a la torre; de ahí planean los dos hasta el botón, que pide dos.
      { bot: (m, j) => (j !== alas(m) && j !== ayuda(m) ? (j.x > 53 * T ? IZQ : bajarse(m, j)) : j.y < 5 * T && j.x > 56 * T ? (j.piso ? pasar(m, j, (j === alas(m) ? 61.4 : 59) * T) : DER) : j.x < 54 * T ? pasar(m, j, 55 * T)
        : j.y + j.h < 5 * T ? DER : hacia(j, 55 * T)), hasta: (m) => [alas(m), ayuda(m)].every((j) => j.piso && j.y < 5 * T && j.x > 58.8 * T) && m.jugadores.every((j) => j === alas(m) || j === ayuda(m) || j.x < 54 * T) },
      { bot: (m, j, i) => (j === alas(m) || j === ayuda(m) ? cruzarCon(63, 82)(m, j, i) : 0), hasta: (m) => m.botones[4].activo }, fin];
  })(),
};
export default planes;
