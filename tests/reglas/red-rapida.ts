// El canal rápido con una red simulada: pérdidas, demoras parejas y desparejas, paquetes desordenados y repetidos. El host es el de verdad, con otro reloj.
import assert from 'assert';
import { Eco } from '../../game/src/red/eco';
import { Host, Paquete } from '../../game/src/red/host';
import { Anfitrion, Canal, Lector } from '../../game/src/red/sala';
import { VERSION } from '../../game/src/red/version';
import { REPETIR, Visitante } from '../../game/src/red/visitante';
import { Foto, Mundo, SALTAR } from '../../game/src/sim/mundo';
import { enOrden, niveles, prueba } from '../marco';

interface Red { pierde: number; varia: number; rapido: boolean }
/** Lo que tarda un paquete en llegar, sin la variación, en ms. */
const DEMORA = 30;

class Simulacion {
  ahora = 0;
  /** Las fotos del host, por partida y tick. */
  readonly mandadas = new Map<string, string>();
  partida = 0;
  readonly aplicadas: number[][] = [];
  host!: Host;
  anfitrion: Anfitrion;
  private semilla = 7;
  private cola: { en: number; f: () => void }[] = [];
  private pulso = () => {};
  private ids = '';

  constructor(private red: Red, readonly lista = enOrden()) {
    this.anfitrion = new Anfitrion('ABC234', 'Host', (s) => {
      const ids = s.gente.map((g) => g.id);
      if (ids.join() !== this.ids) { this.ids = ids.join(); this.conReloj(() => this.host?.gente(ids)); }
    }, (id, b) => { this.aplicadas.push([id, b]); this.host.tecla(id, b); }, (id) => this.host.pausar(id));
    this.conReloj(() => { this.host = new Host(this.lista, (p) => this.publicar(p)); });
  }

  publicar(p: Paquete): void {
    if (p.k === 'nivel') this.partida++; else if (p.k === 'foto') this.mandadas.set(`${this.partida}/${p.f.tick}`, JSON.stringify(p.f));
    this.anfitrion.publicar(p, this.ahora);
  }

  azar(): number { return (this.semilla = (this.semilla * 48271) % 2147483647) / 2147483647; }

  /** El host mira la hora y arma un Worker: acá son de mentira. */
  private conReloj(f: () => void): void {
    const g = globalThis as any, antes = [g.performance, g.Worker, g.Blob, URL.createObjectURL, URL.revokeObjectURL], sim = this;
    g.performance = { now: () => this.ahora };
    g.Blob = class {};
    g.Worker = class { onmessage = () => {}; constructor() { sim.pulso = () => this.onmessage(); } terminate() {} };
    URL.createObjectURL = () => ''; URL.revokeObjectURL = () => {};
    try { f(); } finally { [g.performance, g.Worker, g.Blob, URL.createObjectURL, URL.revokeObjectURL] = antes; }
  }

  private viaje(): number { return DEMORA + this.azar() * this.red.varia; }
  /** Un sentido del confiable: lo perdido se manda otra vez después de una ida y vuelta, y lo que sigue espera. */
  confiable(llega: (m: any) => void): (m: unknown) => void {
    let ultimo = 0;
    return (m) => {
      const s = JSON.stringify(m);
      let en = this.ahora + this.viaje();
      while (this.azar() < this.red.pierde) en += 2 * DEMORA + this.red.varia + 50;
      ultimo = Math.max(ultimo, en);
      this.cola.push({ en: ultimo, f: () => llega(JSON.parse(s)) });
    };
  }
  /** Un sentido del rápido: lo perdido no llega, y algo llega dos veces. */
  rapido(llega: (m: any) => void): (m: unknown) => boolean {
    return (m) => {
      const s = JSON.stringify(m);
      for (let i = this.azar() < 0.03 ? 2 : 1; i > 0; i--) if (this.azar() >= this.red.pierde) this.cola.push({ en: this.ahora + this.viaje(), f: () => llega(JSON.parse(s)) });
      return true;
    };
  }

  sumar(nombre: string): Invitado { return new Invitado(this, nombre, this.red.rapido); }
  readonly cadaMs: ((t: number) => void)[] = [];

  /** Deja pasar `ms`. */
  pasar(ms: number): void {
    this.conReloj(() => {
      for (const fin = this.ahora + ms; this.ahora < fin;) {
        this.ahora++;
        const llegan = this.cola.filter((q) => q.en <= this.ahora);
        if (llegan.length) { this.cola = this.cola.filter((q) => q.en > this.ahora); llegan.sort((a, b) => a.en - b.en).forEach((q) => q.f()); }
        for (const f of this.cadaMs) f(this.ahora);
        if (this.ahora % 4 === 0) this.pulso();
        if (this.ahora % 1000 === 0) this.anfitrion.latido(this.ahora);
      }
    });
  }
}

class Invitado {
  visitante: Visitante;
  readonly eco: Eco;
  dentro = false; cortado = false; rapidoAnda = true;
  yo = 0; partida = 0; nivel = -1; pausa = 0; esperando = false;
  ultima: Foto | null = null;
  fotos = 0; peor = 0; private llego = NaN;
  readonly apretadas: number[] = [];
  readonly mandar: (m: unknown) => void;
  private canal: Canal;

  constructor(private sim: Simulacion, nombre: string, conRapido: boolean) {
    const { anfitrion: a } = sim, abierto = () => conRapido && this.rapidoAnda && !this.cortado;
    const baja = sim.confiable((m) => {
      if (m.t === 'sala') { this.dentro = true; this.yo = m.s.yo; } else if (m.t === 'host' && this.dentro) this.leer(m.d); else this.eco.leer(m, sim.ahora);
    });
    const bajaRapido = sim.rapido((m) => { if (!abierto()) return; this.visitante.llegoRapido(sim.ahora); if (m.t === 'host' && this.dentro) this.leer(m.d); });
    this.canal = { enviar: (m) => { baja(m); return true; }, cerrar: () => { this.cortado = true; }, rapido: { abierto, enviar: bajaRapido } };
    this.mandar = sim.confiable((m) => a.recibir(this.canal, m, sim.ahora));
    this.eco = new Eco(this.mandar);
    const subeRapido = sim.rapido((m) => { if (abierto()) a.recibirRapido(this.canal, m, sim.ahora); });
    this.visitante = new Visitante(sim.lista.length, this.mandar, { abierto, enviar: subeRapido });
    a.abrir(this.canal, sim.ahora);
    this.mandar({ t: 'hola', nombre, v: VERSION });
    this.visitante.latido();
    sim.cadaMs.push((t) => {
      if (this.cortado) return;
      if (t % REPETIR === 0) this.visitante.repetir();
      if (t % 1000 === 0) { this.mandar({ t: 'vivo' }); this.visitante.latido(); if (this.dentro) this.eco.latido(t); }
    });
  }

  private leer(d: any): void {
    const p: Paquete | null = this.visitante.leer(d);
    if (!p) return;
    if (p.k === 'nivel') { this.partida = d.p; this.nivel = p.n; this.ultima = null; this.pausa = 0; this.esperando = false; this.llego = NaN; }
    else if (p.k === 'pausa') { this.pausa = p.de; this.llego = NaN; }
    else if (p.k === 'espera') this.esperando = true;
    else {
      assert(!this.esperando, 'una foto después de volver a la sala');
      assert.strictEqual(JSON.stringify(p.f), this.sim.mandadas.get(`${this.partida}/${p.f.tick}`), `foto distinta en el tick ${p.f.tick}`);
      assert(!this.ultima || p.f.tick > this.ultima.tick || p.f.fase !== this.ultima.fase, 'una foto vieja o repetida');
      if (this.llego) this.peor = Math.max(this.peor, this.sim.ahora - this.llego);
      this.llego = this.sim.ahora; this.ultima = p.f; this.fotos++;
    }
  }

  tecla(b: number): void { this.apretadas.push(b); this.visitante.teclas(b, this.sim.ahora); }
  /** Lo que el host aplicó de este invitado. */
  get aplicadas(): number[] { return this.sim.aplicadas.filter(([id]) => id === this.yo).map(([, b]) => b); }
  salir(): void { this.cortado = true; this.sim.anfitrion.cerrar(this.canal); }
}

const plano = niveles.filter((n) => n.id.startsWith('02-') || n.id.startsWith('13-')).map((n) => ({ ...n, mundo: 'x' }));
/** Medio minuto con toques cortos al azar. */
function partida(red: Red, segundos = 30): { sim: Simulacion; g: Invitado } {
  const sim = new Simulacion(red, plano), g = sim.sumar('Ana');
  sim.pasar(2500);
  assert(g.dentro, 'no entró');
  sim.host.empezar(0);
  let b = 0, proxima = 0;
  sim.cadaMs.push((t) => {
    if (t < proxima) return;
    // Aprieta entre 20 y 140 ms y descansa otro tanto.
    proxima = t + 20 + sim.azar() * 120;
    g.tecla(b = b ? 0 : 1 + Math.floor(sim.azar() * 15));
  });
  sim.pasar(segundos * 1000);
  sim.cadaMs.pop();
  sim.pasar(3000);
  return { sim, g };
}

for (const pierde of [0, 0.02, 0.05, 0.1]) prueba(`canal rápido con ${pierde * 100} % de pérdida: mismas fotos y ningún toque de más ni de menos`, () => {
  const dice: string[] = [];
  for (const varia of [0, 80]) {
    const [antes, ahora] = [false, true].map((rapido) => {
      const { g } = partida({ pierde, varia, rapido });
      assert(!g.cortado, 'lo echaron');
      assert(g.fotos > 900, `solo ${g.fotos} fotos`);
      assert.deepStrictEqual(g.aplicadas, g.apretadas);
      return g.peor;
    });
    if (pierde === 0.02) assert(ahora < antes, `peor hueco: ${antes} ms antes, ${ahora} ahora`);
    dice.push(`demora +${varia}: peor hueco ${antes} -> ${ahora} ms`);
  }
  return `(${dice.join('; ')})`;
});

prueba('con pérdidas se cambia de nivel, se pausa, se entra con la partida empezada y se sale', () => {
  const sim = new Simulacion({ pierde: 0.1, varia: 80, rapido: true }, plano), a = sim.sumar('Ana');
  sim.pasar(2500);
  sim.host.empezar(0); sim.pasar(1500);
  assert.strictEqual(a.nivel, 0); assert(a.ultima);
  sim.host.empezar(1); sim.pasar(1500);
  assert.strictEqual(a.nivel, 1); assert(a.ultima);
  a.mandar({ t: 'pausa' }); sim.pasar(1500);
  assert.strictEqual(a.pausa, a.yo);
  // En pausa no hay fotos que confirmen: un toque igual llega.
  a.tecla(SALTAR); a.tecla(0); sim.pasar(1500);
  assert.deepStrictEqual(a.aplicadas, a.apretadas);
  const quieto = a.ultima!.tick;
  a.mandar({ t: 'pausa' }); sim.pasar(1500);
  assert.strictEqual(a.pausa, 0); assert(a.ultima!.tick > quieto);
  const b = sim.sumar('Beto'); sim.pasar(2500);
  // Quien entra tarde mira: recién juega en el próximo nivel, y si se va no corta la partida.
  for (const g of [a, b]) { assert.strictEqual(g.nivel, 1); assert.strictEqual(g.ultima!.js.length, 2); }
  const tarde = sim.sumar('Caro'); sim.pasar(2500);
  const iba = a.ultima!.tick;
  tarde.salir(); sim.pasar(1500);
  assert(a.ultima!.tick > iba, 'se fue uno que miraba y se reinició');
  sim.host.empezar(1); sim.pasar(1500);
  for (const g of [a, b]) assert.strictEqual(g.ultima!.js.length, 3);
  b.salir(); sim.pasar(1500);
  assert.strictEqual(a.ultima!.js.length, 2);
  sim.host.esperar(); sim.pasar(1500);
  assert(a.esperando && !a.cortado);
});

prueba('el ping mide la ida y vuelta con la partida andando, en directo y sin canal rápido', () => {
  const dice: string[] = [];
  for (const rapido of [true, false]) for (const varia of [0, 80]) {
    const { sim, g } = partida({ pierde: 0, varia, rapido }), ping = g.eco.ping(sim.ahora)!, ideal = 2 * DEMORA + varia;
    assert(Math.abs(ping - ideal) <= (varia ? 45 : 3), `${ping} ms en vez de ${ideal}`);
    dice.push(ping.toFixed(0));
  }
  return `(${dice.join(', ')} ms)`;
});

prueba('la última foto de la partida llega aunque se pierda casi todo', () => {
  const sim = new Simulacion({ pierde: 0.1, varia: 80, rapido: true }, plano), g = sim.sumar('Ana');
  sim.pasar(2500);
  const f = new Mundo(plano[0], [1, 2]).foto(), fin = { ...f, tick: 1, fase: 'victoria' as const };
  sim.publicar({ k: 'nivel', n: 0 });
  for (const x of [f, fin]) sim.publicar({ k: 'foto', f: x });
  sim.pasar(2000);
  assert.strictEqual(g.ultima?.fase, 'victoria');
});

prueba('si el canal rápido se corta, la partida sigue por el confiable y después vuelve', () => {
  const sim = new Simulacion({ pierde: 0.02, varia: 20, rapido: true }, plano), g = sim.sumar('Ana');
  sim.pasar(2500);
  sim.host.empezar(0);
  for (const anda of [true, false, true]) {
    g.rapidoAnda = anda;
    const van = g.fotos;
    for (let i = 0; i < 20; i++) { g.tecla(i % 2 ? 0 : SALTAR); sim.pasar(100); }
    sim.pasar(1000);
    assert(g.fotos - van > 120, `solo ${g.fotos - van} fotos`);
    assert.deepStrictEqual(g.aplicadas, g.apretadas);
  }
});

prueba('el canal rápido frena abusos y datos inválidos', () => {
  const teclas: number[][] = [], a = new Anfitrion('ABC234', 'Host', () => {}, (id, b) => teclas.push([id, b]));
  let cerrado = false;
  const c: Canal = { enviar: () => true, cerrar: () => { cerrado = true; } };
  a.abrir(c, 0);
  a.recibirRapido(c, { t: 'va', f: 0, s: 1, b: [1] }, 0); // todavía no se presentó
  a.recibir(c, { t: 'hola', nombre: 'Ana', v: VERSION }, 0);
  for (const m of [{}, { t: 'va' }, { t: 'va', f: 'x', s: -1, b: [1] }, { t: 'va', f: 9, s: 1.5, b: [1] }, { t: 'va', f: 0, s: 1, b: [64] },
    { t: 'va', f: 0, s: 40, b: Array(17).fill(1) }, { t: 'color', c: 5 }]) a.recibirRapido(c, m, 0);
  assert.deepStrictEqual(teclas, []);
  // Repetidos y desordenados: cada cambio cuenta una sola vez.
  // Al que le falta uno anterior, se lo espera.
  a.recibirRapido(c, { t: 'va', f: 0, s: 2, b: [7] }, 0);
  assert.deepStrictEqual(teclas, []);
  for (const [s, b] of [[2, [1, 0]], [1, [1]], [2, [1, 0]], [3, [1, 0, 4]], [3, [4]]] as [number, number[]][]) a.recibirRapido(c, { t: 'va', f: 0, s, b }, 0);
  assert.deepStrictEqual(teclas, [[2, 1], [2, 0], [2, 4]]);
  for (let i = 0; i < 400; i++) a.recibirRapido(c, { t: 'va', f: 0, s: 3, b: [] }, 10);
  assert(!cerrado, 'un corte corto no echa a nadie');
  a.recibirRapido(c, { t: 'va', f: 0, s: 4, b: [8] }, 10);
  assert.strictEqual(teclas.length, 3);
  for (let i = 0; i < 1000; i++) a.recibirRapido(c, { t: 'va', f: 0, s: 3, b: [] }, 10);
  assert(cerrado);
});

prueba('el invitado descarta fotos de otra partida, viejas y repetidas', () => {
  const f = JSON.parse(JSON.stringify(new Mundo(niveles[0], [1, 2]).foto()));
  let pedidos = 0;
  const l = new Lector(5, () => { pedidos++; }), foto = (n: number, p: unknown) => l.leer({ k: 'foto', n, p, f });
  assert(l.leer({ k: 'nivel', n: 0, p: 3 }));
  assert.strictEqual(foto(1, 2), null);
  assert(foto(2, 3));
  assert.strictEqual(foto(2, 3), null);
  assert(l.leer({ k: 'cambios', n: 5, de: 2, p: 3, c: { tick: [9] } }));
  assert.strictEqual(foto(4, 3), null);
  assert.strictEqual(foto(NaN, 3), null);
  assert.strictEqual(pedidos, 0);
  assert.strictEqual(l.leer({ k: 'cambios', n: 6, de: 4, p: 3, c: {} }), null);
  assert.strictEqual(pedidos, 1);
  assert(l.leer({ k: 'espera' }));
  assert.strictEqual(foto(7, 3), null);
});
