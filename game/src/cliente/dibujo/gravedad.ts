// Lo que cambia para dónde se cae o empuja por el aire: zonas de gravedad, impulsores, marcadores que dan vuelta y vientos.
import { CIELO, Cuadro } from './cuadro';
import { TONO_GRAVEDAD, flechasGravedad, pintarGiro, pintarGravedad, pintarImpulsor, pintarVentilador } from './piezas/gravedad';

export function zonas({ f, detras, im, ahora }: Cuadro): void {
  for (const q of f.gravedades) {
    const y = q.y || -CIELO, h = q.y + q.h - y;
    im.pieza(`gravedad-${q.fuerza < 0}-${q.fuerza < 1}-${q.activo}`, q.w, h, () => pintarGravedad(q.fuerza, q.activo), q.x, y).setDepth(-1.5);
    if (!q.activo) continue;
    detras.fillStyle(TONO_GRAVEDAD(q.fuerza), 0.6);
    // Livianas suben despacio; pesadas bajan rápido.
    const fase = ahora / (q.fuerza < 0 ? 40 : q.fuerza < 1 ? 90 : 25);
    flechasGravedad(q.w, h, q.fuerza, fase, (a1, b1) => detras.fillRect(q.x + a1, y + b1, 1, 1.5));
  }
}

export function impulsores({ f, g, im, ahora }: Cuadro): void {
  for (const q of f.impulsores) {
    im.pieza('impulsor', q.w, 10, () => pintarImpulsor, q.x, q.techo ? q.y : q.y - 5, q.dir < 0).setFlipY(q.techo);
    // Dos puntas que marcan para dónde lanza.
    const paso = Math.floor(ahora / 160) % 3;
    for (let i = 0; i < 2; i++) {
      g.fillStyle(0xd9528a, paso === i ? 1 : 0.35);
      const m = q.x + q.w / 2 + q.dir * (i * 5 - 2);
      for (let k = -2; k <= 2; k++) g.fillRect(m - q.dir * Math.abs(k), q.techo ? q.y + 17 + i * 3 + k : q.y - 12 - i * 3 + k, 1.5, 1);
    }
  }
}

export function giros({ f, im }: Cuadro): void {
  for (const q of f.giros) im.pieza(`giro-${q.arriba}`, q.w, q.h, () => pintarGiro(q.arriba), q.x, q.y);
}

export function vientos({ f, g, frente, im, ahora, camara }: Cuadro): void {
  for (const v of f.vientos) {
    const sube = v.dir === 'arriba', largo = sube ? v.h : v.w, lado = sube ? v.w : v.h, s = v.dir === 'izq' ? -1 : 1;
    // Ventilador al pie de la corriente.
    const giro = v.activo ? Math.floor(ahora / 50) % 3 : 0;
    const base = im.pieza(`ventilador-${v.activo}-${giro}`, lado, 8, () => pintarVentilador(v.activo, giro), v.x, v.y + v.h - 8);
    if (!sube) base.setOrigin(0.5).setAngle(s > 0 ? 90 : -90).setPosition(s > 0 ? v.x + 4 : v.x + v.w - 4, v.y + v.h / 2);
    if (!v.activo) continue;
    if (v.queda) { // cuánto aire queda: una barra que se vacía, siempre dentro de la pantalla
      const c = camara.worldView, x = v.x + v.w / 2 - 17, y = Math.max(v.y + 8, Math.min(v.y + v.h - 28, c.bottom - 32));
      frente.fillStyle(0x2f5b60).fillRect(x, y, 34, 7).fillStyle(0xf2b632).fillRect(x + 1, y + 1, v.queda * 4, 5);
    }
    const n = Math.ceil((v.w * v.h) / 500);
    for (let i = 0; i < n; i++) {
      const p = (i * 53 + ahora / 9) % largo, q = 3 + (i * 29) % (lado - 6);
      g.fillStyle(0xffffff, 0.75 * Math.min(1, (largo - p) / 20));
      if (sube) g.fillRect(v.x + q, v.y + v.h - p - 8, 1, 8); else g.fillRect(s > 0 ? v.x + p : v.x + v.w - p - 8, v.y + q, 8, 1);
    }
  }
}
