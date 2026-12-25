// El vidrio de la lámpara, los puentes que aparecen de a casillas, el ancho de los botones, la tierra de abajo y la calma de los bots.
import assert from 'assert';
import { Vida } from '../../game/src/bots/vida';
import { Equipo } from '../../game/src/bots/equipo';
import { hondoDe } from '../../game/src/cliente/dibujo/camara';
import { DER, IZQ, Mundo, T } from '../../game/src/sim/mundo';
import { hacia } from '../bots';
import { mini } from '../escenas';
import { correr, prueba } from '../marco';

const boton = (canal: string, requiere: any, mas = {}) => ({ tipo: 'boton', canal, requiere, modo: 'mantener', ...mas });
const conVidrio = () => new Mundo(mini(['...................', '...................', '...................', '...................', 'P.....L.....KK...G.', '###################'],
  { K: boton('v', 1) } as any, { campana: 'v' }), [1, 2]);

prueba('el vidrio cerrado es una pared y sostiene a quien cae arriba', () => {
  const m = conVidrio(), v = m.vidrio!, j = m.jugadores[0];
  Object.assign(j, { x: v.x - 30, y: 5 * T - j.h });
  correr(m, 60, (_m, _j, i) => (i ? 0 : DER));
  assert(j.x + j.w <= v.x, `${j.x} ${v.x}`);
  Object.assign(j, { x: v.x + 5, y: v.y - 40, vy: 0 });
  correr(m, 60, () => 0);
  assert(j.piso && j.y + j.h === v.y && m.farol.de < 0);
});
prueba('levantado es hueco abajo: se entra, se agarra la lámpara y el vidrio sigue estando', () => {
  const m = conVidrio(), [a, b] = m.jugadores;
  Object.assign(b, { x: 12 * T + 4, y: 5 * T - b.h });
  correr(m, 60, () => 0);
  correr(m, 200, (w, j, i) => (i || w.farol.de >= 0 ? 0 : hacia(j, w.cuna.x)));
  assert.strictEqual(m.farol.de, a.id);
  assert(m.vidrio && m.vidrio.y < m.vidrio.base, 'queda arriba');
});
prueba('un puente aparece alrededor de quien está en el medio, y completa cuando se va', () => {
  const m = new Mundo(mini(['................LG.', '...................', '...................', 'P.bb...............', '######CCCC#########', '######....#########', '######....#########', '###################'],
    { b: boton('a', 1), C: { tipo: 'puente', canal: 'a' } } as any), [1, 2]), [a, b] = m.jugadores, p = m.puentes[0];
  Object.assign(b, { x: 7 * T + 2, y: 4 * T - 4, vy: 0 });
  Object.assign(a, { x: 2 * T + 6, y: 4 * T - a.h });
  correr(m, 1, () => 0);
  assert(p.firme && p.huecos.length > 0 && p.huecos.length < 4, `${p.huecos}`);
  correr(m, 60, () => 0);
  assert.deepStrictEqual(p.huecos, []);
});
prueba('el botón mide lo justo para los que pide, y dos vecinos distintos quedan separados', () => {
  const ancho = (n: number, lado?: string) => {
    const m = new Mundo(mini(['....................LG', 'P..kkkkkkkkk..aabb....', '######################'], { k: boton('k', 'todos', lado ? { lado } : {}), a: boton('a', 1), b: boton('b', 1) } as any), Array.from({ length: n }, (_, i) => i + 1));
    const [k, a, b] = ['k', 'a', 'b'].map((c) => m.botones.find((q) => q.canal === c)!);
    assert.strictEqual(b.x - a.x - a.w, 8);
    return [(k.x - 3 * T) / T, k.w / T];
  };
  assert.deepStrictEqual([ancho(2), ancho(3), ancho(8)], [[0, 2], [0, 4], [0, 9]]);
  assert.deepStrictEqual([ancho(2, 'der'), ancho(2, 'todo')], [[7, 2], [0, 9]]);
  // En una fila, los del medio miden lo mismo que los de las puntas.
  const fila = new Mundo(mini(['..........LG', 'P...abcd....', '############'], Object.fromEntries([...'abcd'].map((c) => [c, boton(c, 1)])) as any), [1]).botones;
  assert.strictEqual(new Set(fila.map((q) => q.w)).size, 1);
});
prueba('la cámara no muestra más que tres filas de tierra', () => {
  const n = mini(['P...LG', '######', ...Array(9).fill('######')]);
  assert.strictEqual(hondoDe(n, 0, 6 * T), 4 * T);
  // Con un pozo a la vista baja hasta el fondo.
  assert.strictEqual(hondoDe(mini(['P...LG', '###.##', '###.##', '######', '######', '######', '######']), 0, 6 * T), 6 * T);
});
prueba('un bot que tiembla en el lugar descansa, y uno que camina no', () => {
  const m = new Mundo(mini(['................LG', 'P.................', '##################']), [1, 2]), e = new Equipo(new Set([2])), j = m.jugadores[1];
  correr(m, 30, () => 0);
  const cuenta = (tecla: (t: number) => number) => { const v = new Vida(); let quieto = 0; for (let t = 0; t < 600; t++) { m.tick++; e.mirar(m, new Map()); if (!v.calmar(m, j, e, tecla(t))) quieto++; } return quieto; };
  assert(cuenta((t) => (t % 12 < 6 ? DER : IZQ)) > 200);
  assert.strictEqual(cuenta(() => DER), 0);
});
