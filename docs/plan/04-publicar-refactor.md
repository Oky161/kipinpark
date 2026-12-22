# Prompt 4: unir y publicar la refactorización

Leé `CLAUDE.md` y `docs/plan/README.md` (reglas comunes). Se trabaja solo, en `main`.

1. Comprobar que existan los trabajos de los prompts 1 (en `main`, sin publicar), 2 (`plan/02-cliente`) y 3 (`plan/03-red`). Si falta uno, parar y avisar.
2. Unir las dos ramas en `main`. Resolver los conflictos entendiendo los dos lados; no elegir uno entero a ciegas.
3. Revisar el conjunto como código ajeno: errores, restos, archivos que nadie importa, textos cambiados sin querer y documentación vieja.
4. Verificar: `npm run check`, todas las pruebas, huellas de `tests/huellas.json` idénticas a las del primer commit que las creó, capturas de la herramienta visual del prompt 2 y una partida con dos pestañas: crear sala, unirse, jugar, pausar, reiniciar, volver a la sala y un duelo.
5. Versión: la que sigue a la última publicada, subiendo `y` (se espera 1.7.2). En el changelog, solo lo que nota quien juega: menos tirones con mala conexión.
6. Publicar según las reglas comunes y comprobar que el sitio quedó en la versión nueva.
7. Marcar la etapa en `ROADMAP.md`.

Informe final: versión publicada, líneas de los archivos más grandes antes y después, y números de rendimiento y red.
