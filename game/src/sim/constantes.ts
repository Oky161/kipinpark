// Números de la física y las mecánicas: casillas y píxeles por paso, a 60 pasos por segundo.

export const T = 16;
export const ANCHO = 12;
export const ALTO = 14;

/** Caminar, 3,75 casillas por segundo; el salto entero sube 1,6 casillas y dura 0,6 s. */
export const VEL = 1;
export const GRAVEDAD = 0.165;
export const SALTO = 2.95;
/** Bichos y plataformas: cada cuántos pasos avanzan un píxel. */
export const LENTO = 3;
/** Lo ancho de una pared que va y viene. */
export const PARED = 6;
/** Lo mismo para un ascensor que baja: a un tercio de lo que sube. Más rápido, con ocho no llegan a bajarse todos. */
export const BAJA = 3;
/** Salto corto: al soltar la tecla subiendo, desde qué parte de la velocidad inicial se corta y cuánta queda.
 * Con un toque sube una casilla. */
export const CORTE = { desde: 0.79, queda: 0.56 };
export const RESORTE = 5.95;
export const CAIDA_MAX = 4;
export const COYOTE = 8;
export const BUFFER = 8;
/** En cuántas partes viaja lo que queda de un botón con tiempo. */
export const PARTES = 24;
export const PISO_AVISO = 45;
export const PISO_AUSENTE = 225;
export const REBOTE = 2.82;
export const TIRO = 1.35;
/** Cuánto más lentos van los tiros de cañón con 8 jugadores; con 2 van a lo que dice el nivel y en el medio, en proporción. */
export const TIRO_AFLOJA = 0.15;
export const AVISO = 60;
export const GRACIA = 36;
export const NIEBLA_ESPERA = 180;
/** La que persigue: a más de `lejos` casillas del último va rápido, a menos de `cerca` va despacio, y en el medio, entre las dos. */
export const PERSIGUE = { cerca: 4.5, lejos: 7.5, lento: 0.9, rapido: 6 };
export const REAPARECE = 60;
export const CAMARA_ESPERA = 180;
/** La cámara que avanza se apura si están todos a menos de `borde` píxeles de su borde derecho. `tope`: casillas por segundo, menos de lo que se camina.
 * `sube` y `baja`: en cuántos pasos llega a ese tope y vuelve a lo normal. */
export const PRISA = { borde: 128, tope: 3, sube: 60, baja: 20 };
/** Ancho de lo que se ve sin alejar la cámara. */
export const ANCHO_VISTA = 384;
/** Lo que se estira el grupo antes de frenar, en píxeles de punta a punta: deja aire a los costados para que se vean enteros los dos extremos.
 * `salto`: lo que se puede pasar en el aire, para que un salto ya empezado termine y nadie quede frenado sobre un pozo.
 * `cede`: pasos tirando de más, sin que la otra punta se acerque, hasta que el borde afloja. */
export const JUNTOS = { largo: ANCHO_VISTA - 24, salto: 36, cede: 300 };
/** Pasos que tiene que esperar la lámpara entre un pase y otro. */
export const PASE = 30;
/** Rebote sobre un gomoso: normal y manteniendo saltar. */
export const REBOTE_ALTO = 4.05;
export const ALETEO = 1.93;
export const SALTO_CUESTA = 20;
export const RELOJ_SUMA = 15;
export const DISPARO = 4;
/** Cuánto sube quien va lanzado, por cada píxel que avanza. */
export const COMBA = 0.1;
/** El brote que agarra, en píxeles por paso: al salir y al volver. */
export const BROTE = { sale: 8, vuelve: 12 };
/** Pelota: caída, rebote, patada subiendo (alta) y bajando (rasante), cabezazo, y a cuánto va cuando se la lleva caminando. */
export const PELOTA = { cae: 0.089, sube: 2.5, lejos: 2, rasante: 2.5, cabeza: 3.07, guia: 1.07, lleva: 1 };
/** Pelota de la regla `fronton`. `borde`: a cuántos píxeles del medio de la cabeza sale lo más inclinada, `angulo`; `minimo`: lo menos que se inclina, y `costado`: cuánto si se le pega de lado, en radianes. `fuerza`: cuánto de la velocidad de quien le pega se suma a la suya. `apura`: por cuánto multiplica su velocidad cada ladrillo que apura. */
export const FRONTON = { borde: 10, angulo: 0.96, minimo: 0.07, costado: 1.3, fuerza: 0.6, apura: 1.25 };
/** Velocidad con la que la pelota tiene que llegar a un ladrillo para gastarlo: apoyada o rodando no alcanza. */
export const ROMPE = 1.05;
/** Casillas que sube un impulsor si el nivel no dice otra cosa. */
export const ARCO = 3;
/** Habilidades: velocidad del salto alto, caída máxima planeando y pasos entre un golpe y otro. */
export const SALTO_ALTO = 4.88;
export const PLANEO = 0.4;
export const GOLPE = 18;
export const PODERES = ['salto', 'fuerza', 'romper', 'planear', 'techo'] as const;
/** De qué color puede ser un `ladrillo`: es solo el dibujo. */
export const LADRILLOS = ['azul', 'rojo', 'amarillo', 'verde'] as const;
/** Las mecánicas que un `cartel` sabe explicar con un dibujo en el cielo. */
export const MUESTRAS = [
  'hombro', 'boton', 'caja', 'resorte', 'ascensor', 'puente', 'puente-tiempo', 'espinas', 'piso-fragil', 'caja-boton',
  'banderin', 'rayo', 'semillas', 'bicho', 'cinta', 'plataforma', 'viento', 'tiros',
  'camara', 'turnos', 'gomoso', 'erizo', 'prohibido', 'caja-escudo', 'fantasma', 'escudo', 'caja-color',
  'cuerda', 'energia', 'compartido', 'relevo', 'semaforo', 'liviana', 'zona', 'tamanos', 'pelota',
  'ladrillos', 'semilla-propia', 'relojes', 'impulsor', 'botas', 'guantes', 'casco', 'alas', 'carro',
  'rampa', 'hielo', 'zona-invertida', 'giro', 'iman', 'niebla', 'campana',
] as const;
/** El bicho dormido: qué parte del ruido que aguanta lo pone rojo, hasta dónde lo sube alguien que entra al portal, cuántos pasos pasan como mínimo en rojo antes de despertarse, cuántos tarda en volver a violeta, y los píxeles por paso con que se lanza. */
export const DORMIDO = { aviso: 0.6, portal: 0.8, gracia: 20, tarda: 45, ataque: 7 };
/** El vidrio de la lámpara: lo que mide, el grosor de sus paredes, cuánto se levanta (pasa alguien grande) y a cuántos píxeles por paso. */
export const VIDRIO = { w: 22, h: 19, borde: 2, alza: 34, lejos: 72, sube: 2, baja: 1 };
/** Vehículo: lo que mide, en casillas, y cómo acelera, se deja ir, frena y retrocede. */
export const CARRO = { w: 3, h: 2, vel: 2, acelera: 0.018, roce: 0.0067, freno: 0.053, atras: 0.53 };
/** Píxeles por paso que se resbala un jugador. */
export const RESBALA = 1;
/** Cuánto pierde por paso quien entra caminando al hielo: patina unos 12 píxeles para arriba y vuelve. */
export const PATINA = 0.04;
/** Vehículo en una rampa: lo más rápido que sube, cuánto pierde subiendo de más y cuánto gana bajando. */
export const CUESTA = { vel: 1.2, pierde: 0.036, gana: 0.013 };
/** Alto del hueco entre columnas al empezar, en casillas. */
export const HUECO = 4.5;
/** Botones que cambian de a poco el alto de quien los pisa: hasta dónde, y cada cuántos pasos suman o sacan un píxel. */
export const MEDIDAS = { min: 5, max: 48, cada: 5 };
/** Lo que mide cada tamaño de personaje. */
export const TAMANOS = { chico: { w: 7, h: 8 }, normal: { w: ANCHO, h: ALTO }, grande: { w: 20, h: 24 } };
/** Cintas: píxeles por paso y hacia dónde. La lenta, la normal y la rápida, que va a lo que se camina: en contra no se avanza. */
export const CINTAS: Readonly<Record<string, number>> = { '›': 0.25, '‹': -0.25, '>': 0.5, '<': -0.5, '»': 1, '«': -1 };
/** Símbolos del mapa que son pared: suelo y cintas. */
export const SOLIDOS = `#${Object.keys(CINTAS).join('')}`;
/** Jefes, en pasos: descanso entre fases, salto a su lugar y lo que tarda en sacar las púas, cuánto aguanta mareado si sueltan la caja, golpe de pelota, caída final y pelota trabada.
 * `frena`: píxeles que rueda, como mínimo, antes de que lo paren. `junto`: en cuántos pasos le tienen que caer todos. `sopla`: cuánto tira de una pelota. */
export const JEFE = { descanso: 120, salto: 65, aterriza: 35, suelta: 45, aturdido: 135, cae: 90, trabada: 90, frena: 96, junto: 60, filo: 5, sopla: 0.018 };
/** Lo que baja, en píxeles, cuando queda panza arriba. */
export const PANZA = 30;
/** Tope de casillas que puede haber para pintar. */
export const PINTABLES = 400;
/** Píxeles por paso de un fantasma. Un Tuki camina a 1: quien sale a tiempo se le escapa, y quien duda no. */
export const FANTASMA = 0.85;
/** El ladrón, el doble de lo que corre un jugador: si nadie lo mira, alcanza a cualquiera. */
export const LADRON = 2;
/** Pasos que el ladrón pasa apagado al arrancar. */
export const LADRON_ESPERA = 90;
