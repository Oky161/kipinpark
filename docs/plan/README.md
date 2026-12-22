# Plan: refactorización, mega-pack y logros

Dieciséis prompts, cada uno en un archivo de esta carpeta. Se ejecutan en sesiones nuevas, sin contexto previo. El diseño aprobado de niveles, jefes, logros y medallas está en `docs/mega-pack.md`; las decisiones, en `docs/decisiones.md`.

## Orden

| Paso | Prompts | A la vez | Queda publicado |
|---|---|---|---|
| 1 | `01-simulacion` | no | |
| 2 | `02-cliente` y `03-red` | sí | |
| 3 | `04-publicar-refactor` | no | 1.7.2 |
| 4 | `05-controles-y-mundos` y `06-jefes-base` | sí | |
| 5 | `07-publicar-base` | no | 1.8.0 |
| 6 | `08-niveles-a`, `09-niveles-b` y `10-niveles-c` | sí | |
| 7 | `11-publicar-niveles` | no | 1.9.0 |
| 8 | `12-mezclas`, `13-ultimo-tramo`, `14-jefes-finales` y `15-logros` | sí | |
| 9 | `16-cierre` | no | 1.10.0 |

Cada paso espera a que terminen **todos** los prompts del anterior. Los números de versión son los esperados: manda la regla de `CLAUDE.md`.

## Reglas comunes
Valen para todos los prompts.

**Antes de empezar**
- Leer `CLAUDE.md`, `docs/decisiones.md` y lo que el prompt indique. Comprobar en `git log` que el paso anterior terminó; si no, parar y avisar.
- Las decisiones ya están tomadas. Si aparece una nueva sobre el juego, preguntar con opciones y recomendación, y anotar la respuesta en `docs/decisiones.md`. Lo técnico menor se resuelve y se cuenta al final.

**Ramas**
- Los que corren solos trabajan en `main`, en la carpeta del proyecto.
- Los que corren a la vez trabajan cada uno en su propio worktree, con la rama que dice el prompt, salida de `main` al día. Si la sesión ya está en un worktree propio, crear ahí la rama. Si está en la carpeta principal: `git worktree add ../tukipark-NN -b plan/NN-nombre main`, con el número y el nombre del prompt, y trabajar ahí. Nunca cambiar de rama la carpeta principal.
- En un worktree nuevo hay que correr `npm --prefix game ci`. Para no pisarse el puerto, usar `PORT=80NN` con el número del prompt.
- Tocar solo lo que pide el prompt: otras sesiones trabajan sobre el resto. En los archivos compartidos (`levels/orden.json`, `docs/decisiones.md`, `docs/mecanicas.md`) cambiar únicamente las líneas propias, sin reordenar ni dar formato.
- Las ramas terminan con commit, sin push, sin cambiar la versión y sin tocar el changelog: lo que haya que anunciar va en el informe final. Las une el prompt de publicación que sigue.

**Calidad**
- `npm run check` y `npm test` tienen que terminar bien, sin saltear ni aflojar pruebas para que pasen.
- `tests/huellas.json` protege los niveles que ya existían: solo cambia si el prompt lo dice, y explicando por qué.
- Seguir el estilo del código: español, comentarios cortos que explican por qué, archivos de hasta unas 400 líneas.
- Lo que se ve se prueba en el navegador. Lo que no se pudo probar se dice.

**Publicar** (solo los prompts 4, 7, 11 y 16)
- El usuario autorizó el 2026-12-22 publicar estas cuatro etapas automáticamente, sin volver a preguntar, si todas las pruebas pasan. Si algo falla o queda una duda sobre el juego, no se publica y se avisa.
- Unir cada rama con un merge. Subir la versión una sola vez, completar el changelog y hacer el commit `Versión 1.x.y: resumen`. Después, `git push origin main`.
- Esperar a que termine el deploy en GitHub y comprobar que `https://oky161.github.io/tukipark/version.json` cambió.
- Cuando el sitio esté bien, quitar los worktrees que se crearon para esas ramas, solo si no tienen cambios sin commit.

## Riesgos conocidos
- `docs/mega-pack.md` marca tres mezclas que nunca se probaron (niveles 89, 102 y 114): se prueban antes de armar el nivel.
- La dificultad y las medallas salen de bots. Hay que corregirlas con partidas reales.
