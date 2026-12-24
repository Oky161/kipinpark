// Logros: lo que mira en las fotos, lo que guarda y cuándo se cumple cada uno.
import assert from 'assert';
import { Cuenta, Suceso } from '../../game/src/cliente/logros/cuenta';
import { FORMATO, Guardado, leer, sumar } from '../../game/src/cliente/logros/datos';
import { avances, Datos, nuevos, ordenados } from '../../game/src/cliente/logros/evaluar';
import { LOGROS } from '../../game/src/cliente/logros/lista';
import { DER, Foto, IZQ, jefeDe, Mundo, Nivel, SALTAR, T } from '../../game/src/sim/mundo';
import { Bot, encima, hacia, montar, nada } from '../bots';
import { completar } from '../completar';
import { mini, subidos, techo } from '../escenas';
import { correr, enOrden, prueba } from '../marco';
import { planes } from '../planes/indice';

const lista = enOrden(), campana = lista.filter((n) => !n.modo && !n.piloto), nivel = (id: string) => lista.find((n) => n.id === id)!;
const vacio = () => leer(null);
const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const nadaPaso: Suceso = { llevar: 0, techo: 0, torre: 0 };
const gano = (id: string, v: Partial<NonNullable<Suceso['victoria']>> = {}): Suceso =>
  ({ ...nadaPaso, victoria: { id, cuantos: 2, pasos: 1e6, limpio: false, juntos: false, semillas: 0, ...v } });
const datos = (d: Partial<Datos> = {}): Datos => ({ niveles: lista, ganados: new Set(), record: () => 0, guardado: vacio(), ...d });
const ver = (id: string, d: Partial<Datos>) => { const a = avances(datos(d)).find((x) => x.id === id)!; return a.hecho ? 'hecho' : a.va; };
const tras = (ss: Suceso[], niveles = lista): Guardado => ss.reduce((g, s) => sumar(g, s, niveles), vacio());

/** Pasa una partida por la cuenta de cada uno, con una de cada `cada` fotos, y devuelve lo que vio cada uno al terminar. */
function jugar(n: Nivel, cuantos: number, cada = 1): Suceso[] {
  const plan = (planes as Record<string, any>)[n.id], vistos: Suceso[] = [];
  const cuentas = ids(cuantos).map((yo) => { const c = new Cuenta(); c.empezar(n, yo, ids(cuantos)); return c; });
  completar(n, cuantos, plan, (m) => {
    if (m.tick % cada && m.fase === 'jugando') return;
    const f = m.foto();
    cuentas.forEach((c, i) => { const s = c.foto(f); if (s) { assert(!vistos[i], 'terminó dos veces'); vistos[i] = s; } });
  });
  return vistos;
}
/** Una cuenta sobre un mundo que se maneja a mano; `f`, qué hacen. */
function mirar(m: Mundo, yo: number, ticks: number, f: Bot, c = new Cuenta()): Cuenta {
  if (m.tick === 0 || !(c as any).nivel) c.empezar({ ...m.nivel, reglas: m.reglas }, yo, m.mandos.length ? m.mandos.map((x) => x.id) : m.jugadores.map((j) => j.id));
  for (let t = 0; t < ticks; t++) { correr(m, 1, f); c.foto(m.foto()); }
  return c;
}
/** Una foto armada a mano a partir de una de verdad. */
const base = (n = 2, de = nivel('01-un-hombro-amigo')) => new Mundo(de, ids(n)).foto();
const con = (f: Foto, x: Partial<Foto>): Foto => ({ ...f, ...x });
/** Cambia los personajes de una foto. */
const tukis = (f: Foto, cambia: (j: Foto['js'][number], i: number) => Partial<Foto['js'][number]>) => con(f, { js: f.js.map((j, i) => ({ ...j, ...cambia(j, i) })) });

prueba('logros: son 41, con id único, y los que nombran un nivel existen', () => {
  assert.strictEqual(LOGROS.length, 41);
  assert.strictEqual(new Set(LOGROS.map((l) => l.id)).size, 41);
  const mundos = new Set(campana.map((n) => n.mundo)), sin: string[] = [];
  for (const { id, meta, fuente: f } of LOGROS) {
    assert(meta === undefined ? f.de === 'ganados' : meta > 0, id);
    if (f.de === 'record') assert.strictEqual(nivel(f.id)?.modo, 'sinfin', id);
    if (f.de === 'nivel') { if (nivel(f.id)) assert(jefeDe(nivel(f.id)), id); else sin.push(id); }
    if ('mundo' in f && f.mundo && !mundos.has(f.mundo)) sin.push(id);
  }
  // Al revés: ningún mundo ni jefe se queda sin su logro.
  for (const m of mundos) assert(LOGROS.some((l) => l.fuente.de === 'ganados' && l.fuente.mundo === m), m);
  for (const n of campana.filter(jefeDe)) assert(LOGROS.some((l) => l.fuente.de === 'nivel' && l.fuente.id === n.id), n.id);
  assert.strictEqual(lista.filter((n) => n.modo === 'duelo').length, LOGROS.find((l) => l.id === 'duelo-probar')!.meta);
  return sin.length ? `(sin su nivel todavía: ${sin.join(', ')})` : '';
});
prueba('logros: de cero no hay ninguno, y con todo hecho están todos', () => {
  assert.deepStrictEqual(nuevos(datos()), []);
  // Dos niveles y dos mundos armados, por si todavía no están los de verdad.
  const falta = LOGROS.flatMap(({ fuente: f }) => (f.de === 'nivel' && !nivel(f.id) ? [{ ...nivel('70-el-rodador'), id: f.id, mundo: 'Otro' }]
    : f.de === 'ganados' && f.mundo && !campana.some((n) => n.mundo === f.mundo) ? [{ ...nivel('02-empujon'), id: `x-${f.mundo}`, mundo: f.mundo }] : []));
  const niveles = [...lista, ...falta], de = niveles.filter((n) => !n.modo), duelos = lista.filter((n) => n.modo === 'duelo');
  const g = tras([...de.map((n, i) => gano(n.id, { limpio: true, juntos: true, semillas: 4, pasos: 60, cuantos: 2 + i % 7 })),
    ...duelos.flatMap(({ id }) => [1, 2].map(() => ({ ...nadaPaso, duelo: { id, gano: true } }))), { llevar: 300, techo: 500, torre: 3 }], niveles);
  const d = { niveles, ganados: new Set(de.map((n) => n.id)), record: () => 99, guardado: g };
  // Los inventados no tienen tiempo, y alcanza con los de verdad.
  assert.deepStrictEqual(avances(d).filter((a) => !a.hecho).map((a) => a.id), []);
  assert.strictEqual(nuevos(d).length, 41);
  assert.deepStrictEqual(nuevos({ ...d, guardado: { ...g, hechos: LOGROS.map((l) => l.id) } }), [], 'no se consiguen dos veces');
});
prueba('logros: mundos, jefes, campaña y récords salen de lo que ya estaba guardado', () => {
  for (const { id, meta, fuente: f } of LOGROS) {
    if (f.de === 'record') {
      const con = (v: number) => ver(id, { record: (r) => (r === f.id ? v : 0) });
      assert.deepStrictEqual([con(0), con(meta! - 1), con(meta!), con(meta! + 9)], [0, meta! - 1, 'hecho', 'hecho'], id);
    }
    if (f.de === 'nivel' && nivel(f.id)) assert.deepStrictEqual([ver(id, { ganados: new Set(campana.map((n) => n.id).filter((x) => x !== f.id)) }), ver(id, { ganados: new Set([f.id]) })], [0, 'hecho'], id);
    if (f.de !== 'ganados') continue;
    const suyos = campana.filter((n) => !f.mundo || n.mundo === f.mundo).map((n) => n.id), hacen = meta ?? suyos.length;
    if (!suyos.length) { assert.strictEqual(ver(id, { ganados: new Set(campana.map((n) => n.id)) }), 0, id); continue; }
    assert.strictEqual(ver(id, { ganados: new Set(suyos.slice(0, hacen - 1)) }), hacen - 1, id);
    assert.strictEqual(ver(id, { ganados: new Set(suyos.slice(0, hacen)) }), 'hecho', id);
    // Los de otro mundo, los modos aparte y los que ya no existen no cuentan.
    const otros = [...(f.mundo ? campana.filter((n) => n.mundo !== f.mundo) : []), ...lista.filter((n) => n.modo)].map((n) => n.id);
    assert.strictEqual(ver(id, { ganados: new Set([...otros, 'nivel-borrado']) }), 0, id);
  }
});
prueba('logros: lo conseguido no se pierde aunque cambie la meta', () => {
  const g = { ...vacio(), hechos: ['campana-completa'] }, a = avances(datos({ guardado: g })).find((x) => x.id === 'campana-completa')!;
  assert.deepStrictEqual([a.hecho, a.va], [true, a.meta]);
  assert(!nuevos(datos({ guardado: g })).length);
});
prueba('logros: se muestran primero los más cercanos y al final los hechos', () => {
  const as = ordenados(avances(datos({ ganados: new Set(campana.slice(0, 9).map((n) => n.id)), record: (id) => (id === 'sinfin-1-columnas' ? 24 : 0) })));
  assert.deepStrictEqual(as.slice(0, 2).map((a) => a.id), ['record-columnas', 'campana-diez']);
  assert.strictEqual(as[40].id, 'mundo-primeros-pasos');
  assert(as.every((a) => !a.texto.includes('#')));
});

prueba('logros: lo guardado aguanta datos viejos, rotos y vacíos', () => {
  const limpio = vacio();
  for (const mal of [null, '', '{', 'null', '3', '"x"', '[]', '[1]', '{}', '{"formato":99}', '{"marcas":[],"hechos":{},"techo":"5","torre":null,"duelos":-4,"llevar":1e999}'])
    assert.deepStrictEqual(leer(mal), limpio, String(mal));
  // Lo sano se conserva aunque lo de al lado esté roto.
  const g = leer(JSON.stringify({ techo: 12.5, llevar: {}, hechos: ['a', 3, 'a', null, 'b'], marcas: { x: { m: 2, t: 100, n: 3, sobra: 1 }, y: { m: 7, t: 1, n: 2 }, z: null, w: { m: 0, t: 0, n: 2 } } }));
  assert.deepStrictEqual(g, { ...limpio, techo: 12.5, hechos: ['a', 'b'], marcas: { x: { m: 2, t: 100, n: 3 } } });
  assert.strictEqual(g.formato, FORMATO);
  const lleno = tras([gano('02-empujon', { limpio: true, juntos: true, semillas: 3, pasos: 500 }), { llevar: 1.239, techo: 2, torre: 1 }]);
  assert.deepStrictEqual(leer(JSON.stringify(lleno)), lleno, 'va y vuelve igual');
  assert.strictEqual(lleno.llevar, 1.24);
});
prueba('logros: repetir un nivel, un duelo o una cantidad no cuenta dos veces', () => {
  const id = '02-empujon', bien = { limpio: true, juntos: true, pasos: 60 }, g = tras([gano(id, bien), gano(id, bien)]);
  assert.deepStrictEqual([g.limpios, g.juntos, g.cantidades], [[id], [id], ['2']]);
  for (const l of ['sin-fallar-diez', 'equipo-portal', 'equipo-cantidades', 'medallas-bronce', 'medallas-plata', 'medallas-oro']) assert.strictEqual(ver(l, { guardado: g }), 1, l);
  const d = (que: string, si: boolean): Suceso => ({ ...nadaPaso, duelo: { id: que, gano: si } }), h = tras([d('duelo-4-cosecha', true), d('duelo-4-cosecha', true), d('duelo-5-territorio', false)]);
  assert.deepStrictEqual(['duelo-probar', 'duelo-ganar', 'duelo-ganar-todos'].map((l) => ver(l, { guardado: h })), [2, 2, 1]);
  // Una torre más corta no borra la mejor ni se le suma.
  assert.strictEqual(ver('equipo-torre', { guardado: tras([{ ...nadaPaso, torre: 2.5 }, { ...nadaPaso, torre: 1 }]) }), 2);
});
prueba('logros: sin fallar', () => {
  const ns = campana.slice(0, 40), g = tras(ns.map((n) => gano(n.id, { limpio: true })));
  assert.deepStrictEqual([ver('sin-fallar-diez', { guardado: tras(ns.slice(0, 9).map((n) => gano(n.id, { limpio: true }))) }), ver('sin-fallar-diez', { guardado: g }), ver('sin-fallar-cuarenta', { guardado: g })], [9, 'hecho', 'hecho']);
  const uno = (id: string, limpio: boolean) => ({ guardado: tras([gano(id, { limpio })]) });
  assert.deepStrictEqual([ver('sin-fallar-jefe', uno('02-empujon', true)), ver('sin-fallar-jefe', uno('70-el-rodador', false)), ver('sin-fallar-jefe', uno('70-el-rodador', true))], [0, 0, 'hecho']);
  assert.deepStrictEqual([ver('sin-fallar-sola', uno('02-empujon', true)), ver('sin-fallar-sola', uno('58-rebotes', false)), ver('sin-fallar-sola', uno('58-rebotes', true))], [0, 0, 'hecho']);
});

// ---------- Lo que se mira en las fotos ----------

prueba('cuenta: fallar es perder, caerse o gastar una vida; reintentar no lo borra', () => {
  const n = nivel('01-un-hombro-amigo'), jefe = nivel('83-el-muro'), f = base(), dentro = tukis(f, () => ({ dentro: true })), fin = con(dentro, { tick: 600, fase: 'victoria' });
  const limpio = (c: Cuenta, g = fin) => c.foto(g)!.victoria!.limpio;
  const nueva = (de = n, gente = [1, 2]) => { const c = new Cuenta(); c.empezar(de, 2, gente); c.foto(f); return c; };
  assert(limpio(nueva()));
  let c = nueva(); c.foto(con(f, { tick: 9, fase: 'derrota' })); c.empezar(n, 2, [2, 1]);
  assert(!limpio(c), 'reintentar no borra la falla');
  c = nueva(); c.foto(tukis(con(f, { tick: 5 }), (_j, i) => ({ muerto: !i }))); c.foto(con(f, { tick: 90 }));
  assert(!limpio(c), 'cayó otro');
  c = nueva(); c.foto(con(f, { tick: 9, fase: 'derrota' })); c.empezar(n, 2, [1, 2, 3]);
  assert(limpio(c), 'con otra gente arranca de nuevo');
  c = nueva(); c.foto(con(f, { tick: 9, fase: 'derrota' })); c.salir(); c.empezar(n, 2, [1, 2]);
  assert(limpio(c), 'volver a la sala la borra');
  c = nueva(); c.foto(con(f, { tick: 9, fase: 'derrota' })); c.empezar(jefe, 2, [1, 2]);
  assert(limpio(c), 'otro nivel');
  // Vidas del equipo.
  const q = (vidas: number, tick: number, x: Partial<Foto> = {}) => con(f, { tick, ...x, jefe: { ...base(2, jefe).jefe!, vidas } });
  c = nueva(jefe); c.foto(q(5, 1)); c.foto(q(4, 2));
  assert(!limpio(c), 'una vida menos');
  c = nueva(jefe); c.foto(q(5, 1)); c.foto(q(5, 2));
  assert(limpio(c), 'con las mismas vidas no se falló');
  c = nueva(jefe); c.foto(q(-1, 100)); c.foto(q(-1, 101, { fase: 'derrota' })); c.empezar(jefe, 2, [1, 2]); c.foto(q(-1, 101));
  assert(!limpio(c), 'volver a la fase es haber perdido');
});
prueba('cuenta: "Ni un golpe" con las partidas de verdad de los cuatro jefes, con cada regla de muerte', () => {
  const jefes = campana.filter(jefeDe), reglas = jefes.map((n) => { const { muerte } = jefeDe(n)!; return typeof muerte === 'object' ? 'vidas' : muerte; });
  assert.deepStrictEqual(reglas.sort(), ['fase', 'fase', 'todo', 'vidas']);
  for (const n of jefes) {
    // Con alguna de estas cantidades el bot no pierde a nadie.
    assert([3, 2, 5].some((k) => jugar(n, k).every((s) => s.victoria!.limpio)), n.id);
    // Uno cae fuera del mapa: se pierde el intento o una vida, según el jefe.
    const m = new Mundo(n, [1, 2]), c = new Cuenta(), vidas = m.jefe!.vidas;
    c.empezar(n, 2, [1, 2]); c.foto(m.foto());
    m.jugadores[0].y = 1e4;
    correr(m, 1, nada); c.foto(m.foto());
    assert(vidas > 0 ? m.fase === 'jugando' && m.jefe!.vidas === vidas - 1 : m.fase === 'derrota', n.id);
    if (m.fase === 'derrota') c.empezar(n, 2, [1, 2]);
    assert(!c.foto(con(m.foto(), { tick: 600, fase: 'victoria' }))!.victoria!.limpio, `${n.id}: cayó uno`);
  }
});
prueba('cuenta: el final cuenta una sola vez, y perder no gana nada', () => {
  const n = nivel('01-un-hombro-amigo'), c = new Cuenta(), f = base(), fin = con(f, { tick: 60, fase: 'victoria' });
  assert.strictEqual(c.foto(f), null, 'sin nivel');
  c.empezar(n, 1, [1, 2]);
  assert.strictEqual(c.foto(f), null);
  assert(c.foto(fin)!.victoria);
  assert.strictEqual(c.foto(fin), null);
  c.empezar(n, 1, [1, 2]);
  assert.strictEqual(c.foto(con(f, { tick: 9, fase: 'derrota' })), null);
  assert.deepStrictEqual(c.salir(), nadaPaso);
  assert.strictEqual(c.salir(), null);
});
prueba('cuenta: duelos hasta el final, ganados y empatados', () => {
  const d = nivel('duelo-4-cosecha'), f = base(3, d);
  const termina = (ganan: number[], yo: number) => { const c = new Cuenta(); c.empezar(d, yo, [1, 2, 3]); c.foto(f); return c.foto(con(f, { tick: 99, fase: 'fin', ganan }))!; };
  assert.deepStrictEqual([termina([2], 2).duelo, termina([2], 1).duelo], [{ id: d.id, gano: true }, { id: d.id, gano: false }]);
  assert(termina([1, 2], 1).duelo!.gano, 'empatar arriba es ganarle a alguien');
  assert(!termina([1, 2, 3], 1).duelo!.gano, 'si empatan todos no gana nadie');
  assert(!termina([], 1).duelo!.gano);
  const c = new Cuenta(); c.empezar(d, 1, [1, 2, 3]); c.foto(f);
  assert.strictEqual(c.salir()!.duelo, undefined, 'cortado a la mitad');
  const s = nivel('sinfin-2-rodillos'), e = new Cuenta(); e.empezar(s, 1, [1, 2]);
  assert.deepStrictEqual(e.foto(con(base(2, s), { fase: 'fin', tick: 9 })), nadaPaso, 'sin fin no es un duelo');
});
prueba('cuenta: todos al portal en menos de 2 segundos', () => {
  const n = nivel('01-un-hombro-amigo'), f = base(3);
  const entran = (pasos: number[], sale = false) => {
    const c = new Cuenta(); c.empezar(n, 1, [1, 2, 3]);
    let s: Suceso | null = null;
    for (let t = 1; t <= 400 && !s; t++) {
      const g = tukis(con(f, { tick: t }), (_j, i) => ({ dentro: t >= pasos[i] && !(sale && !i && t > 200 && t < 300) }));
      s = c.foto(con(g, { fase: g.js.every((j) => j.dentro) && t >= (sale ? 300 : 0) ? 'victoria' : 'jugando' }));
    }
    return s!.victoria!.juntos;
  };
  assert(entran([100, 219, 150]));
  assert(!entran([100, 220, 150]));
  assert(entran([100, 290, 295], true), 'el que sale y vuelve a entrar cuenta desde que volvió');
  // Con un solo tuki para todos no hay a quién esperar.
  for (const id of ['15-un-solo-tuki', '73-un-tuki-por-el-techo']) assert(!jugar(nivel(id), 3)[0].victoria!.juntos, id);
});
prueba('cuenta: torre con todo el equipo, y no con parte', () => {
  const llano = mini([...Array(9).fill('.'.repeat(24)), 'P....................L.G', '#'.repeat(24)]);
  for (const n of [2, 3, 5]) {
    const m = new Mundo(llano, ids(n)), c = new Cuenta(), orden = (i: number) => m.jugadores[i - 1];
    // Se arma a mano: subir de a uno a cinco no es lo que se prueba.
    m.jugadores.forEach((j, i) => Object.assign(j, { x: 100, y: 9 * T + 2 - i * 14, piso: true }));
    mirar(m, 1, 170, nada, c);
    assert.strictEqual(Math.floor(c.salir()!.torre), 2, `${n}, todavía no`);
    m.tick = 0; mirar(m, 1, 185, nada, c);
    assert(encima(orden(2), orden(1)));
    assert.strictEqual(Math.floor(c.salir()!.torre), 3, `${n}`);
    // Uno se baja: con los que quedan no alcanza.
    m.tick = 0; m.jugadores[n - 1].x = 150; m.jugadores[n - 1].y = 9 * T + 2;
    mirar(m, 1, 200, nada, c);
    assert.strictEqual(c.salir()!.torre, 0, `${n}, falta uno`);
  }
  // Dos sobre el mismo no es una fila.
  const m = new Mundo(llano, [1, 2, 3]); m.jugadores.forEach((j, i) => Object.assign(j, { x: [100, 93, 107][i], y: 9 * T + 2 - (i ? 14 : 0) }));
  assert.strictEqual(mirar(m, 1, 200, nada).salir()!.torre, 0);
  // Con uno solo para todos no hay torre.
  assert.strictEqual(mirar(new Mundo({ ...llano, reglas: { compartido: true } }, [1, 2]), 1, 200, nada).salir()!.torre, 0);
});
prueba('cuenta: la torre también vale colgados del techo', () => {
  const m = new Mundo(techo(), [1, 2]);
  m.jugadores.forEach((j, i) => Object.assign(j, { x: 9 * T, y: T + i * 14, s: -1, piso: true }));
  const c = mirar(m, 2, 200, nada);
  assert(m.jugadores.every((j) => j.s < 0));
  assert(c.salir()!.torre >= 3);
});
prueba('cuenta: llevar a alguien suma a quien lleva y solo si camina', () => {
  const largo = mini([...Array(5).fill('.'.repeat(60)), `P${'.'.repeat(56)}L.G`, '#'.repeat(60)]), m = new Mundo(largo, [1, 2]);
  const sube: Bot = (w, j, i) => (i ? montar(w, j, w.jugadores[0]) : 0);
  for (let t = 0; t < 600 && !encima(m.jugadores[1], m.jugadores[0]); t++) correr(m, 1, sube);
  assert(encima(m.jugadores[1], m.jugadores[0]));
  const cs = [1, 2].map(() => new Cuenta()), desde = m.jugadores[0].x;
  cs.forEach((c, i) => c.empezar(largo, i + 1, [1, 2]));
  for (let t = 0; t < 360; t++) { correr(m, 1, (_w, _j, i) => (i ? 0 : DER)); cs.forEach((c) => c.foto(m.foto())); }
  const [lleva, va] = cs.map((c) => c.salir()!.llevar), hizo = (m.jugadores[0].x - desde) / T;
  assert(hizo > 15 && Math.abs(lleva - hizo) < 0.5, `${lleva} de ${hizo}`);
  assert.strictEqual(va, 0, 'el de arriba no lleva a nadie');
  // Caminando solo, tampoco.
  assert.strictEqual(mirar(new Mundo(largo, [1, 2]), 1, 200, (_w, _j, i) => (i ? 0 : DER)).salir()!.llevar, 0);
  // Volver a aparecer lejos no es caminar.
  const c = new Cuenta(), f = m.foto(), anda = tukis(f, () => ({ andando: true }));
  c.empezar(largo, 1, [1, 2]); c.foto(anda); c.foto(tukis(con(anda, { tick: f.tick + 1 }), (j) => ({ x: j.x + 200 })));
  assert.strictEqual(c.salir()!.llevar, 0);
  // Arriba del vehículo se avanza sin caminar.
  const v = subidos(2);
  assert.strictEqual(mirar(v, 1, 200, () => DER).salir()!.llevar, 0);
});
prueba('cuenta: por el techo suma solo caminando colgado', () => {
  const m = new Mundo(techo(), [1, 2]), c = mirar(m, 1, 60, nada);
  mirar(m, 1, 40, () => DER, c);
  assert.strictEqual((c as any).techo, 0, 'por el piso no');
  for (let t = 0; t < 200 && m.jugadores[0].s > 0; t++) mirar(m, 1, 1, () => DER, c);
  mirar(m, 1, 60, nada, c);
  const antes = (c as any).techo, x = m.jugadores[0].x;
  mirar(m, 1, 60, (_w, j) => (j.x < 12 * T ? DER : 0), c);
  const anduvo = m.jugadores[0].x - x;
  assert(anduvo > 20 && Math.abs((c as any).techo - antes - anduvo) < 3, `${(c as any).techo - antes} de ${anduvo}`);
  mirar(m, 1, 60, () => SALTAR, c);
  const quieto = (c as any).techo; mirar(m, 1, 60, nada, c);
  assert.strictEqual((c as any).techo, quieto);
});
prueba('cuenta: con un solo tuki para todos, lo caminado por el techo es de cada uno', () => {
  const ss = jugar(nivel('73-un-tuki-por-el-techo'), 5);
  assert(ss[0].techo > 5);
  assert(ss.every((s) => s.techo === ss[0].techo));
});

prueba('cuenta: host e invitados llegan a lo mismo, aunque se pierdan fotos', () => {
  for (const id of ['02-empujon', '43-semillas-en-el-aire', '55-todos-de-cabeza', '70-el-rodador', '37-a-encastrar', '15-un-solo-tuki', '160-dos-paredes-altas']) {
    const n = nivel(id);
    if ((planes as Record<string, unknown>)[id] === 'tablero') continue;
    const todas = jugar(n, 3), pocas = jugar(n, 3, 4);
    assert.strictEqual(todas.length, 3);
    for (const s of [...todas, ...pocas]) assert.deepStrictEqual(s.victoria, todas[0].victoria, id);
    todas.forEach((s, i) => { for (const k of ['llevar', 'techo', 'torre'] as const) assert(Math.abs(s[k] - pocas[i][k]) <= 1 + s[k] * 0.1, `${id} ${k}: ${s[k]} y ${pocas[i][k]}`); });
  }
});
prueba('cuenta: las semillas suman al ganar la campaña y no al perder', () => {
  const n = campana.find((q) => q.mapa.some((f) => f.includes('*')))!, total = new Mundo(n, [1, 2]).foto().total;
  assert(total > 0);
  const [a, b] = jugar(n, 2);
  assert.deepStrictEqual([a.victoria!.semillas, b.victoria!.semillas], [total, total]);
  const c = new Cuenta(), f = base(2, n); c.empezar(n, 1, [1, 2]); c.foto(con(f, { semillas: [], tick: 1 })); c.foto(con(f, { semillas: [], tick: 2, fase: 'derrota' }));
  assert.strictEqual(sumar(vacio(), c.salir()!, lista).semillas, 0);
  assert.strictEqual(ver('semillas-juntar', { guardado: tras(Array.from({ length: 60 }, () => gano(n.id, { semillas: 5 }))) }), 'hecho');
});
