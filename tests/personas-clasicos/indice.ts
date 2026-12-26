// Personas simuladas de "Clásicos", para probar los bots de la sala. Una sabe la solución y toma los papeles; la otra acompaña, y recién los toma si pasa un rato y no los tomó nadie.
// Los doce mundos ya están anotados: para hacer uno alcanza con su archivo.
import { CLASICOS } from '../../game/src/bots/clasicos/indice';
import { PERSONAS } from '../personas';
import { con } from './comun';
import { MUNDO_1 } from './mundo-1';
import { MUNDO_2 } from './mundo-2';
import { MUNDO_3 } from './mundo-3';
import { MUNDO_4 } from './mundo-4';
import { MUNDO_5 } from './mundo-5';
import { MUNDO_6 } from './mundo-6';
import { MUNDO_7 } from './mundo-7';
import { MUNDO_8 } from './mundo-8';
import { MUNDO_9 } from './mundo-9';
import { MUNDO_10 } from './mundo-10';
import { MUNDO_11 } from './mundo-11';
import { MUNDO_12 } from './mundo-12';

Object.assign(PERSONAS, Object.fromEntries(Object.keys(CLASICOS).map((id) => [id, { 'sabe qué hacer': con(id, 0), 'espera a ver qué hacen': con(id, 1) }])));

const mundos = [MUNDO_1, MUNDO_2, MUNDO_3, MUNDO_4, MUNDO_5, MUNDO_6, MUNDO_7, MUNDO_8, MUNDO_9, MUNDO_10, MUNDO_11, MUNDO_12];
for (const m of mundos) for (const [id, cuida] of Object.entries(m.cuidan ?? {})) for (const como of Object.keys(PERSONAS[id])) PERSONAS[id][como] = cuida(PERSONAS[id][como]);
/** Los niveles donde los bots le dejan el primer papel a la persona. */
export const ESPERAN = new Set(mundos.flatMap((m) => m.esperan));
