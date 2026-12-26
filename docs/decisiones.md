# Decisiones

Tomadas por el usuario el 2026-12-21.

| Tema | Decisión |
|---|---|
| Nombre | TukiPark (antes KipinPark); los personajes son tukis |
| Plataforma y motor | Navegador; TypeScript + Phaser con física propia |
| Multijugador | Solo online |
| Red | Un jugador es host: su navegador simula la partida |
| Jugadores | 2 a 8; los niveles se adaptan a la cantidad |
| Hosting | GitHub Pages, sin servidor propio; salas por WebRTC con PeerJS (reemplaza a la PC del usuario) |
| Entrada | Sala con código, sin cuentas |
| Desconexión | Se reinicia el nivel |
| Creación de niveles | Solo Claude y archivos; sin editor. Los crean el usuario y Claude |
| Arte | Pixel art original, sin Aseprite ni pixel-plugin (sprites en código) |
| Personajes | Todos iguales; el nivel da las habilidades |
| Primera versión | 5 a 8 mecánicas y 5 niveles; solo campaña |
| Controles | Solo teclado, teclas configurables |
| Destino | Jugar con amigos |
| Git | Repositorio en GitHub; cada push a `main` publica el juego |
| Mecánicas | A largo plazo, todas las del catálogo |
| REA | No se usa: código y assets son propios |
| Textos | Simples y directos; nada cursi |
| Trabajo con Claude | Pregunta las decisiones del juego y resuelve solo los detalles técnicos menores. Opus 5.6 arranca en esfuerzo medio en este proyecto (2026-12-22) |
| Empuje | Cuenta a quien empuja detrás de otro quieto; fuerzas opuestas se anulan |
| Ascensores | Dos versiones según el nivel: baja siempre o queda arriba |
| Muerte | Tocar espinas, enemigos o tiros siempre reinicia el nivel. Solo se reaparece al caer al vacío, en los niveles que lo permiten, y se vuelve cayendo del cielo. Tiene animación |
| Pisos frágiles | Muestran cuándo van a volver |
| Farol | Desaparece al abrir el portal. Cambia de manos al chocar con otro, con una espera; si quedan pegados no vuelve a pasar hasta que se separen. Sin tecla |
| Botón de caja | Tiene que quedar claro que es para la caja |
| Paredes | Dos tipos, igual que los ascensores: vuelven al soltar el botón o quedan abiertas |
| Colores | Se eligen en la sala; cada color es de una sola persona |
| Física | Personajes más pesados, saltos más cortos |
| Salto | Según cuánto se aprieta: un toque sube una casilla; manteniendo, las dos de siempre |
| Portal | Se puede salir después de entrar, con la misma tecla |
| Enemigos | Algunos se derrotan; otros son invencibles: unos hacen rebotar al pisarlos y matan de costado, otros matan siempre |
| Pausa | Cualquiera pausa y pausa a todos. Dice "La pidió" y el nombre, con el color del personaje, también a quien la pidió. Desde ahí cada uno abre su Configuración; si otro toca Seguir, se cierra y la partida sigue |
| Cuerda | Un jugador apenas puede arrastrar a otro; colgado no se camina ni se trepa por las paredes |
| Textos en el nivel | Los menos posibles: números, semáforo, semillas y teclas son sprites. Sin descripción durante el nivel |
| Contador del puente | Se ve en el puente, no en el botón |
| Estilo | Minimalista en todo (menús, sala y sprites): ni un rectángulo de un solo color ni algo muy detallado. Los menús tienen que parecer de un juego, no un formulario |
| Nombres | Chicos, sobre cada personaje y de su color; cortos para que nadie abuse. No tienen que tapar el juego |
| Inicio, botones | Apenas más chicos que los de la sala, que está bien de tamaño |
| Configuración | Reemplaza a Teclas en el inicio: volumen y teclas. En la barra del nivel no hay botón de sonido |
| Tamaño de los menús | Relativo a la ventana, para que no queden chicos en monitores grandes, pero con aire alrededor |
| Ícono de la pestaña | El tuki naranja |
| Inicio | Simétrico: todo centrado sobre un mismo eje |
| Saltitos del menú | Una vez por segundo saltan entre 1 y 8 tukis, con el 1 como lo más probable y el 8 lo menos, en proporción de Fibonacci. Quiénes, al azar; a uno le puede tocar varias veces seguidas |
| Nombres repetidos | No se entra a una sala con un nombre que ya está: avisa y deja elegir otro |
| Tecla de interactuar | La W se llama Interactuar: es una sola para el portal, soltar habilidades, girar la gravedad, atraer y lanzar, y bajar del vehículo |
| Nivel elegido | En la sala, los invitados ven la miniatura, el nombre y la descripción del nivel que marca el host, sin poder elegir |
| Quién sos | En la sala, una flechita sobre tu personaje en vez de "vos" |
| Selector de niveles | Separado por contenido y ordenado por dificultad |
| Mundos en el selector | Entre las flechas, un círculo por mundo y marcado el que se está viendo, para saber cuántos hay sin números. Siguen el nombre del mundo, los niveles completados y el nombre del nivel |
| Desbloqueo | Los niveles arrancan cerrados y se abren de a uno. Manda el progreso del host; ganar en la sala de otro también cuenta para uno |
| Versión | 1.x.y: x para contenido nuevo, y para arreglos o cambios chicos. El número sube recién al publicar, para que no queden huecos. Lo que completa un paquete de contenido ya empezado también suma y: los niveles de la tanda B son la 1.6.2 |
| Changelog | Se llama así, no Novedades. En el inicio, abajo a la izquierda, en el mismo gris que la versión. Abre un cartel con los cambios versión por versión, lo último arriba, en frases simples: técnicas pero coloquiales, sin renombres del proyecto y con los nombres de mundos, niveles y modos entre comillas. Sin saltos de número |
| Sonido | Efectos simples acordes a los sprites, para todo lo que pasa; sin música por ahora. El volumen se ajusta en Configuración; tocar el parlante silencia todo sin mover la barra |
| Igualdad | Todos ven exactamente el mismo cuadro, sin ventajas por el monitor. Lo que sobra de la ventana es un marco liso, y el dibujo usa la resolución de cada pantalla |
| Cámara | Compartida: todos ven lo mismo. Puede haber niveles con otras, incluso en movimiento: esa empuja al que se atrasa, no lo mata ni reinicia |
| Orden de trabajo | Primero las mecánicas y después los niveles. Van las 5 que faltaban del relevamiento; las otras 6 ideas se ven después, a partir de estas |
| Territorio | Todos contra todos: la pelota pinta donde pega con el color del último que la tocó |
| Encastrar | Cada jugador es su pieza, todas en un tablero común que se ensancha con más jugadores; sin personajes caminando |
| Piso traspasable | Se cruza desde abajo |
| Rayo láser | En zigzag, como en la imagen que pasó el usuario |
| Orden de las seis pendientes | En tres tandas, con su OK entre una y otra: A, semillas propias, reloj propio, zonas de gravedad e impulsores; B, habilidades por jugador y vehículo; C, gravedad invertida y rampas |
| Semillas propias | Del color de cada jugador; solo las junta su dueño y el portal abre cuando están todas |
| Reloj propio | Cada uno tiene su cuenta sobre la cabeza; si una llega a cero, pierden todos. Se frena al entrar al portal. El reloj del mapa suma solo a quien lo toca y desaparece |
| Zonas de gravedad | Baja y alta, con botón opcional. Afectan a jugadores, cajas y pelotas |
| Impulsores | Lanzan en arco hacia un costado; en el aire no se frena ni se dobla |
| Niveles de la tanda A | Cinco: uno por mecánica y uno que las combina, en un mundo nuevo, A saltos, antes de Bajo presión |
| Habilidades por jugador | Salto alto, empujar por dos, romper y planear llevando a otro. Salen de un objeto del mapa, una por jugador, y se sueltan con la tecla de interactuar para que las agarre otro. Hay una de cada tipo cada cuatro jugadores; el nivel puede cambiarlo |
| Romper | Rompe un bloque nuevo, agrietado; los ladrillos siguen siendo solo de la pelota |
| Planear | Cae despacio manteniendo saltar, con un compañero encima |
| Vehículo | Suben todos y cada uno maneja una parte: avanzar, frenar o saltar. Si falta alguien, no anda. Las partes repetidas necesitan que apriete al menos la mitad. Con 2, uno avanza y el otro frena y salta. Se baja solo quieto. La pared frena; el pozo reinicia o vuelve al punto de control |
| Niveles de la tanda B | Seis: botas y guantes, casco, alas, uno con las cuatro habilidades y dos de vehículo, en un mundo nuevo, Cada uno lo suyo, entre A saltos y Bajo presión |
| Bucles | No se hacen |
| Gravedad invertida | No está atada a una sola cosa: la pueden dar una zona (con botón o sin él), un marcador que se toca, un objeto que se lleva o una tecla. Afecta también a cajas y pelotas |
| Al revés | Todo en espejo: colgados del techo se apilan hacia abajo y empujan igual. Entre uno derecho y uno al revés solo chocan: ninguno sostiene al otro. Izquierda y derecha no cambian |
| Caer al cielo | Igual que el pozo: reinicia, o reaparece donde el nivel lo permite |
| Rampas | Dos inclinaciones, empinada (una por una) y suave (una cada dos), siempre en el piso. Dos tipos: firme y resbalosa, que se distinguen por el dibujo |
| Resbalar | En la firme se camina y se está quieto. En la resbalosa uno se va para abajo y caminando no se sube |
| Cajas, pelotas y vehículo en rampas | La caja sube si la empujan los de siempre; en la resbalosa baja sola si nadie la sostiene. La pelota siempre rueda para abajo. El vehículo sube solo las suaves, pierde velocidad subiendo y gana bajando; una empinada lo frena como una pared |
| Niveles de la tanda C | Seis, de dificultad fácil a media, en un mundo nuevo, Patas para arriba, entre Cada uno lo suyo y Bajo presión |
| Rumbo de los niveles | Que no sean toscos y entretengan |
| Niveles troll | Son pruebas individuales: todos van al mismo lugar, pero cada uno pasa por su cuenta y nadie puede ayudar. Si uno falla, pierden todos. No es que alguien moleste a propósito (2026-12-22) |
| Movimiento | Lo más fluido posible |

Tomadas el 2026-12-22 para el mega-pack (de la 1.7.2 a la 1.10.0). Donde contradicen a una de arriba, valen estas.

| Tema | Decisión |
|---|---|
| Refactorización | Archivos chicos y estructura definida, con el juego absolutamente igual en aspecto y en cómo se juega. Va antes que lo demás |
| Lag | Un canal rápido para fotos y teclas, que no se frena si se pierde un paquete. Sin predicción del movimiento propio: podría corregirse de golpe |
| Tamaño de la campaña | 13 mundos de 9 niveles, 117 en total. Los 11 actuales se alargan con niveles más difíciles hacia el final, mezclando mecánicas, y se suman dos: "Mezclas" y "El último tramo" |
| Desbloqueo | Por mundo: el primer nivel de cada uno está siempre abierto y los demás se abren de a uno |
| Tecla Acción | Nueva, en la E: atraer y lanzar, y girar la gravedad. Interactuar (W) queda para el portal, soltar habilidades y bajar del vehículo. Vale también en los niveles que ya existían |
| Acción con las dos cosas | Según la situación: si lleva a alguien, lo lanza; si hay alguien enfrente, lo atrae; si no, gira |
| Acción en rojo | Hace perder si mueve a alguien: girar, atraer o lanzar |
| Jefes | Cuatro, con dificultad Difícil, en el último nivel de su mundo: El Rodador (Peligros), El Muro (Pelotas y piezas), Doble Cara (Patas para arriba) y El Tragón (El último tramo) |
| Muerte en un jefe | Según su dificultad: si es permisivo, reinicia todo (El Rodador); si es medio, vuelve a la fase (El Muro y Doble Cara); si es muy complicado, vidas del equipo (El Tragón) |
| Logros | 40, con título, descripción breve y barra de progreso. Se abren desde el inicio y desde la sala. Más adelante darán recompensas, cosméticas u otras: se define después |
| Medallas | Bronce, plata y oro por tiempo en cada nivel de campaña. Exigencia media: oro hasta 1,4 veces el tiempo del bot, plata hasta 2 y bronce hasta 3 |
| Reloj | El tiempo del intento se ve arriba, chico, sin destacar como el de los niveles con límite |
| Fuera por ahora | Reconexión, mando, celular e idiomas |

Tomadas el 2026-12-22 para sumar bots a la sala, después de la 1.10.0. Donde contradicen a una de arriba, valen estas.

| Tema | Decisión |
|---|---|
| Bots, por dónde se empieza | Una prueba chica, sin publicar, para jugarla primero en la PC del usuario. Seis niveles: "Un hombro amigo", "Mano larga", "Todos al carro", "Unos arriba, otros abajo", "Un personaje para todos" y "El Rodador" |
| Jugar solo | Se puede: una persona con bots. Sigue el mínimo de dos jugadores, contando los bots |
| Cuántos bots | Hasta 7. Los agrega y los saca el host, y ocupan lugar: con 1 persona y 7 bots no entra nadie más |
| Cómo juegan los bots | Son un complemento: siguen el ritmo de quienes juegan y no resuelven por ellos. No se adelantan ni dan pistas, aunque las personas se traben |
| Dificultad de los bots | Un solo tipo |
| Ganar con bots | Desbloquea niveles y da la medalla "Práctica", menor que la de bronce: alcanza con un bot en la sala y no importa el tiempo. Una de bronce o mejor la reemplaza. No suma para los logros de medallas |
| Desbloqueo con bots | Con al menos un bot en la sala se abren todos los niveles que los bots saben jugar, sin seguir el orden. Sin bots, el orden de siempre. Decidido el 2026-12-23, para la 1.12.0 |
| Logros con bots | Desactivados: con un bot en la sala no avanza ninguno |
| Si alguien se desconecta | Por ahora no lo reemplaza un bot |
| Niveles sin bots | Hacer todo lo posible para que todos los tengan. Si en alguno no se puede, se bloquea y la pantalla deja claro que ese no se juega con bots |
| Duelos y sin fin | Sin bots |
| Aspecto de los bots | Un tuki robot, sin nombre, del tamaño de siempre y con un color que no use nadie más. Antena en vez de planta, el mismo tono pero metalizado, líneas de placas y tornillos: se tiene que notar que es un robot |
| Agregar un bot | Botón Agregar bot en la sala: le toca al azar uno de los colores libres |
| Sacar bots y expulsar | En la fila de abajo, al pasar por encima se ve que un clic lo saca. El host puede hacer lo mismo con las personas; a quien expulsa le llega "Has sido expulsado de la sala." |
| Niveles que los bots no juegan | Con un bot en la sala se abre el próximo que sí se pueda jugar |

Tomadas el 2026-12-22 después de jugar la prueba de bots. Donde contradicen a una de arriba, valen estas.

| Tema | Decisión |
|---|---|
| Versiones | La 1.11.0 sale con los seis niveles con bots y la 1.11.1 con lo de esta tabla. Dos commits separados, publicados seguidos cuando todo esté corregido. Más niveles con bots, en las siguientes de la 1.11 |
| Ojo del robot | Rectángulo con las esquinas redondeadas |
| Teclas repartidas | Una sola fila arriba, en los niveles con vehículo o con un personaje para todos. Cada tecla lleva el borde del color de quien la maneja, partido si son varios, y su carita, para saber si es persona o bot. Se hunde al apretarla y una flechita marca las propias |
| Vida de los jefes | Una barra arriba con un tramo por fase, en vez de las marcas sobre el cuerpo. Los corazones del equipo van aparte |
| Agarrar a un compañero | De la planta sale un brote (de la antena, un cable), se estira hasta 8 casillas y atrapa al primero que toca. Puede errar |
| Soltarse de quien te lleva | Solo con Interactuar (W), con un aviso que ve nada más que el agarrado |
| Lanzar | Con una curva chica, no en línea recta |
| Un personaje para todos | Un tuki blanco sin nombre, igual para todos |
| Qué hace Acción | Se lee al lado del título en los niveles que la usan, con la tecla de cada uno |
| Bichos en pisos que mueven | Los llevan, y los que van en contra se dan vuelta |
| Cambio de fase | En todos los jefes: cartel "Fase 2 de 3" y un efecto, sin reaparecer de golpe. Cada uno sigue donde estaba, salvo que ahí cambie el piso |
| Última fase de El Rodador | Sin rayos: embiste de los dos lados, más rápido y con bichos |
| Al vencer a un jefe | La cámara muestra cómo se abre la salida y queda una flecha hacia ella |
| Cuántos faltan | El número sobre jefes, pelotas y vehículo lleva un tuki al lado |
| Banderas de punto de control | Del color de quien las toca, y cada uno ve la suya en su pantalla. Con un personaje para todos, del color que cada uno eligió en la sala, no blanca |

Tomadas el 2026-12-22 para mejorar los bots, después de la 1.11.2. Donde contradicen a una de arriba, valen estas.

| Tema | Decisión |
|---|---|
| Arranque de los bots | Se acomodan solos: arrancan enseguida y van hasta el primer obstáculo, pero no lo resuelven sin las personas |
| Papeles de los bots | El bot mira qué papel toma la persona y hace el otro. Si ella cambia de idea, suelta el suyo y cambia. Si no elige, espera |
| Escaleras y torres de bots | Cuando la persona lo muestra: si salta contra una pared alta, se apilan de a uno hasta que llegue; si se queda quieta contra ella, se le suben. No dan la pista antes |
| Punto de control de "Botón de caja" | El segundo se agranda hasta arriba de todo, para que no se pueda saltar: quien caía sin tocarlo quedaba abajo, con el ascensor trabado |
| Orden para sumar niveles con bots | Los más fáciles primero, de cualquier mundo |

Tomadas el 2026-12-23, después de probar la 1.11.5. Donde contradicen a una de arriba, valen estas.

| Tema | Decisión |
|---|---|
| Salto y velocidad | Fieles a Pico Park, medidos sobre un video: 3,75 casillas por segundo, salto de 1,6 casillas y 0,6 s en el aire. Los mapas se rehacen para esa medida |
| Saltar e Interactuar | Un solo botón, Saltar: frente al portal abierto entra, y adentro sale. Acción sigue aparte |
| Bajar (S) | Suma lo que era soltar: la habilidad, soltarse de quien te lleva, bajar del vehículo y apurar la pieza en encastrar. Sobre un piso fino, primero baja |
| Muertes durante el nivel | En un renglón bajo el título, las de todos: ícono, muertes en este nivel y, entre paréntesis, las de la sesión, con el color de cada uno. Salen de la pausa y siguen en la sala |
| Turnos | Tiene que haber niveles de los dos tipos: de a uno, y de a varios. Con aviso de cuánto queda y a quién le toca |
| Teclas repartidas | Se sortean en cada intento, también las del vehículo, y se reparten parejo. Se tiene que entender cuándo una tecla la comparten dos |
| Muerte con un personaje para todos | Les cuenta 1 a todos |
| Bots con un personaje para todos | Usan sus teclas sin esperar a la persona cuando la de ella no hace falta |
| Cartel de arriba | No tapa el nivel |
| "Un tuki por el techo" | Pasillos más altos, caída más lenta, sin pinchos sobre los pozos y una idea por piso |
| Tamaños | Saltan lo mismo, con otra sensación: el grande se aplasta, levanta polvo y suena grave; el chico suena agudo |
| Cajas | Marquitas que se llenan con el color de quien empuja, en vez del número; el grande llena dos. Los demás números, más chicos y finos |
| Habilidades | El tallo (o la antena) muestra qué se puede hacer en el nivel: brote cerrado, pinza, dos puntas o hélice. Reemplaza el aviso junto al título; la tecla se lee en la pausa. Un cartel corto en el primer nivel de cada mundo que usa la habilidad |
| Pelota | Caminando se la lleva, quieto se la frena y saltando se la patea, más alto o más bajo según el salto |
| Niveles introductorios | Enseñan la mecánica con algo para pensar. Primero "Caja pesada", "Poca energía" y "Cámara en movimiento", y se prueban antes de seguir. "Escalón" pasa a ser el 1-1 |
| Medallas | Oro hasta 1,3 veces el tiempo del bot, plata 1,75 y bronce 2,5; el mínimo del oro es 3 s más que el bot. Los jefes, en proporción |
| "El tragón" | Se apura cuando está lejos y afloja cerca, siempre a la vista, con la cara fija. Dos paradas para resolver con él encima |
| Una sola IA para los bots | Un cerebro común que lea el mapa, después de estos cambios y antes de sumar más niveles con bots |

Detalles resueltos al implementarlas, a revisar jugando: la cámara que avanza sola no deja atrás un botón que todavía hace falta; el ascensor baja a un tercio de lo que sube, para que salgan todos (1.12.4); con más de cuatro grupos cada turno se acorta hasta el 60 %; "Botón de caja" tiene una pared colgante, porque quien se caía del ascensor trabado no podía volver; y los relojes suman 15 segundos en vez de 10.

Tomadas el 2026-12-23, después de probar la 1.12.0. Donde contradicen a una de arriba, valen estas.

| Tema | Decisión |
|---|---|
| Cajas | La madera queda limpia. Encima flota una carita de tuki por cada uno que hace falta, gris, y se pinta del color de quien empuja |
| Cámara | Mantiene el tamaño y frena en el borde a quien se adelanta: el grupo va junto. Se sigue alejando solo donde el nivel separa al equipo a propósito |
| Escaleras | Las plataformas y paredes que piden escalera crecen con la cantidad de jugadores, bots incluidos: n - 1 hacen de escalera y el último sube |
| Barra de arriba | Solo Pausa, con fps y ping. Reiniciar, Sala y Menú pasan a la pausa; Reiniciar lo ve solo el host |
| Muertes durante el nivel | En vertical: la calavera arriba y, debajo, una fila por jugador con su personaje y sus números |
| Qué hace cada tecla | No se escribe en la pausa: se dibuja en el fondo de los niveles que la enseñan |
| Versión | Se ve siempre, abajo a la derecha: inicio, sala y juego |
| Cintas | Varias velocidades con el mismo sprite. Saltar desde una conserva su envión: a favor se llega más lejos y en contra, menos |
| Cañones | La velocidad del tiro es de cada nivel: lenta en los primeros, rápida en los últimos. Con más jugadores baja un poco |
| Pausa | Frena todo, también las animaciones |
| Bots | No esperan a que la persona termine un tramo de plataformas para hacerlo ellos |

Tomadas el 2026-12-23, al probar la 1.12.2 con bots hasta el 3-1. Valen para todo el juego y, donde contradicen a una de arriba, mandan estas.

| Tema | Decisión |
|---|---|
| Tamaño de las cajas | Según cuántos la tienen que mover: el ancho crece poco, para que una caja baja no quede larga. Es alta solo donde el nivel necesita que haga de escalera |
| Cuántos faltan | Un solo formato: una cara por cada uno que hace falta, apagada hasta que está y después de su color. Adentro de la pieza donde entra (cajas y ascensores); flotando en botones, dianas, jefes, pelotas y vehículo. Sin números |
| Tiempo que queda | Una barra, igual en el ejemplo y en el juego: puentes, compuertas y el reloj de cada uno |
| Botones | Bajan en proporción a cuántos los pisan. El de la calavera también se hunde |
| Peso de las cajas | Hay dos tipos: las que piden a varios y las que mueve cualquiera. Estas, según su tamaño y cuántos empujan, van más rápido o más lento |
| Alguien debajo del ascensor | Queda encerrado; el ascensor no sube para dejarlo salir |
| Barra de tiempo | No se mueve de su lugar aunque alguien no la vea |
| Ningún nivel se pasa solo | Uno sin ayuda no tiene que poder abrir el portal. Se prueba con `node tools/solo.js` |
| Lámpara alta | Norma general: la lámpara va a una altura que crece con la cantidad de jugadores, para que haga falta una torre |
| Al salir de un nivel | El selector de la sala queda en ese nivel |
| Pisos que caen | Se rompen en pedazos, y los pedazos suben y encajan cuando vuelven |
| Puerta con semillas | Cerrada con un portón de madera que tiene un hueco por semilla. Con la última se abre, con animación y sonido, y queda oscura hasta que llega la lámpara |
| Entrar y salir de la puerta | El tuki se achica girando hacia el medio, y al salir, al revés |
| Rayos | Nunca quedan volando, aunque haya que alargarlos o ponerles un soporte |
| Explicaciones | Cada una, una sola vez en toda la campaña, sin repetir por mundo ni para quien juega con bots. El dibujo tiene que ser igual a lo que se ve en el juego. La del pase de la lámpara se saca: no ayudaba a resolver |
| Bots | Si la persona se ofrece de escalón arriba de una caja, el bot la usa. Con alguien parado encima, se queda quieto |

Tomadas el 2026-12-23 sobre el diseño de niveles, porque los que hay resultan lineales. Donde contradicen a una de arriba, mandan estas.

| Tema | Decisión |
|---|---|
| Qué se busca | Niveles entretenidos, que se quieran repetir, con risa, tensión, dificultad y trabajo en grupo |
| Arruinar a otro sin querer | Se puede, y se busca: que el error de uno le complique el intento a los demás. Con niveles cortos, para que empezar de nuevo no pese |
| Aprender de otros juegos | Por cómo se juegan y lo que cuentan sus autores. Sus archivos no se abren |
| Skill `level-design` | Va antes que `crear-nivel`: sin su ficha completa, el nivel no se hace |
| Pilotos | Tres niveles a prueba, que se juegan con amigos |
| Revisar la campaña | Se revisa con el skill sin esperar a los pilotos, y se cambia, saca o crea a criterio. El resultado, en `docs/revision-niveles.md` |

## Pedidos después de jugar con amigos

- Contador de muertes por jugador: se ve en la sala y en la pausa, nunca mientras se juega. Dura lo que la sala. Si el nivel se reinicia, suma solo quien lo causó.
- Quien no es host ve en la sala su propia medalla y su mejor tiempo del nivel elegido.
- Los pisos finos se bajan con una tecla propia, S si no se cambia.
- Quien reaparece se ve entrar desde el borde de arriba de la pantalla.
- Al reiniciarse el nivel mueren todos en pantalla: primero quien lo causó y después el resto.
- Los enemigos derrotados pegan un salto y caen al vacío.
- El cañón apagado tiene otra silueta, no solo otro color.
- En "Relevo de aire" se ve cuánto aire queda, y los botones del segundo tramo van en el orden de los ventiladores.
- La cámara que avanza acelera de a poco cuando están todos cerca del borde de adelante y vuelve a la normal si alguien se atrasa. "Trasbordo en marcha" va más rápido de base.
- Toda mecánica nueva se explica en el primer nivel que la usa, con un dibujo en el cielo: sin texto, sin cartel y claro, para que no parezca un objeto del nivel.
- El gomoso se queda como estaba; lo que faltaba era explicarlo, y va con un dibujo al principio de "Gomosos y erizos".
- El chico no cuenta para empujar, ni siquiera por uno.
- La caja de color va sin icono: se reconoce solo por el color.
- En "El Rodador" la caja es alta en todas las fases y hay que subirse a un compañero para llegar al jefe.
- Del gancho uno se suelta con Bajar, no con Saltar/Interactuar.
- Achicarse, agrandarse y volver al tamaño normal tienen animación y sonido propios. El traspaso de la lámpara también se anima.

## Derivadas (elegidas por Claude, revisables)

- El servicio público de PeerJS solo presenta a los jugadores; la partida viaja directo entre navegadores.
- `game/servidor/` queda para probar en local y para el modo túnel, que pidió el usuario para pruebas.
- Códigos de sala de 6 caracteres; host e invitados validan todo lo que reciben.
- Para los nombres repetidos no cuentan las mayúsculas. A quien no puso nombre no se lo rechaza: queda como Tuki y un número al azar (ver la línea siguiente).
- El número de quien no puso nombre (pedido por el usuario; la cantidad de cifras la eligió Claude) tiene dos, de 10 a 99: "Tuki47". Entra en los 8 caracteres y no tapa el juego; el host no repite ninguno en la sala. Se sortea en cada entrada, también para el host, y no se guarda.
- El host manda a cada invitado solo lo que cambió desde la última foto, no el estado completo. Si se pierde una, el invitado pide una entera.
- El salto corto vale también con las botas y con otra gravedad, en la misma proporción. No cambia el aleteo, los rebotes, los resortes, los impulsores ni el vehículo.
- Silenciado, el parlante muestra una cruz roja y la barra se ve más clara. Mover la barra vuelve a prender el sonido. Queda guardado en cada navegador.
- En la pausa, Escape primero cierra la Configuración y después sigue la partida.
- El código se escribe en un solo campo, no en seis casillas. Al lado tiene Pegar, que acepta el código con espacios, en minúscula o el link entero. Si lo pegado no es un código de 6, dice Código inválido y no completa nada; con Ctrl+V es igual. Entrar se habilita al completarlo.
- En los saltitos del menú los pesos del 1 al 8 son 34, 21, 13, 8, 5, 3, 2 y 1; con menos jugadores, los últimos de esa serie. Los elegidos saltan a la vez. En la sala, el máximo es la cantidad de jugadores.
- Al tocar Volver o Menú se borra el código. Si falla la conexión queda, para poder corregirlo.
- En la sala, Copiar código y Copiar link van en una misma fila y confirman en el propio botón, sin mover nada. Un clic en el código lo selecciona entero.
- Si se va el host, se cierra la sala. Si queda un solo jugador, se vuelve a la sala de espera.
- Quien entra con la partida empezada también reinicia el nivel, para que se readapte.
- Un personaje con otro encima no puede saltar.
- Tocar un bicho o un tiro, moverse en rojo, quedar en la niebla o agotar el tiempo tiene el mismo efecto que las espinas: reinicia el nivel.
- El enemigo que "de enfrente rebota" se interpretó como pisarlo desde arriba; manteniendo saltar rebota más alto.
- Al que cuelga de la cuerda lo suben sus compañeros caminando hacia el otro lado.
- Los nombres tienen hasta 8 letras, números o signos simples; en fila se alternan en dos alturas y se esconden si hay alguien parado encima.
- Si alguien queda trabado contra una pared, la cámara en movimiento lo espera; si cae a un pozo, vuelve dentro de lo que se ve.
- La pausa es con Escape o el botón, y la puede quitar cualquiera.
- Los números muestran cuántos jugadores faltan, no cuántos hay.
- La descripción de cada nivel se lee en la sala, al elegirlo.
- Los modos sin fin y los duelos son archivos de nivel con `modo`; quedan fuera de la campaña y se repiten hasta volver a la sala. El récord se guarda en cada navegador.
- Las semillas son compartidas y obligatorias para abrir el portal.
- Con control compartido, si varios tienen la misma tecla alcanza con que uno la apriete.
- Con `reaparecer`, cada uno vuelve a su propio punto de control: si fuera del equipo, morir serviría para saltear partes.
- Se reaparece en los niveles 5, 10, 13, 17, 18, 19, 22, 27, 28, 30, 32, 36, 39, 42, 43, del 46 al 49, del 52 al 55, 65, 67, 72, 78, 82, 84, 86, 87, del 88 al 91, 102, 105, 106, 108, 109, 110, 111, 113, 115 y 116. El ascensor del nivel 3 baja siempre; el del 5 queda arriba.
- La cámara compartida se aleja en vez de frenar a los jugadores en el borde, porque hay niveles donde el grupo se separa.
- La pared vuelve al soltar el botón en los niveles 1 y 4.
- El juego se actualiza solo al abrir la página y al crear o entrar a una sala; si host e invitado tienen versiones distintas, no se juntan y se avisa.
- Estilo minimalista: hasta tres tonos por pieza (base, luz arriba, sombra abajo), sin texturas ni contornos negros; fondo de lomas lisas. Los contornos quedan solo en números y nombres dentro del nivel, para leerlos.
- La letra es propia, dibujada en código. Si a un nombre le falta una letra, sale con la del sistema.
- Los mundos son trece, en `levels/orden.json`: Primeros pasos, Caminos, Peligros, En equipo, Poderes, Pelotas y piezas, A saltos, Cada uno lo suyo, Patas para arriba, Sin ayuda (nombre provisorio, para las pruebas individuales), Bajo presión, Mezclas y El último tramo. Hasta nueve niveles por mundo, en una grilla de 3 x 3: las miniaturas se achican según el alto de la ventana para que el botón Empezar entre. El reparto y la dificultad son estimados: hay que ajustarlos jugando.
- El primer nivel de cada mundo está siempre abierto y los demás se abren al ganar el anterior. Sin fin y duelos están siempre abiertos.
- Al volver a la sala después de ganar, se marca el primero sin ganar de ahí en adelante; si no queda ninguno, el primero sin ganar de la campaña.
- Si alguien ya usaba la E para otra cosa, Acción toma la primera libre entre Q, F, R, C y X.
- En el cartel de arriba, la tecla Acción lleva un destello.
- El progreso se guarda en cada navegador: borrar sus datos lo reinicia.
- El primer número con el formato nuevo es 1.1.0. Para no mezclar versiones se sigue comparando una huella interna que no se muestra.
- Los ladrillos solo los rompe la pelota, nunca un personaje ni una caja.
- Volando atados, si uno choca termina para todos, igual que en Entre columnas.
- Las piezas de encastrar son un juego propio de ocho formas de tres y cuatro casillas, del color de cada jugador y con el ojo del tuki.
- En encastrar no se muestra la pieza siguiente: con ocho jugadores llenaría la pantalla.
- Pelotas y piezas reúne Pelota (antes en Poderes), Ladrillos, Una para cada uno y A encastrar, con meta de 4 filas.
- El piso traspasable se baja con Bajar (S): un piso por toque. En "Ida y vuelta" la escalera del principio se cierra al abrir la pared, para que la vuelta siga siendo por otro lado.
- El rayo en zigzag es el mismo de antes, no otra pieza: ahora también va acostado. Sigue siendo rojo, para no confundirlo con el suelo, y tocarlo reinicia.
- El nivel Desde abajo cierra Primeros pasos: era el mundo con lugar más acorde.
- La semilla propia lleva el ojo del tuki, para no confundirla con la común, que es naranja como el primer color.
- El reloj propio no va en el cartel de arriba, solo sobre cada uno. A quien tiene a alguien parado encima se le ve al costado. En los últimos cinco segundos de cualquiera, suena para todos.
- El impulsor es rosa como el hongo: lo rosa lanza. Lleva también a los que van encima, que pueden saltar en pleno vuelo.
- Las zonas livianas son lilas con flechas hacia arriba; las pesadas, grises con flechas hacia abajo. Apagadas muestran el borde punteado, para que se vea qué prende el botón.
- Al cambiar el nombre, lo guardado en cada navegador pasa solo al nuevo: `guardado.ts` es lo único del código que todavía nombra al anterior, y no hay que sacarlo.
- Los relojes del mapa no cambian con la cantidad: con pocos jugadores sobran y el nivel es más fácil. En Un reloj cada uno son 30 segundos y en Semillas en el aire 50; hay que ajustarlos jugando.
- En Por el aire, el que lleva a otro cae al vacío y reaparece: hace falta ese salto para prender el puente.
- La habilidad se ve puesta: botas, guantes, casco o alas. Por eso no va en el cartel de arriba.
- El vehículo retrocede despacio si se sigue frenando ya detenido: sin eso, no se podría volver a tomar carrera.
- Las teclas repartidas son blancas si nadie las aprieta, amarillas si faltan y verdes si funcionan; en amarillo se apagan las caritas de los que no aprietan. Antes de arrancar el vehículo, un número dice cuántos faltan subir.
- En el vehículo solo se muestra el nombre propio: con ocho sentados se taparían.
- La cámara sigue al grupo con el tiempo real: con pocos cuadros por segundo perdía de vista al vehículo.
- Donde hay zona invertida manda la zona: ahí la tecla no hace nada. No se gira con alguien encima.
- Al reaparecer o salir del portal se vuelve a estar derecho.
- En los niveles con gravedad invertida, lo que tiene suelo arriba y no abajo cuelga solo del techo: espinas, resortes, botones e impulsores.
- El objeto que da vuelta es un imán, y es una habilidad más: uno por jugador y se deja con la tecla de interactuar.
- La zona invertida es verde azulada, para distinguirla de la liviana y la pesada.
- La rampa resbalosa tiene tapa de hielo celeste. Quien está frenado por algo hace pie y puede saltar: por eso se sube en cadena. Empujando una caja también se hace pie.
- El vehículo no resbala.
- La gravedad invertida no se combina con cuerda, vuelo, vehículo, sin fin ni duelos: el nivel se rechaza.
- Si uno derecho y uno al revés se encuentran pie con pie en el aire, quedan trabados hasta que uno se corra.
- Los primeros seis niveles de Sin ayuda son Rayos seguidos, Piso que se va, Rebotes, Con cuidado, Quietos y calaveras, y Al derecho y al revés. Van de más a menos margen, medido con bots que aprietan tarde al azar; hay que ajustarlo jugando.
- A Sin ayuda se suman Vuelo rasante, Sin frenar y Elegir antes del rojo. Los dos primeros van ordenados con la misma medida; el tercero cierra el mundo porque junta lo que enseñan Quietos y calaveras y Al derecho y al revés, aunque da más margen para apretar. Con las teclas hasta 6 pasos tarde, el bot termina el 75 %, el 39 % y el 100 % de las veces; Con cuidado, el 67 %. Vuelo rasante y Elegir antes del rojo llevan cámara propia: con la del grupo se ve todo muy chico.
- En esos niveles nada escala con la cantidad ni se reaparece: con más jugadores es más difícil porque hay más gente que puede fallar.
- Al revisar juntos los 35 niveles del primer tramo del mega-pack se buscó si uno solo, con otro quieto, puede abrir el portal. Por eso en Entre dos fuegos la salida de cada túnel abre con todos y en Patear bajo tiros la diana se abre mientras alguien cubre. Todos de cabeza quedó antes de Mudanza por el techo y Romper el techo, que son más largos.
- La física va en píxeles enteros, pero cada cosa se dibuja con su fracción y la de aquello que la lleva: si no, plataformas, cintas, bichos y quien va encima avanzan a tirones.
- Un toque de tecla nunca se pierde, aunque apretar y soltar lleguen juntos por la red: lo segundo espera al paso siguiente.
- En el changelog, la 1.2.0 y la 1.4.0, que nunca se publicaron solas, llevan parte de lo que salió con la 1.3.0 y la 1.5.0. Lo publicado antes de la 1.1.0, que no tenía número, va de la 1.0.0 a la 1.0.3. No se listan los deploys que solo tocaron el README o la publicación.
- A El Rodador lo frena la mitad del equipo con la caja, y lo pisan todos los que quedan. Si sueltan la caja, se despierta: por eso no alcanza con uno solo.
- La pelota lastima a El Muro solo si antes la tocaron dos jugadores distintos; el número sobre la pelota dice cuántos faltan.
- La barra del jefe se vacía de derecha a izquierda. La fase actual va más clara y las que siguen, más oscuras.
- Contra un jefe la cámara muestra la arena entera y queda quieta. Al vencerlo mira la salida unos dos segundos y vuelve con el equipo.
- El efecto del cambio de fase: el jefe tiembla, sale una onda y hay una nubecita donde aparece o se va una pieza. El temblor de la pantalla no se usa si el sistema pide menos movimiento.
- Mientras el brote trae a alguien no se lo puede lanzar ni soltar. Si quien lo sacó cae, se corta.
- En la última fase de El Rodador los bichos caen lejos de donde hay que esperar para sostener la caja.
- Doble Cara, El Tragón y Cargar al dormido conservan los límites de medalla de antes: el bot ahora tarda menos, y nadie pierde una medalla ganada.
- A Doble Cara le tienen que caer todos, al menos uno por cara, con menos de 1 segundo entre el primero y el último. Los ojos de una cara se cierran cuando ya recibió. Los costados matan siempre, salvo mientras le duele un golpe.
- En la fase 2 de Doble Cara, entre un rayo y otro hay un tramo libre de 5 segundos para pegarle; en la 3, los rayos cruzados cambian de lado y siempre avisan 1,4 segundos antes.
- Las vidas del equipo se ven arriba como corazones, uno por vida y sin texto. Vencido El Tragón ya no se gastan.
- El Tragón aguanta 2 golpes en la última fase: una ronda completa de dientes cada uno. Después del primero le vuelven a salir.
- En la fase 3 de El Tragón, la lengua sale después de cada diente roto y se queda afuera al vencerlo: quien rompe siempre tiene cómo volver. Si cae al pozo, gasta una vida y reaparece, y el casco vuelve a su lugar.
- La caja de El Tragón vuelve sola a su lugar si toca la boca cerrada o queda contra la pared de enfrente.
- Medallas: disco de bronce, rombo de plata y estrella de oro, para distinguirlas también por la forma. El mejor tiempo se lee al pasar por el nivel en el selector.
- La pausa al ganar pasa de 1,5 a 3 segundos, para leer el tiempo y la medalla. Al perder sigue igual.
- Con límite de tiempo, el bronce es terminar y la plata queda a mitad de camino entre el oro y ese límite.
- El Muro con 8 usa para las medallas el tiempo del bot con 5: con 8 tuvo suerte.
- Si en un duelo empatan todos, no cuenta como ganado para los logros. Lo caminado en un intento perdido sí suma. El aviso de un logro no lleva sonido.
- El ojo del bot es un visor oscuro, de esquinas redondeadas, con una luz que mira para adelante; al caer se le ve una cruz y dormido, una raya. La bolita de la antena lleva el color puro.
- Si una persona elige el color de un bot, se lo queda y el bot toma otro. Con la sala llena, se los cambian.
- Lo que se abre por tener bots es solo mientras estén: al sacar al último se cierra. Lo ganado con bots tampoco queda abierto ni abre el que sigue si faltan los de antes: vale recién cuando se llega a ese nivel sin saltear ninguno. La tuerca se ve igual. El selector vuelve al que estaba marcado, si todavía se puede.
- Al ganar con bots se pasa al próximo que saben jugar; si no hay más, a la sala.
- Un bot deja su papel cuando la persona lleva un tercio de segundo haciéndolo, para no cambiar por un roce.
- Con un personaje para todos, el bot avanza solo hasta el primer obstáculo, y nada más si le tocó la tecla de avanzar.
- Los bots no tocan una caja hasta que la empuja una persona, salvo la de su color, que empujan cuando alguna ya anda cerca. Con dos botones, van al que la persona no eligió.
- En "Ascensor" los bots esperan a que salga una persona; si ella se queda y baja sola, vuelven, porque el ascensor pide a todos. En "Plataforma con botón" aprietan solo si la plataforma lleva a alguien.
- En "Una para cada uno" patean de a cuatro como mucho, y nunca contra una persona parada en el camino.
- En "El imán" los bots no agarran el imán: lo lleva una persona. En "Cañones" va un bot a apagar el último solo si las personas se quedan quietas tres segundos arriba de la pared.
- Con las semillas altas los bots siguen lo decidido para las escaleras: hacen de escalón cuando una persona salta abajo y no llega, y se suben cuando ella espera quieta. Las de su color las juntan entre ellos, recién cuando una persona llegó hasta ahí; con un solo bot, espera al lado a que ella le haga de escalón.
- En "Gomosos y erizos", "Todo junto" y "Desde abajo" pasan de a uno, después de una persona.
- "Un tuki en cuadro" y "La cámara no frena" quedaron sin bots por ahora: la cámara no perdona una pausa, y con varios se quedaban atrás.
- "Cuesta arriba" quedó sin bots por ahora: en el hielo se traban con las personas y se ganaba poco más de la mitad de las veces.
- La escalera de bots usa uno para una pared de tres casillas, cuatro para una de cuatro y seis para una de cinco. En los niveles con bots que hay hasta ahora solo hace falta uno; el resto queda listo para los que se sumen.
- Expulsar no impide volver a entrar con el código.
- La medalla "Práctica" es una tuerca. Se guarda aparte de lo ganado sin bots, y por eso no toca logros, medallas ni tiempos.
- Los tukis parpadean y los robots no. El párpado baja desde arriba hasta la curva del dormido y vuelve a subir, en 0,3 segundos; cada tuki sortea su tiempo, entre 4 y 10 segundos en los niveles y entre 20 y 60 en el inicio y la sala, donde tiene que ser algo raro.
- En el juego parpadea quien no camina ni salta, aunque lo lleve una plataforma o quien tiene abajo. En el menú, solo la fila de la sala y del inicio, nunca en pleno salto.
- "Trasbordo en marcha" avanza a 1 casilla por segundo: a 1,05 los bots ya no llegaban con 8 jugadores.
- El aire que queda es una barra y no un número: los botones duran menos de un segundo y la cuenta diría siempre "1".
- Al perder, la cámara se queda donde estaba, para que se vea quién murió.
- Con un personaje compartido, Bajar no se reparte: ningún nivel así tiene pisos finos.
- Escaleras que crecen (1.12.1): 2 casillas con 2 o 3 jugadores, 3 con 4 a 6 y 4 con 7 u 8, lo más alto que se alcanza con n - 1 de escalera. Es el dato `crece` del nivel. Si los demás también tienen que pasar, quien sube les abre. La miniatura muestra la altura de 2. "Por turnos" quedó sin crecer: los bots no lo resolvían.
- El borde de la cámara deja 24 casillas de punta a punta, el borde mismo de la pantalla (eran 22,5 hasta la 1.15), frena solo a quien queda en la punta y afloja a los 5 segundos si la otra no se acerca. Un salto con envión siempre termina. Avisaba con un brillo ámbar; se sacó el 2026-12-25.
- Se sigue alejando en 23 niveles, con `"camara": "grupo"`. No puede llegar a un tercio de la campaña: lo cuida una prueba.
- Contra la cinta rápida no se avanza. El envión se pierde con suelo, pared o compañero; el impulsor, el resorte y el vuelo mandan sobre él, y cajas, bichos y pelotas no lo tienen.
- Los tiros van hasta 15 % más lentos con 8 jugadores, y su velocidad nunca baja a lo largo de la campaña. A oscuras brillan.
- En "Cintas" el botón que sostiene el puente está en el camino, para que al pasar se vea el puente.
- El lugar de Agregar bot desaparece con 8 en la sala. Menú no pide confirmación: si lo toca el host, se cierra la sala.
- Ping: bueno hasta 80 ms y regular hasta 160. El host ve "host".
- La lámpara se lleva adelante, y atrás si se tiene un escudo.
- "Con cuidado", "Rayos seguidos", "Quietos y calaveras" y "Al derecho y al revés" conservan los límites de medalla de antes: los bots ahora cruzan en fila, y el oro con muchos habría quedado casi imposible.
- Los jefes, "A encastrar" y la oscuridad no llevan dibujo en el cielo: el jefe muestra lo suyo al pelear y a oscuras no se vería.
- Las dos fuerzas de "Un tuki por el techo", la tecla y la gravedad baja, se explican en el pasillo de abajo, que es donde hacen falta.
- Al vencer a un jefe, sus cajas desaparecen: la alta dejaba al último sin nadie que lo ayudara.
- Una habilidad que queda arriba de una compuerta cerrada vuelve a su lugar, y en "El imán" el botón del techo quedó más ancho.
- Un puente o un piso no aparece encima de una pelota, igual que con los tukis; si algo la encierra, sale por el lado más cercano.
- Quien camina sobre los que empujan sube solo los dos píxeles que le faltan para pasar a la caja.
- Las cajas miden de 1 a 2 casillas de ancho, siempre al medio de su lugar en el mapa. Las que tapan un pozo no cambian de tamaño (`entera`).
- La caja de "El Rodador" y la de "Mudanza por el techo" siguen altas: sin eso no se llega al jefe ni a las flechas del techo.
- Los rayos de "Desde abajo" y "Todo junto" ahora bajan del cielo. Los de "Vuelo rasante" y "Doble cara" conservan su lugar y se agarran con un caño del techo o del suelo.
- Con más de 12 semillas los huecos no entran en el portón: va una barra.
- El puntaje de los duelos sigue siendo un número.
- Lámpara alta en 1.12.4: "Cruce largo" (pasó del pozo a piso firme), "Gomosos y erizos", "Escudo", "Ladrillos", "Una para cada uno", "Con alas" y "Cada uno a su puesto". En "La caja sirve dos veces" subió una casilla: se agarraba saltando desde la caja.
- Botón para todos antes del portal en 1.12.4, porque ahí la lámpara alta no frena a uno solo: "Aleteo", "Botas y guantes", "El imán", "Todos de cabeza" y "El aire es gratis". Los niveles de "Sin ayuda" quedan como estaban.
- Del portal se sale con Bajar (S), y se entra con Saltar. Reemplaza a "adentro sale" con la misma tecla.
- Botones y cajas: la caja se usa cuando tienen que pasar todos sin dejar a nadie atrás; un botón no es de jugador o de caja porque sí.
- Todos los botones se pueden pisar: no hay más botones solo de caja. En los niveles donde así la caja sobraba, el botón pasó a mantenerse apretado o quedó en el fondo de un pozo.
- "Desde abajo": el rayo de la subida llega hasta el piso, no a la primera plataforma, y el dibujo de Bajar va hacia el medio de la meseta.
- Las puertas violetas de los dibujos miden lo mismo de ancho que las reales.
- Revisión de la campaña: se fueron "La caja sirve dos veces", "Dormidos en la cinta", "Colgados en rojo", "Cada tamaño por su lado" y "Todo junto"; se acortaron siete, que repetían la misma sala; y entraron "Piso prestado", "Arriba de la balsa", "Al mismo paso" y "Con la caja a cuestas". "Poderes" queda con ocho.
- "Al mismo paso" y "Con la caja a cuestas" llevan la lámpara baja: atado, o con una caja que pide a todos, uno solo no llega. En "Arriba de la balsa" va alta y sin `crece`, porque el piso se mueve: alcanza con subirse a uno.
- Los pilotos van en un mundo propio, "Pilotos", siempre abierto, sin logros ni medallas y sin bots en la sala por ahora. En "Sostener en el aire" abajo hay un pozo y no espinas: caerse se perdona, y lo que reinicia es soplar de más. En "Lámpara caliente" quien cae a la vuelta reaparece del otro lado, con la lámpara si la llevaba.
- Quien sostiene un botón no cuenta para el borde de la cámara: los demás pueden seguir sin él. Si tiran las dos puntas a la vez, el borde también afloja.
- Los niveles tienen que hacer planificar: no alcanza con ir para adelante, mover cosas y terminar. Es lo primero que pide el skill `level-design`.
- Una idea por nivel: si aparecen varias, van en más niveles y no todas juntas en unos pocos. Se pueden reordenar los mundos, siempre que sea divertido.
- "Para pensar": ocho salas de una pantalla, en un mundo aparte como "Pilotos". Primero las juega el usuario; si van por buen camino se sigue con el resto, según `docs/revision-niveles.md`.
- En esas salas se puede quedar trabado: es la primera idea que falla. Son cortas y se reinicia.
- En "Puente agrietado" se puede cruzar también sin escudo, saltando de cabeza en cabeza. Queda: hay que entender el problema igual.
- Los mundos se rehacen sin esperar a que se jueguen las salas: lo pidió el usuario. Las ocho pasan a la campaña, cada una en su mundo, y "Para pensar" no queda como mundo aparte.
- "Primeros pasos" se parte en dos: el que sigue es "Cajas y botones", con su logro.
- Los mundos se rehicieron por partes, con un agente por mundo, y se publican juntos en la 1.13.0: lo pidió el usuario. De 117 niveles salieron 32 y entraron 39. Qué quedó en cada mundo, qué mirar con personas y las ideas que sobraron, en `docs/revision-niveles.md`.
- Los niveles rehechos conservan archivo y nombre si la mecánica es la misma: las medallas ganadas no se pierden, pero los tiempos de medalla son nuevos.
- "Un tuki por el techo", "Un tuki en cuadro" y "Carro en la luna" no tienen mucho que planificar. Quedan por la tensión, a revisar jugando.
- "Un lado cada uno" salió por largo (hasta 158 segundos con 8). Su idea sigue en "La pelota vuelve".
- Alguien chico puede agarrar con Acción parado en el piso: antes el agarre chocaba con el suelo. Era un error.
- En la 1.13.0 los bots de la sala saben 77 de los 124 niveles. Faltan "Sin ayuda", "Mezclas" y "El último tramo" enteros, casi todo "Pelotas y piezas" y algunos sueltos. Con muchas personas y bots a la vez hay mezclas que no siempre salen: están anotadas en `MEZCLAS`, en `tests/reglas/bots.ts`.
- El tiempo de un botón corre desde que se aprieta, no desde que se suelta: puentes, paredes y ventiladores.
- Las cajas cuentan para la carga de los ascensores. "Un solo viaje" pide a todos y la caja.
- Quien muere o reaparece pierde la lámpara, y vuelve a su lugar original. Reemplaza lo dicho para "Lámpara caliente", donde se la quedaba.
- El fantasma tiene que ser una amenaza: va a 0,85 píxeles por paso, contra 0,53 de antes.
- Los bichos que suelta un jefe lastiman desde que están en el aire.
- Los niveles tienen que cambiar físicamente con la cantidad de jugadores, no solo en cuántos empujan una caja. Se empezó por los mundos hasta "Peligros", que es lo que jugó el usuario; falta el resto.
- En la 1.13.1 los bots de la sala saben 95 de los 124 niveles: se suman "Mezclas" y "El último tramo" enteros. Faltan "Sin ayuda", siete de "Pelotas y piezas", los pilotos y algunos sueltos. Donde siete u ocho a la vez no salen siempre, está anotado en `MEZCLAS`, en `tests/reglas/bots.ts`: "Atados y empujados" anda hasta con seis.
- Al cambiar de fase un jefe, quien vuelve al inicio espera si hay otro ahí, y entra cuando se corre.
- "Una sola caja" queda igual para todos: con un botón de dos y la caja en el pozo, a tres no les alcanzan las manos.

### Versión 1.14.0

- Morir y volver en un banderín no es una mecánica: hay logros que piden no morir. Ningún nivel puede necesitarlo y tampoco tiene que servir de atajo. Se rehicieron "Un banderín de cada lado" y "El casco no cruza" (ahora con la lámpara bajo el vidrio), y "Lanzar en pleno vuelo" tiene un pozo con fondo y escalera.
- El escudo se suelta con Bajar, como los demás objetos. El casco rompe también desde abajo.
- La pelota que se cae vuelve desde el cielo, igual que los jugadores.
- En los niveles oscuros se ve una luz chica en cada compañero, a revisar jugando. La luz entera se descartó: con más gente se vería casi todo y "Techo a ciegas", donde uno ve lo que el otro no, dejaría de tener sentido.
- "El Muro" muestra los pases con un anillo alrededor de la pelota y no con caras: es la excepción a "caras y barras en vez de números", porque las caras parecían jugadores.
- La barra de tiempo de cada uno queda detrás de quien tenga encima.
- El hielo queda en un solo nivel, "Hagan pie". "Cuesta arriba" usa rampas firmes: ahí con caja se subía y sin caja no, y no se entendía por qué.
- "Doble Cara" es más difícil: flota desde la primera fase, pide más golpes, da menos tiempo y sus púas matan también a quien les cae de arriba.
- En los niveles con reloj hace falta agarrar alguno. "Un reloj cada uno" arranca en 26 segundos y suma relojes después de la pared y más allá de la lámpara; con siete u ocho y bots no siempre alcanza, porque además hay que sostener el vidrio: está anotado en `MEZCLAS`; "¿Quién agarra el reloj?" pasa a tiempo de todos y arranca en 25.
- "Largo o corto" queda en un solo cruce con una isla: se corta el aire para que uno caiga en la lámpara y se deja prendido para llegar a la otra orilla.
- Cruzar flotando pie con pie se tapa con topes en "Al derecho y al revés" y "Elegir antes del rojo". Puede ser la idea de un nivel propio; todavía no está hecho.
- **Con n jugadores no se gana con n - 1.** Vale para todos los niveles: si uno se queda quieto en el inicio, los demás no tienen que poder abrir el portal. Reemplaza a la excepción de "Sin ayuda", que ahora también pide a todos. Se mira con `node tools/sin-uno.js` y `node tools/uno-menos.js`.
- Cómo se logra: "salir juntos" (una caja en un túnel o un ascensor en un hoyo que no anda si falta alguien) en los pasillos, y el vidrio de la lámpara en las salas: unos lo sostienen con su botón mientras otro la busca.
- El botón del vidrio cuenta personas: ni una caja ni estar grande reemplazan a nadie. Nunca queda bajo el punto de partida: ahí va en una repisa.
- En los niveles con un personaje para todos, una tecla de varios anda solo si la aprietan todos los que la tienen. Antes alcanzaba con uno. Reemplaza lo dicho arriba.
- El 1-3 ("Un botón de un solo lado") se fue: se resolvía con algo que parecía un error y no volvía a aparecer. Entró "Que nadie salte".
- 1-4: la plataforma con tiempo no se estira por volver a pisar un botón que ya está corriendo.
- 1-6: la lámpara va al medio de la plataforma, que baja hasta el piso del inicio.
- 1-7: botones chicos, para que no se puedan pisar dos a la vez.
- 5-5 y 8-6 se rehicieron. 8-6 pide semillas a cada uno, no una sola más para los últimos.
- La barra de tiempo de cada uno tiene un máximo: un reloj no la hace crecer más allá.
- Se reaparece en orden al azar, y las teclas repartidas también son al azar, sin repetir siempre lo mismo.
- Una caja empujada a un pozo conserva el envión.
- Agregar o sacar un bot no cambia el nivel elegido en la sala.
- Quien entra por un link sin haber jugado nunca elige primero su nombre. Quien entra con un nivel empezado mira hasta el próximo nivel o hasta que se reinicie.
- Las medallas nunca se pisaban: ganar con bots no baja la que ya estaba. Lo que confundía era el cartel del final.
- La referencia de otros cooperativos quedó en `docs/referencia-coop.md`, con palabras y formato propios: ideas y tipos de sala.
- La cámara de sala admite hasta 50 casillas de ancho (antes 40): con el vidrio al final, seis salas crecieron y tienen que seguir viéndose enteras.
- Cambia la regla de niveles 100 % propios: puede haber niveles con el mismo diseño que los de PICO PARK 1 y 2. Código, arte, música y textos siguen siendo propios.
- **Para más adelante, sin hacer:** un botón aparte dentro de la sala que abra los mundos de PICO PARK y los de PICO PARK 2, con el diseño de sus niveles copiado literal. Es solo para probar mecánicas y no cuenta para la campaña. Material: `docs/referencia-coop.md` y las capturas de `referencia-local/`.
- Las capturas de los videos se guardan en `referencia-local/`, fuera de git: el repositorio es público y son imágenes de otro juego.

### Plan de la 1.14 a la 1.17

Tomadas el 2026-12-24, sin hacer todavía. Donde contradicen a una de arriba, valen estas. Las propuestas y lo que falta definir están en `ROADMAP.md`.

- **1.14:** primero se arregla lo que salga de probar la 1.14.0. La última subversión recrea los niveles de PICO PARK, solo los del primer juego.
- En la sala, a la derecha de los mundos, un selector elige qué mundos se ven: los originales, los de PICO PARK o los de PICO PARK 2. Reemplaza al botón aparte. Lo que no está recreado se muestra igual, como no disponible, y tiene que entenderse que todavía no existe, no que se desbloquea. La meta es hacerlos todos.
- **1.15, comunicación:** puntero propio dentro del juego; un clic hace una onda del color del personaje, para señalar; el mundo se elige también tocando los círculos; y una rueda de gestos y textos. El movimiento sigue siendo solo con teclado.
- **1.16, personalización:** bastantes logros nuevos, sobre todo individuales, como entregar la lámpara uno mismo 100 veces. Dan recompensas cosméticas: lentes, gorros y tipos de piel.
- Los tipos de piel son acabados, como metálico o mate, y respetan el color de cada uno. No hay colores nuevos.
- Los gestos y los textos de la rueda se desbloquean; no se compra nada. Cuáles vienen bloqueados se decide con la rueda ya hecha.
- **1.17, editor de niveles:** los jugadores van a poder hacer niveles desde el navegador. Reemplaza a "sin editor". Está solo anotado: se analiza más adelante.

### Observaciones de la 1.14.0, probada hasta 6-1

Del 2026-12-24. Son pistas para todo el juego, no solo para el nivel donde se vieron.

- **Que hagan falta todos se nota en la resolución**, no en un botón para varios pegado al final. Reemplaza al vidrio con "todos menos uno" y al ascensor o la caja "para todos" como forma por defecto de cumplir la regla de n - 1.
- **Niveles largos con varias mecánicas simples**, en vez de uno corto por mecánica. Los siguientes combinan esas mecánicas y suben la dificultad. Reemplaza a "una idea por nivel" y a la sala de una pantalla como primera opción.
- El primer nivel hecho así es "Mitad y mitad", en "Pilotos". Extenderlo a la campaña está sin decidir.
- Los banderines van solo en niveles largos: ni al principio, ni después del último obstáculo.
- El vidrio de la lámpara es sólido, hueco por abajo, y no desaparece al agarrarla.
- El ancho de un botón sale solo de cuántos lo pisan. Dos que mueven cosas distintas van separados.
- Un cartel enseña solo lo que se usa en ese nivel. Donde va Acción se muestra la tecla puesta.
- Ventiladores: los que hacen falta y contra una pared, no en el aire. Botones sobre plataformas que caen, tampoco.
- Pinchos: una sola fila, con piso abajo.
- Ganar con bots muestra solo la medalla de bot.
- Los bots no se quedan quietos si no hace falta.
- 5-9: gravedad normal, porque la baja no cambiaba nada.
- Teclas de fábrica: A, D, W para saltar, E para Acción y S para bajar. Quien ya cambió las suyas las conserva.

### "Clásicos": los niveles de PICO PARK

Del 2026-12-25.

- Selector de colección a la derecha de los mundos: TukiPark, "Clásicos" y "Clásicos 2". Los dos últimos nombres reemplazan a la marca ajena.
- Todos sus niveles están abiertos. Por ahora, sin medallas ni logros.
- Lo que falta se ve apagado, con una valla de obra y "Próximamente". Un mundo se publica aunque los demás no estén.
- Con uno menos, acá manda el parecido con el original. La regla de TukiPark sigue igual en el resto.
- Los bots los juegan desde el primer mundo, sobre todo para poder probarlos.
- La referencia principal es de dos jugadores. Lo que se copió y lo que se supuso está en `docs/clasicos/`; el usuario los juega, dice qué cree que cambia y se compara.
- En 2-2 y 2-4, el piso que se desarma no vuelve. En los demás niveles sigue volviendo.
- En 2-4, el resorte también lanza cajas. Queda como pieza para niveles propios.
- En 2-3, la soga cambia según cuántos juegan: larga con 2 y más corta con más.
- Después de probar el mundo 2: quien cuelga de la soga se balancea y se mueve parejo, no a tirones ni duro. Por ahora, solo en 2-1 y 2-3.
- Con la soga tirante, tirar para el costado también va parejo, y nadie queda trabado en la esquina de un bloque ni de otro personaje.
- La soga es elástica: al tirarse alguien se estira, sube y baja hasta estabilizarse. Si se tiran más de los que sostienen, los arrastran y caen todos. Con la misma cantidad o menos, desde el 2026-12-25 el peso también los corre, de a poco.
- La soga se dibuja delante del portal.
- El piso que cae y no vuelve tiene otro dibujo que el que vuelve: piedra gris partida en vez de madera.
- El borde de la pantalla frena sin brillo amarillo, en todos los niveles.
- En 2-4, el portal va separado del ascensor.
- En 1-1, el primer pozo es un poco más grande y no cambia con la cantidad. El segundo se pasa con una escalera entre todos, crece con los jugadores, y el botón extiende la plataforma de a poco.
- Quedan los dos puentes, el que aparece y el que se extiende: en los niveles propios se puede usar cualquiera.
- Qué cambia con más jugadores sale de un video de seis y de otro de cuatro, que el usuario pasó después: está en `docs/escalado.md`, para no volver a verlos.
- Orden: mundo 1, el usuario lo prueba, rehacer "Primeros pasos" con lo aprendido, y después los demás mundos.
- "Mitad y mitad" le gustó: lo que "ve bien" es ese nivel, no la versión entera.
- En "Clásicos" no se salta con una persona ni con una caja en la cabeza, y arriba de otro que camina se va más rápido, pero no el doble. Si pasan a los demás niveles se ve al revisar los originales.
- En 2-4 las cajas cuentan en el ascensor: con 2 jugadores, dos lugares son para ellas, y cambia según cuántos juegan.
- Los bots se adaptan a la persona: si ella sube, el bot baja, y al revés. Si alguien se adelanta y no se puede seguir, no arman la torre.
- Tirar de varios con la soga la estira, y cada salto devuelve un poco para atrás.
- Quien cae al vacío vuelve a caer del cielo en la última plataforma desde donde saltó, y nadie más pierde. Se resuelve por código, sin puntos de control: el juego recuerda el último suelo firme de cada uno.
- En 1-4, la pared que va y viene es más rápida y los ascensores, más lentos.
- En 2-2, los cubos como en el original: tres con 2 jugadores y uno solo, el de la lámpara, desde 3.
- El motor es el mismo para "Clásicos", "Clásicos 2" y los originales. Primero se replica todo "Clásicos" y gran parte de "Clásicos 2"; recién ahí se revisan los originales, en mecánicas, bots y diseño. Hasta entonces no se tocan, y lo que haya que llevarles se anota en `ROADMAP.md`.
- La 1.14.2 se publica con los dos primeros mundos de "Clásicos". Sigue el mundo 3.
- La 1.14.3 se publica con los mundos 3, 4 y 5, las correcciones de los cinco y siete niveles ajustados al video de cuatro. Va antes de que el usuario los vuelva a probar: lo pidió así.

### "Clásicos": mundos 3, 4 y 5 y primera ronda de correcciones

Del 2026-12-25. Lo que se supuso está en `docs/clasicos/mundo-N.md`.

- Los personajes tienen la cabeza más cuadrada en todo el juego, para que se vea dónde termina cada uno.
- Con 4 jugadores, 1-1, 1-3, 2-4, 3-1, 3-4, 4-1 y 4-3 siguen el video de cuatro. Las dos diferencias que quedan están en `docs/escalado.md`.
- Morir sin banderín, por púas o un bicho, reinicia el nivel para todos, y la muerte suma solo a quien los tocó. Si el personaje es de todos, suma a todos.
- Quien vuelve cayendo del cielo no se mueve de costado hasta hacer pie.
- 1-1: la distancia se mide con la escalera corrida, con unos 8 píxeles de margen para que una persona pueda hacerlo. Con 5 o más, una escalera de uno menos corrida a la perfección todavía podría llegar.
- 2-3: con 2 o 3 hay que tirarse desde la cabeza de otro. Dejarse caer o saltar desde el piso no alcanza.
- 2-4: el ascensor muestra lugares iguales, sin separar los de personas y los de cajas.
- El botón que suma tiempo es una sola pieza y los segundos son un dato de cada nivel. Todos miden lo mismo, uno por casilla.
- 3-1: la cámara no muestra todo el nivel y se arranca repartidos a los dos lados del centro. El cartel de arriba no cuenta las semillas: alcanza con el portal, que con más de 25 se llena de abajo hacia arriba.
- 3-2: cada uno arranca en un lugar distinto, con un botón propio al lado. La fuerza de un hongo se puede elegir en cada nivel.
- 3-3: va sin lámpara. Los dos cubos del medio están un segundo sí y uno no.
- 4-1: en vez de paraguas, un escudo acostado sobre la cabeza.
- 4-2: la pantalla no sigue a nadie, pasan las paredes, y al llegar a la puerta todo frena. Sin piso. Tocar lo rojo reinicia para todos. La caja, una vez empujada, cae y desaparece.
- 4-3: cada uno frena su cuenta, con la suma a la vista, y sale a la izquierda de su botón. En rojo solo quien falló o no llegó; todos, si apretaron todos y no entra la suma. Al fallar vuelven de un salto. Los bots afinan con cada ronda.
- 4-4: los cambiadores de tamaño son botones "−" y "+", de un solo jugador cada uno, y se usan los dos a la vez.
- 4-3: el reloj no puede quedar en 00,00. Lo mínimo es 00,01, y llegar a cero es no llegar.
- 4-2: la puerta va sobre un islote flotante, una pieza nueva que es solo adorno.
- 1-3: el botón de arriba mide lo mismo que los de abajo.
- 2-1 y 2-3: nadie puede sostener a otro quieto. El peso lo corre de a poco, según cuántos tenga colgando.
- Quien cae al vacío con la lámpara vuelve sin ella: no sirve tirarse todos a agarrarla.
- Los personajes llevan más detalle y sombreado que el resto de las piezas, para que no queden planos: más de tres tonos, sin contornos ni texturas.
- Donde el personaje cambia de dueño con cada salto, el apodo se ve solo cuando lo maneja una persona.
- 5-1 y 5-3: una tecla de varios anda solo si la aprietan todos.
- 5-2 y 5-4: el personaje pasa al siguiente en cada salto; en el piso se recarga y sigue quien lo tenía. No va nada en el cartel de arriba: no se comparte el salto, cambia el dueño.

### "Clásicos": mundos 6, 7 y 8

Del 2026-12-25. Lo que se supuso está en `docs/clasicos/mundo-N.md`. Las que siguen incluyen dos rondas de correcciones, después de jugarlos.

- 6-1: las cajas pesan, y no se acomodan solas: la caída la calculan los jugadores.
- 6-2: tablas más grandes, de ancho y de alto, y cámara que avanza sola, para que haya apuro.
- 6-3: si uno viene cayendo y otro le salta de abajo, manda el de arriba.
- 6-3: si uno muere, los demás siguen jugando mientras reaparece.
- 6-1: las cajas también se mueven en el aire.
- 6-2: el tramo final es más largo, para que haya que empujar los bloques de verdad.
- 7-1: el ruido se acumula. Moverse suma y quedarse quieto lo baja; primero se pone rojo, como aviso, y si siguen se despierta.
- 7-1: cuenta la suma del ruido de todos, no el del que más hace.
- 7-2: moverse en rojo reinicia el nivel, y la muerte le suma solo a quien se movió.
- 7-4: vaciar la barra reinicia el nivel.
- Personajes lisos, con un poco de sombra y nada más, y el bicho dormido más simple.
- 7-2: con la roja mata cualquier movimiento, también el que no se busca: un rebote, una caída, una plataforma o una caja que lleva.
- 7-3: el fantasma es rápido, para que haya que reaccionar si nadie lo mira. El enemigo es un gomoso, que hace rebotar, y no un bicho que muere. La salida va centrada en su plataforma.
- 7-4: la barra se mueve de forma continua, y los bots no gastan hasta que se mueve una persona.
- 7-1: menos tolerancia. Si se despierta, ataca tan rápido que no se lo esquiva: solo se salva quien ya estaba junto al portal y entra. La cámara va sobre los personajes, sin alejarse.
- 7-2: los gomosos rebotan más.
- 7-3: el fantasma arranca apagado unos momentos, y después se mueve salvo que lo miren.
- 7-4: cada uno que se mueve resta por su cuenta de la barra: dos a la vez, el doble. Una torre cuenta como uno. Reemplaza a "baja siempre igual".
- 7-4: dos enemigos que chocan se dan vuelta, como contra una pared.
- 8-1 y 8-3 con 5 a 8: por tandas de cuatro. Primero unos cuatro, después los otros y vuelta a empezar.
- Mundo 8: si la pila tapa una entrada, o si se pierden las cuatro pelotas, el nivel se reinicia. Cada pelota que toca el piso se pierde.
- Mundo 8: el ladrillo con "!" acelera las pelotas.
- Al probar 8-2 y 8-4: la pelota sale para el lado del que se le pega, más rápido cuanto más fuerte, y nunca deja de poder tocarse. Al dar en el piso tiene su animación.
- Mundo 8: cada uno de los primeros cuatro sale justo debajo de una pelota. Del quinto en adelante, repartidos.
- Los personajes lisos reemplazan a "llevan más detalle y sombreado que el resto de las piezas", de la 1.14.4.
- La 1.14.5 se publica con los mundos 6, 7 y 8 juntos y las últimas correcciones del 6 y del 7, sin que el usuario las vuelva a probar: lo pidió así.

### Publicación

- Las pruebas corren en GitHub repartidas en 8 partes a la vez, porque en fila ya tardaban diez minutos. Son las mismas, y si falla una no se publica.

### Roadmap (2026-12-25)

- Hay un panel con el roadmap al lado de cada chat de TukiPark, que vuelve con `/roadmap`. Es un espejo de `ROADMAP.md`: en la vista general van solo resúmenes, y cada etapa se abre en otra vista para editarla.
- Cada chat recibe solo lo que está en curso y lo que sigue.
- Los chats pueden cambiar todo lo que no esté cerrado.

### Trabajo en paralelo (2026-12-25)

- Hasta cuatro frentes a la vez, y uno solo en el motor. Un orquestador da vía libre o bloquea según los archivos: `tools/frentes.js` y el skill `orquestar`.
- La suite completa va de a una en la PC. Un solo integrador junta los frentes y toca versión, changelog, decisiones, huellas y tiempos.
- Se iba a activar al terminar los mundos 6, 7 y 8, para no frenarlos a mitad de camino. El usuario lo activó antes, el 2026-12-25: sus copias no tienen el bloqueo, así que siguen igual.
- Orden: las piezas de los mundos 9 a 12 antes que sus niveles; los cosméticos, después de la rueda de gestos; los bots que faltan en la campaña, junto con la revisión de los originales.

### Rueda de gestos y textos, 1.15 (2026-12-25)

Pedido del usuario. Reemplaza a "se elige con las teclas de movimiento" y a los ocho lugares de la propuesta.

- Se abre con Tab, reasignable. Mientras está abierta el personaje se sigue moviendo con el teclado, y se elige con el mouse. Tiene efecto al abrir y al cerrar.
- Es un círculo partido al medio: a la izquierda los emotes, a la derecha los textos. Cada mitad cambia la rueda por la de sus opciones.
- Emotes: 😂 😛 🙄 😡 🥱 😢 👍 🙏 💅 💀 👌 🔥 🥀 ❤️ 🤌. Abren un globo sobre el personaje, y con los principales el personaje además hace el gesto, como llorar o enojarse.
- Los textos son ocho, básicos, elegidos por Claude: "¡Vamos!", "¡Esperen!", "¿Listos?", "¡Ahora!", "¡Vengan!", "¡Ayuda!", "¡Bien!" y "¡Perdón!".
- Tienen que ser rápidos y poco invasivos.

Segunda versión, después de probarla. Donde difiere, reemplaza a lo de arriba:

- La rueda está mientras se mantiene Tab. Pasar el mouse por una mitad abre la de emotes o la de textos, y al soltar sale lo que haya debajo. El clic no hace nada en la rueda. El centro no vuelve a la principal: para eso se suelta Tab y se aprieta de nuevo.
- Los personajes no rotan, no posan, no cambian de tamaño ni largan efectos: solo cambia el ojo y lo indispensable, como la lágrima. También hacen gesto lengua y ojos para arriba.
- Textos: "¡Perdón!", "¡Bien!", "¡Gracias!", "¡Ayuda!", "¡Saltá!", "Pedilo", "Nashe" y una cuenta en cuatro globos, "3", "2", "1", "¡Vamos!".
- La onda del clic es más traslúcida, sin sonido y se puede repetir muy rápido: el chiste es que moleste.
- Silenciar los gestos de otro, solo desde la sala. Ahí también hay un botón de Configuración.
- Modo oscuro en Configuración: el fondo pasa a ser de noche.
- Robots con la chapa más oscura y esquinas recortadas. Las de arriba del jugador se recortan igual: reemplaza a la cabeza cuadrada de la 1.14.3.

### Tercera ronda de "Clásicos" y límite de cámara, 1.15 (2026-12-26)

- El límite de la cámara es el borde de la pantalla, 24 casillas, en la campaña y en "Clásicos".
- Con un personaje para todos, las teclas se reparten al azar sin combinaciones prohibidas, y de nuevo cada vez que vuelve.
- Las cajas también se empujan cayendo.
- 8-3 va más rápido; 8-4 queda igual. La lámpara de 8-2 y 8-4 aparece al costado del portal.
- La 1.15 se publica con todo junto, sin otra prueba del usuario: lo pidió así.
