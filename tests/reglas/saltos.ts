// Semillas propias, relojes, zonas de gravedad e impulsores.
import assert from 'assert';
import { DER, IZQ, Mundo, Nivel, SALTAR, T } from '../../game/src/sim/mundo';
import { GRAVEDAD } from '../../game/src/sim/constantes';
import { hacia, nada, pulso } from '../bots';
import { mini, rampa, zona } from '../escenas';
import { correr, niveles, prueba, validar, viaja } from '../marco';

prueba('la semilla propia solo la junta su dueño, y con menos jugadores se reparten', () => {
  const n = mini(['..............LG', 'P.........ab....', '################'], { a: { tipo: 'semilla', dueno: 1 }, b: { tipo: 'semilla', dueno: 2 } });
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [4, 7]);
  assert.deepStrictEqual(m.semillas.map((s) => s.de), [4, 7]);
  // El de adelante es el 7: pasa por la del 4 sin llevársela.
  correr(m, 195, (_m, j, i) => (i ? hacia(j, 13 * T) : 0));
  assert.deepStrictEqual(m.semillas.map((s) => s.de), [4]);
  viaja(m);
  correr(m, 195, (_m, j, i) => (i ? 0 : hacia(j, 10 * T)));
  assert.strictEqual(m.semillas.length, 0);
  const ocho = mini(['..............LG', 'P...............', '..abcdefgh......', '################'],
    Object.fromEntries([...'abcdefgh'].map((c, i) => [c, { tipo: 'semilla', dueno: i + 1 }])) as Nivel['objetos']);
  for (const k of [2, 3, 5, 8]) {
    const w = new Mundo(ocho, Array.from({ length: k }, (_, i) => i + 1));
    assert(w.jugadores.every((j) => w.semillas.some((s) => s.de === j.id)) && w.semillas.length === 8);
  }
});
prueba('el portal no abre hasta que cada uno juntó la suya', () => {
  const m = new Mundo(mini(['................', 'P.......L..a..G.', '################'], { a: { tipo: 'semilla', dueno: 1 } }), [1, 2]);
  correr(m, 255, (w, j, i) => (i ? hacia(j, w.portal.x + 2) : 0));
  assert(m.farol.de === 2 && !m.abierto);
  correr(m, 210, (_m, j, i) => (i ? 0 : hacia(j, 11 * T)));
  assert(m.abierto);
});
prueba('reloj propio: suma solo a quien lo toca, se frena en el portal y si uno llega a cero pierden todos', () => {
  const n = mini(['..........L...G', 'P....@.........', '###############'], {}, { relojes: 5 });
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]);
  correr(m, 90, (_m, j, i) => (i ? hacia(j, 5 * T) : 0));
  assert.deepStrictEqual(m.foto().js.map((j) => j.queda), [4, 19]);
  assert.strictEqual(m.relojes.length, 0);
  correr(m, 209, nada);
  assert.strictEqual(m.fase, 'jugando');
  correr(m, 1, nada);
  assert.deepStrictEqual([m.fase, m.jugadores.map((j) => j.muerto > 0)], ['derrota', [true, false]]);
  const p = new Mundo(n, [1, 2]);
  p.jugadores[0].dentro = true;
  correr(p, 120, nada);
  assert.deepStrictEqual(p.foto().js.map((j) => j.queda), [5, 3]);
});
prueba('el reloj propio también corre guardado por otro o esperando reaparecer', () => {
  const m = new Mundo(mini(['..........L...G', 'P..............', '#############.#'], {}, { relojes: 2, reaparecer: true, mano: 4 }), [1, 2, 3]);
  m.jugadores[1].en = 1; m.jugadores[2].muerto = 50;
  correr(m, 60, nada);
  assert.deepStrictEqual(m.jugadores.map((j) => j.queda), [60, 60, 60]);
  viaja(m);
  correr(m, 60, nada);
  assert.strictEqual(m.fase, 'derrota');
});
/** Cuánto sube un salto, en píxeles. */
const altura = (m: Mundo) => { const y = m.jugadores[0].y; let alto = 0;
  correr(m, 90, (w, j, i) => { if (i) return 0; alto = Math.max(alto, y - j.y); return w.tick < 80 && j.piso && !alto ? pulso(w, SALTAR) : 0; });
  return alto; };
prueba('la zona de gravedad cambia el salto y solo con el botón apretado si tiene canal', () => {
  assert.deepStrictEqual(validar(zona(0.5, 'a')), []);
  const alturas = [0.5, 2].map((f) => altura(new Mundo(zona(f), [1])));
  const apagada = new Mundo(zona(0.5, 'a'), [1]), normal = altura(apagada);
  assert(alturas[0] > normal * 1.8 && alturas[1] < normal * 0.6, `${alturas} contra ${normal}`);
  const con = new Mundo(zona(0.5, 'a'), [1, 2]);
  con.jugadores[1].x = 15 * T + 2; correr(con, 2, nada);
  assert(con.gravedades[0].activo);
  viaja(con);
  assert(altura(con) > normal * 1.8);
});
prueba('la gravedad también vale para cajas y pelotas, y sigue por encima del mapa', () => {
  const caen = (fuerza: number) => {
    const m = new Mundo(mini(['gB.(...g..LG', ...Array(7).fill('............'), 'g......gP...', '#######O####'],
      { g: { tipo: 'gravedad', fuerza }, B: { tipo: 'bloque', empuje: 1 }, O: { tipo: 'diana', canal: 'z' } }), [1]);
    correr(m, 20, nada);
    return [m.bloques[0].y, m.pelotas[0].y];
  };
  const baja = caen(0.4), alta = caen(2);
  assert(baja[0] < alta[0] && baja[1] < alta[1], `${baja} ${alta}`);
  const m = new Mundo(zona(0.5), [1]), j = m.jugadores[0];
  Object.assign(j, { y: -60, vy: 0 }); correr(m, 5, nada);
  assert(Math.abs(j.vy - 5 * GRAVEDAD * 0.5) < 0.01, `${j.vy}`);
});
prueba('el impulsor lanza en arco la distancia pedida, y en el aire no se dobla ni se frena', () => {
  for (const [dir, largo, alto] of [['der', 4, 2], ['der', 10, 3], ['izq', 7, 4]] as const) {
    const n = rampa(dir, largo, alto);
    assert.deepStrictEqual(validar(n), []);
    const saltos = [0, IZQ, DER | SALTAR].map((tecla) => {
      const m = new Mundo(n, [1]), j = m.jugadores[0];
      j.x = 14 * T + 2;
      correr(m, 1, nada);
      const x = j.x, y = j.y;
      let sube = 0;
      for (let t = 0; t < 120 && j.envion; t++) { viaja(m); correr(m, 1, () => tecla); sube = Math.max(sube, y - j.y); }
      assert(j.piso && Math.abs(sube - alto * T) < 6, `subió ${sube}`);
      return j.x - x;
    });
    assert(saltos.every((s) => s === saltos[0]) && Math.abs(Math.abs(saltos[0]) - largo * T) < 8 && saltos[0] > 0 === (dir === 'der'),
      `${dir} ${largo}: ${saltos}`);
  }
});
prueba('el impulsor lleva a los que van encima, que pueden saltar en el aire y llegar más lejos', () => {
  const armar = () => {
    const m = new Mundo(rampa('der', 6), [1, 2, 3]);
    m.jugadores.forEach((j, i) => Object.assign(j, { x: 14 * T + 2, y: 10 * T - 14 * (i + 1) }));
    return m;
  };
  const m = armar();
  correr(m, 90, nada);
  const xs = m.jugadores.map((j) => j.x);
  assert(xs.every((x) => x === xs[0]) && Math.abs(xs[0] - 20 * T) < 12, `${xs}`);
  assert.deepStrictEqual(m.jugadores.map((j) => j.y), [1, 2, 3].map((k) => 10 * T - 14 * k));
  const s = armar();
  correr(s, 90, (w, _j, i) => (i === 2 && w.tick > 18 && w.tick < 22 ? pulso(w, SALTAR) : 0));
  assert(s.jugadores[2].x > s.jugadores[0].x + T, `${s.jugadores.map((j) => j.x)}`);
});
prueba('una pared o un compañero cortan el vuelo del impulsor', () => {
  const m = new Mundo(rampa('der', 8), [1, 2]);
  const [a, b] = m.jugadores;
  a.x = 14 * T + 2; Object.assign(b, { x: 17 * T, y: 10 * T - 14 });
  m.nivel.mapa[5] = `${'.'.repeat(18)}#${'.'.repeat(11)}`; m.nivel.mapa[6] = m.nivel.mapa[7] = m.nivel.mapa[8] = m.nivel.mapa[5];
  correr(m, 120, nada);
  assert(a.x < 18 * T && !a.envion && m.fase === 'jugando');
});
prueba('en los niveles de A saltos, lo que pide ayuda no se pasa solo', () => {
  const de = (id: string, n = 2) => new Mundo(niveles.find((x) => x.id.startsWith(id))!, Array.from({ length: n }, (_, i) => i + 1));
  // 39: la semilla alta, saltando justo debajo.
  const alta = de('39'), s = alta.semillas.find((q) => q.y < 8 * T)!;
  const dueno = alta.jugadores.findIndex((j) => j.id === s.de);
  alta.jugadores[dueno].x = s.x - 2;
  correr(alta, 300, (m, _j, i) => (i === dueno ? pulso(m, SALTAR) : 0));
  assert(alta.semillas.includes(s));
  // 41: sin el botón no se sube el escalón.
  const pared = de('41');
  correr(pared, 1350, (m, j, i) => (i ? (j.x < 9 * T || j.x > 12 * T ? DER | pulso(m, SALTAR) : DER) : 0));
  assert(pared.jugadores[1].x < 24 * T && pared.jugadores[1].y > 8 * T);
  // 42: solo no se llega al otro lado, salte cuando salte.
  for (let cada = 1; cada < 40; cada += 2) {
    const foso = de('42');
    foso.jugadores[1].x = 28 * T;
    let lejos = 0;
    correr(foso, 240, (m, j, i) => { if (i && !j.muerto) lejos = Math.max(lejos, j.y <= 10 * T - 14 ? j.x : 0); return i ? DER
      | (m.tick % cada < 2 ? SALTAR : 0) : 0; });
    assert(lejos < 42 * T - 12 && !foso.botones[0].activo, `llegó a ${lejos / T}`);
  }
});
