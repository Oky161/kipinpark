// "Clásicos", mundo 8: lo que se le pide a sus niveles.
import { MUNDO_8 } from '../../personas-clasicos/mundo-8';
import { deciden } from './comun';

// En los cuatro se puede perder: a quien juega mal se le permite un intento más. El que cabecea siempre con el medio tarda en acertar el último ladrillo.
deciden(MUNDO_8, (_id, como) => ({ bots: [1, 4], intentos: /^(sabe|piensa)/.test(como) ? 2 : 3, segundos: como.startsWith('va') ? 240 : 150 }));
