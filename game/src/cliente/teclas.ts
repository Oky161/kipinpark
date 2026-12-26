import { ACCIONES, asignar } from './asignacion';

const CLAVE = 'tukipark.teclas';
const leer = (): unknown => { try { return JSON.parse(localStorage.getItem(CLAVE) ?? '{}'); } catch { return {}; } };
const mapa = asignar(leer());

let bits = 0;
let alCambiar: (b: number) => void = () => {};
let esperando: ((code: string) => void) | null = null;
const poner = (b: number) => { if (b !== bits) { bits = b; alCambiar(b); } };

export const nombreTecla = (id: string) => mapa[id].replace(/^(Key|Digit)/, '')
  .replace('Space', 'Espacio').replace('ArrowLeft', '←').replace('ArrowRight', '→').replace('ArrowUp', '↑').replace('ArrowDown', '↓');
/** ¿Es la tecla de esa acción? */
export const esTecla = (id: string, code: string) => mapa[id] === code;
export const escuchar = (f: (b: number) => void) => { alCambiar = f; };

/** La próxima tecla queda asignada; si ya la usaba otra acción, se intercambian. */
export function reasignar(id: string, listo: () => void): void {
  esperando = (code) => {
    if (code !== 'Escape') {
      const otra = Object.keys(mapa).find((k) => mapa[k] === code);
      if (otra) mapa[otra] = mapa[id];
      mapa[id] = code;
      localStorage.setItem(CLAVE, JSON.stringify(mapa));
    }
    listo();
  };
}

/** Deja de esperar una tecla, sin cambiar nada. */
export function noReasignar(): void { esperando = null; }

const bitDe = (code: string) => ACCIONES.find((a) => mapa[a.id] === code)?.bit ?? 0;
addEventListener('keydown', (e) => {
  if (esperando) { e.preventDefault(); const f = esperando; esperando = null; f(e.code); return; }
  // Con un cartel abierto las teclas son para recorrerlo.
  if (e.target instanceof HTMLInputElement || document.querySelector('dialog[open]')) return;
  const b = bitDe(e.code);
  if (b) { e.preventDefault(); poner(bits | b); }
});
addEventListener('keyup', (e) => poner(bits & ~bitDe(e.code)));
addEventListener('blur', () => poner(0));
