// Lámpara, portal y puntos de control.
import assert from 'assert';
import { DER, IZQ, Mundo, T, BAJAR, SALTAR } from '../../game/src/sim/mundo';
import { hacia, nada } from '../bots';
import { mini, pozo } from '../escenas';
import { correr, prueba } from '../marco';

prueba('el portal no abre si faltan semillas', () => {
  const m = new Mundo(mini(['*...........', '............', '............', '............', 'P..L.G......', '############']), [1]);
  correr(m, 60, (w, j) => hacia(j, w.portal.x));
  assert(m.farol.de === 1 && !m.abierto);
});
prueba('la lámpara cambia de manos al chocar, y pegados no vuelve a pasar', () => {
  const m = new Mundo(mini(['..............G.', '................', 'P.L.............', '################']), [1, 2]);
  m.jugadores[0].x = 2 * T; m.jugadores[1].x = 7 * T;
  correr(m, 60, nada);
  assert.strictEqual(m.farol.de, 1);
  correr(m, 90, (_m, _j, i) => (i ? 0 : DER));
  assert.strictEqual(m.farol.de, 2);
  correr(m, 180, (_m, _j, i) => (i ? 0 : DER));
  assert.strictEqual(m.farol.de, 2);
  correr(m, 30, (_m, _j, i) => (i ? 0 : IZQ));
  correr(m, 60, (_m, _j, i) => (i ? 0 : DER));
  assert.strictEqual(m.farol.de, 1);
});
prueba('la lámpara no pasa antes de que termine la espera', () => {
  const m = new Mundo(mini(['..............G.', '................', 'P...............', '################']), [1, 2]);
  const [a, b] = m.jugadores;
  a.x = 2 * T; b.x = 6 * T; m.farol.de = 1;
  correr(m, 40, nada);
  b.x = a.x + 12; correr(m, 1, nada);
  assert.strictEqual(m.farol.de, 2);
  b.x = 6 * T; correr(m, 5, nada);
  b.x = a.x + 12; correr(m, 1, nada);
  assert.strictEqual(m.farol.de, 2);
});
prueba('un punto de control apilado es uno solo, no se puede saltar y se vuelve abajo de todo', () => {
  const alto = pozo.map((f, y) => (y < 4 ? f.slice(0, 5) + '!' + f.slice(6) : f)), m = new Mundo(mini(alto, {}, { reaparecer: true }), [1]), j = m.jugadores[0];
  assert.strictEqual(m.postas.length, 1);
  j.x = 5 * T + 2; j.y = -3 * T; j.piso = false; correr(m, 1, nada);
  assert.strictEqual(j.posta, 0);
  j.x = 6 * T + 2; correr(m, 200, nada);
  assert.deepStrictEqual([m.fase, j.x, j.y], ['jugando', 5 * T + 2, 4 * T - 14]);
});
prueba('quien cae al vacío vuelve cayendo del cielo en su punto de control', () => {
  const m = new Mundo(mini(pozo, {}, { reaparecer: true }), [1, 2]);
  m.jugadores[1].x = 5 * T + 2; correr(m, 2, nada);
  assert.deepStrictEqual(m.jugadores.map((j) => j.posta), [-1, 0]);
  m.jugadores[1].x = 6 * T + 2;
  let cielo = 0;
  for (let t = 0; t < 200; t++) { const antes = m.jugadores[1].muerto; correr(m, 1, nada); if (antes && !m.jugadores[1].muerto) cielo = m.jugadores[1].y; }
  assert(m.fase === 'jugando' && cielo < 0, `volvió en ${cielo}`);
  assert.deepStrictEqual([m.jugadores[1].x, m.jugadores[1].y], [5 * T + 2, 4 * T - 14]);
});
prueba('las espinas y los bichos reinician aunque se pueda reaparecer', () => {
  for (const x of [9, 12]) {
    const m = new Mundo(mini(pozo, {}, { reaparecer: true }), [1, 2]);
    m.jugadores[1].x = x * T;
    correr(m, 3, nada);
    assert.strictEqual(m.fase, 'derrota');
    assert(m.foto().js[1].muerto && !m.foto().js[0].muerto);
  }
});
prueba('se entra al portal con Saltar y se sale con Bajar', () => {
  const m = new Mundo(mini(['............', '..P.........', '..L......G..', '############']), [1, 2]);
  const [a] = m.jugadores;
  a.x = m.portal.x + 2; a.y = 3 * T - 14; m.farol.de = 1;
  correr(m, 1, nada);
  correr(m, 1, (_m, _j, i) => (i ? 0 : SALTAR));
  assert(a.dentro && m.abierto);
  correr(m, 30, (_m, _j, i) => (i ? 0 : SALTAR));
  assert(a.dentro);
  correr(m, 1, nada); correr(m, 1, (_m, _j, i) => (i ? 0 : SALTAR));
  assert(a.dentro);
  correr(m, 1, (_m, _j, i) => (i ? 0 : BAJAR));
  assert(!a.dentro && m.fase === 'jugando');
});
prueba('la lámpara escondida aparece con la última semilla y el reloj suma tiempo', () => {
  const m = new Mundo(mini(['...............G', '................', 'P.L..*..@.......', '################'], {}, { escondido: true, tiempo: 3 }), [1]);
  correr(m, 60, () => DER);
  assert(m.farol.de < 0 && m.foto().farol.oculto);
  correr(m, 90, () => DER);
  assert(!m.foto().farol.oculto && m.foto().resta === 16);
});
