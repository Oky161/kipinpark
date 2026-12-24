// Una lámpara sobre un piso fino, a un hombro de alto y sin pared contra la que apoyarse. La persona muestra lo que quiere: si salta abajo, un bot se le pone al lado de escalón; si se queda quieta abajo, un bot sube por ella.
import type { Jugador, Mundo } from '../sim/mundo';
import { hacia, lleva, montar, pulso } from './andar';
import { pies, Propio } from './comun';
import { BAJAR, DER, Equipo, IZQ, SALTAR, T } from './equipo';
import { masAlla, va } from './salas';

type Tramo = NonNullable<Propio['antes']>;
/** Pasos quieta abajo para que se le suban, y desde el último salto para que le hagan de escalón. */
const OFRECE = 45, INTENTA = 240;
/** Desde los hombros de `base`: salta derecho y, ya arriba, va a la lámpara. */
export const desdeHombros = (m: Mundo, j: Jugador, base: Jugador, piso: number): number =>
  (pies(j) <= piso ? hacia(j, m.farol.x - 1) | (j.piso ? pulso(m, SALTAR) : 0) : j.piso && Math.abs(pies(j) - base.y) < 2 ? (Math.abs(j.x - base.x) > 6 ? hacia(j, base.x) : pulso(m, SALTAR)) : !j.piso && j.vy < 0 && pies(j) < base.y ? 0 : montar(m, j, base));

/** En casillas: entre qué columnas está la repisa, su fila y la del suelo. `botas`: además hacen falta las botas; si las tiene un bot y la persona quiere subir, se las deja. `lugar`: dónde esperan los que no hacen nada; si no, atrás. */
export const conRepisa = (de: number, a: number, fila: number, suelo: number, botas = false, lugar?: [number, number]): Tramo => (m, j, e: Equipo) => {
  if (m.farol.de >= 0 || m.farol.y > fila * T) return null;
  const abajo = (q: Jugador) => pies(q) > fila * T && q.x + q.w > (de - 1) * T && q.x < (a + 1) * T, gente = e.gente(m).filter(abajo), suyos = e.suyos(m);
  // Saltar derecho y abajo es querer subir; pasar saltando, no.
  const salta = gente.find((g) => e.salto(g) === 0 && !(e.teclas(g.id) & (DER | IZQ)) && g.x > de * T - 12 && g.x < a * T);
  if (salta) { e.tareas.set('pide', m.tick); e.tareas.set('quien', salta.id); }
  const hace = m.tick - (e.tareas.get('pide') ?? -INTENTA), quiere = hace < INTENTA ? gente.find((g) => g.id === e.tareas.get('quien')) : undefined;
  const firme = gente.find((g) => g.piso && pies(g) === suelo * T && !e.sobre(m, g) && e.quieto(g) > OFRECE && (hace > 90 || g !== quiere) && g.x > de * T - 8 && g.x + g.w < a * T + 8);
  const espera = () => (lugar ? va(m, j, e, masAlla(m, j, e, lugar[0] * T, lugar[1] * T)) : e.seguir(m, j, 0, (de - 2) * T));
  if (pies(j) <= fila * T && j.x + j.w > de * T && j.x < a * T) return hacia(j, m.farol.x - 1) | (j.piso ? pulso(m, SALTAR) : 0);
  // Con una persona encima, quieto.
  if (abajo(j) && j.piso && gente.some((g) => e.sobre(m, g) === j)) return 0;
  if (quiere && !(firme && hace > 90)) {
    // Un poco antes, para no volver a pisarlas al ir a su lugar.
    if (botas && m.poder(j) === 'salto') return Math.abs(j.x - (de - 2) * T) > 6 || !j.piso ? va(m, j, e, (de - 2) * T) : pulso(m, BAJAR);
    // Se planta a su lado, del lado que tenga más repisa encima, y ya no se corre.
    if (!e.tareas.has('repisa')) e.tareas.set('repisa', Math.max(de * T, Math.min(a * T - 12, quiere.x + (quiere.x + 6 > (de + a) * T / 2 ? -14 : 14))));
    const x = e.tareas.get('repisa')!;
    // De escalón, el más alto que haya.
    if (!e.toma('pie', j, suyos.filter((q) => !abajo(q) || pies(q) > suelo * T - 2 * T).sort((p, q) => q.h - p.h || Math.abs(p.x - x) - Math.abs(q.x - x)))) return espera();
    return lleva(m, j) && Math.abs(j.x - x) < 14 ? 0 : Math.abs(j.x - x) < 3 && !e.sobre(m, j) ? 0 : va(m, j, e, x);
  }
  e.tareas.delete('repisa');
  // Las botas quedaron en el piso: las va a buscar el que está más cerca.
  const sueltas = botas ? m.poderes.find((p) => p.da === 'salto' && !p.de) : undefined;
  if (firme && sueltas && e.toma('busca', j, suyos.filter((q) => !m.poder(q)).sort((p, q) => Math.abs(p.x - sueltas.x) - Math.abs(q.x - sueltas.x)))) return va(m, j, e, sueltas.x);
  if (firme && !lleva1(m, firme, e)) return e.toma('sube', j, suyos.filter((q) => !botas || m.poder(q) === 'salto').sort((p, q) => q.h - p.h || Math.abs(p.x - firme.x) - Math.abs(q.x - firme.x))) ? (e.subiendo(j), desdeHombros(m, j, firme, fila * T)) : espera();
  return lugar && gente.length && !(botas && m.poder(j) === 'salto') ? espera() : null;
};
/** ¿Tiene encima a otra persona? */
const lleva1 = (m: Mundo, g: Jugador, e: Equipo) => e.gente(m).some((q) => q !== g && e.sobre(m, q) === g);
