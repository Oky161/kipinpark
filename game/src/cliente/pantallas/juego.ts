// La partida en pantalla: el lienzo de Phaser, el cartel del final, la pausa, los fps y el ping, y el medidor de F3.
import Phaser from 'phaser';
import { Foto, jefeDe, Nivel } from '../../sim/mundo';
import type { Gesto } from '../../red/gestos';
import type { Sala } from '../../red/sala';
import { medidas } from '../dibujo/cuadro';
import { Escena } from '../dibujo/escena';
import { limpiarHud, pintarHud } from '../dibujo/hud';
import { colorNombre, colorTexto, pintarEn } from '../dibujo/sprites';
import { conBots, esElUltimo, jugando, laSala, losNiveles, pausar, persona, ping, reiniciar, soyHost, volverALaSala } from '../partida';
import { ganar, recordDe } from '../progreso';
import { sonar } from '../sonido/sonidos';
import { alCambiarTema } from '../tema';
import { $, alTocar, mostrar } from './comun';
import { ajustando, ajustar } from './configuracion';
import { lienzoSenal } from './interfaz';
import { rotulo } from './niveles';
import { contarFoto, empezarCuenta } from './premio';

const escena = new Escena();
const hud = $<HTMLCanvasElement>('estado');

function crearLienzo(): void {
  const caja = $('lienzo'), { w, h } = medidas(caja.clientWidth, caja.clientHeight);
  const juego = new Phaser.Game({
    type: Phaser.AUTO, parent: 'lienzo', width: w, height: h, scene: escena, banner: false,
    // Píxeles nítidos pero con movimiento fino: `pixelArt: true` obligaría a redondear posiciones.
    antialias: false, roundPixels: false, powerPreference: 'high-performance',
    scale: { mode: Phaser.Scale.NONE }, audio: { noAudio: true }, input: { keyboard: false },
  });
  // Un píxel del lienzo por píxel real de la pantalla: si lo estirara el navegador, se vería desparejo.
  const encajar = () => {
    const { w, h } = medidas(caja.clientWidth, caja.clientHeight);
    if (juego.scale.width !== w || juego.scale.height !== h) juego.scale.resize(w, h);
    juego.canvas.style.width = `${w / devicePixelRatio}px`;
    juego.canvas.style.height = `${h / devicePixelRatio}px`;
    // Centrado en un píxel entero: a medio píxel se desenfoca.
    juego.canvas.style.marginLeft = `${Math.max(0, Math.floor((caja.clientWidth * devicePixelRatio - w) / 2)) / devicePixelRatio}px`;
  };
  juego.events.once(Phaser.Core.Events.READY, () => { encajar(); new ResizeObserver(encajar).observe(caja); });
  addEventListener('resize', encajar);
}

/** Anota el puntaje si es el mejor, y devuelve el récord. */
function record(id: string, puntos: number): number {
  const mejor = Math.max(puntos, recordDe(id));
  localStorage.setItem(`tukipark.record.${id}`, String(mejor));
  return mejor;
}
function resultado(f: Foto, n: Nivel): string {
  if (n.modo === 'sinfin') return `Puntaje ${f.puntos}\nRécord ${record(n.id, f.puntos)}`;
  const ganan = f.ganan.map((id) => persona(id)?.nombre ?? '').filter(Boolean);
  if (!ganan.length) return 'No ganó nadie';
  const marca = n.reglas?.duelo === 'reloj' ? f.marcador.find((m) => m.id === f.ganan[0])?.p : undefined;
  const tiempo = marca === undefined ? '' : `\na ${(marca / 100).toFixed(2).replace('.', ',')} segundos`;
  return `${ganan.length > 1 ? 'Empataron' : 'Ganó'} ${ganan.join(', ')}${tiempo}`;
}

/** Cuánto queda el cartel de la fase nueva, en pasos. */
const CARTEL_FASE = 110;
/** La última fase vista y en qué paso empezó, si se la vio empezar. */
let fase = { n: 0, desde: -CARTEL_FASE };
function cartelDeFase(f: Foto, n: Nivel): string {
  if (!f.jefe) return '';
  if (f.jefe.fase !== fase.n) fase = { n: f.jefe.fase, desde: fase.n && f.jefe.fase === fase.n + 1 ? f.tick : -CARTEL_FASE };
  return f.fase === 'jugando' && f.tick - fase.desde < CARTEL_FASE ? `Fase ${fase.n} de ${jefeDe(n)!.fases.length}` : '';
}

export function mostrarGesto(de: number, g: Gesto): void {
  escena.ponerGesto(de, g);
  // La onda no suena: se repite todo lo que uno quiera.
  if ('g' in g) sonar('globo');
}
/** El punto del nivel bajo el mouse. */
export function puntoDelNivel(x: number, y: number): { x: number; y: number } | null {
  const r = $('lienzo').querySelector('canvas')!.getBoundingClientRect();
  return escena.punto((x - r.left) / r.width, (y - r.top) / r.height);
}

const PUNTERO = ['b..........', 'bb.........', 'bxb........', 'bxxb.......', 'bxxxb......', 'bxxxxb.....', 'bxxxxxb....', 'bxxxxxxb...', 'bxxxxxxxb..', 'bxxxxxxxxb.', 'bxxxxxbbbbb', 'bxxbxxb....', 'bxb.bxxb...', 'bb..bxxb...', '.....bb....'];
/** El mouse, del color de quien juega. */
function pintarPuntero(color: number): void {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = 22; c.height = 30;
  g.scale(2, 2);
  pintarEn(g, PUNTERO, 0, 0, { b: '#21484c', x: colorNombre(color) });
  document.documentElement.style.setProperty('--puntero', `url(${c.toDataURL()}) 1 1, auto`);
}

export function mostrarNivel(i: number): void {
  const n = losNiveles()[i], { yo, gente } = laSala()!;
  pintarPuntero(persona(yo)?.color ?? yo - 1);
  escena.ponerNivel(n, yo);
  empezarCuenta(n, yo, gente.map((g) => g.id), conBots());
  $('titulo').textContent = rotulo(i);
  fase = { n: 0, desde: -CARTEL_FASE };
  limpiarHud(hud);
  $('cartel').textContent = '';
  $('mirando').hidden = true;
  mostrar('juego');
}
export function mostrarFoto(f: Foto): void {
  const n = jugando()!;
  escena.ponerFoto(f);
  pintarHud(hud, f, n, laSala()!.yo, (id) => { const q = persona(id); return { color: q?.color ?? id - 1, bot: !!q?.bot }; });
  // Quien entró con el nivel empezado mira hasta el próximo: no gana este.
  const { yo } = laSala()!, juega = [...f.js, ...f.mandos].some((q) => q.id === yo);
  $('mirando').hidden = juega;
  if (f.fase === 'victoria' && juega) ganar(n.id, conBots());
  $('cartel').textContent = f.fase === 'victoria' ? (esElUltimo() && !n.piloto ? 'Fin de la campaña' : 'Nivel completado') : f.fase === 'fin' ? resultado(f, n) : cartelDeFase(f, n);
  // Al final: los logros miran lo ganado y los récords.
  contarFoto(f, n, juega);
}
/** Nombres y colores de los que juegan. */
export const mostrarGente = (s: Sala) => escena.ponerGente(new Map(s.gente.map((g) => [g.id, g])));

export function mostrarPausa(de: number): void {
  // En la pausa se pueden cambiar las teclas.
  if (!de) ajustar(false);
  // Frena y suelta el reloj del dibujo: la pausa no cuenta como demora de la red.
  escena.pausar(!!de);
  $('pausa').hidden = !de;
  pintarPausador(de);
}
let pauso = 0;
alCambiarTema(() => pintarPausador(pauso));
function pintarPausador(de: number): void {
  pauso = de;
  const quien = persona(de), nombre = document.createElement('span');
  nombre.textContent = quien?.nombre ?? '';
  if (quien) nombre.style.color = colorTexto(quien.color);
  $('pausador').replaceChildren(...(quien ? ['La pidió ', nombre] : []));
}

/** Hasta cuántos ms de ping es bueno y hasta cuántos se aguanta. */
const PING = [80, 160];
/** En la barra: cuadros por segundo y ping. Lo bueno que es el ping se ve en el color y en cuántas rayitas tiene. */
function pintarRed(): void {
  const cuadros = escena.fps(), ms = ping(), nivel = ms === null ? 0 : ms <= PING[0] ? 3 : ms <= PING[1] ? 2 : 1;
  $('fps').textContent = cuadros ? String(cuadros) : '-';
  $('ping').textContent = soyHost() ? 'host' : ms === null ? '-' : String(Math.min(999, Math.round(ms)));
  $('ping').dataset.nivel = String(nivel);
  $('ping').title = soyHost() ? 'La partida corre en tu navegador' : 'Milisegundos de ida y vuelta hasta el host';
  if (nivel) $('ping').append(lienzoSenal(nivel));
}

export function prepararJuego(): void {
  crearLienzo();
  // Escape o el botón: pausa para todos.
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || e.repeat || e.defaultPrevented) return;
    if (ajustando()) ajustar(false); else pausar();
  });
  alTocar('configurar', () => ajustar(true));
  $('cerrar-ajustes').onclick = () => ajustar(false);
  alTocar('pausar', pausar);
  alTocar('seguir', pausar);
  alTocar('reiniciar', reiniciar);
  alTocar('volver', volverALaSala);
  // F3: medidor de rendimiento.
  const medidor = $('medidor');
  addEventListener('keydown', (e) => {
    if (e.code !== 'F3') return;
    e.preventDefault();
    medidor.hidden = !medidor.hidden;
  });
  setInterval(() => { if (!medidor.hidden) medidor.textContent = escena.medir(); if (document.body.dataset.pantalla === 'juego') pintarRed(); }, 500);
}
