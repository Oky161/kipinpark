# "Clásicos", mundo 3

| Nivel | Cómo se resuelve | Qué cambia según cuántos juegan | Distinto de la referencia |
|---|---|---|---|
| 3-1 "Dos pisos de semillas" | Juntar las 56 semillas de los dos pisos; las de más arriba, uno subido al otro. Con la última aparece la lámpara en la loma del medio | El tiempo: 65 s con 2 y 3, 55 con 4 y 5, 45 desde 6 | El hueco del medio es más angosto |
| 3-2 "Contra el reloj" | Empieza con 7 s y cada botón amarillo suma 1. La mitad arranca arriba y la otra abajo: unos van por el medio, a la lámpara, y otros por arriba. Se vuelve con ella al portal, abajo a la derecha | Con 2 y 3, un cubo de más en el camino de la izquierda. Desde 4 no está | El pasillo del final es más ancho |
| 3-3 "Todo rebota" | Todo el piso es de resortes. Juntar las 55 semillas abre el portal, sin lámpara. A las plataformas altas se llega por los dos cubos del medio, que están un segundo sí y uno no, o subido a otro | Con 2 y 3 están esos dos cubos; desde 4 no, y se sube con ayuda. El tiempo: 39 s con 2 y 3, 33 con 4 y 5, 28 desde 6 | Los dos cubos están una casilla más abajo |
| 3-4 "Escalera de pisos" | Subir los tres pisos y volver con la lámpara. Una caja empujada desde arriba cae y le sirve de escalón al de abajo. Los botones amarillos suman 1 s | Hasta 4, tres cajas y 26 s. Desde 5 no hay cajas: queda uno de escalón en cada piso y hay seis botones más, en los pisos de arriba; 15 s con 5 y 10 desde 6 | Con pocos, el tiempo es más holgado |

## Qué se supuso
Se vieron 2 y 6 jugadores; lo demás es nuestro.
- Desde cuántos vale lo que se ve con 6: desde 4 en 3-2 y 3-3, y desde 5 en 3-4.
- Los tiempos con 3, 4, 5, 7 y 8, medidos con los bots.
- 3-1: el hueco del medio se achicó una casilla de cada lado.
- 3-3: los cubos que van y vienen se bajaron una casilla: así se sube de a una hasta la plataforma.
- 3-4: con 3 y 4, dos se pueden arreglar con las cajas y los demás ayudan o esperan.

## Los bots
- En 3-1 cada persona va en pareja con un bot. Si ella se queda quieta debajo de una semilla alta, él se le sube; si se queda lejos, no la esperan.
- En 3-3 los bots toman primero los lugares de arriba.
- En 3-4, si la persona se queda parada al pie de un piso, el bot se le sube; si ella no hace nada, baja y le hace de escalón.
- En 3-4 con una persona que se adelanta a subir y un solo bot, puede hacer falta un segundo intento: el tiempo no perdona.

## Para los niveles originales
Lo que convendría llevarles cuando se revisen.
- El botón que suma puede reemplazar al reloj de 15 s: es una sola pieza y los segundos se eligen en cada nivel.
- El puente que se turna solo, donde hoy hace falta un botón con tiempo.

## Para publicar
Se pasa a su lugar al publicar, y esta sección se borra.
- Changelog: Mundo 3 de "Clásicos", con cuatro niveles contra reloj. Botones amarillos que suman segundos. Cubos que van y vienen solos.
- Decisiones: el botón que suma tiempo es un solo componente y los segundos son un dato de cada nivel. Los dos cubos del medio de "Todo rebota" están un segundo sí y uno no. Sin preguntar, por parecido con la referencia: "Todo rebota" va sin lámpara y en "Contra el reloj" el equipo arranca en dos lugares.
- Roadmap: mundo 3 de "Clásicos" hecho.
