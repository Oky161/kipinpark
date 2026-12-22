# TukiPark, juego cooperativo original

Puzzles y plataformas multijugador. Inspirado en el género cooperativo; el objetivo es poder crear muchos niveles nuevos.

## Reglas
- Responder en español.
- No asumir: si falta una decisión, revisar `docs/decisiones.md`; si no está, preguntar con opciones y recomendación.
- Eso vale para decisiones del juego (mecánicas, arte, textos, niveles, controles). Los detalles técnicos menores se resuelven sin frenar y se cuentan al final; se pregunta antes si algo puede borrar trabajo o publicarse.
- Registrar cada decisión del usuario en `docs/decisiones.md`.
- Estilo minimalista en menús y sprites: silueta clara, hasta tres tonos por pieza, sin texturas ni contornos.
- Versión 1.x.y en `game/package.json` y `package-lock.json`: x sube con contenido nuevo, y con arreglos o cambios chicos. Se sube una sola vez, al hacer el commit que se publica, y es la que sigue a la última publicada (`git log origin/main`): sin saltear números. Mientras se trabaja no se toca.
- El commit que se publica empieza con `Versión 1.x.y: ` y un resumen corto: es el título que muestra GitHub en cada deploy.
- Todo cambio nuevo que note quien juega va en el changelog, `game/src/cliente/novedades.ts`, en el mismo trabajo que lo hace: arriba de todo, bajo la versión que se va a publicar. Frases cortas, técnicas pero coloquiales. Los nombres de mundos, niveles y modos, entre comillas. Sin renombres del proyecto ni cambios internos.
- Es un juego original: nombre, personajes, arte, música, textos y niveles propios. No extraer ni copiar código, assets o niveles de otros juegos.
- Las mecánicas se describen con palabras y valores propios, ajustados jugando.
- Los niveles son datos en `levels/`, nunca código del juego.
- Las mecánicas son piezas independientes y combinables; todas se documentan en `docs/mecanicas.md`.
- Anotar origen y licencia de todo asset externo en `assets/LICENCIAS.md`.

## Código (`game/`)
- `src/sim/mundo.ts`: física y mecánicas, pura y sin Phaser ni red. Incluye `validar()` para niveles. `encastre.ts`, al lado, es el tablero de piezas que caen, igual de puro.
- `src/red/host.ts`: simulación a 60 Hz en el navegador del host; publica fotos a 60 Hz. `cola.ts` guarda las teclas entre un paso y otro.
- `src/red/sala.ts`: reglas y validación de la sala, sin red; `cambios.ts`, qué cambió entre dos fotos. `src/red/p2p.ts` (directo, PeerJS) y `src/red/tunel.ts` (relevo) cumplen la misma interfaz, en `conexion.ts`; `modo.json` decide cuál se usa.
- `src/cliente/`: menús (`interfaz.ts`), letra propia (`fuente.ts`), progreso, teclas, changelog (`novedades.ts`), sprites (`sprites.ts`) y piezas de tamaño variable (`piezas.ts`), dibujo (`escena.ts`), cartel de arriba (`hud.ts`) y sonidos sintetizados (`sonidos.ts`; `oido.ts` decide cuándo). `servidor/`: archivos para probar en local y `relevo.ts`, el relevo con límites del modo túnel.
- `.github/workflows/pages.yml`: prueba, compila y publica en GitHub Pages con cada push.
- Comandos, desde `game/`: `npm start` (puerto 8080), `npm test`, `npm run check`.
- Node 14: no subir esbuild, typescript ni phaser sin revisar compatibilidad.

## Niveles
- Formato en `docs/niveles.md`. `levels/orden.json` agrupa los de campaña en mundos, por dificultad.
- Con `modo` (`sinfin` o `duelo`) quedan fuera de la campaña; se prueban aparte.
- Cada nivel nuevo de campaña necesita su plan de bots en `tests/pruebas.ts` y completarse con 2, 3, 5 y 8 jugadores.
