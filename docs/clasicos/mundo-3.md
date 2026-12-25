# "Clásicos", mundo 3

| Nivel | Cómo se resuelve | Qué cambia según cuántos juegan | Distinto de la referencia |
|---|---|---|---|
| 3-1 "Dos pisos de semillas" | Juntar las 56 semillas de los dos pisos; las de más arriba, uno subido al otro. La cámara no muestra todo: hay que ponerse de acuerdo y hacer primero un lado y después el otro. Con la última aparece la lámpara en la loma del medio | Dónde arranca cada uno, siempre repartidos a los dos lados del centro. El tiempo: 65 s con 2 y 3, 48 con 4, 55 con 5, 50 desde 6 | El hueco del medio y la altura entre pisos son más grandes, para que pasen varios |
| 3-2 "Contra el reloj" | Empieza con 4 s y cada botón amarillo suma 1. Cada uno arranca en un lugar distinto, con un botón al lado que solo él llega a apretar a tiempo. Unos van por el medio, a la lámpara, y otros por arriba; en la punta de cada pasillo hay una fila de siete botones. Se vuelve con la lámpara al portal, abajo a la derecha | Un botón más por cada uno que se suma, al lado de donde arranca. Con 2 y 3, un cubo de más en el camino de la izquierda. Desde 4 no está | El pasillo del final es más ancho |
| 3-3 "Todo rebota" | Todo el piso es de resortes. Juntar las 55 semillas abre el portal, sin lámpara. A las plataformas altas se llega por los dos cubos del medio, que están un segundo sí y uno no, o subido a otro | Con 2 y 3 están esos dos cubos; desde 4 no, y se sube con ayuda. El tiempo: 39 s con 2 y 3, 33 con 4 y 5, 28 desde 6 | Los dos cubos están una casilla más abajo |
| 3-4 "Escalera de pisos" | Subir los tres pisos y volver con la lámpara. Una caja empujada desde arriba cae y le sirve de escalón al de abajo. Los botones amarillos suman 1 s | Con 2 y 3, tres cajas y 26 s. Con 4, una sola caja, en el piso de arriba, 10 s y botones en todos los pisos: arriba la caja hace de escalón, y en los demás queda uno. Desde 5 no hay cajas: queda uno de escalón en cada piso y hay seis botones más, en los pisos de arriba; 15 s con 5 y 10 desde 6 | Con pocos, el tiempo es más holgado. Con 4, la fila de arriba tiene siete botones y no ocho: el piso es más corto |

## Qué se supuso
Se vieron 2 y 6 jugadores, y 4 en 3-1 y 3-4; lo demás es nuestro.
- Desde cuántos vale lo que se ve con 6: desde 4 en 3-2 y 3-3, y desde 5 en 3-4.
- Los tiempos con 3, 4, 5, 7 y 8, medidos con los bots.
- 3-1: el séptimo y el octavo arrancan al pie de la loma, al lado del tercer par. El tiempo desde 6 subió de 45 a 50 s: ahora se va todos juntos de un lado al otro. Los bots ganan con 12 a 21 s de sobra.
- 3-2: las dos filas del final son de siete botones con cualquier cantidad: en la referencia no se ve que cambien. El séptimo y el octavo arrancan en los pasillos, con su botón. El hongo flojo está con todas las cantidades, aunque con 6 en la referencia no aparece.
- 3-3: los cubos que van y vienen se bajaron una casilla: así se sube de a una hasta la plataforma.
- 3-4: con 3, dos se pueden arreglar con las cajas y el otro ayuda o espera.

## Los bots
- En 3-1 van todos al lado que elija la persona y recién después al otro. Cada persona va en pareja con un bot. Si ella se queda quieta debajo de una semilla alta, él se le sube; si se queda lejos, no la esperan.
- En 3-1, si la persona va primero a la derecha, con seis bots puede hacer falta un segundo intento.
- En 3-2 cada bot aprieta el botón que tiene al lado y sigue por su pasillo; los de adelante frenan para no dejar atrás a nadie con la cámara.
- En 3-3 los bots toman primero los lugares de arriba.
- En 3-4, si la persona se queda parada al pie de un piso, el bot se le sube; si ella no hace nada, baja y le hace de escalón.
- En 3-4 con una persona que se adelanta a subir y un solo bot, puede hacer falta un segundo intento: el tiempo no perdona.

## Para los niveles originales
Lo que convendría llevarles cuando se revisen.
- El botón que suma puede reemplazar al reloj de 15 s: es una sola pieza y los segundos se eligen en cada nivel.
- El puente que se turna solo, donde hoy hace falta un botón con tiempo.

## Para publicar
Se pasa a su lugar al publicar, y esta sección se borra.
- Changelog: Mundo 3 de "Clásicos", con cuatro niveles contra reloj. Botones amarillos que suman segundos. Cubos que van y vienen solos. Con muchas naranjas, el portal se llena de color a medida que las juntan.
- Decisiones: el botón que suma tiempo es un solo componente y los segundos son un dato de cada nivel. Los dos cubos del medio de "Todo rebota" están un segundo sí y uno no. Sin preguntar, por parecido con la referencia: "Todo rebota" va sin lámpara y en "Contra el reloj" cada uno arranca en un lugar distinto, con un botón propio al lado.
- Decisiones, por las correcciones del 2026-12-25: en "Dos pisos de semillas" la cámara no muestra todo el nivel y se arranca repartidos a los dos lados del centro. En "Clásicos" el cartel de arriba no cuenta las semillas: alcanza con el portal, que con más de 25 se llena de abajo hacia arriba. Todos los botones que suman miden lo mismo, uno por casilla. La fuerza de un hongo se puede elegir en cada nivel.
- Roadmap: mundo 3 de "Clásicos" hecho.
