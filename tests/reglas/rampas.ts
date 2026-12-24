// Rampas.
import assert from 'assert';
import { leerPaquete } from '../../game/src/red/sala';
import { ACCION, DER, IZQ, Mundo, SALTAR, T } from '../../game/src/sim/mundo';
import { nada } from '../bots';
import { cuesta, pon } from '../escenas';
import { correr, niveles, prueba, validar } from '../marco';

prueba('por una rampa firme se camina en los dos sentidos sin despegarse, y quieto no se resbala', () => {
  for (const suave of [false, true]) for (const n of [1, 8]) {
    const m = new Mundo(cuesta(suave), Array.from({ length: n }, (_, i) => i + 1)), a = suave ? 6 : 3;
    assert.deepStrictEqual(validar(m.nivel), []);
    // Un compañero lo sostiene apenas despegado un instante: alcanza con que nunca caiga de verdad.
    const firme = () => m.jugadores.forEach((j) => assert(j.vy < 1.3, `se despegó en ${j.x / T}: ${j.vy}`));
    for (let t = 0; t < 60; t++) { correr(m, 5, () => DER); firme(); }
    assert(m.jugadores.every((j) => j.y === 5 * T - 14 && j.x > (12 + a) * T), `${suave} ${n}: ${m.jugadores.map((j) => [j.x / T, j.y])}`);
    for (let t = 0; t < 105 && m.jugadores.some((j) => j.x > (12 + a / 2) * T); t++) { correr(m, 2, () => IZQ); firme(); }
    const xs = m.jugadores.map((j) => j.x); correr(m, 90, nada);
    assert.deepStrictEqual(m.jugadores.map((j) => j.x), xs, 'resbaló');
    correr(m, 300, () => IZQ);
    assert(m.jugadores.every((j) => j.y === 8 * T - 14));
    assert(leerPaquete({ k: 'foto', f: JSON.parse(JSON.stringify(m.foto())) }, 5));
  }
});
prueba('en la rampa se lleva a quien va encima y se puede saltar', () => {
  for (const suave of [false, true]) {
    const m = new Mundo(cuesta(suave), [1, 2]), [a, b] = m.jugadores;
    Object.assign(b, { x: a.x, y: a.y - 14 });
    correr(m, 330, (_m, _j, i) => (i ? 0 : DER));
    assert(a.y === 5 * T - 14 && b.x === a.x && b.y === a.y - 14, `${a.x} ${b.x}`);
    correr(m, 180, (_m, _j, i) => (i ? 0 : IZQ));
    assert(b.x === a.x && b.y === a.y - 14);
    const s = new Mundo(cuesta(suave), [1]), j = s.jugadores[0]; correr(s, 202, () => DER);
    const y = j.y; assert(y < 8 * T - 14); correr(s, 1, () => SALTAR); let alto = 0;
    for (let t = 0; t < 60; t++) { correr(s, 1, nada); alto = Math.max(alto, y - j.y); }
    assert(alto > 1.4 * T);
  }
});
prueba('por la resbalosa no se sube solo, ni caminando ni saltando, y en cadena sí: quien está frenado hace pie', () => {
  /** El de arriba de la cadena salta en el paso `cuando`. Los demás se apoyan uno contra otro desde el pie. */
  const sube = (suave: boolean, h: number, n: number, cuando: number) => {
    const m = new Mundo(cuesta(suave, { resbala: true }, {}, undefined, h), Array.from({ length: n }, (_, i) => i + 1)), u = m.jugadores[n - 1];
    m.jugadores.forEach((j, i) => { j.x = n > 1 ? 12 * T - 12 + i * 12 : 8 * T;
      j.y = 8 * T - 14 - (n > 1 ? Math.ceil(i * 12 / (suave ? 2 : 1)) + 3 * Math.sign(i) : 0); });
    for (let t = 0; t < 300; t++) {
      correr(m, 1, (_m, _j, i) => (i < n - 1 || (n > 1 && t < 8) ? 0 : DER | (t >= cuando && (t - cuando) % 40 < 1 ? SALTAR : 0)));
      if (u.piso && u.y <= (8 - h) * T - 14) return true;
    }
    return false;
  };
  for (const [suave, h] of [[false, 2], [false, 3], [true, 2], [true, 3]] as [boolean, number][])
    for (let c = 0; c < 50; c++) assert(!sube(suave, h, 1, c), `solo: ${suave} ${h} ${c}`);
  assert(sube(false, 2, 2, 8) && sube(false, 3, 4, 8) && !sube(false, 3, 3, 8) && !sube(false, 4, 4, 8));
});
prueba('la caja sube la rampa si la empujan los de siempre, y en la resbalosa baja si nadie la frena', () => {
  for (const suave of [false, true]) for (const ancho of [1, 2]) for (const resbala of [false, true]) for (const n of [2, 5, 8]) {
    const nivel = cuesta(suave, { resbala }, { B: { tipo: 'bloque', empuje: 2 } },
      (f, i) => (i === 7 || (i === 6 && ancho > 1) ? pon(f, 9, 'B'.repeat(ancho)) : f)),
      id = `${suave ? 'suave' : 'empinada'} de ${ancho}, ${resbala ? 'resbalosa' : 'firme'} con ${n}`;
    const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1)), b = m.bloques[0], y0 = b.y;
    correr(m, 200, (_m, _j, i) => (i === n - 1 ? DER : 0));
    assert.strictEqual(b.y, y0, `${id}: la subió uno solo`);
    let t = 0;
    for (; t < 400 && b.y > y0 - 1.5 * T; t++) correr(m, 1, () => DER);
    assert(b.y <= y0 - 1.5 * T, `${id}: no subió ${b.x / T} ${(y0 - b.y) / T}`);
    // Uno solo la aguanta empujando; si suelta, en la resbalosa se va.
    const x = b.x; correr(m, 60, (q, j) => (j === [...q.jugadores].filter((w) => w.x < b.x).sort((p, r) => r.x - p.x)[0] ? DER : 0));
    assert(b.x >= x, `${id}: no la aguantó`);
    const quieta = b.x; correr(m, 240, nada);
    if (resbala) assert(b.x < quieta - T || m.jugadores.some((j) => j.piso), `${id}: no bajó`); else assert.strictEqual(b.x, quieta, id);
    assert(m.jugadores.every((j) => j.x + j.w <= b.x || j.x >= b.x + b.w || j.y + j.h <= b.y || j.y >= b.y + b.h), `${id}: quedó alguien adentro`);
  }
});
prueba('en los niveles de Patas para arriba, nadie pasa solo ni sin rampas, techo o tecla', () => {
  const de = (id: string, n: number) => new Mundo(niveles.find((x) => x.id.startsWith(id))!, Array.from({ length: n }, (_, i) => i + 1));
  /** Avanza saltando con muchos ritmos distintos y nadie tiene que pasar de la casilla `c`. */
  const frena = (id: string, n: number, c: number, desde = 0, cambia: (m: Mundo) => void = () => {}, tecla = 0) => {
    for (let ritmo = 0; ritmo < 40; ritmo++) {
      const m = de(id, n); cambia(m);
      if (desde) m.jugadores.forEach((j, i) => { j.x = desde * T + i * 13; });
      for (let t = 0; t < 700 && m.fase === 'jugando'; t++) {
        correr(m, 1, (_m, j, i) => ((t + i * 17) % (90 + ritmo) < 75 ? DER : IZQ) | ((t + i * 9) % (9 + ritmo) < 2 ? SALTAR : 0)
          | (tecla && t % (50 + ritmo) === 0 ? tecla : 0));
        assert(m.jugadores.every((j) => j.muerto || j.x < c * T), `${id} con ${n}, ritmo ${ritmo}: pasó`);
      }
    }
  };
  frena('50', 1, 34);
  frena('50', 2, 34, 0, (m) => { m.bloques = []; });
  frena('51', 1, 16, 0, (m) => { m.poderes = []; });
  frena('52', 1, 29);
  frena('52', 2, 75, 38, (m) => { m.bloques = []; });
  frena('53', 2, 28, 0, (m) => { m.giros = []; });
  frena('54', 2, 20, 0, (m) => { m.poderes = []; });
  frena('54', 1, 54, 0);
  frena('55', 1, 18);
  frena('55', 2, 23, 0, undefined, ACCION);
});
prueba('empujando en el hielo se hace pie hasta que la caja termina de subir', () => {
  for (const suave of [false, true]) for (const ancho of [1, 2]) for (const n of [2, 8]) {
    const m = new Mundo(cuesta(suave, { resbala: true }, { B: { tipo: 'bloque', empuje: 'todos' } },
      (f, i) => (i === 7 ? pon(f, 9, 'B'.repeat(ancho)) : f)), Array.from({ length: n }, (_, i) => i + 1));
    correr(m, 900, () => DER);
    assert(m.bloques[0].x > (12 + (suave ? 6 : 3)) * T, `${suave} ${ancho} ${n}: ${m.bloques[0].x / T}`);
  }
});
prueba('la pelota rueda siempre cuesta abajo', () => {
  for (const suave of [false, true]) {
    const m = new Mundo(cuesta(suave, {}, { O: { tipo: 'diana', canal: 'z' } },
      (f, i) => (i === 2 ? pon(f, 12 + (suave ? 4 : 2), '(') : i === 0 ? pon(f, 0, 'O') : f)), [1]);
    correr(m, 390, nada);
    assert(m.pelotas[0].x < 12 * T && m.pelotas[0].y === 8 * T - 10, `${m.pelotas[0].x / T} ${m.pelotas[0].y}`);
  }
});
prueba('las rampas se llevan bien con cuerda, resortes, tamaños y habilidades', () => {
  const c = new Mundo({ ...cuesta(false), reglas: { cuerda: 3 } }, [1, 2, 3]);
  assert.deepStrictEqual(validar(c.nivel), []);
  correr(c, 400, () => DER);
  assert(c.jugadores.every((j) => j.y === 5 * T - 14), `${c.jugadores.map((j) => [j.x / T, j.y / T])}`);
  const r = new Mundo({ ...cuesta(false, { resbala: true }), reglas: { cuerda: 3 } }, [1, 2]);
  Object.assign(r.jugadores[1], { x: 13 * T, y: 5 * T }); Object.assign(r.jugadores[0], { x: 11 * T }); correr(r, 60, nada);
  assert(r.jugadores.every((j) => j.piso && j.x < 12 * T + 14), `${r.jugadores.map((j) => j.x / T)}`);
  for (const w of ['chico', 'grande'] as const) {
    const m = new Mundo(cuesta(false, {}, { t: { tipo: 'tamano', a: w } }, (f, i) => (i === 7 ? pon(f, 9, 't') : i === 6 ? pon(f, 9, 't') : f)), [1, 2, 3]);
    correr(m, 330, () => DER);
    assert(m.jugadores.every((j) => j.y + j.h === 5 * T), `${w}: ${m.jugadores.map((j) => [j.x / T, j.y / T])}`);
  }
  // Con las botas, tomando carrera, se pasa una de 2 casillas.
  const conBotas = (salta: number) => {
    const g = new Mundo(cuesta(false, { resbala: true }, { p: { tipo: 'poder', da: 'salto' } }, (f, i) => (i === 7 ? pon(f, 4, 'p') : f), 2), [1]);
    correr(g, 250, (_m, j) => DER | (j.x > salta && j.x < salta + 6 ? SALTAR : 0));
    return g.jugadores[0].y === 6 * T - 14;
  };
  assert([9, 10, 10.5, 11, 11.2].some((c) => conBotas(c * T)));
});
