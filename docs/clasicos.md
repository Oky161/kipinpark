# "Clásicos": qué se copió y qué se supuso

La referencia son videos de dos jugadores y uno de seis; la comparación de los dos está en `docs/escalado.md`. Con 2 y con 6 se sigue lo que se vio. Entre medio, y con 7 y 8, la cuenta es nuestra. Los nombres, las pistas y el arte son propios.

| Nivel | Cómo se resuelve | Qué cambia según cuántos juegan | Distinto de la referencia |
|---|---|---|---|
| 1-1 "La lámpara de paso" | Saltar el primer pozo. En el segundo, la escalera de todos sobre el borde: el de arriba salta y pisa el botón que extiende la plataforma. El ascensor sube con todos y desde ahí se llega a la lámpara | Lo que falta de la plataforma: 3 casillas con 2 y unas 0,6 más por persona, hasta 6,75 con 8. El primer pozo, siempre 2 | La loma es de 1 casilla también con dos. Desde 7, el ascensor lleva una casilla más |
| 1-2 "Paredes que se corren" | Una pared descubre la lámpara; la otra cae al pozo y hace de puente. La caja se pasa desde los hombros de alguien, y del otro lado se la acercan al último | La primera pared y la caja piden a la mitad; la segunda, a todos. Desde 4, la lámpara está una casilla más alta | — |
| 1-3 "Con la caja en la cabeza" | Uno sube, saca el puente y queda encerrado arriba con la lámpara. Abajo pisan los botones y le abren la salida | Con 2: escalón a 3, tres cajas y cuatro botones. Con 3 o más: el escalón queda a la altura de la torre, hay una sola caja y un botón por persona | Los botones de 3 o más van separados |
| 1-4 "Bajar para subir" | Pasar la pared que va y viene, bajar en el ascensor y volver a subir: con la carga se queda abajo, y sube cuando saltan | El ascensor que baja pide a los dos y, desde 3, a todos menos uno. El último, siempre 2 | Desde 3, la pared deja un refugio de una casilla. Desde 7, el ascensor que baja lleva una casilla más |
| 2-1 "Colgados de la soga" | Todos atados. Cruzar el primer pozo sin que nadie arrastre al resto. En el segundo, los de adelante cuelgan hasta la lámpara y los de atrás los sostienen y los suben | Con 2: primer pozo de 5 con un cubo en el medio, y soga de 4. Desde 3: pozo de 2 sin cubo, y soga de 3,5. En el segundo cuelga 1 con 2 o 3, cuelgan 2 con 4 a 6 y 3 con 7 u 8 | Los que cuelgan se balancean y rebotan, si son más que los de arriba los arrastran, y contra la pared suben parejo (regla `mece`) |
| 2-2 "Sin frenar" | Armar la torre antes del piso que se cae y cruzar sin parar: el de arriba salta los cubos y junta la lámpara | Con 2, tres cubos, con la lámpara en el primero. Desde 3, uno solo, el de la lámpara, al final del piso que se cae: pasa por abajo la torre sin el de arriba. Su cara de arriba está a 2 casillas del piso con 2, 3 con 3, 4 con 4 y 5, 5 con 6, 6 con 7 y 7 con 8 | Con 6 el cubo está a 5 y no a 6: acá cada uno mide menos de una casilla. Desde 5, el cubo es de media casilla |
| 2-3 "La vuelta al anillo" | Atados, buscar la lámpara abajo a la izquierda, subir, dar toda la vuelta por afuera y entrar al anillo hasta el portal | La soga: 6,5 con 2 y 3, y 3,5 desde 4. Por la lámpara cuelga 1 con 2 y 3, y 2 desde 4 | La misma soga que en 2-1 |
| 2-4 "Todo a cuestas" | Cruzar el piso que se cae unos arriba de otros, con las cajas en la cabeza, y llegar al ascensor con el peso que pide | Con 2: dos cajas y un resorte que las tira a la cabeza. Con 3: una caja. Desde 4: ninguna, y un bloque de 2 por 1 para subirse. El ascensor pide 4 hasta con 4, y después a todos: con 2 y 3, los lugares que faltan son de las cajas. Se cruza en pirámide, de 3 de alto como mucho | El ascensor se traba abajo |

## Mundo 2: qué se supuso
Se vieron 2 y 6 jugadores; lo demás es nuestro.
- 2-1: desde 3 se usa el pozo del video de seis. Cuántos cuelgan con 3, 4, 5, 7 y 8.
- 2-2: un solo cubo con 3, 4, 5, 7 y 8, y su altura, medida con los bots.
- 2-3: que la soga corta valga desde 4. Con 3 tendrían que colgar dos, y se llevarían al único que sostiene.
- 2-4: con 3, una sola caja (tres más una son las 4 que pide). Con 4, ninguna. Con 7 y 8, dos en la base de la pirámide.
- En 2-2 y 2-4 el piso no vuelve: quien se queda quieto arriba se cae y se reinicia.

## En los ocho
- Quien cae al vacío no hace perder a nadie: vuelve a caer del cielo en el último suelo firme que pisó. Va en 1-1, 1-3, 2-1 y 2-3, los que tienen vacío. Los pinchos de 2-2 y 2-4 siguen reiniciando, porque el piso ya no vuelve. Que conserve la lámpara es un supuesto.
- En 1-4, la pared va a 42 píxeles por segundo (antes 20) y los ascensores a 36 (antes 60).
- Regla `pesa`: con una caja o una persona en la cabeza no se salta, como en la referencia. Arriba de otro que camina se va a una vez y media, por cuenta nuestra.
- Los bots se acomodan a la persona. En 2-1, con uno solo, si ella trepa él se tira a buscar la lámpara, y si se queda contra la pared le hace ella de escalón. En 2-2, si se para en la punta, el bot se sube.
- En 2-2 y 2-4, si el piso ya se cayó y quedó atrás alguien, la lámpara o una caja, los bots esperan un segundo y se tiran, para que empiece de nuevo.
- En 2-4, los bots arman la torre donde se paró la persona. Si pasó primero, la caja la recibe ella y no la tiran hasta que esté en su lugar. Si la torre no avanza en 6 segundos, se bajan y empiezan otra vez.

## Con uno menos
Dejando a uno quieto en el inicio los bots no ganan ninguno de los ocho (`tools/sin-uno.js`), y uno solo tampoco (`tools/solo.js`). No demuestra que no se pueda.
