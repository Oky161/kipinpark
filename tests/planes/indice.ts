// Cómo completan los bots cada nivel de campaña. La clave es el nombre del archivo del nivel, sin `.json`.
import primerosPasos from './primeros-pasos';
import caminos from './caminos';
import peligros from './peligros';
import enEquipo from './en-equipo';
import poderes from './poderes';
import pelotasYPiezas from './pelotas-y-piezas';
import aSaltos from './a-saltos';
import cadaUnoLoSuyo from './cada-uno-lo-suyo';
import patasParaArriba from './patas-para-arriba';
import sinAyuda from './sin-ayuda';
import bajoPresion from './bajo-presion';
import mezclas from './mezclas';
import jefes from './jefes';
import elUltimoTramo from './el-ultimo-tramo';
import jefesFinales from './jefes-finales';
import paraPensar from './para-pensar';
import pilotos from './pilotos';
import clasicos from './clasicos';

export const planes = { ...primerosPasos, ...caminos, ...peligros, ...enEquipo, ...poderes, ...pelotasYPiezas,
  ...aSaltos, ...cadaUnoLoSuyo, ...patasParaArriba, ...sinAyuda, ...bajoPresion, ...mezclas, ...jefes, ...elUltimoTramo, ...jefesFinales, ...pilotos, ...clasicos, ...paraPensar };
