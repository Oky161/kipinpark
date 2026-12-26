// Morir, y volver donde corresponde.
import { ALTO, ANCHO, ANCHO_VISTA, REAPARECE, T } from '../constantes';
import { cx, toca } from '../geometria';
import { repartirTeclas } from '../nivel';
import { ocupado, paredEn, solido } from './choques';
import { perderFarol } from './farol';
import { soltarA } from './habilidades';
import { volverAEmpezar } from './relevo';
import type { Mundo } from '../mundo';
import type { Caja, Jugador } from '../tipos';

/** Caer al vacío deja volver si el nivel lo permite, y con `siempre`, morir de cualquier forma; con `posta`, también, pero solo a quien ya tocó un banderín. Si no, cualquier otra muerte lo reinicia. Devuelve si la partida sigue. */
export function morir(w: Mundo, j: Jugador, vacio: boolean): boolean {
  soltarA(w, j);
  perderFarol(w, j);
  // Entre dos fases del jefe no se pierde: vuelve con los demás.
  if (w.jefe?.pausa) { j.muerto = REAPARECE; return true; }
  if (w.reglas.duelo === 'ultimo') { j.muerto = Infinity; return true; }
  j.muerto = REAPARECE;
  // Con vidas del equipo se vuelve siempre, hasta que se acaban. Vencido el jefe, ya no se pierden.
  if (w.jefe && w.jefe.vidas > 0 && (w.jefe.vencido || --w.jefe.vidas)) return true;
  if (w.reglas.reaparecer === 'siempre' || (w.reglas.reaparecer === 'posta' && j.posta >= 0) || (vacio && w.reglas.reaparecer)) return true;
  w.fase = w.nivel.modo ? 'fin' : 'derrota';
  return false;
}

const tramoDe = (w: Mundo, x: number): number => w.tramos[Math.floor(x / T)] ?? -1;
/** Quien vuelve para atrás y hace pie del otro lado de un pozo deja de tener el banderín de adelante: morir no sirve para cruzarlo. */
export function desandar(w: Mundo, j: Jugador): void {
  const t = tramoDe(w, cx(j)), suyo = w.postas[j.posta] ?? w.inicio;
  const de = tramoDe(w, suyo.x);
  if (t < 0 || de < 0 || !j.tocadas || de === t) return;
  const [cerca] = w.postas.map((p, i) => ({ i, lejos: Math.abs(p.x - j.x) })).filter(({ i }) => j.tocadas & (1 << i) && tramoDe(w, w.postas[i].x) === t).sort((a, b) => a.lejos - b.lejos);
  if (cerca) j.posta = cerca.i; else if (tramoDe(w, w.inicio.x) === t) j.posta = -1;
}

/** Anota el suelo firme que pisa, solo casillas del mapa: ni pisos que se caen, ni puentes, ni ascensores, ni cabezas. */
export function pisarFirme(w: Mundo, j: Jugador): void {
  if (!j.piso || j.s < 0) return;
  const f = Math.floor((j.y + j.h) / T);
  if (f * T !== j.y + j.h) return;
  const col = [cx(j), j.x, j.x + j.w - 1].map((x) => Math.floor(x / T)).find((k) => solido(w, f, k) && !solido(w, f - 1, k));
  if (col !== undefined) j.firme = { x: col * T, y: (f - 1) * T };
}

/** Dónde vuelve con `piso`. Atado, cerca de quien tiene al lado: si no, la soga lo frenaría en el aire. */
export function firmeDe(w: Mundo, j: Jugador): { x: number; y: number } {
  const suyo = j.firme ?? w.inicio;
  if (!w.reglas.cuerda) return suyo;
  const i = w.jugadores.indexOf(j), lejos = (p: { x: number; y: number }) => Math.hypot(p.x - suyo.x, p.y - suyo.y) > (w.reglas.cuerda! - 1) * T;
  const otro = [w.jugadores[i - 1], w.jugadores[i + 1]].find((q) => q && !q.muerto && !q.dentro && q.firme && lejos(q.firme));
  return otro?.firme ?? suyo;
}

/** Su punto de control; con la cámara que avanza, el primer lugar con piso dentro del cuadro. */
function lugarDeVuelta(w: Mundo, j: Jugador): { x: number; y: number } {
  const c = w.camara();
  if (c < 0) {
    if (w.reglas.reaparecer === 'piso') return firmeDe(w, j);
    const p = w.postas[j.posta];
    return p ? { x: p.x, y: p.y + p.h - T } : w.inicio;
  }
  for (let k = Math.ceil(c / T) + 3; k < (c + ANCHO_VISTA) / T - 1; k++)
    for (let f = 1; f < w.nivel.mapa.length; f++) if (solido(w, f, k)) return { x: k * T, y: (f - 1) * T };
  return w.inicio;
}

/** Lo sube hasta 9 casillas, o hasta donde haya techo. */
export function alCielo(w: Mundo, c: Caja, alto = 9): void {
  const suelo = c.y, arriba = () => ({ ...c, y: c.y - 1 });
  while (suelo - c.y < alto * T && !paredEn(w, arriba()) && !w.pasables.some((q) => toca(arriba(), q))) c.y--;
}

/** Con las teclas repartidas, volver es otro intento: se sortean de nuevo, y nunca sale el mismo reparto si hay otro. */
function repartirDeNuevo(w: Mundo): void {
  if (!w.reglas.compartido || w.reglas.relevo) return;
  for (let k = 0; k < 20; k++) {
    const r = repartirTeclas(w.mandos.map((m) => m.id), w.reglas, false, Math.floor(w.sorteo() * 2 ** 32));
    if (w.mandos.every((m) => r.get(m.id) === m.b)) continue;
    w.reparto = r;
    for (const m of w.mandos) m.b = r.get(m.id)!;
    return;
  }
}

/** Vuelve cayendo del cielo sobre su punto de control. */
export function revivir(w: Mundo): void {
  for (const j of w.jugadores) {
    if (!j.muerto || --j.muerto) continue;
    const p = lugarDeVuelta(w, j);
    const c = { x: p.x + 2, y: p.y + T - ALTO, w: ANCHO, h: ALTO };
    // Atado no cae de más alto que lo que da la soga.
    alCielo(w, c, w.reglas.reaparecer === 'piso' && w.reglas.cuerda ? w.reglas.cuerda - 1 : 9);
    if (ocupado(w, c, [j])) { j.muerto = 1; continue; }
    Object.assign(j, { ...c, vy: 0, restoX: 0, restoY: 0, buffer: 0, coyote: 0, piso: false, cuelga: false, tiro: 0, envion: 0, inercia: 0,
      resbala: false, hielo: false, patina: 0, salto: 0, s: 1, vuelta: w.volteado });
    // En las colecciones cae derecho: moverse en el aire dejaba volver más adelante.
    if (w.nivel.coleccion) j.baja = true;
    volverAEmpezar(w, j);
    repartirDeNuevo(w);
    if (w.reglas.mece) Object.assign(j, { mece: 0, trae: 0, pasa: 0, izado: undefined, tira: undefined, rebota: undefined, estirada: undefined });
  }
}
