// Prueba la física y completa cada nivel con bots para 2, 3, 5 y 8 jugadores.
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import http from 'http';
import { LIMITES, WebSocket, montarRelevo } from '../game/servidor/relevo';
import { Reproductor } from '../game/src/cliente/reproductor';
import { Anfitrion, Canal, Sala, leerPaquete, leerSala } from '../game/src/red/sala';
import { Mundo, Nivel, Jugador, validar, escalar, T, IZQ, DER, SALTAR, ENTRAR } from '../game/src/sim/mundo';

const dir = path.join(__dirname, '../../levels');
const niveles: Nivel[] = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  .map((f) => ({ id: f, ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }));

type Bot = (m: Mundo, j: Jugador, i: number) => number;
interface Etapa { bot: Bot; hasta: (m: Mundo) => boolean }

const pulso = (m: Mundo, tecla: number) => (m.tick % 2 ? tecla : 0);

/** Va a la derecha, salta obstáculos, espera pisos frágiles y entra al portal. */
const avanzar: Bot = (m, j) => {
  if (m.abierto) {
    const d = m.portal.x + 2 - j.x;
    if (Math.abs(d) < 6) return pulso(m, ENTRAR);
    if (d < 0) return IZQ;
  }
  const celda = (x: number, y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.';
  const adelante = j.x + j.w + 3, pies = j.y + j.h;
  const caja = { x: j.x + j.w, y: j.y, w: 3, h: j.h };
  const bloque = m.bloques.some((b) => caja.x < b.x + b.w && b.x < caja.x + caja.w && b.y < pies && j.y < b.y + b.h);
  const frente = celda(adelante, pies - 2), abajo = celda(adelante, pies + 2);
  if (abajo === '~' && celda(j.x + j.w - 1, pies + 2) === '#' && m.pisos.some((p) => p.t && Math.abs(p.x - j.x) < 7 * T)) return 0;
  const farol = m.farol.de < 0 && Math.abs(m.farol.x - j.x) < 20 && m.farol.y < j.y - 4;
  const pozo = abajo !== '#' && abajo !== '~' && celda(adelante, pies + 2 + T) === '.' && pies + 2 * T >= m.alto;
  const salta = bloque || frente === '#' || frente === '^' || pozo || farol;
  return DER | (salta ? pulso(m, SALTAR) : 0);
};
const fin: Etapa = { bot: avanzar, hasta: (m) => m.fase === 'victoria' };

const planes: Etapa[][] = [
  [{ // el de adelante hace de escalón y el siguiente salta la compuerta
    bot: (m, j, i) => {
      const n = m.jugadores.length;
      if (i === n - 1) return j.x + j.w < 14 * T ? DER : 0;
      if (i === n - 2) return DER | (j.x < 15 * T ? pulso(m, SALTAR) : 0);
      return 0;
    }, hasta: (m) => m.compuertas[0].abierta }, fin],
  [{ bot: () => DER, hasta: (m) => m.bloques[0].x === 18 * T }, fin],
  [{ bot: (_m, j) => (j.x < 10 * T + 2 + (j.id - 1) * 13 ? DER : 0), hasta: (m) => m.ascensores[0].trabado }, fin],
  [{
    bot: (m, j, i) => (i < Math.ceil(m.jugadores.length / 2) ? (j.x < 10 * T + i * 13 ? DER : 0) : j.x < 21 * T + i * 13 - 80 || !m.botones[1].activo ? (m.compuertas[0].abierta || j.x < 14 * T ? DER : 0) : 0),
    hasta: (m) => m.botones[1].activo }, fin],
  [{ bot: () => DER, hasta: (m) => m.bloques[0].x >= 17 * T + 8 },
    { bot: (m, j) => (j.y > 10 * T || j.x < 37 * T + 2 + (j.id - 1) * 13 ? avanzar(m, j, 0) : 0), hasta: (m) => m.ascensores[0].trabado }, fin],
];

let fallas = 0;
const prueba = (nombre: string, f: () => string | void) => {
  try { console.log(`ok     ${nombre} ${f() ?? ''}`); } catch (e) { fallas++; console.log(`FALLA  ${nombre}: ${(e as Error).message}`); }
};

const correr = (m: Mundo, ticks: number, bot: Bot) => {
  for (let t = 0; t < ticks; t++) m.paso(new Map(m.jugadores.map((j, i) => [j.id, bot(m, j, i)])));
};

prueba('cantidades relativas', () => {
  assert.deepStrictEqual([escalar('todos', 5), escalar('mitad', 5), escalar(4, 2)], [5, 3, 2]);
});
prueba('la compuerta no se salta sin ayuda', () => {
  const m = new Mundo(niveles[0], [1, 2]);
  correr(m, 600, (w, _j, i) => (i === 1 ? DER | pulso(w, SALTAR) : 0));
  assert(!m.compuertas[0].abierta);
});
prueba('el bloque no se mueve si falta alguien', () => {
  const m = new Mundo(niveles[1], [1, 2, 3]);
  correr(m, 400, (_m, _j, i) => (i > 0 ? DER : 0));
  assert.strictEqual(m.bloques[0].x, 11 * T);
});
prueba('el ascensor no sale si falta alguien', () => {
  const m = new Mundo(niveles[2], [1, 2]);
  correr(m, 400, (_m, j, i) => (i === 1 && j.x < 12 * T ? DER : 0));
  assert.strictEqual(m.ascensores[0].y, m.ascensores[0].base);
});
prueba('las espinas hacen perder', () => {
  const m = new Mundo({ id: 'x', nombre: '', pista: '', mapa: ['........L.G', 'P.......^..', '###########'], objetos: {} }, [1]);
  correr(m, 200, () => DER);
  assert.strictEqual(m.fase, 'derrota');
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

const sala = () => {
  const teclas: number[][] = [];
  let ultima: Sala | null = null;
  const a = new Anfitrion('ABC234', 'Host', (s) => { ultima = s; }, (id, b) => teclas.push([id, b]));
  const sumar = (nombre: unknown = 'Bot') => {
    const c = { recibido: [] as any[], cerrado: false, enviar(m: unknown) { this.recibido.push(m); }, cerrar() { this.cerrado = true; } };
    a.abrir(c as Canal, 0); a.recibir(c as Canal, { t: 'hola', nombre }, 0);
    return c;
  };
  return { a, teclas, sumar, gente: () => ultima!.gente };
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
prueba('la sala frena abusos y datos inválidos', () => {
  const s = sala();
  const largo = s.sumar('x'.repeat(5000));
  s.sumar({ malo: 1 });
  assert.deepStrictEqual(s.gente().map((g) => g.nombre), ['Host', 'x'.repeat(12), 'Kipin']);
  s.a.recibir(largo, { t: 'teclas', b: 999 }, 0);
  s.a.recibir(largo, { t: 'teclas', b: 'x' }, 0);
  assert.deepStrictEqual(s.teclas, [[2, 999 & 15]]);
  for (let i = 0; i < 200; i++) s.a.recibir(largo, { t: 'vivo' }, 1);
  assert(largo.cerrado);
  assert.strictEqual(s.gente().length, 2);
  s.a.latido(60000);
  assert.strictEqual(s.gente().length, 1);
});
prueba('el invitado descarta paquetes rotos y acepta los reales', () => {
  for (const p of [null, 5, {}, { k: 'nivel', n: 99 }, { k: 'foto', f: { tick: 1, fase: 'jugando' } }]) assert.strictEqual(leerPaquete(p, 5), null);
  assert.strictEqual(leerSala({ codigo: 'A', yo: 1, host: 1, gente: [{ id: 77, nombre: 'x' }] }), null);
  for (const n of niveles) assert(leerPaquete(JSON.parse(JSON.stringify({ k: 'foto', f: new Mundo(n, [1, 2]).foto() })), 5));
});

niveles.forEach((nivel, k) => {
  prueba(`formato ${nivel.id}`, () => assert.deepStrictEqual(validar(nivel), []));
  if (!planes[k]) return;
  for (const n of [2, 3, 5, 8]) prueba(`${nivel.id} con ${n}`, () => {
    const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1));
    planes[k].forEach((etapa, e) => {
      let t = 0;
      while (!etapa.hasta(m)) {
        correr(m, 1, etapa.bot);
        if (m.fase === 'derrota' || ++t > 6000) throw new Error(`etapa ${e}, ${m.fase}, tick ${m.tick}, ${JSON.stringify(m.jugadores.map((j) => [j.id, j.x, j.y, j.dentro]))} farol ${m.farol.de}`);
      }
    });
    return `(${(m.tick / 60).toFixed(0)} s)`;
  });
});

async function probarRelevo(): Promise<void> {
  const s = http.createServer();
  const wss = montarRelevo(s);
  await new Promise<void>((r) => s.listen(0, '127.0.0.1', r));
  const puerto = (s.address() as any).port;
  const abrir = (q: string, origin = `http://127.0.0.1:${puerto}`) => {
    const ws = new WebSocket(`ws://127.0.0.1:${puerto}/sala?${q}`, { origin });
    const cola: any[] = [], esperan: ((m: any) => void)[] = [];
    ws.on('message', (d) => { const m = JSON.parse(d.toString()); const f = esperan.shift(); if (f) f(m); else cola.push(m); });
    ws.on('error', () => {});
    const fin = new Promise<string>((r) => ws.on('close', (_c, motivo) => r(motivo.toString())));
    const proximo = () => new Promise<any>((r) => { if (cola.length) r(cola.shift()); else esperan.push(r); });
    return { ws, proximo, fin, mandar: (o: unknown) => ws.send(JSON.stringify(o)) };
  };
  try {
    const host = abrir('crear=1');
    const { codigo } = await host.proximo();
    assert(/^[A-Z2-9]{6}$/.test(codigo));
    const g = abrir(`entrar=${codigo}`);
    assert.deepStrictEqual(await host.proximo(), { n: 1, abre: true });
    g.mandar({ t: 'hola' });
    assert.deepStrictEqual(await host.proximo(), { n: 1, m: { t: 'hola' } });
    host.mandar({ n: 1, m: { t: 'vivo' } });
    assert.deepStrictEqual(await g.proximo(), { t: 'vivo' });
    for (let i = 0; i <= LIMITES.mensajesInvitado; i++) g.mandar({ t: 'vivo' });
    assert.strictEqual(await g.fin, 'Demasiados mensajes.');
    assert.strictEqual(await abrir('crear=1', 'http://otra.pagina').fin, '');
    for (let i = 0; i < LIMITES.fallosPorMinuto; i++) assert.strictEqual(await abrir('entrar=AAAAAA').fin, 'No existe una sala con ese código.');
    assert.strictEqual(await abrir(`entrar=${codigo}`).fin, 'Demasiados intentos. Esperá un minuto.');
  } finally {
    wss.clients.forEach((c) => c.terminate());
    wss.close(); s.close();
  }
}
const limite = new Promise<void>((_r, no) => setTimeout(() => no(new Error('tardó demasiado')), 10000).unref());
Promise.race([probarRelevo(), limite])
  .then(() => console.log('ok     el relevo del túnel conecta y frena abusos'))
  .catch((e) => { fallas++; console.log(`FALLA  relevo del túnel: ${e.message}`); })
  .then(() => { if (fallas) console.log(`${fallas} fallas`); process.exit(fallas ? 1 : 0); });
