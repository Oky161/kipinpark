// Mecanismos: cintas, puentes, plataformas, compuertas, botones, cajas, ascensores, pisos frágiles y marcos de tamaño.
import { CINTAS, cuelga, jefeDe, Nivel, PARTES, T } from '../../sim/mundo';
import { pintarLengua } from './piezas/jefes-finales';
import { Cuadro, hastaElCielo } from './cuadro';
import { pintarProhibido } from './piezas/peligros';
import { adentro, barra, flotando, llenan, Suaves } from './marcas';
import { altoDeTapa, pintarAscensor, pintarBase, pintarCajon, pintarCinta, pintarCompuerta, pintarMarco, pintarPiso,
  pintarPlataforma, pintarPuente, pintarTapa, pintarTrozo, PUNTO, TAPA, trozo } from './piezas/mecanismos';

/** Cada tramo seguido de casillas iguales es una sola cinta. `vel`: píxeles por paso, con signo. `techo`: se la pisa desde abajo, y va en el otro borde de la casilla. */
export const cintasDe = (nivel: Nivel) => nivel.mapa.flatMap((fila, f) => {
  const tramos: { x: number; y: number; w: number; vel: number; techo: boolean }[] = [];
  [...fila].forEach((c, k) => {
    const u = tramos[tramos.length - 1], x = k * T;
    if (!(c in CINTAS)) return;
    const techo = cuelga(nivel, f, k);
    if (u && u.x + u.w === x && u.vel === CINTAS[c] && u.techo === techo) u.w += T; else tramos.push({ x, y: f * T, w: T, vel: CINTAS[c], techo });
  });
  return tramos;
});
/**
 * Los puntos van a la misma velocidad que la gente y se trazan sobre el tramo entero: pintados en cada casilla, se cortaban al pasar de una a otra.
 * Miden una cantidad entera de píxeles de la pantalla: si no, cambiarían de tamaño mientras avanzan.
 */
export function cintas({ im, g, ahora, camara }: Cuadro, cuales: ReturnType<typeof cintasDe>): void {
  const z = camara.zoom, lado = Math.max(1, Math.round(PUNTO.lado * z)) / z;
  for (const c of cuales) {
    const fin = c.x + c.w;
    im.pieza('cinta', c.w, 7, () => pintarCinta, c.x, c.techo ? c.y + T - 7 : c.y).setFlipY(c.techo).setDepth(-0.4);
    const y = c.techo ? c.y + T - 2 - lado : c.y + 2;
    g.fillStyle(PUNTO.color);
    const fase = ((ahora * 60 / 1000 * c.vel) % PUNTO.cada + PUNTO.cada) % PUNTO.cada;
    // Todos, aunque no se vean: la cámara de este cuadro todavía no se movió y al saltar faltarían.
    for (let x = c.x - PUNTO.cada + fase; x < fin; x += PUNTO.cada) {
      const a = Math.max(c.x, x), b = Math.min(fin, x + lado);
      if (b > a) g.fillRect(a, y, b - a, lado);
    }
  }
}

export function puentes(c: Cuadro): void {
  const { f, im } = c;
  for (const p of f.puentes) {
    // Quieta en el medio del puente, se vea o no.
    if (p.queda) barra(c, p.x + p.w / 2, p.y - 34, p.queda / PARTES);
    // El que se extiende: lo que ya salió, y punteado lo que falta.
    if (p.sale) {
      const largo = p.largo ?? 0, x = p.sale > 0 ? p.x : p.x + p.w - largo;
      if (largo < p.w) im.pieza('puente-false', p.w - largo, p.h, () => pintarPuente(false), p.sale > 0 ? p.x + largo : p.x, p.y).setAlpha(0.55);
      if (largo) im.pieza('puente-sale', largo, p.h, () => pintarPlataforma, x, p.y);
      continue;
    }
    // Las casillas que esperan a que se corra alguien siguen punteadas.
    for (let k = 0, fin = 0, n = p.w / T; k < n; k = fin) {
      const falta = (q: number) => !p.firme || !!p.huecos?.includes(q);
      for (fin = k + 1; fin < n && falta(fin) === falta(k);) fin++;
      im.pieza(`puente-${!falta(k)}`, (fin - k) * T, p.h, () => pintarPuente(!falta(k)), p.x + k * T, p.y).setAlpha(falta(k) ? 0.55 : 1);
    }
  }
}

export function plataformas({ a, f, mezcla, im, nivel }: Cuadro): void {
  const q = f.jefe, tragon = q && jefeDe(nivel)?.aspecto === 'tragon';
  f.plataformas.forEach((p, i) => {
    // La única que tiene El Tragón es su lengua, que le sale de la boca.
    if (tragon && q) {
      const x = mezcla(a.plataformas[i].x, p.x), izq = q.dir < 0, desde = izq ? x : q.x + q.w - 8, hasta = izq ? q.x + 8 : x + p.w;
      if (!q.vencido || q.va < 1) im.pieza('lengua', Math.round(hasta - desde), p.h, () => pintarLengua, desde, p.y, izq);
      return;
    }
    if (p.h > T) { im.pieza('pared-movil', p.w, p.h, () => pintarPlataforma, mezcla(a.plataformas[i].x, p.x), p.y); return; }
    im.pieza('plataforma', p.w, p.h, () => pintarPlataforma, mezcla(a.plataformas[i].x, p.x), mezcla(a.plataformas[i].y, p.y));
  });
}

/** Marco con flechas: hacia arriba agranda, hacia abajo achica. */
export function tamanos({ f, g, im, ahora }: Cuadro): void {
  for (const t of f.tamanos) {
    im.pieza(`marco-${t.a}`, t.w, t.h, () => pintarMarco(t.a), t.x, t.y);
    g.fillStyle(t.a === 'grande' ? 0xff8a5c : t.a === 'chico' ? 0x7cc6ff : 0x8ccb3f);
    const m = t.x + t.w / 2, salto = Math.floor(ahora / 200) % 3, y = t.y + t.h / 2;
    if (t.a === 'normal') g.fillRect(m - 6, y - 4, 12, 3).fillRect(m - 6, y + 2, 12, 3);
    else for (let i = 0; i < 5; i++) g.fillRect(m - i - 1, t.a === 'grande' ? y - 4 + i * 2 - salto : y + 4 - i * 2 + salto, i * 2 + 2, 2);
  }
}

export function compuertas(c: Cuadro): void {
  for (const q of c.f.compuertas) {
    const d = hastaElCielo(q);
    c.im.pieza('compuerta', d.w, d.h, () => pintarCompuerta, d.x, d.y).setAlpha(d.abierta ? 0.18 : 1);
    if (d.queda) barra(c, d.x + d.w / 2, d.y + d.h - 34, d.queda / PARTES);
  }
}

export function botones(c: Cuadro, suaves: Suaves): void {
  const { f, im } = c;
  f.botones.forEach((b, i) => {
    const pie = b.techo ? b.y : b.y + 4, alto = suaves.ir(`boton${i}`, altoDeTapa(b.hay, b.pide, b.activo));
    im.pieza(`tapa-${b.activo}${b.suma ? '-suma' : ''}`, b.w - 4, TAPA, () => pintarTapa(b.activo, !!b.suma), b.x + 2, pie).setOrigin(0, b.techo ? 0 : 1).setScale(1, alto / TAPA).setFlipY(b.techo);
    im.pieza(`base-${b.activo}-${b.fijo && !b.suma}`, b.w + 2, 8, () => pintarBase(b.activo, b.fijo && !b.suma), b.x - 1, b.techo ? b.y : b.y - 4).setFlipY(b.techo);
    if (b.activo) return;
    if (b.pide > 1) flotando(c, b.x + b.w / 2, b.techo ? b.y + 28 : b.y - 25, b.pide, llenan(c, { x: b.x, y: b.y, w: b.w, h: 4 }, b.pide, b.techo ? -1 : 1, 4), b.techo);
  });
}

export const prohibidosDe = (nivel: Nivel) => nivel.mapa.flatMap((fila, f) => [...fila].flatMap((c, k) => (c === '_' ? [{ x: k * T, y: f * T, techo: cuelga(nivel, f, k) }] : [])));
/** Los de calavera: la tapa baja cuando los toca alguien o una caja, y así queda mientras se ve la derrota. */
export function prohibidos({ f, im }: Cuadro, cuales: ReturnType<typeof prohibidosDe>, suaves: Suaves): void {
  cuales.forEach(({ x, y, techo }, i) => {
    const pisan = f.fase === 'derrota' && [...f.js, ...f.bloques].some((q) => q.x < x + T - 1 && x + 1 < q.x + q.w && (techo ? q.y < y + 5 && q.y + q.h > y : q.y + q.h > y + 11 && q.y < y + T));
    const alto = suaves.ir(`prohibido${i}`, pisan ? 0.3 : 1, 45), pie = techo ? y : y + T;
    im.pieza('prohibido-tapa', T, 6, () => pintarProhibido('tapa'), x, techo ? pie + 1 : pie - 1).setOrigin(0, techo ? 0 : 5 / 6).setScale(1, alto).setFlipY(techo);
    im.pieza('prohibido-base', T, 6, () => pintarProhibido('base'), x, techo ? pie : pie - 6).setFlipY(techo);
  });
}

export function cajas(c: Cuadro): void {
  const { a, f, mezcla, im, color } = c;
  f.bloques.forEach((b, i) => {
    const p = a.bloques[i], x = mezcla(p.x, b.x), y = mezcla(p.y, b.y), giro = Math.atan(mezcla(p.inclina, b.inclina));
    // La caja de color lleva el del único que la puede empujar. La que pide a varios, un ojo por cada uno en vez de las tablas.
    const tono = b.de ? color(b.de) : -1, marcas = !b.de && b.pide > 1;
    im.pieza(b.de ? `cajon-${tono}` : `cajon${marcas ? '-liso' : ''}`, b.w, b.h, () => pintarCajon(tono, marcas), x + b.w / 2, y + b.h).setOrigin(0.5, 1).setRotation(giro);
    if (marcas) adentro(c, x + b.w / 2, y + b.h, b.w, b.h, b.pide, b.empujan, 'madera', giro);
  });
}

export function ascensores(c: Cuadro): void {
  const { a, f, mezcla, im } = c;
  f.ascensores.forEach((b, i) => {
    const y = mezcla(a.ascensores[i].y, b.y);
    im.pieza(`ascensor-${b.traba}-${b.trabado}`, b.w, b.h, () => pintarAscensor(b.traba, b.trabado), b.x, y);
    // Con trabas a los costados, los ojos van entre las dos.
    if (!b.trabado && b.pide > 1) adentro(c, b.x + b.w / 2, y + b.h, b.w - (b.traba ? 16 : 0), b.h, b.pide, llenan(c, b, b.pide), 'ascensor');
  });
}

export function pisos({ f, im, ahora, nivel }: Cuadro): void {
  const vuelve = !nivel.reglas?.sinVuelta, tipo = vuelve ? '' : 'piedra-';
  for (const p of f.pisos) {
    if (p.e >= 2) { // se cae a pedazos y, al volver, los pedazos se juntan
      for (let i = 0; i < 3; i++) {
        const q = trozo(i, p.e - 2);
        if (q) im.pieza(`trozo-${tipo}${i}`, 5, 6, () => pintarTrozo(i, vuelve), p.x + i * 5 + 2.5 + q.x, p.y + 3 + q.y).setOrigin(0.5).setAngle(q.giro).setAlpha(q.alfa);
      }
      continue;
    }
    const tiembla = p.e === 1 ? Math.floor(ahora / 40) % 2 : 0;
    im.pieza(`piso-${tipo}${p.e === 1}`, T, 6, () => pintarPiso(p.e === 1, vuelve), p.x + tiembla, p.y);
  }
}
