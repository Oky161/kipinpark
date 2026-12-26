// Las cajas: quién las empuja, con cuánta fuerza, y quién hace pie contra ellas.
import { DER, IZQ } from '../teclas';
import { ANCHO, CAIDA_MAX, GRAVEDAD, T } from '../constantes';
import { peso, toca } from '../geometria';
import { bulto, libre, paredEn } from './choques';
import { cinta } from './cintas';
import { correrDibujo } from './dibujo';
import { caer } from './gravedad';
import { asoma, moverX } from './movimiento';
import { resbalon } from './rampas';
import type { Mundo } from '../mundo';
import type { Bloque, Caja, Jugador } from '../tipos';

/** Mueve las cajas y devuelve los que empujan alguna: empujando se hace pie en cualquier rampa. */
export function empujarBloques(w: Mundo): Set<Jugador> {
  const firmes = new Set<Jugador>();
  /** Con naves nada cae: ni hace falta que esté apoyada. */
  const flota = !!w.reglas.naves, apoyada = (b: Bloque) => flota || !libre(w, b, 0, b.s);
  /** Con la regla `empujaEnAire`, la que cae también se empuja. */
  const aire = !!w.reglas.empujaEnAire;
  if (flota) caerAlVacio(w);
  for (const b of w.bloques) {
    if (b.cayendo) continue;
    const der = contacto(w, b, 1), izq = contacto(w, b, -1);
    const da = quienes(w, b, der, DER), ic = quienes(w, b, izq, IZQ), a = da.length, c = ic.length;
    // Las fuerzas opuestas se restan.
    b.hay = Math.abs(a - c); b.lado = Math.sign(a - c);
    b.empujan = quienesSeVen(w, b);
    const cae = resbalon(w, b);
    // Con margen: al avanzar en fila quedan huecos de un píxel o dos, y ahí no tienen que resbalarse.
    if (w.rampas.some((q) => q.resbala)) for (const s of [1, -1])
      for (const j of contacto(w, b, s, 4)) if (w.teclas(j) & (s > 0 ? DER : IZQ)) firmes.add(j);
    const alcanza = b.hay >= b.pide;
    // Quien empuja saltando o cayendo.
    const volando = aire && alcanza && enElAire(w, a > c ? da : ic);
    if (aire && b.cae && alcanza && b.hay) {
      b.va = b.envion;
      if (b.peso) tomarImpulso(b, true, volando ? GOLPE : AIRE);
      b.envion = b.lado * ritmo(w, b);
      b.lanzada = b.lado;
    }
    if (b.cae && b.envion) {
      seguirDeLargo(w, b); caer(w, b);
      if (!lanzar(w, b) && !libre(w, b, 0, b.s)) Object.assign(b, { cae: false, envion: 0, resto: 0, lanzada: 0 });
      continue;
    }
    // Según lo que pesa, hay pasos en los que todavía no junta un píxel. Lo juntado se guarda: saliendo de una cinta el contacto se corta a cada rato.
    if (b.peso) tomarImpulso(b, alcanza, volando ? GOLPE : IMPULSO);
    if (alcanza) b.resto += ritmo(w, b);
    const avanza = b.resto >= 1;
    if (avanza) b.resto--;
    if (avanza && apoyada(b)) {
      const s = Math.sign(a - c), tecla = s > 0 ? DER : IZQ;
      const [atras, frente] = s > 0 ? [der, izq] : [izq, der];
      if (a && c) for (const j of [...frente].reverse()) moverX(w, j, s);
      // Quien está quieto entre la caja y los que empujan se mueve con ellos.
      if (avanzar(w, b, s)) atras.forEach((j, i) => {
        if (!(w.teclas(j) & tecla) && quienes(w, b, atras.slice(i + 1), tecla).length) moverX(w, j, s);
      });
    } else if (cae && avanza === alcanza) moverX(w, b, cae); // baja sola si nadie la frena con el cuerpo
    // Entre píxel y píxel se dibuja avanzando parejo, con los que la empujan.
    if (alcanza && b.resto && libre(w, b, b.lado, 0)) for (const m of [b, ...(b.lado > 0 ? der : izq).filter((j) => w.teclas(j) & (b.lado > 0 ? DER : IZQ))]) correrDibujo(w, m, b.lado * b.resto);
    if (flota) continue;
    // Al dejar el borde se lleva el envión. Recién cuando bajó un píxel: así en un hueco justo entra derecha.
    if (!libre(w, b, 0, b.s)) { b.envion = alcanza ? b.lado * ritmo(w, b) : 0; if (b.envion) b.lanzada = b.lado; }
    const antes = b.y;
    caer(w, b);
    b.cae = b.y !== antes && libre(w, b, 0, b.s);
    lanzar(w, b);
  }
  return firmes;
}

/** Una caja con peso arranca despacio y toma velocidad mientras la empujan; al soltarla la pierde enseguida. Con la que llega al borde, cae: despacio, casi derecha; con impulso, más lejos. */
function tomarImpulso(b: Bloque, alcanza: boolean, pasos = IMPULSO): void {
  const tope = 1 / b.peso!, va = (b.va ?? 0) * b.lado > 0 || !b.lado ? Math.abs(b.va ?? 0) : 0;
  b.va = alcanza ? b.lado * Math.min(tope, va + tope / pasos) : Math.sign(b.va ?? 0) * Math.max(0, va - tope / FRENA);
}
/** Pasos que tarda en tomar toda la velocidad, y en perderla. En el aire nada la roza: responde antes, y alcanza para corregir la caída. */
const IMPULSO = 40, FRENA = 10, AIRE = 20;
/** Quien le llega saltando o cayendo la toca pocos pasos, y ya trae la velocidad: la caja la toma casi de una. */
const GOLPE = 5;
const enElAire = (w: Mundo, quienes: number[]): boolean => w.jugadores.some((j) => !j.piso && quienes.includes(j.id));

/** Con naves, la que tiene `cae` se va al vacío en cuanto no le queda nada abajo: ya no choca con nadie, y al salir del mapa deja de estar. */
function caerAlVacio(w: Mundo): void {
  for (const b of w.bloques) {
    const abajo = { x: b.x, y: b.y + 1, w: b.w, h: b.h };
    if (!b.cayendo && b.pesa && !paredEn(w, abajo) && !w.rojas.some((r) => toca(abajo, r))) Object.assign(b, { cayendo: true, hay: 0, lado: 0, empujan: [], resto: 0 });
    if (!b.cayendo) continue;
    b.vy = Math.min(b.vy + GRAVEDAD, CAIDA_MAX);
    b.y += b.vy;
  }
  if (w.bloques.some((b) => b.cayendo && b.y > w.alto + T)) w.bloques = w.bloques.filter((b) => !b.cayendo || b.y <= w.alto + T);
}

/** Con la regla `enFila`, primero corre a las cajas que tiene adelante: cada una pide lo suyo, y alcanza con la misma gente. */
function avanzar(w: Mundo, b: Bloque, s: number): boolean {
  if (w.reglas.enFila) {
    const c = { x: b.x + s, y: b.y, w: b.w, h: b.h };
    for (const q of w.bloques) if (q !== b && toca(q, c)) {
      // Ya está sobre un pozo: primero cae.
      if (w.reglas.lanzaCajas && libre(w, q, 0, q.s)) return false;
      if (w.reglas.lanzaCajas) q.lanzada = s;
      Object.assign(q, { hay: b.hay, lado: b.lado, empujan: b.empujan });
      if (q.pide > b.hay || (q.de && q.de !== b.de) || !avanzar(w, q, s)) return false;
    }
  }
  return moverX(w, b, s);
}

/** Con la regla `lanzaCajas`, el resorte la tira para arriba y sigue para el lado al que la empujaban. Devuelve si la lanzó. */
function lanzar(w: Mundo, b: Bloque): boolean {
  const resorte = w.reglas.lanzaCajas && b.vy * b.s >= 0 && w.resortes.find((r) => r.s === b.s && toca(b, r));
  if (!resorte) return false;
  b.lanzada ||= 1;
  Object.assign(b, { vy: -resorte.vy * b.s, restoY: 0, resto: 0, cae: true, envion: b.lanzada * VUELA });
  return true;
}
/** A cuánto avanza una caja lanzada, en píxeles por paso. */
const VUELA = 0.6;

/** En el aire avanza a lo que la empujaban. Si choca con algo, sigue cayendo derecha; recién lanzada, la pared del pozo no la frena. */
function seguirDeLargo(w: Mundo, b: Bloque): void {
  b.resto += Math.abs(b.envion);
  if (b.resto >= 1) { b.resto--; if (!moverX(w, b, Math.sign(b.envion))) { b.resto = 0; if (!b.lanzada || b.vy * b.s >= 0) b.envion = 0; } }
  if (b.envion && libre(w, b, Math.sign(b.envion), 0)) correrDibujo(w, b, Math.sign(b.envion) * b.resto);
}

/** Qué parte de lo que se camina avanza una caja. La que pide a varios y la que tiene dueño, entera; la que mueve cualquiera, según cuántas casillas mide y cuántos la empujan. Con peso propio, el impulso que lleva.
 * Arriba de una cinta no pesa: ya la lleva o la frena la cinta. */
const ritmo = (w: Mundo, b: Bloque): number => (cinta(w, b) ? 1 : b.peso ? Math.abs(b.va ?? 0) : b.pide > 1 || b.de ? 1 : Math.min(1, (b.hay + 1) / (b.w * b.h / (T * T) + 2)));

/** Los que se muestran empujando. En una cinta, o avanzando en fila, se despegan un píxel o dos a cada rato: con ese margen no titilan. */
function quienesSeVen(w: Mundo, b: Bloque): number[] {
  const van = (s: number, tecla: number) => quienes(w, b, contacto(w, b, s, 2).filter((j) => j.piso || w.reglas.naves || w.reglas.empujaEnAire), tecla), da = van(1, DER), ic = van(-1, IZQ);
  return (da.length > ic.length ? da : ic).slice(0, Math.abs(da.length - ic.length));
}

/** Lo que empuja cada uno. El chico, nada; con botones que cambian el tamaño de a poco, todos lo mismo. */
const empuje = (w: Mundo, j: Jugador): number => (w.medidas.length ? 1 : j.w < ANCHO ? 0 : peso(j) * (w.poder(j) === 'fuerza' ? 2 : 1));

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
      if ((!j.piso && !margen && !w.reglas.naves && !w.reglas.empujaEnAire) || fila.includes(j) || w.teclas(j) & contra) continue;
      const lejos = s > 0 ? c.x - j.x - j.w : j.x - c.x - c.w;
      if (lejos < 0 || lejos > (w.reglas.naves ? 2 : margen) || asoma(j, b)) continue;
      const q = bulto(w, j);
      if (q.y < c.y + c.h && c.y < q.y + q.h) { fila.push(j); cajas.push(j); }
    }
  }
  return fila;
}
