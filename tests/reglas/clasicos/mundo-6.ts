// "Clásicos", mundo 6: lo que se le pide a sus niveles, y lo que sus cajas y ascensores le piden al motor.
import assert from 'assert';
import { DER, IZQ, Mundo, SALTAR, T } from '../../../game/src/sim/mundo';
import { nada } from '../../bots';
import { mini } from '../../escenas';
import { correr, enOrden, prueba, validar } from '../../marco';
import { jugar } from '../../personas';
import { MUNDO_6 } from '../../personas-clasicos/mundo-6';
import { deciden } from './comun';

const nivel = (id: string) => enOrden().find((n) => n.id === id)!;
const gente = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

deciden(MUNDO_6, () => ({ bots: [1, 4], intentos: 2 }));

// ---------- El reparto ----------
prueba('en 6-1 y 6-2 hay ocho cajas jueguen los que jueguen, y nadie queda sin la suya', () => {
  for (const id of ['clasico-6-1', 'clasico-6-2']) for (let n = 2; n <= 8; n++) {
    const m = new Mundo(nivel(id), gente(n)), cuantas = m.jugadores.map((j) => m.bloques.filter((b) => b.de === j.id).length);
    assert.strictEqual(m.bloques.length, 8, id);
    assert.strictEqual(cuantas.reduce((a, b) => a + b, 0), 8, `${id} con ${n}: todas tienen dueño`);
    assert(Math.min(...cuantas) >= 1, `${id} con ${n}: ${cuantas}`);
  }
});
prueba('en 6-1, a la pared y a la lámpara no se llega sin las cajas', () => {
  const n = nivel('clasico-6-1'), m = new Mundo({ ...n, mapa: n.mapa.map((f) => f.replace(/[a-i]/g, '.')) }, [1, 2]);
  correr(m, 900, (j) => DER | (m.tick % 2 ? SALTAR : 0));
  assert(m.jugadores.every((j) => j.x < 17 * T), 'nadie pasa la primera pared');
});
prueba('en 6-2 el ascensor lleno en dos pisos no deja a nadie abajo', () => {
  const id = 'clasico-6-2', r = jugar(nivel(id), id, MUNDO_6.deciden[id]['toma los papeles enseguida'], 4, 4, 2, 60 * 90, 2, undefined, true);
  assert(r.gano, `${r.intentos} intentos`);
});
prueba('en 6-3 el ascensor mide lo mismo con dos que con ocho, y no sube si falta uno', () => {
  const n = nivel('clasico-6-3'), anchos = [2, 8].map((k) => new Mundo(n, gente(k)).ascensores.map((a) => a.w));
  assert.deepStrictEqual(anchos[0], anchos[1]);
  const m = new Mundo(n, gente(3)), a = [...m.ascensores].sort((p, q) => p.x - q.x)[0];
  m.jugadores.slice(0, 2).forEach((j, i) => Object.assign(j, { x: a.x + 4 + 16 * i, y: a.y - j.h, vy: 0 }));
  correr(m, 200, nada);
  assert.strictEqual(a.y, a.base);
  Object.assign(m.jugadores[2], { x: a.x + 12, y: a.y - 3 * T, vy: 0 });
  correr(m, 400, nada);
  assert.strictEqual(a.y, a.tope);
});
prueba('en 6-4 tocar un botón rojo reinicia, y a la lámpara no se llega desde el piso', () => {
  const n = nivel('clasico-6-4'), m = new Mundo(n, [1, 2]), b = m.prohibidos[0];
  Object.assign(m.jugadores[0], { x: b.x, y: b.y - 20, vy: 0 });
  correr(m, 90, nada);
  assert.strictEqual(m.fase, 'derrota');
  const s = new Mundo(n, [1, 2]), [p, q] = [...s.prohibidos].sort((c, d) => c.x - d.x).slice(4, 6), j = s.jugadores[0];
  Object.assign(j, { x: Math.round((p.x + p.w + q.x - j.w) / 2), y: q.y + q.h - j.h, vy: 0 });
  correr(s, 200, () => (s.tick % 2 ? SALTAR : 0));
  assert(s.farol.de < 0 && s.fase === 'jugando', 'solo, saltando justo abajo, no la agarra');
});

prueba('en 6-1, quien cae pegado a una caja la mueve, esté apoyada o cayendo con él', () => {
  const corre = (alto: number, cajaAlto: number) => {
    const m = new Mundo(nivel('clasico-6-1'), [1, 2]), b = m.bloques.find((q) => q.w === 24)!, j = m.jugadores.find((q) => q.id === b.de)!;
    m.jugadores.find((q) => q !== j)!.x = 2 * T;
    b.x = 8 * T; b.y -= cajaAlto;
    Object.assign(j, { x: b.x - j.w, y: b.y - alto, vy: 0, piso: false });
    const x = b.x;
    for (let t = 0; t < 120 && !(t && j.piso); t++) m.paso(new Map([[j.id, DER]]));
    return b.x - x;
  };
  assert(corre(10, 0) >= 4, `apoyada: ${corre(10, 0)}`);
  assert(corre(0, 6 * T) >= 12, `cayendo: ${corre(0, 6 * T)}`);
});

// ---------- Lo nuevo del motor ----------
const ALTO = ['.........LG', 'P..........', '.B.........', '#####......', '#####......', '#####......', '###########'];
const caja = (o: object) => mini(ALTO, { B: { tipo: 'bloque', empuje: 1, ...o } } as never);
prueba('una caja puede medir píxeles sueltos y empezar corrida, apoyada en su casilla', () => {
  const n = caja({ mide: [9, 15], corre: [2, 0] });
  assert.deepStrictEqual(validar(n), []);
  const b = new Mundo(n, [1]).bloques[0];
  assert.deepStrictEqual([b.x, b.y, b.w, b.h], [T + 5, 3 * T - 15, 9, 15]);
  for (const mal of [{ mide: [4, 15] }, { mide: [9.5, 15] }, { mide: [9, 15], entera: true }, { corre: [2, 0] }, { mide: [9, 15], corre: [0.5, 0] }, { peso: 0.5 }, { peso: 9 }]) assert(validar(caja(mal)).length > 0, JSON.stringify(mal));
});
/** Empuja la caja hasta que cae, soltándola cuando pasa de `tope`, y dice dónde queda. */
const cae = (o: object, tope: number): number => {
  const m = new Mundo(caja({ mide: [10, 15], ...o }), [1]), b = m.bloques[0];
  Object.assign(m.jugadores[0], { x: 0, y: 3 * T - m.jugadores[0].h });
  for (let t = 0; t < 900 && b.y + b.h < 6 * T; t++) correr(m, 1, () => (b.y + b.h > 3 * T || Math.abs(b.va ?? 0) > tope ? 0 : DER));
  assert.strictEqual(b.y + b.h, 6 * T, 'llegó abajo');
  return b.x;
};
prueba('la caja con peso arranca despacio y nunca pasa de su velocidad', () => {
  const andado = (o: object, pasos: number) => {
    const m = new Mundo(caja({ mide: [10, 15], corre: [-2, 0], ...o }), [1]), b = m.bloques[0], x = b.x;
    Object.assign(m.jugadores[0], { x: b.x - m.jugadores[0].w, y: 3 * T - m.jugadores[0].h });
    correr(m, pasos, () => DER);
    return b.x - x;
  };
  assert(andado({ peso: 2 }, 30) < andado({}, 30) / 2, 'pesa');
  assert(andado({ peso: 2 }, 80) - andado({ peso: 2 }, 60) <= 11, 'a lo sumo, a la mitad');
});
prueba('la caja con peso cae casi derecha si se la empuja despacio, y más lejos con impulso', () => {
  const despacio = cae({ peso: 2 }, 0.1), fuerte = cae({ peso: 2 }, 9);
  assert(Math.abs(despacio - 5 * T) <= 2, `${despacio}`);
  assert(fuerte - despacio >= 3, `${despacio} y ${fuerte}`);
});
prueba('la caja con peso no se acomoda sola: queda donde cae', () => {
  const m = new Mundo(mini(['.........LG', 'P..........', '.B.........', '#####......', '#####......', '#####C.....', '###########'], {
    B: { tipo: 'bloque', empuje: 1, mide: [10, 15], peso: 2 }, C: { tipo: 'bloque', empuje: 1, entera: true },
  } as never), [1]), [b, c] = [...m.bloques].sort((p, q) => p.y - q.y);
  Object.assign(m.jugadores[0], { x: 0, y: 3 * T - m.jugadores[0].h });
  for (let t = 0; t < 900 && b.y + b.h < c.y; t++) correr(m, 1, () => (b.y + b.h > 3 * T ? 0 : DER));
  assert.strictEqual(b.y + b.h, c.y);
  const x = b.x;
  correr(m, 120, nada);
  assert.strictEqual(b.x, x);
});
/** Una caja de 6-1 y la persona que la mueve, sola con ella donde haga falta. */
const alAire = (regla: boolean) => {
  const n = nivel('clasico-6-1'), m = new Mundo({ ...n, reglas: { ...n.reglas, empujaEnAire: regla } }, [1, 2]), b = m.bloques.find((q) => q.w === 22)!, j = m.jugadores.find((q) => q.id === b.de)!;
  return { m, b, j };
};
prueba('en 6-1 se empuja una caja saltando contra ella', () => {
  const corre = (regla: boolean) => {
    const { m, b, j } = alAire(regla), x = b.x;
    Object.assign(j, { x: b.x - j.w, y: b.y + b.h - j.h - 6, vy: -1, piso: false });
    for (let t = 0; t < 60 && (t < 2 || !j.piso); t++) correr(m, 1, (_, q) => (q === j ? DER : 0));
    return b.x - x;
  };
  assert.strictEqual(corre(false), 0);
  assert(corre(true) >= 1, `${corre(true)}`);
});
prueba('en 6-1 la caja que cae se corrige en el aire, para los dos lados', () => {
  const corre = (regla: boolean, s: number, envion = 0) => {
    const { m, b, j } = alAire(regla);
    b.x = 26 * T; b.y = 2 * T; Object.assign(b, { cae: true, envion, va: envion });
    Object.assign(j, { x: s > 0 ? b.x - j.w : b.x + b.w, y: b.y, vy: 0, piso: false });
    const x = b.x;
    correr(m, 30, (_, q) => (q === j ? (s > 0 ? DER : IZQ) : 0));
    return b.x - x;
  };
  assert.strictEqual(corre(false, 1), 0);
  assert(corre(true, 1) >= 5, `${corre(true, 1)}`);
  assert(corre(true, -1) <= -5, `${corre(true, -1)}`);
  assert(corre(true, -1, 0.5) < corre(false, -1, 0.5) - 5, 'en contra, la frena y la devuelve');
});
prueba('en 6-1 nadie mueve en el aire la caja de otro', () => {
  const { m, b, j } = alAire(true), otro = m.jugadores.find((q) => q !== j)!;
  b.x = 26 * T; b.y = 2 * T; b.cae = true;
  Object.assign(otro, { x: b.x - otro.w, y: b.y, vy: 0, piso: false });
  const x = b.x;
  correr(m, 20, (_, q) => (q === otro ? DER : 0));
  assert.strictEqual(b.x, x);
});
prueba('en 6-2 hay que correr la pila un buen tramo hasta el paredón', () => {
  const m = new Mundo(nivel('clasico-6-2'), [1, 2]), punta = Math.max(...m.bloques.map((b) => b.x + b.w));
  assert(59 * T - punta >= 14 * T, `${59 * T - punta}`);
});
prueba('en 6-2 la cámara avanza sola y empuja a quien se queda', () => {
  const m = new Mundo(nivel('clasico-6-2'), [1, 2]);
  correr(m, 180, nada);
  assert.strictEqual(m.encuadre, 0, 'da tiempo a arrancar');
  correr(m, 600, nada);
  assert(m.encuadre > 5 * T, `${m.encuadre}`);
  assert(m.jugadores.every((j) => j.x >= Math.floor(m.encuadre)));
});
prueba('en 6-3, quien viene cayendo frena a quien le salta de abajo, y no sube con él', () => {
  const m = new Mundo(nivel('clasico-6-3'), [1, 2]), [a, b] = m.jugadores;
  Object.assign(a, { x: 6 * T, y: 9 * T - a.h, vy: 0 });
  Object.assign(b, { x: 6 * T, y: 9 * T - a.h - b.h - 22, vy: 0.5, piso: false });
  let alto = b.y, choca = false;
  for (let t = 0; t < 60; t++) {
    correr(m, 1, (_, j) => (j === a && t < 12 ? SALTAR : 0));
    assert(b.y >= alto, `el de arriba sube en el paso ${t}`);
    alto = b.y;
    choca = choca || (a.y + a.h < 9 * T && b.y + b.h === a.y);
  }
  assert(choca, 'se tocaron en el aire');
});
prueba('en 6-3, mientras uno vuelve de una caída los demás se siguen moviendo', () => {
  const m = new Mundo(nivel('clasico-6-3'), [1, 2, 3]), [a, b] = m.jugadores;
  correr(m, 30, nada);
  Object.assign(b, { x: 13 * T, y: 13 * T });
  for (let t = 0; t < 30 && !b.muerto; t++) correr(m, 1, nada);
  assert(b.muerto > 0 && m.fase === 'jugando');
  const x = a.x;
  correr(m, 40, () => DER);
  assert(b.muerto > 0 && a.x - x >= 38, `${a.x - x}`);
});
prueba('el ascensor con regreso baja a esa velocidad cuando falta alguien', () => {
  const con = (o: object) => mini(['.........LG', '...........', '...........', '...........', '....P......', '###AAA#####'], { A: { tipo: 'ascensor', carga: 'todos', sube: 2, ...o } } as never);
  assert.deepStrictEqual(validar(con({ regreso: 0.1 })), []);
  const tarda = (o: object) => {
    const m = new Mundo(con(o), [1, 2]), a = m.ascensores[0];
    correr(m, 200, nada);
    assert.strictEqual(a.y, a.tope);
    Object.assign(m.jugadores[1], { x: 9 * T, y: 4 * T });
    let t = 0;
    for (; t < 900 && a.y < a.base; t++) correr(m, 1, nada);
    return t;
  };
  const comun = tarda({}), lento = tarda({ regreso: 0.1 });
  assert(Math.abs(lento - 2 * T / 0.1) < 12, `${lento}`);
  assert(lento > comun * 2.5);
  for (const mal of [{ regreso: 0 }, { regreso: 2 }, { regreso: 0.1, baja: true }]) assert(validar(con(mal)).length > 0, JSON.stringify(mal));
});
