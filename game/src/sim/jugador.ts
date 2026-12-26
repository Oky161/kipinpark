// El paso de cada jugador: caminar, saltar, caer, juntar cosas, morir e interactuar.
import {
  ALETEO, ALTO, BUFFER, COMBA, CORTE, COYOTE, DISPARO, PATINA, REBOTE, REBOTE_ALTO, RELOJ_SUMA, RESBALA, SALTO, SALTO_ALTO, SALTO_CUESTA, VEL,
} from './constantes';
import { cx, toca } from './geometria';
import { viene } from './sistemas/brote';
import { enCuadro, juntos } from './sistemas/camara';
import { impulso } from './sistemas/cintas';
import { afuera, apoya, libre, ocupado } from './sistemas/choques';
import { regresar } from './sistemas/cronometros';
import { agarrarse, cuerdaDeja, donde, forcejear, mecer, ritmo, salto, sostenido, tensar } from './sistemas/cuerda';
import { alcanzaFarol } from './sistemas/farol';
import { caer } from './sistemas/gravedad';
import { accionar, agrandar, golpear, soltarCosa } from './sistemas/habilidades';
import { hiere, pisarJefe } from './sistemas/jefe';
import { encima, moverX, pasarACaja, pila, subir } from './sistemas/movimiento';
import { navegar } from './sistemas/naves';
import { mortales } from './sistemas/peligros';
import { resbalon } from './sistemas/rampas';
import { desandar, morir, pisarFirme } from './sistemas/reaparecer';
import { resta } from './sistemas/reglas';
import { lequeda, pasarMando, recargar, sostieneSalto } from './sistemas/relevo';
import { bajar } from './sistemas/vehiculo';
import { ACCION, BAJAR, DER, IZQ, SALTAR } from './teclas';
import type { Mundo } from './mundo';
import type { Bicho, Caja, Jugador, Movil } from './tipos';

/** Va parado sobre alguien que vuela por un impulsor o que planea: en qué se apoya y con qué envión va. */
interface Monta { sobre: Movil; envion: number }

/** Devuelve si la partida sigue. `firmes`: los que hacen pie empujando una caja. */
export function moverJugadores(w: Mundo, firmes: Set<Jugador>): boolean {
  // Primero los de adelante, para que una fila avance sin abrir huecos.
  const orden = (j: Jugador) => { const e = w.teclas(j); return e & DER ? -j.x : e & IZQ ? j.x : 0; };
  const activos = w.presentes().sort((a, b) => (w.reglas.naves ? orden(a) - orden(b) : 0) || b.s - a.s || (b.y - a.y) * a.s || orden(a) - orden(b) || a.id - b.id);
  const montan = montados(w), antes = w.reglas.mece ? donde(w) : null;
  if (w.reglas.relojes) for (const j of w.jugadores) if (!j.dentro) j.queda--;
  for (const j of w.jugadores) if (j.dentro || j.en || j.auto > 0) salir(w, j, tocadas(w, j));
  for (const j of activos) if (!j.en && j.auto <= 0 && !mover(w, j, firmes.has(j), montan.get(j))) return false;
  if (antes) tensar(w, antes);
  return true;
}

/** Las teclas que apretó recién en este paso. */
function tocadas(w: Mundo, j: Jugador): number {
  const e = w.teclas(j), nuevo = e & ~j.previo;
  j.previo = e;
  return nuevo;
}

function montados(w: Mundo): Map<Jugador, Monta> {
  const m = new Map<Jugador, Monta>();
  for (const v of w.presentes()) if (v.envion || (!v.piso && w.poder(v) === 'planear'))
    for (const sobre of pila(w, v)) for (const r of encima(w, sobre)) if (r.tipo === 'jugador') m.set(r, { sobre, envion: v.envion });
  return m;
}

/** Los que van guardados, en el vehículo o ya entraron al portal: solo miran si quieren salir. */
function salir(w: Mundo, j: Jugador, nuevo: number): void {
  if (j.en) {
    const p = w.jugadores.find((q) => q.id === j.en)!;
    j.x = p.x; j.y = p.y; j.dir = p.dir;
    // Sale del lado de la cabeza.
    const y = p.s > 0 ? p.y - j.h : p.y + p.h;
    if (nuevo & BAJAR && !viene(w, j) && !ocupado(w, { x: p.x, y, w: j.w, h: j.h }, [j])) Object.assign(j, { en: 0, y, vy: -REBOTE * p.s, salto: 0, restoX: 0, restoY: 0 });
  } else if (j.auto > 0) {
    if (nuevo & BAJAR && !w.vehiculo!.muerto) bajar(w, j);
  } else if (nuevo & BAJAR) {
    const x = w.portal.x + 2, y = w.portal.y + w.portal.h - j.h;
    // Si la puerta está ocupada, sale por encima de quien la tapa.
    for (let k = 0; k < 3; k++) {
      if (ocupado(w, { x, y: y - k * ALTO, w: j.w, h: j.h }, [j])) continue;
      Object.assign(j, { dentro: false, x, y: y - k * ALTO, vy: 0, restoX: 0, restoY: 0, s: 1, vuelta: w.volteado });
      return;
    }
  }
}

/** Todo lo que hace un jugador en un paso. Devuelve si la partida sigue. */
function mover(w: Mundo, j: Jugador, firme: boolean, monta?: Monta): boolean {
  const nuevo = tocadas(w, j);
  if (regresar(w, j)) return true;
  if (w.reglas.naves) { navegar(w, j); return tocar(w, j, nuevo, false, false); }
  const alas = w.poder(j) === 'planear';
  if (j.golpe) j.golpe--;
  if (monta) seguir(w, j, monta.sobre);
  const cae = resbalar(w, j, firme);
  if (sostenido(w, j)) agarrarse(w, j); else caminar(w, j, cae !== 0 || !!monta);
  mecer(w, j);
  apoyarse(w, j, cae !== 0 || firme);
  recargar(w, j);
  const cruza = (nuevo & BAJAR) > 0 && soltarse(w, j);
  j.buffer = nuevo & SALTAR ? BUFFER : Math.max(0, j.buffer - 1);
  const cargado = encima(w, j).some((m) => m.tipo === 'jugador');
  const pesado = cargado || (!!w.reglas.pesa && encima(w, j).some((m) => m.tipo === 'bloque'));
  if (j.buffer && (w.relevo ? lequeda(w) : j.coyote || w.reglas.vuelo) && (!pesado || w.reglas.vuelo || alas)) {
    // Rebotar justo al caer también rompe el piso.
    if (j.vy * j.s > 1.3) golpear(w, j, 0, j.s);
    saltar(w, j, monta?.envion ?? 0);
    pasarMando(w, j);
  }
  frenarSubida(w, j);
  if (j.tiro) volar(w, j);
  else {
    const caia = j.vy, subia = j.vy * j.s < 0;
    j.planea = alas && !j.piso && j.vy * j.s >= 0 && (w.teclas(j) & SALTAR) > 0;
    caer(w, j);
    if (caia * j.s > 1.3 && !j.vy) golpear(w, j, 0, j.s);
    // De cabeza contra lo que tiene arriba.
    if (subia && !j.vy) golpear(w, j, 0, -j.s);
  }
  const pisado = pisarBicho(w, j);
  if (w.jefe) pisarJefe(w, w.jefe, j);
  return tocar(w, j, nuevo, cruza, cargado, pisado);
}

/** Ya movido: lo que junta, lo que lo lastima, la lámpara, el portal y las teclas que sueltan o accionan. Devuelve si la partida sigue. */
function tocar(w: Mundo, j: Jugador, nuevo: number, cruza: boolean, cargado: boolean, pisado?: Bicho): boolean {
  juntar(w, j, nuevo);
  despegar(w, j);
  const vacio = afuera(w, j, j.s);
  if (vacio || [...mortales(w), ...w.rocas, ...w.bichos.filter((b) => b !== pisado)].some((p) => toca(j, p)) || (w.jefe && hiere(w.jefe, j))) return morir(w, j, vacio);
  const posta = w.postas.findIndex((p) => toca(j, p));
  if (posta >= 0) { j.posta = posta; j.tocadas |= 1 << posta; } else if (j.piso && w.reglas.reaparecer) desandar(w, j);
  if (w.reglas.reaparecer === 'piso') pisarFirme(w, j);
  if (alcanzaFarol(w, j)) w.farol.de = j.id;
  if (entrar(w, j, nuevo)) return true;
  if (nuevo & BAJAR && !cruza) soltarCosa(w, j);
  if (nuevo & ACCION) accionar(w, j, cargado);
  return true;
}

/** Quien va sobre uno que vuela baja con él. */
function seguir(w: Mundo, j: Jugador, sobre: Movil): void {
  j.envion = 0;
  while ((j.s > 0 ? j.y + j.h < sobre.y : j.y > sobre.y + sobre.h) && libre(w, j, 0, j.s)) j.y += j.s;
}

/** En una rampa resbalosa se va para abajo haga lo que haga, salvo que algo lo frene: ahí hace pie y puede saltar.
 * Quien entra caminando sube un poco con el envión que trae y vuelve. Devuelve hacia dónde se cae. */
function resbalar(w: Mundo, j: Jugador, firme: boolean): number {
  const cae = w.rampas.length && !firme && !j.tiro ? resbalon(w, j) : 0;
  const entra = cae !== 0 && !j.hielo && j.piso && (w.teclas(j) & (cae > 0 ? IZQ : DER)) > 0;
  j.resbala = false; j.hielo = cae !== 0;
  if (entra) { j.patina = VEL; j.restoX = 0; j.dir = -cae; } else if (!cae) j.patina = 0;
  if (j.patina > 0) { patinar(w, j, -cae); j.resbala = libre(w, j, cae, 0); return cae; }
  for (let i = 0; cae && i < RESBALA && enCuadro(w, j, cae) && cuerdaDeja(w, j, cae, 0) && moverX(w, j, cae); i++) j.resbala = true;
  return cae;
}

/** Sube hacia `s` cada vez más despacio, hasta que se le acaba el envión o choca. */
function patinar(w: Mundo, j: Jugador, s: number): void {
  j.patina = Math.max(0, j.patina - PATINA);
  j.restoX += s * j.patina;
  if (Math.abs(j.restoX) >= 1) { j.restoX -= s; if (!enCuadro(w, j, s) || !juntos(w, j, s) || !cuerdaDeja(w, j, s, 0) || !moverX(w, j, s)) j.patina = 0; }
  if (!j.patina) j.restoX = 0;
}

/** `llevado`: se resbala o va sobre otro, y no puede elegir para dónde ir. */
function caminar(w: Mundo, j: Jugador, llevado: boolean): void {
  const e = w.teclas(j);
  // Colgado de la cuerda no hay de dónde agarrarse: depende de sus compañeros.
  // En el vuelo de un impulsor tampoco: ni él ni quien lleva encima.
  if (j.baja && (j.piso || j.cuelga)) j.baja = false;
  const s = llevado || j.cuelga || j.tiro || j.envion || j.baja ? 0 : (e & DER ? 1 : 0) - (e & IZQ ? 1 : 0);
  if (w.reglas.energia && !w.reglas.recarga && s) w.gasto++;
  j.andando = s !== 0;
  // Recién apoyado ya no: ahí manda lo que pisa.
  if (j.inercia && !llevado && !j.cuelga && (j.vy * j.s < 0 || libre(w, j, 0, j.s))) { derivar(w, j, s); return; }
  if (s || j.tira !== undefined) {
    if (s) j.dir = s;
    if (forcejear(w, j, s)) return;
  }
  if (s) {
    j.restoX += s * VEL * ritmo(w, j, s) * paso(w, j, s);
    for (; Math.abs(j.restoX) >= 1; j.restoX -= s) {
      if (Math.sign(j.restoX) !== s || !enCuadro(w, j, s) || !juntos(w, j, s) || !cuerdaDeja(w, j, s, 0) || !(moverX(w, j, s) || pasarACaja(w, j, s))) { golpear(w, j, s, 0); j.restoX = 0; break; }
    }
  } else if (j.envion) {
    const d = Math.sign(j.envion);
    j.dir = d;
    j.restoX += j.envion;
    for (; Math.abs(j.restoX) >= 1; j.restoX -= d) {
      // La cuerda tirante lo frena; una pared o un compañero le cortan el envión.
      if (!cuerdaDeja(w, j, d, 0)) { j.restoX = 0; break; }
      if (!enCuadro(w, j, d) || !moverX(w, j, d)) { j.restoX = 0; j.envion = 0; break; }
    }
  // Con soga, quien se para queda donde se lo ve: volver al píxel entero sería un tirón.
  } else if (!w.reglas.mece) j.restoX = 0;
}

/** Arriba de uno que camina para el mismo lado, solo la mitad: al empujarse contra él, que pesa lo mismo, el impulso se reparte entre los dos.
 * Si el de abajo está quieto lo sostiene el piso, y el paso es entero. */
function paso(w: Mundo, j: Jugador, s: number): number {
  if (!w.reglas.pesa || !j.piso) return 1;
  return w.presentes().some((q) => q !== j && q.andando && q.dir === s && libre(w, q, s, 0) && encima(w, q).includes(j)) ? 0.5 : 1;
}

/** En el aire, a lo que camina se le suma lo que trae de la cinta. Una pared o un compañero se lo sacan. */
function derivar(w: Mundo, j: Jugador, s: number): void {
  if (s) j.dir = s;
  j.restoX += s * VEL + j.inercia;
  while (Math.abs(j.restoX) >= 1) {
    const d = Math.sign(j.restoX);
    if (!enCuadro(w, j, d) || !cuerdaDeja(w, j, d, 0)) { j.restoX = 0; return; }
    if (!moverX(w, j, d)) { if (s === d) golpear(w, j, s, 0); j.restoX = 0; j.inercia = 0; return; }
    j.restoX -= d;
  }
}

/** ¿Está en el piso, y puede saltar? */
function apoyarse(w: Mundo, j: Jugador, yaSeSabe: boolean): void {
  j.piso = j.vy * j.s >= 0 && !libre(w, j, 0, j.s);
  if (j.piso || j.cuelga) j.envion = 0;
  if (w.cintas && (j.piso || j.cuelga)) j.inercia = j.cuelga ? 0 : impulso(w, j);
  // Recién apoyado en la resbalosa todavía no se sabe si algo lo frena: tampoco puede saltar.
  if (!yaSeSabe && w.rampas.length && resbalon(w, j)) j.resbala = true;
  j.coyote = j.resbala ? 0 : j.piso ? COYOTE : Math.max(0, j.coyote - 1);
}

/** Baja a través del piso traspasable donde está parado, uno por toque. No si además lo sostiene otra cosa. Devuelve si bajó. */
function soltarse(w: Mundo, j: Jugador): boolean {
  if (!j.piso || j.s < 0 || !apoya(w, j, 1) || ocupado(w, { x: j.x, y: j.y + 1, w: j.w, h: j.h }, [j]) || !cuerdaDeja(w, j, 0, 1)) return false;
  // Con los pies apenas por debajo del borde, el piso ya no lo frena.
  Object.assign(j, { y: j.y + 1, vy: 0, restoY: 0, piso: false, coyote: 0 });
  // En rojo cuenta como moverse.
  w.accionaron.push(j);
  return true;
}

function saltar(w: Mundo, j: Jugador, envion: number): void {
  const { vuelo, energia, recarga } = w.reglas;
  j.vy = -j.s * (vuelo ? ALETEO : w.poder(j) === 'salto' ? SALTO_ALTO : SALTO) * salto(w, j);
  j.restoY = 0; j.buffer = 0; j.coyote = 0; j.piso = false;
  j.salto = vuelo ? 0 : Math.abs(j.vy);
  // Quien salta desde arriba de uno que vuela conserva el envión; un aleteo lo corta.
  j.envion = envion;
  if (envion || vuelo) j.inercia = 0;
  if (energia && !recarga) w.gasto += SALTO_CUESTA;
}

function frenarSubida(w: Mundo, j: Jugador): void {
  // Soltar la tecla corta el salto: un toque es un saltito.
  if (j.salto) {
    const sube = -j.vy * j.s;
    if (sube <= 0) j.salto = 0;
    else if (!sostieneSalto(w, j) && sube <= j.salto * CORTE.desde) { j.vy = -j.s * Math.min(sube, j.salto * CORTE.queda); j.salto = 0; }
  }
  // En la corriente de aire se sube flotando.
  if (w.vientos.some((v) => v.activo && v.dir === 'arriba' && toca(j, v))) { j.vy = Math.max(j.vy - 0.31, -1.6); j.salto = 0; }
}

/** Después de que lo lanzan va derecho, con una curva suave: termina a la altura de la que salió. */
function volar(w: Mundo, j: Jugador): void {
  const d = Math.sign(j.tiro), baja = () => { const si = j.alza > 0 && libre(w, j, 0, j.s); if (si) { j.y += j.s; j.alza--; } return si; };
  j.tiro -= d; j.vy = 0;
  for (let i = 0; i < DISPARO; i++) {
    // Lo que subió no lo tiene que hacer chocar donde yendo recto pasaba.
    while (!moverX(w, j, d)) if (!baja()) { j.tiro = 0; j.restoY = 0; return; }
  }
  const k = 1 - Math.abs(j.tiro) / j.lejos, alto = 4 * k * (1 - k) * COMBA * j.lejos * DISPARO;
  while (j.alza < Math.floor(alto) && libre(w, j, 0, -j.s)) { j.y -= j.s; j.alza++; }
  while (j.alza > alto && baja());
  j.restoY = j.alza === Math.floor(alto) ? -j.s * (alto - j.alza) : 0;
}

/** Rebota si le cae encima a uno que se puede pisar. Devuelve cuál, que ya no lo lastima. */
function pisarBicho(w: Mundo, j: Jugador): Bicho | undefined {
  // Con alguien parado encima vale caerle hasta los pies: no puede saltar para llegarle más alto.
  const alto = j.vy > 0 && encima(w, j).some((m) => m.tipo === 'jugador') ? 10 : 7;
  const b = !j.piso && j.s > 0 && j.vy > 0 ? w.bichos.find((q) => toca(j, q) && j.y + j.h - q.y <= alto) : undefined;
  if (!b || b.clase >= 2) return undefined;
  if (!b.clase) w.bichos = w.bichos.filter((q) => q !== b);
  else while (toca(j, b) && subir(w, j));
  j.vy = b.clase && w.teclas(j) & SALTAR ? -REBOTE_ALTO : -REBOTE;
  j.restoY = 0; j.coyote = 0; j.buffer = 0; j.envion = 0; j.inercia = 0; j.salto = 0;
  return b;
}

/** Semillas, relojes, cambios de tamaño y escudos. Una semilla se junta con rozarla: hasta 2 píxeles. */
function juntar(w: Mundo, j: Jugador, nuevo: number): void {
  const { duelo } = w.reglas, junta = (x: Caja & { de: number }) => (!x.de || x.de === j.id) && toca(j, { x: x.x - 2, y: x.y - 2, w: x.w + 4, h: x.h + 4 });
  if (w.semillas.some(junta)) {
    w.semillas = w.semillas.filter((x) => !junta(x));
    if (duelo === 'semillas') {
      w.marcador.set(j.id, w.marcador.get(j.id)! + 1);
      const otros = w.lugares.filter((x) => !toca(j, x));
      w.semillas = [otros[Math.floor(w.sorteo() * otros.length)]];
    }
  }
  const suma = w.relojes.filter((x) => toca(j, x)).length * RELOJ_SUMA;
  if (suma) {
    // La barra de cada uno nunca pasa de lo que traía al empezar.
    if (w.reglas.relojes) j.queda = Math.min(w.reglas.relojes * 60, j.queda + suma * 60); else w.extra += suma;
    w.relojes = w.relojes.filter((x) => !toca(j, x));
  }
  const cambia = w.tamanos.find((x) => toca(j, x));
  if (cambia) agrandar(w, j, cambia.a);
  if (!w.escudos.some((x) => x.de === j.id)) { const x = w.escudos.find((q) => !q.de && q.dejo !== j.id && toca(j, q)); if (x) x.de = j.id; }
  if (duelo === 'reloj' && nuevo & SALTAR && w.marcador.get(j.id)! < 0) w.marcador.set(j.id, Math.round(Math.abs(resta(w)) * 100));
}

/** Resortes e impulsores. */
function despegar(w: Mundo, j: Jugador): void {
  const resorte = j.vy * j.s >= 0 && w.resortes.find((r) => r.s === j.s && toca(j, r));
  if (resorte) { j.vy = -resorte.vy * j.s; j.restoY = 0; j.coyote = 0; j.envion = 0; j.inercia = 0; j.salto = 0; }
  const lanza = j.vy * j.s >= 0 ? w.impulsores.find((q) => q.s === j.s && toca(j, q) && cx(j) >= q.x && cx(j) <= q.x + q.w) : undefined;
  if (lanza) Object.assign(j, { vy: -lanza.vy * j.s, envion: lanza.vx, inercia: 0, dir: Math.sign(lanza.vx),
    restoX: 0, restoY: 0, coyote: 0, buffer: 0, tiro: 0, salto: 0 });
}

/** En el portal: lo abre quien trae la lámpara, y se entra con saltar. Devuelve si entró. */
function entrar(w: Mundo, j: Jugador, nuevo: number): boolean {
  if (!toca(j, w.portal)) return false;
  if (w.farol.de === j.id && !w.semillas.length) w.abierto = true;
  if (!w.abierto || !(nuevo & SALTAR) || w.jugadores.some((q) => q.en === j.id)) return false;
  // Todo lo que lleva queda afuera: la habilidad y el escudo.
  soltarCosa(w, j); soltarCosa(w, j);
  // El salto que abrió la puerta no sigue: adentro queda quieto.
  Object.assign(j, { dentro: true, envion: 0, inercia: 0, vy: 0, salto: 0, buffer: 0, coyote: 0, restoX: 0, restoY: 0 });
  return true;
}
