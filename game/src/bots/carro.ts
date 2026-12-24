// "Todos al carro": subir detrás de las personas, bajar a empujar con ellas lo que haga falta y ocuparse de la parte del manejo que le toca, a su ritmo.
import type { Mundo } from '../sim/mundo';
import { hacia, ir, pulso } from './andar';
import { contacto } from '../sim/sistemas/bloques';
import { comun } from './comun';
import { BAJAR, DER, IZQ, Juega, SALTAR, T } from './equipo';

/** Pasos sin acelerar para entender que quieren frenar. */
const SOLTO = 20;
/** Los pozos de adelante, en píxeles. */
const pozos = (m: Mundo): [number, number][] => {
  const v = m.vehiculo!, f = m.nivel.mapa[Math.floor((v.y0 + v.h) / T)], van: [number, number][] = [];
  for (let c = 0; c < f.length; c++) if (f[c] === '.' && f[c - 1] === '#') { let a = c; while (f[a] === '.') a++; van.push([c * T, a * T]); }
  return van;
};

export const carro: Juega = (m, j, e) => {
  const v = m.vehiculo!, gente = e.gente(m), b = m.bloques[0], pide = !m.compuertas.every((d) => d.abierta), hoyos = pozos(m), llegada = Math.max(...hoyos.map(([, a]) => a)) + 2 * T;
  if (v.muerto || j.muerto) return 0;
  // Los que empujan la caja: si no alcanzan, bajan los bots que falten. Los demás esperan arriba.
  const empujan = pide ? contacto(m, b, -1, 3) : [], ayuda = gente.filter((q) => empujan.includes(q) && e.teclas(q.id) & IZQ).length;
  if (ayuda) { e.tareas.set('ayuda', m.tick); e.tareas.set('empujan', ayuda); }
  const tocan = Math.max(0, b.pide - (e.tareas.get('empujan') ?? 0)), suyos = e.suyos(m).sort((p, q) => +(p.auto > 0) - +(q.auto > 0) || p.id - q.id);
  const baja = pide && m.tick - (e.tareas.get('ayuda') ?? -999) < 90 && suyos.indexOf(j) < tocan;
  if (j.auto <= 0) {
    // Entre la caja y el carro no hay lugar para acomodarse: se suma por atrás y empuja.
    if (baja && j.x >= b.x + b.w && j.piso && !e.sobre(m, j)) return IZQ;
    if (v.x > llegada || baja) return resto(m, j, e);
    if (!gente.some((q) => q.auto > 0 || Math.abs(v.x - q.x) < 6 * T)) return resto(m, j, e);
    // Se había bajado: para volver a subir tiene que salir primero.
    if (j.auto < 0) return IZQ;
    return v.x + 18 > j.x ? ir(m, j, 1) : hacia(j, v.x + 18);
  }
  if (baja || (v.x > llegada && gente.some((q) => q.auto <= 0))) return v.vx ? 0 : pulso(m, BAJAR);
  const mia = m.reparto.get(j.id)!, con = (tecla: number) => gente.filter((q) => m.reparto.get(q.id)! & tecla);
  const todos = m.jugadores.every((q) => q.auto > 0), acelera = !con(DER).length || con(DER).some((q) => e.teclas(q.id) & DER);
  let teclas = 0;
  for (const tecla of [DER, IZQ, SALTAR]) {
    if (!(mia & tecla)) continue;
    const otros = con(tecla);
    // Si una persona maneja lo mismo, decide ella.
    if (otros.length) { if (otros.some((q) => e.teclas(q.id) & tecla)) teclas |= tecla; }
    // Sin personas que aceleren, lleva él el carro mientras ninguna frene.
    else if (tecla === DER) { if (v.x < llegada && todos && !pide && con(IZQ).every((q) => !(e.teclas(q.id) & IZQ))) teclas |= DER; }
    else if (tecla === IZQ && !con(DER).length) { if (v.vx > 0 && v.x > llegada) teclas |= IZQ; }
    else if (tecla === IZQ) { if (v.vx > 0 && con(DER).every((q) => !(e.teclas(q.id) & DER) && e.toco(q.id) > SOLTO)) teclas |= IZQ; }
    // Con las ruedas de atrás en el borde: con la punta no alcanza para los pozos largos.
    else if (acelera && hoyos.some(([de]) => v.x > de - 0.9 * T && v.x < de)) teclas |= pulso(m, SALTAR);
  }
  return teclas;
};
const resto = comun();
