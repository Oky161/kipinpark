// Pone en el mundo lo que dice el mapa del nivel.
import { jefeDe } from './fases';
import { ALTO, ANCHO, ARCO, GRAVEDAD, PARED, RESORTE, T, TIRO, TIRO_AFLOJA } from './constantes';
import { Encastre, LADO } from './encastre';
import { ponerEscudos } from './sistemas/escudos';
import { ponerVidrio } from './sistemas/farol';
import { nacer } from './sistemas/jefe';
import { cuelga, escalar, medioDeLampara, repartirTeclas, zonasDe } from './nivel';
import { DER, IZQ, SALTAR } from './teclas';
import type { Mundo } from './mundo';
import type { Boton, Caja, Objeto } from './tipos';

export function armar(w: Mundo, ids: number[], azar: number): void {
  const { nivel, reglas } = w, carro = Object.values(nivel.objetos).some((o) => o.tipo === 'vehiculo');
  if (carro || reglas.compartido) w.reparto = repartirTeclas(ids, reglas, carro, azar);
  if (reglas.compartido) {
    w.mandos = ids.map((id) => ({ id, b: reglas.relevo ? IZQ | DER | SALTAR : w.reparto.get(id)!, ya: 0 }));
    if (reglas.relevo) w.relevo = { de: 0, salto: 0, quedan: reglas.relevo.saltos };
    ids = ids.slice(0, 1);
  }
  nivel.mapa.forEach((fila, f) => [...fila].forEach((c, k) => ponerSimbolo(w, c, f, k)));
  w.postas.sort((a, b) => a.x - b.x);
  zonasDe(nivel).forEach((z, letra) => ponerObjeto(w, nivel.objetos[letra], z, letra, ids));
  w.pelotas.sort((a, b) => a.x - b.x);
  separarBotones(w);
  // El del vidrio, al final: los demás se cuentan por su lugar en el mapa.
  if (reglas.campana) w.botones.sort((a, b) => +(a.canal === reglas.campana) - +(b.canal === reglas.campana));
  if (reglas.campana) ponerVidrio(w);
  if (reglas.pelotas) w.pelotas.length = Math.min(w.pelotas.length, escalar(reglas.pelotas, ids.length));
  w.lugares = w.semillas;
  if (reglas.duelo === 'semillas') w.semillas = [w.lugares[Math.floor(w.sorteo() * w.lugares.length)]];
  if (reglas.duelo) ids.forEach((id) => w.marcador.set(id, reglas.duelo === 'reloj' ? -1 : 0));
  w.total = reglas.duelo ? 0 : w.semillas.length;
  ponerJugadores(w, ids);
  if (reglas.escudos) ponerEscudos(w);
  if (reglas.encastre) {
    // Una fila menos de las que entran: arriba va el cartel.
    w.encastre = new Encastre(ids, Math.floor((w.alto - T) / LADO) - 1, reglas.encastre, () => w.sorteo());
    // No hay personajes caminando: cada uno es su pieza. Con bocas esperan quietos abajo y después salen.
    if (!reglas.encastre.bocas) for (const j of w.jugadores) j.dentro = true;
  }
}

/** Salen en fila desde P hacia la derecha; el mapa deja 8 lugares libres. Con otro `inicio`, los últimos salen desde ahí; con `puesto`, cada uno desde el suyo. */
function ponerJugadores(w: Mundo, ids: number[]): void {
  const [letra, otro] = Object.entries(w.nivel.objetos).find(([, o]) => o.tipo === 'inicio' && !o.puesto) ?? [];
  const zonas = zonasDe(w.nivel), lugar = letra ? zonas.get(letra) : undefined;
  const propio = new Map(Object.entries(w.nivel.objetos).flatMap(([l, o]) => (o.tipo === 'inicio' && o.puesto && zonas.has(l) ? [[o.puesto - 1, { x: zonas.get(l)!.x + 2, y: zonas.get(l)!.y }]] : [])));
  const arriba = lugar && otro?.tipo === 'inicio' ? ids.length - escalar(otro.cuantos ?? 'mitad', ids.length) : ids.length;
  const donde = (i: number) => propio.get(i) ?? (i < arriba ? { x: w.inicio.x + i * (ANCHO + 1), y: w.inicio.y } : { x: lugar!.x + (i - arriba) * (ANCHO + 1), y: lugar!.y });
  ids.forEach((id, i) => w.jugadores.push({
    tipo: 'jugador', id, x: donde(i).x, y: donde(i).y + T - ALTO, w: ANCHO, h: ALTO,
    vy: 0, restoX: 0, restoY: 0, dir: 1, piso: true, coyote: 0, buffer: 0, previo: 0, andando: false, dentro: false, cuelga: false,
    muerto: 0, posta: -1, tocadas: 0, hielo: false, patina: 0, en: 0, tiro: 0, lejos: 0, alza: 0, envion: 0, inercia: 0, queda: (w.reglas.relojes ?? 0) * 60, auto: 0, planea: false, golpe: 0,
    s: 1, vuelta: false, resbala: false, salto: 0,
  }));
}

/** Los símbolos con significado propio, de una casilla. */
function ponerSimbolo(w: Mundo, c: string, f: number, k: number): void {
  const x = k * T, y = f * T, techo = () => cuelga(w.nivel, f, k);
  if (c === 'P') w.inicio = { x, y };
  else if (c === '!') {
    // Varios apilados son uno solo, alto, para que no se pueda saltar; desde la primera fila sigue por encima del cuadro.
    const columna = w.postas.find((p) => p.x === x && p.y + p.h === y), alto = f ? 0 : 8 * T;
    if (columna) columna.h += T; else w.postas.push({ x, y: y - alto, w: T, h: T + alto });
  } else if (c === 'L') {
    w.cuna = { x: medioDeLampara(w.nivel, f, k) - 5, y: y + 3 };
    w.farol = { ...w.cuna, de: -1 };
  }
  else if (c === 'G') w.portal = { x, y: y - T, w: T, h: T * 2 };
  else if (c === '^') w.espinas.push({ x: x + 2, y: techo() ? y : y + 8, w: T - 4, h: 8 });
  else if (c === 'S') w.resortes.push({ x: x + 1, y: techo() ? y : y + 9, w: T - 2, h: 7, s: techo() ? -1 : 1, vy: RESORTE });
  else if (c === '~') w.pisos.push({ x, y, w: T, h: 6, t: 0 });
  else if (c === '*') w.semillas.push({ x: x + 4, y: y + 4, w: 8, h: 8, de: 0 });
  else if ('%$&'.includes(c)) w.bichos.push({ id: w.bichos.length, x: x + 2, y: y + 6, w: 12, h: 10, dir: -1, clase: '%$&'.indexOf(c) });
  else if (c === '?') w.fantasmas.push({ x: x + 1, y: y + 1, w: 14, h: 14, quieto: false, resto: 0 });
  else if (c === ')') w.escudos.push({ x: x + 4, y: y + 2, w: 8, h: 14, de: 0, x0: x + 4, y0: y + 2, vy: 0, dejo: 0, suelto: false });
  else if (c === '(') {
    const x0 = x + 3, y0 = y + 6;
    w.pelotas.push({ x: x0, y: y0, w: 10, h: 10, x0, y0, vx: 0, vy: 0, rx: 0, ry: 0, espera: 0, pegada: 0, quieta: 0, de: 0, toques: 0, s: 1, vuelta: false });
  } else if (c === '@') w.relojes.push({ x: x + 3, y: y + 3, w: 10, h: 10 });
  else if (c === '_') w.prohibidos.push({ x: x + 1, y: techo() ? y : y + 12, w: T - 2, h: 4 });
  else if (c === '-') w.pasables.push({ x, y, w: T, h: 6 });
  else if (c === '+') {
    // Una sola por fila seguida: son muchas y se miran en cada paso.
    const sigue = w.rojas.find((r) => r.y === y && r.x + r.w === x);
    if (sigue) sigue.w += T; else w.rojas.push({ x, y, w: T, h: T });
  }
  else if (c === '=') w.medios.push({ x, y, w: T, h: T / 2 });
}

/** A cuánto van los tiros de un cañón según cuántos juegan: con más gente en el camino, un poco más lento. */
export const velocidadTiro = (n: number, vel = TIRO): number => vel * (1 - TIRO_AFLOJA * Math.max(0, Math.min(6, n - 2)) / 6);

/** Ancho de una caja según cuántos la mueven: una casilla para uno, y crece de a poco hasta dos con ocho. */
export const anchoDeCaja = (pide: number): number => (pide > 1 ? Math.min(2 * T, T + 2 * pide) : T);

/** Ancho de un botón según cuántos lo pisan: dos casillas y, desde tres, una por cada uno y otra de aire. El mapa marca dónde empieza y lo más que puede ocupar; si abre la puerta que tiene pegada, se arrima a ella. */
export const anchoDeBoton = (pide: number): number => (pide > 2 ? pide + 1 : 2) * T;

/** Aire entre dos botones vecinos que mueven cosas distintas: se ve que son dos, y pisar uno solo no cuesta. */
const AIRE = 8;
function separarBotones(w: Mundo): void {
  const pegados = (a: Boton, b: Boton) => a.canal !== b.canal && a.y === b.y && a.x + a.w === b.x;
  const izq = new Set(w.botones.filter((b) => w.botones.some((a) => pegados(a, b)))), der = new Set(w.botones.filter((a) => w.botones.some((b) => pegados(a, b))));
  // En una fila de tres o más, los del medio perderían de los dos lados y quedarían más chicos: ahí todos pierden lo mismo.
  const fila = new Set(w.botones.filter((b) => izq.has(b) && der.has(b)));
  for (const b of w.botones) if (!fila.has(b) && w.botones.some((o) => fila.has(o) && (pegados(b, o) || pegados(o, b)))) fila.add(b);
  for (const b of w.botones) {
    const i = fila.has(b) ? AIRE / 4 : izq.has(b) ? AIRE / 2 : 0, d = fila.has(b) ? AIRE / 4 : der.has(b) ? AIRE / 2 : 0;
    b.x += i; b.w -= i + d;
  }
}

const junto = (w: Mundo, canal: string, z: Caja): boolean => [...zonasDe(w.nivel)].some(([letra, q]) => {
  const o = w.nivel.objetos[letra], lejos = q.x - z.x - z.w;
  return o.tipo === 'compuerta' && o.canal === canal && lejos === 0;
});
/** El botón de `"lado": "centro"`: cada casilla y media, entre dos queda justo lo que mide una caja. */
const CHICO = 8;
/** Los botones que suman tiempo: todos del mismo ancho y a la misma distancia uno de otro. */
function ponerSumas(w: Mundo, z: Caja, techo: boolean, suma: number, cuantos: number): void {
  const cada = z.w / cuantos, ancho = 12;
  for (let i = 0; i < cuantos; i++) w.botones.push({ x: Math.round(z.x + cada * (i + 0.5) - ancho / 2), y: techo ? z.y : z.y + z.h - 4, w: ancho, h: 4,
    techo, canal: '', pide: 1, hay: 0, lleno: false, fijo: true, activo: false, dura: 0, queda: 0, suma });
}

const segundos = (s: number) => Math.round(s * 60);
/** Esquina de cada casilla de la zona, por filas. */
function casillas(z: Caja): { x: number; y: number }[] {
  const cs = [];
  for (let y = z.y; y < z.y + z.h; y += T) for (let x = z.x; x < z.x + z.w; x += T) cs.push({ x, y });
  return cs;
}

/** Las letras del mapa, que ocupan un rectángulo y se definen en `objetos`. */
function ponerObjeto(w: Mundo, o: Objeto, z: Caja, letra: string, ids: number[]): void {
  const n = ids.length, techo = cuelga(w.nivel, z.y / T, z.x / T);
  /** De quién es lo que tiene dueño: con menos jugadores se reparte. */
  const dueno = (d: number) => ids[(d - 1) % n];
  const delGrupo = (d: number) => { const g = (d - 1) % 2, cuantos = Math.floor((n + 1 - g) / 2); return ids[cuantos ? g + 2 * (((d - 1 - g) / 2) % cuantos) : 0]; };
  switch (o.tipo) {
    case 'giro': w.giros.push({ ...z, arriba: o.a === 'arriba' }); break;
    case 'boton': {
      if (o.modo === 'suma') { ponerSumas(w, z, techo, o.segundos, typeof o.cuantos === 'string' ? escalar(o.cuantos, n) : o.cuantos ?? z.w / T); break; }
      // Con la cantidad justa para la escalera no sobra nadie: el botón no está, y la campana tampoco.
      if (!escalar(o.requiere, n)) break;
      const pide = escalar(o.requiere, n), ancho = o.lado === 'centro' ? CHICO : o.lado === 'todo' ? z.w : Math.min(z.w, anchoDeBoton(pide));
      w.botones.push({ x: z.x + (o.lado === 'centro' ? (z.w - ancho) / 2 : o.lado === 'der' || junto(w, o.canal, z) ? z.w - ancho : 0), y: techo ? z.y : z.y + z.h - 4, w: ancho, h: 4, techo, canal: o.canal, pide, hay: 0, lleno: false, fijo: o.modo === 'fijo', activo: false, dura: o.modo === 'tiempo' ? segundos(o.segundos ?? 3) : 0, queda: 0, suma: 0 });
      break;
    }
    case 'compuerta': w.compuertas.push({ ...z, canal: o.canal, abierta: !!o.alReves, alReves: !!o.alReves }); break;
    case 'bloque': {
      const pide = escalar(o.empuje, n), ancho = o.mide?.[0] ?? (o.entera ? z.w : Math.min(z.w, anchoDeCaja(pide))), alto = o.mide?.[1] ?? z.h, [dx, dy] = o.corre ?? [0, 0];
      w.bloques.push({ ...z, x: z.x + Math.floor((z.w - ancho) / 2) + dx, y: z.y + z.h - alto + dy, w: ancho, h: alto, tipo: 'bloque', s: 1, vuelta: false, vy: 0, restoY: 0, resto: 0, envion: 0, cae: false, pide, hay: 0, empujan: [], lado: 0, de: o.dueno ? dueno(o.dueno) : 0, ...(o.cae ? { pesa: true } : {}), ...(o.peso ? { peso: o.peso } : {}) });
      break;
    }
    case 'ascensor':
      w.ascensores.push({ ...z, h: 8, tipo: 'ascensor', base: z.y, tope: z.y + (o.baja ? 1 : -1) * o.sube * T, baja: !!o.baja,
        pide: o.cajas && typeof o.carga === 'number' ? o.carga : escalar(o.carga, n), hay: 0, traba: !!o.traba, trabado: false, vel: o.vel, ...(o.regreso ? { regreso: o.regreso } : {}) });
      break;
    case 'puente': {
      if (o.canal === undefined) {
        w.puentes.push({ ...z, h: 8, canal: '', firme: false, huecos: [], sale: 0, largo: 0, asoma: 0, apagado: segundos(o.apagado), prendido: segundos(o.prendido) });
        break;
      }
      const sale = o.extiende ? (o.extiende === 'der' ? 1 : -1) : 0, asoma = sale && o.falta ? Math.max(0, z.w - Math.round(o.falta * T)) : 0;
      w.puentes.push({ ...z, h: 8, canal: o.canal, firme: asoma > 0, huecos: [], sale, largo: asoma, asoma, apagado: 0, prendido: 0 });
      break;
    }
    case 'plataforma': {
      const eje = o.dx ? 'x' : 'y';
      w.plataformas.push({ ...z, ...(o.pared ? { w: PARED } : { h: 8 }), pared: !!o.pared, tipo: 'plataforma', eje, desde: z[eje], hasta: z[eje] + (o.dx || o.dy || 0) * T,
        canal: o.canal ?? '', ida: true, pausa: 0, vel: o.vel });
      break;
    }
    case 'canon': w.canones.push({ ...z, dir: o.dir === 'izq' ? -1 : 1, cada: segundos(o.cada), vel: velocidadTiro(n, o.vel), canal: o.canal ?? '', apagado: false }); break;
    case 'viento': w.vientos.push({ ...z, dir: o.dir, canal: o.canal ?? '', activo: false }); break;
    case 'semilla': for (const { x, y } of casillas(z)) w.semillas.push({ x: x + 4, y: y + 4, w: 8, h: 8, de: (o.parejo ? delGrupo : dueno)(o.dueno) }); break;
    case 'gravedad': w.gravedades.push({ ...z, fuerza: o.fuerza, canal: o.canal ?? '', activo: !o.canal }); break;
    case 'impulsor': {
      // Envión para subir `alto` y caer a `largo` casillas, a la misma altura y con la gravedad de siempre.
      const vy = GRAVEDAD / 2 + Math.sqrt(2 * GRAVEDAD * (o.alto ?? ARCO) * T), pasos = 2 * vy / GRAVEDAD - 1;
      w.impulsores.push({ x: z.x, y: techo ? z.y : z.y + T - 5, w: z.w, h: 5, s: techo ? -1 : 1, vx: (o.dir === 'izq' ? -1 : 1) * o.largo * T / pasos, vy });
      break;
    }
    case 'resorte':
      for (const { x, y } of casillas(z)) w.resortes.push({ x: x + 1, y: techo ? y : y + 9, w: T - 2, h: 7, s: techo ? -1 : 1, vy: GRAVEDAD / 2 + Math.sqrt(2 * GRAVEDAD * o.sube * T) });
      break;
    case 'poder': {
      const c = o.cuantos === undefined ? Math.ceil(n / 4) : escalar(o.cuantos, n);
      for (let i = 0; i < c; i++) {
        const x = Math.round(z.x + (i + 0.5) * z.w / c - 5), y = z.y + z.h - 10;
        w.poderes.push({ x, y, w: 10, h: 10, x0: x, y0: y, da: o.da, de: 0, dejo: 0, vy: 0 });
      }
      break;
    }
    case 'grieta': {
      const cs = casillas(z);
      // Quedan primero los de adelante del jefe, y de abajo para arriba.
      const s = jefeDe(w.nivel)?.mira === 'der' ? -1 : 1;
      if (o.cuantos !== undefined) cs.sort((a, b) => (a.x - b.x) * s || b.y - a.y).splice(escalar(o.cuantos, n));
      for (const { x, y } of cs) w.grietas.push({ x, y, w: T, h: T });
      break;
    }
    case 'vehiculo':
      w.vehiculo = { ...z, x0: z.x, y0: z.y, vx: 0, vy: 0, restoX: 0, restoY: 0, coyote: 0, buffer: 0,
        previo: false, quieto: 0, posta: -1, muerto: 0, partes: [0, 0, 0] };
      break;
    case 'rayo': {
      const r = { prendido: segundos(o.prendido ?? 1), apagado: segundos(o.apagado ?? 0), canal: o.canal ?? '', e: 0, ...(o.desde ? { desde: o.desde } : {}) };
      if (o.cada) for (let x = z.x; x < z.x + z.w; x += o.cada * T) w.rayos.push({ ...z, x, w: T, ...r });
      else w.rayos.push({ ...z, ...r });
      break;
    }
    case 'cronometro': if (o.dueno <= n) w.cronometros.push({ x: z.x, y: z.y + z.h - 4, w: z.w, h: 4, de: ids[o.dueno - 1], t: segundos(w.reglas.cronometros?.desde ?? 10), frenado: false, pisa: false, mal: false }); break;
    case 'medida': w.medidas.push({ x: z.x, y: z.y + z.h - 4, w: z.w, h: 4, s: o.a === 'mas' ? 1 : -1, de: 0 }); break;
    case 'dormido': w.dormido = { ...z, aguanta: segundos(o.aguanta), calma: o.calma, ruido: 0, rojo: 0, tarda: 0, dentro: 0, despierto: false }; break;
    case 'planta': w.plantas.push({ ...z, fuera: segundos(o.fuera), dentro: segundos(o.dentro) }); break;
    case 'tamano': w.tamanos.push({ ...z, a: o.a }); break;
    case 'jefe': w.jefe = nacer(o, z, w.desde.fase, n); break;
    case 'diana': w.dianas.push({ ...z, canal: o.canal, activo: false, faltan: escalar(o.pide ?? 1, n) }); break;
    case 'ladrillo':
      for (const { x, y } of casillas(z)) w.ladrillos.push({ x, y, w: T, h: T, golpes: o.golpes ?? 1, grupo: letra, entero: o.golpes ?? 1, vuelve: segundos(o.vuelve ?? 0), ...(o.apura ? { apura: true } : {}) });
      if (o.canal) w.muros.push({ grupo: letra, canal: o.canal });
  }
}
