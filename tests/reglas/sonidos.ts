// Qué suena y cuándo.
import assert from 'assert';
import { ACCION, DER, IZQ, Mundo, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { hacia, nada } from '../bots';
import { aire, conPoder, cuesta, mini, pista, pozo, rampa, zona } from '../escenas';
import { oir, prueba } from '../marco';

prueba('cada cosa suena una sola vez', () => {
  const plano = ['............LG', '..............', '..............', 'P.............', '##############'];
  assert.deepStrictEqual(oir(new Mundo(mini(plano), [1]), 60, (m) => (m.tick < 5 ? SALTAR : 0)), ['salto', 'aterriza']);
  const vuela = oir(new Mundo(mini(plano, {}, { vuelo: true, gravedad: 0.45 }), [1]), 40, (m) => (m.tick % 20 < 4 ? SALTAR : 0));
  assert.deepStrictEqual([...new Set(vuela)], ['aleteo']);
  assert(vuela.length >= 2);
  const g = new Mundo(mini(['...........LG', 'P............', '.............', '.............', '#...$....#...', '#############']), [1]);
  g.jugadores[0].x = 3 * T; g.jugadores[0].y = T;
  assert.deepStrictEqual(oir(g, 45, (m, j) => hacia(j, m.bichos[0].x)), ['rebote']);
  assert.deepStrictEqual(oir(new Mundo(mini(['........L.G', 'P...^......', '###########']), [1]), 90, () => DER), ['caida', 'derrota']);
  assert.deepStrictEqual(oir(new Mundo(mini(['..........LG', '..S.........', 'P...........',
    '############'].map((f, i) => (i === 1 ? '............' : i === 2 ? 'P..S........' : f))), [1]), 50,
    (m) => (m.jugadores[0].x < 3 * T ? DER : 0)), ['rebote']);
});
prueba('suenan paredes, ascensores, puntos de control, escudo y turnos', () => {
  const cuantas = (s: string[], n: string) => s.filter((x) => x === n).length;
  const pared = oir(new Mundo(mini(['.....D....LG', 'P.b..D......', '############'],
    { b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener' }, D: { tipo: 'compuerta', canal: 'a' } }), [1]), 90,
    (m, j) => (m.tick < 60 ? hacia(j, 2 * T) : IZQ));
  assert.deepStrictEqual(pared, ['aprieta', 'abre', 'suelta', 'cierra']);
  const sube = oir(new Mundo(mini(['........LG', '..........', '..........', 'P.........', 'AA######.#'],
    { A: { tipo: 'ascensor', carga: 1, sube: 2, traba: true } }), [1]), 90, nada);
  assert.strictEqual(cuantas(sube, 'traba'), 1);
  assert(cuantas(sube, 'sube') > 1);
  const posta = oir(new Mundo(mini(pozo, {}, { reaparecer: true }), [1]), 90, (_m, j) => hacia(j, 5 * T + 2));
  assert.deepStrictEqual(posta, ['posta']);
  const e = oir(new Mundo(mini(['.........LG.', '............', 'P.).....k...', '############'], { k: { tipo: 'canon', dir: 'izq', cada: 1 } }),
    [1]), 200, (_m, j) => (j.x < 2 * T ? DER : 0));
  assert.strictEqual(cuantas(e, 'escudo'), 1);
  assert(cuantas(e, 'frena') > 0 && !e.includes('caida'));
  const turnos = oir(new Mundo(mini(['..............LG', '.P..............', '################'], {}, { turnos: { de: 1, segundos: 1 } }), [1, 2]), 130, nada);
  assert.strictEqual(cuantas(turnos, 'turno'), 2);
});
prueba('suenan la habilidad, el bloque que se rompe y el vehículo', () => {
  const unicos = (s: string[]) => [...new Set(s)];
  const r = new Mundo(conPoder('romper', ['..............', 'P.p...g..L..G.', '##############'], { g: { tipo: 'grieta' } }), [1]);
  assert.deepStrictEqual(unicos(oir(r, 90, () => DER)), ['agarra', 'rompe']);
  assert.deepStrictEqual(unicos(oir(r, 1, () => BAJAR)), ['deja']);
  const m = new Mundo(pista(60, (x, f) => (f === 5 || f === 4 ? `${x.slice(0, 30)}#${x.slice(31)}` : x)), [1]);
  assert.deepStrictEqual(unicos(oir(m, 450, () => DER)), ['entra', 'rueda', 'choca']);
});
prueba('suenan el impulsor, la zona que se prende y el reloj propio que se acaba', () => {
  const i = new Mundo(rampa('der', 5), [1]); i.jugadores[0].x = 13 * T;
  assert.deepStrictEqual(oir(i, 70, (_m, j) => (j.x < 14 * T ? DER : 0)), ['impulso', 'aterriza']);
  const z = new Mundo(zona(0.5, 'a'), [1]); z.jugadores[0].x = 14 * T;
  assert.deepStrictEqual(oir(z, 90, (m, j) => (m.tick < 30 ? hacia(j, 15 * T + 2) : IZQ)), ['aprieta', 'liviano', 'suelta', 'pesado']);
  const r = oir(new Mundo(mini(['.........LG', 'P..........', '###########'], {}, { relojes: 3 }), [1]), 200, nada);
  assert.deepStrictEqual(r.filter((x) => x === 'tic').length, 3);
  assert(r.includes('derrota'));
});
prueba('suenan el giro de la gravedad y el resbalón, y caer al techo no suena como un rebote', () => {
  const g = new Mundo(mini(['#'.repeat(14), ...aire(14, 4), 'P..........LG.', '#'.repeat(14)], {}, { girar: 'propia' }), [1]);
  assert.deepStrictEqual(oir(g, 140, (m) => (m.tick === 5 || m.tick === 60 ? ACCION : m.tick === 100 ? SALTAR : 0)),
    ['gira', 'aterriza', 'gira', 'aterriza', 'salto', 'aterriza']);
  const r = new Mundo(cuesta(false, { resbala: true }), [1]); Object.assign(r.jugadores[0], { x: 13 * T, y: 6 * T - 14 });
  const s = oir(r, 80, nada);
  assert(s.includes('resbala') && !s.includes('rebote') && !s.includes('salto'), s.join());
});
prueba('agrandarse, achicarse y volver al tamaño normal suenan distinto', () => {
  const m = new Mundo(mini(['................LG', '..................', 'P..c...n...g...m..', '##################'],
    { c: { tipo: 'tamano', a: 'chico' }, n: { tipo: 'tamano', a: 'normal' }, g: { tipo: 'tamano', a: 'grande' }, m: { tipo: 'tamano', a: 'normal' } }), [1]);
  assert.deepStrictEqual(oir(m, 260, () => DER).filter((s) => ['achica', 'tamano', 'agranda'].includes(s)), ['achica', 'tamano', 'agranda', 'tamano']);
});
