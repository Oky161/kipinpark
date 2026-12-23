// Números de la física y las mecánicas: casillas y píxeles por paso, a 60 pasos por segundo.

export const T = 16;
export const ANCHO = 12;
export const ALTO = 14;

export const VEL = 1.5;
export const GRAVEDAD = 0.4;
export const SALTO = 5.5;
/** Salto corto: al soltar la tecla subiendo, desde qué parte de la velocidad inicial se corta y cuánta queda.
 * Con un toque sube una casilla. */
export const CORTE = { desde: 0.79, queda: 0.36 };
export const RESORTE = 9.4;
export const CAIDA_MAX = 6;
export const COYOTE = 6;
export const BUFFER = 6;
export const PISO_AVISO = 30;
export const PISO_AUSENTE = 150;
export const REBOTE = 4.4;
export const TIRO = 2;
export const AVISO = 60;
export const GRACIA = 24;
export const NIEBLA_ESPERA = 180;
export const REAPARECE = 60;
export const CEDE = 60;
export const CAMARA_ESPERA = 180;
/** La cámara que avanza se apura si están todos a menos de `borde` píxeles de su borde derecho. `tope`: casillas por segundo, menos de lo que se camina.
 * `sube` y `baja`: en cuántos pasos llega a ese tope y vuelve a lo normal. */
export const PRISA = { borde: 128, tope: 4.5, sube: 60, baja: 20 };
/** Ancho de lo que se ve sin alejar la cámara. */
export const ANCHO_VISTA = 384;
/** Pasos que tiene que esperar la lámpara entre un pase y otro. */
export const PASE = 30;
/** Rebote sobre un gomoso: normal y manteniendo saltar. */
export const REBOTE_ALTO = 6.3;
export const ALETEO = 3;
export const SALTO_CUESTA = 20;
export const RELOJ_SUMA = 10;
export const DISPARO = 4;
/** Cuánto sube quien va lanzado, por cada píxel que avanza. */
export const COMBA = 0.1;
/** El brote que agarra, en píxeles por paso: al salir y al volver. */
export const BROTE = { sale: 8, vuelve: 12 };
/** Velocidad con la que la pelota tiene que llegar a un ladrillo para gastarlo: apoyada o rodando no alcanza. */
export const ROMPE = 1.2;
/** Casillas que sube un impulsor si el nivel no dice otra cosa. */
export const ARCO = 3;
/** Habilidades: velocidad del salto alto, caída máxima planeando y pasos entre un golpe y otro. */
export const SALTO_ALTO = 7.6;
export const PLANEO = 0.6;
export const GOLPE = 12;
export const PODERES = ['salto', 'fuerza', 'romper', 'planear', 'techo'] as const;
/** Vehículo: lo que mide, en casillas, y cómo acelera, se deja ir, frena y retrocede. */
export const CARRO = { w: 3, h: 2, vel: 3, acelera: 0.04, roce: 0.015, freno: 0.12, atras: 0.8 };
/** Píxeles por paso que se resbala un jugador. */
export const RESBALA = 2;
/** Vehículo en una rampa: lo más rápido que sube, cuánto pierde subiendo de más y cuánto gana bajando. */
export const CUESTA = { vel: 1.8, pierde: 0.08, gana: 0.03 };
/** Alto del hueco entre columnas al empezar, en casillas. */
export const HUECO = 4.5;
/** Lo que mide cada tamaño de personaje. */
export const TAMANOS = { chico: { w: 7, h: 8 }, normal: { w: ANCHO, h: ALTO }, grande: { w: 20, h: 26 } };
/** Símbolos del mapa que son pared: suelo y cintas. */
export const SOLIDOS = '#<>';
/** Jefes, en pasos: descanso entre fases, salto a su lugar y lo que tarda en sacar las púas, cuánto aguanta mareado si sueltan la caja, golpe de pelota, caída final y pelota trabada.
 * `frena`: píxeles que rueda, como mínimo, antes de que lo paren. `junto`: en cuántos pasos le tienen que caer todos. `sopla`: cuánto tira de una pelota. */
export const JEFE = { descanso: 120, salto: 50, aterriza: 25, suelta: 30, aturdido: 90, cae: 90, trabada: 90, frena: 96, junto: 60, sopla: 0.04 };
/** Lo que baja, en píxeles, cuando queda panza arriba. */
export const PANZA = 20;
/** Tope de casillas que puede haber para pintar. */
export const PINTABLES = 400;
