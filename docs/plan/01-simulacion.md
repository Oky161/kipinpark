# Prompt 1: red de seguridad, simulación y pruebas

Leé `CLAUDE.md` y `docs/plan/README.md` (reglas comunes). Se trabaja solo, directo en `main`, sin publicar. Si `ROADMAP.md`, `docs/plan/`, `docs/mega-pack.md`, `docs/decisiones.md` o `.claude/agents/` tienen cambios sin commit, hacer primero un commit solo con eso: las demás sesiones los necesitan.

## Objetivo
Partir `game/src/sim/mundo.ts` (1.713 líneas) y `tests/pruebas.ts` (2.389) en archivos chicos con una responsabilidad cada uno. **El juego tiene que quedar exactamente igual**: misma física, mismas fotos, mismos sonidos.

## 1. Red de seguridad, antes de mover nada
- Crear una prueba que resuma en una huella todas las fotos (`foto()`) de cada nivel, paso por paso: los planes de bots con 2, 3, 5 y 8 jugadores, y además teclas al azar con semilla fija, 8 jugadores y unos 1.500 pasos en **todos** los niveles, también sin fin y duelos.
- Incluir `Mundo.camara()`, los sonidos que devuelve `oido.ts` y el resultado de `validar()` con niveles rotos (las pruebas de `validar rechaza…` ya los arman).
- Guardar las huellas en `tests/huellas.json`, generadas con el código **de antes** de refactorizar, en su propio commit. Desde ahí no se regeneran en este prompt: si una cambia, el error está en la refactorización.
- La suite entera no debería pasar de un minuto (hoy, medio).

## 2. Simulación
Estructura de destino en `game/src/sim/`; los nombres se pueden ajustar si el código pide otra división:

| Archivo | Qué va |
|---|---|
| `mundo.ts` | clase `Mundo`: estado, constructor y `paso()` como una lista corta de etapas en orden. Reexporta lo que hoy importan los demás |
| `constantes.ts`, `tipos.ts`, `geometria.ts` | números, tipos (`Nivel`, `Objeto`, `Foto`…) y funciones puras (`toca`, `solapeX`, `cx`…) |
| `jugador.ts` | el paso de un jugador, hoy el bucle de `paso()`, partido en funciones |
| `sistemas/` | un archivo por familia: movimiento y apilado, cuerda, mecanismos (botones, compuertas, puentes, ascensores, plataformas, pisos), peligros, pelotas y ladrillos, gravedad y rampas, habilidades, vehículo, cámara, reaparecer, reglas y duelos |
| `foto.ts` | arma la foto |
| `validar.ts` | revisa el formato, una función por familia |

- Los sistemas son funciones que reciben el `Mundo`. Nada de herencia, eventos ni un sistema de componentes genérico: el orden de `paso()` define la física y tiene que leerse de corrido.
- Sin dependencias circulares, salvo de tipos. La simulación sigue pura: sin Phaser, red ni reloj.
- Mantener los comentarios que explican por qué. No cambiar nombres públicos ni el formato de la foto.
- Guía: hasta unas 400 líneas por archivo y 160 columnas. Las líneas larguísimas se parten.

## 3. Pruebas
- `tests/pruebas.ts` queda como entrada. Ayudas de bots en `tests/bots.ts`, planes en `tests/planes/<mundo>.ts` (uno por mundo de `levels/orden.json`) y pruebas de mecánicas y red en `tests/reglas/`.
- Hoy los planes se asocian a los niveles **por posición** en una lista. Pasarlos a un mapa por nombre de archivo del nivel: varias sesiones van a agregar niveles a la vez. Si un nivel de campaña no tiene plan, la prueba falla.
- Poder correr solo algunas pruebas por nombre, por ejemplo `npm test -- 44-botas`.
- No se pierde ninguna prueba: hoy son 454 y todas tienen que seguir.

## 4. Rendimiento
Lo medido hoy con 8 jugadores: `paso()` 0,07 ms en promedio, `foto()` 0,014 y comparar dos fotos 0,014. El peor nivel es `50-cuesta-arriba`, con 0,82 ms de promedio; sigue `51-hagan-pie`, con 0,49. Ahí pesan las rampas y las listas que se rearman en cada llamada (`moviles()`, `encima()`, `pila()`, `presentes()`, `fraccion()`).
- Medir antes y después con un script chico en `tools/`. Optimizar solo lo que baje el peor caso sin cambiar una huella ni complicar el código.

## Listo cuando
- Huellas idénticas, todas las pruebas y `npm run check` bien, y el juego abre y se juega un nivel en el navegador con dos pestañas.
- `CLAUDE.md` (sección Código) describe la estructura nueva.
- Commit en `main` sin push: `Refactorización: simulación y pruebas por partes`. El número de versión y el changelog no se tocan.
- Informe final: tabla de archivos con sus líneas, tiempos antes y después, y lo que haya quedado sin partir y por qué.
