// Las cajas: quién las empuja, con cuánta fuerza, y quién hace pie contra ellas.
import { DER, IZQ } from '../teclas';
import { ANCHO } from '../constantes';
import { peso } from '../geometria';
import { bulto, libre } from './choques';
import { caer } from './gravedad';
import { asoma, moverX } from './movimiento';
import { resbalon } from './rampas';
import type { Mundo } from '../mundo';
import type { Bloque, Caja, Jugador } from '../tipos';

/** Mueve las cajas y devuelve los que empujan alguna: empujando se hace pie en cualquier rampa. */
export function empujarBloques(w: Mundo): Set<Jugador> {
  const firmes = new Set<Jugador>();
  for (const b of w.bloques) {
    const der = contacto(w, b, 1), izq = contacto(w, b, -1);
    const da = quienes(w, b, der, DER), ic = quienes(w, b, izq, IZQ), a = da.length, c = ic.length;
    // Las fuerzas opuestas se restan.
    b.hay = Math.abs(a - c); b.lado = Math.sign(a - c);
    b.empujan = quienesSeVen(w, b);
    const cae = resbalon(w, b);
    // Con margen: al avanzar en fila quedan huecos de un píxel o dos, y ahí no tienen que resbalarse.
    if (w.rampas.some((q) => q.resbala)) for (const s of [1, -1])
      for (const j of contacto(w, b, s, 4)) if (w.teclas(j) & (s > 0 ? DER : IZQ)) firmes.add(j);
    if (b.hay >= b.pide && !libre(w, b, 0, b.s)) {
      const s = Math.sign(a - c), tecla = s > 0 ? DER : IZQ;
      const [atras, frente] = s > 0 ? [der, izq] : [izq, der];
      if (a && c) for (const j of [...frente].reverse()) moverX(w, j, s);
      // Quien está quieto entre la caja y los que empujan se mueve con ellos.
      if (moverX(w, b, s)) atras.forEach((j, i) => {
        if (!(w.teclas(j) & tecla) && quienes(w, b, atras.slice(i + 1), tecla).length) moverX(w, j, s);
      });
    } else if (cae) moverX(w, b, cae); // baja sola si nadie la frena con el cuerpo
    caer(w, b);
  }
  return firmes;
}

/** Los que se muestran empujando. En una cinta, o avanzando en fila, se despegan un píxel o dos a cada rato: con ese margen no titilan. */
function quienesSeVen(w: Mundo, b: Bloque): number[] {
  const van = (s: number, tecla: number) => quienes(w, b, contacto(w, b, s, 2).filter((j) => j.piso), tecla), da = van(1, DER), ic = van(-1, IZQ);
  return (da.length > ic.length ? da : ic).slice(0, Math.abs(da.length - ic.length));
}

/** Lo que empuja cada uno. El chico, nada. */
const empuje = (w: Mundo, j: Jugador): number => (j.w < ANCHO ? 0 : peso(j) * (w.poder(j) === 'fuerza' ? 2 : 1));

/** Los de `fila` que aprietan `tecla`, tantas veces como lo que vale cada uno. Una caja con dueño solo cuenta al suyo. */
function quienes(w: Mundo, b: Bloque, fila: Jugador[], tecla: number): number[] {
  return fila.filter((j) => (!b.de || b.de === j.id) && w.teclas(j) & tecla)
    .flatMap((j) => Array<number>(empuje(w, j)).fill(j.id));
}

/** Fila de jugadores pegados a `b`, o a menos de `margen`, del lado que lo empujaría hacia `s`, del más cercano al más lejano. */
export function contacto(w: Mundo, b: Bloque, s: number, margen = 0): Jugador[] {
  const contra = s > 0 ? IZQ : DER;
  const fila: Jugador[] = [];
  const cajas: Caja[] = [b];
  for (let i = 0; i < cajas.length; i++) {
    const c = bulto(w, cajas[i]);
    for (const j of w.presentes()) {
      if ((!j.piso && !margen) || fila.includes(j) || w.teclas(j) & contra) continue;
      const lejos = s > 0 ? c.x - j.x - j.w : j.x - c.x - c.w;
      if (lejos < 0 || lejos > margen || asoma(j, b)) continue;
      const q = bulto(w, j);
      if (q.y < c.y + c.h && c.y < q.y + q.h) { fila.push(j); cajas.push(j); }
    }
  }
  return fila;
}
