// Alturas que crecen con la cantidad: todos menos uno hacen de escalera y el último sube.
import assert from 'assert';
import { altoDeEscalera, crecer, DER, IZQ, Jugador, Mundo, Nivel, SALTAR, T } from '../../game/src/sim/mundo';
import { armada, escalera, trepar } from '../../game/src/bots/torre';
import { pasar, pulso } from '../../game/src/bots/andar';
import { correr, enOrden, prueba, validar } from '../marco';
import { mini } from '../escenas';

const ANCHO_TUKI = 12, ALTO_TUKI = 14, COL = 14, SUELO = 10 * T, CANTIDADES = [2, 3, 4, 5, 6, 7, 8];
const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
/** Una pared, o una plataforma fina, de dos casillas de alto con la lámpara arriba. */
const nivel = (letra = '#'): Nivel => {
  const vacia = '.'.repeat(30), pon = (s: string, x: number) => vacia.slice(0, x) + s + vacia.slice(x + s.length);
  const n = mini([...Array(7).fill(vacia), pon('L', COL + 1), pon(letra.repeat(3), COL), pon('P', 2).slice(0, COL) + (letra === '#' ? '###' : '...') + '.........G...', '#'.repeat(30)]);
  return { ...n, crece: [{ de: COL, a: COL + 2, fila: 9 }] };
};
/** La escalera ya armada contra la pared, de `alto`, y uno más que intenta subir. */
function intento(n: Nivel, cuantos: number, alto: number): boolean {
  const m = new Mundo(n, ids(cuantos)), x = COL * T - ANCHO_TUKI - 1, puestos = escalera(alto), sube = m.jugadores[cuantos - 1];
  assert(puestos.length <= cuantos - 1, `con ${cuantos} no alcanzan para ${alto / T} casillas`);
  puestos.forEach(([c, k], i) => Object.assign(m.jugadores[i], { x: x - c * (ANCHO_TUKI + 1), y: SUELO - (k + 1) * ALTO_TUKI }));
  const arriba = (j: Jugador) => j.piso && j.y + j.h <= SUELO - altoDeEscalera(cuantos) * T && j.x + j.w > COL * T;
  for (let t = 0; t < 900 && !arriba(sube); t++) correr(m, 1, (w, j) => (j === sube ? trepar(w, j, x, SUELO, alto, pasar) : 0));
  assert(armada(m, x, SUELO, alto), 'la escalera se desarmó');
  return arriba(sube);
}

prueba('lo que crece mide 2 casillas con 2 o 3, 3 con 4 a 6 y 4 con 7 u 8', () => {
  assert.deepStrictEqual(CANTIDADES.map(altoDeEscalera), [2, 2, 3, 3, 3, 4, 4]);
  for (const n of CANTIDADES) {
    const { mapa } = crecer(nivel(), n), alto = altoDeEscalera(n);
    assert.strictEqual(mapa.filter((f, y) => y < 10 && f[COL] === '#').length, alto);
    assert.strictEqual(mapa.findIndex((f) => f.includes('L')), 9 - alto, 'la lámpara no subió con la pared');
    assert.strictEqual(mapa.filter((f) => f.includes('G')).length, 1);
    assert(mapa.every((f, y) => f.slice(0, COL) === nivel().mapa[y].slice(0, COL)), 'cambió algo de afuera');
  }
  // Una plataforma fina sube sin dejar otra abajo.
  assert.strictEqual(crecer(nivel('-'), 8).mapa.filter((f) => f[COL] === '-').length, 1);
});
prueba('con uno menos que los que son se arma la escalera y el último sube', () => {
  for (const letra of ['#', '-']) for (const n of CANTIDADES) assert(intento(nivel(letra), n, altoDeEscalera(n) * T), `${letra} con ${n}`);
});
prueba('con una escalera de un piso menos ya no se llega', () => {
  for (const letra of ['#', '-']) for (const n of [4, 7]) assert(!intento(nivel(letra), n, (altoDeEscalera(n) - 1) * T), `${letra} con ${n}`);
});
prueba('lo que crece se rehace al reiniciar con menos gente, y vale en todas las fases', () => {
  const n = nivel(), alto = (m: Mundo) => m.nivel.mapa.findIndex((f) => f[COL] === '#');
  assert.deepStrictEqual([8, 5, 2].map((k) => alto(new Mundo(n, ids(k)))), [6, 7, 8]);
  assert.strictEqual(n.mapa.findIndex((f) => f[COL] === '#'), 8, 'se tocó el nivel original');
});
prueba('validar revisa lo que crece con 2, 4 y 8', () => {
  assert.deepStrictEqual(validar(nivel()), []);
  assert(validar({ ...nivel(), crece: [{ de: 20, a: 40, fila: 9 }] }).some((e) => e.includes('crece')));
  const lleno = nivel();
  assert(validar({ ...lleno, mapa: lleno.mapa.map((f, y) => (y ? f : f.slice(0, COL) + '#' + f.slice(COL + 1))) }).some((e) => e.includes('filas libres')));
});

/** Lo que haría alguien solo: camina, vuelve y salta contra la pared, sin orden. */
const prueban = (m: Mundo, azar: () => number) => {
  let tecla = 0, hasta = 0;
  return () => {
    if (m.tick >= hasta) { hasta = m.tick + 8 + Math.floor(azar() * 50); tecla = [DER, DER, IZQ, 0][Math.floor(azar() * 4)] | (azar() < 0.8 ? SALTAR : 0); }
    return tecla & SALTAR ? (tecla & ~SALTAR) | pulso(m, SALTAR) : tecla;
  };
};
for (const n of enOrden().filter((q) => q.crece)) prueba(`en ${n.nombre} uno solo no llega a lo que crece`, () => {
  for (const cuantos of [2, 5, 8]) for (const { de, a, fila } of n.crece!) {
    // Los demás se quedan en el inicio, quietos: con esta cámara el borde no frena.
    const m = new Mundo({ ...n, reglas: { ...n.reglas, camara: 'grupo' } }, ids(cuantos)), j = m.jugadores[0], en = (s: { x: number }) => s.x > de * T - 4 && s.x < (a + 1) * T, premio = en(m.farol), semillas = m.semillas.filter(en), techo = (fila + 1 - altoDeEscalera(cuantos)) * T;
    let semilla = 7;
    const teclas = prueban(m, () => (semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const vuelve = () => Object.assign(j, { x: (de - 2) * T, y: (fila + 1) * T - j.h, vy: 0 });
    vuelve();
    for (let t = 0; t < 3600; t++) {
      correr(m, 1, (_w, q) => (q === j ? teclas() : 0));
      const pies = j.y + j.h, encima = j.x + j.w > de * T && j.x < (a + 1) * T;
      assert(!(encima && j.piso && pies <= techo), `con ${cuantos} subió solo`);
      assert(!(premio && m.farol.de === j.id) && semillas.every((s) => m.semillas.includes(s)), `con ${cuantos} agarró solo lo de arriba`);
      if (j.x < (de - 7) * T || j.x > (a + 6) * T || j.muerto) vuelve();
    }
  }
});
