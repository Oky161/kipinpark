// Volver a empezar: dónde va a reaparecer quien cayó y el brillo de su color cuando llega.
import { ANCHO_VISTA, T } from '../../sim/mundo';
import type { Cuadro, JugadorFoto } from './cuadro';
import type { postasDe } from './objetos';
import { TONOS } from './sprites';

/** Lo que no tapa a quien baja del cielo: aire, puntos de control, semillas, la lámpara, el portal y el inicio. */
const AIRE = '.!*LGP';
/** ¿Se puede pasar por esa casilla? Fuera del mapa, sí. */
export const esAire = ({ nivel }: Cuadro, fila: number, col: number): boolean => {
  const q = nivel.mapa[fila]?.[col] ?? '.';
  return AIRE.includes(q) || ['viento', 'gravedad', 'cartel', 'adorno'].includes(nivel.objetos[q]?.tipo);
};

/** Cuánto después de caer empieza a brotar y cuánto tarda, en ms. Vuelve al segundo. */
const ESPERA = 350, BROTA = 600, BRILLO = 420;

/** Un haz de su color y un brote que crece donde va a volver. Con la cámara que avanza, o en el carro, no se sabe dónde. */
export function brotar(c: Cuadro, j: JugadorFoto, hace: number, postas: ReturnType<typeof postasDe>): void {
  const { f, detras, frente, nivel } = c, t = Math.min(1, (hace - ESPERA) / BROTA);
  if (t <= 0 || f.fase !== 'jugando' || f.camara >= 0 || f.vehiculo || nivel.reglas?.duelo) return;
  const fila = nivel.mapa.findIndex((q) => q.includes('P')), p = j.vuelve ?? postas[j.posta] ?? { x: Math.max(0, nivel.mapa[fila]?.indexOf('P')) * T, y: fila * T };
  const x = p.x + T / 2, pie = p.y + T, col = p.x / T;
  let alto = pie / T - 1;
  while (alto > 0 && pie / T - alto < 11 && esAire(c, alto - 1, col)) alto--;
  // Si no hay techo sigue hasta el borde de la pantalla.
  const arriba = alto > 0 && !esAire(c, alto - 1, col) ? alto * T : Math.min(0, pie - ANCHO_VISTA);
  const tono = TONOS[c.color(j.id)], ancho = 14 * t;
  detras.fillStyle(tono, 0.3 * t).fillRect(x - ancho / 2, arriba, ancho, pie - arriba);
  const tallo = Math.round(7 * t), hoja = Math.round(4 * t);
  frente.fillStyle(tono).fillRect(x - 1, pie - tallo, 2, tallo).fillRect(x - 1 - hoja, pie - tallo - 1, hoja, 2).fillRect(x + 1, pie - tallo - 2, hoja, 2);
}

export interface Brillo { x: number; y: number; t: number; s: number }
/** Destellos de su color que salen de los pies de quien llega. Devuelve si sigue. */
export function brillar({ frente: g, ahora }: Cuadro, b: Brillo, color: number): boolean {
  const t = (ahora - b.t) / BRILLO;
  if (t >= 1) return false;
  const lado = 3 * (1 - t);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (i / 6), d = 7 + 16 * Math.sqrt(t);
    g.fillStyle(i % 2 ? 0xffffff : TONOS[color], 1 - t * 0.5).fillRect(b.x + Math.cos(a) * d - lado / 2, b.y - b.s * (1 + Math.sin(a) * d * 0.8) - lado / 2, lado, lado);
  }
  g.fillStyle(TONOS[color], 0.6 * (1 - t)).fillRect(b.x - 6 - 12 * t, b.y - (b.s > 0 ? 1.5 : 0), 12 + 24 * t, 1.5);
  return true;
}
