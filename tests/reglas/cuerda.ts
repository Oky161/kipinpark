// La cuerda.
import assert from 'assert';
import { DER, IZQ, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { nada, pulso } from '../bots';
import { mini } from '../escenas';
import { correr, prueba } from '../marco';

const acantilado = ['....................LG', '......P...............', '#########.............', ...Array(8).fill('#########.............')];
prueba('la cuerda sostiene al que cae y se lo sube caminando hacia el otro lado', () => {
  const m = new Mundo(mini(acantilado, {}, { cuerda: 3 }), [1, 2]);
  correr(m, 120, (_m, _j, i) => (i ? DER : 0));
  const [a, b] = m.jugadores;
  assert(b.cuelga && a.piso && m.fase === 'jugando');
  assert(Math.hypot(a.x - b.x, a.y - b.y) <= 3 * T + 1);
  correr(m, 200, (_m, _j, i) => (i ? 0 : IZQ));
  assert(b.piso && b.y === a.y && b.x < 9 * T, `quedó en ${b.x},${b.y}`);
});
prueba('atado, saltar contra una pared no sirve para treparla ni para caminar en el aire', () => {
  const pared = ['....................LG', ...Array(7).fill('.........#............'), '..P......#............', '######################'];
  const m = new Mundo(mini(pared, {}, { cuerda: 4 }), [1, 2]);
  const suelo = m.jugadores[1].y;
  let alto = 0;
  correr(m, 900, (w, j, i) => { alto = Math.max(alto, suelo - j.y); return i ? DER | (w.tick % 40 < 30 ? SALTAR : 0) : w.tick % 200 < 100 ? DER : IZQ; });
  assert(alto < 4 * T, `subió ${alto}`);
  // Colgado, las teclas no lo mueven.
  const c = new Mundo(mini(acantilado, {}, { cuerda: 3 }), [1, 2]);
  correr(c, 120, (_m, _j, i) => (i ? DER : 0));
  const { x, y } = c.jugadores[1];
  correr(c, 60, (w, _j, i) => (i ? (w.tick % 2 ? IZQ : DER) | pulso(w, SALTAR) : 0));
  assert.deepStrictEqual([c.jugadores[1].x, c.jugadores[1].y], [x, y]);
});
prueba('con la cuerda tirante apenas se arrastra a quien está parado, y nada si resiste', () => {
  const armar = () => new Mundo(mini(['..................LG', '....P...............', '####################'], {}, { cuerda: 3 }), [1, 2]);
  const suelto = armar(), firme = armar();
  const x = suelto.jugadores[0].x;
  correr(suelto, 60, (_m, _j, i) => (i ? DER : 0)); correr(firme, 60, (_m, _j, i) => (i ? DER : IZQ));
  const antes = suelto.jugadores[0].x;
  correr(suelto, 60, (_m, _j, i) => (i ? DER : 0));
  assert.strictEqual(suelto.jugadores[0].x - antes, 20);
  assert(firme.jugadores[0].x <= x);
});
prueba('dos que cuelgan solo uno del otro caen', () => {
  const m = new Mundo(mini(['..P...............LG', '....................', ...Array(9).fill('....................')], {}, { cuerda: 2 }), [1, 2]);
  m.jugadores[1].x = m.jugadores[0].x + 2 * T;
  correr(m, 150, nada);
  assert.strictEqual(m.fase, 'derrota');
});
