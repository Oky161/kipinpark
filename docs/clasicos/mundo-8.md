# "Clásicos", mundo 8

Dos juegos, cada uno en dos versiones: un tablero común donde cada jugador baja su pieza, y pelotas que se devuelven con la cabeza para romper ladrillos.

| Nivel | Cómo se resuelve | Qué cambia según cuántos juegan | Distinto de la referencia |
|---|---|---|---|
| 8-1 "Diez filas" | Completar diez filas entre todos en un tablero de 15 x 18 con cuatro entradas. Al llegar a cero se abre el portal. No hay lámpara | El tablero, la velocidad y las diez filas son iguales. Con 2 a 4, una entrada para cada uno; con 5 a 8, de a cuatro por tanda | El contador va en el cartel de arriba. Las casillas son más chicas comparadas con los personajes |
| 8-2 "De cabeza" | Cuatro pelotas esperan quietas. Se largan de un salto y se devuelven con la cabeza hasta romper las tres filas de ladrillos. Después aparece la lámpara y se va al portal | Nada: mismas pelotas y ladrillos. Con más, hay más cabezas | Los personajes quedan algo más chicos, y las pelotas esperan una casilla más abajo para que se alcancen de un salto |
| 8-3 "Cada vez más rápido" | Como 8-1, más rápido desde el arranque, y cada fila lo apura otro poco | Como 8-1 | Como 8-1 |
| 8-4 "Se apuran" | Como 8-2 con una fila más y dos bloques fijos en el medio. Los dos ladrillos con "!" aceleran todas las pelotas | Nada, como 8-2 | Como 8-2 |

## Decidido por el usuario
- 8-1 y 8-3 con 5 a 8: por tandas de cuatro. Primero unos cuatro, después los otros y vuelta a empezar.
- Si la pila tapa una entrada, o si se pierden las cuatro pelotas, el nivel se reinicia. Cada pelota que toca el piso se pierde.
- El ladrillo con "!" acelera las pelotas.
- Al probar 8-2 y 8-4: la pelota sale para el lado del que se le pega, más rápido cuanto más fuerte, y nunca deja de poder tocarse. Al dar en el piso tiene su animación.
- Cada uno de los primeros cuatro sale justo debajo de una pelota. Del quinto en adelante, repartidos.

## Qué se supuso
- Que la tanda siguiente sale cuando se apoyó toda la anterior. Con 5, 6 o 7 la ronda sigue de largo: con 5, la segunda tanda es el quinto y los tres primeros.
- Que con 2 o 3 se usan las entradas del medio.
- Cuánto acelera el "!": un cuarto más cada uno, y se suman.
- Cuánto pesa el envión: quieto sale a la velocidad del nivel; caminando contra ella, hasta un tercio más; con el salto entero, hasta el doble. Le dura hasta que alguien le vuelva a pegar.
- Que de costado sale casi acostada, apenas para arriba, y que pisándola desde arriba baja.
- Que rotos todos los ladrillos las pelotas que quedan desaparecen.
- Las velocidades de las piezas y de las pelotas, estimadas de las capturas. En el original, con 2, 8-1 lleva unos 115 s, 8-2 unos 138, 8-3 unos 97 y 8-4 unos 90.
- 8-3 arranca a 0,30 s por casilla, no a 0,35: jugándolo se sentía lento.
- La lámpara de 8-2 y 8-4 aparece al costado del portal, a un salto. En el original sale centrada sobre la puerta, pero nuestro portal es más alto y ahí se confundía con la copa.

## Los bots
- Piezas: cada uno elige el lugar que deja el tablero más parejo, cuenta con el de los que ya eligieron y trata de no cruzarse. Si uno le tapa el paso, elige de nuevo. A veces pierden: solos, hasta 3 de cada 80 partidas en las pruebas.
- Pelotas: cada uno va a la que cae más cerca y apunta a un ladrillo. Si una persona ya va para una, se la dejan. La primera la larga la persona; si no lo hace, después de un rato la largan ellos. Tras varias devoluciones sin romper nada cambian el ángulo, para que el rebote no se repita.
- Para la lámpara salta uno que no tenga a nadie en la cabeza.

## Para los niveles originales
- `bocas` y `apura` en `encastre` sirven en cualquier nivel con piezas.
- `fronton`, y `color` y `apura` en los ladrillos, son la base para el mundo 9.
