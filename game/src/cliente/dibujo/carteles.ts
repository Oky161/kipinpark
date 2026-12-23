// Qué hace cada tecla, dibujado en el fondo de los niveles que la enseñan: la tecla que eligió cada uno y, debajo, un tuki que hace la acción.
import { Nivel, T, talloDe } from '../../sim/mundo';
import { nombreTecla } from '../teclas';
import type { Cuadro } from './cuadro';
import { lienzoTexto } from './fuente';
import { G, r } from './piezas/comun';
import { pintarPasable } from './piezas/mecanismos';

/** El dibujo: ancho y alto de la escena, lo que ocupan las teclas y a qué altura del piso queda, para que no lo tapen los que pasan. */
const ANCHO = 68, ESCENA = 42, TECLA = 15, AIRE = 22, SUAVE = 0.65, HONDO = -1.2;
const TINTA = '#5d827f';

interface Cartel { x: number; y: number; tecla: string; texto: string }
export const cartelesDe = (n: Nivel): Cartel[] => n.mapa.flatMap((fila, f) => [...fila].flatMap((c, k) => {
  const o = n.objetos[c];
  return o?.tipo === 'cartel' ? [{ x: k * T + T / 2, y: (f + 1) * T - AIRE, tecla: o.tecla, texto: o.texto ?? '' }] : [];
}));

/** Con qué se dibuja una escena: `x` desde el medio, `y` desde el piso, `t` en milisegundos. */
interface Escena {
  t: number;
  tuki(x: number, y: number, pose: string, opcion?: { izq?: boolean; techo?: boolean; otro?: boolean; k?: number }): void;
  figura(clave: string, x: number, y: number): void;
  bloque(x: number, y: number, w: number, h: number, color?: number): void;
}
/** Devuelve qué teclas están apretadas. */
type Pintor = (e: Escena) => boolean[];

const camina = (t: number) => (Math.floor(t / 110) % 2 ? 'paso' : 'quieto');
/** Avance de 0 a 1 entre dos momentos. */
const entre = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
/** Altura de un salto a `k` de camino. */
const arco = (k: number, alto: number) => 4 * alto * k * (1 - k);

const mover: Pintor = ({ t: hora, tuki }) => {
  const t = hora % 3600, der = t < 1800, k = entre(t % 1800, 200, 1500), anda = k > 0 && k < 1;
  tuki((der ? 1 : -1) * (-20 + 40 * k), 0, anda ? camina(t) : 'quieto', { izq: !der });
  return [anda && !der, anda && der];
};
const saltar: Pintor = ({ t: hora, tuki, bloque }) => {
  const t = hora % 2600, va = entre(t, 200, 700), k = entre(t, 800, 1350);
  bloque(8, 0, 22, 12);
  tuki(-24 + 14 * va + 28 * k, k < 1 ? 12 * k + arco(k, 14) : 12, k > 0 && k < 1 ? 'aire' : va > 0 && va < 1 ? camina(t) : 'quieto');
  return [k > 0 && k < 0.6];
};
const aletear: Pintor = ({ t: hora, tuki }) => {
  // Tres aleteos seguidos en el aire y una bajada larga.
  const t = hora % 3000, k = entre(t, 300, 1500), baja = entre(t, 1500, 2500), sube = k * 3, golpe = sube % 1;
  const y = baja > 0 ? 21 * (1 - baja * baja) : k > 0 ? Math.floor(sube) * 7 + 7 * Math.sin(golpe * Math.PI / 2) : 0;
  tuki(-18 + 36 * entre(t, 300, 2500), y, y > 0 ? (Math.floor(t / 60) % 2 ? 'gira' : 'aire') : 'quieto');
  return [k > 0 && k < 1 && golpe < 0.5];
};
const bajar: Pintor = ({ t: hora, tuki, figura }) => {
  const t = hora % 2400, k = entre(t, 700, 1050);
  for (const x of [-16, 0]) figura('pasable', x, 18);
  tuki(0, 18 * (1 - k * k), k > 0 && k < 1 ? 'aire' : 'quieto');
  return [t > 600 && t < 1000];
};
/** Deja en el piso la habilidad que lleva. */
const soltar = (da: string): Pintor => ({ t: hora, tuki, figura }) => {
  const t = hora % 2800, k = entre(t, 800, 1150), va = entre(t, 1400, 1900);
  tuki(-8 - 14 * va, 0, va > 0 && va < 1 ? camina(t) : 'quieto', { izq: va > 0 });
  if (k > 0) figura(`poder-${da}`, -5 + 10 * k, 10 + arco(k, 8) * (1 - k));
  else if (da === 'salto') figura('lleva-salto', -14, 4);
  else figura(`poder-${da}`, -13, 27);
  return [t > 700 && t < 1100];
};
const agarrar: Pintor = ({ t: hora, tuki, bloque }) => {
  const t = hora % 3800, sale = entre(t, 400, 700), trae = entre(t, 700, 1100), lanza = entre(t, 2000, 2600);
  tuki(-20, 0, 'quieto');
  // El brote sale, lo trae a la cabeza y después lo lanza lejos.
  if (sale > 0 && trae < 1) { const l = 30 * sale * (1 - trae); bloque(-14, 7, l, 2, 0x6fcf6a); bloque(-15 + l, 5, 3, 6, 0x6fcf6a); }
  if (lanza > 0) tuki(-20 + 40 * lanza, 16 * (1 - lanza) + arco(lanza, 12), lanza < 1 ? 'aire' : 'quieto', { otro: true, izq: true });
  else tuki(20 - 40 * trae, 16 * trae, 'quieto', { otro: true, izq: true, k: 1 - 0.4 * trae });
  return [(t > 350 && t < 700) || (t > 1900 && t < 2250)];
};
const girar = (todos: boolean): Pintor => ({ t: hora, tuki, bloque }) => {
  const t = hora % 3200, alto = ESCENA - 3, sube = entre(t, 500, 900), baja = entre(t, 2100, 2500), k = sube * sube - baja * baja;
  bloque(-28, alto, 56, 3);
  const techo = t > 500 && t < 2100, pose = k > 0 && k < 1 ? 'aire' : 'quieto';
  for (const otro of todos ? [false, true] : [false]) tuki(todos ? (otro ? 12 : -12) : 0, k * (alto - 14), pose, { techo, otro });
  return [(t > 400 && t < 750) || (t > 2000 && t < 2350)];
};

function escenaDe(c: Cartel, { reglas, mapa, objetos }: Nivel): Pintor {
  if (c.tecla === 'mover') return mover;
  if (c.tecla === 'saltar') return reglas?.vuelo ? aletear : saltar;
  if (c.tecla === 'bajar') {
    const poder = Object.values(objetos).find((o) => o.tipo === 'poder');
    return poder?.tipo === 'poder' && !mapa.some((f) => f.includes('-')) ? soltar(poder.da) : bajar;
  }
  const gira = girar(reglas?.girar === 'todos');
  if (!reglas?.girar) return agarrar;
  // Las dos cosas: una vez cada una.
  return reglas.mano ? (e) => { const t = e.t % 7000; return t < 3800 ? agarrar({ ...e, t }) : gira({ ...e, t: t - 3800 }); } : gira;
}

export function carteles({ im, detras, nivel, ahora, elegido, color, yo }: Cuadro, cuales: Cartel[]): void {
  if (!cuales.length) return;
  const tallo = talloDe(nivel.reglas), mio = color(yo), otro = nivel.reglas?.compartido ? mio : (elegido(yo) + 1) % 8;
  im.lienzo('pasable', T, 8, pintarPasable);
  for (const c of cuales) {
    const piso = c.y - 4;
    // Un recuadro apenas más claro que el cielo: se lee como parte del fondo.
    im.pieza('mural', ANCHO, ESCENA + 6, () => (g, w, h) => { r(g, '#ffffff', 1, 0, w - 2, h); r(g, '#ffffff', 0, 1, w, h - 2); r(g, '#9fd6b9', 4, h - 4, w - 8, 2); }, c.x - ANCHO / 2, piso - ESCENA - 2)
      .setAlpha(0.5).setDepth(-1.3);
    const apretadas = escenaDe(c, nivel)({
      t: ahora,
      tuki: (x, y, pose, { izq = false, techo = false, otro: segundo = false, k = 1 } = {}) => {
        const q = im.figura(`tuki${segundo ? otro : mio}-${tallo}-${pose}`, c.x + x, piso - y, izq).setOrigin(0.5, techo ? 14 / 17 : 1).setScale(k);
        if (techo) q.setFlipY(true).setOrigin(0.5, 1).setY(piso - y + 3);
        q.setAlpha(SUAVE).setDepth(HONDO);
      },
      figura: (clave, x, y) => { im.figura(clave, c.x + x, piso - y).setAlpha(SUAVE).setDepth(HONDO); },
      bloque: (x, y, w, h, tono = 0x9fd6b9) => { if (w > 0) detras.fillStyle(tono).fillRect(c.x + x, piso - y - h, w, h); },
    });
    const nombres = c.tecla === 'mover' ? [nombreTecla('izquierda'), nombreTecla('derecha')] : [nombreTecla(c.tecla)];
    const teclas = nombres.map((n) => ({ n, w: Math.max(15, Math.ceil(lienzoTecla(n).width / 2) + 8) }));
    let x = c.x - (teclas.reduce((s, q) => s + q.w + 4, -4)) / 2;
    teclas.forEach(({ n, w }, i) => {
      const baja = apretadas[i];
      im.lienzo(`tapa-${n}-${baja}`, w * 2, TECLA * 2, (g) => pintarTapa(g, n, w, baja));
      im.figura(`tapa-${n}-${baja}`, x, piso - ESCENA - TECLA - 5).setScale(0.5).setAlpha(0.9).setDepth(HONDO);
      x += w + 4;
    });
    if (!c.texto) continue;
    const t = `mural-${c.texto}`, k = lienzoTexto(c.texto, TINTA, '#eff9f4', 2);
    im.lienzo(t, k.width, k.height, (g) => g.drawImage(k, 0, 0));
    im.figura(t, c.x, piso + 4).setOrigin(0.5, 0).setScale(0.5).setDepth(HONDO);
  }
}

const letras = new Map<string, HTMLCanvasElement>();
/** A dos píxeles por punto: entra chica y se sigue leyendo. */
function lienzoTecla(n: string): HTMLCanvasElement {
  let q = letras.get(n);
  if (!q) letras.set(n, q = lienzoTexto(n, TINTA, 'transparent', 2));
  return q;
}
/** Tapa de tecla; apretada baja y se pone verde. */
function pintarTapa(g: G, n: string, w: number, baja: boolean): void {
  g.scale(2, 2);
  const y = baja ? 2 : 0, h = TECLA - y, [tapa, sombra] = baja ? ['#a9e6bf', '#7fc79b'] : ['#ffffff', '#b7d9cb'], k = lienzoTecla(n);
  r(g, sombra, 1, y, w - 2, h); r(g, sombra, 0, y + 1, w, h - 2);
  r(g, tapa, 1, y, w - 2, TECLA - 3); r(g, tapa, 0, y + 1, w, TECLA - 5);
  g.drawImage(k, (w - k.width / 2) / 2, y - 0.5, k.width / 2, k.height / 2);
}
