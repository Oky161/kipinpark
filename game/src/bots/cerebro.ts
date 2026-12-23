// Los bots de la sala: qué niveles saben jugar y qué aprieta cada uno. Corre en el navegador del host. Pura: sin red, reloj ni pantalla.
import { DER, IZQ, Mundo, SALTAR } from '../sim/mundo';
import { carro } from './carro';
import { compartido } from './compartido';
import { acompana, Equipo, Juega } from './equipo';
import { escalon } from './escalon';
import { mano } from './mano';
import { rodador } from './rodador';
import { techo } from './techo';

const JUEGAN: Record<string, Juega | 'compartido'> = {
  '01-un-hombro-amigo': escalon,
  '15-un-solo-tuki': 'compartido',
  '28-mano-larga': mano,
  '48-todos-al-carro': carro,
  '53-unos-arriba-otros-abajo': techo,
  '70-el-rodador': (m, j, e) => (m.jefe!.vencido ? acompana(m, j, e) : rodador(m, j, e.bots)),
};
/** ¿Los bots saben jugar este nivel? */
export const sabenJugar = (id: string): boolean => id in JUEGAN;

/** Piensa por todos los bots de una partida. Se arma uno nuevo con cada intento. */
export class Cerebro {
  private equipo: Equipo;
  constructor(private nivel: string, bots: Iterable<number>) { this.equipo = new Equipo(new Set(bots)); }

  /** Lo que aprieta cada bot en el próximo paso. `entradas`: lo que aprietan las personas. */
  pensar(m: Mundo, entradas: ReadonlyMap<number, number>): Map<number, number> {
    const e = this.equipo, juega = JUEGAN[this.nivel], salen = new Map<number, number>();
    if (!juega || !e.bots.size || m.fase !== 'jugando') return salen;
    e.mirar(m, entradas);
    // El salto se mantiene mientras sube, para que sea entero.
    const sube = (id: number) => { const j = m.jugadores.find((q) => q.id === id) ?? m.jugadores[0]; return j.salto && j.vy * j.s < 0 ? SALTAR : 0; };
    for (const id of e.bots) {
      if (juega === 'compartido') { salen.set(id, compartido(m, id, e) | sube(id)); continue; }
      const j = m.jugadores.find((q) => q.id === id);
      if (!j) continue;
      const pide = j.dentro || j.muerto ? 0 : e.bajando(m, j) ?? juega(m, j, e);
      if (j.piso && !(pide & (DER | IZQ))) e.paro(j);
      salen.set(id, pide | sube(id));
    }
    return salen;
  }
}
