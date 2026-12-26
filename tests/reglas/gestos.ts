// La rueda de gestos: qué se acepta, cada cuánto y a quién le llega.
import assert from 'assert';
import { celdasDe } from '../../game/src/cliente/dibujo/piezas/emotes';
import { CONTEO, CUENTA, DESDE_TEXTOS, EMOTES, ENTRE_GESTOS, ENTRE_ONDAS, Freno, Gesto, leerGesto, TEXTOS } from '../../game/src/red/gestos';
import { Anfitrion, Canal } from '../../game/src/red/sala';
import { VERSION } from '../../game/src/red/version';
import { prueba } from '../marco';

prueba('de un gesto solo pasa un número conocido o un punto', () => {
  assert.deepStrictEqual(leerGesto({ g: 0, de: 9, texto: 'hola' }), { g: 0 });
  assert.deepStrictEqual(leerGesto({ g: DESDE_TEXTOS + TEXTOS.length - 1 }), { g: DESDE_TEXTOS + TEXTOS.length - 1 });
  assert.deepStrictEqual(leerGesto({ x: -4, y: 120, z: 1 }), { x: -4, y: 120 });
  for (const mal of [null, 3, 'risa', [], {}, { g: -1 }, { g: EMOTES.length }, { g: DESDE_TEXTOS + TEXTOS.length }, { g: 1.5 }, { g: '1' }, { x: 1 }, { x: 1, y: NaN }, { x: 1e9, y: 0 }]) assert.strictEqual(leerGesto(mal), null);
});
prueba('los gestos y las ondas se frenan por separado', () => {
  const f = new Freno();
  assert(f.pasa({ g: 1 }, 0) && f.pasa({ x: 1, y: 1 }, 1));
  assert(!f.pasa({ g: 2 }, ENTRE_GESTOS - 1) && f.pasa({ g: 2 }, ENTRE_GESTOS));
  assert(f.pasa({ x: 1, y: 1 }, 1 + ENTRE_ONDAS) && !f.pasa({ x: 1, y: 1 }, 2 + ENTRE_ONDAS));
});
prueba('un gesto llega a todos menos a quien lo mandó, y solo en un nivel', () => {
  const vistos: [number, Gesto][] = [];
  const a = new Anfitrion('ABC234', 'Host', () => {}, () => {}, () => {}, (id, g) => vistos.push([id, g]));
  const entrar = (nombre: string) => {
    const c = { recibido: [] as any[], enviar(m: unknown) { this.recibido.push(m); return true; }, cerrar() {} };
    a.abrir(c as Canal, 0); a.recibir(c as Canal, { t: 'hola', nombre, v: VERSION }, 0);
    return c;
  };
  const uno = entrar('Uno'), dos = entrar('Dos'), gestos = (c: typeof uno) => c.recibido.filter((m) => m.t === 'gesto');
  const manda = (c: typeof uno, g: unknown, t: number) => a.recibir(c as Canal, { t: 'gesto', g }, t);
  manda(uno, { g: 1 }, 1000);
  assert.strictEqual(vistos.length, 0);
  a.publicar({ k: 'nivel', n: 0 });
  manda(uno, { g: 1 }, 5000);
  manda(uno, { g: 2 }, 5010);
  manda(uno, { g: 999 }, 9000);
  assert.deepStrictEqual(vistos, [[2, { g: 1 }]]);
  assert.deepStrictEqual([gestos(uno), gestos(dos)], [[], [{ t: 'gesto', de: 2, g: { g: 1 } }]]);
  a.gesto({ x: 5, y: 6 });
  assert.deepStrictEqual([gestos(uno).length, gestos(dos).length], [1, 2]);
  assert.deepStrictEqual(gestos(uno)[0], { t: 'gesto', de: 1, g: { x: 5, y: 6 } });
});
prueba('cada emote tiene su dibujo, distinto de los demás', () => {
  const vistos = new Set(EMOTES.map((e) => celdasDe(e, 24).join()));
  assert.strictEqual(vistos.size, EMOTES.length);
  for (const e of EMOTES) assert(celdasDe(e, 24).filter(Boolean).length > 100, e);
});
prueba('la cuenta es el último texto: viaja como un solo gesto y termina en ¡Vamos!', () => {
  assert.strictEqual(CUENTA, DESDE_TEXTOS + TEXTOS.length - 1);
  assert.deepStrictEqual(leerGesto({ g: CUENTA }), { g: CUENTA });
  assert.strictEqual(leerGesto({ g: CUENTA + 1 }), null);
  assert.deepStrictEqual(CONTEO, ['3', '2', '1', '¡Vamos!']);
});
