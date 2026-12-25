// Cada mecánica explicada con un dibujo en movimiento, para el cielo del primer nivel donde aparece. Sin texto.
import type { Muestra, Nivel } from '../../sim/mundo';
import { pintarCampana } from './piezas/campana';
import type { Pintor as Pieza } from './piezas/comun';
import { ARBOL, pintarBandera, pintarPuerta, pintarRampa, pintarSuelo } from './piezas/fondo';
import { pintarGiro, pintarGravedad, pintarImpulsor, pintarVentilador } from './piezas/gravedad';
import * as M from './piezas/mecanismos';
import { pintarBicho, pintarCanon, pintarEmisor, pintarProhibido, pintarTiro, zigzag } from './piezas/peligros';
import { pintarGrieta, pintarLadrillo } from './piezas/pelotas';
import { pintarCarro } from './piezas/vehiculo';

/** Alto de una escena, en píxeles del juego. */
export const ESCENA = 42;
export interface Como { izq?: boolean; techo?: boolean; otro?: boolean; k?: number; giro?: number; color?: number; dado?: boolean; alfa?: number; centro?: boolean }
/** Con qué se dibuja una escena: `x` desde el medio, `y` desde el piso, siempre el pie de la pieza; `t`, en milisegundos. */
export interface Escena {
  t: number;
  tuki(x: number, y: number, pose: string, como?: Como): void;
  cosa(clave: string, x: number, y: number, como?: Como): void;
  pieza(clave: string, w: number, h: number, pintor: () => Pieza, x: number, y: number, como?: Como): void;
  bloque(x: number, y: number, w: number, h: number, color?: number, alfa?: number): void;
  /** Un ojo por cada uno que pide la pieza, adentro de ella, igual que en el juego: `hay`, quiénes están ('mio' o 'otro'). `x`, el medio. */
  ojos(x: number, y: number, w: number, h: number, pide: number, hay: ('mio' | 'otro')[], material: 'madera' | 'ascensor'): void;
}
/** Devuelve qué teclas están apretadas. */
export type Pintor = (e: Escena) => boolean[] | void;

const camina = (t: number) => (Math.floor(t / 110) % 2 ? 'paso' : 'quieto');
/** Avance de 0 a 1 entre dos momentos. */
const entre = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
/** Altura de un salto a `k` de camino. */
const arco = (k: number, alto: number) => 4 * alto * k * (1 - k);
const anda = (k: number) => k > 0 && k < 1;
const CAJA = { x: 0, y: 0, w: 0, h: 0 };
const ALTO_RAYO = 40;
const ROJO = 0xff4d6d, VERDE = 0x63c98a, OCRE = 0xffd76a, LILA = 0xa07bf0;

/** Suelo o pared, con el mismo pasto que en el nivel: `x`, su borde izquierdo. */
const suelo = (e: Pick<Escena, 'pieza'>, x: number, y: number, w: number, h: number) =>
  e.pieza('muestra-suelo', w, h, () => pintarSuelo, x + w / 2, y);
/** Muere como en el juego: salta dando vueltas, con el ojo en cruz, y cae. `t`, milisegundos desde que lo tocaron. */
const muere = (e: Escena, x: number, y: number, t: number, izq = false, como: Como = {}) => {
  if (t < 0 || t > 1100) return;
  const s = Math.max(0, t / 1000 - 0.12), d = izq ? -1 : 1;
  e.tuki(x - d * s * 30, y + 9 + 170 * s - 330 * s * s, 'golpe', { izq, giro: -d * s * 420, centro: true, ...como });
};

// ---------- Lo que hace cada tecla ----------

const mover: Pintor = ({ t: hora, tuki }) => {
  const t = hora % 3600, der = t < 1800, k = entre(t % 1800, 200, 1500);
  tuki((der ? 1 : -1) * (-20 + 40 * k), 0, anda(k) ? camina(t) : 'quieto', { izq: !der });
  return [anda(k) && !der, anda(k) && der];
};
const saltar: Pintor = ({ t: hora, tuki, pieza }) => {
  const t = hora % 2600, va = entre(t, 200, 700), k = entre(t, 800, 1350);
  suelo({ pieza }, 8, 0, 22, 12);
  tuki(-24 + 14 * va + 28 * k, k < 1 ? 12 * k + arco(k, 14) : 12, anda(k) ? 'aire' : anda(va) ? camina(t) : 'quieto');
  return [k > 0 && k < 0.6];
};
const aletear: Pintor = ({ t: hora, tuki }) => {
  // Tres aleteos seguidos en el aire y una bajada larga.
  const t = hora % 3000, k = entre(t, 300, 1500), baja = entre(t, 1500, 2500), sube = k * 3, golpe = sube % 1;
  const y = baja > 0 ? 21 * (1 - baja * baja) : k > 0 ? Math.floor(sube) * 7 + 7 * Math.sin(golpe * Math.PI / 2) : 0;
  tuki(-18 + 36 * entre(t, 300, 2500), y, y > 0 ? (Math.floor(t / 60) % 2 ? 'gira' : 'aire') : 'quieto');
  return [anda(k) && golpe < 0.5];
};
const pasable = (e: Escena, x: number, y: number) => e.pieza('pasable', 16, 8, () => M.pintarPasable, x, y - 8);
const bajar: Pintor = (e) => {
  const t = e.t % 2400, k = entre(t, 700, 1050);
  pasable(e, -8, 18); pasable(e, 8, 18);
  e.tuki(0, 18 * (1 - k * k), anda(k) ? 'aire' : 'quieto');
  return [t > 600 && t < 1000];
};
/** Deja en el piso la habilidad que lleva. */
const soltar = (da: string): Pintor => ({ t: hora, tuki, cosa }) => {
  const t = hora % 2800, k = entre(t, 800, 1150), va = entre(t, 1400, 1900);
  tuki(-8 - 14 * va, 0, anda(va) ? camina(t) : 'quieto', { izq: va > 0 });
  if (k > 0) cosa(`poder-${da}`, 10 * k, arco(k, 8) * (1 - k));
  else if (da === 'salto') cosa('lleva-salto', -8, 0);
  else cosa(`poder-${da}`, -8, 17);
  return [t > 700 && t < 1100];
};
const agarrar: Pintor = ({ t: hora, tuki, bloque }) => {
  const t = hora % 4000, sale = entre(t, 500, 850), trae = entre(t, 850, 1250), lanza = entre(t, 2300, 2900), yo = -20, lejos = 38, largo = lejos * sale * (1 - trae);
  tuki(yo, 0, 'quieto');
  // Igual que en la partida: el tallo sale de la cabeza, se dobla hacia adelante y cierra las hojas sobre quien trae.
  if (largo > 6) {
    const fin = largo - (trae ? 7 : 0), abre = trae ? 5 : 3, x = yo + fin;
    for (let i = 0; i <= 26; i++) { const k = i / 26; bloque(yo + fin * k * k - 1, 14 + 5 * Math.sin(Math.PI * Math.min(1, k * 1.2)) - 6 * k * k, 2, 2, 0x3d8f56, 1); }
    for (const s of [-1, 1]) { bloque(x - 1, 8 + s * abre, 3, 3, 0x6fcf6a, 1); bloque(x + 1, 8 + s * (abre + 1), 4, 2, 0x6fcf6a, 1); }
    bloque(x - 1, 9 - abre, 2, abre * 2, 0x6fcf6a, 1);
  }
  // Lo guarda chiquito arriba de la cabeza y, con otro toque, lo lanza lejos.
  if (lanza > 0) tuki(yo + 42 * lanza, 15 * (1 - lanza) + arco(lanza, 14), lanza < 1 ? 'aire' : 'quieto', { otro: true, izq: true, k: Math.min(1, 0.6 + lanza) });
  else if (trae < 1) tuki(yo + lejos * (1 - trae), 5 * trae, trae ? 'aire' : 'quieto', { otro: true, izq: true, k: 1 - 0.4 * trae });
  else tuki(yo, 15, 'quieto', { otro: true, izq: true, k: 0.6 });
  return [(t > 450 && t < 800) || (t > 2200 && t < 2550)];
};
const girar = (todos: boolean): Pintor => ({ t: hora, tuki, bloque }) => {
  const t = hora % 3200, alto = ESCENA - 3, sube = entre(t, 500, 900), baja = entre(t, 2100, 2500), k = sube * sube - baja * baja;
  bloque(-28, alto, 56, 3);
  const techo = t > 500 && t < 2100;
  for (const otro of todos ? [false, true] : [false]) tuki(todos ? (otro ? 12 : -12) : 0, k * (alto - 14), anda(k) ? 'aire' : 'quieto', { techo, otro });
  return [(t > 400 && t < 750) || (t > 2000 && t < 2350)];
};

/** La escena de una tecla, según lo que hace en ese nivel. */
export function escenaDeTecla(tecla: string, { reglas, mapa, objetos }: Nivel): Pintor {
  if (tecla === 'mover') return mover;
  if (tecla === 'saltar') return reglas?.vuelo ? aletear : saltar;
  if (tecla === 'bajar') {
    const poder = Object.values(objetos).find((o) => o.tipo === 'poder');
    return poder?.tipo === 'poder' && !mapa.some((f) => f.includes('-')) ? soltar(poder.da) : bajar;
  }
  const gira = girar(reglas?.girar === 'todos');
  if (!reglas?.girar) return agarrar;
  // Las dos cosas: una vez cada una.
  return reglas.mano ? (e) => { const t = e.t % 7000; return t < 3800 ? agarrar({ ...e, t }) : gira({ ...e, t: t - 3800 }); } : gira;
}

// ---------- Mecánicas ----------

const boton = (e: Escena, x: number, activo: boolean, fijo = false, y = 0) => {
  e.pieza(`tapa-${activo}`, 14, M.altoDeTapa(0, 1, activo), () => M.pintarTapa(activo), x, y);
  e.pieza(`base-${activo}-${fijo}`, 18, 8, () => M.pintarBase(activo, fijo), x, y);
};
const cajon = (e: Escena, x: number, y = 0, lado = 16) => e.pieza('cajon', lado, lado, () => M.pintarCajon(), x, y);
/** La caja que piden entre dos: más ancha y con un ojo por cada uno. */
const cajaDeDos = (e: Escena, x: number, hay: ('mio' | 'otro')[], y = 0) => {
  e.pieza('cajon-liso', 20, 16, () => M.pintarCajon(-1, true), x, y); e.ojos(x, y, 20, 16, 2, hay, 'madera');
};
/** Del ancho de la real: una casilla. */
const puerta = (e: Escena, x: number, abierta: boolean) => e.pieza('compuerta', 16, 32, () => M.pintarCompuerta, x, 0, { alfa: abierta ? 0.18 : 1 });
const canon = (e: Escena, x: number, apagado = false) => e.pieza(`canon-${apagado}`, 16, 16, () => pintarCanon(apagado), x, 0, { izq: true });
const tiro = (e: Escena, x: number, y = 6) => e.pieza('tiro', 8, 6, () => pintarTiro, x, y);
/** Una barra de tiempo que se vacía: `k`, lo que queda. */
const barra = (e: Escena, x: number, y: number, k: number, color = OCRE, w = 26) => { e.bloque(x - w / 2, y, w, 5, 0x7f9fa0, 0.7); e.bloque(x - w / 2 + 1, y + 1, (w - 2) * k, 3, color, 1); };
/** Flecha de bloques, para arriba o para abajo. */
const flecha = (e: Escena, x: number, y: number, arriba: boolean, color: number) => {
  for (let i = 0; i < 4; i++) e.bloque(x - i - 1, y + (arriba ? 7 - i : i), i * 2 + 2, 1, color);
  e.bloque(x - 1, y + (arriba ? 0 : 4), 2, 4, color);
};
/** Rayo entre el piso y un techo. `estado`: 0 apagado, 1 avisa, 2 prendido. */
const rayo = (e: Escena, x: number, estado: number) => {
  const on = estado > 0;
  suelo(e, x - 12, ALTO_RAYO, 24, 4);
  e.pieza(`emisor-${on}`, 16, 7, () => pintarEmisor(on), x, ALTO_RAYO - 7);
  e.pieza(`emisor-${on}`, 16, 7, () => pintarEmisor(on), x, 7, { dado: true });
  if (estado === 1 && Math.floor(e.t / 60) % 2) for (let y = 6; y < ALTO_RAYO - 6; y += 6) e.bloque(x - 0.5, y, 1, 3, ROJO);
  if (estado === 2) zigzag(ALTO_RAYO - 10, Math.floor(e.t / 60) * 2, (i, d) => e.bloque(x + d - 1.5, ALTO_RAYO - 7 - i, 3, 2, ROJO, 1));
};

/** Las que muestran un pozo: sin la línea del piso. */
export const SIN_PISO: readonly Muestra[] = ['puente', 'puente-tiempo', 'banderin', 'cuerda', 'piso-fragil'];
export const MECANICAS: Record<Muestra, Pintor> = {
  hombro: (e) => {
    const t = e.t % 3000, a = entre(t, 300, 750), b = entre(t, 1000, 1500), alto = 26;
    e.pieza('compuerta', 16, alto, () => M.pintarCompuerta, 23, 0);
    e.tuki(5, 0, 'quieto', { otro: true });
    e.tuki(b > 0 ? 5 + 18 * b : -18 + 23 * a, b > 0 ? 14 + (alto - 14) * b + arco(b, 9) : 14 * a + arco(a, 9), anda(a) || anda(b) ? 'aire' : 'quieto');
  },
  boton: (e) => {
    const t = e.t % 3200, a = entre(t, 200, 700), va = entre(t, 1000, 2200), si = a >= 1;
    boton(e, -20, si); puerta(e, 8, si);
    e.tuki(-32 + 12 * a, si ? 2 : 0, anda(a) ? camina(t) : 'quieto', { otro: true });
    e.tuki(-6 + 34 * va, 0, anda(va) ? camina(t) : 'quieto');
  },
  caja: (e) => {
    // Uno solo no puede; entre dos, sí.
    const t = e.t % 3600, llega = entre(t, 900, 1300), va = entre(t, 1300, 2800), x = -4 + 20 * va;
    cajaDeDos(e, x + 10, t < 200 ? [] : llega < 1 ? ['mio'] : va < 1 ? ['mio', 'otro'] : []);
    e.tuki(x - 6, 0, t > 200 && va < 1 ? camina(t) : 'quieto');
    e.tuki(x - 18 - 14 * (1 - llega), 0, va < 1 && t > 900 ? camina(t) : 'quieto', { otro: true });
  },
  resorte: (e) => {
    const t = e.t % 2400, va = entre(t, 200, 600), k = entre(t, 700, 1600);
    suelo(e, 14, 0, 18, 24); e.pieza('hongo', 16, 10, () => M.pintarHongo, -8, 0);
    e.tuki(-28 + 20 * va + 30 * k, k > 0 ? 9 + 15 * k + arco(k, 24) : 9 * va, k > 0 && k < 1 ? 'aire' : anda(va) ? camina(t) : 'quieto');
  },
  ascensor: (e) => {
    const t = e.t % 3600, sube1 = entre(t, 200, 700), sube2 = entre(t, 1000, 1500), y = 22 * (entre(t, 1600, 2400) - entre(t, 3100, 3500));
    e.pieza('ascensor-false-false', 32, 8, () => M.pintarAscensor(false, false), 8, y);
    e.ojos(8, y, 32, 8, 2, sube2 >= 1 ? ['mio', 'otro'] : sube1 >= 1 ? ['mio'] : [], 'ascensor');
    e.tuki(-28 + 30 * sube1, sube1 < 1 ? 8 * sube1 : 8 + y, anda(sube1) ? camina(t) : 'quieto');
    e.tuki(-28 + 44 * sube2, sube2 < 1 ? 8 * sube2 : 8 + y, anda(sube2) ? camina(t) : 'quieto', { otro: true });
  },
  puente: (e) => {
    // Está mientras el otro no se mueva del botón.
    const t = e.t % 3800, pisa = t > 500 && t < 3300, va = entre(t, 1000, 2500);
    suelo(e, -34, -8, 22, 8); suelo(e, 18, -8, 16, 8);
    e.pieza(`puente-${pisa}`, 30, 5, () => M.pintarPuente(pisa), 3, -5);
    boton(e, -24, pisa);
    e.tuki(-24, pisa ? 2 : 0, 'quieto', { otro: true });
    e.tuki(-12 + 38 * va, 0, anda(va) ? camina(t) : 'quieto');
  },
  'puente-tiempo': (e) => {
    const t = e.t % 3800, pisa = t > 500 && t < 1100, queda = t < 500 ? 0 : 1 - entre(t, 1100, 3300), va = entre(t, 1300, 2700);
    suelo(e, -34, -8, 22, 8); suelo(e, 18, -8, 16, 8);
    e.pieza(`puente-${queda > 0}`, 30, 5, () => M.pintarPuente(queda > 0), 3, -5);
    boton(e, -24, pisa); if (queda > 0) barra(e, 3, 24, queda);
    e.tuki(-24 + 50 * va, pisa ? 2 : 0, anda(va) ? camina(t) : 'quieto');
  },
  espinas: (e) => {
    const t = e.t % 2400, va = entre(t, 100, 600), k = entre(t, 600, 1300);
    e.cosa('espina', 2, 0);
    e.tuki(-28 + 14 * va + 34 * k, arco(k, 18), anda(k) ? 'aire' : anda(va) ? camina(t) : 'quieto');
  },
  'piso-fragil': (e) => {
    // Se rompe un rato después de pisarlo y, cuando los pedazos se juntan, vuelve.
    const t = e.t % 4800, va = entre(t, 100, 2000);
    for (const [i, x] of [-16, 0, 16].entries()) {
      const roto = entre(t, 750 + i * 500, 3300 + i * 500), aviso = t > 350 + i * 500 && !roto;
      if (!anda(roto)) { e.pieza(`piso-${aviso}`, 16, 6, () => M.pintarPiso(aviso), x + (aviso ? Math.floor(t / 40) % 2 : 0), 12); continue; }
      for (let k = 0; k < 3; k++) {
        const q = M.trozo(k, roto);
        if (q) e.pieza(`trozo-${k}`, 5, 6, () => M.pintarTrozo(k), x + (k - 1) * 5 + q.x, 15 - q.y, { giro: q.giro, alfa: q.alfa, centro: true });
      }
    }
    suelo(e, -34, 0, 10, 18); suelo(e, 24, 0, 10, 18);
    e.tuki(-29 + 58 * va, 18, anda(va) ? camina(t) : 'quieto');
  },
  'caja-boton': (e) => {
    const t = e.t % 3000, va = entre(t, 200, 1700), x = -14 + 16 * va, si = va >= 1;
    boton(e, 2, si); puerta(e, 24, si); cajon(e, x, si ? 2 : 0);
    e.tuki(x - 14, 0, anda(va) ? camina(t) : 'quieto');
  },
  banderin: (e) => {
    // Toca el banderín, se cae y vuelve ahí.
    const t = e.t % 4200, va = entre(t, 100, 1000), k = entre(t, 1000, 1600), vuelve = entre(t, 2700, 3150), toco = t > 550;
    suelo(e, -34, -8, 44, 8); suelo(e, 26, -8, 8, 8);
    e.pieza(`bandera-${toco ? 6 : -1}-0`, 16, 22, () => pintarBandera(toco ? 6 : -1, 0), -10, 0);
    if (t < 1000) e.tuki(-28 + 32 * va, 0, camina(t));
    else if (t < 1600) e.tuki(4 + 14 * k, arco(Math.min(1, k * 0.6), 12) - 26 * k * k, 'aire', { alfa: 1 - k * k });
    else if (t < 2700) muere(e, 18, -26, t - 1600);
    else e.tuki(-10, 26 * (1 - vuelve * vuelve), vuelve < 1 ? 'aire' : 'quieto', { alfa: vuelve });
  },
  rayo: (e) => {
    const t = e.t % 3400, va = entre(t, 1300, 2300);
    rayo(e, 2, t < 1200 ? 2 : t < 2700 ? 0 : t < 3100 ? 1 : 2);
    e.tuki(-20 + 46 * va, 0, anda(va) ? camina(t) : 'quieto');
  },
  semillas: (e) => {
    // Cada una llena su hueco del portón; con la última, se abre.
    const t = e.t % 4200, va = entre(t, 200, 1900), xs = [-26, -15, -4], van = xs.filter((x) => -34 + 40 * va > x - 4).length, abre = Math.round(8 * entre(t, 2000, 2350)) / 8;
    e.pieza(`puerta-${van}-${abre}`, ARBOL.w, ARBOL.h, () => pintarPuerta(3, van, abre), 20, 0, { k: 0.8 });
    xs.forEach((x, i) => { if (i >= van) e.cosa('semilla', x, 4 + Math.round(Math.sin(t / 260 + i))); });
    e.tuki(-34 + 36 * va, 0, anda(va) ? camina(t) : 'quieto');
  },
  bicho: (e) => {
    // Si le caen encima, salta patas arriba y se va para abajo.
    const t = e.t % 2900, k = entre(t, 400, 1050), b = entre(t, 1050, 1500), y = k < 1 ? arco(k, 22) + 10 * k : 10 * (1 - b) + arco(b, 10), x = 14 - 8 * entre(t, 0, 1050);
    const q = (t - 1050) / 1000, pata = Math.floor(t / 140) % 2;
    if (q < 0) e.pieza(`bicho-${pata}`, 12, 10, () => pintarBicho(pata), x, 0, { izq: true });
    else if (q < 1.3) e.pieza('bicho-0', 12, 10, () => pintarBicho(0), 6 + 22 * q, 5 + 150 * q - 380 * q * q, { izq: true, dado: true, giro: 50 * q, centro: true });
    e.tuki(-22 + 28 * k + 12 * b, y, anda(k) || anda(b) ? 'aire' : 'quieto');
  },
  cinta: (e) => {
    const t = e.t % 3000, k = entre(t, 200, 2200), paso = Math.floor(e.t / 60) % 8;
    e.pieza('cinta', 56, 7, () => M.pintarCinta, 0, 0);
    for (let x = -28 + paso; x < 27; x += 8) e.bloque(x, 3, 2, 2, OCRE, 1);
    e.tuki(-20 + 42 * k, 7, 'quieto');
  },
  plataforma: (e) => {
    const t = e.t % 4000, va = entre(t, 700, 1900) - entre(t, 2500, 3700), si = t > 500 && t < 2300, x = 18 * va;
    boton(e, -24, si); e.tuki(-24 - (si ? 0 : 10), si ? 2 : 0, 'quieto', { otro: true });
    e.pieza('plataforma', 24, 8, () => M.pintarPlataforma, x, 14);
    e.tuki(x, 22, 'quieto');
  },
  viento: (e) => {
    const giro = Math.floor(e.t / 50) % 3, y = 20 + 6 * Math.sin(e.t / 400);
    e.pieza(`ventilador-true-${giro}`, 32, 8, () => pintarVentilador(true, giro), 0, 0);
    for (let i = 0; i < 6; i++) e.bloque(-13 + i * 5, 9 + ((e.t / 25 + i * 13) % 30), 2, 5, 0x7cc6ff, 0.8);
    e.tuki(0, y, 'aire');
  },
  tiros: (e) => {
    const t = e.t % 2000, k = entre(t, 500, 1200);
    canon(e, 24); if (t < 1800) tiro(e, 16 - 52 * (t / 1800), 3);
    e.tuki(-14, arco(k, 20), anda(k) ? 'aire' : 'quieto');
  },
  camara: (e) => {
    // El borde de la pantalla avanza y empuja.
    const t = e.t % 3200, k = entre(t, 200, 2700), x = -30 + 26 * k, xt = Math.max(-16, x + 9);
    for (const y of [0, ESCENA - 4]) e.bloque(x, y, 34, 2, 0x5a6b8c, 0.8);
    for (const q of [x, x + 32]) e.bloque(q, 0, 2, ESCENA - 2, 0x5a6b8c, 0.8);
    e.tuki(xt, 2, xt > -16 && k < 1 ? camina(t) : 'quieto');
    e.tuki(-4 + 26 * k, 2, anda(k) ? camina(t) : 'quieto', { otro: true });
  },
  turnos: (e) => {
    const t = e.t % 6000, uno = t < 3000, pasa = (t % 3000) / 3000, k = entre(t % 3000, 300, 2500), queda = 1 - pasa;
    // Arriba, lo mismo que en el cartel de la partida: quién juega, con el fondo claro, y la barra de lo que le queda.
    for (const [x, juega, otro] of [[-11, uno, false], [11, !uno, true]] as const) {
      e.bloque(x - 10, 21, 20, 21, 0x2d2a4a, juega ? 1 : 0.6); e.bloque(x - 9, 27, 18, 14, juega ? 0xffffff : 0x3a3358, juega ? 1.2 : 0.6);
      if (juega) e.bloque(x - 9, 22, Math.ceil(18 * queda), 4, queda > 0.25 ? 0x6fcf6a : ROJO, 1.2);
      e.tuki(x, 28, 'quieto', { otro, k: 0.8, alfa: juega ? 1.6 : 0.5 });
    }
    e.tuki(uno ? -26 + 16 * k : -10, 0, uno ? (anda(k) ? camina(t) : 'quieto') : 'dormido', { alfa: uno ? 1 : 0.7 });
    e.tuki(uno ? 8 : 8 + 16 * k, 0, uno ? 'dormido' : anda(k) ? camina(t) : 'quieto', { otro: true, alfa: uno ? 0.7 : 1 });
  },
  gomoso: (e) => {
    // Desde el piso no llega; rebotando en el gomoso, sí.
    const t = e.t % 4000, a = entre(t, 200, 700), b = entre(t, 1200, 1650), k = entre(t, 1650, 2700), alto = 26, toca = t > 1600 && t < 1780;
    suelo(e, 16, 0, 18, alto);
    e.cosa('gomoso', -4, 0, { k: toca ? 0.85 : 1 });
    for (let i = 0; i < 3 && t > 1650 && t < 2300; i++) flecha(e, -4, 13 + i * 8, true, 0x3d8f6d);
    const y = k > 0 ? 10 + (alto - 10) * k + arco(k, 26) : b > 0 ? 10 * b + arco(b, 12) : arco(a, 12);
    e.tuki(k > 0 ? -4 + 28 * k : -26 + 22 * b, y, anda(a) || anda(b) || anda(k) ? 'aire' : 'quieto');
  },
  erizo: (e) => {
    // Ni encima ni de costado.
    const t = e.t % 2800, k = entre(t, 400, 900);
    e.cosa('erizo', 8, 0);
    if (t >= 900) muere(e, 8, 10, t - 900); else e.tuki(-20 + 28 * k, 10 * k + arco(k, 16), anda(k) ? 'aire' : 'quieto');
    if (t > 900 && t < 2400) { for (let i = -4; i <= 4; i++) { e.bloque(20 + i, 26 + i, 2, 2, ROJO, 1); e.bloque(20 + i, 26 - i, 2, 2, ROJO, 1); } }
  },
  prohibido: (e) => {
    const t = e.t % 2400, va = entre(t, 100, 500), k = entre(t, 500, 1200);
    e.pieza('prohibido', 16, 6, () => pintarProhibido(), 2, 0); e.cosa('calavera', 2, 7);
    e.tuki(-28 + 12 * va + 36 * k, arco(k, 24), anda(k) ? 'aire' : anda(va) ? camina(t) : 'quieto');
  },
  'caja-escudo': (e) => {
    const t = e.t % 1800, va = (e.t % 5400) / 5400, x = -12 + 14 * va;
    canon(e, 26); cajaDeDos(e, x + 12, ['mio', 'otro']);
    const k = t / 1000; if (18 - 40 * k > x + 24) tiro(e, 18 - 40 * k, 5);
    e.tuki(x - 5, 0, camina(e.t)); e.tuki(x - 17, 0, camina(e.t), { otro: true });
  },
  fantasma: (e) => {
    // De espaldas avanza; si lo miran, se queda.
    const t = e.t % 4000, mira = t % 2000 > 1100, k = (Math.min(t, 1100) + Math.max(0, Math.min(1100, t - 2000))) / 2200;
    e.cosa(mira ? 'fantasma-quieto' : 'fantasma', -24 + 24 * k, 2 + (mira ? 0 : Math.round(Math.sin(e.t / 120))));
    e.tuki(18, 0, 'quieto', { izq: mira });
  },
  escudo: (e) => {
    const t = e.t % 1500, x = -2, k = t / 900;
    canon(e, 27);
    if (20 - 34 * k > 8) tiro(e, 20 - 34 * k, 5); else if (t < 900) for (const y of [4, 10]) e.bloque(9, y, 3, 3, 0xff9f43);
    e.tuki(x, 0, camina(e.t)); e.cosa('escudo', x + 8, 0);
    e.tuki(-16, 0, camina(e.t), { otro: true });
  },
  'caja-color': (e) => {
    // El de otro color no la mueve; el dueño, sí.
    const t = e.t % 4000, prueba = t < 1700, va = entre(t, 2200, 3500), x = 4 + 14 * va;
    e.pieza('cajon-mia', 16, 16, () => M.pintarCajon(0), x + 8, 0);
    if (prueba) e.tuki(-2, 0, camina(t), { color: 3 }); else e.tuki(-22 - 6 * entre(t, 1700, 2000), 0, 'quieto', { color: 3 });
    if (!prueba) e.tuki(x - 6 - 10 * (1 - entre(t, 1900, 2200)), 0, va < 1 ? camina(t) : 'quieto', { color: 0 });
    else e.tuki(-22, 0, 'quieto', { color: 0 });
  },
  cuerda: (e) => {
    // Uno cuelga y el otro, caminando para atrás, lo sube.
    const t = e.t % 3600, k = entre(t, 900, 2600), x = -8 - 16 * k, y = -14 + 16 * k;
    suelo(e, -34, 9, 34, 8);
    const cx = 6, cy = 12 + y + (k > 0.95 ? 5 : 0);
    e.bloque(x, 24, cx - x, 1.5, 0x8d6249, 1); e.bloque(cx - 1, cy + 10, 1.5, Math.max(1, 15 - y - 10), 0x8d6249, 1);
    e.tuki(x, 17, anda(k) ? camina(t) : 'quieto', { izq: true });
    e.tuki(cx, cy, 'aire', { otro: true });
  },
  energia: (e) => {
    // Los dos caminando gastan el doble que uno a cuestas del otro.
    const t = e.t % 5000, juntos = t >= 2500, k = entre(t % 2500, 200, 2200), x = -22 + 38 * k;
    barra(e, 0, 36, 1 - k * (juntos ? 0.4 : 0.85), VERDE, 40);
    e.tuki(x, 0, anda(k) ? camina(t) : 'quieto');
    if (juntos) e.tuki(x, 14, 'quieto', { otro: true }); else e.tuki(x + 13, 0, anda(k) ? camina(t + 60) : 'quieto', { otro: true });
  },
  compartido: (e) => {
    // Cada uno aprieta lo suyo y el del medio obedece a los dos.
    const t = e.t % 3600, der = t > 300 && t < 1300, k = entre(t, 1300, 1900), salta = anda(k);
    const boton2 = (x: number, si: boolean, color: number) => { e.bloque(x - 6, si ? 20 : 22, 12, 9, si ? VERDE : 0xffffff, 0.9); e.tuki(x, 0, 'quieto', { color, izq: x > 0, k: 0.85 }); };
    boton2(-26, der, 0); boton2(26, salta, 1);
    for (let i = 0; i < 4; i++) e.bloque(-27 + i, (der ? 24 : 26) - 3 + i, 1.5, 7 - i * 2, 0x5d827f, 1);
    for (let i = 0; i < 4; i++) e.bloque(26 - i, (salta ? 26 : 28) - i, i * 2 + 1, 1.5, 0x5d827f, 1);
    e.tuki(-9 + 14 * entre(t, 300, 1300), arco(k, 18), salta ? 'aire' : der ? camina(t) : 'quieto');
  },
  relevo: (e) => {
    // Con cada salto cambia de color: lo sigue el otro, también en el aire.
    const t = e.t % 2800, k = entre(t, 400, 1900), k2 = entre(k, 0, 0.5), k3 = entre(k, 0.5, 1);
    const alto = k < 0.5 ? 20 * Math.sin(k2 * Math.PI * 0.72) : 15.4 + 14 * Math.sin(k3 * Math.PI) - 15.4 * k3 * k3;
    e.tuki(-22 + 44 * k, Math.max(0, alto), anda(k) ? 'aire' : 'quieto', { color: k > 0 && k < 0.5 ? 1 : 0 });
  },
  semaforo: (e) => {
    const t = e.t % 4000, rojo = t > 1400 && t < 2800, k = (Math.min(t, 1400) + Math.max(0, t - 2800)) / 2600;
    e.bloque(-7, 24, 14, 14, 0x5a6b8c, 0.8); e.bloque(-4, 27, 8, 8, rojo ? ROJO : VERDE, 1);
    e.tuki(-20 + 32 * k, 0, rojo ? 'quieto' : camina(t)); e.tuki(-8 + 32 * k, 0, rojo ? 'quieto' : camina(t + 60), { otro: true });
  },
  liviana: (e) => {
    // El salto de siempre, y el de este nivel: más alto y más lento.
    const t = e.t % 3600, k = entre(t, 200, 2400), corto = entre(t, 200, 900);
    suelo(e, -30, 0, 10, 4); suelo(e, 20, 0, 10, 4);
    for (let i = 1; i < 9; i++) { const q = i / 9; e.bloque(-26 + 50 * q, 11 + arco(q, 24), 2, 2, LILA, 0.8); }
    for (let i = 1; i < 5; i++) { const q = i / 5; e.bloque(-26 + 22 * q, 8 + arco(q, 9) - 4 * q, 2, 2, 0x7f9fa0, corto < 1 ? 0.8 : 0.5); }
    e.tuki(-25 + 50 * k, 4 + arco(k, 24), anda(k) ? 'aire' : 'quieto');
  },
  zona: (e) => {
    const t = e.t % 3000, k = entre(t, 300, 1900);
    e.pieza('gravedad-false-true-true', 34, 40, () => pintarGravedad(0.5, true), 6, 0);
    flecha(e, -4, (e.t / 60) % 30, true, LILA); flecha(e, 16, (e.t / 60 + 15) % 30, true, LILA);
    e.tuki(-24 + 48 * k, arco(k, 23), anda(k) ? 'aire' : 'quieto');
  },
  tamanos: (e) => {
    const t = e.t % 4800, k = entre(t, 200, 4200), x = -30 + 60 * k, talla = x < -11 ? 1 : x < 11 ? 0.6 : 1.5;
    e.pieza('marco-chico', 12, 22, () => M.pintarMarco('chico'), -11, 0);
    e.pieza('marco-grande', 16, 26, () => M.pintarMarco('grande'), 11, 0);
    // Las mismas flechas que en el nivel: hacia abajo achica y hacia arriba agranda.
    const salto = Math.floor(e.t / 200) % 3;
    flecha(e, -11, 8 - salto, false, 0x7cc6ff); flecha(e, 11, 8 + salto, true, 0xff8a5c);
    e.tuki(x, 0, anda(k) ? camina(t) : 'quieto', { k: talla });
  },
  pelota: (e) => {
    const t = e.t % 3000, va = entre(t, 100, 600), k = entre(t, 600, 1500), si = k >= 1;
    e.cosa('diana', 26, 14, { alfa: si ? 0.35 : 1 });
    e.cosa('pelota', k < 1 ? -10 + 36 * k : 22 - 8 * entre(t, 1500, 1900), k < 1 ? 14 * k + arco(k, 12) : 14 * (1 - entre(t, 1500, 1900) ** 2), { giro: 300 * k });
    e.tuki(-30 + 10 * va, 0, anda(va) ? camina(t) : 'quieto');
  },
  ladrillos: (e) => {
    const t = e.t % 2600, k = entre(t, 300, 900), b = entre(t, 900, 1500);
    for (const y of [0, 16]) if (!(y === 0 && t > 900)) e.pieza('ladrillo-1', 16, 16, () => pintarLadrillo(1), 20, y);
    if (b > 0 && b < 1) for (const [x, y] of [[14, 4], [22, 10], [26, 3]]) e.bloque(x, y + arco(b, 10), 4 * (1 - b) + 1, 3, 0xd4702c);
    e.cosa('pelota', b > 0 ? 7 - 14 * b : -12 + 19 * k, arco(k, 6) + arco(b, 5), { giro: 300 * (k - b) });
    e.tuki(-26, 0, t < 400 ? 'paso' : 'quieto');
  },
  'semilla-propia': (e) => {
    const t = e.t % 3000, a = entre(t, 200, 1000), b = entre(t, 1200, 2000);
    if (a < 0.8) e.cosa('semilla0', -4, 4); if (b < 0.8) e.cosa('semilla1', 6, 4);
    e.tuki(-26 + 20 * a, 0, anda(a) ? camina(t) : 'quieto', { color: 0 });
    e.tuki(26 - 18 * b, 0, anda(b) ? camina(t) : 'quieto', { color: 1, izq: true });
  },
  relojes: (e) => {
    // Cada uno tiene su tiempo, y el reloj le suma solo a quien lo agarra.
    const t = e.t % 3600, k = entre(t, 500, 1700), junto = k > 0.75;
    const mio = junto ? 1 - (t - 1400) / 6000 : 0.45 - t / 7000, suyo = 0.8 - t / 7000;
    if (!junto) e.cosa('reloj', 12, 4);
    barra(e, -22 + 26 * k, 20, mio, mio < 0.4 ? ROJO : VERDE, 14); barra(e, 26, 20, suyo, VERDE, 14);
    e.tuki(-22 + 26 * k, 0, anda(k) ? camina(t) : 'quieto'); e.tuki(26, 0, 'quieto', { otro: true, izq: true });
  },
  impulsor: (e) => {
    const t = e.t % 2600, va = entre(t, 200, 600), k = entre(t, 600, 1700);
    e.pieza('impulsor', 16, 10, () => pintarImpulsor, -20, 0);
    e.tuki(-32 + 12 * va + 46 * k, arco(k, 24) + (k > 0 ? 6 * (1 - k) : 6 * va), anda(k) ? 'aire' : anda(va) ? camina(t) : 'quieto');
  },
  botas: (e) => {
    const t = e.t % 3000, va = entre(t, 200, 800), k = entre(t, 1000, 1900), x = -26 + 16 * va + 32 * k, y = k * 26 + arco(k, 16);
    suelo(e, 14, 0, 18, 26);
    e.tuki(x, y, anda(k) ? 'aire' : anda(va) ? camina(t) : 'quieto');
    if (va < 0.9) e.cosa('poder-salto', -10, 0); else e.cosa('lleva-salto', x, y);
  },
  guantes: (e) => {
    // Con los guantes puestos, uno solo empuja lo de dos.
    const t = e.t % 3400, va = entre(t, 200, 700), k = entre(t, 900, 2600), x = -28 + 20 * va + 16 * k;
    cajaDeDos(e, 8 + 16 * k, anda(k) ? ['mio', 'mio'] : []);
    e.tuki(x, 0, anda(va) || anda(k) ? camina(t) : 'quieto');
    if (va < 0.9) e.cosa('poder-fuerza', -14, 0); else for (const d of [-6, 6]) e.cosa('lleva-fuerza', x + d, 4);
  },
  casco: (e) => {
    const t = e.t % 3000, va = entre(t, 200, 700), k = entre(t, 800, 1400), x = -28 + 16 * va + 14 * k, roto = entre(t, 1400, 2000);
    if (!roto) e.pieza('grieta', 16, 16, () => pintarGrieta, 16, 0);
    else if (roto < 1) for (const [a, b] of [[10, 3], [16, 9], [22, 5], [14, 13]]) e.bloque(a + 4 * roto, b + arco(roto, 10), 4 * (1 - roto) + 1, 4 * (1 - roto) + 1, 0x8d6249);
    e.tuki(x + 18 * entre(t, 1900, 2500), 0, anda(va) || anda(k) ? camina(t) : 'quieto');
    if (va < 0.9) e.cosa('poder-romper', -12, 0); else e.cosa('lleva-romper', x + 18 * entre(t, 1900, 2500), 11);
  },
  alas: (e) => {
    const t = e.t % 3400, s = entre(t, 300, 800), k = entre(t, 800, 2600), x = -28 + 8 * s + 46 * k, y = 14 * (1 - k) + 14 * Math.sin(s * Math.PI / 2) * (1 - k);
    suelo(e, -34, 0, 12, 14);
    e.tuki(x, y, k < 1 && s > 0 ? 'aire' : 'quieto');
    for (const izq of [false, true]) e.cosa(anda(k) ? 'lleva-planear-abre' : 'lleva-planear', x + (izq ? 1 : -1) * (anda(k) ? 10 : 7), y + 5, { izq });
  },
  carro: (e) => {
    const t = e.t % 4000, a = entre(t, 200, 700), b = entre(t, 700, 1200), k = entre(t, 1500, 3400), x = -2 + 14 * k;
    const sube = (q: number, d: number) => [-30 + (30 + x + d) * q, 11 * q + arco(q, 12)] as const;
    e.tuki(...sube(a, 8), anda(a) ? 'aire' : 'quieto'); e.tuki(...sube(b, -8), anda(b) ? 'aire' : 'quieto', { otro: true });
    e.pieza('carro', 48, 32, () => pintarCarro, x, 0);
    for (const d of [-14, 14]) e.cosa('rueda', x + d, 0, { giro: 400 * k });
  },
  rampa: (e) => {
    const t = e.t % 3600, k = entre(t, 300, 2700), x = -14 + 26 * k, y = (q: number) => Math.max(0, Math.min(16, (q + 8) / 2));
    e.pieza('rampa-mural', 32, 16, () => pintarRampa({ ...CAJA, sube: 1, pend: 2, resbala: false }), 8, 0);
    cajon(e, x + 6, y(x + 6), 13);
    e.tuki(x - 7, y(x - 7), anda(k) ? camina(t) : 'quieto'); e.tuki(x - 19, y(x - 19), anda(k) ? camina(t) : 'quieto', { otro: true });
  },
  hielo: (e) => {
    // Solo, resbala; con otro atrás que lo aguanta, sube.
    const t = e.t % 4600, solo = t < 2000, k = solo ? Math.sin(entre(t, 200, 1800) * Math.PI) * 0.45 : entre(t, 2300, 4100), x = -14 + 32 * k;
    const y = (q: number) => Math.max(0, Math.min(16, (q + 6) / 2));
    e.pieza('rampa-hielo-mural', 32, 16, () => pintarRampa({ ...CAJA, sube: 1, pend: 2, resbala: true }), 8, 0);
    e.tuki(x, y(x), solo && t > 1000 ? 'aire' : camina(t));
    e.tuki(solo ? -29 : x - 13, solo ? 0 : y(x - 13), solo ? 'quieto' : camina(t + 60), { otro: true });
  },
  'zona-invertida': (e) => {
    const t = e.t % 3400, va = entre(t, 200, 900), k = entre(t, 900, 1400), sigue = entre(t, 1500, 2700), alto = ESCENA - 4;
    e.bloque(-12, alto, 46, 3);
    e.pieza('gravedad-true-true-true', 40, alto, () => pintarGravedad(-1, true), 12, 0);
    for (const x of [2, 24]) flecha(e, x, (e.t / 60 + x) % 28, true, 0x2c8f86);
    e.tuki(-28 + 24 * va + 28 * sigue, (alto - 14) * k * k, anda(k) ? 'aire' : anda(va) || anda(sigue) ? camina(t) : 'quieto', { techo: k > 0 });
  },
  giro: (e) => {
    const t = e.t % 3400, va = entre(t, 200, 900), k = entre(t, 900, 1400), sigue = entre(t, 1500, 2700), alto = ESCENA - 4;
    e.bloque(-30, alto, 60, 3);
    e.pieza('giro-true', 16, 16, () => pintarGiro(true), -4, 0);
    e.tuki(-28 + 24 * va + 28 * sigue, (alto - 14) * k * k, anda(k) ? 'aire' : anda(va) || anda(sigue) ? camina(t) : 'quieto', { techo: k > 0 });
  },
  iman: (e) => {
    // Lo agarra, sube y camina por el techo; los demás siguen abajo.
    const t = e.t % 3800, va = entre(t, 200, 800), k = entre(t, 800, 1300), sigue = entre(t, 1500, 3000), alto = ESCENA - 4, x = -26 + 12 * va + 36 * sigue, y = (alto - 14) * k * k;
    e.bloque(-30, alto, 60, 3);
    e.tuki(x, y, anda(k) ? 'aire' : anda(va) || anda(sigue) ? camina(t) : 'quieto', { techo: k > 0 });
    if (va < 0.9) e.cosa('poder-techo', -14, 0); else e.cosa('lleva-techo', x, k > 0 ? y + 14 : 0, { dado: k > 0 });
    e.tuki(4 + 18 * sigue, 0, anda(sigue) ? camina(t) : 'quieto', { otro: true });
  },
  campana: (e) => {
    // El otro sostiene el botón: el vidrio sube y se la puede llevar.
    const t = e.t % 3600, pisa = entre(t, 200, 700), si = pisa >= 1, va = entre(t, 1100, 1800), vuelve = entre(t, 2000, 2900), alza = 17 * entre(t, 750, 950);
    boton(e, -20, si);
    e.tuki(-34 + 14 * pisa, si ? 2 : 0, anda(pisa) ? camina(t) : 'quieto', { otro: true });
    const x = 0 + 22 * va - 14 * vuelve;
    e.tuki(x, 0, anda(va) || anda(vuelve) ? camina(t) : 'quieto', { izq: vuelve > 0 });
    e.cosa('farol', va < 1 ? 24 : x, va < 1 ? 2 : 15);
    pintarCampana((dx, dy, w, h, color, alfa) => e.bloque(24 + dx, alza - dy - h, w, h, color, alfa));
  },
  niebla: (e) => {
    const t = e.t % 3000, k = entre(t, 100, 2800);
    e.cosa(`tragon-${Math.floor(e.t / 180) % 2}`, -22 + 24 * k, 2, { k: 1.3 });
    e.tuki(4 + 24 * k, 0, camina(t));
  },
};
