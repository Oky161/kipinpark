// El parpadeo: cuándo empieza, por qué pasos va y que cada tuki lleve su propio tiempo.
import assert from 'assert';
import { ESPERA, ESPERA_MENU, Parpadeos } from '../../game/src/cliente/dibujo/parpadeo';
import { prueba } from '../marco';

/** Los pasos que se ven de `desde` a `hasta`, sin repetidos. */
const ver = (p: Parpadeos, desde: number, hasta: number, libre = true) => {
  const pasos: string[] = [];
  for (let t = desde; t < hasta; t += 10) {
    const o = p.ojo(1, libre, t);
    if (o && pasos[pasos.length - 1] !== o) pasos.push(o);
  }
  return pasos;
};

prueba('parpadea después de la espera, bajando y subiendo el párpado', () => {
  const p = new Parpadeos(() => 0);
  assert.deepStrictEqual(ver(p, 0, ESPERA.min), []);
  assert.deepStrictEqual(ver(p, ESPERA.min, ESPERA.min + 400), ['medio', 'casi', 'cerrado', 'casi', 'medio']);
});

prueba('sin estar libre no empieza, y sale apenas puede', () => {
  const p = new Parpadeos(() => 0);
  ver(p, 0, 10);
  assert.deepStrictEqual(ver(p, 10, ESPERA.min + 500, false), []);
  assert.strictEqual(p.ojo(1, true, ESPERA.min + 500), 'medio');
});

prueba('al olvidarlo se abre el ojo y la espera empieza de nuevo', () => {
  const p = new Parpadeos(() => 0);
  ver(p, 0, ESPERA.min + 20);
  p.olvidar(1);
  assert.deepStrictEqual(ver(p, ESPERA.min + 20, 2 * ESPERA.min), []);
});

prueba('cada tuki sortea su propio tiempo', () => {
  let n = 0;
  const p = new Parpadeos(() => n++ / 2);
  p.ojo(1, true, 0); p.ojo(2, true, 0);
  assert.strictEqual(p.ojo(1, true, ESPERA.min), 'medio');
  assert.strictEqual(p.ojo(2, true, ESPERA.min), '');
});

prueba('en el menú tarda mucho más en parpadear', () => {
  const p = new Parpadeos(() => 0, ESPERA_MENU);
  assert.deepStrictEqual(ver(p, 0, ESPERA_MENU.min), []);
  assert.strictEqual(p.ojo(1, true, ESPERA_MENU.min), 'medio');
});
