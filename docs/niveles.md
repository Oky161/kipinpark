# Formato de niveles

Un archivo `levels/NN-nombre.json` con `nombre`, `pista` (se lee en la sala), `modo` (solo sin fin y duelos, que no llevan `L` ni `G`; con la regla `encastre` tampoco va `P`: el mapa es solo suelo, de 24 de ancho y 11 a 15 de alto), `reglas` (opcional, ver `mecanicas.md`), `mapa` (filas de igual largo; cada letra es una casilla de 16 px) y `objetos`.

- `#` suelo, `.` aire, `P` inicio (dejar 7 casillas libres a la derecha), `L` farol, `G` base del portal, `^` espinas, `S` resorte, `~` piso frágil, `>` y `<` cintas, `%` bicho, `*` semilla, `!` punto de control (pide la regla `reaparecer`), `$` gomoso, `&` erizo, `?` fantasma, `)` escudo, `(` pelota, `@` reloj, `_` botón prohibido, `-` piso que se traspasa desde abajo, `=` media casilla maciza, con hueco abajo para los chicos.
- Cualquier otra letra se define en `objetos` y ocupa un rectángulo completo. Una letra por objeto. La excepción es `gravedad`: alcanza con marcar las esquinas, vale para todo el rectángulo que las encierra y adentro puede haber otras cosas; dos zonas no se pueden encimar.
- Cantidades: un número, `"mitad"`, `"todos"` o `"doble"` (y `"bloque"` en botones); se ajustan a los jugadores presentes.

Todo nivel de campaña va también en `levels/orden.json`, que define los mundos y, dentro de cada uno, el orden de más fácil a más difícil. Si falta o sobra uno, no compila. El número del nombre de archivo no define el orden. No cambiar el nombre de un archivo publicado: con él se guarda el progreso.

Medidas: un salto sube 2 casillas y cruza un pozo de 2 o una espina de 1; con `gravedad` 0.5 sube 4 y cruza 4; desde los hombros de otro sube 3; el resorte sube 5; el rebote en un gomoso, 3. Una patada cruza un pozo de 2; de un cabezazo la pelota sube unas 3 casillas sobre la cabeza. Un impulsor cae a `largo` casillas de donde se lo pisa, media más o media menos. Con las botas se suben 4 casillas y se cruza un pozo de 4; planeando, uno de 7. El vehículo, con 7 casillas de carrera, cruza un pozo de hasta 8, pero ahí el salto tiene que ser exacto: en los niveles, hasta 6. No llega a pasar dos espinas. Dejar lugar para 8 después del portal.

Al diseñar:
- Si una pelota puede caer a un pozo, ponerlo cerca de donde empieza: vuelve al principio y hay que ir a buscarla.
- `nombre` y `pista` dicen qué hay o qué hacer, en una frase simple. Sin frases motivacionales ni chistes.
- Un botón de `mantener` no va en el camino hacia lo que activa: lo aprietan sin querer los que pasan.
- No terminar la línea de tiro de un cañón donde el grupo hace fila.
- Si caer deja a alguien encerrado, poner un pozo sin fondo con `reaparecer` o una salida.
- Con `relojes`, poner suficientes `@` para 8: cada uno sirve a uno solo.
- Donde cae un impulsor, dejar lugar: si cae sobre alguien, queda parado encima.
- Hay pocas habilidades de cada una: si todos tienen que pasar por donde hace falta, dejar cómo devolverla o que quien la tiene abra el paso para los demás.
- Una habilidad en el piso se puede saltar sin querer: ponerla donde se camina.
- Donde se empuja una caja entre todos, dejar 7 casillas libres antes de ella: si no, los que no entran la saltan.
- Antes de un pozo para el vehículo, dejar lugar para tomar carrera; al final, una pared o un tramo largo para frenar y bajar.
- Con `cuerda`, los pozos tienen que ser más hondos que la cuerda, con lugar para retroceder y subir al que cae.
