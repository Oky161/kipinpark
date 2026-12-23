// La sala: código para compartir, colores, quiénes están y, para los invitados, el nivel que marcó el host.
import { pintarMiniatura } from '../dibujo/piezas/miniatura';
import { colorTexto, lienzoTuki } from '../dibujo/sprites';
import { agregarBot, laSala, losNiveles, pedirColor, sacar, soyHost } from '../partida';
import { MAX, Persona, Sala } from '../../red/sala';
import { $ } from './comun';
import { lienzoCorona, lienzoCruz, lienzoFlecha } from './interfaz';
import { pintarEmpezar, revisarNiveles, rotulo } from './niveles';

const NOMBRES_COLOR = ['naranja', 'turquesa', 'amarillo', 'violeta', 'celeste', 'rosa', 'verde', 'gris'];

function figura(i: number, nombre = '', soyYo = false, esHost = false, bot = false): HTMLLIElement {
  const li = document.createElement('li');
  const tuki = lienzoTuki(i, bot);
  tuki.className = 'tuki';
  // Con su color anotado parpadea; los bots no.
  if (!bot) tuki.dataset.color = String(i);
  if (nombre) {
    const texto = document.createElement('span');
    texto.textContent = nombre;
    texto.style.color = colorTexto(i);
    li.setAttribute('aria-label', `${nombre}${soyYo ? ', vos' : ''}${esHost ? ', host' : ''}`);
    if (soyYo) { const f = lienzoFlecha(colorTexto(i)); f.className = 'flecha'; li.append(f); }
    if (esHost) texto.prepend(lienzoCorona(), ' ');
    li.append(texto);
  }
  li.append(tuki);
  return li;
}
/** Alguien de la sala. El host puede sacar a los demás con un clic: al pasar por encima se ve la cruz. */
function integrante(g: Persona, sala: Sala): HTMLLIElement {
  const li = figura(g.color, g.bot ? '' : g.nombre, g.id === sala.yo, g.id === sala.host, g.bot);
  if (g.bot) li.setAttribute('aria-label', `Bot ${NOMBRES_COLOR[g.color]}`);
  if (!soyHost() || g.id === sala.yo) return li;
  const b = document.createElement('button'), cruz = document.createElement('span');
  b.type = 'button'; b.className = 'sacar';
  b.title = g.bot ? 'Sacar bot' : `Expulsar a ${g.nombre}`;
  b.setAttribute('aria-label', g.bot ? `Sacar bot ${NOMBRES_COLOR[g.color]}` : b.title);
  cruz.className = 'cruz'; cruz.append(lienzoCruz());
  b.append(...Array.from(li.childNodes), cruz);
  b.onclick = () => sacar(g.id);
  li.append(b);
  return li;
}
/** Los ocho del inicio, sin nombre. */
export const pintarPortada = () => $('gente').replaceChildren(...Array.from({ length: 8 }, (_, i) => figura(i)));

function pintarColores(sala: Sala): void {
  $('colores').replaceChildren(...NOMBRES_COLOR.map((n, i) => {
    const b = document.createElement('button');
    const de = sala.gente.find((g) => g.color === i);
    const mio = de?.id === sala.yo, ajeno = !!de && !mio && !de.bot;
    b.type = 'button';
    // El de un bot se puede tomar: el bot se cambia.
    b.disabled = ajeno;
    b.title = de && ajeno ? `${n}: lo tiene ${de.nombre}` : n;
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', String(mio));
    b.append(lienzoTuki(i));
    b.onclick = () => { b.blur(); if (!mio) pedirColor(i); };
    return b;
  }));
}

/** Lo que ve un invitado del nivel que tiene marcado el host. */
let visto = -2;
function pintarVista(elegido: number): void {
  if (!losNiveles().length || elegido === visto) return;
  visto = elegido;
  const n = losNiveles()[visto], c = $('vista').querySelector('canvas')!;
  c.hidden = !n;
  if (n) pintarMiniatura(c.getContext('2d')!, n, c.width, c.height);
  $('vista').querySelector('h2')!.textContent = n ? rotulo(visto) : 'Sin nivel elegido';
  $('vista').querySelector('p')!.textContent = n?.pista ?? '';
}

export function pintarSala(sala: Sala): void {
  pintarColores(sala);
  pintarVista(sala.elegido);
  // Solo si cambió: volver a escribirlo borraría lo seleccionado.
  if ($('codigo').textContent !== sala.codigo) $('codigo').textContent = sala.codigo;
  $('gente').replaceChildren(...sala.gente.map((g) => integrante(g, sala)));
  document.body.classList.toggle('host', soyHost());
  $<HTMLButtonElement>('agregar-bot').disabled = sala.gente.length >= MAX;
  if (soyHost()) revisarNiveles();
  pintarEmpezar();
  $('espera').textContent = sala.gente.length < 2 ? soyHost() ? 'Hace falta otro jugador o un bot.' : 'Hace falta al menos otro jugador.' : soyHost() ? '' : 'Esperando a que el host empiece…';
}

let descopiar = () => {};
/** Copia y lo confirma en el mismo botón, así nada se mueve de lugar. Solo lo dice el último que se tocó. */
function botonCopiar(id: string, texto: () => string): void {
  const b = $(id), rotulo = b.textContent;
  b.setAttribute('aria-live', 'polite');
  b.onclick = async () => {
    b.blur();
    // El portapapeles solo existe en localhost o https: si falta, se muestra para copiarlo a mano.
    try { await navigator.clipboard.writeText(texto()); } catch { prompt('Copialo desde acá:', texto()); return; }
    descopiar();
    b.textContent = 'Copiado';
    const espera = setTimeout(() => descopiar(), 1500);
    descopiar = () => { clearTimeout(espera); b.textContent = rotulo; descopiar = () => {}; };
  };
}
export function prepararSala(): void {
  $('agregar-bot').onclick = () => { $('agregar-bot').blur(); agregarBot(); };
  botonCopiar('copiar-codigo', () => laSala()?.codigo ?? '');
  botonCopiar('copiar-link', () => new URL(`?sala=${laSala()?.codigo}`, location.href.split(/[?#]/)[0]).href);
}
