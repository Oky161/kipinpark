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
- `src/red/host.ts`: simulación a 60 Hz en el navegador del host; publica fotos a 60 Hz.
- `src/red/sala.ts`: reglas y validación de la sala, sin red. `src/red/p2p.ts` (directo, PeerJS) y `src/red/tunel.ts` (relevo) cumplen la misma interfaz, en `conexion.ts`; `modo.json` decide cuál se usa.
- `src/cliente/`: menús, teclas, sprites en código, dibujo (`escena.ts`), cartel de arriba (`hud.ts`) y sonidos sintetizados (`sonidos.ts`; `oido.ts` decide cuándo). `servidor/`: archivos para probar en local y `relevo.ts`, el relevo con límites del modo túnel.
- `.github/workflows/pages.yml`: prueba, compila y publica en GitHub Pages con cada push.
- Comandos, desde `game/`: `npm start` (puerto 8080), `npm test`, `npm run check`.
- Node 14: no subir esbuild, typescript ni phaser sin revisar compatibilidad.

## Niveles
- Formato en `docs/niveles.md`. Todo `.json` en `levels/` se carga solo, en orden alfabético.
- Con `modo` (`sinfin` o `duelo`) quedan fuera de la campaña; se prueban aparte.
- Cada nivel nuevo de campaña necesita su plan de bots en `tests/pruebas.ts` y completarse con 2, 3, 5 y 8 jugadores.
