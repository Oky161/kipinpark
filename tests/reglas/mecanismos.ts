// Botones, paredes, puentes, ascensores, plataformas, cintas y pisos.
import assert from 'assert';
import { BAJAR, DER, IZQ, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { hacia, nada, pulso } from '../bots';
import { mini } from '../escenas';
import { correr, niveles, prueba } from '../marco';

prueba('la compuerta no se salta sin ayuda', () => {
  const m = new Mundo(niveles[0], [1, 2]);
  correr(m, 600, (w, _j, i) => (i === 1 ? DER | pulso(w, SALTAR) : 0));
  assert(!m.compuertas[0].abierta);
});
prueba('el ascensor no sale si falta alguien', () => {
  const m = new Mundo(niveles[2], [1, 2]);
  correr(m, 400, (_m, j, i) => (i === 1 && j.x < 12 * T ? DER : 0));
  assert.strictEqual(m.ascensores[0].y, m.ascensores[0].base);
});
prueba('el botón con tiempo mantiene el puente y después lo suelta', () => {
  const m = new Mundo(mini(['...............L..G', 'P..b..............', '#######EE#########'],
    { b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'tiempo', segundos: 1 }, E: { tipo: 'puente', canal: 'a' } }), [1]);
  assert(!m.puentes[0].firme);
  correr(m, 40, (_m, j) => (j.x < 3 * T ? DER : 0));
  assert(m.puentes[0].firme);
  correr(m, 40, (_m, j) => (j.x > T ? IZQ : 0));
  assert(m.puentes[0].firme);
  correr(m, 60, nada);
  assert(!m.puentes[0].firme);
});
prueba('volver a pisar el botón con tiempo no estira la cuenta', () => {
  const m = new Mundo(mini(['...............L..G', '.Pb...............', '#######EE#########'],
    { b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'tiempo', segundos: 1 }, E: { tipo: 'puente', canal: 'a' } }), [1]);
  let desde = 0;
  for (let i = 0; i < 400 && !desde; i++) { correr(m, 1, () => DER); if (m.puentes[0].firme) desde = m.tick; }
  correr(m, 58, (w, _j) => (w.tick % 20 < 10 ? SALTAR : 0));
  assert(m.puentes[0].firme);
  correr(m, 4, (w, _j) => (w.tick % 20 < 10 ? SALTAR : 0));
  assert(!m.puentes[0].firme, 'se estiró');
});
prueba('la cinta arrastra y se le puede ganar caminando', () => {
  const m = new Mundo(mini(['........LG', '.....P....', '#<<<<<<<<#']), [1]);
  const x = m.jugadores[0].x;
  correr(m, 60, nada);
  assert.strictEqual(m.jugadores[0].x, x - 30);
  correr(m, 60, () => DER);
  assert(m.jugadores[0].x > x - 5);
});
prueba('la cinta lleva a los bichos, y a los que van en contra los da vuelta', () => {
  // Uno va con la cinta y el otro entra en contra.
  for (const cinta of ['>', '<']) {
    const m = new Mundo(mini(['..................LG', 'P.........%.........', `######${cinta.repeat(8)}######`]), [1]), [b] = m.bichos;
    const s = cinta === '>' ? 1 : -1, x = b.x;
    correr(m, 30, nada);
    assert.strictEqual(b.dir, s);
    assert((b.x - x) * s > 20, `${cinta}: anduvo ${b.x - x}`);
  }
});
prueba('la plataforma lleva a quien está encima', () => {
  const m = new Mundo(mini(['........LG', 'P.........', 'FF......##'], { F: { tipo: 'plataforma', dx: 4 } }), [1]);
  correr(m, 225, nada);
  assert.strictEqual(m.jugadores[0].x, 4 * T);
});
prueba('sin traba el ascensor baja cuando alguien se va', () => {
  const m = new Mundo(niveles[2], [1, 2]);
  correr(m, 750, (w, _j, i) => (w.jugadores[i].x < 10 * T + 2 + i * 13 ? DER : 0));
  assert.strictEqual(m.ascensores[0].y, m.ascensores[0].tope);
  correr(m, 720, (_m, _j, i) => (i ? DER : 0));
  assert.strictEqual(m.ascensores[0].y, m.ascensores[0].base);
});
prueba('el ascensor deja salir a quien quedó abajo', () => {
  const m = new Mundo(niveles[2], [1, 2]);
  const a = m.ascensores[0];
  m.jugadores[0].x = 12 * T; m.jugadores[0].y = 15 * T - 14;
  a.y = a.tope;
  correr(m, 900, (w, _j, i) => (i ? 0 : IZQ | pulso(w, SALTAR)));
  assert(m.jugadores[0].x < 10 * T, `quedó en ${m.jugadores[0].x}`);
});
prueba('el piso traspasable deja subir desde abajo y sostiene al que cae, a la caja y a la pelota', () => {
  const m = new Mundo(mini(['..........LG', '............', '............', 'P.----......', '############']), [1]);
  const [j] = m.jugadores;
  Object.assign(j, { x: 3 * T, y: 4 * T - 14 });
  correr(m, 5, nada);
  assert.strictEqual(j.y, 4 * T - 14);
  correr(m, 60, (w) => (w.tick < 25 ? SALTAR : 0));
  assert.deepStrictEqual([j.y + j.h, j.piso], [3 * T, true]);
  // De costado tampoco frena, y al salir del borde se cae.
  correr(m, 135, () => DER);
  assert.strictEqual(j.y + j.h, 4 * T);
  const lado = j.x;
  correr(m, 90, () => IZQ);
  assert(j.x < lado - 80);
  const c = new Mundo(mini(['..BB......LG', '..BB..(...O.', '............', 'P.------....', '............', '############'],
    { B: { tipo: 'bloque', empuje: 1 }, O: { tipo: 'diana', canal: 'a' } }), [1]);
  correr(c, 300, nada);
  assert.deepStrictEqual([c.bloques[0].y + 32, c.pelotas[0].y + 10], [3 * T, 3 * T]);
});
prueba('Bajar cruza un piso traspasable por toque, y nada más', () => {
  const m = new Mundo(mini(['..........LG', '............', 'P.----......', '............', '..----#.....', '............', '############']), [1, 2]);
  const [j, q] = m.jugadores, pies = () => j.y + j.h;
  Object.assign(j, { x: 3 * T, y: 2 * T - 14 }); Object.assign(q, { x: 9 * T, y: 6 * T - 14 });
  correr(m, 5, nada);
  assert.strictEqual(pies(), 2 * T);
  // Mantenida baja uno solo; hay que volver a apretar.
  correr(m, 60, (_m, _j, i) => (i ? 0 : BAJAR));
  assert.deepStrictEqual([pies(), j.piso], [4 * T, true]);
  correr(m, 1, nada); correr(m, 60, (_m, _j, i) => (i ? 0 : BAJAR));
  assert.strictEqual(pies(), 6 * T);
  // En el suelo no hace nada, y tampoco si lo sostiene además algo firme.
  correr(m, 1, nada); correr(m, 20, () => BAJAR);
  assert.strictEqual(pies(), 6 * T);
  Object.assign(j, { x: 5 * T + 8, y: 4 * T - 14 });
  correr(m, 1, nada); correr(m, 1, (_m, _j, i) => (i ? 0 : BAJAR));
  assert.strictEqual(pies(), 4 * T);
});
prueba('en "Ida y vuelta", con la pared abierta no se vuelve por la escalera', () => {
  const nivel = niveles.find((n) => n.id.startsWith('64-'))!;
  for (const abierta of [false, true]) {
    const m = new Mundo(nivel, [1, 2]), pies = (i: number) => m.jugadores[i].y + m.jugadores[i].h;
    m.jugadores.forEach((j, i) => Object.assign(j, { x: 5 * T + i * 14, y: 10 * T - j.h }));
    if (abierta) for (const b of m.botones) if (b.canal === 'a') b.activo = true;
    for (let t = 0; t < 400; t++) m.paso(new Map([1, 2].map((id) => [id, IZQ | (t % 20 ? 0 : BAJAR)])));
    assert.strictEqual(pies(0) > 12 * T, !abierta);
  }
});
prueba('un botón con tiempo corre desde que se aprieta, y el ventilador muestra cuánto aire le queda', () => {
  const m = new Mundo(mini(['.....W....LG', 'P.b..W......', '############'],
    { b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'tiempo', segundos: 2 }, W: { tipo: 'viento', dir: 'arriba', canal: 'a' } }), [1]);
  const queda = () => m.foto().vientos[0].queda;
  assert.strictEqual(queda(), null);
  correr(m, 30, (_m, j) => hacia(j, 2 * T));
  // Sigue parado encima: igual se va gastando.
  const antes = queda()!;
  assert(m.vientos[0].activo && antes > 4 && antes <= 8);
  correr(m, 60, nada);
  assert.strictEqual(queda(), antes - 4);
  correr(m, 60, nada);
  assert(!m.vientos[0].activo && queda() === null && m.botones[0].hay === 1);
  // Para volver a prenderlo hay que bajarse y pisarlo de nuevo.
  correr(m, 40, () => IZQ);
  assert(!m.vientos[0].activo);
  correr(m, 60, (_m, j) => hacia(j, 2 * T));
  assert(m.vientos[0].activo);
});
prueba('se puede saltar al piso traspasable de encima y caer del cielo debajo de uno', () => {
  const m = new Mundo(mini(['..........LG', '............', '.---........', 'P...........', '.!..........', '####.#######'], {}, { reaparecer: true }), [1]);
  const [j] = m.jugadores;
  Object.assign(j, { x: T + 2, y: 5 * T - 14 }); correr(m, 1, nada);
  Object.assign(j, { x: 4 * T + 2, y: 6 * T }); correr(m, 200, nada);
  assert.deepStrictEqual([m.fase, j.x, j.y + j.h], ['jugando', T + 2, 5 * T]);
});
prueba('la pared vuelve al soltar un botón de mantener y no con uno fijo', () => {
  for (const modo of ['mantener', 'fijo'] as const) {
    const m = new Mundo(mini(['.....D....LG', 'P.b..D......', '############'],
      { b: { tipo: 'boton', canal: 'a', requiere: 1, modo }, D: { tipo: 'compuerta', canal: 'a' } }), [1]);
    correr(m, 30, (_m, j) => hacia(j, 2 * T));
    assert(m.compuertas[0].abierta);
    correr(m, 40, () => IZQ);
    assert.strictEqual(m.compuertas[0].abierta, modo === 'fijo');
  }
});
