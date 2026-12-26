// Tipos de la simulación: el nivel como se escribe en levels/, lo que hay en el mundo y la foto que viaja por la red.
import type { FotoEncastre } from './encastre';
import type { LADRILLOS, MUESTRAS, PODERES, TAMANOS } from './constantes';

export type Da = typeof PODERES[number];
export type Muestra = typeof MUESTRAS[number];
export type ColorLadrillo = typeof LADRILLOS[number];
export type Tamano = keyof typeof TAMANOS;

/** Cantidad de jugadores: fija o relativa a los que hay en la partida. */
export type Cantidad = number | 'todos' | 'mitad' | 'doble' | 'resto' | 'cuarto' | 'otros' | 'sobran' | 'todos-2' | 'todos+1';

type Pieza =
  | { tipo: 'boton'; canal: string; requiere: Cantidad; modo: 'mantener' | 'fijo' | 'tiempo'; segundos?: number;
    /** Con pocos no ocupa toda su zona: se queda de este lado. Si falta, a la izquierda. `todo`, si es la repisa entera; `centro`, chico y en el medio de su zona, para poner varios cerca sin que una caja o alguien pise dos. */ lado?: 'der' | 'todo' | 'centro' }
  /** El mismo botón, sin canal: se pisa una vez, queda apretado y suma `segundos` al reloj del nivel. `cuantos`: los que hay, repartidos en la zona y nunca más de uno por casilla, para que midan todos lo mismo; si no se pone, uno por casilla. */
  | { tipo: 'boton'; modo: 'suma'; segundos: number; cuantos?: Cantidad; canal?: undefined }
  /** `alReves`: está abierta y se cierra cuando el botón está activo. */
  | { tipo: 'compuerta'; canal: string; alReves?: boolean }
  | { tipo: 'bloque'; empuje: Cantidad; dueno?: number; entera?: boolean; cae?: boolean;
    /** Ancho y alto en píxeles, para cajas que no miden casillas enteras: van al medio de su zona y apoyadas abajo. No va con `entera`. */ mide?: [number, number];
    /** Con `mide`, cuántos píxeles empieza corrida, para la derecha y para abajo: así se arman pilas inclinadas. */ corre?: [number, number];
    /** Cuántas veces más lento que caminando se la empuja, a toda velocidad: arranca de a poco, y cae más lejos cuanto más impulso lleva. Sin esto, la que tiene dueño no pesa. */ peso?: number }
  | { tipo: 'ascensor'; carga: Cantidad; sube: number; traba?: boolean;
    /** Al revés: con la carga baja esas casillas y se queda; sube cuando falta alguien, aunque sea por un salto. */ baja?: boolean;
    /** Las cajas son parte de la carga: el número va entero aunque jueguen menos, y lo que falta se completa con cajas. */ cajas?: boolean;
    /** Píxeles por paso, hasta 1. Sin esto sube a 1. */ vel?: number;
    /** Lo mismo para cuando vuelve porque falta alguien. Sin esto, un tercio. No va con `baja`. */ regreso?: number }
  /** `extiende`: en vez de aparecer entero sale de a poco hacia ese lado, y `falta`, las casillas que no llega a cubrir hasta que lo activan; si no se pone, todas. */
  | { tipo: 'puente'; canal: string; extiende?: 'izq' | 'der'; falta?: number }
  /** Sin canal se turna solo: tantos segundos no está y tantos sí. */
  | { tipo: 'puente'; canal?: undefined; prendido: number; apagado: number }
  /** `pared`: ocupa todo el alto de su zona, fina, y empuja de costado a quien encuentra. */
  | { tipo: 'plataforma'; dx?: number; dy?: number; canal?: string; pared?: boolean;
    /** Píxeles por paso, hasta 1. Sin esto, un tercio. */ vel?: number }
  | { tipo: 'canon'; dir: 'izq' | 'der'; cada: number; canal?: string;
    /** Píxeles por paso de sus tiros con 2 jugadores; con más afloja un poco. */
    vel?: number }
  | { tipo: 'viento'; dir: 'arriba' | 'izq' | 'der'; canal?: string }
  | { tipo: 'rayo'; prendido?: number; apagado?: number; canal?: string;
    /** Acostado y con la regla `escudos`: de qué lado sale. Si falta, de la derecha. */ desde?: 'izq' | 'der';
    /** Su zona se llena de rayos parados, uno cada tantas casillas. */ cada?: number }
  /** Con la regla `cronometros`: el botón que frena el de ese jugador. Si no juega, no está. */
  | { tipo: 'cronometro'; dueno: number }
  /** Agranda o achica de a poco a quien lo pisa. */
  | { tipo: 'medida'; a: 'mas' | 'menos' }
  | { tipo: 'tamano'; a: Tamano }
  /** Un bicho que duerme. `aguanta`: segundos de uno solo moviéndose hasta que se despierta. `calma`: cuánto baja el ruido, medido en jugadores que se mueven. */
  | { tipo: 'dormido'; aguanta: number; calma: number }
  /** Asoma de lo que tenga abajo: segundos afuera y segundos guardada. */
  | { tipo: 'planta'; fuera: number; dentro: number }
  | { tipo: 'diana'; canal: string; pide?: Cantidad }
  /** `vuelve`: segundos hasta que aparece de nuevo; si no se pone, no vuelve. */
  | { tipo: 'ladrillo'; golpes?: number; canal?: string; vuelve?: number; color?: ColorLadrillo; /** Al romperse apura las pelotas; solo con la regla `fronton`. */ apura?: boolean }
  /** Con `parejo`, si su dueño no juega pasa a otro de su mismo grupo, pares o impares, para que cada grupo conserve su tarea. */
  | { tipo: 'semilla'; dueno: number; parejo?: boolean }
  /** Con `fuerza` negativa se cae hacia arriba. */
  | { tipo: 'gravedad'; fuerza: number; canal?: string }
  /** Marcador: quien lo toca queda cayendo para ese lado hasta tocar otro. */
  | { tipo: 'giro'; a: 'arriba' | 'abajo' }
  /** `dir`: hacia dónde sube. Tan ancha como alta es empinada; el doble de ancha, suave. */
  | { tipo: 'rampa'; dir: 'izq' | 'der'; resbala?: boolean }
  | { tipo: 'impulsor'; dir: 'izq' | 'der'; largo: number; alto?: number }
  /** El resorte `S` con otra fuerza. `sube`: casillas que levanta desde donde se lo pisa; `S` levanta seis y media. */
  | { tipo: 'resorte'; sube: number }
  | { tipo: 'poder'; da: Da; cuantos?: Cantidad }
  /** `cuantos`: las que hay, de izquierda a derecha y de abajo hacia arriba; si no se pone, todas. */
  | { tipo: 'grieta'; cuantos?: Cantidad }
  | { tipo: 'vehiculo' }
  /** Otro lugar de salida: los últimos `cuantos` de la fila (si no se pone, la mitad) arrancan acá en vez de en `P`. Con `puesto`, arranca acá solo ese de la fila, desde 1, y puede haber varios. */
  | { tipo: 'inicio'; cuantos?: Cantidad; puesto?: number }
  /** Un dibujo en el cielo: qué hace una tecla (`mover` muestra izquierda y derecha) o cómo funciona una mecánica. No toca nada. */
  | { tipo: 'cartel'; tecla: 'mover' | 'accion' | 'saltar' | 'bajar' }
  | { tipo: 'cartel'; muestra: Muestra }
  /** Un islote dibujado, para que algo no quede flotando: no se pisa ni se choca. Se marca el ancho, en una sola fila. */
  | { tipo: 'adorno' }
  /** Vale por un símbolo del mapa (`(`, `)`, `%`...): para que también esos puedan aparecer solo en algunas fases. */
  | { tipo: 'simbolo'; es: string; cuantos?: Cantidad };

/** Lo que hace el jefe. `aviso`: segundos que se lo ve venir. */
export type Ataque =
  /** Cruza la arena saliendo del lado `desde`; `vel` en píxeles por paso y `mareo`, segundos que queda tirado si lo frenan. */
  | { tipo: 'embiste'; aviso: number; desde: 'izq' | 'der'; vel: number; mareo: number }
  /** Tiros como los del cañón, alternando `alturas`, en casillas desde el piso (1 es al ras). */
  | { tipo: 'dispara'; aviso: number; alturas: number[]; veces: number; cada: number; vel: number }
  /** Un bicho en cada columna de `en`, si no quedan de antes. */
  | { tipo: 'suelta'; aviso: number; en: number[] }
  /** Va y viene hasta `mueve` casillas de su lugar, a `vel` píxeles por paso; con 0 se queda. */
  | { tipo: 'flota'; aviso: number; dura: number; mueve: number; vel: number; canal?: string }
  /** Abre la boca y tira de todos hacia ella: `vel`, píxeles por paso. */
  | { tipo: 'aspira'; aviso: number; dura: number; vel: number; canal?: string }
  /** No hace nada más que tener activo su canal: la plataforma que lo usa es la lengua. */
  | { tipo: 'lengua'; aviso: number; dura: number; canal: string };
export interface FaseJefe {
  golpes: number; debil: 'pisar' | 'caras' | 'pelota' | 'caja' | 'grieta'; patron: Ataque[];
  /** Cuántos distintos hacen falta. Con `caja` y `grieta` no va: eso lo dicen la caja y los dientes. */
  pide?: Cantidad;
  /** Segundos entre un ataque y otro. */
  ritmo: number;
  /** Solo con `pelota`. `altos`: a cuántas casillas del piso va el medio de cada ojo; `mide` y `mueve`, en casillas; `dura`, segundos que queda tocado. */
  ojos?: { altos: number[]; mide: number; mueve?: number; dura?: number };
  /** Casillas del piso al borde de abajo de la boca, y cuánto mide de alto. */
  boca?: { alto: number; mide: number };
}
export interface ObjetoJefe {
  tipo: 'jefe'; aspecto: 'rodador' | 'muro' | 'doble' | 'tragon';
  /** Se activa al vencerlo. */
  canal: string;
  /** Está activo mientras no avisa ni ataca. */
  calma?: string;
  /** Desde dónde se sigue al morir: el principio o la fase en la que se estaba. Con `vidas`, las del equipo: `vidas` más `mas`. */
  muerte: 'todo' | 'fase' | { vidas: number; mas?: Cantidad };
  /** Mata al tocarlo, salvo mareado. Sin púas es una pared. */
  puas?: boolean;
  /** Mata a quien lo toca de costado; arriba y abajo, no. */
  filos?: boolean;
  mira?: 'izq' | 'der';
  fases: FaseJefe[];
}
/** `fases`: en cuáles del jefe existe, contando desde 1; en todas si no se pone. */
/** Desde cuántos jugadores cambia, y qué parámetros: `{"3": {"requiere": 2}}`. El tipo también: con `simbolo` y `es: "."`, la pieza no está. */
export type Con = { con?: Record<string, Record<string, unknown>> };
export type Objeto = ((Pieza & { fases?: number[] }) | ObjetoJefe) & Con;

/** Modificadores que valen para todo el nivel. */
export interface Reglas {
  /** Largo de la cuerda que une a cada jugador con el siguiente, en casillas. */
  cuerda?: number;
  /** Segundos para terminar. */
  tiempo?: number;
  /** Segundos de la cuenta propia de cada jugador; si una se agota, pierden todos. */
  relojes?: number;
  /** Segundos de cada luz; en rojo nadie puede tocar las teclas de movimiento. */
  semaforo?: { verde: number; rojo: number;
    /** Son dos luces, azul y roja, que titilan estos segundos antes de cambiar. */ aviso?: number;
    /** Lo que dura la primera verde, si es más corta. */ primero?: number;
    /** En rojo pierde todo el que cambie de lugar, aunque no haya tocado nada: por un resorte, algo que lo lleva o una caída. */ todo?: boolean };
  /** Casillas que ve cada uno a su alrededor. */
  oscuro?: number;
  /** Multiplica la gravedad. */
  gravedad?: number;
  /** Casillas por segundo que avanza la niebla desde la izquierda. Con `persigue` se apura si quedó lejos del último y afloja cerca. */
  niebla?: number | 'persigue';
  /** Un solo personaje; cada jugador maneja algunas teclas. */
  compartido?: boolean;
  /**
   * Con `compartido`: en vez de repartirse las teclas, lo maneja entero uno por vez. Tiene `saltos` seguidos, también en el aire:
   * cada uno se lo pasa al que sigue, y en el piso vuelven todos. `suben`: por canal, los saltos que da un botón.
   */
  relevo?: { saltos: number; suben?: Record<string, number> };
  /** Quien cae al vacío vuelve a caer del cielo en su último punto de control; con `piso`, en el último suelo firme que pisó, sin poner puntos de control. Lo demás reinicia el nivel, salvo con `siempre`: ahí también se vuelve de púas, rayos y bichos. */
  reaparecer?: boolean | 'piso' | 'siempre' | 'posta';
  /**
   * Sin esta regla, el tamaño es fijo y el grupo va junto: frena en el borde a quien se aleja del resto.
   * `grupo`: no frena a nadie y se aleja para que entren todos. `propia`: cada uno se sigue a sí mismo.
   * `sala`: quieta, con el nivel entero a la vista; no frena a nadie.
   * `avance`: se mueve sola, a tantas casillas por segundo; nadie puede salir de cuadro y al que se atrasa lo empuja.
   * Con `parejo`, solo para naves, empieza enseguida, no se apura, lleva a todas con el cuadro y no espera a nadie.
   */
  camara?: 'grupo' | 'propia' | 'sala' | { avance: number; parejo?: boolean };
  /** Casillas a las que se puede atraer a un compañero con la tecla Acción; otra vez la tecla lo lanza. */
  mano?: number;
  /** Segundos de movimiento por jugador, en una barra de todo el equipo. */
  energia?: number;
  /** Con `energia`: los segundos que tarda en llenarse con todos quietos. La barra pasa a ser una sola para todos y baja por cada uno que se mueve; los que van uno arriba de otro cuentan como uno. */
  recarga?: number;
  /** Se mueven por grupos: `de` jugadores por vez, durante `segundos`. */
  turnos?: { de: Cantidad; segundos: number };
  /** La lámpara aparece recién al juntar todas las semillas. */
  escondido?: boolean;
  /** Los bichos que chocan entre sí se dan vuelta los dos, como contra una pared. */
  chocan?: boolean;
  /** Un fantasma que toca la lámpara suelta se la lleva colgando, hasta que alguien se la saca. */
  ladron?: boolean;
  /** No hay lámpara que llevar: juntar todas las semillas abre el portal. El mapa va sin `L`. */
  sinLampara?: boolean;
  /** La lámpara está bajo una campana de vidrio: solo se agarra mientras ese canal está activo. */
  campana?: string;
  /** Una caja empuja a la que tiene adelante, si la fuerza alcanza para las dos por separado. */
  enFila?: boolean;
  /** El piso frágil se cae una sola vez: no vuelve. */
  sinVuelta?: boolean;
  /** Los resortes también lanzan cajas, para el lado al que venían empujadas. */
  lanzaCajas?: boolean;
  /** Con `cuerda`: quien cuelga tiene peso: se balancea, y lo suben o arrastran parejo. */
  mece?: boolean;
  /** Lo que se lleva encima pesa: con una caja en la cabeza tampoco se salta, y quien camina arriba de otro que camina le suma solo la mitad de su paso. */
  pesa?: boolean;
  /** Manda quien viene cayendo: al que le salta de abajo lo frena en el aire, en vez de subir con él. */
  frena?: boolean;
  /** Las cajas también se empujan en el aire: saltando contra una, o mientras cae. */
  empujaEnAire?: boolean;
  /** Cada uno va en una nave: vuela para los cuatro lados y nada cae. */
  naves?: boolean;
  /** Cuántos salen con un escudo puesto, que corta los rayos y no se suelta: de `frente`, los acostados; de `arriba`, los que bajan del techo. */
  escudos?: { frente: number; arriba: number };
  /** Cada uno frena su cuenta, que baja `desde` tantos segundos: la lámpara aparece si lo que quedó suma menos que `margen`. Si no, vuelven a empezar. */
  cronometros?: { desde: number; margen: number };
  /** Lo que cambia según cuántos juegan, como en los objetos: `{"3": {"cuerda": 4}}`. */
  con?: Record<string, Record<string, unknown>>;
  /** Cada toque de saltar da un aleteo, también en el aire. */
  vuelo?: boolean;
  /** Obstáculos que cruzan la pantalla cada vez más rápido. */
  oleada?: { tipo: 'columnas' | 'rodillos'; cada: number; vel: number; hueco?: number };
  /** Todos contra todos: quién gana. */
  duelo?: 'ultimo' | 'altura' | 'reloj' | 'semillas' | 'territorio';
  /** Cuántas de las pelotas del mapa se usan, de izquierda a derecha. */
  pelotas?: Cantidad;
  /**
   * Las pelotas no caen: esperan en el aire a que alguien les pegue y vuelan a `vel` casillas por segundo, o más si quien les pega viene con envión. La que toca el piso se pierde, y sin ninguna se pierde el nivel.
   * La lámpara aparece al romper el último ladrillo.
   */
  fronton?: { vel: number };
  /**
   * Cada jugador es una pieza que cae. `cada`: segundos por casilla. `meta`: filas para ganar; sin ella no termina. `apura`: cuánto más rápido va con cada fila.
   * `bocas`: tablero fijo de cuatro entradas y piezas de tres; los personajes esperan abajo y, al completar la meta, se les abre el portal.
   */
  encastre?: { cada: number; meta?: number; apura?: number; bocas?: boolean };
  /** La tecla Acción da vuelta la gravedad: la `propia` o la de `todos` los jugadores. */
  girar?: 'propia' | 'todos';
}

/** Un tramo que sube con la cantidad de jugadores: las columnas, de `de` a `a`, y la fila que se repite, contadas desde 0. */
export interface Crece { de: number; a: number; fila: number }

export interface Nivel {
  id: string;
  nombre: string;
  pista: string;
  mapa: string[];
  objetos: Record<string, Objeto>;
  reglas?: Reglas;
  /** Lo que se pasa haciendo escalera: se dibuja para 2 y crece solo. */
  crece?: Crece[];
  /** Sin este campo es un nivel de la campaña. */
  modo?: 'sinfin' | 'duelo';
  /** Grupo del selector; lo pone `niveles.js` según `orden.json`. */
  mundo?: string;
  /** A prueba: siempre abierto, y no cuenta para la campaña, los logros ni las medallas. Lo pone `niveles.js`, del mundo de `orden.json`. */
  piloto?: boolean;
  /** La colección del selector, si no es la de TukiPark. Va siempre con `piloto`: tampoco cuenta para la campaña. */
  coleccion?: string;
  /** De `levels/tiempos.json`; lo pone `niveles.js`. La simulación no lo usa. */
  tiempos?: Tiempos;
}

/** Lo que tardan los bots, en segundos, con 2, 3, 5 y 8 jugadores: de ahí salen las medallas. */
export interface Tiempos {
  bot: number[];
  /** Lo que lleva por el ritmo del nivel, aunque se juegue perfecto. */
  minimo?: number[];
  /** Lo más que se puede tardar sin perder. */
  tope?: number;
  /** Un solo límite para todas las cantidades. */
  unico?: boolean;
  jefe?: boolean;
  /** Segundos puestos a mano, que valen en lugar de los del bot. */
  mano?: number[];
}

export interface Caja { x: number; y: number; w: number; h: number }
/** Lo que puede caer al revés. */
export interface Cuerpo extends Caja {
  /** Hacia dónde cae: 1 abajo, -1 arriba. */
  s: number;
  /** Dado vuelta por un marcador o una tecla, fuera de lo que diga la zona donde está. */
  vuelta: boolean;
}
export interface Jugador extends Cuerpo {
  tipo: 'jugador'; id: number; vy: number; restoX: number; restoY: number;
  dir: number; piso: boolean; coyote: number; buffer: number; previo: number;
  andando: boolean; dentro: boolean; cuelga: boolean;
  /** En los botones de tamaño: la fracción que juntó del próximo píxel, y cuánto falta acomodar el dibujo hacia el costado. */
  crece?: number; corre?: number;
  /** Con la regla `cronometros`, el salto de vuelta a su salida: de dónde, a dónde y hace cuántos pasos. */
  regresa?: { de: { x: number; y: number }; a: { x: number; y: number }; t: number };
  /** Con la regla `mece`, el último paso en que la soga lo subió contra una pared, y su envión para el costado. */
  izado?: number;
  /** Con `mece`: el envión que traía cuando lo frenó un filo, y para qué lado lo está pasando. */
  trae?: number; pasa?: number;
  /** Con `mece`: a qué altura pisó por última vez, y cuánto más arriba que quien lo sostiene se tiró. */
  apoyo?: number; alto?: number;
  mece?: number;
  /** Cuánto está estirada la soga que lo une con el anterior de la fila, y a qué velocidad: rebota hasta quedar en su largo. */
  estirada?: number;
  /** A qué velocidad va mientras tira de alguien que no cede. */
  tira?: number;
  rebota?: number;
  /** Vuelve cayendo del cielo, en las colecciones: hasta hacer pie no se mueve de costado. */
  baja?: boolean;
  /** Pasos que faltan para reaparecer; 0 si está en juego. */
  muerto: number;
  /** Con `reaparecer: "piso"`, la casilla de arriba del último suelo firme que pisó. */
  firme?: { x: number; y: number };
  /** Último punto de control que tocó; -1 es el inicio. */
  posta: number;
  /** `hielo`: el paso anterior estaba en una rampa resbalosa sin hacer pie. `patina`: con cuánto envión sube por ella. */
  hielo: boolean; patina: number;
  /** Los puntos de control que ya tocó, un bit por cada uno. */
  tocadas: number;
  /** Quién lo lleva guardado (regla `mano`); 0 si nadie. */
  en: number;
  /** Pasos que le quedan volando después de un disparo, con signo. */
  tiro: number;
  /** Los que tenía ese vuelo al empezar, y cuántos píxeles lleva subidos. */
  lejos: number; alza: number;
  /** Píxeles por paso hacia un costado mientras vuela por un impulsor; 0 si no. */
  envion: number;
  /** Píxeles por paso que se lleva en el aire de la cinta de la que salió; en el piso, los de lo que lo lleva. */
  inercia: number;
  /** Pasos que le quedan a su reloj (regla `relojes`). */
  queda: number;
  /** Va arriba del vehículo; -1 si se bajó y todavía lo está tocando. */
  auto: number;
  /** Cae despacio, con la habilidad de planear. */
  planea: boolean;
  /** Pasos hasta que puede volver a romper. */
  golpe: number;
  /** Se está yendo por una rampa resbalosa. */
  resbala: boolean;
  /** Velocidad con la que saltó, mientras sube y todavía se puede cortar el salto; 0 si no. */
  salto: number;
}
/** Una habilidad del mapa. `de`: quién la lleva; `dejo`: quién la soltó y todavía la está tocando. */
export interface Poder extends Caja { da: Da; de: number; dejo: number; x0: number; y0: number; vy: number }
export interface Vehiculo extends Caja {
  x0: number; y0: number; vx: number; vy: number; restoX: number; restoY: number;
  coyote: number; buffer: number; previo: boolean; quieto: number; posta: number; muerto: number;
  /** Avanzar, frenar y saltar: 0 nadie aprieta, 1 no alcanzan, 2 funciona. */
  partes: number[];
}
/** `lado`: hacia dónde lo empujan. */
export interface Bloque extends Cuerpo { tipo: 'bloque'; lado: number; de: number; vy: number; restoY: number; pide: number; hay: number;
  /** Lo que avanzó de menos: las que mueve cualquiera van más lento cuanto más pesan. */
  resto: number;
  /** A cuánto venía empujada, en píxeles por paso y con signo: en el aire sigue así hasta que apoya. `cae`: ya dejó el borde. */
  envion: number; cae: boolean;
  /** Lo lanzó un resorte: para dónde sigue cuando sale del pozo. */
  lanzada?: number;
  /** Con naves: la que se va al vacío cuando nada la sostiene, y si ya se está yendo. */
  pesa?: boolean; cayendo?: boolean;
  /** Cuántas veces más lento que caminando se la empuja, y a cuánto va, con signo. */ peso?: number; va?: number;
  /** Quiénes la empujan; quien vale por dos va dos veces. */
  empujan: number[] }
export interface Ascensor extends Caja {
  tipo: 'ascensor'; base: number; tope: number; pide: number; hay: number; traba: boolean; trabado: boolean;
  /** El que baja con la carga y sube sin ella. */
  baja: boolean;
  /** Lo que lleva avanzado del próximo píxel, con signo. */
  vel?: number; resto?: number;
  /** A qué velocidad vuelve cuando falta alguien. Sin esto, un tercio de píxel por paso. */
  regreso?: number;
}
export interface Boton extends Caja {
  techo: boolean; canal: string; pide: number; hay: number; fijo: boolean; activo: boolean; dura: number; queda: number;
  /** ¿En el paso anterior ya estaba apretado del todo? */
  lleno: boolean;
  /** Segundos que agrega al reloj del nivel la primera vez que se lo aprieta; 0 en los que activan algo. */
  suma: number;
}
/** `base`: a qué altura está cuando tapa la lámpara. */
export interface Vidrio extends Caja { base: number; canal: string }
/** `alReves`: está abierta y se cierra con el botón. */
export interface Compuerta extends Caja { canal: string; abierta: boolean; alReves: boolean }
/** `huecos`: con el puente puesto, las casillas (desde la izquierda) que todavía no aparecieron porque hay alguien ahí. */
/** `sale`: hacia dónde se extiende, o 0 si aparece entero. `largo`: los píxeles que ya salieron, y `asoma`, los que se ven siempre. */
export interface Puente extends Caja { canal: string; firme: boolean; huecos: number[]; sale: number; largo: number; asoma: number;
  /** Pasos que no está y que sí, si se turna solo; 0 y 0 si lo activa un canal. */
  apagado: number; prendido: number }
export interface Plataforma extends Caja { tipo: 'plataforma'; eje: 'x' | 'y'; desde: number; hasta: number; canal: string; ida: boolean; pausa: number; pared: boolean; vel?: number; resto?: number }
export interface Canon extends Caja { dir: number; cada: number; vel: number; canal: string; apagado: boolean }
/** `vel`: píxeles por paso. */
/** `suelto`: alguien lo dejó, y cae; el que nadie tocó espera en su lugar. */
export interface Escudo extends Caja { de: number; dejo: number; x0: number; y0: number; vy: number; suelto: boolean;
  /** De la regla `escudos`: no se suelta. */
  propio?: boolean;
  /** Va sobre la cabeza. */
  arriba?: boolean }
/** `t`: pasos que le quedan. `pisa`: su dueño ya estaba encima en el paso anterior. */
export interface Cronometro extends Caja { de: number; t: number; frenado: boolean; pisa: boolean;
  /** Es el que falló la ronda. Y de dónde sale su dueño, que vuelve ahí. */
  mal: boolean; casa?: { x: number; y: number } }
/** Un botón que agranda (1) o achica (-1). `de`: quién lo está usando; 0, nadie. */
export interface Medida extends Caja { s: number; de: number }
export interface Tiro extends Caja { id: number; dir: number; vel: number }
/** Clase 0: se lo pisa y desaparece. 1: gomoso, invencible, rebota al pisarlo. 2: erizo, invencible y mortal por todos lados. */
export interface Bicho extends Caja { id: number; dir: number; clase: number;
  /** Viene por el aire, soltado por el jefe. */
  vuelo?: Viaje }
/** Lo que sale a agarrar a un compañero. `trae`: a quién; `rojo`: se lanzó con el semáforo en rojo. */
export interface Brote { de: number; dir: number; largo: number; trae: number; vuelve: boolean; rojo: boolean }
/** Un salto de un lugar a otro, en arco. `t`: pasos que van. */
export interface Viaje { x0: number; y0: number; x1: number; y1: number; t: number }
export interface Viento extends Caja { dir: 'arriba' | 'izq' | 'der'; canal: string; activo: boolean }
export interface Zona extends Caja { fuerza: number; canal: string; activo: boolean }
/** `vx` y `vy`: el envión que da. `s`: a quién lanza, a los derechos (1) o a los que van por el techo (-1). */
export interface Impulsor extends Caja { vx: number; vy: number; s: number }
/** `sube`: 1 si sube hacia la derecha, -1 si no. `pend`: píxeles de ancho por cada uno de alto. */
export interface Rampa extends Caja { sube: number; pend: number; resbala: boolean }
export interface Rayo extends Caja { prendido: number; apagado: number; canal: string; e: number; desde?: 'izq' | 'der' }
export interface Pelota extends Cuerpo {
  x0: number; y0: number; vx: number; vy: number; rx: number; ry: number; espera: number;
  /** Pasos que faltan para dejar de contar como llevada por quien la tocó. */
  pegada: number;
  /** Pasos que lleva quieta arriba de un ladrillo. */
  quieta: number;
  /** Volvió del cielo y todavía no la tocó nadie. */
  cielo?: boolean;
  /** Último que la tocó y cuántas veces la tocaron. */
  de: number; toques: number;
}
/** `grupo`: la letra de su objeto. */
export interface Ladrillo extends Caja { golpes: number; grupo: string;
  /** Golpes que tiene entero, y pasos hasta que vuelve si lo rompen; 0 si no vuelve. */
  entero: number; vuelve: number; apura?: boolean }
export interface Ojo { y: number; h: number; alto: number;
  /** Pasos que sigue cerrado por un pelotazo. */
  queda: number }
export interface Jefe extends Caja {
  datos: ObjetoJefe;
  /** Cuenta desde 1. */
  fase: number; golpes: number; pide: number;
  estado: 'normal' | 'avisa' | 'ataca' | 'mareado';
  /** Pasos que quedan de ese estado, y cuántos eran. */
  t: number; dura: number;
  /** Qué ataque del patrón toca. */
  turno: number; dir: number;
  /** Altura del piso donde se apoya, y de dónde salió en esta embestida. */
  base: number; desde: number;
  viaje: Viaje | null;
  /** Al cambiar de fase, el salto con el que se lo ve volver a su lugar: ahí ya está. */
  vuelve: Viaje | null;
  /** Pasos de descanso entre una fase y otra. */
  pausa: number;
  vencido: boolean;
  /** Quiénes lo pisaron en este mareo, y pasos que lleva sin que nadie sostenga la caja que lo frenó. */
  pisaron: Set<number>; suelto: number;
  ojos: Ojo[];
  /** Quiénes tocaron cada pelota desde su último pelotazo, y hace cuánto está trabada. */
  pelotas: Map<Pelota, { de: Set<number>; quieta: number }>;
  /** Dónde empieza cada caja. */
  cajas: Map<Bloque, { x: number; y: number }>;
  /** Vidas que le quedan al equipo; -1 si no se cuentan. */
  vidas: number;
  /** Al flotar: de dónde se aparta, hacia dónde va y la fracción de píxel que lleva. */
  cero: number; rumbo: number; resto: number;
  /** Quién le cayó encima, de qué lado y en qué paso, hasta que vuelve a hacer pie. */
  caras: Map<number, { arriba: boolean; t: number }>;
  /** Los bloques agrietados con los que empieza la fase, y cuántos le quedaban en el paso anterior. */
  dientes: Caja[]; enteros: number;
}
export interface Roca extends Caja { id: number; vx: number; resto: number; cuenta: boolean }
export interface Piso extends Caja { t: number }
export interface Dormido extends Caja { aguanta: number; calma: number; ruido: number;
  /** Pasos que lleva en rojo. */ rojo: number;
  /** Pasos que todavía se ve rojo, aunque el ruido ya haya bajado. */ tarda: number;
  /** Cuántos entraron al portal. */ dentro: number; despierto: boolean }
export interface Planta extends Caja { fuera: number; dentro: number }
export interface Fantasma extends Caja { quieto: boolean; resto: number }
export interface Diana extends Caja { canal: string; activo: boolean; faltan: number }
export type Movil = Jugador | Bloque | Ascensor | Plataforma;

/** `fin` es el cierre de los modos con puntaje. */
export type Fase = 'jugando' | 'derrota' | 'victoria' | 'fin';

/** Lo único que viaja por la red y lo único que mira el dibujo. */
export interface Foto {
  tick: number; fase: Fase; abierto: boolean;
  js: { id: number; x: number; y: number; dir: number; piso: boolean; andando: boolean; dentro: boolean; muerto: boolean; posta: number;
    /** Dónde va a volver, mientras espera, si no es en un punto de control. */
    vuelve?: { x: number; y: number };
    w: number; h: number; en: number; activo: boolean;
    /** Vuela por un impulsor. */
    lanzado: boolean;
    /** Va arriba del vehículo. */
    auto: boolean; planea: boolean;
    /** Hacia dónde cae: 1 abajo, -1 arriba. */
    s: number; resbala: boolean;
    /** Segundos de su propio reloj; -1 si el nivel no los usa. */
    queda: number }[];
  /** `campana`: 1 si el vidrio la tapa, 2 si alcanza para pasar por abajo; `null` si no hay. */
  farol: { x: number; y: number; de: number; oculto: boolean; campana: number | null };
  /** El medio de la base del vidrio; `null` si no hay. */
  vidrio: { x: number; y: number } | null;
  /** `de`: el único que puede empujarlo; 0 si puede cualquiera. */
  bloques: { x: number; y: number; w: number; h: number; pide: number; hay: number; de: number;
    /** De quién es cada fuerza que la empuja; quien vale por dos va dos veces. */
    empujan: number[];
    /** Cuánto baja o sube por cada píxel a la derecha; 0 si está derecha. */
    inclina: number }[];
  ascensores: { x: number; y: number; w: number; h: number; pide: number; hay: number; traba: boolean; trabado: boolean }[];
  botones: { x: number; y: number; w: number; pide: number; hay: number; activo: boolean; queda: number; fijo: boolean; techo: boolean;
    /** Segundos que suma, si es de esos. */ suma?: number }[];
  compuertas: { x: number; y: number; w: number; h: number; abierta: boolean; queda: number }[];
  /** `e`: 0 firme, 1 por romperse, de 2 a 3 roto y volviendo. */
  pisos: { x: number; y: number; e: number }[];
  puentes: { x: number; y: number; w: number; h: number; firme: boolean; queda: number;
    /** Se turna solo. */ solo?: boolean;
    /** Solo el que se extiende: hacia dónde y cuánto salió. */ sale?: number; largo?: number;
    /** Las casillas que faltan porque hay alguien en su lugar; `null` si está entero. */
    huecos: number[] | null }[];
  plataformas: { x: number; y: number; w: number; h: number }[];
  canones: { x: number; y: number; dir: number; apagado: boolean }[];
  tiros: { id: number; x: number; y: number }[];
  bichos: { id: number; x: number; y: number; dir: number; clase: number }[];
  /** Con la regla `mano`: cuánto se estiró cada brote y a quién trae; 0 si a nadie. */
  brotes: { de: number; dir: number; largo: number; trae: number }[] | null;
  /** `quieto`: alguien lo está mirando. */
  fantasmas: { x: number; y: number; quieto: boolean }[];
  /** `queda`: cuánto le falta para apagarse, de 8 a 1, si lo prende un botón con tiempo que ya soltaron. */
  vientos: { x: number; y: number; w: number; h: number; dir: string; activo: boolean; queda: number | null }[];
  gravedades: { x: number; y: number; w: number; h: number; fuerza: number; activo: boolean }[];
  impulsores: { x: number; y: number; w: number; h: number; dir: number; techo: boolean }[];
  giros: { x: number; y: number; w: number; h: number; arriba: boolean }[];
  poderes: { x: number; y: number; da: string; de: number }[];
  grietas: { x: number; y: number }[];
  /** `faltan`: cuántos no subieron. */
  vehiculo: { x: number; y: number; w: number; h: number; vx: number; faltan: number; muerto: boolean; partes: number[]; inclina: number } | null;
  /** `e`: 0 apagado, 1 por prenderse, 2 prendido. */
  rayos: { x: number; y: number; w: number; h: number; e: number;
    /** Tapado por un escudo: píxeles que siguen prendidos desde donde sale, y de qué lado sale si está acostado. */ alcance?: number; desde?: 'izq' | 'der' }[];
  tamanos: { x: number; y: number; w: number; h: number; a: string }[];
  escudos: { x: number; y: number; de: number; arriba?: boolean }[];
  /** Solo con la regla `cronometros`. `t`: pasos que quedan. `mal`: el que falló. `estado`: 0 corre, 1 tachado, 2 salió. */
  cronometros?: { lista: { x: number; y: number; w: number; de: number; t: number; frenado: boolean; mal: boolean }[]; estado: number };
  /** Solo si el nivel los tiene: botones que agrandan (1) o achican (-1). */
  medidas?: { x: number; y: number; w: number; s: number; de: number }[];
  /** Solo si el nivel lo tiene. `ruido`: de 0 a 1. `e`: 0 duerme, 1 está por despertarse, 2 despierto. */
  dormido?: { x: number; y: number; w: number; h: number; ruido: number; e: number };
  /** Solo si el nivel las tiene. `sale`: cuánto asoman, de 0 a 1. */
  plantas?: { x: number; y: number; w: number; h: number; sale: number }[];
  pelotas: { x: number; y: number; de: number; toques: number }[];
  dianas: { x: number; y: number; w: number; h: number; activo: boolean; faltan: number }[];
  ladrillos: { x: number; y: number; golpes: number }[];
  /** Duelo de territorio: casillas pintadas (fila por ancho del mapa más columna) y de quién son. */
  pintadas: { c: number; de: number }[];
  encastre: FotoEncastre | null;
  jefe: { x: number; y: number; w: number; h: number; dir: number; fase: number; vencido: boolean;
    /** Los que le faltan en esta fase. */
    golpes: number; estado: Jefe['estado'];
    /** Cuánto va de ese estado, de 0 a 1. */
    va: number;
    /** Cuántos más lo tienen que pisar ahora; 0 si no se puede. */
    faltan: number;
    /** Vidas del equipo; -1 si el nivel no las usa. */
    vidas: number;
    ojos: { y: number; h: number; cerrado: boolean }[];
    /** Por cada pelota, cuántos más la tienen que tocar para que lo lastime. */
    pases: number[];
    /** Con boca, el ataque que avisa o hace. */
    hace: Ataque['tipo'] | null } | null;
  relojes: { x: number; y: number }[];
  rocas: { id: number; x: number; y: number; w: number; h: number }[];
  /** De 0 a 1; -1 si no hay. */
  energia: number;
  /** Puntaje del equipo en los modos sin fin. */
  puntos: number;
  /** Puntaje de cada uno en los duelos y quiénes ganaron. */
  marcador: { id: number; p: number }[];
  ganan: number[];
  /** `de`: el único que puede juntarla; 0 si puede cualquiera. */
  semillas: { x: number; y: number; de: number }[];
  /** Semillas que tenía el nivel al empezar. */
  total: number;
  /** Segundos que quedan; -1 si no hay límite y -2 si hay que adivinarlos. */
  resta: number;
  /** Semáforo: -1 no hay, 0 verde, 1 aviso, 2 rojo. */
  senal: number;
  /** Borde derecho de la niebla en píxeles; -1 si no hay. */
  niebla: number;
  /** Borde izquierdo de la cámara que avanza sola; -1 si no es ese tipo. */
  camara: number;
  /** De qué lado frena el borde a alguien en este paso: 1 izquierda, 2 derecha, 3 los dos; `null` si no frena. */
  borde: number | null;
  /** Con control compartido o en el vehículo: las teclas de cada uno y, de esas, las que está apretando. */
  mandos: { id: number; b: number; ya: number }[];
  /** Con `relevo`: quién maneja al personaje y los saltos que le quedan. */
  relevo?: { de: number; quedan: number };
}
