// La sala: código para compartir, colores, quiénes están y, para los invitados, el nivel que marcó el host.
import { pintarMiniatura } from '../dibujo/piezas/miniatura';
import { colorTexto, lienzoTuki, pintarMini } from '../dibujo/sprites';
import { agregarBot, callado, callar, laSala, losNiveles, pedirColor, sacar, soyHost } from '../partida';
import { MAX, Persona, Sala } from '../../red/sala';
import { alCambiarTema } from '../tema';
import { $ } from './comun';
import { lienzoCalavera, lienzoCorona, lienzoCruz, lienzoFlecha, lienzoMas, lienzoParlante } from './interfaz';
import { loMio, pintarEmpezar, revisarNiveles, rotulo } from './niveles';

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
const cuantasMuertes = (n: number) => `${n} ${n === 1 ? 'muerte' : 'muertes'}`;
/** La calavera y el número. */
function cuentaMuertes(n: number): HTMLSpanElement {
  const s = document.createElement('span');
  s.className = 'muertes'; s.title = cuantasMuertes(n);
  s.append(lienzoCalavera(), String(n));
  return s;
}
/** La carita con el color de cada uno. */
function mini(color: number, bot: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 7; c.height = 8; c.style.width = '21px';
  pintarMini(c.getContext('2d')!, color, bot, 0, 0);
  return c;
}
/** Durante el nivel, en columna: la calavera y, por jugador, su carita, sus muertes en este nivel y, entre paréntesis, desde que entró a la sala. */
export function pintarMuertes(sala: Sala): void {
  $('muertes').replaceChildren(lienzoCalavera(3, '#ffffff'), ...sala.gente.map((g) => {
    const li = document.createElement('li');
    li.setAttribute('aria-label', `${g.bot ? `Bot ${NOMBRES_COLOR[g.color]}` : g.nombre}: ${cuantasMuertes(g.aca)} en este nivel, ${g.muertes} en la sala`);
    const total = document.createElement('span');
    total.className = 'sala'; total.textContent = `(${g.muertes})`;
    li.append(mini(g.color, !!g.bot), String(g.aca), total);
    return li;
  }));
}
/** El parlante de los demás, para no ver sus gestos. Se cambia en el lugar, sin rehacer la fila: así no pierde el foco. */
function parlante(g: Persona): HTMLButtonElement {
  const b = document.createElement('button');
  const pintar = () => {
    b.replaceChildren(lienzoParlante(!callado(g.id), 2));
    b.title = callado(g.id) ? `Volver a ver los gestos de ${g.nombre}` : `Silenciar los gestos de ${g.nombre}`;
    b.setAttribute('aria-label', b.title);
  };
  b.type = 'button'; b.className = 'callar';
  b.onclick = (e) => { if (e.detail) b.blur(); callar(g.id, !callado(g.id)); pintar(); };
  pintar();
  return b;
}
/** Alguien de la sala. El host puede sacar a los demás con un clic: al pasar por encima se ve la cruz. */
function integrante(g: Persona, sala: Sala): HTMLLIElement {
  const li = figura(g.color, g.bot ? '' : g.nombre, g.id === sala.yo, g.id === sala.host, g.bot);
  if (g.bot) li.setAttribute('aria-label', `Bot ${NOMBRES_COLOR[g.color]}`);
  if (g.muertes) {
    li.insertBefore(cuentaMuertes(g.muertes), li.querySelector('.tuki'));
    li.setAttribute('aria-label', `${li.getAttribute('aria-label')}, ${cuantasMuertes(g.muertes)}`);
  }
  if (g.id === sala.yo) return li;
  // Los bots no mandan gestos. Con el parlante van también las muertes, para que la fila no crezca y tape los botones.
  const voz = document.createElement('div'), muertes = li.querySelector('.muertes');
  voz.className = 'voz';
  if (!g.bot) voz.append(parlante(g), ...(muertes ? [muertes] : []));
  if (!soyHost()) { if (!g.bot) li.prepend(voz); return li; }
  const b = document.createElement('button'), cruz = document.createElement('span');
  b.type = 'button'; b.className = 'sacar';
  b.title = g.bot ? 'Sacar bot' : `Expulsar a ${g.nombre}`;
  b.setAttribute('aria-label', g.bot ? `Sacar bot ${NOMBRES_COLOR[g.color]}` : b.title);
  cruz.className = 'cruz'; cruz.append(lienzoCruz());
  b.append(...Array.from(li.childNodes), cruz);
  b.onclick = () => sacar(g.id);
  li.append(...(g.bot ? [] : [voz]), b);
  return li;
}
/** El lugar libre al final de la fila, para sumar un bot. Es siempre el mismo elemento: la fila se rehace con cada cambio y no tiene que perder el foco. */
const lugar = document.createElement('li');
function prepararLugar(): void {
  const b = document.createElement('button'), hueco = document.createElement('span'), robot = lienzoTuki(7, true), mas = lienzoMas();
  lugar.id = 'lugar';
  b.type = 'button'; b.id = 'agregar-bot';
  b.setAttribute('aria-label', 'Agregar bot');
  hueco.className = 'hueco'; robot.className = 'robot'; mas.classList.add('mas');
  hueco.append(robot, mas);
  b.append('Agregar bot', hueco);
  // Con el puntero no se queda con el foco; con el teclado sí, para sumar varios.
  b.onclick = (e) => { if (e.detail) b.blur(); agregarBot(); };
  lugar.append(b);
}
/** Los que están y, si hay lugar, dónde sumar un bot. */
function pintarGente(sala: Sala): void {
  const b = lugar.querySelector('button')!, tenia = document.activeElement === b, hay = soyHost() && sala.gente.length < MAX;
  $('gente').replaceChildren(...sala.gente.map((g) => integrante(g, sala)), ...(hay ? [lugar] : []));
  if (hay && tenia) b.focus();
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
  if (!losNiveles().length) return;
  // Lo propio se mira siempre: al volver de jugar puede ser el mismo nivel con otra medalla.
  $('logrado').replaceChildren(...loMio(elegido));
  if (elegido === visto) return;
  visto = elegido;
  const n = losNiveles()[visto], c = $('vista').querySelector('canvas')!;
  c.hidden = !n;
  if (n) pintarMiniatura(c.getContext('2d')!, n, c.width, c.height);
  $('vista').querySelector('h2')!.textContent = n ? rotulo(visto) : 'Sin nivel elegido';
  $('vista').querySelector('.pista')!.textContent = n?.pista ?? '';
}

alCambiarTema(() => { visto = -2; const s = laSala(); if (s) pintarSala(s); });
export function pintarSala(sala: Sala): void {
  pintarColores(sala);
  pintarVista(sala.elegido);
  pintarMuertes(sala);
  // Solo si cambió: volver a escribirlo borraría lo seleccionado.
  if ($('codigo').textContent !== sala.codigo) $('codigo').textContent = sala.codigo;
  pintarGente(sala);
  document.body.classList.toggle('host', soyHost());
  if (soyHost()) revisarNiveles();
  pintarEmpezar();
  $('espera').textContent = sala.gente.length < 2 ? soyHost() ? 'Hace falta otro jugador: pasá el código o agregá un bot abajo.' : 'Hace falta al menos otro jugador.' : soyHost() ? '' : 'Esperando a que el host empiece…';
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
  prepararLugar();
  botonCopiar('copiar-codigo', () => laSala()?.codigo ?? '');
  botonCopiar('copiar-link', () => new URL(`?sala=${laSala()?.codigo}`, location.href.split(/[?#]/)[0]).href);
}
