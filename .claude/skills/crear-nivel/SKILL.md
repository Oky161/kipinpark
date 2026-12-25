---
name: crear-nivel
description: Crear o cambiar un nivel de campaña de TukiPark. Usar cuando el usuario pide un nivel nuevo, cambiar uno que existe, o revisar si obliga a cooperar.
---

0. Si es un nivel nuevo o hay que rehacerlo, primero el skill `level-design`: sale de ahí con su ficha completa.
1. Leer `docs/niveles.md`. En `docs/mecanicas.md` y `docs/decisiones.md`, que son largos, buscar con Grep las piezas, el mundo y las reglas del nivel, y leer solo esos tramos: con qué no se combina cada pieza y las decisiones más nuevas sobre el tema. Mirar en `levels/` los que usen las mismas piezas. Si falta una decisión de diseño, preguntar con opciones y recomendación.
2. Definir la idea central, el giro y qué hace cada uno, también el que espera.
3. Normas de siempre:
   - **Nadie lo pasa solo.** Uno sin ayuda no tiene que poder abrir el portal.
   - **Lámpara alta.** Va sobre una plataforma con `crece`, para que haga falta una torre y sea más alta cuantos más son. Donde se vuela o se da vuelta la gravedad eso no frena a nadie: usar un botón que pida a todos.
   - Los botones que se sostienen, cerca de lo que mueven.
   - Caja en un botón solo donde tienen que pasar todos sin dejar a nadie atrás: lo sostiene ella. Todo botón se puede pisar: ese va en `mantener`, o en `fijo` en el fondo de un pozo de 2.
   - Cada mecánica nueva se explica una sola vez, en el primer nivel que la usa, justo donde hace falta.
4. Escribir `levels/NN-nombre.json` y sumarlo a `levels/orden.json`, en su mundo y por dificultad.
5. Escribir su plan de bots en `tests/planes/<mundo>.ts`. Tiene que completarse con 2, 3, 5 y 8.
6. Probar que no se pase solo, desde la raíz: `node tools/solo.js NN- --segundos=45`. Si dice `SE PUEDE`, cambiar el nivel y repetir. Si no lo encuentra, pensarlo igual a mano: la búsqueda no lo demuestra.
7. Si los bots de la sala lo saben jugar, revisar que sigan a la persona y no la dejen frenada contra el borde de la cámara.
8. `node tools/tiempos.js` para la medalla, `npm run todo -- NN-` desde `game/` y mirarlo en pantalla. Antes de darlo por terminado, `npm run todo` entero.
9. Anotar las decisiones en `docs/decisiones.md` y lo que note quien juega en `game/src/cliente/novedades.ts`.
