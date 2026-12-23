// Medallas por tiempo: los límites, los casos especiales y lo que se guarda.
import assert from 'assert';
import { Cuenta } from '../../game/src/cliente/logros/cuenta';
import { leer, sumar } from '../../game/src/cliente/logros/datos';
import { falto, justo, limites, medallaDe, reloj } from '../../game/src/cliente/logros/medallas';
import { jefeDe, Mundo, Nivel } from '../../game/src/sim/mundo';
import { nada } from '../bots';
import { correr, enOrden, prueba } from '../marco';

const lista = enOrden(), campana = lista.filter((n) => !n.modo), nivel = (id: string) => lista.find((n) => n.id === id)!;
const GENTE = [2, 3, 4, 5, 6, 7, 8];

prueba('medallas: cada nivel de campaña tiene su tiempo, y los modos aparte no', () => {
  assert.deepStrictEqual(campana.filter((n) => !n.tiempos).map((n) => n.id), [], 'faltan: node tools/tiempos.js');
  assert(lista.filter((n) => n.modo).every((n) => !n.tiempos));
});
prueba('medallas: límites que se pueden alcanzar, de bronce a oro y con 2 a 8', () => {
  for (const { id, tiempos: t, mundo } of campana) {
    if (!t) continue;
    assert([t.bot, t.minimo ?? t.bot, t.mano ?? t.bot].every((v) => v.length === 4 && v.every((s) => s > 0)), id);
    for (const n of GENTE) {
      const [bronce, plata, oro] = limites(t, n), cerca = Math.max(...(n < 3 ? [t.bot[0]] : n < 5 ? t.bot.slice(1, 3) : t.bot.slice(2)));
      assert([bronce, plata, oro].every(Number.isInteger) && bronce > plata && plata > oro, `${id} con ${n}: ${limites(t, n)}`);
      assert(oro > Math.min(cerca, ...t.bot), `${id} con ${n}`);
      assert(t.tope === undefined || bronce <= t.tope, id);
      // El bot, con lo que tarda de verdad, saca oro. Con tiempos a mano, porque ahí depende de la suerte, alguna medalla.
      const k = [2, 3, 5, 8].indexOf(n);
      if (k >= 0) assert(medallaDe(t, n, Math.floor(t.bot[k] * 60)) >= (t.mano ? 1 : 3), `${id} con ${n}`);
    }
    if (mundo === 'Sin ayuda') assert(GENTE.every((n) => limites(t, n).join() === limites(t, 2).join()), id);
  }
});
prueba('medallas: multiplicadores, márgenes y cantidades del medio', () => {
  const t = { bot: [40, 50, 70, 100] };
  assert.deepStrictEqual(limites(t, 2), [100, 70, 52]);
  assert.deepStrictEqual(limites(t, 4), [150, 105, 78], '4, entre 3 y 5');
  assert.deepStrictEqual([limites(t, 6), limites(t, 7)], [[200, 140, 104], [225, 158, 117]], '6 y 7, repartidos entre 5 y 8');
  assert.deepStrictEqual(limites({ bot: [10, 10, 10, 10] }, 2), [28, 18, 13], 'los márgenes mínimos');
  assert.deepStrictEqual(limites({ bot: [100, 100, 100, 100], jefe: true }, 3), [290, 200, 145]);
  assert.deepStrictEqual(limites({ ...t, unico: true }, 2), [250, 175, 130]);
  assert.deepStrictEqual(limites({ ...t, mano: [40, 50, 70, 70] }, 8), [175, 123, 91]);
  // De 100 segundos, 60 los pone el nivel: se multiplican los otros 40.
  assert.deepStrictEqual(limites({ bot: [100, 100, 100, 100], minimo: [60, 60, 60, 60] }, 2), [160, 130, 112]);
  assert.deepStrictEqual(limites({ bot: [20, 20, 20, 20], tope: 40 }, 2), [40, 33, 26]);
  assert.deepStrictEqual(limites({ bot: [20, 20, 20, 20], tope: 90 }, 2), [50, 35, 26]);
});
prueba('medallas: justo en el límite entra, y dice cuánto faltó', () => {
  const t = { bot: [40, 50, 70, 100] };
  assert.deepStrictEqual([52 * 60, 52 * 60 + 1, 70 * 60, 100 * 60, 100 * 60 + 1].map((p) => medallaDe(t, 2, p)), [3, 2, 2, 1, 0]);
  assert.deepStrictEqual([falto(t, 2, 3000), falto(t, 2, 53 * 60), falto(t, 2, 101 * 60)], [0, 60, 60]);
  assert.deepStrictEqual([medallaDe(undefined, 2, 1), falto(undefined, 2, 1)], [0, 0], 'sin tiempo no hay medalla');
  assert.deepStrictEqual([reloj(0), reloj(59), reloj(3900), justo(3900), justo(3901), justo(3599)], ['0:00', '0:00', '1:05', '1:05,0', '1:05,1', '1:00,0']);
});
prueba('medallas: queda la mejor, y el mejor tiempo con cuántos eran', () => {
  const id = '02-empujon', t = nivel(id).tiempos!, [bronce, plata, oro] = limites(t, 2);
  const pasa = (g: ReturnType<typeof leer>, cuantos: number, s: number, niveles: Nivel[] = lista) =>
    sumar(g, { llevar: 0, techo: 0, torre: 0, victoria: { id, cuantos, pasos: s * 60, limpio: false, juntos: false, semillas: 0 } }, niveles);
  let g = pasa(leer(null), 2, bronce + 1);
  assert.deepStrictEqual(g.marcas[id], { m: 0, t: (bronce + 1) * 60, n: 2 });
  g = pasa(g, 2, plata);
  assert.deepStrictEqual(g.marcas[id], { m: 2, t: plata * 60, n: 2 });
  g = pasa(g, 2, bronce);
  assert.deepStrictEqual(g.marcas[id], { m: 2, t: plata * 60, n: 2 });
  g = pasa(g, 8, oro);
  assert.deepStrictEqual(g.marcas[id], { m: 3, t: oro * 60, n: 8 });
  const duro = [{ ...nivel(id), tiempos: { bot: [1, 1, 1, 1], tope: 2 } }];
  assert.strictEqual(pasa(g, 2, oro, duro).marcas[id].m, 3, 'aunque se ajuste el límite');
  assert.strictEqual(pasa(leer(null), 2, 5, [{ ...nivel(id), tiempos: undefined }]).marcas[id].m, 0);
});
prueba('medallas: con un solo tuki cuenta la gente de la sala', () => {
  const n = nivel('15-un-solo-tuki'), c = new Cuenta(), f = new Mundo(n, [1, 2, 3, 4, 5]).foto();
  c.empezar(n, 4, [1, 2, 3, 4, 5]);
  assert.strictEqual(f.js.length, 1);
  assert.strictEqual(c.foto({ ...f, fase: 'victoria', tick: 700 })!.victoria!.cuantos, 5);
});
prueba('medallas: en un jefe que vuelve a la fase se suman los intentos', () => {
  const n = campana.find((q) => jefeDe(q)?.muerte === 'fase')!, m = new Mundo(n, [1, 2], 1, { fase: 2, tick: 1000 }), c = new Cuenta();
  c.empezar(n, 1, [1, 2]);
  correr(m, 50, nada);
  m.fase = 'derrota';
  c.foto(m.foto());
  const otro = new Mundo(n, [1, 2], 1, m.vuelta());
  c.empezar(n, 1, [1, 2]);
  correr(otro, 10, nada);
  otro.fase = 'victoria';
  assert.strictEqual(c.foto(otro.foto())!.victoria!.pasos, 1060);
});
