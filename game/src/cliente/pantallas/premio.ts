// Lo que deja cada nivel: el reloj del intento, la medalla al ganar y el aviso de los logros.
import type { Foto, Nivel } from '../../sim/mundo';
import { Cuenta, Suceso } from '../logros/cuenta';
import { anotar, guardado } from '../logros/guardado';
import { conReloj, falto, justo, medallaDe, NOMBRES, reloj } from '../logros/medallas';
import { losNiveles } from '../partida';
import { $ } from './comun';
import { lienzoMedalla, lienzoPractica } from './interfaz';

/** Cuánto se ve el aviso, en ms, si antes no empieza otro nivel. */
const DURA = 4500;
/** Los que se nombran en un aviso; los demás se cuentan. */
const NOMBRADOS = 3;
const cuenta = new Cuenta();
let espera = 0;
/** Con bots no se cuentan logros ni se guardan tiempos. */
let practica = false;
/** Entró con la partida empezada: no cuenta nada de este nivel. */
let mira = false;

function anunciar(s: Suceso | null): void {
  const van = s ? anotar(losNiveles(), s).map((a) => a.titulo) : [];
  if (!van.length) return;
  const mas = van.length - NOMBRADOS;
  $('conseguido').textContent = `${van.length > 1 ? 'Logros' : 'Logro'}: ${van.slice(0, NOMBRADOS).join(', ')}${mas > 0 ? ` y ${mas} más` : ''}`;
  $('conseguido').hidden = false;
  clearTimeout(espera);
  espera = window.setTimeout(() => { $('conseguido').hidden = true; }, DURA);
}

function premiar(n: Nivel, cuantos: number, pasos: number): void {
  const m = medallaDe(n.tiempos, cuantos, pasos), falta = falto(n.tiempos, cuantos, pasos), textos = document.createElement('div');
  const renglon = (t: string) => { const p = document.createElement('p'); p.textContent = t; textos.append(p); };
  renglon(`${NOMBRES[m]} ${justo(pasos)}`.trim());
  if (falta) { const d = Math.ceil(falta / 6); renglon(`A ${Math.floor(d / 10)},${d % 10} s ${['del bronce', 'de la plata', 'del oro'][m]}`); }
  $('premio').replaceChildren(...(m ? [lienzoMedalla(m, 6)] : []), textos);
  $('premio').hidden = false;
}

function premiarPractica(n: Nivel, pasos: number): void {
  const mia = guardado().marcas[n.id];
  const textos = document.createElement('div');
  // La ganada sin bots no se pierde: se muestra, para que no parezca que la práctica la pisó.
  for (const t of [`Práctica ${justo(pasos)}`, mia?.m ? `Tu medalla sigue: ${NOMBRES[mia.m]}, ${justo(mia.t)}` : 'Con bots no hay logros ni récords']) { const p = document.createElement('p'); p.textContent = t; textos.append(p); }
  $('premio').replaceChildren(mia?.m ? lienzoMedalla(mia.m, 6) : lienzoPractica(6), textos);
  $('premio').hidden = false;
}

export function empezarCuenta(n: Nivel, yo: number, gente: number[], bots: boolean): void {
  // Lo que quedaba de una partida sin bots se anota antes de dejar de contar.
  if (bots && !practica) dejarCuenta();
  practica = bots; mira = false;
  if (!bots) cuenta.empezar(n, yo, gente);
  $('premio').hidden = $('conseguido').hidden = true;
  $('tiempo').hidden = !conReloj(n);
  $('tiempo').textContent = reloj(0);
}
/** `juega`: falso para quien solo mira hasta el próximo nivel. */
export function contarFoto(f: Foto, n: Nivel, juega: boolean): void {
  const t = reloj(f.tick);
  if ($('tiempo').textContent !== t) $('tiempo').textContent = t;
  if (!juega) mira = true;
  if (mira) return;
  if (practica) { if (f.fase === 'victoria' && $('premio').hidden) premiarPractica(n, f.tick); return; }
  const s = cuenta.foto(f);
  if (s?.victoria) premiar(n, s.victoria.cuantos, s.victoria.pasos);
  anunciar(s);
}
/** De vuelta en la sala, o afuera. */
export function dejarCuenta(): void { if (!practica && !mira) anunciar(cuenta.salir()); }
