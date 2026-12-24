// Los jefes: qué los frena y qué los lastima, sus ataques, sus fases y cómo se sigue al morir.
import assert from 'assert';
import { escuchar } from '../../game/src/cliente/sonido/oido';
import { Host } from '../../game/src/red/host';
import { leerPaquete } from '../../game/src/red/sala';
import { enFase, Mundo, Nivel, ObjetoJefe, T } from '../../game/src/sim/mundo';
import { Bot, nada } from '../bots';
import { mini } from '../escenas';
import { correr, niveles, oir, prueba, validar } from '../marco';
import { muro, rodador } from '../planes/jefes';

const nivel = (id: string): Nivel => niveles.find((n) => n.id.startsWith(id))!;
const RODADOR = '70-el-rodador', MURO = '83-el-muro';
const armar = (id: string, n: number, fase = 1, tick = 0) => new Mundo(nivel(id), Array.from({ length: n }, (_, i) => i + 1), 7, { fase, tick });
/** Corre hasta que pase `que`, con un límite. */
const hasta = (m: Mundo, que: () => boolean, bot: Bot = nada, limite = 2000): void => {
  for (let t = 0; t < limite && !que(); t++) { assert.strictEqual(m.fase, 'jugando', `perdió en el paso ${m.tick}`); correr(m, 1, bot); }
  assert(que(), 'no pasó');
};
/** Aparta a todos: arriba de la pared, donde nada los toca. */
const lejos = (m: Mundo): void => m.jugadores.forEach((j) => Object.assign(j, { x: m.ancho - 40, y: m.jefe!.base - j.h }));
/** Le da al ojo `k` del Muro con la primera pelota, tocada por `de`. */
const pelotazo = (m: Mundo, k: number, de: number[]): void => {
  const p = m.pelotas[0], q = m.jefe!, o = q.ojos[k];
  m.ladrillos = [];
  Object.assign(p, { x: q.x - 13, y: Math.round(o.y + o.h / 2 - 5), vx: 3, vy: -0.2, espera: 20 });
  q.pelotas.set(p, { de: new Set(de), quieta: 0 });
  correr(m, 2, nada);
};

// ---------- El Rodador ----------
prueba('El Rodador se frena con la caja sostenida y se despierta si la sueltan', () => {
  const m = armar(RODADOR, 2);
  hasta(m, () => m.jefe!.estado === 'mareado', rodador);
  assert.deepStrictEqual([m.jefe!.golpes, m.foto().jefe!.faltan], [2, 1]);
  hasta(m, () => m.jefe!.estado !== 'mareado' || !!m.jefe!.viaje, nada, 60);
  assert.strictEqual(m.jefe!.golpes, 2);
});
prueba('El Rodador atropella la caja que nadie sostiene y la caja vuelve a su lugar', () => {
  const m = armar(RODADOR, 2), [b] = m.bloques, x = b.x;
  lejos(m);
  correr(m, 1, nada);
  b.x -= 30;
  hasta(m, () => m.jefe!.turno === 1);
  assert(m.jefe!.x < 2 * T || m.jefe!.viaje);
  hasta(m, () => b.y === m.jefe!.base - b.h);
  assert.strictEqual(b.x, x);
});
prueba('lo que se sostuvo en una embestida no vale para la que sigue', () => {
  const m = armar(RODADOR, 2), [{ x }] = m.bloques;
  hasta(m, () => m.jefe!.estado === 'mareado', rodador);
  const turno = m.jefe!.turno + 1;
  hasta(m, () => m.jefe!.turno === turno, nada, 100);
  hasta(m, () => m.jefe!.turno > turno, (w) => { lejos(w); return 0; });
  assert.strictEqual(m.jefe!.golpes, 2);
  assert(!m.jefe!.pisaron.size && m.bloques[0].x === x, 'lo frenó una caja suelta');
});
prueba('a El Rodador no se le gana sin cooperar', () => {
  const mitad = (que: (i: number) => boolean): Bot => (m, j, i) => (que(i) ? rodador(m, j, i) : 0);
  for (const quien of [0, 1]) {
    const m = armar(RODADOR, 2);
    correr(m, 3000, mitad((i) => i === quien));
    assert(m.fase === 'derrota' || m.jefe!.golpes === 2, `le pegó solo el ${quien}`);
    assert.strictEqual(m.jefe!.fase, 1);
  }
  // Con cuatro, pisarlo de a uno no alcanza.
  const m = armar(RODADOR, 4);
  hasta(m, () => m.jefe!.estado === 'mareado', rodador);
  m.jefe!.pisaron.add(1);
  correr(m, 1, nada);
  assert.deepStrictEqual([m.jefe!.golpes, m.foto().jefe!.faltan], [2, 1]);
});
prueba('El Rodador embiste de los dos lados y sus púas matan, salvo mareado', () => {
  const m = armar(RODADOR, 2, 3), lados: number[] = [];
  m.bloques.length = 0;
  for (let t = 0; t < 1350; t++) { lejos(m); m.bichos.length = 0; const antes = m.jefe!.estado; correr(m, 1, nada); if (m.jefe!.estado === 'ataca' && antes !== 'ataca' && m.jefe!.turno % 2) lados.push(m.jefe!.dir); }
  assert.deepStrictEqual(lados.slice(0, 2), [-1, 1]);
  const q = armar(RODADOR, 2);
  Object.assign(q.jugadores[0], { x: q.jefe!.x + 20, y: q.jefe!.base - 14 });
  correr(q, 1, nada);
  assert.strictEqual(q.fase, 'derrota');
});
prueba('El Rodador suelta bichos, y no suelta más si quedan', () => {
  const m = armar(RODADOR, 2, 2);
  lejos(m);
  hasta(m, () => m.bichos.length > 0);
  assert.strictEqual(m.bichos.length, 2);
  assert(m.bichos.every((b) => b.vuelo));
  hasta(m, () => m.bichos.every((b) => !b.vuelo), nada, 120);
  assert(m.bichos.every((b) => b.y + b.h === m.jefe!.base));
});
prueba('un bicho que todavía está en el aire también lastima', () => {
  const m = armar(RODADOR, 2, 2);
  lejos(m);
  hasta(m, () => m.bichos.some((b) => b.vuelo && b.y + b.h < m.jefe!.base - 20));
  const [b] = m.bichos;
  Object.assign(m.jugadores[0], { x: b.x, y: b.y });
  correr(m, 1, nada);
  assert(m.jugadores[0].muerto > 0 || m.fase === 'derrota');
});
prueba('el rayo de la fase 3 avisa con el jefe y se apaga en su calma', () => {
  const n = nivel(RODADOR), jefe = n.objetos.J as ObjetoJefe;
  const con: Nivel = { ...n, mapa: n.mapa.map((f, y) => (y ? f : `r${f.slice(1)}`)), objetos: { ...n.objetos, r: { tipo: 'rayo', canal: 'c' },
    J: { ...jefe, calma: 'c' } } };
  const m = new Mundo(con, [1, 2], 7, { fase: 3, tick: 0 }), rayo = () => m.foto().rayos[0].e;
  lejos(m);
  correr(m, 5, nada);
  assert.strictEqual(rayo(), 0);
  hasta(m, () => m.jefe!.estado === 'avisa'); correr(m, 2, nada);
  assert.strictEqual(rayo(), 1);
  hasta(m, () => m.jefe!.estado === 'ataca'); correr(m, 2, nada);
  assert.strictEqual(rayo(), 2);
});

// ---------- El Muro ----------
prueba('al Muro lo lastima una pelota que tocaron dos distintos', () => {
  const m = armar(MURO, 2);
  lejos(m);
  pelotazo(m, 0, [1]);
  assert.strictEqual(m.jefe!.fase === 1 && m.jefe!.golpes, 1);
  assert.strictEqual(m.foto().jefe!.pases[0], 1);
  pelotazo(m, 0, [1, 2]);
  assert.strictEqual(m.jefe!.golpes, 0);
});
prueba('al Muro no se le gana sin cooperar', () => {
  const m = armar(MURO, 2);
  // El que patea juega con el escudo del otro, que ni toca las pelotas.
  correr(m, 5000, (w, j, i) => (i ? 0 : muro(w, j, i)));
  assert.strictEqual(m.jefe!.fase, 1);
  assert.strictEqual(m.jefe!.golpes, 1);
});
prueba('El Muro dispara a las alturas de cada fase, y el escudo contra la boca lo frena', () => {
  const alturas = (fase: number): number[] => {
    const m = armar(MURO, 2, fase), ys = new Set<number>();
    lejos(m);
    hasta(m, () => m.jefe!.estado === 'ataca');
    hasta(m, () => m.jefe!.estado !== 'ataca', (w) => { for (const t of w.tiros) ys.add((w.jefe!.base - t.y + 5) / T); return 0; });
    return [...ys];
  };
  assert.deepStrictEqual([alturas(1), alturas(2), alturas(3)], [[1], [1], [1]]);
  const m = armar(MURO, 2), q = m.jefe!;
  Object.assign(m.jugadores[0], { x: q.x - 14, y: q.base - 14, dir: 1 }); m.escudos[0].de = 1;
  m.jugadores[1].x = q.x - 60;
  hasta(m, () => q.turno === 1);
  assert.strictEqual(m.fase, 'jugando');
});
prueba('el ojo de la fase 2 sube y baja', () => {
  const m = armar(MURO, 2, 2), ys: number[] = [];
  lejos(m);
  for (let t = 0; t < 540; t++) { correr(m, 1, nada); ys.push(m.jefe!.ojos[0].y); }
  assert.strictEqual(Math.max(...ys) - Math.min(...ys), T);
});
prueba('los tres ojos se cierran un rato y solo cuentan todos juntos', () => {
  const m = armar(MURO, 2, 3), q = m.jefe!, cerrados = () => m.foto().jefe!.ojos.map((o) => o.cerrado);
  lejos(m);
  pelotazo(m, 0, [1, 2]); pelotazo(m, 1, [1, 2]);
  assert.deepStrictEqual([cerrados(), q.golpes], [[true, true, false], 1]);
  m.pelotas[0].x = 40;
  hasta(m, () => cerrados().every((c) => !c), nada, 9 * 60 + 5);
  assert.strictEqual(q.golpes, 1);
  for (const k of [0, 1, 2]) pelotazo(m, k, [1, 2]);
  assert.deepStrictEqual([q.golpes, q.vencido], [0, true]);
});
prueba('en la fase 3 los ladrillos rotos vuelven, y no encima de nadie', () => {
  const romper = (fase: number) => {
    const m = armar(MURO, 2, fase), l = m.ladrillos[0], golpes = l.golpes;
    lejos(m);
    for (let k = 0; k < golpes; k++) { Object.assign(m.pelotas[0], { x: l.x - 12, y: l.y + 3, vx: 3, vy: 0, espera: 20 }); correr(m, 3, nada); }
    assert(!m.ladrillos.includes(l), 'no se rompió');
    return { m, l };
  };
  assert.deepStrictEqual([1, 2, 3].map((f) => armar(MURO, 2, f).ladrillos[0].golpes), [1, 1, 1]);
  const una = romper(1); una.m.pelotas = []; correr(una.m, 1200, nada);
  assert(!una.m.ladrillos.includes(una.l));
  const { m, l } = romper(3);
  m.pelotas = [];
  Object.assign(m.jugadores[0], { x: l.x, y: l.y });
  correr(m, 1080, (w) => { Object.assign(w.jugadores[0], { x: l.x, y: l.y + 1, vy: 0 }); return 0; });
  assert(!m.ladrillos.includes(l), 'volvió encima de alguien');
  lejos(m); correr(m, 5, nada);
  assert(m.ladrillos.includes(l));
});

// ---------- Fases y muertes ----------
prueba('entre fases hay dos segundos sin peligro: las piezas vuelven a su lugar y cada uno sigue donde estaba', () => {
  for (const [id, bot] of [[RODADOR, rodador], [MURO, muro]] as const) {
    const m = armar(id, 2);
    hasta(m, () => m.jefe!.pausa > 0, bot, 4000);
    const desde = m.tick;
    hasta(m, () => m.jefe!.fase === 1 && m.jefe!.pausa <= 62);
    const xs = m.jugadores.map((j) => j.x);
    hasta(m, () => m.jefe!.fase === 2);
    m.jugadores.forEach((j, i) => assert(Math.abs(j.x - xs[i]) < 5 * T, `${id}: saltó de ${xs[i]} a ${j.x}`));
    // Se tiran encima del jefe: en el descanso no pasa nada.
    hasta(m, () => !m.jefe!.pausa, (w) => { w.jugadores[0].x = w.jefe!.x - 6; return 0; });
    assert(Math.abs(m.tick - desde - 120) < 2, `duró ${m.tick - desde}`);
    assert.deepStrictEqual([m.jefe!.fase, m.tiros.length, m.bichos.length], [2, 0, 0]);
    const nuevo = armar(id, 2, 2);
    const lugares = (w: Mundo) => [w.bloques, w.pelotas, w.ladrillos].map((l) => (l as { x: number; y: number }[]).map(({ x, y }) => [x, y]));
    assert.deepStrictEqual(lugares(m), lugares(nuevo));
  }
});
prueba('las piezas aparecen solo en sus fases', () => {
  const cuantas = (f: number) => { const m = armar(RODADOR, 2, f); return [m.bloques.length, m.rayos.length]; };
  assert.deepStrictEqual([1, 2, 3].map(cuantas), [[1, 0], [2, 0], [2, 0]]);
  const escudos = (n: number) => armar(MURO, n).escudos.length;
  assert.deepStrictEqual([escudos(2), escudos(8)], [1, 2]);
  const otro = nivel('32-');
  assert.strictEqual(enFase(otro, 1, 2), otro);
});
prueba('la muerte de cada jefe: El Rodador, todo de nuevo; El Muro, la fase', () => {
  const r = armar(RODADOR, 2, 2, 900), m = armar(MURO, 2, 2, 900);
  correr(m, 10, nada);
  assert.strictEqual(r.vuelta(), undefined);
  assert.deepStrictEqual(m.vuelta(), { fase: 2, tick: 910 });
  // La cuenta sigue desde donde estaba, para las medallas.
  const sigue = new Mundo(nivel(MURO), [1, 2], 1, m.vuelta());
  assert.deepStrictEqual([sigue.foto().tick, sigue.jefe!.fase, sigue.jefe!.golpes], [910, 2, 1]);
});
prueba('al vencerlo se abre la salida y ya no lastima', () => {
  const m = armar(MURO, 2, 3), q = m.jefe!;
  lejos(m);
  for (const k of [0, 1, 2]) pelotazo(m, k, [1, 2]);
  correr(m, 2, nada);
  assert.deepStrictEqual([q.vencido, m.compuertas[0].abierta, m.tiros.length], [true, true, 0]);
  Object.assign(m.jugadores[0], { x: q.x + 4, y: q.base - 14 });
  correr(m, 200, nada);
  assert.strictEqual(m.fase, 'jugando');
});

// ---------- Red y revisión ----------
prueba('la foto del jefe viaja, y si llega rota se rechaza', () => {
  const pasa = (cambio: object) => {
    const f = JSON.parse(JSON.stringify(armar(MURO, 2).foto()));
    Object.assign(f.jefe, cambio);
    return leerPaquete({ k: 'foto', f }, 5) !== null;
  };
  assert(pasa({}));
  for (const roto of [{ estado: 'dormido' }, { x: 'a' }, { fase: 0 }, { golpes: -1 }, { ojos: [{ y: 1 }] }, { pases: ['1'] }, { vencido: 1 }, { va: null }])
    assert(!pasa(roto), JSON.stringify(roto));
  assert.strictEqual(new Mundo(nivel('32-'), [1, 2]).foto().jefe, null);
});
prueba('validar rechaza jefes y fases mal armados', () => {
  const mal = (id: string, cambio: (n: any, j: any) => void): string[] => {
    const n = JSON.parse(JSON.stringify(nivel(id)));
    cambio(n, n.objetos.J);
    return validar(n);
  };
  for (const id of [RODADOR, MURO]) assert.deepStrictEqual(mal(id, () => undefined), []);
  const casos: [string, (n: any, j: any) => void, RegExp][] = [
    [RODADOR, (_n, j) => { j.fases[0].patron[0].tipo = 'baila'; }, /no existe el ataque baila/],
    [RODADOR, (_n, j) => { j.fases[0].patron[0].aviso = 0.5; }, /aviso/],
    [RODADOR, (_n, j) => { j.fases[0].patron[0].desde = 'arriba'; }, /embiste necesita/],
    [RODADOR, (_n, j) => { j.fases[1].patron[0].en = [99]; }, /suelta necesita/],
    [MURO, (_n, j) => { j.fases[0].patron[0].alturas = []; }, /dispara necesita/],
    [RODADOR, (_n, j) => { j.fases[0].debil = 'codo'; }, /debil/],
    [RODADOR, (_n, j) => { j.muerte = 'vidas'; }, /muerte/],
    [RODADOR, (_n, j) => { j.aspecto = 'dragon'; }, /aspecto/],
    [RODADOR, (_n, j) => { j.canal = 'z'; }, /compuerta/],
    [RODADOR, (_n, j) => { j.fases = []; }, /al menos una fase/],
    [RODADOR, (_n, j) => { j.puas = false; }, /para pisarlo/],
    [RODADOR, (n) => { n.objetos.A.fases = n.objetos.C.fases = [3]; }, /fase 2 del jefe: para pisarlo/],
    [RODADOR, (n) => { n.objetos.B.fases = [1, 7]; }, /fases de 1 a 3/],
    [RODADOR, (_n, j) => { j.fases[0].golpes = 0; }, /golpes/],
    [MURO, (_n, j) => { delete j.fases[0].ojos; }, /ojos/],
    [MURO, (_n, j) => { delete j.fases[2].ojos.dura; }, /dura/],
    [MURO, (n) => { n.mapa = n.mapa.map((f: string) => f.replace(/\(/g, '.')); delete n.reglas; }, /necesita pelotas/],
    [MURO, (n) => { n.reglas.tiempo = 60; }, /solo se combina/],
    [MURO, (n) => { n.objetos.e.es = 'G'; }, /necesita es/],
    [MURO, (n) => { n.objetos.J = { tipo: 'bloque', empuje: 1 }; }, /no hay jefe/],
  ];
  for (const [id, cambio, dice] of casos) { const e = mal(id, cambio); assert(e.some((x) => dice.test(x)), `${dice}: ${JSON.stringify(e)}`); }
  assert(validar(mini(['P.B.....LG', '##########'], { B: { tipo: 'bloque', empuje: 1, fases: [1] } })).some((x) => /no hay jefe/.test(x)));
});

// ---------- Sonido ----------
prueba('suenan el aviso, el golpe, el cambio de fase y la derrota del jefe', () => {
  const m = armar(RODADOR, 2), una = oir(m, 1050, rodador), veces = (n: string) => una.filter((x) => x === n).length;
  assert.strictEqual(m.jefe!.fase, 2);
  // Dos embestidas frenadas y dos golpes; el segundo es el que cambia de fase.
  assert.deepStrictEqual(['amenaza', 'choca', 'golpe', 'fase', 'vencido'].map(veces), [2, 2, 2, 1, 0]);
  const w = armar(MURO, 2, 3);
  lejos(w);
  const tres = [0, 1, 2].flatMap((k) => { const a = w.foto(); pelotazo(w, k, [1, 2]); return escuchar(a, w.foto(), false, () => true); });
  assert.deepStrictEqual(tres.filter((s) => s === 'punto' || s === 'vencido'), ['punto', 'punto', 'vencido']);
});

// ---------- El host ----------
prueba('al perder, el host sigue desde la fase; al reiniciar o si se va alguien, desde el principio; quien entra mira', () => {
  const g = globalThis as any, antes = { Worker: g.Worker, createObjectURL: URL.createObjectURL, revokeObjectURL: URL.revokeObjectURL, Blob: g.Blob, performance: g.performance };
  let hora = 0, host: any;
  Object.assign(g, { Worker: class { terminate(): void { /* nada */ } }, Blob: class { /* nada */ }, performance: { now: () => hora } });
  Object.assign(URL, { createObjectURL: () => '', revokeObjectURL: () => undefined });
  try {
    const seguir = (id: string) => {
      host = new Host([nivel(id)], () => undefined);
      host.gente([1, 2]); host.empezar(0, { fase: 2, tick: 500 });
      host.mundo.fase = 'derrota';
      for (let t = 0; t < 120; t++) { hora += 17; host.reloj.onmessage(); }
      return host.mundo.jefe.fase;
    };
    assert.strictEqual(seguir(RODADOR), 1);
    assert.strictEqual(seguir(MURO), 2);
    assert(host.mundo.tick >= 500);
    host.reiniciar();
    assert.deepStrictEqual([host.mundo.jefe.fase, host.mundo.tick], [1, 0]);
    host.empezar(0, { fase: 3, tick: 900 }); host.gente([1, 2, 3]);
    assert.deepStrictEqual([host.mundo.jefe.fase, host.mundo.jugadores.length], [3, 2]);
    host.gente([1, 2]);
    assert.strictEqual(host.mundo.jefe.fase, 3);
    host.gente([1, 2, 3]); host.reiniciar();
    assert.strictEqual(host.mundo.jugadores.length, 3);
    host.empezar(0, { fase: 3, tick: 900 }); host.gente([1, 2]);
    assert.deepStrictEqual([host.mundo.jefe.fase, host.mundo.jugadores.length], [1, 2]);
  } finally {
    Object.assign(g, { Worker: antes.Worker, Blob: antes.Blob, performance: antes.performance });
    Object.assign(URL, { createObjectURL: antes.createObjectURL, revokeObjectURL: antes.revokeObjectURL });
  }
});
prueba('al cambiar de fase el jefe llega a su lugar antes de atacar, y al vencerlo las cajas se van', () => {
  const m = armar(RODADOR, 2);
  for (const fase of [2, 3]) {
    hasta(m, () => m.jefe!.fase === fase && !m.jefe!.pausa, rodador, 6000);
    const q = m.jefe!, f = m.foto().jefe!;
    assert.deepStrictEqual([q.vuelve, f.x, f.y], [null, Math.round(q.x), Math.round(q.y)]);
    assert(m.bloques.length > 0, `la fase ${fase} no tiene caja`);
  }
  hasta(m, () => m.jefe!.vencido, rodador, 6000);
  assert.strictEqual(m.bloques.length, 0);
});
