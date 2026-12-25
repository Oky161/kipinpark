# "Clásicos", mundo 5

Un solo personaje para todos en los cuatro niveles.

| Nivel | Cómo se resuelve | Qué cambia según cuántos juegan | Distinto de la referencia |
|---|---|---|---|
| 5-1 "A tres manos" | Cada uno tiene parte de las teclas. Pasar los pozos y los bichos, con un banderín después del primer pozo, juntar la lámpara y volver al portal | Solo el reparto: con 2, uno tiene dos teclas; con 3, una cada uno; desde 4, cada tecla la comparten 2 o 3 y anda si la aprietan todos | Morir vuelve al banderín sin reiniciar |
| 5-2 "Te toca" | El personaje cambia de dueño en cada salto. Los botones suben los saltos de 2 a 4 y a 8, y con 8 se sube a la lámpara y a la salida | Nada: van rotando, y los números son iguales con 2 o con 8 | El techo termina dos casillas después de la última plataforma: en el video no se veía claro |
| 5-3 "Con paciencia" | Como 5-1 pero más largo, con dos plataformas que suben y bajan, un tubo y un banderín. La lámpara está al fondo y la salida, por abajo | Como 5-1 | Los cubos y las repisas son más bajos, porque acá se salta 1,6 casillas. La planta del tubo es un rayo que se prende y se apaga. La repisa de abajo es de media casilla |
| 5-4 "Diez saltos" | Diez saltos por vuelo, uno cada uno. Cruzar el pozo de púas, tocar el banderín, bajar a la lámpara y pasar por abajo del bloque con púas | Nada, como 5-2 | |

## Decidido por el usuario
- De mano en mano (5-2 y 5-4): pasa en cada salto, en ronda. En el piso se recarga y sigue quien lo tenía.
- Teclas (5-1 y 5-3): todos juntos, como `compartido`: una tecla de varios anda solo si la aprietan todos.

## Qué se supuso
No había referencia de seis jugadores: todo lo que pasa desde 3 es nuestro.
- Que con más jugadores no cambia el mapa ni la cantidad de saltos.
- Que al volver de una muerte en 5-4 empieza de nuevo la ronda, por el primero. Caerse en 5-2 no la cambia.
- Que quien saltó decide el alto de ese salto, aunque el personaje ya sea de otro.
- Que púas y bichos devuelven al banderín, en vez de reiniciar.

## Los bots
- En 5-1 y 5-3 aprietan su parte y, si comparten una tecla, esperan a la persona. Si alguien tira para atrás un rato, frenan.
- En 5-2 y 5-4 aprietan solo cuando el personaje es de ellos. Si le toca a una persona, la esperan: hasta que no salte, no sigue nadie.

## Para los niveles originales
- `relevo` y `reaparecer: "siempre"` sirven en cualquier nivel. `relevo` es la regla del mundo 7.

## Para publicar
- Huellas: además de las 24 del mundo, cambian 44 "roto" de otros niveles y la de `validar` con los carteles, solo porque un mensaje de `validar` enumera los carteles y se sumó `relevo`. Si otro mundo también suma un cartel, se rehacen después de juntar.
- `tests/reglas/niveles.ts`: los niveles de "Clásicos" pueden llevar banderín aunque midan menos de 90, porque el original los tiene.
- 5-1 no lleva cartel: `compartido` ya se explica en la campaña, y cada cosa se explica una sola vez.
- Changelog: "Clásicos": "Mundo 5", con cuatro niveles de un solo personaje para todos. Regla nueva: el personaje pasa de mano en mano con cada salto, y arriba de la cabeza se ve cuántos quedan.
- Decisiones: las dos de "Decidido por el usuario".
- Roadmap: "Mundo 5" hecho.
