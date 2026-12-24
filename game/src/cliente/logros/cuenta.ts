// Mira las fotos de la partida y dice qué pasó en cada nivel. Sin pantalla, red ni guardado: vale igual para el host y para los invitados.
import { Foto, Nivel, T } from '../../sim/mundo';

/** Lo que deja un nivel. */
export interface Suceso {
  /** Casillas con alguien encima y por el techo; segundos de la torre que más duró. */
  llevar: number; techo: number; torre: number;
  /** Si se ganó un nivel de campaña. `limpio`: sin fallar desde que se llegó. `juntos`: entraron todos al portal en menos de 2 segundos. */
  victoria?: { id: string; cuantos: number; pasos: number; limpio: boolean; juntos: boolean; semillas: number };
  /** Si terminó un duelo. */
  duelo?: { id: string; gano: boolean };
}
type Tuki = Foto['js'][number];

/** Pasos entre el primero y el último en entrar al portal. */
const JUNTOS = 120;
/** Con más pasos que estos sin noticias, no se sabe qué pasó en el medio. */
const CORTE = 30;
/** Píxeles por paso: más que esto no es caminar, es haber vuelto a otro lugar. */
const RAPIDO = 4;

const suelto = (j: Tuki) => !j.dentro && !j.muerto && !j.en && !j.auto;
/** ¿`a` está parado encima de `b`? Colgados del techo, encima es para abajo. El dibujo corre a cada uno menos de un píxel y medio. */
const encima = (a: Tuki, b: Tuki) => a !== b && suelto(a) && suelto(b) && a.piso && a.s === b.s && a.x < b.x + b.w && b.x < a.x + a.w
  && Math.abs(a.s > 0 ? a.y + a.h - b.y : a.y - b.y - b.h) < 1.5;
/** ¿Están los `n` uno arriba del otro, en una sola fila? */
function torre(js: Tuki[], n: number): boolean {
  if (n < 2 || js.length !== n || !js.every((j) => suelto(j) && j.piso)) return false;
  const fila = [...js].sort((a, b) => (b.y - a.y) * a.s);
  return fila.every((j, i) => !i || encima(j, fila[i - 1]));
}

export class Cuenta {
  private nivel: Nivel | null = null;
  private yo = 0;
  private gente = '';
  private cuantos = 0;
  private fallo = false;
  private antes: Foto | null = null;
  /** Este intento ya terminó: si llega otra foto del final, no cuenta de nuevo. */
  private cerrado = false;
  /** Paso en el que entró cada uno al portal. */
  private entro = new Map<number, number>();
  /** Pasos que lleva la torre. */
  private parada = 0;
  // Lo que se junta hasta terminar el nivel. Un intento perdido también suma.
  private llevar = 0;
  private techo = 0;
  private torre = 0;

  /** Empieza un nivel, o se reintenta. `gente`: los números de los que están en la sala. */
  empezar(nivel: Nivel, yo: number, gente: number[]): void {
    const estos = [...gente].sort((a, b) => a - b).join();
    // Reintentar no borra las fallas; cambiar de nivel o de gente, sí.
    if (nivel.id !== this.nivel?.id || estos !== this.gente) this.fallo = false;
    Object.assign(this, { nivel, yo, gente: estos, cuantos: gente.length, antes: null, cerrado: false, parada: 0 });
    this.entro.clear();
  }

  /** Devuelve lo que pasó en el nivel solo cuando termina. */
  foto(f: Foto): Suceso | null {
    const n = this.nivel;
    if (!n || this.cerrado) return null;
    this.mirar(f, n);
    this.antes = f;
    if (f.fase === 'derrota') this.cerrado = true;
    if (f.fase !== 'victoria' && f.fase !== 'fin') return null;
    this.cerrado = true;
    const s = this.sacar();
    if (f.fase === 'victoria' && !n.modo && !n.piloto) {
      s.victoria = { id: n.id, cuantos: this.cuantos, pasos: f.tick, limpio: !this.fallo, juntos: this.juntos(f), semillas: f.total - f.semillas.length };
    }
    // Si empatan todos, no le ganaron a nadie.
    if (f.fase === 'fin' && n.modo === 'duelo') s.duelo = { id: n.id, gano: f.ganan.includes(this.yo) && f.ganan.length < this.cuantos };
    return s;
  }

  /** De vuelta en la sala o afuera: lo caminado queda. */
  salir(): Suceso | null {
    const habia = !!this.nivel;
    this.nivel = null;
    return habia ? this.sacar() : null;
  }

  private sacar(): Suceso {
    const s = { llevar: this.llevar / T, techo: this.techo / T, torre: this.torre / 60 };
    this.llevar = this.techo = this.torre = 0;
    return s;
  }

  private mirar(f: Foto, n: Nivel): void {
    const a = this.antes, pasos = a ? f.tick - a.tick : 0, sigue = !!a && pasos > 0 && pasos <= CORTE;
    if (f.fase === 'derrota' || f.js.some((j) => j.muerto && !a?.js.find((q) => q.id === j.id)?.muerto)
      || (f.jefe && a?.jefe && f.jefe.vidas < a.jefe.vidas)) this.fallo = true;
    for (const j of f.js) if (!j.dentro) this.entro.delete(j.id); else if (!this.entro.has(j.id)) this.entro.set(j.id, f.tick);
    if (f.encastre) return;
    this.parada = torre(f.js, this.cuantos) ? this.parada + (sigue ? pasos : 0) : 0;
    this.torre = Math.max(this.torre, this.parada);
    // Con un solo tuki para todos, es el de cada uno.
    const mio = (g: Foto) => (n.reglas?.compartido ? g.js[0] : g.js.find((j) => j.id === this.yo));
    const j = mio(f), q = a && mio(a);
    if (!sigue || !j || !q || !suelto(j) || !suelto(q) || !j.andando) return;
    const dx = Math.abs(j.x - q.x);
    if (dx > pasos * RAPIDO) return;
    if (j.s < 0 && q.s < 0 && j.piso && q.piso) this.techo += dx;
    if (f.js.some((o) => encima(o, j)) && a!.js.some((o) => encima(o, q))) this.llevar += dx;
  }

  private juntos(f: Foto): boolean {
    const ts = [...this.entro.values()];
    return f.js.length > 1 && f.js.every((j) => j.dentro) && Math.max(...ts) - Math.min(...ts) < JUNTOS;
  }
}
