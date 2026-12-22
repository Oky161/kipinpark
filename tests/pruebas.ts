// Prueba la física y completa cada nivel con bots para 2, 3, 5 y 8 jugadores.
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import http from 'http';
import { LIMITES, WebSocket, montarRelevo } from '../game/servidor/relevo';
import { Reproductor } from '../game/src/cliente/reproductor';
import { Anfitrion, Canal, Sala, leerPaquete, leerSala, rechazo } from '../game/src/red/sala';
import { OTRA_VERSION, VERSION } from '../game/src/red/version';
import { Mundo, Nivel, Jugador, validar, escalar, mando, SOLIDOS, T, IZQ, DER, SALTAR, ENTRAR } from '../game/src/sim/mundo';

const dir = path.join(__dirname, '../../levels');
const niveles: Nivel[] = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  .map((f) => ({ id: f, ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }));

type Bot = (m: Mundo, j: Jugador, i: number) => number;
interface Etapa { bot: Bot; hasta: (m: Mundo) => boolean }

const pulso = (m: Mundo, tecla: number) => (m.tick % 2 ? tecla : 0);

/** Camina hacia `s`; salta obstáculos, pozos, tiros y lo que haya que juntar; espera los pisos frágiles. */
const ir = (m: Mundo, j: Jugador, s: 1 | -1): number => {
  const celda = (x: number, y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.';
  const firme = (c: string) => SOLIDOS.includes(c);
  const adelante = s > 0 ? j.x + j.w + 3 : j.x - 4, pies = j.y + j.h;
  const caja = { x: s > 0 ? j.x + j.w : j.x - 3, y: j.y, w: 3, h: j.h };
  const choca = (b: { x: number; y: number; w: number; h: number }) => caja.x < b.x + b.w && b.x < caja.x + caja.w && b.y < pies && j.y < b.y + b.h;
  const frente = celda(adelante, pies - 2), espina = celda(adelante + s * 5, pies - 2) === '^', abajo = celda(adelante, pies + 2);
  if (abajo === '~' && firme(celda(s > 0 ? j.x + j.w - 1 : j.x, pies + 2)) && m.pisos.some((p) => p.t && Math.abs(p.x - j.x) < 7 * T)) return 0;
  const junta = (o: { x: number; y: number }) => Math.abs(o.x - j.x) < 20 && o.y < j.y - 4;
  let pozo = true;
  for (let y = pies + 2; y < m.alto; y += T) if (celda(adelante, y) !== '.') pozo = false;
  const tiro = m.tiros.some((t) => (t.x - j.x) * -t.dir > 0 && Math.abs(t.x - j.x) < 42 && t.y < pies && t.y > j.y - 4);
  const salta = m.bloques.some(choca) || m.canones.some(choca) || firme(frente) || espina || pozo || tiro
    || (m.farol.de < 0 && junta(m.farol)) || m.semillas.some(junta);
  const cargado = m.jugadores.some((q) => !q.dentro && q.y + q.h === j.y && q.x < j.x + j.w && j.x < q.x + q.w);
  // Un compañero en el aire justo encima cortaría el salto.
  const techo = m.jugadores.some((q) => q !== j && !q.dentro && !q.muerto && !q.piso && q.y < j.y && q.y > j.y - 4 * T && Math.abs(q.x - j.x) < 20);
  if ((cargado || techo) && (espina || pozo)) return 0;
  return (s > 0 ? DER : IZQ) | (salta ? pulso(m, SALTAR) : 0);
};

/** Va a la derecha y, con el portal abierto, vuelve hasta él y entra. */
const avanzar: Bot = (m, j) => {
  if (m.abierto) {
    const d = m.portal.x + 2 - j.x;
    if (Math.abs(d) < 6) return pulso(m, ENTRAR);
    if (d < 0) return ir(m, j, -1);
  }
  // Portal atrás: los que no llevan el farol pasan primero para no taparlo.
  if (!m.abierto && m.farol.de >= 0 && !m.semillas.length && m.portal.x < m.jugadores.find((q) => q.id === m.farol.de)!.x) {
    if (m.farol.de === j.id) return m.jugadores.every((q) => q === j || q.x < m.portal.x) ? ir(m, j, -1) : 0;
    const detras = m.jugadores.filter((q) => q.id !== m.farol.de && q.x > j.x).length;
    return j.x > m.portal.x - 20 - detras * 13 ? ir(m, j, -1) : 0;
  }
  return ir(m, j, 1);
};
const hacia = (j: Jugador, x: number, margen = 1) => (j.x < x - margen ? DER : j.x > x + margen ? IZQ : 0);
/** Lugar de cada uno sobre un botón ancho que empieza en la casilla `c`. */
const lugar = (c: number, i: number) => c * T + 2 + i * 13;
/** Camina hasta el lugar `x` saltando lo que haya en el medio. */
const llegar = (m: Mundo, j: Jugador, x: number) => (j.x < x - 1 ? ir(m, j, 1) : hacia(j, x));

/** Busca al bicho más cercano y lo pisa. */
const cazar = (m: Mundo, j: Jugador): number => {
  const b = [...m.bichos].sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x))[0];
  if (!b) return 0;
  const d = b.x - j.x;
  if (!j.piso) return hacia(j, b.x);
  // Espera del otro lado del escalón hasta que el bicho se aleje.
  const escalon = m.nivel.mapa[Math.floor((j.y + 12) / T)][Math.floor((d > 0 ? j.x + j.w + 4 : j.x - 5) / T)] === '#';
  if (escalon && Math.abs(d) < 5 * T) return 0;
  return Math.abs(d) < 32 ? pulso(m, SALTAR) | hacia(j, b.x) : ir(m, j, d > 0 ? 1 : -1);
};
const fin: Etapa = { bot: avanzar, hasta: (m) => m.fase === 'victoria' };

/** El de más adelante se queda en `x`, sobre el botón, y los demás lo alcanzan. */
const sostener = (m: Mundo, j: Jugador, x: number) => (j === [...m.jugadores].sort((a, b) => b.x - a.x)[0] ? hacia(j, x) : j.x < x ? DER : 0);

/** Nivel 18: sube a la plataforma cuando está de este lado y baja cuando llega al otro. */
const cruzar: Bot = (m, j) => {
  const p = m.plataformas[0];
  if (j.x > 39 * T) return j.x < 46 * T + 8 ? DER : 0;
  if (j.x + j.w < 25 * T - 2) return ir(m, j, 1);
  if (j.x + j.w <= 25 * T + 4) return p.x === p.desde && p.x + p.w - j.x > 20 && p.pausa < 40 ? DER : 0;
  if (p.x === p.hasta) return DER;
  const salta = m.farol.de < 0 && Math.abs(m.farol.x - j.x) < 16 ? pulso(m, SALTAR) : 0;
  return salta | (j.x < p.x + 6 ? DER : 0);
};

const planes: Etapa[][] = [
  [{ // el de adelante hace de escalón y el siguiente salta la compuerta
    bot: (m, j, i) => {
      const n = m.jugadores.length;
      if (i === n - 1) return j.x + j.w < 14 * T ? DER : 0;
      if (i === n - 2) return DER | (j.x < 15 * T ? pulso(m, SALTAR) : 0);
      return 0;
    }, hasta: (m) => m.compuertas[0].abierta },
    { bot: (m, j) => sostener(m, j, 19 * T + 8), hasta: (m) => m.jugadores.every((j) => j.x + j.w > 14 * T) }, fin],
  [{ bot: () => DER, hasta: (m) => m.bloques[0].x === 18 * T }, fin],
  [{ bot: (_m, j) => (j.x < 10 * T + 2 + (j.id - 1) * 13 ? DER : 0), hasta: (m) => m.ascensores[0].y === m.ascensores[0].tope }, fin],
  [{
    bot: (m, j, i) => (i < Math.ceil(m.jugadores.length / 2) ? (j.x < 10 * T + i * 13 ? DER : 0) : j.x < 21 * T + i * 13 - 80 || !m.botones[1].activo ? (m.compuertas[0].abierta || j.x < 14 * T ? DER : 0) : 0),
    hasta: (m) => m.botones[1].activo },
    { bot: (m, j) => sostener(m, j, 22 * T + 2), hasta: (m) => m.jugadores.every((j) => j.x + j.w > 16 * T) }, fin],
  [{ bot: () => DER, hasta: (m) => m.bloques[0].x >= 17 * T + 8 },
    { bot: (m, j) => (j.y > 10 * T || j.x < 37 * T + 2 + (j.id - 1) * 13 ? avanzar(m, j, 0) : 0), hasta: (m) => m.ascensores[0].trabado }, fin],
  [ // 06: todos al botón, corren, y uno sostiene el segundo puente
    { bot: (_m, j, i) => hacia(j, lugar(11, i)), hasta: (m) => m.botones[0].activo },
    { bot: () => DER, hasta: (m) => m.jugadores.every((j) => j.x > 30 * T) },
    { bot: (_m, j, i) => (i ? (_m.puentes[1].firme || j.x < 35 * T ? DER : 0) : hacia(j, 33 * T + 2)), hasta: (m) => m.botones[2].activo }, fin],
  [ // 07: uno limpia los bichos, dos alcanzan la semilla alta
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? cazar(m, j) : 0), hasta: (m) => !m.bichos.length },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? (j.x > 30 * T + 3 ? ir(m, j, -1) : llegar(m, j, 30 * T + 2)) : 0), hasta: (m) => { const j = m.jugadores[m.jugadores.length - 1]; return j.piso && Math.abs(j.x - 30 * T - 2) < 3; } },
    { bot: (m, j, i) => {
      if (i !== m.jugadores.length - 2) return 0;
      const d = 30 * T + 2 - j.x;
      return d > 24 ? ir(m, j, 1) : hacia(j, 30 * T + 2) | pulso(m, SALTAR);
    }, hasta: (m) => !m.semillas.some((s) => s.y < 7 * T) }, fin],
  [ // 08: detrás del bloque; después uno corre a apagar el último cañón
    { bot: () => DER, hasta: (m) => m.bloques[0].x === 40 * T },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? llegar(m, j, 67 * T + 2) : j.x < 45 * T + i * 13 ? ir(m, j, 1) : 0), hasta: (m) => m.botones[1].activo }, fin],
  [ // 09: caminar en el lugar y dejar que la cinta lleve el bloque
    { bot: (_m, j, i) => (j.x < lugar(14, i) + 4 ? DER : 0), hasta: (m) => m.compuertas[0].abierta },
    { bot: (m, j) => (j.x < 45 * T ? ir(m, j, 1) : DER), hasta: (m) => m.compuertas[1].abierta }, fin],
  [ // 10: el primero sostiene el botón, los demás cruzan y después lo buscan
    { bot: (m, j, i) => (i ? (m.botones[0].activo ? 0 : hacia(j, lugar(18, i - 1))) : m.jugadores.slice(1).every((q) => q.x >= 18 * T) ? hacia(j, T + 2) : 0), hasta: (m) => m.plataformas[0].x === m.plataformas[0].hasta },
    { bot: (_m, j, i) => (i ? hacia(j, lugar(37, i - 1)) : 0), hasta: (m) => m.jugadores.slice(1).every((j) => j.x > 37 * T) },
    { bot: (m, j, i) => {
      const p = m.plataformas[0], a = m.jugadores[0];
      if (!i) return a.x > 17 * T + 4 ? (p.x === p.hasta ? DER : j.x < 20 * T ? DER : 0) : p.x === p.desde ? DER : hacia(j, 16 * T);
      return i === m.jugadores.length - 1 && a.x >= 19 * T ? hacia(j, 43 * T + 2) : 0;
    }, hasta: (m) => m.jugadores[0].x > 36 * T },
    { bot: (m, j, i) => (j.y > 8 * T && j.x + j.w <= 50 * T && j.x + j.w > 49 * T && m.plataformas[1].y !== m.plataformas[1].desde ? 0 : avanzar(m, j, i)), hasta: (m) => m.fase === 'victoria' }],
  (() => { // 11: saltan de a uno, con el de atrás cerca; el que cuelga trepa
    const atado = (m: Mundo, j: Jugador, i: number) => {
      const atras = m.jugadores[i - 1];
      if (j.cuelga) return DER | SALTAR;
      if (j.piso && atras && !atras.dentro && !m.abierto && j.x - atras.x > 36) return 0;
      return avanzar(m, j, i);
    };
    return [
      { bot: (m: Mundo, j: Jugador, i: number) => (j.x < 41 * T ? atado(m, j, i) : hacia(j, lugar(42, i))), hasta: (m: Mundo) => m.compuertas[0].abierta },
      { bot: atado, hasta: fin.hasta }];
  })(),
  (() => { // 12: con aviso o rojo solo sigue quien está en el aire o sobre piso frágil
    const obedece = (b: Bot): Bot => (m, j, i) => {
      const s = m.senal(), fragil = m.pisos.some((p) => p.y === j.y + j.h && p.x < j.x + j.w && j.x < p.x + T);
      return s === 2 || (s === 1 && j.piso && !fragil) ? 0 : b(m, j, i);
    };
    return [
      { bot: obedece((m, j, i) => llegar(m, j, lugar(38, i))), hasta: (m: Mundo) => m.compuertas[0].abierta },
      { bot: obedece(avanzar), hasta: fin.hasta }];
  })(),
  [{ bot: (m, j, i) => llegar(m, j, lugar(32, i)), hasta: (m) => m.compuertas[0].abierta }, fin], // 13
  [ // 14: escalón, y uno sostiene el puente
    { bot: () => DER, hasta: (m) => m.bloques[0].x === 18 * T },
    { bot: (m, j) => {
      const ultimo = m.jugadores.reduce((p, q) => (q.x < p.x ? q : p));
      if (j === ultimo) return llegar(m, j, 50 * T + 2);
      return j.x < 52 * T || j.x > 56 * T || (m.puentes[0].firme && ultimo.x > Math.min(50 * T, 52 * T - 13 * m.jugadores.length + 8)) ? ir(m, j, 1) : 0;
    }, hasta: (m) => m.botones[1].activo }, fin],
  [ // 15: todos piden lo mismo; cada uno solo mueve sus teclas
    { bot: (m, j) => (j.x < 23 * T ? ir(m, j, 1) : cazar(m, j)), hasta: (m) => !m.bichos.length }, fin],
  [{ bot: (m, j, i) => llegar(m, j, lugar(36, i)), hasta: (m) => m.compuertas[0].abierta }, fin], // 16
  [ // 17: se puede morir en el camino
    { bot: (m, j, i) => (m.bichos.length && j.x > 34 * T && j.x < 47 * T ? cazar(m, j) : llegar(m, j, lugar(52, i))), hasta: (m) => m.compuertas[0].abierta }, fin],
  [ // 18: cruzan en tandas y uno corre a apagar el cañón
    { bot: (m, j, i) => cruzar(m, j, i), hasta: (m) => m.jugadores.every((j) => !j.muerto && j.x > 39 * T) && m.farol.de > 0 },
    { bot: (m, j) => (j === [...m.jugadores].sort((a, b) => b.x - a.x)[0] ? llegar(m, j, 59 * T + 2) : 0), hasta: (m) => m.botones[0].activo }, fin],
  [{ // 19: sin pegarse al borde derecho, que corta los saltos, y de a uno en pozos y espinas
    bot: (m, j, i) => {
      const borde = m.camara() + 384;
      const k = Math.floor((j.x + j.w + 10) / T);
      const pozo = m.nivel.mapa[10][k] === '.' || m.nivel.mapa[9][k] === '^';
      const lleno = m.jugadores.some((q) => q !== j && (q.piso ? q.x > j.x + 24 && q.x < j.x + 70 : Math.abs(q.x - j.x) < 60));
      if (j.piso && ((borde - j.x < 6 * T && borde < m.ancho) || (pozo && lleno))) return 0;
      return avanzar(m, j, i);
    }, hasta: fin.hasta }],
];

let fallas = 0;
const prueba = (nombre: string, f: () => string | void) => {
  try { console.log(`ok     ${nombre} ${f() ?? ''}`); } catch (e) { fallas++; console.log(`FALLA  ${nombre}: ${(e as Error).message}`); }
};

const correr = (m: Mundo, ticks: number, bot: Bot) => {
  for (let t = 0; t < ticks; t++) m.paso(new Map(m.mandos.length
    ? m.mandos.map(({ id }) => [id, bot(m, m.jugadores[0], 0)])
    : m.jugadores.map((j, i) => [j.id, bot(m, j, i)])));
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

/** Nivel mínimo para probar una pieza. */
const mini = (mapa: string[], objetos: Nivel['objetos'] = {}, reglas?: Nivel['reglas']): Nivel => ({ id: 'x', nombre: '', pista: '', mapa, objetos, reglas });
const nada: Bot = () => 0;
prueba('el botón con tiempo mantiene el puente y después lo suelta', () => {
  const m = new Mundo(mini(['...............L..G', 'P..b..............', '#######EE#########'],
    { b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'tiempo', segundos: 1 }, E: { tipo: 'puente', canal: 'a' } }), [1]);
  assert(!m.puentes[0].firme);
  correr(m, 40, (_m, j) => (j.x < 3 * T ? DER : 0));
  assert(m.puentes[0].firme);
  correr(m, 40, (_m, j) => (j.x > T ? IZQ : 0));
  assert(m.puentes[0].firme);
  correr(m, 60, nada);
  assert(!m.puentes[0].firme);
});
prueba('el bloque frena los tiros y sin bloque hacen perder', () => {
  const armar = (escudo: string) => new Mundo(mini(['.........LG.', '............', `P..${escudo}....k...`, '############'],
    { k: { tipo: 'canon', dir: 'izq', cada: 0.5 }, ...(escudo === 'B' ? { B: { tipo: 'bloque', empuje: 1 } } : {}) } as Nivel['objetos']), [1]);
  const sin = armar('.'), con = armar('B');
  correr(sin, 300, nada); correr(con, 300, nada);
  assert.deepStrictEqual([sin.fase, con.fase], ['derrota', 'jugando']);
});
prueba('la cinta arrastra y se le puede ganar caminando', () => {
  const m = new Mundo(mini(['........LG', '.....P....', '#<<<<<<<<#']), [1]);
  const x = m.jugadores[0].x;
  correr(m, 40, nada);
  assert.strictEqual(m.jugadores[0].x, x - 30);
  correr(m, 40, () => DER);
  assert(m.jugadores[0].x > x - 5);
});
prueba('la plataforma lleva a quien está encima', () => {
  const m = new Mundo(mini(['........LG', 'P.........', 'FF......##'], { F: { tipo: 'plataforma', dx: 4 } }), [1]);
  correr(m, 150, nada);
  assert.strictEqual(m.jugadores[0].x, 4 * T);
});
prueba('al bicho se lo pisa, pero de costado hace perder', () => {
  const mapa = ['.......LG', 'P........', '.........', '.........', '#..%....#', '#########'];
  const cae = new Mundo(mini(mapa), [1]);
  cae.jugadores[0].x = 3 * T + 2; cae.jugadores[0].y = 2 * T;
  correr(cae, 30, (m, j) => hacia(j, m.bichos[0]?.x ?? j.x));
  assert.deepStrictEqual([cae.bichos.length, cae.fase], [0, 'jugando']);
  const quieto = new Mundo(mini(mapa), [1]);
  quieto.jugadores[0].x = T; quieto.jugadores[0].y = 5 * T - 14;
  correr(quieto, 100, nada);
  assert.strictEqual(quieto.fase, 'derrota');
});
prueba('el portal no abre si faltan semillas', () => {
  const m = new Mundo(mini(['*...........', '............', '............', '............', 'P..L.G......', '############']), [1]);
  correr(m, 60, (w, j) => hacia(j, w.portal.x));
  assert(m.farol.de === 1 && !m.abierto);
});
prueba('la cuerda frena, sostiene al que cae y deja trepar', () => {
  const m = new Mundo(mini(['..........LG', 'P...........', '###.........', ...Array(8).fill('###.........')], {}, { cuerda: 3 }), [1, 2]);
  correr(m, 200, (_m, _j, i) => (i ? DER : 0));
  assert(m.jugadores[1].cuelga && m.fase === 'jugando');
  assert.strictEqual(m.jugadores[1].y - m.jugadores[0].y, 3 * T);
  correr(m, 90, (_m, _j, i) => (i ? IZQ | SALTAR : 0));
  assert(m.jugadores[1].y <= m.jugadores[0].y && m.fase === 'jugando');
});
prueba('en rojo pierde el que se mueve, no el que espera', () => {
  const armar = () => new Mundo(mini(['..............LG', 'P...............', '################'], {}, { semaforo: { verde: 2, rojo: 1 } }), [1]);
  const quieto = armar(), inquieto = armar();
  correr(quieto, 400, nada); correr(inquieto, 175, () => DER);
  assert.deepStrictEqual([quieto.fase, inquieto.fase], ['jugando', 'derrota']);
});
prueba('la niebla y el tiempo hacen perder', () => {
  const mapa = ['..............LG', 'P...............', '################'];
  const niebla = new Mundo(mini(mapa, {}, { niebla: 1 }), [1]), tiempo = new Mundo(mini(mapa, {}, { tiempo: 2 }), [1]);
  correr(niebla, 175, nada); correr(tiempo, 119, nada);
  assert.deepStrictEqual([niebla.fase, tiempo.fase], ['jugando', 'jugando']);
  correr(niebla, 60, nada); correr(tiempo, 1, nada);
  assert.deepStrictEqual([niebla.fase, tiempo.fase], ['derrota', 'derrota']);
});
prueba('con control compartido cada uno maneja solo sus teclas', () => {
  for (let n = 2; n <= 8; n++) {
    const juntas = Array.from({ length: n }, (_, i) => mando(i, n));
    assert.strictEqual(juntas.reduce((a, b) => a | b, 0), IZQ | DER | SALTAR | ENTRAR);
    assert(juntas.every((b) => b && b !== 15));
  }
  const m = new Mundo(mini(['..............LG', '.....P..........', '################'], {}, { compartido: true }), [4, 7]);
  const x = m.jugadores[0].x;
  for (let t = 0; t < 20; t++) m.paso(new Map([[4, DER], [7, IZQ]]));
  assert.strictEqual(m.jugadores[0].x, x);
  for (let t = 0; t < 20; t++) m.paso(new Map([[7, DER]]));
  assert(m.jugadores[0].x > x && m.jugadores.length === 1);
});
const piso6 = ['...................LG', '....................', '.........BB.........', 'P........BB.........', '####################'];
const conCaja = (empuje: number, xs: number[]) => {
  const m = new Mundo(mini(piso6, { B: { tipo: 'bloque', empuje } }), xs.map((_, i) => i + 1));
  xs.forEach((x, i) => { m.jugadores[i].x = x; });
  return m;
};
const izqCaja = 9 * T, derCaja = 11 * T;
prueba('la caja cuenta a quien empuja detrás de otro que está quieto', () => {
  const m = conCaja(2, [izqCaja - 12, izqCaja - 24]);
  correr(m, 5, (_m, _j, i) => (i ? DER : 0));
  assert.strictEqual(m.bloques[0].hay, 1);
  assert.strictEqual(m.bloques[0].x, izqCaja);
});
prueba('la caja avanza parejo hacia los dos lados, sin importar quién va adelante', () => {
  for (const [xs, tecla] of [[[izqCaja - 12, izqCaja - 24], DER], [[izqCaja - 24, izqCaja - 12], DER], [[derCaja, derCaja + 12], IZQ], [[derCaja + 12, derCaja], IZQ]] as [number[], number][]) {
    const m = conCaja(2, xs);
    for (let t = 0; t < 60; t++) { correr(m, 1, () => tecla); assert.strictEqual(m.bloques[0].hay, 2); }
    assert.strictEqual(Math.abs(m.bloques[0].x - izqCaja), 60);
  }
});
prueba('dos fuerzas opuestas se anulan y gana la diferencia', () => {
  const m = conCaja(1, [izqCaja - 12, derCaja]);
  correr(m, 30, (_m, _j, i) => (i ? IZQ : DER));
  assert.deepStrictEqual([m.bloques[0].hay, m.bloques[0].x], [0, izqCaja]);
  const tres = conCaja(1, [izqCaja - 12, izqCaja - 24, derCaja]);
  correr(tres, 30, (_m, _j, i) => (i === 2 ? IZQ : DER));
  assert.strictEqual(tres.bloques[0].hay, 1);
  assert(tres.bloques[0].x > izqCaja + 20);
});
prueba('el botón de caja ignora a los jugadores', () => {
  const objetos: Nivel['objetos'] = { b: { tipo: 'boton', canal: 'a', requiere: 'bloque', modo: 'mantener' }, B: { tipo: 'bloque', empuje: 1 } };
  const m = new Mundo(mini(['.........LG', '...........', 'P.....B....', '..bb..B....', '###########'], objetos), [1]);
  m.jugadores[0].x = 2 * T; m.jugadores[0].y = 4 * T - 14;
  correr(m, 5, nada);
  assert(!m.botones[0].activo);
  m.jugadores[0].x = 0; m.bloques[0].x = 3 * T;
  correr(m, 5, nada);
  assert(m.botones[0].activo);
});
prueba('sin traba el ascensor baja cuando alguien se va', () => {
  const m = new Mundo(niveles[2], [1, 2]);
  correr(m, 500, (w, _j, i) => (w.jugadores[i].x < 10 * T + 2 + i * 13 ? DER : 0));
  assert.strictEqual(m.ascensores[0].y, m.ascensores[0].tope);
  correr(m, 260, (_m, _j, i) => (i ? DER : 0));
  assert.strictEqual(m.ascensores[0].y, m.ascensores[0].base);
});
prueba('el ascensor deja salir a quien quedó abajo', () => {
  const m = new Mundo(niveles[2], [1, 2]);
  const a = m.ascensores[0];
  m.jugadores[0].x = 12 * T; m.jugadores[0].y = 15 * T - 14;
  a.y = a.tope;
  correr(m, 900, (w, _j, i) => (i ? 0 : IZQ | pulso(w, SALTAR)));
  assert(m.jugadores[0].x < 10 * T, `quedó en ${m.jugadores[0].x}`);
});
prueba('la lámpara se pasa a quien está cerca y no a quien está lejos', () => {
  const m = new Mundo(mini(['..............G.', '................', 'P.L.............', '################']), [1, 2]);
  m.jugadores[0].x = 2 * T; m.jugadores[1].x = 9 * T;
  const usar: Bot = (w, _j, i) => (i === 0 ? pulso(w, ENTRAR) : 0);
  correr(m, 40, usar);
  assert.strictEqual(m.farol.de, 1);
  m.jugadores[1].x = 2 * T + 28;
  correr(m, 40, usar);
  assert.strictEqual(m.farol.de, 2);
});
prueba('con reaparecer se vuelve al propio punto de control sin perder', () => {
  const m = new Mundo(mini(['...............LG', 'P....!...^.......', '#################'], {}, { reaparecer: true }), [1, 2]);
  correr(m, 120, (w, j, i) => (i && !j.muerto && j.posta < 0 ? DER : 0));
  assert.deepStrictEqual(m.jugadores.map((j) => j.posta), [-1, 0]);
  let murio = false;
  for (let t = 0; t < 120; t++) { correr(m, 1, (_w, j, i) => (i && !murio ? DER : 0)); murio = murio || m.jugadores[1].muerto > 0; }
  assert(murio && m.fase === 'jugando' && !m.jugadores[1].muerto);
  assert.strictEqual(m.jugadores[1].x, 5 * T + 2);
});
prueba('si el punto de control está ocupado se reaparece encima', () => {
  const m = new Mundo(mini(['...........LG', '.............', '.............', 'P............', '#############'], {}, { reaparecer: true }), [1, 2]);
  m.jugadores[0].x = 2; m.jugadores[1].x = 6 * T; m.jugadores[1].muerto = 1;
  correr(m, 1, nada);
  assert.deepStrictEqual([m.jugadores[1].muerto, m.jugadores[1].x, m.jugadores[1].y], [0, 2, m.jugadores[0].y - 14]);
});
prueba('un salto sube dos casillas y no tres', () => {
  const m = new Mundo(mini(['..........LG', '............', '............', '............', 'P...........', '############']), [1]);
  let alto = 0;
  correr(m, 60, (w, j) => { alto = Math.max(alto, 5 * T - 14 - j.y); return w.tick < 5 ? SALTAR : 0; });
  assert(alto >= 34 && alto < 3 * T, `subió ${alto}`);
});
prueba('la pared vuelve al soltar un botón de mantener y no con uno fijo', () => {
  for (const modo of ['mantener', 'fijo'] as const) {
    const m = new Mundo(mini(['.....D....LG', 'P.b..D......', '############'], { b: { tipo: 'boton', canal: 'a', requiere: 1, modo }, D: { tipo: 'compuerta', canal: 'a' } }), [1]);
    correr(m, 30, (_m, j) => hacia(j, 2 * T));
    assert(m.compuertas[0].abierta);
    correr(m, 40, () => IZQ);
    assert.strictEqual(m.compuertas[0].abierta, modo === 'fijo');
  }
});
prueba('la cámara que avanza frena al que se adelanta y deja afuera al que se atrasa', () => {
  const armar = () => new Mundo(mini(['.'.repeat(58) + 'LG', 'P' + '.'.repeat(59), '#'.repeat(60)], {}, { camara: { avance: 2 } }), [1]);
  const corre = armar(), espera = armar();
  correr(corre, 280, () => DER); correr(espera, 280, nada);
  assert.strictEqual(corre.fase, 'jugando');
  assert(corre.jugadores[0].x + 12 <= Math.ceil(corre.camara() + 384));
  assert.strictEqual(espera.fase, 'derrota');
});
prueba('validar rechaza piezas y reglas mal armadas', () => {
  const mal = mini(['P.L.G..kkF', '##########'], { k: { tipo: 'canon', dir: 'izq', cada: 0 }, F: { tipo: 'plataforma', canal: 'z' } }, { cuerda: -1, inventada: 1 } as any);
  assert.strictEqual(validar(mal).length, 5);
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
    a.abrir(c as Canal, 0); a.recibir(c as Canal, { t: 'hola', nombre, v: VERSION }, 0);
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
prueba('no se juntan versiones distintas del juego', () => {
  const s = sala();
  const c = { recibido: [] as any[], enviar(m: unknown) { this.recibido.push(m); }, cerrar() {} };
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

niveles.forEach((nivel, k) => {
  prueba(`formato ${nivel.id}`, () => assert.deepStrictEqual(validar(nivel), []));
  if (!planes[k]) return;
  for (const n of [2, 3, 5, 8]) prueba(`${nivel.id} con ${n}`, () => {
    const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1));
    planes[k].forEach((etapa, e) => {
      let t = 0;
      while (!etapa.hasta(m)) {
        correr(m, 1, etapa.bot);
        if (m.fase === 'derrota' || ++t > 6000) throw new Error(`etapa ${e}, ${m.fase}, tick ${m.tick}, ${JSON.stringify(m.jugadores.map((j) => [j.id, j.x, j.y, j.dentro, j.muerto]))} farol ${m.farol.de} semillas ${JSON.stringify(m.semillas)}`);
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
