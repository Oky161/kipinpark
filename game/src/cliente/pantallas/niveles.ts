// Selector de niveles de la sala: un mundo por vez, con miniaturas. Lo usa el host.
import { pintarMiniatura } from '../dibujo/piezas/miniatura';
import { empezar, laSala, losNiveles, marcarNivel } from '../partida';
import { abierto, ganados, siguiente } from '../progreso';
import { guardado } from '../logros/guardado';
import { justo, NOMBRES } from '../logros/medallas';
import { $ } from './comun';
import { lienzoCandado, lienzoMedalla, lienzoTilde } from './interfaz';

/** El marcado. */
let elegido = 0;

const mundos = () => [...new Set(losNiveles().map((n) => n.mundo!))];
/** El mundo y el número dentro del suyo: "2-4". */
function numero(i: number): string {
  const niveles = losNiveles(), { mundo } = niveles[i];
  return `${mundos().indexOf(mundo!) + 1}-${niveles.slice(0, i + 1).filter((n) => n.mundo === mundo).length}`;
}
export function rotulo(i: number): string {
  const n = losNiveles()[i];
  return n.modo ? n.nombre : `${numero(i)} ${n.nombre}`;
}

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

/** Muestra un mundo; si el nivel elegido no es de ahí, pasa al que toca jugar. Siempre hay uno: el primero está abierto. */
function verMundo(m: number): void {
  const niveles = losNiveles(), g = ganados(), nombres = mundos(), { marcas } = guardado();
  const suyos = niveles.flatMap((n, i) => (n.mundo === nombres[m] ? [i] : [])), libres = suyos.filter((i) => abierto(niveles, i, g));
  if (!libres.includes(elegido)) elegido = libres.find((i) => !g.has(niveles[i].id)) ?? libres[0];
  const campaña = !niveles[suyos[0]].modo;
  $('mundo').textContent = nombres[m];
  $('cuenta').textContent = campaña ? `${suyos.filter((i) => g.has(niveles[i].id)).length} de ${suyos.length}` : 'Aparte de la campaña';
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
    // La medalla y el mejor tiempo, con cuántos eran.
    const mejor = marca && ganado ? `${marca.m ? `${NOMBRES[marca.m]}, ` : ''}${justo(marca.t)} con ${marca.n}` : '';
    b.type = 'button';
    b.disabled = !libre;
    b.title = libre ? `${niveles[i].nombre}${mejor && `. ${mejor}`}` : 'Se abre al ganar el anterior';
    b.setAttribute('aria-label', `${rotulo(i)}${libre ? ganado ? `, ganado${mejor && `. ${mejor}`}` : '' : ', cerrado'}`);
    b.setAttribute('aria-pressed', String(i === elegido));
    texto.textContent = campaña ? numero(i) : niveles[i].nombre;
    if (libre) b.append(mini(i), texto);
    else { const c = document.createElement('span'); c.className = 'cerrado'; c.append(lienzoCandado()); b.append(c, texto); }
    if (campaña && ganado) { const t = lienzoTilde(); t.classList.add('tilde'); b.append(t); }
    if (marca?.m && ganado) { const c = lienzoMedalla(marca.m); c.classList.add('medalla'); b.append(c); }
    b.onclick = () => { elegido = i; verMundo(m); };
    return b;
  }));
  $('elegido').textContent = rotulo(elegido);
  $('pista').textContent = niveles[elegido].pista;
  pintarEmpezar();
  marcarNivel(elegido);
}

function elegir(i: number): void { elegido = i; verMundo(mundos().indexOf(losNiveles()[i].mundo!)); }
export const elegirSiguiente = () => elegir(siguiente(losNiveles(), ganados()));
/** Después de jugar `i`: el mismo o, si se ganó, el que sigue. */
export function elegirDespuesDe(i: number): void {
  const n = losNiveles()[i];
  if (!n.modo && ganados().has(n.id)) elegir(siguiente(losNiveles(), ganados(), i)); else elegir(i);
}

export function pintarEmpezar(): void {
  const sala = laSala();
  $<HTMLButtonElement>('empezar').disabled = !sala || sala.gente.length < 2;
}
export function prepararNiveles(): void {
  $('empezar').onclick = () => { $('empezar').blur(); empezar(elegido); };
}
