# KipinPark, juego cooperativo original

Puzzles y plataformas multijugador. Inspirado en el género cooperativo; el objetivo es poder crear muchos niveles nuevos.

## Reglas
- Responder en español.
- No asumir: si falta una decisión, revisar `docs/decisiones.md`; si no está, preguntar con opciones y recomendación.
- Registrar cada decisión del usuario en `docs/decisiones.md`.
- Es un juego original: nombre, personajes, arte, música, textos y niveles propios. No extraer ni copiar código, assets o niveles de otros juegos.
- Las mecánicas se describen con palabras y valores propios, ajustados jugando.
- Los niveles son datos en `levels/`, nunca código del juego.
- Las mecánicas son piezas independientes y combinables; todas se documentan en `docs/mecanicas.md`.
- Anotar origen y licencia de todo asset externo en `assets/LICENCIAS.md`.

## Código (`game/`)
- `src/sim/mundo.ts`: física y mecánicas, pura y sin Phaser ni red. Incluye `validar()` para niveles.
- `src/red/host.ts`: simulación a 60 Hz en el navegador del host; publica fotos a 30 Hz.
- `src/cliente/`: menús, teclas, sprites en código y dibujo. `servidor/`: archivos y salas.
- Comandos, desde `game/`: `npm start` (puerto 8080), `npm test`, `npm run check`.
- Node 14: no subir esbuild, typescript ni phaser sin revisar compatibilidad.

## Niveles
- Formato en `docs/niveles.md`. Todo `.json` en `levels/` se carga solo, en orden alfabético.
- Cada nivel nuevo necesita su plan de bots en `tests/pruebas.ts` y completarse con 2, 3, 5 y 8 jugadores.
