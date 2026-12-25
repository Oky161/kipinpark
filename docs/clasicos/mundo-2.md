# "Clásicos", mundo 2

| Nivel | Cómo se resuelve | Qué cambia según cuántos juegan | Distinto de la referencia |
|---|---|---|---|
| 2-1 "Colgados de la soga" | Todos atados. Cruzar el primer pozo sin que nadie arrastre al resto. En el segundo, los de adelante cuelgan hasta la lámpara y los de atrás los sostienen y los suben | Con 2: primer pozo de 5 con un cubo en el medio, y soga de 4. Desde 3: pozo de 2 sin cubo, y soga de 3,5. En el segundo cuelga 1 con 2 o 3, cuelgan 2 con 4 a 6 y 3 con 7 u 8 | Los que cuelgan se balancean y rebotan, si son más que los de arriba los arrastran, y contra la pared suben parejo (regla `mece`). Al pasar el borde no se pierde el envión, y con más gente colgando se salta menos |
| 2-2 "Sin frenar" | Armar la torre antes del piso que se cae y cruzar sin parar: el de arriba salta los cubos y junta la lámpara | Con 2, tres cubos, con la lámpara en el primero. Desde 3, uno solo, el de la lámpara, al final del piso que se cae: pasa por abajo la torre sin el de arriba. Su cara de arriba está a 2 casillas del piso con 2, 3 con 3, 4 con 4 y 5, 5 con 6, 6 con 7 y 7 con 8 | Con 6 el cubo está a 5 y no a 6: acá cada uno mide menos de una casilla. Desde 5, el cubo es de media casilla |
| 2-3 "La vuelta al anillo" | Atados, buscar la lámpara abajo a la izquierda, subir, dar toda la vuelta por afuera y entrar al anillo hasta el portal | La soga: 6,5 con 2 y 3, y 3,5 desde 4. Por la lámpara cuelga 1 con 2 y 3, y 2 desde 4. Con 2 y 3 la lámpara está una casilla más abajo: hay que tirarse desde la cabeza de otro, porque desde el borde o saltando del piso no se llega | La misma soga que en 2-1 |
| 2-4 "Todo a cuestas" | Cruzar el piso que se cae unos arriba de otros, con las cajas en la cabeza, y llegar al ascensor con el peso que pide | Con 2: dos cajas y un resorte que las tira a la cabeza. Con 3: una caja. Con 4: una caja y el resorte. Desde 5: ninguna, y un bloque de 2 por 1 para subirse. El ascensor pide 4 con 2 y 3, 5 con 4, y después a todos: hasta con 4, los lugares que faltan son de las cajas. Se cruza en pirámide, de 3 de alto como mucho | El ascensor se traba abajo. Sus lugares son todos iguales: cada uno se llena con una persona o una caja |

## Qué se supuso
Se vieron 2 y 6 jugadores, y 4 en 2-4; lo demás es nuestro.
- 2-1: desde 3 se usa el pozo del video de seis. Cuántos cuelgan con 3, 4, 5, 7 y 8.
- 2-2: un solo cubo con 3, 4, 5, 7 y 8, y su altura, medida con los bots.
- 2-3: que la soga corta valga desde 4. Con 3 tendrían que colgar dos, y se llevarían al único que sostiene.
- 2-4: con 3, una sola caja (tres más una son las 4 que pide). Con 4 se vio en el video: una caja y ascensor para 5. Con 7 y 8, dos en la base de la pirámide.
- 2-3: que desde 4 alcance con dejarse caer, porque cuelgan dos.
- En 2-2 y 2-4 el piso no vuelve: quien se queda quieto arriba se cae y se reinicia.

## Los bots
- En 2-1, con uno solo, si ella trepa él se tira a buscar la lámpara, y si se queda contra la pared le hace ella de escalón. En 2-2, si se para en la punta, el bot se sube.
- En 2-3, el bot no entra al portal hasta que todos hacen pie adentro: entrar corta la soga.
- En 2-4, las cajas las tira de a una cuando la persona ya está del otro lado, sin pedirle un lugar exacto: ella se acomoda según cómo vienen.
- En 2-2 y 2-4, si el piso ya se cayó y quedó atrás alguien, la lámpara o una caja, los bots esperan un segundo y se tiran, para que empiece de nuevo.
- En 2-4, los bots arman la torre donde se paró la persona. Si pasó primero, la caja la recibe ella. Si la torre no avanza en 6 segundos, se bajan y empiezan otra vez.

## Para publicar
- Changelog: la soga guarda el envión al pasar el borde y con carga se salta menos. En "2-3", de a dos o tres, hay que tirarse desde la cabeza de otro, y el bot ya no se va antes. En "2-4", el bot tira las cajas de a una y el ascensor muestra lugares iguales.
- Decisión (2026-12-25): los personajes tienen la cabeza más cuadrada en todo el juego, para que se vea dónde termina cada uno.
