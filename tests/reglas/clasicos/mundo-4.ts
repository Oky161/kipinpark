// "Clásicos", mundo 4: lo que se le pide a sus niveles.
import { MUNDO_4 } from '../../personas-clasicos/mundo-4';
import { deciden } from './comun';

deciden(MUNDO_4, () => ({ bots: [1, 2, 3, 5, 7], intentos: 1 }));
