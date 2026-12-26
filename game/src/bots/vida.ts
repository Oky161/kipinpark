// Lo que hace que un bot no parezca trabado: deja de temblar si va y viene en el lugar, y hace un gesto cada tanto si no tiene nada que hacer.
import type { Caja } from '../sim/tipos';
import type { Jugador, Mundo } from '../sim/mundo';
import { DER, Equipo, IZQ, SALTAR, T } from './equipo';

/** Pasos que se miran para atrás, cuántas vueltas en ese rato son temblar, y cuánto descansa. */
const RATO = 120, VUELTAS = 5, DESCANSO = 150;
/** Pasos que se le deja temblar la primera vez, por si estaba por resolverlo, y las siguientes. */
const PACIENCIA = 150, OTRA_VEZ = 8;
/** Pasos quieto antes del primer gesto. */
const ABURRE = 110;

interface Animo { s: number; vueltas: number[]; tiembla: number; descansa: number; quieto: number; proximo: number }

export class Vida {
  private animos = new Map<number, Animo>();
  private de(id: number): Animo {
    if (!this.animos.has(id)) this.animos.set(id, { s: 0, vueltas: [], tiembla: 0, descansa: 0, quieto: 0, proximo: ABURRE + (id * 37) % 60 });
    return this.animos.get(id)!;
  }

  /** Si lleva rato yendo y viniendo sin moverse del lugar, se queda quieto un momento y después prueba de nuevo. */
  calmar(m: Mundo, j: Jugador, e: Equipo, pide: number): number {
    // Mientras las personas se mueven puede estar haciéndoles lugar.
    const activas = e.gente(m).some((q) => e.quieto(q) < 40);
    const a = this.de(j.id), s = pide & DER ? 1 : pide & IZQ ? -1 : 0;
    if (a.descansa > 0 && j.piso) { a.descansa--; return 0; }
    if (s && a.s === -s) a.vueltas.push(m.tick);
    if (s) a.s = s;
    a.vueltas = a.vueltas.filter((t) => m.tick - t < RATO);
    if (a.vueltas.length < VUELTAS || ++a.tiembla < (activas ? PACIENCIA + 100 : PACIENCIA) || !j.piso) return pide;
    a.tiembla -= OTRA_VEZ;
    a.vueltas = [];
    a.descansa = DESCANSO;
    return 0;
  }

  /** Sin nada que hacer, mira a la persona o pega un saltito. Solo donde no puede molestar ni cambiar nada. */
  gesto(m: Mundo, j: Jugador, e: Equipo, pide: number): number {
    const a = this.de(j.id);
    if (pide || !j.piso || a.descansa > 0 || e.gente(m).some((q) => e.quieto(q) < 60)) { a.quieto = 0; return pide; }
    if (++a.quieto < a.proximo || !tranquilo(m, j)) return 0;
    a.quieto = 0;
    a.proximo = 90 + ((m.tick * 7 + j.id * 53) % 130);
    const [cerca] = e.gente(m).sort((p, q) => Math.abs(p.x - j.x) - Math.abs(q.x - j.x)), s = cerca && cerca.x < j.x ? -1 : 1;
    // Primero la mira; si ya la estaba mirando, salta.
    return j.dir !== s ? (s > 0 ? DER : IZQ) : SALTAR;
  }
}

/** ¿Puede saltar en el lugar sin tocar nada? */
function tranquilo(m: Mundo, j: Jugador): boolean {
  const r = m.reglas;
  if (r.cuerda || r.energia || r.semaforo || m.dormido || r.turnos || r.vuelo || r.girar || r.mano || r.camara !== undefined || j.s < 0 || j.en || m.jefe || m.poder(j) || m.farol.de === j.id || m.tiros.length || m.rayos.length || m.fantasmas.length || m.pisos.length) return false;
  const cerca = (c: Caja, d: number) => c.x < j.x + j.w + d && j.x - d < c.x + c.w && c.y < j.y + j.h + T && j.y - 3 * T < c.y + c.h;
  const cosas: Caja[][] = [m.botones, m.ascensores, m.plataformas, m.puentes, m.pisos, m.bloques, m.prohibidos, m.espinas, m.bichos, m.rocas, m.vientos, m.gravedades, m.pelotas, m.dianas, m.semillas, m.relojes, m.poderes, m.tamanos, m.resortes, m.impulsores, m.giros, m.ladrillos, m.escudos];
  if (cosas.some((l) => l.some((c) => cerca(c, 6))) || (m.farol.de < 0 && cerca({ x: m.farol.x, y: m.farol.y, w: 10, h: 12 }, T))) return false;
  if (m.jugadores.some((q) => q !== j && !q.dentro && cerca(q, 4) && q.y !== j.y)) return false;
  // Firme abajo y aire arriba, también a los costados.
  const celda = (x: number, y: number) => m.nivel.mapa[Math.floor(y / T)]?.[Math.floor(x / T)] ?? '.';
  return [j.x - 4, j.x + j.w + 4].every((x) => celda(x, j.y + j.h + 2) === '#' && [1, 2, 3].every((k) => celda(x, j.y + j.h - 2 - k * T) === '.'));
}
