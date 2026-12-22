import './guardado';
import Phaser from 'phaser';
import { Foto, Nivel } from '../sim/mundo';
import { Host, Paquete } from '../red/host';
import type { Conexion, Eventos, Transporte } from '../red/conexion';
import * as directo from '../red/p2p';
import * as tunel from '../red/tunel';
import { LARGO_CODIGO, Sala, codigoPegado, limpiarCodigo } from '../red/sala';
import { VERSION, VERSION_PUBLICA } from '../red/version';
import { Escena, medidas } from './escena';
import { cargarFuente } from './fuente';
import { limpiarHud, pintarHud } from './hud';
import { brincar, escala, lienzoCandado, lienzoCorona, lienzoFlecha, lienzoParlante, lienzoTilde, paisaje, pintarTitulo, vestir } from './interfaz';
import { NOVEDADES, TIPOS } from './novedades';
import { pintarMiniatura } from './piezas';
import { abierto, ganados, ganar, siguiente } from './progreso';
import { ponerVolumen, silenciar, sonar, suena, volumenActual } from './sonidos';
import { colorTexto, lienzoTuki } from './sprites';
import { ACCIONES, escuchar, noReasignar, nombreTecla, reasignar } from './teclas';

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;

let niveles: Nivel[] = [];
let sala: Sala | null = null;
let host: Host | null = null;
let conexion: Conexion | null = null;
let nivelActual = -1;
let pausado = 0;
let transporte: Transporte = directo;

const escena = new Escena();
const caja = $('lienzo');
const juego = new Phaser.Game({
  type: Phaser.AUTO, parent: 'lienzo', ...(({ w, h }) => ({ width: w, height: h }))(medidas(caja.clientWidth, caja.clientHeight)), scene: escena, banner: false,
  // Píxeles nítidos pero con movimiento fino: `pixelArt: true` obligaría a redondear posiciones.
  antialias: false, roundPixels: false, powerPreference: 'high-performance',
  scale: { mode: Phaser.Scale.NONE }, audio: { noAudio: true }, input: { keyboard: false },
});
// Un píxel del lienzo por píxel real de la pantalla: si lo estirara el navegador, se vería desparejo.
function encajar(): void {
  const { w, h } = medidas(caja.clientWidth, caja.clientHeight);
  if (juego.scale.width !== w || juego.scale.height !== h) juego.scale.resize(w, h);
  juego.canvas.style.width = `${w / devicePixelRatio}px`;
  juego.canvas.style.height = `${h / devicePixelRatio}px`;
  // Centrado en un píxel entero: a medio píxel se desenfoca.
  juego.canvas.style.marginLeft = `${Math.max(0, Math.floor((caja.clientWidth * devicePixelRatio - w) / 2)) / devicePixelRatio}px`;
}
juego.events.once(Phaser.Core.Events.READY, () => { encajar(); new ResizeObserver(encajar).observe(caja); });
addEventListener('resize', encajar);

const novedades = $<HTMLDialogElement>('novedades');
const mostrar = (p: 'inicio' | 'sala' | 'juego') => { document.body.dataset.pantalla = p; if (p !== 'inicio') novedades.close(); };
const avisar = (s: string) => { $('aviso').textContent = s; };
const soyHost = () => !!sala && sala.host === sala.yo;

const hud = $<HTMLCanvasElement>('estado');

/** Volumen y teclas son los mismos del inicio: se mudan al cartel de pausa mientras se usan. */
const ajustando = () => !$('en-ajustes').hidden;
function ajustar(abrir: boolean): void {
  if (abrir === ajustando()) return;
  noReasignar();
  pintarTeclas();
  // Si la barra de volumen quedara marcada, se comería las teclas del juego.
  volumen.blur();
  $('en-ajustes').hidden = !abrir;
  $('en-pausa').hidden = abrir;
  $('pausado').textContent = abrir ? 'Configuración' : 'Pausa';
  (abrir ? $('en-ajustes') : document.querySelector('[data-de=config]')!).prepend($('ajustes'));
}

function pintarPausa(de: number): void {
  if (!de) ajustar(false);
  // Al volver, la línea de tiempo arranca de nuevo: la pausa no cuenta como demora de la red.
  if (pausado && !de) escena.reanudar();
  pausado = de;
  $('pausa').hidden = !de;
  const quien = sala?.gente.find((g) => g.id === de);
  const nombre = document.createElement('span');
  nombre.textContent = quien?.nombre ?? '';
  if (quien) nombre.style.color = colorTexto(quien.color);
  $('pausador').replaceChildren(...(quien ? ['La pidió ', nombre] : []));
}

/** Récord de este navegador en un modo sin fin. */
function record(id: string, puntos: number): number {
  const clave = `tukipark.record.${id}`;
  const mejor = Math.max(puntos, Number(localStorage.getItem(clave)) || 0);
  localStorage.setItem(clave, String(mejor));
  return mejor;
}

function resultado(f: Foto): string {
  const n = niveles[nivelActual];
  if (n.modo === 'sinfin') return `Puntaje ${f.puntos}\nRécord ${record(n.id, f.puntos)}`;
  const ganan = f.ganan.map((id) => sala?.gente.find((g) => g.id === id)?.nombre ?? '').filter(Boolean);
  if (!ganan.length) return 'No ganó nadie';
  const marca = n.reglas?.duelo === 'reloj' ? f.marcador.find((m) => m.id === f.ganan[0])?.p : undefined;
  return `${ganan.length > 1 ? 'Empataron' : 'Ganó'} ${ganan.join(', ')}${marca === undefined ? '' : `\na ${(marca / 100).toFixed(2).replace('.', ',')} segundos`}`;
}

function aplicar(p: Paquete): void {
  if (p.k === 'espera') {
    // Vuelve al mismo nivel o, si se ganó, al que sigue.
    if (nivelActual >= 0) { const n = niveles[nivelActual]; elegir(!n.modo && ganados().has(n.id) ? siguiente(niveles, ganados()) : nivelActual); }
    nivelActual = -1; pintarPausa(0); mostrar('sala');
  }
  else if (p.k === 'pausa') { if (nivelActual >= 0) { sonar('pausa'); pintarPausa(p.de); } }
  else if (p.k === 'nivel') {
    nivelActual = p.n;
    pintarPausa(0);
    const n = niveles[p.n];
    escena.ponerNivel(n, sala!.yo);
    $('titulo').textContent = rotulo(p.n);
    limpiarHud(hud);
    $('cartel').textContent = '';
    mostrar('juego');
  } else if (nivelActual >= 0) {
    escena.ponerFoto(p.f);
    pintarHud(hud, p.f, sala!.yo, (id) => sala!.gente.find((g) => g.id === id)?.color ?? id - 1);
    if (p.f.fase === 'victoria') ganar(niveles[nivelActual].id);
    const ultimo = !niveles[nivelActual + 1] || !!niveles[nivelActual + 1].modo;
    $('cartel').textContent = p.f.fase === 'victoria' ? (ultimo ? 'Fin de la campaña' : 'Nivel completado') : p.f.fase === 'fin' ? resultado(p.f) : '';
  }
}

function figura(i: number, nombre = '', soyYo = false, esHost = false): HTMLLIElement {
  const li = document.createElement('li');
  const tuki = lienzoTuki(i);
  tuki.className = 'tuki';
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
const pintarPortada = () => $('gente').replaceChildren(...Array.from({ length: 8 }, (_, i) => figura(i)));

const NOMBRES_COLOR = ['naranja', 'turquesa', 'amarillo', 'violeta', 'celeste', 'rosa', 'verde', 'gris'];
function pintarColores(): void {
  $('colores').replaceChildren(...NOMBRES_COLOR.map((n, i) => {
    const b = document.createElement('button');
    const de = sala!.gente.find((g) => g.color === i);
    const mio = de?.id === sala!.yo;
    b.type = 'button';
    b.disabled = !!de && !mio;
    b.title = de && !mio ? `${n}: lo tiene ${de.nombre}` : n;
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', String(mio));
    b.append(lienzoTuki(i));
    b.onclick = () => { b.blur(); if (!mio) conexion?.color(i); };
    return b;
  }));
}

/** Lo que ve un invitado del nivel que tiene marcado el host. */
let visto = -2;
function pintarVista(): void {
  if (!sala || !niveles.length || sala.elegido === visto) return;
  visto = sala.elegido;
  const n = niveles[visto], c = $('vista').querySelector('canvas')!;
  c.hidden = !n;
  if (n) pintarMiniatura(c.getContext('2d')!, n, c.width, c.height);
  $('vista').querySelector('h2')!.textContent = n ? rotulo(visto) : 'Sin nivel elegido';
  $('vista').querySelector('p')!.textContent = n?.pista ?? '';
}

function pintarSala(): void {
  if (!sala) return;
  pintarColores();
  pintarVista();
  escena.ponerGente(new Map(sala.gente.map((g) => [g.id, g])));
  // Solo si cambió: volver a escribirlo borraría lo seleccionado.
  if ($('codigo').textContent !== sala.codigo) $('codigo').textContent = sala.codigo;
  $('gente').replaceChildren(...sala.gente.map((g) => {
    return figura(g.color, g.nombre, g.id === sala!.yo, g.id === sala!.host);
  }));
  document.body.classList.toggle('host', soyHost());
  pintarEmpezar();
  $('espera').textContent = sala.gente.length < 2 ? 'Hace falta al menos otro jugador.' : soyHost() ? '' : 'Esperando a que el host empiece…';
}

function cerrar(motivo: string): void {
  host?.cerrar(); host = null; sala = null; nivelActual = -1;
  conexion?.cerrar(); conexion = null;
  pintarPausa(0);
  avisar(motivo);
  pintarPortada();
  mostrar('inicio');
}

function conectar(abrir: (ev: Eventos) => Conexion): void {
  if (conexion) return;
  avisar('Conectando…');
  conexion = abrir({
    fin: cerrar,
    paquete: aplicar,
    teclas: (id, b) => host?.tecla(id, b),
    pausa: (id) => host?.pausar(id),
    sala(s) {
      const nueva = !sala, eran = sala?.gente.length ?? 0;
      if (eran && s.gente.length !== eran) sonar(s.gente.length > eran ? 'entra' : 'sale');
      sala = s;
      if (nueva) { elegir(siguiente(niveles, ganados())); avisar(''); mostrar('sala'); }
      if (soyHost()) {
        host ??= new Host(niveles, (p) => { aplicar(p); conexion?.publicar(p); });
        host.gente(s.gente.map((g) => g.id));
      }
      pintarSala();
    },
  });
}

// Escape o el botón: pausa para todos.
const pausar = () => { if (nivelActual >= 0) conexion?.pausa(); };
addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' || e.repeat || e.defaultPrevented) return;
  if (ajustando()) ajustar(false); else pausar();
});
$('configurar').onclick = () => { $('configurar').blur(); ajustar(true); };
$('cerrar-ajustes').onclick = () => ajustar(false);
for (const id of ['pausar', 'seguir']) $(id).onclick = () => { $(id).blur(); pausar(); };
const volumen = $<HTMLInputElement>('volumen');
/** El tramo lleno de la barra lo pinta el estilo con --v. */
const pintarVolumen = () => {
  volumen.style.setProperty('--v', String(Number(volumen.value) / 100));
  volumen.classList.toggle('callado', !suena());
  $('silenciar').replaceChildren(lienzoParlante(suena()));
  $('silenciar').setAttribute('aria-label', suena() ? 'Silenciar' : 'Activar el sonido');
};
$('silenciar').onclick = () => {
  $('silenciar').blur();
  // Con la barra en cero ya está en silencio: no hay nada que prender.
  if (!volumenActual()) return;
  silenciar(suena());
  pintarVolumen();
  sonar('clic');
};
volumen.value = String(volumenActual());
volumen.oninput = () => { ponerVolumen(Number(volumen.value)); pintarVolumen(); sonar('semilla'); };
document.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('button')) sonar('clic'); }, true);

function pintarNovedades(): void {
  $('versiones').replaceChildren(...NOVEDADES.flatMap(({ v, cambios }) => {
    const titulo = document.createElement('h3'), lista = document.createElement('ul');
    titulo.textContent = v;
    lista.append(...cambios.map(([tipo, texto]) => {
      const li = document.createElement('li'), marca = document.createElement('span'), cuerpo = document.createElement('span');
      marca.dataset.tipo = tipo;
      marca.textContent = TIPOS[tipo];
      cuerpo.textContent = texto;
      li.append(marca, cuerpo);
      return li;
    }));
    return [titulo, lista];
  }));
}
$('ver-novedades').onclick = () => { noReasignar(); pintarTeclas(); novedades.showModal(); $('versiones').scrollTop = 0; };
$('cerrar-novedades').onclick = () => novedades.close();
// Tocar afuera del panel también cierra; Escape ya lo hace el navegador.
novedades.onclick = (e) => { if (e.target === novedades) novedades.close(); };

// F3: medidor de rendimiento.
addEventListener('keydown', (e) => {
  if (e.code !== 'F3') return;
  e.preventDefault();
  $('medidor').hidden = !$('medidor').hidden;
});
setInterval(() => { if (!$('medidor').hidden) $('medidor').textContent = escena.medir(); }, 500);

escuchar((b) => {
  if (!sala) return;
  if (host) host.tecla(sala.yo, b); else conexion?.teclas(b);
});

function pintarTeclas(): void {
  $('teclas').replaceChildren(...ACCIONES.flatMap((a) => {
    const b = document.createElement('button');
    const texto = document.createElement('span');
    texto.textContent = a.nombre[0].toUpperCase() + a.nombre.slice(1);
    b.type = 'button';
    b.textContent = nombreTecla(a.id);
    b.setAttribute('aria-label', `${a.nombre}: ${b.textContent}`);
    b.onclick = () => { b.textContent = 'Apretá una'; b.setAttribute('aria-pressed', 'true'); b.blur(); reasignar(a.id, pintarTeclas); };
    return [texto, b];
  }));
}

const nombre = $<HTMLInputElement>('nombre');
const codigo = $<HTMLInputElement>('entrada');
nombre.value = localStorage.getItem('tukipark.nombre') ?? '';
codigo.value = new URLSearchParams(location.search).get('sala') ?? '';
/** Deja en el campo solo el código, sin mover el cursor, y habilita Entrar cuando está completo. */
function revisarCodigo(): void {
  const c = limpiarCodigo(codigo.value);
  if (c !== codigo.value) {
    const cursor = limpiarCodigo(codigo.value.slice(0, codigo.selectionStart ?? undefined)).length;
    codigo.value = c;
    codigo.setSelectionRange(cursor, cursor);
  }
  $<HTMLButtonElement>('entrar').disabled = !niveles.length || c.length < LARGO_CODIGO;
}
codigo.oninput = (e) => { avisar(''); if (!(e as InputEvent).isComposing) revisarCodigo(); };
codigo.addEventListener('compositionend', revisarCodigo);
/** Pegar reemplaza todo el código; si lo pegado no es uno, avisa y no toca el campo. */
function pegar(texto: string): void {
  const c = codigoPegado(texto);
  avisar(c ? '' : 'Código inválido');
  if (!c) return;
  codigo.value = c;
  revisarCodigo();
}
codigo.onpaste = (e) => { e.preventDefault(); pegar(e.clipboardData?.getData('text') ?? ''); };
$('pegar').onclick = async () => {
  let texto: string;
  // Leer el portapapeles pide permiso, y no existe fuera de localhost o https.
  try { texto = await navigator.clipboard.readText(); } catch { codigo.focus(); avisar('El navegador no deja leerlo: pegalo en el campo'); return; }
  pegar(texto);
};
/** Olvida el código, también el que vino en el link, para que no reaparezca al recargar. */
function borrarCodigo(): void {
  codigo.value = '';
  revisarCodigo();
  const u = new URL(location.href);
  u.searchParams.delete('sala');
  history.replaceState(null, '', u.href);
}
/** Pantallas del inicio: la principal, la del código y la configuración. */
function ver(vista: string): void {
  $('inicio').dataset.vista = vista;
  avisar('');
  if (vista === 'codigo') codigo.focus(); else borrarCodigo();
}
document.querySelectorAll<HTMLElement>('[data-ir]').forEach((b) => { b.onclick = () => ver(b.dataset.ir!); });
const yo = () => { localStorage.setItem('tukipark.nombre', nombre.value); return nombre.value; };
/** Si hay una versión más nueva publicada, recarga la página con ella. Devuelve si está recargando. */
async function actualizar(): Promise<boolean> {
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    const { v } = await r.json();
    const u = new URL(location.href);
    // Si ya se pidió esa versión y no llegó, no insiste.
    if (typeof v !== 'string' || v === VERSION || u.searchParams.get('v') === v) return false;
    u.searchParams.set('v', v);
    if (codigo.value) u.searchParams.set('sala', limpiarCodigo(codigo.value));
    avisar('Actualizando el juego…');
    location.replace(u.href);
    return true;
  } catch { return false; }
}
let ocupado = false;
/** Conecta con la última versión, aunque la pestaña lleve horas abierta. */
async function alDia(abrir: (ev: Eventos) => Conexion): Promise<void> {
  if (ocupado || conexion) return;
  ocupado = true;
  avisar('Conectando…');
  if (!(await actualizar())) conectar(abrir);
  ocupado = false;
}
$('crear').onclick = () => { const n = yo(); void alDia((ev) => transporte.crear(n, ev)); };
$('unirse').onsubmit = (e) => {
  e.preventDefault();
  const c = limpiarCodigo(codigo.value), n = yo();
  if (c.length === LARGO_CODIGO) void alDia((ev) => transporte.entrar(c, n, niveles.length, ev));
};
/** Nombres de los mundos en orden y, de cada nivel, su número dentro del suyo: "2-4". */
const mundos = () => [...new Set(niveles.map((n) => n.mundo!))];
const numero = (i: number) => `${mundos().indexOf(niveles[i].mundo!) + 1}-${niveles.slice(0, i + 1).filter((n) => n.mundo === niveles[i].mundo).length}`;
const rotulo = (i: number) => (niveles[i].modo ? niveles[i].nombre : `${numero(i)} ${niveles[i].nombre}`);
const minis = new Map<number, HTMLCanvasElement>();
function mini(i: number): HTMLCanvasElement {
  let c = minis.get(i);
  if (!c) {
    minis.set(i, c = document.createElement('canvas'));
    c.width = 288; c.height = 126; c.className = 'mini';
    pintarMiniatura(c.getContext('2d')!, niveles[i], c.width, c.height);
  }
  return c;
}

let elegido = 0;
/** Muestra un mundo; si el nivel elegido no es de ahí, pasa al que toca jugar o, si está cerrado, a ninguno. */
function verMundo(m: number): void {
  const g = ganados(), nombres = mundos();
  const suyos = niveles.flatMap((n, i) => (n.mundo === nombres[m] ? [i] : [])), libres = suyos.filter((i) => abierto(niveles, i, g));
  if (!suyos.includes(elegido) || !libres.includes(elegido)) elegido = libres.find((i) => !g.has(niveles[i].id)) ?? libres[0] ?? -1;
  const campaña = !niveles[suyos[0]].modo;
  $('mundo').textContent = nombres[m];
  $('cuenta').textContent = campaña ? `${suyos.filter((i) => g.has(niveles[i].id)).length} de ${suyos.length}` : 'Aparte de la campaña';
  for (const [id, paso] of [['antes', -1], ['despues', 1]] as const) {
    const b = $<HTMLButtonElement>(id);
    b.disabled = !nombres[m + paso];
    b.onclick = () => verMundo(m + paso);
  }
  $('niveles').replaceChildren(...suyos.map((i) => {
    const b = document.createElement('button'), libre = libres.includes(i), texto = document.createElement('span');
    b.type = 'button';
    b.disabled = !libre;
    b.title = libre ? niveles[i].nombre : 'Se abre al ganar el anterior';
    b.setAttribute('aria-label', `${rotulo(i)}${libre ? g.has(niveles[i].id) ? ', ganado' : '' : ', cerrado'}`);
    b.setAttribute('aria-pressed', String(i === elegido));
    texto.textContent = campaña ? numero(i) : niveles[i].nombre;
    if (libre) b.append(mini(i), texto);
    else { const c = document.createElement('span'); c.className = 'cerrado'; c.append(lienzoCandado()); b.append(c, texto); }
    if (campaña && g.has(niveles[i].id)) { const t = lienzoTilde(); t.classList.add('tilde'); b.append(t); }
    b.onclick = () => { elegido = i; verMundo(m); };
    return b;
  }));
  $('elegido').textContent = elegido < 0 ? 'Mundo cerrado' : rotulo(elegido);
  $('pista').textContent = elegido < 0 ? 'Se abre al ganar el último nivel del mundo anterior.' : niveles[elegido].pista;
  pintarEmpezar();
  if (soyHost()) conexion?.elegir(elegido);
}
const elegir = (i: number) => { elegido = i; verMundo(mundos().indexOf(niveles[i].mundo!)); };
const pintarEmpezar = () => { $<HTMLButtonElement>('empezar').disabled = !sala || sala.gente.length < 2 || elegido < 0; };
$('empezar').onclick = (e) => { (e.target as HTMLElement).blur(); if (elegido >= 0) host?.empezar(elegido); };
$('reiniciar').onclick = (e) => { (e.target as HTMLElement).blur(); host?.reiniciar(); };
$('volver').onclick = () => host?.esperar();
$('salir').onclick = () => { cerrar(''); ver('principal'); };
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
botonCopiar('copiar-codigo', () => sala?.codigo ?? '');
botonCopiar('copiar-link', () => new URL(`?sala=${sala?.codigo}`, location.href.split(/[?#]/)[0]).href);

addEventListener('pagehide', () => conexion?.cerrar());
void cargarFuente();
vestir();
paisaje($<HTMLCanvasElement>('paisaje'));
const logo = $<HTMLCanvasElement>('logo');
pintarTitulo(logo);
const medirTitulo = () => {
  const ancho = innerWidth / escala(), alto = innerHeight / escala();
  logo.style.width = `${logo.width * Math.max(3, Math.min(7, Math.floor(ancho * 0.9 / logo.width), Math.floor(alto * 0.18 / logo.height)))}px`; };
addEventListener('resize', medirTitulo);
medirTitulo();
revisarCodigo();
if (codigo.value) ver('codigo');
pintarTeclas();
pintarNovedades();
pintarVolumen();
pintarPortada();
brincar($('gente'));
mostrar('inicio');
const traer = (f: string) => fetch(`${f}?v=${VERSION}`).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
void actualizar();
Promise.all([traer('niveles.json'), traer('modo.json')]).then(([n, m]: [Nivel[], { modo: string }]) => {
  if (m.modo === 'tunel') transporte = tunel;
  $('modo').textContent = `Versión ${VERSION_PUBLICA}${m.modo === 'tunel' ? ' · modo túnel (pruebas)' : ''}`;
  niveles = n;
  elegir(siguiente(n, ganados()));
  $<HTMLButtonElement>('crear').disabled = false;
  revisarCodigo();
}).catch(() => avisar('No se pudo cargar el juego.'));
