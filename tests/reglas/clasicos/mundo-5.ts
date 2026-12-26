// "Clásicos", mundo 5: lo que se le pide a sus niveles.
import assert from 'assert';
import { Cerebro } from '../../../game/src/bots/cerebro';
import { fondoDe } from '../../../game/src/cliente/dibujo/camara';
import { teclasDe } from '../../../game/src/cliente/dibujo/hud-teclas';
import { Anfitrion } from '../../../game/src/red/anfitrion';
import { cuelga } from '../../../game/src/sim/nivel';
import { DER, IZQ, Mundo, SALTAR, T } from '../../../game/src/sim/mundo';
import { nada } from '../../bots';
import { mini } from '../../escenas';
import { correr, enOrden, prueba } from '../../marco';
import { jugar } from '../../personas';
import { MUNDO_5 } from '../../personas-clasicos/mundo-5';
import { deciden } from './comun';

const nivel = (id: string) => enOrden().find((n) => n.id === id)!;
const poner = (m: Mundo, col: number, fila: number) => Object.assign(m.jugadores[0], { x: col * T, y: fila * T - m.jugadores[0].h, vy: 0 });

deciden(MUNDO_5, () => ({ bots: [1, 4], intentos: 2 }));

// ---------- Morir y volver ----------
prueba('las púas reinician si no se tocó un banderín, y si se tocó vuelve ahí y cae derecho', () => {
  const n = { ...mini(['.........LG', '...........', '...........', '...........', 'P..!.......', '#####^^####', '###########'], {}, { reaparecer: 'posta' } as never), coleccion: 'clasicos' };
  const sin = new Mundo(n, [1, 2]);
  Object.assign(sin.jugadores[1], { x: 5 * T, y: 3 * T });
  correr(sin, 60, nada);
  assert.strictEqual(sin.fase, 'derrota');
  assert.deepStrictEqual(sin.jugadores.map((j) => j.muerto > 0), [false, true], 'muere solo quien las tocó');
  const m = new Mundo(n, [1, 2]), q = m.jugadores[1];
  for (let t = 0; t < 400 && !q.muerto; t++) m.paso(new Map([[2, DER]]));
  assert(q.muerto > 0 && q.posta >= 0);
  assert.strictEqual(m.fase, 'jugando');
  while (q.muerto) correr(m, 1, nada);
  const x = q.x; let aire = 0;
  for (; !q.piso; aire++) { assert.strictEqual(q.x, x, 'cayendo no se corre'); m.paso(new Map([[2, DER]])); }
  assert(aire > 10);
  for (let t = 0; t < 5; t++) m.paso(new Map([[2, DER]]));
  assert(q.x > x, 'en el piso ya camina');
});
prueba('con las teclas repartidas, al volver le toca otra parte a cada uno', () => {
  for (const id of ['clasico-5-1', 'clasico-5-3']) for (const n of [2, 3, 5]) {
    const m = new Mundo(nivel(id), Array.from({ length: n }, (_, i) => i + 1), 7), j = m.jugadores[0], posta = m.nivel.mapa.map((f, y) => [f.indexOf('!'), y]).find(([x]) => x >= 0)!;
    const teclas = () => m.foto().mandos.map((q) => q.b).join();
    correr(m, 5, nada); poner(m, posta[0], posta[1] + 1); correr(m, 5, nada);
    for (let k = 0; k < 3; k++) {
      const antes = teclas();
      j.muerto = 5;
      assert.strictEqual(teclas(), antes);
      for (let t = 0; t < 200 && j.muerto; t++) correr(m, 1, nada);
      assert(!j.muerto && m.fase === 'jugando', id);
      assert.notStrictEqual(teclas(), antes, `${id} con ${n}`);
      assert.strictEqual(m.foto().mandos.reduce((a, q) => a | q.b, 0), IZQ | DER | SALTAR);
      correr(m, 60, nada);
    }
  }
});
prueba('en 5-1 la cámara no sube ni baja de golpe al caminar', () => {
  const n = nivel('clasico-5-1');
  let salto = 0;
  for (let x = T; x < (n.mapa[0].length - 2) * T; x++) salto = Math.max(salto, Math.abs(fondoDe(n, x + 1, x + 13) - fondoDe(n, x, x + 12)));
  assert(salto <= 6, `salta ${salto} píxeles`);
});
prueba('en 5-1, 5-3 y 5-4 morir sin banderín reinicia; en 5-2 solo el vacío vuelve', () => {
  for (const [k, reaparecer] of [[1, 'posta'], [2, 'piso'], [3, 'posta'], [4, 'posta']] as const) assert.strictEqual(nivel(`clasico-5-${k}`).reglas!.reaparecer, reaparecer);
  assert(!/[\^%]/.test(nivel('clasico-5-2').mapa.join('')), '5-2 no tiene púas ni bichos');
  const m = new Mundo(nivel('clasico-5-1'), [1, 2]);
  poner(m, 7, 11);
  correr(m, 90, nada);
  assert.strictEqual(m.fase, 'derrota');
  const v = new Mundo(nivel('clasico-5-2'), [1, 2]);
  correr(v, 5, nada); poner(v, 11, 11);
  for (let t = 0; t < 200 && !v.jugadores[0].muerto; t++) correr(v, 1, nada);
  assert(v.jugadores[0].muerto > 0 && v.fase === 'jugando');
});
prueba('si el personaje es de todos, la muerte en las púas les cuenta a todos', () => {
  const cuenta = (id: string, muere: (m: Mundo) => void) => {
    let gente: { muertes: number }[] = [];
    const a = new Anfitrion('ABC234', 'Host', (s) => { gente = s.gente; }, () => {}, () => {}), m = new Mundo(nivel(id), [1, 2, 3]);
    a.agregarBot(); a.agregarBot();
    a.publicar({ k: 'nivel', n: 0 }); a.publicar({ k: 'foto', f: m.foto() });
    muere(m);
    for (let t = 0; t < 90; t++) { correr(m, 1, nada); a.publicar({ k: 'foto', f: m.foto() }); }
    assert.strictEqual(m.fase, 'derrota');
    return gente.map((g) => g.muertes);
  };
  assert.deepStrictEqual(cuenta('clasico-5-1', (m) => poner(m, 7, 11)), [1, 1, 1]);
});
prueba('en todo el mundo 5, quien vuelve del cielo cae en su banderín sin tocar nada', () => {
  for (const k of [1, 3, 4]) {
    const m = new Mundo(nivel(`clasico-5-${k}`), [1, 2]), j = m.jugadores[0], [p] = m.postas;
    // Muere en cualquier momento del nivel: bichos y plataformas están en otro lado cada vez.
    for (let espera = 0; espera < 12; espera++) {
      Object.assign(j, { x: p.x, y: p.y + p.h - j.h, muerto: 0, vy: 0 });
      correr(m, 37, nada);
      assert(j.posta >= 0 && !j.muerto, `5-${k}: quieto en el banderín no muere`);
      j.muerto = 5;
      correr(m, 200, nada);
      assert(!j.muerto && j.piso && Math.abs(j.x - p.x) < T && m.fase === 'jugando', `5-${k}, tras ${espera}`);
    }
  }
});

// ---------- Lo que se ve ----------
prueba('de mano en mano no muestra teclas arriba: a quién le toca va en el personaje', () => {
  const quien = () => ({ color: 0, bot: false });
  for (const k of [2, 4]) assert.deepStrictEqual(teclasDe(new Mundo(nivel(`clasico-5-${k}`), [1, 2, 3]).foto(), 1, quien), []);
  assert.strictEqual(teclasDe(new Mundo(nivel('clasico-5-1'), [1, 2, 3]).foto(), 1, quien).length, 3, 'las repartidas siguen');
});
prueba('en 5-4 las púas del techo cuelgan y las del piso no', () => {
  const n = nivel('clasico-5-4'), puas = n.mapa.flatMap((f, y) => [...f].map((c, x) => ({ c, x, y }))).filter((q) => q.c === '^');
  assert.strictEqual(puas.filter((q) => cuelga(n, q.y, q.x)).length, 5);
  assert(puas.every((q) => cuelga(n, q.y, q.x) === (q.y === 6)));
  for (const otro of enOrden().filter((q) => q.coleccion && q.id !== n.id)) otro.mapa.forEach((f, y) => [...f].forEach((c, x) => {
    if (c === '^') assert(!cuelga(otro, y, x), `${otro.id}: ${x},${y}`);
  }));
});

// ---------- 5-3 ----------
prueba('en 5-3, a los bloques de arriba se llega con la plataforma que sube y baja, y sin ella no', () => {
  const n = nivel('clasico-5-3'), sube = (con: boolean) => {
    const m = new Mundo(con ? n : { ...n, mapa: n.mapa.map((f) => f.replace(/U/g, '.')) }, [1]);
    let azar = 7, llegan = 0;
    const sorteo = () => (azar = (azar * 16807) % 2147483647) / 2147483647;
    for (let v = 0; v < 400; v++) {
      const w = new Mundo(m.nivel, [1]), j = w.jugadores[0];
      poner(w, 41 + sorteo() * 2, 7);
      let b = 0;
      for (let t = 0; t < 500 && w.fase === 'jugando'; t++) {
        if (t % 6 === 0 && sorteo() < 0.5) b = (sorteo() < 0.6 ? DER : sorteo() < 0.5 ? IZQ : 0) | (sorteo() < 0.5 ? SALTAR : 0);
        // Con la plataforma: la espera abajo, se deja caer y sube con ella.
        w.paso(new Map([[1, b]]));
        if (j.piso && j.x > 44.5 * T && j.y + j.h <= 5 * T) { llegan++; break; }
        if (j.x > 48 * T && j.y + j.h > 6 * T) break;
      }
    }
    return llegan;
  };
  assert.strictEqual(sube(false), 0);
  assert(sube(true) > 0, 'con la plataforma se puede');
});
prueba('en 5-3 el portal está centrado en su bloque y no tapa la repisa de la lámpara', () => {
  const n = nivel('clasico-5-3'), f = n.mapa.findIndex((q) => q.includes('G')), g = n.mapa[f].indexOf('G'), repisa = n.mapa.findIndex((q) => q.includes('==='));
  assert.strictEqual(n.mapa[f + 1].slice(g - 2, g + 3), '^###^');
  assert(n.mapa[repisa].indexOf('===') >= g + 2);
});
prueba('en 5-3 el bot salta el rayo del tubo con la persona, también si está apagado', () => {
  for (const espera of [0, 40, 80, 120, 160, 200]) {
    const m = new Mundo(nivel('clasico-5-3'), [1, 2]), c = new Cerebro('clasico-5-3', [2]), j = m.jugadores[0];
    m.mandos[0].b = DER | IZQ; m.mandos[1].b = SALTAR;
    correr(m, 100 + espera, nada);
    poner(m, 32, 7);
    let salto = -1, apagado = false, antes = 0;
    // La persona espera a ver que se apaga y camina: el salto lo pone el bot.
    for (let t = 0; t < 700 && m.fase === 'jugando' && j.x < 38 * T; t++) {
      const e = new Map([[1, j.x < 33.7 * T || apagado || !j.piso ? DER : 0]]);
      if (j.x >= 33.7 * T && antes && !m.rayos[0].e) apagado = true;
      antes = m.rayos[0].e;
      c.pensar(m, e).forEach((v, k) => e.set(k, v));
      if (salto < 0 && j.x > 33 * T && (e.get(2)! & SALTAR)) salto = t;
      m.paso(e);
    }
    assert(salto >= 0 && m.fase === 'jugando' && j.x >= 38 * T, `con ${espera}: salto ${salto}, ${m.fase}, x ${(j.x / T).toFixed(1)}`);
  }
});
prueba('en 5-1 y 5-3 los bots caminan de corrido: no tocan las teclas de a poco', () => {
  for (const id of ['clasico-5-1', 'clasico-5-3']) for (const [como, persona] of Object.entries(MUNDO_5.deciden[id])) {
    let cambios = 0, pasos = 0, antes = 0;
    jugar(nivel(id), id, persona, 1, 1, 1, 60 * 60, 2, (_m, e) => { const b = (e.get(2) || 0) & (DER | IZQ); pasos++; if (b !== antes) cambios++; antes = b; });
    assert(cambios / pasos * 60 < 2, `${id}, ${como}: ${(cambios / pasos * 60).toFixed(2)} cambios por segundo`);
  }
});
