// Saltar, cambiar de tamaño y verse parejo.
import assert from 'assert';
import { DER, Mundo, Nivel, SALTAR, T } from '../../game/src/sim/mundo';
import { mini } from '../escenas';
import { correr, prueba } from '../marco';

prueba('lo que se mueve o va encima de otra cosa se dibuja a velocidad pareja', () => {
  const vacio = '.'.repeat(60), piso = '#'.repeat(60), fila = (s: string) => (s + vacio).slice(0, 60);
  const nivel = (abajo: string, fondo: string, objetos: Nivel['objetos'] = {}, medio = vacio): Nivel =>
    ({ id: 'x', nombre: '', pista: '', mapa: [vacio, vacio, vacio, fila(medio), fila(abajo), fondo, piso], objetos });
  /** Cuánto se separa cada paso del promedio. */
  const parejo = (n: Nivel, antes: (m: Mundo) => void, teclas: [number, number][], mira: (f: ReturnType<Mundo['foto']>) => number, vel: number) => {
    const m = new Mundo(n, [1, 2]);
    antes(m);
    for (let t = 0; t < 70; t++) m.paso(new Map(teclas));
    for (let t = 0, x = mira(m.foto()); t < 40; t++) { m.paso(new Map(teclas)); const y = mira(m.foto());
      assert(Math.abs(Math.abs(y - x) - vel) < 0.02, `${y - x} en vez de ${vel}`); x = y; }
  };
  const nada = () => {}, subir = (m: Mundo) => { m.jugadores[0].x = m.jugadores[1].x; m.jugadores[0].y = m.jugadores[1].y - 14; };
  parejo(nivel('.P', piso), nada, [[2, DER]], (f) => f.js[1].x, 1);
  parejo(nivel('.P', piso), subir, [[2, DER]], (f) => f.js[0].x, 1);
  parejo(nivel('.P', piso), (m) => { m.farol.de = 2; }, [[2, DER]], (f) => f.farol.x, 1);
  parejo(nivel('.P', '>'.repeat(60)), nada, [], (f) => f.js[1].x, 0.5);
  parejo(nivel('.P...............%', piso), nada, [], (f) => f.bichos[0].x, 1 / 3);
  const caja = nivel('.P....BB', piso, { B: { tipo: 'bloque', empuje: 1 } }, '......BB');
  // Uno solo la mueve más lento, pero también parejo.
  parejo(caja, nada, [[2, DER]], (f) => f.bloques[0].x, 0.5);
  parejo(caja, nada, [[2, DER]], (f) => f.js[1].x, 0.5);
  const balsa = nivel('.P', '#FFFFFFF' + '.'.repeat(51) + '#', { F: { tipo: 'plataforma', dx: 40 } });
  parejo(balsa, nada, [], (f) => f.plataformas[0].x, 1 / 3);
  parejo(balsa, nada, [], (f) => f.js[0].x, 1 / 3);
});
prueba('chico pasa por el hueco bajo y grande pesa el doble', () => {
  const m = new Mundo(mini(['...........LG', '.............', 'P.c..=...g...', '#############'],
    { c: { tipo: 'tamano', a: 'chico' }, g: { tipo: 'tamano', a: 'grande' } }), [1]);
  correr(m, 150, () => DER);
  assert(m.jugadores[0].x > 6 * T);
  assert.strictEqual(m.jugadores[0].w, 20);
});
prueba('un salto sube una casilla y media, y no dos', () => {
  const m = new Mundo(mini(['..........LG', '............', '............', '............', 'P...........', '############']), [1]);
  let alto = 0;
  correr(m, 60, (w, j) => { alto = Math.max(alto, 5 * T - 14 - j.y); return w.tick < 5 ? SALTAR : 0; });
  assert(alto >= 1.4 * T && alto < 2 * T, `subió ${alto}`);
});
prueba('el salto sube según cuánto se aprieta', () => {
  const sube = (aprieta: number, reglas = {}) => {
    const m = mini([...Array(9).fill('................'), 'P..........L..G.', '################'], {}, reglas), w = new Mundo(m, [1]);
    w.paso(new Map([[1, 0]]));
    const j = w.jugadores[0], y = j.y;
    let alto = 0;
    for (let t = 0; t < 90; t++) { w.paso(new Map([[1, t < aprieta ? SALTAR : 0]])); alto = Math.max(alto, y - j.y); }
    return alto;
  };
  const altos = [1, 5, 7, 30].map((n) => sube(n));
  assert(altos[0] >= T && altos[0] < 1.25 * T, `el toque sube ${altos[0]}`);
  assert(altos[3] >= 1.4 * T && altos[3] < 2 * T, `entero sube ${altos[3]}`);
  assert(altos.every((a, i) => !i || a > altos[i - 1]), altos.join());
  // Con otra gravedad se corta en la misma proporción.
  const media = { gravedad: 0.5 };
  assert(Math.abs(sube(1, media) / sube(60, media) - altos[0] / altos[3]) < 0.12);
  return `(${altos.join(', ')} píxeles)`;
});
