// "Clásicos", mundo 12: lo que se le pide a sus niveles.
import { MUNDO_12 } from '../../personas-clasicos/mundo-12';
import { deciden } from './comun';

deciden(MUNDO_12, () => ({ bots: [1], intentos: 1 }));
