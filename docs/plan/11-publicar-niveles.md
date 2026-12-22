# Prompt 11: unir y publicar la primera tanda de niveles

Leé `CLAUDE.md` y `docs/plan/README.md` (reglas comunes). Se trabaja solo, en `main`.

1. Comprobar que existan `plan/08-niveles-a`, `plan/09-niveles-b` y `plan/10-niveles-c`, terminadas. Si falta una, parar y avisar.
2. Unirlas. En `levels/orden.json`, cada mundo va de más fácil a más difícil, con el jefe al final. Tienen que quedar 98 niveles de campaña en 11 mundos, todos de 9 menos "Patas para arriba", con 8.
3. Leer los 35 niveles nuevos juntos y buscar los que se resuelven igual, los que no necesitan a los demás y los saltos de dificultad dentro de un mundo. Corregirlos.
4. Verificar: `npm run check`, todas las pruebas, que la suite no pase de un par de minutos y, en el navegador, abrir cada nivel nuevo y jugar enteros al menos cuatro de mundos distintos.
5. Versión esperada: 1.9.0. Changelog: cuántos niveles nuevos hay, en qué mundos y qué los distingue, en pocas líneas.
6. README con la cantidad de niveles. Marcar la etapa en `ROADMAP.md`.
7. Publicar según las reglas comunes y comprobar el sitio.

Informe final: tabla de los 35 niveles con dificultad y tiempo del bot, y cuáles conviene probar primero con gente.
