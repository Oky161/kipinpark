# Formato de niveles

Un archivo `levels/NN-nombre.json` con `nombre`, `pista`, `mapa` (filas de igual largo; cada letra es una casilla de 16 px) y `objetos`.

- `#` suelo, `.` aire, `P` inicio (dejar 7 casillas libres a la derecha), `L` farol, `G` base del portal, `^` espinas, `S` resorte, `~` piso frágil.
- Cualquier otra letra se define en `objetos` y ocupa un rectángulo completo. Una letra por objeto.
- Cantidades: un número, `"mitad"` o `"todos"`; se ajustan a los jugadores presentes.

Medidas: un salto sube 2 casillas y cruza unas 3; desde los hombros de otro sube 3; el resorte sube 5. Dejar lugar para 8 después del portal.
