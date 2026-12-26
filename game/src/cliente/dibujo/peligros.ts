// Peligros: cañones y sus tiros, bichos, rayos, fantasmas y rodillos.
import { T, acostado, soportesDe } from '../../sim/mundo';
import { CIELO, Cuadro, hastaElCielo } from './cuadro';
import { pintarBicho, pintarCano, pintarCanon, pintarDormido, pintarEmisor, pintarPlanta, pintarTiro, pintarZeta, pintarTronco, zigzag } from './piezas/peligros';

export function canones({ a, f, mezcla, im }: Cuadro): void {
  for (const c of f.canones) im.pieza(`canon-${c.apagado}`, T, T, () => pintarCanon(c.apagado), c.x, c.y, c.dir < 0);
  for (const t of f.tiros) im.pieza('tiro', 8, 6, () => pintarTiro, mezcla(a.tiros.find((q) => q.id === t.id)?.x ?? t.x, t.x), t.y);
}

export function bichos({ a, f, mezcla, im, ahora }: Cuadro): void {
  for (const b of f.bichos) {
    const p = a.bichos.find((q) => q.id === b.id) ?? b, x = mezcla(p.x, b.x);
    if (!b.clase) {
      const pata = Math.floor(ahora / 140) % 2;
      im.pieza(`bicho-${pata}`, 12, 10, () => pintarBicho(pata), x, mezcla(p.y, b.y), b.dir < 0);
      continue;
    }
    // El gomoso se aplasta un poco al avanzar; el erizo camina a pasitos.
    const late = Math.floor(ahora / 180) % 2;
    if (b.clase === 1) im.figura('gomoso', x, b.y + late, b.dir < 0).setScale(1, late ? 0.9 : 1);
    else im.figura('erizo', x, b.y - late, b.dir < 0);
  }
}

export function rayos({ f, g, im, ahora, nivel }: Cuadro): void {
  for (const q of f.rayos) {
    const ac = acostado(q), r = ac ? q : hastaElCielo(q);
    const on = r.e > 0, largo = ac ? r.w : r.h, medio = ac ? r.y + r.h / 2 : r.x + r.w / 2;
    for (const punta of [0, 1]) {
      const e = im.pieza(`emisor-${on}`, T, 7, () => pintarEmisor(on), 0, 0).setOrigin(0.5), d = punta ? largo - 3.5 : 3.5;
      if (ac) e.setAngle(punta ? 90 : -90).setPosition(r.x + d, medio); else e.setAngle(punta ? 180 : 0).setPosition(medio, r.y + d);
    }
    // Las puntas que no tocan el suelo, el techo o la pared se agarran con un caño. Al que llega al cielo no le hace falta.
    soportesDe(nivel, { x: q.x / T, y: q.y / T, w: q.w / T, h: q.h / T }).forEach((s, punta) => {
      if (!s || !s.w || !s.h) return;
      const costado = ac ? s.h < 1 : s.w < 1, x = s.x * T, y = s.y * T, w = s.w * T, h = s.h * T, d = punta ? largo - 3.5 : 3.5;
      g.fillStyle(0x414e6b);
      if (ac === costado) g.fillRect((costado ? r.x + d : x + w / 2) - 2, y, 4, h); else g.fillRect(x, (costado ? r.y + d : y + h / 2) - 2, w, 4);
    });
    // Lo que sigue prendido, desde la punta de la que sale: los parados bajan del techo y los acostados salen de la derecha, salvo que digan otra cosa.
    const corta = q.alcance !== undefined && q.alcance < (ac ? q.w : q.h), sale = ac && q.desde !== 'izq';
    const desde = corta && sale ? largo - q.alcance! : 0, hasta = corta && !sale ? largo - (ac ? q.w : q.h) + q.alcance! : largo;
    // Un tramo del rayo, a `i` de la punta y corrido `d` del medio.
    const tramo = (i: number, d: number, l: number, ancho: number) =>
      (ac ? g.fillRect(r.x + i, medio + d - ancho / 2, l, ancho) : g.fillRect(medio + d - ancho / 2, r.y + i, ancho, l));
    if (r.e === 1 && Math.floor(ahora / 60) % 2) { g.fillStyle(0xff4d6d, 0.7); for (let i = 6; i < largo - 6; i += 6) tramo(i, 0, 3, 1); }
    if (r.e === 2) { g.fillStyle(0xff4d6d); zigzag(largo - 10, Math.floor(ahora / 60) * 2, (i, d) => { if (i + 5 >= desde && i + 7 <= hasta) tramo(i + 5, d, 2, 3); }); }
    // Donde lo corta un escudo, saltan chispas.
    if (r.e === 2 && corta) for (let i = 0; i < 3; i++) {
      const t = (ahora / 260 + i / 3) % 1, lado = i - 1;
      g.fillStyle(0xffd76a, 1 - t); tramo((sale ? desde + 1 : hasta - 3) + (sale ? 1 : -1) * t * 5, lado * (2 + t * 6), 2, 2);
    }
  }
}

/** Miran al jugador más cercano. Al que robó la lámpara, un hilo se la sostiene. */
export function fantasmas({ a, f, mezcla, im, ahora, nivel, frente: g }: Cuadro): void {
  f.fantasmas.forEach((q, i) => {
    const x = mezcla(a.fantasmas[i].x, q.x), y = mezcla(a.fantasmas[i].y, q.y);
    const j = [...f.js].sort((p, r) => Math.abs(p.x - x) - Math.abs(r.x - x))[0];
    im.figura(q.quieto ? 'fantasma-quieto' : 'fantasma', x, y + (q.quieto ? 0 : Math.round(Math.sin(ahora / 250) * 2)), !!j && j.x < x)
      .setDepth(4).setAlpha(q.quieto ? 0.8 : 1);
    if (nivel.reglas?.ladron && f.farol.de < 0 && f.farol.x === q.x + 2 && f.farol.y > q.y) g.fillStyle(0xdfe7f5).fillRect(x + 5.5, y + 13, 1.5, mezcla(a.farol.y, f.farol.y) - y - 13);
  });
}

/** Flota y ronca; rojo, tiembla; despierto, se lanza. */
export function dormido({ a, f, mezcla, im, ahora }: Cuadro): void {
  const d = f.dormido;
  if (!d) return;
  const p = a.dormido ?? d, x = mezcla(p.x, d.x), tiembla = d.e === 1 ? Math.round(Math.sin(ahora / 25)) : 0, y = mezcla(p.y, d.y) + (d.e ? 0 : Math.round(Math.sin(ahora / 700) * 2));
  im.pieza(`dormido-${d.e}`, d.w, d.h, () => pintarDormido(d.e), x + tiembla, y).setDepth(4);
  if (!d.e) for (let i = 0; i < 2; i++) {
    const k = (ahora / 2400 + i / 2) % 1, l = 5 + Math.round(k * 4);
    im.pieza('zeta', l, l, () => pintarZeta, d.x + d.w - 6 + k * 14, d.y + 4 - k * 22).setDepth(4).setAlpha(Math.min(1, (1 - k) * 2));
  }
}

/** Asoman recortadas por la boca del caño, que se pinta sobre la fila de suelo que tienen abajo. */
export function plantas({ a, f, mezcla, im }: Cuadro): void {
  f.plantas?.forEach((p, i) => {
    im.pieza('cano', p.w, T, () => pintarCano, p.x, p.y + p.h).setDepth(1);
    const h = p.h * mezcla(a.plantas?.[i]?.sale ?? p.sale, p.sale);
    if (h >= 1) im.pieza('planta', 16, p.h, () => pintarPlanta, p.x + p.w / 2 - 8, p.y + p.h - h).setCrop(0, 0, 16, h).setDepth(0.5);
  });
}

/** Troncos y rodillos de los modos sin fin. */
export function rocas({ a, f, mezcla, im }: Cuadro): void {
  for (const r of f.rocas) {
    const p = a.rocas.find((q) => q.id === r.id) ?? r, x = mezcla(p.x, r.x);
    if (r.w === 22) {
      const y = r.y || -CIELO, h = r.y + r.h - y;
      // El corte, con musgo, mira al hueco.
      im.pieza('tronco', r.w, h, () => pintarTronco, x, y).setFlipY(!r.y);
    } else im.figura('rodillo', x + r.w / 2, r.y + r.h / 2).setOrigin(0.5).setScale(r.w / 10, r.h / 10).setAngle(Math.round(x / 5) * 25);
  }
}
