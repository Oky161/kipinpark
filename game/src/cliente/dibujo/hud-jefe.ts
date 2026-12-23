// La vida del jefe: su cara y una barra con un tramo por fase. Se vacía de derecha a izquierda.
import { Foto, jefeDe, Nivel, ObjetoJefe } from '../../sim/mundo';
import { pintarEn } from './sprites';

const TINTA = '#1b1730', CASILLA = 11, CARA = 15;
const CARAS: Record<ObjetoJefe['aspecto'], [filas: string[], c: string, d: string]> = {
  rodador: [['..d..cc..d..', '..dccccccd..', '.dccccccccd.', '..cnnccnnc..', 'ddcbnccnbcdd', '..cccccccc..', '.dcbbbbbbcd.', '..dbbbbbbd..', '..d..dd..d..'], '#7489a8', '#c8596b'],
  muro: [['cccccccccccc', 'cccccccccccc', 'ccnnccccnnnc', 'cbbbcccbbbbc', 'cbnbcccbnbbc', 'cccccccccccc', 'dddddddddddd', 'cnnnnnnnnncc', 'cccccccccccc'], '#e2803f', '#b25a2c'],
  doble: [['.cccccccccc.', 'rcbbccccbbcr', 'rcbnccccnbcr', '.cccnnnnccc.', '.cccccccccc.', '.dddnnnnddd.', 'rdbnddddnbdr', 'rdbbddddbbdr', '.dddddddddd.'], '#3fae9f', '#a98be0'],
  tragon: [['.cccccccccc.', 'ccooccccoocc', 'ccnoccccnocc', 'cccccccccccc', 'cnnnnnnnnnnc', 'cnbnbnbnbnnc', 'cnnnnnnnnnnc', 'cnnbnbnbnbnc', '.cccccccccc.'], '#a56be0', '#6b3fa0'],
};

export interface Vida { aspecto: ObjetoJefe['aspecto']; fase: number; golpes: number; fases: number[] }
export function vidaDe(f: Foto, n: Nivel): Vida | null {
  const o = jefeDe(n);
  return o && f.jefe ? { aspecto: o.aspecto, fase: f.jefe.fase, golpes: f.jefe.vencido ? 0 : f.jefe.golpes, fases: o.fases.map((q) => q.golpes) } : null;
}
export const anchoVida = (v: Vida): number => CARA + 3 + v.fases.reduce((t, n) => t + n * CASILLA + 3, 0);

export function pintarVida(g: CanvasRenderingContext2D, v: Vida, x: number, y: number): void {
  const [cara, c, d] = CARAS[v.aspecto];
  g.fillStyle = TINTA; g.fillRect(x, y, anchoVida(v), 14);
  pintarEn(g, cara, x + 2, y + 3, { c, d });
  let a = x + CARA + 2;
  // La última fase va a la izquierda: es lo último que se vacía.
  for (let k = v.fases.length; k > 0; k--) {
    const quedan = k > v.fase ? v.fases[k - 1] : k === v.fase ? v.golpes : 0;
    for (let i = 0; i < v.fases[k - 1]; i++, a += CASILLA) {
      const llena = i < quedan;
      g.fillStyle = !llena ? '#45344f' : k === v.fase ? '#ff5d73' : '#b0405a'; g.fillRect(a, y + 3, CASILLA - 1, 8);
      if (llena) { g.fillStyle = k === v.fase ? '#ffb3bd' : '#d0708a'; g.fillRect(a, y + 3, CASILLA - 1, 2); }
    }
    a += 3;
  }
}
