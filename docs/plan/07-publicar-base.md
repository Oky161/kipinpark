# Prompt 7: unir y publicar controles y primeros jefes

Leé `CLAUDE.md` y `docs/plan/README.md` (reglas comunes). Se trabaja solo, en `main`.

1. Comprobar que existan `plan/05-controles` y `plan/06-jefes-base`, terminadas. Si falta una, parar y avisar.
2. Unirlas. Van a chocar en la simulación, la validación y las pruebas: conservar los dos lados.
3. Comprobar lo que ninguna pudo probar sola: que los jefes queden cerrados hasta ganar el anterior de su mundo, que Acción no haga nada raro en un jefe y que el selector muestre bien los mundos con jefe.
4. Revisar el conjunto como código ajeno y corregir lo que aparezca.
5. Verificar: `npm run check`, todas las pruebas y una partida con dos pestañas que incluya `28-mano-larga`, `55-todos-de-cabeza`, un jefe y cambiar la tecla Acción en Configuración.
6. Versión esperada: 1.8.0. Changelog: tecla Acción, primer nivel de cada mundo abierto y los dos jefes, con sus nombres entre comillas.
7. README: cantidad de niveles y cómo se abren. Marcar la etapa en `ROADMAP.md`.
8. Publicar según las reglas comunes y comprobar el sitio.
