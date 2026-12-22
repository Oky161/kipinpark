// Cajas.
import assert from 'assert';
import { DER, IZQ, Mundo, Nivel, T } from '../../game/src/sim/mundo';
import { nada } from '../bots';
import { mini } from '../escenas';
import { correr, niveles, prueba } from '../marco';

prueba('el bloque no se mueve si falta alguien', () => {
  const m = new Mundo(niveles[1], [1, 2, 3]);
  correr(m, 400, (_m, _j, i) => (i > 0 ? DER : 0));
  assert.strictEqual(m.bloques[0].x, 11 * T);
});
const piso6 = ['...................LG', '....................', '.........BB.........', 'P........BB.........', '####################'];
const conCaja = (empuje: number, xs: number[]) => {
  const m = new Mundo(mini(piso6, { B: { tipo: 'bloque', empuje } }), xs.map((_, i) => i + 1));
  xs.forEach((x, i) => { m.jugadores[i].x = x; });
  return m;
};
const izqCaja = 9 * T, derCaja = 11 * T;
prueba('la caja cuenta a quien empuja detrás de otro que está quieto', () => {
  const m = conCaja(2, [izqCaja - 12, izqCaja - 24]);
  correr(m, 5, (_m, _j, i) => (i ? DER : 0));
  assert.strictEqual(m.bloques[0].hay, 1);
  assert.strictEqual(m.bloques[0].x, izqCaja);
});
prueba('la caja avanza parejo hacia los dos lados, sin importar quién va adelante', () => {
  for (const [xs, tecla] of [[[izqCaja - 12, izqCaja - 24], DER], [[izqCaja - 24, izqCaja - 12], DER], [[derCaja, derCaja + 12], IZQ],
    [[derCaja + 12, derCaja], IZQ]] as [number[], number][]) {
    const m = conCaja(2, xs);
    for (let t = 0; t < 60; t++) { correr(m, 1, () => tecla); assert.strictEqual(m.bloques[0].hay, 2); }
    assert.strictEqual(Math.abs(m.bloques[0].x - izqCaja), 60);
  }
});
prueba('dos fuerzas opuestas se anulan y gana la diferencia', () => {
  const m = conCaja(1, [izqCaja - 12, derCaja]);
  correr(m, 30, (_m, _j, i) => (i ? IZQ : DER));
  assert.deepStrictEqual([m.bloques[0].hay, m.bloques[0].x], [0, izqCaja]);
  const tres = conCaja(1, [izqCaja - 12, izqCaja - 24, derCaja]);
  correr(tres, 30, (_m, _j, i) => (i === 2 ? IZQ : DER));
  assert.strictEqual(tres.bloques[0].hay, 1);
  assert(tres.bloques[0].x > izqCaja + 20);
});
prueba('el botón de caja ignora a los jugadores', () => {
  const objetos: Nivel['objetos'] = { b: { tipo: 'boton', canal: 'a', requiere: 'bloque', modo: 'mantener' }, B: { tipo: 'bloque', empuje: 1 } };
  const m = new Mundo(mini(['.........LG', '...........', 'P.....B....', '..bb..B....', '###########'], objetos), [1]);
  m.jugadores[0].x = 2 * T; m.jugadores[0].y = 4 * T - 14;
  correr(m, 5, nada);
  assert(!m.botones[0].activo);
  m.jugadores[0].x = 0; m.bloques[0].x = 3 * T;
  correr(m, 5, nada);
  assert(m.botones[0].activo);
});
prueba('la caja de color solo la mueve su dueño', () => {
  for (const [quien, mueve] of [[1, false], [2, true]] as const) {
    const m = new Mundo(mini(piso6, { B: { tipo: 'bloque', empuje: 1, dueno: 2 } }), [1, 2]);
    m.jugadores[quien - 1].x = izqCaja - 12; m.jugadores[2 - quien].x = 0;
    correr(m, 30, (_m, j) => (j.id === quien ? DER : 0));
    assert.strictEqual(m.bloques[0].x > izqCaja, mueve);
  }
});
