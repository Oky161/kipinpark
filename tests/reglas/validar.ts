// Los niveles mal armados se rechazan.
import assert from 'assert';
import type { Nivel } from '../../game/src/sim/mundo';
import { mini, tablero } from '../escenas';
import { prueba, validar } from '../marco';

prueba('validar rechaza piezas y reglas mal armadas', () => {
  const mal = mini(['P.L.G..kkF', '##########'], { k: { tipo: 'canon', dir: 'izq', cada: 0 }, F: { tipo: 'plataforma', canal: 'z' } },
    { cuerda: -1, inventada: 1 } as any);
  assert.strictEqual(validar(mal).length, 5);
});
prueba('validar rechaza habilidades, bloques agrietados y vehículos mal armados', () => {
  const mal = (mapa: string[], o: any, r?: any) => validar(mini(mapa, o, r)).length;
  const uno = ['P.L.G.p.g...', '############'], v = ['.......VVV..', 'P.L.G..VVV..', '############'], V = { V: { tipo: 'vehiculo' } };
  assert.strictEqual(mal(uno, { p: { tipo: 'poder', da: 'volar' }, g: { tipo: 'grieta' } }), 2);
  assert.strictEqual(mal(uno, { p: { tipo: 'poder', da: 'salto' }, g: { tipo: 'grieta' } }), 1);
  assert.strictEqual(mal(uno, { p: { tipo: 'poder', da: 'romper', cuantos: 0 }, g: { tipo: 'grieta' } }), 1);
  assert.strictEqual(mal(uno, { p: { tipo: 'poder', da: 'romper' }, g: { tipo: 'grieta' } }, { vuelo: true }), 1);
  assert.strictEqual(mal(v, V), 0);
  assert.strictEqual(mal(['P.L.G..VVV..', '############'], V), 1);
  assert.strictEqual(mal(v, V, { cuerda: 4 }), 1);
});
prueba('validar rechaza semillas propias, relojes, gravedad e impulsores mal armados', () => {
  const mal = (mapa: string[], o: any, r?: any) => validar(mini(mapa, o, r)).length;
  const fila = ['P.L.G.a....a', '############'];
  assert.strictEqual(mal(['P.L.G.a.....', '############'], { a: { tipo: 'semilla' } }), 1);
  assert.strictEqual(mal(fila, { a: { tipo: 'gravedad', fuerza: 1 } }), 1);
  assert.strictEqual(mal(fila, { a: { tipo: 'gravedad', fuerza: 0.5, canal: 'z' } }), 1);
  assert.strictEqual(mal(['P.L.G.abab..', '############'], { a: { tipo: 'gravedad', fuerza: 0.5 }, b: { tipo: 'gravedad', fuerza: 2 } }), 1);
  assert.strictEqual(mal(['P.L.G.a.....', '############'], { a: { tipo: 'impulsor', dir: 'der' } }), 1);
  assert.strictEqual(mal(['P.L.G.a.....', '############'], { a: { tipo: 'impulsor', dir: 'arriba', largo: 4 } }), 1);
  assert.strictEqual(mal(['P.L.G.@.....', '############'], {}, { relojes: 20, tiempo: 20 }), 1);
  assert.strictEqual(mal(['P.L.G.......', '############'], {}, { relojes: 0 }), 1);
});
prueba('validar rechaza gravedad invertida y rampas mal armadas', () => {
  const mal = (mapa: string[], o: any, r?: any) => validar(mini(mapa, o, r)).length;
  const g = { tipo: 'gravedad', fuerza: -1 };
  assert.strictEqual(mal(['............', '......g..g..', 'P.L.G.g..g..', '############'], { g }), 1, 'sin techo');
  assert.strictEqual(mal(['......g..g..', 'P.L.G.g..g..', '############'], { g }), 0);
  assert.strictEqual(mal(['......g..g..', 'P.L.G.g..g..', '############'], { g: { ...g, fuerza: -4 } }), 1);
  assert.strictEqual(mal(['......g..g..', 'P.L.G.g..g..', '############'], { g }, { cuerda: 4 }), 1);
  assert.strictEqual(mal(['......g..g..', 'P.L.G.g!.g..', '##########.#'], { g }, { reaparecer: true }), 1);
  assert.strictEqual(mal(['P.L.G.a.....', '############'], { a: { tipo: 'giro', a: 'der' } }), 1);
  assert.strictEqual(mal(['P.L.G.......', '############'], {}, { girar: 'nadie' }), 1);
  assert.strictEqual(mal(['P.L.G.......', '############'], {}, { girar: 'todos', mano: 3 }), 0);
  const r = { tipo: 'rampa', dir: 'der' };
  assert.strictEqual(mal(['P.L.G.rr....', '############'], { r }), 0);
  assert.strictEqual(mal(['P.L.G.rrr...', '############'], { r }), 1);
  assert.strictEqual(mal(['P.L.G.r.....', '######.#####'], { r }), 1);
  assert.strictEqual(mal(['P.L.G.r.....', '############'], { r: { tipo: 'rampa' } }), 1);
  assert.strictEqual(mal(['......g...g.', '........r...', 'P.L.G.g...g.',
    '############'].map((f, i) => (i === 1 ? '............' : i === 2 ? 'P.L.G.g.r.g.' : f)), { g, r }), 1);
});
prueba('validar rechaza combinaciones mal armadas de las piezas nuevas', () => {
  const mal = (mapa: string[], o: Nivel['objetos'], r?: any, modo?: Nivel['modo']) => validar({ ...mini(mapa, o, r), modo }).length;
  assert.strictEqual(mal(['P.L.G..b..', '##########'], { b: { tipo: 'ladrillo' } }), 1, 'ladrillos sin pelota');
  assert.strictEqual(mal(['P.L.G.(b..', '##########'], { b: { tipo: 'ladrillo', golpes: 9 } }), 1);
  assert.strictEqual(mal(['P.....(...', '##########'], {}, { duelo: 'territorio' }, 'duelo'), 1, 'territorio sin tiempo');
  assert.strictEqual(mal(tablero({ cada: 1, meta: 3 }).mapa, {}, { encastre: { cada: 1 } }), 1, 'campaña sin meta');
  assert.strictEqual(mal(tablero({ cada: 1 }).mapa, {}, { encastre: { cada: 1 }, vuelo: true }, 'sinfin'), 1);
});
prueba('validar pide en cada cartel una tecla o un dibujo que exista', () => {
  const mal = (z: unknown) => validar(mini(['..z....', 'P.L.G..', '#######'], { z } as Nivel['objetos'])).length;
  assert.deepStrictEqual([{ tipo: 'cartel', muestra: 'gomoso' }, { tipo: 'cartel', tecla: 'bajar' }].map(mal), [0, 0]);
  assert.deepStrictEqual([{ tipo: 'cartel', muestra: 'dragon' }, { tipo: 'cartel', tecla: 'volar' }, { tipo: 'cartel' }].map(mal), [1, 1, 1]);
});
