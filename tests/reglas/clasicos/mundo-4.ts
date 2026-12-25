// "Clásicos", mundo 4: lo que se le pide a sus niveles.
import assert from 'assert';
import { ANCHO_VISTA, BAJAR, DER, Mundo, T } from '../../../game/src/sim/mundo';
import { nada } from '../../bots';
import { mini } from '../../escenas';
import { MUNDO_4 } from '../../personas-clasicos/mundo-4';
import { correr, niveles, prueba, validar } from '../../marco';
import { deciden } from './comun';

const leer = (id: string) => niveles.find((n) => n.id === id)!;

deciden(MUNDO_4, () => ({ bots: [1, 2, 3, 5, 7], intentos: 1 }));

/** Un tramo de cielo de 40 columnas por 13 filas, con lo que se le ponga en cada lugar (`col,fila`). */
const cielo = (cosas: Record<string, string>, objetos = {}) => {
  const filas = Array.from({ length: 13 }, () => '.'.repeat(40).split(''));
  for (const [donde, que] of Object.entries({ '4,6': 'P', '36,3': 'L', '38,10': 'G', ...cosas })) { const [x, y] = donde.split(',').map(Number); [...que].forEach((l, i) => { filas[y][x + i] = l; }); }
  return mini(filas.map((f) => f.join('')), objetos as never, { naves: true, camara: { avance: 2, parejo: true } } as never);
};

prueba('4-2: el nivel pasa solo, quien no toca nada queda fijo en la pantalla y al final frena', () => {
  const n = cielo({});
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]), lugar = () => m.foto().js.map((j) => [j.x - m.foto().camara, j.y]), antes = lugar();
  for (let t = 0; t < 300; t++) {
    correr(m, 1, nada);
    lugar().forEach(([x, y], i) => assert(Math.abs(x - antes[i][0]) < 0.05 && y === antes[i][1], `a los ${t}: ${x} y era ${antes[i][0]}`));
  }
  correr(m, 300, nada);
  const fin = m.ancho - ANCHO_VISTA;
  assert.strictEqual(m.camara(), fin);
  const x = m.jugadores[0].x;
  correr(m, 60, nada);
  assert(m.fase === 'jugando' && m.jugadores[0].x === x, 'al final se queda quieto');
  correr(m, 600, () => DER | BAJAR);
  assert(m.jugadores.every((j) => j.x + j.w <= m.ancho && j.y + j.h <= m.alto), 'dentro de la pantalla');
});
prueba('4-2: la lámpara que queda atrás hace empezar de nuevo', () => {
  const m = new Mundo(cielo({ '36,3': '.', '10,1': 'L' }), [1, 2]);
  correr(m, 400, nada);
  assert.strictEqual(m.fase, 'derrota');
});
prueba('4-2: la caja que no se empuja aplasta contra el borde; sin rojas debajo, cae y desaparece', () => {
  const caja = { K: { tipo: 'bloque', empuje: 'otros', cae: true } }, n = cielo({ '9,5': '+++++', '9,6': 'K', '9,7': '+++++' }, caja);
  const quieto = new Mundo(n, [1]);
  correr(quieto, 600, nada);
  assert.strictEqual(quieto.fase, 'derrota');
  const m = new Mundo(cielo({ '14,4': 'K' }, caja), [1, 2]);
  assert.strictEqual(m.bloques.length, 1);
  correr(m, 5, nada);
  assert(m.bloques[0].y > 4 * T, 'cae');
  correr(m, 120, nada);
  assert(!m.bloques.length && m.fase === 'jugando', 'desaparece');
});
prueba('4-2: volar hacia abajo contra la caja apoya sin rebotar', () => {
  const n = cielo({ '4,8': 'K' , '4,9': '#' }, { K: { tipo: 'bloque', empuje: 'otros', cae: true } });
  (n.reglas!.camara as { avance: number }).avance = 0.01;
  const m = new Mundo(n, [1]), ys: number[] = [];
  for (let t = 0; t < 90; t++) { correr(m, 1, () => BAJAR); ys.push(m.foto().js[0].y); }
  assert(ys.every((y, i) => !i || y >= ys[i - 1]), 'nunca vuelve para arriba');
  assert(ys[89] === ys[60] && ys[89] === m.bloques[0].y - m.jugadores[0].h, `apoyado: ${ys[89]}`);
});
prueba('4-2: no hay piso y las naves salen en el aire', () => {
  const n = leer('clasico-4-2.json');
  assert(!n.mapa.some((f) => f.includes('#')), 'sin piso ni plataformas');
  assert.strictEqual(new Mundo(n, [1, 2, 3, 4, 5, 6, 7, 8]).jugadores.filter((j) => j.x > 0 && j.y > 0 && j.y + j.h < n.mapa.length * T).length, 8, 'salen en el aire');
});
prueba('4-3: se marca solo a quien falló o no llegó, y a todos si es la suma', () => {
  const n = leer('clasico-4-3.json');
  const jugar = (frena: (k: number, t: number) => boolean) => {
    const m = new Mundo(n, [1, 2, 3]);
    m.cronometros.forEach((c) => { const j = m.jugadores.find((q) => q.id === c.de)!; assert(j.x + j.w <= c.x + 2 && c.x - j.x < 2 * T && j.y + j.h === c.y + c.h, 'sale a la izquierda de su botón'); });
    for (let t = 0; t < 1200 && !m.tachado && !m.acertaron; t++) {
      m.cronometros.forEach((c, k) => { if (!c.frenado && frena(k, c.t)) { const j = m.jugadores.find((q) => q.id === c.de)!; j.x = c.x + 2; j.y = c.y + c.h - j.h; } });
      correr(m, 1, nada);
    }
    return m;
  };
  const tope = n.reglas!.cronometros!.margen * 60, mal = (m: Mundo) => m.cronometros.map((c) => c.mal);
  assert.deepStrictEqual(mal(jugar((k, t) => k === 1 && t < 200)), [false, true, false], 'el que frenó temprano');
  assert.deepStrictEqual(mal(jugar((k, t) => k !== 2 && t <= 6)), [false, false, true], 'el que no llegó');
  assert.deepStrictEqual(mal(jugar((_, t) => t < tope - 4)), [true, true, true], 'la suma');
  assert(jugar((_, t) => t <= 5).acertaron, 'y si entra, sigue');
});
