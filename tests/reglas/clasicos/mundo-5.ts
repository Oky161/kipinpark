// "Clásicos", mundo 5: lo que se le pide a sus niveles.
import { MUNDO_5 } from '../../personas-clasicos/mundo-5';
import { deciden } from './comun';

deciden(MUNDO_5, () => ({ bots: [1, 4], intentos: 2 }));
