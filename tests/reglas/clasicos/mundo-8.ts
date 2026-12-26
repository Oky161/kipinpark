// "Clásicos", mundo 8: lo que se le pide a sus niveles.
import { MUNDO_8 } from '../../personas-clasicos/mundo-8';
import assert from 'assert';
import { Mundo, SALTAR } from '../../../game/src/sim/mundo';
import { correr, enOrden, prueba } from '../../marco';
import { deciden } from './comun';

const nivel = (id: string) => enOrden().find((n) => n.id === id)!;

// En los cuatro se puede perder: a quien juega mal se le permite un intento más. El que cabecea siempre con el medio tarda en acertar el último ladrillo.
deciden(MUNDO_8, (_id, como) => ({ bots: [1, 4], intentos: /^(sabe|piensa)/.test(como) ? 2 : 3, segundos: como.startsWith('va') ? 240 : 150 }));

prueba('en 8-2 y 8-4 la lámpara aparece al costado del portal, sin taparse con su copa, y se alcanza de un salto', () => {
  for (const id of ['clasico-8-2', 'clasico-8-4']) {
    const m = new Mundo(nivel(id), [1, 2]), l = m.farol, p = m.portal;
    // La copa sobresale del marco: 40 de ancho en total.
    const medio = p.x + p.w / 2;
    assert(l.x > medio + 20 || l.x + 10 < medio - 20, `${id}: lámpara en ${l.x}, portal en ${p.x}`);
    m.ladrillos.length = 0; m.pelotas.length = 0;
    const j = m.jugadores[0];
    j.x = l.x; m.jugadores[1].x = 2 * 16;
    correr(m, 1, () => 0);
    for (let t = 0; t < 40 && m.farol.de < 0; t++) m.paso(new Map([[j.id, SALTAR]]));
    assert.strictEqual(m.farol.de, j.id, `${id}: no la alcanza`);
  }
});
