# Prompt 2: cliente por partes

Leé `CLAUDE.md` y `docs/plan/README.md` (reglas comunes). Rama propia: `plan/02-cliente`. Corre a la vez que el prompt 3: **no tocar `game/src/red/` ni `game/src/sim/`**.

## Objetivo
Partir los archivos grandes de `game/src/cliente/`. **Todo se tiene que ver, sonar y manejar exactamente igual**, píxel por píxel.

## 1. Red de seguridad visual, antes de mover nada
- Armar en `tools/` una página de prueba, que no se publique, que dibuje fotos fijas con el reloj (`performance.now`) y el azar congelados, y compare capturas del lienzo.
- Cubrir al menos un nivel por mundo, los modos sin fin, los duelos y los casos raros: oscuridad, niebla, vehículo, gravedad invertida, encastrar, muerte y relojes propios.
- Capturar también inicio, código, configuración, changelog, sala de host, sala de invitado, nivel y pausa, a 1280 x 720 y 1920 x 1080. Si algo no se puede automatizar, compararlo a mano y decirlo.

## 2. Estructura
Los nombres se pueden ajustar si el código pide otra división:

| Carpeta | Qué va |
|---|---|
| `cliente/main.ts` | solo el arranque |
| `cliente/pantallas/` | inicio, sala, juego y pausa, configuración, changelog y selector de niveles, uno por archivo |
| `cliente/dibujo/` | `escena.ts` como coordinadora corta y, aparte, cámara, fondo, personajes, mecanismos, peligros, gravedad, pelotas, vehículo, encastrar, y oscuridad y niebla |
| `cliente/dibujo/piezas/` | `piezas.ts` partido por las mismas familias |
| `cliente/sonido/` | `sonidos.ts` y `oido.ts` |

- El estado compartido de `main.ts` (sala, host, conexión, nivel, pausa) queda en un solo lugar con funciones claras, no repartido en variables sueltas.
- Sin frameworks ni dependencias nuevas. `estilo.css` e `index.html` no cambian salvo que haga falta para lo anterior.
- Las claves de `localStorage` no se tocan. `guardado.ts` se importa primero que todo: pasa lo guardado con el nombre anterior.
- Guía: hasta unas 400 líneas por archivo y 160 columnas.

## 3. Rendimiento
- Medir con F3 y el perfilador en `50-cuesta-arriba`, `34-todo-junto` y `13-a-oscuras`, con 8 jugadores.
- Candidatos vistos al leer el código: `Reproductor.mirar()` ordena 90 muestras en cada cuadro; `nombrar()` filtra y ordena a todos por cada jugador; `find` por identidad repetidos dentro del dibujo; textos de claves de textura armados en cada cuadro.
- Tocar solo lo que la medición justifique y sin cambiar lo que se ve.

## Listo cuando
- Capturas idénticas, pruebas y `npm run check` bien.
- La sección Código de `CLAUDE.md` describe lo nuevo del cliente (solo esas líneas).
- Commit en la rama, sin push ni cambio de versión.
- Informe final: rama, tabla de archivos con sus líneas, mediciones, y lo que no se pudo comparar.
