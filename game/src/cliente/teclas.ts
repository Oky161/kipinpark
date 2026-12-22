import { IZQ, DER, SALTAR, ENTRAR } from '../sim/mundo';

export const ACCIONES = [
  { id: 'izquierda', nombre: 'izquierda', bit: IZQ, base: 'KeyA' },
  { id: 'derecha', nombre: 'derecha', bit: DER, base: 'KeyD' },
  { id: 'saltar', nombre: 'saltar', bit: SALTAR, base: 'Space' },
  { id: 'entrar', nombre: 'interactuar', bit: ENTRAR, base: 'KeyW' },
] as const;

const CLAVE = 'tukipark.teclas';
const mapa: Record<string, string> = Object.fromEntries(ACCIONES.map((a) => [a.id, a.base]));
try { Object.assign(mapa, JSON.parse(localStorage.getItem(CLAVE) ?? '{}')); } catch { /* quedan las de fábrica */ }

let bits = 0;
let alCambiar: (b: number) => void = () => {};
let esperando: ((code: string) => void) | null = null;
const poner = (b: number) => { if (b !== bits) { bits = b; alCambiar(b); } };

export const teclaDe = (id: string) => mapa[id];
export const nombreTecla = (id: string) => mapa[id].replace(/^(Key|Digit)/, '')
  .replace('Space', 'Espacio').replace('ArrowLeft', '←').replace('ArrowRight', '→').replace('ArrowUp', '↑').replace('ArrowDown', '↓');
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
  if (e.target instanceof HTMLInputElement) return;
  const b = bitDe(e.code);
  if (b) { e.preventDefault(); poner(bits | b); }
});
addEventListener('keyup', (e) => poner(bits & ~bitDe(e.code)));
addEventListener('blur', () => poner(0));
