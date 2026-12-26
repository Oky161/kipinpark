// Los bots de la sala: agregarlos y sacarlos, qué niveles abren y cómo acompañan a personas simuladas.
import assert from 'assert';
import { Cerebro, sabenJugar } from '../../game/src/bots/cerebro';
import { Equipo } from '../../game/src/bots/equipo';
import { pasar } from '../../game/src/bots/andar';
import { escalera, torre } from '../../game/src/bots/torre';
import { abierto, ganados, ganar, hechos, practicas, siguiente } from '../../game/src/cliente/progreso';
import { Host } from '../../game/src/red/host';
import { Anfitrion, Canal, hayBots, leerSala, MAX, rechazo, Sala } from '../../game/src/red/sala';
import { VERSION } from '../../game/src/red/version';
import { DER, IZQ, Mundo, Nivel, SALTAR, T } from '../../game/src/sim/mundo';
import { enOrden, prueba } from '../marco';
import { jugar, Persona, PERSONAS } from '../personas';
import '../personas-saltos';
import '../personas-mezclas';
import '../personas-ultimo';
import { ESPERAN } from '../personas-clasicos/indice';

// ---------- La sala ----------
const sala = () => {
  let ultima: Sala | null = null;
  const a = new Anfitrion('ABC234', 'Host', (s) => { ultima = s; }, () => undefined, () => undefined);
  const sumar = (nombre: string) => {
    const c = { recibido: [] as any[], cerrado: false, enviar(m: unknown) { this.recibido.push(m); return true; }, cerrar() { this.cerrado = true; } };
    a.abrir(c as Canal, 0); a.recibir(c as Canal, { t: 'hola', nombre, v: VERSION }, 0);
    return c;
  };
  return { a, sumar, gente: () => ultima!.gente, ultima: () => ultima! };
};
prueba('los bots ocupan lugar, con un color que no usa nadie', () => {
  for (let vez = 0; vez < 30; vez++) {
    const s = sala();
    s.sumar('Ana');
    for (let i = 0; i < 9; i++) s.a.agregarBot();
    assert.strictEqual(s.gente().length, MAX);
    assert.strictEqual(new Set(s.gente().map((g) => g.color)).size, MAX);
    assert.deepStrictEqual(s.gente().map((g) => g.id).sort(), [1, 2, 3, 4, 5, 6, 7, 8]);
    assert.deepStrictEqual(s.sumar('Tarde').recibido, [{ t: 'error', motivo: 'llena' }]);
    // Al sacar uno se hace lugar.
    s.a.sacar(s.gente().find((g) => g.bot)!.id);
    s.sumar('Beto');
    assert.strictEqual(s.gente().filter((g) => !g.bot).length, 3);
    assert.strictEqual(new Set(s.gente().map((g) => g.id)).size, MAX);
  }
});
prueba('si alguien elige el color de un bot, el bot toma otro', () => {
  const s = sala();
  s.a.agregarBot();
  const de = s.gente().find((g) => g.bot)!.color;
  s.a.color(de);
  assert.strictEqual(s.gente()[0].color, de);
  assert.notStrictEqual(s.gente()[1].color, de);
  // Con la sala llena no queda ninguno libre: se cambian entre ellos.
  while (s.gente().length < MAX) s.a.agregarBot();
  const otro = s.gente()[3].color;
  s.a.color(otro);
  assert.deepStrictEqual([s.gente()[0].color, s.gente()[3].color], [otro, de]);
});
prueba('el host expulsa y a esa persona le llega el motivo', () => {
  const s = sala(), ana = s.sumar('Ana'), beto = s.sumar('Beto');
  s.a.sacar(s.gente().find((g) => g.nombre === 'Ana')!.id);
  assert.deepStrictEqual(ana.recibido[ana.recibido.length - 1], { t: 'error', motivo: 'expulsado' });
  assert(ana.cerrado && !beto.cerrado);
  assert.strictEqual(rechazo(ana.recibido[ana.recibido.length - 1]), 'Has sido expulsado de la sala.');
  s.a.sacar(1); s.a.sacar(99);
  assert.deepStrictEqual(s.gente().map((g) => g.nombre), ['Host', 'Beto']);
  // Nadie más puede: un pedido de un invitado no hace nada.
  s.a.agregarBot();
  s.a.recibir(beto as Canal, { t: 'sacar', id: s.gente()[2].id }, 0);
  assert.strictEqual(s.gente().length, 3);
});
prueba('quien entra ve cuáles son bots', () => {
  const s = sala();
  s.a.agregarBot();
  const c = s.sumar('Ana'), m = JSON.parse(JSON.stringify(c.recibido.filter((x) => x.t === 'sala').pop().s));
  const leida = leerSala(m)!;
  assert.deepStrictEqual(leida.gente.map((g) => !!g.bot), s.gente().map((g) => !!g.bot));
  assert(hayBots(leida));
  m.gente[0].bot = 'x';
  assert(!leerSala(m)!.gente[0].bot);
});

// ---------- Qué se puede jugar ----------
prueba('con bots se abren todos los que saben jugar y al sacarlos se cierran', () => {
  const lista = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, mundo: '1' })).concat([{ id: 'x', mundo: 'Duelos', modo: 'duelo' } as any]);
  const saben = (id: string) => 'bdx'.includes(id);
  const abre = (con: boolean, ...g: string[]) => lista.filter((_, i) => abierto(lista, i, new Set(g), con ? saben : undefined)).map((n) => n.id).join('');
  assert.strictEqual(abre(true), 'bd', 'sin ganar nada ya están los dos, y el duelo no');
  assert.strictEqual(abre(false), 'ax', 'sin bots, como siempre');
  // Ganar no cambia nada con bots. Sin bots, lo ganado y el que le sigue.
  assert.strictEqual(abre(true, 'b'), 'bd');
  assert.strictEqual(abre(false, 'b'), 'abcx');
  assert.strictEqual(siguiente(lista, new Set(['b']), 1, saben), 3);
  // Todo ganado: el primero que se pueda.
  assert.strictEqual(siguiente(lista, new Set(['a', 'b', 'c', 'd', 'e']), 0, saben), 1);
  assert.strictEqual(siguiente(lista, new Set(['b', 'd']), 3, saben), 1);
});
prueba('con el orden de verdad, los bots llegan a todos los que saben', () => {
  const lista = enOrden(), g = new Set<string>(), suyos = lista.filter((n) => sabenJugar(n.id) && !n.piloto);
  assert.strictEqual(suyos.length, 95);
  for (let i = 0; i < suyos.length; i++) g.add(lista[siguiente(lista, g, 0, sabenJugar)].id);
  assert.deepStrictEqual([...g].sort(), suyos.map((n) => n.id).sort());
});
prueba('lo ganado con bots abre niveles pero no cuenta para los logros', () => {
  const g = globalThis as any, antes = g.localStorage, datos = new Map<string, string>();
  g.localStorage = { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => datos.set(k, v) };
  try {
    ganar('a'); ganar('b', true);
    assert.deepStrictEqual([[...ganados()], [...practicas()], [...hechos(['a', 'b'].map((id) => ({ id, mundo: '1' })))]], [['a'], ['b'], ['a', 'b']]);
  } finally { g.localStorage = antes; }
});
prueba('sin bots, una práctica no abre nada hasta que se llega a ese nivel', () => {
  const g = globalThis as any, antes = g.localStorage, datos = new Map<string, string>();
  g.localStorage = { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => datos.set(k, v) };
  try {
    const lista = ['a', 'b', 'c', 'd'].map((id) => ({ id, mundo: '1' })), saben = (id: string) => 'bd'.includes(id);
    const abre = (juegan?: typeof saben) => lista.filter((_, i) => abierto(lista, i, hechos(lista, juegan), juegan)).map((n) => n.id).join('');
    ganar('b', true);
    assert.deepStrictEqual([abre(), abre(saben)], ['a', 'bd'], 'se salteó el primero: sin bots sigue todo cerrado');
    ganar('a');
    assert.strictEqual(abre(), 'abc', 'al llegar, la práctica vale y abre el que sigue');
    datos.clear(); ganar('b');
    assert.strictEqual(abre(), 'abc', 'ganado sin bots en la sala de otro, vale siempre');
  } finally { g.localStorage = antes; }
});
prueba('el host no empieza con bots un nivel que no saben, y al ganar saltea esos', () => {
  const g = globalThis as any, antes = [g.Worker, g.Blob, g.performance, URL.createObjectURL, URL.revokeObjectURL];
  let hora = 0;
  g.Worker = class { terminate(): void { /* nada */ } }; g.Blob = class { /* nada */ }; g.performance = { now: () => hora };
  URL.createObjectURL = () => ''; URL.revokeObjectURL = () => undefined;
  try {
    const lista = enOrden(), saben = lista.flatMap((n, i) => (sabenJugar(n.id) && !n.piloto ? [i] : [])), jugados: number[] = [];
    let espera = 0;
    const host: any = new Host(lista, (p) => { if (p.k === 'nivel') jugados.push(p.n); else if (p.k === 'espera') espera++; });
    const ganarlo = () => { host.mundo.fase = 'victoria'; for (let t = 0; t < 400 && host.mundo?.fase === 'victoria'; t++) { hora += 17; host.reloj.onmessage(); } };
    host.gente([1, 2], [2]);
    host.empezar(lista.findIndex((n) => !sabenJugar(n.id)));
    assert.deepStrictEqual(jugados, []);
    host.empezar(saben[0]);
    for (let i = 0; i < saben.length; i++) ganarlo();
    assert.deepStrictEqual(jugados, saben);
    assert(espera > 0, 'después del último vuelve a la sala');
    // Entra alguien en lugar del bot: sigue con cualquiera.
    host.gente([1, 2]); host.empezar(saben[0]); ganarlo();
    assert.strictEqual(jugados[jugados.length - 1], saben[0] + 1);
    host.cerrar?.();
  } finally { [g.Worker, g.Blob, g.performance, URL.createObjectURL, URL.revokeObjectURL] = antes; }
});

// ---------- Cómo juegan ----------
/** Personas y bots. En total van de 2 a 8. */
type Mezcla = [number, number];
const COMUNES: Mezcla[] = [[1, 1], [2, 1], [1, 3], [2, 2], [3, 1], [1, 5], [2, 5], [1, 7], [4, 4]];
/** Donde se piden menos: un tropiezo de las personas simuladas hace perder a todos. */
const MEZCLAS: Record<string, Mezcla[]> = {
  '01-un-hombro-amigo': [[1, 1], [1, 2], [1, 3], [2, 2], [1, 5], [1, 7]],
  '28-mano-larga': COMUNES.filter(([n]) => n < 4),
  '70-el-rodador': [[1, 1], [1, 2], [1, 3], [2, 2], [1, 5]],
};
/** Varias personas simuladas saltan a la vez y se estorban entre ellas: ahí se prueba con una o dos. */
const POCAS = COMUNES.filter(([n]) => n < 3);
Object.assign(MEZCLAS, {
  '02-empujon': POCAS.filter(([n, b]) => n + b < 7 || n === 1),
  '14-se-viene-la-niebla': POCAS,
  '12-quietos': [[1, 1], [2, 1], [1, 2], [1, 3]],
});
// Un rayo reinicia a todos, y entre varias personas simuladas se empujan justo ahí.
Object.assign(MEZCLAS, {
  '24-rayos': POCAS, '13-a-oscuras': COMUNES.filter(([n]) => n < 4),
  '73-un-tuki-por-el-techo': COMUNES.filter(([n]) => n < 4), '21-cajas-de-colores': COMUNES.filter(([n]) => n < 4),
});
// Pasan de a uno: con tantos no alcanzan los tres minutos.
Object.assign(MEZCLAS, { '39-cada-uno-la-suya': COMUNES.filter(([n, b]) => !(n === 2 && b === 5)) });
// Los que se juegan apretados: con cuatro personas simuladas, alguna siempre queda afuera del ascensor, del puente o de los pisos. En la pelota, las que esperan se la traban a la que la lleva.
Object.assign(MEZCLAS, {
  '03-subida-completa': COMUNES.filter(([n, b]) => n < 2 || (n < 4 && n + b < 7)), '04-pisos-timidos': COMUNES.filter(([n, b]) => n < 3 && n + b < 7),
  '06-puente-apurado': COMUNES.filter(([n]) => n < 3),
  '32-pelota': COMUNES.filter(([n, b]) => n < 2 || n + b < 4), '40-un-reloj-cada-uno': COMUNES.filter(([n, b]) => n < 4 && n + b < 7),
});
// Salas nuevas. Se sale de un ascensor lleno, o cada uno le sostiene el piso a otro que también tiene que saber: con tres o cuatro personas simuladas siempre hay una que se adelanta.
Object.assign(MEZCLAS, {
  '133-debajo-del-ascensor': COMUNES.filter(([n, b]) => n < 2 || (n < 4 && n + b < 7)), '121-piso-prestado': COMUNES.filter(([n, b]) => n < 3 && n + b < 8),
  // Con ocho, la escalera de la lámpara no entra entre la segunda puerta y la plataforma.
  '128-dos-puertas-un-boton': COMUNES.filter(([n, b]) => n + b < 8),
  '146-hasta-la-mitad': COMUNES.filter(([n]) => n < 4), '147-de-una-sola-mano': COMUNES.filter(([n]) => n < 4),
  '65-relevo-de-aire': COMUNES.filter(([n]) => n < 4),
});
// Cada uno tiene sus 30 segundos y los relojes son para quien cruza último: con tres personas simuladas o con ocho, alguna pisa un reloj ajeno o llega tarde.
Object.assign(MEZCLAS, { '172-dos-relojes-en-el-camino': COMUNES.filter(([n, b]) => n < 3 && n + b < 8) });
// Atadas, cuatro personas simuladas que se frenan cada una por su lado se arrastran al pozo o a las calaveras.
Object.assign(MEZCLAS, { '11-atados': COMUNES.filter(([n]) => n < 4), '123-al-mismo-paso': COMUNES.filter(([n]) => n < 4) });
// Una persona simulada se distrae cada tanto: si le toca arriba de las puntas empiezan de nuevo, y dos vueltas no entran en tres minutos.
Object.assign(MEZCLAS, { '78-aleteo-a-oscuras': COMUNES.filter(([n]) => n < 2) });
// Después del puente hay cinco casillas: con siete u ocho y más de una persona simulada, no hay por dónde salir del pie de la escalera.
Object.assign(MEZCLAS, { '130-puente-agrietado': COMUNES.filter(([n, b]) => n < 2 || n + b < 7) });
// En la plataforma entran siete justos: cuatro personas simuladas no se acomodan entre ellas y la última queda afuera.
Object.assign(MEZCLAS, { '195-barra-corta-camino-largo': COMUNES.filter(([n]) => n < 4) });
// En "Lanzados en verde", con cuatro personas simuladas tardan entre 145 y 180 segundos, justo el límite. En "Techo a ciegas" ocho entran apretados donde se dan vuelta, y cuatro personas simuladas no se acomodan entre ellas.
Object.assign(MEZCLAS, { '115-lanzados-en-verde': COMUNES.filter(([n]) => n < 4), '111-techo-a-ciegas': COMUNES.filter(([n]) => n < 4) });
// La plataforma espera un segundo y la cámara no para: atados de a siete u ocho, el de atrás queda abajo o colgado.
Object.assign(MEZCLAS, { '114-atados-y-empujados': COMUNES.filter(([n, b]) => n + b < 7) });
// La barra es de todos: varias personas simuladas que se empujan junto al botón la gastan entre ellas.
Object.assign(MEZCLAS, { '29-poca-energia': POCAS.filter(([n, b]) => !(n === 2 && b === 2)) });
// Contra "El Tragón", cuatro personas simuladas se estorban con las pelotas y al subir a la tarima: ganan, pero no siempre en tres minutos.
Object.assign(MEZCLAS, { '117-el-tragon': COMUNES.filter(([n]) => n < 4) });
/** Una persona y `n` bots en un nivel, para mirar algo puntual. */
const conBots = (id: string, n: number) => {
  const ids = Array.from({ length: n + 1 }, (_, i) => i + 1), m = new Mundo(enOrden().find((q) => q.id === id)!, ids), c = new Cerebro(id, ids.slice(1));
  return { m, yo: m.jugadores[0], paso: (teclas: number) => { const e = new Map([[1, teclas]]); c.pensar(m, e).forEach((v, k) => e.set(k, v)); m.paso(e); } };
};
prueba('los bots siguen a la persona: el borde de la cámara no la frena', () => {
  const frenada = (id: string, n: number) => {
    let pasos = 0;
    const r = jugar(enOrden().find((q) => q.id === id)!, id, Object.values(PERSONAS[id])[0], 1, n, 1, 60 * 120, 2, (m) => { if (m.tiron.lado & 2 && m.jugadores[0].x === Math.max(...m.jugadores.map((j) => j.x))) pasos++; });
    assert(r.gano, `${id} con ${n}: no terminaron`);
    return pasos;
  };
  for (const n of [1, 3, 5]) assert(frenada('23-escudo', n) < 60, `el escudo con ${n} bots`);
  for (const n of [1, 3, 5]) assert(frenada('24-rayos', n) < 60 * 25, `los rayos con ${n} bots`);
});
prueba('con una persona parada encima en el ascensor, el bot se queda quieto', () => {
  for (const n of [1, 2, 5]) {
    const { m, yo, paso } = conBots('03-subida-completa', n), a = m.ascensores[0], abajo = m.jugadores[1];
    for (let t = 0; t < 900 && a.y > a.base - 24; t++) paso(yo.x < a.x + 40 ? DER : 0);
    yo.x = abajo.x + 3; yo.y = abajo.y - yo.h; yo.vy = 0;
    let giros = 0;
    for (let t = 0; t < 400; t++) { const antes = abajo.dir; paso(0); if (abajo.dir !== antes) giros++; }
    assert(giros < 3, `con ${n} bots cambió de lado ${giros} veces`);
  }
});
prueba('con una persona de escalón arriba de la caja, un bot sube y aprieta el botón', () => {
  for (const n of [1, 2]) for (const lejos of [0, 4]) {
    const { m, yo, paso } = conBots('02-empujon', n), caja = m.bloques[0], pared = 19 * T, meta = pared - yo.w - lejos;
    for (let t = 0; t < 1500 && caja.x + caja.w < pared; t++) paso(DER);
    yo.x = meta; yo.y = caja.y - yo.h; yo.vy = 0;
    for (let t = 0; t < 900 && !m.botones[0].activo; t++) paso(0);
    assert(m.botones[0].activo, `con ${n} bots y a ${lejos} de la pared, nadie llegó al botón`);
  }
});
const compartido = (id: string) => !!enOrden().find((n) => n.id === id)!.reglas?.compartido;
// Con una sola persona y siete bots en fila, el tragón los alcanza en la cinta.
Object.assign(MEZCLAS, { '124-con-la-caja-a-cuestas': COMUNES.filter(([n, b]) => !(n === 1 && b === 7)) });
const campana = enOrden(), LIMITE = 60 * 180;
/** Con un pozo profundo en el medio, o con una torre de ocho entre rayos, se tarda más. */
const largo = (id: string) => (/^(24|38)/.test(id) ? 1.5 : 1) * LIMITE;
for (const [id, formas] of Object.entries(PERSONAS)) {
  const nivel = campana.find((n) => n.id === id)!, demora = compartido(id) ? 0 : 2;
  for (const [como, persona] of Object.entries(formas)) for (const [n, b] of MEZCLAS[id] ?? COMUNES) {
    prueba(`bots en ${id}, ${como}: ${n} y ${b}`, () => {
      const r = jugar(nivel, id, persona, n, b, 1, largo(id), demora);
      assert(r.gano, `no terminaron en ${largo(id) / 60} s, con ${r.intentos} intentos`);
      return `(${Math.round(r.pasos / 60)} s)`;
    });
  }
  // En la sala el orden de la fila se sortea: las personas también salen del otro lado de los bots.
  for (const [como, persona] of Object.entries(formas)) for (const b of [1, 3]) prueba(`bots en ${id}, ${como}, con la persona adelante: 1 y ${b}`, () => {
    const r = jugar(nivel, id, persona, 1, b, 1, largo(id), demora, undefined, true);
    assert(r.gano, `no terminaron en ${largo(id) / 60} s, con ${r.intentos} intentos`);
    return `(${Math.round(r.pasos / 60)} s)`;
  });
  // Complemento, no reemplazo: si las personas no hacen nada, los bots no ganan por ellas.
  prueba(`los bots no resuelven solos ${id}`, () => {
    const quieta: Persona = () => 0;
    for (const b of [1, 3, 7]) assert(!jugar(nivel, id, quieta, 1, b, 1, 60 * 40, demora).gano, `ganaron ${b} bots solos`);
  });
}

// ---------- Arrancar, no marearse y cambiar de papel ----------
const nivelDe = (id: string): Nivel => campana.find((n) => n.id === id)!;
/** Personas que no siguen ningún plan. */
const SUELTAS: Record<string, Persona> = {
  'camina y para': (m) => (m.tick < 180 ? DER : 0),
  'va y viene': (m) => (m.tick % 120 < 50 ? DER : m.tick % 120 >= 60 && m.tick % 120 < 110 ? IZQ : 0),
  'da pasitos': (m) => (m.tick % 50 < 8 ? DER : m.tick % 50 > 25 && m.tick % 50 < 33 ? IZQ : 0),
  'salta en el lugar': (m) => (m.tick < 120 ? DER : m.tick % 45 < 12 ? SALTAR : 0),
};
for (const id of Object.keys(PERSONAS)) {
  prueba(`los bots arrancan sin esperar en ${id}`, () => {
    // En "29" cada paso gasta la barra: si la persona no se mueve, la esperan un rato antes de llevarla.
    // En algunos de "Clásicos" el primer papel es de la persona: se lo dejan un momento.
    if (id.startsWith('29') || ESPERAN.has(id)) return;
    for (const b of [1, 3, 7]) {
      // En "15" y en "107" primero se va para la izquierda.
      let primera = -1, espera = false;
      const primero = /^(15|107)-/.test(id) ? IZQ : DER;
      jugar(nivelDe(id), id, () => 0, 1, b, 1, 60, 0, (m, teclas, paso) => { espera = compartido(id) && (m.reparto.get(1)! & primero) > 0; if (paso >= 0 && primera < 0 && [...teclas].some(([i, t]) => i > 1 && t)) primera = paso; });
      // Con un personaje para todos, si la primera tecla le toca a la persona, la esperan.
      if (!espera) assert(primera >= 0 && primera < 30, `con ${b}, el primero se movió en el paso ${primera}`);
    }
  });
  // En "36" corren pelotas que rebotan para los dos lados: ahí van y vienen con motivo, y se pide menos.
  const tope = id.startsWith('36') ? 1000 : id.startsWith('07') ? 440 : 340;
  if (!compartido(id)) prueba(`los bots no van y vienen sin fin en ${id}`, () => {
    for (const [como, persona] of Object.entries({ ...SUELTAS, ...PERSONAS[id] })) for (const b of [1, 2, 3, 5, 7]) {
      const dir = new Map<number, number>(), vueltas = new Map<number, number[]>(), mal = new Map<number, number>();
      let mundo: Mundo | null = null;
      jugar(nivelDe(id), id, persona, 1, b, 1, 60 * 40, 2, (m, teclas, paso) => {
        // Al reintentar empieza la cuenta de nuevo.
        if (m !== mundo) { mundo = m; vueltas.clear(); if (Math.max(0, ...mal.values()) < tope) mal.clear(); }
        for (const [i, t] of teclas) {
          const s = t & DER ? 1 : t & IZQ ? -1 : 0;
          if (i === 1 || !s) continue;
          if (dir.get(i) === -s) vueltas.set(i, [...(vueltas.get(i) ?? []), paso].filter((p) => paso - p < 120));
          dir.set(i, s);
          if ((vueltas.get(i) ?? []).filter((p) => paso - p < 120).length >= 6) mal.set(i, (mal.get(i) ?? 0) + 1);
        }
      });
      const peor = Math.max(0, ...mal.values());
      assert(peor < tope, `${como}, con ${b}: ${peor} pasos yendo y viniendo`);
    }
  });
}

/** Una partida con la persona 1 manejada a mano y los demás bots. */
const partida = (id: string, bots: number) => {
  const ids = Array.from({ length: bots + 1 }, (_, i) => i + 1), m = new Mundo(nivelDe(id), ids), c = new Cerebro(id, ids.slice(1));
  const seguir = (pasos: number, teclas: (m: Mundo) => number, hasta: () => boolean = () => false) => {
    for (let t = 0; t < pasos && m.fase === 'jugando'; t++) {
      if (hasta()) return true;
      const e = new Map([[1, teclas(m) | (m.jugadores[0].salto && m.jugadores[0].vy < 0 ? SALTAR : 0)]]);
      for (const [i, b] of c.pensar(m, e)) e.set(i, b);
      m.paso(e);
    }
    return hasta();
  };
  return { m, yo: m.jugadores[0], bot: m.jugadores[1], seguir };
};
prueba('en Escalón el bot hace de escalón y, si la persona se ofrece, cambia y se sube', () => {
  const { m, yo, bot, seguir } = partida('01-un-hombro-amigo', 1), pared = 14 * T;
  const alaPared = () => (yo.x + yo.w < pared ? DER | (yo.x > bot.x - 20 && yo.x < bot.x && m.tick % 2 ? SALTAR : 0) : 0);
  assert(seguir(900, alaPared, () => yo.x + yo.w >= pared && !!yo.piso), 'no llega a la pared');
  // Salta contra la pared: el bot viene a ponerse al lado.
  assert(seguir(300, () => (m.tick % 40 < 12 ? SALTAR : 0), () => !!bot.piso && yo.x - bot.x - bot.w < 3 && yo.x > bot.x), 'no viene a hacer de escalón');
  assert(bot.x < pared, 'todavía no cruzó');
  // Se queda quieta: ahora sube él.
  assert(seguir(400, () => 0, () => bot.x > pared), 'no cambia de papel');
});
prueba('en Escalón el bot suelta el botón si lo toma la persona, y vuelve si ella lo deja', () => {
  const { m, yo, bot, seguir } = partida('01-un-hombro-amigo', 2), otro = m.jugadores[2];
  // Uno quedó del otro lado, y el tercero, atrás y dormido en el aire de la cuenta: siempre falta alguien.
  yo.x = 17 * T; bot.x = 18 * T; otro.x = 2 * T;
  const sobre = (q: { x: number; w: number }) => q.x + q.w > 19 * T && q.x < 21 * T, quieto = () => { otro.x = 2 * T; return 0; };
  assert(seguir(120, quieto, () => sobre(bot)), 'no va al botón');
  bot.x = 16 * T; yo.x = 19 * T + 4;
  assert(seguir(60, quieto) === false && !sobre(bot), 'no le deja el botón a la persona');
  yo.x = 15 * T;
  assert(seguir(200, quieto, () => sobre(bot)), 'no vuelve a tomarlo');
});
prueba('la escalera junta los que hacen falta y la persona pasa la pared', () => {
  assert.deepStrictEqual([2, 3, 4, 5].map((c) => escalera(c * T).length), [1, 3, 6, 6]);
  for (const alta of [3, 4]) {
    const filas = Array.from({ length: 12 }, (_, y) => (y >= 10 ? '#'.repeat(40) : `.${y === 9 ? 'P' : '.'}`.padEnd(20, '.') + (y >= 10 - alta ? '#' : '.').repeat(20)));
    const hacen = escalera(alta * T).length, ids = Array.from({ length: hacen + 1 }, (_, i) => i + 1);
    const m = new Mundo({ nombre: 'x', pista: '', mapa: filas, objetos: {} } as unknown as Nivel, ids), e = new Equipo(new Set(ids.slice(1))), yo = m.jugadores[0];
    let firme = 0;
    for (let t = 0; t < 2400 && yo.x < 20 * T; t++) {
      // La persona espera a que esté armada y recién ahí sube.
      firme = e.suyos(m).every((j) => j.piso && j.x > 20 * T - 45) ? firme + 1 : 0;
      if (firme > 30 || yo.x > 20 * T - 60) firme = 1000;
      const teclas = new Map([[1, firme >= 1000 ? DER | (yo.piso ? (t % 2 ? SALTAR : 0) : yo.vy < 0 ? SALTAR : 0) : 0]]);
      e.mirar(m, teclas);
      const fila = e.suyos(m).sort((a, b) => b.x - a.x);
      for (const j of e.suyos(m)) teclas.set(j.id, (e.bajando(m, j) ?? torre(m, j, e, 20 * T - j.w - 1, alta * T, fila, 10 * T) ?? 0) | (j.vy < 0 ? SALTAR : 0));
      m.paso(teclas);
    }
    assert(yo.x >= 20 * T, `no pasa la pared de ${alta}: ${JSON.stringify(m.jugadores.map((j) => [j.x, j.y]))}`);
  }
});
prueba('el bot no toca la caja hasta que la persona la empuja, y ahí se suma', () => {
  const { m, seguir } = partida('02-empujon', 1), caja = m.bloques[0], x = caja.x;
  assert(!seguir(600, () => 0, () => caja.x !== x), 'la empujó sin la persona');
  assert(seguir(900, () => DER, () => caja.x > x + 2 * T), 'no la ayuda a empujar');
});
prueba('con dos botones, si la persona sostiene el que abre, el bot va al que lo deja abierto', () => {
  for (const [id, suelta, fija] of [['52-por-el-techo', 1, 2]] as const) {
    const { m, yo, seguir } = partida(id, 1), b = m.botones[suelta];
    assert(!seguir(600, () => 0, () => m.botones[fija].activo || b.activo), `${id}: eligió antes que la persona`);
    assert(seguir(900, () => pasar(m, yo, b.x + 2), () => b.activo), `${id}: la persona no llega al botón`);
    assert(seguir(1800, () => 0, () => m.botones[fija].activo), `${id}: el bot no toma el otro`);
  }
});
prueba('en Ascensor los bots salen con la persona y, si queda abajo, vuelven a buscarla', () => {
  const { m, yo, seguir } = partida('03-subida-completa', 3), a = m.ascensores[0], fin = a.x + a.w, bots = m.jugadores.slice(1);
  assert(seguir(1500, () => (yo.x < a.x + 16 ? DER : 0), () => a.y === a.tope), 'no se juntan en el ascensor');
  assert(!seguir(180, () => 0, () => bots.some((q) => q.x > fin)), 'salieron antes que la persona');
  // Amaga y se queda: los bots salen, ella baja sola y no puede volver a subir.
  assert(seguir(200, () => (yo.x < fin - 60 ? DER : 0), () => bots.some((q) => q.x > fin)), 'no salen con ella');
  assert(seguir(1200, () => 0, () => a.y > a.tope + 1.5 * T && bots.every((q) => q.x < fin)), 'la dejaron abajo');
  assert(seguir(1500, () => 0, () => a.y === a.tope), 'no la vuelven a subir');
});
prueba('en El imán los bots no lo agarran antes que la persona, y aprietan el último botón', () => {
  const { m, yo, seguir } = partida('54-el-iman', 3), bots = m.jugadores.slice(1), [abre, puente, ultimo] = m.botones;
  assert(!seguir(600, () => 0, () => bots.some((q) => m.poder(q))), 'lo agarró un bot');
  assert(seguir(900, () => (yo.x < abre.x + 8 ? DER : 0), () => abre.activo), 'la persona no abre la pared');
  assert(seguir(900, () => (yo.x < puente.x + 8 ? DER : 0), () => ultimo.activo), 'nadie aprieta el último');
  assert(m.poder(yo) && !m.poder(bots[0]));
});
prueba('en Bichos un bot hace de escalón cuando la persona salta abajo de la semilla, y no antes', () => {
  const { m, yo, seguir } = partida('07-la-ronda', 2), x = 29 * T - 14, bots = m.jugadores.slice(1);
  m.bichos = []; m.semillas = m.semillas.filter((s) => s.x > 29 * T && s.x < 32 * T);
  const pie = () => bots.some((q) => q.piso && Math.abs(q.x - yo.x) < 16);
  yo.x = x; for (const q of bots) q.x = 28 * T - q.id * 14;
  assert(!seguir(40, () => 0, pie), 'se adelantó');
  assert(seguir(300, () => (m.tick % 40 < 12 ? SALTAR : 0), pie), 'no hizo de escalón');
});
prueba('en Cada uno la suya los bots juntan solo las propias, cuando la persona ya llegó', () => {
  const { m, seguir } = partida('39-cada-uno-la-suya', 2), antes = m.semillas.length;
  assert(!seguir(400, () => 0, () => m.semillas.length < antes), 'juntaron antes de que llegue');
});
prueba('en Rayos los bots no se queman si la persona se queda del otro lado', () => {
  const { m, yo, seguir } = partida('24-rayos', 5);
  // Está del otro lado de los tres primeros: ellos tienen que cruzarlos solos, cada uno a su tiempo.
  yo.x = 32 * T;
  assert(seguir(3600, () => 0, () => m.jugadores.every((q) => q.x > 21 * T)), 'no cruzaron todos');
  assert.strictEqual(m.fase, 'jugando');
});
prueba('en Semáforo los bots se quedan quietos con la luz roja', () => {
  const { m, seguir } = partida('12-quietos', 3);
  let rojos = 0, vidas = 0;
  seguir(1800, () => {
    if (m.senal() === 2) rojos++;
    vidas = Math.max(vidas, m.jugadores.filter((q) => q.muerto).length);
    return m.senal() === 0 && m.jugadores[0].x < 12 * T ? DER : 0;
  });
  assert(rojos > 60 && !vidas && m.fase === 'jugando', `${rojos} pasos en rojo, ${vidas} caídos, ${m.fase}`);
});
