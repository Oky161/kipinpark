# Catálogo de mecánicas

Ideas del género; no es un inventario verificado de ningún juego. El objetivo es sumarlas todas, con diseño propio.

## Teclas

Izquierda (A), derecha (D), saltar (W), Acción (E) y Bajar (S). Se cambian en Configuración.

- **Saltar:** además de saltar, entra al portal abierto. Se sale con Bajar.
- **Acción:** atraer y lanzar (`mano`) y dar vuelta la gravedad (`girar`). Con las dos reglas: si lleva a alguien, lo lanza; si hay alguien enfrente al alcance, lo atrae; si no, gira (con `mano` sola, el brote sale igual y erra). Si lleva a alguien y no hay lugar para lanzarlo, no pasa nada.
- **Bajar:** cruzar hacia abajo el piso traspasable, que con la luz roja cuenta como moverse. Si no hay uno bajo los pies: soltar la habilidad, soltarse de quien lo lleva, bajar del vehículo y bajar rápido en `encastre`.

## Implementadas (v0.1)

| Mecánica | En el mapa | Parámetros |
|---|---|---|
| Salto | siempre | un toque sube 1 casilla; manteniendo la tecla, 1,6, con 0,6 s en el aire. Se camina a 3,75 casillas por segundo |
| Apilarse | siempre | quien lleva a otro encima no salta |
| Altura que crece | `crece` en el nivel, no en `objetos` | una lista de `{"de", "a", "fila"}`: entre esas columnas se repite la fila, y lo que esté arriba (lámpara, semillas, compuerta) sube junto. Mide lo que se alcanza cuando todos menos uno hacen de escalera: 2 casillas con 2 o 3 jugadores, 3 con 4 a 6 y 4 con 7 u 8, bots incluidos. Uno solo no llega nunca. Si alguien se va, el nivel arranca de nuevo con la altura de los que quedan |
| Farol y portal | `L` y `G` | el portal abre cuando llega el farol, que ahí desaparece; se entra con Saltar y se sale con Bajar. Quien entra se achica y gira hasta el medio de la puerta, y al salir es al revés. El farol pasa al chocar con otro, con medio segundo de espera; si quedan pegados no vuelve a pasar hasta que se separen. Si muere quien lo lleva, vuelve a su lugar original. Sobre una plataforma de hasta 8 casillas se centra solo, si está a media casilla del medio |
| Botón | letra + `boton` | `canal`, `requiere`, `modo`: `mantener` o `fijo`. Flota una carita por cada uno que hace falta, gris hasta que lo pisa y después de su color, y el botón baja en proporción a cuántos lo pisan. Lo aprietan jugadores y cajas por igual: cada caja cuenta como uno. No hay botones solo de caja |
| Compuerta | letra + `compuerta` | `canal`. Con un botón `mantener` vuelve al soltarlo; con uno `fijo` (dos topes a los costados) queda abierta. No se cierra encima de nadie. Con `alReves: true` está abierta y se cierra mientras el canal está activo |
| Vidrio de la lámpara | regla `"campana": "vidrio"` y un `boton` con `canal: "vidrio"` | Un vidrio tapa la lámpara y se levanta mientras se aprieta su botón. Es sólido por los costados y arriba, y hueco abajo; con la lámpara afuera se queda levantado. Ese botón cuenta personas: ni las cajas ni ser grande suman. Pide `"otros"`, `"sobran"` o `"todos-2"`, y va lejos de la lámpara: que nadie llegue a las dos cosas |
| Salir juntos | un `bloque` con `empuje: "todos"` y `entera` en un túnel, o un `ascensor` con `carga: "todos"` en un hoyo, entre la lámpara y el portal | La caja tapa el pozo solo si empujan todos; el ascensor no sube si falta alguien. Los bots la reconocen solos (`bots/salida.ts`) |
| Bloque pesado | letra + `bloque` | `empuje` y `entera`. Es más ancha cuantos más la tienen que mover: de 1 casilla con uno a 2 con ocho, al medio de su zona del mapa, que es el máximo; el alto es el de la zona. Con `entera: true` la llena siempre, para tapar un pozo. La que mueve uno solo tiene peso: cuantas más casillas mide, más lenta va, y se apura cuantos más empujan; la que pide a varios y la de color van siempre igual, y arriba de una cinta ninguna pesa. Adentro lleva un ojo por cada uno que hace falta, que se pinta con el color de quien empuja. Cuenta toda la fila en contacto que empuja, aunque haya alguien quieto en el medio; las fuerzas opuestas se restan. Quien va parado sobre los que empujan no cuenta y, si camina, pasa a la caja. El chico no empuja. Con `mide: [ancho, alto]`, en píxeles, es una caja chica de medida propia, al medio de su zona y apoyada abajo; `corre: [x, y]` la empieza corrida, para armar pilas inclinadas. Con `peso`, de 1 a 5, tarda en arrancar y en frenar: si se la suelta en marcha se desliza un poco, y al pasar un borde vuela según con cuánto impulso venía. Dónde cae lo calcula quien la empuja; nada la acomoda |
| Ascensor por carga | letra + `ascensor` | `carga`, `sube` (casillas), `traba`, `baja`, `vel` (píxeles por paso, hasta 1; sin esto, 1), `cajas`: con `cajas: true` el número de `carga` va entero aunque jueguen menos, y lo que la gente no llega a completar se completa con cajas: esos lugares se dibujan como un marco de madera, que se llena al ponerla. Sin eso, el número nunca pasa de los que juegan; con `baja: true`, `sube` dice cuánto baja: con la carga arriba baja y se queda en el fondo, y sube en cuanto falta alguien, aunque sea por un salto: si saltan todos a la vez, sube con ellos; con `traba`, en cambio, queda abajo para siempre. Adentro lleva un ojo por cada uno que tiene que subir; cada caja que tenga encima cuenta como uno; con traba queda arriba al llegar (muestra dos topes); sin traba baja cuando falta carga, a un tercio de lo que sube, o a `regreso` píxeles por paso si se pone, que da más tiempo a que suban todos. Si hay alguien debajo se le apoya encima y lo encierra: sale cuando los demás vuelven a subir |
| Hongo resorte | `S` | lanza personas; con la regla `lanzaCajas`, también cajas |
| Hongo con otra fuerza | letra + `resorte` | igual que `S`, pero sube las casillas que diga `sube`, de 1 a 6.5. Va en una sola fila |
| Piso frágil | `~` | se rompe en tres pedazos a los 0,75 s; antes de volver, los pedazos suben y, cuando encajan, ya se puede pisar. Con la regla `sinVuelta` se cae una sola vez y se dibuja de piedra gris, partida; el que vuelve es de madera |
| Espinas | `^` | hacen morir |

## Implementadas (tanda 2)

| Mecánica | En el mapa | Parámetros |
|---|---|---|
| Botón con tiempo | letra + `boton` | `modo: "tiempo"` y `segundos`; la cuenta empieza al apretarlo: hasta que se termina, ni quedarse encima ni volver a pisarlo la estira. Se ve en una barra sobre el puente o la compuerta, siempre en el mismo lugar |
| Botón que suma | letra + `boton` | `modo: "suma"` y `segundos`, los que agrega al reloj; pide la regla `tiempo` y no lleva `canal`. Se pisa una vez y queda apretado. Uno por casilla, o `cuantos` en fila, todos del mismo ancho y hasta uno por casilla. Es amarillo; apretado, verde y chato |
| Puente | letra + `puente` | `canal`; existe mientras el botón está activo, no aparece encima de nadie |
| Puente que se turna solo | letra + `puente` | sin `canal`: `prendido` y `apagado`, los segundos que está y que no. Empieza apagado y no aparece encima de nadie |
| Otro inicio | letra + `inicio` | los últimos de la fila arrancan ahí en vez de en `P`: la mitad, o los que diga `cuantos`. Con `puesto`, ahí arranca solo ese de la fila, desde 1, y puede haber varios: el que falte arranca en `P` |
| Puente que se extiende | letra + `puente` | `canal`, `extiende` (`"izq"` o `"der"`) y `falta`, las casillas que no cubre hasta que lo activan (admite decimales; sin ella, todas). Sale de a poco, a un píxel por paso, espera si hay alguien en la punta y se guarda al soltar el botón. Con `con` cambia `falta` según cuántos juegan: hasta ahí llega una escalera de todos |
| Plataforma móvil | letra + `plataforma` | `dx` o `dy` en casillas. `vel`, píxeles por paso, hasta 1; sin esto, un tercio. Con `canal` va si está activo y vuelve si no; sin `canal` va y viene sola, y espera 1,5 s en cada punta. Con `pared: true` (solo `dx`, una columna del alto que se quiera) es una pared: corre a quien tiene adelante y, si lo fuera a aplastar, se da vuelta |
| Cañón | letra + `canon` | `dir`, `cada` (segundos), `canal` opcional que lo apaga y `vel` opcional, los píxeles por paso del tiro (si falta, 1.35; de 0.5 a 3). Con más de 2 jugadores el tiro va un poco más lento, en proporción, hasta 15 % menos con 8. Los tiros mueren contra bloques y paredes; en los niveles a oscuras brillan |
| Cinta | `>` y `<`, normal; `›` y `‹`, lenta; `»` y `«`, rápida | es suelo; lleva jugadores, bloques y bichos. La lenta va a un cuarto de la velocidad de caminar, la normal a la mitad y la rápida a la misma: caminando en contra de la rápida uno queda en el lugar. Se ven iguales: la velocidad es la de los puntos. El bicho que va en contra se da vuelta |
| Envión de la cinta | al saltar o caerse de una cinta | en el aire se suma la velocidad de la cinta, hasta tocar suelo, pared u otro jugador. Parado sobre otro o sobre una caja, vale la cinta que los lleva. De una cinta a otra vale la última que se pisó. Bicho, resorte, impulsor, portal, cuerda y vuelo lo cortan; con planeo y con gravedad baja o invertida sigue. Cajas, bichos y pelotas no lo tienen |
| Bicho | `%` | patrulla entre paredes y bordes; se elimina pisándolo o con un bloque, de costado hace perder |
| Semillas | `*` | son del equipo; el portal tiene un portón cerrado con un hueco por semilla (una barra, con más de 12), que se llena al juntarla. Con la última se abre |

Reglas de nivel, en `reglas`; se pueden combinar:

| Regla | Valor | Efecto |
|---|---|---|
| `cuerda` | casillas | une a cada jugador con el siguiente. Tirante, arrastra apenas a quien está parado y nada a quien hace fuerza en contra. Sostiene al que cae; para subirlo, los demás caminan hacia el otro lado |
| `semaforo` | `verde` y `rojo` en segundos; `aviso`, cuántos titilan al final de cada luz (si falta, 1 s y solo en la verde), y `primero`, cuánto dura la primera verde | en rojo, moverse o saltar hace perder; Acción también, si mueve a alguien: girar, atraer o lanzar. Apretarla sin efecto no, y quien ya venía lanzado desde el verde tampoco pierde. Avisa 1 s antes. Se dibuja arriba. Con `todo`, en rojo pierde cualquiera que cambie de lugar, aunque no toque nada: por un resorte, una caída o algo que lo lleva |
| `oscuro` | casillas | cada uno ve solo a su alrededor y al farol. De los compañeros se ve una luz chica, que alcanza apenas al cuerpo: dice dónde están, no qué tienen adelante |
| `enFila` | `true` | una caja empuja a la que tiene adelante, con la misma gente. Sin esta regla, dos cajas juntas se frenan |
| `sinVuelta` | `true` | el piso frágil que se cae no vuelve: hay que cruzar todos juntos y sin frenar |
| `lanzaCajas` | `true` | el resorte tira también la caja que le cae encima, para el lado al que la empujaban |
| `mece` | `true` | con `cuerda`, quien cuelga tiene peso: se balancea y se va frenando. Al caer de golpe la soga se estira y rebota hasta quedar en su largo, más cuantos más cuelgan. Si cuelgan más de los que hacen pie, los arrastran hasta el borde y caen todos, aunque caminen en contra. Si no son más, igual los corren de a poco hacia el borde, más rápido cuantos más cuelgan por cada uno que sostiene: quieto no se aguanta, y con que uno camine en contra alcanza. Con alguien colgando, o arrastrando a uno parado, camina a la mitad. Contra una pared lo suben parejo, sin que resbale. Quien cuelga a poco más de una casilla de un filo, o menos, se trepa solo, con la tecla para ese lado o saltando. Saltar con la soga tirante arrastra al que está quieto. Tirar de los que aguantan la estira de a poco, hasta casi una casilla más; quien salta deja de hacer fuerza y la soga lo devuelve un poco. Al pasar el borde se conserva el envión, y tirarse desde la cabeza de otro da más. Cada uno que cuelga le saca un quinto al salto de quien lo sostiene, hasta dejarlo en un tercio. Sin esta regla, la soga es la de siempre |
| `pesa` | `true` | con una caja en la cabeza no se salta, igual que con una persona: alguien la tiene que sacar. Quien camina arriba de otro que va para el mismo lado suma medio paso, no uno entero: se empuja contra alguien que pesa lo mismo, y el impulso se reparte entre los dos. Si el de abajo está quieto, lo sostiene el piso y camina normal. A quien está al borde de una plataforma no se lo levanta saltándole de abajo: lo sostiene el suelo, y el que salta frena ahí |
| `frena` | `true` | quien viene cayendo manda: el que le salta de abajo choca contra sus pies y no lo levanta |
| `empujaEnAire` | `true` | las cajas también se empujan en el aire: saltando o cayendo contra una, y mientras cae ella, para corregir dónde va a quedar. Quien llega por el aire le da casi de una toda la velocidad. La que cae responde más rápido que apoyada. Sin esta regla solo empuja quien está parado, y la caja que cae sigue sola |
| `naves` | `true` | cada uno va en su nave y vuela para los cuatro lados: Saltar sube, Bajar baja. Nada cae, tampoco las cajas, que se empujan con la nave; los cuatro bordes frenan. Solo cae la caja con `"cae": true`, apenas no tiene rojo ni pared debajo: no choca con nadie y desaparece al salir del mapa. No se combina con `vuelo`, `cuerda`, `compartido`, `girar`, `gravedad` ni el vehículo |
| `escudos` | `{"frente": 1, "arriba": 2}` | cuántos salen con un escudo puesto, que no se suelta. El de frente corta los rayos acostados y el de arriba, sobre la cabeza, los que bajan del techo; a quien va detrás o debajo no lo tocan. Se reparten desde el que sale adelante |
| `cronometros` | `{"desde": 10, "margen": 0.8}` | cada uno tiene su cuenta, que baja desde esos segundos y se frena pisando su botón. Lo menos que se puede dejar es un paso: llegar a cero es no llegar. Si lo que quedó suma menos que `margen`, aparece la lámpara; si no, se pone rojo el de quien lo frenó con más que el margen o no llegó, o todos si frenaron bien y es la suma la que se pasa. Al segundo y medio cada uno vuelve de un salto a donde salió y empiezan de nuevo, sin perder. Conviene poner la salida de cada uno al lado de su botón, con `inicio` y `puesto`. Pide una pieza `cronometro` para cada uno, del 1 al 8 |
| `con` | desde cuántos y qué reglas cambian | por ejemplo `"cuerda": 6.5, "con": { "3": { "cuerda": 3.5 } }`: desde 3, soga más corta |
| `gravedad` | multiplicador | menos de 1, saltos más largos |
| `niebla` | casillas por segundo | el tragón, un monstruo que avanza desde la izquierda a partir de los 3 s y frena antes del portal. Con `"persigue"` en vez de un número, se apura si quedó lejos del último y afloja cerca: siempre se lo ve |
| `tiempo` | segundos | límite para terminar |
| `reaparecer` | `true`, `"piso"`, `"siempre"` o `"posta"` | con `"posta"`, igual que con `"siempre"`, pero solo para quien ya tocó un banderín: si no, tocar púas reinicia el nivel y la muerte se le cuenta a quien las tocó; con `"siempre"`, cualquier muerte (púas, bichos, rayos) vuelve al último banderín o al inicio, sin reiniciar el nivel; con `"piso"`, sin puntos de control: vuelve al segundo sobre el último suelo firme que pisó (casillas del mapa, no pisos que se caen, puentes, ascensores ni cabezas); si llevaba la lámpara, la pierde y vuelve a su lugar; atado, vuelve cerca de quien tiene al lado. Con `true`, quien cae al vacío vuelve al segundo, cayendo del cielo sobre el último `!` que tocó; si llevaba el farol, lo pierde. Las demás muertes reinician igual. Morir no sirve para cruzar: quien vuelve para atrás y hace pie del otro lado de un pozo pierde el banderín de adelante y le queda el más cercano de ese lado, o el inicio. En las colecciones cae derecho: no se mueve de costado hasta hacer pie. Pide un pozo sin fondo. No se combina con `niebla` |
| `camara` | `"grupo"`, `"propia"`, `"sala"` o `{"avance": casillas por segundo}` | sin esta regla, lo normal: tamaño fijo y el grupo va junto. Nadie puede caminar ni saltar de costado si con eso quedan a más de 24 casillas de punta a punta, que es el ancho de la pantalla: se llega justo hasta su borde; frena igual al que se adelanta y al que se queda, y acercarse se puede siempre. Solo frena a quien queda en la punta: los del medio se mueven libres. En el aire se perdonan 2 casillas más, para terminar el salto, y uno con envión de cinta no se corta. No cuentan los que están en el portal, los que esperan reaparecer ni los guardados. Si una plataforma, una cinta, un impulsor o una reaparición los separa más, la cámara se aleja lo justo hasta que se juntan. A los 5 s de tirar sin que la otra punta se acerque, el borde afloja: nadie queda trabado por alguien ausente. El borde brilla del lado que frena. En las colecciones son 24 casillas, justo lo que se ve: el freno está en el borde de la pantalla. No vale con jefe, `oscuro`, `encastre` ni en los modos aparte, ni si el nivel entra en la pantalla. `grupo` no frena a nadie y se aleja para que entren todos. `propia` sigue a cada uno; a oscuras siempre es así. `sala` muestra el nivel entero, quieta, y no frena a nadie: es para los que se resuelven mirando todo antes de moverse, de hasta 50 casillas de ancho y 28 de alto; con hasta 40 se ve mejor. `avance` se mueve sola desde los 3 s: nadie sale de cuadro, empuja al que se atrasa y espera al que está trabado. Si están todos cerca del borde de adelante acelera de a poco, hasta 3 casillas por segundo, y afloja apenas uno se atrasa. Con `reaparecer` se vuelve dentro del cuadro. No se combina con `oscuro`. Con `"parejo": true`, solo para `naves`, el nivel pasa desde el principio y siempre a la misma velocidad: las naves van con el cuadro, así que quien no toca nada queda quieto en la pantalla. No espera a nadie: el borde aplasta a quien algo no deja seguir, y si la lámpara suelta queda atrás se empieza de nuevo. Al llegar al final del nivel frena |
| `compartido` | `true` | un solo personaje; las teclas se reparten y, si sobran jugadores, se repiten: una tecla de varios anda solo si la aprietan todos los que la tienen. Se sortean en cada intento y cada vez que el personaje vuelve, parejo y sin repetir el último reparto: a cualquiera le puede tocar cualquiera, también izquierda y derecha juntas. En un vehículo, acelerar y frenar nunca son del mismo. Acción se reparte solo con `mano` o `girar`, y Bajar solo con `encastre`. Una muerte les cuenta a todos |
| `relevo` | `{"saltos": 2, "suben": {"a": 4}}`, con `compartido` | un solo personaje que pasa de mano en mano: lo maneja entero una persona por vez, y se ve de su color y con su nombre, sin teclas en el cartel de arriba. El número de arriba de la cabeza son los saltos que quedan, también en el aire. Cada salto gasta uno y le pasa el control al siguiente, en ronda; quien saltó decide el alto manteniendo la tecla. En el piso vuelven todos y sigue quien lo tenía. `suben`: cuántos saltos da cada canal mientras está activo |

## Implementadas (tanda 3)

| Mecánica | En el mapa | Parámetros |
|---|---|---|
| Gomoso | `$` | invencible; pisarlo hace rebotar, más alto manteniendo saltar; de costado mata |
| Erizo | `&` | invencible y mata siempre |
| Fantasma | `?` | atraviesa todo hacia el más cercano, casi a la velocidad de quien camina (más lento para arriba y para abajo); se queda quieto mientras alguien lo mire |
| Bicho dormido | letra + `dormido` | `aguanta`, los segundos de ruido que soporta con uno solo moviéndose, y `calma`, cuánto baja por segundo. El ruido de todos se suma: hace quien camina o está en el aire. Al 60 % se pone rojo, como aviso, y al bajar tarda tres cuartos de segundo en volver a violeta, para que no titile; si se llena, siguen haciendo ruido y pasó un tercio de segundo en rojo, se despierta: vuela al más cercano, atraviesa todo, no se vuelve a dormir y tocarlo reinicia el nivel. Solo se salva quien entra antes al portal. La muerte suma a quien alcanza. Cada uno que entra al portal lo pone rojo, pero eso solo no lo despierta. Va uno por nivel |
| Planta | letra + `planta` | `fuera` y `dentro`, en segundos, de 1 o más. Sale de su tubo y se esconde, y lastima solo cuando asoma. Su zona es lo que ocupa afuera; el tubo se arma con suelo, abajo |
| Caja de color | `bloque` con `dueno` | solo la empuja ese jugador (1 es el primero; si hay menos, se repiten) |
| Ventilador | letra + `viento` | `dir`: `arriba`, `izq` o `der`; con `canal`, sopla solo si está activo. Si lo prende un botón con tiempo, una barra muestra cuánto aire queda |
| Rayo | letra + `rayo` | `prendido` y `apagado` en segundos, avisa medio segundo antes; o `canal` que lo apaga. Va a lo largo de su zona: acostado si es más ancha que alta. El zigzag quema solo la franja del medio, de 8 px. Acostado y sin parámetros queda siempre prendido. Cada punta tiene que llegar al suelo, al techo o a una pared, aunque sea detrás de espinas o de otro rayo: ahí se dibuja un caño que lo sostiene. Desde la primera fila baja del cielo. Con la regla `escudos` se puede tapar: `cada` llena la zona de rayos parados, uno cada tantas casillas, y `desde` dice de qué lado sale el acostado (`der` si falta) |
| Escudo | `)` | lo lleva quien lo toca; frena los tiros del lado al que mira. Con Bajar se deja en el piso, como las habilidades; si además se lleva una habilidad, primero se suelta esa. Pegado a la boca de un cañón no deja salir el tiro |
| Cambio de tamaño | letra + `tamano` | `a`: `chico`, `normal` o `grande`. Chico pasa por los huecos `=`; el chico no empuja, ni siquiera por uno; grande pesa y empuja por dos, y llena dos marquitas de la caja. Todos saltan lo mismo: el grande se aplasta y levanta polvo al caer, y suena más grave |
| Medida | letra + `medida` | `a`: `mas` o `menos`. Un botón que se hunde, con su signo arriba, que agranda o achica de a poco a quien lo pisa, mientras lo pisa. Es de uno solo, del primero que lo pisa hasta que se baja: los demás, parados encima, ni lo activan ni suman, y nadie usa dos a la vez. Va de un tercio de casilla a tres de alto. Crece para arriba y levanta a quien lleve encima; si no hay lugar, no crece. Todos saltan y empujan lo mismo, midan lo que midan |
| Adorno | letra + `adorno` | Un islote flotante, de una fila y tres casillas o más. Solo se ve: no frena ni sostiene a nadie. Para que algo no parezca suspendido en el aire, como el portal de "4-2" |
| Cronómetro | letra + `cronometro` | `dueno`, de 1 a 8. Con la regla `cronometros`. El de quien no juega no está |
| Pared roja | `+` | quien la toca pierde. Las cajas chocan con ella como con cualquier pared |
| Pelota y diana | `(` y letra + `diana` | caminando se la lleva, quieto se la frena, saltando de costado se la patea (alta si se sube, rasante si se baja) y abajo se cabecea; al tocar la diana activa su `canal`. En el vacío o las espinas vuelve cayendo del cielo sobre su lugar; así no gasta ladrillos hasta que alguien la toca |
| Botón prohibido | `_` | si lo toca un jugador o una caja, se reinicia |
| Reloj | `@` | suma 15 s; pide la regla `tiempo` |

| Regla | Valor | Efecto |
|---|---|---|
| `mano` | casillas | con Acción sale un brote que se estira hasta esa distancia y vuelve con el primer compañero que toca; lo frenan las paredes y puede errar. Otra vez, lo lanza con una curva chica. El guardado se suelta con Bajar y conserva su habilidad. Se combina con habilidades y con `girar` |
| `energia` | segundos por jugador | barra de todo el equipo que se gasta al caminar y saltar; las cintas no gastan. Al vaciarse, pierden todos |
| `recarga` | segundos | cambia cómo anda `energia`, que hace falta: la barra dura esos segundos con uno solo moviéndose, y cada uno que se mueve a la vez resta por su cuenta. Los que van uno encima de otro cuentan como uno. Con todos quietos se llena en lo que diga `recarga`. La muerte suma solo a quienes se movían |
| `ladron` | `true` | el fantasma que pasa a menos de 7 casillas de la lámpara suelta va por ella y se la lleva colgando, también a través de una pared. Arranca apagado 1,5 segundos. Corre al doble que un jugador: si nadie lo mira, alcanza a cualquiera. Se la quita quien la toque: conviene un lugar desde donde se llegue saltando |
| `chocan` | `true` | los bichos que se encuentran de frente se dan vuelta los dos, como contra una pared. Sin esto se atraviesan |
| `turnos` | `de` (cantidad) y `segundos` | se mueve un grupo por vez; los demás duermen y sirven de escalón y de peso. Con más de cuatro grupos cada turno se acorta, hasta el 60 %. El cartel muestra quiénes juegan y una barra que se vacía |
| `escondido` | `true` | la lámpara aparece al juntar todas las semillas |
| `sinLampara` | `true` | no hay lámpara: el portal se abre al juntar todas las semillas. El mapa va sin `L` |
| `vuelo` | `true` | cada toque de saltar es un aleteo |
| `oleada` | `tipo` (`columnas` o `rodillos`), `cada` y `vel` | obstáculos que cruzan la pantalla, cada vez más rápidos |
| `duelo` | `ultimo`, `altura`, `reloj` o `semillas` | todos contra todos |

## Implementadas (tanda 4)

Se usan en Ladrillos, Una para cada uno, A encastrar, Encastrar, Volar atados y Territorio.

| Mecánica | En el mapa | Parámetros |
|---|---|---|
| Ladrillo | letra + `ladrillo` | cada casilla se rompe aparte. `golpes`: 1 a 3 (las franjas claras son los de más). Solo lo gasta la pelota y tiene que llegar con envión. Con `canal`, se activa al romper todos los de esa letra. No vuelven hasta reiniciar Con `color` (`azul`, `rojo`, `amarillo` o `verde`) cambia el tono. Con `apura`, solo con la regla `fronton`, al romperse acelera un cuarto todas las pelotas y lleva un "!" |
| Varias pelotas | varios `(` | se empujan entre ellas y cada una vuelve a su propio lugar. Regla `pelotas`: cuántas de las del mapa se usan, de izquierda a derecha |
| Diana de varias | `diana` con `pide` | cuántas pelotas necesita; muestra una carita gris por cada una que falta. Al completarse deja de llevarse pelotas |

| Regla | Valor | Efecto |
|---|---|---|
| `duelo: "territorio"` | pide `tiempo` y pelotas | la pelota toma el color del último que la tocó y pinta cada casilla de suelo o cinta donde pega o rueda; se puede pintar encima. Gana quien tenga más |
| `cuerda` + `vuelo` | se combinan | volando, la cuerda es elástica y tira por igual de los dos: quien aletea levanta al otro, quien cae lo baja. Para el modo sin fin, sumar `oleada` |
| `oleada.hueco` | casillas | alto del hueco entre columnas al empezar; 4.5 si no se pone |
| `encastre` | `cada` (segundos por casilla) y `meta` (filas) | cada jugador es una pieza que cae en un tablero común de 4 + 3 columnas por jugador. Izquierda y derecha mueven, saltar gira, Bajar baja rápido. Las filas completas se borran y apuran la caída un 5 % cada una, hasta el triple. Con `meta` se gana al llegar; sin `meta` es sin fin, un punto por fila. Si alguien no tiene lugar para entrar, pierden todos. Solo se combina con `tiempo` y `compartido` `apura` cambia ese 5 % (0, no se apura). Con `bocas` el tablero es siempre de 15 x 18, con cuatro entradas separadas por muros y piezas de tres casillas; con más de cuatro jugadores entran por tandas. Va dentro de un nivel común, con `P` y `G`: al llegar a la meta se abre el portal |
| `fronton` | `{"vel": casillas por segundo}`, hasta 12 | las pelotas no pesan: esperan quietas y salen hacia donde se les pega. Con la cabeza, para arriba, más inclinadas cuanto más lejos del medio; con el costado, casi acostadas; con los pies, para abajo. `vel` es la velocidad de quien les pega quieto: caminando, y más saltando, salen más rápido. Se les puede volver a pegar en cualquier momento. Rebotan y rompen de a un ladrillo. La que toca el piso se pierde; sin ninguna, se reinicia. La lámpara aparece al romper todos los ladrillos |

En `encastre`, las piezas en el aire no se atraviesan: una sobre otra espera, sin fijarse. Cada uno ve la sombra de dónde cae la suya. Con más jugadores es más difícil, porque hay que coordinar más piezas a la vez: ajustar `cada` y `meta` jugando.

## Lo que muestra el personaje

El tallo dice qué se puede hacer en el nivel: brote cerrado, nada; pinza, atraer y lanzar (`mano`); dos puntas, dar vuelta la gravedad (`girar`); hélice, aletear (`vuelo`). Con `mano` y `girar`, las dos cosas. En los menús lleva siempre el brote.

Un `cartel` (letra, una casilla) explica algo con un dibujo en el cielo, encima de esa casilla, clarito y sin texto. Lleva `muestra` o `tecla`, no las dos.

Con `muestra`, una escena en bucle de cómo se usa una mecánica: los nombres están en `MUESTRAS`, en `constantes.ts`, y los dibujos en `explicaciones.ts`. Va en el primer nivel de la campaña que usa la mecánica; una prueba lo cuida en las principales. No tienen los jefes, las piezas que caen ni la oscuridad, que taparía el dibujo.

Con `tecla`, arriba la tecla que eligió cada uno y debajo un tuki que hace la acción en bucle: `mover`, `saltar` (o aletear, con `vuelo`), `bajar` (un piso fino o, en un nivel con habilidades sueltas y sin pisos finos, soltar la que lleva) o `accion` (agarrar y lanzar, darse vuelta o las dos cosas, según las reglas). Solo se dibuja: necesita unas cinco casillas de alto libres. Cada explicación, de tecla o de mecánica, va una sola vez en toda la campaña, antes de donde hace falta: una prueba cuida que no se repita. Los dibujos usan las mismas piezas que el juego.

## Implementadas (tanda 5)

| Mecánica | En el mapa | Parámetros |
|---|---|---|
| Piso traspasable | `-` | se cruza saltando desde abajo o de costado y sostiene a quien cae encima; Bajar lo cruza hacia abajo, un piso por toque, salvo que algo más lo sostenga. También sostiene cajas, pelotas y bichos. Los tiros, ascensores y plataformas lo atraviesan. Uno a 2 casillas del suelo se alcanza de un salto. No cambia con la cantidad de jugadores ni al desconectarse alguien |

## Implementadas (tanda 6)

Se usan en el mundo A saltos: Cada uno la suya, Liviano y pesado, Un reloj cada uno, Por el aire y Semillas en el aire. Se reinician con el nivel; si alguien se desconecta, el nivel arranca de nuevo adaptado a los que quedan.

| Mecánica | En el mapa | Parámetros |
|---|---|---|
| Semilla propia | letra + `semilla` | `dueno`, de 1 a 8: del color de ese jugador, solo la junta él. Si hay menos jugadores, se reparten igual que las cajas de color; con semillas del 1 al 8, siempre le toca alguna a cada uno. Cuenta como las comunes: el portal abre con todas. En el cartel, las que faltan llevan el color de su dueño |
| Zona de gravedad | letra + `gravedad` | `fuerza`, de 0.2 a 3 (menos de 1 es liviana), y `canal` opcional: con él, solo vale con el botón activo. Cambia la caída de jugadores, cajas y pelotas que tengan el centro adentro; no cambia cuánto pesan ni cuánto cuesta empujar. Se multiplica con la regla `gravedad` en jugadores y cajas. Si llega al borde de arriba del mapa, sigue hacia el cielo |
| Impulsor | letra + `impulsor` | `dir` (`izq` o `der`), `largo` (2 a 12 casillas hasta donde cae, a la misma altura) y `alto` (1 a 6; 3 si no se pone). En el aire no se dobla ni se frena; una pared, un compañero, un resorte o un bicho cortan el vuelo. Quienes van parados encima viajan juntos y pueden saltar en el aire, conservando el envión. No lanza cajas ni pelotas. La gravedad del lugar cambia el arco. Con `vuelo`, un aleteo lo corta |

| Regla | Valor | Efecto |
|---|---|---|
| `relojes` | segundos por jugador | cada uno tiene su cuenta en una barra sobre la cabeza, roja en los últimos 5 segundos; si una llega a cero, pierden todos. El `@` suma 15 s solo a quien lo toca, sin pasar de los que tenía al empezar, y desaparece. En el portal se frena y al salir sigue; corre también esperando reaparecer o guardado por otro. Solo campaña; no se combina con `tiempo` |

## Implementadas (tanda 7)

Se usan en el mundo Cada uno lo suyo: Botas y guantes, Con casco, Todos al carro, Con alas, Cada uno lo suyo y Frenen a tiempo. Se reinician con el nivel; si alguien se desconecta, el nivel arranca de nuevo adaptado a los que quedan. Solo para la campaña.

| Mecánica | En el mapa | Parámetros |
|---|---|---|
| Habilidad | letra + `poder`, en una sola fila | `da`: `salto` (botas, salta el doble de alto), `fuerza` (guantes, empuja por dos), `romper` (casco, rompe bloques agrietados) o `planear` (alas, manteniendo saltar cae despacio). `cuantos` opcional; si no se pone, hay una cada cuatro jugadores, repartidas a lo ancho de la letra. Se agarra al tocarla y cada uno lleva una sola. Con Bajar se deja en el piso; quien la dejó tiene que separarse para volver a agarrarla. Al entrar al portal queda afuera. Si cae al vacío o a las espinas, vuelve a su lugar. No se combina con `vuelo` ni `compartido` |
| Bloque agrietado | letra + `grieta` | Ocupa como el suelo. `cuantos` opcional: cuántos hay según los jugadores, de izquierda a derecha y de abajo hacia arriba (con jefe, primero los que tiene más adelante). Lo rompe solo quien lleva el casco, al empujarlo de costado, caerle encima o darle un cabezazo desde abajo, de a un golpe. Pide que haya una habilidad de `romper` en el nivel |
| Vehículo | letra + `vehiculo`, de 3 por 2 casillas; uno por nivel | Se sube tocándolo y anda solo con todos arriba. Derecha avanza, izquierda frena (y, si se sigue apretando, retrocede despacio) y saltar salta. Con 2, uno avanza y el otro frena y salta; con más, las tres partes se sortean en cada intento y se repiten, y cada una responde si la aprieta al menos la mitad de los que la tienen. Se baja con la tecla Bajar, solo quieto. Una pared lo frena; el vacío, las espinas y los enemigos reinician el nivel, y con `reaparecer` el vacío lo devuelve al último banderín con todos arriba. Junta semillas, relojes y la lámpara. No se combina con ascensores ni plataformas, y solo admite las reglas `tiempo`, `gravedad`, `reaparecer`, `oscuro`, `escondido` y `camara` compartida o propia |

Quien planea puede saltar con alguien encima, y lo lleva.

## Implementadas (tanda 8)

Se usan en el mundo Patas para arriba: Cuesta arriba, Por el techo, El imán, Unos arriba, otros abajo, Hagan pie y Todos de cabeza. No cambian con la cantidad de jugadores, salvo el imán, que se reparte como las demás habilidades. Se reinician con el nivel; si alguien se desconecta, el nivel arranca de nuevo adaptado a los que quedan. La gravedad invertida es solo para la campaña.

### Gravedad invertida

Cae hacia arriba quien esté en una zona invertida, haya tocado un marcador, lleve el imán o se haya dado vuelta con la tecla. Se pueden mezclar en un nivel; donde hay zona invertida, manda la zona.

| Mecánica | En el mapa | Parámetros |
|---|---|---|
| Zona invertida | letra + `gravedad` | `fuerza` negativa, de -0.2 a -3, y `canal` opcional. Da vuelta a jugadores, cajas y pelotas que tengan el centro adentro; al salir vuelven a lo suyo. Necesita suelo justo arriba o llegar al borde de arriba del mapa |
| Marcador | letra + `giro` | `a`: `arriba` o `abajo`. Al tocarlo, jugadores, cajas y pelotas quedan así hasta tocar otro |
| Imán | `poder` con `da: "techo"` | habilidad: quien la lleva camina por el techo y, al dejarla, cae. Como cualquier habilidad, si queda arriba de una compuerta cerrada vuelve a su lugar |

| Regla | Valor | Efecto |
|---|---|---|
| `girar` | `"propia"` o `"todos"` | Acción da vuelta a uno o a todo el equipo. Solo parado y sin nadie encima. Se combina con `mano` y con habilidades. Con el imán puesto manda el imán: quien lo lleva no gira. Una habilidad soltada cae al piso aunque su dueño vaya por el techo |

- Al revés todo es un espejo: se apilan hacia abajo, quien lleva a otro no salta y empujan igual. Izquierda y derecha no cambian. Uno derecho y uno al revés solo chocan.
- Caerse por arriba del mapa es como caer al pozo. Al reaparecer o salir del portal se vuelve a estar derecho, o como esté el equipo con `girar: "todos"`.
- Pie con pie: uno derecho y uno al revés que se encuentran en el aire se sostienen, y caminando juntos avanzan flotando. Cruza cualquier espina, así que un pasillo que no la quiera lleva topes a media altura, sobre las espinas ("Al derecho y al revés", "Elegir antes del rojo").
- Las espinas, resortes, botones, botones prohibidos e impulsores que tienen suelo arriba y no abajo cuelgan del techo solos, en los niveles con gravedad invertida y en los de las colecciones.
- Los bichos no se dan vuelta. Ascensores, plataformas y cintas llevan también a quien cuelga de abajo.
- No se combina con `cuerda`, `vuelo`, vehículo ni rampas adentro de la zona.

### Rampas

| Mecánica | En el mapa | Parámetros |
|---|---|---|
| Rampa | letra + `rampa` | `dir`: `izq` o `der`, hacia dónde sube. Tan ancha como alta es empinada; el doble de ancha, suave. Con `resbala: true` es de hielo. Necesita suelo debajo |

- Firme: se camina, se salta y se está quieto.
- Resbalosa: lleva hacia abajo y no deja caminar ni saltar. A quien algo lo frena, como un compañero parado al pie, hace pie y puede saltar: así se sube en cadena. También hace pie quien empuja una caja: apoyarse en ella es lo que la hace subible. Quien entra caminando patina un poco para arriba y vuelve a bajar, con las patas para adelante y astillas de hielo: se ve que resbala y no que se trabó. La usa solo "Hagan pie".
- La caja sube con los empujadores de siempre. En la firme se queda; en la resbalosa baja si nadie la sostiene. La pelota siempre rueda para abajo.
- El vehículo sube solo las suaves, más lento, y las baja más rápido. Una empinada lo frena como una pared. No resbala.

## Implementadas (tanda 9)

### Jefes
Objeto `jefe`, uno por nivel y solo en campaña. Se combina con las reglas `pelotas`, `gravedad`, `girar` y `mano`. Lo usan El Rodador, El Muro, Doble Cara y El Tragón.

Con `pelotas`, un anillo alrededor de cada una muestra cuántos pases lleva; completo y dorado, ya lastima. Con una lista, el ojo del jefe late y unas flechas lo señalan.

| Parámetro | Valor |
|---|---|
| `aspecto` | cómo se dibuja: `rodador`, `muro`, `doble` (con `caras`) o `tragon` (con `boca`) |
| `canal` | se activa al vencerlo; tiene que abrir una compuerta |
| `calma` | opcional: canal activo mientras no avisa ni ataca. Un rayo con ese canal se prende solo cuando ataca, y avisa con él |
| `muerte` | `todo`: se vuelve al principio. `fase`: a la fase en la que se estaba. `{"vidas": 4, "mas": "mitad"}`: vidas de todo el equipo, `vidas` más `mas` según cuántos juegan; quien muere gasta una y vuelve del cielo, y sin vidas se empieza de cero. Las que quedan pasan de una fase a la otra y se ven arriba como corazones. Vencido el jefe ya no se gastan. Siempre que cambia la gente o se reinicia desde la pausa, al principio |
| `puas` | `true`: mata al tocarlo, salvo mareado. Sin púas es una pared |
| `filos` | `true`: matan los costados, y también arriba y abajo si el cuerpo cae más sobre las púas que sobre la cara |
| `mira` | `izq` (si no se pone) o `der` |
| `fases` | lista, en orden; cada una con lo que sigue |

| De cada fase | Valor |
|---|---|
| `golpes` | cuántos aguanta, de 1 a 5. Se ven en la barra de arriba, con un tramo por fase |
| `debil` | `pisar`: caerle en la panza cuando quedó tirado. `pelota`: un pelotazo en los ojos o, si tiene boca, adentro mientras aspira. `caras`: caerle por arriba y por abajo con menos de 1 s entre el primero y el último; pide la regla `girar: "propia"`. `caja`: que se trague una caja mientras aspira. `grieta`: romperle todos los dientes, que son bloques agrietados |
| `pide` | cantidad de jugadores distintos: que lo pisen en el mismo mareo, que le caigan entre las dos caras (al menos uno por lado) o que toquen la pelota antes de que sirva. No va con `caja` ni con `grieta`. Se ve una carita gris por cada uno que falta, sobre el jefe o sobre la pelota |
| `ritmo` | segundos entre un ataque y otro |
| `patron` | lista de ataques, que se repite. Con `caras` puede ir vacía: se queda quieto |
| `boca` | `alto` (casillas del piso a su borde de abajo) y `mide`. Mientras aspira está abierta y mata a quien la toca |
| `ojos` | con `pelota`: `altos` (lista, casillas del piso al medio de cada ojo), `mide`, `mueve` (cuánto sube y baja) y `dura` (segundos que queda cerrado; hay que tenerlos cerrados a todos a la vez) |

| Ataque | Parámetros, además de `aviso` (0,8 s o más) |
|---|---|
| `embiste` | `desde` (`izq` o `der`), `vel` (píxeles por paso) y `mareo` (segundos). Cruza rodando; la caja que alguien sostiene en contra lo frena y lo deja tirado mientras la sigan sosteniendo. La que nadie sostiene sale volando y vuelve a su lugar |
| `dispara` | `alturas` (casillas desde el piso, 1 es al ras), `veces`, `cada` y `vel`. Un escudo contra la boca no lo deja salir |
| `suelta` | `en`: columnas donde cae un bicho. Lastima desde que está en el aire. No suelta más si quedan |
| `flota` | `dura` (segundos), `mueve` (casillas que se aparta de su lugar, 0 a 12), `vel` y `canal`. Va y viene; al terminar sigue desde donde quedó |
| `aspira` | `dura`, `vel` (0,25 a 1,25; se camina a 1) y `canal`. Tira de todos hacia la boca, y un poco de las pelotas que van por el aire. Pide `boca` |
| `lengua` | `dura` y `canal`, el de una `plataforma`: la saca mientras dura, y también cuando pierde un diente o queda vencido, para que vuelva quien estaba ahí |

El `canal` de `flota`, `aspira` y `lengua` está activo mientras dura el ataque. Un rayo con ese canal avisa junto con él.

La caja que toca la boca cerrada, o que queda contra la pared de enfrente, vuelve a su lugar. Los dientes salen todos de nuevo después de cada golpe, cuando no hay nadie en su lugar; los tiros pasan entre ellos.

Entre fases hay 2 segundos sin peligro: las piezas vuelven a su lugar y cada jugador sigue donde estaba. Si ahí no puede quedar, pasa al hueco más cercano, hasta 8 casillas; si no hay, cae en el inicio. La cuenta de pasos no se corta al volver a una fase. Al vencerlo, las cajas desaparecen, para que nadie quede sin ayuda del otro lado.

Lo que cambia con las fases, solo en niveles con jefe:
- `fases` en cualquier otro objeto: en cuáles existe, contando desde 1.
- Una lista en cualquier parámetro es un valor por fase: `"golpes": [1, 2, 1]`.
- Objeto `simbolo`: pone en su lugar un símbolo del mapa (`es`), para que también pueda depender de la fase; `cuantos` limita la cantidad, de izquierda a derecha. Sin `cuantos` van todos. Sirve también para `P`.
- `vuelve` en un `ladrillo`: segundos hasta que aparece de nuevo. No aparece encima de nadie. Sirve también sin jefe.

## Modos

- Campaña: los niveles sin `modo`.
- Sin fin (`"modo": "sinfin"`): Entre columnas, Rodillos, Volar atados y Encastrar. Un punto por obstáculo o por fila; si toca a uno, termina para todos.
- Duelos (`"modo": "duelo"`): Último en pie, El más alto, Reloj interno, Cosecha y Territorio.

Todo vuelve al inicio al reiniciar el nivel, también cuando alguien entra o se desconecta.

# Pendientes

Ninguna. Los bucles quedaron afuera por decisión del usuario.

## Relevamiento del género (2026-12-21)

Sirve para elegir ideas, no para copiar niveles. Fuentes: Wikipedia (Pico Park y Pico Park 2), picoparkgame.com y la guía de 9puz.com. Las wikis de Fandom y Namu no se pudieron leer, así que puede faltar algo; en particular, los modos nuevos de Pico Park 2.

| Tema del original | Acá |
|---|---|
| Plataformas básicas, empujar y saltar | niveles 1 a 5 |
| Atados con cuerda | `cuerda` |
| Contra reloj, relojes que suman, llave al juntar todo | `tiempo`, `@`, `escondido` |
| Escudo, tamaños, vuelo | `)`, `tamano`, `vuelo` |
| Un personaje para todos | `compartido` |
| De mano en mano | `compartido` y `relevo` |
| Bloques por color, pantalla que avanza, botones prohibidos | `dueno`, `camara`, `_` |
| Moverse y frenar, perseguidor, energía compartida | `semaforo`, `?`, `energia` |
| Juegos retro de encastrar | `encastre` |
| Pelotas | `(`, `ladrillo`, `pelotas` |
| De a dos por turnos | `turnos` |
| Atraer y lanzar compañeros | `mano` |
| Viento con ascensor | `viento` |
| Sin fin: esquivar, volar entre obstáculos | Rodillos, Entre columnas, Encastrar, Volar atados |
| Duelos: altura, último en pie, cronómetro, territorio | los cuatro |
