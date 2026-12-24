// Los bots juegan un nivel entero. Lo usan las pruebas y `tools/tiempos.js`, que saca de acá los tiempos de las medallas.
import { DER, IZQ, Mundo, Nivel } from '../game/src/sim/mundo';
import { cabe } from '../game/src/sim/sistemas/camara';
import { salida } from '../game/src/bots/salida';
import type { Bot, Etapa } from './bots';
import { encastrador } from './encastrador';
import { correr } from './marco';

type Mirar = (m: Mundo) => void;
const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Nadie se queda tirando del borde: al que frena, espera. Así un plan que solo sale porque el borde aflojó no termina, y se nota. */
const sinTirar = (bot: Bot): Bot => (m, j, i) => {
  const pide = salida(m, j) ?? bot(m, j, i), s = (pide & DER ? 1 : 0) - (pide & IZQ ? 1 : 0);
  return !s || cabe(m, j, s) ? pide : pide & ~(DER | IZQ);
};

/** Sigue el plan hasta ganar; si pierde o se queda trabado, falla. */
export function completar(nivel: Nivel, n: number, plan: Etapa[], mirar: Mirar = () => {}): Mundo {
  const m = new Mundo(nivel, ids(n));
  mirar(m);
  plan.forEach((etapa, e) => {
    const bot = sinTirar(etapa.bot);
    let t = 0;
    while (!etapa.hasta(m)) {
      correr(m, 1, bot); mirar(m);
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
