// Botones y lo que activan: paredes, puentes, plataformas y ascensores. También los pisos frágiles.
import { BAJA, LENTO, PISO_AUSENTE, PISO_AVISO, T } from '../constantes';
import { peso, solapeX, toca } from '../geometria';
import { cuerpos, libre, moviles } from './choques';
import { prende } from './cuerpo';
import { correrDibujo } from './dibujo';
import { encima, moverX, moverY, pila, subir } from './movimiento';
import type { Mundo } from '../mundo';
import type { Ascensor, Boton, Caja, Cuerpo, Movil, Piso, Plataforma, Puente } from '../tipos';

export function mecanismos(w: Mundo): void {
  for (const b of w.botones) apretar(w, b);
  for (const d of w.compuertas) {
    // No se cierra encima de nadie.
    if (activo(w, d.canal) !== d.alReves) d.abierta = true;
    else if (d.abierta && !cuerpos(w).some((m) => toca(m, d))) d.abierta = false;
  }
  for (const p of w.puentes) {
    if (p.sale) { extender(w, p); continue; }
    // Donde hay alguien, esa casilla espera a que se vaya; las demás aparecen igual.
    const estorban = (ks: number[]) => ks.filter((k) => ocupa(w, { x: p.x + k * T, y: p.y, w: T, h: p.h }));
    const esta = p.prendido ? w.tick % (p.prendido + p.apagado) >= p.apagado : activo(w, p.canal);
    if (!esta) { p.firme = false; p.huecos = []; }
    else if (!p.firme) { p.firme = true; p.huecos = estorban([...Array(p.w / T).keys()]); }
    else if (p.huecos.length) p.huecos = estorban(p.huecos);
  }
  for (const p of w.plataformas) viajar(w, p);
  for (const a of w.ascensores) cargar(w, a);
  for (const p of w.pisos) romper(w, p);
}

/** Sale de a un píxel mientras está activo, y si no vuelve a su lugar. Con alguien en la punta lo espera. */
function extender(w: Mundo, p: Puente): void {
  if (!activo(w, p.canal)) p.largo = Math.max(p.asoma, p.largo - 1);
  else if (p.largo < p.w && !ocupa(w, { x: p.sale > 0 ? p.x + p.largo : p.x + p.w - p.largo - 1, y: p.y, w: 1, h: p.h })) p.largo++;
  p.firme = p.largo > 0;
}

/** ¿Hay alguien, algo o una pelota en ese lugar? Lo que aparezca encima los dejaría trabados adentro. */
const ocupa = (w: Mundo, c: Caja): boolean => [...cuerpos(w), ...w.pelotas].some((m) => toca(m, c));

export function activo(w: Mundo, canal: string): boolean {
  if (!canal) return false;
  return w.botones.some((b) => b.canal === canal && b.activo) || w.dianas.some((d) => d.canal === canal && d.activo)
    || w.muros.some((m) => m.canal === canal && !w.ladrillos.some((l) => l.grupo === m.grupo))
    || (w.jefe !== null && prende(w.jefe, canal));
}

/** Los botones con tiempo de un canal que están corriendo, si nada más lo activa. */
function corriendo(w: Mundo, canal: string): Boton[] {
  const bs = w.botones.filter((b) => b.canal === canal && b.activo);
  return bs.every((b) => b.dura) ? bs : [];
}
/** Cuánto le queda a lo que depende de un botón con tiempo, en `partes` de lo que dura; 0 si no está corriendo. */
export function quedan(w: Mundo, canal: string, partes: number): number {
  return Math.ceil(Math.max(0, ...corriendo(w, canal).map((b) => b.queda / b.dura)) * partes);
}

function apretar(w: Mundo, b: Boton): void {
  const pisan = moviles(w).filter((m) => m.tipo !== 'ascensor' && m.tipo !== 'plataforma' && m.s < 0 === b.techo
    && (b.techo ? m.y === b.y : m.y + m.h === b.y + b.h) && solapeX(m, b) > 0);
  const pesan = new Set<Movil>();
  for (const m of pisan) pila(w, m).forEach((q) => pesan.add(q));
  // El del vidrio cuenta personas: ni las cajas ni ser grande reemplazan a nadie.
  b.hay = b.canal === w.reglas.campana ? [...pesan].filter((m) => m.tipo === 'jugador').length : [...pesan].reduce((t, m) => t + peso(m), 0);
  const lleno = b.hay >= b.pide;
  // El tiempo corre desde que se aprieta. Mientras corre no se estira, ni quedándose encima ni volviendo a pisar: hay que esperar a que termine.
  b.queda = lleno && !b.lleno && !b.queda ? b.dura : Math.max(0, b.queda - 1);
  b.lleno = lleno;
  // El que suma tiempo lo hace una sola vez: después queda apretado.
  if (b.suma && lleno && !b.activo) w.extra += b.suma;
  b.activo = b.dura ? b.queda > 0 : lleno || (b.fijo && b.activo);
}

/** Con velocidad propia: junta la fracción de cada paso, y dice si ya completó un píxel para `s`. */
function pasito(p: { vel?: number; resto?: number }, s: number, vel = p.vel!): boolean {
  const antes = (p.resto ?? 0) * s, va = Math.max(0, antes) + vel, entero = va >= 1 - 1e-9;
  p.resto = (entero ? va - 1 : va) * s;
  return entero;
}

/** Con canal va mientras el botón está activo y vuelve si no; sin canal va y viene sola. */
function viajar(w: Mundo, p: Plataforma): void {
  if (p.canal) p.ida = activo(w, p.canal);
  else if (p[p.eje] === (p.ida ? p.hasta : p.desde) && ++p.pausa > 90) { p.ida = !p.ida; p.pausa = 0; }
  const s = Math.sign((p.ida ? p.hasta : p.desde) - p[p.eje]);
  if (!s) return;
  if (p.vel) {
    const avanza = pasito(p, s);
    if (avanza) {
      const siguio = p.pared ? barrer(w, p, s) : p.eje === 'x' ? moverX(w, p, s) : s < 0 ? subir(w, p) : moverY(w, p, 1);
      if (!siguio) { p.resto = 0; if (p.pared || !p.canal) p.ida = !p.ida; return; }
    }
    if (p[p.eje] === (s > 0 ? Math.max(p.desde, p.hasta) : Math.min(p.desde, p.hasta))) { p.resto = 0; return; }
    correrDibujo(w, p, p.eje === 'x' ? p.resto! : 0, p.eje === 'y' ? p.resto! : 0);
    if (p.pared) acompanar(w, p, s, p.resto!);
    return;
  }
  const va = w.tick % LENTO / LENTO;
  if (va) { correrDibujo(w, p, p.eje === 'x' ? s * va : 0, p.eje === 'y' ? s * va : 0); if (p.pared) acompanar(w, p, s, s * va); return; }
  if (p.pared) { if (!barrer(w, p, s)) p.ida = !p.ida; }
  else if (p.eje === 'x') moverX(w, p, s);
  else if (s < 0) subir(w, p);
  else if (!moverY(w, p, 1) && !p.canal) p.ida = !p.ida;
}

/** La pared corre a los que tiene adelante. Si alguno no puede moverse, no lo aplasta: se da vuelta. */
function barrer(w: Mundo, p: Plataforma, s: number): boolean {
  const c = { x: p.x + s, y: p.y, w: p.w, h: p.h };
  for (const m of moviles(w)) if (m !== p && toca(m, c) && !correr(w, m, s)) return false;
  return moverX(w, p, s);
}
/** Entre un píxel y otro, los que empuja se dibujan corridos lo mismo que ella: si no, van a tirones. Los que van arriba de otro ya lo siguen. */
function acompanar(w: Mundo, p: Plataforma, s: number, cuanto: number): void {
  const van: Movil[] = [p], todos = moviles(w).filter((m) => m.tipo !== 'ascensor' && m.tipo !== 'plataforma');
  for (let i = 0; i < van.length; i++) for (const m of todos) if (!van.includes(m) && toca(m, { x: van[i].x + s, y: van[i].y, w: van[i].w, h: van[i].h })) van.push(m);
  const suyos = van.slice(1);
  // Contra algo que no cede no avanzan.
  if (!suyos.every((m) => libre(w, m, s, 0, van))) return;
  for (const m of suyos) if (!suyos.some((o) => o !== m && encima(w, o).includes(m))) correrDibujo(w, m, cuanto);
}
/** Mueve un píxel a `m` y, antes, a quien tenga pegado adelante. */
function correr(w: Mundo, m: Movil, s: number): boolean {
  if (m.tipo === 'ascensor' || m.tipo === 'plataforma') return false;
  const c = { x: m.x + s, y: m.y, w: m.w, h: m.h };
  for (const q of moviles(w)) if (q !== m && toca(q, c) && !correr(w, q, s)) return false;
  return moverX(w, m, s);
}

/** Un paso del ascensor hacia `s`, a un píxel por paso o a su velocidad, sin pasarse de `fin`. */
function correrA(w: Mundo, a: Ascensor, s: number, fin: number, vel = a.vel): void {
  if ((!vel || pasito(a, s, vel)) && !(s < 0 ? subir(w, a) : moverY(w, a, 1))) a.resto = 0;
  if (!vel) return;
  if (a.y === fin) a.resto = 0; else correrDibujo(w, a, 0, a.resto!);
}

function cargar(w: Mundo, a: Ascensor): void {
  // Las cajas cuentan como uno más, igual que en los botones.
  a.hay = pila(w, a).filter((m) => m.tipo === 'jugador' || m.tipo === 'bloque').reduce((t, m) => t + peso(m), 0);
  if (a.baja) {
    if (a.trabado) return;
    if (a.traba && a.y === a.tope) { a.trabado = true; return; }
    if (a.hay >= a.pide) { if (a.y < a.tope && libre(w, a, 0, 1)) correrA(w, a, 1, a.tope); }
    else if (a.y > a.base) correrA(w, a, -1, a.base);
    return;
  }
  if (a.hay >= a.pide || a.trabado) { if (a.y > a.tope) correrA(w, a, -1, a.tope); }
  // Si hay algo debajo se queda apoyado encima: quien se metió ahí queda encerrado.
  else if (a.y < a.base && a.regreso) { if (libre(w, a, 0, 1)) correrA(w, a, 1, a.base, a.regreso); }
  else if (a.y < a.base && libre(w, a, 0, 1)) { if (w.tick % BAJA) correrDibujo(w, a, 0, w.tick % BAJA / BAJA); else moverY(w, a, 1); }
  if (a.traba && a.y === a.tope) a.trabado = true;
}

/** El piso frágil: al pisarlo avisa, se rompe y vuelve cuando no hay nadie en el lugar. */
function romper(w: Mundo, p: Piso): void {
  if (p.t > 0) {
    // Ya no vuelve: los pedazos terminaron de caer.
    if (w.reglas.sinVuelta && p.t >= PISO_AVISO + PISO_AUSENTE * 0.4) return;
    p.t++;
    if (p.t > PISO_AVISO + PISO_AUSENTE) p.t = ocupa(w, p) ? p.t - 1 : 0;
  } else if (cuerpos(w).some((m) => ((m as Cuerpo).s < 0 ? m.y === p.y + p.h : m.y + m.h === p.y) && solapeX(m, p) > 0)) p.t = 1;
}
