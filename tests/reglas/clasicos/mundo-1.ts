// "Clásicos", mundo 1: lo que se le pide a sus niveles.
import { MUNDO_1 } from '../../personas-clasicos/mundo-1';
import { deciden } from './comun';

deciden(MUNDO_1, () => ({ bots: [1], intentos: 1 }));
