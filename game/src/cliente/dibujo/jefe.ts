// El jefe: su cuerpo según el estado y cuántos faltan para pegarle. Su vida va en el cartel de arriba.
import { Caja, Foto, jefeDe, Nivel, ObjetoJefe, T } from '../../sim/mundo';
import { PANZA } from '../../sim/constantes';
import type { Cuadro } from './cuadro';
import { Animo, pintarBoca, pintarMuro, pintarOjo, pintarRodador } from './piezas/jefe';
import type { Imagenes } from './imagenes';
import { escalar } from '../../sim/nivel';
import { flotando } from './marcas';
import { pintarCara, pintarDiente, pintarEncia, pintarTragon } from './piezas/jefes-finales';

const ORO = 0xffd76a;
type FotoJefe = NonNullable<Foto['jefe']>;
const animoDe = (q: FotoJefe): Animo => (q.estado === 'mareado' || q.vencido ? 'mareado' : q.estado === 'normal' ? 'calmo' : 'bravo');
/** Entre una fase y otra: ya no le quedan golpes de esta. */
const entreFases = (q: FotoJefe): boolean => !q.vencido && !q.golpes;

export function jefe(c: Cuadro): void {
  const q = c.f.jefe, o = jefeDe(c.nivel);
  if (!q || !o || (q.vencido && q.va >= 1)) return;
  const p = c.a.jefe ?? q, tiembla = entreFases(q) ? Math.floor(c.ahora / 40) % 2 * 2 - 1 : 0, x = c.mezcla(p.x, q.x) + tiembla, y = c.mezcla(p.y, q.y);
  if (o.aspecto === 'rodador') rodador(c, q, x, y); else if (o.aspecto === 'muro') muro(c, q, o, x, y);
  else if (o.aspecto === 'doble') doble(c, q, x, y); else tragon(c, q, o, x, y);
  if (q.vencido) return;
  // Cuántos más lo tienen que pisar. En Doble Cara, recién cuando ya le cayó alguno.
  if (o.aspecto === 'doble' ? q.ojos.some((e) => e.cerrado) && q.faltan : q.faltan) flotando(c, x + q.w / 2, o.aspecto === 'doble' ? y - 6 : y + PANZA - 10, q.faltan);
}

/** Dónde está la compuerta que abre al vencerlo. */
export function salida(n: Nivel): Caja | null {
  const canal = jefeDe(n)?.canal, letra = canal && Object.keys(n.objetos).find((k) => { const o = n.objetos[k]; return o.tipo === 'compuerta' && o.canal === canal; });
  if (!letra) return null;
  const filas = n.mapa.flatMap((f, y) => (f.includes(letra) ? [y] : [])), x = Math.max(...n.mapa.map((f) => f.lastIndexOf(letra)));
  return { x: x * T, y: filas[0] * T, w: T, h: (filas[filas.length - 1] - filas[0] + 1) * T };
}

/** Vencido, una flecha dice para dónde seguir hasta que uno pasa. */
export function flecha({ f, nivel, frente: g, foco, camara, ahora }: Cuadro): void {
  const s = f.jefe?.vencido && f.fase === 'jugando' ? salida(nivel) : null;
  if (!s || !foco || foco.dentro || foco.x > s.x) return;
  // Si la salida no entra en la pantalla, queda contra el borde.
  const x = Math.min(s.x - 6, camara.worldView.right - 30) + Math.round(Math.sin(ahora / 160) * 3), y = s.y + s.h - 34;
  for (const [c, m] of [[0x1b1730, 2], [0xffd76a, 0]]) {
    g.fillStyle(c).fillRect(x - 12 - m, y - 4 - m, 14 + m * 2, 8 + m * 2);
    g.fillTriangle(x + 1 - m, y - 10 - m * 2, x + 1 - m, y + 10 + m * 2, x + 14 + m * 1.5, y);
  }
}

function rodador({ im, g, ahora }: Cuadro, q: FotoJefe, x: number, y: number): void {
  const animo = animoDe(q), cx = x + q.w / 2, pie = y + q.h;
  if (animo === 'mareado') {
    const h = q.h - PANZA + 1, cae = q.vencido ? 1 - q.va : 1;
    im.pieza('rodador-mareado', q.w, h, () => pintarRodador('mareado'), cx, pie, q.dir > 0).setOrigin(0.5, 1).setScale(1 + (1 - cae) * 0.3, cae).setAlpha(Math.min(1, cae * 2));
    // Chispas que le dan vueltas.
    if (!q.vencido && !q.faltan) return;
    g.fillStyle(0xffd166);
    for (let i = 0; i < 3; i++) { const a = ahora / 260 + i * 2.1; g.fillRect(Math.round(cx + Math.cos(a) * 26) - 1, Math.round(y + 12 + Math.sin(a) * 4) - 1, 3, 3); }
    return;
  }
  // Avisa encogiéndose y temblando; ataca a tamaño completo, y si se mueve, rodando.
  const encoge = q.estado === 'avisa' ? 1 - 0.2 * Math.min(1, q.va * 3) : 1 + Math.sin(ahora / 400) * (animo === 'calmo' ? 0.015 : 0);
  const tiembla = q.estado === 'avisa' ? (Math.floor(ahora / 40) % 2) * 2 - 1 : 0;
  const alto = q.h * encoge;
  im.pieza(`rodador-${animo}`, q.w, q.h, () => pintarRodador(animo), cx + tiembla, pie - alto / 2, q.dir > 0).setOrigin(0.5).setScale(encoge)
    .setAngle(q.estado === 'ataca' ? x / (q.w / 2) * 180 / Math.PI : 0);
}

/** Lo que marca que a ese ojo hay que pegarle: un aro que late y, con una pelota lista, flechas que van hacia él. */
function blanco({ frente: g, ahora }: Cuadro, x: number, y: number, radio: number, s: number, lista: boolean): void {
  const late = (ahora / 900) % 1;
  g.lineStyle(2, ORO, lista ? 1 - late : 0.6 * (1 - late)).strokeCircle(x - s * 11, y, radio + 1 + late * 7);
  if (!lista) return;
  for (let i = 0; i < 3; i++) {
    const va = (ahora / 700 + i / 3) % 1, px = x + s * (34 - 26 * va);
    g.fillStyle(ORO, Math.sin(va * Math.PI)).fillTriangle(px, y - 5, px, y + 5, px - s * 6, y);
  }
}

function muro(c: Cuadro, q: FotoJefe, o: ObjetoJefe, x: number, y: number): void {
  const { im, ahora } = c, animo = animoDe(q), cae = q.vencido ? q.va : 0, izq = q.dir < 0;
  // Avisa metiéndose para adentro; vencido, se hunde.
  const mete = q.estado === 'avisa' ? 6 * Math.min(1, q.va * 3) : 0, tiembla = q.estado === 'avisa' || q.vencido ? (Math.floor(ahora / 40) % 2) : 0;
  const x0 = x + (izq ? mete : 0) + tiembla, baja = cae * q.h;
  im.pieza(`muro-${animo}`, q.w, q.h, () => pintarMuro(animo), x0, y + baja, !izq).setScale((q.w - mete) / q.w, 1 - cae);
  if (q.vencido) return;
  const borde = (ancho: number) => (izq ? x0 : x + q.w - mete - ancho);
  const alturas = new Set(o.fases[q.fase - 1].patron.flatMap((a) => (a.tipo === 'dispara' ? a.alturas : [])));
  for (const a of alturas) im.pieza(`boca-${animo === 'bravo'}`, 10, 12, () => pintarBoca(animo === 'bravo'), borde(10), y + q.h - a * T + 2, !izq);
  const lista = pide(c, q) > 0 && q.pases.some((n) => !n);
  for (const j of q.ojos) {
    const cerrado = j.cerrado || animo === 'mareado', ox = borde(22) + (izq ? 1 : -1);
    im.pieza(`ojo-${cerrado}`, 22, Math.round(j.h), () => pintarOjo(cerrado), ox, j.y, !izq);
    if (!cerrado) blanco(c, izq ? ox : ox + 22, j.y + j.h / 2, j.h / 2, izq ? -1 : 1, lista);
  }
}

/** Dos mitades con la cara para afuera. La que ya recibió cierra los ojos; vencido, se separan. */
function doble({ im, ahora }: Cuadro, q: FotoJefe, x: number, y: number): void {
  const animo = animoDe(q), cae = q.vencido ? q.va : 0, h = q.h / 2, tiembla = q.vencido ? (Math.floor(ahora / 40) % 2) : 0;
  const flota = animo === 'calmo' ? Math.round(Math.sin(ahora / 400)) : 0;
  [true, false].forEach((arriba, i) => {
    const lista = !!q.ojos[i]?.cerrado;
    im.pieza(`doble-${animo}-${arriba}-${lista}`, q.w, h, () => pintarCara(animo, arriba, lista), x + tiembla, y + i * h + flota + (arriba ? -1 : 1) * cae * 40).setAlpha(1 - cae);
  });
}

/** Avisa abriendo la boca de a poco o temblando. Aspirando, el aire corre hacia ella; vencido, se va para atrás. */
function tragon({ im, g, ahora, nivel }: Cuadro, q: FotoJefe, o: ObjetoJefe, x: number, y: number): void {
  const animo = animoDe(q), izq = q.dir < 0, { alto, mide } = o.fases[q.fase - 1].boca!, aspira = q.hace === 'aspira', saca = q.hace === 'lengua';
  const abre = aspira ? (q.estado === 'ataca' ? 1 : Math.round(q.va * 3) / 4) : q.hace ? 0.35 : animo === 'mareado' ? 0.5 : 0;
  const cae = q.vencido ? q.va : 0, tiembla = q.vencido || (q.estado === 'avisa' && !saca) ? Math.floor(ahora / 40) % 2 : 0;
  const boca = q.h - (alto + mide) * T;
  im.pieza(`tragon-${animo}-${boca}-${mide}-${abre}`, q.w, q.h, () => pintarTragon(animo, boca, mide * T, abre), x + (izq ? 1 : -1) * (cae * q.w + tiembla), y, izq);
  if (!aspira || q.estado !== 'ataca') return;
  // Rachas de aire, que se achican al llegar.
  const borde = izq ? x : x + q.w, largo = nivel.mapa[0].length * T;
  g.fillStyle(0xffffff, 0.55);
  for (let i = 0; i < 14; i++) {
    const van = 1 - ((ahora / 1400 + i * 0.37) % 1), lejos = van * Math.min(260, largo), centro = y + boca + mide * T / 2;
    const yy = centro + ((i * 29) % (mide * T) - mide * T / 2) * (0.5 + van * 0.5), ancho = 6 + Math.round(van * 10);
    g.fillRect(Math.round(izq ? borde - lejos - ancho : borde + lejos), Math.round(yy), ancho, 1);
  }
}

/** Los dientes flojos de El Tragón. Donde falta el de atrás se ve la encía, para que ninguno quede en el aire. */
export function dientes(im: Imagenes, q: FotoJefe, enteros: Foto['grietas']): void {
  const izq = q.dir < 0;
  for (const d of enteros) {
    const atras = d.x - (izq ? -T : T), pegado = izq ? atras >= q.x : atras < q.x + q.w;
    if (!pegado && !enteros.some((e) => e.x === atras && e.y === d.y)) im.pieza('encia', T, 8, () => pintarEncia, atras, d.y + 4);
    im.pieza('diente', T, T, () => pintarDiente, d.x, d.y, izq);
  }
}

/** Cuántos distintos tienen que tocar la pelota en esta fase; 0 si no se lo lastima con pelotas. */
const pide = ({ f, nivel }: Cuadro, q: FotoJefe): number => {
  const fase = jefeDe(nivel)!.fases[q.fase - 1];
  return fase.debil === 'pelota' ? escalar(fase.pide ?? 1, f.js.length) : 0;
};

/** Alrededor de cada pelota, un aro en tantos pedazos como distintos la tienen que tocar: cada uno enciende el suyo. Completo, la pelota brilla y ya sirve contra el jefe. */
export function pases(c: Cuadro): void {
  const { a, f, mezcla, frente: g, ahora } = c, total = f.jefe && !f.jefe.vencido ? pide(c, f.jefe) : 0;
  if (!total) return;
  f.jefe!.pases.forEach((faltan, i) => {
    const p = f.pelotas[i], q = a.pelotas[i] ?? p;
    if (!p) return;
    const x = mezcla(q.x, p.x) + 5, y = mezcla(q.y, p.y) + 5, vuelta = Math.PI * 2 / total, corte = total > 1 ? 0.35 : 0;
    if (!faltan) {
      g.fillStyle(ORO, 0.25 + 0.12 * Math.sin(ahora / 110)).fillCircle(x, y, 12);
      g.fillStyle(ORO);
      for (let k = 0; k < 4; k++) { const v = ahora / 300 + k * Math.PI / 2; g.fillRect(x + Math.cos(v) * 13 - 1, y + Math.sin(v) * 13 - 1, 2, 2); }
    }
    for (let k = 0; k < total; k++) {
      const desde = -Math.PI / 2 + k * vuelta + corte / 2, hecho = k < total - faltan;
      g.lineStyle(2, hecho ? ORO : 0xffffff, hecho ? 1 : 0.45).beginPath().arc(x, y, 9, desde, desde + vuelta - corte).strokePath();
    }
  });
}
