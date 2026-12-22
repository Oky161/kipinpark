// Modos sin fin y duelos.
import assert from 'assert';
import { celdas } from '../../game/src/sim/encastre';
import { DER, IZQ, Mundo, Nivel, SALTAR, T } from '../../game/src/sim/mundo';
import { Bot, nada, patear, pulso } from '../bots';
import { encastrador } from '../encastrador';
import { mini, tablero } from '../escenas';
import { correr, modo, prueba, validar, viaja } from '../marco';

prueba('columnas: suma puntos al pasar y termina si uno choca', () => {
  const m = modo('sinfin-1', 3), quieto = modo('sinfin-1', 2);
  correr(quieto, 1500, nada);
  assert.deepStrictEqual([quieto.fase, quieto.puntos], ['fin', 0]);
  const c = () => m.rocas.filter((r) => r.y > 0 && r.x + r.w > m.jugadores[0].x - 6)[0];
  correr(m, 2400, (_m, j) => (j.y > (c()?.y ?? 110) - 26 && j.vy > -0.5 ? pulso(m, SALTAR) : 0));
  assert(m.puntos >= 3, `${m.puntos} puntos`);
  return `(${m.puntos} puntos)`;
});
prueba('rodillos: se pueden esquivar, y en el duelo gana el que queda', () => {
  const esquiva: Bot = (w, j) => (w.rocas.some((r) => { const d = (r.x + r.w / 2 - j.x - 6) * -Math.sign(r.vx); return d > 0
    && d < 3 + 13 * Math.abs(r.vx); }) ? pulso(w, SALTAR) : 0);
  const m = modo('sinfin-2', 2);
  correr(m, 1500, esquiva);
  assert(m.puntos >= 5, `${m.puntos} puntos`);
  const d = modo('duelo-1', 3);
  correr(d, 3000, (w, j, i) => (i === 1 ? esquiva(w, j, i) : 0));
  assert.deepStrictEqual([d.fase, d.ganan], ['fin', [2]]);
});
prueba('volando no se pasa por arriba del mapa', () => {
  const m = modo('sinfin-1', 2);
  correr(m, 90, (w) => (w.tick % 8 < 4 ? SALTAR : 0));
  assert(m.jugadores.every((j) => j.y >= 0));
});
prueba('volando atados la cuerda es elástica: no se corta y el que aletea levanta al otro', () => {
  const n: Nivel = { ...mini([...Array(11).fill('.'.repeat(24)), '...P' + '.'.repeat(20), '#'.repeat(24)], {},
    { cuerda: 3, vuelo: true, gravedad: 0.45 }), modo: 'sinfin' };
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]);
  let sube = 999, largo = 0;
  correr(m, 400, (w, j, i) => { sube = Math.min(sube, w.jugadores[1].y);
    largo = Math.max(largo, Math.hypot(w.jugadores[0].x - w.jugadores[1].x, w.jugadores[0].y - w.jugadores[1].y)); return i ? 0 : w.tick % 12 < 2
    ? SALTAR : 0; });
  assert(sube < 9 * T, `el que no aletea llegó a ${sube}`);
  assert(largo < 5 * T, `la cuerda se estiró a ${(largo / T).toFixed(1)} casillas`);
  // Caminando para lados opuestos tampoco se alejan.
  const p = new Mundo(n, [1, 2]);
  correr(p, 200, (_m, _j, i) => (i ? DER : IZQ));
  assert(p.jugadores[1].x - p.jugadores[0].x < 5 * T, `${p.jugadores[1].x - p.jugadores[0].x}`);
  return `(estira hasta ${(largo / T).toFixed(1)} casillas)`;
});
for (const n of [2, 3, 5, 8]) prueba(`volar atados entre columnas se puede con ${n}`, () => {
  let mejor = 0;
  for (const azar of [7, 21, 99]) {
    const m = modo('sinfin-4', n, azar);
    correr(m, 2400, (w, j) => {
      const c = w.rocas.filter((r) => r.y > 0 && r.x + r.w > w.jugadores[0].x - 6)[0];
      return j.y > (c?.y ?? 110) - 28 && j.vy > -0.5 ? pulso(w, SALTAR) : 0;
    });
    mejor = Math.max(mejor, m.puntos);
  }
  assert(mejor >= 3, `${mejor} puntos`);
  return `(${mejor} puntos)`;
});
for (const n of [2, 3, 5, 8]) prueba(`encastrar: se completan filas y se gana con ${n}`, () => {
  const nivel = tablero({ cada: 0.6, meta: 5 });
  assert.deepStrictEqual(validar(nivel), []);
  let intentos = 0, gana = false;
  for (const azar of [3, 11, 42, 77, 100, 512]) {
    if (gana) break;
    intentos++;
    const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1), azar), bot = encastrador();
    for (let k = 0; k < 20000 && m.fase === 'jugando'; k++) {
      m.paso(new Map(m.jugadores.map((j) => [j.id, bot(m, j.id)])));
      // Nunca se superponen: ni entre sí ni con lo ya puesto.
      const e = m.encastre!, vistas = new Set<string>();
      for (const t of e.turnos) if (t.pieza) for (const [a, b] of celdas(t.pieza.forma, t.pieza.giro)) {
        const x = t.pieza.x + a, y = t.pieza.y + b;
        assert(x >= 0 && x < e.w && y < e.h && !(y >= 0 && e.fijas[y * e.w + x]) && !vistas.has(`${x},${y}`), `superpuesta en ${x},${y}`);
        vistas.add(`${x},${y}`);
      }
      if (k % 50 === 0) viaja(m);
    }
    gana = m.fase === 'victoria';
  }
  assert(gana, 'no se ganó nunca');
  return `(al intento ${intentos})`;
});
prueba('encastrar: sin meta termina al llenarse, y girar no demora para siempre', () => {
  const m = new Mundo(tablero({ cada: 0.1 }), [1, 2], 5);
  for (let k = 0; k < 4000; k++) m.paso(new Map());
  assert.strictEqual(m.fase, 'fin');
  const g = new Mundo(tablero({ cada: 0.1 }), [1, 2], 5);
  for (let k = 0; k < 1200; k++) g.paso(new Map([[1, k % 2 ? SALTAR : 0]]));
  assert(g.encastre!.fijas.includes(1), 'nunca se apoyó');
});
for (const n of [2, 8]) prueba(`encastrar sin fin y territorio se juegan enteros con ${n}`, () => {
  const e = modo('sinfin-3', n, 3), bot = encastrador();
  for (let k = 0; k < 20000 && e.fase === 'jugando'; k++) correr(e, 1, (_m, j) => bot(e, j.id));
  assert(e.puntos > 0, 'ninguna fila');
  const d = modo('duelo-5', n);
  assert.strictEqual(d.pelotas.length, n / 2);
  correr(d, 3601, (w, j) => { const q = [...w.pelotas].sort((a, b) => Math.abs(a.x - j.x) - Math.abs(b.x - j.x))[0];
    return patear(w, j, q, j.id % 2 ? 1 : -1); });
  assert(d.fase === 'fin' && d.ganan.length > 0 && d.pintadas.size > 10);
  viaja(e); viaja(d);
  return `(${e.puntos} filas, ${d.pintadas.size} casillas pintadas)`;
});
prueba('duelos: altura, reloj y cosecha', () => {
  const alto = modo('duelo-2', 2);
  alto.jugadores[0].x = 6 * T; alto.jugadores[0].y = 8 * T - 14;
  correr(alto, 1801, nada);
  assert.deepStrictEqual([alto.fase, alto.ganan], ['fin', [1]]);
  const reloj = modo('duelo-3', 3);
  correr(reloj, 700, (w, _j, i) => (w.tick === [300, 470, 479][i] ? SALTAR : 0));
  assert.deepStrictEqual([reloj.fase, reloj.ganan], ['fin', [3]]);
  const cosecha = modo('duelo-4', 2);
  correr(cosecha, 2701, (_m, _j, i) => (i ? (_m.tick % 600 < 300 ? DER : IZQ) : 0));
  assert.strictEqual(cosecha.fase, 'fin');
  assert(cosecha.semillas.length === 1);
  [alto, reloj, cosecha].forEach(viaja);
});
