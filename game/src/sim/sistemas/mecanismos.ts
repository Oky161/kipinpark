// Botones y lo que activan: paredes, puentes, plataformas y ascensores. También los pisos frágiles.
import { BAJA, CEDE, LENTO, PISO_AUSENTE, PISO_AVISO } from '../constantes';
import { peso, solapeX, toca } from '../geometria';
import { cuerpos, moviles } from './choques';
import { prende } from './cuerpo';
import { correrDibujo } from './dibujo';
import { moverX, moverY, pila, subir } from './movimiento';
import type { Mundo } from '../mundo';
import type { Ascensor, Boton, Caja, Cuerpo, Movil, Piso, Plataforma } from '../tipos';

export function mecanismos(w: Mundo): void {
  for (const b of w.botones) apretar(w, b);
  for (const d of w.compuertas) {
    // No se cierra encima de nadie.
    if (activo(w, d.canal)) d.abierta = true;
    else if (d.abierta && !cuerpos(w).some((m) => toca(m, d))) d.abierta = false;
  }
  for (const p of w.puentes) {
    // No aparece encima de nadie.
    if (!activo(w, p.canal)) p.firme = false;
    else if (!p.firme && !ocupa(w, p)) p.firme = true;
  }
  for (const p of w.plataformas) viajar(w, p);
  for (const a of w.ascensores) cargar(w, a);
  for (const p of w.pisos) romper(w, p);
}

/** ¿Hay alguien, algo o una pelota en ese lugar? Lo que aparezca encima los dejaría trabados adentro. */
const ocupa = (w: Mundo, c: Caja): boolean => [...cuerpos(w), ...w.pelotas].some((m) => toca(m, c));

export function activo(w: Mundo, canal: string): boolean {
  return w.botones.some((b) => b.canal === canal && b.activo) || w.dianas.some((d) => d.canal === canal && d.activo)
    || w.muros.some((m) => m.canal === canal && !w.ladrillos.some((l) => l.grupo === m.grupo))
    || (w.jefe !== null && prende(w.jefe, canal));
}

/** Los botones con tiempo de un canal, si los soltaron todos y todavía corren. */
function corriendo(w: Mundo, canal: string): Boton[] {
  const bs = w.botones.filter((b) => b.canal === canal && b.activo);
  return bs.every((b) => b.dura && b.hay < b.pide) ? bs : [];
}
/** Segundos que le quedan a lo que depende de un botón con tiempo; 0 si no está corriendo. */
export function quedan(w: Mundo, canal: string): number {
  return Math.ceil(Math.max(0, ...corriendo(w, canal).map((b) => b.queda)) / 60);
}
/** Lo mismo en octavos de lo que dura, para lo que se apaga en menos de un segundo. */
export function octavos(w: Mundo, canal: string): number {
  return Math.ceil(Math.max(0, ...corriendo(w, canal).map((b) => b.queda / b.dura)) * 8);
}

function apretar(w: Mundo, b: Boton): void {
  const pisan = moviles(w).filter((m) => m.tipo !== 'ascensor' && m.tipo !== 'plataforma' && m.s < 0 === b.techo
    && (b.techo ? m.y === b.y : m.y + m.h === b.y + b.h) && solapeX(m, b) > 0);
  const pesan = new Set<Movil>();
  for (const m of pisan) pila(w, m).forEach((q) => pesan.add(q));
  b.hay = b.caja ? Math.min(1, [...pesan].filter((m) => m.tipo === 'bloque').length) : [...pesan].reduce((t, m) => t + peso(m), 0);
  const lleno = b.hay >= b.pide;
  b.queda = lleno ? b.dura : Math.max(0, b.queda - 1);
  b.activo = lleno || b.queda > 0 || (b.fijo && b.activo);
}

/** Con canal va mientras el botón está activo y vuelve si no; sin canal va y viene sola. */
function viajar(w: Mundo, p: Plataforma): void {
  if (p.canal) p.ida = activo(w, p.canal);
  else if (p[p.eje] === (p.ida ? p.hasta : p.desde) && ++p.pausa > 90) { p.ida = !p.ida; p.pausa = 0; }
  const s = Math.sign((p.ida ? p.hasta : p.desde) - p[p.eje]);
  if (!s) return;
  const va = w.tick % LENTO / LENTO;
  if (va) { correrDibujo(w, p, p.eje === 'x' ? s * va : 0, p.eje === 'y' ? s * va : 0); return; }
  if (p.eje === 'x') moverX(w, p, s);
  else if (s < 0) subir(w, p);
  else if (!moverY(w, p, 1) && !p.canal) p.ida = !p.ida;
}

function cargar(w: Mundo, a: Ascensor): void {
  a.hay = pila(w, a).filter((m) => m.tipo === 'jugador').reduce((t, m) => t + peso(m), 0);
  if (a.cede) a.cede--;
  if (a.hay >= a.pide || a.trabado || a.cede) { if (a.y > a.tope) subir(w, a); }
  // Si hay algo debajo, sube un momento para dejarlo salir.
  else if (a.y < a.base) { if (w.tick % BAJA) correrDibujo(w, a, 0, w.tick % BAJA / BAJA); else if (!moverY(w, a, 1)) a.cede = CEDE; }
  if (a.traba && a.y === a.tope) a.trabado = true;
}

/** El piso frágil: al pisarlo avisa, se rompe y vuelve cuando no hay nadie en el lugar. */
function romper(w: Mundo, p: Piso): void {
  if (p.t > 0) {
    p.t++;
    if (p.t > PISO_AVISO + PISO_AUSENTE) p.t = ocupa(w, p) ? p.t - 1 : 0;
  } else if (cuerpos(w).some((m) => ((m as Cuerpo).s < 0 ? m.y === p.y + p.h : m.y + m.h === p.y) && solapeX(m, p) > 0)) p.t = 1;
}
