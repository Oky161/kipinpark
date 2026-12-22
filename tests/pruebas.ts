// Prueba la física y completa cada nivel con bots para 2, 3, 5 y 8 jugadores.
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import http from 'http';
import { LIMITES, WebSocket, montarRelevo } from '../game/servidor/relevo';
import { escuchar } from '../game/src/cliente/oido';
import { NOVEDADES } from '../game/src/cliente/novedades';
import { abierto, siguiente } from '../game/src/cliente/progreso';
import { Reproductor } from '../game/src/cliente/reproductor';
import { ColaTeclas } from '../game/src/red/cola';
import { Anfitrion, Canal, Lector, Sala, leerPaquete, codigoPegado, leerSala, limpiarCodigo, rechazo } from '../game/src/red/sala';
import { OTRA_VERSION, VERSION, VERSION_PUBLICA } from '../game/src/red/version';
import { Pieza, celdas } from '../game/src/sim/encastre';
import { Huella, anotar, comprobar, rotos } from './huella';
import { Mundo, Nivel, Jugador, validar as validarNivel, escalar, mando, SOLIDOS, T, IZQ, DER, SALTAR, ENTRAR, parte } from '../game/src/sim/mundo';

const dir = path.join(__dirname, '../../levels');
const niveles: Nivel[] = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'orden.json').sort()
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
  const salta = m.bloques.some(choca) || m.ladrillos.some(choca) || m.canones.some(choca) || firme(frente) || espina || pozo || tiro
    || m.prohibidos.some((p) => p.x > j.x === s > 0 && Math.abs(p.x - j.x) < 22 && p.y < pies && p.y > j.y)
    || (m.farol.de < 0 && junta(m.farol)) || m.semillas.some(junta);
  const cargado = m.jugadores.some((q) => !q.dentro && q.y + q.h === j.y && q.x < j.x + j.w && j.x < q.x + q.w);
  // Un compañero en el aire justo encima cortaría el salto.
  const techo = m.jugadores.some((q) => q !== j && !q.dentro && !q.muerto && !q.piso && q.y < j.y && q.y > j.y - 4 * T && Math.abs(q.x - j.x) < 20);
  if ((cargado || techo) && (espina || pozo)) return 0;
  return (s > 0 ? DER : IZQ) | (salta ? pulso(m, SALTAR) : 0);
};

/** Va a la derecha y, con el portal abierto, vuelve hasta él y entra. */
const avanzar: Bot = (m, j) => {
  if (j.dentro) return 0;
  if (m.abierto) {
    const d = m.portal.x + 2 - j.x;
    if (Math.abs(d) < 8) return pulso(m, ENTRAR);
    if (d < 0) return ir(m, j, -1);
  }
  // Portal atrás: los que no llevan el farol pasan primero para no taparlo.
  if (!m.abierto && m.farol.de >= 0 && !m.semillas.length && m.portal.x < m.jugadores.find((q) => q.id === m.farol.de)!.x) {
    if (m.farol.de === j.id) return m.jugadores.every((q) => q === j || q.x < m.portal.x) ? ir(m, j, -1) : 0;
    const detras = m.jugadores.filter((q) => q.id !== m.farol.de && q.x > j.x).length;
    return j.x > m.portal.x - 20 - detras * 13 ? ir(m, j, -1) : 0;
  }
  // La lámpara quedó atrás de todos: vuelve el más cercano.
  if (m.farol.de < 0 && !m.semillas.length && m.jugadores.every((q) => q.x > m.farol.x + 2)) return j === [...m.jugadores].sort((a, b) => a.x - b.x)[0] ? ir(m, j, -1) : 0;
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
  // Si va a caer pegado, pero no encima, se aparta.
  if (!j.piso) return j.vy > 2 && Math.abs(d) > 15 && Math.abs(d) < 32 ? hacia(j, j.x - d) : hacia(j, b.x);
  // Espera del otro lado del escalón hasta que el bicho se aleje.
  const escalon = m.nivel.mapa[Math.floor((j.y + 12) / T)][Math.floor((d > 0 ? j.x + j.w + 4 : j.x - 5) / T)] === '#';
  if (escalon && Math.abs(d) < 5 * T) return 0;
  if (Math.abs(d) < 32) return pulso(m, SALTAR) | hacia(j, b.x);
  // Si viene hacia acá, conviene esperarlo quieto.
  return Math.abs(d) < 4 * T && b.dir * d < 0 ? 0 : ir(m, j, d > 0 ? 1 : -1);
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

const lleva = (m: Mundo, j: Jugador) => m.jugadores.some((q) => !q.dentro && q.y + q.h === j.y && q.x < j.x + j.w && j.x < q.x + q.w);
/** Pasa de a uno sobre el bicho del pozo que empieza en el escalón `c` y termina en `fin`; con `rebota`, usándolo de resorte. */
const saltarBicho = (c: number, fin: number, rebota: boolean): Bot => (m, j, i) => {
  if (j.x >= fin * T) return j.x < (fin + 0.3) * T + i * 13 ? DER : 0;
  if (m.jugadores.some((q) => q !== j && q.x > (c - 1) * T && q.x < fin * T)
    || j !== [...m.jugadores].filter((q) => q.x < c * T + 1).sort((a, b) => b.x - a.x - (lleva(m, b) ? 500 : 0) + (lleva(m, a) ? 500 : 0))[0] && j.x < c * T + 1) return 0;
  const b = m.bichos.find((q) => q.x > c * T && q.x < fin * T)!, d = b.x - j.x;
  if (j.x < c * T + 1) return ir(m, j, 1);
  if (j.x < (c + 1) * T && j.piso) return d > 22 && d < 36 && b.dir < 0 && m.tick % 2 ? SALTAR | DER : 0;
  if (!rebota) return ir(m, j, 1);
  return SALTAR | ((j.vy < 0 && j.y < 9 * T && j.x > (fin - 2.6) * T) || j.y < 7 * T - 10 && j.x > (fin - 2) * T ? DER : hacia(j, b.x));
};
/** El dueño de la caja pasa por encima de los demás y la empuja; el resto espera. */
const empujaSolo = (m: Mundo, j: Jugador, dueno: number, desde: number) =>
  (j.id !== dueno ? 0 : j.x < desde * T ? ir(m, j, 1) | (m.jugadores.some((q) => q !== j && q.x > j.x && q.x - j.x < 16) ? pulso(m, SALTAR) : 0) : DER);
/** Semillas altas: el último hace de escalón en `c` y el anterior salta desde arriba. */
const escalon = (c: number): Etapa[] => [
  { bot: (m, j, i) => (i === m.jugadores.length - 1 ? llegar(m, j, c * T + 2) : 0), hasta: (m) => { const j = m.jugadores[m.jugadores.length - 1]; return j.piso && Math.abs(j.x - c * T - 2) < 3; } },
  { bot: (m, j, i) => {
    if (i !== m.jugadores.length - 2) return 0;
    const d = c * T + 2 - j.x;
    return d > 24 ? ir(m, j, 1) : hacia(j, c * T + 2) | pulso(m, SALTAR);
  }, hasta: (m) => !m.semillas.some((q) => Math.abs(q.x - c * T) < T) }];
/** Frena antes de un rayo prendido o por prenderse. */
const rayos = (b: Bot): Bot => (m, j, i) => {
  const r = m.rayos.find((q) => q.x >= j.x + j.w && q.x - j.x - j.w < 8);
  if (r && (r.canal ? r.e === 2 : m.tick % (r.prendido + r.apagado) > r.apagado - 34)) return 0;
  return b(m, j, i);
};
/** Todos suben por la corriente de aire: uno sostiene el botón de abajo en `b` y otro el de arriba en `c`. */
const ventilador = (b: number, c: number, borde: number): Etapa[] => [
  { bot: (m, j, i) => (i ? (j.x < (c - 1) * T + i * 13 ? ir(m, j, 1) : 0) : llegar(m, j, b * T + 4)),
    hasta: (m) => m.jugadores.slice(1).every((j) => j.piso && j.x > borde * T) && m.jugadores.slice(1).some((j) => Math.abs(j.x - c * T - 6) < 14) },
  { bot: (_m, _j, i) => (i ? 0 : DER), hasta: (m) => m.jugadores[0].piso && m.jugadores[0].x > borde * T }];
/** Regla `mano`: el de más a la derecha de este lado lanza a los demás; uno del otro lado lo trae. */
const lanzar = (orilla: number, otra: number): Etapa => ({
  bot: (m, j) => {
    if (j.en) return j.x > otra * T ? pulso(m, SALTAR) : 0;
    if (j.x > otra * T - 12) {
      const falta = m.jugadores.filter((q) => q.x < otra * T - 12 || q.en);
      const primero = [...m.jugadores].filter((q) => q.x > otra * T - 12 && !q.en).sort((a, b) => a.x - b.x)[0];
      if (falta.length === 1 && j === primero && !falta[0].en && falta[0].piso) return j.x > otra * T + 6 ? IZQ : j.dir > 0 ? IZQ : pulso(m, ENTRAR);
      return j.x < (otra + 3) * T + j.id * 13 ? DER : 0;
    }
    const aca = m.jugadores.filter((q) => q.x < otra * T - 12 && q.piso && !q.en).sort((a, b) => b.x - a.x);
    if (j !== aca[0]) return aca[0] && j.x < aca[0].x - 16 ? DER : 0;
    if (j.x < orilla * T - (j.dir < 0 ? 40 : 24)) return DER;
    const lleva = m.jugadores.some((q) => q.en === j.id);
    if (lleva) return j.dir < 0 ? DER : m.jugadores.some((q) => q.x > orilla * T && q.x < (otra + 2) * T) ? 0 : pulso(m, ENTRAR);
    if (aca.length < 2 && !m.jugadores.some((q) => !q.piso && q.x < otra * T)) return j.dir < 0 ? DER : 0;
    return j.dir > 0 ? IZQ : pulso(m, ENTRAR);
  }, hasta: (m) => m.jugadores.every((j) => !j.en && j.piso && j.x > otra * T - 12) });

/** Patea la pelota `q` hacia `s`: primero se pone del otro lado. */
const patear = (m: Mundo, j: Jugador, q: { x: number; w: number; vy: number }, s: 1 | -1): number => {
  const d = (q.x + q.w / 2 - j.x - j.w / 2) * s;
  if (d > 0) return ir(m, j, s);
  // Está del lado equivocado: la pasa por arriba.
  return ir(m, j, s > 0 ? -1 : 1) | (Math.abs(d) < 34 ? pulso(m, SALTAR) : 0);
};

/** Va hasta `x` pasando por encima de los compañeros que tenga adelante. */
const pasar = (m: Mundo, j: Jugador, x: number): number => {
  if (Math.abs(j.x - x) <= 1) return 0;
  const s = j.x < x ? 1 : -1, tapa = m.jugadores.some((q) => q !== j && !q.dentro && !q.muerto && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 17 && q.y < j.y + j.h && j.y < q.y + q.h);
  return ir(m, j, s) | (tapa ? pulso(m, SALTAR) : 0);
};
/** Quien quedó parado sobre un compañero se baja. */
const bajarse = (m: Mundo, j: Jugador) => (m.jugadores.some((q) => q !== j && !q.dentro && !q.muerto && j.y + j.h === q.y && j.x < q.x + q.w && q.x < j.x + j.w) ? IZQ : 0);
/** Por la izquierda de cada semilla propia: el dueño salta debajo y, si está alta, otro le hace de escalón. */
const propias = (alta: (y: number) => boolean, hasta: number): Etapa => ({
  bot: (m, j) => {
    const s = [...m.semillas].sort((a, b) => a.x - b.x)[0], dueno = m.jugadores.find((q) => q.id === s.de)!;
    if (j.muerto || dueno.muerto) return 0;
    const x = s.x - 2, sube = alta(s.y) ? m.jugadores.filter((q) => q !== dueno).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] : undefined;
    // Los demás hacen lugar atrás.
    if (j !== dueno && j !== sube) return j.x > x - 40 && j.x < x + 40 && j.piso ? pasar(m, j, x - 60) : bajarse(m, j);
    if (j === sube) return pasar(m, j, x);
    if (sube && !(sube.piso && Math.abs(sube.x - x) < 3)) return Math.abs(j.x - x) < 24 ? hacia(j, j.x < x ? x - 40 : x + 40) : 0;
    const d = x - j.x;
    return Math.abs(d) > 26 ? pasar(m, j, x) : hacia(j, x) | pulso(m, SALTAR);
  }, hasta: (m) => !m.semillas.some((s) => s.x < hasta * T) });

const tiene = (m: Mundo, da: string) => m.jugadores.filter((j) => m.poder(j) === da);
/** Suelta lo que lleva si no es `sirve`. */
const dejar = (m: Mundo, j: Jugador, sirve: string[]) => (m.poder(j) && !sirve.includes(m.poder(j)!) ? pulso(m, ENTRAR) : 0);
/** En fila hasta `x`, el último del arreglo adelante. */
const filaEn = (m: Mundo, j: Jugador, i: number, x: number) => pasar(m, j, x - (m.jugadores.length - 1 - i) * 13);
/** Se sube encima de `abajo`, que espera quieto. */
const montar = (m: Mundo, j: Jugador, abajo: Jugador): number => {
  if (j.vy > 0 && j.y + j.h <= abajo.y) return hacia(j, abajo.x);
  return Math.abs(abajo.x - j.x) > 26 ? pasar(m, j, abajo.x) : hacia(j, abajo.x) | pulso(m, SALTAR);
};
const encima = (j: Jugador, abajo: Jugador) => j.piso && j.y + j.h === abajo.y && Math.abs(j.x - abajo.x) < 12;
/** Quien lleva las alas cruza el pozo que empieza en `c` con otro encima, y los dos pisan el botón de `b`. */
const cruzarCon = (c: number, b: number): Bot => (m, j) => {
  const abajo = tiene(m, 'planear').sort((p, q) => q.x - p.x || p.id - q.id)[0], x = (c - 1.6) * T;
  const sube = m.jugadores.filter((q) => q !== abajo).sort((p, q) => q.id - p.id)[0];
  if (j.muerto) return 0;
  if (j === abajo) {
    if (!j.piso && j.x < (c - 0.7) * T) return 0;
    if (j.x > (b - 2) * T && j.piso) return hacia(j, lugar(b, 1));
    if (!j.piso || j.x > (c + 3) * T) return DER | SALTAR;
    if (j.x < x - 2 || !encima(sube, j) && j.x < x + 6) return j.x > x + 2 ? hacia(j, x) : pasar(m, j, x);
    return j.x > (c - 0.6) * T ? DER | pulso(m, SALTAR) : DER;
  }
  if (j !== sube) return j.x > (c - 5) * T ? pasar(m, j, (c - 5.5) * T) : bajarse(m, j);
  if (j.x > (c + 3) * T) return encima(j, abajo) && j.x < (b - 0.5) * T ? 0 : hacia(j, lugar(b, 0));
  if (encima(j, abajo)) return 0;
  return Math.abs(abajo.x - x) < 4 && abajo.piso ? montar(m, j, abajo) : 0;
};
/** Uno sostiene el botón de `h` y los demás empujan la caja. */
const empujar = (h: number): Bot => (m, j) => {
  const quien = m.jugadores.find((q) => m.poder(q) !== 'fuerza')!, b = m.bloques[0];
  if (j === quien) return pasar(m, j, h * T + 6);
  return j.x < (h + 2) * T ? pasar(m, j, (h + 2) * T + 4) || DER : j.y + j.h < 10 * T ? IZQ : DER;
};
/** Sube al vehículo, avanza y salta cuando está en alguno de los tramos; frena en `alto`. */
const manejar = (saltos: number[][], alto = 1e9): Bot => (m, j, i) => {
  const v = m.vehiculo!;
  if (v.muerto || j.muerto) return 0;
  if (j.auto <= 0) return v.x > j.x ? ir(m, j, 1) : IZQ;
  const frena = v.x + (v.vx * v.vx) / 0.24 >= alto;
  return parte(i, m.jugadores.length) & ((frena ? (v.vx > 0 ? IZQ : 0) : DER) | (saltos.some(([a, b]) => v.x > a && v.x < b) ? SALTAR : 0));
};
/** Salta con las ruedas de atrás en el borde de la casilla `c`: con la punta en el borde no alcanza para los pozos largos. */
const borde = (c: number) => [(c - 0.9) * T, c * T];
const bajen: Bot = (m, j) => (j.auto > 0 ? (m.vehiculo!.vx ? 0 : pulso(m, ENTRAR)) : avanzar(m, j, 0));

/** Con la tecla que da vuelta a todos: se juntan en fila hasta `x` y el primero gira al equipo hacia `s`. */
const junto = (x: number, s: 1 | -1): Etapa => ({ bot: (m, j) => {
  const fila = [...m.jugadores].sort((a, b) => a.x - b.x || a.id - b.id), i = fila.indexOf(j);
  const lugarDe = (k: number) => x - (m.jugadores.length - 1 - k) * 13;
  if (Math.abs(j.x - lugarDe(i)) > 2) return hacia(j, lugarDe(i));
  return !i && fila.every((q, k) => q.piso && Math.abs(q.x - lugarDe(k)) < 3) ? pulso(m, ENTRAR) : 0;
}, hasta: (m) => m.jugadores.every((j) => j.s === s && j.piso) });

/** Niveles de pruebas individuales: sale uno cuando los de adelante ya entraron. `antes`: a cuántos píxeles reacciona. */
type Solo = (m: Mundo, j: Jugador, antes?: number) => number;
/** `lejos`: casilla que tienen que haber pasado los de adelante; si no se pone, tienen que haber entrado. */
const deAUno = (solo: Solo, lejos = Infinity): Etapa[] => [{ bot: (m, j, i) => (m.jugadores.slice(i + 1).every((q) => q.dentro || q.x > lejos * T) ? solo(m, j) : 0), hasta: (m) => m.fase === 'victoria' }];
/** Entra al portal si ya está abierto y lo tiene delante. */
const llego = (m: Mundo, j: Jugador) => m.abierto && Math.abs(m.portal.x + 2 - j.x) < 8;

/** Nivel 56: de a uno. Salta apenas antes de cada botón prohibido o escalón, y entra al portal. */
const saltaCalaveras: Solo = (m, j, antes = 4) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return pulso(m, ENTRAR);
  const punta = j.x + j.w, cerca = (x: number) => x >= punta - 1 && x - punta <= antes;
  const muro = SOLIDOS.includes(m.nivel.mapa[Math.floor((j.y + j.h - 2) / T)][Math.floor((punta + 3) / T)]);
  return DER | (j.piso && (muro || m.prohibidos.some((p) => cerca(p.x))) ? SALTAR : 0);
};

/** Nivel 57: frena pegado a cada rayo hasta que le queda apagado lo que tarda en cruzarlo, más `antes`. */
const cruzaRayos: Solo = (m, j, antes = 4) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return pulso(m, ENTRAR);
  const r = m.rayos.filter((q) => q.x + 12 > j.x).sort((a, b) => a.x - b.x)[0];
  if (!r || r.x + 4 - j.x - j.w > 2 || j.x + j.w > r.x + 4) return DER;
  const t = m.tick % (r.prendido + r.apagado);
  return t > 1 && t < r.apagado - 16 - antes ? DER : 0;
};
/** Nivel 58: salta al borde del foso y, en el aire, se acomoda sobre el gomoso o el pilar que sigue. */
const rebota: Solo = (m, j, antes = 2) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return pulso(m, ENTRAR);
  const casilla = (k: number) => m.nivel.mapa[9][k], punta = Math.floor((j.x + j.w + antes) / T);
  if (j.piso) return DER | (casilla(punta) === '^' ? SALTAR : 0);
  const pilares = [...m.nivel.mapa[9]].flatMap((c, k, f) => (c === '#' && f[k - 1] === '^' && !m.bichos.some((q) => Math.abs(q.x - k * T) < T) ? [{ x: k * T + 2 }] : []));
  const b = [...m.bichos, ...pilares].filter((q) => q.x > j.x + (j.vy < 0 ? 14 : -10)).sort((p, q) => p.x - q.x)[0];
  const meta = b && b.x - j.x < 4 * T ? b.x : j.x + 99;
  return SALTAR | hacia(j, meta);
};
/** Nivel 59: camina sin parar y salta desde el borde de cada piso. */
const noFrena: Solo = (m, j, antes = 2) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return pulso(m, ENTRAR);
  if (!j.piso) return DER;
  const pies = j.y + j.h, sigue = (x: number) => m.pisos.some((p) => p.y === pies && x >= p.x && x < p.x + T) || SOLIDOS.includes(m.nivel.mapa[pies / T]?.[Math.floor(x / T)] ?? '.');
  return DER | (sigue(j.x + j.w + antes) ? 0 : SALTAR);
};
/** Nivel 60: como el 56, pero solo empieza lo que puede terminar en verde. */
const enVerde: Solo = (m, j) => {
  const s = m.reglas.semaforo!, t = m.tick % ((s.verde + s.rojo) * 60), queda = s.verde * 60 - t;
  if (j.dentro) return 0;
  if (llego(m, j)) return pulso(m, ENTRAR);
  if (queda <= 2) return 0;
  const cinta = (x: number) => '<>'.includes(m.nivel.mapa[10][Math.floor(x / T)]);
  // Antes de una cinta o de una calavera, espera si no llega a terminar.
  if (j.piso && !cinta(j.x + 6)) {
    if (cinta(j.x + j.w + 4) && queda < 170) return 0;
    if (m.prohibidos.some((p) => p.x > j.x && p.x - j.x - j.w < 8) && queda < 45) return 0;
  }
  return saltaCalaveras(m, j);
};
/** Nivel 61: gira antes de las espinas de la superficie por la que va. */
const gira: Solo = (m, j, antes = 14) => {
  if (j.dentro) return 0;
  if (llego(m, j)) return pulso(m, ENTRAR);
  const riesgo = m.espinas.some((e) => (e.y > 100) === j.s > 0 && e.x + e.w > j.x && e.x - j.x - j.w <= antes);
  const baja = m.portal.x - j.x < 3 * T;
  return DER | (j.piso && (riesgo || (baja && j.s < 0)) ? pulso(m, ENTRAR) : 0);
};

const planes: (Etapa[] | undefined)[] = [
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
      if (j.cuelga) return 0;
      // Al que cuelga se lo sube caminando hacia el otro lado.
      const caido = [atras, m.jugadores[i + 1]].find((q) => q && q.cuelga && !q.dentro);
      if (caido && j.piso) return caido.x > j.x ? IZQ : DER;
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
    { bot: (m, j, i) => (!m.bichos.length ? llegar(m, j, lugar(52, i)) : i < m.jugadores.length - 1 ? 0 : j.x > 34 * T ? cazar(m, j) : ir(m, j, 1)), hasta: (m) => m.compuertas[0].abierta }, fin],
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
  [{ bot: saltarBicho(13, 19, true), hasta: (m) => m.jugadores.every((j) => j.x > 19 * T) }, // 20
    { bot: (m, j, i) => (j.x < 28 * T && j.y < 8 * T ? ir(m, j, 1) : saltarBicho(33, 44, false)(m, j, i)), hasta: (m) => m.jugadores.every((j) => j.x > 44 * T) }, fin],
  [{ bot: (m, j) => empujaSolo(m, j, 1, 10), hasta: (m) => m.bloques[0].x === 18 * T }, // 21
    { bot: (m, j) => empujaSolo(m, j, 2, 28), hasta: (m) => m.compuertas[0].abierta }, fin],
  [...ventilador(10, 22, 19), fin], // 22
  [{ bot: (m, j, i) => (i < m.jugadores.length - 1 ? 0 : j.x < 38 * T ? ir(m, j, 1) : hacia(j, 39 * T + 2)), hasta: (m) => m.botones[0].activo && !m.tiros.length }, fin], // 23
  [{ bot: rayos((m, j, i) => (i ? (j.x < 42 * T + i * 13 ? ir(m, j, 1) : 0) : llegar(m, j, 33 * T + 6))), hasta: (m) => m.jugadores.slice(1).every((j) => j.x > 42 * T) }, // 24
    { bot: rayos((m, j, i) => (i ? (i === 1 ? hacia(j, 42 * T + 6) : 0) : m.jugadores[1].x < 43 * T ? DER : 0)), hasta: (m) => m.jugadores[0].x > 39 * T },
    { bot: rayos(avanzar), hasta: fin.hasta }],
  (() => { // 25: el que mira se queda atrás
    const mirar = (b: Bot): Bot => (m, j, i) => {
      const f = m.fantasmas[0], ultimo = m.jugadores.reduce((p, q) => (q.x < p.x ? q : p));
      return j === ultimo && j.x - f.x < 7 * T && f.x < j.x ? (j.dir > 0 ? IZQ : 0) : b(m, j, i);
    };
    return [
      { bot: (m: Mundo, j: Jugador, i: number) => (i ? DER : j.dir > 0 ? IZQ : 0), hasta: (m: Mundo) => m.bloques[0].x === 27 * T },
      { bot: (m: Mundo, j: Jugador, i: number) => (j.x < 38 * T + 2 + i * 13 ? ir(m, j, 1) : i ? 0 : j.dir > 0 ? IZQ : 0), hasta: (m: Mundo) => m.ascensores[0].y === m.ascensores[0].tope },
      { bot: mirar(avanzar), hasta: fin.hasta }];
  })(),
  [{ bot: (m, j) => (j.w === 7 && j.x > 26 * T && j.x < 28 * T && m.jugadores.some((q) => q !== j && q.x > j.x && (q.w === 7 || q.x < 31 * T)) ? 0 : j.w < 13 && j.x < 29 * T ? ir(m, j, 1) : DER), hasta: (m) => m.jugadores.every((j) => j.w === 20) }, // 26
    { bot: () => DER, hasta: (m) => m.bloques[0].x === 50 * T }, fin],
  [{ bot: (m, j) => { // 27: apunta al hueco de la próxima columna
    if (j.dentro) return 0;
    if (m.abierto || j.x > 76 * T) return avanzar(m, j, 0);
    const mapa = m.nivel.mapa, k = Math.floor((j.x - 4) / T);
    let c = k; while (c < k + 7 && mapa[0][c] !== '#') c++;
    let alto = m.farol.de < 0 && j.x < 51 * T && j.x > 46 * T ? 7 * T : 8 * T;
    if (mapa[0][c] === '#') { let y = 0; while (mapa[y][c] === '#') y++; alto = (y + 3.4) * T; }
    return DER | (j.y > alto - (j.id % 3) * 6 && j.vy > -0.5 ? pulso(m, SALTAR) : 0);
  }, hasta: fin.hasta }],
  [lanzar(18, 24), fin], // 28
  [{ bot: (m, j, i) => { // 29: sobre la cinta no hace falta caminar
    const abajo = m.nivel.mapa[Math.floor((j.y + 16) / T)]?.[Math.floor((j.x + 6) / T)];
    const espina = j.x > 43 * T && j.x < 46 * T;
    return abajo === '>' && !espina && !m.abierto ? 0 : j.x < 10 * T && m.jugadores[i + 1]?.x < j.x + 14 ? 0 : avanzar(m, j, i);
  }, hasta: fin.hasta }],
  [{ bot: (m, j, i) => { // 30: no arranca un salto ni pisa lo frágil si le queda poco turno
    const queda = 240 - m.tick % 240, k = Math.floor((j.x + j.w + 6) / T), c = m.nivel.mapa[10][k];
    return queda < 50 && j.piso && (c === '.' || c === '~') && m.nivel.mapa[10][Math.floor((j.x + 6) / T)] === '#' ? 0 : avanzar(m, j, i);
  }, hasta: fin.hasta }],
  [...escalon(31), fin], // 31
  [{ bot: (m, j, i) => { // 32: uno solo patea
    if (i !== m.jugadores.length - 1) return 0;
    const q = m.pelotas[0];
    if (!q) return 0;
    if (q.x < j.x) return q.x > j.x - 40 && q.vy === 0 ? pulso(m, SALTAR) | IZQ : ir(m, j, -1);
    return ir(m, j, 1);
  }, hasta: (m) => m.dianas[0].activo }, fin],
  [{ bot: (m, j, i) => (i < Math.floor(m.jugadores.length / 2) ? 0 : j.x < 11 * T ? ir(m, j, 1) : DER), hasta: (m) => m.compuertas[0].abierta }, fin], // 33
  [{ bot: rayos((m, j) => empujaSolo(m, j, 2, 15)), hasta: (m) => m.bloques[0].x === 24 * T }, // 34
    ...ventilador(38, 49, 46).map((e) => ({ ...e, bot: rayos(e.bot) })),
    { bot: (m, j, i) => (j.x < 56 * T ? ir(m, j, 1) : saltarBicho(61, 71, false)(m, j, i)), hasta: (m) => m.jugadores.every((j) => j.x > 71 * T) },
    { bot: (m, j, i) => (j.x < 74 * T + 2 + i * 13 ? ir(m, j, 1) : 0), hasta: (m) => m.ascensores[0].y === m.ascensores[0].tope }, fin],
  [{ bot: (m, j, i) => (i === m.jugadores.length - 1 ? patear(m, j, m.pelotas[0], 1) : 0), hasta: (m) => m.ladrillos.filter((l) => l.grupo === 'b').length < 2 }, // 35: uno solo patea
    { bot: (m, j, i) => (j.x < 18 * T + i * 13 ? ir(m, j, 1) : 0), hasta: (m) => m.jugadores.every((j) => j.x > 17 * T) },
    { bot: (m, j, i) => {
      const n = m.jugadores.length;
      const q = [...m.pelotas].sort((a, b) => b.x - a.x)[0], l = m.ladrillos.filter((x) => x.grupo === 'c').sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0];
      if (i < n - 2 || !l) return 0;
      // Uno patea y el otro espera abajo del ladrillo, para levantarla cuando le llega.
      return i === n - 1 ? patear(m, j, q, l.x + 3 > q.x ? 1 : -1) : hacia(j, l.x - 32 + (Math.floor(m.tick / 400) % 3) * 6);
    }, hasta: (m) => m.compuertas[0].abierta }, fin],
  [{ bot: (m, j, i) => { // 36: cada uno lleva la suya
    // Recién reaparecido, espera a tocar el piso.
    if (j.y < 5 * T) return 0;
    const q = m.pelotas.find((p) => p.x0 === (9 + 2 * i) * T + 3), e = q ? patear(m, j, q, 1) : j.x < 48 * T ? ir(m, j, 1) : 0;
    // Si otro le corta el paso, lo salta.
    const s = e & DER ? 1 : -1, tapa = m.jugadores.some((p) => p !== j && (p.x - j.x) * s > 0 && Math.abs(p.x - j.x) < 16 && Math.abs(p.y - j.y) < 12);
    // Si tarda, a veces primero la patea para atrás: si no, puede repetir para siempre la misma patada al pozo.
    if (q && e & IZQ && m.tick > 2400 && Math.floor(m.tick / 600) % 2) return IZQ;
    return e | (e && tapa && (Math.floor(m.tick / 30) + j.id) % 3 ? pulso(m, SALTAR) : 0);
  }, hasta: (m) => m.dianas[0].activo }, fin],
  , // 37: es un tablero, lo juega otro bot
  [{ bot: (m, j, i) => { // 38: suben de a uno por los pisos finos, apenas se apaga el rayo
    const pies = j.y + j.h, sigue = m.jugadores.slice(i + 1).every((q) => q.piso && q.y + q.h === 4 * T);
    if (j.x >= 17 * T - 8 && pies <= 4 * T) return hacia(j, 18 * T + 4 + i * 13);
    if (!sigue) return 0;
    if (j.piso && pies === 10 * T) return j.x < 13 * T ? DER : m.tick % 210 < 20 ? pulso(m, SALTAR) : 0;
    return pies <= 6 * T ? DER | pulso(m, SALTAR) : pulso(m, SALTAR);
  }, hasta: (m) => m.jugadores.every((j) => j.piso && j.y + j.h === 4 * T) && m.botones[0].activo },
    { bot: (m, j, i) => (!i ? hacia(j, 18 * T + 4) : m.jugadores[0].x > 18 * T ? hacia(j, 35 * T + i * 13) : 0), hasta: (m) => m.jugadores.slice(1).every((j) => j.x > 35 * T) && m.botones[1].activo },
    { bot: (_m, _j, i) => (i ? 0 : DER), hasta: (m) => m.jugadores[0].y > 7 * T }, fin],
  [propias((y) => y < 7 * T, 99), fin], // 39
  [ // 40
    { bot: (m, j, i) => { // cada uno el suyo, el de adelante el más lejano
      const n = m.jugadores.length;
      if (j.queda > 30 * 60) return j.x < 38 * T - (n - i) * 13 ? DER : 0;
      const x = (20 + 2 * i) * T;
      return Math.abs(j.x - x) < 24 && j.x > 18 * T ? hacia(j, x) | pulso(m, SALTAR) : ir(m, j, 1);
    }, hasta: (m) => m.jugadores.every((j) => j.queda > 20 * 60 && m.relojes.length <= 8 - m.jugadores.length) },
    // La mitad de atrás sostiene la pared; la de adelante pasa y la sostiene del otro lado.
    { bot: (m, j, i) => { const n = m.jugadores.length, a = Math.ceil(n / 2); return i < a ? hacia(j, lugar(40, i)) : m.compuertas[0].abierta || j.x < 44 * T ? hacia(j, lugar(52, i - a)) : 0; },
      hasta: (m) => m.botones[1].activo },
    { bot: (m, j, i) => { const a = Math.ceil(m.jugadores.length / 2); return i < a ? DER : hacia(j, lugar(52, i - a)); }, hasta: (m) => m.jugadores.every((j) => j.x > 48 * T) }, fin],
  [ // 41
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? pasar(m, j, 10 * T + 4) : m.botones[0].activo ? pasar(m, j, 29 * T - 6) : 0), hasta: (m) => m.botones[1].activo },
    { bot: (m, j) => (j.x < 44 * T - 20 ? ir(m, j, 1) : DER), hasta: (m) => m.bloques[0].x === 50 * T }, fin],
  [ // 42
    { bot: (m, j) => (j.x < 21 * T ? ir(m, j, 1) : 0), hasta: (m) => m.jugadores.every((j) => !j.muerto && j.piso && j.x > 18 * T) },
    { bot: (m, j, i) => { // el último lleva encima al anterior, que salta en lo más alto
      const n = m.jugadores.length, abajo = m.jugadores[n - 1], x = 30 * T;
      if (i === n - 1) return j.muerto || j.x > 33 * T ? 0 : lleva(m, j) ? DER : pasar(m, j, x);
      if (i !== n - 2 || j.muerto) return j.x > 26 * T && !j.muerto ? pasar(m, j, 25 * T) : bajarse(m, j);
      if (j.x > 42 * T) return hacia(j, 44 * T + 4);
      if (j.piso && j.y + j.h === abajo.y && Math.abs(j.x - abajo.x) < 12) return abajo.envion && abajo.vy > -1 ? pulso(m, SALTAR) : 0;
      if (!abajo.piso || Math.abs(abajo.x - x) > 2) return 0;
      if (j.vy > 0 && j.y + j.h <= abajo.y) return hacia(j, x);
      return Math.abs(x - j.x) > 26 ? pasar(m, j, x) : hacia(j, x) | pulso(m, SALTAR);
    }, hasta: (m) => m.botones[0].activo }, fin],
  [ // 43
    { bot: (m, j, i) => { // uno sostiene el botón mientras el dueño salta
      const s = [...m.semillas].sort((a, b) => a.x - b.x)[0], d = m.jugadores.find((q) => q.id === s.de)!;
      const q = m.jugadores.filter((p) => p !== d).sort((a, b) => Math.abs(a.x - 10.5 * T) - Math.abs(b.x - 10.5 * T))[0];
      if (j === q) return pasar(m, j, 10 * T + 8);
      if (j !== d) return j.x > 9 * T && j.x < 14 * T ? pasar(m, j, 15 * T) : 0;
      if (!m.botones[0].activo) return bajarse(m, j);
      return Math.abs(s.x - 2 - j.x) < 20 ? hacia(j, s.x - 2) | pulso(m, SALTAR) : pasar(m, j, s.x - 2);
    }, hasta: (m) => !m.semillas.some((s) => s.x < 28 * T) },
    { bot: (m, j, i) => { // cada uno su reloj
      if (j.queda > 50 * 60) return 0;
      const x = (30 + 2 * i) * T;
      return Math.abs(j.x - x) < 24 ? hacia(j, x) | pulso(m, SALTAR) : pasar(m, j, x);
    }, hasta: (m) => m.relojes.length <= 8 - m.jugadores.length },
    { bot: (m, j, i) => (j.x < 55 * T + i * 13 ? ir(m, j, 1) : 0), hasta: (m) => m.jugadores.every((j) => !j.muerto && j.piso && j.x > 53 * T - 8) },
    propias(() => false, 99),
    { bot: (m, j, i) => pasar(m, j, lugar(66, i)), hasta: (m) => m.compuertas[0].abierta }, fin],
  [ // 44
    { bot: (m, j, i) => { // las botas suben a la repisa
      const n = m.jugadores.length;
      if (i < n - 1) return 0;
      if (j.y < 6 * T) return hacia(j, 14 * T + 8);
      return j.x < 12 * T ? DER : j.piso ? pulso(m, SALTAR) : j.y + j.h <= 6 * T ? DER : 0;
    }, hasta: (m) => m.compuertas[0].abierta },
    { bot: (m, j, i) => dejar(m, j, ['fuerza']) | filaEn(m, j, i, 35 * T), hasta: (m) => tiene(m, 'fuerza').length > 0 && m.jugadores.every((j, i) => Math.abs(j.x - (35 * T - (m.jugadores.length - 1 - i) * 13)) < 3) },
    { bot: empujar(28), hasta: (m) => m.botones[2].activo }, fin],
  [ // 45
    { bot: (m, j, i) => (j.x < 21.5 * T - (m.jugadores.length - 1 - i) * 13 ? DER : 0), hasta: (m) => m.jugadores.every((j, i) => j.x >= 21.5 * T - (m.jugadores.length - 1 - i) * 13) },
    { bot: (m, j, i) => { // rompe el piso: primero hacia la derecha y después lo que quedó atrás
      if (i < m.jugadores.length - 1) return 0;
      const quedan = m.grietas.filter((g) => g.y === 10 * T);
      if (j.y < 10 * T) return j.x < 25 * T ? DER | (j.x > 23 * T ? pulso(m, SALTAR) : 0) : pulso(m, SALTAR);
      // Se pone al lado del bloque y le pega de costado, saltando.
      const g = quedan[0], lado = g.x > j.x + 6 ? 1 : -1, x = lado > 0 ? g.x - j.w - 3 : g.x + T + 3;
      if (!j.piso) return j.y + j.h < 11 * T ? (lado > 0 ? DER : IZQ) : 0;
      return Math.abs(j.x - x) < 3 ? pulso(m, SALTAR) : hacia(j, x);
    }, hasta: (m) => !m.grietas.some((g) => g.y === 10 * T) },
    { bot: (m, j, i) => pasar(m, j, lugar(24, i)), hasta: (m) => m.compuertas[0].abierta },
    { bot: (m, j, i) => { // el del casco rompe la ventana desde los hombros de otro
      const n = m.jugadores.length, abajo = m.jugadores[n - 2];
      if (i === n - 2) return pasar(m, j, 42 * T - 13);
      if (i < n - 2) return j.x > 37 * T ? pasar(m, j, 36.5 * T) : filaEn(m, j, i, 38 * T);
      if (j.x > 41.6 * T && j.y < 8 * T) return DER;
      if (j.x > 43 * T) return hacia(j, 48 * T + 8);
      if (j.y + j.h <= 7 * T + 2) return DER;
      if (encima(j, abajo) || (!j.piso && j.x > 40.5 * T && j.y + j.h < abajo.y)) return j.y + j.h <= abajo.y - 34 ? DER : j.piso ? pulso(m, SALTAR) : hacia(j, 42 * T - 13);
      return Math.abs(abajo.x - (42 * T - 13)) < 2 && abajo.piso ? montar(m, j, abajo) : j.x < 36 * T ? ir(m, j, 1) : 0;
    }, hasta: (m) => m.compuertas[1].abierta }, fin],
  [ // 46
    { bot: (m, j, i) => filaEn(m, j, i, 14 * T), hasta: (m) => tiene(m, 'planear').length > 0 && m.jugadores[m.jugadores.length - 1].x > 13.5 * T },
    { bot: cruzarCon(16, 24), hasta: (m) => m.botones[0].activo },
    { bot: (m, j, i) => (j.x < 31 * T - (m.jugadores.length - 1 - i) * 13 ? pasar(m, j, 31 * T - (m.jugadores.length - 1 - i) * 13) : 0), hasta: (m) => m.jugadores.every((j, i) => j.piso && j.x > 22 * T) },
    { bot: (m, j) => { // planea desde lo alto y prende el puente para los demás
      const a = tiene(m, 'planear').sort((p, q) => q.x - p.x)[0];
      if (j !== a) return 0;
      if (j.x < 42 * T) return pasar(m, j, 42.5 * T);
      return j.x > 57 * T && j.piso ? hacia(j, 58 * T + 6) : DER | (j.piso ? (j.x > 43.3 * T ? pulso(m, SALTAR) : 0) : SALTAR);
    }, hasta: (m) => m.botones[1].activo }, fin],
  [ // 47
    { bot: (m, j, i) => { // las botas sostienen la pared desde arriba y el casco pasa
      const n = m.jugadores.length, casco = n > 4 ? n - 3 : n - 2;
      if (i === n - 1) {
        if (j.y < 6 * T) return hacia(j, 16 * T + 8);
        return j.x < 14 * T - 2 ? DER : j.piso ? pulso(m, SALTAR) : j.y + j.h <= 6 * T ? DER : 0;
      }
      if (!m.botones[0].activo) return 0;
      if (i === casco) return n > 4 && !m.jugadores[n - 2].piso ? 0 : n > 4 && m.jugadores[n - 2].x < 23 * T - 4 ? 0 : j.x < 24 * T ? pasar(m, j, 24.2 * T) : j.x < 31 * T + 6 ? DER : 0;
      return i === n - 2 ? pasar(m, j, 23 * T) : 0;
    }, hasta: (m) => m.botones[1].activo },
    { bot: (m, j, i) => (j.piso ? dejar(m, j, ['fuerza', 'planear']) : 0) | filaEn(m, j, i, 47 * T), hasta: (m) => tiene(m, 'fuerza').length > 0 && m.jugadores.every((j, i) => !['salto', 'romper'].includes(m.poder(j)!) && Math.abs(j.x - (47 * T - (m.jugadores.length - 1 - i) * 13)) < 3) },
    { bot: empujar(40), hasta: (m) => m.botones[3].activo },
    { bot: (m, j, i) => filaEn(m, j, i, 71 * T), hasta: (m) => tiene(m, 'planear').length > 0 && m.jugadores.every((j, i) => Math.abs(j.x - (71 * T - (m.jugadores.length - 1 - i) * 13)) < 3) },
    { bot: cruzarCon(73, 81), hasta: (m) => m.botones[4].activo }, fin],
  [ // 48
    { bot: manejar([borde(32), [52 * T - 48 - 50, 52 * T - 48 - 36], borde(70)]), hasta: (m) => m.vehiculo!.x === 81 * T && !m.vehiculo!.vx },
    { bot: bajen, hasta: (m) => m.fase === 'victoria' }],
  [ // 49
    { bot: manejar([], 23.5 * T), hasta: (m) => m.vehiculo!.x > 22 * T && !m.vehiculo!.vx && m.tick % 210 === 0 },
    { bot: manejar([borde(37)], 48 * T), hasta: (m) => m.vehiculo!.x > 45 * T && !m.vehiculo!.vx },
    { bot: (m, j, i) => { // dos abren la pared: uno desde los hombros del otro
      if (j.auto > 0) return i > 1 ? 0 : pulso(m, ENTRAR);
      const [abajo, sube] = m.jugadores;
      if (i > 1) return 0;
      if (j === abajo) return pasar(m, j, 53 * T - 13);
      if (j.y < 7 * T) return hacia(j, 54 * T + 8);
      if (encima(j, abajo) || (!j.piso && j.x > 51 * T && j.y + j.h < abajo.y)) return j.y + j.h <= 7 * T ? DER : j.piso ? pulso(m, SALTAR) : hacia(j, 53 * T - 13);
      return Math.abs(abajo.x - (53 * T - 13)) < 2 && abajo.piso ? montar(m, j, abajo) : 0;
    }, hasta: (m) => m.compuertas[0].abierta },
    { bot: manejar([borde(79), borde(97), [112 * T - 48 - 50, 112 * T - 48 - 36]]), hasta: (m) => m.vehiculo!.x === 119 * T && !m.vehiculo!.vx },
    { bot: bajen, hasta: (m) => m.fase === 'victoria' }],
  [ // 50
    { bot: (_m, j) => (j.x < 40 * T ? DER : 0), hasta: (m) => m.botones[0].activo },
    { bot: () => DER, hasta: (m) => m.botones[1].activo }, fin],
  [ // 51
    { bot: (m, j, i) => { // el último hace pie contra el hielo y el anterior salta apoyado en él
      const n = m.jugadores.length, pie = m.jugadores[n - 1];
      if (j === pie) return j.x < 16 * T - 12 ? DER : 0;
      if (i !== n - 2) return 0;
      if (j.y + j.h <= 8 * T && j.x > 17 * T) return hacia(j, 20 * T + 8);
      if (pie.x < 16 * T - 12) return 0;
      return j.x < 15 * T ? ir(m, j, 1) | (j.x > 13.5 * T ? pulso(m, SALTAR) : 0) : DER | pulso(m, SALTAR);
    }, hasta: (m) => m.botones[0].activo },
    { bot: (m, j, i) => { // los demás suben por el puente
      if (!m.puentes[0].firme) return j.x < 18 * T && j.x > 11 * T ? IZQ : 0;
      const x = 32 * T - i * 12;
      if (j.y + j.h <= 8 * T + 1 || j.x > 18 * T) return hacia(j, x) | ((j.x > 15 * T && j.x < 18 * T) || (j.x > 22 * T && j.x < 25 * T) ? pulso(m, SALTAR) : 0);
      return !j.piso ? 0 : j.x > 12 * T + 3 ? IZQ : j.x > 11.5 * T ? pulso(m, SALTAR) : DER;
    }, hasta: (m) => m.jugadores.every((j) => j.x > 25 * T && j.piso) },
    { bot: () => DER, hasta: (m) => m.botones[1].activo }, fin],
  [ // 52
    { bot: (m, j, i) => (i ? !m.botones[1].activo ? 0 : j.x < 13 * T ? pasar(m, j, 15 * T) : j.s < 0 || j.x < 31 * T ? DER : hacia(j, 33 * T + 8) : pasar(m, j, 11 * T + 8)), hasta: (m) => m.botones[2].activo },
    { bot: (_m, j) => (j.x < 72 * T ? DER : 0), hasta: (m) => m.botones[0].activo }, fin],
  [ // 53
    { bot: (_m, j) => (j.x < 27 * T ? DER : 0), hasta: (m) => m.jugadores.every((j) => j.x > 25 * T && j.piso && j.s > 0) },
    { bot: (m, j, i) => { // el último va por el techo
      const n = m.jugadores.length;
      if (i < n - 1) return bajarse(m, j);
      return j.s < 0 ? hacia(j, 48 * T + 8) : Math.abs(j.x - 34 * T - 2) < 24 ? hacia(j, 34 * T + 2) | pulso(m, SALTAR) : pasar(m, j, 34 * T + 2);
    }, hasta: (m) => m.botones[0].activo },
    { bot: (m, _j, i) => (i < m.jugadores.length - 1 ? DER : 0), hasta: (m) => m.jugadores.slice(0, -1).every((j) => j.x > 53 * T) },
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? DER : i ? (j.x < 60 * T ? DER : 0) : hacia(j, 57 * T + 8)), hasta: (m) => m.jugadores[m.jugadores.length - 1].x > 60 * T }, fin],
  [ // 54
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? hacia(j, 25 * T + 8) : 0), hasta: (m) => m.botones[0].activo },
    { bot: (m, j) => (m.poder(j) ? hacia(j, 40 * T + 8) : j.x < 30 * T ? DER : 0), hasta: (m) => m.puentes[0].firme },
    { bot: (m, j, i) => (m.poder(j) ? hacia(j, 40 * T + 8) : hacia(j, 52 * T - (m.jugadores.length - 1 - i) * 13)), hasta: (m) => m.botones[2].activo && m.jugadores.every((j) => m.poder(j) || j.x > 46 * T - 8) },
    { bot: (m, j) => (!m.poder(j) ? avanzar(m, j, 0) : j.x > 56 * T ? pulso(m, ENTRAR) : DER), hasta: (m) => !m.jugadores.some((j) => m.poder(j)) }, fin],
  [ // 55
    junto(11 * T, -1), junto(25 * T, 1), junto(34 * T + 2, -1), junto(48 * T + 2, 1), junto(65 * T, -1),
    { bot: (m, j, i) => { // del techo se cuelga uno y el otro pasa el escalón desde él
      const n = m.jugadores.length, pie = m.jugadores[n - 1], x = 68 * T - 12;
      if (j === pie) return hacia(j, x, 0);
      if (i !== n - 2 || pie.x !== x) return 0;
      if (j.y >= 4 * T - 1 || j.x > x + 12) return hacia(j, 77 * T + 8);
      return j.x < x - 14 ? DER : (j.y > pie.y + 12 ? hacia(j, x) : 0) | pulso(m, SALTAR);
    }, hasta: (m) => m.botones[0].activo },
    junto(84 * T, 1), fin],
  deAUno(saltaCalaveras), // 56
  deAUno(cruzaRayos), // 57
  deAUno(rebota), // 58
  deAUno(noFrena), // 59
  deAUno(enVerde, 40), // 60
  deAUno(gira), // 61
];

/** Lo que ve un invitado: la foto tiene que sobrevivir el viaje por la red en cualquier momento de la partida. */
const viaja = (m: Mundo) => assert(leerPaquete(JSON.parse(JSON.stringify({ k: 'foto', f: m.foto() })), 5), `foto inválida en el tick ${m.tick}`);
let fallas = 0, van = 0, anotados = new Huella();
/** `npm test -- 44-botas` corre solo lo que tenga ese texto; `--parte=2/4`, la segunda de cuatro partes. */
const pedidos = process.argv.slice(2).filter((a) => !a.startsWith('--')), [parteDe, partes] = (process.argv.find((a) => a.startsWith('--parte='))?.slice(8) ?? '1/1').split('/').map(Number);
const toca = (nombre: string) => (!pedidos.length || pedidos.some((p) => nombre.includes(p))) && van++ % partes === parteDe - 1;
/** Todo lo que revisan las pruebas de `validar` queda también en una huella. */
const validar = (n: Nivel): string[] => { const e = validarNivel(n); anotados.sumar(e); return e; };
const modo = (id: string, n: number, azar = 7) => new Mundo(niveles.find((x) => x.id.startsWith(id))!, Array.from({ length: n }, (_, i) => i + 1), azar);
const prueba = (nombre: string, f: () => string | void) => {
  if (!toca(nombre)) return;
  anotados = new Huella();
  try {
    const dice = f() ?? '';
    if (nombre.startsWith('validar ')) comprobar(nombre, anotados);
    console.log(`ok     ${nombre} ${dice}`);
  } catch (e) { fallas++; console.log(`FALLA  ${nombre}: ${(e as Error).message}`); }
};

/** Los bots aprietan saltar de a toques: acá lo mantienen mientras suben, para el salto entero. */
const sostiene = (j: Jugador) => (j.salto && j.vy * j.s < 0 ? SALTAR : 0);
const correr = (m: Mundo, ticks: number, bot: Bot) => {
  if (m.tick % 40 === 0) viaja(m);
  for (let t = 0; t < ticks; t++) m.paso(new Map(m.mandos.length
    ? m.mandos.map(({ id }) => [id, bot(m, m.jugadores[0], 0) | sostiene(m.jugadores[0])])
    : m.jugadores.map((j, i) => [j.id, bot(m, j, i) | sostiene(j)])));
};

prueba('cantidades relativas', () => {
  assert.deepStrictEqual([escalar('todos', 5), escalar('mitad', 5), escalar(4, 2)], [5, 3, 2]);
});
const { leerNiveles } = require('../game/niveles');
prueba('los mundos tienen cada nivel una sola vez y los modos van al final', () => {
  const lista: Nivel[] = leerNiveles(dir);
  assert.deepStrictEqual(lista.map((n) => `${n.id}.json`).sort(), niveles.map((n) => n.id).sort());
  assert(lista.every((n) => n.mundo));
  assert(!lista.slice(lista.findIndex((n) => n.modo)).some((n) => !n.modo));
});
prueba('los niveles se abren de a uno', () => {
  const lista = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'x', modo: 'duelo' as const }];
  const abiertos = (...g: string[]) => lista.filter((_, i) => abierto(lista, i, new Set(g))).map((n) => n.id).join('');
  assert.strictEqual(abiertos(), 'ax');
  assert.strictEqual(abiertos('a'), 'abx');
  // Ganado como invitado en la sala de otro: se abre ese y el que sigue.
  assert.strictEqual(abiertos('c'), 'acdx');
  assert.strictEqual(siguiente(lista, new Set(['a'])), 1);
  assert.strictEqual(siguiente(lista, new Set(['a', 'b', 'c', 'd'])), 0);
});
prueba('lo que se mueve o va encima de otra cosa se dibuja a velocidad pareja', () => {
  const vacio = '.'.repeat(60), piso = '#'.repeat(60), fila = (s: string) => (s + vacio).slice(0, 60);
  const nivel = (abajo: string, fondo: string, objetos: Nivel['objetos'] = {}, medio = vacio): Nivel => ({ id: 'x', nombre: '', pista: '', mapa: [vacio, vacio, vacio, fila(medio), fila(abajo), fondo, piso], objetos });
  /** Cuánto se separa cada paso del promedio. */
  const parejo = (n: Nivel, antes: (m: Mundo) => void, teclas: [number, number][], mira: (f: ReturnType<Mundo['foto']>) => number, vel: number) => {
    const m = new Mundo(n, [1, 2]);
    antes(m);
    for (let t = 0; t < 40; t++) m.paso(new Map(teclas));
    for (let t = 0, x = mira(m.foto()); t < 40; t++) { m.paso(new Map(teclas)); const y = mira(m.foto()); assert(Math.abs(Math.abs(y - x) - vel) < 0.02, `${y - x} en vez de ${vel}`); x = y; }
  };
  const nada = () => {}, subir = (m: Mundo) => { m.jugadores[0].x = m.jugadores[1].x; m.jugadores[0].y = m.jugadores[1].y - 14; };
  parejo(nivel('.P', piso), nada, [[2, DER]], (f) => f.js[1].x, 1.5);
  parejo(nivel('.P', piso), subir, [[2, DER]], (f) => f.js[0].x, 1.5);
  parejo(nivel('.P', piso), (m) => { m.farol.de = 2; }, [[2, DER]], (f) => f.farol.x, 1.5);
  parejo(nivel('.P', '>'.repeat(60)), nada, [], (f) => f.js[1].x, 0.75);
  parejo(nivel('.P...............%', piso), nada, [], (f) => f.bichos[0].x, 0.5);
  const caja = nivel('.P....BB', piso, { B: { tipo: 'bloque', empuje: 1 } }, '......BB');
  parejo(caja, nada, [[2, DER]], (f) => f.bloques[0].x, 1);
  parejo(caja, nada, [[2, DER]], (f) => f.js[1].x, 1);
  const balsa = nivel('.P', '#FFFFFFF' + '.'.repeat(51) + '#', { F: { tipo: 'plataforma', dx: 40 } });
  parejo(balsa, nada, [], (f) => f.plataformas[0].x, 0.5);
  parejo(balsa, nada, [], (f) => f.js[0].x, 0.5);
});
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
const acantilado = ['....................LG', '......P...............', '#########.............', ...Array(8).fill('#########.............')];
prueba('la cuerda sostiene al que cae y se lo sube caminando hacia el otro lado', () => {
  const m = new Mundo(mini(acantilado, {}, { cuerda: 3 }), [1, 2]);
  correr(m, 120, (_m, _j, i) => (i ? DER : 0));
  const [a, b] = m.jugadores;
  assert(b.cuelga && a.piso && m.fase === 'jugando');
  assert(Math.hypot(a.x - b.x, a.y - b.y) <= 3 * T + 1);
  correr(m, 200, (_m, _j, i) => (i ? 0 : IZQ));
  assert(b.piso && b.y === a.y && b.x < 9 * T, `quedó en ${b.x},${b.y}`);
});
prueba('atado, saltar contra una pared no sirve para treparla ni para caminar en el aire', () => {
  const pared = ['....................LG', ...Array(7).fill('.........#............'), '..P......#............', '######################'];
  const m = new Mundo(mini(pared, {}, { cuerda: 4 }), [1, 2]);
  const suelo = m.jugadores[1].y;
  let alto = 0;
  correr(m, 900, (w, j, i) => { alto = Math.max(alto, suelo - j.y); return i ? DER | (w.tick % 40 < 30 ? SALTAR : 0) : w.tick % 200 < 100 ? DER : IZQ; });
  assert(alto < 4 * T, `subió ${alto}`);
  // Colgado, las teclas no lo mueven.
  const c = new Mundo(mini(acantilado, {}, { cuerda: 3 }), [1, 2]);
  correr(c, 120, (_m, _j, i) => (i ? DER : 0));
  const { x, y } = c.jugadores[1];
  correr(c, 60, (w, _j, i) => (i ? (w.tick % 2 ? IZQ : DER) | pulso(w, SALTAR) : 0));
  assert.deepStrictEqual([c.jugadores[1].x, c.jugadores[1].y], [x, y]);
});
prueba('con la cuerda tirante apenas se arrastra a quien está parado, y nada si resiste', () => {
  const armar = () => new Mundo(mini(['..................LG', '....P...............', '####################'], {}, { cuerda: 3 }), [1, 2]);
  const suelto = armar(), firme = armar();
  const x = suelto.jugadores[0].x;
  correr(suelto, 60, (_m, _j, i) => (i ? DER : 0)); correr(firme, 60, (_m, _j, i) => (i ? DER : IZQ));
  const antes = suelto.jugadores[0].x;
  correr(suelto, 60, (_m, _j, i) => (i ? DER : 0));
  assert.strictEqual(suelto.jugadores[0].x - antes, 20);
  assert(firme.jugadores[0].x <= x);
});
prueba('dos que cuelgan solo uno del otro caen', () => {
  const m = new Mundo(mini(['..P...............LG', '....................', ...Array(9).fill('....................')], {}, { cuerda: 2 }), [1, 2]);
  m.jugadores[1].x = m.jugadores[0].x + 2 * T;
  correr(m, 150, nada);
  assert.strictEqual(m.fase, 'derrota');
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
prueba('la lámpara cambia de manos al chocar, y pegados no vuelve a pasar', () => {
  const m = new Mundo(mini(['..............G.', '................', 'P.L.............', '################']), [1, 2]);
  m.jugadores[0].x = 2 * T; m.jugadores[1].x = 7 * T;
  correr(m, 40, nada);
  assert.strictEqual(m.farol.de, 1);
  correr(m, 60, (_m, _j, i) => (i ? 0 : DER));
  assert.strictEqual(m.farol.de, 2);
  correr(m, 120, (_m, _j, i) => (i ? 0 : DER));
  assert.strictEqual(m.farol.de, 2);
  correr(m, 20, (_m, _j, i) => (i ? 0 : IZQ));
  correr(m, 40, (_m, _j, i) => (i ? 0 : DER));
  assert.strictEqual(m.farol.de, 1);
});
prueba('la lámpara no pasa antes de que termine la espera', () => {
  const m = new Mundo(mini(['..............G.', '................', 'P...............', '################']), [1, 2]);
  const [a, b] = m.jugadores;
  a.x = 2 * T; b.x = 6 * T; m.farol.de = 1;
  correr(m, 40, nada);
  b.x = a.x + 12; correr(m, 1, nada);
  assert.strictEqual(m.farol.de, 2);
  b.x = 6 * T; correr(m, 5, nada);
  b.x = a.x + 12; correr(m, 1, nada);
  assert.strictEqual(m.farol.de, 2);
});
const pozo = ['...............LG', '.................', '.................', 'P....!...^..%....', '######.##########'];
prueba('quien cae al vacío vuelve cayendo del cielo en su punto de control', () => {
  const m = new Mundo(mini(pozo, {}, { reaparecer: true }), [1, 2]);
  m.jugadores[1].x = 5 * T + 2; correr(m, 2, nada);
  assert.deepStrictEqual(m.jugadores.map((j) => j.posta), [-1, 0]);
  m.jugadores[1].x = 6 * T + 2;
  let cielo = 0;
  for (let t = 0; t < 200; t++) { const antes = m.jugadores[1].muerto; correr(m, 1, nada); if (antes && !m.jugadores[1].muerto) cielo = m.jugadores[1].y; }
  assert(m.fase === 'jugando' && cielo < 0, `volvió en ${cielo}`);
  assert.deepStrictEqual([m.jugadores[1].x, m.jugadores[1].y], [5 * T + 2, 4 * T - 14]);
});
prueba('las espinas y los bichos reinician aunque se pueda reaparecer', () => {
  for (const x of [9, 12]) {
    const m = new Mundo(mini(pozo, {}, { reaparecer: true }), [1, 2]);
    m.jugadores[1].x = x * T;
    correr(m, 3, nada);
    assert.strictEqual(m.fase, 'derrota');
    assert(m.foto().js[1].muerto && !m.foto().js[0].muerto);
  }
});
prueba('se puede salir del portal con la misma tecla', () => {
  const m = new Mundo(mini(['............', '..P.........', '..L......G..', '############']), [1, 2]);
  const [a] = m.jugadores;
  a.x = m.portal.x + 2; a.y = 3 * T - 14; m.farol.de = 1;
  correr(m, 1, nada);
  correr(m, 1, (_m, _j, i) => (i ? 0 : ENTRAR));
  assert(a.dentro && m.abierto);
  correr(m, 30, (_m, _j, i) => (i ? 0 : ENTRAR));
  assert(a.dentro);
  correr(m, 1, nada); correr(m, 1, (_m, _j, i) => (i ? 0 : ENTRAR));
  assert(!a.dentro && m.fase === 'jugando');
});
prueba('el gomoso hace rebotar y mata de costado; el erizo mata siempre', () => {
  const caer = (c: string, tecla: number) => {
    const m = new Mundo(mini(['...........LG', 'P............', '.............', '.............', `#..${c}....#...`, '#############']), [1]);
    m.jugadores[0].x = 3 * T + 2; m.jugadores[0].y = T;
    let alto = 999, toco = false;
    correr(m, 70, (w, j) => { if (j.vy < 0) toco = true; if (toco) alto = Math.min(alto, j.y); return hacia(j, w.bichos[0].x) | tecla; });
    return { m, alto };
  };
  const g = caer('$', 0), alto = caer('$', SALTAR), e = caer('&', 0);
  assert.deepStrictEqual([g.m.fase, g.m.bichos.length, e.m.fase], ['jugando', 1, 'derrota']);
  assert(alto.alto < g.alto - 8);
  const lado = new Mundo(mini(['...........LG', '.............', 'P....$...#...', '#############']), [1]);
  correr(lado, 200, nada);
  assert.strictEqual(lado.fase, 'derrota');
});
prueba('la caja de color solo la mueve su dueño', () => {
  for (const [quien, mueve] of [[1, false], [2, true]] as const) {
    const m = new Mundo(mini(piso6, { B: { tipo: 'bloque', empuje: 1, dueno: 2 } }), [1, 2]);
    m.jugadores[quien - 1].x = izqCaja - 12; m.jugadores[2 - quien].x = 0;
    correr(m, 30, (_m, j) => (j.id === quien ? DER : 0));
    assert.strictEqual(m.bloques[0].x > izqCaja, mueve);
  }
});
prueba('el escudo frena los tiros de frente y no por la espalda', () => {
  for (const [dir, fase] of [[1, 'jugando'], [-1, 'derrota']] as const) {
    const m = new Mundo(mini(['.........LG.', '............', 'P.......k...', '############'], { k: { tipo: 'canon', dir: 'izq', cada: 0.5 } }), [1]);
    m.escudos.push({ x: 0, y: 0, w: 4, h: 16, de: 1 }); m.jugadores[0].dir = dir;
    correr(m, 200, nada);
    assert.strictEqual(m.fase, fase);
  }
});
prueba('el fantasma avanza solo si nadie lo mira', () => {
  const armar = (dir: number) => { const m = new Mundo(mini(['...................LG', '?.........P..........', '#####################']), [1]); m.jugadores[0].dir = dir; correr(m, 300, nada); return m; };
  assert.strictEqual(armar(-1).fantasmas[0].x, 1);
  assert(armar(1).fantasmas[0].x > 40);
});
prueba('la corriente de aire sube y el rayo se apaga por momentos', () => {
  const m = new Mundo(mini(['..........LG', 'WW..........', 'WW..........', 'WW..........', 'WW..........', 'P...........', '############'], { W: { tipo: 'viento', dir: 'arriba' } }), [1]);
  m.jugadores[0].y -= 8;
  correr(m, 90, nada);
  assert(m.jugadores[0].y < 2 * T);
  const r = new Mundo(mini(['..........LG', 'P...R.......', '############'], { R: { tipo: 'rayo', prendido: 1, apagado: 1 } }), [1]);
  correr(r, 30, nada); assert.strictEqual(r.foto().rayos[0].e, 1);
  correr(r, 40, nada); assert.strictEqual(r.foto().rayos[0].e, 2);
  r.jugadores[0].x = 4 * T; correr(r, 1, nada);
  assert.strictEqual(r.fase, 'derrota');
});
prueba('el piso traspasable deja subir desde abajo y sostiene al que cae, a la caja y a la pelota', () => {
  const m = new Mundo(mini(['..........LG', '............', '............', 'P.----......', '............', '############']), [1]);
  const [j] = m.jugadores;
  Object.assign(j, { x: 3 * T, y: 5 * T - 14 });
  correr(m, 5, nada);
  assert.strictEqual(j.y, 5 * T - 14);
  correr(m, 40, (w) => (w.tick < 12 ? SALTAR : 0));
  assert.deepStrictEqual([j.y + j.h, j.piso], [3 * T, true]);
  // De costado tampoco frena, y al salir del borde se cae.
  correr(m, 90, () => DER);
  assert.strictEqual(j.y + j.h, 5 * T);
  const lado = j.x;
  correr(m, 60, () => IZQ);
  assert(j.x < lado - 80);
  const c = new Mundo(mini(['..BB......LG', '..BB..(...O.', '............', 'P.------....', '............', '############'], { B: { tipo: 'bloque', empuje: 1 }, O: { tipo: 'diana', canal: 'a' } }), [1]);
  correr(c, 200, nada);
  assert.deepStrictEqual([c.bloques[0].y + 32, c.pelotas[0].y + 10], [3 * T, 3 * T]);
});
prueba('se puede saltar al piso traspasable de encima y caer del cielo debajo de uno', () => {
  const m = new Mundo(mini(['..........LG', '............', '.---........', 'P...........', '.!..........', '####.#######'], {}, { reaparecer: true }), [1]);
  const [j] = m.jugadores;
  Object.assign(j, { x: T + 2, y: 5 * T - 14 }); correr(m, 1, nada);
  Object.assign(j, { x: 4 * T + 2, y: 6 * T }); correr(m, 200, nada);
  assert.deepStrictEqual([m.fase, j.x, j.y + j.h], ['jugando', T + 2, 5 * T]);
});
prueba('el rayo acostado quema solo en su franja y puede quedar siempre prendido', () => {
  const n = mini(['...........LG', '.............', '...RRRRRR....', 'P............', '#############'], { R: { tipo: 'rayo' } });
  assert.deepStrictEqual(validar(n), []);
  const pasa = new Mundo(n, [1]), salta = new Mundo(n, [1]);
  correr(pasa, 110, () => DER); correr(salta, 110, (w, j) => DER | (j.x > 4 * T ? pulso(w, SALTAR) : 0));
  assert.deepStrictEqual([pasa.fase, salta.fase], ['jugando', 'derrota']);
  assert(pasa.jugadores[0].x > 9 * T);
  // Parado sigue necesitando una forma de apagarse.
  assert.strictEqual(validar(mini(['.....R....LG', 'P....R......', '############'], { R: { tipo: 'rayo' } })).length, 1);
});
prueba('chico pasa por el hueco bajo y grande pesa el doble', () => {
  const m = new Mundo(mini(['...........LG', '.............', 'P.c..=...g...', '#############'], { c: { tipo: 'tamano', a: 'chico' }, g: { tipo: 'tamano', a: 'grande' } }), [1]);
  correr(m, 100, () => DER);
  assert(m.jugadores[0].x > 6 * T);
  assert.strictEqual(m.jugadores[0].w, 20);
});
prueba('la mano atrae y lanza a un compañero al otro lado de un pozo', () => {
  const m = new Mundo(mini(['..............LG', '..P.............', '#######.....####', '#######.....####'], {}, { mano: 8 }), [1, 2]);
  const [a, b] = m.jugadores;
  a.x = 5 * T; b.x = 6 * T;
  correr(m, 1, (_m, _j, i) => (i ? 0 : ENTRAR));
  assert.strictEqual(b.en, 1);
  correr(m, 1, nada); correr(m, 1, (_m, _j, i) => (i ? 0 : ENTRAR));
  correr(m, 60, nada);
  assert(!b.en && b.piso && b.x >= 12 * T - 11, `cayó en ${b.x}`);
  b.dir = -1;
  correr(m, 1, (_m, _j, i) => (i ? ENTRAR : 0));
  assert.strictEqual(a.en, 2);
});
prueba('con turnos solo se mueve el grupo que toca, y la energía es de todos', () => {
  const m = new Mundo(mini(['..............LG', '.P..............', '################'], {}, { turnos: { de: 'mitad', segundos: 1 } }), [1, 2]);
  const x = m.jugadores.map((j) => j.x);
  correr(m, 50, () => DER);
  assert(m.jugadores[0].x > x[0] || m.jugadores[1].x === x[1]);
  assert.strictEqual(m.jugadores[1].andando, false);
  const e = new Mundo(mini(['..............LG', '.P..............', '################'], {}, { energia: 1 }), [1, 2]);
  correr(e, 100, (w, _j, i) => (i ? (w.tick % 2 ? DER : IZQ) : 0));
  assert.strictEqual(e.fase, 'jugando');
  correr(e, 40, (w, _j, i) => (i ? (w.tick % 2 ? DER : IZQ) : 0));
  assert.strictEqual(e.fase, 'derrota');
});
prueba('la pelota pateada llega a la diana y abre la pared', () => {
  const m = new Mundo(mini(['.........DLG', 'P..(..OO.D..', '############'], { D: { tipo: 'compuerta', canal: 'a' }, O: { tipo: 'diana', canal: 'a' } }), [1]);
  correr(m, 200, () => DER);
  assert(m.dianas[0].activo && !m.pelotas.length && m.compuertas[0].abierta);
});
prueba('la lámpara escondida aparece con la última semilla y el reloj suma tiempo', () => {
  const m = new Mundo(mini(['...............G', '................', 'P.L..*..@.......', '################'], {}, { escondido: true, tiempo: 3 }), [1]);
  correr(m, 40, () => DER);
  assert(m.farol.de < 0 && m.foto().farol.oculto);
  correr(m, 60, () => DER);
  assert(!m.foto().farol.oculto && m.foto().resta === 12);
});
prueba('el botón prohibido reinicia, también con una caja', () => {
  const m = new Mundo(mini(['..........LG', '............', '..BB........', 'P.BB..._....', '############'], { B: { tipo: 'bloque', empuje: 1 } }), [1]);
  m.jugadores[0].x = 2 * T - 12; m.jugadores[0].y = 4 * T - 14;
  correr(m, 200, () => DER);
  assert.strictEqual(m.fase, 'derrota');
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
prueba('la cámara que avanza frena al que se adelanta y empuja al que se atrasa', () => {
  const armar = (n: number, traba = '.') => new Mundo(mini(['.'.repeat(58) + 'LG', 'P' + '.'.repeat(29) + traba + '.'.repeat(29), '#'.repeat(60)], {}, { camara: { avance: 2 } }), Array.from({ length: n }, (_, k) => k + 1));
  const corre = armar(1), espera = armar(3), trabado = armar(3, '#');
  correr(corre, 280, () => DER); correr(espera, 500, nada);
  assert(corre.jugadores[0].x + 12 <= Math.ceil(corre.camara() + 384));
  assert.strictEqual(espera.fase, 'jugando');
  assert(espera.camara() > 160 && espera.jugadores.every((j) => j.x >= espera.camara()));
  // Contra una pared la cámara espera, y sigue cuando saltan.
  correr(trabado, 2000, nada);
  assert.deepStrictEqual([trabado.fase, trabado.jugadores[2].x], ['jugando', 30 * T - 12]);
  assert(trabado.jugadores.every((j) => j.x >= trabado.camara()));
  // Hacia atrás tampoco se sale.
  correr(espera, 60, () => IZQ);
  assert(espera.fase === 'jugando' && espera.jugadores.every((j) => j.x >= espera.camara()));
});
prueba('si la cámara tira a alguien al pozo, vuelve dentro del cuadro', () => {
  const m = new Mundo(mini(['.'.repeat(58) + 'LG', 'P' + '.'.repeat(59), '#'.repeat(10) + '..' + '#'.repeat(48)], {}, { camara: { avance: 2 }, reaparecer: true }), [1]);
  let cayo = false;
  for (let k = 0; k < 900; k++) { correr(m, 1, nada); cayo = cayo || m.jugadores[0].muerto > 0; }
  assert(cayo && m.fase === 'jugando' && !m.jugadores[0].muerto);
  assert(m.jugadores[0].x >= m.camara());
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
prueba('el código se entiende pegado de cualquier forma', () => {
  for (const s of ['CAYCA2', 'cayca2', ' C A Y C A 2 ', 'C\nA\nY\nC\nA\n2', 'https://ejemplo.com/juego/?v=1&sala=CAYCA2#x', 'CAYhttps://ejemplo.com/?sala=cayca2']) {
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
  assert.deepStrictEqual(s.gente().map((g) => g.nombre), ['Host', 'x'.repeat(8), 'Tuki']);
  s.a.recibir(largo, { t: 'teclas', b: 999 }, 0);
  s.a.recibir(largo, { t: 'teclas', b: 'x' }, 0);
  assert.deepStrictEqual(s.teclas, [[2, 999 & 15]]);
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
prueba('los nombres quedan cortos y sin signos raros', () => {
  const s = sala();
  for (const n of ['  Ana María de los Ángeles', '\u202Eojo<b>', 'Z\u0351\u0352\u0353algo', '😀😀', 'Ñandú 7']) s.sumar(n);
  assert.deepStrictEqual(s.gente().slice(1).map((g) => g.nombre), ['Ana Marí', 'ojob', 'Zalgo', 'Tuki', 'Ñandú 7']);
});
prueba('el salto sube según cuánto se aprieta', () => {
  const sube = (aprieta: number, reglas = {}) => {
    const m = mini([...Array(9).fill('................'), 'P..........L..G.', '################'], {}, reglas), w = new Mundo(m, [1]);
    w.paso(new Map([[1, 0]]));
    const j = w.jugadores[0], y = j.y;
    let alto = 0;
    for (let t = 0; t < 90; t++) { w.paso(new Map([[1, t < aprieta ? SALTAR : 0]])); alto = Math.max(alto, y - j.y); }
    return alto;
  };
  const altos = [1, 5, 7, 30].map((n) => sube(n));
  assert(altos[0] >= T && altos[0] < 1.25 * T, `el toque sube ${altos[0]}`);
  assert(altos[3] >= 2 * T && altos[3] < 3 * T, `entero sube ${altos[3]}`);
  assert(altos.every((a, i) => !i || a > altos[i - 1]), altos.join());
  // Con otra gravedad se corta en la misma proporción.
  const media = { gravedad: 0.5 };
  assert(Math.abs(sube(1, media) / sube(60, media) - altos[0] / altos[3]) < 0.12);
  return `(${altos.join(', ')} píxeles)`;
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
  assert.deepStrictEqual(s.gente().map((g) => g.nombre), ['Host', 'Ana', 'Tuki', 'Tuki 2', 'Tuki 3']);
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
      for (const id of ids) if ((azar = (azar * 48271) % 2147483647) % 12 === 0) teclas.set(id, azar % 16);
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
  for (const c of [null, 5, 'x', { nada: [1] }, { js: { length: [99] } }, { js: { 9: [1] } }, { tick: { x: [1] } }, { js: [null] }, JSON.parse('{"__proto__":{"roto":[1]}}')]) {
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
  const esquiva: Bot = (w, j) => (w.rocas.some((r) => { const d = (r.x + r.w / 2 - j.x - 6) * -Math.sign(r.vx); return d > 0 && d < 3 + 13 * Math.abs(r.vx); }) ? pulso(w, SALTAR) : 0);
  const m = modo('sinfin-2', 2);
  correr(m, 1500, esquiva);
  assert(m.puntos >= 5, `${m.puntos} puntos`);
  const d = modo('duelo-1', 3);
  correr(d, 3000, (w, j, i) => (i === 1 ? esquiva(w, j, i) : 0));
  assert.deepStrictEqual([d.fase, d.ganan], ['fin', [2]]);
});
prueba('cada cosa suena una sola vez', () => {
  const oir = (m: Mundo, ticks: number, bot: Bot) => {
    const s: string[] = [];
    let a = m.foto();
    for (let t = 0; t < ticks; t++) { correr(m, 1, bot); const b = m.foto(); s.push(...escuchar(a, b, !!m.reglas.vuelo, () => true)); a = b; }
    return s;
  };
  const plano = ['............LG', '..............', '..............', 'P.............', '##############'];
  assert.deepStrictEqual(oir(new Mundo(mini(plano), [1]), 60, (m) => (m.tick < 5 ? SALTAR : 0)), ['salto', 'aterriza']);
  const vuela = oir(new Mundo(mini(plano, {}, { vuelo: true, gravedad: 0.45 }), [1]), 40, (m) => (m.tick % 20 < 4 ? SALTAR : 0));
  assert.deepStrictEqual([...new Set(vuela)], ['aleteo']);
  assert(vuela.length >= 2);
  const g = new Mundo(mini(['...........LG', 'P............', '.............', '.............', '#...$....#...', '#############']), [1]);
  g.jugadores[0].x = 3 * T; g.jugadores[0].y = T;
  assert.deepStrictEqual(oir(g, 30, (m, j) => hacia(j, m.bichos[0].x)), ['rebote']);
  assert.deepStrictEqual(oir(new Mundo(mini(['........L.G', 'P...^......', '###########']), [1]), 90, () => DER), ['caida', 'derrota']);
  assert.deepStrictEqual(oir(new Mundo(mini(['..........LG', '..S.........', 'P...........', '############'].map((f, i) => (i === 1 ? '............' : i === 2 ? 'P..S........' : f))), [1]), 50, (m) => (m.jugadores[0].x < 3 * T ? DER : 0)), ['rebote']);
});
prueba('suenan paredes, ascensores, puntos de control, escudo y turnos', () => {
  const oir = (m: Mundo, ticks: number, bot: Bot) => {
    const s: string[] = [];
    let a = m.foto();
    for (let t = 0; t < ticks; t++) { correr(m, 1, bot); const b = m.foto(); s.push(...escuchar(a, b, false, () => true)); a = b; }
    return s;
  };
  const cuantas = (s: string[], n: string) => s.filter((x) => x === n).length;
  const pared = oir(new Mundo(mini(['.....D....LG', 'P.b..D......', '############'], { b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener' }, D: { tipo: 'compuerta', canal: 'a' } }), [1]), 90, (m, j) => (m.tick < 40 ? hacia(j, 2 * T) : IZQ));
  assert.deepStrictEqual(pared, ['aprieta', 'abre', 'suelta', 'cierra']);
  const sube = oir(new Mundo(mini(['........LG', '..........', '..........', 'P.........', 'AA######.#'], { A: { tipo: 'ascensor', carga: 1, sube: 2, traba: true } }), [1]), 90, nada);
  assert.strictEqual(cuantas(sube, 'traba'), 1);
  assert(cuantas(sube, 'sube') > 1);
  const posta = oir(new Mundo(mini(pozo, {}, { reaparecer: true }), [1]), 60, (_m, j) => hacia(j, 5 * T + 2));
  assert.deepStrictEqual(posta, ['posta']);
  const e = oir(new Mundo(mini(['.........LG.', '............', 'P.).....k...', '############'], { k: { tipo: 'canon', dir: 'izq', cada: 1 } }), [1]), 200, (_m, j) => (j.x < 2 * T ? DER : 0));
  assert.strictEqual(cuantas(e, 'escudo'), 1);
  assert(cuantas(e, 'frena') > 0 && !e.includes('caida'));
  const turnos = oir(new Mundo(mini(['..............LG', '.P..............', '################'], {}, { turnos: { de: 1, segundos: 1 } }), [1, 2]), 130, nada);
  assert.strictEqual(cuantas(turnos, 'turno'), 2);
});
prueba('la semilla propia solo la junta su dueño, y con menos jugadores se reparten', () => {
  const n = mini(['..............LG', 'P.........ab....', '################'], { a: { tipo: 'semilla', dueno: 1 }, b: { tipo: 'semilla', dueno: 2 } });
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [4, 7]);
  assert.deepStrictEqual(m.semillas.map((s) => s.de), [4, 7]);
  // El de adelante es el 7: pasa por la del 4 sin llevársela.
  correr(m, 130, (_m, j, i) => (i ? hacia(j, 13 * T) : 0));
  assert.deepStrictEqual(m.semillas.map((s) => s.de), [4]);
  viaja(m);
  correr(m, 130, (_m, j, i) => (i ? 0 : hacia(j, 10 * T)));
  assert.strictEqual(m.semillas.length, 0);
  const ocho = mini(['..............LG', 'P...............', '..abcdefgh......', '################'], Object.fromEntries([...'abcdefgh'].map((c, i) => [c, { tipo: 'semilla', dueno: i + 1 }])) as Nivel['objetos']);
  for (const k of [2, 3, 5, 8]) {
    const w = new Mundo(ocho, Array.from({ length: k }, (_, i) => i + 1));
    assert(w.jugadores.every((j) => w.semillas.some((s) => s.de === j.id)) && w.semillas.length === 8);
  }
});
prueba('el portal no abre hasta que cada uno juntó la suya', () => {
  const m = new Mundo(mini(['................', 'P.......L..a..G.', '################'], { a: { tipo: 'semilla', dueno: 1 } }), [1, 2]);
  correr(m, 170, (w, j, i) => (i ? hacia(j, w.portal.x + 2) : 0));
  assert(m.farol.de === 2 && !m.abierto);
  correr(m, 140, (_m, j, i) => (i ? 0 : hacia(j, 11 * T)));
  assert(m.abierto);
});
prueba('reloj propio: suma solo a quien lo toca, se frena en el portal y si uno llega a cero pierden todos', () => {
  const n = mini(['..........L...G', 'P....@.........', '###############'], {}, { relojes: 5 });
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]);
  correr(m, 60, (_m, j, i) => (i ? hacia(j, 5 * T) : 0));
  assert.deepStrictEqual(m.foto().js.map((j) => j.queda), [4, 14]);
  assert.strictEqual(m.relojes.length, 0);
  correr(m, 239, nada);
  assert.strictEqual(m.fase, 'jugando');
  correr(m, 1, nada);
  assert.deepStrictEqual([m.fase, m.jugadores.map((j) => j.muerto > 0)], ['derrota', [true, false]]);
  const p = new Mundo(n, [1, 2]);
  p.jugadores[0].dentro = true;
  correr(p, 120, nada);
  assert.deepStrictEqual(p.foto().js.map((j) => j.queda), [5, 3]);
});
prueba('el reloj propio también corre guardado por otro o esperando reaparecer', () => {
  const m = new Mundo(mini(['..........L...G', 'P..............', '#############.#'], {}, { relojes: 2, reaparecer: true, mano: 4 }), [1, 2, 3]);
  m.jugadores[1].en = 1; m.jugadores[2].muerto = 50;
  correr(m, 60, nada);
  assert.deepStrictEqual(m.jugadores.map((j) => j.queda), [60, 60, 60]);
  viaja(m);
  correr(m, 60, nada);
  assert.strictEqual(m.fase, 'derrota');
});
const zona = (fuerza: number, canal?: string) => mini(['g.............g.LG', ...Array(5).fill('..................'), 'P.............b...', 'g.............g...', '##################'].map((f, i) => (i === 6 ? '..................' : i === 7 ? 'gP............gb..' : f)),
  { g: { tipo: 'gravedad', fuerza, canal }, b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener' } } as Nivel['objetos']);
/** Cuánto sube un salto, en píxeles. */
const altura = (m: Mundo) => { const y = m.jugadores[0].y; let alto = 0; correr(m, 90, (w, j, i) => { if (i) return 0; alto = Math.max(alto, y - j.y); return w.tick < 80 && j.piso && !alto ? pulso(w, SALTAR) : 0; }); return alto; };
prueba('la zona de gravedad cambia el salto y solo con el botón apretado si tiene canal', () => {
  assert.deepStrictEqual(validar(zona(0.5, 'a')), []);
  const alturas = [0.5, 2].map((f) => altura(new Mundo(zona(f), [1])));
  const apagada = new Mundo(zona(0.5, 'a'), [1]), normal = altura(apagada);
  assert(alturas[0] > normal * 1.8 && alturas[1] < normal * 0.6, `${alturas} contra ${normal}`);
  const con = new Mundo(zona(0.5, 'a'), [1, 2]);
  con.jugadores[1].x = 15 * T + 2; correr(con, 2, nada);
  assert(con.gravedades[0].activo);
  viaja(con);
  assert(altura(con) > normal * 1.8);
});
prueba('la gravedad también vale para cajas y pelotas, y sigue por encima del mapa', () => {
  const caen = (fuerza: number) => {
    const m = new Mundo(mini(['gB.(...g..LG', ...Array(7).fill('............'), 'g......gP...', '#######O####'], { g: { tipo: 'gravedad', fuerza }, B: { tipo: 'bloque', empuje: 1 }, O: { tipo: 'diana', canal: 'z' } }), [1]);
    correr(m, 20, nada);
    return [m.bloques[0].y, m.pelotas[0].y];
  };
  const baja = caen(0.4), alta = caen(2);
  assert(baja[0] < alta[0] && baja[1] < alta[1], `${baja} ${alta}`);
  const m = new Mundo(zona(0.5), [1]), j = m.jugadores[0];
  Object.assign(j, { y: -60, vy: 0 }); correr(m, 5, nada);
  assert(Math.abs(j.vy - 1) < 0.01, `${j.vy}`);
});
const rampa = (dir: 'izq' | 'der', largo: number, alto?: number): Nivel => mini([...Array(8).fill('.'.repeat(30)), '...........................LG.', 'P.............i...............', '#'.repeat(30)], { i: { tipo: 'impulsor', dir, largo, alto } });
prueba('el impulsor lanza en arco la distancia pedida, y en el aire no se dobla ni se frena', () => {
  for (const [dir, largo, alto] of [['der', 4, 2], ['der', 10, 3], ['izq', 7, 4]] as const) {
    const n = rampa(dir, largo, alto);
    assert.deepStrictEqual(validar(n), []);
    const saltos = [0, IZQ, DER | SALTAR].map((tecla) => {
      const m = new Mundo(n, [1]), j = m.jugadores[0];
      j.x = 14 * T + 2;
      correr(m, 1, nada);
      const x = j.x, y = j.y;
      let sube = 0;
      for (let t = 0; t < 120 && j.envion; t++) { viaja(m); correr(m, 1, () => tecla); sube = Math.max(sube, y - j.y); }
      assert(j.piso && Math.abs(sube - alto * T) < 6, `subió ${sube}`);
      return j.x - x;
    });
    assert(saltos.every((s) => s === saltos[0]) && Math.abs(Math.abs(saltos[0]) - largo * T) < 8 && saltos[0] > 0 === (dir === 'der'), `${dir} ${largo}: ${saltos}`);
  }
});
prueba('el impulsor lleva a los que van encima, que pueden saltar en el aire y llegar más lejos', () => {
  const armar = () => {
    const m = new Mundo(rampa('der', 6), [1, 2, 3]);
    m.jugadores.forEach((j, i) => Object.assign(j, { x: 14 * T + 2, y: 10 * T - 14 * (i + 1) }));
    return m;
  };
  const m = armar();
  correr(m, 90, nada);
  const xs = m.jugadores.map((j) => j.x);
  assert(xs.every((x) => x === xs[0]) && Math.abs(xs[0] - 20 * T) < 12, `${xs}`);
  assert.deepStrictEqual(m.jugadores.map((j) => j.y), [1, 2, 3].map((k) => 10 * T - 14 * k));
  const s = armar();
  correr(s, 90, (w, _j, i) => (i === 2 && w.tick > 18 && w.tick < 22 ? pulso(w, SALTAR) : 0));
  assert(s.jugadores[2].x > s.jugadores[0].x + T, `${s.jugadores.map((j) => j.x)}`);
});
prueba('una pared o un compañero cortan el vuelo del impulsor', () => {
  const m = new Mundo(rampa('der', 8), [1, 2]);
  const [a, b] = m.jugadores;
  a.x = 14 * T + 2; Object.assign(b, { x: 17 * T, y: 10 * T - 14 });
  m.nivel.mapa[5] = `${'.'.repeat(18)}#${'.'.repeat(11)}`; m.nivel.mapa[6] = m.nivel.mapa[7] = m.nivel.mapa[8] = m.nivel.mapa[5];
  correr(m, 120, nada);
  assert(a.x < 18 * T && !a.envion && m.fase === 'jugando');
});
prueba('en los niveles de A saltos, lo que pide ayuda no se pasa solo', () => {
  const de = (id: string, n = 2) => new Mundo(niveles.find((x) => x.id.startsWith(id))!, Array.from({ length: n }, (_, i) => i + 1));
  // 39: la semilla alta, saltando justo debajo.
  const alta = de('39'), s = alta.semillas.find((q) => q.y < 7 * T)!;
  const dueno = alta.jugadores.findIndex((j) => j.id === s.de);
  alta.jugadores[dueno].x = s.x - 2;
  correr(alta, 200, (m, _j, i) => (i === dueno ? pulso(m, SALTAR) : 0));
  assert(alta.semillas.includes(s));
  // 41: sin el botón no se sube el escalón.
  const pared = de('41');
  correr(pared, 900, (m, j, i) => (i ? (j.x < 9 * T || j.x > 12 * T ? DER | pulso(m, SALTAR) : DER) : 0));
  assert(pared.jugadores[1].x < 24 * T && pared.jugadores[1].y > 8 * T);
  // 42: solo no se llega al otro lado, salte cuando salte.
  for (let cada = 1; cada < 40; cada += 2) {
    const foso = de('42');
    foso.jugadores[1].x = 28 * T;
    let lejos = 0;
    correr(foso, 160, (m, j, i) => { if (i && !j.muerto) lejos = Math.max(lejos, j.y <= 10 * T - 14 ? j.x : 0); return i ? DER | (m.tick % cada < 2 ? SALTAR : 0) : 0; });
    assert(lejos < 42 * T - 12 && !foso.botones[0].activo, `llegó a ${lejos / T}`);
  }
});
// ---------- Habilidades ----------
/** Una habilidad en la columna 3 y piso liso de 30 casillas. */
const conPoder = (da: string, mapa = ['..............................', '..............................', '..............................', '..............................', 'P..p......................L..G', '##############################'], mas: Nivel['objetos'] = {}) =>
  mini(mapa, { p: { tipo: 'poder', da: da as any }, ...mas });
const toma = (m: Mundo) => correr(m, 40, (_m, j, i) => (i < m.jugadores.length - 1 ? 0 : hacia(j, 3 * T)));
prueba('la habilidad se agarra al tocarla, una por jugador, y se da soltándola', () => {
  const m = new Mundo(conPoder('salto'), [1, 2]);
  assert.deepStrictEqual(validar(m.nivel), []);
  toma(m);
  assert.strictEqual(m.poder(m.jugadores[1]), 'salto');
  // Soltarla y quedarse quieto no la vuelve a agarrar.
  correr(m, 1, (_m, _j, i) => (i ? ENTRAR : 0)); correr(m, 30, nada);
  assert.strictEqual(m.poderes[0].de, 0);
  correr(m, 60, (_m, _j, i) => (i ? DER : 0));
  assert.strictEqual(m.poderes[0].de, 0);
  correr(m, 60, (_m, j, i) => (i ? 0 : hacia(j, 3 * T)));
  assert.strictEqual(m.poderes[0].de, 1);
});
prueba('hay una habilidad cada cuatro jugadores, y nadie lleva dos', () => {
  assert.deepStrictEqual([1, 2, 4, 5, 8].map((n) => new Mundo(conPoder('salto'), Array.from({ length: n }, (_, i) => i + 1)).poderes.length), [1, 1, 1, 2, 2]);
  const m = new Mundo(mini(['P.p.q...L..G', '############'], { p: { tipo: 'poder', da: 'salto' }, q: { tipo: 'poder', da: 'fuerza' } }), [1]);
  correr(m, 60, () => DER);
  assert.deepStrictEqual(m.poderes.map((p) => p.de), [1, 0]);
});
prueba('con salto alto se sube lo que solo no se puede', () => {
  const alto = (con: boolean) => {
    const m = new Mundo(conPoder('salto'), [1]);
    if (con) toma(m);
    const y = m.jugadores[0].y; let min = y;
    correr(m, 1, () => SALTAR);
    for (let i = 0; i < 60; i++) { correr(m, 1, nada); min = Math.min(min, m.jugadores[0].y); }
    return (y - min) / T;
  };
  const [solo, con] = [alto(false), alto(true)];
  assert(solo < 3 && con > 3 && con < 5, `${solo} y ${con}`);
});
prueba('quien tiene fuerza empuja por dos', () => {
  const m = new Mundo(conPoder('fuerza', ['P..p...BB.............L..G', '##########################'], { B: { tipo: 'bloque', empuje: 2 } }), [1, 2]);
  const x = m.bloques[0].x;
  const sin = new Mundo(conPoder('fuerza', ['P......BB......p......L..G', '##########################'], { B: { tipo: 'bloque', empuje: 2 } }), [1, 2]);
  const uno: Bot = (_m, _j, i) => (i ? DER : 0);
  correr(m, 200, uno); correr(sin, 200, uno);
  assert(m.bloques[0].x > x + T && sin.bloques[0].x === x);
});
prueba('el casco rompe bloques agrietados de costado y cayendo, de a uno por golpe', () => {
  const pared = ['..............', '..............', '......g.......', 'P.p...g..L..G.', '##############'];
  const sin = new Mundo(conPoder('romper', pared, { g: { tipo: 'grieta' } }), [1]);
  assert.deepStrictEqual(validar(sin.nivel), []);
  sin.poderes = []; correr(sin, 200, () => DER);
  assert.strictEqual(sin.grietas.length, 2);
  const con = new Mundo(conPoder('romper', pared, { g: { tipo: 'grieta' } }), [1]);
  correr(con, 90, () => DER);
  assert.strictEqual(con.grietas.length, 1);
  assert(con.jugadores[0].x > 6 * T);
  const piso = new Mundo(conPoder('romper', ['..............', '..............', '..............', 'P.p......L..G.', '#####gg#######', '#####gg#######', '##############'], { g: { tipo: 'grieta' } }), [1]);
  correr(piso, 200, (_m, j) => hacia(j, 5 * T + 10));
  assert.strictEqual(piso.grietas.length, 4);
  correr(piso, 60, (m) => (m.tick % 50 ? 0 : SALTAR));
  assert(piso.grietas.length < 4);
});
/** Cruza un pozo con las alas; devuelve hasta dónde llegó cada uno a la altura del piso. */
const planeo = (alas: boolean, n: number) => {
  const m = new Mundo(conPoder('planear', ['................................', '................................', '................................', '................................', '................................', 'P.p.......................L..G..', '#########...............########']), Array.from({ length: n }, (_, i) => i + 1));
  if (!alas) m.poderes = [];
  const j = m.jugadores[0];
  j.x = 7 * T; if (alas) m.poderes[0].de = 1;
  if (n > 1) Object.assign(m.jugadores[1], { x: 7 * T, y: j.y - ALTO_J });
  correr(m, 5, nada);
  const lejos = m.jugadores.map(() => 0);
  for (let t = 0; t < 240; t++) {
    correr(m, 1, (_m, q, i) => (i || q.muerto ? 0 : DER | (q.piso ? (q.x > 8 * T + 6 ? SALTAR : 0) : SALTAR)));
    m.jugadores.forEach((q, i) => { if (!q.muerto && q.y <= 6 * T - ALTO_J * (i + 1) + 1) lejos[i] = Math.max(lejos[i], q.x / T); });
  }
  return { lejos, m };
};
const ALTO_J = 14;
prueba('planeando se cruza un pozo que saltando no se cruza, también con alguien encima', () => {
  const solo = planeo(false, 1).lejos[0], alas = planeo(true, 1).lejos[0], dos = planeo(true, 2);
  assert(solo < 16 && alas > solo + 4, `${solo} contra ${alas}`);
  assert(dos.lejos[0] > solo + 4 && dos.lejos[1] > solo + 4, `con carga ${dos.lejos}`);
});
prueba('la habilidad soltada cae, vuelve a su lugar desde el vacío y se suelta al entrar al portal', () => {
  const m = new Mundo(conPoder('salto', ['P.p.....L..G', '#####..#####']), [1]);
  Object.assign(m.poderes[0], { x: 5 * T + 8, y: 0 });
  const { x0 } = m.poderes[0];
  let cayo = false;
  for (let i = 0; i < 200; i++) { correr(m, 1, nada); cayo = cayo || m.poderes[0].y > T; }
  assert(cayo && m.poderes[0].x === x0 && m.poderes[0].y === T - 10, `${m.poderes[0].x} ${m.poderes[0].y}`);
  const p = new Mundo(mini(['P.p.L..G', '########'], { p: { tipo: 'poder', da: 'fuerza' } }), [1, 2]);
  correr(p, 200, (q, j, i) => (i ? avanzar(q, j, i) : 0));
  assert(p.jugadores[1].dentro && p.poderes[0].de === 0);
});

// ---------- Vehículo ----------
const pista = (largo = 60, cambia: (fila: string, f: number) => string = (x) => x) => {
  const aire = '.'.repeat(largo), base = [aire, aire, aire, aire, `P......VVV${'.'.repeat(largo - 14)}L.G.`, `.......VVV${'.'.repeat(largo - 10)}`, '#'.repeat(largo)];
  // La P y el portal van en la fila de abajo.
  base[5] = `P......VVV${'.'.repeat(largo - 14)}L.G.`; base[4] = `.......VVV${'.'.repeat(largo - 10)}`;
  return mini(base.map(cambia), { V: { tipo: 'vehiculo' } });
};
const subidos = (n: number, nivel = pista()) => {
  const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1));
  correr(m, 200, (_m, j) => (j.auto > 0 ? 0 : DER));
  assert(m.jugadores.every((j) => j.auto > 0), 'no subieron todos');
  return m;
};
/** Todos aprietan lo que toque de `que`. */
const todosA = (que: number): Bot => (m, _j, i) => que & parte(i, m.jugadores.length);
prueba('el vehículo arranca solo con todos arriba y cada uno maneja su parte', () => {
  assert.deepStrictEqual(validar(pista()), []);
  assert.deepStrictEqual([2, 3, 4].map((n) => Array.from({ length: n }, (_, i) => parte(i, n))), [[DER, IZQ | SALTAR], [DER, IZQ, SALTAR], [DER, IZQ, SALTAR, DER]]);
  const falta = new Mundo(pista(), [1, 2]);
  correr(falta, 300, (_m, _j, i) => (i ? DER : 0));
  assert(falta.jugadores[1].auto > 0 && falta.vehiculo!.x === 7 * T, 'arrancó sin todos');
  for (const n of [1, 2, 3, 5, 8]) {
    const m = subidos(n), x = m.vehiculo!.x;
    // Quien no tiene esa parte, por más que apriete, no hace nada.
    if (n > 1) { correr(m, 60, (_m, _j, i) => (parte(i, n) & DER ? 0 : DER)); assert.strictEqual(m.vehiculo!.x, x, `${n}: avanzó con teclas ajenas`); }
    correr(m, 120, todosA(DER));
    assert(m.vehiculo!.x > x + 8 * T, `${n}: no avanzó`);
    const v = m.vehiculo!.vx; correr(m, 40, todosA(IZQ));
    assert(m.vehiculo!.vx < v && m.vehiculo!.vx <= 0, `${n}: no frenó`);
    let alto = 0; const y = m.vehiculo!.y;
    for (let t = 0; t < 60; t++) { correr(m, 1, todosA(t < 3 ? SALTAR : 0)); alto = Math.max(alto, y - m.vehiculo!.y); }
    assert(alto > 2 * T, `${n}: no saltó`);
    assert(m.jugadores.every((j) => j.x >= m.vehiculo!.x - 1 && j.x + j.w <= m.vehiculo!.x + m.vehiculo!.w + 1), 'alguien quedó afuera');
  }
});
prueba('con una parte repetida tiene que apretar al menos la mitad', () => {
  const m = subidos(8), x = m.vehiculo!.x; // avanzan 1, 4 y 7
  correr(m, 60, (_m, _j, i) => (i === 0 ? DER : 0));
  assert(m.vehiculo!.x === x && m.vehiculo!.partes.join() === '1,0,0');
  correr(m, 60, (_m, _j, i) => (i === 0 || i === 3 ? DER : 0));
  assert(m.vehiculo!.x > x && m.vehiculo!.partes.join() === '2,0,0');
});
prueba('del vehículo solo se baja quieto, y sin uno deja de andar', () => {
  const m = subidos(3);
  correr(m, 80, todosA(DER));
  correr(m, 1, () => ENTRAR);
  assert(m.jugadores.every((j) => j.auto > 0), 'se bajó andando');
  correr(m, 40, todosA(IZQ)); correr(m, 20, nada);
  assert.strictEqual(m.vehiculo!.vx, 0);
  correr(m, 1, (_m, _j, i) => (i === 1 ? ENTRAR : 0)); correr(m, 30, nada);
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
      if (j.auto > 0) return v.x < 26 * T && !q.jugadores.some((p) => p.auto <= 0) ? todosA(DER)(q, j, i) : v.vx ? todosA(IZQ)(q, j, i) : pulso(q, ENTRAR);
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
prueba('la foto con habilidades y vehículo pasa la revisión de la red', () => {
  for (const m of [new Mundo(conPoder('romper', ['..............', 'P.p...g..L..G.', '##############'], { g: { tipo: 'grieta' } }), [1, 2]), subidos(3)]) {
    const esFoto = (f: any) => !!leerPaquete({ k: 'foto', f }, 5);
    const f = JSON.parse(JSON.stringify(m.foto()));
    assert(esFoto(f), 'rechazada');
    if (f.vehiculo) { assert(!esFoto({ ...f, vehiculo: { ...f.vehiculo, partes: [0, 3, 0] } })); assert.deepStrictEqual(f.mandos.map((q: any) => q.b), [DER, IZQ, SALTAR]); }
    else assert(!esFoto({ ...f, poderes: [{ ...f.poderes[0], da: 'volar' }] }));
  }
});
prueba('en los niveles de Cada uno lo suyo, lo que pide una habilidad o el carro no se pasa sin eso', () => {
  const de = (id: string, n = 1) => { const m = new Mundo(niveles.find((x) => x.id.startsWith(id))!, Array.from({ length: n }, (_, i) => i + 1)); m.poderes = []; return m; };
  // 44 y 47: la repisa de las botas. 49: la de la pared, que pide hombros.
  for (const [id, x, y] of [['44', 13, 6], ['47', 15, 6], ['49', 53, 7]] as [string, number, number][]) {
    const m = de(id); m.vehiculo = null; m.jugadores[0].x = (x - 2) * T;
    for (let t = 0; t < 300; t++) { correr(m, 1, (_m, j) => (t % 60 < 30 ? DER : IZQ) | (j.piso ? pulso(m, SALTAR) : 0)); assert(m.jugadores[0].y + 14 > y * T, `${id}: subió`); }
  }
  // 46 y 47: los pozos de las alas. 48 y 49: los del carro.
  for (const [id, a, b] of [['46', 16, 22], ['47', 73, 79], ['48', 32, 36], ['48', 70, 74], ['49', 37, 42]] as [string, number, number][]) for (let desde = 0; desde < 40; desde += 2) {
    const m = de(id), j = m.jugadores[0]; m.vehiculo = null; j.x = (a - 5) * T;
    for (let t = 0; t < 120 && !j.muerto && m.fase === 'jugando'; t++) { correr(m, 1, () => DER | (j.x > (a - 2) * T + desde ? SALTAR : 0)); assert(j.x < b * T - 11 || j.y > 10 * T - 14, `${id}: cruzó`); }
  }
});
prueba('validar rechaza habilidades, bloques agrietados y vehículos mal armados', () => {
  const mal = (mapa: string[], o: any, r?: any) => validar(mini(mapa, o, r)).length;
  const uno = ['P.L.G.p.g...', '############'], v = ['.......VVV..', 'P.L.G..VVV..', '############'], V = { V: { tipo: 'vehiculo' } };
  assert.strictEqual(mal(uno, { p: { tipo: 'poder', da: 'volar' }, g: { tipo: 'grieta' } }), 2);
  assert.strictEqual(mal(uno, { p: { tipo: 'poder', da: 'salto' }, g: { tipo: 'grieta' } }), 1);
  assert.strictEqual(mal(uno, { p: { tipo: 'poder', da: 'romper', cuantos: 0 }, g: { tipo: 'grieta' } }), 1);
  assert.strictEqual(mal(uno, { p: { tipo: 'poder', da: 'romper' }, g: { tipo: 'grieta' } }, { vuelo: true }), 1);
  assert.strictEqual(mal(v, V), 0);
  assert.strictEqual(mal(['P.L.G..VVV..', '############'], V), 1);
  assert.strictEqual(mal(v, V, { cuerda: 4 }), 1);
});
prueba('suenan la habilidad, el bloque que se rompe y el vehículo', () => {
  const oir = (m: Mundo, ticks: number, bot: Bot) => {
    const s = new Set<string>();
    let a = m.foto();
    for (let t = 0; t < ticks; t++) { correr(m, 1, bot); const b = m.foto(); escuchar(a, b, false, () => true).forEach((x) => s.add(x)); a = b; }
    return [...s];
  };
  const r = new Mundo(conPoder('romper', ['..............', 'P.p...g..L..G.', '##############'], { g: { tipo: 'grieta' } }), [1]);
  assert.deepStrictEqual(oir(r, 60, () => DER), ['agarra', 'rompe']);
  assert.deepStrictEqual(oir(r, 1, () => ENTRAR), ['deja']);
  const m = new Mundo(pista(60, (x, f) => (f === 5 || f === 4 ? `${x.slice(0, 30)}#${x.slice(31)}` : x)), [1]);
  assert.deepStrictEqual(oir(m, 300, () => DER), ['entra', 'rueda', 'choca']);
});

prueba('validar rechaza semillas propias, relojes, gravedad e impulsores mal armados', () => {
  const mal = (mapa: string[], o: any, r?: any) => validar(mini(mapa, o, r)).length;
  const fila = ['P.L.G.a....a', '############'];
  assert.strictEqual(mal(['P.L.G.a.....', '############'], { a: { tipo: 'semilla' } }), 1);
  assert.strictEqual(mal(fila, { a: { tipo: 'gravedad', fuerza: 1 } }), 1);
  assert.strictEqual(mal(fila, { a: { tipo: 'gravedad', fuerza: 0.5, canal: 'z' } }), 1);
  assert.strictEqual(mal(['P.L.G.abab..', '############'], { a: { tipo: 'gravedad', fuerza: 0.5 }, b: { tipo: 'gravedad', fuerza: 2 } }), 1);
  assert.strictEqual(mal(['P.L.G.a.....', '############'], { a: { tipo: 'impulsor', dir: 'der' } }), 1);
  assert.strictEqual(mal(['P.L.G.a.....', '############'], { a: { tipo: 'impulsor', dir: 'arriba', largo: 4 } }), 1);
  assert.strictEqual(mal(['P.L.G.@.....', '############'], {}, { relojes: 20, tiempo: 20 }), 1);
  assert.strictEqual(mal(['P.L.G.......', '############'], {}, { relojes: 0 }), 1);
});
prueba('suenan el impulsor, la zona que se prende y el reloj propio que se acaba', () => {
  const oir = (m: Mundo, ticks: number, bot: Bot) => {
    const s: string[] = [];
    let a = m.foto();
    for (let t = 0; t < ticks; t++) { correr(m, 1, bot); const b = m.foto(); s.push(...escuchar(a, b, false, () => true)); a = b; }
    return s;
  };
  const i = new Mundo(rampa('der', 5), [1]); i.jugadores[0].x = 13 * T;
  assert.deepStrictEqual(oir(i, 70, (_m, j) => (j.x < 14 * T ? DER : 0)), ['impulso', 'aterriza']);
  const z = new Mundo(zona(0.5, 'a'), [1]); z.jugadores[0].x = 14 * T;
  assert.deepStrictEqual(oir(z, 90, (m, j) => (m.tick < 30 ? hacia(j, 15 * T + 2) : IZQ)), ['aprieta', 'liviano', 'suelta', 'pesado']);
  const r = oir(new Mundo(mini(['.........LG', 'P..........', '###########'], {}, { relojes: 3 }), [1]), 200, nada);
  assert.deepStrictEqual(r.filter((x) => x === 'tic').length, 3);
  assert(r.includes('derrota'));
});
// ---------- Gravedad invertida ----------
const aire = (k: number, n: number) => Array(n).fill('.'.repeat(k)) as string[];
/** Sala con techo a 6 casillas del suelo y una zona invertida entre las columnas 5 y 14. */
const techo = (extra: Nivel['objetos'] = {}, cambia: (f: string, i: number) => string = (x) => x, reglas?: Nivel['reglas']) => mini(['#'.repeat(24), '.....g........g.........', ...aire(24, 4), 'P....g........g.....LG..', '#'.repeat(24)].map(cambia), { g: { tipo: 'gravedad', fuerza: -1 }, ...extra }, reglas);
const pon = (s: string, k: number, que: string) => s.slice(0, k) + que + s.slice(k + que.length);
prueba('en la zona invertida se cae al techo, se camina y se salta para abajo, y al salir se vuelve al piso', () => {
  assert.deepStrictEqual(validar(techo()), []);
  const m = new Mundo(techo(), [1]), j = m.jugadores[0];
  j.x = 6 * T; correr(m, 60, nada);
  assert(j.s < 0 && j.y === T && j.piso, `${j.s} ${j.y} ${j.piso}`);
  correr(m, 20, () => DER);
  assert(j.x === 6 * T + 30 && j.y === T && j.dir === 1);
  let baja = 0;
  correr(m, 1, () => SALTAR);
  for (let t = 0; t < 60; t++) { correr(m, 1, nada); baja = Math.max(baja, j.y - T); }
  assert(baja > 2 * T && baja < 3 * T && j.y === T, `bajó ${baja}`);
  correr(m, 150, () => DER);
  assert(j.s > 0 && j.piso && j.y === 7 * T - 14 && j.x > 15 * T);
});
prueba('dan vuelta la gravedad una zona con botón, un marcador, un objeto y la tecla, propia o de todos', () => {
  const boton = new Mundo(techo({ g: { tipo: 'gravedad', fuerza: -1, canal: 'a' }, b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener' } }, (f, i) => (i === 6 ? pon(f, 17, 'b') : f)), [1, 2]);
  boton.jugadores[0].x = 6 * T; boton.jugadores[1].x = 17 * T + 2; correr(boton, 60, nada);
  assert(boton.jugadores[0].y === T);
  correr(boton, 90, (_m, _j, i) => (i ? DER : 0));
  assert(boton.jugadores[0].y === 7 * T - 14, 'al soltar el botón cae');

  const cuarto = (fila: string, o: Nivel['objetos'], r?: Nivel['reglas']) => mini(['#'.repeat(24), ...aire(24, 5), fila, '#'.repeat(24)], o, r);
  const marca = new Mundo(cuarto('P...a...........b...LG..', { a: { tipo: 'giro', a: 'arriba' }, b: { tipo: 'giro', a: 'abajo' } }), [1]);
  assert.deepStrictEqual(validar(marca.nivel), []);
  correr(marca, 100, () => DER);
  assert(marca.jugadores[0].s === -1 && marca.jugadores[0].y === T && marca.jugadores[0].x > 8 * T, 'sigue al revés lejos del marcador');

  const objeto = new Mundo(cuarto('P...p...............LG..', { p: { tipo: 'poder', da: 'techo' } }), [1]);
  assert.deepStrictEqual(validar(objeto.nivel), []);
  correr(objeto, 90, () => DER);
  assert(objeto.jugadores[0].y === T);
  correr(objeto, 60, (m) => pulso(m, ENTRAR));
  assert(objeto.jugadores[0].y === 7 * T - 14 && objeto.poderes[0].y === 7 * T - 10, 'sin el objeto caen los dos');

  for (const girar of ['propia', 'todos'] as const) {
    const m = new Mundo(cuarto('P...................LG..', {}, { girar }), [1, 2]);
    assert.deepStrictEqual(validar(m.nivel), []);
    correr(m, 1, (_m, _j, i) => (i ? 0 : ENTRAR)); correr(m, 50, nada);
    assert.deepStrictEqual(m.jugadores.map((j) => j.s), girar === 'todos' ? [-1, -1] : [-1, 1]);
    // En el aire no se puede.
    correr(m, 1, (_m, _j, i) => (i ? 0 : ENTRAR)); correr(m, 5, nada); correr(m, 1, (_m, _j, i) => (i ? 0 : ENTRAR)); correr(m, 50, nada);
    assert.deepStrictEqual(m.jugadores.map((j) => j.s), [1, 1]);
  }
});
prueba('al revés se apilan y se llevan en espejo, y con uno derecho solo chocan', () => {
  const m = new Mundo(techo(), [1, 2, 3]), [a, b, c] = m.jugadores;
  Object.assign(a, { x: 6 * T, y: T, s: -1 as number }); Object.assign(b, { x: 6 * T, y: T + 14, s: -1 as number }); Object.assign(c, { x: 20 * T });
  correr(m, 5, nada);
  assert.deepStrictEqual([a.y, b.y, a.piso, b.piso], [T, T + 14, true, true]);
  correr(m, 40, (_m, _j, i) => (i ? 0 : DER));
  assert(a.x === 6 * T + 60 && b.x === a.x, 'lo lleva');
  correr(m, 1, (_m, _j, i) => (i ? 0 : SALTAR)); correr(m, 4, nada);
  assert.strictEqual(a.y, T, 'con otro encima no salta');
  correr(m, 1, (_m, _j, i) => (i === 1 ? SALTAR : 0)); correr(m, 12, nada);
  assert(b.y > T + 14 + 2 * T, 'el de la punta sí');
  // Uno por el techo y otro por el piso, en un pasillo donde se tocan las cabezas.
  const p = new Mundo(mini(['#'.repeat(12), '............', '............', 'P........LG.', '#'.repeat(12)].map((f, i) => (i === 1 ? '####........' : i === 2 ? '............' : f)), {}, { girar: 'propia' }), [1, 2]);
  Object.assign(p.jugadores[0], { x: T, y: 2 * T, s: -1, vuelta: true }); Object.assign(p.jugadores[1], { x: T, y: 4 * T - 14 });
  p.jugadores[1].y = 2 * T + 14; // cabeza con cabeza
  correr(p, 30, (_m, _j, i) => (i ? 0 : DER));
  assert(p.jugadores[0].x > 2 * T && p.jugadores[1].x === T, 'no lo arrastra');
});
prueba('cajas y pelotas también caen al techo, y ahí la caja pide la misma fuerza', () => {
  const n = techo({ B: { tipo: 'bloque', empuje: 2 }, O: { tipo: 'diana', canal: 'z' } }, (f, i) => (i === 6 ? pon(f, 9, 'B') : i === 1 ? pon(f, 21, 'O') : i === 4 ? pon(f, 13, '(') : f));
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]), [a, b] = m.jugadores;
  a.x = 6 * T; b.x = 7 * T; correr(m, 90, nada);
  assert(m.bloques[0].y === T && m.pelotas[0].y === T, `${m.bloques[0].y} ${m.pelotas[0].y}`);
  const x = m.bloques[0].x;
  correr(m, 60, (_m, _j, i) => (i ? DER : 0));
  assert.strictEqual(m.bloques[0].x, x);
  viaja(m); correr(m, 60, () => DER);
  assert(m.bloques[0].x > x + T);
});
prueba('sin techo se cae al cielo: reinicia, o reaparece derecho si el nivel deja', () => {
  const n = (r?: Nivel['reglas']) => mini(['.....g..g.......', ...aire(16, 4), 'P....g..g....LG.', '############.###'], { g: { tipo: 'gravedad', fuerza: -1 } }, r);
  assert.deepStrictEqual(validar(n()), []);
  const m = new Mundo(n(), [1]); m.jugadores[0].x = 6 * T; correr(m, 90, nada);
  assert.strictEqual(m.fase, 'derrota');
  const r = new Mundo(n({ reaparecer: true }), [1]); r.jugadores[0].x = 6 * T;
  let cayo = false;
  for (let t = 0; t < 250; t++) { correr(r, 1, nada); cayo = cayo || r.jugadores[0].muerto > 0; }
  assert(cayo && r.fase === 'jugando' && r.jugadores[0].s === 1 && r.jugadores[0].piso && r.jugadores[0].x < T);
});
prueba('lo que está pegado al techo sirve a los que van al revés: botón, espinas, resorte e impulsor', () => {
  const con = (c: string, o: Nivel['objetos'] = {}) => { const m = new Mundo(techo(o, (f, i) => (i === 1 ? pon(f, 9, c) : f)), [1]); Object.assign(m.jugadores[0], { x: 6 * T, y: T, s: -1 }); return m; };
  const b = con('b', { b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener' }, D: { tipo: 'compuerta', canal: 'a' } } as Nivel['objetos']);
  correr(b, 60, (_m, j) => hacia(j, 9 * T + 2));
  assert(b.botones[0].techo && b.botones[0].activo && b.foto().botones[0].techo);
  const e = con('^'); correr(e, 60, () => DER); assert.strictEqual(e.fase, 'derrota');
  const s = con('S'); let baja = 0;
  for (let t = 0; t < 60; t++) { correr(s, 1, (_m, j) => (j.x < 9 * T ? DER : 0)); baja = Math.max(baja, s.jugadores[0].y); }
  assert(baja > 5 * T, `${baja}`);
  const i = con('i', { i: { tipo: 'impulsor', dir: 'der', largo: 4, alto: 2 } }); let bajo = 0;
  for (let t = 0; t < 90; t++) { correr(i, 1, (_m, j) => (j.x < 9 * T ? DER : 0)); bajo = Math.max(bajo, i.jugadores[0].y - T); }
  assert(Math.abs(bajo - 2 * T) < 6 && i.jugadores[0].x > 12 * T, `${bajo} ${i.jugadores[0].x / T}`);
  // Sin gravedad invertida en el nivel, unas espinas bajo un techo siguen en el piso.
  assert.strictEqual(new Mundo(mini(['###########', '....^...L.G', 'P..........', '###########']), [1]).espinas[0].y, T + 8);
});
prueba('los ascensores y plataformas llevan a quien cuelga de abajo, y lo empujan al bajar', () => {
  const m = new Mundo(mini([...aire(16, 8), 'P.....HH.....LG.', '#'.repeat(16)].map((f, i) => (i === 3 ? '......HH........' : i === 8 ? 'P............LG.' : f)), { H: { tipo: 'plataforma', dy: 3 } }, { girar: 'propia' }), [1]), j = m.jugadores[0], p = m.plataformas[0];
  Object.assign(j, { x: 6 * T + 4, y: p.y + p.h, s: -1, vuelta: true });
  let baja = 0;
  for (let t = 0; t < 300; t++) { correr(m, 1, nada); assert.strictEqual(j.y, p.y + p.h, `paso ${t}`); baja = Math.max(baja, p.y - 3 * T); }
  assert(baja > 2 * T);
});

// ---------- Rampas ----------
/** Sube a la derecha `h` casillas, con meseta arriba. */
const cuesta = (suave: boolean, o: Partial<{ resbala: boolean }> = {}, extra: Nivel['objetos'] = {}, cambia: (f: string, i: number) => string = (x) => x, h = 3) => {
  const a = suave ? h * 2 : h, v = '.'.repeat(12), fila = `${v}${'R'.repeat(a)}${'#'.repeat(16)}`;
  return mini(Array.from({ length: 9 }, (_, i) => cambia(i === 8 ? '#'.repeat(28 + a) : i === 7 ? pon(fila, 0, 'P') : i >= 8 - h ? fila : i === 7 - h ? pon('.'.repeat(28 + a), 22 + a, 'L.G') : '.'.repeat(28 + a), i)), { R: { tipo: 'rampa', dir: 'der', ...o }, ...extra });
};
prueba('por una rampa firme se camina en los dos sentidos sin despegarse, y quieto no se resbala', () => {
  for (const suave of [false, true]) for (const n of [1, 8]) {
    const m = new Mundo(cuesta(suave), Array.from({ length: n }, (_, i) => i + 1)), a = suave ? 6 : 3;
    assert.deepStrictEqual(validar(m.nivel), []);
    // Un compañero lo sostiene apenas despegado un instante: alcanza con que nunca caiga de verdad.
    const firme = () => m.jugadores.forEach((j) => assert(j.vy < 1.3, `se despegó en ${j.x / T}: ${j.vy}`));
    for (let t = 0; t < 40; t++) { correr(m, 5, () => DER); firme(); }
    assert(m.jugadores.every((j) => j.y === 5 * T - 14 && j.x > (12 + a) * T), `${suave} ${n}: ${m.jugadores.map((j) => [j.x / T, j.y])}`);
    for (let t = 0; t < 70 && m.jugadores.some((j) => j.x > (12 + a / 2) * T); t++) { correr(m, 2, () => IZQ); firme(); }
    const xs = m.jugadores.map((j) => j.x); correr(m, 60, nada);
    assert.deepStrictEqual(m.jugadores.map((j) => j.x), xs, 'resbaló');
    correr(m, 200, () => IZQ);
    assert(m.jugadores.every((j) => j.y === 8 * T - 14));
    assert(leerPaquete({ k: 'foto', f: JSON.parse(JSON.stringify(m.foto())) }, 5));
  }
});
prueba('en la rampa se lleva a quien va encima y se puede saltar', () => {
  for (const suave of [false, true]) {
    const m = new Mundo(cuesta(suave), [1, 2]), [a, b] = m.jugadores;
    Object.assign(b, { x: a.x, y: a.y - 14 });
    correr(m, 220, (_m, _j, i) => (i ? 0 : DER));
    assert(a.y === 5 * T - 14 && b.x === a.x && b.y === a.y - 14, `${a.x} ${b.x}`);
    correr(m, 120, (_m, _j, i) => (i ? 0 : IZQ));
    assert(b.x === a.x && b.y === a.y - 14);
    const s = new Mundo(cuesta(suave), [1]), j = s.jugadores[0]; correr(s, 135, () => DER);
    const y = j.y; assert(y < 8 * T - 14); correr(s, 1, () => SALTAR); let alto = 0;
    for (let t = 0; t < 40; t++) { correr(s, 1, nada); alto = Math.max(alto, y - j.y); }
    assert(alto > 2 * T);
  }
});
prueba('por la resbalosa no se sube solo, ni caminando ni saltando, y en cadena sí: quien está frenado hace pie', () => {
  /** El de arriba de la cadena salta en el paso `cuando`. Los demás se apoyan uno contra otro desde el pie. */
  const sube = (suave: boolean, h: number, n: number, cuando: number) => {
    const m = new Mundo(cuesta(suave, { resbala: true }, {}, undefined, h), Array.from({ length: n }, (_, i) => i + 1)), u = m.jugadores[n - 1];
    m.jugadores.forEach((j, i) => { j.x = n > 1 ? 12 * T - 12 + i * 12 : 8 * T; j.y = 8 * T - 14 - (n > 1 ? Math.ceil(i * 12 / (suave ? 2 : 1)) + 3 * Math.sign(i) : 0); });
    for (let t = 0; t < 200; t++) {
      correr(m, 1, (_m, _j, i) => (i < n - 1 || (n > 1 && t < 8) ? 0 : DER | (t >= cuando && (t - cuando) % 40 < 1 ? SALTAR : 0)));
      if (u.piso && u.y <= (8 - h) * T - 14) return true;
    }
    return false;
  };
  for (const [suave, h] of [[false, 2], [false, 3], [true, 2], [true, 3]] as [boolean, number][]) for (let c = 0; c < 50; c++) assert(!sube(suave, h, 1, c), `solo: ${suave} ${h} ${c}`);
  assert(sube(false, 2, 2, 8) && sube(false, 3, 3, 8) && !sube(false, 3, 2, 8) && !sube(false, 4, 3, 8));
});
prueba('la caja sube la rampa si la empujan los de siempre, y en la resbalosa baja si nadie la frena', () => {
  for (const suave of [false, true]) for (const ancho of [1, 2]) for (const resbala of [false, true]) for (const n of [2, 5, 8]) {
    const nivel = cuesta(suave, { resbala }, { B: { tipo: 'bloque', empuje: 2 } }, (f, i) => (i === 7 || (i === 6 && ancho > 1) ? pon(f, 9, 'B'.repeat(ancho)) : f)), id = `${suave ? 'suave' : 'empinada'} de ${ancho}, ${resbala ? 'resbalosa' : 'firme'} con ${n}`;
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
        correr(m, 1, (_m, j, i) => ((t + i * 17) % (90 + ritmo) < 75 ? DER : IZQ) | ((t + i * 9) % (9 + ritmo) < 2 ? SALTAR : 0) | (tecla && t % (50 + ritmo) === 0 ? tecla : 0));
        assert(m.jugadores.every((j) => j.muerto || j.x < c * T), `${id} con ${n}, ritmo ${ritmo}: pasó`);
      }
    }
  };
  frena('50', 1, 34);
  frena('50', 2, 34, 0, (m) => { m.bloques = []; });
  frena('51', 1, 18);
  frena('52', 1, 29);
  frena('52', 2, 75, 38, (m) => { m.bloques = []; });
  frena('53', 2, 21, 0, (m) => { m.giros = []; });
  frena('53', 1, 54, 30);
  frena('54', 2, 20, 0, (m) => { m.poderes = []; });
  frena('54', 1, 54, 0);
  frena('55', 2, 14);
  frena('55', 1, 75, 59, undefined, ENTRAR);
});
prueba('empujando en el hielo se hace pie hasta que la caja termina de subir', () => {
  for (const suave of [false, true]) for (const ancho of [1, 2]) for (const n of [2, 8]) {
    const m = new Mundo(cuesta(suave, { resbala: true }, { B: { tipo: 'bloque', empuje: 'todos' } }, (f, i) => (i === 7 ? pon(f, 9, 'B'.repeat(ancho)) : f)), Array.from({ length: n }, (_, i) => i + 1));
    correr(m, 900, () => DER);
    assert(m.bloques[0].x > (12 + (suave ? 6 : 3)) * T, `${suave} ${ancho} ${n}: ${m.bloques[0].x / T}`);
  }
});
prueba('la pelota rueda siempre cuesta abajo', () => {
  for (const suave of [false, true]) {
    const m = new Mundo(cuesta(suave, {}, { O: { tipo: 'diana', canal: 'z' } }, (f, i) => (i === 2 ? pon(f, 12 + (suave ? 4 : 2), '(') : i === 0 ? pon(f, 0, 'O') : f)), [1]);
    correr(m, 260, nada);
    assert(m.pelotas[0].x < 12 * T && m.pelotas[0].y === 8 * T - 10, `${m.pelotas[0].x / T} ${m.pelotas[0].y}`);
  }
});
/** Pista con una loma: sube y baja 3 casillas. */
const loma = (suave: boolean) => { const a = suave ? 6 : 3, s = (c: string) => c.repeat(a); return pista(90, (f, i) => (i < 3 || i > 5 ? f : pon(f, 30, s('A') + '#'.repeat(8) + s('Z')))); };
prueba('el vehículo sube solo las rampas suaves: pierde velocidad subiendo y la gana bajando', () => {
  const con = (suave: boolean) => { const n = loma(suave); n.mapa = [n.mapa[0], n.mapa[0], ...n.mapa]; n.objetos = { ...n.objetos, A: { tipo: 'rampa', dir: 'der' }, Z: { tipo: 'rampa', dir: 'izq' } }; return n; };
  assert.deepStrictEqual(validar(con(true)), []);
  for (const n of [2, 8]) {
    const m = subidos(n, con(true)), v = m.vehiculo!; let sube = 9, baja = 0, inclina = 0;
    for (let t = 0; t < 700 && v.x < 60 * T; t++) {
      correr(m, 1, todosA(DER));
      if (v.x > 33 * T && v.x < 35 * T) sube = Math.min(sube, v.vx);
      baja = Math.max(baja, v.vx); inclina = Math.max(inclina, Math.abs(m.foto().vehiculo!.inclina));
    }
    assert(v.x >= 60 * T && sube < 2 && baja > 3.1 && inclina > 0.45 && m.fase === 'jugando', `${v.x / T} ${sube} ${baja} ${inclina}`);
    assert(leerPaquete({ k: 'foto', f: JSON.parse(JSON.stringify(m.foto())) }, 5));
  }
  const e = subidos(2, con(false)); correr(e, 400, todosA(DER));
  assert(e.vehiculo!.x <= 27 * T && !e.vehiculo!.vx && e.fase === 'jugando', `${e.vehiculo!.x / T}`);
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
prueba('validar rechaza gravedad invertida y rampas mal armadas', () => {
  const mal = (mapa: string[], o: any, r?: any) => validar(mini(mapa, o, r)).length;
  const g = { tipo: 'gravedad', fuerza: -1 };
  assert.strictEqual(mal(['............', '......g..g..', 'P.L.G.g..g..', '############'], { g }), 1, 'sin techo');
  assert.strictEqual(mal(['......g..g..', 'P.L.G.g..g..', '############'], { g }), 0);
  assert.strictEqual(mal(['......g..g..', 'P.L.G.g..g..', '############'], { g: { ...g, fuerza: -4 } }), 1);
  assert.strictEqual(mal(['......g..g..', 'P.L.G.g..g..', '############'], { g }, { cuerda: 4 }), 1);
  assert.strictEqual(mal(['......g..g..', 'P.L.G.g!.g..', '##########.#'], { g }, { reaparecer: true }), 1);
  assert.strictEqual(mal(['P.L.G.a.....', '############'], { a: { tipo: 'giro', a: 'der' } }), 1);
  assert.strictEqual(mal(['P.L.G.......', '############'], {}, { girar: 'nadie' }), 1);
  assert.strictEqual(mal(['P.L.G.......', '############'], {}, { girar: 'todos', mano: 3 }), 1);
  const r = { tipo: 'rampa', dir: 'der' };
  assert.strictEqual(mal(['P.L.G.rr....', '############'], { r }), 0);
  assert.strictEqual(mal(['P.L.G.rrr...', '############'], { r }), 1);
  assert.strictEqual(mal(['P.L.G.r.....', '######.#####'], { r }), 1);
  assert.strictEqual(mal(['P.L.G.r.....', '############'], { r: { tipo: 'rampa' } }), 1);
  assert.strictEqual(mal(['......g...g.', '........r...', 'P.L.G.g...g.', '############'].map((f, i) => (i === 1 ? '............' : i === 2 ? 'P.L.G.g.r.g.' : f)), { g, r }), 1);
});
prueba('suenan el giro de la gravedad y el resbalón, y caer al techo no suena como un rebote', () => {
  const oir = (m: Mundo, ticks: number, bot: Bot) => {
    const s: string[] = [];
    let a = m.foto();
    for (let t = 0; t < ticks; t++) { correr(m, 1, bot); const b = m.foto(); s.push(...escuchar(a, b, false, () => true)); a = b; }
    return s;
  };
  const g = new Mundo(mini(['#'.repeat(14), ...aire(14, 4), 'P..........LG.', '#'.repeat(14)], {}, { girar: 'propia' }), [1]);
  assert.deepStrictEqual(oir(g, 140, (m) => (m.tick === 5 || m.tick === 60 ? ENTRAR : m.tick === 100 ? SALTAR : 0)), ['gira', 'aterriza', 'gira', 'aterriza', 'salto', 'aterriza']);
  const r = new Mundo(cuesta(false, { resbala: true }), [1]); Object.assign(r.jugadores[0], { x: 13 * T, y: 6 * T - 14 });
  const s = oir(r, 80, nada);
  assert(s.includes('resbala') && !s.includes('rebote') && !s.includes('salto'), s.join());
});
prueba('volando no se pasa por arriba del mapa', () => {
  const m = modo('sinfin-1', 2);
  correr(m, 90, (w) => (w.tick % 8 < 4 ? SALTAR : 0));
  assert(m.jugadores.every((j) => j.y >= 0));
});
prueba('el ladrillo aguanta sus golpes, solo lo gasta la pelota y al romperse todos activa el canal', () => {
  const n = mini(['..........LG', '...bb.......', '............', 'P..(...D....', '############'], { b: { tipo: 'ladrillo', golpes: 2, canal: 'a' }, D: { tipo: 'compuerta', canal: 'a' } });
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1]), p = m.pelotas[0];
  const tirar = (x: number) => { Object.assign(p, { x, y: 2 * T + 4, vx: 0, vy: -4, rx: 0, ry: 0 }); correr(m, 8, nada); };
  tirar(3 * T + 3);
  assert.deepStrictEqual(m.ladrillos.map((l) => l.golpes), [1, 2]);
  tirar(3 * T + 3);
  assert(m.ladrillos.length === 1 && !m.compuertas[0].abierta);
  tirar(4 * T + 3); tirar(4 * T + 3); correr(m, 2, nada);
  assert(!m.ladrillos.length && m.compuertas[0].abierta);
  // Apoyada encima no lo gasta, y un cabezazo de jugador tampoco.
  const q = new Mundo(mini(['..........LG', '............', '...(........', '...b........', 'P...........', '............', '############'], { b: { tipo: 'ladrillo' } }), [1]);
  correr(q, 300, nada);
  assert.strictEqual(q.ladrillos.length, 1);
  Object.assign(q.jugadores[0], { x: 3 * T + 2, y: 6 * T - 14 });
  correr(q, 60, (w) => pulso(w, SALTAR));
  assert.strictEqual(q.ladrillos.length, 1);
});
prueba('con varias pelotas la diana espera a todas las que pide, según cuántos juegan', () => {
  const n = mini(['.............DLG', 'P..(..(..(OO.D..', '################'], { D: { tipo: 'compuerta', canal: 'a' }, O: { tipo: 'diana', canal: 'a', pide: 'todos' } }, { pelotas: 'todos' });
  assert.strictEqual(validar(n).length, 1, 'con 8 jugadores no alcanzan 3 pelotas');
  assert.strictEqual(new Mundo(n, [1, 2]).pelotas.length, 2);
  const m = new Mundo(n, [1, 2, 3]);
  const antes = m.pelotas.map((p) => p.x);
  Object.assign(m.pelotas[0], { vx: 3 });
  correr(m, 40, nada);
  assert(m.pelotas[1] === undefined || m.pelotas[1].x > antes[1], 'el choque empuja a la segunda');
  for (let k = 0; k < 900 && m.pelotas.length; k++) {
    if (m.pelotas.length === 1) assert(!m.dianas[0].activo);
    correr(m, 1, () => DER);
  }
  correr(m, 2, nada);
  assert(!m.pelotas.length && m.dianas[0].activo && m.compuertas[0].abierta);
});
prueba('territorio: la pelota pinta del color del último que la tocó y gana quien tiene más', () => {
  const n: Nivel = { ...mini(['........................', '........................', '....P.....(.............', '########################'], {}, { duelo: 'territorio', tiempo: 5 }), modo: 'duelo' };
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]);
  correr(m, 30, nada);
  assert.strictEqual(m.pintadas.size, 0, 'sin que nadie la toque no pinta');
  correr(m, 260, (_m, _j, i) => (i ? DER : 0));
  assert(m.pintadas.size > 3 && [...m.pintadas.values()].every((d) => d === 2));
  viaja(m);
  // Lo pintado se puede recuperar.
  const c = [...m.pintadas.keys()][0], p = m.pelotas[0];
  Object.assign(p, { x: (c % 24) * T + 3, y: 2 * T - 4, vx: 0, vy: 2, rx: 0, ry: 0, de: 1, espera: 99 });
  correr(m, 9, nada);
  assert.strictEqual(m.pintadas.get(c), 1);
  correr(m, 60, nada);
  assert.deepStrictEqual([m.fase, m.ganan], ['fin', [2]]);
});
prueba('volando atados la cuerda es elástica: no se corta y el que aletea levanta al otro', () => {
  const n: Nivel = { ...mini([...Array(11).fill('.'.repeat(24)), '...P' + '.'.repeat(20), '#'.repeat(24)], {}, { cuerda: 3, vuelo: true, gravedad: 0.45 }), modo: 'sinfin' };
  assert.deepStrictEqual(validar(n), []);
  const m = new Mundo(n, [1, 2]);
  let sube = 999, largo = 0;
  correr(m, 400, (w, j, i) => { sube = Math.min(sube, w.jugadores[1].y); largo = Math.max(largo, Math.hypot(w.jugadores[0].x - w.jugadores[1].x, w.jugadores[0].y - w.jugadores[1].y)); return i ? 0 : w.tick % 12 < 2 ? SALTAR : 0; });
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

const tablero = (encastre: { cada: number; meta?: number }): Nivel =>
  ({ ...mini([...Array(12).fill('.'.repeat(24)), '#'.repeat(24)], {}, { encastre }), ...(encastre.meta ? {} : { modo: 'sinfin' as const }) });
/** Lleva su pieza donde el tablero queda más parejo, contando con las de los demás que ya van en caída directa. */
const encastrador = () => {
  const metas = new Map<number, { pieza: Pieza; x: number; giro: number; vio: string; ocupa: number[]; baja: boolean }>();
  return (m: Mundo, id: number): number => {
    const e = m.encastre!, p = e.turnos.find((t) => t.id === id)!.pieza;
    if (!p) { metas.delete(id); return 0; }
    let g = metas.get(id);
    if (g?.pieza === p && g.baja) return ENTRAR;
    const base = [...e.fijas];
    metas.forEach((q, de) => { if (de !== id && q.baja) q.ocupa.forEach((c) => { base[c] = 9; }); });
    // Si el tablero cambió, lo piensa de nuevo desde donde está.
    const vio = base.join('');
    if (g?.pieza !== p || g.vio !== vio) {
      const parte = e.w / e.turnos.length, medio = parte * (e.turnos.findIndex((t) => t.id === id) + 0.5);
      let mejor = Infinity;
      g = undefined;
      const cabe = (x: number, y: number, giro: number) => celdas(p.forma, giro).every(([a, b]) => x + a >= 0 && x + a < e.w && y + b < e.h && !(y + b >= 0 && base[(y + b) * e.w + x + a]));
      for (let giro = 0; giro < 4; giro++) for (let x = -1; x < e.w; x++) {
        const cs = celdas(p.forma, giro), xs = cs.map(([a]) => x + a);
        // Cada uno trabaja cerca de su lugar, para no cruzarse en el aire.
        if (Math.min(...xs) < 0 || Math.max(...xs) >= e.w || xs.some((v) => Math.abs(v + 0.5 - medio) > parte / 2 + 5)) continue;
        // Tiene que poder llegar de costado, a la altura en la que está.
        let y = p.y, llega = cabe(p.x, y, giro);
        for (let v = p.x; llega && v !== x; v += Math.sign(x - v)) llega = cabe(v + Math.sign(x - v), y, giro);
        if (!llega) continue;
        while (cabe(x, y + 1, giro)) y++;
        const ocupa = cs.map(([a, b]) => (y + b) * e.w + x + a), t = [...base];
        ocupa.forEach((c) => { t[c] = 9; });
        // Cuentan los huecos, los cambios de lleno a vacío, los pozos angostos y la altura; completar filas suma.
        const hay = (k: number, f: number) => k < 0 || k >= e.w || f >= e.h || (f >= 0 && t[f * e.w + k] > 0);
        let nota = 4.5 * (e.h - y - cs.reduce((q, [, v]) => q + v, 0) / cs.length);
        for (let f = 0; f < e.h; f++) {
          let llenas = 0, cambios = 0;
          for (let k = 0; k <= e.w; k++) { if (hay(k, f)) llenas++; if (hay(k, f) !== hay(k - 1, f)) cambios++; }
          nota += cambios * 3.2 - (llenas === e.w + 1 ? 3.4 * 4 : 0);
        }
        for (let k = 0; k < e.w; k++) {
          let tapa = false, pozo = 0;
          for (let f = 0; f < e.h; f++) {
            const lleno = hay(k, f);
            if (lleno !== hay(k, f - 1)) nota += 9.3;
            if (lleno) tapa = true; else if (tapa) nota += 7.9;
            pozo = !lleno && hay(k - 1, f) && hay(k + 1, f) ? pozo + 1 : 0;
            nota += pozo * 3.4;
          }
        }
        if (nota < mejor) { mejor = nota; g = { pieza: p, x, giro, vio, ocupa, baja: false }; }
      }
      if (!g) return ENTRAR;
      metas.set(id, g);
    }
    if (p.giro !== g.giro) return pulso(m, SALTAR);
    if (p.x !== g.x) return m.tick % 3 ? 0 : p.x < g.x ? DER : IZQ;
    g.baja = true;
    return 0;
  };
};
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
prueba('validar rechaza combinaciones mal armadas de las piezas nuevas', () => {
  const mal = (mapa: string[], o: Nivel['objetos'], r?: any, modo?: Nivel['modo']) => validar({ ...mini(mapa, o, r), modo }).length;
  assert.strictEqual(mal(['P.L.G..b..', '##########'], { b: { tipo: 'ladrillo' } }), 1, 'ladrillos sin pelota');
  assert.strictEqual(mal(['P.L.G.(b..', '##########'], { b: { tipo: 'ladrillo', golpes: 9 } }), 1);
  assert.strictEqual(mal(['P.....(...', '##########'], {}, { duelo: 'territorio' }, 'duelo'), 1, 'territorio sin tiempo');
  assert.strictEqual(mal(tablero({ cada: 1, meta: 3 }).mapa, {}, { encastre: { cada: 1 } }), 1, 'campaña sin meta');
  assert.strictEqual(mal(tablero({ cada: 1 }).mapa, {}, { encastre: { cada: 1 }, vuelo: true }, 'sinfin'), 1);
});
for (const n of [2, 8]) prueba(`encastrar sin fin y territorio se juegan enteros con ${n}`, () => {
  const e = modo('sinfin-3', n, 3), bot = encastrador();
  for (let k = 0; k < 20000 && e.fase === 'jugando'; k++) correr(e, 1, (_m, j) => bot(e, j.id));
  assert(e.puntos > 0, 'ninguna fila');
  const d = modo('duelo-5', n);
  assert.strictEqual(d.pelotas.length, n / 2);
  correr(d, 3601, (w, j) => { const q = [...w.pelotas].sort((a, b) => Math.abs(a.x - j.x) - Math.abs(b.x - j.x))[0]; return patear(w, j, q, j.id % 2 ? 1 : -1); });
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

prueba('en las pruebas individuales alcanza con que falle uno', () => {
  const suyos = niveles.filter((n) => /^(5[6-9]|6[01])-/.test(n.id));
  assert.strictEqual(suyos.length, 6);
  for (const n of suyos) {
    const m = new Mundo(n, [1, 2, 3]);
    // El primero camina sin mirar; los otros dos no se movieron.
    correr(m, 600, (_m, _j, i) => (i === 2 ? DER : 0));
    assert.strictEqual(m.fase, 'derrota', n.id);
  }
});
prueba('en Con cuidado hay margen para saltar bien', () => {
  const nivel = niveles.find((n) => n.id.startsWith('56'))!;
  // Saltando siempre a la misma distancia, de cuántas maneras se pasa entero.
  const sirven = [2, 4, 6, 8, 10, 12, 14].filter((antes) => {
    const m = new Mundo(nivel, [1, 2]);
    correr(m, 1500, (_m, j, i) => (i ? saltaCalaveras(m, j, antes) : 0));
    return m.jugadores[1].dentro;
  });
  assert(sirven.length >= 2, `solo sirven ${sirven}`);
  return `(sirve saltar a ${sirven.join(', ')} px)`;
});
niveles.forEach((nivel, k) => {
  prueba(`formato ${nivel.id}`, () => assert.deepStrictEqual(validar(nivel), []));
  if (nivel.reglas?.encastre?.meta) for (const n of [2, 3, 5, 8]) prueba(`${nivel.id} con ${n}`, () => {
    for (let azar = 1; azar <= 8; azar++) {
      const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1), azar), bot = encastrador(), h = new Huella();
      h.mirar(m);
      while (m.fase === 'jugando') { correr(m, 1, (_m, j) => bot(m, j.id)); h.mirar(m); }
      if (m.fase === 'victoria') comprobar(`${nivel.id} con ${n}`, h);
      if (m.fase === 'victoria') return `(${(m.tick / 60).toFixed(0)} s, al intento ${azar})`;
    }
    throw new Error('no se ganó nunca');
  });
  prueba(`${nivel.id} con teclas al azar`, () => {
    const h = new Huella(), ids = [1, 2, 3, 4, 5, 6, 7, 8], teclas = new Map<number, number>();
    let azar = 7, m = new Mundo(nivel, ids);
    for (let i = 0; i < 1500; i++) {
      for (const id of ids) if ((azar = (azar * 48271) % 2147483647) % 12 === 0) teclas.set(id, azar % 16);
      m.paso(teclas);
      h.mirar(m);
      if (m.fase !== 'jugando') m = new Mundo(nivel, ids, i + 2);
    }
    comprobar(`${nivel.id} al azar`, h);
  });
  prueba(`${nivel.id} roto de muchas formas`, () => {
    const h = new Huella();
    let mal = 0;
    // Algunas roturas hacen fallar a `validar`: eso también tiene que quedar igual.
    for (const r of rotos(nivel, 150)) { let e: unknown; try { e = validarNivel(r); } catch (x) { e = (x as Error).name; } h.sumar(e); if (e !== undefined && (e as unknown[]).length) mal++; }
    assert(mal > 20, `solo ${mal} rotos`);
    comprobar(`${nivel.id} roto`, h);
  });
  const plan = planes[k];
  if (!plan) return;
  for (const n of [2, 3, 5, 8]) prueba(`${nivel.id} con ${n}`, () => {
    const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1)), h = new Huella();
    h.mirar(m);
    plan.forEach((etapa, e) => {
      let t = 0;
      while (!etapa.hasta(m)) {
        correr(m, 1, etapa.bot); h.mirar(m);
        if (m.fase === 'derrota' || ++t > 7000) throw new Error(`etapa ${e}, ${m.fase}, tick ${m.tick}, ${JSON.stringify(m.jugadores.map((j) => [j.id, j.x, j.y, j.dentro, j.muerto]))} farol ${m.farol.de} semillas ${JSON.stringify(m.semillas)}`);
      }
    });
    comprobar(`${nivel.id} con ${n}`, h);
    return `(${(m.tick / 60).toFixed(0)} s)`;
  });
});

prueba('novedades sin saltear versiones', () => {
  const partes = NOVEDADES.map(({ v }) => v.split('.').map(Number));
  assert.deepStrictEqual(partes[partes.length - 1], [1, 0, 0]);
  partes.slice(0, -1).forEach(([a, x, y], i) => {
    const [pa, px, py] = partes[i + 1];
    assert(a === pa && (y ? x === px && y === py + 1 : x === px + 1), `${NOVEDADES[i + 1].v} -> ${NOVEDADES[i].v}`);
  });
  // Mientras se trabaja, la de arriba puede ser la que todavía no se publicó.
  assert(NOVEDADES.slice(0, 2).some(({ v }) => v === VERSION_PUBLICA), `falta la ${VERSION_PUBLICA}`);
  assert(NOVEDADES.every(({ cambios }) => cambios.length));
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
const relevo = 'el relevo del túnel conecta y frena abusos', va = toca(relevo);
Promise.race([va ? probarRelevo() : undefined, limite])
  .then(() => { if (va) console.log(`ok     ${relevo}`); })
  .catch((e) => { fallas++; console.log(`FALLA  relevo del túnel: ${e.message}`); })
  .then(() => { const faltan = anotar(process.argv.includes('--anotar')); if (faltan) console.log(`${faltan} huellas sin anotar: npm test -- --anotar`); })
  .then(() => { if (!van) { fallas++; console.log('Ninguna prueba con ese nombre.'); } if (fallas) console.log(`${fallas} fallas`); process.exit(fallas ? 1 : 0); });
