// Los bots de la sala: qué niveles saben jugar y qué aprieta cada uno. Corre en el navegador del host. Pura: sin red, reloj ni pantalla.
import { mitades } from './mitades';
import { CLASICOS, clasico, esClasico, Reparto } from './clasicos/indice';
import { Vida } from './vida';
import { paredesAltas } from './altas';
import { botasYGuantes, cajaLista, casco, conAlas, hastaElCasco, hastaLasAlas, montacargas as montacargasSolo, unPar } from './cosas';
import { puenteAgrietado } from './puente';
import { alasYViento } from './viento';
import { aLaLampara, aletea, cajaNoSube, cajaTapa, porAbajo, PUAS, volar } from './vuelo';
import { DER, IZQ, Jugador, Mundo, SALTAR, T } from '../sim/mundo';
import { compartido, Hace, mirando, porElTecho, unSoloTuki } from './compartido';
import { comun, crecer, pies } from './comun';
import { acompana, Equipo, Juega, BAJAR } from './equipo';
import { escalon } from './escalon';
import { aLaMitad, deEspaldas, deUnaMano, esclusa, mediosPuentes, relevoDeAire } from './caminos';
import { cabina, enTecho } from './cabina';
import { Campana, campana } from './campana';
import { carro } from './carro';
import { despierto } from './despierto';
import { guardar } from './guardar';
import { alMismoPaso, enCordada } from './cuerda';
import { idaYVuelta } from './ida-y-vuelta';
import { mano } from './mano';
import { hacia, pasar, pulso } from './andar';
import { bichos, canon, corre, detras, iman, pase, primero, puerta, relojes, sube } from './tramos';
import { cuida, vuela } from './rastro';
import { semillas } from './saltos';
import { hueco, porArribaOAbajo } from './chicos';
import { cubierto } from './poderes';
import { rodador } from './rodador';
import { salida, sumarse } from './salida';
import { tragon } from './tragon';
import { contrapeso, dosSubidas, enPares, quietosArriba, sotano, tirarCaja } from './salas';
import { atajar, livianoArriba, relojesParaOtro, semillasEnElAire } from './lejos';
import { pelotaQueVuelve } from './pelota';
import { guardados } from './guardados';
import { conRepisa } from './repisa';
import { deAUnoConBotas } from './turnarse';
import { dosCajas } from './dos-cajas';
import { barra } from './barra';
import { aCiegas } from './a-ciegas';
import { cadena } from './cadena';
import { lanzaYGira } from './lanzar-girar';
import { empujados } from './empujados';
import { cajaPorElPuente, pegados, relojYSemillas } from './presion';
import { conEspalda, vigila } from './cinta';
import { elDueno } from './duenos';
import { aterrizar } from './aterrizar';
import { juegaCabezazo } from './cabezazo';
import { enCuadro } from './cuadro';
import { dormidos } from './dormidos';
import { carroEnLaLuna } from './luna';
import { botasYCuerda } from './soga';
import { escudoYGaleria } from './tunel';
import { bajoFlecha, cajaColgada, deCabeza, delPrimero, foso, giranJuntos, hacerPie, orillas, porElHueco } from './techo';

/** Los botones de un canal, de izquierda a derecha. */
const enCanal = (canal: string, k: number) => (m: Mundo) => m.botones.filter((b) => b.canal === canal).sort((a, b) => a.x - b.x)[k];
const JUEGAN: Record<string, Juega | { hace: Hace }> = {
  '01-un-hombro-amigo': escalon,
  '02-empujon': comun(),
  '03-subida-completa': comun({ antes: sube }),
  '04-pisos-timidos': comun({ antes: puerta(0, 1, 17, true) }),
  '06-puente-apurado': comun({ antes: corre(20, 30, 37), desde: 30, par: { suelta: 1, fija: 2, espera: [30, 37], va: (m, j) => pasar(m, j, m.botones[2].x + 4) } }),
  '07-la-ronda': comun({ antes: primero(semillas, bichos) }),
  '08-detras-del-escudo': comun({ antes: canon(2, 1, 44, 54) }),
  '09-contra-la-corriente': comun({ par: { suelta: 0, fija: 1 } }),
  '12-quietos': comun(),
  '13-a-oscuras': comun(),
  '14-se-viene-la-niebla': comun({ par: { suelta: 1, fija: 2 } }),
  '15-un-solo-tuki': { hace: unSoloTuki },
  '21-cajas-de-colores': comun(),
  '22-ventiladores': comun({ par: { suelta: 1, fija: 0 } }),
  '23-escudo': comun({ antes: detras }),
  '24-rayos': comun({ antes: puerta(0, 1, 38), desde: 40 }),
  '26-chicos-y-grandes': comun({ antes: crecer(42, 58) }),
  '27-aleteo': comun({ antes: vuela }),
  '32-pelota': comun({ antes: pase(21, 26) }),
  '39-cada-uno-la-suya': comun({ antes: semillas }),
  '40-un-reloj-cada-uno': comun({ antes: primero(relojes, puerta(0, 1, 48)) }),
  '52-por-el-techo': comun({ par: { suelta: 1, fija: 2 } }),
  '54-el-iman': comun({ antes: iman }),
  '73-un-tuki-por-el-techo': { hace: porElTecho },
  '197-que-nadie-salte': comun({ entre: () => [0, 14 * T] }),
  '134-la-lampara-del-sotano': comun({ antes: sotano(7) }),
  '133-debajo-del-ascensor': comun({ antes: primero(quietosArriba, sube) }),
  '121-piso-prestado': comun({ antes: enPares({ arriba: 7 * T, abajo: 10 * T, borde: 12 * T, saltos: [[122, 10 * T], [144, 9 * T], [176, 8 * T]] }) }),
  '64-ida-y-vuelta': comun({ antes: idaYVuelta }),
  '125-falta-uno': comun({ antes: tirarCaja(12, 7) }),
  // Al pozo de la lámpara baja una persona: ellos esperan arriba.
  '127-una-sola-caja': comun({ antes: (m, j, e) => (m.farol.de >= 0 ? puerta(0, 1, 25)(m, j, e) : null), entre: (m, _j, e) => [e.gente(m).some((q) => m.bloques[0].y < 9 * T && q.x > m.bloques[0].x) ? m.bloques[0].x + 60 : 7 * T + 2, Infinity] }),
  '126-abajo-esta-la-lampara': comun({ entre: (m) => [0, m.bloques[0].y < 9 * T ? 16 * T : Infinity] }),
  '136-la-lampara-del-pozo': comun({ entre: (m) => [0, m.bloques[0].y < 9 * T ? m.bloques[0].x - 16 : Infinity] }),
  '137-el-boton-pide-a-todos': comun({ antes: contrapeso(0, 1) }),
  '138-un-solo-viaje': comun({ entre: (m) => [0, m.ascensores[0].trabado ? Infinity : 15 * T] }),
  '48-todos-al-carro': carro,
  '145-un-banderin-de-cada-lado': comun({ antes: mediosPuentes(0, 1) }),
  '128-dos-puertas-un-boton': comun({ antes: esclusa(0, 1), sobran: (_m, e) => e.tareas.has('esclusa'), entre: (_m, _j, e) => [e.tareas.has('esclusa') ? 22 * T : 0, Infinity] }),
  '147-de-una-sola-mano': comun({ antes: deUnaMano(0, 12, 7, 30) }),
  '146-hasta-la-mitad': comun({ antes: aLaMitad }),
  '25-no-le-des-la-espalda': comun({ antes: deEspaldas(0, 1, [9, 15]) }),
  '63-pisos-que-se-turnan': comun({ antes: dosSubidas }),
  '65-relevo-de-aire': comun({ antes: relevoDeAire }),
  '28-mano-larga': mano,
  '53-unos-arriba-otros-abajo': bajoFlecha(14, 20, 'colgada', comun({ antes: primero(cajaColgada(1, 17 * T - 6, 4 * T + 2), (m, j, e) => (m.bloques[0].s < 0 ? orillas(1, 2, 24, 32)(m, j, e) : null)) })),
  '55-todos-de-cabeza': comun({ antes: deCabeza(0, 14, 20) }),
  '132-espinas-de-los-dos-lados': comun({ antes: giranJuntos([[1, 4, 11], [-1, 13, 20], [1, 23, 30], [-1, 32, 40]]), entre: (_m, j) => [j.x > 31 * T ? 32 * T + 4 : 0, Infinity] }),
  '92-romper-el-techo': comun({ antes: primero(delPrimero, foso(13, 15), porElHueco(22, 6, 7)) }),
  '51-hagan-pie': comun({ antes: hacerPie(14, 16, 10) }),
  '50-cuesta-arriba': comun(),
  '124-con-la-caja-a-cuestas': comun({ antes: pegados([26, 58]) }),
  '19-camara-en-movimiento': comun({ antes: cajaPorElPuente(13, 15, 22) }),
  '31-contra-reloj': comun({ antes: relojYSemillas }),
  '170-liviano-arriba': comun({ antes: livianoArriba(13, 6, 18) }),
  '171-se-pasa-de-largo': comun({ antes: atajar(7, 8, 16, 11) }),
  '172-dos-relojes-en-el-camino': comun({ antes: relojesParaOtro(17, 21, 36, 8) }),
  '43-semillas-en-el-aire': comun({ antes: semillasEnElAire({ x: 7, fila: 8, muro: 16, espera: 33 }) }),
  '168-la-pelota-vuelve': comun({ antes: pelotaQueVuelve(10, 18, 27.3) }),
  '11-atados': comun({ antes: enCordada(22) }),
  '123-al-mismo-paso': comun({ antes: alMismoPaso }),
  '131-el-de-la-cabina': comun({ antes: cabina, entre: (m) => [0, m.jugadores.some((q) => enTecho(q) || q.x > 11 * T) ? Infinity : 10 * T - 13] }),
  '29-poca-energia': guardar,
  ...Object.fromEntries(Object.keys(CLASICOS).map((id) => [id, clasico(id)])),
  '198-mitad-y-mitad': comun({ antes: mitades([
    { atras: enCanal('a', 0), adelante: enCanal('a', 1), de: 18, a: 19 },
    { atras: enCanal('c', 0), adelante: enCanal('c', 1), de: 42, a: 49 },
    { atras: enCanal('f', 0), adelante: enCanal('f', 1), de: 100, a: 101, caja: true }]) }),
  '155-uno-despierto-por-vez': comun({ antes: despierto }),
  '78-aleteo-a-oscuras': comun({ antes: aletea, entre: () => [0, 10 * T] }),
  '129-un-hueco-chiquito': comun({ antes: hueco, entre: (_m, j) => (j.x >= 26 * T ? [27 * T, Infinity] : [0, 6 * T]) }),
  '160-dos-paredes-altas': comun({ antes: paredesAltas }),
  '161-por-arriba-o-por-abajo': comun({ antes: porArribaOAbajo }),
  '162-la-caja-no-sube': comun({ antes: cajaNoSube, entre: () => [0, 8 * T] }),
  '176-un-solo-par-de-botas': comun({ antes: unPar, entre: () => [0, 8 * T] }),
  '44-botas-y-guantes': comun({ antes: botasYGuantes, entre: (m, j) => (!m.compuertas[0].abierta ? [0, 8 * T] : !cajaLista(m) && j.x < 24 * T ? [0, 23 * T] : [0, Infinity]) }),
  '45-casco': comun({ antes: casco, entre: hastaElCasco }),
  '46-con-alas': comun({ antes: conAlas, entre: hastaLasAlas }),
  '130-puente-agrietado': comun({ antes: puenteAgrietado, entre: (_m, j) => (j.x > 24 * T ? [27 * T + 2, Infinity] : [0, 3 * T]) }),
  '175-el-montacargas': comun({ antes: montacargasSolo }),
  '90-alas-y-viento': comun({ antes: alasYViento, entre: (_m, j) => (j.x > 38 * T - 11 ? [38 * T, Infinity] : [0, 4 * T]) }),
  '163-tiros-por-la-espalda': comun({ antes: cubierto(7 * T, 11 * T, 22 * T), entre: (m, j) => (pies(j) > 7 * T + 2 ? [22 * T, Infinity] : [0, m.escudos[0].de ? (m.botones[0].activo ? Infinity : 10 * T) : 6 * T]) }),
  '100-escudo-a-oscuras': comun({ antes: escudoYGaleria }),
  '104-de-espaldas-en-la-cinta': vigila(comun({ antes: conEspalda })),
  '101-el-dueno-tiene-que-crecer': comun({ antes: elDueno }),
  '103-botas-y-cuerda': comun({ antes: botasYCuerda }),
  '102-cargar-al-dormido': dormidos,
  '105-cabezazo-desde-el-techo': juegaCabezazo,
  '106-aterrizar-antes-de-dormir': aterrizar,
  '107-un-tuki-en-cuadro': { hace: enCuadro },
  '108-carro-en-la-luna': carroEnLaLuna,
  '109-lanzar-de-cabeza': lanzaYGira,
  '111-techo-a-ciegas': aCiegas,
  '114-atados-y-empujados': comun({ antes: empujados }),
  '115-lanzados-en-verde': cadena,
  '193-el-casco-no-cruza': comun({ antes: deAUnoConBotas }),
  '194-un-tuki-y-dos-cajas': { hace: dosCajas },
  '195-barra-corta-camino-largo': barra,
  '196-alguien-que-empuje': comun({ antes: primero(guardados, conRepisa(34, 37, 8, 10)) }),
  '117-el-tragon': (m, j, e) => (m.jefe!.vencido ? acompana(m, j, e) : tragon(m, j, e)),
  '70-el-rodador': (m, j, e) => (m.jefe!.vencido ? acompana(m, j, e) : rodador(m, j, e.bots)),
};
/** En los que tienen campana, lo propio de cada uno. */
const CAMPANAS: Record<string, Campana> = {
  // El botón también sostiene el puente: no lo sueltan hasta que volvió quien trae la lámpara.
  '125-falta-uno': { desde: 12.2 },
  '129-un-hueco-chiquito': { desde: 26, si: (m) => m.jugadores.every((q) => q.y + q.h <= 9 * T) },
  '161-por-arriba-o-por-abajo': { desde: 19, si: (m) => m.bloques[0].y > 10 * T + 2 },
  '162-la-caja-no-sube': { si: cajaTapa, busca: (m, j) => aLaLampara(m, j), va: porAbajo },
  '160-dos-paredes-altas': { solo: true },
  '53-unos-arriba-otros-abajo': { desde: 31, si: (m) => m.jugadores.every((q) => q.s > 0) },
  '172-dos-relojes-en-el-camino': { cerca: 4, si: (m) => m.jugadores.every((q) => q.y < 8 * T - 1) },
  '55-todos-de-cabeza': { si: (m) => m.bloques[0].y > 5 * T && !m.volteado && m.jugadores.every((q) => q.y > 12 * T) },
  '63-pisos-que-se-turnan': { si: (m) => m.jugadores.every((q) => q.y + q.h <= 5 * T + 2) },
  '25-no-le-des-la-espalda': { desde: 26 },
  '65-relevo-de-aire': { desde: 24, si: (m) => m.jugadores.every((q) => q.y < 7 * T) },
  '78-aleteo-a-oscuras': { si: (m) => !m.semillas.length && m.jugadores.every((q) => q.y < 16 * T || (q.x > 11.5 * T && q.x < 51 * T)), busca: (m, j) => aLaLampara(m, j), va: (m, j, x) => (j.y < 13 * T || j.y > 15 * T || (m.vidrio && (j.x - m.vidrio.x) * (x - m.vidrio.x) < 0) || Math.abs(j.x - x) > 10 * T ? volar(m, j, 6, 13, PUAS) : hacia(j, x)) },
  '196-alguien-que-empuje': { solo: true },
  '145-un-banderin-de-cada-lado': { desde: 22 },
  '146-hasta-la-mitad': { desde: 22.1 },
  '106-aterrizar-antes-de-dormir': { desde: 35 },
  '101-el-dueno-tiene-que-crecer': { desde: 32.3 },
  '40-un-reloj-cada-uno': { desde: 53, solo: true },
  '102-cargar-al-dormido': { desde: 26 },
  '131-el-de-la-cabina': { desde: 32.5 },
  '132-espinas-de-los-dos-lados': { desde: 32, si: (m) => !m.volteado },
  '163-tiros-por-la-espalda': { desde: 23 },
  '168-la-pelota-vuelve': { desde: 20, si: (m) => m.dianas[0].activo && m.jugadores.every((q) => q.y > 12 * T) },
  '170-liviano-arriba': { desde: 20 },
  '171-se-pasa-de-largo': { si: (m) => m.jugadores.every((q) => q.y > 13 * T) },
  '193-el-casco-no-cruza': { desde: 23 },
  '90-alas-y-viento': { desde: 37 },
  '155-uno-despierto-por-vez': { desde: 23, si: (m) => m.botones.some((b) => b.fijo && b.activo) },
  // Los que cruzan ya esperan arriba del botón.
  '195-barra-corta-camino-largo': { si: () => false },
  '31-contra-reloj': { va: (m, j, x) => (j.y + j.h > 8 * T ? pasar(m, j, x) : j.x > 44 ? IZQ : pulso(m, BAJAR)), si: (m) => !m.semillas.length && m.jugadores.every((q) => q.y < 10 * T) },
  '130-puente-agrietado': { desde: 25.9 },
  '121-piso-prestado': { desde: 48 },
  '197-que-nadie-salte': { espera: 22.6, hasta: (m) => (m.jugadores.find((q) => q.id === m.farol.de)?.x ?? 1e6) < 22 * T },
};
/** Con un personaje para todos no hay papeles que repartir. */
const SOLO: Reparto = { son: () => true, espera: 0 };
/** Donde vuelven todos juntos saltando pozos: quien trae la lámpara espera que haya lugar. */
const CON_FILA = new Set(['13-a-oscuras']);
/** ¿Los bots saben jugar este nivel? */
export const sabenJugar = (id: string): boolean => id in JUEGAN;

/** Piensa por todos los bots de una partida. Se arma uno nuevo con cada intento. */
export class Cerebro {
  private equipo: Equipo;
  constructor(private nivel: string, bots: Iterable<number>) { this.equipo = new Equipo(new Set(bots)); }

  private vida = new Vida();
  /** Pasos que esperó quien trae la lámpara. */
  private espera = 0;
  /** Trae la lámpara y adelante hay un pozo con alguien justo del otro lado: chocarían en el aire y se perdería. Espera un poco. */
  private hayFila(m: Mundo, j: Jugador, pide: number): boolean {
    const s = pide & DER ? 1 : pide & IZQ ? -1 : 0, fila = m.nivel.mapa[Math.floor((j.y + j.h + 2) / T)] ?? '';
    const piso = (k: number) => '#-~<>'.includes(fila[Math.floor((j.x + j.w / 2 + s * k * T) / T)] ?? '#');
    const espera = !!s && j.piso && this.espera < 120 && (!piso(1) || !piso(2)) && m.jugadores.some((q) => q !== j && !q.dentro && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 5.5 * T && Math.abs(q.y - j.y) < 3 * T);
    this.espera = espera ? this.espera + 1 : Math.max(0, this.espera - (j.piso ? 0 : 3));
    return espera;
  }
  /** Pasos que lleva cada bot sin nada que hacer. */
  private parado = new Map<number, number>();
  /** Lo que aprieta cada bot en el próximo paso. `entradas`: lo que aprietan las personas. */
  pensar(m: Mundo, entradas: ReadonlyMap<number, number>): Map<number, number> {
    const e = this.equipo, juega = JUEGAN[this.nivel], salen = new Map<number, number>();
    if (!juega || !e.bots.size || m.fase !== 'jugando') return salen;
    e.mirar(m, entradas);
    // El salto se mantiene mientras sube, para que sea entero.
    const sube = (id: number) => { const j = m.jugadores.find((q) => q.id === id) ?? m.jugadores[0]; return j.salto && j.vy * j.s < 0 ? SALTAR : 0; };
    for (const id of e.bots) {
      // Pasa de mano en mano: solo aprieta quien lo tiene, y quien saltó lo sostiene.
      if (m.relevo && esClasico(this.nivel)) {
        const suyo = m.mandos[m.relevo.de].id === id, salto = m.mandos[m.relevo.salto].id === id;
        salen.set(id, (suyo ? CLASICOS[this.nivel](m, m.jugadores[0], SOLO) : 0) | (salto ? sube(id) : 0));
        continue;
      }
      if (m.mandos.length && esClasico(this.nivel)) { salen.set(id, compartido(m, id, e, (q) => CLASICOS[this.nivel](mirando(q), q.jugadores[0], SOLO), 8) | sube(id)); continue; }
      if (typeof juega === 'object') { salen.set(id, compartido(m, id, e, juega.hace) | sube(id)); continue; }
      const j = m.jugadores.find((q) => q.id === id);
      if (!j) continue;
      // Con piezas que caen, las teclas son para la pieza y no para el personaje.
      if (m.encastre && !m.abierto && esClasico(this.nivel)) { salen.set(id, CLASICOS[this.nivel](m, j, SOLO)); continue; }
      let pide = j.dentro || j.muerto ? 0 : esClasico(this.nivel) ? juega(m, j, e) : e.enElAire(m, j, e.bajando(m, j) ?? salida(m, j) ?? campana(m, j, e, CAMPANAS[this.nivel]) ?? juega(m, j, e));
      if (m.farol.de === id && CON_FILA.has(this.nivel) && this.hayFila(m, j, pide)) pide = 0;
      // Lleva un rato parado mientras otros hacen fuerza para salir: va a sumarse.
      const parado = pide === 0 && j.piso ? (this.parado.get(id) ?? 0) + 1 : 0;
      this.parado.set(id, Math.min(parado, 91));
      if (parado > 90 && !esClasico(this.nivel)) { const x = sumarse(m, j); if (x !== null) pide = cuida(m, j, e.sobre(m, j) ? e.despejar(m, j) : e.pasar(m, j, x)); }
      pide = this.vida.gesto(m, j, e, this.vida.calmar(m, j, e, pide));
      if (j.piso && !(pide & (DER | IZQ))) e.paro(j);
      salen.set(id, pide | sube(id));
    }
    return salen;
  }
}
