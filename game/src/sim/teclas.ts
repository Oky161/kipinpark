/** Bits de cada tecla en lo que manda cada jugador. */
export const IZQ = 1;
export const DER = 2;
export const SALTAR = 4;
export const ENTRAR = 8;
export const ACCION = 16;
export const BAJAR = 32;
/** Todas juntas: el número más alto que se acepta por la red. */
export const TECLAS = IZQ | DER | SALTAR | ENTRAR | ACCION | BAJAR;
