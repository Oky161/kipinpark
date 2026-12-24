// Las cintas: a cuánto llevan, el envión que se lleva quien salta desde ellas y la velocidad de los tiros de cañón.
import assert from 'assert';
import { Bot } from '../bots';
import { CINTAS, DER, IZQ, Mundo, Nivel, SALTAR, T } from '../../game/src/sim/mundo';
import { TIRO } from '../../game/src/sim/constantes';
import { cintas, cintasDe } from '../../game/src/cliente/dibujo/mecanismos';
import { mini } from '../escenas';
import { correr, enOrden, niveles, prueba, validar } from '../marco';

const nivel = (piso: string, reglas: Nivel['reglas'] = {}, objetos: Nivel['objetos'] = {}, medio = ''): Nivel => ({ id: 'x', nombre: '', pista: '', reglas, objetos,
  mapa: [...Array(11).fill('.'.repeat(60)), `.P${medio}`.padEnd(60, '.').slice(0, 60), piso.padEnd(60, '#').slice(0, 60), '#'.repeat(60)] });
const PISO = 12 * T;
/** Pone a `id` parado en `x`, sobre el piso o sobre `alto` píxeles. */
const poner = (m: Mundo, id: number, x: number, alto = 0) => Object.assign(m.jugadores[id - 1], { x, y: PISO - 14 - alto, vy: 0 });
/** Salta manteniendo la tecla y cuenta lo que avanza hasta volver al piso. */
const salto = (m: Mundo, teclas: number, id = 1): number => {
  const j = m.jugadores[id - 1], x = j.x;
  m.paso(new Map([[id, teclas | SALTAR]]));
  for (let t = 0; t < 200 && !(j.piso && t); t++) m.paso(new Map([[id, teclas | SALTAR]]));
  return j.x - x;
};
const arma = (piso: string, reglas?: Nivel['reglas'], n = 1) => { const m = new Mundo(nivel(piso, reglas), Array.from({ length: n }, (_, i) => i + 1)); poner(m, 1, 30 * T); correr(m, 2, () => 0); return m; };

prueba('cada cinta lleva a su velocidad, pareja y para su lado', () => {
  for (const [c, v] of Object.entries(CINTAS)) {
    const m = arma(c.repeat(60)), x = m.jugadores[0].x;
    let antes = m.foto().js[0].x;
    for (let t = 0; t < 80; t++) { correr(m, 1, () => 0); const hoy = m.foto().js[0].x; assert(Math.abs(hoy - antes - v) < 0.02, `${c}: ${hoy - antes}`); antes = hoy; }
    assert.strictEqual(m.jugadores[0].x - x, v * 80, c);
  }
});
prueba('contra la cinta rápida no se avanza, y contra las otras sí', () => {
  const camina = (c: string) => { const m = arma(c.repeat(60)), x = m.jugadores[0].x; correr(m, 60, () => DER); return m.jugadores[0].x - x; };
  assert(Math.abs(camina('«')) <= 1);
  assert(Math.abs(camina('<') - 30) <= 1);
  assert(Math.abs(camina('‹') - 45) <= 1);
});
prueba('saltar desde una cinta suma su velocidad: a favor se llega más lejos y en contra más cerca', () => {
  const [mucho, normal, poco, suelo, menos, corto, nada] = ['»', '>', '›', '#', '‹', '<', '«'].map((c) => salto(arma(c.repeat(60)), DER));
  assert(mucho > normal && normal > poco && poco > suelo && suelo > menos && menos > corto && corto > nada);
  assert(Math.abs(mucho - 2 * suelo) < 6, `${mucho} contra ${suelo}`);
  assert(Math.abs(nada) < 6, `${nada}`);
  // Sin caminar también se va con ella.
  assert(salto(arma('>'.repeat(60)), 0) > T);
});
prueba('los pozos que dicen los documentos se cruzan, y uno más ancho no', () => {
  /** ¿Se cruza un pozo de `g` desde algún lugar del borde? */
  const cruza = (c: string, g: number) => {
    for (let sale = -30; sale <= 4; sale++) {
      const m = new Mundo({ ...nivel(''), mapa: [...Array(11).fill('.'.repeat(60)), '.P'.padEnd(60, '.'), c.repeat(20) + '.'.repeat(g) + '#'.repeat(40 - g), '#'.repeat(20) + '.'.repeat(g) + '#'.repeat(40 - g)] }, [1]), j = m.jugadores[0];
      poner(m, 1, 20 * T - 12 + sale); correr(m, 1, () => 0);
      if (!j.piso) continue;
      salto(m, DER);
      if (j.piso && !j.muerto && j.x + j.w > (20 + g) * T && j.y + j.h === PISO) return true;
    }
    return false;
  };
  for (const [c, si, no] of [['#', 2, 3], ['>', 3, 5], ['»', 4, 6], ['›', 2, 4], ['<', 1, 2], ['‹', 1, 3]] as [string, number, number][]) {
    assert(cruza(c, si), `${c} no cruza ${si}`);
    assert(!cruza(c, no), `${c} cruza ${no}`);
  }
  assert(!cruza('«', 1));
});
prueba('el envión también vale al caerse del borde y se pierde al tocar suelo', () => {
  const m = arma('#'.repeat(60)), j = m.jugadores[0];
  const n = nivel(''); n.mapa[8] = '>'.repeat(20) + '.'.repeat(40);
  const c = new Mundo(n, [1]), k = c.jugadores[0];
  Object.assign(k, { x: 20 * T - 20, y: 8 * T - 14, vy: 0 });
  correr(c, 200, () => DER);
  assert.strictEqual(k.inercia, 0);
  const x = k.x; correr(c, 10, () => 0);
  assert.strictEqual(k.x, x);
  // Mientras cae avanza más que caminando.
  const d = new Mundo(n, [1]), q = d.jugadores[0];
  Object.assign(q, { x: 20 * T - 20, y: 8 * T - 14, vy: 0 });
  while (q.piso || q.x < 20 * T) correr(d, 1, () => DER);
  const de = q.x; correr(d, 10, () => DER);
  assert(q.x - de >= 14, `${q.x - de}`);
  assert.strictEqual(j.inercia, 0);
});
prueba('una pared o un compañero cortan el envión', () => {
  const n = nivel('>'.repeat(60)); n.mapa = n.mapa.map((f, y) => (y < 12 ? `${f.slice(0, 32)}#${f.slice(33)}` : f));
  const m = new Mundo(n, [1]), j = m.jugadores[0];
  poner(m, 1, 32 * T - 14); correr(m, 1, () => 0);
  m.paso(new Map([[1, SALTAR]])); correr(m, 6, () => SALTAR);
  assert(!j.piso && j.inercia === 0 && j.x === 32 * T - 12);
  const c = arma('>'.repeat(60), {}, 2), [a, b] = c.jugadores;
  poner(c, 2, a.x + 14, 10); b.vy = 0;
  c.paso(new Map([[1, SALTAR], [2, SALTAR]]));
  for (let t = 0; t < 12 && a.inercia; t++) { b.x = a.x + 12; b.y = a.y; b.vy = a.vy; b.inercia = 0; correr(c, 1, () => SALTAR); }
  assert.strictEqual(a.inercia, 0);
});
prueba('quien va encima de otro se lleva la cinta del de abajo, y de una cinta a otra vale la última', () => {
  const m = arma('>'.repeat(60), {}, 2), [a, b] = m.jugadores;
  poner(m, 2, a.x, 14); correr(m, 2, () => 0);
  assert.strictEqual(b.y + b.h, a.y);
  assert.strictEqual(b.inercia, 0.5);
  const c = new Mundo(nivel('>'.repeat(31) + '«'.repeat(29)), [1]);
  poner(c, 1, 30 * T); correr(c, 1, () => 0);
  assert.strictEqual(c.jugadores[0].inercia, 0.5);
  salto(c, DER); correr(c, 1, () => 0);
  assert.strictEqual(c.jugadores[0].inercia, -1);
});
prueba('el impulsor, el resorte y el vuelo no se mezclan con el envión', () => {
  const m = arma('>'.repeat(60), { vuelo: true });
  m.paso(new Map([[1, SALTAR]]));
  assert.strictEqual(m.jugadores[0].inercia, 0);
  const r = new Mundo(nivel('>'.repeat(60), {}, {}, '.'.repeat(28) + 'S'), [1]);
  poner(r, 1, 30 * T); correr(r, 3, () => 0);
  assert(!r.jugadores[0].piso && r.jugadores[0].inercia === 0);
});
prueba('de cabeza, la cinta del techo también da envión', () => {
  const n = nivel(''); n.reglas = { gravedad: 1 };
  n.mapa = ['#'.repeat(60), '>'.repeat(60), ...n.mapa.slice(2)];
  const m = new Mundo(n, [1]), j = m.jugadores[0];
  Object.assign(j, { x: 20 * T, y: 2 * T, s: -1, vy: 0 });
  j.piso = true;
  const { impulso } = require('../../game/src/sim/sistemas/cintas');
  assert.strictEqual(impulso(m, j), 0.5);
});
prueba('la caja que lleva una cinta no gana envión', () => {
  const n = nivel('>'.repeat(20) + '#'.repeat(40), {}, { B: { tipo: 'bloque', empuje: 1 } }, '.'.repeat(14) + 'BB'); n.mapa[10] = '.'.repeat(16) + 'BB' + '.'.repeat(42);
  const m = new Mundo(n, [1]);
  correr(m, 300, () => 0);
  const x = m.bloques[0].x; correr(m, 60, () => 0);
  assert.strictEqual(m.bloques[0].x, x);
});

/** Lo que avanza por paso el primer tiro. */
const tiro = (n: Nivel, cuantos: number): number => {
  const m = new Mundo(n, Array.from({ length: cuantos }, (_, i) => i + 1)), nada: Bot = () => 0;
  while (!m.tiros.length) correr(m, 1, nada);
  const x = m.tiros[0].x; correr(m, 1, nada);
  return Math.abs(m.tiros[0].x - x);
};
prueba('el tiro va a lo que dice el nivel y afloja un poco con más jugadores', () => {
  const con = (vel?: number) => mini(['P...........................LG....k.', '####################################'], { k: { tipo: 'canon', dir: 'izq', cada: 0.5, ...(vel ? { vel } : {}) } } as Nivel['objetos']);
  const cerca = (a: number, b: number) => assert(Math.abs(a - b) < 1e-9, `${a} en vez de ${b}`);
  cerca(tiro(con(), 1), TIRO); cerca(tiro(con(), 2), TIRO); cerca(tiro(con(2), 2), 2);
  cerca(tiro(con(2), 5), 2 * 0.925); cerca(tiro(con(2), 8), 2 * 0.85);
  assert(validar(con(9)).some((e) => e.includes('vel')) && validar(con(0.1)).some((e) => e.includes('vel')));
});
prueba('los cañones se aceleran a lo largo del juego: ninguno va más lento que los de niveles anteriores', () => {
  let antes = 0;
  for (const n of enOrden()) {
    if (n.modo || n.piloto) continue;
    for (const o of Object.values(n.objetos)) if (o.tipo === 'canon') { const v = o.vel ?? TIRO; assert(v >= antes, `${n.id} va a ${v}, después de ${antes}`); antes = v; }
  }
  const de = (id: string) => Object.values(niveles.find((n) => n.id.startsWith(id))!.objetos).filter((o) => o.tipo === 'canon');
  for (const id of ['08-']) assert(de(id).every((o) => o.tipo === 'canon' && o.vel === undefined));
});

prueba('los puntos de una cinta van a la misma velocidad que la gente y no se cortan entre casillas', () => {
  /** Dónde está cada punto, y cuánto mide, a esa hora y con ese aumento. */
  const puntos = (c: string, ahora: number, zoom: number) => {
    const r: number[][] = [], pieza = { setDepth: () => pieza, setFlipY: () => pieza };
    cintas({ ahora, camara: { zoom }, im: { pieza: () => pieza }, g: { fillStyle: () => {}, fillRect: (x: number, _y: number, w: number) => r.push([x, w]) } } as never, cintasDe({ mapa: [c.repeat(20)], objetos: {} } as never));
    return r;
  };
  for (const [c, v] of Object.entries(CINTAS)) for (const zoom of [2, 3.33]) for (let t = 1000; t < 3000; t += 1000 / 60) {
    const a = puntos(c, t, zoom), b = puntos(c, t + 1000 / 60, zoom);
    // Los enteros, lejos de las puntas del tramo.
    for (const [x, w] of a) if (x > 16 && x < 300) {
      assert(b.some(([y]) => Math.abs(y - x - v) < 1e-6), `${c}: el punto de ${x} no avanzó ${v}`);
      assert(Math.abs(w * zoom - Math.round(w * zoom)) < 1e-6 && w > 1, `${c}: mide ${w}`);
    }
  }
});
