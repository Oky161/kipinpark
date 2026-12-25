// "Clásicos", mundo 8: lo que se le pide a sus niveles.
import { MUNDO_8 } from '../../personas-clasicos/mundo-8';
import { deciden } from './comun';

deciden(MUNDO_8, () => ({ bots: [1], intentos: 1 }));
