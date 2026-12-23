// Los carteles clavados en el suelo: qué hace una tecla en este nivel. Muestran la tecla que eligió cada uno.
import { Nivel, T, talloDe } from '../../sim/mundo';
import { nombreTecla } from '../teclas';
import type { Cuadro } from './cuadro';
import { lienzoTexto } from './fuente';
import { r } from './piezas/comun';
import { pintarTallo } from './sprites';

const ALTO = 24, TINTA = '#1b1730';

interface Cartel { x: number; y: number; tecla: string; texto: string }
export const cartelesDe = (n: Nivel): Cartel[] => n.mapa.flatMap((fila, f) => [...fila].flatMap((c, k) => {
  const o = n.objetos[c];
  return o?.tipo === 'cartel' ? [{ x: k * T, y: (f + 1) * T, tecla: o.tecla, texto: o.texto ?? '' }] : [];
}));

export function carteles({ im, nivel }: Cuadro, cuales: Cartel[]): void {
  const tallo = talloDe(nivel.reglas);
  for (const c of cuales) {
    const tecla = nombreTecla(c.tecla), clave = `cartel-${tallo}-${tecla}-${c.texto}`;
    // A dos píxeles por punto: la letra entra chica y se sigue leyendo.
    const letra = (t: string, color: string) => lienzoTexto(t, color, TINTA, 2);
    const k = letra(tecla, '#ffd76a'), t = letra(c.texto, '#ffffff'), w = Math.ceil((k.width + t.width) / 2) + 44;
    im.lienzo(clave, w * 2, (ALTO + 26) * 2, (g) => {
      g.scale(2, 2);
      r(g, '#6b4a35', w / 2 - 2, ALTO - 2, 4, 28);
      r(g, '#8d6249', 1, 0, w - 2, ALTO); r(g, '#8d6249', 0, 1, w, ALTO - 2);
      r(g, '#3f2d3f', 2, 2, w - 4, ALTO - 4);
      pintarTallo(g, tallo, 7, 9);
      g.drawImage(k, 34, 6, k.width / 2, k.height / 2);
      g.drawImage(t, 38 + k.width / 2, 6, t.width / 2, t.height / 2);
    });
    im.figura(clave, c.x + T / 2, c.y).setOrigin(0.5, 1).setScale(0.5).setDepth(-0.5);
  }
}
