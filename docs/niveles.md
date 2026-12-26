# Formato de niveles

Un archivo `levels/NN-nombre.json` con `nombre`, `pista` (se lee en la sala), `modo` (solo sin fin y duelos, que no llevan `L` ni `G`; con la regla `encastre` tampoco va `P`: el mapa es solo suelo, de 24 de ancho y 11 a 15 de alto; con `bocas` sí van `P` y `G`, en 15 filas con las once de arriba macizas), `reglas` (opcional, ver `mecanicas.md`), `mapa` (filas de igual largo; cada letra es una casilla de 16 px) y `objetos`.

- `#` suelo, `.` aire, `P` inicio (dejar 7 casillas libres a la derecha), `L` farol, `G` base del portal, `^` espinas (en las colecciones y donde se camina por el techo, pegadas arriba y sin suelo abajo cuelgan solas), `S` resorte (para otra fuerza, una letra con `{ "tipo": "resorte", "sube": 2.6 }`), `~` piso frágil, `>` y `<` cintas (`›` y `‹` lentas, `»` y `«` rápidas), `%` bicho, `*` semilla, `!` punto de control (pide la regla `reaparecer`; varios apilados son uno solo, alto, para que no se pueda saltar), `$` gomoso, `&` erizo, `?` fantasma, `)` escudo, `(` pelota, `@` reloj, `_` botón prohibido, `-` piso que se traspasa desde abajo, `=` media casilla maciza, con hueco abajo para los chicos, `+` pared roja, que hace perder a quien la toca.
- Cualquier otra letra se define en `objetos` y ocupa un rectángulo completo. Una letra por objeto. La excepción es `gravedad`: alcanza con marcar las esquinas, vale para todo el rectángulo que las encierra y adentro puede haber otras cosas; dos zonas no se pueden encimar.
- Una `rampa` ocupa un rectángulo tan ancho como alto (empinada) o del doble de ancho (suave), con suelo en toda su base.
- Cantidades: un número, `"mitad"`, `"todos"`, `"doble"`, `"resto"` (los que quedan sacando la mitad), `"cuarto"`, `"otros"` (todos menos uno), `"todos-2"` (con 2 no hay botón), `"sobran"` (los que no entran en la escalera de una lámpara con `crece`) o `"todos+1"` (para un ascensor que pide a todos y una caja); se ajustan a los jugadores presentes.
- Un `boton` con `"modo": "suma"` agrega `segundos` al reloj y va sin `canal`; con `cuantos`, son varios en fila, todos del mismo ancho: hasta uno por casilla, así que su letra ocupa tantas casillas como botones; un `puente` sin `canal` lleva `prendido` y `apagado`. Con un `inicio`, parte del equipo arranca en otro lado. Con la regla `sinLampara` el mapa va sin `L` y con semillas.
- Un `simbolo` puede correr con `con` el inicio (`P`), la lámpara (`L`) o el portal (`G`) según cuántos juegan. Las `reglas` también aceptan `con`, para que una cambie con la cantidad.
- En `levels/orden.json`, un mundo con `coleccion` (`clasicos` o `clasicos-2`) aparece en esa colección del selector. Va siempre como piloto: abierto, sin medallas ni logros. Qué se supuso en cada uno: `docs/clasicos/mundo-N.md`.
- Un `puente` ocupa una sola fila. Para una pared que aparece con un botón, `compuerta` con `alReves`.

Lo que se pasa haciendo escalera va en `crece`, al lado de `mapa`, y el mapa lo dibuja para 2 jugadores (dos casillas de alto); con más, sube solo:

```json
"crece": [{"de": 48, "a": 51, "fila": 9}]
```

`de` y `a` son las columnas y `fila` la que se repite, contando desde 0: en una pared, la de abajo de todo; en una plataforma, la de aire de abajo. Hacen falta dos filas libres arriba en esas columnas. No se combina con pisos ni techos que sigan de largo por las columnas de al lado: la altura solo cambia ahí. Se revisa con 2, 4 y 8.

Lo que cambia con la cantidad de jugadores, además de `crece`, va en `con`, dentro del objeto: desde cuántos (de 3 a 8) y qué parámetros cambian. Se suman: con 5 valen los de 3 y los de 5. El mapa dibuja el nivel de 2. Para que una pieza aparezca, `simbolo` con el aire o el suelo que hay con pocos:

```json
"b": {"tipo": "boton", "canal": "a", "requiere": 1, "modo": "mantener", "con": {"3": {"requiere": 2}, "6": {"requiere": 3}}},
"m": {"tipo": "simbolo", "es": ".", "con": {"3": {"es": "%"}}},
"Y": {"tipo": "simbolo", "es": ".", "con": {"3": {"tipo": "rayo", "prendido": 1.5, "apagado": 2.2}}}
```

Se revisa con cada cantidad, de 2 a 8. Al pedir más gente en un botón, contar las manos: los que lo sostienen también tienen que poder pasar.

Un jefe es un objeto más, `jefe`, con su lista `fases`. Con jefe, cualquier otro objeto puede llevar `fases` (en cuáles existe, contando desde 1), y una lista en un parámetro es un valor por fase. El detalle, en `mecanicas.md`. Cada fase se revisa como un nivel aparte. La forma de perder va en `muerte`: `"todo"`, `"fase"` o vidas del equipo, `{"vidas": 4, "mas": "mitad"}`.

```json
"J": {"tipo": "jefe", "aspecto": "muro", "canal": "a", "muerte": "fase", "fases": [
  {"golpes": 1, "debil": "pelota", "pide": 2, "ritmo": 2, "ojos": {"altos": [3.5], "mide": 2}, "patron": [
    {"tipo": "dispara", "aviso": 1.2, "alturas": [1], "veces": 3, "cada": 1.8, "vel": 1}]}]},
"b": {"tipo": "ladrillo", "golpes": [1, 2, 1], "fases": [1, 2]}
```

Todo nivel de campaña va también en `levels/orden.json`, que define los mundos y, dentro de cada uno, el orden de más fácil a más difícil. Si falta o sobra uno, no compila. El número del nombre de archivo no define el orden. El primero de cada mundo está siempre abierto y cada uno abre el que sigue en su mundo: conviene que el primero se entienda sin haber pasado por los mundos anteriores. Hasta nueve por mundo, que es lo que muestra el selector. No cambiar el nombre de un archivo publicado: con él se guarda el progreso. Al agregarlo o cambiarlo, correr `node tools/tiempos.js`: de ahí salen sus medallas (`docs/logros.md`).

Medidas, manteniendo saltar (con un toque sube 1 casilla): un salto sube 1,5 casillas y cruza un pozo de 2 o una espina de 1: una pared de 1 se pasa solo, la de 2 pide un hombro o una caja, y la de 3, una caja y un hombro. Con `gravedad` 0.5 sube 3 y cruza 4. Una semilla suelta se alcanza solo hasta 2 casillas de aire por debajo; con 3, pide un escalón; el resorte sube 5; el rebote en un gomoso, 3. Una patada cruza un pozo de 2; de un cabezazo la pelota sube unas 3 casillas sobre la cabeza. Un impulsor cae a `largo` casillas de donde se lo pisa, media más o media menos. Con las botas se suben 4 casillas y se cruza un pozo de 4; planeando, uno de 7. El vehículo, con 7 casillas de carrera, cruza un pozo de 7; uno de 8 no salió en las últimas pruebas. En los niveles, hasta 6. No llega a pasar dos espinas. Una rampa resbalosa empinada de 2 casillas de alto pide 2 jugadores en cadena; de 3, pide 3; de 4, más de 3 (con 5 llegan). La suave de 1 la pasa uno solo, la de 2 pide 5 y la de 3 no se pasó ni con 5. Con botas, uno solo pasa la empinada de 2. Dejar lugar para 8 después del portal.

Con botones prohibidos `_` seguidos, dejar dos casillas libres entre uno y otro es lo más justo que se pasa saltando entero; con una no se pasa. Dos pegados solo se cruzan entre escalones de la misma altura, no bajando al suelo. Un rebote en un gomoso manteniendo saltar cruza hasta el que sigue a 3 casillas; sin mantener, a 2. Escalones que suben de a una casilla: huecos de 2 y escalones de 2 de ancho.

Pozos que se cruzan de un salto entero desde una cinta que llega hasta el borde, en casillas. Entre paréntesis, los que salen solo si se salta en el último momento: no pedirlos. Medido en `gravedad` normal y en 0.5:

| Desde | Normal | Con 0.5 |
|---|---|---|
| rápida en contra `«` | 0 | 0 |
| normal en contra `<` | 1 | 2 |
| lenta en contra `‹` | 1 (2) | 3 |
| suelo | 2 | 4 |
| lenta a favor `›` | 2 (3) | 5 |
| normal a favor `>` | 3 (4) | 6 (7) |
| rápida a favor `»` | 4 (5) | 8 (9) |

Con cañones, la `vel` sube de a poco según el lugar del nivel: 1.35 en los primeros, 1.5 a 1.75 en el medio y hasta 2.25 al final. Al subirla, los tiros quedan más separados: revisar `cada`, y que se vean venir desde donde se camina.

El ancho de un `boton` sale de cuántos lo pisan: dos casillas y, desde tres, una por cada uno y otra de aire. En el mapa se dibuja lo más que puede ocupar y empieza por la izquierda; `"lado": "der"` lo pega a la derecha `"lado": "todo"` usa lo dibujado entero y `"lado": "centro"` lo deja de 8 píxeles, en el medio, para que lo pise uno solo. Dos vecinos de distinto canal quedan separados por media casilla; en una fila de tres o más, por un cuarto, y todos miden lo mismo.

Un `puente` que se arma con alguien en el medio aparece por casillas: falta la que está ocupada, hasta que se corre. Con `extiende` no aparece entero: sale de a poco (`docs/mecanicas.md`).

Los `!` van solo en niveles de 90 casillas o más de recorrido, y nunca antes del primer obstáculo ni después del último: lo revisa una prueba.

Dos trozos separados con la misma letra son un solo objeto, del rectángulo que los encierra: usar letras distintas. Una `pista` que diga segundos hay que revisarla al cambiar los del nivel.

Al diseñar:
- Ningún nivel se tiene que poder pasar solo. Se revisa con `node tools/solo.js <nivel> --segundos=45`, desde la raíz: uno juega, el otro queda quieto en el inicio y se buscan miles de caminos. Si dice `SE PUEDE`, hay que cambiarlo. Que no lo encuentre no lo demuestra: también se piensa a mano.
- La lámpara va alta y con `crece`, para que haga falta una torre y sea más alta cuantos más son: plataforma de cuatro casillas de piso fino, con lo que pide el punto de las plataformas que crecen. Donde se vuela o se da vuelta la gravedad la altura no frena a nadie: ahí hace falta otra cosa, como un botón que pida a todos.
- La cámara no se aleja: el grupo va junto, a 24 casillas como mucho de punta a punta, lo que mide la pantalla, y ocho en fila ya ocupan unas 6. Un botón que se sostiene va a menos de 15 casillas de donde lo esperan los demás, y nunca más lejos de lo que hace falta. Después de un paso que se hace de a uno, dejar lugar en piso firme para esperar al último. La regla `"camara": "grupo"` es solo para los niveles que separan al equipo a propósito; tienen que ser menos de un tercio de la campaña. Una sala que se piensa antes de moverse lleva `"camara": "sala"`, que la muestra entera.
- Si una pelota puede caer a un pozo, ponerlo cerca de donde empieza: vuelve al principio y hay que ir a buscarla.
- Si algo se pasa por arriba y los demás también tienen que pasar, que sea con `crece`, y quien subió les abre desde el otro lado (una compuerta, un puente): los de la escalera no pueden subir. Si arriba solo está la lámpara o una semilla, no hace falta.
- Una plataforma que crece va de piso fino (`-`), así no traba a nadie abajo, con lo de arriba a dos casillas y 12 de piso firme antes: la escalera de ocho ocupa tres y los que esperan, el resto. Después, tres casillas libres antes del portal.
- `nombre` y `pista` dicen qué hay o qué hacer, en una frase simple. Sin frases motivacionales ni chistes.
- Un botón no es "de jugador" o "de caja" porque sí. La caja va donde tienen que pasar todos sin dejar a nadie atrás: queda sosteniendo el botón en lugar de un jugador. Si alguien puede quedarse, o le abren desde el otro lado, no hace falta caja. Como cualquier botón se puede pisar, el de la caja va en `mantener`, o en `fijo` en el fondo de un pozo de 2: si no, alguien lo pisa al pasar y la caja sobra.
- Un botón de `mantener` no va en el camino hacia lo que activa: lo aprietan sin querer los que pasan. Salvo que ese sea el accidente buscado, como en "Sostener en el aire".
- Un botón de `mantener` pegado a su compuerta deja pasar a uno solo: la toca antes de soltarlo, y no se cierra encima de nadie. Dejar dos casillas en el medio.
- No terminar la línea de tiro de un cañón donde el grupo hace fila.
- Si caer deja a alguien encerrado, poner un pozo sin fondo con `reaparecer` o una salida. Con `"reaparecer": "piso"` no hacen falta banderines: cada uno vuelve al último suelo firme que pisó. Con `"reaparecer": "siempre"` se vuelve al banderín de cualquier muerte, también de púas y bichos, y no hace falta que haya vacío; con `"posta"`, lo mismo pero solo quien ya tocó un banderín: antes, reinicia. En "Clásicos", todo nivel con vacío la lleva, salvo los de naves, y lo revisa una prueba.
- Con `relojes`, poner suficientes `@` para 8: cada uno sirve a uno solo.
- Donde cae un impulsor, dejar lugar: si cae sobre alguien, queda parado encima.
- Hay pocas habilidades de cada una: si todos tienen que pasar por donde hace falta, dejar cómo devolverla o que quien la tiene abra el paso para los demás.
- Una habilidad en el piso se puede saltar sin querer: ponerla donde se camina.
- Donde se empuja una caja entre todos, dejar 7 casillas libres antes de ella: si no, los que no entran la saltan.
- Antes de un pozo para el vehículo, dejar lugar para tomar carrera; al final, una pared o un tramo largo para frenar y bajar.
- Ningún banderín en las columnas de una zona invertida: se reaparece cayendo del cielo.
- Con gravedad invertida, el techo es otro piso: poner techo donde se camina al revés, o el hueco es un pozo hacia el cielo.
- Si un botón apaga una zona invertida, los que están en el techo caen: mirar qué hay abajo.
- Una caja que tiene que apretar un botón conviene que caiga en un hueco de su tamaño con el botón en el fondo: si sigue de largo y se pega a otra, no se mueve más.
- En la `pista`, llamar a las teclas por su nombre: Saltar para el portal; Bajar para soltar habilidades, soltarse y bajar del vehículo; Acción para atraer, lanzar y girar.
- Con `girar`, un muro no alcanza para separar: se gira arriba y se cae del otro lado. Mejor un pozo ancho.
- Dejar 7 casillas libres antes de una rampa por la que se sube una caja.
- La arena de un jefe se ve entera, desde el borde izquierdo hasta la compuerta que abre: conviene que no pase de 26 columnas.
- Con un jefe que aspira, que caminar en contra siempre alcance y que haya dónde pararse lejos de la boca. Todos los ataques tienen que poder esquivarse también con el equipo entero vivo.
- Si en una fase hace falta una habilidad, que quien la tiene pueda volver siempre: con vidas del equipo, los que caen reaparecen y nadie queda solo.
- Contra un jefe que embiste, dejar cintas que alejen de las paredes: quien queda contra una no tiene salida.
- Un pozo que pide el envión de una cinta va pegado a ella: con una casilla de suelo en el medio, se pierde.
- Una cinta deja al que no camina parado en el borde: para que caiga al pozo, sumar un ventilador en esa casilla.
- Con cámara que avanza y `reaparecer`, caerse sirve para cruzar un pozo: no juntarlos si el pozo importa.
- Con `cuerda`, los pozos tienen que ser más hondos que la cuerda, con lugar para retroceder y subir al que cae.
- Una caja sobre una cinta frena cuando su centro sale de ella: queda asomada en la punta, no cae sola.
- Un puente no puede compartir casilla con una calavera.
- Los tiros atraviesan las pelotas: una pelota no tapa un cañón, una caja sí.
- La revisión pide tantas pelotas como dianas haya: no se puede poner una diana de más para engañar.
- La velocidad de los cañones no baja a lo largo de la campaña: lo revisa una prueba.

## Con n no alcanza con n - 1

Si uno se queda quieto en el inicio, los demás no pueden abrir el portal. Vale para todos los niveles.

**Tiene que salir de la resolución, no de un botón para varios al final.** Lo que mejor anda: mitades que se abren el paso, `"mitad"` de un lado y `"resto"` del otro en el mismo canal. La primera mitad sostiene, la otra pasa y sostiene, y la primera la sigue: con uno menos no alcanza en ninguna cantidad. Ejemplo: "Mitad y mitad". Lo que sigue queda para cuando eso no entra.

- En un pasillo, "salir juntos": una caja en un túnel o un ascensor en un hoyo, entre la lámpara y el portal.
- En una sala, el vidrio al final del recorrido: `KKKKKKK.L.G`, con el botón en `"otros"` y siete casillas para que entren los ocho.
- Si la lámpara lleva torre, el botón pide `"sobran"`: los que no entran en ella.
- El botón nunca va bajo el punto de partida: quien se queda quieto lo pisaría sin querer. Ahí se sube a una repisa de piso fino.
- Si para llegar a la lámpara hace falta un hombro, `"todos-2"`: con uno menos no alcanzan las manos.
- Con un personaje para todos no hace falta nada: cada tecla la tienen que apretar todos los que la comparten.

`uno-menos.js` mira pieza por pieza: con mitades avisa que podría alcanzar con uno menos, porque no sabe que hay que sostener y pasar a la vez.

Se revisa con `node tools/uno-menos.js` (qué pieza lo pide, por cantidad) y `node tools/sin-uno.js` (una persona simulada, bots y uno quieto). Que `sin-uno` no lo logre no demuestra que no se pueda.
