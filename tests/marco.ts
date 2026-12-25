// Lo que usan todas las pruebas: cuáles corren, cómo se anotan las fallas y cómo se hace andar una partida.
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { escuchar } from '../game/src/cliente/sonido/oido';
import { leerPaquete } from '../game/src/red/sala';
import { Jugador, Mundo, Nivel, SALTAR, validar as validarNivel } from '../game/src/sim/mundo';
import type { Bot } from './bots';
import { Huella, anotar, comprobar } from './huella';

/** Todos los niveles, por nombre de archivo. */
const { APARTE, leerNiveles } = require('../game/niveles') as { APARTE: string[]; leerNiveles(dir: string): Nivel[] };
const carpeta = path.join(__dirname, '../../levels');
export const niveles: Nivel[] = fs.readdirSync(carpeta).filter((f) => f.endsWith('.json') && !APARTE.includes(f)).sort()
  .map((f) => ({ id: f, ...JSON.parse(fs.readFileSync(path.join(carpeta, f), 'utf8')) }));
/** Los mismos en el orden del juego, como los arma la compilación. */
export const enOrden = (): Nivel[] => leerNiveles(carpeta);
export const modo = (id: string, n: number, azar = 7) =>
  new Mundo(niveles.find((x) => x.id.startsWith(id))!, Array.from({ length: n }, (_, i) => i + 1), azar);

// `npm test -- 44-botas` corre solo lo que tenga ese texto; `--parte=2/4`, la segunda de cuatro partes, para correrlas a la vez.
const pedidos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const opcion = (nombre: string) => process.argv.find((a) => a.startsWith(`--${nombre}=`))?.slice(nombre.length + 3);
const [parte, partes] = (opcion('parte') ?? '1/1').split('/').map(Number);
// Para `tools/pruebas.js`: `--listar=archivo` anota los nombres sin correr nada; `--reparto=archivo` trae la parte de cada una, en ese
// orden, y al terminar se anota al lado cuáles corrieron y cuánto tardó cada una.
const listar = opcion('listar'), reparto = opcion('reparto');
const deQuien: number[] | null = reparto ? JSON.parse(fs.readFileSync(reparto, 'utf8')) : null;
const nombres: string[] = [], tardaron: [number, number][] = [];
let fallas = 0, van = 0, anotados = new Huella();
const toca = (nombre: string): boolean => {
  if (pedidos.length && !pedidos.some((p) => nombre.includes(p))) return false;
  const i = van++;
  if (listar) { nombres.push(nombre); return false; }
  return (deQuien ? deQuien[i] : i % partes + 1) === parte;
};
/** Empieza a contar; lo que devuelve anota cuánto tardó la última prueba que tocó. */
const reloj = () => { const i = van - 1, antes = Date.now(); return () => { tardaron.push([i, Date.now() - antes]); }; };
const falla = (nombre: string, e: unknown) => { fallas++; console.log(`FALLA  ${nombre}: ${(e as Error).message}`); };

export function prueba(nombre: string, f: () => string | void): void {
  if (!toca(nombre)) return;
  anotados = new Huella();
  const listo = reloj();
  try {
    const dice = f() ?? '';
    if (nombre.startsWith('validar ')) comprobar(nombre, anotados);
    console.log(`ok     ${nombre} ${dice}`);
  } catch (e) { falla(nombre, e); }
  listo();
}
/** Lo que se revisa en las pruebas de `validar` queda también en una huella. */
export const validar = (n: Nivel): string[] => { const e = validarNivel(n); anotados.sumar(e); return e; };

/** Una prueba que espera a la red. */
export async function pruebaConRed(nombre: string, f: () => Promise<void>): Promise<void> {
  if (!toca(nombre)) return;
  const listo = reloj(), limite = new Promise<void>((_r, no) => setTimeout(() => no(new Error('tardó demasiado')), 10000).unref());
  try { await Promise.race([f(), limite]); console.log(`ok     ${nombre}`); } catch (e) { falla(nombre, e); }
  listo();
}

export function terminar(): void {
  if (listar) { fs.writeFileSync(listar, JSON.stringify(nombres)); process.exit(0); }
  if (reparto) fs.writeFileSync(`${reparto}.${parte}`, JSON.stringify(tardaron));
  const faltan = anotar(process.argv.includes('--anotar'));
  if (faltan) console.log(`${faltan} huellas sin anotar: npm test -- --anotar`);
  if (!van) { fallas++; console.log('Ninguna prueba con ese nombre.'); }
  if (fallas) console.log(`${fallas} fallas`);
  process.exit(fallas ? 1 : 0);
}

/** Lo que ve un invitado: la foto tiene que sobrevivir el viaje por la red en cualquier momento de la partida. */
export const viaja = (m: Mundo) => assert(leerPaquete(JSON.parse(JSON.stringify({ k: 'foto', f: m.foto() })), 5), `foto inválida en el tick ${m.tick}`);

/** Los bots aprietan saltar de a toques: acá lo mantienen mientras suben, para el salto entero. */
const sostiene = (j: Jugador) => (j.salto && j.vy * j.s < 0 ? SALTAR : 0);
export const correr = (m: Mundo, ticks: number, bot: Bot) => {
  if (m.tick % 40 === 0) viaja(m);
  for (let t = 0; t < ticks; t++) m.paso(new Map(m.mandos.length
    ? m.mandos.map(({ id }) => [id, bot(m, m.jugadores[0], 0) | sostiene(m.jugadores[0])])
    : m.jugadores.map((j, i) => [j.id, bot(m, j, i) | sostiene(j)])));
};
/** Lo que se escucha durante esos pasos. */
export const oir = (m: Mundo, ticks: number, bot: Bot): string[] => {
  const s: string[] = [];
  let a = m.foto();
  for (let t = 0; t < ticks; t++) { correr(m, 1, bot); const b = m.foto(); s.push(...escuchar(a, b, !!m.reglas.vuelo, () => true)); a = b; }
  return s;
};
