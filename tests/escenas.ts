// Niveles mínimos para probar una pieza por vez.
import assert from 'assert';
import { DER, Mundo, Nivel, parte } from '../game/src/sim/mundo';
import type { Bot } from './bots';
import { correr } from './marco';

/** Nivel mínimo para probar una pieza. */
export const mini = (mapa: string[], objetos: Nivel['objetos'] = {}, reglas?: Nivel['reglas']): Nivel =>
  ({ id: 'x', nombre: '', pista: '', mapa, objetos, reglas });
export const pozo = ['...............LG', '.................', '.................', 'P....!...^..%....', '######.##########'];
export const rampa = (dir: 'izq' | 'der', largo: number, alto?: number): Nivel =>
  mini([...Array(8).fill('.'.repeat(30)), '...........................LG.', 'P.............i...............', '#'.repeat(30)],
  { i: { tipo: 'impulsor', dir, largo, alto } });
export const zona = (fuerza: number, canal?: string) => mini(['g.............g.LG', ...Array(5).fill('..................'), 'P.............b...',
  'g.............g...', '##################'].map((f, i) => (i === 6 ? '..................' : i === 7 ? 'gP............gb..' : f)),
  { g: { tipo: 'gravedad', fuerza, canal }, b: { tipo: 'boton', canal: 'a', requiere: 1, modo: 'mantener' } } as Nivel['objetos']);
// ---------- Habilidades ----------
/** Una habilidad en la columna 3 y piso liso de 30 casillas. */
export const conPoder = (da: string, mapa = ['..............................', '..............................', '..............................',
  '..............................', 'P..p......................L..G', '##############################'], mas: Nivel['objetos'] = {}) =>
  mini(mapa, { p: { tipo: 'poder', da: da as any }, ...mas });
// ---------- Vehículo ----------
export const pista = (largo = 60, cambia: (fila: string, f: number) => string = (x) => x) => {
  const aire = '.'.repeat(largo), base = [aire, aire, aire, aire, `P......VVV${'.'.repeat(largo - 14)}L.G.`, `.......VVV${'.'.repeat(largo - 10)}`,
    '#'.repeat(largo)];
  // La P y el portal van en la fila de abajo.
  base[5] = `P......VVV${'.'.repeat(largo - 14)}L.G.`; base[4] = `.......VVV${'.'.repeat(largo - 10)}`;
  return mini(base.map(cambia), { V: { tipo: 'vehiculo' } });
};
export const subidos = (n: number, nivel = pista()) => {
  const m = new Mundo(nivel, Array.from({ length: n }, (_, i) => i + 1));
  correr(m, 200, (_m, j) => (j.auto > 0 ? 0 : DER));
  assert(m.jugadores.every((j) => j.auto > 0), 'no subieron todos');
  return m;
};
/** Todos aprietan lo que toque de `que`. */
export const todosA = (que: number): Bot => (m, _j, i) => que & parte(i, m.jugadores.length);
export const pon = (s: string, k: number, que: string) => s.slice(0, k) + que + s.slice(k + que.length);
// ---------- Gravedad invertida ----------
export const aire = (k: number, n: number) => Array(n).fill('.'.repeat(k)) as string[];
/** Sala con techo a 6 casillas del suelo y una zona invertida entre las columnas 5 y 14. */
export const techo = (extra: Nivel['objetos'] = {}, cambia: (f: string, i: number) => string = (x) => x, reglas?: Nivel['reglas']) =>
  mini(['#'.repeat(24), '.....g........g.........', ...aire(24, 4), 'P....g........g.....LG..', '#'.repeat(24)].map(cambia),
  { g: { tipo: 'gravedad', fuerza: -1 }, ...extra }, reglas);
// ---------- Rampas ----------
/** Sube a la derecha `h` casillas, con meseta arriba. */
export const cuesta = (suave: boolean, o: Partial<{ resbala: boolean }> = {}, extra: Nivel['objetos'] = {},
  cambia: (f: string, i: number) => string = (x) => x, h = 3) => {
  const a = suave ? h * 2 : h, v = '.'.repeat(12), fila = `${v}${'R'.repeat(a)}${'#'.repeat(16)}`;
  return mini(Array.from({ length: 9 }, (_, i) => cambia(i === 8 ? '#'.repeat(28 + a) : i === 7 ? pon(fila, 0, 'P') : i >= 8 - h ? fila : i === 7 - h
    ? pon('.'.repeat(28 + a), 22 + a, 'L.G') : '.'.repeat(28 + a), i)), { R: { tipo: 'rampa', dir: 'der', ...o }, ...extra });
};
export const tablero = (encastre: { cada: number; meta?: number }): Nivel =>
  ({ ...mini([...Array(12).fill('.'.repeat(24)), '#'.repeat(24)], {}, { encastre }), ...(encastre.meta ? {} : { modo: 'sinfin' as const }) });
