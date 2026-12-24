// El inicio: apodo, crear una sala o entrar con un código. También mantiene al día el juego.
import { LARGO_CODIGO, codigoPegado, limpiarCodigo } from '../../red/sala';
import { VERSION } from '../../red/version';
import { conectado, crearSala, entrarASala, losNiveles } from '../partida';
import { $, avisar } from './comun';
import { escala, pintarTitulo } from './interfaz';

const nombre = $<HTMLInputElement>('nombre');
const codigo = $<HTMLInputElement>('entrada');

/** Deja en el campo solo el código, sin mover el cursor, y habilita Entrar cuando está completo. */
export function revisarCodigo(): void {
  const c = limpiarCodigo(codigo.value);
  if (c !== codigo.value) {
    const cursor = limpiarCodigo(codigo.value.slice(0, codigo.selectionStart ?? undefined)).length;
    codigo.value = c;
    codigo.setSelectionRange(cursor, cursor);
  }
  $<HTMLButtonElement>('entrar').disabled = !losNiveles().length || c.length < LARGO_CODIGO;
}
/** Pegar reemplaza todo el código; si lo pegado no es uno, avisa y no toca el campo. */
function pegar(texto: string): void {
  const c = codigoPegado(texto);
  avisar(c ? '' : 'Código inválido');
  if (!c) return;
  codigo.value = c;
  revisarCodigo();
}
async function pegarDelPortapapeles(): Promise<void> {
  let texto: string;
  // Leer el portapapeles pide permiso, y no existe fuera de localhost o https.
  try { texto = await navigator.clipboard.readText(); } catch { codigo.focus(); avisar('El navegador no deja leerlo: pegalo en el campo'); return; }
  pegar(texto);
}
/** Olvida el código, también el que vino en el link, para que no reaparezca al recargar. */
function borrarCodigo(): void {
  codigo.value = '';
  revisarCodigo();
  const u = new URL(location.href);
  u.searchParams.delete('sala');
  history.replaceState(null, '', u.href);
}

/** Pantallas del inicio: la principal, la del código y la configuración. */
export function ver(vista: string): void {
  $('inicio').dataset.vista = vista;
  avisar('');
  if (vista === 'codigo') codigo.focus(); else { borrarCodigo(); $('rotulo-codigo').textContent = 'Código de la sala'; }
}

/** Si hay una versión más nueva publicada, recarga la página con ella. Devuelve si está recargando. */
export async function actualizar(): Promise<boolean> {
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

/** ¿Ya se le preguntó el nombre? Al segundo intento sin escribirlo entra igual, con uno al azar. */
let preguntado = false;
/** Antes de entrar a la sala de otro: sin nombre, se lo pide. */
function faltaNombre(): boolean {
  if (nombre.value.trim() || preguntado) return false;
  preguntado = true;
  nombre.focus();
  avisar('¿Cómo te llamás? Escribí tu nombre, o tocá Entrar de nuevo para uno al azar');
  return true;
}

let ocupado = false;
/** Conecta con la última versión, aunque la pestaña lleve horas abierta. */
async function alDia(conectar: (nombre: string) => void): Promise<void> {
  const apodo = nombre.value;
  localStorage.setItem('tukipark.nombre', apodo);
  if (ocupado || conectado()) return;
  ocupado = true;
  avisar('Conectando…');
  if (!(await actualizar())) conectar(apodo);
  ocupado = false;
}

/** El título, lo más grande que entre en un número entero de píxeles. */
function prepararTitulo(): void {
  const logo = $<HTMLCanvasElement>('logo');
  pintarTitulo(logo);
  const medir = () => {
    const ancho = innerWidth / escala(), alto = innerHeight / escala();
    const k = Math.min(7, Math.floor(ancho * 0.9 / logo.width), Math.floor(alto * 0.18 / logo.height));
    logo.style.width = `${logo.width * Math.max(3, k)}px`;
  };
  addEventListener('resize', medir);
  medir();
}

export function prepararInicio(): void {
  prepararTitulo();
  nombre.value = localStorage.getItem('tukipark.nombre') ?? '';
  codigo.value = new URLSearchParams(location.search).get('sala') ?? '';
  codigo.oninput = (e) => { avisar(''); if (!(e as InputEvent).isComposing) revisarCodigo(); };
  codigo.addEventListener('compositionend', revisarCodigo);
  codigo.onpaste = (e) => { e.preventDefault(); pegar(e.clipboardData?.getData('text') ?? ''); };
  $('pegar').onclick = pegarDelPortapapeles;
  document.querySelectorAll<HTMLElement>('[data-ir]').forEach((b) => { b.onclick = () => ver(b.dataset.ir!); });
  $('crear').onclick = () => void alDia(crearSala);
  $('unirse').onsubmit = (e) => {
    e.preventDefault();
    const c = limpiarCodigo(codigo.value);
    if (c.length === LARGO_CODIGO && !faltaNombre()) void alDia((n) => entrarASala(c, n));
  };
  revisarCodigo();
  if (!codigo.value) return;
  // Llegó por un link: lo único que falta es saber quién es.
  $('rotulo-codigo').textContent = 'Te invitaron a esta sala';
  ver('codigo');
  if (!nombre.value.trim()) { nombre.focus(); avisar('¿Cómo te llamás? Escribí tu nombre y entrá'); preguntado = true; }
}
