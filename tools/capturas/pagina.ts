// Página de prueba: juega cada nivel con bots y con teclas al azar, y devuelve lo que dibuja `Escena` en momentos fijos.
// La arma `tools/capturas.js`, que resuelve los `juego:` contra la copia del proyecto que se está mirando.
import Phaser from 'phaser';
import { Escena, limpiarHud, medidas, pintarHud, pintarMiniatura } from 'juego:cliente';
import niveles from 'juego:niveles';
import { Mundo, SALTAR } from 'juego:game/src/sim/mundo';
import { encastrador } from 'juego:tests/encastrador';
import { planes } from 'juego:tests/planes/indice';

declare const __CON__: number;
const PASO = 1000 / 60;
const { prueba } = window as any;
const escena: any = new Escena(), caja = document.getElementById('lienzo')!, hud = document.createElement('canvas');
const { w, h } = medidas(caja.clientWidth, caja.clientHeight);
const juego: any = new Phaser.Game({ type: Phaser.AUTO, parent: 'lienzo', width: w, height: h, scene: escena, banner: false, antialias: false, roundPixels: false,
  scale: { mode: Phaser.Scale.NONE }, audio: { noAudio: true }, input: { keyboard: false } });

/** Colores y nombres que no coinciden con el orden de llegada; uno con una letra que la fuente propia no tiene. */
const gente = new Map(['Ana', 'Beto', 'ñandú_8', 'WWWWWWWW', 'i', 'Жора', 'Tuki', 'Oky'].map((nombre, i) => [i + 1, { nombre, color: (i * 3 + 2) % 8 }]));

type Jugada = { m: any; avanzar(): void };
/** Los bots mantienen saltar mientras suben, como en `tests/marco.ts`. */
const sostiene = (j: any) => (j.salto && j.vy * j.s < 0 ? SALTAR : 0);
const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

function conBots(nivel: any, n: number, intento: number): Jugada | null {
  const plan = (planes as any)[nivel.id], m: any = new Mundo(nivel, ids(n), 1 + intento);
  if (m.encastre) {
    const bot = encastrador();
    return { m, avanzar: () => m.paso(new Map(m.jugadores.map((j: any) => [j.id, bot(m, j.id) | sostiene(j)]))) };
  }
  if (!plan) return null;
  let e = 0;
  return { m, avanzar() {
    while (plan[e + 1] && plan[e].hasta(m)) e++;
    const { bot } = plan[e];
    m.paso(new Map(m.mandos.length ? m.mandos.map(({ id }: any) => [id, bot(m, m.jugadores[0], 0) | sostiene(m.jugadores[0])])
      : m.jugadores.map((j: any, i: number) => [j.id, bot(m, j, i) | sostiene(j)])));
  } };
}
/** Más tiempo a la derecha que a la izquierda: así llegan a los peligros. */
function alAzar(nivel: any, n: number, intento: number): Jugada {
  const m: any = new Mundo(nivel, ids(n), 7 + intento), teclas = new Map<number, number>();
  let azar = 11 + intento * 97;
  return { m, avanzar() {
    for (const id of ids(n)) if ((azar = (azar * 48271) % 2147483647) % 25 === 0) teclas.set(id, [2, 6, 2, 10, 1, 4, 6, 2][(azar >> 6) % 8]);
    m.paso(teclas);
  } };
}

/** Qué cosas se vieron en las capturas, para saber que ningún caso raro quedó afuera. */
const vistos: Record<string, number> = {};
const anotar = (f: any) => {
  const casos: Record<string, unknown> = { muerte: f.js.some((j: any) => j.muerto), reloj: f.js.some((j: any) => j.queda >= 0), techo: f.js.some((j: any) => j.s < 0),
    guardado: f.js.some((j: any) => j.en), dormido: f.js.some((j: any) => !j.activo), dentro: f.js.some((j: any) => j.dentro), abierto: f.abierto, niebla: f.niebla >= 0,
    camara: f.camara >= 0, planea: f.js.some((j: any) => j.planea), auto: f.js.some((j: any) => j.auto), [`fase ${f.fase}`]: true, inclinado: f.bloques.some((b: any) => b.inclina),
    'piso roto': f.pisos.some((p: any) => p.e >= 2), 'cuenta de compuerta': f.compuertas.some((c: any) => c.queda), 'cuenta de puente': f.puentes.some((c: any) => c.queda) };
  for (const k in f) if (Array.isArray(f[k]) ? f[k].length : f[k] && typeof f[k] === 'object') casos[k] = true;
  for (const k in casos) if (casos[k]) vistos[k] = (vistos[k] ?? 0) + 1;
};

/** Las copias de antes no recibían el nivel ni si es un bot. */
const cartel = (f: any, nivel: any, yo: number) => (pintarHud.length < 5 ? pintarHud(hud, f, yo, (id: number) => gente.get(id)!.color)
  : pintarHud(hud, f, nivel, yo, (id: number) => ({ color: gente.get(id)!.color, bot: !!(gente.get(id) as any).bot })));

const resumen = (s: string) => { let a = 7; for (let i = 0; i < s.length; i++) a = Math.imul(a ^ s.charCodeAt(i), 0x01000193) ^ (a >>> 13); return (a >>> 0).toString(16); };
let tiempo = 5000;

/** Pasa la partida cuadro a cuadro, con demoras de red, y captura cada tanto. */
function* pasar(nivel: any, armar: (intento: number) => Jugada | null, yo: number, cada: number, veces: number, salteo: number): Generator<{ png: string; hud: string }> {
  const base = tiempo;
  let demora = 3, intento = 0, quieta = 0, jugada = armar(0);
  if (!jugada) return;
  escena.ponerNivel(nivel, yo);
  limpiarHud(hud);
  prueba.oido.length = 0;
  for (let t = 0; t < cada * veces; t++) {
    // Terminada la partida se ve un rato la última foto, quieta, y después arranca otra.
    if (jugada.m.fase === 'jugando') { if (t) jugada.avanzar(); } else if (++quieta > 80) {
      quieta = 0;
      jugada = armar(++intento)!;
      escena.ponerNivel(nivel, yo);
    }
    const f = jugada.m.foto();
    demora = (demora * 31 + 17) % 23;
    prueba.poner(base + t * PASO + demora);
    if (t % 11 !== 5) { escena.ponerFoto(f); cartel(f, nivel, yo); }
    prueba.poner(tiempo = base + t * PASO + 24.4);
    juego.loop.rawDelta = PASO;
    if ((t + 1) % (cada * salteo)) { escena.update(); continue; }
    juego.step(tiempo, PASO);
    anotar(f);
    yield { png: juego.canvas.toDataURL(), hud: hud.hidden ? '' : hud.toDataURL() };
  }
}

const casos = niveles.flatMap((n: any, i: number) => [
  { nombre: `${n.id}-bots`, n, i, armar: (v: number) => conBots(n, __CON__ || [5, 3, 8, 2][i % 4], v), yo: 1 + (i % 2), cada: 170, veces: 9 },
  { nombre: `${n.id}-azar`, n, i, armar: (v: number) => alAzar(n, 8, v), yo: 3, cada: 73, veces: 6 }]);

Object.assign(window, {
  casos: casos.map((c: any) => c.nombre), vistos,
  /** `salteo`: en la segunda medida de pantalla alcanza con una captura de cada tres. */
  capturar(k: number, salteo: number) {
    const c = casos[k], r: Record<string, string> = {};
    // Cada caso a su hora: el dibujo no depende de cuáles corrieron antes.
    tiempo = 5000 + k * 100000;
    let i = 0, carteles = '';
    for (const { png, hud: cartel } of pasar(c.n, c.armar, c.yo, c.cada, c.veces, salteo)) { r[`${c.nombre}-${++i}.png`] = png; carteles += cartel; }
    if (i) r[`${c.nombre}.txt`] = `cartel ${resumen(carteles)}\nsonido ${prueba.oido.length} ${resumen(JSON.stringify(prueba.oido))}\n`;
    return r;
  },
  miniaturas() {
    return Object.fromEntries(niveles.map((n: any) => {
      const c = document.createElement('canvas');
      c.width = 576; c.height = 252;
      pintarMiniatura(c.getContext('2d')!, n, c.width, c.height);
      return [`miniatura-${n.id}.png`, c.toDataURL()];
    }));
  },
  /** Milisegundos por cuadro de `Escena.update`, sin contar la simulación ni la placa de video. */
  medir(id: string, cuadros: number, real: () => number) {
    const nivel = niveles.find((n: any) => n.id === id), jugada = conBots(nivel, 8, 0) ?? alAzar(nivel, 8, 0), fotos: any[] = [], tardo: number[] = [];
    for (let i = 0; i < cuadros; i++) { if (i && jugada.m.fase === 'jugando') jugada.avanzar(); fotos.push({ ...jugada.m.foto(), tick: i }); }
    const base = tiempo;
    escena.ponerNivel(nivel, 1);
    for (let t = 0; t < cuadros; t++) {
      prueba.poner(tiempo = base + t * PASO);
      juego.loop.rawDelta = PASO;
      const antes = real();
      escena.ponerFoto(fotos[t]);
      escena.update();
      tardo.push(real() - antes);
    }
    prueba.poner(tiempo += 5000);
    const orden = tardo.slice(60).sort((a, b) => a - b);
    return { media: orden.reduce((a, b) => a + b, 0) / orden.length, p95: orden[Math.floor(orden.length * 0.95)], p99: orden[Math.floor(orden.length * 0.99)] };
  },
});
escena.ponerGente(gente);
juego.events.once(Phaser.Core.Events.READY, () => setTimeout(() => {
  dispatchEvent(new Event('pointerdown'));
  juego.loop.stop();
  juego.step(4000, PASO);
  (window as any).listo = true;
}, 0));
