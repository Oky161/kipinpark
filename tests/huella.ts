// Red de seguridad: resume partidas enteras en un número. Si la física, la foto o los sonidos cambian en algo, la huella cambia.
import fs from 'fs';
import path from 'path';
import { escuchar } from '../game/src/cliente/sonido/oido';
import type { Foto, Mundo, Nivel } from '../game/src/sim/mundo';

const archivo = path.join(__dirname, '../../tests/huellas.json');
const guardadas: Record<string, string> = fs.existsSync(archivo) ? JSON.parse(fs.readFileSync(archivo, 'utf8')) : {};
const nuevas: Record<string, string> = {};

const real = new Float64Array(1), bits = new Uint32Array(real.buffer);
const palabras = new Map<string, number>();
/** Un número por texto, siempre el mismo. */
const palabra = (s: string): number => {
  let h = palabras.get(s);
  if (h === undefined) {
    h = 7;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
    palabras.set(s, h);
  }
  return h;
};

export class Huella {
  private a = 0x811c9dc5;
  private b = 0x1b873593;
  private antes: Foto | null = null;

  private mezclar(n: number): void {
    this.a = Math.imul(this.a ^ n, 0x01000193);
    this.a ^= this.a >>> 15;
    this.b = Math.imul(this.b ^ n, 0x5bd1e995);
    this.b ^= this.b >>> 13;
  }

  /** Suma cualquier dato. Los campos en `null` no cuentan: agregar una pieza que el nivel no usa no cambia su huella. */
  sumar(v: unknown): void {
    // Con + 0, el cero negativo cuenta como cero: por la red viajan iguales.
    if (typeof v === 'number') { real[0] = v + 0; this.mezclar(bits[0]); this.mezclar(bits[1]); }
    else if (typeof v === 'string') this.mezclar(palabra(v));
    else if (typeof v !== 'object' || !v) this.mezclar(v === true ? 1 : v === false ? 2 : 3);
    else if (Array.isArray(v)) { this.mezclar(v.length); for (const x of v) this.sumar(x); }
    else for (const k in v) {
      const x = (v as Record<string, unknown>)[k];
      if (x !== null) { this.mezclar(palabra(k)); this.sumar(x); }
    }
  }

  /** Un paso de la partida: la foto, la cámara y lo que suena. */
  mirar(m: Mundo): void {
    const f = m.foto();
    // El oído recuerda cómo venía cada uno: se arranca siempre con todos quietos en el piso.
    if (!this.antes) { const quietos = { ...f, js: f.js.map((j) => ({ ...j, piso: true })) }; escuchar(quietos, quietos, false, () => true); }
    this.sumar(f);
    this.sumar(m.camara());
    this.sumar(escuchar(this.antes ?? f, f, !!m.reglas.vuelo, () => true));
    this.antes = f;
  }

  fin(): string { return (this.a >>> 0).toString(16).padStart(8, '0') + (this.b >>> 0).toString(16).padStart(8, '0'); }
}

/** Compara con la guardada. Si no hay, es algo nuevo: se agrega con `npm test -- --anotar`, que nunca pisa las que ya están. */
export function comprobar(nombre: string, h: Huella): void {
  const v = h.fin(), g = guardadas[nombre];
  if (g === undefined) nuevas[nombre] = v;
  else if (g !== v) throw new Error(`cambió la huella "${nombre}": ${g} -> ${v}`);
}

/** Anota las que faltan, si se pidió. Devuelve cuántas quedaron sin anotar. */
export function anotar(si: boolean): number {
  const faltan = Object.keys(nuevas);
  if (!si || !faltan.length) return faltan.length;
  const todas = { ...guardadas, ...nuevas };
  fs.writeFileSync(archivo, `${JSON.stringify(Object.fromEntries(Object.keys(todas).sort().map((k) => [k, todas[k]])), null, 2)}\n`);
  return 0;
}

/** Niveles rotos de a un cambio, siempre los mismos: sin un campo, con un valor raro, con otra regla o con el mapa tocado. */
export function* rotos(n: Nivel, cuantos: number): Generator<Nivel> {
  let azar = palabra(n.id) >>> 0;
  const sorteo = (k: number) => { azar = (Math.imul(azar, 1664525) + 1013904223) >>> 0; return (azar >>> 8) % k; };
  const raros = [undefined, 0, -1, 9, 0.5, 'zzz', 'todos', true];
  const reglas = { cuerda: 3, tiempo: 20, relojes: 20, semaforo: { verde: 2, rojo: 0 }, oscuro: 4, gravedad: 0.5, niebla: 1, compartido: true,
    reaparecer: true, camara: { avance: 2 }, mano: 3, energia: 5,
    turnos: { de: 1, segundos: 2 }, escondido: true, vuelo: true, oleada: { tipo: 'columnas', cada: 2, vel: 1 }, duelo: 'territorio',
      pelotas: 'todos', encastre: { cada: 1, meta: 3 }, girar: 'todos', nada: 1 };
  const sueltos = [{ tipo: 'vehiculo' }, { tipo: 'ladrillo', golpes: 4 }, { tipo: 'ascensor', carga: 1, sube: 2 }, { tipo: 'rampa', dir: 'der' },
    { tipo: 'semilla', dueno: 1 }, { tipo: 'gravedad', fuerza: -1 },
    { tipo: 'plataforma', dx: 2 }, { tipo: 'poder', da: 'techo' }, { tipo: 'grieta' }, { tipo: 'diana', canal: 'q', pide: 'doble' },
      { tipo: 'tamano', a: 'enorme' }, { tipo: 'canon', dir: 'izq', cada: 0 }, { tipo: 'compuerta', canal: 'nadie' }];
  const signos = '#<>.PLG^S~*%!$&?)(@_=-w';
  for (let i = 0; i < cuantos; i++) {
    const c: any = JSON.parse(JSON.stringify(n)), objetos = Object.values(c.objetos) as any[], que = sorteo(6);
    if (que === 0 && objetos.length) {
      const o = objetos[sorteo(objetos.length)], ks = Object.keys(o);
      o[ks[sorteo(ks.length)]] = raros[sorteo(raros.length)];
    } else if (que === 1) {
      const ks = Object.keys(reglas), k = ks[sorteo(ks.length)];
      c.reglas = { ...c.reglas, [k]: (reglas as any)[k] };
    } else if (que === 2 && c.reglas) {
      const ks = Object.keys(c.reglas);
      c.reglas[ks[sorteo(ks.length)]] = raros[1 + sorteo(raros.length - 1)];
    } else if (que === 4) {
      if (sorteo(2)) c.modo = c.modo ? undefined : 'sinfin'; else c.mapa[sorteo(c.mapa.length)] += '.';
    } else if (que === 5) {
      // Una pieza más, a veces con un símbolo reservado, en un rincón del mapa.
      const letra = 'wwwY!'[sorteo(5)], o = sueltos[sorteo(sueltos.length)], [w, h] = o.tipo === 'vehiculo' ? [3, 2] : [1 + sorteo(2), 1],
        f = sorteo(c.mapa.length - h), k = sorteo(c.mapa[f].length - w);
      c.objetos[letra] = o;
      for (let y = f; y < f + h; y++) c.mapa[y] = c.mapa[y].slice(0, k) + letra.repeat(w) + c.mapa[y].slice(k + w);
    } else {
      const f = sorteo(c.mapa.length), k = sorteo(c.mapa[f].length), letras = signos + Object.keys(c.objetos).join('');
      c.mapa[f] = c.mapa[f].slice(0, k) + letras[sorteo(letras.length)] + c.mapa[f].slice(k + 1);
    }
    yield c;
  }
}
