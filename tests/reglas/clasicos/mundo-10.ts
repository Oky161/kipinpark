// "Clásicos", mundo 10: lo que se le pide a sus niveles.
import { MUNDO_10 } from '../../personas-clasicos/mundo-10';
import { deciden } from './comun';

deciden(MUNDO_10, () => ({ bots: [1], intentos: 1 }));
