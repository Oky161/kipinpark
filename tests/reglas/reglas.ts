// Reglas que valen para todo el nivel.
import assert from 'assert';
import { ACCION, BAJAR, DER, IZQ, repartirTeclas, Mundo, T, TECLAS } from '../../game/src/sim/mundo';
import { Bot, nada } from '../bots';
import { mini } from '../escenas';
import { correr, prueba } from '../marco';

prueba('en rojo pierde el que se mueve, no el que espera', () => {
  const armar = () => new Mundo(mini(['..............LG', 'P...............', '################'], {}, { semaforo: { verde: 2, rojo: 1 } }), [1]);
  const quieto = armar(), inquieto = armar();
  correr(quieto, 400, nada); correr(inquieto, 175, () => DER);
  assert.deepStrictEqual([quieto.fase, inquieto.fase], ['jugando', 'derrota']);
});
prueba('la niebla y el tiempo hacen perder', () => {
  const mapa = ['..............LG', 'P...............', '################'];
  const niebla = new Mundo(mini(mapa, {}, { niebla: 1 }), [1]), tiempo = new Mundo(mini(mapa, {}, { tiempo: 2 }), [1]);
  correr(niebla, 175, nada); correr(tiempo, 119, nada);
  assert.deepStrictEqual([niebla.fase, tiempo.fase], ['jugando', 'jugando']);
  correr(niebla, 60, nada); correr(tiempo, 1, nada);
  assert.deepStrictEqual([niebla.fase, tiempo.fase], ['derrota', 'derrota']);
});
// Los pisos traspasables no se bajan con un personaje para todos: esa tecla no se reparte.
prueba('con control compartido cada uno maneja solo sus teclas', () => {
  for (const accion of [false, true]) for (let n = 2; n <= 8; n++) {
    const juntas = [...repartirTeclas(Array.from({ length: n }, (_, i) => i + 1), accion ? { girar: 'propia' } : {}, false, 1).values()], todas = TECLAS & ~BAJAR & ~(accion ? 0 : ACCION);
    assert.strictEqual(juntas.reduce((a, b) => a | b, 0), todas);
    assert(juntas.every((b) => b && b !== todas));
  }
  const m = new Mundo(mini(['..............LG', '.....P..........', '################'], {}, { compartido: true }), [4, 7]);
  const x = m.jugadores[0].x, der = m.reparto.get(4)! & DER ? 4 : 7;
  for (let t = 0; t < 20; t++) m.paso(new Map([[der, 0], [11 - der, DER]]));
  assert.strictEqual(m.jugadores[0].x, x);
  for (let t = 0; t < 20; t++) m.paso(new Map([[der, DER]]));
  assert(m.jugadores[0].x > x && m.jugadores.length === 1);
});
prueba('la mano atrae y lanza a un compañero al otro lado de un pozo', () => {
  const m = new Mundo(mini(['..............LG', '..P.............', '#######.....####', '#######.....####'], {}, { mano: 8 }), [1, 2]);
  const [a, b] = m.jugadores;
  a.x = 5 * T; b.x = 6 * T;
  correr(m, 1, (_m, _j, i) => (i ? 0 : ACCION)); correr(m, 5, nada);
  assert.strictEqual(b.en, 1);
  correr(m, 1, (_m, _j, i) => (i ? 0 : ACCION));
  correr(m, 60, nada);
  assert(!b.en && b.piso && b.x >= 12 * T - 11, `cayó en ${b.x}`);
  b.dir = -1;
  correr(m, 1, (_m, _j, i) => (i ? ACCION : 0)); correr(m, 30, nada);
  assert.strictEqual(a.en, 2);
});
prueba('con turnos solo se mueve el grupo que toca, y la energía es de todos', () => {
  const m = new Mundo(mini(['..............LG', '.P..............', '################'], {}, { turnos: { de: 'mitad', segundos: 1 } }), [1, 2]);
  const x = m.jugadores.map((j) => j.x);
  correr(m, 50, () => DER);
  assert(m.jugadores[0].x > x[0] || m.jugadores[1].x === x[1]);
  assert.strictEqual(m.jugadores[1].andando, false);
  const e = new Mundo(mini(['..............LG', '.P..............', '################'], {}, { energia: 1 }), [1, 2]);
  correr(e, 100, (w, _j, i) => (i ? (w.tick % 2 ? DER : IZQ) : 0));
  assert.strictEqual(e.fase, 'jugando');
  correr(e, 40, (w, _j, i) => (i ? (w.tick % 2 ? DER : IZQ) : 0));
  assert.strictEqual(e.fase, 'derrota');
});
prueba('la cámara que avanza frena al que se adelanta y empuja al que se atrasa', () => {
  const armar = (n: number, traba = '.') => new Mundo(mini(['.'.repeat(58) + 'LG', 'P' + '.'.repeat(29) + traba + '.'.repeat(29), '#'.repeat(60)],
    {}, { camara: { avance: 2 } }), Array.from({ length: n }, (_, k) => k + 1));
  const corre = armar(1), espera = armar(3), trabado = armar(3, '#');
  correr(corre, 280, () => DER); correr(espera, 500, nada);
  assert(corre.jugadores[0].x + 12 <= Math.ceil(corre.camara() + 384));
  assert.strictEqual(espera.fase, 'jugando');
  assert(espera.camara() > 160 && espera.jugadores.every((j) => j.x >= espera.camara()));
  // Contra una pared la cámara espera, y sigue cuando saltan.
  correr(trabado, 2000, nada);
  assert.deepStrictEqual([trabado.fase, trabado.jugadores[2].x], ['jugando', 30 * T - 12]);
  assert(trabado.jugadores.every((j) => j.x >= trabado.camara()));
  // Hacia atrás tampoco se sale.
  correr(espera, 60, () => IZQ);
  assert(espera.fase === 'jugando' && espera.jugadores.every((j) => j.x >= espera.camara()));
});
prueba('la cámara se apura si están todos adelante y afloja si uno se atrasa', () => {
  const armar = () => new Mundo(mini(['.'.repeat(158) + 'LG', 'P' + '.'.repeat(159), '#'.repeat(160)], {}, { camara: { avance: 1 } }), [1, 2]);
  const avanza = (m: Mundo, bot: Bot) => { const antes = m.camara(); correr(m, 60, bot); return (m.camara() - antes) / T; };
  const juntos = armar(), separados = armar();
  correr(juntos, 750, () => DER); correr(separados, 750, (_m, _j, i) => (i ? DER : 0));
  assert(avanza(juntos, () => DER) > 2.8 && Math.abs(avanza(separados, (_m, _j, i) => (i ? DER : 0)) - 1) < 0.01);
  // Si se paran, vuelve sola a lo de siempre y nadie se cae del cuadro.
  correr(juntos, 360, nada);
  assert(Math.abs(avanza(juntos, nada) - 1) < 0.01 && juntos.jugadores.every((j) => j.x >= juntos.camara()));
});
prueba('si la cámara tira a alguien al pozo, vuelve dentro del cuadro', () => {
  const m = new Mundo(mini(['.'.repeat(58) + 'LG', 'P' + '.'.repeat(59), '#'.repeat(10) + '..' + '#'.repeat(48)], {},
    { camara: { avance: 2 }, reaparecer: true }), [1]);
  let cayo = false;
  for (let k = 0; k < 900; k++) { correr(m, 1, nada); cayo = cayo || m.jugadores[0].muerto > 0; }
  assert(cayo && m.fase === 'jugando' && !m.jugadores[0].muerto);
  assert(m.jugadores[0].x >= m.camara());
});
