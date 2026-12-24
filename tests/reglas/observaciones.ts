// Lo que vuelve del cielo, lo que se suelta, el casco desde abajo y no usar la muerte para cruzar.
import assert from 'assert';
import { ACCION, BAJAR, DER, IZQ, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { nada, pulso } from '../bots';
import { conPoder, mini } from '../escenas';
import { correr, niveles, prueba, validar } from '../marco';

prueba('la pelota que cae al vacío vuelve desde arriba de la pantalla', () => {
  const m = new Mundo(mini(['..............LG', '................', '................', 'P..(............', '######..########']), [1]), p = m.pelotas[0], x = p.x;
  Object.assign(p, { x: 6 * T + 4, y: 4 * T, vx: 0, vy: 1 });
  let arriba = false;
  correr(m, 300, () => { arriba = arriba || p.y < 0; return 0; });
  assert(arriba && Math.abs(p.x - x) < 8 && p.y > 3 * T, `${p.x} ${p.y}`);
});
prueba('el escudo se suelta con Bajar, queda en el piso y se vuelve a agarrar', () => {
  const m = new Mundo(mini(['..............LG', '................', '................', 'P..)............', '################']), [1]);
  correr(m, 90, () => DER);
  assert.strictEqual(m.escudos[0].de, 1);
  correr(m, 2, (w) => pulso(w, BAJAR));
  assert.strictEqual(m.escudos[0].de, 0);
  correr(m, 40, () => IZQ);
  assert(!m.escudos[0].de && m.escudos[0].y + m.escudos[0].h === 4 * T);
  correr(m, 70, () => DER);
  assert.strictEqual(m.escudos[0].de, 1);
});
prueba('con el escudo pegado al cañón el tiro no sale', () => {
  const m = new Mundo(mini(['..............LG', '................', '................', ').P........C....', '################'],
    { C: { tipo: 'canon', dir: 'izq', cada: 1, vel: 2 } } as any), [1]);
  correr(m, 40, () => IZQ);
  assert.strictEqual(m.escudos[0].de, 1);
  correr(m, 700, () => DER);
  assert(m.jugadores[0].x > 9 * T, 'llega hasta el cañón');
  assert(m.fase === 'jugando' && !m.jugadores[0].muerto);
});
prueba('con casco se rompe la piedra de arriba de un cabezazo', () => {
  const m = new Mundo(conPoder('romper', ['..............................', '..............................', '.....gg.......................',
    '..............................', 'P..p......................L..G', '##############################'], { g: { tipo: 'grieta' } } as any), [1]);
  correr(m, 74, () => DER);
  correr(m, 60, (w) => pulso(w, SALTAR));
  assert.strictEqual(m.grietas.length, 1);
});
prueba('morir después de volver para atrás no cruza el pozo', () => {
  const n = mini(['....................LG', '......................', '......................', 'P...!.......!.........', '######....############'], {}, { reaparecer: true });
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1]), j = m.jugadores[0];
  correr(m, 90, (w) => (w.jugadores[0].x < 4 * T ? DER : 0));
  Object.assign(j, { x: 12 * T, y: 4 * T - j.h }); correr(m, 3, nada);
  assert.strictEqual(m.postas[j.posta].x > 10 * T, true);
  Object.assign(j, { x: 2 * T, y: 4 * T - j.h }); correr(m, 3, nada);
  assert(!m.postas[j.posta] || m.postas[j.posta].x < 6 * T);
});
prueba('pie con pie no se cruza "Al derecho y al revés": hay topes a media altura', () => {
  for (const id of ['61-', '96-']) {
    const n = niveles.find((q) => q.id.startsWith(id))!;
    const m = new Mundo(n, [1, 2]), [a, b] = m.jugadores, tope = n.mapa[6].indexOf('#', 14) * T;
    Object.assign(a, { x: 11 * T, y: 7 * T - a.h, s: 1 }); Object.assign(b, { x: 11 * T, y: 7 * T, s: -1 });
    correr(m, 400, () => DER);
    assert(a.x < tope && b.x < tope, id);
  }
});
