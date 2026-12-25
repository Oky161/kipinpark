// Salir juntos: lo último antes del portal pide a todos. Una caja en un túnel, que hay que llevar entre todos hasta que tape un pozo, o un ascensor en el fondo de un hoyo que no sube si falta alguien.
// Lo usan los bots de la sala y también las pruebas: se resuelve igual en cualquier nivel.
import { DER, IZQ, Jugador, Mundo, T } from '../sim/mundo';
import type { Ascensor, Bloque, Caja } from '../sim/tipos';
import { pasar } from './andar';

const pies = (j: { y: number; h: number }) => j.y + j.h;
const firme = (m: Mundo, x: number, y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] === '#';
/** `llano`: cuánto piso liso hay justo antes, para hacer fila. `s`: para qué lado se sale. `alto`: a qué altura estaba la caja al empezar. */
interface Pieza { caja: Bloque | null; ascensor: Ascensor | null; s: 1 | -1; alto: number; llano: number }
const piezas = new WeakMap<Mundo, Pieza>();
function pieza(m: Mundo): Pieza {
  let p = piezas.get(m);
  if (p) return p;
  // Está entre la lámpara y el portal: una para cada lado.
  const s = m.farol.x < m.portal.x ? 1 : -1, entre = (q: Caja) => (q.x - m.farol.x) * s > 0 && (m.portal.x - q.x) * s > 0;
  const caja = m.bloques.find((q) => q.pide >= m.jugadores.length && !q.de && q.h < 5 * T && entre(q) && firme(m, q.x + 2, q.y - 2) && firme(m, q.x + q.w - 2, q.y - 2)) ?? null;
  const hoyo = (a: Ascensor) => firme(m, a.x - 2, a.base - 2) && firme(m, a.x + a.w + 2, a.base - 2);
  const ascensor = m.ascensores.find((q) => q.pide >= m.jugadores.length && entre(q) && hoyo(q)) ?? null;
  // Hacia atrás desde la pieza, hasta lo primero que no sea caminar.
  const q = caja ?? ascensor, y = caja ? pies(caja) : ascensor ? ascensor.tope : 0;
  let llano = 0;
  if (q) for (const nada = '.!LG'; llano < 12 * T; llano += T) {
    const x = s > 0 ? q.x - llano - T / 2 : q.x + q.w + llano + T / 2, c = m.nivel.mapa[Math.floor(y / T) - 1]?.[Math.floor(x / T)] ?? '^';
    if (!firme(m, x, y + 2) || !nada.includes(c)) break;
  }
  piezas.set(m, p = { caja, ascensor, s, alto: caja?.y ?? 0, llano });
  return p;
}

/** Lo que aprieta `j` para salir con los demás, o `null` si todavía no le toca. */
export function salida(m: Mundo, j: Jugador): number | null {
  if (j.dentro || j.muerto || j.s < 0 || m.farol.de < 0 || m.semillas.length) return null;
  const { caja: b, ascensor: a, s, alto, llano } = pieza(m), sigue = s > 0 ? DER : IZQ, vuelve = s > 0 ? IZQ : DER;
  // Todo se mide como si se saliera por la derecha.
  const de = (q: Caja) => (s > 0 ? q.x : -q.x - q.w), van = m.jugadores.filter((q) => !q.dentro && !q.muerto), x = de(j);
  const debajo = (margen: number) => van.some((q) => q !== j && q.y >= pies(j) - 2 && q.y <= pies(j) + margen && q.x < j.x + j.w && j.x < q.x + q.w);
  const pide = (t: number) => (m.senal() > 0 ? 0 : t);
  // Donde se cruza lanzando, nadie se adelanta: al que quedó atrás lo traen desde acá.
  const mira = b ?? a;
  if (m.reglas.mano && m.reglas.reaparecer && mira && van.some((q) => q.en || de(q) < de(mira) - (m.reglas.girar ? 25 : 19) * T)) return null;
  const pasada = b ? b.y > alto + 2 : !!a && a.y <= a.tope + 1, trae = m.jugadores.find((q) => q.id === m.farol.de), puerta = s > 0 ? m.portal.x : -m.portal.x - m.portal.w;
  if (pasada && x >= de((b ?? a)!) - Math.min(llano, 8 * T) && pies(j) <= m.portal.y + m.portal.h + 2) {
    if (m.abierto || trae === j) return x < puerta - (m.abierto ? 28 : 6) && !debajo(2) ? pide(sigue) : null;
    // Quien trae la lámpara viene atrás y en el túnel no hay lugar para pasar: los demás siguen de largo y le dejan el portal libre.
    if (!trae || de(trae) > x) return x < puerta - 6 && !debajo(2) ? pide(sigue) : null;
    const lugar = puerta + 26 + van.filter((q) => q !== trae && de(q) < x && de(q) > de(trae)).length * 13;
    return x < lugar - 2 ? pide(sigue) : 0;
  }
  if (m.abierto) return null;
  if (b && b.y <= alto + 2 && x < de(b)) {
    if (x < de(b) - Math.min(llano, van.length * 13 + 3 * T)) return null;
    // Quedó arriba de otro: se baja para atrás, que adelante está la caja.
    return pide(debajo(3 * T) && x > de(b) - van.length * 13 - 2 * T ? vuelve : sigue);
  }
  if (a && x < de(a) + a.w && x >= de(a) - Math.min(llano, 3 * T)) {
    const fin = de(a) + a.w, encima = (q: Jugador) => de(q) + q.w > de(a) + 2 && de(q) < fin && pies(q) <= a.y + 2 && pies(q) > a.y - 4 * T;
    if (a.y <= a.tope + 1) return pide(sigue);
    // Cada uno en su lugar, los que llegaron primero más adelante.
    const orden = [...van].sort((p, q) => de(q) - de(p) || p.id - q.id).indexOf(j), lugar = fin - 14 - orden * 13, px = s > 0 ? lugar : -lugar - j.w;
    if (j.piso && debajo(2) && encima(j)) return pide(vuelve);
    if (Math.abs(x - lugar) < 3) return 0;
    return pide(x < de(a) - 16 ? pasar(m, j, px) : x < lugar ? sigue : vuelve);
  }
  return null;
}

/** Ya hay alguien haciendo fuerza y `j` quedó lejos: hasta dónde tiene que ir para sumarse. */
export function sumarse(m: Mundo, j: Jugador): number | null {
  if (j.dentro || j.muerto || m.farol.de < 0 || m.semillas.length || m.senal() > 0) return null;
  const { caja: b, ascensor: a, s, alto, llano } = pieza(m), q = b ?? a;
  if (!q || (b ? b.y > alto + 2 : a!.y <= a!.tope + 1)) return null;
  const falta = (p: Jugador) => (s > 0 ? q.x - p.x - p.w : p.x - q.x - q.w), ancho = Math.min(llano, m.jugadores.length * 13 + 3 * T);
  return falta(j) > 0 && m.jugadores.some((p) => p !== j && !p.dentro && !p.muerto && falta(p) < ancho) ? (s > 0 ? q.x - 14 : q.x + q.w + 2) : null;
}
