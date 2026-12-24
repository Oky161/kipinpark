// Revisa el jefe de un nivel y las piezas que cambian con sus fases.
import { jefeDe } from './fases';
import type { Ataque, FaseJefe, Nivel, Objeto, ObjetoJefe } from './tipos';

/** Los que se saben dibujar: con boca, con dos caras o los demás. */
const aspectosDe = (fases: FaseJefe[]): string[] => (fases.some((f) => f?.boca) ? ['tragon'] : fases.some((f) => f?.debil === 'caras') ? ['doble'] : ['rodador', 'muro']);
/** Símbolos que pueden aparecer solo en algunas fases. */
const SIMBOLOS = 'P^S~*%$&?)(@_=-#';
/** Reglas que tienen sentido en una arena; las demás cuentan desde el principio del nivel o mueven la cámara. */
const REGLAS = ['campana', 'pelotas', 'gravedad', 'girar', 'mano'];
/** Segundos: menos que esto no se llega a ver venir. */
const AVISO = 0.8;

const entre = (v: unknown, a: number, b: number) => typeof v === 'number' && v >= a && v <= b;
const lista = (v: unknown, ok: (x: unknown) => boolean) => Array.isArray(v) && v.length > 0 && v.every(ok);

/** `esCantidad`: si vale como cantidad de jugadores. */
export function revisarJefe(n: Nivel, esCantidad: (c: unknown) => boolean): string[] {
  const e: string[] = [], jefe = jefeDe(n), objetos = Object.values(n.objetos);
  const conFases = Object.entries(n.objetos).filter(([, o]) => o.tipo === 'simbolo' || (o.tipo !== 'jefe' && o.fases !== undefined));
  if (!jefe) return conFases.map(([letra]) => `${letra} depende de las fases de un jefe, y no hay jefe`);
  if (objetos.filter((o) => o.tipo === 'jefe').length > 1) e.push('va un solo jefe por nivel');
  if (n.modo || Object.keys(n.reglas ?? {}).some((r) => !REGLAS.includes(r))) e.push(`el jefe es para la campaña y solo se combina con ${REGLAS.join(', ')}`);
  if (objetos.some((o) => o.tipo === 'vehiculo')) e.push('el jefe no se combina con el vehículo');
  const aspectos = aspectosDe(Array.isArray(jefe.fases) ? jefe.fases : []), { muerte } = jefe;
  if (!aspectos.includes(jefe.aspecto)) e.push(`el jefe necesita aspecto (${aspectos.join(', ')})`);
  if (muerte && typeof muerte === 'object') {
    if (!Number.isInteger(muerte.vidas) || !entre(muerte.vidas, 1, 20) || (muerte.mas !== undefined && !esCantidad(muerte.mas))) e.push('la muerte del jefe necesita vidas, de 1 a 20, y mas válido');
  } else if (muerte !== 'todo' && muerte !== 'fase') e.push('el jefe necesita muerte: todo o fase');
  if (!jefe.canal || !objetos.some((o) => o.tipo === 'compuerta' && o.canal === jefe.canal)) e.push('el canal del jefe tiene que abrir una compuerta');
  if (!lista(jefe.fases, (f) => !!f && typeof f === 'object')) return [...e, 'el jefe necesita al menos una fase'];
  for (const [letra, o] of conFases) revisarFases(letra, o, jefe.fases.length, esCantidad).forEach((p) => e.push(p));
  jefe.fases.forEach((f, i) => revisarFase(n, jefe, f, i + 1, esCantidad).forEach((p) => e.push(`fase ${i + 1} del jefe: ${p}`)));
  return e;
}

function revisarFases(letra: string, o: Objeto, cuantas: number, esCantidad: (c: unknown) => boolean): string[] {
  const e: string[] = [];
  if (o.fases !== undefined && !lista(o.fases, (k) => Number.isInteger(k) && entre(k, 1, cuantas))) e.push(`${letra} necesita fases de 1 a ${cuantas}`);
  if (o.tipo === 'simbolo' && (!(typeof o.es === 'string' && o.es.length === 1 && SIMBOLOS.includes(o.es)) || (o.cuantos !== undefined && !esCantidad(o.cuantos))))
    e.push(`${letra} necesita es, con uno de ${SIMBOLOS}, y cuantos válido`);
  return e;
}

function revisarFase(n: Nivel, jefe: ObjetoJefe, f: FaseJefe, k: number, esCantidad: (c: unknown) => boolean): string[] {
  const e: string[] = [], hay = (que: (o: Objeto) => boolean) => Object.values(n.objetos).some((o) => que(o) && (o.tipo === 'jefe' || !o.fases || o.fases.includes(k)));
  if (!Number.isInteger(f.golpes) || !entre(f.golpes, 1, 5)) e.push('necesita golpes, de 1 a 5');
  if (f.debil !== 'caja' && f.debil !== 'grieta' && !esCantidad(f.pide)) e.push('necesita pide');
  if (!entre(f.ritmo, 0.5, 10)) e.push('necesita ritmo, de 0.5 a 10 segundos');
  // El que se pisa por las dos caras se puede quedar quieto.
  const quieto = f.debil === 'caras' && Array.isArray(f.patron) && !f.patron.length;
  if (!quieto && !lista(f.patron, (a) => !!a && typeof a === 'object')) return [...e, 'necesita al menos un ataque en patron'];
  f.patron.forEach((a) => { const p = revisarAtaque(n, a); if (p) e.push(p); });
  if (f.boca && (!entre(f.boca.alto, 0, 20) || !entre(f.boca.mide, 1, 10))) e.push('necesita boca con alto y mide');
  const come = !!f.boca && f.patron.some((a) => a.tipo === 'aspira');
  if (!f.boca && f.patron.some((a) => a.tipo === 'aspira')) e.push('para aspirar necesita boca');
  if (f.debil === 'pisar') {
    // Solo queda tirado si lo frenan con una caja.
    if (!jefe.puas || !f.patron.some((a) => a.tipo === 'embiste') || !hay((o) => o.tipo === 'bloque')) e.push('para pisarlo necesita puas, embiste y una caja que lo frene');
  } else if (f.debil === 'caras') {
    // Sin gravedad propia nadie llega a la cara de abajo.
    if (jefe.puas || n.reglas?.girar !== 'propia') e.push('para pisarlo por las dos caras hace falta la regla girar propia y un jefe sin puas');
  } else if (f.debil === 'caja') {
    if (!come || !hay((o) => o.tipo === 'bloque')) e.push('para tragarse una caja necesita boca, aspira y una caja');
  } else if (f.debil === 'grieta') {
    if (!f.patron.some((a) => a.tipo === 'lengua') || !hay((o) => o.tipo === 'grieta')) e.push('para romperle los dientes necesita lengua y bloques agrietados');
  } else if (f.debil === 'pelota') {
    const o = f.ojos;
    if (f.boca) { if (!come) e.push('para tragarse una pelota necesita aspira'); } else if (!o || !lista(o.altos, (a) => entre(a, 0.5, 20)) || !entre(o.mide, 0.5, 4) || (o.mueve !== undefined && !entre(o.mueve, 0, 10))
      || (o.dura === undefined ? o.altos.length > 1 : !entre(o.dura, 1, 30))) e.push('necesita ojos con altos y mide, y dura si son varios');
    if (jefe.puas || !(n.mapa.some((q) => q.includes('(')) || hay((q) => q.tipo === 'simbolo' && q.es === '('))) e.push('necesita pelotas y un jefe sin puas');
  } else e.push('necesita debil: pisar, caras, pelota, caja o grieta');
  return e;
}

/** ¿Alguna pieza usa el canal del ataque? Un canal en lista es uno por fase. */
const canal = (n: Nivel, a: { canal?: string }, tipo?: Objeto['tipo']): boolean => a.canal === undefined
  || Object.values(n.objetos).some((o) => o.tipo !== 'jefe' && (!tipo || o.tipo === tipo) && 'canal' in o && ([] as unknown[]).concat(o.canal).includes(a.canal));

function revisarAtaque(n: Nivel, a: Ataque): string | null {
  if (!(a.aviso >= AVISO)) return `cada ataque necesita aviso, de ${AVISO} segundos o más`;
  switch (a.tipo) {
    case 'embiste': return ['izq', 'der'].includes(a.desde) && Number.isInteger(a.vel) && entre(a.vel, 1, 6) && entre(a.mareo, 1, 10) ? null
      : 'embiste necesita desde, vel de 1 a 6 y mareo de 1 a 10 segundos';
    case 'dispara': return lista(a.alturas, (h) => entre(h, 1, 20)) && Number.isInteger(a.veces) && entre(a.veces, 1, 20) && entre(a.cada, 0.3, 5) && entre(a.vel, 0.5, 4) ? null
      : 'dispara necesita alturas, veces, cada y vel de 0.5 a 4';
    case 'suelta': return lista(a.en, (c) => Number.isInteger(c) && entre(c, 0, n.mapa[0].length - 1)) ? null : 'suelta necesita en, con columnas del mapa';
    case 'flota': return entre(a.dura, 1, 20) && entre(a.mueve, 0, 12) && entre(a.vel, 0, 2) && canal(n, a) ? null
      : 'flota necesita dura de 1 a 20, mueve de 0 a 12, vel hasta 2 y un canal que use alguna pieza';
    // Más rápido no se podría caminar en contra.
    case 'aspira': return entre(a.dura, 1, 20) && entre(a.vel, 0.25, 1.25) && canal(n, a) ? null : 'aspira necesita dura de 1 a 20 y vel de 0.25 a 1.25';
    case 'lengua': return entre(a.dura, 1, 20) && !!a.canal && canal(n, a, 'plataforma') ? null : 'lengua necesita dura de 1 a 20 y el canal de una plataforma';
    default: return `no existe el ataque ${(a as { tipo: string }).tipo}`;
  }
}
