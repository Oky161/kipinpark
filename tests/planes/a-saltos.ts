// Planes de bots del mundo "A saltos".
import { DER, SALTAR, T } from '../../game/src/sim/mundo';
import { bajarse, Etapa, fin, hacia, ir, lleva, lugar, pasar, Planes, pulso } from '../bots';

/** Por la izquierda de cada semilla propia: el dueño salta debajo y, si está alta, otro le hace de escalón. */
const propias = (alta: (y: number) => boolean, hasta: number): Etapa => ({
  bot: (m, j) => {
    const s = [...m.semillas].sort((a, b) => a.x - b.x)[0], dueno = m.jugadores.find((q) => q.id === s.de)!;
    if (j.muerto || dueno.muerto) return 0;
    const x = s.x - 2, sube = alta(s.y) ? m.jugadores.filter((q) => q !== dueno).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] : undefined;
    // Los demás hacen lugar atrás.
    if (j !== dueno && j !== sube) return j.x > x - 40 && j.x < x + 40 && j.piso ? pasar(m, j, x - 60) : bajarse(m, j);
    if (j === sube) return pasar(m, j, x);
    if (sube && !(sube.piso && Math.abs(sube.x - x) < 3)) return Math.abs(j.x - x) < 24 ? hacia(j, j.x < x ? x - 40 : x + 40) : 0;
    const d = x - j.x;
    return Math.abs(d) > 26 ? pasar(m, j, x) : hacia(j, x) | pulso(m, SALTAR);
  }, hasta: (m) => !m.semillas.some((s) => s.x < hasta * T) });

const planes: Planes = {
  '39-cada-uno-la-suya': [propias((y) => y < 7 * T, 99), fin],
  '41-liviano-y-pesado': [
    { bot: (m, j, i) => (i === m.jugadores.length - 1 ? pasar(m, j, 10 * T + 4) : m.botones[0].activo ? pasar(m, j, 29 * T - 6) : 0),
      hasta: (m) => m.botones[1].activo },
    { bot: (m, j) => (j.x < 44 * T - 20 ? ir(m, j, 1) : DER), hasta: (m) => m.bloques[0].x === 50 * T }, fin],
  '40-un-reloj-cada-uno': [
    { bot: (m, j, i) => { // cada uno el suyo, el de adelante el más lejano
      const n = m.jugadores.length;
      if (j.queda > 30 * 60) return j.x < 38 * T - (n - i) * 13 ? DER : 0;
      const x = (20 + 2 * i) * T;
      return Math.abs(j.x - x) < 24 && j.x > 18 * T ? hacia(j, x) | pulso(m, SALTAR) : ir(m, j, 1);
    }, hasta: (m) => m.jugadores.every((j) => j.queda > 20 * 60 && m.relojes.length <= 8 - m.jugadores.length) },
    // La mitad de atrás sostiene la pared; la de adelante pasa y la sostiene del otro lado.
    { bot: (m, j, i) => { const n = m.jugadores.length, a = Math.ceil(n / 2); return i < a ? hacia(j, lugar(40, i)) : m.compuertas[0].abierta
      || j.x < 44 * T ? hacia(j, lugar(52, i - a)) : 0; },
      hasta: (m) => m.botones[1].activo },
    { bot: (m, j, i) => { const a = Math.ceil(m.jugadores.length / 2); return i < a ? DER : hacia(j, lugar(52, i - a)); },
      hasta: (m) => m.jugadores.every((j) => j.x > 48 * T) }, fin],
  '42-por-el-aire': [
    { bot: (m, j) => (j.x < 21 * T ? ir(m, j, 1) : 0), hasta: (m) => m.jugadores.every((j) => !j.muerto && j.piso && j.x > 18 * T) },
    { bot: (m, j, i) => { // el último lleva encima al anterior, que salta en lo más alto
      const n = m.jugadores.length, abajo = m.jugadores[n - 1], x = 30 * T;
      if (i === n - 1) return j.muerto || j.x > 33 * T ? 0 : lleva(m, j) ? DER : pasar(m, j, x);
      if (i !== n - 2 || j.muerto) return j.x > 26 * T && !j.muerto ? pasar(m, j, 25 * T) : bajarse(m, j);
      if (j.x > 42 * T) return hacia(j, 44 * T + 4);
      if (j.piso && j.y + j.h === abajo.y && Math.abs(j.x - abajo.x) < 12) return abajo.envion && abajo.vy > -1 ? pulso(m, SALTAR) : 0;
      if (!abajo.piso || Math.abs(abajo.x - x) > 2) return 0;
      if (j.vy > 0 && j.y + j.h <= abajo.y) return hacia(j, x);
      return Math.abs(x - j.x) > 26 ? pasar(m, j, x) : hacia(j, x) | pulso(m, SALTAR);
    }, hasta: (m) => m.botones[0].activo }, fin],
  '43-semillas-en-el-aire': [
    { bot: (m, j, i) => { // uno sostiene el botón mientras el dueño salta
      const s = [...m.semillas].sort((a, b) => a.x - b.x)[0], d = m.jugadores.find((q) => q.id === s.de)!;
      const q = m.jugadores.filter((p) => p !== d).sort((a, b) => Math.abs(a.x - 10.5 * T) - Math.abs(b.x - 10.5 * T))[0];
      if (j === q) return pasar(m, j, 10 * T + 8);
      if (j !== d) return j.x > 9 * T && j.x < 14 * T ? pasar(m, j, 15 * T) : 0;
      if (!m.botones[0].activo) return bajarse(m, j);
      return Math.abs(s.x - 2 - j.x) < 20 ? hacia(j, s.x - 2) | pulso(m, SALTAR) : pasar(m, j, s.x - 2);
    }, hasta: (m) => !m.semillas.some((s) => s.x < 28 * T) },
    { bot: (m, j, i) => { // cada uno su reloj
      if (j.queda > 50 * 60) return 0;
      const x = (30 + 2 * i) * T;
      return Math.abs(j.x - x) < 24 ? hacia(j, x) | pulso(m, SALTAR) : pasar(m, j, x);
    }, hasta: (m) => m.relojes.length <= 8 - m.jugadores.length },
    { bot: (m, j, i) => (j.x < 55 * T + i * 13 ? ir(m, j, 1) : 0), hasta: (m) => m.jugadores.every((j) => !j.muerto && j.piso && j.x > 53 * T - 8) },
    propias(() => false, 99),
    { bot: (m, j, i) => pasar(m, j, lugar(66, i)), hasta: (m) => m.compuertas[0].abierta }, fin],
};
export default planes;
