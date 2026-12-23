// Habilidades.
import assert from 'assert';
import { DER, IZQ, Mundo, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { avanzar, Bot, hacia, nada, pulso } from '../bots';
import { conPoder, mini } from '../escenas';
import { correr, niveles, prueba, validar } from '../marco';

const toma = (m: Mundo) => correr(m, 40, (_m, j, i) => (i < m.jugadores.length - 1 ? 0 : hacia(j, 3 * T)));
prueba('la habilidad se agarra al tocarla, una por jugador, y se da soltándola', () => {
  const m = new Mundo(conPoder('salto'), [1, 2]);
  assert.deepStrictEqual(validar(m.nivel), []);
  toma(m);
  assert.strictEqual(m.poder(m.jugadores[1]), 'salto');
  // Soltarla y quedarse quieto no la vuelve a agarrar.
  correr(m, 1, (_m, _j, i) => (i ? BAJAR : 0)); correr(m, 30, nada);
  assert.strictEqual(m.poderes[0].de, 0);
  correr(m, 60, (_m, _j, i) => (i ? DER : 0));
  assert.strictEqual(m.poderes[0].de, 0);
  correr(m, 60, (_m, j, i) => (i ? 0 : hacia(j, 3 * T)));
  assert.strictEqual(m.poderes[0].de, 1);
});
prueba('hay una habilidad cada cuatro jugadores, y nadie lleva dos', () => {
  assert.deepStrictEqual([1, 2, 4, 5, 8].map((n) => new Mundo(conPoder('salto'), Array.from({ length: n }, (_, i) => i + 1)).poderes.length), [1, 1, 1, 2, 2]);
  const m = new Mundo(mini(['P.p.q...L..G', '############'], { p: { tipo: 'poder', da: 'salto' }, q: { tipo: 'poder', da: 'fuerza' } }), [1]);
  correr(m, 60, () => DER);
  assert.deepStrictEqual(m.poderes.map((p) => p.de), [1, 0]);
});
prueba('con salto alto se sube lo que solo no se puede', () => {
  const alto = (con: boolean) => {
    const m = new Mundo(conPoder('salto'), [1]);
    if (con) toma(m);
    const y = m.jugadores[0].y; let min = y;
    correr(m, 1, () => SALTAR);
    for (let i = 0; i < 60; i++) { correr(m, 1, nada); min = Math.min(min, m.jugadores[0].y); }
    return (y - min) / T;
  };
  const [solo, con] = [alto(false), alto(true)];
  assert(solo < 3 && con > 3 && con < 5, `${solo} y ${con}`);
});
prueba('quien tiene fuerza empuja por dos', () => {
  const m = new Mundo(conPoder('fuerza', ['P..p...BB.............L..G', '##########################'], { B: { tipo: 'bloque', empuje: 2 } }), [1, 2]);
  const x = m.bloques[0].x;
  const sin = new Mundo(conPoder('fuerza', ['P......BB......p......L..G', '##########################'], { B: { tipo: 'bloque', empuje: 2 } }), [1, 2]);
  const uno: Bot = (_m, _j, i) => (i ? DER : 0);
  correr(m, 200, uno); correr(sin, 200, uno);
  assert(m.bloques[0].x > x + T && sin.bloques[0].x === x);
});
prueba('el casco rompe bloques agrietados de costado y cayendo, de a uno por golpe', () => {
  const pared = ['..............', '..............', '......g.......', 'P.p...g..L..G.', '##############'];
  const sin = new Mundo(conPoder('romper', pared, { g: { tipo: 'grieta' } }), [1]);
  assert.deepStrictEqual(validar(sin.nivel), []);
  sin.poderes = []; correr(sin, 300, () => DER);
  assert.strictEqual(sin.grietas.length, 2);
  const con = new Mundo(conPoder('romper', pared, { g: { tipo: 'grieta' } }), [1]);
  correr(con, 135, () => DER);
  assert.strictEqual(con.grietas.length, 1);
  assert(con.jugadores[0].x > 6 * T);
  const piso = new Mundo(conPoder('romper', ['..............', '..............', '..............', 'P.p......L..G.', '#####gg#######',
    '#####gg#######', '##############'], { g: { tipo: 'grieta' } }), [1]);
  correr(piso, 300, (_m, j) => hacia(j, 5 * T + 10));
  assert.strictEqual(piso.grietas.length, 4);
  correr(piso, 90, (m) => (m.tick % 50 ? 0 : SALTAR));
  assert(piso.grietas.length < 4);
});
const ALTO_J = 14;
/** Cruza un pozo con las alas; devuelve hasta dónde llegó cada uno a la altura del piso. */
const planeo = (alas: boolean, n: number) => {
  const m = new Mundo(conPoder('planear', ['................................', '................................',
    '................................', '................................', '................................', 'P.p.......................L..G..',
    '#########...............########']), Array.from({ length: n }, (_, i) => i + 1));
  if (!alas) m.poderes = [];
  const j = m.jugadores[0];
  j.x = 7 * T; if (alas) m.poderes[0].de = 1;
  if (n > 1) Object.assign(m.jugadores[1], { x: 7 * T, y: j.y - ALTO_J });
  correr(m, 5, nada);
  const lejos = m.jugadores.map(() => 0);
  for (let t = 0; t < 240; t++) {
    correr(m, 1, (_m, q, i) => (i || q.muerto ? 0 : DER | (q.piso ? (q.x > 8 * T + 6 ? SALTAR : 0) : SALTAR)));
    m.jugadores.forEach((q, i) => { if (!q.muerto && q.y <= 6 * T - ALTO_J * (i + 1) + 1) lejos[i] = Math.max(lejos[i], q.x / T); });
  }
  return { lejos, m };
};
prueba('planeando se cruza un pozo que saltando no se cruza, también con alguien encima', () => {
  const solo = planeo(false, 1).lejos[0], alas = planeo(true, 1).lejos[0], dos = planeo(true, 2);
  assert(solo < 16 && alas > solo + 3, `${solo} contra ${alas}`);
  assert(dos.lejos[0] > solo + 3 && dos.lejos[1] > solo + 3, `con carga ${dos.lejos}`);
});
prueba('la habilidad soltada cae, vuelve a su lugar desde el vacío y se suelta al entrar al portal', () => {
  const m = new Mundo(conPoder('salto', ['P.p.....L..G', '#####..#####']), [1]);
  Object.assign(m.poderes[0], { x: 5 * T + 8, y: 0 });
  const { x0 } = m.poderes[0];
  let cayo = false;
  for (let i = 0; i < 200; i++) { correr(m, 1, nada); cayo = cayo || m.poderes[0].y > T; }
  assert(cayo && m.poderes[0].x === x0 && m.poderes[0].y === T - 10, `${m.poderes[0].x} ${m.poderes[0].y}`);
  const p = new Mundo(mini(['P.p.L..G', '########'], { p: { tipo: 'poder', da: 'fuerza' } }), [1, 2]);
  correr(p, 200, (q, j, i) => (i ? avanzar(q, j, i) : 0));
  assert(p.jugadores[1].dentro && p.poderes[0].de === 0);
});
prueba('en los niveles de Cada uno lo suyo, lo que pide una habilidad o el carro no se pasa sin eso', () => {
  const de = (id: string, n = 1) => { const m = new Mundo(niveles.find((x) => x.id.startsWith(id))!, Array.from({ length: n }, (_, i) => i + 1));
    m.poderes = []; return m; };
  // 44 y 47: la repisa de las botas. 49: la de la pared, que pide hombros.
  for (const [id, x, y] of [['44', 13, 6], ['47', 15, 6], ['49', 53, 7]] as [string, number, number][]) {
    const m = de(id); m.vehiculo = null; m.jugadores[0].x = (x - 2) * T;
    for (let t = 0; t < 300; t++) { correr(m, 1, (_m, j) => (t % 60 < 30 ? DER : IZQ) | (j.piso ? pulso(m, SALTAR) : 0));
      assert(m.jugadores[0].y + 14 > y * T, `${id}: subió`); }
  }
  // 46 y 47: los pozos de las alas. 48 y 49: los del carro.
  for (const [id, a, b] of [['46', 16, 22], ['47', 73, 79], ['48', 32, 36], ['48', 70, 74], ['49', 37, 42]] as [string, number, number][])
    for (let desde = 0; desde < 40; desde += 2) {
    const m = de(id), j = m.jugadores[0]; m.vehiculo = null; j.x = (a - 5) * T;
    for (let t = 0; t < 120 && !j.muerto && m.fase === 'jugando'; t++) { correr(m, 1, () => DER | (j.x > (a - 2) * T + desde ? SALTAR : 0));
      assert(j.x < b * T - 11 || j.y > 10 * T - 14, `${id}: cruzó`); }
  }
});
prueba('la habilidad que queda arriba de una pared cerrada vuelve a su lugar', () => {
  const m = new Mundo(conPoder('techo', ['...............', '...............', '........D......', 'P..p....D..L..G', '###############'],
    { D: { tipo: 'compuerta', canal: 'a' }, b: { tipo: 'boton', canal: 'a' } as any }), [1]), p = m.poderes[0], d = m.compuertas[0];
  Object.assign(p, { x: d.x + 1, y: d.y - 30 });
  correr(m, 60, nada);
  assert.deepStrictEqual([p.x, p.y], [p.x0, p.y0]);
});
