// "Clásicos", mundo 7: lo que se le pide a sus niveles.
import { MUNDO_7 } from '../../personas-clasicos/mundo-7';
import { deciden } from './comun';

deciden(MUNDO_7, () => ({ bots: [1], intentos: 1 }));
