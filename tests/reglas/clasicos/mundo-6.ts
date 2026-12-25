// "Clásicos", mundo 6: lo que se le pide a sus niveles.
import { MUNDO_6 } from '../../personas-clasicos/mundo-6';
import { deciden } from './comun';

deciden(MUNDO_6, () => ({ bots: [1], intentos: 1 }));
