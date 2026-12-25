// Pelotas, dianas, ladrillos y territorio.
import assert from 'assert';
import { DER, Mundo, Nivel, SALTAR, T } from '../../game/src/sim/mundo';
import { nada, pulso } from '../bots';
import { mini } from '../escenas';
import { correr, prueba, validar, viaja } from '../marco';

prueba('la pelota pateada llega a la diana y abre la pared', () => {
  const m = new Mundo(mini(['.........DLG', 'P..(..OO.D..', '############'], { D: { tipo: 'compuerta', canal: 'a' }, O: { tipo: 'diana', canal: 'a' } }), [1]);
  correr(m, 200, () => DER);
  assert(m.dianas[0].activo && !m.pelotas.length && m.compuertas[0].abierta);
});
prueba('el ladrillo aguanta sus golpes, solo lo gasta la pelota y al romperse todos activa el canal', () => {
  const n = mini(['..........LG', '...bb.......', '............', 'P..(...D....', '############'],
    { b: { tipo: 'ladrillo', golpes: 2, canal: 'a' }, D: { tipo: 'compuerta', canal: 'a' } });
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1]), p = m.pelotas[0];
  const tirar = (x: number) => { Object.assign(p, { x, y: 2 * T + 4, vx: 0, vy: -4, rx: 0, ry: 0 }); correr(m, 8, nada); };
  tirar(3 * T + 3);
  assert.deepStrictEqual(m.ladrillos.map((l) => l.golpes), [1, 2]);
  tirar(3 * T + 3);
  assert(m.ladrillos.length === 1 && !m.compuertas[0].abierta);
  tirar(4 * T + 3); tirar(4 * T + 3); correr(m, 2, nada);
  assert(!m.ladrillos.length && m.compuertas[0].abierta);
  // Apoyada encima no lo gasta, y un cabezazo de jugador tampoco.
  const q = new Mundo(mini(['..........LG', '............', '...(........', '...b........', 'P...........', '............', '############'],
    { b: { tipo: 'ladrillo' } }), [1]);
  correr(q, 300, nada);
  assert.strictEqual(q.ladrillos.length, 1);
  Object.assign(q.jugadores[0], { x: 3 * T + 2, y: 6 * T - 14 });
  correr(q, 60, (w) => pulso(w, SALTAR));
  assert.strictEqual(q.ladrillos.length, 1);
});
prueba('con varias pelotas la diana espera a todas las que pide, según cuántos juegan', () => {
  const n = mini(['.............DLG', 'P..(..(..(OO.D..', '################'],
    { D: { tipo: 'compuerta', canal: 'a' }, O: { tipo: 'diana', canal: 'a', pide: 'todos' } }, { pelotas: 'todos' });
  assert.strictEqual(validar(n).length, 1, 'con 8 jugadores no alcanzan 3 pelotas');
  assert.strictEqual(new Mundo(n, [1, 2]).pelotas.length, 2);
  const m = new Mundo(n, [1, 2, 3]);
  const antes = m.pelotas.map((p) => p.x);
  Object.assign(m.pelotas[0], { vx: 3 });
  correr(m, 40, nada);
  assert(m.pelotas[1] === undefined || m.pelotas[1].x > antes[1], 'el choque empuja a la segunda');
  for (let k = 0; k < 900 && m.pelotas.length; k++) {
    if (m.pelotas.length === 1) assert(!m.dianas[0].activo);
    correr(m, 1, () => DER);
  }
  correr(m, 2, nada);
  assert(!m.pelotas.length && m.dianas[0].activo && m.compuertas[0].abierta);
});
prueba('territorio: la pelota pinta del color del último que la tocó y gana quien tiene más', () => {
  const n: Nivel = { ...mini(['........................', '........................', '....P.....(.............', '########################'], {},
    { duelo: 'territorio', tiempo: 5 }), modo: 'duelo' };
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]);
  correr(m, 30, nada);
  assert.strictEqual(m.pintadas.size, 0, 'sin que nadie la toque no pinta');
  correr(m, 260, (_m, _j, i) => (i ? DER : 0));
  assert(m.pintadas.size > 3 && [...m.pintadas.values()].every((d) => d === 2));
  viaja(m);
  // Lo pintado se puede recuperar.
  const c = [...m.pintadas.keys()][0], p = m.pelotas[0];
  Object.assign(p, { x: (c % 24) * T + 3, y: 2 * T - 4, vx: 0, vy: 2, rx: 0, ry: 0, de: 1, espera: 99 });
  correr(m, 9, nada);
  assert.strictEqual(m.pintadas.get(c), 1);
  correr(m, 60, nada);
  assert.deepStrictEqual([m.fase, m.ganan], ['fin', [2]]);
});
prueba('el puente no aparece encima de una pelota, y la que quedó adentro de algo sale', () => {
  const n = mini(['...........LG', '.............', '.....(.......', '....www......', 'Pb...........', '#############'],
    { w: { tipo: 'puente', canal: 'a' }, b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener' } });
  const m = new Mundo(n, [1]), p = m.pelotas[0], w = m.puentes[0];
  const enPuente = () => p.x < w.x + w.w && w.x < p.x + p.w && p.y < w.y + w.h && w.y < p.y + p.h;
  Object.assign(p, { x: w.x + 4, y: w.y, vx: 0, vy: 0 });
  m.jugadores[0].x = T;
  correr(m, 1, nada);
  assert(m.botones[0].activo && w.huecos.length > 0 && p.y === w.y, 'apareció encima');
  Object.assign(p, { y: w.y - 40, vx: 0, vy: 0 });
  correr(m, 1, nada);
  assert(w.firme && !w.huecos.length);
  Object.assign(p, { x: w.x + 4, y: w.y + 2, vx: 0, vy: 0 });
  correr(m, 3, nada);
  assert(!enPuente(), 'quedó trabada');
});
