// Lo que "Clásicos" le pide al motor: el ascensor que baja, la pared que corre a la gente, las cajas en fila, la soga con peso y las colecciones.
import assert from 'assert';
import { abierto } from '../../../game/src/cliente/progreso';
import { delMismoGrupo } from '../../../game/src/sim/nivel';
import { BAJAR, DER, IZQ, Mundo, SALTAR, T } from '../../../game/src/sim/mundo';
import { nada } from '../../bots';
import { mini } from '../../escenas';
import { correr, enOrden, prueba, validar } from '../../marco';

prueba('el ascensor que baja espera a todos, se queda abajo y sube cuando saltan', () => {
  const n = mini(['.........LG', '...........', '....P......', '###AAA#####', '###...#####', '###...#####', '###...#####', '###########'], { A: { tipo: 'ascensor', carga: 'todos', sube: 3, baja: true } } as never);
  assert.deepStrictEqual(validar(n), []);
  const solo = new Mundo(n, [1, 2]), a = solo.ascensores[0];
  solo.jugadores[1].x = 8 * T;
  correr(solo, 200, nada);
  assert.strictEqual(a.y, a.base, 'con uno solo no baja');
  const m = new Mundo(n, [1, 2]), b = m.ascensores[0];
  correr(m, 400, nada);
  assert.strictEqual(b.y, b.tope, 'con todos arriba se queda abajo');
  assert(m.jugadores.every((j) => j.y + j.h === b.y));
  // Saltan a la vez, tocando de nuevo cada vez que caen.
  let alto = b.y;
  for (let t = 0; t < 200; t++) { correr(m, 1, () => (t % 4 < 2 ? SALTAR : 0)); alto = Math.min(alto, b.y); }
  assert(alto < b.tope - T, `subió ${b.tope - alto} px`);
});
prueba('el puente que se extiende sale de a poco, espera a quien está en la punta y vuelve', () => {
  const con = (o: object) => mini(['.........LG', '...........', 'P..........', '###QQQQ####', '...........'], { Q: { tipo: 'puente', canal: 'a', extiende: 'izq', falta: 2.5, ...o }, B: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener' } } as never);
  const n = con({});
  n.mapa[2] = 'P........B.';
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]), p = m.puentes[0], [j, q] = m.jugadores;
  assert.strictEqual(p.largo, 24, 'asoma casilla y media');
  j.x = 9 * T;
  correr(m, 11, nada);
  assert(p.largo > 24 && p.largo < p.w, `no aparece de golpe: ${p.largo}`);
  // Uno cuelga en el hueco: la punta no se le mete adentro.
  for (let t = 0; t < 60; t++) { q.x = 4 * T - 4; q.y = 3 * T; correr(m, 1, nada); }
  assert(p.x + p.w - p.largo >= q.x + q.w - 1 && p.largo < p.w);
  q.x = 0; q.y = j.y;
  correr(m, 80, nada);
  assert.strictEqual(p.largo, p.w);
  j.x = 7 * T;
  correr(m, 80, nada);
  assert.strictEqual(p.largo, 24, 'sin el botón vuelve a como estaba');
  assert(validar({ ...n, objetos: { ...n.objetos, Q: { tipo: 'puente', canal: 'a', falta: 2 } } } as never).length > 0, 'falta pide extiende');
  assert(validar({ ...n, objetos: { ...n.objetos, Q: { tipo: 'puente', canal: 'a', extiende: 'izq', falta: 5 } } } as never).length > 0);
});
prueba('la pared que va y viene corre a la gente, y si la va a aplastar se da vuelta', () => {
  const pared = (fila: string) => mini(['.........LG', 'W..........', 'W..........', fila, '###########'], { W: { tipo: 'plataforma', dx: 6, pared: true } } as never);
  const n = pared('W.P........');
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1]), antes = m.jugadores[0].x;
  correr(m, 500, nada);
  assert(m.jugadores[0].x > antes + 2 * T, 'lo lleva adelante');
  // A quien empuja se lo ve avanzar parejo, igual que a ella: también al que camina en contra y a los que van en fila.
  for (const [cuantos, tecla] of [[1, 0], [1, IZQ], [3, 0]]) {
    const w = new Mundo(n, Array.from({ length: cuantos }, (_, i) => i + 1));
    correr(w, 240, () => tecla);
    for (let t = 0, antes = w.foto(); t < 60; t++) {
      correr(w, 1, () => tecla);
      const f = w.foto(), paso = f.plataformas[0].x - antes.plataformas[0].x;
      f.js.forEach((j, i) => assert(Math.abs(j.x - antes.js[i].x - paso) < 0.01, `va a tirones: ${j.x - antes.js[i].x}`));
      antes = f;
    }
  }
  // Con una pared a la espalda no pasa de ahí ni lo mete adentro.
  const c = new Mundo(pared('W.P#.......'), [1]), p = c.plataformas[0];
  let lejos = 0, vuelve = false;
  for (let t = 0; t < 900; t++) { correr(c, 1, nada); lejos = Math.max(lejos, p.x); vuelve = vuelve || p.x < lejos; }
  assert(c.jugadores[0].x + c.jugadores[0].w <= 3 * T && lejos < 3 * T && vuelve);
  assert.strictEqual(c.fase, 'jugando');
});
prueba('con la regla enFila una caja empuja a la que tiene adelante', () => {
  const hasta = (enFila: boolean) => {
    const m = new Mundo(mini(['..........LG', '............', 'P..BC.......', '############'], { B: { tipo: 'bloque', empuje: 1 }, C: { tipo: 'bloque', empuje: 1 } } as never, enFila ? { enFila } : undefined), [1]);
    correr(m, 200, () => DER);
    return m.bloques.map((b) => b.x).sort((a, b) => a - b);
  };
  assert.deepStrictEqual(hasta(false), [3 * T, 4 * T]);
  const [a, b] = hasta(true);
  assert(a > 4 * T && b === a + T);
});
prueba('los de una colección están abiertos, no cuentan para la campaña y siguen entre ellos', () => {
  const lista = enOrden(), suyos = lista.filter((n) => n.coleccion === 'clasicos');
  assert(suyos.length >= 4 && suyos.every((n) => n.piloto && !n.modo && abierto(lista, lista.indexOf(n), new Set())));
  for (const n of lista) if (n.piloto && !n.coleccion) assert(!delMismoGrupo(n, suyos[0]) && !delMismoGrupo(suyos[0], n));
  assert(delMismoGrupo(suyos[0], suyos[1]) && !delMismoGrupo(lista[0], suyos[0]));
});
prueba('con la regla sinVuelta el piso frágil se cae una sola vez', () => {
  const pasa = (reglas?: object) => {
    const m = new Mundo(mini(['..........LG', '............', 'P...........', '###~~~######', '............'], {} as never, reglas as never), [1]);
    m.jugadores[0].x = 3 * T + 2;
    correr(m, 60, nada);
    assert(m.pisos.some((p) => p.t > 0), 'se rompió');
    m.jugadores[0].x = 8 * T; m.jugadores[0].y = 3 * T - m.jugadores[0].h; m.jugadores[0].vy = 0;
    correr(m, 900, nada);
    return m.pisos.filter((p) => p.t > 0).length;
  };
  assert.strictEqual(pasa(), 0, 'sin la regla vuelve');
  assert(pasa({ sinVuelta: true }) > 0, 'con la regla no');
});
prueba('con la regla lanzaCajas el resorte tira la caja empujada para adelante', () => {
  const alto = (reglas?: object) => {
    const m = new Mundo(mini(['..............LG', '................', '................', '................', '................', 'P.B.............', '#####S##########', '################'], { B: { tipo: 'bloque', empuje: 1, entera: true } } as never, reglas as never), [1]), b = m.bloques[0];
    let y = b.y;
    for (let t = 0; t < 240; t++) { correr(m, 1, () => (b.x < 5 * T ? DER : 0)); y = Math.min(y, b.y); }
    return { sube: 5 * T - y, x: b.x };
  };
  assert.strictEqual(alto().sube, 0, 'sin la regla se queda en el pozo');
  const { sube, x } = alto({ lanzaCajas: true });
  assert(sube > 3 * T && x >= 6 * T, `subió ${sube}, quedó en ${x}`);
});
prueba('el ascensor que baja con traba se queda abajo aunque se bajen', () => {
  const n = mini(['.........LG', '...........', '....P......', '###AAA#####', '###...#####', '###...#####', '###########'], { A: { tipo: 'ascensor', carga: 'todos', sube: 2, baja: true, traba: true } } as never);
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]), a = m.ascensores[0];
  correr(m, 300, nada);
  assert(a.y === a.tope && a.trabado);
  m.jugadores.forEach((j) => { j.x = 8 * T; j.y = 3 * T - j.h; });
  correr(m, 300, nada);
  assert.strictEqual(a.y, a.tope);
});
prueba('una regla puede cambiar según cuántos juegan', () => {
  const n = mini(['P........LG', '###########'], {} as never, { cuerda: 6.5, con: { 3: { cuerda: 3.5 } } } as never);
  assert.deepStrictEqual(validar(n), []);
  assert.deepStrictEqual([2, 3, 8].map((k) => new Mundo(n, Array.from({ length: k }, (_, i) => i + 1)).reglas.cuerda), [6.5, 3.5, 3.5]);
  assert(validar(mini(['P........LG', '###########'], {} as never, { cuerda: 4, con: { 3: { cuerda: -1 } } } as never)).length > 0);
  assert(validar(mini(['P........LG', '###########'], {} as never, { con: { 3: { inventada: 1 } } } as never)).length > 0);
});
prueba('con la regla mece a quien cuelga contra la pared lo suben parejo y sin que resbale', () => {
  const m = new Mundo(mini(['P...........LG', '..............', '....##########', '....##########', '....##########', '....##########', '....##########', '....##########'], {} as never, { cuerda: 3.5, mece: true } as never), [1, 2]), [j, q] = m.jugadores;
  Object.assign(q, { x: 6 * T, y: 2 * T - q.h, vy: 0 }); Object.assign(j, { x: 4 * T - j.w, y: 3 * T, vy: 0, piso: false });
  let antes = m.foto(), paso = 0;
  for (let t = 0; t < 400 && !(j.piso && j.y < 2 * T); t++) {
    correr(m, 1, (_m, k) => (k === q ? DER : 0));
    const f = m.foto(), y = f.js[0].y - antes.js[0].y;
    // Los primeros pasos cae hasta que la soga queda tirante.
    if (t > 60 && !j.piso) { assert(y <= 0.01, `resbaló ${y}`); assert(Math.abs(y - paso) < 0.5 || j.y < 2 * T, `un tirón de ${y - paso}`); }
    antes = f; paso = y;
  }
  assert(j.piso && j.y + j.h === 2 * T, `quedó en ${j.x},${j.y}`);
});
prueba('con la regla mece los que cuelgan se balancean, se van frenando y la soga no se estira', () => {
  const m = new Mundo(mini(['P.................LG', '....................', '.....----------.....', ...Array(12).fill('....................')], {} as never, { cuerda: 3.5, mece: true } as never), [1, 2, 3, 4]), [c, b, a, otro] = m.jugadores;
  Object.assign(otro, { x: 12 * T, y: 2 * T - otro.h, vy: 0 }); Object.assign(a, { x: 10 * T, y: 2 * T - a.h, vy: 0 }); Object.assign(b, { x: 8 * T, y: 4 * T, vy: 0, piso: false }); Object.assign(c, { x: 6 * T, y: 6 * T, vy: 0, piso: false });
  const lados: number[] = [];
  let lejos = 0, final = 0;
  for (let t = 0; t < 1500; t++) {
    // Quienes sostienen quedan clavados: acá se mira solo el vaivén.
    a.x = 10 * T; otro.x = 12 * T;
    correr(m, 1, nada);
    const [p, q, r] = m.foto().js, dx = p.x - r.x;
    if (t > 60) for (const [u, v] of [[p, q], [q, r]]) assert(Math.hypot(u.x - v.x, u.y - v.y) < 3.5 * T + 1.5, 'se estiró');
    if (t > 60 && Math.abs(dx) > 1 && lados[lados.length - 1] !== Math.sign(dx)) lados.push(Math.sign(dx));
    if (t < 300) lejos = Math.max(lejos, Math.abs(dx)); else if (t > 1200) final = Math.max(final, Math.abs(dx));
  }
  assert(lados.length >= 3, `cruzó ${lados.length} veces`);
  assert(final < lejos / 4, `de ${lejos} a ${final}`);
  assert(b.cuelga && c.cuelga, 'siguen colgando');
});
prueba('con la regla mece a quien arrastran por el piso avanza parejo, también si el de adelante salta', () => {
  const llano = mini(['P' + '.'.repeat(58) + 'LG', ...Array(6).fill('.'.repeat(61)), '#'.repeat(61)], {} as never, { cuerda: 4, mece: true } as never);
  for (const salta of [false, true]) {
    const m = new Mundo(llano, [1, 2]), [j, q] = m.jugadores, xs: number[] = [];
    Object.assign(j, { x: 100, y: 7 * T - j.h }); Object.assign(q, { x: 140, y: 7 * T - q.h });
    for (let t = 0; t < 260; t++) { correr(m, 1, (_m, k) => (k !== q ? 0 : DER | (salta && t % 50 < 20 ? SALTAR : 0))); xs.push(m.foto().js[0].x); }
    for (let t = 62; t < 260; t++) assert(Math.abs(xs[t] - 2 * xs[t - 1] + xs[t - 2]) < 0.75, `tirón en ${t}, saltando ${salta}`);
    assert(xs[259] - xs[60] > 80, `avanzó ${xs[259] - xs[60]}`);
  }
});
prueba('con la regla mece y la soga tirante nadie queda trabado contra un filo ni contra otro', () => {
  const nivel = mini(['P.................LG', ...Array(3).fill('....................'), '........####........', '........####........', '####################'], {} as never, { cuerda: 4, mece: true } as never);
  // Colgado apenas abajo del filo: con la tecla hacia el bloque, o saltando, se trepa.
  for (const tecla of [DER, SALTAR]) {
    const m = new Mundo(nivel, [1, 2]), [j, q] = m.jugadores;
    Object.assign(q, { x: 8 * T + 51, y: 4 * T - q.h }); Object.assign(j, { x: 8 * T - j.w, y: 4 * T - j.h + 8, piso: false });
    // El de arriba no se deja llevar por el peso.
    const firme = (toca: number) => (_m: Mundo, k: unknown) => { q.x = 8 * T + 51; return k === j ? toca : 0; };
    correr(m, 30, firme(0));
    correr(m, 90, firme(tecla));
    assert(j.piso && j.y + j.h === 4 * T, `tecla ${tecla}: quedó en ${j.x},${j.y}`);
  }
  // Entre el que no puede acercarse, atrás del bloque, y uno pegado al lado: lo salta por encima.
  const m = new Mundo({ ...nivel, mapa: nivel.mapa.map((f) => f.replace('....####....', '......##....')) }, [1, 2, 3]), [c, j, q] = m.jugadores, suelo = 6 * T;
  Object.assign(q, { x: 12 * T, y: suelo - q.h }); Object.assign(j, { x: 12 * T - 65, y: suelo - j.h }); Object.assign(c, { x: 12 * T - 65 + 12, y: suelo - c.h });
  correr(m, 20, nada);
  const antes = j.x;
  correr(m, 90, (_m, k) => (k === j ? DER | (m.tick % 30 < 15 ? SALTAR : 0) : 0));
  assert(j.x > antes + 6, `quedó en ${j.x}`);
});
/** `cuelgan` se tiran de una cornisa de una casilla de alto y los demás los sostienen desde el borde. */
const cornisa = (n: number, cuelgan: number): Mundo => {
  const m = new Mundo(mini(['P.................LG', '....................', '##########..........', ...Array(18).fill('....................')], {} as never, { cuerda: 3.5, mece: true } as never), Array.from({ length: n }, (_, i) => i + 1));
  m.jugadores.forEach((j, i) => Object.assign(j, i < cuelgan ? { x: 10 * T + 2, y: 2 * T - j.h + (cuelgan - 1 - i) * 15, piso: false } : { x: 10 * T - 14 - (i - cuelgan) * 16, y: 2 * T - j.h }));
  return m;
};
prueba('con la regla mece, al caer la soga se estira, sube y baja cada vez menos, y queda en su largo', () => {
  const m = cornisa(2, 1), ys: number[] = [], largo = 3.5 * T;
  for (let t = 0; t < 300; t++) { m.jugadores[1].x = 10 * T - 14; correr(m, 1, nada); const [j, q] = m.foto().js; ys.push(j.y - q.y); }
  assert(Math.max(...ys) > largo + 4, `se estiró hasta ${Math.max(...ys)}`);
  const picos = ys.filter((y, t) => t > 20 && t < 299 && Math.abs(y - largo) > 0.5 && ((y > ys[t - 1] && y >= ys[t + 1]) || (y < ys[t - 1] && y <= ys[t + 1])));
  assert(picos.length >= 3, `${picos.length} vaivenes`);
  assert(ys.slice(240).every((y) => Math.abs(y - largo) < 1.5), 'no se calmó');
});
prueba('con la regla mece, si cuelgan más de los que sostienen se los llevan aunque caminen en contra; si no, así los suben', () => {
  for (const [n, cuelgan, caen] of [[2, 1, false], [3, 1, false], [4, 2, false], [3, 2, true], [4, 3, true]] as [number, number, boolean][]) {
    const m = cornisa(n, cuelgan), arriba = m.jugadores.slice(cuelgan);
    let cayo = false;
    for (let t = 0; t < 400 && !cayo; t++) { correr(m, 1, (_m, k) => (arriba.includes(k) ? IZQ : 0)); cayo = arriba.some((j) => j.y > 3 * T); }
    assert(cayo === caen, `con ${n}, colgando ${cuelgan}: ${cayo}`);
  }
});
prueba('con la regla mece, nadie sostiene a otro quieto: el peso lo corre de a poco, y más rápido cuantos más le tocan', () => {
  // Los que cuelgan van pegados a la pared, y quienes sostienen, a unos pasos del borde: cuánto se corrió el de adelante.
  const corre = (n: number, cuelgan: number): number => {
    const m = new Mundo(mini(['P.................LG', '....................', ...Array(18).fill('##########..........')], {} as never, { cuerda: 3.5, mece: true } as never), Array.from({ length: n }, (_, i) => i + 1));
    m.jugadores.forEach((j, i) => Object.assign(j, i < cuelgan ? { x: 10 * T, y: 2 * T - j.h + (cuelgan - i) * 40, piso: false } : { x: 10 * T - 54 - (i - cuelgan) * 16, y: 2 * T - j.h }));
    correr(m, 40, nada);
    const q = m.jugadores[cuelgan], x = q.x;
    correr(m, 40, nada);
    return q.x - x;
  };
  const uno = corre(2, 1), repartido = corre(3, 1), mas = corre(3, 2);
  assert(repartido > 0 && repartido < uno, `entre dos, ${repartido}; solo, ${uno}`);
  assert(uno < 15 && uno < mas, `uno, ${uno}; dos, ${mas}`);
});
prueba('con la regla mece, tirar de los que aguantan estira la soga, y saltar lo devuelve un poco para atrás', () => {
  const m = new Mundo(mini(['P.................LG', ...Array(5).fill('....................'), '####................', '####################'], {} as never, { cuerda: 3.5, mece: true } as never), [1, 2, 3]), [a, b, j] = m.jugadores, suelo = 7 * T;
  // Dos contra una pared, que no ceden, y el tercero tira para el otro lado.
  Object.assign(a, { x: 4 * T, y: suelo - a.h }); Object.assign(b, { x: 4 * T + 13, y: suelo - b.h }); Object.assign(j, { x: b.x + 50, y: suelo - j.h });
  const tira = (_m: Mundo, q: unknown) => (q === j ? DER : IZQ);
  correr(m, 90, tira);
  const lejos = j.x;
  assert(lejos > b.x + 3.5 * T, `no se estiró: ${lejos - b.x}`);
  let atras = lejos;
  for (let t = 0; t < 40; t++) { correr(m, 1, (_m, q) => (q === j ? DER | (t < 15 ? SALTAR : 0) : IZQ)); atras = Math.min(atras, j.x); }
  assert(atras < lejos - 4, `el salto no lo devolvió: de ${lejos} a ${atras}`);
  correr(m, 90, tira);
  assert(Math.abs(j.x - lejos) <= 3, `no volvió a estirarse: ${j.x}`);
});
prueba('con la regla pesa, arriba de otro que camina se va a una vez y media, y con una caja encima no se salta', () => {
  const nivel = mini(['P' + '.'.repeat(30) + 'LG', ...Array(5).fill('.'.repeat(33)), '#'.repeat(33)], {} as never, { pesa: true } as never);
  const avanza = (abajo: number) => {
    const m = new Mundo(nivel, [1, 2]), [q, j] = m.jugadores;
    Object.assign(q, { x: 100, y: 6 * T - q.h }); Object.assign(j, { x: 100, y: 6 * T - q.h - j.h });
    correr(m, 8, (_m, k) => (k === j ? DER : abajo));
    return j.x - 100;
  };
  assert(avanza(DER) === 12, `los dos caminando, ${avanza(DER)}`);
  assert(avanza(0) === 8, `el de abajo quieto, ${avanza(0)}`);
  const con = (reglas: object) => {
    const m = new Mundo(mini(['P....LG', '.......', '.......', '..c....', '.......', '#######'], { c: { tipo: 'bloque', empuje: 1 } } as never, reglas as never), [1]), j = m.jugadores[0], b = m.bloques[0];
    Object.assign(j, { x: b.x + 2, y: 5 * T - j.h }); b.y = j.y - b.h;
    const y = j.y; let alto = 0;
    for (let t = 0; t < 30; t++) { correr(m, 1, () => SALTAR); alto = Math.max(alto, y - j.y); }
    return alto;
  };
  assert(con({ pesa: true }) === 0, 'saltó con la caja encima');
  assert(con({}) > 4, 'sin la regla tenía que saltar');
});
prueba('quien cae al vacío vuelve a caer del cielo en el último suelo firme que pisó', () => {
  const n = mini(['...........', '...........', '...........', '...........', 'P........LG', '###~~.#####', '###...#####'], {}, { reaparecer: 'piso', sinVuelta: true } as never);
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]), [q, j] = m.jugadores;
  for (let t = 0; t < 400 && !j.muerto; t++) m.paso(new Map([[1, 0], [2, DER]]));
  assert(j.muerto > 0, 'cayó');
  assert.strictEqual(m.fase, 'jugando', 'nadie más pierde');
  assert.deepStrictEqual(m.foto().js[1].vuelve, { x: 2 * T, y: 4 * T }, 'el piso que se cae no cuenta');
  correr(m, 61, nada);
  assert(!j.muerto && (j.y + j.h) < 4 * T, 'vuelve desde arriba');
  correr(m, 200, nada);
  assert(j.piso && (j.y + j.h) === 5 * T && Math.abs(j.x - 2 * T) < T && q.piso);
  assert.strictEqual(m.foto().js[1].vuelve, undefined);
});
prueba('quien cae con la lámpara vuelve sin ella, también si se tiran todos', () => {
  const n = mini(['..........', '..........', '..........', 'P.......LG', '###...####', '###...####'], {}, { reaparecer: 'piso' } as never);
  for (const todos of [false, true]) {
    const m = new Mundo(n, [1, 2]), lugar = { x: m.farol.x, y: m.farol.y };
    correr(m, 30, nada);
    const [j, q] = m.jugadores;
    m.farol.de = j.id;
    // Uno arriba del otro, los dos en el aire.
    for (const k of todos ? [j, q] : [j]) Object.assign(k, { x: 4 * T, y: 4 * T - (k === j ? 0 : j.h + 4), piso: false });
    for (let t = 0; t < 200 && !j.muerto; t++) m.paso(new Map());
    assert(j.muerto > 0, 'cayó');
    correr(m, 200, nada);
    assert(!j.muerto && m.farol.de < 0, 'volvió con la lámpara');
    assert.deepStrictEqual({ x: m.farol.x, y: m.farol.y }, lugar, 'la lámpara vuelve a su lugar');
  }
});
prueba('un adorno se ve pero no se toca, y va en una sola fila', () => {
  const con = (filas: string[]) => mini(filas, { i: { tipo: 'adorno' } } as never);
  const n = con(['..........', 'P.......LG', '..iii.....', '##########']);
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1]), [j] = m.jugadores;
  Object.assign(j, { x: 3 * T, y: 0 });
  correr(m, 120, nada);
  assert.strictEqual(j.y + j.h, 3 * T, 'lo frenó el adorno');
  assert(validar(con(['..........', 'P.iii...LG', '..iii.....', '##########'])).length > 0, 'dos filas');
});
prueba('todo nivel de "Clásicos" con vacío deja volver a quien cae', () => {
  for (const n of enOrden().filter((o) => o.id.startsWith('clasico-'))) {
    // En nave no se cae nadie: el borde de abajo frena.
    if (n.mapa[n.mapa.length - 1].includes('.') && !n.reglas?.naves) assert.strictEqual(n.reglas?.reaparecer, 'piso', n.id);
  }
});
prueba('la velocidad propia de una plataforma y de un ascensor va pareja', () => {
  const n = mini(['..........L.G', '.............', '.P...........', '#########BB##', '#########..##', '#########..##', '#############'], { B: { tipo: 'ascensor', carga: 1, sube: 2, baja: true, vel: 0.5 } } as never);
  const m = new Mundo(n, [1, 2]), a = m.ascensores[0], j = m.jugadores[0];
  j.x = a.x + 4; j.y = a.y - j.h;
  correr(m, 10, nada);
  const antes = a.y;
  correr(m, 20, nada);
  assert(Math.abs(a.y - antes - 10) <= 1, `bajó ${a.y - antes} en 20 pasos`);
});
prueba('en nave se vuela para los cuatro lados, nada cae y los bordes frenan', () => {
  const n = mini(['.........LG', '...........', '...........', '....P......', '...........', '...........'], {}, { naves: true });
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]), [j, q] = m.jugadores, y = j.y;
  correr(m, 60, nada);
  assert.strictEqual(j.y, y, 'quieta, no cae');
  correr(m, 300, (_m, _j, i) => (i ? BAJAR : SALTAR));
  assert.strictEqual(j.y, 0, 'frena arriba');
  assert.strictEqual(q.y + q.h, m.alto, 'y abajo');
  assert.strictEqual(m.fase, 'jugando');
  const x = q.x;
  correr(m, 20, (_m, _j, i) => (i ? DER : 0));
  assert.strictEqual(q.x, x + 20);
});
prueba('en nave, tocar una pared roja hace empezar de nuevo a todos', () => {
  const m = new Mundo(mini(['..........LG', '......+.....', 'P.....+.....', '......+.....', '............'], {}, { naves: true }), [1, 2]);
  correr(m, 200, (_m, _j, i) => (i ? DER : 0));
  assert.notStrictEqual(m.fase, 'jugando');
});
prueba('el escudo de frente tapa el rayo acostado, y el de arriba, los que bajan', () => {
  const largo = ['#................#', '#................#', '#P............L.G#'];
  const jugar = (mapa: string[], objetos: object, escudos: { frente: number; arriba: number }) => {
    const n = mini([...mapa, '##################'], objetos as never, { escudos });
    assert.deepStrictEqual(validar(n), []);
    // El último de la fila va adelante y lleva el primer escudo.
    const m = new Mundo(n, [1, 2]);
    correr(m, 120, (_m, _j, i) => (i ? DER : 0));
    return m.fase;
  };
  const baja = largo.map((f, i) => (i < 3 ? f.slice(0, 6) + 'tttt' + f.slice(10) : f)), t = { t: { tipo: 'rayo', cada: 1 } };
  assert.strictEqual(jugar(baja, t, { frente: 0, arriba: 1 }), 'jugando', 'el de arriba tapa los que bajan');
  assert.notStrictEqual(jugar(baja, t, { frente: 1, arriba: 0 }), 'jugando', 'el de frente, no');
  const acostado = [...largo.slice(0, 3), '#####rrrrrr#######'], r = { r: { tipo: 'rayo' } };
  assert.strictEqual(jugar(acostado, r, { frente: 1, arriba: 0 }), 'jugando', 'el de frente tapa el acostado');
  assert.notStrictEqual(jugar(acostado, r, { frente: 0, arriba: 1 }), 'jugando', 'el de arriba, no');
});
prueba('los cronómetros: cada uno frena el suyo, la suma tiene que entrar y si no vuelven a empezar', () => {
  const objetos = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((d) => [String(d), { tipo: 'cronometro', dueno: d }]));
  const n = mini(['..............LG', '................', '................', 'P..12345678.....', '################'], objetos as never, { cronometros: { desde: 10, margen: 0.8 } });
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]), [a, b] = m.jugadores, [ca, cb] = m.cronometros;
  assert.strictEqual(m.cronometros.length, 2, 'uno por cada uno que juega');
  const pisar = (j: typeof a, c: typeof ca) => { j.x = c.x + 2; j.y = c.y + c.h - j.h; };
  a.x = 13 * T; b.x = 12 * T;
  const casa = a.x;
  correr(m, 60, nada);
  pisar(a, cb); correr(m, 2, nada);
  assert(!cb.frenado, 'el de otro no se frena');
  pisar(a, ca); pisar(b, cb); correr(m, 2, nada);
  assert(m.tachado > 0 && !m.acertaron, 'frenados muy temprano, no entra');
  assert.strictEqual(m.fase, 'jugando', 'nadie pierde');
  correr(m, 140, nada);
  assert(Math.abs(a.x - casa) < 2 && Math.abs(b.x - 12 * T) < 2 && a.piso, 'cada uno vuelve de un salto a donde salió');
  assert(!m.tachado && ca.t > 9 * 60 && !ca.frenado, 'vuelven a empezar');
  while (ca.t > 20) correr(m, 1, nada);
  pisar(a, ca); pisar(b, cb); correr(m, 2, nada);
  assert(m.acertaron, `quedaron ${ca.t} y ${cb.t}`);
});
prueba('un cronómetro que llega a cero no vale: lo menos que se puede dejar es un paso', () => {
  const n = mini(['..............LG', '................', '................', 'P..12345678.....', '################'], Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((d) => [String(d), { tipo: 'cronometro', dueno: d }])) as never, { cronometros: { desde: 5, margen: 0.8 } });
  for (const queda of [0, 1]) {
    const m = new Mundo(n, [1, 2]);
    m.jugadores.forEach((j, i) => { j.x = (13 - i) * T; });
    while (m.cronometros[0].t > queda + 1) correr(m, 1, nada);
    m.jugadores.forEach((j, i) => { const c = m.cronometros[i]; Object.assign(j, { x: c.x + 2, y: c.y + c.h - j.h, piso: true }); });
    correr(m, 1, nada);
    assert.strictEqual(!!m.acertaron, queda === 1, `pisados con ${queda}`);
  }
});
prueba('los botones de tamaño estiran de a poco a quien los pisa, con quien lleve encima', () => {
  const n = mini(['..............LG', '................', '................', '................', '................', 'P....a...b......', '################'], { a: { tipo: 'medida', a: 'mas' }, b: { tipo: 'medida', a: 'menos' } } as never);
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]), [a, b] = m.jugadores, piso = a.y + a.h;
  a.x = 5 * T + 2; b.x = a.x; b.y = a.y - b.h;
  correr(m, 50, nada);
  assert(a.h > 14 && a.h < 30, `de a poco: ${a.h}`);
  correr(m, 400, nada);
  assert(a.h > 3 * T - 1 && a.w > 2 * T, `hasta ${a.h}`);
  assert.strictEqual(a.y + a.h, piso, 'crece para arriba');
  assert.strictEqual(b.y + b.h, a.y, 'levanta al que lleva');
  assert.strictEqual(b.h, 14, 'que no cambia');
  b.x = 9 * T + 2; b.y = piso - b.h;
  correr(m, 400, nada);
  assert(b.h < T / 2 && b.y + b.h === piso, `hasta ${b.h}`);
});
prueba('cada botón de tamaño es de uno solo, los dos andan a la vez y lo que se dibuja cambia parejo', () => {
  const n = mini(['..............LG', '................', '................', 'P....a...b......', '################'], { a: { tipo: 'medida', a: 'mas' }, b: { tipo: 'medida', a: 'menos' } } as never);
  const m = new Mundo(n, [1, 2, 3]), [a, b, c] = m.jugadores;
  a.x = 5 * T - 6; c.x = 9 * T + 2; b.x = 12 * T;
  correr(m, 5, nada);
  b.x = 5 * T + 7;
  let antes = m.foto().js[0];
  for (let t = 0; t < 40; t++) {
    correr(m, 1, nada);
    const q = m.foto().js[0];
    assert(q.h - antes.h > 0.1 && q.h - antes.h < 0.3, `paso de ${q.h - antes.h}`);
    assert(Math.abs(q.y + q.h - antes.y - antes.h) < 0.02, 'sin despegar los pies');
    assert(Math.abs(q.x + q.w / 2 - antes.x - antes.w / 2) < 0.2, 'sin sacudirse');
    antes = q;
  }
  assert(a.h > 20 && b.h === 14, 'el segundo ni lo activa ni suma');
  assert(c.h < 8, 'y el otro botón sirve a la vez');
  assert.deepStrictEqual(m.foto().medidas!.map((q) => q.de), [a.id, c.id]);
  a.x = 13 * T;
  correr(m, 10, nada);
  assert(b.h > 14, 'al bajarse queda para el que sigue');
});
prueba('de mano en mano: cada salto gasta uno y pasa el personaje, también en el aire, y el piso los devuelve', () => {
  const n = mini(['.........LG', '...........', '...........', '...........', 'P..........', '###########'], {}, { compartido: true, relevo: { saltos: 2 } } as never);
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2, 3]), j = m.jugadores[0], paso = (id: number, b: number) => m.paso(new Map([[id, b]]));
  correr(m, 5, nada);
  assert.strictEqual(m.jugadores.length, 1);
  assert.deepStrictEqual([m.relevo!.de, m.relevo!.quedan], [0, 2]);
  for (let t = 0; t < 5; t++) paso(2, DER | SALTAR);
  assert(j.piso && m.relevo!.quedan === 2, 'quien no lo tiene no hace nada');
  const x = j.x; paso(1, DER); assert(j.x > x, 'quien lo tiene camina');
  paso(1, SALTAR);
  assert.deepStrictEqual([m.relevo!.de, m.relevo!.quedan], [1, 1]);
  for (let t = 0; t < 6; t++) paso(1, SALTAR);
  assert.strictEqual(m.relevo!.quedan, 1, 'el que ya saltó no vuelve a saltar');
  paso(2, 0); paso(2, SALTAR);
  assert.deepStrictEqual([m.relevo!.de, m.relevo!.quedan], [2, 0]);
  paso(3, 0); paso(3, SALTAR);
  assert.strictEqual(m.relevo!.quedan, 0, 'sin saltos no se salta');
  correr(m, 200, nada);
  assert.deepStrictEqual([j.piso, m.relevo!.de, m.relevo!.quedan], [true, 2, 2], 'en el piso se recarga y sigue el mismo');
});
prueba('de mano en mano: los botones suben los saltos', () => {
  const n = mini(['.........LG', '...........', '...........', '...........', 'P.a........', '###########'], { a: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'fijo' } } as never, { compartido: true, relevo: { saltos: 2, suben: { a: 5 } } } as never);
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]);
  for (let t = 0; t < 60; t++) m.paso(new Map([[1, DER]]));
  assert.strictEqual(m.relevo!.quedan, 5);
});
prueba('con "siempre", quien toca púas vuelve sin reiniciar el nivel', () => {
  const n = mini(['.........LG', '...........', '...........', '...........', 'P..........', '###^^######', '###########'], {}, { reaparecer: 'siempre' } as never);
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]), q = m.jugadores[1];
  for (let t = 0; t < 400 && !q.muerto; t++) m.paso(new Map([[2, DER]]));
  assert(q.muerto > 0);
  correr(m, 70, nada);
  assert(!q.muerto && m.fase === 'jugando');
});
prueba('con la regla mece, saltar con gente colgada cuesta más cuantos más cuelgan', () => {
  const alto = (cuelgan: number) => {
    const m = new Mundo(mini(['P.................LG', ...Array(5).fill('....................'), '....------------....', ...Array(16).fill('....................')], {} as never, { cuerda: 3.5, mece: true } as never), [1, 2, 3, 4]), js = m.jugadores;
    js.forEach((j, i) => Object.assign(j, i < cuelgan ? { x: 8 * T, y: 6 * T + (cuelgan - i) * 3.4 * T, piso: false } : { x: 8 * T + (i - cuelgan) * 20, y: 6 * T - j.h }));
    correr(m, 200, nada);
    const j = js[cuelgan], y = j.y;
    let min = y;
    for (let t = 0; t < 60; t++) { correr(m, 1, (_m, k) => (k === j ? SALTAR : 0)); min = Math.min(min, j.y); }
    return y - min;
  };
  const [cero, uno, dos] = [0, 1, 2].map(alto);
  assert(cero > uno + 3 && uno > dos, `${cero}, ${uno}, ${dos}`);
});
prueba('con puesto, cada inicio es el lugar de uno de la fila, y los demás salen de P', () => {
  const n = mini(['............LG', '.a..........b.', '..............', 'P.............', '##############'], { a: { tipo: 'inicio', puesto: 2 }, b: { tipo: 'inicio', puesto: 3 } } as never);
  assert.deepStrictEqual(validar(n), []);
  const [p, q, r, s] = new Mundo(n, [1, 2, 3, 4]).jugadores;
  assert.deepStrictEqual([q.x, r.x], [T + 2, 12 * T + 2]);
  assert(q.y < 2 * T && r.y < 2 * T && p.y > 3 * T && s.y === p.y);
  assert(validar({ ...n, objetos: { ...n.objetos, a: { tipo: 'inicio', puesto: 9 } } } as never).length > 0);
});
prueba('en las colecciones el grupo se separa hasta el borde de la pantalla; en la campaña, un poco menos', () => {
  const lejos = (coleccion?: string) => {
    const m = new Mundo({ ...mini(['P' + '.'.repeat(60) + 'LG', '#'.repeat(63)]), coleccion } as never, [1, 2]), [j, q] = m.jugadores;
    correr(m, 600, (_m, k) => (k === q ? DER : 0));
    return q.x + q.w - j.x;
  };
  assert(lejos('clasicos') > lejos() && lejos('clasicos') <= 384, `${lejos('clasicos')} y ${lejos()}`);
});
prueba('en las colecciones, quien vuelve del cielo cae derecho hasta hacer pie', () => {
  const mapa = ['..............LG', '................', '................', '................', 'P...............', '####..##########'];
  const m = new Mundo({ ...mini(mapa, {} as never, { reaparecer: 'piso' } as never), coleccion: 'clasicos' } as never, [1, 2]), j = m.jugadores[1];
  Object.assign(j, { x: 4 * T + 8, y: 5 * T, piso: false });
  for (let t = 0; t < 400 && !j.baja; t++) correr(m, 1, nada);
  assert(j.baja, 'vuelve');
  const x = j.x;
  while (j.baja && m.tick < 2000) { correr(m, 1, (_m, k) => (k === j ? DER : 0)); if (!j.piso) assert.strictEqual(j.x, x, 'se movió en el aire'); }
  correr(m, 20, (_m, k) => (k === j ? DER : 0));
  assert(j.x > x, 'en el piso ya camina');
});

// ---------- Tablero con bocas ----------
const pozo = (cuantos: number) => new Mundo(enOrden().find((n) => n.id === 'clasico-8-1')!, Array.from({ length: cuantos }, (_, i) => i + 1));
const caen = (m: Mundo) => m.encastre!.turnos.filter((t) => t.pieza).map((t) => t.id);

prueba('el tablero con bocas mide lo mismo con cualquier cantidad, y con más de cuatro entran por tandas', () => {
  for (const n of [2, 4, 5, 8]) { const e = pozo(n).encastre!; assert.deepStrictEqual([e.w, e.h], [15, 18]); }
  assert.deepStrictEqual(caen(pozo(3)), [1, 2, 3]);
  for (const [n, tandas] of [[8, [[1, 2, 3, 4], [5, 6, 7, 8], [1, 2, 3, 4]]], [5, [[1, 2, 3, 4], [1, 2, 3, 5], [1, 2, 4, 5]]]] as [number, number[][]][]) {
    const m = pozo(n), vistas = [caen(m)];
    let vacio = false;
    for (let t = 0; t < 1500 && vistas.length < 3; t++) {
      m.paso(new Map(m.jugadores.map((j) => [j.id, BAJAR])));
      const hay = caen(m);
      if (!hay.length) vacio = true; else if (vacio) { vistas.push(hay); vacio = false; }
    }
    assert.deepStrictEqual(vistas, tandas, `con ${n}`);
  }
});
prueba('con bocas, las piezas no pasan de una a otra hasta salir, y taparlas reinicia', () => {
  const m = pozo(4), p = m.encastre!.turnos[0].pieza!, x = p.x;
  for (let t = 0; t < 40; t++) m.paso(new Map([[1, t % 2 ? DER : 0]]));
  assert(p.x - x <= 1 && p.y < 4, `se corrió ${p.x - x}`);
  const baja = pozo(4);
  for (let t = 0; t < 6000 && baja.fase === 'jugando'; t++) baja.paso(new Map(baja.jugadores.map((j) => [j.id, BAJAR])));
  assert.strictEqual(baja.fase, 'derrota');
});
prueba('con bocas, al llegar a la meta se abre el portal y no antes', () => {
  const m = pozo(2);
  m.encastre!.filas = 9;
  correr(m, 5, nada);
  assert(!m.abierto);
  m.encastre!.filas = 10;
  correr(m, 5, nada);
  assert(m.abierto && m.fase === 'jugando');
});

// ---------- Pelotas que se devuelven con la cabeza ----------
const fronton = (tipo: object = {}) => mini(['...........', '.aaaaaaaaa.', '...........', '...........', '...........', '.....(..L..', '...........', 'P.........G', '###########'], { a: { tipo: 'ladrillo', ...tipo } } as never, { fronton: { vel: 6 } } as never);
/** Pone al primero tocando la pelota, corrido `dx` y `dy` del lugar de cabecearla justo, viniendo a `vy`. */
const golpear = (m: Mundo, dx: number, vy = -1, dy = 0) => { const p = m.pelotas[0]; Object.assign(m.jugadores[0], { x: p.x + 5 - 6 - dx, y: p.y + 9 + dy, vy, piso: false }); correr(m, 1, nada); return p; };
const rapidez = (p: { vx: number; vy: number }) => Math.hypot(p.vx, p.vy);

prueba('la pelota espera quieta y sale según con qué parte se le pega: cabeza, costado o pies', () => {
  assert.deepStrictEqual(validar(fronton()), []);
  const quieta = new Mundo(fronton(), [1, 2]), { x, y } = quieta.pelotas[0], nuevo = () => new Mundo(fronton(), [1, 2]);
  correr(quieta, 120, nada);
  assert.deepStrictEqual([quieta.pelotas[0].x, quieta.pelotas[0].y], [x, y]);
  const poco = golpear(nuevo(), 2), mucho = golpear(nuevo(), 8), izq = golpear(nuevo(), -8);
  assert(poco.vy < 0 && mucho.vy < 0 && poco.vx > 0 && mucho.vx > poco.vx && izq.vx < 0);
  // De costado, casi acostada, para el lado contrario a quien le pega.
  for (const s of [1, -1]) { const p = golpear(nuevo(), 10 * s, -2, -11); assert(p.vx * s > 0 && Math.abs(p.vx) > 3 * Math.abs(p.vy) && p.vy < 0); }
  assert(golpear(nuevo(), 2, 2, -22).vy > 0, 'desde arriba, para abajo');
});
prueba('la pelota sale más rápida cuanto más rápido le pegan, y nunca más lenta que lo del nivel', () => {
  const base = 6 * T / 60, v = (vy: number) => rapidez(golpear(new Mundo(fronton(), [1, 2]), 1, vy));
  assert(v(-0.5) > base && v(-1.5) > v(-0.5) + 0.3 && v(-2.9) > v(-1.5) + 0.3);
  // Cayéndole a quien está quieto, vuelve a la del nivel.
  const m = new Mundo(fronton(), [1, 2]), p = m.pelotas[0], j = m.jugadores[0];
  Object.assign(p, { x: j.x + 3, y: j.y - 12, vx: 0, vy: 3 });
  correr(m, 3, nada);
  assert(p.vy < 0 && Math.abs(rapidez(p) - base) < 1e-9);
});
prueba('a la pelota recién golpeada se le puede volver a pegar, aunque esté subiendo', () => {
  const m = new Mundo(fronton(), [1, 2]), p = golpear(m, 1), [, otro] = m.jugadores;
  assert(p.vy < 0);
  Object.assign(m.jugadores[0], { x: 0 });
  Object.assign(otro, { x: p.x - 1, y: p.y - 12, vy: 0.5, piso: false });
  correr(m, 1, nada);
  assert(p.vy > 0 && p.de === otro.id && p.toques === 2);
});
prueba('en los niveles con pelotas, los cuatro primeros salen justo debajo de una y los demás repartidos', () => {
  for (const id of ['clasico-8-2', 'clasico-8-4']) for (const n of [2, 4, 8]) {
    const m = new Mundo(enOrden().find((q) => q.id === id)!, Array.from({ length: n }, (_, i) => i + 1)), medios = m.pelotas.map((p) => p.x + 5);
    const con = m.jugadores.slice(0, 4).map((j) => medios.findIndex((x) => Math.abs(x - j.x - 6) <= 1));
    assert(con.every((i) => i >= 0) && new Set(con).size === con.length, `${id} con ${n}`);
    const xs = m.jugadores.map((j) => j.x).sort((a, b) => a - b);
    assert(xs.every((x, i) => !i || x - xs[i - 1] >= 12), 'nadie encimado');
  }
});
prueba('la pelota rompe de a un ladrillo, se pierde en el piso y sin ninguna se reinicia', () => {
  const m = new Mundo(fronton(), [1, 2]), antes = m.ladrillos.length;
  golpear(m, 2);
  Object.assign(m.jugadores[0], { x: 0, y: 5 * T });
  for (let t = 0; t < 600 && m.ladrillos.length === antes; t++) correr(m, 1, nada);
  assert.strictEqual(m.ladrillos.length, antes - 1);
  for (let t = 0; t < 900 && m.fase === 'jugando'; t++) { m.jugadores.forEach((j) => { j.x = 0; }); correr(m, 1, nada); }
  assert.strictEqual(m.fase, 'derrota');
});
prueba('el ladrillo que apura acelera todas las pelotas, y rotos todos aparece la lámpara', () => {
  const m = new Mundo(fronton({ apura: true }), [1, 2]);
  m.ladrillos = m.ladrillos.slice(4, 6);
  const p = golpear(m, 1), v = Math.hypot(p.vx, p.vy);
  assert(m.foto().farol.oculto, 'con ladrillos no se ve');
  Object.assign(m.jugadores[0], { x: 0, y: 5 * T });
  for (let t = 0; t < 300 && m.ladrillos.length === 2; t++) correr(m, 1, nada);
  assert(Math.abs(Math.hypot(p.vx, p.vy) / v - 1.25) < 1e-9);
  m.ladrillos = m.ladrillos.slice(0, 1);
  Object.assign(p, { x: m.ladrillos[0].x + 3, y: m.ladrillos[0].y + 20, vx: 0, vy: -2 });
  correr(m, 20, nada);
  assert(!m.ladrillos.length && !m.pelotas.length && !m.foto().farol.oculto && m.fase === 'jugando');
});
prueba('lo que no va con las pelotas de cabeza se rechaza', () => {
  assert(validar({ ...fronton(), reglas: { fronton: { vel: 40 } } } as never).length > 0);
  assert(validar({ ...fronton({ apura: true }), reglas: {} } as never).length > 0, 'apura pide la regla');
  assert(validar(fronton({ color: 'gris' })).length > 0);
});
