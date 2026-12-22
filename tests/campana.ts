// Cada nivel: el formato, su huella con teclas al azar y, si es de campaña, que los bots lo completen con 2, 3, 5 y 8.
import assert from 'assert';
import { Mundo, Nivel, usaAccion, validar } from '../game/src/sim/mundo';
import type { Etapa } from './bots';
import { encastrador } from './encastrador';
import { Huella, comprobar, rotos } from './huella';
import { correr, niveles, prueba } from './marco';
import { planes } from './planes/indice';

const nombre = (n: Nivel) => n.id.replace('.json', '');
const segundos = (m: Mundo) => `${(m.tick / 60).toFixed(0)} s`;

prueba('cada plan de bots tiene su nivel de campaña', () => {
  const campana = niveles.filter((n) => !n.modo).map(nombre);
  assert.deepStrictEqual(Object.keys(planes).filter((id) => !campana.includes(id)), []);
});

for (const nivel of niveles) {
  prueba(`formato ${nivel.id}`, () => assert.deepStrictEqual(validar(nivel), []));
  prueba(`${nivel.id} con teclas al azar`, () => alAzar(nivel));
  prueba(`${nivel.id} roto de muchas formas`, () => roto(nivel));
  if (!nivel.modo) for (const n of [2, 3, 5, 8]) prueba(`${nivel.id} con ${n}`, () => {
    const plan = (planes as Record<string, Etapa[] | 'tablero' | undefined>)[nombre(nivel)];
    if (!plan) throw new Error('no tiene plan de bots en tests/planes');
    return plan === 'tablero' ? tablero(nivel, n) : jugar(nivel, n, plan);
  });
}

function jugar(nivel: Nivel, n: number, plan: Etapa[]): string {
  const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1)), h = new Huella();
  h.mirar(m);
  plan.forEach((etapa, e) => {
    let t = 0;
    while (!etapa.hasta(m)) {
      correr(m, 1, etapa.bot); h.mirar(m);
      if (m.fase === 'derrota' || ++t > 7000) {
        const donde = JSON.stringify(m.jugadores.map((j) => [j.id, j.x, j.y, j.dentro, j.muerto]));
        throw new Error(`etapa ${e}, ${m.fase}, tick ${m.tick}, ${donde} farol ${m.farol.de} semillas ${JSON.stringify(m.semillas)}`);
      }
    }
  });
  comprobar(`${nivel.id} con ${n}`, h);
  return `(${segundos(m)})`;
}

/** Se puede perder: alcanza con ganar uno de varios intentos. */
function tablero(nivel: Nivel, n: number): string {
  for (let azar = 1; azar <= 8; azar++) {
    const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1), azar), bot = encastrador(), h = new Huella();
    h.mirar(m);
    while (m.fase === 'jugando') { correr(m, 1, (_m, j) => bot(m, j.id)); h.mirar(m); }
    if (m.fase !== 'victoria') continue;
    comprobar(`${nivel.id} con ${n}`, h);
    return `(${segundos(m)}, al intento ${azar})`;
  }
  throw new Error('no se ganó nunca');
}

function alAzar(nivel: Nivel): void {
  const h = new Huella(), ids = [1, 2, 3, 4, 5, 6, 7, 8], teclas = new Map<number, number>();
  // Acción entra en el sorteo solo donde hace algo.
  const distintas = usaAccion(nivel.reglas) ? 32 : 16;
  let azar = 7, m = new Mundo(nivel, ids);
  for (let i = 0; i < 1500; i++) {
    for (const id of ids) if ((azar = (azar * 48271) % 2147483647) % 12 === 0) teclas.set(id, azar % distintas);
    m.paso(teclas);
    h.mirar(m);
    if (m.fase !== 'jugando') m = new Mundo(nivel, ids, i + 2);
  }
  comprobar(`${nivel.id} al azar`, h);
}

function roto(nivel: Nivel): void {
  const h = new Huella();
  let mal = 0;
  for (const r of rotos(nivel, 150)) {
    let e: unknown;
    // Algunas roturas hacen fallar a `validar`: eso también tiene que quedar igual.
    try { e = validar(r); } catch (x) { e = (x as Error).name; }
    h.sumar(e);
    if ((e as unknown[]).length) mal++;
  }
  assert(mal > 20, `solo ${mal} rotos`);
  comprobar(`${nivel.id} roto`, h);
}
