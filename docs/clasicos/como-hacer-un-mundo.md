# Cómo hacer un mundo de "Clásicos"

Para hacer los mundos 3 a 12 en chats separados sin que choquen. N es el número del mundo.

## Dónde se trabaja
- Cada mundo en su worktree y su rama, desde `origin/main`: `git worktree add .claude/worktrees/clasicos-N -b clasicos/mundo-N origin/main`. Después, `npm ci` en `game/`. Nunca se edita la carpeta principal.
- Las capturas no están en git. Se leen de `C:/Users/Oky/Desktop/picopark/referencia-local/` y no se suben.
- Para jugarlo se levanta con `PORT` = 8080 + N, así varios chats andan a la vez. `tools/capturas.js` usa la misma variable: ahí, `PORT` = 8200 + N.

## Los archivos del mundo N
Ya están creados y anotados en sus índices, que no se tocan.

| Archivo | Qué lleva |
|---|---|
| `levels/clasico-N-1.json` a `clasico-N-4.json` | Los niveles. Se crean, y se suma su línea en `levels/orden.json` |
| `game/src/bots/clasicos/mundo-N.ts` | La solución de cada nivel. La usan los bots de la sala, los de las pruebas y las personas simuladas |
| `tests/personas-clasicos/mundo-N.ts` | `deciden`: personas que eligen su papel. `esperan`: niveles donde los bots le dejan el primer papel a la persona |
| `tests/reglas/clasicos/mundo-N.ts` | Con cuántos bots y en cuántos intentos se prueba cada una, y lo propio del mundo |
| `docs/clasicos/mundo-N.md` | Cómo se resuelve, qué cambia, qué se supuso y "Para publicar" |

- Lo común está en `comun.ts` de cada carpeta, y en `soga.ts` para ir atados. Lo del motor se prueba en `tests/reglas/clasicos/motor.ts`.
- En el selector, "Mundo N" va solo a su número, aunque falten los anteriores.

## Qué se toca
- Lo propio: `levels/clasico-N-*.json`, los archivos del mundo N y su línea en `levels/orden.json`.
- El motor, solo si hace falta, y con una regla u opción nueva: no cambia la huella de ningún otro nivel. Una mecánica nueva va en su propio archivo de `sistemas/` y se documenta en `docs/mecanicas.md`.
- No se tocan hasta publicar: la versión, `novedades.ts` y `docs/decisiones.md`. Lo que iría ahí se junta en "Para publicar", al final de `docs/clasicos/mundo-N.md`.
- El roadmap se actualiza mientras se trabaja, y siempre en el `ROADMAP.md` de la carpeta principal, nunca en el de la copia.
- Tiempos y huellas se generan para probar, pero al publicar se rehacen.
- Un error en algo común se avisa antes de arreglarlo: puede haber otro chat en lo mismo.

## Cómo se hace un nivel
- Mismo recorrido y solución que el original, con piezas de acá. Nombre, pista y arte propios. El parecido manda sobre la regla de n - 1.
- Cambia de 2 a 8 jugadores según `docs/escalado.md`. Lo que no se vio se deduce y se anota como supuesto.
- Mandan las capturas sobre `docs/referencia-coop.md`, que tiene errores. Si algo no se entiende o pide una mecánica nueva, se pregunta con opciones y recomendación antes de construir.
- Se reusan las reglas de los mundos 1 y 2 (`pesa`, volver del cielo al caer, etc.).
- Lo que sirva para los niveles originales se anota; los originales no se tocan.

## Errores que no se repiten
- Bots que giran sin parar, deshacen lo resuelto o solo andan entre ellos.
- Bots que no se adaptan: si la persona toma un papel, el bot toma otro. Si ella se adelanta, el nivel no queda sin salida.
- Movimientos a tirones y medidas inventadas: una altura "para todos" se calcula con una escalera corrida.
- Dar algo por bueno sin mirarlo: capturas de cada nivel con 2 y con varios.

## Terminado
- Los cuatro niveles en su mundo del selector, abiertos, sin medallas ni logros.
- Los bots los completan con 2 a 8 y con personas simuladas, adelante y atrás en la fila.
- `npm run check` y la suite completa en verde.
- Se le cuenta al usuario qué cambia según cuántos juegan, qué se supuso, qué quedó distinto y qué mirar primero, con la dirección para jugarlo. Ahí se frena: él lo prueba y pide correcciones.

## Publicar
Si el mundo es un frente de `tools/frentes.js`, no publica su chat: deja el commit en su rama y avisa. Lo junta y lo publica el director, con el skill `orquestar`. Lo que sigue es para un mundo suelto.

Solo cuando el usuario lo pide en ese chat, y un mundo por vez.
1. `git fetch`. Juntar la rama en un solo commit y ponerla sobre `origin/main`. En `tiempos.json` y `huellas.json` se toma la versión de main y se agregan de nuevo las entradas del mundo.
2. La versión es la que sigue a la de `origin/main`. Se sube en `package.json` y `package-lock.json`, y "Para publicar" pasa al changelog y las decisiones. El `ROADMAP.md` de la carpeta principal se copia tal cual, con el mundo marcado como hecho.
3. `npm run check` y la suite completa otra vez, ya sobre lo último de main.
4. Un solo commit, `Versión 1.14.y: "Clásicos", mundo N: resumen`, y `git push origin HEAD:main`.
5. Si el push se rechaza, otro mundo salió antes: volver al paso 1, con el número siguiente. Nunca forzar.
6. Confirmar que el deploy salió bien. En la carpeta principal, `git pull --ff-only` solo si lo único sin commit es `ROADMAP.md`: antes se guarda con `git stash push ROADMAP.md` y después vuelve con `git stash pop`.
