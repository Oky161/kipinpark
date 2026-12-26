// La rueda de gestos: está mientras se mantiene su tecla. Pasar el mouse por una mitad abre la de emotes o la de textos, y al soltar
// la tecla sale lo que haya bajo el mouse. El clic no elige nada, y el personaje se sigue moviendo.
import { DESDE_TEXTOS, EMOTES, TEXTOS } from '../../red/gestos';
import { lienzoTexto } from '../dibujo/fuente';
import { pintarEmote } from '../dibujo/piezas/emotes';
import { colorNombre } from '../dibujo/sprites';
import { gesticular, jugando, laSala, persona } from '../partida';
import { sonar } from '../sonido/sonidos';
import { esTecla } from '../teclas';
import { $ } from './comun';
import { escala } from './interfaz';
import { puntoDelNivel } from './juego';

type Vista = 'inicio' | 'emotes' | 'textos';
/** Las medidas, en puntos de la rueda. */
const LADO = 212, MEDIO = LADO / 2;
const VISTAS: Record<Vista, { partes: number; desde: number; hasta: number; centro: number; gira: number; toca: number }> = {
  // `toca`: desde qué distancia al medio cuenta el mouse. `gira`: dónde empieza la primera parte, en vueltas desde arriba. Con media, los emotes quedan a la izquierda.
  inicio: { partes: 2, desde: 22, hasta: 66, centro: 44, gira: 0.5, toca: 30 },
  emotes: { partes: EMOTES.length, desde: 60, hasta: 104, centro: 83, gira: -0.5 / EMOTES.length, toca: 48 },
  textos: { partes: TEXTOS.length, desde: 32, hasta: 104, centro: 72, gira: 0, toca: 36 },
};
/** El botón del medio, que vuelve a la primera. Menos que el `toca` de la primera, para que no salte entre una y otra. */
const VUELVE = 26;
/** Lo que hay que quedarse en el medio para volver, en milisegundos: cruzarlo rápido, camino a un emote del otro lado, no cuenta. */
const DEMORA = 110;
/** Lo que hay que mover el mouse al abrir para que cuente: contra un borde, la rueda no queda centrada en él. */
const QUIETO = 8;
const FONDO = [244, 251, 247, 225], MARCA = [99, 201, 138, 255], TINTA = '#21484c';

let vista: Vista | null = null;
let elegida = -1;
/** El reloj de DEMORA, mientras el mouse está en el medio. */
let volviendo = 0;
let centro = { x: 0, y: 0 };
let punto = 1;
let mouse: { x: number; y: number } | null = null;
/** Dónde estaba el mouse al abrir; null si ya se movió. */
let ancla: { x: number; y: number } | null = null;

const enJuego = () => document.body.dataset.pantalla === 'juego' && $('pausa').hidden && $('mirando').hidden && !!jugando();

function pintar(): void {
  if (!vista) return;
  const c = $<HTMLCanvasElement>('rueda'), g = c.getContext('2d')!, { partes, desde, hasta, centro: r, gira } = VISTAS[vista];
  c.width = c.height = LADO;
  const im = g.createImageData(LADO, LADO), mio = colorNombre(persona(laSala()?.yo ?? 0)?.color ?? 0);
  const borde = [1, 3, 5].map((i) => parseInt(mio.slice(i, i + 2), 16));
  for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) {
    const dx = x + 0.5 - MEDIO, dy = y + 0.5 - MEDIO, d = Math.hypot(dx, dy), i = (y * LADO + x) * 4;
    const v = ((Math.atan2(dx, -dy) / (2 * Math.PI) - gira) % 1 + 1) % 1 * partes, k = Math.floor(v);
    // Cuánto falta hasta la línea que separa dos partes.
    const linea = Math.min(v - k, k + 1 - v) / partes * 2 * Math.PI * d, crece = k === elegida ? 2 : 0;
    if (d >= desde && d <= hasta + crece && linea > 0.8) im.data.set(d > hasta - 3 && k !== elegida ? [...borde, 225] : k === elegida ? MARCA : FONDO, i);
    else if (d < (vista === 'inicio' ? 16 : VUELVE)) im.data.set([...FONDO.slice(0, 3), 170], i);
  }
  g.putImageData(im, 0, 0);
  g.fillStyle = TINTA;
  // En el medio, la flecha de volver a la primera.
  if (vista === 'inicio') g.fillRect(MEDIO - 2, MEDIO - 2, 4, 4);
  else for (let i = -4; i <= 4; i++) {
    g.fillRect(MEDIO + i - 1, MEDIO - 1, 2, 2);
    if (i <= 0) { g.fillRect(MEDIO - 5 - i, MEDIO - 1 + i, 2, 2); g.fillRect(MEDIO - 5 - i, MEDIO - 1 - i, 2, 2); }
  }
  for (let k = 0; k < partes; k++) {
    const a = ((k + 0.5) / partes + gira) * 2 * Math.PI, x = Math.round(MEDIO + Math.sin(a) * r), y = Math.round(MEDIO - Math.cos(a) * r);
    if (vista === 'emotes') pintarEmote(g, EMOTES[k], x - 12, y - 12, 24);
    else if (vista === 'textos') { const t = lienzoTexto(TEXTOS[k], TINTA, 'transparent', 1); g.drawImage(t, x - (t.width >> 1), y - (t.height >> 1)); }
    else if (k) {
      g.fillStyle = TINTA; g.fillRect(x - 14, y - 11, 28, 18); g.fillRect(x - 15, y - 10, 30, 16); g.fillRect(x - 8, y + 7, 5, 2); g.fillRect(x - 8, y + 9, 3, 2);
      g.fillStyle = '#ffffff'; for (const q of [-8, -1, 6]) g.fillRect(x + q, y - 3, 3, 3);
    } else pintarEmote(g, 'risa', x - 14, y - 14, 28);
  }
}

/** Lo que hay bajo el mouse: por ángulo, aunque se pase del borde. -1 es el medio. */
function apuntar(): void {
  if (!vista || !mouse) return;
  if (ancla && Math.hypot(mouse.x - ancla.x, mouse.y - ancla.y) > QUIETO) ancla = null;
  const { partes, toca, gira } = VISTAS[vista], dx = mouse.x - centro.x, dy = mouse.y - centro.y, d = Math.hypot(dx, dy) / punto;
  if (vista === 'inicio' || d >= VUELVE) noVolver();
  else volviendo = volviendo || window.setTimeout(() => { ver('inicio'); sonar('rueda-abre'); }, DEMORA);
  const k = ancla || d < toca ? -1 : Math.floor(((Math.atan2(dx, -dy) / (2 * Math.PI) - gira) % 1 + 1) % 1 * partes);
  if (vista === 'inicio') { if (k >= 0) { ver(k ? 'textos' : 'emotes'); sonar('rueda-abre'); apuntar(); } return; }
  if (k === elegida) return;
  elegida = k;
  pintar();
}
function noVolver(): void { clearTimeout(volviendo); volviendo = 0; }
function ver(v: Vista): void {
  noVolver();
  vista = v; elegida = -1;
  const c = $('rueda');
  c.classList.remove('entra'); void c.offsetWidth; c.classList.add('entra');
  pintar();
}
function abrir(): void {
  // De a píxeles enteros de la pantalla, para que se vea pareja; y nunca más de dos tercios del alto.
  const d = devicePixelRatio, c = $('rueda');
  punto = Math.max(1, Math.floor(Math.min(1.5 * escala(), innerHeight * 0.66 / LADO) * d)) / d;
  const lado = LADO * punto, m = mouse ?? { x: innerWidth / 2, y: innerHeight / 2 };
  const acotar = (v: number, max: number) => Math.round(Math.max(lado / 2 + 4, Math.min(max - lado / 2 - 4, v)));
  centro = { x: acotar(m.x, innerWidth), y: acotar(m.y, innerHeight) };
  Object.assign(c.style, { width: `${lado}px`, height: `${lado}px`, left: `${centro.x - lado / 2}px`, top: `${centro.y - lado / 2}px` });
  c.classList.remove('sale');
  c.hidden = false;
  ancla = mouse && { ...mouse };
  ver('inicio');
  sonar('rueda-abre');
}
export function cerrarRueda(): void {
  if (!vista) return;
  noVolver();
  vista = null;
  $('rueda').classList.remove('entra');
  $('rueda').classList.add('sale');
  setTimeout(() => { if (!vista) $('rueda').hidden = true; }, 90);
}
/** Al soltar la tecla: sale lo elegido, si hay algo, y se cierra. */
function soltar(): void {
  if (vista !== 'inicio' && elegida >= 0) gesticular({ g: elegida + (vista === 'textos' ? DESDE_TEXTOS : 0) });
  cerrarRueda();
}

export function prepararRueda(): void {
  addEventListener('pointermove', (e) => { mouse = { x: e.clientX, y: e.clientY }; apuntar(); });
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented) return;
    if (vista && e.code === 'Escape') { e.preventDefault(); cerrarRueda(); return; }
    if (!esTecla('rueda', e.code) || e.altKey || e.ctrlKey || e.metaKey || !enJuego()) return;
    // Con Tab, además, el navegador pasaría de botón en botón.
    e.preventDefault();
    if (!e.repeat && !vista) abrir();
  }, true);
  addEventListener('keyup', (e) => { if (vista && esTecla('rueda', e.code)) soltar(); }, true);
  addEventListener('pointerdown', (e) => {
    if (e.button || !(e.target instanceof Element)) return;
    mouse = { x: e.clientX, y: e.clientY };
    if (!vista && enJuegoOMira() && e.target.closest('#lienzo canvas')) { const p = puntoDelNivel(e.clientX, e.clientY); if (p) gesticular(p); }
  }, true);
  addEventListener('blur', cerrarRueda);
}
/** Señalar puede también quien mira. */
const enJuegoOMira = () => document.body.dataset.pantalla === 'juego' && $('pausa').hidden && !!jugando();
