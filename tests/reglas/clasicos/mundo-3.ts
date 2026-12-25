// "Clásicos", mundo 3: lo que se le pide a sus niveles.
import { MUNDO_3 } from '../../personas-clasicos/mundo-3';
import { deciden } from './comun';

deciden(MUNDO_3, () => ({ bots: [1], intentos: 1 }));
