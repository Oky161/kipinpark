// Doble Cara y El Tragón: cómo se los lastima, sus ataques, las vidas del equipo y que nadie quede encerrado.
import assert from 'assert';
import { leerPaquete } from '../../game/src/red/sala';
import { DER, IZQ, Jugador, Mundo, Nivel, SALTAR, T } from '../../game/src/sim/mundo';
import { toca } from '../../game/src/sim/geometria';
import { Bot, nada, pulso } from '../bots';
import { correr, niveles, oir, prueba, validar } from '../marco';
import { doble, tragon } from '../planes/jefes-finales';

const nivel = (id: string): Nivel => niveles.find((n) => n.id.startsWith(id))!;
const DOBLE = '93-doble-cara', TRAGON = '117-el-tragon';
const armar = (id: string, n: number, fase = 1, tick = 0) => new Mundo(nivel(id), Array.from({ length: n }, (_, i) => i + 1), 7, { fase, tick });
/** Corre hasta que pase `que`, con un límite. */
const hasta = (m: Mundo, que: () => boolean, bot: Bot = nada, limite = 2000): void => {
  for (let t = 0; t < limite && !que(); t++) { assert.strictEqual(m.fase, 'jugando', `perdió en el paso ${m.tick}`); correr(m, 1, bot); }
  assert(que(), 'no pasó');
};
const solo = (bot: Bot, ...quienes: number[]): Bot => (m, j, i) => (quienes.includes(i) ? bot(m, j, i) : 0);
const poner = (j: Jugador, x: number, y: number, s: 1 | -1 = 1): void => { Object.assign(j, { x, y, s, vuelta: s < 0, vy: 0, restoX: 0, restoY: 0, piso: false }); };

// ---------- Doble Cara ----------
/** Los deja a un pelo de caerle encima: los primeros `arriba` por la cara de arriba y el resto por la de abajo. */
const encimaDe = (m: Mundo, arriba: number, desde = 0, van = m.jugadores.length): void => {
  const q = m.jefe!;
  m.jugadores.slice(desde, van).forEach((j, i) => { const s = desde + i < arriba ? 1 : -1; poner(j, q.x + 6 + (desde + i) * 13, s > 0 ? q.y - j.h - 3 : q.y + q.h + 3, s); });
};
prueba('a Doble Cara le tienen que caer todos, con alguien de cada lado', () => {
  const golpes = (n: number, arriba: number) => { const m = armar(DOBLE, n); encimaDe(m, arriba); correr(m, 8, nada); return m.jefe!.golpes; };
  assert.deepStrictEqual([golpes(2, 1), golpes(2, 2), golpes(2, 0)], [1, 2, 2]);
  assert.deepStrictEqual([golpes(5, 2), golpes(5, 4), golpes(5, 5)], [1, 1, 2]);
  const m = armar(DOBLE, 5);
  encimaDe(m, 2, 0, 4);
  correr(m, 8, nada);
  assert.deepStrictEqual([m.jefe!.golpes, m.foto().jefe!.faltan], [2, 1]);
});
prueba('las dos caras cuentan con menos de un segundo de diferencia', () => {
  const golpes = (pasos: number) => {
    const m = armar(DOBLE, 2), [a, b] = m.jugadores, q = m.jefe!;
    encimaDe(m, 1, 0, 1);
    hasta(m, () => q.caras.size === 1, nada, 10);
    assert.deepStrictEqual(m.foto().jefe!.ojos.map((o) => o.cerrado), [true, false]);
    // El primero queda rebotando: para contar de nuevo tendría que hacer pie.
    for (let t = 0; t < pasos; t++) { if (a.vy > 0) a.vy = -1; correr(m, 1, nada); }
    poner(b, q.x + 40, q.y + q.h + 1, -1);
    correr(m, 7, nada);
    return q.golpes;
  };
  assert.deepStrictEqual([golpes(20), golpes(45), golpes(100)], [1, 1, 2]);
});
prueba('Doble Cara hace rebotar para los dos lados, y sus costados matan salvo mareado', () => {
  const m = armar(DOBLE, 2);
  encimaDe(m, 1);
  hasta(m, () => m.jefe!.golpes === 1, nada, 10);
  assert(m.jugadores[0].vy < 0 && m.jugadores[1].vy > 0, 'no rebotaron');
  const q = m.jefe!, costado = (w: Mundo) => { poner(w.jugadores[0], w.jefe!.x - 12, w.jefe!.y + 10); correr(w, 1, nada); return w.fase; };
  assert.strictEqual(q.estado, 'mareado');
  assert.strictEqual(costado(m), 'jugando');
  assert.strictEqual(costado(armar(DOBLE, 2)), 'derrota');
  // Cayéndole encima también: con el medio del cuerpo sobre las púas muere, y apenas adentro rebota.
  const cayendo = (dx: number, s: 1 | -1) => { const w = armar(DOBLE, 2), b = w.jefe!; poner(w.jugadores[0], b.x + dx, s > 0 ? b.y - 17 : b.y + b.h + 3, s); correr(w, 8, nada); return w.fase; };
  for (const s of [1, -1] as const) assert.deepStrictEqual([-9, -3, 0, 84, 87, 93].map((dx) => cayendo(dx, s)), ['derrota', 'derrota', 'jugando', 'jugando', 'derrota', 'derrota']);
});
prueba('a Doble Cara no se le gana sin cooperar', () => {
  for (const quien of [0, 1]) {
    const m = armar(DOBLE, 2);
    // Va y viene solo: cae sobre las dos caras, pero nunca a la vez.
    correr(m, 2500, solo((w, j) => (j.piso ? pulso(w, 32) : 0), quien));
    assert.strictEqual(m.jefe!.golpes, 2);
    const w = armar(DOBLE, 2);
    correr(w, 2500, solo(doble, quien));
    assert.strictEqual(w.jefe!.golpes, 2);
  }
});
prueba('Doble Cara flota sin salirse y sus rayos avisan', () => {
  const m = armar(DOBLE, 2, 2), q = m.jefe!, xs: number[] = [], vistos = new Set<string>();
  // Volando sobre el borde, donde nada los toca.
  const quietos: Bot = (w) => { w.jugadores.forEach((j, i) => poner(j, 2 + i * 13, 60)); return 0; };
  let antes = m.foto().rayos.map((r) => r.e);
  for (let t = 0; t < 3000; t++) {
    correr(m, 1, quietos);
    xs.push(q.x);
    const es = m.foto().rayos.map((r) => r.e);
    es.forEach((e, i) => assert(e !== 2 || antes[i], 'quemó sin avisar'));
    vistos.add(es.join('')); antes = es;
  }
  assert.deepStrictEqual([Math.min(...xs) - q.cero, Math.max(...xs) - q.cero], [-5 * T, 5 * T]);
  // Todo el techo o todo el piso, nunca los dos.
  assert.deepStrictEqual([...vistos].sort(), ['0000', '0011', '0022', '1100', '2200']);
});
prueba('en la fase 3 de Doble Cara los rayos van cruzados', () => {
  const m = armar(DOBLE, 2, 3), vistos = new Set<string>();
  const quietos: Bot = (w) => { w.jugadores.forEach((j, i) => poner(j, 2 + i * 13, 60)); return 0; };
  for (let t = 0; t < 1300; t++) { correr(m, 1, quietos); vistos.add(m.rayos.filter((r) => r.e === 2).map((r) => (r.y < 90 ? 'techo' : 'piso') + (r.x < 100 ? ' izq' : ' der')).join(', ')); }
  assert.deepStrictEqual([...vistos].sort(), ['', 'techo der, piso izq', 'techo izq, piso der']);
});

// ---------- El Tragón: caja ----------
/** Lo deja aspirando recién empezado. */
const aspirando = (n: number, fase: number): Mundo => {
  const m = armar(TRAGON, n, fase), q = m.jefe!, { patron } = q.datos.fases[fase - 1];
  Object.assign(q, { turno: patron.findIndex((a) => a.tipo === 'aspira'), estado: 'ataca', t: 300, dura: 300 });
  correr(m, 1, nada);
  return m;
};
prueba('El Tragón aspira a los que no caminan en contra, y su boca abierta los traga', () => {
  const m = aspirando(2, 1), [a, b] = m.jugadores;
  m.bloques.length = 0;
  const x = a.x, y = b.x;
  correr(m, 90, solo(() => DER, 1));
  assert.strictEqual(x - a.x, 60);
  assert(b.x > y, 'caminando no le gana al aire');
  hasta(m, () => m.jefe!.vidas === 4, solo(() => DER, 1), 200);
  assert.strictEqual(m.fase, 'jugando');
  // Cerrada es una pared.
  const q = armar(TRAGON, 2);
  poner(q.jugadores[0], q.jefe!.w, q.jefe!.base - 14);
  correr(q, 45, nada);
  assert.strictEqual(q.jefe!.vidas, 5);
});
prueba('la caja se traga solo con la boca abierta, y siempre vuelve a su lugar', () => {
  const caja = (m: Mundo) => { correr(m, 1, nada); const [b] = m.bloques, x0 = b.x; b.x = m.jefe!.w; correr(m, 2, nada); assert.strictEqual(b.x, x0); return m.jefe!.golpes; };
  assert.deepStrictEqual([caja(armar(TRAGON, 2)), caja(aspirando(2, 1))], [2, 1]);
  // Contra la compuerta nadie la podría empujar hacia él.
  const m = armar(TRAGON, 2), [b] = m.bloques, x0 = b.x;
  correr(m, 1, nada);
  b.x = 26 * T - b.w - 4;
  correr(m, 2, nada);
  assert.deepStrictEqual([b.x, m.jefe!.golpes], [x0, 2]);
});
prueba('la caja pide a todo el equipo', () => {
  const m = armar(TRAGON, 3);
  // El tercero salta en su lugar: ni empuja ni estorba.
  correr(m, 1200, solo(tragon, 0, 1));
  assert.strictEqual(m.jefe!.golpes, 2);
});

// ---------- El Tragón: pelotas ----------
prueba('la pelota entra si la tocaron dos y la boca está abierta', () => {
  const tirar = (m: Mundo, de: number[], alto = 4.5) => {
    const q = m.jefe!, p = m.pelotas[0];
    Object.assign(p, { x: q.w + 2, y: q.base - alto * T, vx: -2, vy: 0, espera: 30 });
    q.pelotas.set(p, { de: new Set(de), quieta: 0 });
    correr(m, 3, nada);
    return q.golpes;
  };
  assert.deepStrictEqual([tirar(aspirando(2, 2), [1]), tirar(aspirando(2, 2), [1, 2]), tirar(armar(TRAGON, 2, 2), [1, 2]), tirar(aspirando(2, 2), [1, 2], 1)], [2, 1, 2, 2]);
});
prueba('con el escudo contra la boca el tiro de abajo no sale, ni aplastado contra la pared', () => {
  for (const x of [64, 66, 68]) {
    const m = armar(TRAGON, 2, 2), [a, b] = m.jugadores;
    m.escudos[0].de = 1;
    poner(a, x, m.jefe!.base - a.h); a.dir = -1;
    poner(b, 200, m.jefe!.base - b.h);
    hasta(m, () => m.jefe!.turno === 1);
    assert.strictEqual(m.jefe!.vidas, 5, `en ${x}`);
  }
});

// ---------- El Tragón: dientes ----------
prueba('hay tantos dientes como la mitad del equipo, y romperlos todos es un golpe', () => {
  assert.deepStrictEqual([2, 3, 5, 8].map((n) => armar(TRAGON, n, 3).grietas.length), [1, 2, 3, 4]);
  const m = armar(TRAGON, 4, 3), q = m.jefe!;
  correr(m, 1, nada);
  m.grietas.pop(); correr(m, 1, nada);
  assert.deepStrictEqual([q.golpes, q.estado], [2, 'mareado']);
  m.grietas.pop(); correr(m, 1, nada);
  assert.strictEqual(q.golpes, 1);
  hasta(m, () => m.grietas.length === 2, nada, 300);
  m.grietas = []; correr(m, 1, nada);
  assert.deepStrictEqual([q.golpes, q.vencido], [0, true]);
});
prueba('a los dientes no se llega sin que otro lo lance', () => {
  // Con el casco puesto, salta desde cada píxel del borde de la tarima y del pozo, con la lengua adentro y afuera.
  for (const [y, desde] of [[8, 15 * T], [12, 11 * T]]) for (const sale of [-8, -4, 0, 4]) for (const fuera of [false, true]) {
    const m = armar(TRAGON, 2, 3), [a] = m.jugadores, q = m.jefe!;
    m.poderes[0].de = 1;
    if (fuera) { Object.assign(q, { turno: 1, estado: 'ataca', t: 900, dura: 900 }); correr(m, 120, nada); }
    poner(a, desde + 40, y * T - a.h);
    correr(m, 160, solo((_w, j) => IZQ | (j.x <= desde + sale || !j.piso ? SALTAR : 0), 0));
    assert(m.grietas.length === 1 && q.golpes === 2 && q.vidas === 4, `llegó desde ${desde + sale}, lengua ${fuera}`);
  }
});
prueba('quien lleva el casco nunca queda encerrado en la boca, tampoco si el resto muere', () => {
  /** Camina a la derecha y salta al final de la lengua. */
  const salir: Bot = (m, j, i) => (i ? 0 : DER | (j.piso && j.x > m.plataformas[0].x + m.plataformas[0].w - 6 ? SALTAR : 0));
  for (const [estado, turno, t] of [['normal', 0, 180], ['avisa', 1, 40], ['ataca', 1, 180], ['ataca', 1, 60], ['ataca', 1, 5], ['mareado', 1, 170], ['mareado', 1, 30]] as const)
    for (const x of [64, 76, 96, 110]) for (const dientes of [false, true]) {
      const m = armar(TRAGON, 8, 3), q = m.jefe!, [a] = m.jugadores;
      m.poderes[0].de = 1;
      correr(m, 1, nada);
      Object.assign(q, { estado, turno, t, dura: 180 });
      // Los que quedan son los de atrás, o ninguno.
      m.grietas = dientes ? m.grietas.filter((d) => d.x + d.w <= x) : []; q.enteros = m.grietas.length;
      m.jugadores.slice(1).forEach((j) => { j.muerto = 9999; });
      const l = m.plataformas[0];
      poner(a, x, l.y - a.h);
      const antes = q.vidas;
      hasta(m, () => a.piso && a.x >= 11 * T, salir, 200);
      assert.strictEqual(q.vidas, antes, `murió saliendo: ${estado} ${t}, x ${x}`);
    }
  // También después de vencerlo: la lengua sale con él.
  const m = armar(TRAGON, 2, 3), q = m.jefe!, [a] = m.jugadores;
  correr(m, 1, nada);
  Object.assign(q, { golpes: 1, turno: 2 }); m.grietas = [];
  poner(a, 80, m.plataformas[0].y - a.h);
  correr(m, 1, nada);
  assert(q.vencido);
  hasta(m, () => a.piso && a.x >= 11 * T, salir, 300);
});
prueba('la lengua sale y vuelve a entrar', () => {
  const m = armar(TRAGON, 2, 3), l = m.plataformas[0], x = l.x;
  hasta(m, () => m.jefe!.turno === 1 && m.jefe!.estado === 'ataca');
  hasta(m, () => l.x === x + 2 * T, nada, 180);
  hasta(m, () => l.x === x, nada, 300);
});

// ---------- Vidas ----------
prueba('las vidas son del equipo: 4 más la mitad, y se conservan entre fases', () => {
  assert.deepStrictEqual([2, 3, 5, 8].map((n) => armar(TRAGON, n).foto().jefe!.vidas), [5, 6, 7, 8]);
  const m = armar(TRAGON, 2), q = () => m.jefe!, [a] = m.jugadores;
  // Una caída cuesta una, y vuelve del cielo sin que se corte la partida.
  poner(a, 100, m.alto - 2); a.vy = 6; m.medios = [];
  hasta(m, () => q().vidas === 4, nada, 30);
  assert(a.muerto > 0);
  hasta(m, () => !a.muerto, nada, 90);
  assert.strictEqual(m.fase, 'jugando');
  Object.assign(q(), { golpes: 1, turno: 0, estado: 'ataca', t: 200, dura: 200 });
  m.bloques[0].x = q().w;
  hasta(m, () => q().fase === 2 && !q().pausa, nada, 200);
  assert.strictEqual(m.foto().jefe!.vidas, 4);
});
prueba('sin vidas se pierde y se empieza de cero; vencido, ya no se gastan', () => {
  const m = armar(TRAGON, 2, 3), q = m.jefe!, caer: Bot = (w) => { for (const j of w.jugadores) if (!j.muerto && j.y < w.alto - 20) poner(j, 80 + j.id * 20, w.alto - 18); return 0; };
  for (let t = 0; t < 600 && m.fase === 'jugando'; t++) correr(m, 1, caer);
  assert.deepStrictEqual([m.fase, q.vidas, m.vuelta()], ['derrota', 0, undefined]);
  const w = armar(TRAGON, 2, 3);
  Object.assign(w.jefe!, { vencido: true, vidas: 1 });
  correr(w, 200, caer);
  assert.deepStrictEqual([w.fase, w.jefe!.vidas], ['jugando', 1]);
  // Los otros jefes no tienen vidas.
  assert.strictEqual(armar(DOBLE, 2).foto().jefe!.vidas, -1);
  assert.deepStrictEqual(armar(DOBLE, 2, 2, 50).vuelta(), { fase: 2, tick: 50 });
});

// ---------- Red, revisión y sonido ----------
prueba('una pieza con símbolo aparece entera, sin importar cuántos jueguen', () => {
  assert.deepStrictEqual([1, 2, 3].map((f) => { const m = armar(TRAGON, 2, f); return [m.medios.length, m.pasables.length]; }), [[7, 0], [7, 0], [0, 13]]);
});
prueba('lo que hace El Tragón y sus vidas viajan, y si llegan rotos se rechazan', () => {
  const pasa = (cambio: object) => {
    const f = JSON.parse(JSON.stringify(aspirando(2, 1).foto()));
    Object.assign(f.jefe, cambio);
    return leerPaquete({ k: 'foto', f }, 5) !== null;
  };
  assert.strictEqual(aspirando(2, 1).foto().jefe!.hace, 'aspira');
  assert(pasa({}) && pasa({ hace: null }));
  for (const roto of [{ hace: 'baila' }, { hace: 1 }, { vidas: 'x' }, { vidas: null }]) assert(!pasa(roto), JSON.stringify(roto));
});
prueba('validar rechaza a Doble Cara y a El Tragón mal armados', () => {
  const mal = (id: string, cambio: (n: any, j: any) => void): string[] => {
    const n = JSON.parse(JSON.stringify(nivel(id)));
    cambio(n, n.objetos.J);
    return validar(n);
  };
  for (const id of [DOBLE, TRAGON]) assert.deepStrictEqual(mal(id, () => undefined), []);
  const casos: [string, (n: any, j: any) => void, RegExp][] = [
    [DOBLE, (n) => { delete n.reglas; }, /girar propia/],
    [DOBLE, (_n, j) => { j.puas = true; }, /girar propia/],
    [DOBLE, (_n, j) => { j.aspecto = 'muro'; }, /aspecto \(doble\)/],
    [DOBLE, (_n, j) => { j.fases[1].patron[0].mueve = 30; }, /flota necesita/],
    [DOBLE, (_n, j) => { j.fases[1].patron[1].canal = 'nadie'; }, /flota necesita/],
    [DOBLE, (_n, j) => { delete j.fases[0].pide; }, /pide/],
    [TRAGON, (_n, j) => { j.aspecto = 'doble'; }, /aspecto \(tragon\)/],
    [TRAGON, (_n, j) => { delete j.fases[0].boca; }, /boca/],
    [TRAGON, (_n, j) => { j.fases[0].boca.mide = 0; }, /alto y mide/],
    [TRAGON, (n) => { n.objetos.B.fases = [2]; }, /para tragarse una caja/],
    [TRAGON, (_n, j) => { j.fases[1].patron.pop(); }, /para tragarse una pelota/],
    [TRAGON, (_n, j) => { j.fases[0].patron[0].vel = 2; }, /aspira necesita/],
    [TRAGON, (_n, j) => { j.fases[2].patron.pop(); }, /para romperle los dientes/],
    [TRAGON, (n) => { n.objetos.d.fases = [1]; }, /para romperle los dientes/],
    [TRAGON, (_n, j) => { j.fases[2].patron[1].canal = 'a'; }, /lengua necesita/],
    [TRAGON, (n) => { n.objetos.d.cuantos = 'tercio'; }, /cuantos/],
    [TRAGON, (_n, j) => { j.muerte = { vidas: 0 }; }, /necesita vidas/],
    [TRAGON, (_n, j) => { j.muerte = { vidas: 4, mas: 'x' }; }, /necesita vidas/],
  ];
  for (const [id, cambio, dice] of casos) { const e = mal(id, cambio); assert(e.some((x) => dice.test(x)), `${dice}: ${JSON.stringify(e)}`); }
});
prueba('El Tragón y Doble Cara suenan al avisar, al recibir y al cambiar de fase', () => {
  const m = armar(DOBLE, 2), una = oir(m, 660, doble), veces = (n: string) => una.filter((x) => x === n).length;
  assert.strictEqual(m.jefe!.fase, 2);
  assert.deepStrictEqual(['golpe', 'fase', 'vencido'].map(veces), [2, 1, 0]);
  const w = armar(TRAGON, 2), dos = oir(w, 495, tragon);
  assert(dos.includes('amenaza') && dos.includes('golpe'), dos.join());
});
prueba('al cambiar de fase nadie vuelve encima de otro, esté donde esté', () => {
  for (const fase of [2, 3]) for (const n of [2, 5, 8]) for (const cual of [0, n - 1]) for (let x = 11 * T; x < 25 * T; x += 5) {
    const m = armar(TRAGON, n, fase - 1), vivo = m.jugadores[cual];
    // El último pegó el golpe final; los demás estaban por volver.
    for (const j of m.jugadores) if (j !== vivo) j.muerto = 30;
    poner(vivo, x, vivo.y);
    m.pasarFase(fase);
    for (let t = 0; t < 90; t++) {
      const v = m.presentes();
      for (const a of v) for (const b of v) assert(a.id >= b.id || !toca(a, b), `fase ${fase}, ${n}: ${a.id} y ${b.id} en el mismo lugar, x ${x / T}, paso ${t}`);
      correr(m, 1, nada);
    }
    poner(m.jugadores[cual], 24.5 * T, vivo.y); correr(m, 5, nada);
    assert(m.jugadores.every((j) => !j.muerto), `fase ${fase}, ${n}: alguien no volvió, x ${x / T}`);
  }
});
