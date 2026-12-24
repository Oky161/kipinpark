// Cajas.
import assert from 'assert';
import { Cantidad, DER, IZQ, Mundo, Nivel, T, TAMANOS } from '../../game/src/sim/mundo';
import { nada } from '../bots';
import { mini } from '../escenas';
import { correr, niveles, prueba } from '../marco';

prueba('el bloque no se mueve si falta alguien', () => {
  const m = new Mundo(niveles[1], [1, 2, 3]);
  const [{ x }] = m.bloques;
  correr(m, 400, (_m, _j, i) => (i > 0 ? DER : 0));
  assert.strictEqual(m.bloques[0].x, x);
});
const piso6 = ['...................LG', '....................', '.........BB.........', 'P........BB.........', '####################'];
const conCaja = (empuje: number, xs: number[]) => {
  const m = new Mundo(mini(piso6, { B: { tipo: 'bloque', empuje, entera: true } }), xs.map((_, i) => i + 1));
  xs.forEach((x, i) => { m.jugadores[i].x = x; });
  return m;
};
const izqCaja = 9 * T, derCaja = 11 * T;
prueba('la caja es más ancha cuantos más la tienen que mover, sin pasarse de su lugar en el mapa', () => {
  const caja = (n: number, empuje: Cantidad, entera?: boolean) =>
    new Mundo(mini(piso6, { B: { tipo: 'bloque', empuje, entera } }), Array.from({ length: n }, (_, i) => i + 1)).bloques[0];
  const anchos = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => caja(n, 'todos').w);
  assert.deepStrictEqual([anchos[0], anchos[7]], [T, 2 * T]);
  assert(anchos.every((w, i) => !i || w > anchos[i - 1]), String(anchos));
  // Cuenta a los que empujan, no a los que juegan.
  assert.strictEqual(caja(8, 6).w, caja(6, 'todos').w);
  for (const n of [1, 2, 8]) { const b = caja(n, 'todos'); assert.strictEqual(b.x + b.w / 2, 10 * T); }
  assert.strictEqual(caja(1, 1, true).w, 2 * T);
});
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
  assert(tres.bloques[0].x > izqCaja + 5);
});
prueba('la caja que mueve cualquiera va más rápido cuantos más la empujan; la que pide a varios, siempre igual', () => {
  const corre = (empuje: number, n: number) => { const m = conCaja(empuje, Array.from({ length: n }, (_, i) => izqCaja - 12 * (i + 1))); correr(m, 24, () => DER); return m.bloques[0].x - izqCaja; };
  assert(corre(1, 1) < corre(1, 2) && corre(1, 2) < corre(1, 3), `${corre(1, 1)}, ${corre(1, 2)} y ${corre(1, 3)}`);
  assert.strictEqual(corre(2, 2), corre(2, 3));
  assert(corre(2, 2) > corre(1, 1));
});
prueba('al empujarla de un borde sigue de largo; en un hueco justo entra derecha', () => {
  const m = new Mundo(mini(['..................LG', 'P...B...............', '######..............', '######..............', '######..............', '####################'], { B: { tipo: 'bloque', empuje: 1 } }), [1]), b = m.bloques[0];
  correr(m, 300, () => DER);
  assert.strictEqual(b.y + b.h, 5 * T);
  assert(b.x > 6 * T + 8 && b.x < 11 * T, `quedó en ${b.x / T}`);
  const p = new Mundo(mini(['..........LG', 'P...B.......', '#####.######', '############'], { B: { tipo: 'bloque', empuje: 1 } }), [1]);
  correr(p, 200, () => DER);
  assert.deepStrictEqual([p.bloques[0].x, p.bloques[0].y], [5 * T, 2 * T]);
});
prueba('un botón lo aprieta un jugador o una caja', () => {
  const objetos: Nivel['objetos'] = { b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener' }, B: { tipo: 'bloque', empuje: 1, entera: true } };
  const m = new Mundo(mini(['.........LG', '...........', 'P.....B....', '..bb..B....', '###########'], objetos), [1]);
  m.jugadores[0].x = 2 * T; m.jugadores[0].y = 4 * T - 14;
  correr(m, 5, nada);
  assert(m.botones[0].activo);
  m.jugadores[0].x = 0;
  correr(m, 5, nada);
  assert(!m.botones[0].activo);
  m.bloques[0].x = 3 * T;
  correr(m, 5, nada);
  assert(m.botones[0].activo);
});
prueba('la caja de color solo la mueve su dueño', () => {
  for (const [quien, mueve] of [[1, false], [2, true]] as const) {
    const m = new Mundo(mini(piso6, { B: { tipo: 'bloque', empuje: 1, dueno: 2, entera: true } }), [1, 2]);
    m.jugadores[quien - 1].x = izqCaja - 12; m.jugadores[2 - quien].x = 0;
    correr(m, 30, (_m, j) => (j.id === quien ? DER : 0));
    assert.strictEqual(m.bloques[0].x > izqCaja, mueve);
  }
});
prueba('quien va arriba de un compañero pasa a la caja caminando, y no cuenta como que empuja', () => {
  const m = conCaja(3, [izqCaja - 12, izqCaja - 24, izqCaja - 18]), [abajo, , arriba] = m.jugadores;
  m.bloques[0].h = T; m.bloques[0].y = 4 * T - T;
  arriba.y = abajo.y - 14;
  correr(m, 40, () => DER);
  assert.strictEqual(arriba.y + arriba.h, m.bloques[0].y, 'no subió a la caja');
  assert.deepStrictEqual([m.bloques[0].hay, m.bloques[0].x], [2, izqCaja]);
});
prueba('el chico no empuja ni suma, y el grande cuenta por dos', () => {
  const m = conCaja(1, [izqCaja - 7]), j = m.jugadores[0];
  Object.assign(j, { ...TAMANOS.chico, x: izqCaja - 7, y: 4 * T - 8 });
  correr(m, 30, () => DER);
  assert.deepStrictEqual([m.bloques[0].hay, m.bloques[0].x, m.bloques[0].empujan], [0, izqCaja, []]);
  const g = conCaja(2, [0]);
  Object.assign(g.jugadores[0], { ...TAMANOS.grande, x: izqCaja - 20, y: 4 * T - 24 });
  correr(g, 30, () => DER);
  assert.strictEqual(g.bloques[0].hay, 2);
  assert(g.bloques[0].x > izqCaja);
});
prueba('en una cinta en contra, los que se ven empujando la caja no titilan', () => {
  for (const cinta of ['<', '>']) {
    const m = new Mundo(mini([...piso6.slice(0, 4), cinta.repeat(20)], { B: { tipo: 'bloque', empuje: 2, entera: true } }), [1, 2]);
    m.jugadores[0].x = izqCaja - 12; m.jugadores[1].x = izqCaja - 24;
    correr(m, 10, () => DER);
    for (let t = 0; t < 40; t++) { correr(m, 1, () => DER); assert.strictEqual(m.bloques[0].empujan.length, 2, `cinta ${cinta}, paso ${t}`); }
  }
});
