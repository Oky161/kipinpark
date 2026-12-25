# "Clásicos", mundo 4

| Nivel | Cómo se resuelve | Qué cambia según cuántos juegan | Distinto de la referencia |
|---|---|---|---|
| 4-1 "Lluvia de rayos" | Uno lleva un escudo de frente y va adelante por el pozo del rayo acostado; después, los que lo llevan sobre la cabeza abren camino bajo la lluvia y el resto cruza pegado, debajo de ellos | Siempre uno de frente. Sobre la cabeza, 1 con 2 a 4, 2 con 5 y 6 y 3 con 7 y 8 | El segundo objeto es un escudo acostado sobre la cabeza y no un paraguas (decisión del usuario) |
| 4-2 "Vuelo en fila" | Cada uno en su nave, y salen ya en el aire. El nivel pasa solo hacia la izquierda y nadie queda quieto: hay que pasar los túneles sin tocar lo rojo, empujar entre todos la caja que tapa uno (sale, cae y desaparece) y juntar la lámpara. Al final el nivel frena, con la puerta a la vista, y se entra con calma | La caja pide a todos. Desde 4, el túnel y la caja son más altos, para que entren todos empujando | Tocar lo rojo reinicia el nivel para todos (decisión del usuario) |
| 4-3 "Sobre la hora" | Cada uno sale a la izquierda de su botón y frena su reloj, que baja desde 10, pisándolo lo más tarde que se anime. Si la suma entra en el margen, aparece la lámpara. Si no, se pone rojo el reloj de quien falló, o todos si la que no entra es la suma, cada uno vuelve de un salto a su lugar y empieza otra ronda | El margen: 0,80 con 2, 1,27 con 3, 1,60 con 4, 2,22 con 5, 2,69 con 6, 3,16 con 7 y 3,64 con 8. Desde 5 hay un piso de arriba, con los botones del 5 al 8 | Nada |
| 4-4 "A medida" | Achicarse para pasar debajo de la primera pared. Uno crece un poco, los chicos se le suben, termina de crecer y los lleva hasta la pared alta, donde entran por el hueco. Arriba juntan la lámpara y empujan la columna, que cae, tapa el foso y abre la puerta al grande | La columna pide a todos menos uno. Lo demás es igual | La columna aprieta un botón en el fondo del foso, y ese botón abre la pared del grande |

## Qué se supuso
Se vieron 2 y 6 jugadores, y 4 en 4-1 y 4-3; lo demás es nuestro.
- 4-1: cuántos escudos con 3, 5, 7 y 8, a partir del ejemplo del usuario para 6 (uno de frente y dos sobre la cabeza).
- 4-2: que el túnel más alto valga desde 4.
- 4-2: que el nivel pase a 2 casillas por segundo. Quien no toca nada queda quieto en la pantalla. Si no empujan la caja a tiempo, el borde aplasta al que quedó trabado y empiezan todos de nuevo; si la lámpara sale de la pantalla sin que nadie la agarre, también, porque ya no se podría ganar.
- 4-3: que quien frenó tan temprano que ya solo se pasa del margen es el que falló, y el rojo sale en el momento. Que el rojo dure un segundo y medio, y el salto de vuelta, poco más de medio. El total se pone rojo solo si fallaron todos.
- 4-4: que el botón sea del primero que lo pisa, hasta que se baja. El que se para al lado no cuenta ni suma, y cuando queda libre pasa al que esté más encima. Nadie usa dos a la vez.
- 4-3: el margen con 3, 5, 7 y 8, en línea recta entre los dos que se ven. Que el piso de arriba aparezca desde 5.
- 4-4: hasta cuánto se crece (tres casillas) y se achica (un tercio), y el ritmo. Empujan lo mismo midan lo que midan.

## Los bots
- 4-1: si la persona lleva un escudo, los que no tienen la siguen debajo.
- 4-2: cada uno guarda su lugar en la pantalla, se ponen en fila para los túneles y empujan todos la caja. Si nadie va por la lámpara, va uno.
- 4-3: al principio frenan con bastante error y mejoran con cada ronda; en las pruebas sale entre la primera y la tercera. El reloj de la persona sigue contando en la suma.
- 4-4: si la persona creció, los bots se achican y se le suben. Si no crece nadie, crece uno de ellos. En los botones van de a uno: el que sigue espera al lado.

## Para los niveles originales
Lo que convendría llevarles cuando se revisen.
- Los botones de tamaño que van de a poco: dejan elegir la altura justa, y un grande hace de escalón.
- Escudos puestos desde el arranque, con uno para cada lado del que viene el peligro.

## Para publicar
Se pasa a su lugar al publicar, y esta sección se borra.
- Changelog: "Clásicos" suma el "Mundo 4": escudos contra una lluvia de rayos, naves, relojes para frenar a tiempo y botones que te achican y te agrandan.
- Decisiones (2026-12-25):
  - 4-1: en vez de paraguas, un escudo acostado sobre la cabeza. Con 6, uno de frente y dos de arriba; el resto se escala desde ahí.
  - 4-2: tocar las paredes rojas mata y reinicia el nivel para todos.
  - 4-3: cada uno frena su cuenta, con la suma a la vista y sin perder si falla. Los bots afinan con cada ronda.
  - 4-4: los botones "−" y "+" cambian a quien los pisa.
- Correcciones (2026-12-25). Changelog: en "Vuelo en fila" el nivel avanza solo, las naves salen en el aire y la caja cae al vacío; en "Sobre la hora" cada uno sale al lado de su botón y se marca solo a quien falló; en "A medida" los botones se hunden, son de a uno, y el cambio de tamaño se ve parejo.
- Decisiones de las correcciones:
  - 4-2: la pantalla no sigue a nadie, pasan las paredes; las naves se mueven dentro de la pantalla y al llegar a la puerta todo frena. Sin piso en ningún lado. La caja, una vez empujada, cae y desaparece.
  - 4-3: cada uno sale a la izquierda de su botón. En rojo solo quien falló o no llegó; todos, si apretaron todos y no entra la suma. Al fallar vuelven de un salto a su lugar.
  - 4-4: los cambiadores de tamaño son botones con su color y su signo, de un solo jugador cada uno, y los dos se usan a la vez.
- Roadmap: "Mundo 4" de "Clásicos", hecho. Las naves y los escudos sirven para el 12, y los tamaños para el 10.
