// La tecla Acción: con cada regla, con las mezclas, en rojo y con control compartido.
import assert from 'assert';
import { ACCION, DER, IZQ, Mundo, repartirTeclas, Nivel, SALTAR, T, usaAccion, BAJAR } from '../../game/src/sim/mundo';
import { Bot, nada } from '../bots';
import { aire, mini } from '../escenas';
import { correr, niveles, prueba, validar } from '../marco';

/** Cuarto con techo a 6 casillas del suelo, todos parados donde se diga. */
const cuarto = (reglas: Nivel['reglas'], xs: number[], objetos: Nivel['objetos'] = {}, fila = 'P...................LG..') => {
  const m = new Mundo(mini(['#'.repeat(24), ...aire(24, 5), fila, '#'.repeat(24)], objetos, reglas), xs.map((_, i) => i + 1));
  assert.deepStrictEqual(validar(m.nivel), []);
  m.jugadores.forEach((j, i) => { j.x = xs[i] * T; });
  correr(m, 2, nada);
  return m;
};
/** Solo el jugador `quien` aprieta `que`, un paso. */
const toca = (m: Mundo, que: number, quien = 0, despues = 0) => { correr(m, 1, (_m, _j, i) => (i === quien ? que : 0)); correr(m, 1 + despues, nada); };
/** Saca el brote y espera a que vuelva con quien haya agarrado. */
const agarra = (m: Mundo, quien = 0) => toca(m, ACCION, quien, 30);
const lados = (m: Mundo) => m.jugadores.map((j) => j.s);

prueba('atraer, lanzar y girar son de Acción: Interactuar ya no los hace, y sin esas reglas Acción no hace nada', () => {
  const mano = cuarto({ mano: 5 }, [3, 6]), [, b] = mano.jugadores;
  toca(mano, BAJAR); assert.strictEqual(b.en, 0);
  agarra(mano); assert.strictEqual(b.en, 1);
  toca(mano, BAJAR); assert.strictEqual(b.en, 1);
  toca(mano, ACCION); assert(!b.en && b.tiro > 0);
  const gira = cuarto({ girar: 'propia' }, [3, 6]);
  toca(gira, BAJAR, 0, 40); assert.deepStrictEqual(lados(gira), [1, 1]);
  toca(gira, ACCION, 0, 40); assert.deepStrictEqual(lados(gira), [-1, 1]);
  const sin = cuarto({}, [3, 6]), otro = cuarto({}, [3, 6]);
  toca(sin, ACCION, 0, 40); toca(otro, 0, 0, 40);
  assert.deepStrictEqual(sin.foto(), otro.foto());
});
prueba('Acción no entra al portal ni suelta la habilidad', () => {
  const m = cuarto({ mano: 3 }, [3], { p: { tipo: 'poder', da: 'salto' } }, 'P..p.........LG.........'), [j] = m.jugadores;
  assert.strictEqual(m.poder(j), 'salto');
  toca(m, ACCION); assert.strictEqual(m.poder(j), 'salto');
  m.abierto = true; j.x = m.portal.x + 2;
  toca(m, ACCION); assert.strictEqual(j.dentro, false);
  toca(m, SALTAR); assert(j.dentro && !m.poder(j));
});
prueba('mano con habilidades: se atrae y se lanza a quien lleva una, y no la pierde', () => {
  const m = cuarto({ mano: 5 }, [1, 3], { p: { tipo: 'poder', da: 'planear' } }, 'P..p................LG..'), [a, b] = m.jugadores;
  assert.strictEqual(m.poder(b), 'planear');
  // Atrapado en pleno planeo, no sigue planeando guardado.
  Object.assign(b, { y: b.y - 10, vy: 1, coyote: 0 });
  correr(m, 1, (_m, _j, i) => (i ? SALTAR : 0)); assert(b.planea);
  correr(m, 1, (_m, _j, i) => (i ? SALTAR : ACCION)); correr(m, 4, (_m, _j, i) => (i ? SALTAR : 0)); assert(b.en === a.id && !b.planea);
  correr(m, 10, nada); toca(m, ACCION);
  assert(!b.en && !b.planea && m.poder(b) === 'planear');
  correr(m, 60, nada);
  assert(b.x > 5 * T && m.poderes[0].x === b.x, 'la habilidad va con él');
  // Interactuar la suelta, con la regla `mano` puesta.
  toca(m, BAJAR, 1); assert.strictEqual(m.poder(b), undefined);
});
prueba('girar con habilidades: se gira con una puesta y se suelta con Interactuar; con el imán manda el imán', () => {
  const con = (da: 'salto' | 'techo', girar: 'propia' | 'todos') => cuarto({ girar }, [3, 8], { p: { tipo: 'poder', da } }, 'P..p................LG..');
  const m = con('salto', 'propia'), [a] = m.jugadores;
  toca(m, ACCION, 0, 40);
  assert(a.s < 0 && a.y === T && m.poder(a) === 'salto');
  toca(m, BAJAR, 0, 40);
  assert(a.s < 0 && !m.poder(a) && m.poderes[0].y === 7 * T - 10, 'la habilidad cae al piso y él sigue arriba');
  const i = con('techo', 'todos');
  correr(i, 40, nada); assert.deepStrictEqual(lados(i), [-1, 1]);
  toca(i, ACCION, 0, 40); assert.deepStrictEqual(lados(i), [-1, 1], 'con el imán no gira a nadie');
  toca(i, ACCION, 1, 40); assert.deepStrictEqual(lados(i), [-1, -1]);
});
prueba('mano: alguien chico agarra parado en el piso, y una pared lo sigue frenando', () => {
  const chico = (fila: string, xs: number[]) => {
    const m = cuarto({ mano: 5 }, xs, { k: { tipo: 'tamano', a: 'chico' } }, fila);
    const [j] = m.jugadores, piso = j.y + j.h;
    Object.assign(j, { w: 7, h: 8, y: piso - 8 });
    return m;
  };
  const libre = chico('P.............k.....LG..', [3, 6]); agarra(libre);
  assert.strictEqual(libre.jugadores[1].en, libre.jugadores[0].id);
  const pared = chico('P....#........k.....LG..', [3, 6]); agarra(pared);
  assert.strictEqual(pared.jugadores[1].en, 0);
});
prueba('mano con girar: lanza si lleva a alguien, atrae si hay alguien al alcance y, si no, gira', () => {
  for (const girar of ['propia', 'todos'] as const) {
    const m = cuarto({ mano: 4, girar }, [3, 6, 12]), [, b] = m.jugadores;
    agarra(m); assert(b.en === 1 && lados(m).every((s) => s > 0), 'atrae');
    toca(m, ACCION); assert(!b.en && b.tiro > 0 && lados(m).every((s) => s > 0), 'lanza');
    correr(m, 60, nada);
    assert(b.x > 6 * T);
    b.x = 9 * T; correr(m, 1, nada);
    toca(m, ACCION, 0, 50); assert.deepStrictEqual(lados(m), girar === 'todos' ? [-1, -1, -1] : [-1, 1, 1], 'gira');
  }
  // De espaldas, lejos o con una pared en el medio no hay a quién atraer: gira.
  const espalda = cuarto({ mano: 4, girar: 'propia' }, [6, 4]); toca(espalda, ACCION, 0, 40); assert.deepStrictEqual(lados(espalda), [-1, 1]);
  const pared = cuarto({ mano: 4, girar: 'propia' }, [3, 6], {}, 'P....#..............LG..'); toca(pared, ACCION, 0, 40);
  assert(!pared.jugadores[1].en && pared.jugadores[0].s < 0);
  // Contra una pared no lo puede lanzar, y tampoco gira.
  const tope = cuarto({ mano: 4, girar: 'propia' }, [3, 4], {}, 'P....#..............LG..'); agarra(tope);
  assert.strictEqual(tope.jugadores[1].en, 1);
  correr(tope, 30, (_m, _j, i) => (i ? 0 : DER)); toca(tope, ACCION, 0, 40);
  assert(tope.jugadores[1].en === 1 && tope.jugadores[0].s > 0);
});
prueba('mano con girar por el techo: se atrae y se lanza igual, y cada uno sigue cayendo para su lado', () => {
  const m = cuarto({ mano: 4, girar: 'todos' }, [3, 6]), [a, b] = m.jugadores;
  toca(m, ACCION, 1, 50); assert.deepStrictEqual(lados(m), [-1, -1]);
  agarra(m); assert.strictEqual(b.en, a.id);
  toca(m, ACCION); correr(m, 60, nada);
  assert(!b.en && b.s < 0 && b.y === T && b.x > 6 * T, `${b.s} ${b.y} ${b.x}`);
});
/** Verde hasta el paso 120; desde ahí, rojo. */
const LUZ = { semaforo: { verde: 2, rojo: 5 } };
/** Aprieta en el paso `cuando` y dice cómo quedó un rato después, todavía en rojo. */
const enElPaso = (m: Mundo, cuando: number, que = ACCION) => {
  const bot: Bot = (w, _j, i) => (!i && w.tick === cuando - 1 ? que : 0);
  while (m.tick < 300 && m.fase === 'jugando') correr(m, 1, bot);
  return m.fase;
};
prueba('en rojo, Acción hace perder solo si mueve a alguien', () => {
  assert.strictEqual(enElPaso(cuarto({ ...LUZ, girar: 'propia' }, [3, 8]), 200), 'derrota', 'girar');
  assert.strictEqual(enElPaso(cuarto({ ...LUZ, mano: 4 }, [3, 6]), 200), 'derrota', 'atraer');
  const lleva = cuarto({ ...LUZ, mano: 4 }, [3, 6]); agarra(lleva);
  assert.strictEqual(lleva.jugadores[1].en, 1);
  assert.strictEqual(enElPaso(lleva, 200), 'derrota', 'lanzar');
  assert(lleva.jugadores[0].muerto && !lleva.jugadores[1].muerto, 'cae quien apretó');
  // Sin efecto: nadie al alcance, dado vuelta en el aire o una regla que no la usa.
  assert.strictEqual(enElPaso(cuarto({ ...LUZ, mano: 4 }, [3, 12]), 200), 'jugando', 'nadie al alcance');
  assert.strictEqual(enElPaso(cuarto(LUZ, [3, 6]), 200), 'jugando', 'sin regla');
  assert.strictEqual(enElPaso(cuarto({ ...LUZ, mano: 4 }, [3, 6]), 200, BAJAR), 'jugando', 'Bajar');
  // Mantenerla apretada desde el verde no vuelve a accionar.
  const fija = cuarto({ ...LUZ, girar: 'propia' }, [3]);
  correr(fija, 250, () => ACCION);
  assert(fija.fase === 'jugando' && fija.jugadores[0].s < 0);
});
prueba('en rojo, Acción tiene la misma tolerancia que caminar, y quien ya venía lanzado no pierde', () => {
  const ultimo = (que: number) => { let t = 121; while (enElPaso(cuarto({ ...LUZ, girar: 'propia' }, [3, 8]), t, que) === 'jugando') t++; return t; };
  assert.strictEqual(ultimo(ACCION), ultimo(DER));
  assert(ultimo(ACCION) > 122);
  const m = cuarto({ ...LUZ, mano: 8 }, [3, 5]), [, b] = m.jugadores;
  agarra(m);
  while (m.tick < 118) correr(m, 1, nada);
  toca(m, ACCION);
  assert(b.tiro > 0 && m.fase === 'jugando');
  const x = b.x;
  correr(m, 100, nada);
  assert(m.senal() === 2 && m.fase === 'jugando' && b.x > x + T);
});
prueba('con control compartido, Acción se reparte solo donde se usa', () => {
  const cuantas = (b: number) => b.toString(2).split('1').length - 1;
  for (let n = 2; n <= 8; n++) for (let azar = 1; azar <= 12; azar++) {
    const ids = Array.from({ length: n }, (_, i) => i + 1);
    const arma = (reglas: Nivel['reglas']) => new Mundo(mini(['#'.repeat(24), ...aire(24, 5), 'P...................LG..', '#'.repeat(24)], {}, reglas), ids, azar);
    for (const [reglas, todas] of [[{ compartido: true }, IZQ | DER | SALTAR], [{ compartido: true, girar: 'propia' }, IZQ | DER | SALTAR | ACCION]] as [Nivel['reglas'], number][]) {
      const de = arma(reglas).foto().mandos.map((q) => q.b), hay = de.map(cuantas);
      assert.strictEqual(de.reduce((a, b) => a | b), todas);
      assert(Math.max(...hay) - Math.min(...hay) <= 1, `parejo con ${n}: ${de}`);
      assert(de.every((b) => (b & (IZQ | DER)) !== (IZQ | DER)), 'nadie lleva los dos lados');
    }
    // Gira cuando la aprietan todos los que la tienen.
    for (const id of ids) {
      const m = arma({ compartido: true, girar: 'propia' });
      m.paso(new Map()); m.paso(new Map([[id, ACCION]])); m.paso(new Map());
      // Si la comparte con otro, sola no alcanza.
      const tienen = ids.filter((q) => m.reparto.get(q)! & ACCION);
      assert.strictEqual(m.jugadores[0].s < 0, tienen.length === 1 && tienen[0] === id, `el ${id} de ${n}`);
      const juntos = arma({ compartido: true, girar: 'propia' });
      juntos.paso(new Map()); juntos.paso(new Map(tienen.map((q) => [q, ACCION]))); juntos.paso(new Map());
      assert(juntos.jugadores[0].s < 0, `los ${tienen.length} juntos, con ${n}`);
    }
  }
  // Cambia de un intento a otro.
  assert(new Set(Array.from({ length: 12 }, (_, i) => [...repartirTeclas([1, 2, 3], {}, false, i + 1).values()].join())).size > 3);
});
prueba('validar acepta las mezclas con Acción y sigue rechazando las demás', () => {
  const p = { p: { tipo: 'poder', da: 'romper' } } as Nivel['objetos'], cuantos = (r: Nivel['reglas'], o = p) => validar(mini(['P.L.G.p.....', '############'], o, r)).length;
  for (const r of [{ mano: 3 }, { girar: 'propia' }, { girar: 'todos' }, { mano: 3, girar: 'propia' }] as Nivel['reglas'][]) assert.strictEqual(cuantos(r), 0, JSON.stringify(r));
  for (const r of [{ vuelo: true }, { compartido: true }, { mano: 3, compartido: true }, { girar: 'propia', cuerda: 4 }] as Nivel['reglas'][])
    assert.strictEqual(cuantos(r), 1, JSON.stringify(r));
});
prueba('las pistas nombran la tecla que se usa', () => {
  for (const n of niveles.filter((q) => usaAccion(q.reglas))) assert(/tecla Acción/.test(n.pista) && !/interactuar/.test(n.pista), n.id);
});
