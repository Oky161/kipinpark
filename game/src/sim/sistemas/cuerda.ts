// La cuerda que une a cada jugador con el siguiente (regla `cuerda`).
import { ALTO, T, VEL } from '../constantes';
import { cx, cy } from '../geometria';
import { DER, IZQ, SALTAR } from '../teclas';
import { libre } from './choques';
import { enCuadro } from './camara';
import { moverX, moverY, subir } from './movimiento';
import type { Mundo } from '../mundo';
import type { Jugador } from '../tipos';

/** Compañeros atados a `j`. */
function atados(w: Mundo, j: Jugador): Jugador[] {
  if (!w.reglas.cuerda) return [];
  const i = w.jugadores.indexOf(j);
  return [w.jugadores[i - 1], w.jugadores[i + 1]].filter((v) => v && !v.dentro && !v.muerto && !v.en);
}

/** ¿Moverse así estira la cuerda más de lo que da? */
function tensa(w: Mundo, j: Jugador, v: Jugador, dx: number, dy: number): boolean {
  const x = cx(j) - cx(v), y = cy(j) - cy(v), largo = w.reglas.cuerda! * T;
  const d = (x + dx) ** 2 + (y + dy) ** 2;
  return d > largo * largo && d > x * x + y * y;
}

/** ¿Está en el suelo, o cuelga de alguien que lo está? */
function firme(w: Mundo, v: Jugador, desde?: Jugador): boolean {
  return v.piso || atados(w, v).some((q) => q !== desde && q.y <= v.y && firme(w, q, v));
}

/** Con la cuerda tirante, `j` arrastra a su compañero: fácil en el aire, apenas si está parado, y nada si hace fuerza en contra. */
export function cuerdaDeja(w: Mundo, j: Jugador, dx: number, dy: number, vistos: Jugador[] = [j]): boolean {
  if (w.reglas.vuelo) return true;
  if (w.reglas.mece) return tiraDe(w, j, dx, dy, vistos);
  return atados(w, j).every((v) => {
    if (!tensa(w, j, v, dx, dy)) return true;
    if (vistos.includes(v)) return false;
    if (v.piso && (dy || w.teclas(v) & (dx > 0 ? IZQ : DER))) return false;
    if (vistos.length === 1 && w.tick % (v.piso ? 3 : v.cuelga ? 2 : 1)) return false;
    for (let i = 0; i < 3 && tensa(w, j, v, dx, dy); i++) if (!acercar(w, v, j, [...vistos, v])) break;
    return !tensa(w, j, v, dx, dy);
  });
}

/** Mueve a `v` un píxel hacia `j`: al que cuelga primero lo sube y después lo pasa por el borde. */
function acercar(w: Mundo, v: Jugador, j: Jugador, vistos: Jugador[]): boolean {
  const s = Math.sign(cx(j) - cx(v));
  const alto = () => j.y < v.y && !v.piso && cuerdaDeja(w, v, 0, -1, vistos) && subir(w, v);
  const lado = () => !!s && cuerdaDeja(w, v, s, 0, vistos) && moverX(w, v, s);
  return v.cuelga ? alto() || lado() : lado() || alto();
}

/** Al subir o caer con la cuerda tirante, se hamaca hacia quien lo sostiene. Devuelve si puede seguir. */
export function hamaca(w: Mundo, j: Jugador, dy: number): boolean {
  return atados(w, j).every((v) => {
    if (!firme(w, v, j)) return true;
    const s = Math.sign(cx(v) - cx(j));
    for (let i = 0; i < 3 && s && tensa(w, j, v, 0, dy); i++) if (!moverX(w, j, s)) break;
    return !tensa(w, j, v, 0, dy);
  });
}

/** Volando nadie tiene de dónde sostenerse: la cuerda es elástica y tira por igual de los dos. */
export function tironear(w: Mundo): void {
  if (!w.reglas.cuerda || !w.reglas.vuelo) return;
  const js = w.jugadores;
  for (let i = 1; i < js.length; i++) {
    const a = js[i - 1], b = js[i];
    if (!atados(w, a).includes(b) || a.dentro || a.muerto || a.en) continue;
    const dx = cx(b) - cx(a), dy = cy(b) - cy(a), d = Math.hypot(dx, dy), pasa = d - w.reglas.cuerda * T;
    if (pasa <= 0) continue;
    const fuerza = Math.min(0.31, pasa * 0.053) * dy / d, pasos = Math.round(Math.min(3, pasa / 5) * Math.abs(dx) / d), s = Math.sign(dx);
    a.vy += fuerza; b.vy -= fuerza;
    for (let k = 0; k < pasos; k++) {
      if (enCuadro(w, a, s)) moverX(w, a, s);
      if (enCuadro(w, b, -s)) moverX(w, b, -s);
    }
  }
}

// ---------- Con la regla `mece`: quien cuelga tiene peso, se balancea y sube parejo ----------

/** La soga elástica: a qué velocidad de caída empieza a estirarse y la máxima que cuenta; cuánto tira de vuelta por píxel, con uno colgado; cuánto conserva por paso, y cuánto se estira como mucho.
 * `arrastra`: a qué velocidad se llevan los colgados a quienes los sostienen, si son más; `suma`, cuánto más por cada uno de diferencia. `vence`: lo mismo cuando no son más, por lo que le toca a cada uno que sostiene. `envion`: cuánto más rápido llega por cada píxel más arriba que quien lo sostiene se haya tirado. */
const PESO = { desde: 1.4, tope: 2.6, tira: 0.045, sigue: 0.95, largo: 16, arrastra: 0.6, suma: 0.2, vence: 0.25, envion: 0.8 };
/** Cuánto se estira antes de frenar a quien tira, en píxeles; cuánto conserva el balanceo por paso; a qué parte de su velocidad anda quien sube a uno o arrastra a otro;
 * cuánto se impulsa por paso quien cuelga; cuánto arrima por paso al otro quien salta y cuánta soga más tiene; con qué envión pasa un filo el que suben; hasta qué alto y a qué velocidad trepa un filo; hasta qué velocidad lleva al pasarlo a quien suben, y cuánto salto saca cada uno que cuelga. */
const MECE = { estira: 1.5, sigue: 0.985, carga: 0.5, tope: 3, impulso: 0.03, arrima: 0.7, salto: 4, suelta: 1, filo: 20, trepa: 0.8, pasa: 1.4, pesa: 0.2 };

const fx = (j: Jugador) => cx(j) + j.restoX;
const fy = (j: Jugador) => cy(j) + (j.piso ? 0 : j.restoY);
const seOpone = (w: Mundo, v: Jugador, s: number) => (w.teclas(v) & (s > 0 ? IZQ : DER)) > 0;

/** A quien está en el aire lo acomoda `tensar`; acá se arrastra a los que están parados. */
function tiraDe(w: Mundo, j: Jugador, dx: number, dy: number, vistos: Jugador[]): boolean {
  return atados(w, j).every((v) => {
    if (!tensa(w, j, v, dx, dy)) return true;
    // Al que salta lo frena `tensar`, o le arrima al que está parado.
    if (!j.piso) return true;
    if (vistos.includes(v)) return false;
    if (!v.piso) return Math.hypot(fx(j) - fx(v), fy(j) - fy(v)) <= w.reglas.cuerda! * T + MECE.estira;
    if (dy || seOpone(w, v, dx)) return false;
    // Si ya viene caminando para este lado, no hace falta arrastrarlo: avanzaría dos veces en el mismo paso.
    if (w.teclas(v) & (dx > 0 ? DER : IZQ) && libre(w, v, dx, 0) && Math.hypot(cx(j) + dx - cx(v), cy(j) - cy(v)) <= w.reglas.cuerda! * T + MECE.estira) return true;
    for (let i = 0; i < 3 && tensa(w, j, v, dx, dy); i++) if (!acercar(w, v, j, [...vistos, v])) break;
    return !tensa(w, j, v, dx, dy);
  });
}

/** ¿Se deja arrastrar hacia `s`, con todos los que tenga atados atrás? */
function cede(w: Mundo, v: Jugador, s: number, desde: Jugador): boolean {
  if (seOpone(w, v, s) || !libre(w, v, s, 0)) return false;
  return atados(w, v).every((u) => u === desde || !u.piso || !tirante(w, v, u, s) || cede(w, u, s, v));
}
/** ¿Moverse hacia `s` tira de `v`? */
const tirante = (w: Mundo, j: Jugador, v: Jugador, s: number): boolean =>
  (cx(j) - cx(v)) * s > 0 && Math.hypot(cx(j) + s - cx(v), cy(j) - cy(v)) >= w.reglas.cuerda! * T - 0.5;

/** Con carga se camina más despacio, pero parejo. */
export function ritmo(w: Mundo, j: Jugador, s: number, desde?: Jugador): number {
  if (!w.reglas.mece) return 1;
  return Math.min(1, ...atados(w, j).filter((v) => v !== desde).map((v) => {
    // El peso se siente para los dos lados: así no cambia de velocidad con cada balanceo.
    if (v.cuelga && v.y > j.y) return MECE.carga;
    if (!v.piso || !tirante(w, j, v, s)) return 1;
    // Quien viene para el mismo lado no pesa, salvo que él también lleve a alguien.
    if (w.teclas(v) & (s > 0 ? DER : IZQ)) return ritmo(w, v, s, j);
    return cede(w, v, s, j) ? MECE.carga : 1;
  }));
}

/** Qué parte de su salto le queda a quien lleva gente colgada: cuantos más, menos. */
export function salto(w: Mundo, j: Jugador): number {
  if (!w.reglas.mece) return 1;
  const js = w.jugadores;
  let cuelgan = 0;
  for (const s of [-1, 1]) for (let k = js.indexOf(j) + s; js[k]?.cuelga && js[k].y > j.y && !js[k].muerto && !js[k].dentro; k += s) cuelgan++;
  return Math.max(0.35, 1 - MECE.pesa * cuelgan);
}

/** Corre a `j` esa fracción de píxel y guarda lo que sobra. Devuelve si algo lo frenó. */
function correrX(w: Mundo, j: Jugador, dx: number): boolean {
  j.restoX += dx;
  const s = Math.sign(j.restoX);
  for (; Math.abs(j.restoX) >= 1; j.restoX -= s) if (!enCuadro(w, j, s) || !moverX(w, j, s)) { j.restoX = 0; return true; }
  if (j.restoX && !libre(w, j, s, 0)) { j.restoX = 0; return true; }
  return false;
}
function correrY(w: Mundo, j: Jugador, dy: number): void {
  j.restoY += dy;
  for (; j.restoY <= -1; j.restoY++) if (!moverY(w, j, -1)) { j.restoY = 0; return; }
  for (; j.restoY >= 1; j.restoY--) { if (!libre(w, j, 0, 1)) { j.restoY = 0; return; } j.y++; }
}

/** El balanceo que trae quien está en el aire. */
export function mecer(w: Mundo, j: Jugador): void {
  if (j.piso) { j.trae = 0; j.apoyo = j.y + j.h; }
  if (!j.mece) return;
  // Lo frenó un filo: si la soga lo termina de subir, sigue con el envión que traía.
  if (j.piso) j.mece = 0; else if (correrX(w, j, j.mece)) { if (Math.abs(j.mece) > Math.abs(j.trae ?? 0)) j.trae = j.mece; j.mece = 0; }
}

/** Tirar de quien no cede: la soga se estira, frena de a poco y devuelve. `tira`: por píxel; `fuerza`: hasta cuántos píxeles la estira caminando; `sigue`: cuánto conserva por paso, y `largo`, lo máximo. */
const ELASTICA = { tira: 0.02, fuerza: 6, sigue: 0.9, largo: 14 };
/** Camina contra la soga tirante de alguien que aguanta. En el aire no tiene de dónde hacer fuerza, y la soga se lo lleva para atrás. Devuelve si ya lo movió. */
export function forcejear(w: Mundo, j: Jugador, s: number): boolean {
  if (!w.reglas.mece || j.cuelga) { j.tira = undefined; return false; }
  const largo = w.reglas.cuerda! * T;
  let vuelve = 0, empieza = false;
  for (const v of atados(w, j)) {
    const dx = fx(j) - fx(v), dy = fy(j) - fy(v), pasa = Math.hypot(dx, dy) - largo, lado = Math.sign(dx);
    if (!v.piso || Math.abs(dx) < Math.abs(dy) || pasa < -1.5) continue;
    if (s === lado && !cede(w, v, lado, j)) empieza = true;
    if (pasa > 0 && (j.tira !== undefined || s === lado)) vuelve -= lado * pasa * ELASTICA.tira;
  }
  if (j.tira === undefined && !empieza) return false;
  if (!empieza && !vuelve && (s || Math.abs(j.tira!) < 0.1)) { j.tira = undefined; return false; }
  const va = j.tira ?? s * VEL * 0.8;
  j.tira = (va + vuelve + (j.piso && empieza ? s * ELASTICA.tira * ELASTICA.fuerza : 0)) * ELASTICA.sigue;
  if (correrX(w, j, j.tira)) j.tira = 0;
  return true;
}

/** ¿Lo sostiene la soga? Colgado, o apretado por ella contra un filo; en ese caso, si va para el otro lado, camina y tira como cualquiera. */
export const sostenido = (w: Mundo, j: Jugador): boolean => {
  if (!w.reglas.mece || j.piso) return false;
  const e = w.teclas(j), s = (e & DER ? 1 : 0) - (e & IZQ ? 1 : 0);
  return j.cuelga || (!!j.izado && w.tick - j.izado < 4 && (!s || alcanzaFilo(w, j, s)));
};

/** Quien cuelga puede balancearse un poco, y treparse a un filo que le quede a mano: de un bloque o de otro jugador. */
export function agarrarse(w: Mundo, j: Jugador): void {
  const e = w.teclas(j), de = atados(w, j).find((v) => v.y <= j.y);
  j.andando = false;
  const s = (e & DER ? 1 : 0) - (e & IZQ ? 1 : 0) || (e & SALTAR && de ? Math.sign(cx(de) - cx(j)) : 0);
  if (!s) return;
  j.dir = s;
  if (alcanzaFilo(w, j, s)) { j.izado = w.tick; j.vy = 0; correrY(w, j, -MECE.trepa); j.mece = s * MECE.trepa; } else j.mece = (j.mece ?? 0) + s * MECE.impulso;
}
function alcanzaFilo(w: Mundo, j: Jugador, s: number): boolean {
  if (libre(w, j, s, 0)) return false;
  for (let k = 1; k <= MECE.filo && libre(w, j, 0, -k); k++) if (libre(w, j, s, -k)) return true;
  return false;
}

/** Después de que se movieron todos: a quien la soga no le alcanza lo devuelve al largo, y lo que se movió es el envión con el que sigue. */
export function tensar(w: Mundo, antes: Map<Jugador, { x: number; y: number }>): void {
  const js = w.jugadores, largo = w.reglas.cuerda! * T, hay = (j: Jugador) => antes.has(j) && !j.dentro && !j.muerto && !j.en;
  // Al que arrastran parado se lo dibuja con la misma fracción que a quien lo lleva.
  js.forEach((j, i) => {
    if (!hay(j) || !j.andando) return;
    for (const d of [-1, 1]) for (let k = i + d, de = j; js[k] && hay(js[k]) && js[k].piso && !js[k].andando; de = js[k], k += d) {
      if ((cx(de) - cx(js[k])) * j.dir <= 0 || Math.hypot(cx(de) - cx(js[k]), cy(de) - cy(js[k])) < largo - 1) break;
      acompanar(js[k], j, antes);
    }
  });
  const suelto = new Map(js.map((j) => [j, hay(j) && !j.piso && (j.vy < 0 || libre(w, j, 0, 1))]));
  // Tendido entre dos que están parados no cuelga de ninguno: los que no hacen fuerza se arriman hasta que baja.
  js.forEach((j, i) => {
    const a = js[i - 1], b = js[i + 1];
    if (!suelto.get(j) || !a || !b || !hay(a) || !hay(b) || !a.piso || !b.piso || (cx(a) - cx(j)) * (cx(b) - cx(j)) >= 0) return;
    if ([a, b].some((v) => Math.hypot(fx(v) - fx(j), fy(v) - fy(j)) < largo - 1)) return;
    for (const v of [a, b]) { const s = Math.sign(cx(j) - cx(v)); if (!v.andando && cede(w, v, s, j)) correrX(w, v, s * MECE.carga); }
  });
  // Quien salta con la soga tirante arrastra al que está quieto: si no, con un filo o alguien al lado no podría salir.
  js.forEach((j) => {
    if (!suelto.get(j) || j.cuelga || (j.vy >= 0 && !j.andando)) return;
    for (const v of atados(w, j)) {
      const dx = fx(j) - fx(v), dy = fy(j) - fy(v), s = Math.sign(dx), pasa = Math.hypot(dx, dy) - largo;
      if (hay(v) && v.piso && !v.andando && Math.abs(dx) > Math.abs(dy) && pasa > 0 && cede(w, v, s, j)) correrX(w, v, s * Math.min(MECE.arrima, pasa));
    }
  });
  js.forEach((j, i) => {
    const a = js[i - 1];
    if (!i || !hay(a) || !hay(j)) { j.rebota = j.estirada = undefined; return; }
    // Al estirarse tocó el piso: no se queda parado con soga de más, lo vuelve a levantar.
    const dx = fx(j) - fx(a), dy = fy(j) - fy(a), pasa = Math.hypot(dx, dy) - largo;
    if (!suelto.get(a) && !suelto.get(j) && Math.abs(dy) > Math.abs(dx) && pasa > 1.5) {
      suelto.set(dy > 0 ? j : a, true);
      if (j.rebota === undefined) { j.rebota = 0; j.estirada = pasa; }
    }
    rebotar(w, a, j, suelto);
  });
  const colgados = new Set<Jugador>();
  for (let n = 0; n < 12; n++) {
    let falta = false;
    for (let i = 1; i < js.length; i++) {
      const a = js[i - 1], b = js[i], sa = suelto.get(a), sb = suelto.get(b);
      if (!hay(a) || !hay(b) || (!sa && !sb)) continue;
      const dx = fx(b) - fx(a), dy = fy(b) - fy(a), d = Math.hypot(dx, dy);
      // Quien salta tiene un poco más de soga cuanto más alto va: con los dos trabados al lado de algo, no llegaría a pasarlo.
      const salto = [a, b].some((q) => suelto.get(q) && q.tira !== undefined && !q.cuelga) ? ELASTICA.largo : (sa && b.piso && !a.cuelga && dy > 0) || (sb && a.piso && !b.cuelga && dy < 0) ? (sa ? a : b).vy < 0 ? MECE.salto : Math.min(MECE.salto, Math.abs(dy) * 0.2) : 0, pasa = d - largo - salto - (b.estirada ?? 0);
      if (pasa > -1.5) { if (sa && dy < 0) colgados.add(a); if (sb && dy > 0) colgados.add(b); }
      if (pasa <= 0.01) continue;
      falta = true;
      // Cae de golpe: la soga se estira y después vuelve.
      if (!n && pasa > PESO.desde && b.rebota === undefined && ((sa && dy < 0) || (sb && dy > 0)) && Math.abs(dy) > Math.abs(dx)) {
        // Quien se tiró desde arriba de otro cae con más envión, y la soga le da más.
        const [cae, queda] = dy > 0 ? [b, a] : [a, b];
        b.alto = Math.max(0, Math.min(ALTO, queda.y + queda.h - (cae.apoyo ?? cae.y + cae.h)));
        b.rebota = Math.min(PESO.tope, pasa) + b.alto * PESO.envion;
      }
      const k = pasa / d / (sa && sb ? 2 : 1);
      if (sa) tirar(w, a, dx * k, dy * k);
      if (sb) tirar(w, b, -dx * k, -dy * k);
    }
    if (!falta) break;
  }
  for (const j of js) {
    if (!suelto.get(j)) { if (hay(j)) j.cuelga = false; continue; }
    const p = antes.get(j)!, tope = (v: number) => Math.max(-MECE.tope, Math.min(MECE.tope, v));
    if (j.pasa) { pasarFilo(j, j.pasa, p.y - fy(j)); continue; }
    j.cuelga = colgados.has(j) && [...atados(w, j)].some((v) => firme(w, v, j));
    if (!j.cuelga) continue;
    j.mece = tope(fx(j) - p.x) * MECE.sigue;
    // Al que suben contra un filo no lo despiden para arriba al pasarlo.
    j.vy = j.izado && w.tick - j.izado < 4 ? Math.max(-MECE.suelta, fy(j) - p.y) : tope(fy(j) - p.y);
  }
  arrastrar(w, colgados);
}
/** Terminó de subir: pasa el filo con el envión de quien lo sube, o con el que traía si es más, y cae parado del otro lado. */
function pasarFilo(j: Jugador, s: number, sube: number): void {
  const trae = Math.sign(j.trae ?? 0) === s ? Math.abs(j.trae!) : 0;
  j.mece = s * Math.min(MECE.tope, Math.max(trae, Math.min(MECE.pasa, sube)));
  j.vy = -Math.min(MECE.pasa, Math.max(0, sube));
  j.cuelga = false; j.izado = 0; j.pasa = 0; j.trae = 0;
}
/** El vaivén de la soga entre `a` y `b`: cuantos más cuelgan de ella, más se estira y más lento vuelve. */
function rebotar(w: Mundo, a: Jugador, b: Jugador, suelto: Map<Jugador, boolean>): void {
  if (b.rebota === undefined) return;
  if (!suelto.get(a) && !suelto.get(b)) { b.rebota = b.estirada = undefined; return; }
  const js = w.jugadores, abajo = b.y > a.y, paso = abajo ? 1 : -1;
  let peso = 0;
  for (let k = js.indexOf(abajo ? b : a); js[k] && suelto.get(js[k]); k += paso) peso++;
  const x = b.estirada ?? 0;
  b.rebota = (b.rebota - x * PESO.tira / Math.max(1, peso)) * PESO.sigue;
  b.estirada = Math.min(PESO.largo + (b.alto ?? 0), x + b.rebota);
  if (Math.abs(b.estirada) < 0.15 && Math.abs(b.rebota) < 0.05) b.rebota = b.estirada = undefined;
}
/** Para qué lado se cae quien sostiene: el de los colgados o, si le quedaron justo abajo, el borde más cerca. */
function haciaElBorde(w: Mundo, j: Jugador, dx: number): number {
  if (Math.abs(dx) > T) return Math.sign(dx);
  const lejos = (s: number) => {
    for (let d = 2; d < 40 * T; d += 2) { if (!libre(w, j, s * d, 0)) return Infinity; if (libre(w, j, s * d, 1)) return d; }
    return Infinity;
  };
  const i = lejos(-1), d = lejos(1);
  return i === d ? Math.sign(dx) : i < d ? -1 : 1;
}
/** El peso de los que cuelgan se lleva hacia el borde a quienes los sostienen. Si son más, aunque caminen para el otro lado; si no, de a poco, y con que uno haga fuerza en contra alcanza. */
function arrastrar(w: Mundo, colgados: Set<Jugador>): void {
  const js = w.jugadores, pie = (j?: Jugador) => !!j && j.piso && !j.dentro && !j.muerto && !j.en;
  for (let i = 0; i < js.length; i++) {
    if (!colgados.has(js[i]) || !js[i].cuelga || (colgados.has(js[i - 1]) && js[i - 1].cuelga)) continue;
    let fin = i;
    while (js[fin + 1]?.cuelga && colgados.has(js[fin + 1])) fin++;
    const lados: Jugador[][] = [[], []];
    for (let k = i - 1; pie(js[k]); k--) lados[0].push(js[k]);
    for (let k = fin + 1; pie(js[k]); k++) lados[1].push(js[k]);
    const cuelgan = fin - i + 1, sostienen = lados[0].length + lados[1].length, sobra = cuelgan - sostienen;
    if (!sostienen) continue;
    lados.forEach((fila, l) => {
      if (!fila.length) return;
      const s = haciaElBorde(w, fila[0], cx(js[l ? fin : i]) - cx(fila[0]));
      if (sobra <= 0 && fila.some((j) => seOpone(w, j, s))) return;
      const va = sobra > 0 ? PESO.arrastra + PESO.suma * (sobra - 1) : PESO.vence * cuelgan / sostienen;
      // Primero el que está más cerca del borde; los de atrás van con él cuando su soga queda tirante.
      fila.forEach((j, k) => { if (s && (!k || tirante(w, fila[k - 1], j, s))) correrX(w, j, s * (va + (w.teclas(j) & (s > 0 ? IZQ : DER) && j.andando ? MECE.carga : 0))); });
    });
  }
}
/** Al que arrastran se lo ve avanzar lo mismo que a quien lo lleva; si venían corridos menos de un píxel, se empareja de a poco. */
function acompanar(v: Jugador, j: Jugador, antes: Map<Jugador, { x: number; y: number }>): void {
  const sigue = antes.get(v)!.x + fx(j) - antes.get(j)!.x - cx(v), falta = j.restoX - sigue;
  v.restoX = Math.max(-0.99, Math.min(0.99, sigue + Math.max(-0.1, Math.min(0.1, falta))));
}
/** Si contra una pared no puede ir para el costado, la soga corre por el filo y lo sube. */
function tirar(w: Mundo, j: Jugador, dx: number, dy: number): void {
  const traba = correrX(w, j, dx);
  if (traba && dy <= 0) { j.izado = w.tick; j.pasa = 0; correrY(w, j, dy - Math.abs(dx)); return; }
  if (!traba && Math.abs(dx) > 0.05 && j.izado && w.tick - j.izado < 4) j.pasa = Math.sign(dx);
  correrY(w, j, dy);
}
export const donde = (w: Mundo): Map<Jugador, { x: number; y: number }> => new Map(w.presentes().map((j) => [j, { x: fx(j), y: fy(j) }]));
