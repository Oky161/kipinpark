# Formato de niveles

Un archivo `levels/NN-nombre.json` con `nombre`, `pista`, `reglas` (opcional, ver `mecanicas.md`), `mapa` (filas de igual largo; cada letra es una casilla de 16 px) y `objetos`.

- `#` suelo, `.` aire, `P` inicio (dejar 7 casillas libres a la derecha), `L` farol, `G` base del portal, `^` espinas, `S` resorte, `~` piso frágil, `>` y `<` cintas, `%` bicho, `*` semilla, `!` punto de control (pide la regla `reaparecer`).
- Cualquier otra letra se define en `objetos` y ocupa un rectángulo completo. Una letra por objeto.
- Cantidades: un número, `"mitad"` o `"todos"` (y `"bloque"` en botones); se ajustan a los jugadores presentes.

Medidas: un salto sube 2 casillas y cruza un pozo de 2 o una espina de 1; con `gravedad` 0.5 sube 4 y cruza 4; desde los hombros de otro sube 3; el resorte sube 5. Dejar lugar para 8 después del portal.

Al diseñar:
- `nombre` y `pista` dicen qué hay o qué hacer, en una frase simple. Sin frases motivacionales ni chistes.
- Un botón de `mantener` no va en el camino hacia lo que activa: lo aprietan sin querer los que pasan.
- No terminar la línea de tiro de un cañón donde el grupo hace fila.
- Con `cuerda`, los pozos tienen que ser más hondos que la cuerda.
