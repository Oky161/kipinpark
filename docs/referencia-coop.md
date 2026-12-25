# Referencia: cómo hacen cooperar los PICO PARK

Repaso hecho una sola vez, mirando los videos por cuadros, para no tener que volver a ellos. Son ideas de juego contadas con palabras propias: qué se hace, por qué hace falta cada uno y con qué piezas de TukiPark se arma algo del mismo espíritu.

- Playlist de PICO PARK, 48 niveles, dos jugadores: https://youtube.com/playlist?list=PLfr7txp2Z0tmio3QZy4eOgaIdKy3ivhh7
- PICO PARK 2 completo, unas dos horas: https://www.youtube.com/watch?v=ktORKMV83Vw

Las capturas están en `referencia-local/`, solo en la PC del proyecto: una plancha por nivel de PICO PARK y un cuadro cada 12 segundos de PICO PARK 2.

"Pide a todos" dice qué cosa impide ganar con uno menos. Como los videos son de dos jugadores, lo que pasa con más se deduce.

## PICO PARK

| Nivel | Qué se hace | Qué pide a todos | Con piezas de TukiPark |
|---|---|---|---|
| 1-1 | Camino corto con pozos y escalones; la llave se baja a buscar y vuelve en ascensor | Ascensor que marca cuántos faltan | `ascensor` con `carga: todos` |
| 1-2 | Paredes altas y pesadas que se corren empujando; la última caja sirve de escalón | Cajas con número: no se mueven si falta alguien | `bloque` con `empuje: todos` |
| 1-3 | Uno lleva una caja en la cabeza por una escalera de cubos; después, uno arriba tira columnas y otro abajo tapa puntas con cajas | Dos caminos a la vez, uno depende del otro | `bloque`, `^`, dos alturas |
| 1-4 | Ascensores en cadena: hay que decidir quién se baja a buscar la llave y cómo vuelve | Ascensores que piden a todos | `ascensor` |
| 2-1 | Atados con soga: uno cuelga en el pozo para agarrar la llave y el otro lo sostiene | La soga: si cae uno sin apoyo, caen todos | `cuerda` |
| 2-2 | Piso que se desarma al pasar; van uno a caballito del otro y el de arriba salta cubos y junta la llave | Ir apilados sin frenar | piso frágil `~`, `crece` |
| 2-3 | Atados, dando la vuelta a un anillo: la soga se traba en las esquinas | La soga | `cuerda` y forma de anillo |
| 2-4 | Cargan cajas en la cabeza por piso que se desarma, porque el ascensor pesa cajas y personas | Un peso mayor que la cantidad de jugadores | `ascensor` con `doble`, `bloque` |
| 3-1 | Juntar todas las monedas en dos pisos contra reloj; las altas, de a dos | Reloj apretado y monedas altas | `*`, `reloj`, semillas propias |
| 3-2 | Camino en dos alturas con muy poco tiempo: cada botón del piso suma un segundo. La llave está al fondo y se vuelve con ella | Tiempo que no alcanza sin repartirse | `boton` que suma, `inicio` |
| 3-3 | Una sala con monedas, cubos chicos y todo el piso de resortes. Dos cubos aparecen y desaparecen. Sin llave | Reloj y monedas altas | `*`, `S`, `puente` que se turna solo, `sinLampara` |
| 3-4 | Pisos en escalera: cada caja que uno empuja arriba le hace de escalón al de abajo | Uno por piso, a la vez, y segundos en el piso | `bloque`, `boton` que suma |
| 4-1 | Uno lleva paraguas y otro espada o escudo: cruzan la lluvia uno arriba del otro | Cada objeto cubre un lado | `poder` distinto para cada uno |
| 4-2 | Naves que vuelan por un túnel; empujan una caja en el aire | Caja con número | `alas`, `bloque` |
| 4-3 | Parar un cronómetro: la suma de lo que frenó cada uno tiene que caer en un margen | La suma de todos | no hay pieza; es idea nueva |
| 4-4 | Botones que agrandan o achican al compañero: el gigante hace de escalón y el chiquito pasa por el hueco | Tamaños opuestos a la vez | `tamano`, hueco |
| 5-1 | Un solo personaje, cada uno con una parte del control; bichos a saltar | Cada uno tiene su tecla | `compartido` |
| 5-2 | Un personaje con saltos contados, que se turna entre los jugadores | El turno | `turnos` |
| 5-3 | Control repartido, más largo y con banderines | Cada uno tiene su tecla | `compartido`, `!` |
| 5-4 | Control por turnos sobre un pozo ancho, con planeo | El turno | `turnos`, `alas` |
| 6-1 | Cajas de colores: cada una la mueve su dueño. Uno arma desde abajo una torre inclinada y el otro sube | Color propio | `bloque` con `dueno` |
| 6-2 | Escalera de cajas de dos colores que se corre de a un escalón por cabeza | Color propio | `bloque` con `dueno` |
| 6-3 | Ascensores seguidos que solo se mueven con todos arriba | Ascensores con número | `ascensor` con `carga: todos` |
| 6-4 | Botones que no hay que pisar, cada vez más juntos, y la llave alta en el medio | La llave pide un hombro justo donde no hay lugar | botón trampa, `crece` |
| 7-1 | Un fantasma dormido: si alguien se mueve cuando mira, pierden todos | Todos quietos | `sigilo` / `semaforo` |
| 7-2 | Un semáforo dice quién se puede mover; empujan una caja de dos aunque se turnen | Caja con número y turno | `turnos`, `bloque` |
| 7-3 | Un fantasma los persigue: avanza si no lo miran, así que uno mira para atrás y otro para adelante | Repartirse las miradas | `fantasma` |
| 7-4 | Barra que se gasta al moverse; se llevan a caballito para ahorrar | Recurso de todos | `energia` |
| 8-1, 8-3 | Piezas que caen: cada uno tiene la suya y completan filas juntos | Cada uno tiene su pieza | `encastre` |
| 8-2, 8-4 | Ladrillos de color: la pelota se devuelve con la cabeza; con más jugadores hay más pelotas | Varias pelotas a la vez | `pelota`, ladrillos |
| 9-1 | Peloteo contra una pared: no puede tocar el piso | Turnarse los golpes | `pelota` |
| 9-2 | Un laberinto de rampas que se inclina según dónde se paran los de abajo; la bolita va a la meta | Los dos lados de la balanza | balanza; es idea nueva |
| 9-3 | Abrirse paso entre ladrillos de color; cada pelota rompe el suyo | Color propio | `pelota`, ladrillos con `dueno` |
| 9-4 | Pasarse una pelota con la cabeza hasta el aro | Un pase por cabeza | `pelota` |
| 10-1 | Cada botón cambia el camino o el tamaño del compañero, y él no lo ve venir | Uno aprieta para el otro | `tamano`, `puente` |
| 10-2 | Dos ascensores que se mandan según la forma que muestra cada uno: hay que coincidir | Elegir a la vez | es idea nueva |
| 10-3, 10-4 | A oscuras: solo se ven las cosas sueltas y los compañeros; el piso se adivina | Información repartida | `luz` |
| 11-1 | Una mano que agarra y lanza al compañero por arriba de la pared | Lanzar y traer | `mano` |
| 11-2 | Avanzar pegados: el de atrás empuja al que no puede frenar | Dos pegados | `mano`, `cuerda` |
| 11-3 | Un globo o burbuja que se dispara para mover lo que no se alcanza | Uno dispara, otro usa | `poder` |
| 11-4 | Botón con cuenta regresiva que aplana una rampa: uno corre con la llave antes de que vuelva | Reloj corto y dos lugares | `botón` con `modo: tiempo` |
| 12-1 | Techos de púas a dos alturas: solo se pasa agachado o con el escudo del otro | Objetos distintos | `poder`, rayos |
| 12-2 | Ventiladores: uno los sube en ascensor y otro planea hasta la llave | Papeles a la vez | `viento`, `ascensor` |
| 12-3 | Naves por un túnel que se angosta, sin tocar | Todos o ninguno | `alas` |
| 12-4 | Paseo final con un poco de todo y un último botón trampa | Suma de piezas | mezcla |

## PICO PARK 2

Un cuadro cada 12 segundos de un video de casi dos horas y media: lo que pasa entre un cuadro y otro está deducido, y los niveles marcados con (?) se vieron poco.

| Nivel | Qué se hace | Qué pide a todos | Con piezas de TukiPark |
|---|---|---|---|
| 1-1 | Presentación: pozos, piso que se desarma, escalera y un botón | Un botón para el otro | `~`, `botón` |
| 1-2 | Un techo de púas bajo: se pasa empujando una caja que hace de tope | Caja con número | `bloque`, púas arriba |
| 1-3 | Impulsores y una columna de cubos que se corre | Uno abre, otro cruza (?) | `impulsor` |
| 1-4 | Vidas compartidas a la vista, relojes de pared y pisos frágiles | El contador es de todos | vidas compartidas; es idea nueva |
| 2-1 | Todos tienen que ir a cierta distancia; la llave está abajo y vuelven en ascensor | Ascensor con número | `ascensor` |
| 2-2 | Barra que se vacía cuando están pegados o lejos: hay que cuidar la distancia | La distancia entre todos | es idea nueva |
| 2-3 | Atados: cuelgan uno de otro para juntar llaves abajo de un puente | La soga | `cuerda` |
| 2-4 | "No me toques": si se rozan, se gasta la barra; cruzan en ascensor y viento sin tocarse | Lugar justo para todos | es idea nueva: `sin tocarse` |
| 3-1 | Focos que barren el piso: se pasa escondido atrás de otro o en los huecos | Taparse por turno | `sigilo`, rayos |
| 3-2 | Plataforma que solo anda con todos arriba y pasa entre paredes que matan: hay que hacer la forma justa | Plataforma con número y formación | `plataforma` con `requiere`, rayos |
| 3-3 | Lo mismo, pero con una tecla para quedar rígido o flotar | Formación | `plataforma`, `poder` |
| 3-4 | Memoria: se muestran lugares marcados, se tapa una mitad y hay que pararse donde iba cada uno | Un lugar por persona | botones propios; es idea nueva |
| 4-1 | Techo de púas que baja si alguien suelta el botón; la llave está del otro lado del anillo | Uno sostiene, otro corre | `botón`, púas que bajan |
| 4-2 | Sierra que rueda: se corre atrás de cajas y se suben a ellas | Caja con número | `bloque`, bicho |
| 4-3, 4-4 | Púas que aparecen con ritmo entre bloques: cruzan leyendo el patrón, cada uno por su lado | Todos o ninguno | `rayo` con ritmo |
| 5-1 | Sala simétrica con balanzas y monedas contra reloj | Dos lados a la vez | `*`, balanza |
| 5-2 | Pisos en escalera: las cajas de arriba caen y le sirven al de abajo, contra reloj | Uno por piso | `bloque`, `reloj` |
| 5-3 | Galería larga de monedas en pisos partidos; el reloj no perdona | Repartirse las filas | `*`, `reloj` |
| 5-4 | Con una tecla se hacen plataforma para el otro, contra reloj | Uno hace de piso | `crece`, `poder` |
| 6-1 a 6-3 | Naves con disparo: bichos y paredes de bloques de dos colores, cada uno rompe el suyo | Color propio | bloques con `dueno` |
| 6-4 | Jefe volador con puntos débiles arriba y abajo a la vez | Dos frentes | jefes de TukiPark |
| 7-1 | Un cartel dice a quién le toca moverse; los demás quedan clavados | El turno | `turnos` |
| 7-2 | Un fantasma mira cada tanto: todos quietos | Todos quietos | `semaforo` |
| 7-3 | Un cartel tapa la pantalla y hay que apretar para volver a ver, mientras el otro camina a ciegas | Uno mira por otro | `luz`; es idea nueva |
| 7-4 | Fantasma que avanza si nadie lo mira | Repartirse las miradas | `fantasma` |
| 8-1, 8-3 | Tiro al blanco: uno mueve la mira y otro dispara | Un control partido en dos | `compartido` |
| 8-2, 8-4 | Encestar una cantidad contra reloj, uno de cada lado del aro | Una cuota para el grupo | `pelota` |
| 9-1, 9-3 | Vista de arriba: pasar atrás de guardias con linterna, uno mueve lo que tapa | Uno tapa, otro pasa | `sigilo` |
| 9-2, 9-4 | Vista de arriba y atados: enlazar bichos o cruzar pasillos sin trabarse | La soga | `cuerda` |
| 10-1 | Cronómetro que frena cada uno: la suma tiene que caer en un margen chico | La suma de todos | es idea nueva |
| 10-2 | Balanza a los dos lados: el peso de un lado sube al otro | Dos lados a la vez | balanza |
| 10-3 | Con una tecla crecen a lo alto: uno hace de poste y otro cabecea una bolita hasta el caño | Alturas distintas | `tamano`, `pelota` |
| 10-4 | Gravedad invertida para uno y normal para el otro, por el mismo camino | Uno por el techo, otro por el piso | `gravedad` por jugador |
| 11-1, 11-3 | Esquivar una lluvia de tiros con vida compartida hasta que se acabe el reloj | Todos o ninguno | `cañón` |
| 11-2 | Colgados de una soga vertical pasan entre columnas de púas subiendo y bajando juntos | Moverse igual | `compartido`, púas |
| 11-4 | Sala vacía con púas que caen y una cuenta: aguantar | Todos o ninguno | `cañón` |
| 12-1 | Alfombra que avanza sola: saltan y se agachan sin bajarse | Lugar justo | `plataforma`, `camara` |
| 12-2 | Botón que arranca todo: una carrera con cajas de dos colores mientras se corre el piso | Color propio con apuro | `bloque` con `dueno` |
| 12-3 | Ventiladores que levantan a quien salta; ida, llave y vuelta | Papeles que se cambian | `viento` |
| 12-4 | Viento a favor en una bajada con púas; corren sin parar | Todos o ninguno | `viento`, `^` |
| 13-1 | Uno persigue y otro escapa juntando cosas, cada uno en su piso | Papeles distintos | `sigilo` (?) |
| 13-2 | Encuesta: adivinar cómo contestó el grupo entero | Ponerse de acuerdo sin hablar | fuera del género |
| 13-3 | Dos paletas y una pelota: aguantar una cantidad de golpes sin que se vaya | Un lado cada uno | `pelota` |
| 13-4 | Encontrarse entre un montón de caras iguales | Reconocerse | es idea nueva |
| 14-1 | Bomba o carga que mueve lo que no se alcanza; botones a los costados del piso | Uno acciona, otro cruza | `poder`, `botón` |
| 14-2 | Martillo: golpear una cantidad de topos entre todos y un jefe grandote | Una cuota para el grupo | jefes |
| 14-3 | Bloque con cara y púas que se tira encima de quien ve primero | Uno distrae | `bicho`, jefes |
| 14-4 | Gigante que empuja: se lo corre disparando montados uno arriba del otro | Apilarse para llegar | jefes, `crece` |
| 15-1 | Dos sierras sobre rieles y ascensores con número | Ascensor | `ascensor`, bichos |
| 15-2 | Escalera de cajas de colores con un cartel que tapa la pantalla | Color propio | `bloque` con `dueno` |
| 15-3 | Dos jefes a la vez, uno de cada lado | Dos frentes | jefes |
| 15-4 | Hielo, bichos y pozos: el último paseo, sin banderines | Todos o ninguno | `hielo` |

## Qué tienen en común

1. **El número está escrito en la cosa.** La caja o el ascensor muestran cuántos faltan. Nadie tiene que explicar por qué hace falta el que quedó atrás. En TukiPark son las caritas: tienen que verse siempre.
2. **Casi todos los niveles son una sola idea y duran entre 25 y 80 segundos.** Se presenta sin riesgo, se complica una vez y termina.
3. **La fuerza va antes que el botón.** Empujar, pesar, apilarse y llevar a otro aparecen mucho más que "uno aprieta y los demás pasan". Cuando hay un botón, apretarlo cuesta: está lejos, hay apuro o no hay que tocarlo.
4. **Cada mundo cambia una regla del cuerpo:** atados, sin tocarse, por turnos, con una sola tecla cada uno, con color propio. La regla obliga a todos sin poner una puerta.
5. **El accidente es parte del chiste.** Un hombro de más, soltar antes o frenar en seco arrastra al resto, y se ve quién fue.
6. **Repetir es barato.** Se vuelve al inicio en un segundo.

## Cómo se pide a todos

De más a menos parecido a este estilo. Sirve para cumplir la regla de que con uno menos no se pueda.

| Forma | Cuándo conviene |
|---|---|
| Caja, ascensor o plataforma con `todos` | Siempre que el nivel sea de empujar o subir |
| Una regla del cuerpo: `cuerda`, `turnos`, `compartido` | Cuando el nivel entero trata de eso |
| Algo propio para cada uno: semilla, caja o reloj de su color | Saltos, tiempo y destreza |
| Dos lugares a la vez, `mitad` y `resto` | Niveles que se parten en dos caminos |
| Campana: todos menos uno sostienen y uno busca | Cuando arriesgarse solo es lo divertido |
| Campana con los que sobran de la escalera | Torres |

## Ideas para probar que todavía no tenemos

- **Sin tocarse:** una barra de todos que baja mientras dos se rozan. Con ocho en un ascensor es un caos.
- **La suma:** cada uno frena su reloj y el total tiene que caer en una franja.
- **La balanza:** el lado con más gente baja y sube al otro.
- **Techo para unos y piso para otros:** la gravedad dada vuelta solo para la mitad.
- **Aguantar juntos:** una sala corta en la que hay que durar, con espacio justo.
