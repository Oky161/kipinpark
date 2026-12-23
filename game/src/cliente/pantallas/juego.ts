// La partida en pantalla: el lienzo de Phaser, el cartel del final, la pausa y el medidor de F3.
import Phaser from 'phaser';
import { Foto, jefeDe, Nivel } from '../../sim/mundo';
import type { Sala } from '../../red/sala';
import { medidas } from '../dibujo/cuadro';
import { Escena } from '../dibujo/escena';
import { limpiarHud, pintarHud } from '../dibujo/hud';
import { colorTexto } from '../dibujo/sprites';
import { conBots, esElUltimo, jugando, laSala, losNiveles, pausar, persona, reiniciar, volverALaSala } from '../partida';
import { nombreTecla } from '../teclas';
import { ganar, recordDe } from '../progreso';
import { $, alTocar, mostrar } from './comun';
import { ajustando, ajustar } from './configuracion';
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

/** Qué hace la tecla Acción en este nivel; vacío si no se usa. */
function usoDeAccion({ reglas }: Nivel): string {
  const gira = reglas?.girar === 'todos' ? 'dar vuelta a todos' : reglas?.girar ? 'darse vuelta' : '';
  return !reglas?.mano ? gira : gira ? `agarrar, lanzar o ${gira}` : 'agarrar y lanzar';
}
/** En la pausa. En el juego lo dicen el tallo y, la primera vez de cada mundo, un cartel. */
function explicarAccion(): void {
  const n = jugando(), uso = n ? usoDeAccion(n) : '', baja = !!n?.mapa.some((f) => f.includes('-'));
  const vuela = n?.reglas?.vuelo, suelta = n?.reglas?.mano;
  const textos = [...(vuela ? [`${nombreTecla('saltar')}: aletear, también en el aire`] : []), ...(uso ? [`${nombreTecla('accion')}: ${uso}`] : []), ...(baja || suelta ? [`${nombreTecla('bajar')}: ${[baja && 'bajar', suelta && 'soltarse'].filter(Boolean).join(' o ')}`] : [])];
  $('accion').hidden = !textos.length;
  $('accion').textContent = textos.join('\n');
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

export function mostrarNivel(i: number): void {
  const n = losNiveles()[i], { yo, gente } = laSala()!;
  escena.ponerNivel(n, yo);
  empezarCuenta(n, yo, gente.map((g) => g.id), conBots());
  $('titulo').textContent = rotulo(i);
  fase = { n: 0, desde: -CARTEL_FASE };
  limpiarHud(hud);
  $('cartel').textContent = '';
  explicarAccion();
  mostrar('juego');
}
export function mostrarFoto(f: Foto): void {
  const n = jugando()!;
  escena.ponerFoto(f);
  pintarHud(hud, f, n, laSala()!.yo, (id) => { const q = persona(id); return { color: q?.color ?? id - 1, bot: !!q?.bot }; });
  if (f.fase === 'victoria') ganar(n.id, conBots());
  $('cartel').textContent = f.fase === 'victoria' ? (esElUltimo() ? 'Fin de la campaña' : 'Nivel completado') : f.fase === 'fin' ? resultado(f, n) : cartelDeFase(f, n);
  // Al final: los logros miran lo ganado y los récords.
  contarFoto(f, n);
}
/** Nombres y colores de los que juegan. */
export const mostrarGente = (s: Sala) => escena.ponerGente(new Map(s.gente.map((g) => [g.id, g])));

export function mostrarPausa(de: number, habia: boolean): void {
  // En la pausa se pueden cambiar las teclas.
  if (!de) { ajustar(false); explicarAccion(); }
  // Al volver, la línea de tiempo arranca de nuevo: la pausa no cuenta como demora de la red.
  if (habia && !de) escena.reanudar();
  $('pausa').hidden = !de;
  const quien = persona(de), nombre = document.createElement('span');
  nombre.textContent = quien?.nombre ?? '';
  if (quien) nombre.style.color = colorTexto(quien.color);
  $('pausador').replaceChildren(...(quien ? ['La pidió ', nombre] : []));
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
  $('volver').onclick = volverALaSala;
  // F3: medidor de rendimiento.
  const medidor = $('medidor');
  addEventListener('keydown', (e) => {
    if (e.code !== 'F3') return;
    e.preventDefault();
    medidor.hidden = !medidor.hidden;
  });
  setInterval(() => { if (!medidor.hidden) medidor.textContent = escena.medir(); }, 500);
}
