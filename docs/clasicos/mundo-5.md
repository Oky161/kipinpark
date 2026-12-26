# "Clásicos", mundo 5

Un solo personaje para todos en los cuatro niveles.

| Nivel | Cómo se resuelve | Qué cambia según cuántos juegan | Distinto de la referencia |
|---|---|---|---|
| 5-1 "A tres manos" | Cada uno tiene parte de las teclas. Pasar los pozos y los bichos, con un banderín después del primer pozo, juntar la lámpara y volver al portal. Morir sin banderín reinicia el nivel | Solo el reparto: con 2, uno tiene dos teclas; con 3, una cada uno; desde 4, cada tecla la comparten 2 o 3 y anda si la aprietan todos | |
| 5-2 "Te toca" | El personaje cambia de dueño en cada salto. Los botones suben los saltos de 2 a 4 y a 8, y con 8 se sube a la lámpara y a la salida | Nada: van rotando, y los números son iguales con 2 o con 8 | El techo termina dos casillas después de la última plataforma: en el video no se veía claro |
| 5-3 "Con paciencia" | Como 5-1 pero más largo, con dos plataformas que suben y bajan, un tubo y un banderín. Desde la última repisa hay que dejarse caer a la segunda plataforma y subir con ella a los bloques. La lámpara está al fondo y la salida, por abajo | Como 5-1 | Los cubos y las repisas son más bajos, porque acá se salta 1,6 casillas. La planta del tubo es un rayo que se prende y se apaga. La repisa de abajo es de media casilla. El portal va a la izquierda de esa repisa y no debajo: el nuestro mide tres casillas y la taparía |
| 5-4 "Diez saltos" | Diez saltos por vuelo, uno cada uno. Cruzar el pozo de púas, tocar el banderín, bajar a la lámpara y pasar por abajo del bloque con púas, que apuntan para abajo | Nada, como 5-2 | |

## Decidido por el usuario
- De mano en mano (5-2 y 5-4): pasa en cada salto, en ronda. En el piso se recarga y sigue quien lo tenía.
- Morir (todo "Clásicos"): sin banderín, tocar púas o un bicho reinicia el nivel para todos y la muerte suma solo a quien los tocó. En 5-1 y 5-3 el personaje es de todos, así que suma a todos.
- Quien vuelve cayendo del cielo no se mueve de costado hasta hacer pie.
- En 5-2 y 5-4 no va nada en el cartel de arriba: el personaje no comparte el salto, cambia de dueño.
- Teclas (5-1 y 5-3): todos juntos, como `compartido`: una tecla de varios anda solo si la aprietan todos.
- 5-1 y 5-3: las teclas cambian también al volver en el banderín, y el azar es de verdad: con 2, a uno le pueden tocar los dos costados y al otro solo saltar. Antes una regla nuestra lo impedía.

## Qué se supuso
No había referencia de seis jugadores: todo lo que pasa desde 3 es nuestro.
- Que con más jugadores no cambia el mapa ni la cantidad de saltos.
- Que al volver de una muerte en 5-4 empieza de nuevo la ronda, por el primero. Caerse en 5-2 no la cambia.
- Que quien saltó decide el alto de ese salto, aunque el personaje ya sea de otro.
- Que con un banderín tocado, púas, bichos y rayos devuelven ahí. En 5-2 no hay banderines ni púas: el vacío devuelve al último piso firme.
- Que en 5-4 la muerte también les suma a todos, aunque el personaje lo tenga uno: la regla es la de `compartido`.
- Que en 5-2 y 5-4 se ve a quién le toca por el color, el cuerpo y el nombre del personaje, también si es un bot.
- Que la segunda plataforma de 5-3 baja casi hasta las púas (sube cinco casillas): así se la alcanza cayendo y no saltando.

## Los bots
- En 5-1 y 5-3 aprietan su parte y, si comparten una tecla, esperan a la persona. Si alguien tira para atrás un rato, frenan.
- Caminan de corrido: mantienen la tecla hasta el borde y, si hay que esperar, se quedan quietos y arrancan una sola vez. Con una persona y un bot, 5-1 pasó de 7 cambios de tecla por segundo a menos de 2; lo cuida una prueba.
- Si la persona salta antes de tiempo y no se llega, sueltan el costado para caer donde estaban.
- En el rayo de 5-3 saltan si queda tiempo para pasar apagado, o si la persona ya está saliendo del borde.
- En 5-2 y 5-4 aprietan solo cuando el personaje es de ellos. Si le toca a una persona, la esperan: hasta que no salte, no sigue nadie.

## Para los niveles originales
- `relevo`, `reaparecer: "siempre"` y `reaparecer: "posta"` sirven en cualquier nivel. `relevo` es la regla del mundo 7.
