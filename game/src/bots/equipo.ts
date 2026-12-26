// Lo que un bot sabe de los demás: a quién acompaña, qué están haciendo las personas y cómo ir con ellas sin estorbar.
import { ACCION, BAJAR, DER, IZQ, Jugador, Mundo, SALTAR, SOLIDOS, T } from '../sim/mundo';
import { agachate, alPortal, hacia, lleva, pasar, pulso } from './andar';

/** Las teclas de un bot en este paso. */
export type Juega = (m: Mundo, j: Jugador, e: Equipo) => number;

/** Lo que hizo cada persona, en pasos. */
interface Visto { x: number; y: number; quieto: number; salto: number; teclas: number; toco: number }
/** Un paso del camino de una persona. */
export interface Paso { x: number; pies: number; piso: boolean; tick: number }
const NUNCA = 1e6;
/** Píxeles entre uno y otro al acompañar, y cuánto se tiene que alejar la persona para que el bot arranque. */
const AIRE = 18, ARRANCA = 16;
/** Pasos que aguanta tapando el camino antes de pasar por encima. */
const TRABA = 25;
/** Pasos que insiste para el mismo lado al bajarse de otro, y cuánto tiene que durar lo que hace una persona para que un bot le deje el papel o lo tome. */
const BAJA = 60, CAMBIA = 20;

export const vivo = (j: Jugador) => !j.dentro && !j.muerto;

/** ¿Quedó alguien abajo de un ascensor que pide a más de los que faltan subir? Hasta que vuelvan a buscarlo no puede salir. */
export const quedaAbajo = (m: Mundo): boolean => m.ascensores.some((a) => {
  if (a.trabado || m.portal.x < a.x + a.w || m.portal.y > a.base - T) return false;
  const viaja = (q: Jugador) => a.y <= a.tope + 2 * T && q.x + q.w > a.x && q.y + q.h <= a.y + 2;
  const faltan = m.jugadores.filter((q) => vivo(q) && q.x < a.x + a.w && q.y + q.h > a.tope + T + 4 && !viaja(q)).length;
  return faltan > 0 && faltan < a.pide;
});

export class Equipo {
  private visto = new Map<number, Visto>();
  private camina = new Set<number>();
  /** Hacia dónde caminaba cada bot. */
  private iba = new Map<number, number>();
  /** Pasos que lleva cada bot tapándole el camino a una persona, y hacia dónde se corre el que cede el lugar. */
  private trabado = new Map<number, { x: number; cuanto: number }>();
  private cede = new Map<number, { s: number; queda: number }>();
  /** Para qué lado se está bajando cada bot de quien pisa, y desde cuándo. */
  private baja = new Map<number, { s: number; desde: number }>();
  /** Por qué lado se bajó la última vez, y cuándo. */
  private bajo = new Map<number, { s: number; desde: number }>();
  /** Papeles que hace uno solo: si lo tiene una persona, y desde cuándo parece lo contrario. */
  private papeles = new Map<string, { suyo: boolean; duda: number }>();
  /** Los que están volviendo de una caída, hasta que hacen pie. */
  private vuelve = new Set<number>();
  /** Alguna persona ya usó la tecla Acción sobre un compañero: recién ahí los bots también la usan. */
  mano = false;
  /** Cerca de los pozos no salta por encima de nadie ni le tapa la carrera a la persona. */
  cuidado = false;
  /** Por dónde fue cada persona en este intento. Quieta no suma. */
  readonly camino = new Map<number, Paso[]>();
  /** Los que quedaron cortados porque reapareció más atrás: a quien iba adelante todavía le sirven. */
  readonly viejos: Paso[][] = [];
  /** Quién cumple cada tarea que dura varios pasos. */
  readonly tareas = new Map<string, number>();

  constructor(readonly bots: ReadonlySet<number>) {}

  esBot(j: { id: number }): boolean { return this.bots.has(j.id); }
  gente(m: Mundo): Jugador[] { return m.jugadores.filter((j) => !this.esBot(j) && vivo(j)); }
  suyos(m: Mundo): Jugador[] { return m.jugadores.filter((j) => this.esBot(j) && vivo(j) && !this.ocupados.has(j.id)); }
  /** Los que sostienen el vidrio de la lámpara: para lo demás no se cuenta con ellos. */
  ocupados = new Set<number>();

  /** Una vez por paso, antes de decidir. `entradas`: lo que aprieta cada persona. */
  mirar(m: Mundo, entradas: ReadonlyMap<number, number>): void {
    // Se vence aunque el bot esté en otra cosa: si no, ninguno más cedería el paso.
    for (const [id, c] of this.cede) if (--c.queda <= 0 || m.jugadores.some((j) => j.id === id && !vivo(j))) this.cede.delete(id);
    for (const j of m.jugadores) if (j.muerto) this.vuelve.add(j.id); else if (j.piso) this.vuelve.delete(j.id);
    if (m.reglas.vuelo) this.anotar(m);
    const ids = m.mandos.length ? m.mandos.map((q) => q.id) : m.jugadores.map((j) => j.id);
    for (const id of ids) {
      if (this.bots.has(id)) continue;
      const j = m.jugadores.find((q) => q.id === id) ?? m.jugadores[0], t = entradas.get(id) ?? 0;
      const v = this.visto.get(id) ?? { x: j.x, y: j.y, quieto: 0, salto: NUNCA, teclas: 0, toco: NUNCA };
      const igual = v.x === j.x && v.y === j.y && !t;
      this.visto.set(id, { x: j.x, y: j.y, quieto: igual ? v.quieto + 1 : 0, teclas: t,
        salto: t & SALTAR && !(v.teclas & SALTAR) ? 0 : v.salto + 1, toco: t ? 0 : v.toco + 1 });
      if (m.jugadores.some((q) => q.en === id)) this.mano = true;
    }
  }
  private anotar(m: Mundo): void {
    for (const j of m.jugadores) {
      if (this.bots.has(j.id) || j.dentro) continue;
      const c = this.camino.get(j.id) ?? [], u = c[c.length - 1];
      this.camino.set(j.id, c);
      // Lo que terminó mal no se repite.
      if (j.muerto) { if (u && u.tick === m.tick - 1) while (c.length && (!c[c.length - 1].piso || m.tick - c[c.length - 1].tick < 45)) c.pop(); continue; }
      const p = { x: j.x, pies: j.y + j.h, piso: j.piso, tick: m.tick };
      // Reapareció más atrás: el camino sigue desde ahí.
      if (u && Math.abs(u.x - p.x) > 3 * T) { this.viejos.unshift([...c]); let k = c.length; while (k > 0 && !(c[k - 1].piso && Math.abs(c[k - 1].x - p.x) < 2 * T)) k--; c.length = k; }
      if (u && p.piso && u.piso && u.x === p.x && u.pies === p.pies) c[c.length - 1] = p; else c.push(p);
    }
  }
  private de(id: number): Visto { return this.visto.get(id) ?? { x: 0, y: 0, quieto: 0, salto: NUNCA, teclas: 0, toco: NUNCA }; }
  /** Pasos que lleva quieta y sin apretar nada. */
  quieto(j: Jugador): number { return this.de(j.id).quieto; }
  /** Pasos desde que apretó saltar. */
  salto(j: Jugador): number { return this.de(j.id).salto; }
  teclas(id: number): number { return this.de(id).teclas; }
  /** Pasos desde que apretó algo. */
  toco(id: number): number { return this.de(id).toco; }

  /** Le da la tarea al primero de `quienes` y se la deja mientras pueda seguir. */
  toma(tarea: string, j: Jugador, quienes: Jugador[]): boolean {
    const era = this.tareas.get(tarea);
    if (!quienes.some((q) => q.id === era)) {
      if (quienes.length) this.tareas.set(tarea, quienes[0].id); else this.tareas.delete(tarea);
    }
    return this.tareas.get(tarea) === j.id;
  }

  /** Como `toma`, para lo que alcanza con que haga uno: si lo hace una persona, el bot lo suelta; si ella lo deja, lo toma un bot. */
  papel(m: Mundo, nombre: string, j: Jugador, persona: boolean, quienes: Jugador[]): boolean {
    const p = this.papeles.get(nombre) ?? { suyo: persona, duda: m.tick };
    this.papeles.set(nombre, p);
    if (p.suyo === persona) p.duda = m.tick; else if (m.tick - p.duda >= CAMBIA) { p.suyo = persona; p.duda = m.tick; }
    if (!p.suyo) return this.toma(nombre, j, quienes);
    this.tareas.delete(nombre);
    return false;
  }

  /** Acompaña a la persona que va adelante, sin pasarla. `desde` y `hasta`: de dónde a dónde puede ir. `previa`: dónde la espera si todavía no llegó, antes del primer obstáculo. */
  seguir(m: Mundo, j: Jugador, desde = 0, hasta = Infinity, previa = 0): number {
    const [primera] = this.gente(m).sort((a, b) => b.x - a.x);
    if (!primera) return 0;
    const adelanta = primera.x < previa, guia = adelanta ? { x: previa } : primera;
    // Con alguien parado encima no se mueve: lo está usando de escalón.
    if (lleva(m, j)) return 0;
    // Del lado en que ya está, salvo que adelante no pueda ir.
    // Antes de un pozo se queda atrás de la persona, para no taparle la carrera.
    const pozo = this.cuidado && this.carrera(m, guia.x + AIRE);
    const lado = adelanta || pozo || j.x < guia.x || guia.x + AIRE > hasta ? -1 : 1;
    const antes = this.suyos(m).filter((q) => q !== j && (adelanta || pozo || q.x < guia.x || guia.x + AIRE > hasta ? -1 : 1) === lado && this.cerca(q, guia) < this.cerca(j, guia)).length;
    // Con la cámara que avanza hay poco lugar atrás: se aprietan, para no quedar apilados contra el borde.
    const borde = m.camara() < 0 ? 0 : m.camara() + 2, punta = adelanta ? previa : Math.min(hasta, guia.x + lado * AIRE);
    desde = Math.max(desde, borde);
    const aire = borde && lado < 0 ? Math.max(13, Math.min(AIRE, (punta - borde) / Math.max(1, m.jugadores.length))) : AIRE;
    const quiere = adelanta ? this.lugarLibre(m, previa, antes, aire) : punta + lado * aire * antes;
    const x = this.apoyo(m, j, Math.max(desde, quiere)), falta = Math.abs(x - j.x);
    // Parado sobre alguien se baja, para no trabarle el salto.
    if (j.piso && this.sobre(m, j)) return this.despejar(m, j);
    const empuja = this.empuja(m, j), s = empuja && empuja.x > j.x ? -1 : 1, sigue = j.x + s * 4 >= desde && j.x + s * 4 <= hasta && this.hayPiso(m, j, s);
    const t = this.trabado.get(j.id), cuanto = empuja && t?.x === j.x ? t.cuanto + 1 : 0;
    this.trabado.set(j.id, { x: j.x, cuanto });
    // Una persona camina hacia él: le hace lugar y, si no tiene para dónde, le pasa por encima. De a uno, empezando por el que está pegado a ella.
    if (empuja && cuanto > TRABA && this.salto(empuja) > 60 && !this.cede.size && Math.abs(empuja.x - j.x) < 17) this.cede.set(j.id, { s: -s, queda: 150 });
    if (empuja && sigue && !this.cede.has(j.id)) return s > 0 ? DER : IZQ;
    const cede = this.cede.get(j.id);
    if (cede) {
      const pasados = this.gente(m).every((q) => (q.x - j.x) * cede.s < -10 || Math.abs(q.x - j.x) > 60);
      if (!pasados || !j.piso) return (cede.s > 0 ? DER : IZQ) | (j.piso ? pulso(m, SALTAR) : 0);
    }
    if (cede) this.cede.delete(j.id);
    // No entran todos: el que ya está pegado a la fila se queda ahí.
    if (quiere < desde && j.x >= desde && j.piso && this.choca(m, j, Math.sign(x - j.x))) { this.camina.delete(j.id); return 0; }
    // Otro ya está parado en ese lugar: alcanza con quedar al lado.
    if (j.piso && falta < 26 && m.jugadores.some((q) => q !== j && vivo(q) && q.piso && !this.iba.has(q.id) && Math.abs(q.x - x) < 12 && Math.abs(q.y - j.y) < 10)) { this.camina.delete(j.id); this.iba.delete(j.id); return 0; }
    if (falta > ARRANCA || j.x < desde || j.x > hasta) this.camina.add(j.id); else if (falta <= 2) this.camina.delete(j.id);
    // Sobre un pozo sigue para donde iba.
    // Cae justo antes de un pozo: ahí se queda, y lo salta desde el piso.
    const va = x > j.x ? 1 : -1;
    if (!j.piso && j.vy * j.s > 0 && this.suelo(m, j.x) && !this.suelo(m, j.x + va * 8)) return 0;
    if (!j.piso) return this.suelo(m, j.x) || !this.iba.get(j.id) ? hacia(j, x, 2) : this.iba.get(j.id)! > 0 ? DER : IZQ;
    if (this.camina.has(j.id)) return this.pasar(m, j, x);
    this.iba.delete(j.id);
    return 0;
  }
  /** La persona que camina hacia él, pegada o con otros en el medio. */
  empuja(m: Mundo, j: Jugador): Jugador | undefined {
    // Por los pies: puede ser de otro tamaño.
    const fila = m.jugadores.filter((q) => vivo(q) && Math.abs(q.y + q.h - j.y - j.h) < 10);
    for (const s of [1, -1]) for (let q: Jugador | undefined = j; q;) {
      const de: Jugador = q;
      q = fila.filter((p) => (de.x - p.x) * s > 0 && (s > 0 ? de.x - p.x - p.w : p.x - de.x - de.w) < 5).sort((a, b) => Math.abs(a.x - de.x) - Math.abs(b.x - de.x))[0];
      if (q && !this.esBot(q) && this.teclas(q.id) & (s > 0 ? DER : IZQ)) return q;
    }
    return undefined;
  }
  /** El lugar `k` de la fila que termina en `x`, salteando donde haya una persona parada. */
  lugarLibre(m: Mundo, x: number, k: number, aire = AIRE): number {
    for (;; x -= aire) {
      while (this.gente(m).some((q) => (!this.cuidado || this.quieto(q) > 15) && Math.abs(q.x - x) < 14)) x -= 2;
      if (k-- <= 0) return x;
    }
  }
  private cerca(j: Jugador, q: { x: number }): number { return Math.abs(j.x - q.x) * 10 + j.id; }
  /** ¿Hay piso abajo de alguien parado en `x`? */
  suelo(m: Mundo, x: number): boolean {
    // Un botón con calavera tampoco es lugar para pararse.
    if (m.prohibidos.some((p) => p.x < x + 20 && x - 6 < p.x + p.w)) return false;
    // Ni donde se prende un rayo.
    if (m.rayos.some((r) => !(r.canal && !r.e) && r.x < x + 16 && x - 4 < r.x + r.w)) return false;
    return [x, x + 11].every((q) => { const c = Math.floor(q / T); return c < 0 || c >= m.nivel.mapa[0].length || (m.nivel.mapa.some((f, y) => y * T > m.alto / 3 && f[c] === '#') && !m.nivel.mapa.some((f) => f[c] === '^' || f[c] === '~')); });
  }
  /** El lugar con piso más cercano a `x`, del lado del que viene. */
  private apoyo(m: Mundo, j: Jugador, x: number): number {
    const s = j.x < x ? -1 : 1;
    for (let k = 0; k < 8 * T && !this.suelo(m, x); k += 2) x += 2 * s;
    return x;
  }
  /** Parado en el piso o sobre otro, con un pozo adelante: no es lugar para ir por encima de los demás. */
  alBorde(m: Mundo, j: Jugador): boolean { return j.piso && this.suelo(m, j.x) && this.carrera(m, j.x); }
  /** ¿Hay un pozo poco después de `x`? Con poca gravedad se mira más lejos. */
  private carrera(m: Mundo, x: number): boolean {
    for (let d = 0; d <= 40 / Math.min(1, m.reglas.gravedad ?? 1); d += 8) if (!this.suelo(m, x + d)) return this.suelo(m, x - AIRE);
    return false;
  }
  hayPiso(m: Mundo, j: Jugador, s: 1 | -1): boolean {
    const c = Math.floor((s > 0 ? j.x + j.w + 4 : j.x - 5) / T);
    return m.nivel.mapa.some((f, y) => y * T >= j.y + j.h - 1 && f[c] === '#');
  }
  /** El compañero que tiene debajo de los pies. */
  sobre(m: Mundo, j: Jugador): Jugador | undefined {
    return m.jugadores.find((q) => q !== j && vivo(q) && q.s === j.s && (j.s > 0 ? j.y + j.h === q.y : j.y === q.y + q.h) && j.x < q.x + q.w && q.x < j.x + j.w);
  }
  /** Para cruzar en fila: ¿hay otro bot adelante que todavía no pasó de `x`? */
  espera(m: Mundo, j: Jugador, x: number): boolean {
    return this.suyos(m).some((q) => q !== j && q.x < x && (q.x > j.x || (q.x === j.x && q.id < j.id)));
  }
  /** Al borde de un pozo: ¿lo está cruzando otro? Se cruza de a uno, para no chocar en el aire. */
  private enElPozo(m: Mundo, j: Jugador, s: 1 | -1): boolean {
    const borde = [6, 14].some((d) => !this.suelo(m, j.x + s * d));
    return borde && m.jugadores.some((q) => q !== j && vivo(q) && !q.piso && (q.x - j.x) * s > -14 && (q.x - j.x) * s < 5 * T);
  }
  /** Con otro adelante y un pozo enseguida no lo salta: caería justo en el borde. Espera que cruce. */
  private antesDelPozo(m: Mundo, j: Jugador, s: 1 | -1, x: number): boolean {
    // Hacia un puesto de una escalera no lo pasa: queda pegado atrás.
    const tapa = m.jugadores.some((q) => q !== j && vivo(q) && (q.x - j.x) * s > 0 && (!m.nivel.crece || (x - q.x) * s > -8) && Math.abs(q.x - j.x) < 20 && q.y < j.y + j.h && j.y < q.y + q.h);
    // Con poca gravedad el salto por encima de otro llega más lejos.
    const largo = 64 / Math.min(1, m.reglas.gravedad ?? 1);
    for (let d = 16; tapa && d <= largo && (this.cuidado || d < (x - j.x) * s); d += 12) if (!this.suelo(m, j.x + s * d)) return true;
    return false;
  }
  /** Como `pasar`, sin que dos bots que van para lados opuestos salten a la vez y se traben: uno espera. */
  pasar(m: Mundo, j: Jugador, x: number): number {
    const va = pasar(m, j, x), s = va & DER ? 1 : va & IZQ ? -1 : 0;
    const tapa = s ? m.jugadores.find((q) => this.esBot(q) && vivo(q) && q.id > j.id && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 20 && Math.abs(q.y - j.y) < 30 && this.iba.get(q.id) === -s) : undefined;
    this.iba.set(j.id, s);
    if (s && j.piso && this.antesDelPozo(m, j, s, x)) return 0;
    // Una persona viene de frente y salta: si los dos saltan a la vez, chocan en el aire sin fin. Pasa ella primero.
    const frente = s && m.tick % 90 < 60 && this.gente(m).some((q) => (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 20 && Math.abs(q.y - j.y) < 30 && this.teclas(q.id) & (s > 0 ? IZQ : DER) && this.salto(q) < 30);
    // En el aire tampoco deja apretado saltar: rebotaría apenas toca el piso.
    if (!j.piso) return tapa || frente ? va & ~SALTAR : va;
    return tapa || frente || (s && this.enElPozo(m, j, s)) ? 0 : va;
  }
  /** Hacia dónde despegó cada uno, y si era para cruzar algo. */
  private salio = new Map<number, { s: number; cruza: boolean }>();
  /** En el aire no cambia de idea sobre un pozo o unas espinas: si saltó para cruzarlos, sigue; si no, no se mete. */
  enElAire(m: Mundo, j: Jugador, pide: number): number {
    if (m.tiros.length && agachate(m, j)) pide &= ~SALTAR;
    if (m.reglas.vuelo || m.pelotas.length || j.s < 0 || j.en || j.tiro || j.auto > 0) return pide;
    const s = pide & DER ? 1 : pide & IZQ ? -1 : 0, cerca = (d: number, hasta: number) => { for (let k = 0; k <= hasta; k += 4) if (!this.suelo(m, j.x + d * k)) return true; return false; };
    // Caminando por arriba de los demás no se tira sobre unas espinas o una calavera.
    if (j.piso && s && !(pide & SALTAR) && this.sobre(m, j) && m.prohibidos.length && cerca(s, 8)) return this.despejar(m, j);
    if (j.piso && s && !(pide & SALTAR) && this.sobre(m, j) && m.espinas.some((q) => Math.abs(q.x - j.x) < 3 * T) && !m.puentes.some((q) => q.firme && q.x < j.x + j.w + 8 && j.x - 8 < q.x + q.w) && cerca(s, 8)) return 0;
    if (j.piso) { this.salio.set(j.id, { s, cruza: !!s && !!(pide & SALTAR) && this.suelo(m, j.x) && cerca(s, 20) }); return pide; }
    const v = this.salio.get(j.id);
    if (!v || this.vuelve.has(j.id)) return pide;
    // Va a caer sobre un botón con calavera: se corre para el lado del que venía.
    const mal = !v.cruza && j.vy > 0 && m.prohibidos.find((p) => p.x - 6 < j.x + j.w && j.x < p.x + p.w + 6);
    if (mal) return j.x + j.w / 2 < mal.x + mal.w / 2 ? IZQ : DER;
    if (v.cruza && cerca(v.s, 20)) return (pide & ~(DER | IZQ)) | (v.s > 0 ? DER : IZQ);
    return s && !v.cruza && j.vy > 0 && this.suelo(m, j.x) && !this.suelo(m, j.x + s * 4) ? pide & ~(DER | IZQ) : pide;
  }
  /** Se quedó quieto: ya no va para ningún lado, y nadie lo tiene que esperar. */
  paro(j: Jugador): void { this.iba.delete(j.id); }
  /** Pasos seguidos que lleva tratando de bajarse de alguien. */
  private montado = new Map<number, { visto: number; n: number }>();
  /** Se baja del compañero que pisa, por donde haya lugar en el piso más cerca. */
  despejar(m: Mundo, j: Jugador): number {
    const q = this.sobre(m, j);
    if (!q) return 0;
    // Hace rato que está arriba de uno que no puede saltar un pozo porque lo tiene encima: lo cruza él primero.
    const t = this.montado.get(j.id), n = t && m.tick - t.visto < 150 ? t.n + m.tick - t.visto : 0, s0 = m.portal.x > j.x ? 1 : -1;
    this.montado.set(j.id, { visto: m.tick, n });
    if (n > 120 && !this.suelo(m, q.x + s0 * 16) && [2, 3, 4, 5].some((k) => this.suelo(m, q.x + s0 * k * T))) return (s0 > 0 ? DER : IZQ) | pulso(m, SALTAR);
    const va = (s: number) => this.bajaPara(m, j, s);
    const era = this.baja.get(j.id);
    if (era && m.tick - era.desde <= BAJA) return va(era.s);
    const elige = (s: number) => { this.baja.set(j.id, { s, desde: m.tick }); this.bajo.set(j.id, { s, desde: m.tick }); return va(s); };
    const libre = (x: number) => x >= 0 && this.suelo(m, x) && !this.pared(m, x, q) && !m.jugadores.some((p) => p !== j && vivo(p) && Math.abs(p.x - x) < p.w && Math.abs(p.y - q.y) < 10);
    const lados = new Set([-1, 1]);
    const caja = (x: number) => m.bloques.some((b) => b.x < x + j.w && x < b.x + b.w && b.y < q.y + q.h && q.y < b.y + b.h);
    // Tampoco para el lado de un ascensor que se está yendo: quedaría solo abajo.
    const seVa = (x: number) => m.ascensores.some((a) => !a.trabado && a.x < x + j.w && x < a.x + a.w && a.y > q.y + q.h + 4);
    // Se bajó hace poco por un lado y volvió a subir: quería pasar, así que ahora sigue por el otro.
    const antes = this.bajo.get(j.id);
    if (this.cuidado && antes && m.tick - antes.desde < 120) for (let d = 2; d < 6 * T; d += 2) {
      const x = j.x - antes.s * d;
      if (!this.suelo(m, x) || caja(x) || seVa(x)) break;
      if (libre(x)) return elige(-antes.s);
    }
    for (let d = 2; d < 14 * T; d += 2) for (const s of [...lados]) if (!this.suelo(m, j.x + s * d) || caja(j.x + s * d) || seVa(j.x + s * d)) lados.delete(s); else if (libre(j.x + s * d)) return elige(s);
    return elige((j.x < q.x) !== caja(j.x + (j.x < q.x ? -14 : 14)) ? -1 : 1);
  }
  /** Está parado sobre otro a propósito: ya no se baja. */
  subiendo(j: Jugador): void { this.baja.delete(j.id); }
  /** Eligió un lado para bajarse hace poco: sigue con eso. */
  seBaja(m: Mundo, j: Jugador): boolean { const b = this.baja.get(j.id); return !!b && j.piso && m.tick - b.desde <= BAJA; }
  /** Ya dejó a quien pisaba: sigue para el mismo lado hasta tocar el piso. Si no, acompañar lo devolvería arriba, y así sin fin. */
  bajando(m: Mundo, j: Jugador): number | null {
    // Al reaparecer cae derecho: si camina en el aire, vuelve a caer en el mismo pozo.
    if (this.vuelve.has(j.id) && this.suelo(m, j.x)) return 0;
    const b = this.baja.get(j.id);
    if (!b) return null;
    if (m.tick - b.desde > BAJA || j.en || j.tiro || j.auto > 0 || (j.piso && !this.sobre(m, j))) { this.baja.delete(j.id); return null; }
    // Que no se baje justo sobre un botón con calavera.
    if (!j.piso && m.prohibidos.length && this.suelo(m, j.x) && !this.suelo(m, j.x + b.s * 8)) return 0;
    return j.piso ? null : b.s > 0 ? DER : IZQ;
  }
  /** Se baja de quien pisa para el lado `s`; si ahí choca con otro o con un escalón, salta. */
  bajaPara(m: Mundo, j: Jugador, s: number): number { return (s > 0 ? DER : IZQ) | (this.choca(m, j, s) ? pulso(m, SALTAR) : 0); }
  private choca(m: Mundo, j: Jugador, s: number): boolean {
    // También un escalón: arriba de alguien se puede quedar apenas más bajo que el borde.
    if (SOLIDOS.includes(m.nivel.mapa[Math.floor((j.y + j.h - 2) / T)]?.[Math.floor((s > 0 ? j.x + j.w + 3 : j.x - 4) / T)] ?? '.')) return true;
    return m.jugadores.some((q) => q !== j && vivo(q) && (q.x - j.x) * s > 0 && Math.abs(q.x - j.x) < 14 && Math.abs(q.y - j.y) < 12);
  }
  private pared(m: Mundo, x: number, q: Jugador): boolean {
    const f = m.nivel.mapa[Math.floor((q.y + 6) / T)] ?? '';
    return [x, x + 11].some((v) => f[Math.floor(v / T)] === '#') || m.compuertas.some((c) => !c.abierta && c.x < x + 12 && x < c.x + c.w && c.y < q.y + q.h && q.y < c.y + c.h);
  }

  /** Está entre quien trae la lámpara y el portal, con un pozo adelante: cruza, para que el otro pueda saltar. */
  abrePaso(m: Mundo, j: Jugador): number | null {
    const c = this.suyos(m).find((q) => q.id === m.farol.de), x = m.portal.x + 2;
    if (m.abierto || !c || c === j || (j.x - c.x) * (x - j.x) <= 0 || !this.gente(m).some((q) => Math.abs(q.x - x) < 5 * T)) return null;
    const s = x > j.x ? 1 : -1;
    for (let d = 0; d < (x - j.x) * s; d += 8) if (!this.suelo(m, j.x + s * d)) return this.pasar(m, j, x);
    return null;
  }

  /** Con el portal a mano: quien lleva la lámpara la acerca cuando ya hay una persona ahí, y con el portal abierto, entra. */
  /** Lo más cerca que llegó la lámpara, y desde cuándo no se acerca más, la lleve quien la lleve. */
  private trae?: { lejos: number; desde: number; visto: number };
  final(m: Mundo, j: Jugador): number | null {
    const x = m.portal.x + 2, llego = this.gente(m).some((q) => Math.abs(q.x - x) < 5 * T);
    if (m.abierto) return Math.abs(j.x - x) < 8 && j.piso ? quedaAbajo(m) ? 0 : alPortal(m, j) : this.pasar(m, j, x);
    if (m.farol.de !== j.id || !llego) return null;
    return this.llevar(m, j, x);
  }
  /** Lleva la lámpara hasta `x`. */
  llevar(m: Mundo, j: Jugador, x: number): number {
    // Los que están en el medio no lo dejan pasar por arriba: camina derecho y se la pasa a ellos.
    const lejos = Math.abs(j.x - x);
    if (!this.trae || m.tick - this.trae.visto > 60 || lejos < this.trae.lejos - 4) this.trae = { lejos, desde: m.tick, visto: m.tick };
    this.trae.visto = m.tick;
    return m.tick - this.trae.desde > 150 && j.piso && !this.sobre(m, j) ? (x > j.x ? DER : IZQ) : this.pasar(m, j, x);
  }
}

/** Acompaña y, al final, entra. */
export const acompana: Juega = (m, j, e) => e.final(m, j) ?? e.seguir(m, j);
export { ACCION, BAJAR, DER, IZQ, SALTAR, T };
