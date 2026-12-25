# "Clásicos", mundo 1

| Nivel | Cómo se resuelve | Qué cambia según cuántos juegan | Distinto de la referencia |
|---|---|---|---|
| 1-1 "La lámpara de paso" | Saltar el primer pozo. En el segundo, la escalera de todos sobre el borde: el de arriba salta y pisa el botón que extiende la plataforma. El ascensor sube con todos y desde ahí se llega a la lámpara | Lo que falta de la plataforma: 3,75 casillas con 2, 4,56 con 3, 5,63 con 4, 6,19 con 5, 7 con 6, 7,81 con 7 y 8,63 con 8, en un pozo de 10. Solo llega el de arriba de la escalera de todos: con uno menos se queda corto. El primer pozo, siempre 2. Con 4, la loma es de 2 casillas; con los demás, de 1 | La loma es de 1 casilla también con dos. Desde 7, el ascensor lleva una casilla más |
| 1-2 "Paredes que se corren" | Una pared descubre la lámpara; la otra cae al pozo y hace de puente. La caja se pasa desde los hombros de alguien, y del otro lado se la acercan al último | La primera pared y la caja piden a la mitad; la segunda, a todos. Desde 4, la lámpara está una casilla más alta | — |
| 1-3 "Con la caja en la cabeza" | Uno sube, saca el puente y queda encerrado arriba con la lámpara. Abajo pisan los botones y le abren la salida | Con 2: escalón a 3, tres cajas y cuatro botones. Con 3 o más: el escalón queda a la altura de la torre, hay una sola caja y un botón por persona. Con 4, dos cajas y cinco botones | Los botones del final son angostos y van separados: cada uno pide una persona o una caja, también con 2 |
| 1-4 "Bajar para subir" | Pasar la pared que va y viene, bajar en el ascensor y volver a subir: con la carga se queda abajo, y sube cuando saltan | El ascensor que baja pide a los dos y, desde 3, a todos menos uno. El último, siempre 2 | Desde 3, la pared deja un refugio de una casilla. Desde 7, el ascensor que baja lleva una casilla más |

## Qué se supuso
- En 1-4, la pared va a 42 píxeles por segundo (antes 20) y los ascensores a 36 (antes 60).

- Con 4, lo que cambia en 1-1 y 1-3 está medido en el video de cuatro jugadores.

## Para publicar
- Changelog: en "1-1", para llegar al botón hace falta la escalera de todos. En "1-3", dos cajas ya no pisan tres botones.
- Decisión (2026-12-25): en 1-1 la distancia se mide con la escalera corrida, con unos 8 píxeles de margen para que una persona pueda hacerlo. Con 5 o más, una escalera de uno menos corrida a la perfección todavía podría llegar.
