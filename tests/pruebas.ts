// Entrada de las pruebas. Todas: `npm test`. Algunas, por nombre: `npm test -- 44-botas`.
import './reglas/niveles';
import './reglas/cajas';
import './reglas/mecanismos';
import './reglas/peligros';
import './reglas/cuerda';
import './reglas/portal';
import './reglas/reglas';
import './reglas/accion';
import './reglas/movimiento';
import './reglas/red';
import './reglas/red-rapida';
import './reglas/sonidos';
import './reglas/validar';
import './reglas/saltos';
import './reglas/habilidades';
import './reglas/vehiculo';
import './reglas/gravedad';
import './reglas/rampas';
import './reglas/jefes';
import './reglas/jefes-finales';
import './reglas/pelotas';
import './reglas/modos';
import './reglas/individuales';
import './campana';
import { pruebaConRed, terminar } from './marco';
import { probarRelevo } from './reglas/relevo';

pruebaConRed('el relevo del túnel conecta y frena abusos', probarRelevo).then(terminar);
