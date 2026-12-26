import './guardado';
import type { Nivel } from '../sim/mundo';
import * as directo from '../red/p2p';
import * as tunel from '../red/tunel';
import { VERSION, VERSION_PUBLICA } from '../red/version';
import { cargarFuente } from './dibujo/fuente';
import { prepararChangelog } from './pantallas/changelog';
import { $, alTocar, avisar, mostrar } from './pantallas/comun';
import { cerrarEnSala, prepararConfiguracion } from './pantallas/configuracion';
import { anotar } from './logros/guardado';
import { actualizar, prepararInicio, revisarCodigo, ver } from './pantallas/inicio';
import { brincar, paisaje, parpadear, pintarTitulo, vestir } from './pantallas/interfaz';
import { mostrarFoto, mostrarGente, mostrarGesto, mostrarNivel, mostrarPausa, prepararJuego } from './pantallas/juego';
import { prepararLogros } from './pantallas/logros';
import { elegirElDeAntes, elegirSiguiente, prepararNiveles } from './pantallas/niveles';
import { dejarCuenta } from './pantallas/premio';
import { cerrarRueda, prepararRueda } from './pantallas/rueda';
import { pintarPortada, pintarSala, prepararSala } from './pantallas/sala';
import { cargar, cortar, escucharPartida, salir, teclear } from './partida';
import { sonar } from './sonido/sonidos';
import { escuchar } from './teclas';
import { alCambiarTema, marcarTema } from './tema';

escucharPartida({
  entro() { elegirSiguiente(); avisar(''); mostrar('sala'); },
  sala(s) { mostrarGente(s); pintarSala(s); },
  nivel(n) { cerrarEnSala(); mostrarNivel(n); },
  foto: mostrarFoto,
  gesto: mostrarGesto,
  pausa(de) { cerrarRueda(); mostrarPausa(de); },
  espera(n) { if (n >= 0) elegirElDeAntes(n); mostrar('sala'); dejarCuenta(); },
  fin(motivo) { cerrarEnSala(); dejarCuenta(); avisar(motivo); pintarPortada(); mostrar('inicio'); },
});
escuchar(teclear);
addEventListener('pagehide', () => { dejarCuenta(); cortar(); });
document.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('button')) sonar('clic'); }, true);
// En la sala y en la pausa.
for (const id of ['salir', 'menu']) alTocar(id, () => { salir(''); ver('principal'); });

void cargarFuente();
marcarTema();
vestir();
alCambiarTema(() => { vestir(); pintarTitulo($<HTMLCanvasElement>('logo')); });
paisaje($<HTMLCanvasElement>('paisaje'));
// Antes que el juego: con la rueda abierta, Escape la cierra y no pausa.
prepararRueda();
prepararJuego();
prepararInicio();
prepararConfiguracion();
prepararChangelog();
prepararLogros();
prepararNiveles();
prepararSala();
pintarPortada();
brincar($('gente'));
parpadear($('gente'));
mostrar('inicio');

const traer = (f: string) => fetch(`${f}?v=${VERSION}`).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
void actualizar();
Promise.all([traer('niveles.json'), traer('modo.json')]).then(([n, m]: [Nivel[], { modo: string }]) => {
  const porTunel = m.modo === 'tunel';
  $('modo').textContent = `Versión ${VERSION_PUBLICA}${porTunel ? ' · modo túnel (pruebas)' : ''}`;
  cargar(n, porTunel ? tunel : directo);
  // Lo ganado antes de que existieran los logros, o en otra versión, cuenta sin avisar.
  anotar(n);
  elegirSiguiente();
  $<HTMLButtonElement>('crear').disabled = false;
  revisarCodigo();
}).catch(() => avisar('No se pudo cargar el juego.'));
