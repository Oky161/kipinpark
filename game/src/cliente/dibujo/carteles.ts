// Las explicaciones que van en el cielo, detrás de todo: qué hace cada tecla, con la que eligió cada uno, y cómo funciona lo nuevo de cada nivel.
import { Nivel, T, talloDe } from '../../sim/mundo';
import { nombreTecla } from '../teclas';
import { oscuro, tono } from '../tema';
import type { Cuadro } from './cuadro';
import { Como, ESCENA, escenaDeTecla, MECANICAS, Pintor, SIN_PISO } from './explicaciones';
import { lienzoTexto } from './fuente';
import { adentro } from './marcas';
import { G, r } from './piezas/comun';

/** Lo que ocupan las teclas, a qué altura de su casilla se apoya la escena y qué tan suave se ve: es cielo, no una pieza del nivel. */
const TECLA = 15, AIRE = 26, SUAVE = 0.5, HONDO = -1.2;
const TINTA = '#5d827f';
/** Los colores pensados para el cielo claro, de noche. */
const deNoche = (c: number) => (!oscuro() ? c : c === 0x9fd6b9 ? aNumero(tono().piso) : c === 0x5d827f ? aNumero(tono().tecla) : c);
const aNumero = (c: string) => parseInt(c.slice(1), 16);

interface Cartel { x: number; y: number; tecla: string; pintor: Pintor; hueco?: boolean }
export const cartelesDe = (n: Nivel): Cartel[] => n.mapa.flatMap((fila, f) => [...fila].flatMap((c, k) => {
  const o = n.objetos[c];
  if (o?.tipo !== 'cartel') return [];
  // Bien arriba del mapa, la tecla quedaría cortada: baja lo que haga falta.
  const lugar = { x: k * T + T / 2, y: Math.max((f + 1) * T - AIRE, 'tecla' in o ? ESCENA + TECLA + 8 : 0) };
  return ['muestra' in o ? { ...lugar, tecla: '', pintor: MECANICAS[o.muestra], hueco: SIN_PISO.includes(o.muestra) } : { ...lugar, tecla: o.tecla, pintor: escenaDeTecla(o.tecla, n) }];
}));

export function carteles(c: Cuadro, cuales: Cartel[]): void {
  const { im, detras, nivel, ahora, elegido, color, yo, camara } = c;
  if (!cuales.length) return;
  const tallo = talloDe(nivel.reglas), mio = color(yo), otro = nivel.reglas?.compartido ? mio : (elegido(yo) + 1) % 8, { worldView: v } = camara;
  for (const { x: x0, y: piso, tecla, pintor, hueco } of cuales) {
    // Los que no se ven no se dibujan.
    if (x0 < v.x - 60 || x0 > v.right + 60) continue;
    const como = (q: ReturnType<typeof im.figura>, { giro = 0, k = 1, alfa = 1, dado = false, centro = false }: Como, pie: number) =>
      q.setOrigin(0.5, centro ? 0.5 : dado ? 1 - pie : pie).setFlipY(dado).setScale(k).setAngle(giro).setAlpha(SUAVE * alfa).setDepth(HONDO);
    if (!hueco) detras.fillStyle(deNoche(0x9fd6b9), 0.7).fillRect(x0 - 30, piso, 60, 2);
    const apretadas = pintor({
      t: ahora,
      tuki: (x, y, pose, q = {}) => {
        const tono = q.color ?? (q.otro ? otro : mio);
        como(im.figura(`tuki${tono}-${tallo}-${pose}`, x0 + x, piso - y + (q.techo ? -14 * (q.k ?? 1) : 0), q.izq), { ...q, dado: q.techo }, 1);
      },
      cosa: (clave, x, y, q = {}) => {
        const s = im.figura(clave, x0 + x, piso - y, q.izq);
        // Lo que gira lo hace sobre su centro.
        if (q.giro) s.setY(s.y - s.height / 2);
        como(s, q, q.giro ? 0.5 : 1);
      },
      pieza: (clave, w, h, que, x, y, q = {}) => { como(im.pieza(clave, w, h, que, x0 + x, piso - y, q.izq), q, 1); },
      bloque: (x, y, w, h, color = 0x9fd6b9, alfa = 0.7) => { if (w > 0 && h > 0 && alfa > 0) detras.fillStyle(deNoche(color), alfa * 0.8).fillRect(x0 + x, piso - y - h, w, h); },
      ojos: (x, y, w, h, pide, hay, material) => {
        // Acá no hay jugadores: cada uno es su color, más uno.
        adentro({ ...c, color: (q) => q - 1, cuerpo: () => 'tuki' }, x0 + x, piso - y, w, h, pide, hay.map((q) => (q === 'mio' ? mio : otro) + 1), material, 0, (q) => q.setAlpha(SUAVE).setDepth(HONDO));
      },
    });
    if (!tecla) continue;
    const nombres = tecla === 'mover' ? [nombreTecla('izquierda'), nombreTecla('derecha')] : [nombreTecla(tecla)];
    const teclas = nombres.map((n) => ({ n, w: Math.max(15, Math.ceil(lienzoTecla(n).width / 2) + 8) }));
    let x = x0 - (teclas.reduce((s, q) => s + q.w + 4, -4)) / 2;
    teclas.forEach(({ n, w }, i) => {
      const baja = !!apretadas?.[i];
      im.lienzo(`tapa-${n}-${baja}`, w * 2, TECLA * 2, (g) => pintarTapa(g, n, w, baja));
      im.figura(`tapa-${n}-${baja}`, x, piso - ESCENA - TECLA - 5).setScale(0.5).setAlpha(0.75).setDepth(HONDO);
      x += w + 4;
    });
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
