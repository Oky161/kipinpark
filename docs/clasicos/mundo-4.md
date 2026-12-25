# "Clásicos", mundo 4

| Nivel | Cómo se resuelve | Qué cambia según cuántos juegan | Distinto de la referencia |
|---|---|---|---|
| 4-1 "Lluvia de rayos" | Uno lleva un escudo de frente y va adelante por el pozo del rayo acostado; después, los que lo llevan sobre la cabeza abren camino bajo la lluvia y el resto cruza pegado, debajo de ellos | Siempre uno de frente. Sobre la cabeza, 1 con 2 y 3, 2 con 4 a 6 y 3 con 7 y 8 | El segundo objeto es un escudo acostado sobre la cabeza y no un paraguas (decisión del usuario) |
| 4-2 "Vuelo en fila" | Cada uno en su nave. Pasar los túneles sin tocar lo rojo, empujar entre todos la caja que tapa uno, juntar la lámpara y llegar al portal | La caja pide a todos. Desde 4, el túnel y la caja son más altos, para que entren todos empujando | Tocar lo rojo reinicia el nivel para todos (decisión del usuario) |
| 4-3 "Sobre la hora" | Cada uno frena su reloj, que baja desde 10, pisando el botón de su color lo más tarde que se anime. Si la suma entra en el margen, aparece la lámpara; si no, vuelven a empezar | El margen: 0,80 con 2, 1,27 con 3, 1,75 con 4, 2,22 con 5, 2,69 con 6, 3,16 con 7 y 3,64 con 8. Desde 5 hay un piso de arriba, con los botones del 5 al 8 | Los escalones para subir al piso de arriba |
| 4-4 "A medida" | Achicarse para pasar debajo de la primera pared. Uno crece un poco, los chicos se le suben, termina de crecer y los lleva hasta la pared alta, donde entran por el hueco. Arriba juntan la lámpara y empujan la columna, que cae, tapa el foso y abre la puerta al grande | La columna pide a todos menos uno. Lo demás es igual | La columna aprieta un botón en el fondo del foso, y ese botón abre la pared del grande |

## Qué se supuso
Se vieron 2 y 6 jugadores; lo demás es nuestro.
- 4-1: cuántos escudos con 3, 4, 5, 7 y 8, a partir del ejemplo del usuario para 6 (uno de frente y dos sobre la cabeza).
- 4-2: que el túnel más alto valga desde 4.
- 4-3: el margen con 3, 4, 5, 7 y 8, en línea recta entre los dos que se ven. Que el piso de arriba aparezca desde 5.
- 4-4: hasta cuánto se crece (tres casillas) y se achica (un tercio), y el ritmo. Empujan lo mismo midan lo que midan.

## Los bots
- 4-1: si la persona lleva un escudo, los que no tienen la siguen debajo.
- 4-3: al principio frenan con bastante error y mejoran con cada ronda; en las pruebas sale entre la primera y la tercera. El reloj de la persona sigue contando en la suma.
- 4-4: si la persona creció, los bots se achican y se le suben. Si no crece nadie, crece uno de ellos.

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
- Roadmap: "Mundo 4" de "Clásicos", hecho. Las naves y los escudos sirven para el 12, y los tamaños para el 10.
