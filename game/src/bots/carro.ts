// "Todos al carro": subir detrás de las personas y ocuparse de la parte que le toca, a su ritmo.
import { parte } from '../sim/mundo';
import { ir, pulso } from './andar';
import { acompana, DER, ENTRAR, IZQ, Juega, SALTAR, T } from './equipo';

/** Dónde conviene saltar: el borde de cada pozo y antes del escalón. */
const SALTOS = [[31.1 * T, 32 * T], [52 * T - 98, 52 * T - 84], [69.1 * T, 70 * T]];
const LLEGADA = 79 * T, SOLTO = 20;

export const carro: Juega = (m, j, e) => {
  const v = m.vehiculo!, n = m.jugadores.length, gente = m.jugadores.filter((q) => !e.esBot(q));
  if (v.muerto || j.muerto) return 0;
  const bajo = v.x > LLEGADA && gente.some((q) => q.auto <= 0);
  if (j.auto <= 0) {
    if (v.x > LLEGADA) return acompana(m, j, e);
    if (!gente.some((q) => q.auto > 0 || v.x - q.x < 8 * T)) { const x = Math.max(0, v.x - 14); return e.seguir(m, j, 0, x, x); }
    return ir(m, j, v.x + 18 > j.x ? 1 : -1);
  }
  if (bajo) return v.vx ? 0 : pulso(m, ENTRAR);
  const indice = (id: number) => m.jugadores.findIndex((q) => q.id === id), mia = parte(indice(j.id), n);
  const con = (tecla: number) => gente.filter((q) => parte(indice(q.id), n) & tecla);
  const todos = m.jugadores.every((q) => q.auto > 0), acelera = !con(DER).length || con(DER).some((q) => e.teclas(q.id) & DER);
  let pide = 0;
  for (const tecla of [DER, IZQ, SALTAR]) {
    if (!(mia & tecla)) continue;
    const otros = con(tecla);
    // Si una persona maneja lo mismo, decide ella.
    if (otros.length) { if (otros.some((q) => e.teclas(q.id) & tecla)) pide |= tecla; }
    // Sin personas que aceleren, lleva él el carro mientras ninguna frene.
    else if (tecla === DER) { if (v.x < LLEGADA && todos && con(IZQ).every((q) => !(e.teclas(q.id) & IZQ))) pide |= DER; }
    else if (tecla === IZQ && !con(DER).length) { if (v.vx > 0 && v.x > LLEGADA) pide |= IZQ; }
    else if (tecla === IZQ) { if (v.vx > 0 && con(DER).every((q) => !(e.teclas(q.id) & DER) && e.toco(q.id) > SOLTO)) pide |= IZQ; }
    else if (tecla === SALTAR && acelera) {
      const trabado = !v.vx && v.x > 48 * T && v.x < 52 * T;
      if (trabado || SALTOS.some(([a, b]) => v.x > a && v.x < b)) pide |= pulso(m, SALTAR);
    }
  }
  return pide;
};
