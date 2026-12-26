// Revisa el formato de un nivel. Cada función mira una familia y anota los problemas que encuentra.
import { ANCHO_VISTA, ARCO, CARRO, LADRILLOS, MUESTRAS, PINTABLES, PODERES, SOLIDOS, T, TAMANOS } from './constantes';
import { cambia, conCuantos, crecer, enFase, jefeDe } from './fases';
import { toca } from './geometria';
import { canalesDe } from './sistemas/cuerpo';
import { escalar, invertible, soportesDe } from './nivel';
import { revisarJefe } from './validar-jefe';
import type { Caja, Nivel, Objeto } from './tipos';

/** Símbolos con significado propio: no se pueden usar como letra de un objeto. */
const FIJOS = `${SOLIDOS}.PLG^S~*%!$&?)(@_=-+`;
const REGLAS = ['relevo', 'cuerda', 'tiempo', 'relojes', 'semaforo', 'oscuro', 'gravedad', 'niebla', 'compartido', 'reaparecer', 'camara', 'mano', 'energia',
  'turnos', 'escondido', 'vuelo', 'oleada', 'duelo', 'pelotas', 'encastre', 'girar', 'campana', 'enFila', 'sinVuelta', 'lanzaCajas', 'mece', 'pesa',
  'sinLampara', 'naves', 'escudos', 'cronometros', 'fronton', 'frena', 'empujaEnAire', 'recarga', 'ladron', 'chocan'];
const SI_O_NO = ['compartido', 'reaparecer', 'escondido', 'vuelo', 'duelo', 'pelotas', 'girar', 'enFila', 'sinVuelta', 'lanzaCajas', 'mece', 'pesa', 'sinLampara', 'naves', 'frena', 'empujaEnAire', 'ladron', 'chocan'];
const CANTIDADES = ['todos', 'mitad', 'doble', 'resto', 'cuarto', 'otros', 'sobran', 'todos-2', 'todos+1'];
/** Lo más ancho que se ve bien entero, en casillas. */
const SALA = 50;
const esCantidad = (c: unknown) => CANTIDADES.includes(c as string) || (c as number) > 0;

/** Lo que activa un canal. */
const activa = (o: Objeto) => o.tipo === 'boton' || o.tipo === 'diana' || o.tipo === 'ladrillo' || o.tipo === 'jefe';

/** Lo que comparten todas las revisiones. */
interface Revision {
  n: Nivel;
  /** Los problemas encontrados. */
  e: string[];
  /** Todo el mapa en una línea. */
  texto: string;
  objetos: Objeto[];
  de: (t: Objeto['tipo']) => Objeto[];
  // En casillas; las llena `revisarObjetos`.
  zonas: Caja[]; invertidas: Caja[]; rampas: Caja[];
}

/** Devuelve los problemas de un archivo de nivel; vacío si está bien. */
export function validar(n: Nivel): string[] {
  if (!cambia(n)) return validarEntero(n);
  const mal = revisarCon(n);
  // Cada cantidad puede ser un mapa distinto: tienen que estar bien todas.
  return mal.length ? mal : [...new Set([2, 3, 4, 5, 6, 7, 8].flatMap((k) => (n.crece && !jefeDe(n) ? revisarAlturas(n).concat(revisar(crecer(conCuantos(n, k), k))) : validarEntero(conCuantos(n, k)))))];
}

/** Lo que cambia con la cantidad de jugadores: desde 3, que el mapa dibuja el de 2. */
function revisarCon(n: Nivel): string[] {
  const esMapa = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);
  const bien = (con: unknown) => con === undefined || (esMapa(con) && Object.entries(con as object).every(([k, v]) => /^[3-8]$/.test(k) && esMapa(v)));
  return (bien(n.reglas?.con) ? [] : ['las reglas necesitan con: desde cuántos jugadores, de 3 a 8, y qué cambia'])
    .concat(Object.entries(n.objetos).flatMap(([letra, o]) => (bien(o.con) ? [] : [`${letra} necesita con: desde cuántos jugadores, de 3 a 8, y qué cambia`])))
    .concat(Object.entries(n.objetos).flatMap(([letra, o]) => (o.tipo === 'simbolo' && !jefeDe(n) && ![...SOLIDOS, ...'.^S~*%$&?)(@_=-+!PLG'].includes(o.es) && !(o.es !== letra && n.objetos[o.es] && n.objetos[o.es].tipo !== 'simbolo') ? [`${letra} necesita es, con un símbolo del mapa o la letra de otra pieza`] : [])));
}

function validarEntero(n: Nivel): string[] {
  const alturas = revisarAlturas(n);
  if (alturas.length) return alturas;
  // Los otros dos altos que puede tener. Con jefe, cada fase ya se revisa con pocos y con muchos.
  if (n.crece && !jefeDe(n)) return [...new Set([n, crecer(n, 4), crecer(n, 8)].flatMap(revisar))];
  const jefe = revisarJefe(n, esCantidad), fases = jefeDe(n)?.fases;
  if (!Array.isArray(fases)) return [...revisar(n), ...jefe];
  // Con jefe, cada fase es un mapa distinto: tienen que estar bien todas, con pocos y con muchos.
  const e = new Set(jefe);
  fases.forEach((_, i) => { for (const k of [2, 8]) revisar(enFase(n, i + 1, k)).forEach((p) => e.add(p)); });
  return [...e];
}

/** Los tramos que crecen: que estén en el mapa y que al subir no se pierda nada por arriba. */
function revisarAlturas({ mapa, crece }: Nivel): string[] {
  if (crece === undefined) return [];
  const en = (v: number, hasta: number) => Number.isInteger(v) && v >= 0 && v < hasta;
  if (!Array.isArray(crece) || !crece.every((c) => c && en(c.de, mapa[0].length) && en(c.a, mapa[0].length) && c.de <= c.a && en(c.fila, mapa.length) && c.fila > 1))
    return ['crece necesita de, a y fila, adentro del mapa'];
  // Con ocho sube dos casillas: lo que se va por arriba tiene que ser aire o seguir igual en lo que queda.
  return crece.some((c) => [0, 1].some((y) => [...mapa[y].slice(c.de, c.a + 1)].some((q, i) => q !== '.' && q !== mapa[2][c.de + i])))
    ? ['lo que crece necesita dos filas libres arriba'] : [];
}

function revisar(n: Nivel): string[] {
  const objetos = Object.values(n.objetos);
  const r: Revision = { n, e: [], texto: n.mapa.join(''), objetos, de: (t) => objetos.filter((o) => o.tipo === t), zonas: [], invertidas: [], rampas: [] };
  for (const revisar of [revisarMapa, revisarObjetos, revisarReglas, revisarCamara, revisarHabilidades, revisarVehiculo, revisarGravedad,
    revisarSemillas, revisarPelotas, revisarEncastre]) revisar(r);
  if (n.reglas?.reaparecer === 'piso' && (r.texto.includes('!') || r.de('vehiculo').length)) r.e.push('reaparecer en el último piso no lleva puntos de control ni vehículo');
  if (r.texto.includes('!') && !n.reglas?.reaparecer) r.e.push('hay puntos de control pero falta la regla reaparecer');
  return r.e;
}

function revisarMapa({ n, e, texto }: Revision): void {
  if (n.mapa.some((f) => f.length !== n.mapa[0].length)) e.push('las filas no miden lo mismo');
  // Sin personajes no hace falta de dónde salir ni a dónde llegar.
  for (const c of n.reglas?.encastre && !n.reglas.encastre.bocas ? '' : n.modo ? 'P' : n.reglas?.sinLampara ? 'PG' : 'PLG') if (texto.split(c).length !== 2) e.push(`tiene que haber exactamente un ${c}`);
  for (const c of new Set(texto)) if (!FIJOS.includes(c) && !n.objetos[c]) e.push(`símbolo sin definir: ${c}`);
}

/** Un puente sin canal, que aparece y desaparece solo. */
const enCiclo = (o: Objeto): o is Extract<Objeto, { tipo: 'puente'; prendido: number }> => o.tipo === 'puente' && o.canal === undefined && (o.prendido !== undefined || o.apagado !== undefined);

const firme = (n: Nivel, f: number, k: number) => SOLIDOS.includes(n.mapa[f]?.[k] || '.');

function revisarObjetos(r: Revision): void {
  const { n, e } = r;
  for (const [letra, o] of Object.entries(n.objetos)) {
    const celdas = n.mapa.flatMap((f, y) => [...f].flatMap((c, x) => (c === letra ? [{ x, y }] : [])));
    const xs = celdas.map((c) => c.x), ys = celdas.map((c) => c.y), x = Math.min(...xs), y = Math.min(...ys);
    /** Lo que abarca de punta a punta. */
    const z = { x, y, w: Math.max(...xs) - x + 1, h: Math.max(...ys) - y + 1 };
    // La gravedad es un área de fondo: puede tener otras cosas adentro.
    if (!celdas.length || (o.tipo !== 'gravedad' && z.w * z.h !== celdas.length)) e.push(`${letra} tiene que ser un rectángulo completo`);
    if (FIJOS.includes(letra)) e.push(`${letra} es un símbolo reservado`);
    if (o.tipo === 'gravedad') revisarZona(r, letra, o.fuerza, z);
    else {
      const problema = revisarPieza(r, o, { x, y, w: new Set(xs).size, h: new Set(ys).size }, [...new Set(xs)], z.w * z.h);
      for (const p of problema) e.push(`${letra} ${p}`);
    }
    if (!activa(o) && 'canal' in o && !enCiclo(o) && !r.objetos.some((b) => activa(b) && (('canal' in b && b.canal === o.canal) || (b.tipo === 'jefe' && (b.calma === o.canal || canalesDe(b).includes(o.canal)))))) e.push(`${letra} no tiene botón en su canal`);
  }
}

function revisarZona({ n, e, zonas, invertidas }: Revision, letra: string, fuerza: number, z: Caja): void {
  if (!(Math.abs(fuerza) >= 0.2 && Math.abs(fuerza) <= 3) || fuerza === 1)
    e.push(`${letra} necesita fuerza de 0.2 a 3, distinta de 1, o de -0.2 a -3 para caer hacia arriba`);
  zonas.push(z);
  if (!(fuerza < 0)) return;
  invertidas.push(z);
  // Sin techo ni cielo arriba, al salir volvería a caer adentro y quedaría flotando en el borde.
  if (z.y > 0 && Array.from({ length: z.w }, (_, i) => z.x + i).some((k) => !firme(n, z.y - 1, k) && !firme(n, z.y, k)))
    e.push(`${letra} necesita suelo justo arriba, o llegar al borde de arriba del mapa`);
}

/** Lo propio de cada pieza. `z`: cuántas columnas y filas distintas usa; `area`: la del rectángulo que la abarca. */
function revisarPieza({ n, rampas }: Revision, o: Objeto, z: Caja, columnas: number[], area: number): string[] {
  const si = (mal: boolean, que: string) => (mal ? [que] : []);
  switch (o.tipo) {
    // Miden siempre media casilla de alto: parados no hacen de pared.
    case 'boton': return o.modo === 'suma'
      ? [...si(z.h !== 1, 'tiene que ir en una sola fila'), ...si(!(o.segundos > 0), 'necesita segundos mayor que 0'),
        ...si(o.cuantos !== undefined && !(esCantidad(o.cuantos) && [2, 8].every((k) => escalar(o.cuantos!, k) <= z.w)), 'necesita cuantos, hasta uno por casilla'),
        ...si(!n.reglas?.tiempo, 'suma segundos, pero falta la regla tiempo')]
      : [];
    case 'puente': if (enCiclo(o)) return [...si(z.h !== 1, 'tiene que ir en una sola fila'), ...si(!(o.prendido > 0 && o.apagado > 0), 'necesita canal, o prendido y apagado mayores que 0')];
      return [...si(z.h !== 1, 'tiene que ir en una sola fila'), ...si(o.falta !== undefined && (!o.extiende || !(o.falta > 0 && o.falta <= z.w)), 'necesita extiende, y falta mayor que 0 y no más que su ancho')];
    case 'bloque': return [...si(!!o.mide && (!!o.entera || !o.mide.every((v) => Number.isInteger(v) && v >= 6 && v <= 4 * T)), `necesita mide de 6 a ${4 * T} píxeles, y no va con entera`),
      ...si(!!o.corre && (!o.mide || !o.corre.every((v) => Number.isInteger(v) && Math.abs(v) <= 4 * T)), 'corre va con mide, en píxeles enteros'),
      ...si(o.peso !== undefined && !(o.peso >= 1 && o.peso <= 5), 'necesita peso de 1 a 5')];
    case 'ascensor': return [...si(o.vel !== undefined && !(o.vel > 0 && o.vel <= 1), 'necesita vel mayor que 0 y hasta 1'), ...si(o.regreso !== undefined && (!!o.baja || !(o.regreso > 0 && o.regreso <= 1)), 'necesita regreso mayor que 0 y hasta 1, y no va con baja')];
    case 'plataforma': return [...si(!o.dx === !o.dy, 'necesita dx o dy, uno solo'), ...si(!!o.pared && (!o.dx || z.w !== 1), 'con pared va de costado y en una sola columna'), ...si(o.vel !== undefined && !(o.vel > 0 && o.vel <= 1), 'necesita vel mayor que 0 y hasta 1')];
    case 'canon': return [...si(area !== 1 || !(o.cada > 0), 'tiene que ocupar una casilla y tener cada > 0'),
      ...si(o.vel !== undefined && !(o.vel >= 0.5 && o.vel <= 3), 'necesita vel de 0.5 a 3')];
    case 'rayo': return [
      ...si(o.cada !== undefined && !(Number.isInteger(o.cada) && o.cada >= 1 && !!n.reglas?.escudos), 'necesita cada entero, desde 1, y la regla escudos'),
      ...si(o.desde !== undefined && !['izq', 'der'].includes(o.desde), 'necesita desde: izq o der'),
      ...si(!o.canal && !o.apagado && z.h >= z.w && !n.reglas?.escudos, 'necesita apagado o canal: si no, nunca se puede cruzar'),
      ...si((o.cada ? columnas.filter((x) => (x - z.x) % o.cada! === 0).map((x) => ({ ...z, x, w: 1 })) : [z]).some((q) => soportesDe(n, q).includes(null)), 'tiene una punta en el aire: tiene que llegar al suelo, al techo o a una pared')];
    case 'tamano': return si(!TAMANOS[o.a], 'tiene un tamaño desconocido');
    case 'semilla': return si(!(Number.isInteger(o.dueno) && o.dueno >= 1 && o.dueno <= 8), 'necesita dueno, de 1 a 8');
    case 'cronometro': return si(!(Number.isInteger(o.dueno) && o.dueno >= 1 && o.dueno <= 8) || !n.reglas?.cronometros || z.h !== 1, 'necesita dueno, de 1 a 8, una sola fila y la regla cronometros');
    case 'medida': return si(!['mas', 'menos'].includes(o.a) || z.h !== 1, 'necesita a: mas o menos, y una sola fila');
    case 'dormido': return si(!(o.aguanta > 0 && o.calma > 0) || Object.values(n.objetos).filter((q) => q.tipo === 'dormido').length > 1, 'necesita aguanta y calma, y va uno solo');
    case 'planta': return si(!(o.fuera >= 1 && o.dentro >= 1), 'necesita fuera y dentro, de un segundo o más');
    case 'giro': return si(o.a !== 'arriba' && o.a !== 'abajo', 'necesita a: arriba o abajo');
    case 'rampa':
      rampas.push(z);
      return [
        ...si(!['izq', 'der'].includes(o.dir) || (z.w !== z.h && z.w !== z.h * 2),
          'necesita dir y ser tan ancha como alta (empinada) o el doble de ancha (suave)'),
        ...si(!columnas.every((k) => firme(n, z.y + z.h, k)), 'tiene que estar apoyada en el suelo')];
    case 'impulsor': {
      const alto = o.alto ?? ARCO;
      return si(!['izq', 'der'].includes(o.dir) || !(o.largo >= 2 && o.largo <= 12) || !(alto >= 1 && alto <= 6) || z.h !== 1,
        'necesita dir, largo de 2 a 12, alto de 1 a 6 y una sola fila');
    }
    case 'resorte': return si(!(o.sube >= 1 && o.sube <= 6.5) || z.h !== 1, 'necesita sube, de 1 a 6.5 casillas, y una sola fila');
    case 'poder': return si(!PODERES.includes(o.da) || z.h !== 1 || (o.cuantos !== undefined && !esCantidad(o.cuantos)),
      `necesita da (${PODERES.join(', ')}), una sola fila y cuantos válido`);
    case 'vehiculo': return si(z.w !== CARRO.w || z.h !== CARRO.h, `tiene que medir ${CARRO.w} por ${CARRO.h}`);
    case 'cartel': return si(!('muestra' in o ? MUESTRAS.includes(o.muestra) : ['mover', 'accion', 'saltar', 'bajar'].includes(o.tecla)) || area !== 1,
      `necesita tecla (mover, accion, saltar o bajar) o muestra (${MUESTRAS.join(', ')}), y una sola casilla`);
    case 'adorno': return si(z.h !== 1 || z.w < 3, 'tiene que ocupar una sola fila, de tres casillas o más');
    case 'inicio': return si(area !== 1 || (o.cuantos !== undefined && !esCantidad(o.cuantos)) || (o.puesto !== undefined && !(Number.isInteger(o.puesto) && o.puesto >= 1 && o.puesto <= 8)), 'tiene que ocupar una sola casilla, con cuantos o puesto (de 1 a 8) válido');
    case 'grieta': return si(o.cuantos !== undefined && !esCantidad(o.cuantos), 'necesita cuantos válido');
    case 'ladrillo': return [...si(![1, 2, 3].includes(o.golpes ?? 1), 'tiene que romperse con 1, 2 o 3 golpes'),
      ...si(o.color !== undefined && !LADRILLOS.includes(o.color), `color: ${LADRILLOS.join(', ')}`)];
    default: return [];
  }
}

/** Los números de cada regla, que tienen que ser mayores que cero. */
function numerosDe(regla: string, v: any): unknown[] {
  switch (regla) {
    case 'camara': return [v?.avance];
    case 'semaforo': return [v.verde, v.rojo, v.aviso ?? 1, v.primero ?? 1];
    case 'turnos': return [v.segundos];
    case 'oleada': return [v.cada, v.vel, v.hueco ?? 1];
    case 'encastre': return [v?.cada, v?.meta ?? 1, v?.apura || 1];
    // Puede no haber de un lado, pero alguno tiene que haber.
    case 'escudos': return [v?.frente, v?.arriba].every((x) => Number.isInteger(x) && x >= 0) ? [v.frente + v.arriba] : [0];
    case 'fronton': return [v?.vel];
    case 'cronometros': return [v?.desde, v?.margen];
    case 'campana': return [];
    case 'relevo': return [v?.saltos, ...Object.values(v?.suben ?? {})];
    case 'niebla': return [v === 'persigue' ? 1 : v];
    default: return SI_O_NO.includes(regla) ? [] : [v];
  }
}

function revisarReglas({ n, e }: Revision): void {
  for (const [r, v] of Object.entries(n.reglas ?? {})) {
    if (r === 'camara' && typeof v === 'string') { if (!['grupo', 'propia', 'sala'].includes(v)) e.push('cámara desconocida'); continue; }
    if (r === 'campana' && !Object.values(n.objetos).some((o) => activa(o) && 'canal' in o && o.canal === v)) e.push('nada levanta la campana');
    if (r === 'relevo') {
      if (!n.reglas!.compartido || n.reglas!.vuelo) e.push('el relevo necesita compartido, y no se combina con vuelo');
      const canales = Object.values(n.objetos).flatMap((o) => (activa(o) && 'canal' in o ? [o.canal] : []));
      if (Object.keys(v?.suben ?? {}).some((c) => !canales.includes(c))) e.push('nada activa los saltos que suben');
    }
    const numeros = numerosDe(r, v);
    if (!REGLAS.includes(r) || numeros.some((x) => !((x as number) > 0))) e.push(`regla inválida: ${r}`);
  }
  const { naves, cronometros } = n.reglas ?? {}, no = ['vuelo', 'cuerda', 'compartido', 'girar', 'gravedad'].filter((r) => r in (n.reglas ?? {}));
  if (naves && (no.length || Object.values(n.objetos).some((o) => o.tipo === 'vehiculo'))) e.push(`las naves no se combinan con ${no.join(', ') || 'vehículo'}`);
  const { semaforo: s, recarga, energia, ladron } = n.reglas ?? {};
  if (s && (s.primero! > s.verde || s.aviso! >= Math.min(s.verde, s.rojo))) e.push('en el semáforo, primero no pasa de verde, y aviso es más corto que las dos luces');
  if (recarga && !energia) e.push('recarga necesita energia');
  if (ladron && !(n.mapa.some((f) => f.includes('?')) && n.mapa.some((f) => f.includes('L')))) e.push('ladron necesita un fantasma y una lámpara');
  if (cronometros) {
    const duenos = Object.values(n.objetos).flatMap((o) => (o.tipo === 'cronometro' ? [o.dueno] : []));
    if ([1, 2, 3, 4, 5, 6, 7, 8].some((d) => duenos.filter((q) => q === d).length !== 1)) e.push('va un cronómetro para cada uno, del 1 al 8');
  }
}

function revisarCamara({ n, e }: Revision): void {
  const { niebla, reaparecer, camara, oscuro } = n.reglas ?? {};
  if (niebla && reaparecer) e.push('con niebla no se puede reaparecer: el punto de control queda tapado');
  if (typeof camara === 'object' && camara.parejo && !n.reglas!.naves) e.push('la cámara pareja es para las naves');
  if (Object.values(n.objetos).some((o) => o.tipo === 'bloque' && o.cae) && !n.reglas?.naves) e.push('la caja con cae es para las naves: sin ellas ya cae sola');
  if (typeof camara === 'object' && oscuro) e.push('la cámara que avanza no se combina con oscuro');
  if (camara === 'sala' && Math.max(n.mapa[0].length, n.mapa.length * 16 / 9) > SALA) e.push(`con la cámara sala el nivel entra entero en pantalla: hasta ${SALA} casillas de ancho y ${Math.floor(SALA * 9 / 16)} de alto`);
  if (oscuro && camara) e.push('a oscuras la cámara siempre es propia');
  if (reaparecer && !['siempre', 'posta'].includes(String(reaparecer)) && !n.mapa[n.mapa.length - 1].includes('.'))
    e.push('con reaparecer tiene que haber algún pozo sin fondo: es la única muerte que deja volver');
}

function revisarHabilidades({ n, e, de }: Revision): void {
  if (de('poder').length && (n.modo || ['vuelo', 'compartido'].some((r) => r in (n.reglas ?? {}))))
    e.push('las habilidades son para la campaña y no se combinan con vuelo ni compartido');
  if (de('grieta').length && !de('poder').some((o) => o.tipo === 'poder' && o.da === 'romper')) e.push('hay bloques agrietados pero nadie los puede romper');
}

function revisarVehiculo({ n, e, de }: Revision): void {
  if (!de('vehiculo').length) return;
  if (de('vehiculo').length > 1) e.push('va un solo vehículo por nivel');
  if (de('ascensor').length || de('plataforma').length) e.push('el vehículo no se combina con ascensores ni plataformas');
  const sirven = ['tiempo', 'gravedad', 'reaparecer', 'oscuro', 'escondido', 'camara'];
  if (n.modo || typeof n.reglas?.camara === 'object' || Object.keys(n.reglas ?? {}).some((r) => !sirven.includes(r)))
    e.push(`el vehículo es para la campaña y solo se combina con ${sirven.join(', ')}`);
}

function revisarGravedad({ n, e, de, zonas, invertidas, rampas }: Revision): void {
  const { girar, cuerda, vuelo } = n.reglas ?? {};
  if (invertidas.some((z) => rampas.some((r) => toca(z, r)))) e.push('no puede haber rampas dentro de una zona invertida');
  if (invertidas.some((z) => n.mapa.some((f) => [...f].some((c, k) => c === '!' && k >= z.x && k < z.x + z.w))))
    e.push('un punto de control no puede estar en las columnas de una zona invertida: se vuelve cayendo del cielo');
  if (girar !== undefined && !['propia', 'todos'].includes(girar)) e.push('girar tiene que ser propia o todos');
  if (invertible(n) && (n.modo || cuerda || vuelo || de('vehiculo').length))
    e.push('la gravedad invertida es para la campaña y no se combina con cuerda, vuelo ni vehículo');
  if (zonas.some((a, i) => zonas.slice(i + 1).some((b) => toca(a, b)))) e.push('las zonas de gravedad no se pueden encimar');
}

function revisarSemillas({ n, e, texto, de }: Revision): void {
  const { relojes, tiempo, escondido } = n.reglas ?? {}, propias = de('semilla').length > 0;
  if (propias && n.modo) e.push('las semillas de cada jugador son para la campaña');
  if (relojes && (n.modo || tiempo)) e.push('los relojes propios son para la campaña y no se combinan con tiempo');
  if (escondido && !propias && !texto.includes('*')) e.push('para esconder la lámpara hacen falta semillas');
  if (n.reglas?.sinLampara && (escondido || n.modo || (!propias && !texto.includes('*') && !n.reglas.encastre) || texto.includes('L'))) e.push('sin lámpara el portal se abre con semillas: hacen falta, y el mapa va sin L');
  if (texto.includes('@') && !tiempo && !relojes) e.push('hay relojes pero falta la regla tiempo o relojes');
}

function revisarPelotas({ n, e, texto, objetos }: Revision): void {
  const { pelotas: cuantas, duelo, tiempo } = n.reglas ?? {}, hay = texto.split('(').length - 1;
  const sirve = duelo === 'territorio' || objetos.some((o) => o.tipo === 'diana' || o.tipo === 'ladrillo');
  // Las del jefe se revisan con él.
  if (hay > 0 !== sirve && !objetos.some((o) => o.tipo === 'jefe')) e.push('las pelotas van con dianas, ladrillos o el duelo de territorio');
  if (n.reglas?.fronton) {
    const no = ['compartido', 'duelo', 'escondido', 'sinLampara', 'gravedad', 'girar', 'vuelo'];
    if (no.some((r) => r in n.reglas!) || n.modo || objetos.some((o) => o.tipo === 'jefe' || o.tipo === 'diana' || (o.tipo === 'ladrillo' && o.vuelve))) e.push('fronton va con pelotas y ladrillos que no vuelven, y no se combina con jefe, diana, ' + no.join(', '));
    if (!(n.reglas.fronton.vel <= 12)) e.push('fronton: vel hasta 12');
  } else if (objetos.some((o) => o.tipo === 'ladrillo' && o.apura)) e.push('el ladrillo que apura necesita la regla fronton');
  if (cuantas !== undefined && !(hay && esCantidad(cuantas))) e.push('regla inválida: pelotas');
  if (duelo === 'territorio' && (!tiempo || [...texto].filter((c) => SOLIDOS.includes(c)).length > PINTABLES))
    e.push(`el duelo de territorio pide la regla tiempo y hasta ${PINTABLES} casillas de suelo`);
  for (let k = 2; k <= 8; k++) {
    const piden = objetos.reduce((t, o) => t + (o.tipo === 'diana' ? escalar(o.pide ?? 1, k) : 0), 0);
    if (piden > Math.min(hay, cuantas ? escalar(cuantas, k) : hay)) { e.push(`con ${k} jugadores faltan pelotas para las dianas`); break; }
  }
}

function revisarEncastre({ n, e, texto }: Revision): void {
  const encastre = n.reglas?.encastre;
  if (!encastre) return;
  if (encastre.bocas) {
    if (n.modo || !encastre.meta || !n.reglas!.sinLampara || n.reglas!.camara !== 'sala') e.push('encastre con bocas pide meta, sinLampara y la cámara sala, y no va en modos');
    if (Object.keys(n.reglas!).some((r) => !['encastre', 'sinLampara', 'camara', 'pesa'].includes(r))) e.push('encastre con bocas solo se combina con sinLampara, camara y pesa');
    // El tablero se dibuja sobre el suelo macizo, arriba del pasillo.
    if (n.mapa.length !== 15 || n.mapa[0].length < 16 || n.mapa.slice(0, 11).some((f) => /[^#]/.test(f)) || [...texto].some((c) => !'.#PG'.includes(c) && n.objetos[c]?.tipo !== 'inicio'))
      e.push('encastre con bocas pide 15 filas: las once de arriba macizas y, debajo, el pasillo con P y G');
    return;
  }
  if (!n.modo === !encastre.meta) e.push('encastre: con meta es de campaña y sin meta es sin fin');
  if (Object.keys(n.reglas!).some((r) => !['encastre', 'tiempo', 'compartido'].includes(r))) e.push('encastre solo se combina con tiempo y compartido');
  if (n.mapa.length < 11 || n.mapa.length > 15 || n.mapa[0].length !== ANCHO_VISTA / T || /[^.#]/.test(texto))
    e.push('encastre pide un mapa de 24 de ancho y 11 a 15 de alto, solo con suelo');
}
