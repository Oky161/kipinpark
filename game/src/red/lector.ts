// Lado del invitado: de los mensajes a las fotos.
import type { Foto } from '../sim/mundo';
import { ATRAS } from './anfitrion';
import { aplicarCambios } from './cambios';
import type { Paquete } from './host';
import { esObjeto, leerPaquete } from './validacion';

/** Cuántas fotos se guardan: con margen sobre lo más atrás que puede mirar el host. */
const GUARDADAS = ATRAS + 30;

/**
 * Arma cada foto con otra anterior y lo que cambió. Si falta la anterior, pide una entera con `pedir`.
 * Las del canal rápido dicen de qué partida son (`p`) y contra cuál se armaron (`de`); las del confiable van siempre contra la que salió antes.
 */
export class Lector {
  private fotos = new Map<number, Foto>();
  private partida = 0;
  private perdidas = 0;
  /** Número de la última foto armada: es la que se le confirma al host. */
  ultima = 0;

  constructor(private niveles: number, private pedir: () => void) {}

  leer(d: unknown): Paquete | null {
    if (!esObjeto(d)) return null;
    const suelta = d.p !== undefined;
    if (d.k === 'cambios' || d.k === 'foto') {
      // De otra partida, repetida o más vieja que la que ya se vio.
      if (!Number.isInteger(d.n) || (suelta && (d.p !== this.partida || d.n === this.ultima)) || d.n < this.ultima) return null;
    }
    let entera: unknown = d;
    if (d.k === 'cambios') {
      const base = this.fotos.get(d.de ?? d.n - 1);
      if (!base) return this.perder();
      try { entera = { k: 'foto', f: aplicarCambios(base, d.c) }; } catch { return this.perder(); }
    }
    const p = leerPaquete(entera, this.niveles);
    if (p?.k === 'foto') this.guardar(d.n, p.f);
    else if (p?.k === 'nivel') { this.fotos.clear(); this.partida = d.p; }
    else if (p?.k === 'espera') this.partida = -1;
    return p ?? (d.k === 'cambios' ? this.perder() : null);
  }

  private guardar(n: number, f: Foto): void {
    this.fotos.set(n, f);
    this.ultima = n;
    this.perdidas = 0;
    for (const v of this.fotos.keys()) if (v <= n - GUARDADAS) this.fotos.delete(v);
  }

  /** Pide de nuevo cada tanto, por si también se perdió el pedido. */
  private perder(): null {
    if (this.perdidas++ % 60 === 0) this.pedir();
    return null;
  }
}
