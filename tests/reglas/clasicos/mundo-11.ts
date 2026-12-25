// "Clásicos", mundo 11: lo que se le pide a sus niveles.
import { MUNDO_11 } from '../../personas-clasicos/mundo-11';
import { deciden } from './comun';

deciden(MUNDO_11, () => ({ bots: [1], intentos: 1 }));
