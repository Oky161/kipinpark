// "Clásicos", mundo 9: lo que se le pide a sus niveles.
import { MUNDO_9 } from '../../personas-clasicos/mundo-9';
import { deciden } from './comun';

deciden(MUNDO_9, () => ({ bots: [1], intentos: 1 }));
