// El vehículo.
import assert from 'assert';
import { leerPaquete } from '../../game/src/red/sala';
import { DER, IZQ, Mundo, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { avanzar, nada, pulso } from '../bots';
import { pista, pon, subidos, todosA } from '../escenas';
import { correr, enOrden, prueba, validar } from '../marco';

prueba('el vehículo arranca solo con todos arriba y cada uno maneja su parte', () => {
  assert.deepStrictEqual(validar(pista()), []);
  // Con 2, quien frena también salta.
  for (let azar = 1; azar < 20; azar++) assert.deepStrictEqual([...new Mundo(pista(), [1, 2], azar).reparto.values()].sort(), [DER, IZQ | SALTAR].sort());
  const falta = new Mundo(pista(), [1, 2]);
  correr(falta, 450, (_m, _j, i) => (i ? DER : 0));
  assert(falta.jugadores[1].auto > 0 && falta.vehiculo!.x === 7 * T, 'arrancó sin todos');
  for (const n of [1, 2, 3, 5, 8]) {
    const m = subidos(n), x = m.vehiculo!.x;
    // Quien no tiene esa parte, por más que apriete, no hace nada.
    if (n > 1) { correr(m, 90, (q, j) => (q.reparto.get(j.id)! & DER ? 0 : DER)); assert.strictEqual(m.vehiculo!.x, x, `${n}: avanzó con teclas ajenas`); }
    correr(m, 180, todosA(DER));
    assert(m.vehiculo!.x > x + 8 * T, `${n}: no avanzó`);
    const v = m.vehiculo!.vx; correr(m, 60, todosA(IZQ));
    assert(m.vehiculo!.vx < v && m.vehiculo!.vx <= 0, `${n}: no frenó`);
    let alto = 0; const y = m.vehiculo!.y;
    for (let t = 0; t < 90; t++) { correr(m, 1, todosA(t < 3 ? SALTAR : 0)); alto = Math.max(alto, y - m.vehiculo!.y); }
    assert(alto > 1.4 * T, `${n}: no saltó`);
    assert(m.jugadores.every((j) => j.x >= m.vehiculo!.x - 1 && j.x + j.w <= m.vehiculo!.x + m.vehiculo!.w + 1), 'alguien quedó afuera');
  }
});
prueba('el vehículo se dibuja quieto en el piso, y quienes van arriba lo acompañan', () => {
  const m = subidos(2), ys = new Set<number>(), lugares = new Set<number>();
  for (let t = 0; t < 120; t++) { correr(m, 1, todosA(DER)); const f = m.foto(); ys.add(f.vehiculo!.y); lugares.add(f.js[0].y - f.vehiculo!.y); }
  assert.deepStrictEqual([ys.size, lugares.size], [1, 1]);
});
prueba('el cartel sabe quién maneja cada tecla y cuáles aprieta', () => {
  const m = subidos(2), avanza = m.reparto.get(1) === DER ? 1 : 2;
  m.paso(new Map([[avanza, DER | SALTAR], [3 - avanza, 0]]));
  assert.deepStrictEqual(m.foto().mandos, [1, 2].map((id) => (id === avanza ? { id, b: DER, ya: DER } : { id, b: IZQ | SALTAR, ya: 0 })));
});
prueba('con una parte repetida tiene que apretar al menos la mitad', () => {
  const m = subidos(8), x = m.vehiculo!.x, avanzan = m.jugadores.filter((j) => m.reparto.get(j.id) === DER), hacen = Math.ceil(avanzan.length / 2);
  assert(avanzan.length > 1);
  correr(m, 60, (_m, j) => (avanzan.indexOf(j) === 0 ? DER : 0));
  assert((m.vehiculo!.x === x) === hacen > 1 && m.vehiculo!.partes.join() === (hacen > 1 ? '1,0,0' : '2,0,0'));
  correr(m, 60, (_m, j) => (avanzan.includes(j) && avanzan.indexOf(j) < hacen ? DER : 0));
  assert(m.vehiculo!.x > x && m.vehiculo!.partes.join() === '2,0,0');
});
prueba('del vehículo solo se baja quieto, y sin uno deja de andar', () => {
  const m = subidos(3);
  correr(m, 80, todosA(DER));
  correr(m, 1, () => BAJAR);
  assert(m.jugadores.every((j) => j.auto > 0), 'se bajó andando');
  correr(m, 40, todosA(IZQ)); correr(m, 20, nada);
  assert.strictEqual(m.vehiculo!.vx, 0);
  correr(m, 1, (_m, _j, i) => (i === 1 ? BAJAR : 0)); correr(m, 30, nada);
  assert.deepStrictEqual(m.jugadores.map((j) => j.auto > 0), [true, false, true]);
  const x = m.vehiculo!.x; correr(m, 60, (q, j, i) => (i === 1 ? 0 : todosA(DER)(q, j, i)));
  assert.strictEqual(m.vehiculo!.x, x);
  // Se aleja y al volver a tocarlo sube de nuevo.
  correr(m, 60, (_m, _j, i) => (i === 1 ? DER : 0)); correr(m, 90, (_m, j, i) => (i === 1 && j.auto <= 0 ? IZQ : 0));
  assert(m.jugadores[1].auto > 0);
});
prueba('todos pueden bajar del vehículo frente a una pared y ganar', () => {
  for (const n of [2, 8]) {
    const m = subidos(n, pista(40));
    for (let t = 0; t < 1200 && m.fase === 'jugando'; t++) correr(m, 1, (q, j, i) => {
      const v = q.vehiculo!;
      if (j.auto > 0) return v.x < 26 * T && !q.jugadores.some((p) => p.auto <= 0) ? todosA(DER)(q, j, i) : v.vx ? todosA(IZQ)(q, j, i) : pulso(q, BAJAR);
      return avanzar(q, j, i);
    });
    assert.strictEqual(m.fase, 'victoria', `${n}: ${m.jugadores.map((j) => [j.auto, Math.round(j.x / T), j.dentro])}`);
  }
});
prueba('el vehículo frena contra la pared, y en el pozo se pierde o se vuelve al banderín', () => {
  const pared = subidos(2, pista(60, (x, f) => (f === 5 || f === 4 ? `${x.slice(0, 30)}#${x.slice(31)}` : x)));
  correr(pared, 400, todosA(DER));
  assert(pared.fase === 'jugando' && pared.vehiculo!.x === 27 * T && !pared.vehiculo!.vx, `${pared.fase} ${pared.vehiculo!.x / T}`);
  const pozo = pista(60, (x, f) => (f === 6 ? `${x.slice(0, 30)}.....${x.slice(35)}` : f === 5 ? `${x.slice(0, 20)}!${x.slice(21)}` : x));
  const m = subidos(2, pozo); correr(m, 400, todosA(DER));
  assert.strictEqual(m.fase, 'derrota');
  const r = subidos(2, { ...pozo, reglas: { reaparecer: true } });
  let cayo = false;
  for (let t = 0; t < 600 && !(cayo && !r.vehiculo!.muerto); t++) { correr(r, 1, cayo ? nada : todosA(DER)); cayo = cayo || r.vehiculo!.muerto > 0; }
  assert(cayo && r.fase === 'jugando' && Math.abs(r.vehiculo!.x - 20 * T) < 4 && r.jugadores.every((j) => j.auto > 0));
  // Con carrera, saltando a tiempo, se cruza.
  const s = subidos(2, pozo);
  correr(s, 300, (q, j, i) => todosA(DER | (q.vehiculo!.x > 28 * T && q.vehiculo!.x < 30 * T ? SALTAR : 0))(q, j, i));
  assert(s.fase === 'jugando' && s.vehiculo!.x > 35 * T, `${s.fase} ${s.vehiculo!.x / T}`);
});
/** Pista con una loma: sube y baja 3 casillas. */
const loma = (suave: boolean) => { const a = suave ? 6 : 3, s = (c: string) => c.repeat(a);
  return pista(90, (f, i) => (i < 3 || i > 5 ? f : pon(f, 30, s('A') + '#'.repeat(8) + s('Z')))); };
prueba('el vehículo sube solo las rampas suaves: pierde velocidad subiendo y la gana bajando', () => {
  const con = (suave: boolean) => { const n = loma(suave); n.mapa = [n.mapa[0], n.mapa[0], ...n.mapa];
    n.objetos = { ...n.objetos, A: { tipo: 'rampa', dir: 'der' }, Z: { tipo: 'rampa', dir: 'izq' } }; return n; };
  assert.deepStrictEqual(validar(con(true)), []);
  for (const n of [2, 8]) {
    const m = subidos(n, con(true)), v = m.vehiculo!; let sube = 9, baja = 0, inclina = 0;
    for (let t = 0; t < 1050 && v.x < 60 * T; t++) {
      correr(m, 1, todosA(DER));
      if (v.x > 33 * T && v.x < 35 * T) sube = Math.min(sube, v.vx);
      baja = Math.max(baja, v.vx); inclina = Math.max(inclina, Math.abs(m.foto().vehiculo!.inclina));
    }
    assert(v.x >= 60 * T && sube < 2 && baja > 2.1 && inclina > 0.45 && m.fase === 'jugando', `${v.x / T} ${sube} ${baja} ${inclina}`);
    assert(leerPaquete({ k: 'foto', f: JSON.parse(JSON.stringify(m.foto())) }, 5));
  }
  const e = subidos(2, con(false)); correr(e, 600, todosA(DER));
  assert(e.vehiculo!.x <= 27 * T && !e.vehiculo!.vx && e.fase === 'jugando', `${e.vehiculo!.x / T}`);
});
prueba('el carro que vuelve a un banderín entra parado ahí y puede avanzar', () => {
  for (const n of enOrden().filter((q) => q.reglas?.reaparecer && Object.values(q.objetos).some((o) => o.tipo === 'vehiculo'))) {
    for (let i = 0; i < new Mundo(n, [1, 2]).postas.length; i++) {
      const m = new Mundo(n, [1, 2]), v = m.vehiculo!;
      for (const j of m.jugadores) Object.assign(j, { x: v.x + T, y: v.y, auto: 1 });
      m.compuertas = []; v.posta = i; v.muerto = 1;
      correr(m, 30, nada);
      const x = v.x; correr(m, 60, todosA(DER));
      assert(v.x > x + T, `${n.id}: trabado en el banderín ${i + 1}`);
    }
  }
});
