// Prueba la física y completa cada nivel con bots para 2, 3, 5 y 8 jugadores.
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { Mundo, Nivel, Jugador, validar, escalar, T, IZQ, DER, SALTAR, ENTRAR } from '../game/src/sim/mundo';

const dir = path.join(__dirname, '../../levels');
const niveles: Nivel[] = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  .map((f) => ({ id: f, ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }));

type Bot = (m: Mundo, j: Jugador, i: number) => number;
interface Etapa { bot: Bot; hasta: (m: Mundo) => boolean }

const pulso = (m: Mundo, tecla: number) => (m.tick % 2 ? tecla : 0);

/** Va a la derecha, salta obstáculos, espera pisos frágiles y entra al portal. */
const avanzar: Bot = (m, j) => {
  if (m.abierto) {
    const d = m.portal.x + 2 - j.x;
    if (Math.abs(d) < 6) return pulso(m, ENTRAR);
    if (d < 0) return IZQ;
  }
  const celda = (x: number, y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.';
  const adelante = j.x + j.w + 3, pies = j.y + j.h;
  const caja = { x: j.x + j.w, y: j.y, w: 3, h: j.h };
  const bloque = m.bloques.some((b) => caja.x < b.x + b.w && b.x < caja.x + caja.w && b.y < pies && j.y < b.y + b.h);
  const frente = celda(adelante, pies - 2), abajo = celda(adelante, pies + 2);
  if (abajo === '~' && celda(j.x + j.w - 1, pies + 2) === '#' && m.pisos.some((p) => p.t && Math.abs(p.x - j.x) < 7 * T)) return 0;
  const farol = m.farol.de < 0 && Math.abs(m.farol.x - j.x) < 20 && m.farol.y < j.y - 4;
  const pozo = abajo !== '#' && abajo !== '~' && celda(adelante, pies + 2 + T) === '.' && pies + 2 * T >= m.alto;
  const salta = bloque || frente === '#' || frente === '^' || pozo || farol;
  return DER | (salta ? pulso(m, SALTAR) : 0);
};
const fin: Etapa = { bot: avanzar, hasta: (m) => m.fase === 'victoria' };

const planes: Etapa[][] = [
  [{ // el de adelante hace de escalón y el siguiente salta la compuerta
    bot: (m, j, i) => {
      const n = m.jugadores.length;
      if (i === n - 1) return j.x + j.w < 14 * T ? DER : 0;
      if (i === n - 2) return DER | (j.x < 15 * T ? pulso(m, SALTAR) : 0);
      return 0;
    }, hasta: (m) => m.compuertas[0].abierta }, fin],
  [{ bot: () => DER, hasta: (m) => m.bloques[0].x === 18 * T }, fin],
  [{ bot: (_m, j) => (j.x < 10 * T + 2 + (j.id - 1) * 13 ? DER : 0), hasta: (m) => m.ascensores[0].trabado }, fin],
  [{
    bot: (m, j, i) => (i < Math.ceil(m.jugadores.length / 2) ? (j.x < 10 * T + i * 13 ? DER : 0) : j.x < 21 * T + i * 13 - 80 || !m.botones[1].activo ? (m.compuertas[0].abierta || j.x < 14 * T ? DER : 0) : 0),
    hasta: (m) => m.botones[1].activo }, fin],
  [{ bot: () => DER, hasta: (m) => m.bloques[0].x >= 17 * T + 8 },
    { bot: (m, j) => (j.y > 10 * T || j.x < 37 * T + 2 + (j.id - 1) * 13 ? avanzar(m, j, 0) : 0), hasta: (m) => m.ascensores[0].trabado }, fin],
];

let fallas = 0;
const prueba = (nombre: string, f: () => string | void) => {
  try { console.log(`ok     ${nombre} ${f() ?? ''}`); } catch (e) { fallas++; console.log(`FALLA  ${nombre}: ${(e as Error).message}`); }
};

const correr = (m: Mundo, ticks: number, bot: Bot) => {
  for (let t = 0; t < ticks; t++) m.paso(new Map(m.jugadores.map((j, i) => [j.id, bot(m, j, i)])));
};

prueba('cantidades relativas', () => {
  assert.deepStrictEqual([escalar('todos', 5), escalar('mitad', 5), escalar(4, 2)], [5, 3, 2]);
});
prueba('la compuerta no se salta sin ayuda', () => {
  const m = new Mundo(niveles[0], [1, 2]);
  correr(m, 600, (w, _j, i) => (i === 1 ? DER | pulso(w, SALTAR) : 0));
  assert(!m.compuertas[0].abierta);
});
prueba('el bloque no se mueve si falta alguien', () => {
  const m = new Mundo(niveles[1], [1, 2, 3]);
  correr(m, 400, (_m, _j, i) => (i > 0 ? DER : 0));
  assert.strictEqual(m.bloques[0].x, 11 * T);
});
prueba('el ascensor no sale si falta alguien', () => {
  const m = new Mundo(niveles[2], [1, 2]);
  correr(m, 400, (_m, j, i) => (i === 1 && j.x < 12 * T ? DER : 0));
  assert.strictEqual(m.ascensores[0].y, m.ascensores[0].base);
});
prueba('las espinas hacen perder', () => {
  const m = new Mundo({ id: 'x', nombre: '', pista: '', mapa: ['........L.G', 'P.......^..', '###########'], objetos: {} }, [1]);
  correr(m, 200, () => DER);
  assert.strictEqual(m.fase, 'derrota');
});

niveles.forEach((nivel, k) => {
  prueba(`formato ${nivel.id}`, () => assert.deepStrictEqual(validar(nivel), []));
  if (!planes[k]) return;
  for (const n of [2, 3, 5, 8]) prueba(`${nivel.id} con ${n}`, () => {
    const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1));
    planes[k].forEach((etapa, e) => {
      let t = 0;
      while (!etapa.hasta(m)) {
        correr(m, 1, etapa.bot);
        if (m.fase === 'derrota' || ++t > 6000) throw new Error(`etapa ${e}, ${m.fase}, tick ${m.tick}, ${JSON.stringify(m.jugadores.map((j) => [j.id, j.x, j.y, j.dentro]))} farol ${m.farol.de}`);
      }
    });
    return `(${(m.tick / 60).toFixed(0)} s)`;
  });
});
if (fallas) { console.log(`${fallas} fallas`); process.exit(1); }
