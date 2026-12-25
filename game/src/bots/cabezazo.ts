// "Cabezazo desde el techo": uno con el imán lleva la pelota por el techo, otro la patea desde el borde y los que no van arriba sostienen la puerta. Hacen los papeles que las personas dejan.
import type { Jugador, Mundo } from '../sim/mundo';
import { pasar, patear, pulso } from './andar';
import { comun } from './comun';
import { BAJAR, DER, Equipo, IZQ, Juega, SALTAR, T, vivo } from './equipo';

/** El botón de los que se quedan, el borde del pozo, la puerta, dónde cae la pelota y la diana. */
const BOTON = 12 * T, BORDE = 25 * T, PUERTA = 42 * T, CAE = 44 * T, DIANA = 49 * T, TODOS = 60 * T;
/** El imán está antes de la pelota. */
const IMAN = 18 * T;
const casilla = (m: Mundo, x: number, y: number): string => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '#';
export const lista = (m: Mundo): boolean => m.dianas[0].activo;
/** Del otro lado del pozo, por abajo o por arriba. */
export const paso = (q: Jugador): boolean => q.x > PUERTA + T;
const enElBoton = (q: Jugador): boolean => q.piso && q.s > 0 && q.x > BOTON - 40 && q.x < BOTON + 4 * T;
/** Por el techo hacia `x`, saltando lo que falta o sobresale. */
export const porElTecho = (m: Mundo, j: Jugador, x: number): number => {
  if (Math.abs(j.x - x) < 3) return 0;
  const s = x > j.x ? 1 : -1, frente = s > 0 ? j.x + 15 : j.x - 4;
  return (s > 0 ? DER : IZQ) | (j.piso && (casilla(m, frente, j.y - 2) === '.' || casilla(m, frente, j.y + 4) === '#') ? pulso(m, SALTAR) : 0);
};
/** Quien lleva el imán: espera arriba, empuja la pelota hasta que cae y la manda a la diana. */
export const conIman = (m: Mundo, j: Jugador): number => {
  const [p] = m.pelotas, abierta = m.compuertas.find((c) => c.canal === 'x')!.abierta;
  if (!p) return 0;
  const sobre = p.s < 0, bajo = p.s > 0 && p.x > CAE - 20;
  if (j.s > 0) return bajo && (Math.abs(p.vx) < 0.5 || p.x - j.x > 30) ? patear(m, j, p, DIANA > p.x ? 1 : -1) : 0;
  if (bajo) return j.x > CAE + T - 6 ? pulso(m, BAJAR) : abierta || j.x < PUERTA - 30 ? porElTecho(m, j, CAE + T + 4) : 0;
  if (!sobre) return porElTecho(m, j, BORDE - 3 * T);
  // Atrás de la pelota: la patea cuando está quieta.
  const atras = p.x - j.x;
  if (atras < 0) return porElTecho(m, j, p.x - 30) | pulso(m, SALTAR);
  if (Math.abs(p.vx) > 0.5) return atras > 40 ? porElTecho(m, j, p.x - 40) : 0;
  // Con un hueco adelante la patea en vez de llevarla: salta justo antes de tocarla.
  const tope = [12, 28, 40].some((d) => casilla(m, p.x + 5 + d, p.y - 6) === '.');
  if (tope && j.piso && atras < 34 && Math.abs(p.vx) > 0.1) return 0;
  return tope && j.piso && atras < 14 ? DER | pulso(m, SALTAR) : DER;
};
/** La pelota está abajo, de este lado. */
export const porPatear = (m: Mundo): boolean => { const [p] = m.pelotas; return !!p && p.s > 0 && p.x < CAE - 20; };
export const patea = (m: Mundo, j: Jugador): number => {
  const [p] = m.pelotas;
  return j.x < BORDE - 45 ? pasar(m, j, BORDE) : p && !p.espera && Math.abs(p.vx) < 0.1 ? patear(m, j, p, 1) : 0;
};

/** Por el puente de abajo. Se deja caer al pozo sin saltar: la flecha de arriba lo daría vuelta. */
export const cruzar = (m: Mundo, j: Jugador, x: number): number => (j.s < 0 ? porElTecho(m, j, x) : pasar(m, j, x) & (j.x > BORDE - 2.5 * T && j.x < 30 * T ? ~SALTAR : ~0));
/** Ya no hace falta: lo deja del otro lado o, si la puerta se cerró, sobre el puente. */
export const soltar = (m: Mundo, j: Jugador): number =>
  (j.s > 0 || j.x > CAE + 4 || (j.x > BORDE + 2 * T && j.x < PUERTA && !m.compuertas.find((c) => c.canal === 'x')!.abierta) ? pulso(m, BAJAR) : porElTecho(m, j, CAE + T + 4));
const reparte = (m: Mundo, j: Jugador, e: Equipo): number | null => {
  const [q] = m.poderes, gente = e.gente(m), suyos = e.suyos(m), arriba = m.jugadores.find((v) => v.id === q.de);
  if (m.compuertas.find((c) => c.canal === 'todos')!.abierta && j.x > 60 * T) return m.poder(j) ? pulso(m, BAJAR) : null;
  if (lista(m)) {
    if (m.poder(j)) return soltar(m, j);
    if (paso(j)) {
      const enFila = (desde: number): number => {
        const x = e.lugarLibre(m, desde, suyos.filter((v) => v !== j && (v.x > j.x || (v.x === j.x && v.id < j.id))).length, 13);
        return Math.abs(j.x - x) < 3 ? 0 : pasar(m, j, x);
      };
      // Los espera a todos lejos del escalón: si vuelve, les tapa la salida del pozo.
      if (m.jugadores.some((v) => vivo(v) && v.x < 46 * T)) return enFila(54 * T);
      if (!gente.some((v) => v.x > TODOS - 10)) return null;
      // El botón de todos entra justo: cada uno en su lugar, desde el fondo.
      return enFila(TODOS + 6.6 * T);
    }
    // Alguien tocó la flecha al saltar y quedó en el techo: hasta que pase la puerta, no se va nadie.
    const espera = m.jugadores.some((v) => vivo(v) && v.s < 0 && v.x < PUERTA + T), cruza = j.x > BORDE || (!espera && gente.some((v) => v.x > BORDE + 2 * T));
    return cruza ? cruzar(m, j, 47 * T) : sostiene(m, j, e);
  }
  if (m.poder(j)) return conIman(m, j);
  // El que lo soltó del otro lado sigue con la pelota, salvo que ahí haya una persona.
  if (paso(j)) return gente.some(paso) ? 0 : conIman(m, j);
  if (arriba || m.jugadores.some(paso)) {
    const libres = gente.filter((v) => v !== arriba && !paso(v));
    if (arriba && arriba.s < 0 && porPatear(m) && libres.every((v) => enElBoton(v) && e.toco(v.id) > 60)) {
      if (e.toma('patea', j, suyos.filter((v) => v !== arriba && !paso(v)).sort((a, b) => b.x - a.x || a.id - b.id))) return patea(m, j);
    } else e.tareas.delete('patea');
    return sostiene(m, j, e);
  }
  // Nadie lo tiene. Si las personas se quedan en la pelota o en el botón, lo busca un bot.
  if (gente.length && gente.every((v) => vivo(v) && (v.x > IMAN + 12 || enElBoton(v)) && e.quieto(v) > 240)) e.tareas.set('falta', 1);
  if (e.tareas.has('falta') && e.toma('iman', j, [...suyos].sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x) || a.id - b.id))) return pasar(m, j, q.x);
  return e.tareas.has('falta') ? sostiene(m, j, e) : e.seguir(m, j, 0, IMAN - 20, IMAN - 20);
};
/** Sobre el botón van los que falten; quien ya lo pisa no se mueve, aunque esté arriba de otro, y los demás esperan donde están. */
const sostiene = (m: Mundo, j: Jugador, e: Equipo): number => {
  const b = m.botones.find((v) => v.canal === 'x')!, en = (v: Jugador) => v.s > 0 && v.piso && v.x + v.w > b.x + 2 && v.x < b.x + b.w - 2;
  if (en(j)) return 0;
  const libres = e.suyos(m).filter((v) => v.s > 0 && !m.poder(v) && !paso(v) && !en(v) && v.id !== e.tareas.get('patea')).sort((p, q) => Math.abs(p.x - b.x - 24) - Math.abs(q.x - b.x - 24) || p.id - q.id);
  const k = libres.indexOf(j), pisan = m.jugadores.filter(en).length;
  if (k < b.pide - pisan) return pasar(m, j, e.lugarLibre(m, BOTON + Math.min(41, b.w - 8), k, 13));
  return j.piso && e.sobre(m, j) ? e.despejar(m, j) : 0;
};
const resto = comun();
export const juegaCabezazo: Juega = (m, j, e) => reparte(m, j, e) ?? resto(m, j, e);
