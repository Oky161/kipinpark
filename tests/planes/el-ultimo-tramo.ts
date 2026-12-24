// Planes de bots del mundo "El último tramo".
import { ACCION, DER, IZQ, Jugador, Mundo, SALTAR, T, BAJAR } from '../../game/src/sim/mundo';
import { avanzar, Bot, encima, Etapa, fin, hacia, ir, montar, pasar, Planes, pulso } from '../bots';

const lleva = (m: Mundo, j: Jugador) => m.jugadores.some((q) => q.en === j.id);
const activos = (m: Mundo) => m.jugadores.filter((q) => !q.dentro && !q.muerto && !q.en);
/** Cuántos tiene adelante. */
const puesto = (m: Mundo, j: Jugador) => activos(m).filter((q) => q.x > j.x || (q.x === j.x && q.id > j.id)).length;

// ---------- 109: lanzar y girar ----------

/** Se da vuelta hacia `s` sin nadie enfrente, porque si no Acción atrae: de a uno, desde los extremos. */
const girar = (m: Mundo, j: Jugador, s: 1 | -1): number => {
  if (j.s === s || !j.piso) return 0;
  const enfrente = (d: number) => activos(m).some((q) => q !== j && (q.x - j.x) * d > 0 && (q.x - j.x) * d <= 8 * T + 2 && Math.abs(q.y - j.y) < 14);
  if (!enfrente(j.dir)) return pulso(m, ACCION);
  return enfrente(-j.dir) ? 0 : j.dir > 0 ? IZQ : DER;
};
/** Todos en fila hasta `x`, sin cambiar el orden, y dados vuelta hacia `s`. */
const formar = (x: number, s: 1 | -1): Etapa => ({
  bot: (m, j) => { const d = x - puesto(m, j) * 14; return Math.abs(j.x - d) > 4 ? hacia(j, d) : girar(m, j, s); },
  hasta: (m) => m.jugadores.every((j) => j.s === s && j.piso && Math.abs(j.x - x + puesto(m, j) * 14) < 6) });
/** Cruzan lanzados de `a` a `b`: el de adelante atrae y lanza a los demás, y a él lo trae uno del otro lado. Del otro lado hacen fila hasta `x`. */
const lanzados = (a: number, b: number, x: number): Etapa => ({
  bot: (m, j) => {
    if (j.en) return j.x > b * T - 12 ? pulso(m, BAJAR) : 0;
    if (j.tiro) return 0;
    const aca = activos(m).filter((q) => q.x < a * T).sort((p, q) => q.x - p.x), alla = activos(m).filter((q) => q.x > b * T - 12).sort((p, q) => p.x - q.x);
    if (j.x > b * T - 12) {
      const [ultimo] = aca;
      if (aca.length === 1 && !lleva(m, ultimo) && j === alla[0] && alla.length === m.jugadores.length - 1)
        return j.x > b * T + 3 ? IZQ : j.dir > 0 ? IZQ : ultimo.x > a * T - 18 && ultimo.piso ? pulso(m, ACCION) : 0;
      return j.piso ? hacia(j, x - puesto(m, j) * 14) : j.x < b * T + 6 ? DER : 0;
    }
    if (j !== aca[0]) return j.x < aca[0].x - 20 ? DER : 0;
    const borde = a * T - 14;
    if (lleva(m, j)) return j.x < borde ? DER : j.dir < 0 ? DER : alla.every((q) => q.x > b * T + 28) ? pulso(m, ACCION) : 0;
    if (aca.length === 1) return hacia(j, borde);
    return j.x < borde - (j.dir < 0 ? 16 : 4) ? DER : j.dir > 0 ? IZQ : pulso(m, ACCION);
  },
  hasta: (m) => m.jugadores.every((j) => !j.en && j.piso && j.x > b * T - 12) });

/** El que se queda en el techo; si no hay, el de más atrás. */
const ultimo = (m: Mundo) => activos(m).sort((p, q) => p.s - q.s || p.x - q.x)[0];

/** Quien quedó arriba de otro camina hasta caerse: ahí no lo deja saltar. */
const seBaja = (m: Mundo, j: Jugador) => (j.piso && m.jugadores.some((q) => q.y === j.y + j.h && q.x < j.x + j.w && j.x < q.x + q.w) ? DER : 0);
/** Uno hace de escalón en `x` y `quien` salta desde ahí al piso fino que está a la altura `piso`, debajo de la lámpara. Los demás hacen fila hasta `espera`. */
const conHombro = (x: number, piso: number, espera: number, quien: (m: Mundo) => Jugador, base: (m: Mundo) => Jugador): Etapa => ({ bot: (m, j) => {
  const sube = quien(m), abajo = base(m);
  if (j === abajo) return pasar(m, j, x) || (j.piso && j.y + j.h <= piso ? pulso(m, BAJAR) : 0);
  if (j !== sube) return Math.abs(abajo.x - x) > 1 ? seBaja(m, j) : pasar(m, j, espera - 13 * m.jugadores.filter((q) => q !== sube && q !== abajo).indexOf(j));
  if (j.y + j.h <= piso) return hacia(j, m.farol.x) || pulso(m, SALTAR);
  // Hasta que el escalón esté en su lugar, espera al costado.
  if (Math.abs(abajo.x - x) > 1 || abajo.y + abajo.h < j.y + j.h) return hacia(j, x - 26);
  if (j.vy < 0 && Math.abs(j.x - x) < 12) return 0;
  return encima(j, abajo) ? pulso(m, SALTAR) : montar(m, j, abajo);
}, hasta: (m) => m.farol.de >= 0 });
/** Los demás se quedan quietos y quien tiene la lámpara les pasa por encima. */
const alPortalConLampara: Etapa = { bot: (m, j) => (j.id === m.farol.de ? pasar(m, j, m.portal.x + 2) : seBaja(m, j)), hasta: (m) => m.abierto };

// ---------- 111: todos se dan vuelta juntos ----------

/** Salta a los compañeros que tenga pegados adelante, también por el techo. */
const saltando = (m: Mundo, j: Jugador, pide: number): number => {
  const s = pide & DER ? 1 : pide & IZQ ? -1 : 0;
  return pide | (s && activos(m).some((q) => q !== j && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 17 && Math.abs(q.y - j.y) < 14) ? pulso(m, SALTAR) : 0);
};
/** Cada uno va a su lugar `x` y, cuando están todos, uno da vuelta al equipo hacia `s`. Sin `s`, solo caminan. */
const juntos = (x: (m: Mundo, i: number) => number, s?: 1 | -1): Etapa => {
  const listo = (m: Mundo) => m.jugadores.every((j, i) => j.piso && !j.muerto && Math.abs(j.x - x(m, i)) < 3);
  return { bot: (m, j, i) => (Math.abs(j.x - x(m, i)) > 2 ? saltando(m, j, hacia(j, x(m, i))) : !i && s && j.s !== s && listo(m) ? pulso(m, ACCION) : 0),
    hasta: (m) => listo(m) && (!s || m.jugadores.every((j) => j.s === s)) };
};

const planes: Planes = {
  '109-lanzar-de-cabeza': [
    formar(12 * T, -1), formar(27 * T, 1), lanzados(32, 38, 49 * T), formar(50 * T, -1),
    // El primero que llega por el techo baja y prende el puente; los demás bajan y cruzan caminando.
    { ...lanzados(52, 58, 66 * T), hasta: (m) => m.jugadores.some((j) => j.x > 58 * T && !j.tiro && j.piso) },
    { bot: (m, j) => (j.en || j.x < 58 * T ? 0 : j.x < 67 * T ? DER : girar(m, j, 1)), hasta: (m) => m.compuertas.some((d) => d.abierta) },
    { bot: (m, j) => (j.en ? 0 : j.s < 0 ? girar(m, j, 1) : DER), hasta: (m) => m.jugadores.every((j) => j.s > 0 && j.piso) },
    formar(75 * T, -1), lanzados(76, 82, 98 * T), formar(98 * T, 1),
    // El último cuelga del botón mientras los demás cruzan; después lo traen de techo a techo.
    { bot: (m, j) => (j === ultimo(m) ? girar(m, j, -1) : hacia(j, 97 * T - puesto(m, j) * 14)), hasta: (m) => ultimo(m).s < 0 && ultimo(m).piso },
    { bot: (m, j) => (j === ultimo(m) ? hacia(j, 101 * T) : j.x < 99 * T && !m.puentes.every((p) => p.firme) ? 0 : pasar(m, j, 118 * T - puesto(m, j) * 14)), hasta: (m) => activos(m).every((j) => j === ultimo(m) || j.x > 109 * T) },
    { bot: (m, j) => {
      const u = activos(m).find((q) => q.x < 102 * T), trae = activos(m).filter((q) => q !== u).sort((p, q) => p.x - q.x)[0];
      if (!u && !j.en) return j.x < 110 * T ? DER : 0;
      if (j !== trae || j.en) return j.en ? pulso(m, BAJAR) : j === u ? 0 : j.x < 112 * T ? DER : 0;
      return j.s > 0 ? hacia(j, 109 * T) || girar(m, j, -1) : j.x > 108 * T + 8 || j.dir > 0 ? IZQ : pulso(m, ACCION);
    }, hasta: (m) => m.jugadores.every((j) => j.x > 107 * T && !j.en && j.piso) },
    { bot: (m, j) => girar(m, j, 1), hasta: (m) => m.jugadores.every((j) => j.s > 0 && j.piso) }, fin,
  ],
  // En tandas de tres: cada tanda va dos lugares detrás de la otra, siempre con piso y techo en los dos lados cuando se dan vuelta.
  '111-techo-a-ciegas': (() => {
    const lugares = [33, 39, 45, 51, 57];
    const atras = (m: Mundo, i: number) => m.jugadores.length - 1 - i;
    const tanda = (t: number) => (m: Mundo, i: number) => {
      const k = atras(m, i), g = Math.floor(k / 3), z = Math.max(0, t - 2 * g);
      if (!z) return 33 * T - (k - Math.max(0, Math.ceil(t / 2)) * 3) * 13;
      return z > 4 ? 69 * T - k * 14 : lugares[z] * T + 8 - (k % 3) * 13;
    };
    const fila = (x: number) => (m: Mundo, i: number) => x * T - atras(m, i) * 13;
    /** Uno queda en `x` y los demás hacen fila hasta `resto`. */
    const menos = (quien: number, x: number, resto: number) => (m: Mundo, i: number) => {
      const k = atras(m, i);
      return k === quien ? x * T : resto * T - (k > quien ? k - 1 : k) * 13;
    };
    return [
      juntos(fila(20), -1), juntos(fila(33), 1),
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((t) => juntos(tanda(t), t % 2 && t < 9 ? -1 : t < 9 ? 1 : undefined)),
      // El de adelante sostiene la compuerta y los demás lo saltan. Para darse vuelta se corre: justo encima del botón no hay techo.
      juntos(menos(0, 72, 69)), juntos(menos(0, 72, 84)), juntos(menos(0, 75, 84), -1), juntos(menos(0, 75, 94.5), 1),
      // Los de adelante abren para siempre con el otro botón. Después es al revés: el botón está en el techo y abajo hay un pozo.
      juntos(menos(0, 75, 94.5), -1),
      juntos(menos(1, 97, 96)), juntos(menos(1, 97, 111)), juntos(menos(1, 101, 111), 1), juntos(menos(1, 101, 119)), fin,
    ];
  })(),
  // El de adelante baja al pozo a prender el puente y los demás lo suben caminando para atrás.
  '114-atados-y-empujados': (() => {
    const atras = (m: Mundo, i: number) => m.jugadores.length - 1 - i;
    const pies = (j: Jugador) => j.y + j.h;
    /** Avanza sin dejar lejos al de atrás; si alguien quedó colgado, lo suben. */
    const atado: Bot = (m, j, i) => {
      const previo = m.jugadores[i - 1];
      if (j.cuelga) return 0;
      const caido = m.jugadores.find((q) => q !== j && !q.dentro && pies(q) > 8 * T);
      if (caido && j.piso) {
        // Tiran todos para el lado donde hay más.
        const izq = m.jugadores.filter((q) => q.x < caido.x).length > m.jugadores.filter((q) => q.x > caido.x).length;
        return caido.x > j.x === izq ? (izq ? IZQ : DER) : 0;
      }
      // Cerca del borde de la cámara no salta: lo frenaría en el aire.
      return j.piso && (previo && !previo.dentro && (!m.abierto || j.x < 97 * T) && j.x - previo.x > 46 || (j.x < 97 * T && j.x > m.camara() + 19 * T)) ? 0
        // En el borde, primero salta: si da un paso antes, se cae.
        : j.piso && j.x > 22 * T && m.nivel.mapa[14][Math.floor((j.x + 14) / T)] === '^' && !pulso(m, SALTAR) ? 0
        : avanzar(m, j, i) | (j.piso && m.nivel.mapa[14][Math.floor((j.x + 14) / T)] === '^' ? pulso(m, SALTAR) : 0);
    };
    const enFila = (x: number): Etapa => ({ bot: (m, j, i) => (j.x < x * T - 14 - atras(m, i) * 13 ? atado(m, j, i) : 0), hasta: (m) => m.jugadores.every((j, i) => j.piso && Math.abs(j.x - x * T + 14 + atras(m, i) * 13) < 4) });
    const bucear = (x: number, puente: number): Etapa[] => [enFila(x),
      // Espera a que la cámara muestre el pozo entero.
      { bot: (m, j, i) => (m.camara() < (x - 18) * T || atras(m, i) > 1 ? 0 : atras(m, i) ? hacia(j, Math.min(m.jugadores[i + 1].x - 13, x * T - 5))
        : hacia(j, (x + 2) * T + 8) | (j.x > x * T - 8 && j.x - m.jugadores[i - 1].x < 16 ? pulso(m, SALTAR) : 0)), hasta: (m) => m.puentes[puente].firme },
      { bot: (m, _j, i) => (atras(m, i) ? IZQ : 0), hasta: (m) => pies(m.jugadores[m.jugadores.length - 1]) === 8 * T && m.jugadores[m.jugadores.length - 1].piso }];
    return [
      ...bucear(24, 0), enFila(50),
      // Suben todos juntos a la plataforma, recién llegada.
      { bot: (m, j, i) => {
        const p = m.plataformas[0], cerca = !p.ida && p.x < 50 * T + 3 && m.camara() > 34 * T;
        return p.x > 57 * T && j.x > 51 * T ? DER : cerca || j.x > 50 * T - 10 || p.pausa && m.jugadores.some((q) => q.x > 50 * T) ? hacia(j, p.x + 7 * T - 14 - atras(m, i) * 13) : 0;
      }, hasta: (m) => m.jugadores.every((j) => j.x > 65 * T && j.piso) },
      { bot: atado, hasta: fin.hasta },
    ];
  })(),
  // En cada isla chica queda uno, que trae a los de atrás y los lanza para adelante. En las grandes se juntan todos.
  '115-lanzados-en-verde': (() => {
    const islas = [[0, 14], [20, 24], [30, 43], [49, 53], [59, 62], [68, 81], [87, 91], [97, 100], [106, 109], [115, 128]].map(([a, b]) => ({ a: a * T, b: b * T, chica: b - a < 6 }));
    const donde = (j: Jugador) => islas.findIndex((q) => j.x + j.w > q.a && j.x < q.b);
    const verde = (b: Bot): Bot => (m, j, i) => (m.tick % 390 > 250 ? 0 : b(m, j, i));
    /** Va hasta `x` y se queda mirando hacia `s`. */
    const mira = (j: Jugador, x: number, s: 1 | -1) => (Math.abs(j.x - x) > 3 ? hacia(j, x, 3) : j.dir !== s ? (s > 0 ? DER : IZQ) : 0);
    const cadena: Bot = (m, j) => {
      // Recién rescatado en una isla grande donde hay más gente, sale; si no, sigue viaje guardado.
      if (j.en) { const e = donde(j), q = islas[e]; return e === islas.length - 1 || (e > 0 && !q.chica && j.x < q.a + 40 && activos(m).filter((v) => donde(v) === e).length > 1) ? pulso(m, BAJAR) : 0; }
      if (j.tiro || !j.piso) return 0;
      const k = donde(j), isla = islas[k], en = (f: (n: number) => boolean) => activos(m).filter((q) => f(donde(q)));
      const aca = en((n) => n === k).sort((p, q) => q.x - p.x), antes = en((n) => n === k - 1).sort((p, q) => q.x - p.x), lejos = en((n) => n >= 0 && n < k - 1);
      const quieto = (q?: Jugador) => !!q && q.piso && !q.tiro && !lleva(m, q);
      const mirando = (s: 1 | -1, x: number) => Math.abs(j.x - x) <= 4 && j.dir === s;
      const borde = isla.b - 14, alla = islas[k + 1];
      if (lleva(m, j)) {
        if (k > 0 && !isla.chica && j.x < isla.a + 8 && aca.length > 1) return 0;
        const libre = !!alla && activos(m).every((q) => q === j || q.x + q.w < isla.b - 14 || q.x > alla.a + 30) && !m.jugadores.some((q) => q.tiro);
        return mirando(1, borde) ? (libre ? pulso(m, ACCION) : 0) : mira(j, borde, 1);
      }
      // Trae de la isla de atrás: en una chica, a todos; en una grande, solo al último que quedó.
      const trae = isla.chica ? aca.length === 1 && antes.length > 0 && !(islas[k - 1].chica && lleva(m, antes[0])) && (antes.length > 1 || !lejos.length) : antes.length === 1 && !lejos.length && !lleva(m, antes[0]) && j === aca[aca.length - 1];
      if (trae && !(isla.chica && islas[k - 1].chica && lejos.length)) return mirando(-1, isla.a + 2) ? (quieto(antes[0]) && antes[0].x > islas[k - 1].b - 18 ? pulso(m, ACCION) : 0) : mira(j, isla.a + 2, -1);
      if (isla.chica) {
        if (aca.length > 1 && j === aca[0]) return mirando(-1, borde) ? (quieto(aca[1]) ? pulso(m, ACCION) : 0) : mira(j, borde, -1);
        return aca.length > 1 ? 0 : mira(j, antes.length ? borde + 1 : borde, antes.length ? -1 : 1);
      }
      if (!alla) return hacia(j, 126 * T - aca.indexOf(j) * 14);
      const espera = borde - aca.indexOf(j) * 14;
      if (antes.length || lejos.length) return hacia(j, espera, 2);
      // El primero lanza a uno a la isla vacía; después espera que lo lleven.
      if (j === aca[0] && aca.length > 1 && !en((n) => n === k + 1).length && !m.jugadores.some((q) => q.tiro)) return mirando(-1, borde) ? (quieto(aca[1]) ? pulso(m, ACCION) : 0) : mira(j, borde, -1);
      return hacia(j, espera, 2);
    };
    return [{ bot: verde(cadena), hasta: (m) => m.jugadores.every((j) => !j.en && j.piso && j.x > 115 * T - 12) }, { bot: verde(avanzar), hasta: fin.hasta }];
  })(),
  // El primero cruza con las botas, vuelve a dejarlas y se tira al pozo con el casco. Los demás cruzan de a uno y sueltan las botas en el aire.
  '193-el-casco-no-cruza': (() => {
    const cruzo = (j: Jugador) => j.posta >= 0, borde = 13 * T, enfrente = 15 * T;
    const salta = (j: Jugador, m: Mundo, s: 1 | -1) => (s > 0 ? DER : IZQ) | (j.piso && (s > 0 ? j.x + j.w > borde - 6 && j.x < borde : j.x < enfrente + 3) ? pulso(m, SALTAR) : 0);
    const botas = (m: Mundo) => m.poderes.find((p) => p.da === 'salto')!, casco = (m: Mundo) => m.poderes.find((p) => p.da === 'romper')!;
    return [
      { bot: (m, j, i) => (i ? 0 : m.poder(j) !== 'salto' ? pasar(m, j, botas(m).x) : cruzo(j) ? (j.x > enfrente - 12 || !j.piso ? salta(j, m, -1) : 0) : salta(j, m, 1)),
        hasta: (m) => cruzo(m.jugadores[0]) && m.jugadores[0].x < borde && m.jugadores[0].piso },
      { bot: (m, j, i) => {
        const pasaron = m.jugadores.filter((q) => q.x > enfrente - 12 && q.y + q.h <= 8 * T);
        // Del otro lado rompe el primero y los demás lo siguen en fila.
        if (pasaron.includes(j) && j.piso) return i && m.grietas.length ? hacia(j, 20 * T + 2 - 13 * i) : pasar(m, j, 29 * T - 13 * pasaron.filter((q) => q.x > j.x).length);
        if (!i) return m.poder(j) === 'salto' ? (j.x > 10 * T ? IZQ : pulso(m, BAJAR)) : m.poder(j) ? DER : pasar(m, j, casco(m).x);
        if (m.poder(j) === 'salto') return j.x > 13 * T + 4 && m.jugadores.some((q, k) => k > 0 && q !== j && !pasaron.includes(q)) ? DER | pulso(m, BAJAR) : salta(j, m, 1);
        if (!j.piso) return DER;
        const toca = m.jugadores.find((q, k) => k > 0 && !pasaron.includes(q) && !q.muerto && (q.piso || q.x < borde));
        return j !== toca || botas(m).de ? 0 : m.jugadores[0].x > 10 * T || m.jugadores[0].muerto ? pasar(m, j, botas(m).y > 12 * T ? 8 * T : botas(m).x) : 0;
      }, hasta: (m) => m.jugadores.every((j) => j.x > enfrente - 12 && j.piso && j.y < 8 * T) && !m.grietas.length },
      // Con las botas y un hombro se llega a la lámpara.
      conHombro(27 * T + 2, 3 * T, 33 * T, (m) => m.jugadores.find((q) => m.poder(q) === 'salto')!, (m) => m.jugadores[0]), alPortalConLampara, fin,
    ];
  })(),
  // Una caja queda adentro de la puerta mientras traen la otra: así salen las dos.
  '194-un-tuki-y-dos-cajas': (() => {
    const caja = (m: Mundo, k: number) => m.bloques[k];
    /** Lleva la caja `k` hasta `x`, saltando lo que haya en el camino. */
    const lleva = (k: number, x: number): Etapa => ({
      bot: (m, j) => {
        const b = caja(m, k), otra = caja(m, 1 - k), s = j.x + j.w > b.x + (j.y + j.h > b.y ? 1 : -3) ? -1 : 1, d = (otra.x - j.x) * s;
        const tapa = (c: { x: number; w: number }) => j.piso && (s > 0 ? c.x >= j.x + j.w - 1 && c.x - j.x - j.w < 4 : c.x + c.w <= j.x + 1 && j.x - c.x - c.w < 4);
        return (s > 0 ? DER : IZQ) | (s > 0 && d > 0 && tapa(otra) && otra.x < b.x || s < 0 && (tapa(b) || tapa(otra)) ? pulso(m, SALTAR) : 0);
      }, hasta: (m) => caja(m, k).x >= x });
    return [lleva(1, 12.5 * T), lleva(0, 9 * T - 6), lleva(1, 17 * T - 8), lleva(0, 14 * T + 4), lleva(1, 25 * T), lleva(0, 21 * T - 8), fin];
  })(),
  // El que sostiene el botón mientras cruzan los demás es el que va por abajo, y trae la lámpara.
  '195-barra-corta-camino-largo': (() => {
    const pies = (j: Jugador) => j.y + j.h, llego = (j: Jugador) => j.x >= 30 * T - 4 && pies(j) <= 4 * T;
    const lugar = (i: number) => 14 * T + 2 + 13 * (i - 1);
    const listos = (m: Mundo) => m.jugadores.every((j, i) => !i || Math.abs(j.x - lugar(i)) < 3);
    const cabeza = (m: Mundo, j: Jugador) => m.jugadores.indexOf(j) - 1;
    return [
      { bot: (m, j, i) => (i ? hacia(j, lugar(i)) : hacia(j, listos(m) ? 22 : 34)), hasta: (m) => listos(m) && m.jugadores[0].x < 26 },
      { bot: (m, j, i) => (i && m.plataformas[0].x >= 24 * T - 1 ? hacia(j, 39 * T - 13 * (m.jugadores.length - 1 - cabeza(m, j))) : 0), hasta: (m) => m.jugadores.every((j, i) => !i || llego(j)) },
      { bot: (m, j, i) => {
        if (i) return j.id === m.farol.de ? pasar(m, j, m.portal.x + 2) : hacia(j, 39 * T - 13 * (m.jugadores.length - 1 - cabeza(m, j)));
        if (pies(j) <= 4 * T) return j.x < 25 * T ? DER : m.farol.de === j.id ? pasar(m, j, m.portal.x + 2) : 0;
        if (pies(j) <= 7 * T && j.x < 31 * T) return IZQ;
        return j.x < 32 * T + 4 ? DER : j.piso ? pulso(m, SALTAR) : 0;
      }, hasta: (m) => m.abierto }, fin,
    ];
  })(),
  // Uno guarda al que tiene al lado y recién ahí se achica: del otro lado sale alguien de tamaño normal, que empuja.
  '196-alguien-que-empuje': (() => {
    const pares = (m: Mundo) => Math.ceil(m.jugadores.length / 4), n = (m: Mundo) => m.jugadores.length;
    /** Qué lugar ocupa contando desde adelante: 0 el que va guardado en el primer par, 1 quien lo lleva, y así. */
    const orden = (m: Mundo, i: number) => n(m) - 1 - i;
    const cayo = (m: Mundo) => m.bloques[0].y > 10 * T, adentro = (j: Jugador) => j.x > 15 * T - 4;
    return [
      { bot: (m, j, i) => {
        const k = orden(m, i), par = k >> 1;
        if (par >= pares(m)) return 0;
        const lista = m.jugadores[n(m) - 1 - 2 * par];
        if (k % 2) return lista.en === j.id ? (j.x < (18.6 - par * 2.1) * T ? DER : 0) : adentro(j) ? DER : pulso(m, ACCION);
        if (j.en) return m.jugadores.find((q) => q.id === j.en)!.x > (18.6 - par * 2.1) * T - 2 ? pulso(m, BAJAR) : 0;
        return adentro(j) ? (j.piso ? DER : hacia(j, (19.1 - par * 1.5) * T)) : 0;
      }, hasta: cayo },
      { bot: (m, j, i) => {
        if (j.x + j.w > 24 * T - 4 && j.x < 24 * T && j.piso) return DER | pulso(m, SALTAR);
        const frente = m.jugadores.some((q) => q !== j && q.x > j.x && q.x - j.x < 15);
        return j.x > 36 * T - 13 * orden(m, i) || frente && j.x < 24 * T ? 0 : ir(m, j, 1);
      }, hasta: (m) => m.jugadores.every((j) => j.x > 29 * T && j.piso) },
      conHombro(34 * T, 8 * T, 32 * T - 6, (m) => m.jugadores[n(m) - 2], (m) => m.jugadores[n(m) - 1]), alPortalConLampara, fin,
    ];
  })(),
};
export default planes;
