// Cartel de arriba, todo con sprites: semáforo, tiempo, semillas, energía, puntaje, vida del jefe y teclas repartidas.
import { Foto, Nivel, luzDe, turnoDe } from '../../sim/mundo';
import { ACCIONES } from '../asignacion';
import { nombreTecla } from '../teclas';
import { anchoVida, pintarVida, vidaDe } from './hud-jefe';
import { ALTO_TECLAS, anchoTecla, pintarTecla, teclasDe } from './hud-teclas';
import { CIFRA, SUELTOS, pintarEn, pintarMini, pintarNumero, tinte } from './sprites';

const ALTO = 18;
const TINTA = '#1b1730';
type Pieza = { w: number; dibujar(g: CanvasRenderingContext2D, x: number): void };

const icono = (clave: string, w: number, y = 4): Pieza => ({ w, dibujar: (g, x) => pintarEn(g, SUELTOS[clave], x, y) });
const numero = (n: string, color: 'blanco' | 'ocre' | 'rojo' = 'blanco'): Pieza =>
  ({ w: n.length * CIFRA, dibujar: (g, x) => { pintarNumero(g, n, x, 5, color); } });

/** Semilla que falta, del color de su dueño. */
const propia = (color: number): Pieza => ({ w: 8, dibujar: (g, x) => pintarEn(g, SUELTOS['semilla-propia'], x, 5, tinte(color)) });

/** Tres luces en fila; solo brilla la que vale. */
const semaforo = (senal: number): Pieza => ({
  w: 46,
  dibujar(g, x) {
    g.fillStyle = TINTA; g.fillRect(x, 1, 46, 16);
    g.fillStyle = '#5a6b8c'; g.fillRect(x + 1, 2, 44, 1);
    [['#6fcf6a', '#26402f'], ['#ffd76a', '#4a4030'], ['#ff4d6d', '#45202e']].forEach(([prendida, apagada], i) => {
      const a = x + 3 + i * 14, si = i === senal;
      g.fillStyle = si ? prendida : apagada;
      g.fillRect(a + 2, 3, 8, 12); g.fillRect(a, 5, 12, 8); g.fillRect(a + 1, 4, 10, 10);
      if (si) { g.fillStyle = '#ffffff'; g.fillRect(a + 3, 5, 3, 2); }
    });
  },
});
/** Dos luces: moverse y quedarse quietos. La que está por cambiar titila. */
const luces = (rojo: boolean, prendida: boolean): Pieza => ({
  w: 40,
  dibujar(g, x) {
    g.fillStyle = TINTA; g.fillRect(x, 1, 40, 16);
    g.fillStyle = '#5a6b8c'; g.fillRect(x + 1, 2, 38, 1);
    [['#5ab4ff', '#1f3350'], ['#ff4d6d', '#45202e']].forEach(([viva, apagada], i) => {
      const a = x + 5 + i * 18, si = prendida && rojo === !!i;
      g.fillStyle = si ? viva : apagada;
      g.fillRect(a + 2, 3, 8, 12); g.fillRect(a, 5, 12, 8); g.fillRect(a + 1, 4, 10, 10);
      if (si) { g.fillStyle = '#ffffff'; g.fillRect(a + 3, 5, 3, 2); }
    });
  },
});
/** La barra de energía se dibuja más fina que el resto, para que no baje a saltos. */
const FINO = 4;
const barra = (k: number): Pieza => ({
  w: 72,
  dibujar(g, x) {
    g.fillStyle = TINTA; g.fillRect(x, 4, 72, 10);
    g.fillStyle = k > 0.5 ? '#6fcf6a' : k > 0.2 ? '#ffd76a' : '#ff4d6d';
    g.fillRect(x + 1, 5, 70 * k, 8);
    g.fillStyle = '#ffffff66'; g.fillRect(x + 1, 6, 70 * k, 2);
  },
});

/** Los grupos en orden, cada uno con sus caritas: al que juega se le prende el fondo y abajo se le vacía la barra. */
const turnos = (grupos: { color: number; bot: boolean }[][], juega: number, k: number): Pieza[] => grupos.map((js, i) => ({
  w: js.length * 8 + 5,
  dibujar(g, x) {
    const w = js.length * 8 + 5, si = i === juega;
    g.fillStyle = TINTA; g.fillRect(x, 0, w, ALTO);
    g.fillStyle = si ? '#ffffff' : '#3a3358'; g.fillRect(x + 1, 1, w - 2, 11);
    g.globalAlpha = si ? 1 : 0.45;
    js.forEach((j, q) => pintarMini(g, j.color, j.bot, x + 3 + q * 8, 3));
    g.globalAlpha = 1;
    if (!si) return;
    g.fillStyle = k > 0.25 ? '#6fcf6a' : '#ff4d6d'; g.fillRect(x + 1, 13, Math.ceil((w - 2) * k), 4);
  },
}));

/** Una fila completa de casillas. */
const fila: Pieza = {
  w: 26,
  dibujar(g, x) {
    g.fillStyle = TINTA; g.fillRect(x, 5, 26, 8);
    ['#ff8a5c', '#5cd6c0', '#eebb1f', '#a07bf0'].forEach((c, i) => { g.fillStyle = c; g.fillRect(x + 1 + i * 6, 6, 6, 6); });
  },
};

let clave = '';
let senalAntes = 9;

export function pintarHud(c: HTMLCanvasElement, f: Foto, n: Nivel, yo: number, quien: (id: number) => { color: number; bot: boolean }): void {
  const color = (id: number) => quien(id).color, teclas = teclasDe(f, yo, quien), vida = vidaDe(f, n);
  const juntadas = f.total - f.semillas.length, k = Math.ceil(f.energia * 70 * FINO) / (70 * FINO), fino = f.energia >= 0 ? FINO : 1;
  // Las que faltan de cada uno van al final, juntas por dueño.
  const faltan0 = f.semillas.map((s) => (s.de ? color(s.de) : -1)).sort((a, b) => a - b), mias = f.semillas.filter((s) => s.de === yo).length;
  const t = n.reglas?.turnos && turnoDe(n.reglas.turnos, f.js.length, f.tick), turno = t && { ...t, k: Math.ceil(t.queda * 24) / 24 };
  const s = n.reglas?.semaforo, luz = s?.aviso ? luzDe(s, f.tick) : null, prendida = !luz || luz.queda > s!.aviso! * 60 || luz.queda % 24 < 14;
  const nueva = [luz?.rojo, prendida, faltan0.join('.'), f.senal, f.resta, f.total, juntadas, k, f.puntos, f.encastre?.faltan, f.jefe?.vidas, turno && [turno.grupo, turno.k], JSON.stringify([teclas, vida, teclas.length && nombreTecla('accion')])].join();
  if (nueva === clave) return;
  clave = nueva;
  if (f.senal !== senalAntes) document.body.dataset.senal = String(senalAntes = f.senal);

  const grupos: Pieza[][] = [];
  const dice: string[] = [];
  if (luz) { grupos.push([luces(luz.rojo, prendida)]); dice.push(luz.rojo ? 'luz roja: quietos' : 'luz azul: a moverse'); }
  else if (f.senal >= 0) { grupos.push([semaforo(f.senal)]); dice.push(`semáforo en ${['verde', 'amarillo', 'rojo'][f.senal]}`); }
  if (turno) {
    grupos.push(turnos(Array.from({ length: turno.grupos }, (_, i) => f.js.slice(i * turno.de, (i + 1) * turno.de).map((j) => quien(j.id))), turno.grupo, turno.k));
    dice.push(`juega el grupo ${turno.grupo + 1} de ${turno.grupos}`);
  }
  if (f.resta !== -1) {
    grupos.push([icono('reloj', 11), numero(f.resta < 0 ? '??' : String(f.resta), f.resta >= 0 && f.resta <= 5 ? 'rojo' : 'blanco')]);
    dice.push(`tiempo ${f.resta}`);
  }
  // En las colecciones alcanza con el portón, que muestra cuántas faltan.
  if (f.total && n.coleccion) dice.push(`${juntadas} de ${f.total} semillas`);
  else if (f.total) {
    grupos.push(f.total <= 10
      ? Array.from({ length: f.total }, (_, i) =>
        (i >= juntadas && faltan0[i - juntadas] >= 0 ? propia(faltan0[i - juntadas]) : icono(i < juntadas ? 'semilla' : 'semilla-falta', 8, 5)))
      : [icono('semilla', 8, 5), numero(String(f.semillas.length))]);
    if (f.total > 10 && mias) grupos.push([propia(color(yo)), numero(String(mias))]);
    dice.push(`${juntadas} de ${f.total} semillas`);
  }
  if (vida) {
    grupos.push([{ w: anchoVida(vida), dibujar: (g, x) => pintarVida(g, vida, x, 2) }]);
    dice.push(`jefe en la fase ${vida.fase} de ${vida.fases.length}, le quedan ${vida.golpes} golpes`);
  }
  const vidas = f.jefe?.vidas ?? -1;
  if (vidas >= 0) { grupos.push(Array.from({ length: vidas }, () => icono('vida', 9, 5))); dice.push(vidas === 1 ? 'queda 1 vida' : `quedan ${vidas} vidas`); }
  if (f.energia >= 0) { grupos.push([barra(k)]); dice.push(`energía ${Math.round(k * 100)} %`); }
  const faltan = f.encastre?.faltan ?? -1;
  if (faltan >= 0) { grupos.push([fila, numero(String(faltan))]); dice.push(`faltan ${faltan} filas`); }
  if (f.puntos) { grupos.push([numero(String(f.puntos), 'ocre')]); dice.push(`${f.puntos} puntos`); }
  if (teclas.length) {
    grupos.push(teclas.map((t) => { const nombre = nombreTecla(t.signo); return { w: anchoTecla(t, nombre), dibujar: (g, x) => pintarTecla(g, t, x, nombre) }; }));
    dice.push(`tus teclas: ${teclas.filter((t) => t.mia).map((t) => ACCIONES.find((q) => q.id === t.signo)!.nombre).join(', ')}`);
  }

  c.hidden = !grupos.length;
  if (!grupos.length) return;
  const ancho = (ps: Pieza[]) => ps.reduce((t, p) => t + p.w + 2, -2);
  const total = grupos.reduce((t, ps) => t + ancho(ps) + 10, -10);
  c.width = total * fino;
  c.height = (teclas.length ? ALTO_TECLAS : ALTO) * fino;
  // Con teclas es más alto: más chico, para que entre en la barra.
  c.style.width = `${total * (teclas.length ? 2 : 3)}px`;
  c.setAttribute('aria-label', dice.join(', '));
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.scale(fino, fino);
  let x = 0;
  for (const ps of grupos) { for (const p of ps) { p.dibujar(g, x); x += p.w + 2; } x += 8; }
}
export const limpiarHud = (c: HTMLCanvasElement) => { clave = ''; senalAntes = 9; c.hidden = true; document.body.dataset.senal = '-1'; };
