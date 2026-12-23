// Gravedad invertida.
import assert from 'assert';
import { ACCION, DER, Mundo, Nivel, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { hacia, nada, pulso } from '../bots';
import { aire, mini, pon, techo } from '../escenas';
import { correr, prueba, validar, viaja } from '../marco';

prueba('en la zona invertida se cae al techo, se camina y se salta para abajo, y al salir se vuelve al piso', () => {
  assert.deepStrictEqual(validar(techo()), []);
  const m = new Mundo(techo(), [1]), j = m.jugadores[0];
  j.x = 6 * T; correr(m, 90, nada);
  assert(j.s < 0 && j.y === T && j.piso, `${j.s} ${j.y} ${j.piso}`);
  correr(m, 30, () => DER);
  assert(j.x === 6 * T + 30 && j.y === T && j.dir === 1);
  let baja = 0;
  correr(m, 1, () => SALTAR);
  for (let t = 0; t < 90; t++) { correr(m, 1, nada); baja = Math.max(baja, j.y - T); }
  assert(baja > 1.4 * T && baja < 2 * T && j.y === T, `bajó ${baja}`);
  correr(m, 225, () => DER);
  assert(j.s > 0 && j.piso && j.y === 7 * T - 14 && j.x > 15 * T);
});
prueba('dan vuelta la gravedad una zona con botón, un marcador, un objeto y la tecla, propia o de todos', () => {
  const boton = new Mundo(techo({ g: { tipo: 'gravedad', fuerza: -1, canal: 'a' }, b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener' } },
    (f, i) => (i === 6 ? pon(f, 17, 'b') : f)), [1, 2]);
  boton.jugadores[0].x = 6 * T; boton.jugadores[1].x = 17 * T + 2; correr(boton, 90, nada);
  assert(boton.jugadores[0].y === T);
  correr(boton, 135, (_m, _j, i) => (i ? DER : 0));
  assert(boton.jugadores[0].y === 7 * T - 14, 'al soltar el botón cae');
  const cuarto = (fila: string, o: Nivel['objetos'], r?: Nivel['reglas']) => mini(['#'.repeat(24), ...aire(24, 5), fila, '#'.repeat(24)], o, r);
  const marca = new Mundo(cuarto('P...a...........b...LG..', { a: { tipo: 'giro', a: 'arriba' }, b: { tipo: 'giro', a: 'abajo' } }), [1]);
  assert.deepStrictEqual(validar(marca.nivel), []);
  correr(marca, 150, () => DER);
  assert(marca.jugadores[0].s === -1 && marca.jugadores[0].y === T && marca.jugadores[0].x > 8 * T, 'sigue al revés lejos del marcador');
  const objeto = new Mundo(cuarto('P...p...............LG..', { p: { tipo: 'poder', da: 'techo' } }), [1]);
  assert.deepStrictEqual(validar(objeto.nivel), []);
  correr(objeto, 135, () => DER);
  assert(objeto.jugadores[0].y === T);
  correr(objeto, 90, (m) => pulso(m, BAJAR));
  assert(objeto.jugadores[0].y === 7 * T - 14 && objeto.poderes[0].y === 7 * T - 10, 'sin el objeto caen los dos');
  for (const girar of ['propia', 'todos'] as const) {
    const m = new Mundo(cuarto('P...................LG..', {}, { girar }), [1, 2]);
    assert.deepStrictEqual(validar(m.nivel), []);
    correr(m, 1, (_m, _j, i) => (i ? 0 : ACCION)); correr(m, 75, nada);
    assert.deepStrictEqual(m.jugadores.map((j) => j.s), girar === 'todos' ? [-1, -1] : [-1, 1]);
    // En el aire no se puede.
    correr(m, 1, (_m, _j, i) => (i ? 0 : ACCION)); correr(m, 5, nada); correr(m, 1, (_m, _j, i) => (i ? 0 : ACCION)); correr(m, 75, nada);
    assert.deepStrictEqual(m.jugadores.map((j) => j.s), [1, 1]);
  }
});
prueba('al revés se apilan y se llevan en espejo, y con uno derecho solo chocan', () => {
  const m = new Mundo(techo(), [1, 2, 3]), [a, b, c] = m.jugadores;
  Object.assign(a, { x: 6 * T, y: T, s: -1 as number }); Object.assign(b, { x: 6 * T, y: T + 14, s: -1 as number }); Object.assign(c, { x: 20 * T });
  correr(m, 5, nada);
  assert.deepStrictEqual([a.y, b.y, a.piso, b.piso], [T, T + 14, true, true]);
  correr(m, 60, (_m, _j, i) => (i ? 0 : DER));
  assert(a.x === 6 * T + 60 && b.x === a.x, 'lo lleva');
  correr(m, 1, (_m, _j, i) => (i ? 0 : SALTAR)); correr(m, 4, nada);
  assert.strictEqual(a.y, T, 'con otro encima no salta');
  correr(m, 1, (_m, _j, i) => (i === 1 ? SALTAR : 0)); correr(m, 12, nada);
  assert(b.y > T + 14 + 1.4 * T, 'el de la punta sí');
  // Uno por el techo y otro por el piso, en un pasillo donde se tocan las cabezas.
  const p = new Mundo(mini(['#'.repeat(12), '............', '............', 'P........LG.',
    '#'.repeat(12)].map((f, i) => (i === 1 ? '####........' : i === 2 ? '............' : f)), {}, { girar: 'propia' }), [1, 2]);
  Object.assign(p.jugadores[0], { x: T, y: 2 * T, s: -1, vuelta: true }); Object.assign(p.jugadores[1], { x: T, y: 4 * T - 14 });
  p.jugadores[1].y = 2 * T + 14; // cabeza con cabeza
  correr(p, 45, (_m, _j, i) => (i ? 0 : DER));
  assert(p.jugadores[0].x > 2 * T && p.jugadores[1].x === T, 'no lo arrastra');
});
prueba('cajas y pelotas también caen al techo, y ahí la caja pide la misma fuerza', () => {
  const n = techo({ B: { tipo: 'bloque', empuje: 2 }, O: { tipo: 'diana', canal: 'z' } },
    (f, i) => (i === 6 ? pon(f, 9, 'B') : i === 1 ? pon(f, 21, 'O') : i === 4 ? pon(f, 13, '(') : f));
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]), [a, b] = m.jugadores;
  a.x = 6 * T; b.x = 7 * T; correr(m, 135, nada);
  assert(m.bloques[0].y === T && m.pelotas[0].y === T, `${m.bloques[0].y} ${m.pelotas[0].y}`);
  const x = m.bloques[0].x;
  correr(m, 90, (_m, _j, i) => (i ? DER : 0));
  assert.strictEqual(m.bloques[0].x, x);
  viaja(m); correr(m, 90, () => DER);
  assert(m.bloques[0].x > x + T);
});
prueba('sin techo se cae al cielo: reinicia, o reaparece derecho si el nivel deja', () => {
  const n = (r?: Nivel['reglas']) => mini(['.....g..g.......', ...aire(16, 4), 'P....g..g....LG.', '############.###'],
    { g: { tipo: 'gravedad', fuerza: -1 } }, r);
  assert.deepStrictEqual(validar(n()), []);
  const m = new Mundo(n(), [1]); m.jugadores[0].x = 6 * T; correr(m, 90, nada);
  assert.strictEqual(m.fase, 'derrota');
  const r = new Mundo(n({ reaparecer: true }), [1]); r.jugadores[0].x = 6 * T;
  let cayo = false;
  for (let t = 0; t < 250; t++) { correr(r, 1, nada); cayo = cayo || r.jugadores[0].muerto > 0; }
  assert(cayo && r.fase === 'jugando' && r.jugadores[0].s === 1 && r.jugadores[0].piso && r.jugadores[0].x < T);
});
prueba('lo que está pegado al techo sirve a los que van al revés: botón, espinas, resorte e impulsor', () => {
  const con = (c: string, o: Nivel['objetos'] = {}) => { const m = new Mundo(techo(o, (f, i) => (i === 1 ? pon(f, 9, c) : f)), [1]);
    Object.assign(m.jugadores[0], { x: 6 * T, y: T, s: -1 }); return m; };
  const b = con('b', { b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener' }, D: { tipo: 'compuerta', canal: 'a' } } as Nivel['objetos']);
  correr(b, 60, (_m, j) => hacia(j, 9 * T + 2));
  assert(b.botones[0].techo && b.botones[0].activo && b.foto().botones[0].techo);
  const e = con('^'); correr(e, 60, () => DER); assert.strictEqual(e.fase, 'derrota');
  const s = con('S'); let baja = 0;
  for (let t = 0; t < 60; t++) { correr(s, 1, (_m, j) => (j.x < 9 * T ? DER : 0)); baja = Math.max(baja, s.jugadores[0].y); }
  assert(baja > 5 * T, `${baja}`);
  const i = con('i', { i: { tipo: 'impulsor', dir: 'der', largo: 4, alto: 2 } }); let bajo = 0;
  for (let t = 0; t < 90; t++) { correr(i, 1, (_m, j) => (j.x < 9 * T ? DER : 0)); bajo = Math.max(bajo, i.jugadores[0].y - T); }
  assert(Math.abs(bajo - 2 * T) < 6 && i.jugadores[0].x > 12 * T, `${bajo} ${i.jugadores[0].x / T}`);
  // Sin gravedad invertida en el nivel, unas espinas bajo un techo siguen en el piso.
  assert.strictEqual(new Mundo(mini(['###########', '....^...L.G', 'P..........', '###########']), [1]).espinas[0].y, T + 8);
});
prueba('los ascensores y plataformas llevan a quien cuelga de abajo, y lo empujan al bajar', () => {
  const m = new Mundo(mini([...aire(16, 8), 'P.....HH.....LG.', '#'.repeat(16)].map((f, i) =>
    (i === 3 ? '......HH........' : i === 8 ? 'P............LG.' : f)), { H: { tipo: 'plataforma', dy: 3 } }, { girar: 'propia' }), [1]),
    j = m.jugadores[0], p = m.plataformas[0];
  Object.assign(j, { x: 6 * T + 4, y: p.y + p.h, s: -1, vuelta: true });
  let baja = 0;
  for (let t = 0; t < 300; t++) { correr(m, 1, nada); assert.strictEqual(j.y, p.y + p.h, `paso ${t}`); baja = Math.max(baja, p.y - 3 * T); }
  assert(baja > 2 * T);
});
