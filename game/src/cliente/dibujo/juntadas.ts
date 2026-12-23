// Lo que se junta: la semilla o el reloj pega un salto, se achica y suelta chispas. Solo dibujo: en la partida ya no está.
import type { Cuadro } from './cuadro';
import { TONOS } from './sprites';

/** Cuánto dura, en ms. */
const DURA = 460;
/** A cuánto tiene que haber alguien, en píxeles: lo que se va sin que lo junten desaparece y nada más. */
const CERCA = 22;
interface Suelta { x: number; y: number; clave: string; chispa: number }
interface Juntada extends Suelta { t: number }

export class Juntadas {
  private vistas = new Map<string, Suelta>();
  private juntadas: Juntada[] = [];
  /** La fase del jefe: al cambiar, las de antes se van sin que nadie las junte. */
  private fase = 0;
  private tick = 0;

  limpiar(): void { this.vistas.clear(); this.juntadas = []; this.fase = 0; }

  dibujar({ f, im, frente: g, ahora, color }: Cuadro): void {
    const fase = f.jefe?.fase ?? 0;
    // También cuando el nivel arranca de nuevo, que se nota en que el tiempo vuelve atrás.
    if (fase !== this.fase || f.tick < this.tick) this.vistas.clear();
    this.fase = fase; this.tick = f.tick;
    const hay = new Map<string, Suelta>();
    for (const { x, y, de } of f.semillas) hay.set(`s${x},${y},${de}`, { x: x + 4, y: y + 4, clave: de ? `semilla${color(de)}` : 'semilla', chispa: de ? TONOS[color(de)] : 0xff9f43 });
    for (const { x, y } of f.relojes) hay.set(`r${x},${y}`, { x: x + 5, y: y + 5, clave: 'reloj', chispa: 0xe5486d });
    const quienes = [...f.js.filter((j) => !j.muerto), ...(f.vehiculo ? [f.vehiculo] : [])];
    this.vistas.forEach((s, k) => {
      if (hay.has(k)) return;
      if (quienes.some((q) => s.x > q.x - CERCA && s.x < q.x + q.w + CERCA && s.y > q.y - CERCA && s.y < q.y + q.h + CERCA)) this.juntadas.push({ ...s, t: ahora });
    });
    this.vistas = hay;
    this.juntadas = this.juntadas.filter((s) => ahora - s.t < DURA);
    for (const s of this.juntadas) {
      const t = (ahora - s.t) / DURA, y = s.y - 20 * (1 - (1 - t) * (1 - t));
      im.figura(s.clave, s.x, y).setOrigin(0.5).setScale(t < 0.3 ? 1 + t * 1.2 : Math.max(0, 1.36 * (1 - (t - 0.3) / 0.7))).setDepth(5);
      const lado = 2.6 * (1 - t), lejos = 5 + 13 * Math.sqrt(t);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.5;
        g.fillStyle(i % 2 ? 0xffd76a : s.chispa).fillRect(s.x + Math.cos(a) * lejos - lado / 2, y + Math.sin(a) * lejos - lado / 2, lado, lado);
      }
    }
  }
}
