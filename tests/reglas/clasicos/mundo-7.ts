// "Clásicos", mundo 7: lo que se le pide a sus niveles y a las mecánicas que estrena.
import assert from 'assert';
import { DER, IZQ, Mundo, SALTAR } from '../../../game/src/sim/mundo';
import { DORMIDO, LADRON_ESPERA } from '../../../game/src/sim/constantes';
import { luzDe } from '../../../game/src/sim/nivel';
import { asomo } from '../../../game/src/sim/sistemas/plantas';
import { nada } from '../../bots';
import { mini } from '../../escenas';
import { correr, enOrden, prueba, validar, viaja } from '../../marco';
import { jugar } from '../../personas';
import { MUNDO_7 } from '../../personas-clasicos/mundo-7';
import { deciden } from './comun';

const nivel = (id: string) => enOrden().find((n) => n.id === id)!;
const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
/** Aprietan `teclas` los primeros `cuantos`, hasta que pase algo o `limite` pasos. */
function andan(m: Mundo, cuantos: number, limite: number, teclas = DER, hasta: (m: Mundo) => boolean = () => false): number {
  let t = 0;
  for (; t < limite && m.fase === 'jugando' && !hasta(m); t++) m.paso(new Map(ids(cuantos).map((i) => [i, teclas])));
  return t;
}
const muertos = (m: Mundo) => m.jugadores.filter((j) => j.muerto).map((j) => j.id);

deciden(MUNDO_7, () => ({ bots: [1, 3], intentos: 2 }));
for (const id of MUNDO_7.esperan) prueba(`en ${id} los bots no arrancan hasta que se mueve la persona`, () => {
  for (const b of [1, 3, 7]) {
    let antes = 0, despues = 0;
    jugar(nivel(id), id, (m) => (m.tick < 300 ? 0 : DER), 1, b, 1, 420, 0, (m, teclas, paso) => { if (paso >= 0 && [...teclas].some(([i, t]) => i > 1 && t)) { if (m.tick < 300) antes++; else despues++; } });
    assert(!antes && despues, `con ${b}, antes ${antes} y después ${despues}`);
  }
});

// ---------- 7-1: el que duerme ----------
prueba('el ruido se junta entre todos, avisa en rojo antes de despertarse y baja quietos', () => {
  const rojoCon = (n: number) => { const m = new Mundo(nivel('clasico-7-1'), ids(8)); correr(m, 30, nada); return andan(m, n, 600, DER, (q) => q.dormido!.rojo > 0); };
  const dos = rojoCon(2), ocho = rojoCon(8);
  assert(rojoCon(1) > dos && dos > ocho, 'cuantos más se mueven, antes');
  const m = new Mundo(nivel('clasico-7-1'), [1, 2]);
  correr(m, 30, nada);
  andan(m, 2, 600, DER, (q) => q.dormido!.rojo > 0);
  assert.strictEqual(m.fase, 'jugando');
  viaja(m);
  correr(m, 240, nada);
  assert.strictEqual(m.fase, 'jugando', 'si frenan con el rojo no pasa nada');
  assert.strictEqual(m.dormido!.ruido, 0);
});
prueba('despierto se lanza sobre el más cercano y lo alcanza en menos de un segundo, aunque corra o se quede quieto', () => {
  for (const [n, teclas] of [[2, DER], [3, 0]]) {
    const m = new Mundo(nivel('clasico-7-1'), ids(n));
    correr(m, 30, nada);
    andan(m, 2, 900, DER, (q) => q.dormido!.despierto);
    assert.strictEqual(m.fase, 'jugando', 'despertarlo no alcanza para perder: tiene que llegar');
    viaja(m);
    const tarda = andan(m, n, 60, teclas);
    assert.strictEqual(m.fase, 'derrota');
    assert(tarda < 60 && muertos(m).length >= 1);
  }
});
prueba('del que se despertó solo se salva quien ya estaba junto al portal y entra', () => {
  const llega = (lejos: number) => {
    const m = new Mundo(nivel('clasico-7-1'), [1, 2]), [a, b] = m.jugadores;
    correr(m, 30, nada);
    m.abierto = true; a.dentro = true;
    b.x = m.portal.x + 2 - lejos;
    m.dormido!.despierto = true;
    andan(m, 2, 60, DER, (q) => q.jugadores[1].dentro || q.jugadores[1].x >= q.portal.x);
    for (let i = 0; i < 60 && m.fase === 'jugando'; i++) correr(m, 1, () => (i % 2 ? SALTAR : 0));
    return m.fase;
  };
  assert.deepStrictEqual([llega(0), llega(4 * 16)], ['victoria', 'derrota']);
});

prueba('caminando de a poquito no titila: se queda rojo un rato antes de volver a violeta', () => {
  const m = new Mundo(nivel('clasico-7-1'), [1, 2]), e = () => m.foto().dormido!.e;
  correr(m, 30, nada);
  andan(m, 2, 600, DER, () => e() === 1);
  let cambios = 0, cruza = 0, antes = e(), rojo = !!m.dormido!.rojo;
  for (let t = 0; t < 300; t++) {
    correr(m, 1, () => (m.dormido!.ruido < m.dormido!.aguanta * DORMIDO.aviso ? DER : 0));
    if (e() !== antes) cambios++;
    if (!!m.dormido!.rojo !== rojo) cruza++;
    antes = e(); rojo = !!m.dormido!.rojo;
  }
  assert(cruza > 10, `cruza la raya ${cruza} veces`);
  assert.strictEqual(cambios, 0);
  let tarda = 0;
  while (m.dormido!.rojo) correr(m, 1, nada);
  for (; e() === 1; tarda++) correr(m, 1, nada);
  assert(Math.abs(tarda - DORMIDO.tarda) <= 1, `tarda ${tarda}`);
});

// ---------- 7-2: las luces ----------
prueba('las luces de 7-2: la primera azul dura 10 segundos, después 13 y 7, con aviso de 3', () => {
  const s = nivel('clasico-7-2').reglas!.semaforo!;
  assert.deepStrictEqual([0, 599, 600, 1019, 1020, 1799, 1800].map((t) => luzDe(s, t).rojo), [false, false, true, true, false, false, true]);
  const m = new Mundo(nivel('clasico-7-2'), [1, 2]), senal = () => m.foto().senal;
  correr(m, 410, nada);
  assert.strictEqual(senal(), 0);
  correr(m, 20, nada);
  assert.strictEqual(senal(), 1);
  // Sin `aviso` ni `primero`, como siempre.
  assert.deepStrictEqual([119, 120, 180].map((t) => luzDe({ verde: 2, rojo: 1 }, t).rojo), [false, true, false]);
});
prueba('moverse con la roja de 7-2 reinicia y la muerte es solo de quien se movió', () => {
  const m = new Mundo(nivel('clasico-7-2'), [1, 2, 3]);
  // Sin el bicho, que llega caminando hasta el inicio.
  m.bichos = [];
  correr(m, 670, nada);
  assert.strictEqual(m.fase, 'jugando', 'quietos no pasa nada');
  andan(m, 1, 30);
  assert.strictEqual(m.fase, 'derrota');
  assert.deepStrictEqual(muertos(m), [1]);
});

prueba('con la roja de 7-2 también pierde quien rebota o va llevado sin tocar nada', () => {
  const m = new Mundo(nivel('clasico-7-2'), [1, 2]), hongo = m.resortes[0];
  m.bichos = [];
  Object.assign(m.jugadores[0], { x: hongo.x + 16, y: hongo.y - 30 });
  correr(m, 700, nada);
  assert.strictEqual(m.fase, 'derrota');
  assert.deepStrictEqual(muertos(m), [1]);
});

// ---------- 7-3: el ladrón y la planta ----------
prueba('el ladrón arranca apagado, después va por ellos y se frena solo mientras lo miran', () => {
  const m = new Mundo(nivel('clasico-7-3'), [1, 2]), f = m.fantasmas[0], x = f.x, y = f.y, donde = () => [f.x, f.y];
  correr(m, LADRON_ESPERA - 1, nada);
  assert.deepStrictEqual([donde(), m.foto().fantasmas[0].quieto], [[x, y], true]);
  correr(m, 10, nada);
  assert(f.y > y + 10 && !f.quieto, 'se mueve aunque nadie toque nada');
  correr(m, 1, () => IZQ);
  const antes = donde();
  correr(m, 30, nada);
  assert.deepStrictEqual([donde(), f.quieto], [antes, true]);
});
prueba('con la persona quieta, los bots dejan que el ladrón se acerque antes de mirarlo', () => {
  let menos = 999, y = 0;
  jugar(nivel('clasico-7-3'), 'clasico-7-3', () => 0, 1, 3, 1, 600, 2, (m) => { const f = m.fantasmas[0]; y ||= f.y; menos = Math.min(menos, 999 - (f.y - y)); });
  assert(999 - menos > 48);
});
prueba('el ladrón se lleva la lámpara colgando y la suelta cuando alguien la agarra', () => {
  const con = (reglas: object) => {
    const m = new Mundo(mini(['...............', '........?......', '...............', '........L......', '...............', 'P............G.', '###############'], {}, reglas as never), [1, 2]);
    for (let t = 0; t < 400 && m.fase === 'jugando' && !m.ladron; t++) { for (const j of m.jugadores) j.dir = -1; m.paso(new Map()); }
    return m;
  };
  assert.strictEqual(con({}).ladron, null, 'sin la regla no la toca');
  const m = con({ ladron: true });
  assert(m.ladron, 'se la llevó');
  viaja(m);
  assert.strictEqual(m.farol.y, m.ladron!.y + m.ladron!.h + 12);
  Object.assign(m.jugadores[0], { x: m.farol.x, y: m.farol.y });
  correr(m, 1, nada);
  assert.strictEqual(m.farol.de, 1);
  correr(m, 1, nada);
  assert.strictEqual(m.ladron, null);
});
prueba('la planta lastima solo cuando asoma', () => {
  const m = new Mundo(nivel('clasico-7-3'), [1, 2]), p = m.plantas[0], j = m.jugadores[0];
  assert(Math.max(p.dentro, p.fuera) > 60);
  const pasa = (tick: number) => {
    const w = new Mundo(nivel('clasico-7-3'), [1, 2]);
    w.fantasmas = [];
    w.tick = tick;
    Object.assign(w.jugadores[0], { x: p.x + p.w / 2 - j.w / 2, y: p.y + p.h - j.h });
    correr(w, 1, nada);
    return w.jugadores[0].muerto > 0;
  };
  assert.strictEqual(asomo(p, 10), 0);
  assert.strictEqual(asomo(p, p.dentro + 60), 1);
  assert.deepStrictEqual([pasa(10), pasa(p.dentro + 60)], [false, true]);
});

// ---------- 7-4: la barra ----------
prueba('la barra con recarga baja por cada uno que se mueve, y se llena con todos quietos', () => {
  const vacia = (n: number, cuantos: number) => { const m = new Mundo(nivel('clasico-7-4'), ids(n)); correr(m, 30, nada); return [andan(m, cuantos, 600), muertos(m).length, m.fase]; };
  for (const [n, c, pasos] of [[2, 1, 228], [2, 2, 114], [8, 1, 228], [8, 8, 29]]) assert.deepStrictEqual(vacia(n, c), [pasos, c, 'derrota'], `${c} de ${n}`);
  const m = new Mundo(nivel('clasico-7-4'), [1, 2]);
  correr(m, 30, nada);
  andan(m, 1, 200);
  assert(m.foto().energia < 0.15);
  correr(m, 105, nada);
  assert.strictEqual(m.foto().energia, 1);
});
prueba('en 7-4 los que van uno arriba de otro gastan como uno solo', () => {
  const gasta = (altos: number[], teclas: number[], pasos = 12) => {
    const m = new Mundo(nivel('clasico-7-4'), ids(3)), [a, b, c] = m.jugadores;
    correr(m, 30, nada);
    [a, b, c].forEach((j, i) => { j.x = a.x + (altos[i] ? 0 : i * 40); j.y -= altos[i] * j.h; });
    correr(m, 2, nada);
    m.gasto = 0;
    correr(m, pasos, (_m, j) => teclas[j.id - 1]);
    return m.gasto / pasos;
  };
  const torre = [0, 1, 2], sueltos = [0, 0, 0];
  assert.deepStrictEqual([[DER, 0, 0], [DER, DER, 0], [DER, DER, DER]].map((k) => gasta(sueltos, k)), [1, 2, 3]);
  assert.deepStrictEqual([[DER, 0, 0], [0, 0, DER], [DER, DER, DER]].map((k) => gasta(torre, k, 4)), [1, 1, 1]);
  assert.strictEqual(gasta([0, 1, 0], [DER, DER, DER], 4), 2, 'una torre de dos y uno suelto');
});
prueba('dos bichos que chocan en 7-4 se dan vuelta los dos y nunca se atraviesan', () => {
  const m = new Mundo(nivel('clasico-7-4'), [1, 2]);
  const [a, b] = [...m.bichos].sort((p, q) => p.x - q.x);
  let choques = 0;
  a.dir = 1; b.dir = -1;
  for (let i = 0; i < 1800; i++) {
    const [da, db] = [a.dir, b.dir];
    correr(m, 1, nada);
    assert(a.x + a.w <= b.x, 'no se pisan');
    if (da > 0 && db < 0 && a.dir < 0 && b.dir > 0) choques++;
  }
  assert(choques > 2);
});

prueba('lo nuevo del mundo 7 se revisa al cargar el nivel', () => {
  const mapa = ['.............LG', '...............', '...............', 'P..............', '###############'];
  const mal = (reglas: object, objetos: object = {}, m = mapa) => validar(mini(m, objetos as never, reglas as never)).join(' ');
  assert(/recarga necesita energia/.test(mal({ recarga: 2 })));
  assert(/ladron necesita/.test(mal({ ladron: true })));
  assert(/primero no pasa de verde/.test(mal({ semaforo: { verde: 5, rojo: 3, primero: 6 } })));
  const con = ['.............LG', '...............', '........D......', 'P..............', '###############'];
  assert(/necesita aguanta y calma/.test(mal({}, { D: { tipo: 'dormido', aguanta: 0, calma: 1 } }, con)));
  assert(/necesita fuera y dentro/.test(mal({}, { D: { tipo: 'planta', fuera: 0.2, dentro: 2 } }, con)));
});

prueba('con `pesa`, saltar debajo de quien está al borde de una plataforma no lo levanta', () => {
  const sube = (corre: number, reglas: object) => {
    const m = new Mundo(mini(['...........LG', '............', '............', '............', '####........', 'P...........', '############'], {}, reglas as never), [1, 2]), [a, b] = m.jugadores;
    // El de arriba asoma con el borde del cuerpo, y el otro salta pegado a la pared.
    const y = 4 * 16 - a.h;
    Object.assign(a, { x: 4 * 16 - a.w + corre, y, vy: 0 });
    Object.assign(b, { x: 4 * 16, y: 6 * 16 - b.h, vy: 0 });
    correr(m, 1, nada);
    let alto = y, llega = b.y;
    for (let t = 0; t < 60; t++) { m.paso(new Map([[2, SALTAR]])); alto = Math.min(alto, a.y); llega = Math.min(llega, b.y); }
    assert(llega < y + a.h + 4, `llega a tocarlo: ${llega}`);
    return y - alto;
  };
  assert.strictEqual(sube(8, { pesa: true }), 0);
  assert(sube(8, {}) > 0, 'sin la regla lo levanta, como siempre');
});
