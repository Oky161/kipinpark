# Mega-pack: niveles, jefes, logros y medallas

Registro de lo que se hizo: diseño aprobado por el usuario el 2026-12-22 y publicado entero entre la 1.8.0 y la 1.10.0. Las decisiones están en `decisiones.md`; las mecánicas, en `mecanicas.md`; logros y medallas, como quedaron, en `logros.md`. Si algo de acá no coincide con esos archivos, valen ellos.

**Cambios respecto del diseño**
- Los de cada nivel están en su fila, en "Al armarlo" o al final de la idea. En los jefes, en "Cómo quedó".
- Los jefes salieron más cortos de lo pensado: los bots tardan unos 45 segundos con Doble Cara y menos de 2 minutos con El Tragón.
- "Cuerda con cámara que avanza", "guardado por alguien dormido" y "vista a oscuras desde el carro", que nunca se habían probado, funcionaron.
- Medallas: "El Muro" y "Patear bajo tiros" llevan tiempos puestos a mano, porque el bot tuvo suerte con algunas cantidades.
- Las opciones B de los jefes no se hicieron.

**Escala de dificultad:** 1 se entiende solo · 2 fácil · 3 media · 4 difícil · 5 muy difícil. Un jefe siempre es 4 o 5.

## 1. Mundos
| # | Mundo | Antes | Nuevos | Archivos | Jefe |
|---|---|---|---|---|---|
| 1 | Primeros pasos | 6 | 3 | 62 a 64 | |
| 2 | Caminos | 6 | 3 | 65 a 67 | |
| 3 | Peligros | 6 | 3 | 68 a 70 | sí |
| 4 | En equipo | 6 | 3 | 71 a 73 | |
| 5 | Poderes | 4 | 5 | 74 a 78 | |
| 6 | Pelotas y piezas | 4 | 5 | 79 a 83 | sí |
| 7 | A saltos | 5 | 4 | 84 a 87 | |
| 8 | Cada uno lo suyo | 6 | 3 | 88 a 90 | |
| 9 | Patas para arriba | 6 | 3 | 91 a 93 | sí |
| 10 | Sin ayuda | 6 | 3 | 94 a 96 | |
| 11 | Bajo presión | 6 | 3 | 97 a 99 | |
| 12 | nuevo: **Mezclas** | 0 | 9 | 100 a 108 | |
| 13 | nuevo: **El último tramo** | 0 | 9 | 109 a 117 | sí |
| | **Total** | **61** | **56** | 117 niveles | 4 |

Los 11 actuales suman 38 nuevos y los dos mundos nuevos, 18.

**Nombres**

| Mundo | Recomendado | Opción 2 | Opción 3 |
|---|---|---|---|
| 12 | Mezclas | Combinados | De todo un poco |
| 13 | El último tramo | La recta final | Lo más difícil |

**Lugar:** los dos al final, después de Bajo presión. Dan por conocidas las mecánicas de los otros once, y el jefe final tiene que ser lo último. Como el primer nivel de cada mundo está abierto, el 100 y el 109 son los más accesibles de los suyos.

## 2. Niveles nuevos
`*` usa la tecla Acción. En "Usa", las reglas van con su nombre del archivo y las piezas con el del catálogo. Un nivel con `reaparecer` tiene pozos sin fondo.

### 1. Primeros pasos
| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `62-la-caja-sirve-dos-veces` | La caja sirve dos veces | bloque, botón de caja, compuerta | La caja es primero el escalón para subir a un estante y después el peso del botón. Se empuja entre la mitad; si la llevan al botón antes de que suba alguien, nadie llega a la lámpara. Hay lugar para traerla de vuelta. *Al armarlo:* el estante es de piso fino, para que se suba desde abajo. | 2 |
| `63-pisos-que-se-turnan` | Pisos que se turnan | piso traspasable, puente, botón | Dos torres, una por grupo. El botón de cada piso arma el puente del piso siguiente de la otra torre. Nadie sube dos pisos seguidos sin esperar al otro grupo. | 2 |
| `64-ida-y-vuelta` | Ida y vuelta | `escondido`, semillas, piso traspasable, puente con tiempo, ascensor | La lámpara aparece al principio, cuando ya están todos en la otra punta. Al abrir la pared se cierra la escalera del principio, así que se vuelve por otro camino: un grupo sostiene el ascensor y el otro le arma el puente. *Al armarlo:* el ascensor queda arriba y no vuelve a bajar. | 3 |

### 2. Caminos
| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `65-relevo-de-aire` | Relevo de aire | ventilador, botón, pisos frágiles, `reaparecer` | El ventilador sube a unos mientras otros pisan el botón. Arriba hay otro botón, sobre piso frágil, que enciende el aire de los que quedaron. Hay que turnarse arriba para que no se corte. | 3 |
| `66-trasbordo-en-marcha` | Trasbordo en marcha | `camara` con avance, plataforma con botón, cintas, `reaparecer` | La cámara va dejando atrás los botones de las plataformas. Cada botón tiene un gemelo más adelante: alguien tiene que llegar al nuevo antes de que el viejo salga de cuadro. *Al armarlo:* sin `reaparecer`, porque con la cámara se cruzaban los pozos cayéndose. Los botones van en repisas, fuera del paso. | 3 |
| `67-dormidos-en-la-cinta` | Dormidos en la cinta | `turnos` (mitad), cintas, plataforma, `reaparecer` | Se mueve un grupo por vez y las cintas siguen. Hay que elegir dónde quedarse dormido: una cinta lleva gratis al otro lado y otra tira al pozo. Los despiertos hacen de tope para los dormidos. *Al armarlo:* las cintas no tiran al pozo solas; en los bordes sopla un ventilador que sí empuja. La plataforma anda con un botón, para no depender de los turnos. | 4 |

### 3. Peligros
| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `68-entre-dos-fuegos` | Entre dos fuegos | dos escudos, cañones, rayos | Tiran de los dos lados. Un escudo mira adelante y el otro atrás, con el grupo en el medio. El de atrás solo puede caminar entre tiro y tiro, y los rayos obligan a frenar juntos. *Al armarlo:* los tramos son túneles, así no se saltan los tiros, y al final de cada uno un botón que pide a todos apaga el cañón y abre la salida: con un botón de uno, cruzaba uno solo por todos. | 3 |
| `69-uno-para-cada-lado` | Uno para cada lado | dos fantasmas, erizos, semillas | Hay un fantasma en cada punta. Caminar para un lado es dejar de mirar el otro: avanzan de a pasos cortos, avisando quién mira. *Al armarlo:* hay un foso con erizo a cada lado, y se vuelve sobre los propios pasos por la lámpara. | 4 |
| `70-el-rodador` | El Rodador | **jefe**; bloque, bichos, rayo | Ver sección 3. | 4 |

### 4. En equipo
| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `71-colgados-en-rojo` | Colgados en rojo | `cuerda`, `semaforo` | En rojo nadie puede tirar de la cuerda, y quien cuelga queda colgado. Cada pozo se cruza y se sube entero en un verde, o se espera el siguiente con alguien abajo. *Al armarlo:* las semillas están adentro de los pozos: uno se deja caer y los demás lo suben. En el medio, un escalón de tres al que el último sube tirado por la cuerda. | 4 |
| `72-viaje-de-a-dos` | Viaje de a dos * | `mano`, `energia`, cintas, `reaparecer` | Quien va guardado no gasta. La barra no alcanza si caminan todos: hay que llevarse entre sí y lanzarse en los pozos. Con cantidad impar, uno va solo, y la barra se calcula para ese caso. | 4 |
| `73-un-tuki-por-el-techo` | Un tuki por el techo * | `compartido`, `girar: "propia"`, espinas | Un solo personaje que además se da vuelta. Girar es la tecla de uno, y caminar o saltar, de otros: hay que contar juntos antes de cada giro. *Al armarlo:* son tres pisos; por el del medio se vuelve hacia la izquierda. | 5 |

### 5. Poderes
| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `74-cada-tamano-por-su-lado` | Cada tamaño por su lado | cambio de tamaño, hueco `=`, bloque, compuertas | El camino se parte: un túnel para chicos y uno con cajas para grandes. Cada tramo de uno abre el del otro, y a mitad de camino se cambian los tamaños. **Quedó así:** La zona final es para todos del mismo tamaño, normal. | 3 |
| `75-el-de-arriba-entra` | El de arriba entra | cambio de tamaño, hueco `=`, botón, `gravedad`, cinta, plataforma | El hueco está a una altura que solo se alcanza desde los hombros de un grande, y solo entra un chico. Adentro está el botón que baja el camino de los demás. **Quedó así:** Con `gravedad` 0.85, para que alcance el salto. Se repite con una cinta y con una plataforma sobre un pozo. | 3 |
| `76-atados-en-el-aire` | Atados en el aire | `cuerda`, `vuelo`, `gravedad`, semillas | Vuelo atado por una cueva con columnas quietas y altos y bajos. El que aletea levanta al otro: en los tramos angostos sube uno y el otro se deja llevar. **Quedó así:** Cuerda de 4 y semillas arriba y abajo, que obligan a separarse. | 4 |
| `77-muro-de-dos` | Muro de dos | dos escudos, cañones a dos alturas, pisos frágiles, botones, compuertas, puentes | Los tiros vienen a la altura del cuerpo y a la de la cabeza. Uno con escudo camina con otro con escudo encima: ese muro cubre a los de atrás. No se puede saltar cargado, así que los pozos se cruzan entre tiro y tiro. **Quedó así:** Son dos pares de cañones. Al pie de cada uno aprietan todos un botón, y a la repisa de arriba, donde está el que los apaga, solo se llega desde los hombros de otro. | 4 |
| `78-aleteo-a-oscuras` | Aleteo a oscuras | `vuelo`, `oscuro`, `escondido`, `gravedad`, semillas, `reaparecer`, botones, compuertas | Cueva grande con semillas repartidas. Conviene separarse y contarse qué encontró cada uno. La lámpara aparece al final y sirve de guía, porque se ve desde lejos. **Quedó así:** Dos botones abren una pared en otra parte de la cueva: hay que avisarse. | 4 |

### 6. Pelotas y piezas
| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `79-una-pieza-para-todos` | Una pieza para todos | `encastre` con meta 4, `compartido` | Cae una sola pieza y las teclas están repartidas: uno la lleva, otro la gira, otro la baja. **Quedó así:** Tablero de 13 filas. | 3 |
| `80-filas-contra-reloj` | Filas contra reloj | `encastre` con meta 6, `tiempo` | Una pieza por jugador y límite de tiempo. No alcanza con que cada uno acomode la suya: hay que repartirse las columnas. **Quedó así:** Tablero de 15 filas y 90 segundos. | 3 |
| `81-un-lado-cada-uno` | Un lado cada uno | dos pelotas, ladrillos, cambio de tamaño, hueco `=`, compuerta | Un muro grueso se rompe desde los dos lados. Los que se achican pasan por el hueco y juegan con la segunda pelota. Cada lado tiene ladrillos que el otro no alcanza. **Quedó así:** Lo que se rompe de un lado destapa los ladrillos del otro. Termina con una diana que pide las dos pelotas. | 4 |
| `82-patear-bajo-tiros` | Patear bajo tiros | `pelotas` (mitad), diana de varias, escudos, cañones, `reaparecer`, puente | La diana está atrás de los cañones. El del escudo frena los tiros y los de atrás pasan la pelota por arriba, de cabeza. Prepara al jefe del mundo. **Quedó así:** El del escudo primero cruza y apaga el cañón que cuida el paso, y después cubre al pie de la diana, parado en el botón que la abre: sin eso, uno solo hacía todo. Los tiros vienen a una sola altura. | 4 |
| `83-el-muro` | El Muro | **jefe**; pelotas, ladrillos, escudos | Ver sección 3. | 4 |

### 7. A saltos
| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `84-lanzar-en-pleno-vuelo` | Lanzar en pleno vuelo * | `mano`, impulsores, puente, `reaparecer` | Uno guarda a otro, toma el impulsor y lo lanza en el punto más alto. El lanzado llega al estante y arma el puente; el que lanzó cae y reaparece. **Quedó así:** Son tres vuelos: al estante, por una ventana que se pasa bajando, y al islote de la lámpara. | 3 |
| `85-quien-agarra-el-reloj` | ¿Quién agarra el reloj? | `relojes`, reloj `@`, semilla propia, piso traspasable, botones, compuerta | Torre con ramas de cada color. Los relojes se alcanzan desde los hombros de otro y sirven a uno solo: decide el equipo a quién le falta más. **Quedó así:** Un piso con compuerta parte la torre: uno sostiene el botón de abajo hasta que otro aprieta el de arriba. | 3 |
| `86-largo-o-corto` | Largo o corto | zona de gravedad con botón, impulsores, `reaparecer` | El mismo impulsor cae en tres lugares según la zona liviana esté prendida, apagada o se corte a mitad del vuelo. Los que pisan el botón deciden a dónde llega el que salta. **Quedó así:** Las tres caídas son tres pozos con botón, y cada uno destapa el siguiente. Después se cruza un vacío con la lámpara en un islote del medio: el último vuela con el botón del otro lado. | 4 |
| `87-dormir-con-el-reloj-andando` | Dormir con el reloj andando | `relojes`, `turnos`, reloj `@`, cintas, `reaparecer` | Al dormido le sigue corriendo el tiempo y no puede buscar relojes. Los despiertos lo llevan encima, o lo dejan sobre una cinta que pasa por uno. **Quedó así:** Por arriba de la cinta pasa quien no necesita relojes, para dejárselos a otro. Hay una cinta en contra que tira al pozo a quien se duerme, y a la lámpara se sube usando de escalón al dormido. | 5 |

### 8. Cada uno lo suyo
| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `88-lanzar-el-casco` | Lanzar el casco * | `mano`, habilidad `romper`, bloque agrietado, puente, `reaparecer` | Del otro lado del pozo hay un muro agrietado. Lanzan a quien lleva el casco; rompe, arma el puente y deja el casco para el que tiene que romper más adelante. También sirve que otro lo reemplace en el botón y seguir con el casco puesto. | 3 |
| `89-carro-a-oscuras` | Carro a oscuras | vehículo, `oscuro`, `escondido`, semillas, `reaparecer` | Desde el carro se ve poco: hay que ir despacio y bajar a mirar antes de cada salto. La lámpara aparece con todas las semillas, y algunas solo se alcanzan saltando con el carro: a su techo no se puede subir, porque tocarlo es subirse. | 4 |
| `90-alas-y-viento` | Alas y viento | habilidad `planear`, ventiladores con botón, `reaparecer` | El viento lleva lejos a quien planea con otro encima. Los que esperan cambian la dirección con dos botones para que esquive los pozos, y después les toca a ellos. El viento desarma la pila: con otro encima se planea desde una torre, y el viento sirve de ascensor para subir. | 4 |

### 9. Patas para arriba
| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `91-mudanza-por-el-techo` | Mudanza por el techo | marcadores, bloque, imán, botón de caja, `reaparecer` | La caja cambia de piso a techo cada vez que toca una flecha. Los que empujan tienen que cambiar con ella, y quien lleva el imán la frena antes de que se pase. | 4 |
| `92-romper-el-techo` | Romper el techo * | `girar: "propia"`, habilidad `romper`, bloque agrietado | Quien lleva el casco se da vuelta y cae contra el techo agrietado. Eso abre el paso de los demás, que desde arriba liberan el suyo. El casco se deja con Interactuar para romper el piso del otro lado: baja por un hueco con un rayo, por donde nadie pasa. | 4 |
| `93-doble-cara` | Doble Cara * | **jefe**; `girar: "propia"`, rayos acostados | Ver sección 3. | 5 |

### 10. Sin ayuda
Pruebas individuales: nada escala, nadie ayuda y no se reaparece. El peligro se ve entero antes de entrar.

| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `94-sin-frenar` | Sin frenar | `camara` con avance, pisos frágiles, botón prohibido | La cámara no deja quedarse a pensar. Las calaveras van a la distancia justa y los pisos frágiles castigan al que se apura. Cada uno mantiene su propio ritmo. Los pisos se cruzan de a dos, y el borde derecho de la cámara también frena. | 4 |
| `95-vuelo-rasante` | Vuelo rasante | `vuelo`, `gravedad`, rayos, espinas | Cada uno cruza aleteando un pasillo que sube y baja, con espinas abajo y rayos acostados en el techo: las espinas solo cuelgan con gravedad invertida, que no se combina con `vuelo`. Los otros rayos obligan a quedarse en el aire en el lugar. | 4 |
| `96-elegir-antes-del-rojo` | Elegir antes del rojo * | `girar: "propia"`, `semaforo`, cintas, espinas | En rojo las cintas siguen llevando y no se puede caminar, saltar ni girar. En verde cada uno mira qué espinas vienen y decide si espera el rojo en el piso o en el techo. Cámara propia, para verlas con tiempo. | 5 |

### 11. Bajo presión
| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `97-que-no-quede-nadie` | Que no quede nadie * | `niebla`, `mano`, cintas en contra | El tragón gana terreno en las cintas. Los de adelante atraen a los de atrás y los lanzan al tramo siguiente, en cadena. Van por túneles de una casilla: saltando, las cintas no frenan. | 4 |
| `98-la-camara-no-frena` | La cámara no frena | `semaforo`, `camara` con avance | En rojo no se puede caminar, pero la cámara empuja igual. Antes de cada rojo hay que pararse lejos del borde y dejar lugar para todos: el último empuja a la fila. Sin `reaparecer`: con la cámara, se cruzaban los pozos cayéndose, sin saltar nunca. | 4 |
| `99-correr-cuesta` | Correr cuesta | `niebla`, `energia`, cintas | Hay que escapar, pero correr gasta la barra de todos. Las cintas van apenas más rápido que el tragón, y quien va encima de otro no gasta. | 5 |

### 12. Mezclas
| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `100-escudo-a-oscuras` | Escudo a oscuras | escudo, `oscuro`, cañones, botón | Con poca luz los tiros se ven tarde. El escudo va siempre adelante y la fila lo sigue. La lámpara va segunda: todos ven lo que ilumina, y así avisan el pozo que viene. | 3 |
| `101-el-dueno-tiene-que-crecer` | El dueño tiene que crecer | caja de color con `empuje` 2, cambio de tamaño, hueco `=` | Cada caja la mueve solo su dueño, y solo si está grande. Para llegar a la zona que agranda hay que pasar chico, y la caja del otro es la que abre ese paso. | 3 |
| `102-cargar-al-dormido` | Cargar al dormido * | `turnos` (mitad), `mano`, viento, pozos, `reaparecer` | Los despiertos guardan a los dormidos y los llevan. Al cambiar el turno, el que estaba guardado sale y carga al que lo traía. Si nadie carga, los turnos no alcanzan para cruzar los pozos. *Al armarlo:* el viento se lleva a los dormidos: sin él, alcanzaba con esperar y cruzar cada uno en su turno. | 4 |
| `103-botas-y-cuerda` | Botas y cuerda | `cuerda`, habilidad `salto` | Pozos de 4: solo los cruza quien lleva las botas. Los demás quedan colgados y los sube caminando. Después las botas pasan a quien hace falta para el pozo siguiente. *Al armarlo:* la cuerda mide 6: con 5 cortaba el salto de las botas. Primero se cruza hacia la izquierda, a buscar la lámpara, y a la vuelta tiene que ir adelante la otra punta. En vez de soltar las botas, quien las lleva también puede pasar por encima de la fila. | 4 |
| `104-de-espaldas-en-la-cinta` | De espaldas en la cinta | fantasma, cintas, caja, compuertas, botón | Uno viaja en la cinta mirando para atrás, y así el fantasma no avanza. No ve lo que viene: los demás corren adelante para abrirle las compuertas a tiempo. *Al armarlo:* los demás empujan una caja contra la cinta, y por eso no pueden mirar para atrás; la caja le abre las compuertas a quien viaja. Con 4 o más, los que sobran también miran. | 4 |
| `105-cabezazo-desde-el-techo` | Cabezazo desde el techo | pelota, diana, imán, marcadores, compuertas, puentes, `reaparecer` | La pelota pasa del piso al techo con las flechas. Quien lleva el imán la cabecea sobre el pozo, donde los de abajo no llegan, y se la devuelve al otro lado. *Al armarlo:* las flechas están sobre los pozos, donde solo llega la pelota pateada desde el borde, y los puentes pasan por abajo. Los demás sostienen las compuertas del techo. En el último pozo la pelota arranca del otro lado y hay que traerla. | 4 |
| `106-aterrizar-antes-de-dormir` | Aterrizar antes de dormir | `vuelo`, `turnos` (mitad), `gravedad`, puentes, compuertas, `reaparecer` | Dormirse en el aire es caer. Cada grupo tiene que terminar su turno sobre una repisa, y las repisas se arman con el botón que pisan los dormidos del otro. *Al armarlo:* las primeras repisas quedan armadas; las otras dos duran lo que dure alguien en el botón, así que hay que esperar despierto a que el otro grupo salga. | 4 |
| `107-un-tuki-en-cuadro` | Un tuki en cuadro | `compartido`, `camara` con avance, bichos, piso frágil | Un solo personaje y una cámara que no deja parar a discutir. Los saltos se avisan antes. *Al armarlo:* sin `reaparecer`, porque con la cámara se cruzaban los pozos cayéndose. Un escalón avisa cada pozo. Hay una pared que se sube volviendo hacia la izquierda, con piso frágil abajo para que nadie quede encerrado. | 5 |
| `108-carro-en-la-luna` | Carro en la luna | vehículo, `gravedad`, rampas suaves, habilidad `romper`, bloque agrietado, `reaparecer` | Con poca gravedad el carro vuela en cada rampa: frenar tarde es pasarse. Hay muros agrietados: frenan, baja el del casco, rompe y vuelve a subir. *Al armarlo:* después de cada rampa hay una isla corta: a fondo se pasa de largo. El segundo muro está arriba de una rampa. | 5 |

### 13. El último tramo
| Archivo | Nombre | Usa | Idea central | Dif. |
|---|---|---|---|---|
| `109-lanzar-de-cabeza` | Lanzar de cabeza * | `mano`, `girar: "propia"`, puente, `reaparecer` | Hay tramos sin piso y sin techo: solo se cruzan lanzado. A veces se lanza desde el techo: el que llega hace pie del otro lado, se da vuelta y pisa el botón del puente. | 4 |
| `110-pase-entre-dormidos` | Pase entre dormidos | pelota, ladrillos, `turnos` (mitad), `reaparecer` | La pelota no duerme. Se la patea justo antes del cambio para que la reciban los que se despiertan del otro lado del pozo. A ese lado se llega por un camino alto, más largo que el viaje de la pelota: nadie se hace el pase solo. | 4 |
| `111-techo-a-ciegas` | Techo a ciegas * | `oscuro`, `girar: "todos"`, `reaparecer` | Acción da vuelta a todos y cada uno ve solo su pedazo de techo. Antes de girar, cada uno dice si tiene dónde caer. | 4 |
| `112-pasar-los-poderes` | Pasar los poderes | `niebla`, habilidades `salto` y `romper`, bloque agrietado, compuertas | Con el tragón atrás, las botas y el casco tienen que cambiar de manos sin frenar. Quien los suelta tarde corta el paso de todos. Uno va por arriba y los demás por abajo: los poderes pasan dejándolos caer por los huecos. | 4 |
| `113-el-aire-es-gratis` | El aire es gratis | `vuelo`, `energia`, ventiladores con botón, `reaparecer` | Cada aleteo gasta la barra de todos; subir con el ventilador, no. Unos sostienen el botón mientras otros suben y les abren su propia corriente. | 4 |
| `114-atados-y-empujados` | Atados y empujados | `cuerda`, `camara` con avance, plataformas | Atados, con una cámara que empuja al último. Si uno cuelga hay que subirlo antes de que se cierre el lugar para caminar. Para prender cada puente uno tiene que bajar al pozo y quedar colgado. Probado: la cámara espera al que está trabado, y los pinchos del fondo evitan quedarse sin salida. | 5 |
| `115-lanzados-en-verde` | Lanzados en verde * | `semaforo` (verde corto), `mano`, `reaparecer` | Los pozos solo se cruzan lanzado, y en rojo no se atrae ni se lanza. En cada verde hay que cruzar en cadena y quedar parado en un lugar que sirva para el siguiente. | 5 |
| `116-cada-uno-a-su-puesto` | Cada uno a su puesto | imán, escudo, cambio de tamaño, hueco `=`, marcadores, cañones, compuertas, `reaparecer` | Tres caminos a la vez: techo con imán, túnel de chicos y pasillo con escudo. Cada uno abre el tramo del que sigue. Nunca hacen falta más de dos a la vez, para que ande con 2. El imán y el escudo los puede llevar la misma persona, uno después del otro; el último tramo por el techo se sube con marcadores. | 5 |
| `117-el-tragon` | El Tragón * | **jefe final**; ventilador, bloque, pelotas, escudos, `mano`, habilidad `romper` | Ver sección 3. | 5 |

### Comprobaciones
- **Mecánicas que hoy aparecen una vez**, y en qué niveles nuevos vuelven (sin contar las opciones de jefe no recomendadas):

| Mecánica | Vuelve en | Mecánica | Vuelve en |
|---|---|---|---|
| Escudo | 68, 77, 82, 83, 100, 116, 117 | Cuerda | 71, 76, 103, 114 |
| Fantasma | 69, 104 | Vuelo | 76, 78, 95, 106, 113 |
| Tamaño y hueco `=` | 74, 75, 81, 101, 116 | Mano | 72, 84, 88, 97, 102, 109, 115, 117 |
| Ladrillos | 81, 83, 110 | Energía | 72, 99, 113 |
| Piso traspasable | 63, 64, 85 | Turnos | 67, 87, 102, 106, 110 |
| Marcador | 91, 105, 116 | Escondido | 64, 78, 89 |
| Imán | 91, 105, 116 | Pelotas | 81, 82, 83, 105, 110, 117 |
| Cámara que avanza | 66, 94, 98, 107, 114 | Encastre | 79, 80 |
| Oscuro | 78, 89, 100, 111 | Niebla | 97, 99, 112 |
| Compartido | 73, 79, 107 | | |

- **Combinaciones que habilita Acción:** `mano` + habilidades (88, 117), `girar` + habilidades (92) y `mano` + `girar` (109). `validar()` las acepta desde la 1.8.0. El resto respeta lo que ya está prohibido.
- **`mano` + `girar`** (solo el 109): Acción lanza si se lleva a alguien, atrae si hay alguien enfrente al alcance y, si no, gira.
- **Acción en rojo** hace perder si mueve a alguien: girar, atraer o lanzar. Quien ya venía por el aire desde el verde no pierde, igual que con el salto.
- **`compartido`** tiene que repartir también Acción: con 2 y con 3, la lleva quien tiene Interactuar; con 4 o más, el cuarto (y el octavo).
- **Se probó antes de armar el nivel**, porque la física nunca se había usado así: `cuerda` con `camara` que avanza (114), el que queda guardado por alguien dormido (102) y la vista a oscuras desde el carro (89).

## 3. Jefes

### Base común en el motor
Un solo objeto nuevo, `jefe`, y un campo para las piezas que ya existen. Cada jefe es un archivo de nivel, sin código propio.

| Pieza | Qué hace |
|---|---|
| `jefe` (letra + rectángulo) | `aspecto`, `canal`, `muerte` y `fases`. Al vencerlo se activa su `canal`, que abre la compuerta de la lámpara. Uno por nivel, solo en campaña |
| `muerte` | `"todo"`, `"fase"` o `{ "vidas": n, "mas": cantidad }` (4 y `mitad` en El Tragón) |
| Cada fase | `golpes` que aguanta, `debil` (cómo se lo daña), `pide` (cuántos hacen falta), `patron` (lista de ataques que se repite) y `ritmo` |
| Ataques | `embiste` (cruza la arena), `dispara` (tiros como los del cañón), `flota` (va y viene), `aspira` (viento hacia él), `suelta` (bichos), `lengua` (saca una plataforma). Todos con `aviso` en segundos |
| Puntos débiles | `pisar`, `caras` (pisarlo por las dos a la vez), `pelota`, `caja` y `grieta` (romper bloques agrietados pegados a él) |
| Campo `fases` en cualquier objeto | lista de fases en las que esa pieza existe: así aparecen rayos, cajas, pelotas o pisos sin inventar nada |
| En la foto | `jefe`: lugar, dirección, fase, golpes que faltan, estado (`normal`, `avisa`, `ataca`, `mareado`), vidas y cuántos faltan; `null` si no hay |

- **Aviso:** antes de atacar cambia de tono y se encoge, al menos 0,8 s. La vida se ve en él mismo, como marcas que se apagan: sin barra ni texto.
- **Entre fases:** 2 segundos sin peligro. Las piezas vuelven a su lugar y todos caen en el inicio.
- **Vuelta a la fase:** el host crea el mundo de nuevo con la fase guardada. Es lo mismo que reiniciar, con un dato más.
- **Desconexión:** el nivel arranca de cero, como en todo el juego.
- **Cantidades:** `golpes` no cambia; lo que escala es `pide`, así con 8 no dura más.
- **Pruebas:** cada jefe con bots a 2, 3, 5 y 8, más una por regla de muerte.

### Peligros: `70-el-rodador`
| | **A. El Rodador** (recomendada) | B. El Mirón |
|---|---|---|
| Aspecto | Bola de púas de 4 casillas, gris azulada; panza clara y ojo oscuro. Mareado, queda panza arriba | Ojo flotante de 4 casillas, blanco, con párpado lila y pupila oscura |
| Cómo se lo daña | Embiste. Si choca contra una caja que sostiene la mitad del equipo, rebota y queda mareado 4 s: los demás le saltan a la panza. Si no la sostienen, se lleva la caja por delante | Persigue mientras nadie lo mira. Unos lo miran para frenarlo y otros le caen encima desde atrás |
| Fase 1 | Embiste desde un solo lado, con aviso largo. 2 golpes | Un ojo lento. 2 golpes |
| Fase 2 | Cambia de lado después de cada golpe: hay que cruzar la caja. Suelta dos bichos. 2 golpes | Cada tanto cierra el párpado y se corre de lugar. 2 golpes |
| Fase 3 | Dos cajas y dos embestidas seguidas, una de cada lado, con 4 s para cruzar. Un rayo acostado impide esperar arriba de la caja. 2 golpes | Se parte en dos ojos, uno por punta: hay que mirar a los dos lados. 3 golpes |
| Con 2 | Uno aguanta la caja y el otro salta a la panza | Uno mira y el otro golpea |
| Con 8 | Cuatro aguantan y cuatro saltan; `pide` la mitad en la panza | Se reparten los lados; `pide` la mitad para golpear |
| Muerte | **Reinicia todo**: es permisivo, con avisos largos y pocas cosas a la vez | Reinicia todo |
| Duración | 1 a 2 minutos | 2 minutos |
| Código nuevo | Base, `embiste` contra una caja sostenida, `pisar` y `suelta` | Base y la mirada del fantasma llevada al jefe |

**Por qué A:** se entiende sin texto (la bola choca, la caja frena) y estrena la base con el ataque más simple. El Mirón se parece demasiado al nivel 69.

### Pelotas y piezas: `83-el-muro`
| | **A. El Muro** (recomendada) | B. La Prensa |
|---|---|---|
| Aspecto | Pared naranja con franjas claras, dos ojos chicos y uno grande atrás de los ladrillos | Tapa violeta que baja sobre el tablero, con dos ojos en el borde |
| Cómo se lo daña | Las pelotas rompen los ladrillos que lo cubren; después, un pelotazo en el ojo grande | Cada fila completa la empuja hacia arriba |
| Fase 1 | Una capa de ladrillos de 1 golpe y tiros lentos al ras. 1 golpe en el ojo | La tapa baja despacio. 2 filas |
| Fase 2 | Ladrillos de 2 golpes; el ojo sube y baja. Tiros a dos alturas. 2 golpes | Suma desde abajo una fila con un hueco. 3 filas |
| Fase 3 | Tres ojos: hay que tenerlos tocados a todos en 6 s. Va rearmando los ladrillos. 1 ronda | Las filas de abajo llegan más seguido. 4 filas |
| Con 2 | Uno frena los tiros con el escudo; el otro pasa la pelota por arriba, de cabeza | Dos piezas y tablero de 10 columnas |
| Con 8 | Dos escudos y `pelotas` a la mitad: un grupo cubre, otro rompe y otro devuelve las que rebotan | Ocho piezas a la vez y tablero de 28 columnas |
| Muerte | **Vuelve a la fase**: dificultad media. La puntería tarda, y repetir los ladrillos ya rotos cansa | Vuelve a la fase |
| Duración | 2 a 3 minutos | 3 minutos |
| Código nuevo | `dispara`, `pelota` como punto débil, varios ojos con tiempo y volver a poner ladrillos. `validar()` tiene que aceptar pelotas con jefe | Casi todo aparte, en `encastre.ts`: no aprovecha la base |

**Por qué A:** usa la base común y junta pelota, ladrillos y escudo, que el nivel 82 acaba de enseñar.

### Patas para arriba: `93-doble-cara`
| | **A. Doble Cara** * (recomendada) | B. El Gran Imán |
|---|---|---|
| Aspecto | Bloque flotante a media altura, mitad verde azulado y mitad lila, con una cara derecha arriba y otra al revés abajo | Herradura roja con puntas claras, colgada del techo |
| Cómo se lo daña | Le caen encima de los dos lados con menos de 1 s de diferencia: los del techo giran y caen sobre la cara de arriba; los del piso, sobre la de abajo. Los costados matan | Con el botón se prende una zona invertida: la caja que empujaron debajo cae hacia arriba y lo golpea |
| Fase 1 | Quieto en el centro. 2 golpes dobles | Una caja, imán quieto. 2 golpes |
| Fase 2 | Flota de lado a lado. Rayos acostados, en el piso o en el techo, obligan a pasarse todos. 2 golpes | Se mueve: hay que calcular dónde va a estar. 2 golpes |
| Fase 3 | Después de cada golpe el rayo ocupa medio piso y medio techo, cruzados: los dos grupos cambian de lado para volver a pegar. 3 golpes | Da vuelta a los que tiene debajo. 3 golpes |
| Con 2 | Uno por cara, contando juntos | Uno en el botón y uno en la caja |
| Con 8 | Entre las dos caras tienen que caer todos, al menos uno por lado: sirve 4 y 4, pero también 3 y 5 | La mitad sostiene el botón y la mitad empuja |
| Muerte | **Vuelve a la fase**: pide coordinar justo, pero cada ataque es simple y con aviso | Vuelve a la fase |
| Duración | 2 a 3 minutos | 3 minutos |
| Código nuevo | `flota`, `pisar` por las dos caras a la vez y rebote al revés. Los rayos usan el campo `fases` | `caja` como punto débil desde abajo |

**Cómo quedó:** en la fase 2 los rayos alternan con tramos libres de 5 s, que es cuando se le pega. En la 3, los rayos cruzados cambian de lado con cada ataque, cada 8 s y con 1,4 s de aviso, y no con cada golpe. El bot tarda menos de 1 minuto.

**Por qué A:** es el único que obliga a estar repartidos entre piso y techo, que es lo propio del mundo. `pide` cuenta el total entre las dos caras y no "la mitad" de cada lado, porque con 3 o con 5 no alcanzaría la gente.

### El último tramo: `117-el-tragon`
| | **A. El Tragón** * (recomendada) | B. La Máquina |
|---|---|---|
| Aspecto | El monstruo de la niebla, por fin entero: boca enorme en el borde izquierdo, violeta oscuro, dientes claros y dos ojos amarillos | Caja gris con la lámpara adentro, una luz por cerradura y dos brazos |
| Cómo se lo daña | Abre la boca para aspirar: ahí hay que hacerle tragar algo | Cuatro cerraduras: piso, techo, túnel y altura. Cada una pide otra mecánica |
| Fase 1 | Aspira con viento. Entre todos le empujan una caja a la boca; quien suelta se va para adentro. 2 cajas | Piso y túnel: caja y chicos. 2 golpes |
| Fase 2 | Escupe tiros a dos alturas. Escudos adelante y pelotas a la boca, de cabeza. 3 golpes | Suma el techo, con el imán. 2 golpes |
| Fase 3 | Cierra la boca y saca la lengua: queda un pozo. Lanzan con Acción a quien lleva el casco, que rompe un diente y vuelve en la lengua cuando se recoge. Hay tantos dientes como la mitad del equipo | Las cuatro a la vez, con los brazos barriendo. 1 golpe |
| Con 2 | Uno empuja y salta con el otro; uno cubre y el otro cabecea; uno lanza y el otro rompe | Dos cerraduras por vez |
| Con 8 | Todos en la caja; dos escudos y cuatro pelotas; dos cascos que se pasan con Interactuar para romper cuatro dientes | Dos por cerradura |
| Muerte | **Vidas comunes**: 4 más la mitad del equipo (5 con 2, 8 con 8). Quien muere pierde una y vuelve del cielo; sin vidas, se empieza de cero. Es muy complicado: reiniciar por cada error lo haría eterno | Vidas comunes |
| Duración | 4 a 5 minutos | 4 minutos |
| Código nuevo | `aspira`, `caja` y `grieta` como puntos débiles, y las vidas del equipo | Barrido de brazos y cerraduras, casi todo aparte |

**Cómo quedó:** la fase 1 suma dos bichos que caen entre una aspirada y otra. La 3 son 2 golpes: hay que romper todos los dientes, le vuelven a salir y hay que romperlos otra vez. Los lanzamientos salen de una tarima, y el casco espera atrás. La lengua es una plataforma que sale y se guarda; quien queda en ella puede romper más de un diente. En la fase 3 también escupe, a la altura de la boca. El bot tarda menos de 2 minutos.

**Por qué A:** ya persigue a los jugadores en "Se viene la niebla", en el 97, el 99 y el 112: enfrentarlo cierra la campaña. Cada fase repite una mecánica conocida con un uso nuevo.

**Orden para programarlos:** Rodador (base, reinicio), Muro (disparos, vuelta a la fase), Doble Cara (dos caras), Tragón (vidas). Cada uno suma una parte.

## 4. Logros
40, por navegador. "Guardado hoy": **sí** sale de los ganados o los récords que ya se guardan, y cuenta lo hecho antes de que existan los logros; **no** pide un dato nuevo y empieza de cero.

| # | Id | Título | Descripción | Meta | De qué sale | Guardado hoy |
|---|---|---|---|---|---|---|
| 1 | `mundo-primeros-pasos` | Primeros pasos | Completá los 9 niveles de "Primeros pasos". | 9 | ganados | sí |
| 2 | `mundo-caminos` | Caminos | Completá los 9 niveles de "Caminos". | 9 | ganados | sí |
| 3 | `mundo-peligros` | Peligros | Completá los 9 niveles de "Peligros". | 9 | ganados | sí |
| 4 | `mundo-en-equipo` | En equipo | Completá los 9 niveles de "En equipo". | 9 | ganados | sí |
| 5 | `mundo-poderes` | Poderes | Completá los 9 niveles de "Poderes". | 9 | ganados | sí |
| 6 | `mundo-pelotas-y-piezas` | Pelotas y piezas | Completá los 9 niveles de "Pelotas y piezas". | 9 | ganados | sí |
| 7 | `mundo-a-saltos` | A saltos | Completá los 9 niveles de "A saltos". | 9 | ganados | sí |
| 8 | `mundo-cada-uno-lo-suyo` | Cada uno lo suyo | Completá los 9 niveles de "Cada uno lo suyo". | 9 | ganados | sí |
| 9 | `mundo-patas-para-arriba` | Patas para arriba | Completá los 9 niveles de "Patas para arriba". | 9 | ganados | sí |
| 10 | `mundo-sin-ayuda` | Sin ayuda | Completá los 9 niveles de "Sin ayuda". | 9 | ganados | sí |
| 11 | `mundo-bajo-presion` | Bajo presión | Completá los 9 niveles de "Bajo presión". | 9 | ganados | sí |
| 12 | `mundo-doce` | Mezclas | Completá los 9 niveles de "Mezclas". | 9 | ganados | sí |
| 13 | `mundo-trece` | El último tramo | Completá los 9 niveles de "El último tramo". | 9 | ganados | sí |
| 14 | `jefe-peligros` | Frenen la bola | Vencé a El Rodador. | 1 | ganados (`70`) | sí |
| 15 | `jefe-pelotas` | Muro abajo | Vencé a El Muro. | 1 | ganados (`83`) | sí |
| 16 | `jefe-patas` | De los dos lados | Vencé a Doble Cara. | 1 | ganados (`93`) | sí |
| 17 | `jefe-final` | Se atragantó | Vencé a El Tragón. | 1 | ganados (`117`) | sí |
| 18 | `campana-diez` | En marcha | Completá 10 niveles de la campaña. | 10 | ganados | sí |
| 19 | `campana-mitad` | Más de la mitad | Completá 60 niveles de la campaña. | 60 | ganados | sí |
| 20 | `campana-completa` | Campaña completa | Completá los 117 niveles. | 117 | ganados | sí |
| 21 | `sin-fallar-diez` | A la primera | Completá 10 niveles distintos sin que el equipo falle. | 10 | derrotas y caídas vistas en las fotos | no |
| 22 | `sin-fallar-cuarenta` | Pulso firme | Completá 40 niveles distintos sin que el equipo falle. | 40 | igual que el anterior | no |
| 23 | `sin-fallar-jefe` | Ni un golpe | Vencé a un jefe sin que nadie caiga. | 1 | derrotas y vidas (`foto.jefe`) | no |
| 24 | `sin-fallar-sola` | Nadie falló | Completá un nivel de "Sin ayuda" sin que nadie falle. | 1 | derrotas en las fotos | no |
| 25 | `record-columnas` | Entre columnas | Hacé 25 puntos en "Entre columnas". | 25 | récord | sí |
| 26 | `record-rodillos` | Rodillos | Hacé 30 puntos en "Rodillos". | 30 | récord | sí |
| 27 | `record-encastrar` | Todo encaja | Completá 15 filas en "Encastrar". | 15 | récord | sí |
| 28 | `record-volar-atados` | Bien atados | Hacé 15 puntos en "Volar atados". | 15 | récord | sí |
| 29 | `duelo-probar` | Uno de cada uno | Jugá los 5 duelos hasta el final. | 5 | duelos distintos en fase `fin` | no |
| 30 | `duelo-ganar` | Buen rival | Ganá 10 duelos. | 10 | `foto.ganan` | no |
| 31 | `duelo-ganar-todos` | Gana en todo | Ganá al menos una vez cada duelo. | 5 | `foto.ganan` por duelo | no |
| 32 | `medallas-bronce` | Buen ritmo | Conseguí 30 medallas, de cualquier tipo. | 30 | medallas | no |
| 33 | `medallas-plata` | Rápidos | Conseguí 40 medallas de plata o de oro. | 40 | medallas | no |
| 34 | `medallas-oro` | Rapidísimos | Conseguí 30 medallas de oro. | 30 | medallas | no |
| 35 | `equipo-torre` | Torre de tukis | Armen una torre con todo el equipo y aguanten 3 segundos. | 3 | posiciones en `foto.js` | no |
| 36 | `equipo-llevar` | Yo te llevo | Llevá a alguien encima durante 300 casillas. | 300 | posiciones en `foto.js` | no |
| 37 | `equipo-portal` | Todos adentro | En 10 niveles distintos, entren todos al portal en menos de 2 segundos. | 10 | `js.dentro` y `tick` | no |
| 38 | `equipo-cantidades` | Siempre hay lugar | Completá niveles con 3 cantidades distintas de jugadores. | 3 | gente de la sala al ganar | no |
| 39 | `techo-caminar` | Cabeza abajo | Caminá 500 casillas por el techo. | 500 | `js.s` y posición propia | no |
| 40 | `semillas-juntar` | Buena cosecha | Junten 300 semillas en la campaña. | 300 | `foto.semillas`, solo si ganan el nivel | no |

**Reglas**
- **Fallar** es una derrota, una caída con `reaparecer` o una vida perdida desde que se llegó al nivel; reintentar no borra la cuenta, volver a la sala sí. Lo cuenta cada navegador mirando las fotos: la fase `derrota` y el paso a `muerto` de cualquiera. Si alguien entra o se va, la cuenta arranca de nuevo.
- **Vale igual para el host y para los invitados.** Todo sale de las fotos y de la sala; el host no manda nada extra, salvo `foto.jefe`. Quien se suma a mitad de un nivel lo ve reiniciar, así que nadie gana algo que no jugó.
- **Los contadores de equipo suman a todos por igual**: no conviene quitarle nada a nadie. En los duelos se gana jugando normal.
- **Lo que no se premia:** lanzar compañeros, llevar la lámpara, hacer perder a otro, terminar primero ni jugar solo.
- **Con 2 se pueden todos**, salvo `equipo-cantidades`, que pide jugar con grupos distintos. La torre de 2 cuenta.
- **Guardado:** una clave nueva con contadores, aparte de `tukipark.ganados`. Los totales se guardan al terminar el nivel, no en cada foto.
- **Pantalla Logros:** primero los que están más cerca de completarse, después los hechos. Cada uno con título, descripción y barra; en los de meta 1, solo la marca. Al conseguir uno, un aviso corto al terminar el nivel, nunca durante.
- Las metas 25 a 28 son estimadas: ajustarlas con los récords reales.

## 5. Medallas por tiempo
**El tiempo** son los pasos del intento ganador (`foto.tick` / 60). La pausa no cuenta. En los jefes con vuelta a la fase se suman los intentos hechos desde el comienzo del nivel (el host arrastra la cuenta): si no, convendría perder a propósito.

**Los límites** salen de los bots, que ya completan cada nivel con 2, 3, 5 y 8:

1. Un script corre los planes de `tests/planes/` y escribe `levels/tiempos.json` con los segundos de cada nivel para cada cantidad.
2. Para 4, 6 y 7 jugadores se promedia entre los vecinos: 4 entre 3 y 5; 6 y 7, repartido entre 5 y 8.
3. Se multiplica y se redondea hacia arriba al segundo:

| Medalla | Límite | Margen mínimo sobre el bot |
|---|---|---|
| Oro | 1,4 veces el bot | 5 s |
| Plata | 2 veces el bot | 12 s |
| Bronce | 3 veces el bot | 25 s |

**Casos especiales**

| Caso | Qué hacer |
|---|---|
| `camara` con avance, `niebla`, `semaforo`, `turnos` | El ritmo lo pone el nivel. Los multiplicadores se aplican solo a lo que pasa del tiempo mínimo posible |
| `tiempo` y `relojes` | Ningún límite puede superar lo que el nivel permite: el bronce es, como mucho, terminar |
| `encastre` | Depende de las piezas: se usa la mediana de las partidas que gana el bot, no una sola |
| Sin ayuda | Un solo límite para todas las cantidades, el más largo de los cuatro: nada escala |
| Jefes | Oro 1,6, plata 2,3 y bronce 3,5 |
| Un nivel que da raro | Un campo opcional en `tiempos.json` pisa el cálculo a mano |

**Para que sea justo**
- Los tiempos quedan escritos en el archivo: tocar un bot no los cambia solo. El script avisa si alguno se movió más de un 10 %.
- La medalla ganada no se pierde, aunque después se ajuste el límite. Si hay que corregir, conviene aflojar.
- Se guarda la mejor medalla y el mejor tiempo de cada nivel, con cuántos eran.
- Cuenta cuántos jugaron de verdad: en `compartido` la foto trae un solo personaje, así que se mira la gente de la sala.
- Los 61 niveles actuales también llevan medalla. Lo ganado antes no tiene tiempo: hay que volver a jugarlo.
- Los bots no hablan ni se equivocan, pero algunos esperan de más. Antes de darlos por buenos, comparar unos diez niveles con partidas reales.

**Reloj en pantalla:** en todos los niveles de campaña se ve arriba el tiempo del intento, chico y apagado, para que no se confunda con el de los niveles con límite, que es grande y hace perder. Al terminar se muestran el tiempo, la medalla y cuánto faltó para la siguiente.

## 6. Resuelto con el usuario
- Los cuatro jefes recomendados: El Rodador, El Muro, Doble Cara y El Tragón.
- Mundos nuevos: "Mezclas" y "El último tramo".
- Medallas con exigencia media: 1,4, 2 y 3 veces el tiempo del bot.
- Logros se abre desde el inicio y desde la sala.
