// La sala y lo que viaja por la red.
import assert from 'assert';
import { Eco } from '../../game/src/red/eco';
import { Reproductor } from '../../game/src/cliente/dibujo/reproductor';
import { ColaTeclas } from '../../game/src/red/cola';
import { Anfitrion, Canal, codigoPegado, Lector, leerPaquete, leerSala, limpiarCodigo, rechazo, Sala } from '../../game/src/red/sala';
import { OTRA_VERSION, VERSION } from '../../game/src/red/version';
import { DER, IZQ, Mundo, SALTAR, TECLAS } from '../../game/src/sim/mundo';
import { conPoder, subidos } from '../escenas';
import { niveles, prueba } from '../marco';

prueba('un toque corto no se pierde aunque llegue todo junto', () => {
  const c = new ColaTeclas(), paso = () => c.avanzar().get(1) ?? 0;
  c.poner(1, SALTAR); c.poner(1, 0);
  assert.deepStrictEqual([paso(), paso(), paso()], [SALTAR, 0, 0]);
  // Soltar y volver a apretar son dos toques.
  c.poner(1, SALTAR); paso(); c.poner(1, 0); c.poner(1, SALTAR);
  assert.deepStrictEqual([paso(), paso()], [0, SALTAR]);
  // Teclas distintas entran en el mismo paso.
  c.poner(1, 0); paso();
  c.poner(1, SALTAR | DER); c.poner(1, DER);
  assert.deepStrictEqual([paso(), paso()], [SALTAR | DER, DER]);
  for (let i = 0; i < 50; i++) c.poner(1, i % 2 ? SALTAR : 0);
  for (let i = 0; i < 6; i++) paso();
  assert.strictEqual(paso(), SALTAR);
  c.dejar([2]);
  assert.strictEqual(paso(), 0);
});
prueba('el movimiento se ve parejo aunque la red sea irregular', () => {
  const r = new Reproductor();
  const demora = (i: number) => 10 + ((i * 7919) % 25);
  const llegadas = Array.from({ length: 600 }, (_, i) => ({ tick: i, en: i * (1000 / 60) + demora(i) }));
  let k = 0, antes = NaN, peor = 0, atraso = 0;
  for (let t = 0; t < 9500; t += 1000 / 60) {
    while (k < llegadas.length && llegadas[k].en <= t) { r.agregar({ tick: llegadas[k].tick } as any, llegadas[k].en); k++; }
    const v = r.mirar(t);
    if (!v) continue;
    const pos = v.a.tick + (v.b.tick - v.a.tick) * v.k;
    if (t > 3000) { peor = Math.max(peor, Math.abs(pos - antes - 1)); atraso = Math.max(atraso, t - pos * (1000 / 60)); }
    antes = pos;
  }
  assert(peor < 0.5, `salto de ${peor.toFixed(2)} pasos`);
  assert(atraso < 80, `atraso de ${atraso.toFixed(0)} ms`);
  return `(salto máx ${peor.toFixed(2)} pasos, atraso ${atraso.toFixed(0)} ms)`;
});
/** El nombre de quien no puso ninguno. */
const TUKI = /^Tuki[1-9][0-9]$/;
const sala = () => {
  const teclas: number[][] = [], pausas: number[] = [];
  let ultima: Sala | null = null;
  const a = new Anfitrion('ABC234', 'Host', (s) => { ultima = s; }, (id, b) => teclas.push([id, b]), (id) => pausas.push(id));
  let van = 0;
  const sumar = (nombre: unknown = `Bot ${++van}`) => {
    const c = { recibido: [] as any[], cerrado: false, enviar(m: unknown) { this.recibido.push(m); return true; }, cerrar() { this.cerrado = true; } };
    a.abrir(c as Canal, 0); a.recibir(c as Canal, { t: 'hola', nombre, v: VERSION }, 0);
    return c;
  };
  return { a, teclas, pausas, sumar, gente: () => ultima!.gente };
};
prueba('la sala admite 8, rechaza al noveno y reusa lugares', () => {
  const s = sala();
  const cs = Array.from({ length: 7 }, () => s.sumar());
  assert.strictEqual(s.gente().length, 8);
  assert.deepStrictEqual(s.sumar().recibido, [{ t: 'error', motivo: 'llena' }]);
  s.a.cerrar(cs[2]);
  assert.strictEqual(s.gente().length, 7);
  s.sumar();
  assert.deepStrictEqual(s.gente().map((g) => g.id).sort(), [1, 2, 3, 4, 5, 6, 7, 8]);
});
prueba('cada muerte se cuenta una vez, a quien murió, y se avisa en el momento', () => {
  const s = sala(), c = s.sumar(), n = niveles.find((q) => q.id.startsWith('01-'))!, m = new Mundo(n, [1, 2]);
  const muertes = () => s.gente().map((g) => g.muertes), foto = (...muertos: number[]) => {
    const f = m.foto();
    s.a.publicar({ k: 'foto', f: { ...f, js: f.js.map((j) => ({ ...j, muerto: muertos.includes(j.id) })) } });
  };
  s.a.publicar({ k: 'nivel', n: 0 });
  foto(); foto(2); foto(2); foto(2);
  assert.deepStrictEqual(muertes(), [0, 1]);
  assert.strictEqual(leerSala(c.recibido.filter((q) => q.t === 'sala').pop().s)!.gente[1].muertes, 1);
  // Vuelve y cae otra vez; al reiniciar, quien seguía muerto arranca de cero.
  foto(); foto(2); s.a.publicar({ k: 'nivel', n: 0 }); foto(1, 2); s.a.publicar({ k: 'espera' });
  assert.deepStrictEqual(muertes(), [1, 3]);
  // Las del nivel siguen al reintentar y se borran al cambiar de nivel.
  assert.deepStrictEqual(s.gente().map((g) => g.aca), [1, 3]);
  s.a.publicar({ k: 'nivel', n: 1 });
  assert.deepStrictEqual([muertes(), s.gente().map((g) => g.aca)], [[1, 3], [0, 0]]);
});
prueba('el código se entiende pegado de cualquier forma', () => {
  for (const s of ['CAYCA2', 'cayca2', ' C A Y C A 2 ', 'C\nA\nY\nC\nA\n2', 'https://ejemplo.com/juego/?v=1&sala=CAYCA2#x',
    'CAYhttps://ejemplo.com/?sala=cayca2']) {
    assert.strictEqual(limpiarCodigo(s), 'CAYCA2', s);
    assert.strictEqual(codigoPegado(s), 'CAYCA2', s);
  }
  for (const s of ['', 'CAY', 'CAYCA23', 'hola mundo', 'nos vemos', 'soy yo', 'CAY-A2', 'CAYCA0', 'https://ejemplo.com/', 'https://ejemplo.com/?sala=CAY']) {
    assert.strictEqual(codigoPegado(s), null, s);
  }
});
prueba('la sala frena abusos y datos inválidos', () => {
  const s = sala();
  const largo = s.sumar('x'.repeat(5000));
  s.sumar({ malo: 1 });
  assert.deepStrictEqual(s.gente().slice(0, 2).map((g) => g.nombre), ['Host', 'x'.repeat(8)]);
  assert.match(s.gente()[2].nombre, TUKI);
  s.a.recibir(largo, { t: 'teclas', b: 999 }, 0);
  s.a.recibir(largo, { t: 'teclas', b: 'x' }, 0);
  assert.deepStrictEqual(s.teclas, [[2, 999 & TECLAS]]);
  for (let i = 0; i < 200; i++) s.a.recibir(largo, { t: 'vivo' }, 1);
  assert(largo.cerrado);
  assert.strictEqual(s.gente().length, 2);
  s.a.latido(60000);
  assert.strictEqual(s.gente().length, 1);
});
prueba('cualquiera pausa, sin poder abusar', () => {
  const s = sala(), g = s.sumar();
  s.a.pausa();
  for (const t of [1000, 1100, 1200, 1500]) s.a.recibir(g as Canal, { t: 'pausa' }, t);
  assert.deepStrictEqual(s.pausas, [1, 2, 2]);
  assert.deepStrictEqual(leerPaquete({ k: 'pausa', de: 3 }, 5), { k: 'pausa', de: 3 });
  assert.strictEqual(leerPaquete({ k: 'pausa', de: 99 }, 5), null);
});
prueba('el host devuelve el eco tal cual, y solo a quien está en la sala', () => {
  const s = sala(), g = s.sumar(), afuera = { recibido: [] as any[], enviar(m: unknown) { this.recibido.push(m); return true; }, cerrar() {} };
  g.recibido.length = 0;
  s.a.recibir(g as Canal, { t: 'eco', n: 7, extra: 'x' }, 0);
  assert.deepStrictEqual(g.recibido, [{ t: 'eco', n: 7 }]);
  for (const n of [0, -1, 1.5, NaN, 2 ** 60, '7', null, undefined, [7], { n: 7 }]) s.a.recibir(g as Canal, { t: 'eco', n }, 0);
  assert.strictEqual(g.recibido.length, 1);
  s.a.abrir(afuera as Canal, 0);
  s.a.recibir(afuera as Canal, { t: 'eco', n: 1 }, 0);
  assert.deepStrictEqual(afuera.recibido, []);
});
prueba('el ping se suaviza, va de a uno y no se deja engañar', () => {
  const salen: any[] = [], e = new Eco((m) => salen.push(m)), vuelta = (sale: number, tarda: number) => { e.latido(sale); e.leer({ ...salen[salen.length - 1] }, sale + tarda); };
  assert.strictEqual(e.ping(0), null);
  vuelta(0, 40);
  assert.strictEqual(e.ping(500), 40);
  // Una demora suelta mueve poco el número.
  vuelta(1000, 80);
  assert.strictEqual(e.ping(1500), 50);
  for (let i = 2; i < 40; i++) vuelta(i * 1000, 80);
  assert(Math.abs(e.ping(39500)! - 80) < 1);
  // Mientras no vuelve no sale otro, y el número crece con la espera.
  e.latido(40000); e.latido(41000); e.latido(42000);
  assert.strictEqual(salen.length, 41);
  assert.strictEqual(e.ping(42000), 2000);
  // Uno viejo, inventado o roto no cuenta.
  for (const m of [salen[0], { t: 'eco', n: 99 }, { t: 'eco' }, { t: 'eco', n: 'x' }, null, 5]) e.leer(m, 42000);
  assert.strictEqual(e.ping(42000), 2000);
  e.leer(salen[40], 40080);
  assert(e.ping(42000)! < 81);
  // Repetido, tampoco.
  e.leer(salen[40], 49000);
  assert(e.ping(49000)! < 81);
});
prueba('los nombres quedan cortos y sin signos raros', () => {
  const s = sala();
  for (const n of ['  Ana María de los Ángeles', '\u202Eojo<b>', 'Z\u0351\u0352\u0353algo', '😀😀', 'Ñandú 7']) s.sumar(n);
  const nombres = s.gente().slice(1).map((g) => g.nombre);
  assert.match(nombres[3], TUKI);
  assert.deepStrictEqual(nombres.filter((_, i) => i !== 3), ['Ana Marí', 'ojob', 'Zalgo', 'Ñandú 7']);
});
prueba('los invitados ven el nivel que marca el host', () => {
  const s = sala(), g = s.sumar(), ultima = () => leerSala(g.recibido.filter((m) => m.t === 'sala').pop().s)!.elegido;
  assert.strictEqual(ultima(), -1);
  s.a.elegir(4);
  assert.strictEqual(ultima(), 4);
  const van = g.recibido.length;
  s.a.elegir(4);
  assert.strictEqual(g.recibido.length, van);
  s.a.recibir(g as Canal, { t: 'elegir', n: 9 }, 0);
  assert.strictEqual(ultima(), 4);
  const otro = s.sumar();
  assert.strictEqual(otro.recibido[0].s.elegido, 4);
});
prueba('no se entra con un nombre que ya está en la sala', () => {
  const s = sala();
  const ana = s.sumar('Ana');
  for (const n of ['Ana', ' ANA ', 'host']) {
    const [m] = s.sumar(n).recibido;
    assert.deepStrictEqual(m, { t: 'error', motivo: 'nombre' });
    assert(rechazo(m)!.startsWith('Ya hay alguien con ese nombre'));
  }
  for (const n of ['', undefined, '😀'] as unknown[]) s.sumar(n ?? null);
  const sin = s.gente().slice(2).map((g) => g.nombre);
  sin.forEach((n) => assert.match(n, TUKI));
  assert.strictEqual(new Set(sin).size, 3);
  s.a.cerrar(ana as Canal);
  s.sumar('Ana');
  assert.strictEqual(s.gente().length, 5);
});
for (const falla of ['ninguna', 'salteada', 'perdida']) prueba(`mandar solo lo que cambia da las mismas fotos, con ${falla}`, () => {
  let antes = 0, ahora = 0;
  for (const nivel of niveles) {
    const a = new Anfitrion('ABC234', 'Host', () => {}, () => {});
    let d: any = null, pedidos = 0, turno = 0, azar = 7, vistas = 0;
    const lector = new Lector(niveles.length, () => { pedidos++; a.recibir(canal, { t: 'entera' }, 0); });
    const canal: Canal = { cerrar() {}, enviar(m: any) {
      if (m.t !== 'host') return true;
      turno++;
      if (falla === 'salteada' && turno % 7 === 0) return false; // no salió, y el host lo sabe
      if (falla === 'perdida' && turno % 50 === 0) return true; // salió y no llegó
      d = JSON.parse(JSON.stringify(m.d));
      return true;
    } };
    a.abrir(canal, 0); a.recibir(canal, { t: 'hola', nombre: 'Ana', v: VERSION }, 0);
    const ids = [1, 2, 3, 4, 5, 6, 7, 8], teclas = new Map<number, number>();
    let m = new Mundo(nivel, ids);
    for (let i = 0; i < 300; i++) {
      for (const id of ids) if ((azar = (azar * 48271) % 2147483647) % 12 === 0) teclas.set(id, azar % 32);
      m.paso(teclas);
      const f = m.foto();
      d = null;
      a.publicar({ k: 'foto', f });
      if (d) {
        const p = lector.leer(d);
        if (p) { vistas++; assert(JSON.stringify(p) === JSON.stringify({ k: 'foto', f }), `${nivel.id}, foto ${i}`); }
        antes += JSON.stringify(f).length; ahora += JSON.stringify(d).length;
      }
      if (m.fase !== 'jugando') m = new Mundo(nivel, ids, i + 2);
    }
    assert(vistas >= (falla === 'ninguna' ? 300 : 250), `${nivel.id}: ${vistas} fotos`);
    assert.strictEqual(pedidos > 0, falla === 'perdida', `${nivel.id}: ${pedidos} pedidos`);
  }
  assert(ahora * 4 < antes, `${ahora} de ${antes}`);
  return `(${Math.round(antes / ahora)} veces menos)`;
});
prueba('los cambios rotos no rompen al invitado', () => {
  let pedidos = 0;
  const l = new Lector(5, () => { pedidos++; }), f = JSON.parse(JSON.stringify(new Mundo(niveles[0], [1, 2]).foto()));
  for (const c of [null, 5, 'x', { nada: [1] }, { js: { length: [99] } }, { js: { 9: [1] } }, { tick: { x: [1] } }, { js: [null] },
    JSON.parse('{"__proto__":{"roto":[1]}}')]) {
    assert(l.leer({ k: 'foto', n: 1, f }));
    assert.strictEqual(l.leer({ k: 'cambios', n: 2, c }), null, JSON.stringify(c));
  }
  assert.strictEqual(pedidos, 9);
  assert.strictEqual(({} as any).roto, undefined);
});
prueba('no se juntan versiones distintas del juego', () => {
  const s = sala();
  const c = { recibido: [] as any[], enviar(m: unknown) { this.recibido.push(m); return true; }, cerrar() {} };
  s.a.abrir(c as Canal, 0);
  s.a.recibir(c as Canal, { t: 'hola', nombre: 'Viejo' }, 0);
  assert.strictEqual(rechazo(c.recibido[0]), OTRA_VERSION);
  assert.strictEqual(rechazo({ t: 'sala', s: {} }), OTRA_VERSION);
  assert.strictEqual(rechazo(s.sumar().recibido[0]), null);
  assert.strictEqual(rechazo({ t: 'error', motivo: 'llena' }), 'La sala está llena.');
});
prueba('cada color es de una sola persona', () => {
  const s = sala();
  const a = s.sumar(), b = s.sumar();
  const colores = () => s.gente().map((g) => g.color);
  assert.deepStrictEqual(colores(), [0, 1, 2]);
  s.a.recibir(a as Canal, { t: 'color', c: 5 }, 0);
  s.a.recibir(b as Canal, { t: 'color', c: 5 }, 0);
  for (const c of [8, -1, 1.5, 'x', null]) s.a.recibir(b as Canal, { t: 'color', c }, 0);
  s.a.color(5);
  assert.deepStrictEqual(colores(), [0, 5, 2]);
  s.a.color(7);
  s.a.cerrar(a as Canal);
  s.sumar();
  assert.deepStrictEqual(colores().sort(), [0, 2, 7]);
});
prueba('el invitado descarta paquetes rotos y acepta los reales', () => {
  for (const p of [null, 5, {}, { k: 'nivel', n: 99 }, { k: 'foto', f: { tick: 1, fase: 'jugando' } }]) assert.strictEqual(leerPaquete(p, 5), null);
  assert.strictEqual(leerSala({ codigo: 'A', yo: 1, host: 1, gente: [{ id: 77, nombre: 'x', color: 0 }] }), null);
  for (const n of niveles) assert(leerPaquete(JSON.parse(JSON.stringify({ k: 'foto', f: new Mundo(n, [1, 2]).foto() })), 5));
});
prueba('la foto con habilidades y vehículo pasa la revisión de la red', () => {
  for (const m of [new Mundo(conPoder('romper', ['..............', 'P.p...g..L..G.', '##############'], { g: { tipo: 'grieta' } }), [1, 2]), subidos(3)]) {
    const esFoto = (f: any) => !!leerPaquete({ k: 'foto', f }, 5);
    const f = JSON.parse(JSON.stringify(m.foto()));
    assert(esFoto(f), 'rechazada');
    if (f.vehiculo) { assert(!esFoto({ ...f, vehiculo: { ...f.vehiculo, partes: [0, 3, 0] } }));
      assert.deepStrictEqual(f.mandos.map((q: any) => q.b).sort((a: number, b: number) => a - b), [IZQ, DER, SALTAR]); }
    else assert(!esFoto({ ...f, poderes: [{ ...f.poderes[0], da: 'volar' }] }));
  }
});
