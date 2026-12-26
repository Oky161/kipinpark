// Espinas, tiros, bichos, fantasmas y rayos.
import assert from 'assert';
import { DER, Mundo, Nivel, SALTAR, T } from '../../game/src/sim/mundo';
import { hacia, nada, pulso } from '../bots';
import { mini } from '../escenas';
import { correr, prueba, validar } from '../marco';

prueba('las espinas hacen perder', () => {
  const m = new Mundo({ id: 'x', nombre: '', pista: '', mapa: ['........L.G', 'P.......^..', '###########'], objetos: {} }, [1]);
  correr(m, 200, () => DER);
  assert.strictEqual(m.fase, 'derrota');
});
prueba('el bloque frena los tiros y sin bloque hacen perder', () => {
  const armar = (escudo: string) => new Mundo(mini(['.........LG.', '............', `P..${escudo}....k...`, '############'],
    { k: { tipo: 'canon', dir: 'izq', cada: 0.5 }, ...(escudo === 'B' ? { B: { tipo: 'bloque', empuje: 1 } } : {}) } as Nivel['objetos']), [1]);
  const sin = armar('.'), con = armar('B');
  correr(sin, 300, nada); correr(con, 300, nada);
  assert.deepStrictEqual([sin.fase, con.fase], ['derrota', 'jugando']);
});
prueba('al bicho se lo pisa, pero de costado hace perder', () => {
  const mapa = ['.......LG', 'P........', '.........', '.........', '#..%....#', '#########'];
  const cae = new Mundo(mini(mapa), [1]);
  cae.jugadores[0].x = 3 * T + 2; cae.jugadores[0].y = 2 * T;
  correr(cae, 30, (m, j) => hacia(j, m.bichos[0]?.x ?? j.x));
  assert.deepStrictEqual([cae.bichos.length, cae.fase], [0, 'jugando']);
  const quieto = new Mundo(mini(mapa), [1]);
  quieto.jugadores[0].x = T; quieto.jugadores[0].y = 5 * T - 14;
  correr(quieto, 100, nada);
  assert.strictEqual(quieto.fase, 'derrota');
});
prueba('el gomoso hace rebotar y mata de costado; el erizo mata siempre', () => {
  const caer = (c: string, tecla: number) => {
    const m = new Mundo(mini(['...........LG', 'P............', '.............', '.............', `#..${c}....#...`, '#############']), [1]);
    m.jugadores[0].x = 3 * T + 2; m.jugadores[0].y = T;
    let alto = 999, toco = false;
    correr(m, 105, (w, j) => { if (j.vy < 0) toco = true; if (toco) alto = Math.min(alto, j.y); return hacia(j, w.bichos[0].x) | tecla; });
    return { m, alto };
  };
  const g = caer('$', 0), alto = caer('$', SALTAR), e = caer('&', 0);
  assert.deepStrictEqual([g.m.fase, g.m.bichos.length, e.m.fase], ['jugando', 1, 'derrota']);
  assert(alto.alto < g.alto - 8);
  const lado = new Mundo(mini(['...........LG', '.............', 'P....$...#...', '#############']), [1]);
  correr(lado, 300, nada);
  assert.strictEqual(lado.fase, 'derrota');
});
prueba('el gomoso hace rebotar también a quien lleva a otro encima', () => {
  const m = new Mundo(mini(['...........LG', 'P............', '.............', '.............', '#..$....#...', '#############']), [1, 2]), [a, b] = m.jugadores;
  a.x = b.x = 3 * T + 2; a.y = T; b.y = T - 14;
  let alto = 999, toco = false;
  correr(m, 90, (w, j) => { if (j === a) { if (j.vy < 0) toco = true; if (toco) alto = Math.min(alto, j.y); } return hacia(a, w.bichos[0].x); });
  assert.strictEqual(m.fase, 'jugando');
  assert(toco && alto < 4 * T - 20, 'rebotó');
});
prueba('el escudo frena los tiros de frente y no por la espalda', () => {
  for (const [dir, fase] of [[1, 'jugando'], [-1, 'derrota']] as const) {
    const m = new Mundo(mini(['.........LG.', '............', 'P.......k...', '############'], { k: { tipo: 'canon', dir: 'izq', cada: 0.5 } }), [1]);
    m.escudos.push({ x: 0, y: 0, w: 4, h: 16, de: 1, x0: 0, y0: 0, vy: 0, dejo: 0, suelto: false }); m.jugadores[0].dir = dir;
    correr(m, 200, nada);
    assert.strictEqual(m.fase, fase);
  }
});
prueba('el fantasma avanza solo si nadie lo mira', () => {
  const armar = (dir: number) => { const m = new Mundo(mini(['...................LG', '?.........P..........', '#####################']), [1]);
    m.jugadores[0].dir = dir; correr(m, 300, nada); return m; };
  assert.strictEqual(armar(-1).fantasmas[0].x, 1);
  assert(armar(1).fantasmas[0].x > 40);
});
prueba('la corriente de aire sube y el rayo se apaga por momentos', () => {
  const m = new Mundo(mini(['..........LG', 'WW..........', 'WW..........', 'WW..........', 'WW..........', 'P...........', '############'],
    { W: { tipo: 'viento', dir: 'arriba' } }), [1]);
  m.jugadores[0].y -= 8;
  correr(m, 90, nada);
  assert(m.jugadores[0].y < 2 * T);
  const r = new Mundo(mini(['..........LG', 'P...R.......', '############'], { R: { tipo: 'rayo', prendido: 1, apagado: 1 } }), [1]);
  correr(r, 30, nada); assert.strictEqual(r.foto().rayos[0].e, 1);
  correr(r, 40, nada); assert.strictEqual(r.foto().rayos[0].e, 2);
  r.jugadores[0].x = 4 * T; correr(r, 1, nada);
  assert.strictEqual(r.fase, 'derrota');
});
prueba('el rayo acostado quema solo en su franja y puede quedar siempre prendido', () => {
  const n = mini(['...........LG', '...######....', '...RRRRRR....', 'P............', '#############'], { R: { tipo: 'rayo' } });
  assert.deepStrictEqual(validar(n), []);
  const pasa = new Mundo(n, [1]), salta = new Mundo(n, [1]);
  correr(pasa, 165, () => DER); correr(salta, 165, (w, j) => DER | (j.x > 4 * T ? pulso(w, SALTAR) : 0));
  assert.deepStrictEqual([pasa.fase, salta.fase], ['jugando', 'derrota']);
  assert(pasa.jugadores[0].x > 9 * T);
  // Parado sigue necesitando una forma de apagarse.
  assert.strictEqual(validar(mini(['.....R....LG', 'P....R......', '############'], { R: { tipo: 'rayo' } })).length, 1);
});
prueba('un rayo no queda en el aire: cada punta llega al suelo, al techo o a una pared', () => {
  const mal = (mapa: string[]) => validar(mini(mapa, { R: { tipo: 'rayo', prendido: 1, apagado: 1 } })).some((q) => q.includes('en el aire'));
  assert(mal(['..........LG', '.....R......', 'P....R......', '############']), 'suelto arriba');
  assert(mal(['.....R....LG', '.....R......', 'P...........', '############']), 'suelto abajo');
  assert(mal(['..........LG', '...RRRR.....', 'P...........', '############']), 'acostado, suelto');
  assert(!mal(['.....R....LG', '.....R......', 'P....R......', '############']), 'del cielo al suelo');
  assert(!mal(['.....R....LG', '.....R......', 'P....^......', '############']), 'detrás de una espina');
  assert(!mal(['..########..', '..RRRRRRR.LG', 'P...........', '############']), 'acostado, colgado del techo');
});
prueba('el botón prohibido reinicia, también con una caja', () => {
  const m = new Mundo(mini(['..........LG', '............', '..BB........', 'P.BB..._....', '############'], { B: { tipo: 'bloque', empuje: 1 } }), [1]);
  m.jugadores[0].x = 2 * T - 12; m.jugadores[0].y = 4 * T - 14;
  correr(m, 200, () => DER);
  assert.strictEqual(m.fase, 'derrota');
});
