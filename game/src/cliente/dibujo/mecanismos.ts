// Mecanismos: cintas, puentes, plataformas, compuertas, botones, cajas, ascensores, pisos frágiles y marcos de tamaño.
import { CINTAS, jefeDe, T } from '../../sim/mundo';
import { pintarLengua } from './piezas/jefes-finales';
import { Cuadro, hastaElCielo } from './cuadro';
import { TONOS } from './sprites';
import { pintarAscensor, pintarBoton, pintarCajon, pintarCinta, pintarCompuerta, pintarMarco, pintarPiso,
  pintarPlataforma, pintarPuente, PUNTO } from './piezas/mecanismos';

/** Cada tramo seguido de casillas iguales es una sola cinta. `vel`: píxeles por paso, con signo. */
export const cintasDe = (mapa: string[]) => mapa.flatMap((fila, f) => {
  const tramos: { x: number; y: number; w: number; vel: number }[] = [];
  [...fila].forEach((c, k) => {
    const u = tramos[tramos.length - 1], x = k * T;
    if (!(c in CINTAS)) return;
    if (u && u.x + u.w === x && u.vel === CINTAS[c]) u.w += T; else tramos.push({ x, y: f * T, w: T, vel: CINTAS[c] });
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
    im.pieza('cinta', c.w, 7, () => pintarCinta, c.x, c.y).setDepth(-0.4);
    g.fillStyle(PUNTO.color);
    const fase = ((ahora * 60 / 1000 * c.vel) % PUNTO.cada + PUNTO.cada) % PUNTO.cada;
    // Todos, aunque no se vean: la cámara de este cuadro todavía no se movió y al saltar faltarían.
    for (let x = c.x - PUNTO.cada + fase; x < fin; x += PUNTO.cada) {
      const a = Math.max(c.x, x), b = Math.min(fin, x + lado);
      if (b > a) g.fillRect(a, c.y + 2, b - a, lado);
    }
  }
}

export function puentes({ f, im, camara }: Cuadro): void {
  for (const p of f.puentes) {
    if (p.queda) { // en el medio del puente, o en la parte que se ve
      const c = camara.worldView, medio = Math.max(c.x + 16, Math.min(c.right - 16, p.x + p.w / 2));
      im.numero(Math.max(p.x + 8, Math.min(p.x + p.w - 8, medio)), p.y - 30, p.queda, 'ocre', 1.75);
    }
    im.pieza(`puente-${p.firme}`, p.w, p.h, () => pintarPuente(p.firme), p.x, p.y).setAlpha(p.firme ? 1 : 0.55);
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

export function compuertas({ f, im }: Cuadro): void {
  for (const q of f.compuertas) {
    const d = hastaElCielo(q);
    im.pieza('compuerta', d.w, d.h, () => pintarCompuerta, d.x, d.y).setAlpha(d.abierta ? 0.18 : 1);
    if (d.queda) im.numero(d.x + d.w / 2, d.y + d.h - 28, d.queda, 'ocre');
  }
}

export function botones({ f, g, im }: Cuadro): void {
  for (const b of f.botones) {
    im.pieza(`boton-${b.activo}-${b.fijo}`, b.w + 2, 8, () => pintarBoton(b.activo, b.fijo), b.x - 1, b.techo ? b.y : b.y - 4).setFlipY(b.techo);
    if (b.activo) continue;
    if (!b.caja) {
      if (b.pide > 1) im.numero(b.x + b.w / 2, b.techo ? b.y + 24 : b.y - 20, b.pide - b.hay);
      continue;
    }
    // Solo sirve la caja: se dibuja su silueta, con una flecha que apunta al botón, esté en el piso o en el techo.
    const x = b.x + b.w / 2 - 6, y = b.techo ? b.y + 22 : b.y - 30;
    im.pieza('cajon', 12, 12, () => pintarCajon(), x, y);
    g.fillStyle(0x8d6249);
    const hacia = (d: number, alto: number) => (b.techo ? y + 12 - d - alto : y + d);
    g.fillRect(x + 5, hacia(14, 3), 2, 3);
    for (let i = 0; i < 4; i++) g.fillRect(x + 2 + i, hacia(17 + i, 1), 8 - i * 2, 1);
  }
}

/** Cuántos hacen falta para empujarla: una marca por fuerza, que se llena con el color de quien la pone. De a ocho por fila. */
function marcas({ frente: g, color }: Cuadro, x: number, y: number, ancho: number, pide: number, empujan: number[]): void {
  const filas = Math.ceil(pide / 8), cols = Math.ceil(pide / filas), paso = Math.min(8, (ancho - 6) / cols), lado = Math.min(6, paso - 1), alto = filas > 1 ? 6 : 8;
  for (let i = 0; i < pide; i++) {
    const f = Math.floor(i / cols), enFila = Math.min(cols, pide - f * cols);
    const px = x - enFila * paso / 2 + (i % cols) * paso + (paso - lado) / 2, py = y - (filas * (alto + 2) - 2) / 2 + f * (alto + 2);
    g.fillStyle(0x5a3c2b).fillRect(px, py, lado, alto);
    if (i < empujan.length) g.fillStyle(TONOS[color(empujan[i])]).fillRect(px + 0.75, py + 0.75, lado - 1.5, alto - 1.5);
  }
}

export function cajas(c: Cuadro): void {
  const { a, f, mezcla, im, color, cuerpo } = c;
  f.bloques.forEach((b, i) => {
    const p = a.bloques[i], x = mezcla(p.x, b.x), y = mezcla(p.y, b.y), giro = Math.atan(mezcla(p.inclina, b.inclina));
    // La caja de color lleva el del único que la puede empujar.
    const tono = b.de ? color(b.de) : -1;
    im.pieza(b.de ? `cajon-${tono}` : 'cajon', b.w, b.h, () => pintarCajon(tono), x + b.w / 2, y + b.h).setOrigin(0.5, 1).setRotation(giro);
    // El centro de la caja, girada sobre el medio de lo que apoya.
    const mx = x + b.w / 2 + Math.sin(giro) * b.h / 2, my = y + b.h - Math.cos(giro) * b.h / 2;
    if (b.de) im.figura(`${cuerpo(b.de)}-quieto`, mx - 6, my - 8);
    else if (b.pide > 1) marcas(c, mx, my, b.w, b.pide, b.empujan);
  });
}

export function ascensores({ a, f, mezcla, im }: Cuadro): void {
  f.ascensores.forEach((b, i) => {
    const y = mezcla(a.ascensores[i].y, b.y);
    im.pieza(`ascensor-${b.traba}-${b.trabado}`, b.w, b.h, () => pintarAscensor(b.traba, b.trabado), b.x, y);
    if (!b.trabado && b.hay < b.pide) im.numero(b.x + b.w / 2, y - 30, b.pide - b.hay);
  });
}

export function pisos({ f, g, im, ahora }: Cuadro): void {
  for (const p of f.pisos) {
    if (p.e >= 2) { // contorno que se va llenando hasta que vuelve
      const lleno = Math.round((T - 3) * (p.e - 2));
      g.fillStyle(0x8a6a4f, 0.5).fillRect(p.x, p.y, T - 1, 1).fillRect(p.x, p.y + 5, T - 1, 1).fillRect(p.x, p.y, 1, 6).fillRect(p.x + T - 2, p.y, 1, 6);
      g.fillStyle(0xd9b98a, 0.8).fillRect(p.x + 1, p.y + 1, lleno, 4);
      continue;
    }
    const tiembla = p.e === 1 ? Math.floor(ahora / 40) % 2 : 0;
    im.pieza(`piso-${p.e === 1}`, T, 6, () => pintarPiso(p.e === 1), p.x + tiembla, p.y);
  }
}
