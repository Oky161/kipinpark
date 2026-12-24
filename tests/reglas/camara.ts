// El borde de la pantalla mantiene junto al grupo. Lo demás de la cámara es dibujo.
import assert from 'assert';
import { DER, IZQ, Jugador, Mundo, Nivel, SALTAR, T, vaJunto } from '../../game/src/sim/mundo';
import { JUNTOS } from '../../game/src/sim/constantes';
import { niveles, correr, prueba } from '../marco';
import { Bot, nada } from '../bots';
import { mini } from '../escenas';

const LARGO = 80;
const llano = (reglas?: Nivel['reglas'], piso = '#'.repeat(LARGO), x = 30) =>
  mini(['.'.repeat(LARGO - 2) + 'LG', '.'.repeat(x) + 'P' + '.'.repeat(LARGO - x - 1), piso], {}, reglas);
const armar = (n = 2, nivel = llano()) => new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1));
/** De punta a punta. */
const mide = (js: Jugador[]) => Math.max(...js.map((j) => j.x + j.w)) - Math.min(...js.map((j) => j.x));
const solo = (k: number, tecla: number): Bot => (_m, _j, i) => (i === k ? tecla : 0);
/** Uno contra el borde de la derecha. */
const tirante = (n = 2, nivel = llano()) => { const m = armar(n, nivel); correr(m, 420, solo(n - 1, DER)); return m; };

prueba('el borde frena al que se adelanta y al que se queda, y deja acercarse', () => {
  const m = tirante();
  assert.deepStrictEqual([mide(m.jugadores), m.foto().borde], [JUNTOS.largo, 2]);
  // El de atrás tampoco se puede ir para el otro lado.
  const atras = m.jugadores[0].x;
  correr(m, 30, solo(0, IZQ));
  assert.deepStrictEqual([m.jugadores[0].x, m.foto().borde], [atras, 1]);
  correr(m, 30, (_m, _j, i) => (i ? IZQ : DER));
  assert(mide(m.jugadores) < JUNTOS.largo - 3 * T && m.foto().borde === null);
});
prueba('juntos se llega a cualquier lado sin que el borde frene', () => {
  const m = armar(3);
  for (let k = 0; k < 800; k++) { correr(m, 1, () => DER); assert.strictEqual(m.foto().borde, null); }
  assert(m.jugadores.every((j) => j.x > (LARGO - 4) * T));
});
prueba('un salto empezado cerca del borde termina, y al caer solo queda acercarse', () => {
  const m = armar(), [a, b] = m.jugadores;
  b.x = a.x + JUNTOS.largo - b.w; b.y -= 20; b.piso = false;
  correr(m, 90, solo(1, DER));
  assert(b.piso && mide(m.jugadores) > JUNTOS.largo && mide(m.jugadores) <= JUNTOS.largo + JUNTOS.salto, `${mide(m.jugadores)}`);
  const x = b.x;
  correr(m, 20, solo(1, DER)); assert.strictEqual(b.x, x);
  correr(m, 20, solo(1, IZQ)); assert(b.x < x);
});
prueba('ni el portal, ni los que esperan reaparecer, ni los guardados estiran al grupo', () => {
  for (const aparta of [(j: Jugador) => { j.dentro = true; }, (j: Jugador) => { j.muerto = 9999; }, (j: Jugador) => { j.en = 2; }]) {
    const m = tirante(), [a, b] = m.jugadores, x = b.x;
    aparta(a);
    // Un paso alcanza para verlo: enseguida lo guardado y lo muerto siguen su curso.
    correr(m, 1, solo(1, DER));
    assert(b.x > x && m.foto().borde === null);
  }
});
prueba('quien reaparece lejos no traba a nadie: se acercan y vuelve a frenar', () => {
  const m = armar(3), [a, b, c] = m.jugadores;
  a.x = 2 * T; b.x = 50 * T; c.x = 52 * T;
  const quietos = [a.x, b.x, c.x];
  correr(m, 5, nada);
  assert.deepStrictEqual([a.x, b.x, c.x], quietos);
  correr(m, 60, (_m, _j, i) => (i ? 0 : DER));
  assert(a.x > 5 * T);
  correr(m, 60, (_m, _j, i) => (i ? DER : 0));
  // El del medio llega hasta el de adelante, que no se puede ir.
  assert.deepStrictEqual([b.x, c.x], [52 * T - b.w, 52 * T]);
  correr(m, 400, (_m, _j, i) => (i ? 0 : DER));
  assert.strictEqual(m.foto().borde, null);
});
prueba('con alguien ausente el borde afloja a los 5 segundos y vuelve cuando se juntan', () => {
  const m = tirante(), [a, b] = m.jugadores;
  correr(m, JUNTOS.cede + 120, solo(1, DER));
  assert(mide(m.jugadores) > JUNTOS.largo + T, `${mide(m.jugadores)}`);
  // Sigue suelto mientras estén lejos.
  const x = b.x; correr(m, 30, solo(1, DER)); assert(b.x > x);
  correr(m, 600, (_m, _j, i) => (i ? 0 : a.x < b.x - 4 * T ? DER : 0));
  assert(!m.tiron.cede);
  correr(m, 420, solo(0, IZQ));
  assert.strictEqual(mide(m.jugadores), JUNTOS.largo);
});
prueba('si el de atrás viene caminando, el borde no afloja', () => {
  const m = tirante(2, mini(['.'.repeat(158) + 'LG', 'P' + '.'.repeat(159), '#'.repeat(160)]));
  // De a ratos: avanza un poco más de una casilla por segundo.
  correr(m, 1500, (w, _j, i) => (i || w.tick % 60 < 20 ? DER : 0));
  assert(!m.tiron.cede && mide(m.jugadores) <= JUNTOS.largo);
});
prueba('una cinta puede estirar al grupo de más', () => {
  const m = tirante(2, llano(undefined, '#'.repeat(48) + '>'.repeat(20) + '#'.repeat(12)));
  correr(m, 60, nada);
  assert(mide(m.jugadores) > JUNTOS.largo);
});
prueba('con el grupo ya estirado, el del medio se mueve para los dos lados', () => {
  const m = armar(3), [a, b, c] = m.jugadores;
  a.x = 10 * T; b.x = 12 * T; c.x = 45 * T;
  correr(m, 8, solo(1, IZQ)); assert(b.x < 12 * T && b.x > a.x);
  correr(m, 8, solo(1, DER)); correr(m, 8, solo(1, DER)); assert(b.x > 12 * T);
  // Pero no puede pasar a ser la punta.
  correr(m, 5, solo(0, IZQ)); assert.strictEqual(a.x, 10 * T);
});
prueba('un salto con envión de cinta termina aunque pase el borde', () => {
  const m = armar(2, llano(undefined, '#'.repeat(46) + '»'.repeat(6) + '....' + '#'.repeat(24))), [a, b] = m.jugadores;
  b.x = 50 * T; a.x = b.x + b.w - JUNTOS.largo + 14;
  correr(m, 90, (_m, j, i) => (i ? DER | (j.x + j.w > 52 * T - 5 ? SALTAR : 0) : 0));
  assert(b.piso && b.x > 55 * T, `${b.x / T}, ${b.y}`);
});
prueba('no frena con otra cámara, a oscuras, con un jefe ni si el nivel entra en la pantalla', () => {
  assert(vaJunto(llano()) && vaJunto(llano({ reaparecer: true })));
  for (const r of [{ camara: 'grupo' }, { camara: 'propia' }, { camara: 'sala' }, { camara: { avance: 1 } }, { oscuro: 4 }] as Nivel['reglas'][]) assert(!vaJunto(llano(r)));
  assert(!vaJunto(mini(['P.....................LG', '#'.repeat(24)])));
  const lejos = tirante(2, llano({ camara: 'grupo' }));
  assert(mide(lejos.jugadores) > JUNTOS.largo && lejos.foto().borde === null);
  for (const n of niveles) if (n.modo || Object.values(n.objetos).some((o) => o.tipo === 'jefe')) assert(!vaJunto(n), n.id);
});
prueba('la cámara se aleja en menos de un tercio de la campaña', () => {
  const campana = niveles.filter((n) => !n.modo), lejos = campana.filter((n) => n.reglas?.camara === 'grupo').length;
  assert(lejos * 3 < campana.length, `${lejos} de ${campana.length}`);
  return `(${lejos} de ${campana.length})`;
});
prueba('el borde frena igual en dos partidas con las mismas teclas', () => {
  const [a, b] = [armar(4), armar(4)];
  const teclas: Bot = (m, _j, i) => ((m.tick * 7 + i * 13) % 97 < 60 ? (i % 2 ? DER : IZQ) : i % 2 ? IZQ : DER) | ((m.tick + i * 9) % 50 < 12 ? 16 : 0);
  for (let k = 0; k < 900; k++) { correr(a, 1, teclas); correr(b, 1, teclas); assert.strictEqual(JSON.stringify(a.foto()), JSON.stringify(b.foto())); }
});
