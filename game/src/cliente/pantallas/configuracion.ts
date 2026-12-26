// Volumen, modo oscuro y teclas. Son los mismos controles en el inicio, en la sala y en la pausa: se mudan al cartel de cada una mientras se usan.
import { ponerVolumen, silenciar, sonar, suena, volumenActual } from '../sonido/sonidos';
import { ACCIONES } from '../asignacion';
import { noReasignar, nombreTecla, reasignar } from '../teclas';
import { alCambiarTema, oscuro, ponerOscuro } from '../tema';
import { $ } from './comun';
import { lienzoParlante } from './interfaz';

const volumen = $<HTMLInputElement>('volumen');

function pintarVolumen(): void {
  // El tramo lleno de la barra lo pinta el estilo con --v.
  volumen.style.setProperty('--v', String(Number(volumen.value) / 100));
  volumen.classList.toggle('callado', !suena());
  $('silenciar').replaceChildren(lienzoParlante(suena()));
  $('silenciar').setAttribute('aria-label', suena() ? 'Silenciar' : 'Activar el sonido');
}

function pintarOscuro(): void {
  $('oscuro').textContent = oscuro() ? 'Sí' : 'No';
  $('oscuro').setAttribute('aria-pressed', String(oscuro()));
}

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
/** Deja de esperar una tecla nueva. */
export function soltarTeclas(): void { noReasignar(); pintarTeclas(); }

const enCasa = () => document.querySelector('[data-de=config]')!.prepend($('ajustes'));
/** El cartel de la sala. */
const panel = $<HTMLDialogElement>('config-sala');
function abrirEnSala(): void {
  soltarTeclas();
  $('cerrar-config').before($('ajustes'));
  panel.showModal();
}
/** También cuando empieza el nivel o se corta la sala con el cartel abierto. */
export function cerrarEnSala(): void {
  if (!panel.contains($('ajustes'))) return;
  soltarTeclas();
  enCasa();
  panel.close();
}

/** Si está abierta en la pausa. */
export const ajustando = () => !$('en-ajustes').hidden;
export function ajustar(abrir: boolean): void {
  if (abrir === ajustando()) return;
  soltarTeclas();
  // Si la barra de volumen quedara marcada, se comería las teclas del juego.
  volumen.blur();
  $('en-ajustes').hidden = !abrir;
  $('en-pausa').hidden = abrir;
  $('pausado').textContent = abrir ? 'Configuración' : 'Pausa';
  if (abrir) $('en-ajustes').prepend($('ajustes')); else enCasa();
}

export function prepararConfiguracion(): void {
  $('ver-config').onclick = () => { $('ver-config').blur(); abrirEnSala(); };
  $('cerrar-config').onclick = cerrarEnSala;
  panel.onclose = cerrarEnSala;
  panel.onclick = (e) => { if (e.target === panel) cerrarEnSala(); };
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
  $('oscuro').onclick = () => { $('oscuro').blur(); ponerOscuro(!oscuro()); };
  alCambiarTema(() => { pintarOscuro(); pintarVolumen(); });
  pintarOscuro();
  pintarTeclas();
  pintarVolumen();
}
