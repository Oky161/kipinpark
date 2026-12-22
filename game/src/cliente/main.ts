import Phaser from 'phaser';
import { Nivel } from '../sim/mundo';
import { Host, Paquete } from '../red/host';
import { Escena, VISTA } from './escena';
import { COLORES } from './sprites';
import { ACCIONES, escuchar, nombreTecla, reasignar } from './teclas';

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
interface Sala { codigo: string; yo: number; host: number; gente: { id: number; nombre: string }[] }

let niveles: Nivel[] = [];
let sala: Sala | null = null;
let host: Host | null = null;
let ws: WebSocket | null = null;
let nivelActual = -1;

const escena = new Escena();
new Phaser.Game({
  type: Phaser.AUTO, parent: 'lienzo', width: VISTA.w, height: VISTA.h, pixelArt: true, scene: escena, banner: false,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, audio: { noAudio: true }, input: { keyboard: false },
});

const mostrar = (p: 'inicio' | 'sala' | 'juego') => { document.body.dataset.pantalla = p; };
const avisar = (s: string) => { $('aviso').textContent = s; };
const enviar = (m: unknown) => { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); };
const soyHost = () => !!sala && sala.host === sala.yo;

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
    const ultimo = nivelActual === niveles.length - 1;
    $('cartel').textContent = p.f.fase === 'victoria' ? (ultimo ? '¡Campaña completa!' : '¡Nivel superado!') : p.f.fase === 'derrota' ? '¡Ay! De nuevo…' : '';
  }
}

function pintarSala(): void {
  if (!sala) return;
  $('codigo').textContent = sala.codigo;
  $('gente').replaceChildren(...sala.gente.map((g) => {
    const li = document.createElement('li');
    li.textContent = g.nombre + (g.id === sala!.host ? ' (host)' : '') + (g.id === sala!.yo ? ' · vos' : '');
    li.style.setProperty('--color', `#${COLORES[(g.id - 1) % COLORES.length].toString(16).padStart(6, '0')}`);
    return li;
  }));
  document.body.classList.toggle('host', soyHost());
  $<HTMLButtonElement>('empezar').disabled = sala.gente.length < 2;
  $('espera').textContent = sala.gente.length < 2 ? 'Hace falta al menos otro jugador.' : soyHost() ? '' : 'Esperando a que el host empiece…';
}

function cerrar(motivo: string): void {
  host?.cerrar(); host = null; sala = null; nivelActual = -1;
  const viejo = ws; ws = null; viejo?.close();
  avisar(motivo);
  mostrar('inicio');
}

function conectar(primero: object): void {
  if (ws) return;
  avisar('Conectando…');
  const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
  s.onopen = () => enviar(primero);
  s.onclose = () => { if (ws === s) cerrar('Se cortó la conexión.'); };
  s.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'error' || m.t === 'fin') return cerrar(m.motivo);
    if (m.t === 'host') return aplicar(m.d);
    if (m.t === 'teclas') return host?.tecla(m.id, m.b);
    if (m.t !== 'sala') return;
    const nueva = !sala;
    sala = m as Sala;
    if (nueva) { avisar(''); mostrar('sala'); }
    if (soyHost()) {
      host ??= new Host(niveles, (p) => { aplicar(p); enviar({ t: 'host', d: p }); });
      host.gente(sala.gente.map((g) => g.id));
    }
    pintarSala();
  };
}

escuchar((b) => {
  if (!sala) return;
  if (host) host.tecla(sala.yo, b); else enviar({ t: 'teclas', b });
});

function pintarTeclas(): void {
  $('teclas').replaceChildren(...ACCIONES.map((a) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${a.id}: ${nombreTecla(a.id)}`;
    b.onclick = () => { b.textContent = `${a.id}: apretá una tecla`; b.blur(); reasignar(a.id, pintarTeclas); };
    return b;
  }));
}

const nombre = $<HTMLInputElement>('nombre');
const codigo = $<HTMLInputElement>('entrada');
nombre.value = localStorage.getItem('kipinpark.nombre') ?? '';
codigo.value = new URLSearchParams(location.search).get('sala') ?? '';
const yo = () => { localStorage.setItem('kipinpark.nombre', nombre.value); return nombre.value; };
$('crear').onclick = () => conectar({ t: 'crear', nombre: yo() });
$('unirse').onsubmit = (e) => {
  e.preventDefault();
  if (codigo.value.trim()) conectar({ t: 'entrar', codigo: codigo.value.trim(), nombre: yo() });
};
$('empezar').onclick = (e) => { (e.target as HTMLElement).blur(); host?.empezar(Number($<HTMLSelectElement>('nivel').value)); };
$('reiniciar').onclick = (e) => { (e.target as HTMLElement).blur(); host?.reiniciar(); };
$('volver').onclick = () => host?.esperar();
$('salir').onclick = () => cerrar('');
$('copiar').onclick = async () => {
  const link = `${location.origin}/?sala=${sala?.codigo}`;
  // El portapapeles solo existe en localhost o https.
  try { await navigator.clipboard.writeText(link); $('link').textContent = 'Link copiado'; } catch { $('link').textContent = link; }
};

pintarTeclas();
mostrar('inicio');
fetch('niveles.json').then((r) => r.json()).then((n: Nivel[]) => {
  niveles = n;
  $('nivel').replaceChildren(...n.map((x, i) => new Option(`${i + 1}. ${x.nombre}`, String(i))));
  $<HTMLButtonElement>('crear').disabled = $<HTMLButtonElement>('entrar').disabled = false;
}).catch(() => avisar('No se pudieron cargar los niveles.'));
