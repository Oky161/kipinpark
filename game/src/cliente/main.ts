import './guardado';
import type { Nivel } from '../sim/mundo';
import * as directo from '../red/p2p';
import * as tunel from '../red/tunel';
import { VERSION, VERSION_PUBLICA } from '../red/version';
import { cargarFuente } from './dibujo/fuente';
import { prepararChangelog } from './pantallas/changelog';
import { $, avisar, mostrar } from './pantallas/comun';
import { prepararConfiguracion } from './pantallas/configuracion';
import { actualizar, prepararInicio, revisarCodigo, ver } from './pantallas/inicio';
import { brincar, paisaje, vestir } from './pantallas/interfaz';
import { mostrarFoto, mostrarGente, mostrarNivel, mostrarPausa, prepararJuego } from './pantallas/juego';
import { elegirDespuesDe, elegirSiguiente, prepararNiveles } from './pantallas/niveles';
import { pintarPortada, pintarSala, prepararSala } from './pantallas/sala';
import { cargar, cortar, escucharPartida, salir, teclear } from './partida';
import { sonar } from './sonido/sonidos';
import { escuchar } from './teclas';

escucharPartida({
  entro() { elegirSiguiente(); avisar(''); mostrar('sala'); },
  sala(s) { mostrarGente(s); pintarSala(s); },
  nivel: mostrarNivel,
  foto: mostrarFoto,
  pausa: mostrarPausa,
  espera(n) { if (n >= 0) elegirDespuesDe(n); mostrar('sala'); },
  fin(motivo) { avisar(motivo); pintarPortada(); mostrar('inicio'); },
});
escuchar(teclear);
addEventListener('pagehide', cortar);
document.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('button')) sonar('clic'); }, true);
$('salir').onclick = () => { salir(''); ver('principal'); };

void cargarFuente();
vestir();
paisaje($<HTMLCanvasElement>('paisaje'));
prepararJuego();
prepararInicio();
prepararConfiguracion();
prepararChangelog();
prepararNiveles();
prepararSala();
pintarPortada();
brincar($('gente'));
mostrar('inicio');

const traer = (f: string) => fetch(`${f}?v=${VERSION}`).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
void actualizar();
Promise.all([traer('niveles.json'), traer('modo.json')]).then(([n, m]: [Nivel[], { modo: string }]) => {
  const porTunel = m.modo === 'tunel';
  $('modo').textContent = `Versión ${VERSION_PUBLICA}${porTunel ? ' · modo túnel (pruebas)' : ''}`;
  cargar(n, porTunel ? tunel : directo);
  elegirSiguiente();
  $<HTMLButtonElement>('crear').disabled = false;
  revisarCodigo();
}).catch(() => avisar('No se pudo cargar el juego.'));
