# Prompt 16: unir, publicar y documentar

Leé `CLAUDE.md`, `docs/plan/README.md` (reglas comunes) y `docs/mega-pack.md`. Se trabaja solo, en `main`.

## Unir
1. Comprobar que existan `plan/12-mezclas`, `plan/13-ultimo-tramo`, `plan/14-jefes-finales` y `plan/15-logros`, terminadas. Si falta una, parar y avisar.
2. Unirlas. En `levels/orden.json` tienen que quedar 13 mundos de 9 niveles, 117 en total: "Mezclas" es el 12 y "El último tramo" el 13, con `117-el-tragon` al final. "Patas para arriba" termina en `93-doble-cara`.
3. Correr el script de medallas con todos los niveles y revisar los tiempos raros. Ningún nivel de campaña puede quedar sin medalla.
4. Comprobar los logros contra lo real: los cuatro jefes, los 13 mundos, los 117 niveles y "Ni un golpe" con cada regla de muerte.

## Verificar
- `npm run check` y todas las pruebas. Si la suite pasa de tres minutos, agilizarla sin sacar pruebas.
- Revisar juntos los 17 niveles nuevos y los dos jefes: que no se repitan soluciones y que la dificultad suba.
- Volver a medir la simulación y la red con los scripts de `tools/`: nada peor que después del prompt 4, salvo que un jefe lo justifique.
- En el navegador, con dos pestañas: un nivel de cada mundo nuevo, los dos jefes, logros desde inicio y sala, medallas, reloj chico y el progreso de una versión anterior, que se tiene que conservar.

## Publicar
Versión esperada: 1.10.0. Changelog: los dos mundos, los dos jefes, logros y medallas. Publicar según las reglas comunes y comprobar el sitio.

## Documentar
- `ROADMAP.md`: pasar todo esto a lo hecho, actualizar los números y lo flojo, y dejar lo que sigue: jugar con gente y ajustar dificultad y medallas, reconexión, recompensas de los logros y lo que haya aparecido.
- `README.md`: niveles, mundos, jefes, logros y teclas.
- `CLAUDE.md`: estructura final, jefes, logros y qué necesita un nivel nuevo (plan de bots y tiempo de medalla).
- `docs/decisiones.md`: sacar lo que quedó viejo. `docs/mecanicas.md` y `docs/niveles.md`: comprobar contra el código.
- `docs/mega-pack.md`: dejarlo como registro de lo que se hizo, con los cambios respecto del diseño.
- Borrar `docs/plan/`: ya cumplió, y queda en el historial.
- Commit y push de la documentación, sin subir la versión.

Informe final: qué se publicó, qué cambió respecto del diseño, qué no se pudo probar y qué diez niveles conviene jugar primero con amigos.
