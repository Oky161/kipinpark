# "Clásicos", mundo 6

Cajas con dueño, ascensores para todos y botones que no se pisan.

| Nivel | Cómo se resuelve | Qué cambia según cuántos juegan | Distinto de la referencia |
|---|---|---|---|
| 6-1 "Torre a medida" | Ocho cajas, cada una de un dueño. Dos se usan de escalón para pasar la primera pared; las otras se dejan caer una sobre otra, de la más ancha a la más finita, y la torre queda inclinada como una escalera. Se sube por ella al paredón, se junta la lámpara y se llega al portal | Las cajas son siempre ocho y cambian los dueños. Con 2, dos y seis, como en el original; con 8, una cada uno |  |
| 6-2 "Escalera de colores" | Subir juntos en el ascensor, saltar las púas y correr las ocho tablas de la pila, cada una un poco menos que la de abajo, hasta armar la escalera. Arriba están la lámpara y el paredón. La cámara avanza sola y apura | El ascensor pide a todos. Las tablas son siempre ocho, repartidas en ronda | Los pozos de púas miden 2 casillas y no 1,5 |
| 6-3 "Tres viajes" | Tres ascensores seguidos que solo suben con todos arriba | Piden a todos. El ancho no cambia: los que no entran se apilan | |
| 6-4 "Los siete rojos" | Cruzar siete botones rojos, cada vez más juntos, sin pisar ninguno: el que pisa uno reinicia el nivel para todos. La lámpara está alta, en el medio | Nada | |

## Decidido por el usuario
Correcciones del 2026-12-25, después de jugarlo:
- 6-1: las cajas pesan, y no se acomodan solas: la caída la calculan los jugadores.
- 6-2: tablas más grandes, de ancho y de alto, y cámara que avanza sola, para que haya apuro.
- 6-3: si uno viene cayendo y otro le salta de abajo, manda el de arriba.
- 6-3: si uno muere, los demás siguen jugando mientras reaparece.

Segunda ronda, del 2026-12-25:
- 6-1: las cajas también se mueven en el aire, y también las mueve quien va cayendo.
- 6-2: el tramo final es más largo, para que haya que empujar los bloques de verdad.

## Qué se supuso
- 6-1: todas las cajas tienen `peso` 2. Tardan en arrancar y se deslizan al soltarlas. Una mal tirada puede dejar la torre sin escalón, y hay que reiniciar.
- 6-1: "en el aire" vale de las dos maneras (`empujaEnAire`): saltando contra una caja apoyada, y empujando la que está cayendo, que responde más rápido y se puede frenar o devolver desde el otro lado. Sigue moviéndola solo su dueño. Vale solo en este nivel: en 6-2, al trepar la escalera, cada salto correría la tabla propia.
- 6-2: del final de la pila al paredón hay 14 casillas más: de 2 a 16 de empuje, unos 6 segundos más. La pila se corre entera desde la de abajo, así que ese tramo lo empuja su dueño.
- 6-2: las tablas miden 42 por 18 píxeles, con `peso` 1,5, y la cámara avanza a 1,5.
- 6-3: que mande el que cae (`frena`) vale solo en este nivel. En los demás con `pesa` cambiaba partidas ya publicadas de los mundos 1, 2 y 4.
- 6-3: el ascensor sigue pidiendo a todos: mientras uno reaparece los demás se mueven, pero no sube sin esa persona.
- 6-1: `docs/escalado.md` decía 6 o 7 cajas con 2 y 6 con 6. Mirando las capturas de nuevo son ocho en todas, y así quedó. Los dueños se vieron con 2 y con 4, y con 6 bastante; con 3, 5, 7 y 8 son nuestros, y nadie queda sin caja.
- 6-1: quien se cae a la derecha de la torre ya armada no puede volver, y hay que reiniciar.
- 6-2 y 6-3: el ascensor baja más despacio cuantos más juegan (`regreso`), para que dé el tiempo de que suban todos.
- Con 7 y 8, y en los números impares, se sigue la misma regla que en lo que se vio.

## Los bots
- 6-1: cada bot empuja solo lo suyo y espera las cajas de la persona. En los bordes salta de a uno, porque dos en el aire se chocan y uno cae del otro lado de la torre.
- 6-1: arriba del paredón le hacen lugar a quien trae la lámpara.
- 6-1: eligen tirar cada caja fuerte o despacio según dónde quedó la de abajo, y quien lleva la base frena donde la próxima llega a apoyarse.
- 6-1: sueltan la caja en cuanto empieza a caer. Si siguieran apretando en el aire, se pasaría de largo.
- 6-2: si el ascensor queda lleno en dos pisos y falta uno, el de arriba a la izquierda se sube a otro para que se libere un lugar.
- 6-3: siguen con lo suyo aunque uno se haya caído; solo esperan para irse por la salida.
- 6-4: cruzan de a uno por tramo, sin encerrarse entre dos botones.
- Las personas simuladas se distraen al azar y sueltan las teclas. En 6-1 no lo hacen en el aire, cerca de un borde ni mientras tiran su caja, y en 6-4 tampoco al lado de un botón rojo: ahí una distracción hace perder a cualquiera y no dice nada de los bots. Es el campo `cuidan`, en `tests/personas-clasicos/`.

## Para los niveles originales
- Cajas chicas de medida propia (`mide`, `corre`) y con impulso (`peso`): para puzzles de armar una escalera entre varios, calculando la caída.
- `empujaEnAire`: corregir una caja mientras cae, con uno de cada lado.
- `frena`: donde muchos saltan amontonados, no se levantan unos a otros.
- `regreso`: un ascensor que da tiempo a que suban todos.
