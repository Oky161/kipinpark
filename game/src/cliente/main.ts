import Phaser from 'phaser';
import { Foto, Nivel } from '../sim/mundo';
import { Host, Paquete } from '../red/host';
import type { Conexion, Eventos, Transporte } from '../red/conexion';
import * as directo from '../red/p2p';
import * as tunel from '../red/tunel';
import { Sala, limpiarCodigo } from '../red/sala';
import { VERSION } from '../red/version';
import { Escena, ESCALA, VISTA } from './escena';
import { lienzoKipin } from './sprites';
import { ACCIONES, escuchar, nombreTecla, reasignar } from './teclas';

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;

let niveles: Nivel[] = [];
let sala: Sala | null = null;
let host: Host | null = null;
let conexion: Conexion | null = null;
let nivelActual = -1;
let transporte: Transporte = directo;

const escena = new Escena();
new Phaser.Game({
  type: Phaser.AUTO, parent: 'lienzo', width: VISTA.w * ESCALA, height: VISTA.h * ESCALA, scene: escena, banner: false,
  // Píxeles nítidos pero con movimiento fino: `pixelArt: true` obligaría a redondear posiciones.
  antialias: false, roundPixels: false, powerPreference: 'high-performance',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, audio: { noAudio: true }, input: { keyboard: false },
});

const mostrar = (p: 'inicio' | 'sala' | 'juego') => { document.body.dataset.pantalla = p; };
const avisar = (s: string) => { $('aviso').textContent = s; };
const soyHost = () => !!sala && sala.host === sala.yo;

/** Lo que el nivel necesita decir por escrito: tiempo, semillas, semáforo y teclas repartidas. */
function pintarEstado(f: Foto): void {
  const mio = f.mandos.find((m) => m.id === sala?.yo)?.b;
  const partes = [
    ['Verde', 'Amarillo', 'Rojo'][f.senal],
    f.resta >= 0 && `Tiempo ${f.resta}`,
    f.total > 0 && `Semillas ${f.total - f.semillas.length}/${f.total}`,
    mio && `Tus teclas: ${ACCIONES.filter((a) => a.bit & mio).map((a) => a.nombre).join(' y ')}`,
  ].filter(Boolean).join(' · ');
  if ($('estado').textContent !== partes) $('estado').textContent = partes;
  document.body.dataset.senal = String(f.senal);
}

function aplicar(p: Paquete): void {
  if (p.k === 'espera') { nivelActual = -1; mostrar('sala'); }
  else if (p.k === 'nivel') {
    nivelActual = p.n;
    const n = niveles[p.n];
    escena.ponerNivel(n, sala!.yo);
    $('titulo').textContent = `${p.n + 1}. ${n.nombre}`;
    $('pista').textContent = n.pista;
    $('cartel').textContent = '';
    mostrar('juego');
  } else if (nivelActual >= 0) {
    escena.ponerFoto(p.f);
    pintarEstado(p.f);
    const ultimo = nivelActual === niveles.length - 1;
    $('cartel').textContent = p.f.fase === 'victoria' ? (ultimo ? 'Fin de la campaña' : 'Nivel completado') : p.f.fase === 'derrota' ? 'Reiniciando nivel' : '';
  }
}

function figura(i: number, nombre = '', nota = ''): HTMLLIElement {
  const li = document.createElement('li');
  const texto = document.createElement('span');
  texto.textContent = nombre;
  const chico = document.createElement('small');
  chico.textContent = nota;
  li.append(chico, texto, lienzoKipin(i));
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
    b.append(lienzoKipin(i));
    b.onclick = () => { b.blur(); if (!mio) conexion?.color(i); };
    return b;
  }));
}

function pintarSala(): void {
  if (!sala) return;
  pintarColores();
  escena.ponerColores(new Map(sala.gente.map((g) => [g.id, g.color])));
  $('codigo').textContent = sala.codigo;
  $('gente').replaceChildren(...sala.gente.map((g) => {
    return figura(g.color, g.nombre, g.id === sala!.yo ? 'vos' : g.id === sala!.host ? 'host' : '');
  }));
  document.body.classList.toggle('host', soyHost());
  $<HTMLButtonElement>('empezar').disabled = sala.gente.length < 2;
  $('espera').textContent = sala.gente.length < 2 ? 'Hace falta al menos otro jugador.' : soyHost() ? '' : 'Esperando a que el host empiece…';
}

function cerrar(motivo: string): void {
  host?.cerrar(); host = null; sala = null; nivelActual = -1;
  conexion?.cerrar(); conexion = null;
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
    sala(s) {
      const nueva = !sala;
      sala = s;
      if (nueva) { avisar(''); $('link').textContent = ''; mostrar('sala'); }
      if (soyHost()) {
        host ??= new Host(niveles, (p) => { aplicar(p); conexion?.publicar(p); });
        host.gente(s.gente.map((g) => g.id));
      }
      pintarSala();
    },
  });
}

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
  $('teclas').replaceChildren(...ACCIONES.map((a) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${a.nombre}: ${nombreTecla(a.id)}`;
    b.onclick = () => { b.textContent = `${a.nombre}: apretá una tecla`; b.blur(); reasignar(a.id, pintarTeclas); };
    return b;
  }));
}

const nombre = $<HTMLInputElement>('nombre');
const codigo = $<HTMLInputElement>('entrada');
nombre.value = localStorage.getItem('kipinpark.nombre') ?? '';
codigo.value = new URLSearchParams(location.search).get('sala') ?? '';
const yo = () => { localStorage.setItem('kipinpark.nombre', nombre.value); return nombre.value; };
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
  if (c) void alDia((ev) => transporte.entrar(c, n, niveles.length, ev));
};
$('empezar').onclick = (e) => { (e.target as HTMLElement).blur(); host?.empezar(Number($<HTMLSelectElement>('nivel').value)); };
$('reiniciar').onclick = (e) => { (e.target as HTMLElement).blur(); host?.reiniciar(); };
$('volver').onclick = () => host?.esperar();
$('salir').onclick = () => cerrar('');
$('copiar').onclick = async () => {
  const link = new URL(`?sala=${sala?.codigo}`, location.href.split(/[?#]/)[0]).href;
  // El portapapeles solo existe en localhost o https.
  try { await navigator.clipboard.writeText(link); $('link').textContent = 'Link copiado'; } catch { $('link').textContent = link; }
};

addEventListener('pagehide', () => conexion?.cerrar());
pintarTeclas();
pintarPortada();
mostrar('inicio');
const traer = (f: string) => fetch(`${f}?v=${VERSION}`).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
void actualizar();
Promise.all([traer('niveles.json'), traer('modo.json')]).then(([n, m]: [Nivel[], { modo: string }]) => {
  if (m.modo === 'tunel') transporte = tunel;
  $('modo').textContent = `Versión ${VERSION}${m.modo === 'tunel' ? ' · modo túnel (pruebas)' : ''}`;
  niveles = n;
  $('nivel').replaceChildren(...n.map((x, i) => new Option(`${i + 1}. ${x.nombre}`, String(i))));
  $<HTMLButtonElement>('crear').disabled = $<HTMLButtonElement>('entrar').disabled = false;
}).catch(() => avisar('No se pudo cargar el juego.'));
