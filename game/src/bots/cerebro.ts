// Los bots de la sala: qué niveles saben jugar y qué aprieta cada uno. Corre en el navegador del host. Pura: sin red, reloj ni pantalla.
import { DER, IZQ, Mundo, SALTAR } from '../sim/mundo';
import { carro } from './carro';
import { compartido, Hace, porElTecho, unSoloTuki } from './compartido';
import { comun, crecer, plataforma, resorte } from './comun';
import { acompana, Equipo, Juega, T } from './equipo';
import { escalon } from './escalon';
import { mano } from './mano';
import { pasar, soltarse } from './andar';
import { cubierto, bichos, cadaUna, canon, corre, detras, iman, montacargas, muelle, pase, primero, puerta, relojes, sube } from './tramos';
import { vuela } from './rastro';
import { corral, repisa, semillas, suCaja } from './saltos';
import { rodador } from './rodador';
import { techo } from './techo';

const desdeAbajo = comun({ antes: primero(repisa(15, 17, 4), puerta(0, 1, 27, false, true)) });
const JUEGAN: Record<string, Juega | { hace: Hace }> = {
  '01-un-hombro-amigo': escalon,
  '02-empujon': comun(),
  '03-subida-completa': comun({ antes: sube }),
  '04-pisos-timidos': comun({ antes: puerta(0, 1, 17, true) }),
  '05-todos-a-una': comun({ antes: resorte }),
  '06-puente-apurado': comun({ antes: corre(20, 30, 37), desde: 30, par: { suelta: 1, fija: 2, espera: [30, 37], va: (m, j) => pasar(m, j, m.botones[2].x + 4) } }),
  '07-la-ronda': comun({ antes: primero(semillas, bichos) }),
  '08-detras-del-escudo': comun({ antes: canon(2, 1, 44, 54) }),
  '09-contra-la-corriente': comun({ par: { suelta: 0, fija: 1 } }),
  '10-el-transbordador': comun({ antes: primero(muelle(12, 30), montacargas(1)) }),
  '12-quietos': comun(),
  '13-a-oscuras': comun(),
  '14-se-viene-la-niebla': comun({ par: { suelta: 1, fija: 2 } }),
  '15-un-solo-tuki': { hace: unSoloTuki },
  '16-paso-de-luna': comun(),
  '17-puntos-de-control': comun({ antes: bichos }),
  '18-cruce-largo': comun({ antes: primero(plataforma(25, 39), (m, j, e) => (m.farol.de < 0 ? null : cubierto(57, 60)(m, j, e))) }),
  '19-camara-en-movimiento': comun({ antes: primero(puerta(0, 1, 19), puerta(2, 3, 47)) }),
  '20-gomosos-y-erizos': comun({ antes: primero(corral(13, 19, true), corral(33, 44, false)) }),
  '21-cajas-de-colores': comun(),
  '22-ventiladores': comun({ par: { suelta: 1, fija: 0 } }),
  '23-escudo': comun({ antes: detras }),
  '24-rayos': comun({ antes: puerta(0, 1, 38), desde: 40 }),
  '26-chicos-y-grandes': comun({ antes: crecer(42, 58) }),
  '27-aleteo': comun({ antes: vuela }),
  '30-por-turnos': comun({ par: { suelta: 0, fija: 1 } }),
  '31-contra-reloj': comun({ antes: semillas }),
  '32-pelota': comun({ antes: pase(21, 26) }),
  '33-no-tocar': comun(),
  '34-todo-junto': comun({ antes: primero(suCaja(13), (m, j, e) => (m.botones[0].activo && j.x > 46 * T ? primero(corral(61, 71, false), sube)(m, j, e) : null)), par: { suelta: 1, fija: 0 } }),
  '36-una-para-cada-uno': comun({ antes: cadaUna(27) }),
  '38-desde-abajo': (m, j, e) => soltarse(m, j, desdeAbajo(m, j, e), 27, 30),
  '39-cada-uno-la-suya': comun({ antes: semillas }),
  '40-un-reloj-cada-uno': comun({ antes: primero(relojes, puerta(0, 1, 48)) }),
  '41-liviano-y-pesado': comun({ par: { suelta: 1, fija: 0 } }),
  '52-por-el-techo': comun({ par: { suelta: 1, fija: 2 } }),
  '54-el-iman': comun({ antes: iman }),
  '73-un-tuki-por-el-techo': { hace: porElTecho },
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
      if (typeof juega === 'object') { salen.set(id, compartido(m, id, e, juega.hace) | sube(id)); continue; }
      const j = m.jugadores.find((q) => q.id === id);
      if (!j) continue;
      const pide = j.dentro || j.muerto ? 0 : e.enElAire(m, j, e.bajando(m, j) ?? juega(m, j, e));
      if (j.piso && !(pide & (DER | IZQ))) e.paro(j);
      salen.set(id, pide | sube(id));
    }
    return salen;
  }
}
