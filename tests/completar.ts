// Los bots juegan un nivel entero. Lo usan las pruebas y `tools/tiempos.js`, que saca de acá los tiempos de las medallas.
import { Mundo, Nivel } from '../game/src/sim/mundo';
import type { Etapa } from './bots';
import { encastrador } from './encastrador';
import { correr } from './marco';

type Mirar = (m: Mundo) => void;
const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Sigue el plan hasta ganar; si pierde o se queda trabado, falla. */
export function completar(nivel: Nivel, n: number, plan: Etapa[], mirar: Mirar = () => {}): Mundo {
  const m = new Mundo(nivel, ids(n));
  mirar(m);
  plan.forEach((etapa, e) => {
    let t = 0;
    while (!etapa.hasta(m)) {
      correr(m, 1, etapa.bot); mirar(m);
      if (m.fase === 'derrota' || ++t > 15000) {
        const donde = JSON.stringify(m.jugadores.map((j) => [j.id, j.x, j.y, j.dentro, j.muerto]));
        throw new Error(`etapa ${e}, ${m.fase}, tick ${m.tick}, ${donde} farol ${m.farol.de} semillas ${JSON.stringify(m.semillas)}`);
      }
    }
  });
  return m;
}

/** Una partida de piezas que caen, hasta que termina: se puede perder. */
export function encastrarTodo(nivel: Nivel, n: number, azar: number, mirar: Mirar = () => {}): Mundo {
  const m = new Mundo(nivel, ids(n), azar), bot = encastrador();
  mirar(m);
  while (m.fase === 'jugando') { correr(m, 1, (_m, j) => bot(m, j.id)); mirar(m); }
  return m;
}
