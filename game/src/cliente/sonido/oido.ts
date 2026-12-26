// Decide qué suena mirando dos fotos seguidas. Sin audio ni navegador, para poder probarlo.
import { ANCHO, Foto } from '../../sim/mundo';
import type { Nombre } from './sonidos';

/** Quiénes ya sonaron en esta subida. */
const subia = new Set<number>();
/** Lo más rápido que cayó cada uno desde que dejó el suelo. */
const bajaba = new Map<number, number>();
/**
 * Qué cambió entre dos fotos. Se deduce acá, y no en el host, porque alguna foto puede perderse.
 * `visible` dice si algo está en pantalla: lo que pasa lejos no suena.
 */
export function escuchar(a: Foto, b: Foto, vuelo: boolean, visible: (x: number) => boolean): Nombre[] {
  // Al cambiar de fase todo salta a su lugar: suena eso y nada más.
  if (a.jefe && b.jefe && a.jefe.fase !== b.jefe.fase) return ['fase'];
  const s = new Set<Nombre>();
  // Lo que se repite mientras algo se mueve va cada tantos pasos, aunque falte alguna foto.
  const cada = (n: number) => Math.floor(b.tick / n) !== Math.floor(a.tick / n);
  const caen = new Map(a.js.map((j) => [j.id, j]));
  for (const j of b.js) {
    const p = caen.get(j.id);
    if (!p) continue;
    if (j.muerto && !p.muerto) s.add('caida');
    if (!j.muerto && p.muerto) s.add('cielo');
    if (j.dentro !== p.dentro) s.add(j.dentro ? 'entra' : 'sale');
    if (j.auto !== p.auto) s.add(j.auto ? 'entra' : 'sale');
    if (j.planea && !p.planea) s.add('aleteo');
    if (j.en !== p.en) s.add(j.en ? 'atrae' : 'lanza');
    if (j.w !== p.w && !b.medidas) s.add(j.w > ANCHO ? 'agranda' : j.w < ANCHO ? 'achica' : 'tamano');
    if (j.posta > p.posta) s.add('posta');
    if (j.activo && !p.activo) s.add('turno');
    // El reloj de cualquiera apura a todos: si se agota uno, pierden todos.
    if (!j.dentro && j.queda >= 0 && j.queda <= 5 && j.queda < p.queda) s.add('tic');
    // Un tirón hacia arriba es un salto si venía del suelo y un rebote si venía por el aire.
    const vy = (j.y - p.y) * j.s, sube = vy < -1.5 && !subia.has(j.id);
    if (vy < -1.5) subia.add(j.id); else if (vy > -0.5) subia.delete(j.id);
    const gira = j.s !== p.s && !j.muerto && !p.muerto && !j.dentro;
    if (gira) s.add('gira');
    const fuera = gira || j.muerto || p.muerto || j.dentro || p.dentro || j.en || p.en || j.auto !== p.auto;
    if (!fuera && j.piso && !p.piso && (bajaba.get(j.id) ?? 0) > 1.4) s.add(j.w > ANCHO ? 'retumba' : 'aterriza');
    bajaba.set(j.id, fuera || j.piso ? 0 : Math.max(bajaba.get(j.id) ?? 0, vy));
    if (sube && !fuera && j.w === p.w) s.add(j.lanzado ? 'impulso' : vuelo ? 'aleteo' : (p.piso || b.relevo) && vy > -4.6 ? (j.w > ANCHO ? 'salto-grave' : j.w < ANCHO ? 'salto-agudo' : 'salto') : 'rebote');
  }
  // Una caja que sale despedida de golpe: la lanzó un resorte. Las que tira un jefe ya suenan con él.
  if (!b.jefe) b.bloques.forEach((q, i) => {
    const p = a.bloques[i], vy = p ? q.y - p.y : 0;
    if (vy < -4.6 && !subia.has(-1 - i)) s.add('rebote');
    if (vy < -1.5) subia.add(-1 - i); else if (vy > -0.5) subia.delete(-1 - i);
  });
  if (cada(8) && b.js.some((j) => j.resbala && visible(j.x))) s.add('resbala');
  if (b.brotes?.some((q) => !a.brotes?.some((p) => p.de === q.de))) s.add('brota');
  if (b.farol.de !== a.farol.de && b.farol.de > 0) s.add(a.farol.de > 0 ? 'pase' : 'lampara');
  if (b.abierto && !a.abierto) s.add('portal');
  if (b.semillas.length < a.semillas.length || (b.semillas.length > 0 && b.marcador.some((m, i) => m.p > (a.marcador[i]?.p ?? 0)))) s.add('semilla');
  // Con la última, se abre el portón de la salida.
  if (b.total && !b.semillas.length && a.semillas.length) s.add('porton');
  if (b.relojes.length < a.relojes.length) s.add('reloj');
  const [p, q] = [a.jefe, b.jefe], golpeado = !!p && !!q && q.golpes < p.golpes;
  if (p && q) alJefe(p, q).forEach((n) => s.add(n));
  // Al pegarle, los bichos se van solos.
  if (b.bichos.length < a.bichos.length && !golpeado) s.add('aplasta');
  b.botones.forEach((q, i) => { const p = a.botones[i]; if (p && p.activo !== q.activo) s.add(q.suma ? 'reloj' : q.activo ? 'aprieta' : 'suelta'); });
  b.compuertas.forEach((q, i) => { const p = a.compuertas[i]; if (p && p.abierta !== q.abierta) s.add(q.abierta ? 'abre' : 'cierra'); });
  b.puentes.forEach((q, i) => { const p = a.puentes[i]; if (p && !q.solo && p.firme !== q.firme) s.add(q.firme ? 'abre' : 'cierra'); });
  b.gravedades.forEach((q, i) => {
    const p = a.gravedades[i];
    if (p && p.activo !== q.activo) s.add(q.fuerza < 0 ? 'gira' : q.activo === q.fuerza < 1 ? 'liviano' : 'pesado');
  });
  b.ascensores.forEach((q, i) => {
    const p = a.ascensores[i];
    if (!p) return;
    if (q.trabado && !p.trabado) s.add('traba');
    if (cada(10) && q.y !== p.y && visible(q.x)) s.add('sube');
  });
  b.cronometros?.lista.forEach((q, i) => { if (q.frenado && a.cronometros && !a.cronometros.lista[i].frenado) s.add('marca'); });
  if (b.cronometros?.estado === 1 && a.cronometros?.estado === 0) s.add('rojo');
  if (b.cronometros?.estado === 2 && a.cronometros?.estado !== 2) s.add('fila');
  if (b.medidas) for (const j of b.js) { const p = a.js.find((q) => q.id === j.id); if (p && Math.floor(p.h / 3) !== Math.floor(j.h / 3) && !j.muerto && !p.muerto) s.add(j.h > p.h ? 'estira' : 'encoge'); }
  b.escudos.forEach((q, i) => { if (q.de && !a.escudos[i]?.de) s.add('escudo'); });
  // Un tiro que desaparece pegado a un escudo en uso lo frenó ese escudo.
  if (a.tiros.some((t) => !b.tiros.some((q) => q.id === t.id)
    && b.escudos.some((e) => e.de && Math.abs(e.x - t.x) < 14 && t.y > e.y - 8 && t.y < e.y + 28))) s.add('frena');
  b.dianas.forEach((q, i) => { if (q.activo && !a.dianas[i]?.activo) s.add('portal'); });
  // Se nota cuando una diana recibe una pelota aunque todavía le falten.
  if (b.dianas.some((q, i) => !q.activo && q.faltan < (a.dianas[i]?.faltan ?? 0))) s.add('punto');
  if (b.pelotas.length === a.pelotas.length && b.pelotas.some((q, i) => q.toques > a.pelotas[i].toques && visible(q.x))) s.add('patea');
  const golpes = (f: Foto) => f.ladrillos.reduce((t, l) => t + l.golpes, 0);
  if (golpes(b) < golpes(a)) s.add('rompe'); else if (golpes(b) > golpes(a)) s.add('encastra');
  if (b.grietas.length < a.grietas.length) s.add('rompe');
  b.poderes.forEach((q, i) => { const p = a.poderes[i]; if (p && p.de !== q.de) s.add(q.de ? 'agarra' : 'deja'); });
  if (a.vehiculo && b.vehiculo && !b.vehiculo.muerto) {
    const antes = Math.abs(a.vehiculo.vx), va = Math.abs(b.vehiculo.vx);
    if (antes > 0.7 && !va) s.add('choca');
    // Cuanto más rápido va, más seguido suena.
    else if (va > 0.13 && Math.floor(b.tick / (va > 1.3 ? 7 : va > 0.7 ? 10 : 15)) !== Math.floor(a.tick / (va > 1.3 ? 7 : va > 0.7 ? 10 : 15))) s.add('rueda');
  }
  if (b.pintadas.length !== a.pintadas.length || b.pintadas.some((q, i) => q.de !== a.pintadas[i].de)) s.add('pinta');
  if (a.encastre && b.encastre && a.encastre.fijas !== b.encastre.fijas) {
    const llenas = (e: string) => [...e].filter((c) => c !== '0').length;
    s.add(llenas(b.encastre.fijas) < llenas(a.encastre.fijas) ? 'fila' : 'encastra');
  }
  b.pisos.forEach((q, i) => {
    if (q.e === 1 && a.pisos[i]?.e === 0 && visible(q.x)) s.add('cruje');
    else if (q.e >= 2 && a.pisos[i]?.e < 2 && visible(q.x)) s.add('rompe');
  });
  if (cada(9)) b.bloques.forEach((q, i) => { if (a.bloques[i] && a.bloques[i].x !== q.x && visible(q.x)) s.add('arrastra'); });
  b.rayos.forEach((q, i) => { if (q.e === 2 && a.rayos[i]?.e !== 2 && (visible(q.x) || visible(q.x + q.w))) s.add('rayo'); });
  if (b.tiros.some((t) => visible(t.x) && !a.tiros.some((q) => q.id === t.id))) s.add('tiro');
  if (b.puntos > a.puntos && !b.encastre) s.add('punto');
  if (b.resta !== a.resta && b.resta >= 0 && b.resta <= 5 && a.resta > b.resta) s.add('tic');
  if (b.dormido && a.dormido && b.dormido.e > a.dormido.e) s.add(b.dormido.e === 2 ? 'rojo' : 'aviso');
  if (b.senal !== a.senal) s.add(b.senal === 2 ? 'rojo' : b.senal === 1 ? 'aviso' : 'verde');
  if (b.fase !== a.fase) { if (b.fase === 'victoria' || b.fase === 'fin') s.add('victoria'); else if (b.fase === 'derrota') s.add('derrota'); }
  return [...s];
}

/** Avisa que ataca, lo frenan, le cierran un ojo o le pegan. */
function alJefe(p: NonNullable<Foto['jefe']>, q: NonNullable<Foto['jefe']>): Nombre[] {
  if (q.golpes < p.golpes) return [q.vencido ? 'vencido' : 'golpe'];
  if (q.estado === 'avisa' && p.estado !== 'avisa') return ['amenaza'];
  if (q.estado === 'mareado' && p.estado === 'ataca') return ['choca'];
  return q.ojos.some((o, i) => o.cerrado && !p.ojos[i]?.cerrado) ? ['punto'] : [];
}
