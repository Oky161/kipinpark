// En qué lugar del selector va cada mundo de "Clásicos".
import assert from 'assert';
import { COLECCIONES, mundosDe, numeroDe } from '../../../game/src/cliente/colecciones';
import { enOrden, prueba } from '../../marco';

const clasicos = COLECCIONES.find((c) => c.id === 'clasicos')!;
prueba('en "Clásicos" cada mundo va en su número aunque falte uno anterior', () => {
  // Hechos el 1, el 2 y el 5, y el 5 anotado antes que el 2: el 3 y el 4 quedan en su lugar, sin niveles.
  const niveles = [1, 5, 2].flatMap((n) => [1, 2, 3, 4].map(() => ({ mundo: `Mundo ${n}`, coleccion: 'clasicos' })));
  const nombres = mundosDe(niveles, clasicos);
  assert.deepStrictEqual(nombres, Array.from({ length: 12 }, (_, k) => `Mundo ${k + 1}`));
  assert.deepStrictEqual(nombres.filter((m) => niveles.some((n) => n.mundo === m)), ['Mundo 1', 'Mundo 2', 'Mundo 5']);
  assert.deepStrictEqual([0, 4, 7, 11].map((i) => numeroDe(niveles, i)), ['1-1', '5-1', '5-4', '2-4']);
});
prueba('cada nivel de "Clásicos" lleva en el selector el número de su archivo', () => {
  const lista = enOrden();
  lista.forEach((n, i) => { if (n.coleccion === 'clasicos') assert.strictEqual(`clasico-${numeroDe(lista, i)}`, n.id); });
  // La campaña sigue numerada por orden, y lo que no es "Mundo N" no se pierde.
  assert.strictEqual(numeroDe(lista, 0), '1-1');
  assert.deepStrictEqual(mundosDe([{ mundo: 'Aparte', coleccion: 'clasicos' }], clasicos).slice(-1), ['Aparte']);
});
