// El brote que agarra a un compañero: cuándo acierta, cuándo se corta, cómo se suelta y cómo vuela el lanzado.
import assert from 'assert';
import { leerPaquete } from '../../game/src/red/sala';
import { ACCION, ENTRAR, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { nada } from '../bots';
import { aire, mini } from '../escenas';
import { correr, oir, prueba } from '../marco';

/** Piso de 30 casillas, todos parados donde se diga. */
const llano = (xs: number[], mano = 8, fila = `P${'.'.repeat(25)}LG..`) => {
  const m = new Mundo(mini([...aire(30, 6), fila, '#'.repeat(30)], {}, { mano }), xs.map((_, i) => i + 1));
  m.jugadores.forEach((j, i) => { j.x = xs[i] * T; });
  correr(m, 2, nada);
  return m;
};
const toca = (m: Mundo, que: number, quien = 0) => correr(m, 1, (_m, _j, i) => (i === quien ? que : 0));

prueba('el brote sale, se estira y trae al primero que toca', () => {
  const m = llano([3, 7, 9]), [a, b, c] = m.jugadores;
  toca(m, ACCION);
  assert(m.brotes.length === 1 && !b.en, 'no agarra al instante');
  let antes = 0;
  while (!b.en) { correr(m, 1, nada); assert(m.brotes[0].largo > antes); antes = m.brotes[0].largo; }
  assert.deepStrictEqual([b.en, c.en, m.brotes[0].trae], [a.id, 0, b.id]);
  // Mientras lo trae no se lo puede lanzar ni soltar.
  toca(m, ACCION); toca(m, ENTRAR, 1);
  assert.strictEqual(b.en, a.id);
  correr(m, 30, nada);
  assert(!m.brotes.length && b.en === a.id);
});
prueba('el brote puede errar: lejos, de espaldas, detrás de una pared o si el otro salta', () => {
  const erra = (m: Mundo, salta = false) => { correr(m, 1, (_m, _j, i) => (i ? 0 : ACCION)); assert.strictEqual(m.brotes.length, 1); correr(m, 40, (_m, _j, i) => (salta && i ? SALTAR : 0)); assert(!m.jugadores[1].en && !m.brotes.length); };
  erra(llano([3, 13]));
  erra(llano([7, 4]));
  erra(llano([3, 7], 8, `P....#${'.'.repeat(20)}LG..`));
  const m = llano([3, 9]);
  correr(m, 6, (_m, _j, i) => (i ? SALTAR : 0));
  erra(m, true);
});
prueba('si quien lo lanzó sale del juego, el brote se corta y el otro queda libre', () => {
  const m = llano([3, 9]), [a, b] = m.jugadores;
  toca(m, ACCION); correr(m, 3, nada);
  a.dentro = true; correr(m, 3, nada);
  assert(!m.brotes.length && !b.en);
});
prueba('de quien lo lleva se suelta con Interactuar, no saltando', () => {
  const m = llano([3, 6]), [a, b] = m.jugadores;
  toca(m, ACCION); correr(m, 30, nada);
  correr(m, 10, (_m, _j, i) => (i ? SALTAR : 0)); assert.strictEqual(b.en, a.id);
  correr(m, 2, nada);
  toca(m, ENTRAR, 1); assert(!b.en);
  correr(m, 60, nada); assert(b.piso && !b.muerto);
});
prueba('el lanzado hace una curva chica y cae donde caía', () => {
  const m = llano([3, 5]), b = m.jugadores[1];
  toca(m, ACCION); correr(m, 30, nada); toca(m, ACCION);
  const ys: number[] = [];
  while (b.tiro) { ys.push(b.y); correr(m, 1, nada); }
  const alto = ys[0] - Math.min(...ys);
  assert(alto > 6 && alto < 2 * T, `subió ${alto}`);
  assert(ys.indexOf(Math.min(...ys)) > ys.length / 4 && ys[ys.length - 1] > Math.min(...ys) + 4, 'sube y baja');
  // Con el techo justo encima va derecho, sin trabarse.
  const n = new Mundo(mini(['#'.repeat(30), '.'.repeat(30), `P${'.'.repeat(25)}LG..`, '#'.repeat(30)], {}, { mano: 8 }), [1, 2]), q = n.jugadores[1];
  n.jugadores[0].x = 3 * T; q.x = 5 * T; correr(n, 2, nada);
  toca(n, ACCION); correr(n, 30, nada); toca(n, ACCION); correr(n, 60, nada);
  assert(q.x > 9 * T, `llegó a ${q.x / T}`);
});
prueba('el brote viaja en la foto, suena, y sin la regla no está', () => {
  const m = llano([3, 9]);
  toca(m, ACCION); correr(m, 3, nada);
  const viaja = (f: unknown) => leerPaquete({ k: 'foto', f: JSON.parse(JSON.stringify(f)) }, 5) !== null, f = m.foto();
  assert(viaja(f));
  assert(!viaja({ ...f, brotes: [{ de: 1 }] }));
  assert.deepStrictEqual(m.foto().brotes, [{ de: 1, dir: 1, largo: m.brotes[0].largo, trae: 0 }]);
  const s = oir(llano([3, 9]), 60, (w, j) => (j.id === 1 && w.tick === 5 ? ACCION : 0));
  assert.deepStrictEqual(s.filter((x) => x === 'brota' || x === 'atrae'), ['brota', 'atrae']);
  assert.strictEqual(new Mundo(mini(['..LG', 'P...', '####']), [1]).foto().brotes, null);
});
