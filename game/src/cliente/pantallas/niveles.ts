// Selector de niveles de la sala: una colección, y de ella un mundo por vez, con miniaturas. Lo usa el host.
import { pintarMiniatura } from '../dibujo/piezas/miniatura';
import { sabenJugar } from '../../bots/cerebro';
import { lienzoTuki } from '../dibujo/sprites';
import { conBots, empezar, laSala, losNiveles, marcarNivel } from '../partida';
import { abierto, ganados, hechos, practicas, siguiente } from '../progreso';
import type { Marca } from '../logros/datos';
import { guardado } from '../logros/guardado';
import { justo, NOMBRES } from '../logros/medallas';
import { $ } from './comun';
import { lienzoCandado, lienzoMedalla, lienzoObra, lienzoPractica, lienzoTilde } from './interfaz';

/** El marcado; -1 si en el mundo que se ve no hay ninguno para jugar. */
let elegido = 0;
/** ¿Se puede empezar el marcado con los que están? */
let sePuede = false;
/** El que estaba marcado antes de sumar el primer bot, para volver a él; -1 si no hay bots. */
let antes = -1;
const juegan = () => (conBots() ? sabenJugar : undefined);
const yaHechos = () => hechos(losNiveles(), juegan());

/** Las colecciones. De las que se van armando se dice cuántos mundos van a tener y cuántos niveles cada uno: lo que falta se ve como "Próximamente". */
const COLECCIONES: { id?: string; nombre: string; mundos?: number; porMundo?: number }[] = [
  { nombre: 'TukiPark' },
  { id: 'clasicos', nombre: 'Clásicos', mundos: 12, porMundo: 4 },
  { id: 'clasicos-2', nombre: 'Clásicos 2', mundos: 15, porMundo: 4 },
];
/** La colección y el mundo que se están viendo. */
let coleccion = COLECCIONES[0], visto = 0;

/** Los mundos de una colección, también los que todavía no tienen niveles. */
function mundos(c = coleccion): string[] {
  const hay = [...new Set(losNiveles().filter((n) => n.coleccion === c.id).map((n) => n.mundo!))];
  return [...hay, ...Array.from({ length: Math.max(0, (c.mundos ?? 0) - hay.length) }, (_, k) => `Mundo ${hay.length + k + 1}`)];
}
const coleccionDe = (i: number) => COLECCIONES.find((c) => c.id === losNiveles()[i].coleccion) ?? COLECCIONES[0];
/** El mundo y el número dentro del suyo: "2-4". */
function numero(i: number): string {
  const niveles = losNiveles(), { mundo, coleccion: id } = niveles[i];
  return `${mundos(coleccionDe(i)).indexOf(mundo!) + 1}-${niveles.slice(0, i + 1).filter((n) => n.mundo === mundo && n.coleccion === id).length}`;
}
export function rotulo(i: number): string {
  const n = losNiveles()[i];
  return n.modo ? n.nombre : `${numero(i)} ${n.nombre}`;
}

/** La medalla propia, si hay, y el mejor tiempo del nivel `i`. Nada si todavía no se ganó. */
export function loMio(i: number): (Node | string)[] {
  const n = losNiveles()[i];
  if (!n || n.modo) return [];
  const marca = guardado().marcas[n.id];
  if (ganados().has(n.id)) return marca ? [...(marca.m ? [lienzoMedalla(marca.m)] : []), mejorDe(marca)] : ['Ya lo ganaste'];
  return practicas().has(n.id) ? [lienzoPractica(), 'Práctica'] : [];
}
/** "Plata, 0:32,1 con 3": la medalla y el mejor tiempo, con cuántos eran. */
const mejorDe = (marca: Marca) => `${marca.m ? `${NOMBRES[marca.m]}, ` : ''}${justo(marca.t)} con ${marca.n}`;

/** En lugar del candado, en los que los bots no saben jugar. */
function sinRobot(): HTMLCanvasElement { const c = lienzoTuki(7, true); c.className = 'sin-robot'; return c; }

const minis = new Map<number, HTMLCanvasElement>();
function mini(i: number): HTMLCanvasElement {
  let c = minis.get(i);
  if (!c) {
    minis.set(i, c = document.createElement('canvas'));
    c.width = 288; c.height = 126; c.className = 'mini';
    pintarMiniatura(c.getContext('2d')!, losNiveles()[i], c.width, c.height);
  }
  return c;
}

/** Muestra un mundo; si el nivel elegido no es de ahí, pasa al que toca jugar. Sin bots siempre hay uno: el primero está abierto. */
function verMundo(m: number): void {
  const niveles = losNiveles(), g = yaHechos(), practica = practicas(), saben = juegan(), nombres = mundos(), { marcas } = guardado();
  const suyos = niveles.flatMap((n, i) => (n.mundo === nombres[m] && n.coleccion === coleccion.id ? [i] : [])), libres = suyos.filter((i) => abierto(niveles, i, g, saben));
  // El que los bots no saben jugar sigue marcado: sumar uno no cambia lo que eligió el host.
  if (!suyos.includes(elegido) || (!saben && !libres.includes(elegido))) elegido = libres.find((i) => !g.has(niveles[i].id)) ?? libres[0] ?? -1;
  const campaña = !niveles[suyos[0]]?.modo, faltan = Math.max(0, (coleccion.porMundo ?? 0) - suyos.length);
  visto = m;
  pintarColecciones();
  $('mundo').textContent = nombres[m];
  $('cuenta').textContent = !suyos.length ? 'Próximamente' : saben ? `Con bots se ${suyos.filter((i) => saben(niveles[i].id)).length === 1 ? 'juega' : 'juegan'} ${suyos.filter((i) => saben(niveles[i].id)).length} de ${suyos.length}` : campaña && !coleccion.id ? `${suyos.filter((i) => g.has(niveles[i].id)).length} de ${suyos.length}` : 'Aparte de la campaña';
  // Un círculo por mundo, lleno el que se está viendo.
  $('puntos').setAttribute('aria-label', `Mundo ${m + 1} de ${nombres.length}`);
  $('puntos').replaceChildren(...nombres.map((_, k) => {
    const p = document.createElement('span');
    if (k === m) p.className = 'aca';
    return p;
  }));
  for (const [id, paso] of [['antes', -1], ['despues', 1]] as const) {
    const b = $<HTMLButtonElement>(id);
    b.disabled = !nombres[m + paso];
    b.onclick = () => verMundo(m + paso);
  }
  $('niveles').replaceChildren(...suyos.map((i) => {
    const b = document.createElement('button'), marca = marcas[niveles[i].id], libre = libres.includes(i), ganado = g.has(niveles[i].id), texto = document.createElement('span');
    const mejor = marca && ganado ? mejorDe(marca) : '';
    const sinBots = !!saben && !saben(niveles[i].id), motivo = sinBots ? 'Todavía no se juega con bots' : 'Se abre al ganar el anterior';
    b.type = 'button';
    b.disabled = !libre;
    b.title = libre ? `${niveles[i].nombre}${mejor && `. ${mejor}`}` : motivo;
    b.setAttribute('aria-label', `${rotulo(i)}${libre ? ganado ? `, ganado${mejor && `. ${mejor}`}` : '' : `, cerrado. ${motivo}`}`);
    b.setAttribute('aria-pressed', String(i === elegido));
    texto.textContent = campaña ? numero(i) : niveles[i].nombre;
    if (libre) b.append(mini(i), texto);
    else { const c = document.createElement('span'); c.className = 'cerrado'; c.append(sinBots ? sinRobot() : lienzoCandado()); b.append(c, texto); }
    if (campaña && ganado) { const t = lienzoTilde(); t.classList.add('tilde'); b.append(t); }
    if (marca?.m && ganado) { const c = lienzoMedalla(marca.m); c.classList.add('medalla'); b.append(c); }
    else if (practica.has(niveles[i].id)) { const c = lienzoPractica(); c.classList.add('medalla'); b.append(c); }
    b.onclick = () => { elegido = i; verMundo(m); };
    return b;
  }), ...Array.from({ length: faltan }, (_, k) => porHacer(`${m + 1}-${suyos.length + k + 1}`)));
  $('elegido').textContent = !suyos.length ? 'Próximamente' : elegido < 0 ? 'Sin niveles con bots' : rotulo(elegido);
  $('pista').textContent = !suyos.length ? 'Este mundo todavía no está hecho.' : elegido < 0 ? 'Los bots todavía no saben jugar este mundo. Prueben otro o saquen a los bots.'
    : libres.includes(elegido) ? niveles[elegido].pista : 'Los bots todavía no saben jugar este nivel. Elegí otro o sacalos.';
  sePuede = libres.includes(elegido);
  pintarEmpezar();
  marcarNivel(elegido);
}

/** Un nivel que todavía no existe: no se abre jugando, así que no lleva candado. */
function porHacer(cual: string): HTMLButtonElement {
  const b = document.createElement('button'), c = document.createElement('span'), texto = document.createElement('span');
  b.type = 'button'; b.disabled = true; b.title = 'Próximamente';
  b.setAttribute('aria-label', `${cual}, próximamente`);
  c.className = 'cerrado'; c.append(lienzoObra());
  texto.textContent = 'Próximamente'; texto.className = 'falta';
  b.append(c, texto);
  return b;
}
function pintarColecciones(): void {
  $('colecciones').replaceChildren(...COLECCIONES.map((c) => {
    const b = document.createElement('button'), cuantos = document.createElement('small'), hay = losNiveles().some((n) => n.coleccion === c.id);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(c === coleccion));
    cuantos.textContent = hay ? `${mundos(c).length} mundos` : 'Próximamente';
    b.append(c.nombre, cuantos);
    b.onclick = () => { if (c !== coleccion) { coleccion = c; verMundo(0); } };
    return b;
  }));
}

function elegir(i: number): void { elegido = i; coleccion = coleccionDe(i); verMundo(mundos().indexOf(losNiveles()[i].mundo!)); }
export const elegirSiguiente = () => elegir(siguiente(losNiveles(), yaHechos(), 0, juegan()));
/** Al volver a la sala queda marcado el nivel del que se salió, ganado o no. */
export const elegirElDeAntes = elegir;
/** Al sumar o sacar bots cambia qué se puede jugar, no lo que está marcado. Solo al sacarlos, si quedó uno que sin bots está cerrado, se vuelve al de antes. */
let habia = false;
export function revisarNiveles(): void {
  if (!losNiveles().length || conBots() === habia) return;
  habia = conBots();
  // Mirando un mundo sin hacer, se queda ahí.
  if (coleccion.id && elegido < 0) { verMundo(visto); return; }
  const libre = (i: number) => i >= 0 && abierto(losNiveles(), i, yaHechos(), juegan());
  if (habia) { antes = elegido; if (elegido >= 0) elegir(elegido); else elegirSiguiente(); return; }
  // Si mientras tanto jugaron y ganaron, se queda en lo que sigue.
  elegir(libre(elegido) ? elegido : libre(antes) ? antes : siguiente(losNiveles(), yaHechos()));
}

export function pintarEmpezar(): void {
  const sala = laSala();
  $<HTMLButtonElement>('empezar').disabled = !sala || sala.gente.length < 2 || elegido < 0 || !sePuede;
}
export function prepararNiveles(): void {
  $('empezar').onclick = () => { $('empezar').blur(); empezar(elegido); };
}
