// Lista de niveles, progreso y novedades.
import assert from 'assert';
import { NOVEDADES } from '../../game/src/cliente/novedades';
import { abierto, siguiente } from '../../game/src/cliente/progreso';
import { VERSION_PUBLICA } from '../../game/src/red/version';
import { escalar, Nivel } from '../../game/src/sim/mundo';
import { enOrden, niveles, prueba } from '../marco';

prueba('cantidades relativas', () => {
  assert.deepStrictEqual([escalar('todos', 5), escalar('mitad', 5), escalar(4, 2)], [5, 3, 2]);
});
prueba('los mundos tienen cada nivel una sola vez y los modos van al final', () => {
  const lista: Nivel[] = enOrden();
  assert.deepStrictEqual(lista.map((n) => `${n.id}.json`).sort(), niveles.map((n) => n.id).sort());
  assert(lista.every((n) => n.mundo));
  assert(!lista.slice(lista.findIndex((n) => n.modo)).some((n) => !n.modo));
});
prueba('los niveles se abren de a uno', () => {
  const lista = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'x', modo: 'duelo' as const }];
  const abiertos = (...g: string[]) => lista.filter((_, i) => abierto(lista, i, new Set(g))).map((n) => n.id).join('');
  assert.strictEqual(abiertos(), 'ax');
  assert.strictEqual(abiertos('a'), 'abx');
  // Ganado como invitado en la sala de otro: se abre ese y el que sigue.
  assert.strictEqual(abiertos('c'), 'acdx');
  assert.strictEqual(siguiente(lista, new Set(['a'])), 1);
  assert.strictEqual(siguiente(lista, new Set(['a', 'b', 'c', 'd'])), 0);
});
prueba('novedades sin saltear versiones', () => {
  const partes = NOVEDADES.map(({ v }) => v.split('.').map(Number));
  assert.deepStrictEqual(partes[partes.length - 1], [1, 0, 0]);
  partes.slice(0, -1).forEach(([a, x, y], i) => {
    const [pa, px, py] = partes[i + 1];
    assert(a === pa && (y ? x === px && y === py + 1 : x === px + 1), `${NOVEDADES[i + 1].v} -> ${NOVEDADES[i].v}`);
  });
  // Mientras se trabaja, la de arriba puede ser la que todavía no se publicó.
  assert(NOVEDADES.slice(0, 2).some(({ v }) => v === VERSION_PUBLICA), `falta la ${VERSION_PUBLICA}`);
  assert(NOVEDADES.every(({ cambios }) => cambios.length));
});
