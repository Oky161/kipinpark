// El jefe: su cuerpo según el estado, los golpes que le faltan y lo que hay que hacer para pegarle.
import { Foto, jefeDe, ObjetoJefe, T } from '../../sim/mundo';
import { PANZA } from '../../sim/constantes';
import type { Cuadro } from './cuadro';
import { Animo, pintarBoca, pintarMarca, pintarMuro, pintarOjo, pintarRodador } from './piezas/jefe';
import type { Imagenes } from './imagenes';
import { pintarCara, pintarDiente, pintarEncia, pintarTragon } from './piezas/jefes-finales';

type FotoJefe = NonNullable<Foto['jefe']>;
/** Lado de la pieza pintada de una marca, y lo que ocupa con su separación. */
const MARCA = 7, PASO = 8;

const animoDe = (q: FotoJefe): Animo => (q.estado === 'mareado' || q.vencido ? 'mareado' : q.estado === 'normal' ? 'calmo' : 'bravo');
/** Golpes de todas sus fases: cuántos son y cuántos ya recibió. */
function cuenta(o: ObjetoJefe, q: FotoJefe): [total: number, van: number] {
  const antes = o.fases.slice(0, q.fase - 1).reduce((t, f) => t + f.golpes, 0);
  return [o.fases.reduce((t, f) => t + f.golpes, 0), antes + o.fases[q.fase - 1].golpes - q.golpes];
}

export function jefe(c: Cuadro): void {
  const q = c.f.jefe, o = jefeDe(c.nivel);
  if (!q || !o || (q.vencido && q.va >= 1)) return;
  const p = c.a.jefe ?? q, x = c.mezcla(p.x, q.x), y = c.mezcla(p.y, q.y);
  if (o.aspecto === 'rodador') rodador(c, q, x, y); else if (o.aspecto === 'muro') muro(c, q, o, x, y);
  else if (o.aspecto === 'doble') doble(c, q, x, y); else tragon(c, q, o, x, y);
  if (q.vencido) return;
  // En El Tragón van arriba de los ojos, que siguen a la boca.
  const { boca } = o.fases[q.fase - 1];
  const [total, van] = cuenta(o, q), alto = o.aspecto === 'muro' ? 46 : boca ? q.h - (boca.alto + boca.mide) * T - 48 : o.aspecto === 'doble' ? q.h / 2 - 3 : q.estado === 'mareado' ? q.h - 9 : q.h - 20;
  for (let i = 0; i < total; i++) c.im.pieza(`marca-${i >= van}`, MARCA, MARCA, () => pintarMarca(i >= van), x + q.w / 2 + (i - total / 2) * PASO, y + alto);
  // Cuántos más lo tienen que pisar. En Doble Cara, recién cuando ya le cayó alguno.
  if (o.aspecto === 'doble' ? q.ojos.some((e) => e.cerrado) && q.faltan : q.faltan) c.im.numero(x + q.w / 2, o.aspecto === 'doble' ? y - 12 : y + PANZA - 16, q.faltan);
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

function muro({ im, ahora }: Cuadro, q: FotoJefe, o: ObjetoJefe, x: number, y: number): void {
  const animo = animoDe(q), cae = q.vencido ? q.va : 0, izq = q.dir < 0;
  // Avisa metiéndose para adentro; vencido, se hunde.
  const mete = q.estado === 'avisa' ? 6 * Math.min(1, q.va * 3) : 0, tiembla = q.estado === 'avisa' || q.vencido ? (Math.floor(ahora / 40) % 2) : 0;
  const x0 = x + (izq ? mete : 0) + tiembla, baja = cae * q.h;
  im.pieza(`muro-${animo}`, q.w, q.h, () => pintarMuro(animo), x0, y + baja, !izq).setScale((q.w - mete) / q.w, 1 - cae);
  if (q.vencido) return;
  const borde = (ancho: number) => (izq ? x0 : x + q.w - mete - ancho);
  const alturas = new Set(o.fases[q.fase - 1].patron.flatMap((a) => (a.tipo === 'dispara' ? a.alturas : [])));
  for (const a of alturas) im.pieza(`boca-${animo === 'bravo'}`, 10, 12, () => pintarBoca(animo === 'bravo'), borde(10), y + q.h - a * T + 2, !izq);
  for (const j of q.ojos) im.pieza(`ojo-${j.cerrado}`, 22, Math.round(j.h), () => pintarOjo(j.cerrado), borde(22) + (izq ? 1 : -1), j.y, !izq);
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

/** Sobre cada pelota, cuántos más la tienen que tocar para que sirva contra el jefe. */
export function pases({ a, f, mezcla, im }: Cuadro): void {
  if (!f.jefe || f.jefe.vencido) return;
  f.jefe.pases.forEach((n, i) => {
    const p = f.pelotas[i], q = a.pelotas[i] ?? p;
    if (n && p) im.numero(mezcla(q.x, p.x) + 5, mezcla(q.y, p.y) - 6, n, 'blanco', 1);
  });
}
