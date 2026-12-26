---
name: orquestar
description: Dirigir varios chats de TukiPark a la vez sin que se pisen. Usar cuando el usuario pide trabajar en paralelo, repartir tareas del roadmap, abrir o juntar frentes, o saber qué se puede hacer a la vez.
---

Este chat es el director: reparte, da vía libre y junta. No construye niveles ni mecánicas.

## Las reglas
- Un frente es un chat con su copia, `.claude/worktrees/<frente>`, y su rama. Hasta cuatro a la vez, y uno solo en el motor (`game/src/sim/`, `docs/mecanicas.md` y `docs/niveles.md`).
- Cada archivo tiene un solo dueño. `tools/frentes.js` lleva la lista y rechaza las ediciones ajenas; su encabezado explica las órdenes.
- El bloqueo no ve lo que se cambia por consola. Eso lo encuentra `revisar`, antes de juntar.
- La versión, el changelog, las decisiones, los tiempos y las huellas los cambia solo el integrador: este chat, en la copia `integrador`.
- Publicar, solo cuando el usuario lo pide.

## 1. Elegir
1. `node tools/frentes.js ver`, el `ROADMAP.md` de la carpeta principal y los chats abiertos. Un chat que ya trabaja sin frente también ocupa archivos: mirar qué cambió y anotarlo con `tomar`.
2. De cada tarea, listar los archivos que toca, buscando en el código. No suponer.
3. Se pueden hacer a la vez las que no comparten archivos y no necesitan el resultado de otra. Si una necesita una pieza nueva del motor, va primero la pieza, se junta, y recién ahí salen las demás.
4. Mirar el uso del plan. Con más de 70 % de las cinco horas, no abrir frentes nuevos.
5. Lo que tenga decisiones sin tomar se pregunta antes de abrir. Proponer los frentes al usuario y esperar su sí.

## 2. Abrir
1. Crear la copia desde lo último: `git worktree add .claude/worktrees/<frente> -b frente/<frente> <base>`, y `npm ci` en su `game/`. La base es `origin/main`, o la rama `integrador` si lleva algo que el frente necesita.
2. `node tools/frentes.js tomar <frente> "qué hace" <archivos...>`. Si sale OCUPADO, ese frente espera: no se abre con otro nombre ni con menos archivos de los que necesita.
3. Abrir el chat con: qué hacer, su copia, sus archivos, su puerto, qué es terminado y estas instrucciones:
   - Trabajar solo en su copia. Un archivo libre que haga falta se pide con `sumar`; si está ocupado, seguir con otra parte y avisar al director.
   - No esquivar un bloqueo por consola, con otra herramienta ni con un subagente.
   - Lo del changelog y las decisiones, en "Para publicar" de su documento o en su informe.
   - Mientras trabaja, solo sus pruebas (`npm run todo -- <texto>`). La suite completa, una vez al final: espera su turno sola, así que va en segundo plano.
   - Al terminar, commit en su rama con `[skip ci]`, sin push, y avisar.

## 3. Juntar
De a un frente. Primero el motor, si otros lo esperan.
1. `node tools/frentes.js listo <frente>`. Si algo quedó afuera de lo reservado, vuelve al chat que lo hizo.
2. En la copia `integrador` (si no existe, se crea desde `origin/main` como las demás; si existe, antes se trae lo último de `origin/main`), juntar la rama sin commits sueltos encima. En `tiempos.json` y `huellas.json` queda la versión del integrador y se agregan solo las entradas de los niveles nuevos o cambiados a propósito.
3. Suite completa después de cada frente. Una huella ajena que cambia es un error, no algo para rehacer. Si falla, se arregla antes de juntar el siguiente.
4. Commit, `node tools/frentes.js soltar <frente>`, y marcar el roadmap.
5. Los frentes que siguen y necesitan lo juntado traen la rama `integrador` a la suya.

## 4. Mostrar y publicar
- Pedirle al usuario que pruebe de a un tema, con la dirección para jugarlo y qué mirar. Si se juntan dos temas sin probar, no abrir otros que también necesiten que él juegue.
- Cuando pide publicar: versión, changelog y decisiones según `CLAUDE.md`, suite completa sobre lo último de `origin/main`, un solo commit y `git push origin HEAD:main`. Si se rechaza, traer lo nuevo y repetir. Nunca forzar.

## Si algo se traba
- Un chat que murió con archivos reservados: mirar su copia antes de `soltar --igual`. No borrar copias ni ramas con trabajo sin juntar.
- Dos frentes necesitan el mismo archivo: lo sigue teniendo el primero. El otro espera, o se parte la tarea.
