// Los niveles donde cada uno pasa por su cuenta.
import assert from 'assert';
import { DER, Mundo } from '../../game/src/sim/mundo';
import { salida } from '../../game/src/bots/salida';
import { correr, niveles, prueba } from '../marco';
import { saltaCalaveras } from '../planes/sin-ayuda';

prueba('en las pruebas individuales alcanza con que falle uno', () => {
  const suyos = niveles.filter((n) => /^(5[6-9]|6[01])-/.test(n.id));
  assert.strictEqual(suyos.length, 6);
  for (const n of suyos) {
    const m = new Mundo(n, [1, 2, 3]);
    // El primero camina sin mirar; los otros dos no se movieron.
    correr(m, 600, (_m, _j, i) => (i === 2 ? DER : 0));
    assert.strictEqual(m.fase, 'derrota', n.id);
  }
});
prueba('en Con cuidado hay margen para saltar bien', () => {
  const nivel = niveles.find((n) => n.id.startsWith('56'))!;
  // Saltando siempre a la misma distancia, de cuántas maneras se pasa entero.
  const sirven = [2, 4, 6, 8, 10, 12, 14].filter((antes) => {
    const m = new Mundo(nivel, [1]);
    correr(m, 1500, (_m, j) => salida(m, j) ?? saltaCalaveras(m, j, antes));
    return m.jugadores[0].dentro;
  });
  assert(sirven.length >= 2, `solo sirven ${sirven}`);
  return `(sirve saltar a ${sirven.join(', ')} px)`;
});
