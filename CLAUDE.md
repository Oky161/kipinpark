# TukiPark, juego cooperativo original

Puzzles y plataformas multijugador. Inspirado en el género cooperativo; el objetivo es poder crear muchos niveles nuevos.

## Reglas
- Responder en español.
- No asumir: si falta una decisión, revisar `docs/decisiones.md`; si no está, preguntar con opciones y recomendación.
- Eso vale para decisiones del juego (mecánicas, arte, textos, niveles, controles). Los detalles técnicos menores se resuelven sin frenar y se cuentan al final; se pregunta antes si algo puede borrar trabajo o publicarse.
- Registrar cada decisión del usuario en `docs/decisiones.md`.
- El roadmap vivo es uno solo: `ROADMAP.md` de la carpeta principal, también desde una copia de trabajo. El usuario lo ve y lo edita en un panel (`/roadmap`). Al empezar, terminar o descubrir algo que cambie el plan, se actualiza ahí con Edit, sin preguntar. Lo marcado "Cerrado" no se cambia, solo se le agregan líneas. El formato está explicado al principio del archivo.
- Estilo minimalista en menús y sprites: silueta clara, hasta tres tonos por pieza, sin texturas ni contornos.
- Versión 1.x.y en `game/package.json` y `package-lock.json`: x sube con contenido nuevo, y con arreglos o cambios chicos. Se sube una sola vez, al hacer el commit que se publica, y es la que sigue a la última publicada (`git log origin/main`): sin saltear números. Mientras se trabaja no se toca.
- El commit que se publica empieza con `Versión 1.x.y: ` y un resumen corto: es el título que muestra GitHub en cada deploy.
- Todo cambio nuevo que note quien juega va en el changelog, `game/src/cliente/novedades.ts`, en el mismo trabajo que lo hace: arriba de todo, bajo la versión que se va a publicar. Frases cortas, técnicas pero coloquiales. Los nombres de mundos, niveles y modos, entre comillas. Sin renombres del proyecto ni cambios internos.
- Nombre, personajes, arte, música y textos propios. No extraer ni copiar código ni assets de otros juegos. Los niveles pueden repetir el diseño de los de PICO PARK 1 y 2 (decisión del 2026-12-24), armados con las piezas de acá; las capturas están en `referencia-local/`, solo en esta PC.
- Las mecánicas se describen con palabras y valores propios, ajustados jugando.
- Los niveles son datos en `levels/`, nunca código del juego.
- Las mecánicas son piezas independientes y combinables; todas se documentan en `docs/mecanicas.md`.
- Anotar origen y licencia de todo asset externo en `assets/LICENCIAS.md`.

## Código (`game/`)
- `src/sim/`: física y mecánicas, pura y sin Phaser, red ni reloj. `mundo.ts` tiene el estado y `paso()`, la lista de etapas en orden, y reexporta lo que usan los demás.
  - `sistemas/`: un archivo por mecánica o familia, con funciones que reciben el `Mundo`. Una mecánica nueva va ahí, con su etapa en `paso()`.
  - `jugador.ts`, el paso de cada jugador; `armar.ts`, del mapa al mundo; `foto.ts`, lo que viaja por la red; `validar.ts`, la revisión de niveles; `encastre.ts`, el tablero de piezas que caen; `fases.ts`, el nivel en cada fase de su jefe y según cuántos juegan.
  - `constantes.ts`, `tipos.ts`, `geometria.ts` y `nivel.ts`: lo que comparten. Los sistemas importan de `mundo.ts` solo tipos, para no armar ciclos.
- `src/bots/`: los bots de la sala, puros como la simulación. `cerebro.ts` dice qué niveles saben (`sabenJugar`) y da sus teclas, que el host suma antes de cada paso; `equipo.ts`, lo común (seguir, ceder el paso, repartirse tareas); `comun.ts`, el cerebro de los niveles que se resuelven empujando, juntándose, repartiéndose dos botones o acompañando, con lo propio de cada uno en `cerebro.ts`; `tramos.ts`, las partes que se resuelven igual en varios niveles (ascensor, puente con tiempo, puerta con un botón de cada lado, plataforma con botón, bichos, pelotas, relojes, cañón, imán); `mitades.ts`, completar la mitad que falta en los pasos de "mitad y resto"; `vida.ts`, que no tiemblen ni parezcan trabados; `salas.ts`, las piezas de las salas de una pantalla (turnarse un botón, bajar a un sótano, tirar una caja, subir de los dos lados); `saltos.ts`, semillas altas, gomosos, erizos y pisos finos; `rastro.ts`, seguir el vuelo de una persona y no meterse en un rayo; `compartido.ts`, los niveles con un personaje para todos; `torre.ts`, apilarse para que alguien pase una pared; `campana.ts`, el vidrio de la lámpara; `piezas.ts`, acomodar piezas en el tablero con bocas; `cabeceo.ts`, devolver pelotas con la cabeza (`fronton`); `clasicos/`, los niveles de "Clásicos", un archivo por mundo, con la misma solución para la sala y para las pruebas (`comun.ts`, los papeles y la fila; `soga.ts`, ir atados); `salida.ts`, salir juntos con la caja o el ascensor del final (la usan también las pruebas); `andar.ts`, los movimientos, que usan también las pruebas; y un archivo por mecánica o nivel para lo demás. Acompañan: nunca resuelven sin las personas.
- `src/red/host.ts`: simulación a 60 Hz en el navegador del host; publica fotos a 60 Hz. `cola.ts` guarda las teclas entre un paso y otro.
- `src/red/sala.ts` junta las reglas de la sala, que no saben cómo viajan los mensajes: `anfitrion.ts`, lado del host; `lector.ts`, de los mensajes a las fotos; `validacion.ts`, la revisión de todo lo que llega; `codigo.ts`; `repartos.ts`, el orden y las teclas al azar pero parejos. `cambios.ts`, qué cambió entre dos fotos.
- `src/red/p2p.ts` (directo, PeerJS) y `src/red/tunel.ts` (relevo) cumplen la misma interfaz, en `conexion.ts`; `modo.json` decide cuál se usa.
- En directo hay dos canales. Fotos y teclas van por el rápido (`rapido.ts`), sin orden ni reenvíos: cada foto se arma contra la última confirmada y las teclas se repiten hasta que el host las confirma (`visitante.ts`). Lo que no puede faltar (sala, nivel, pausa y la última foto) va por el confiable, y todo vuelve ahí si el rápido falla.
- `src/cliente/`: `main.ts` solo arranca y conecta; `partida.ts` tiene el estado compartido (sala, host, conexión, nivel y pausa), que se lee y se cambia con sus funciones. Sueltos: progreso, teclas, changelog (`novedades.ts`) y `guardado.ts`, que se importa primero.
  - `pantallas/`: inicio, sala, selector de niveles, juego y pausa, configuración, logros y changelog, una por archivo; `premio.ts`, el reloj, la medalla al ganar y el aviso de logros; `interfaz.ts`, los marcos, el título y el paisaje.
  - `logros/`: los 41 logros como datos (`lista.ts`), la cuenta que mira las fotos y las medallas, sin pantalla ni red; `guardado.ts` es lo único que toca el navegador. Cómo agregar uno: `docs/logros.md`. Los ids no se cambian nunca.
  - `dibujo/`: `escena.ts` coordina y su `dibujar()` es la lista de etapas en orden: lo de después tapa a lo de antes. Cada familia va en su archivo, con funciones que reciben el `Cuadro` (`cuadro.ts`); las imágenes se piden a `imagenes.ts`, y cuántos faltan (una cara por cada uno) y cuánto tiempo queda (una barra), a `marcas.ts`. También sprites, letra propia (`fuente.ts`) y cartel de arriba (`hud.ts`, con `hud-teclas.ts` y `hud-jefe.ts`); `carteles.ts`, los del cielo, y `explicaciones.ts`, la escena de cada mecánica (`MUESTRAS`).
  - `dibujo/piezas/`: pintores de tamaño variable, sin Phaser, por las mismas familias; `miniatura.ts`, el nivel en chiquito.
  - `sonido/`: sonidos sintetizados (`sonidos.ts`); `oido.ts` decide cuándo.
- Jefes: `sistemas/jefe.ts` lleva fases, golpes y vidas; `ataques.ts`, lo que hacen; `cuerpo.ts`, `caras.ts` y `boca.ts`, cómo se los lastima; `cambio-fase.ts`, dónde queda cada uno al pasar de fase; `validar-jefe.ts`, su revisión. Cada jefe es un nivel, sin código propio.
- `servidor/`: archivos para probar en local y `relevo.ts`, el relevo con límites del modo túnel.
- `.github/workflows/pages.yml`: prueba en 8 partes a la vez, compila y publica en GitHub Pages con cada push.
- `tests/` (`pruebas.ts` es la entrada): `reglas/`, mecánicas y red; `planes/`, los bots de cada nivel, un archivo por mundo; `campana.ts`, lo que se le pide a cada nivel; `bots.ts` y `escenas.ts`, ayudas; `personas.ts`, `personas-poderes.ts` y `personas-saltos.ts`, personas simuladas para probar los bots de la sala. Lo de "Clásicos" va un archivo por mundo, en `personas-clasicos/` y `reglas/clasicos/`.
- `tests/huellas.json`: resumen de cada paso de cada nivel. Si una huella cambia sin querer, se rompió algo. Solo se rehace la de un nivel que cambia a propósito: se borra su entrada y `npm test -- --anotar` agrega las que faltan.
- Comandos, desde `game/`: `npm start` (puerto 8080), `npm test`, `npm run check`. `npm test -- 44-botas` corre lo que tenga ese texto; `--parte=1/4`, una de cuatro partes, para correrlas a la vez.
- `npm run todo`, desde `game/`: tipos y todas las pruebas en partes a la vez, repartidas según lo que tardó cada una la última vez, mostrando solo las fallas. Es lo que se corre antes de dar algo por terminado; con un texto, solo esas pruebas. La completa va de a una en toda la PC: si otro chat la está corriendo, espera.
- `node tools/tiempos.js`, desde la raíz: corre los bots y escribe `levels/tiempos.json`, de donde salen las medallas.
- `node tools/medir.js`, desde la raíz: milisegundos por paso y por foto de cada nivel.
- `node tools/ver.js "Caminos"`, desde la raíz: los mapas de un mundo en poco lugar. `node tools/probar.js 125 2,8`: corre los bots de un nivel y dice en qué etapa se traban.
- `node tools/duo.js`, desde la raíz: dos jugando al azar, para encontrar atajos; `--sin="condición"` corta los caminos donde se cumple.
- `node tools/solo.js`, desde la raíz: busca si uno solo, con el otro quieto, puede pasar un nivel; `--segundos=45` busca más y `--parte=1/8` reparte.
- `node tools/sin-uno.js`, desde la raíz: si se gana con uno quieto en el inicio; `node tools/uno-menos.js`, qué pieza de cada nivel pide a todos. `node tools/probar-bots.js`, los bots de la sala en un nivel.
- `node tools/capturas.js`, desde la raíz: compara lo que se ve y se oye entre dos copias del proyecto, píxel por píxel, con Chrome sin ventana; `--con=6`, cuántos juegan; `--medir`, milisegundos por cuadro de dibujo. Cómo se usa, en su encabezado.
- Node 14: no subir esbuild, typescript ni phaser sin revisar compatibilidad.

## Trabajo rápido
- Lo que tarde más de un minuto va en segundo plano. Mientras corre, leer o escribir documentos; no tocar código, niveles ni pruebas, que cambiarían el resultado.
- Las lecturas y búsquedas independientes van juntas en un mismo mensaje, y nunca con algo lento: lo rápido espera a lo lento.
- `docs/decisiones.md`, `docs/mecanicas.md` y `docs/mega-pack.md` se consultan con Grep y por tramos, no enteros.
- Un chat por mundo o tema. Al terminar uno y pasar a otra cosa, sugerir un chat nuevo.
- Con varios chats a la vez manda el skill `orquestar`: cada uno es un frente, con su copia y sus archivos reservados en `tools/frentes.js`. Una edición "Bloqueado" no se hace por otro camino: se pide el archivo con `sumar`, o se avisa al chat director.
- Si dos chats van a escribir a la vez, cada uno en su propia copia (worktree). Antes, avisar si hay cambios sin commit: la copia nueva no los tiene.
- El usuario autoriza a usar subagentes sin preguntar cuando ahorran tiempo o contexto: `revisor-visual`, para más de tres imágenes; `constructor-nivel`, para niveles independientes ya diseñados, hasta tres a la vez; `buscador`, para lo que obliga a recorrer varios documentos; `game-designer`, para diseñar. Lo que se resuelve con pocas llamadas se hace en el chat: cada subagente también gasta.
- Lo que devuelve un subagente se revisa antes de darlo por bueno.

## Niveles
- Formato en `docs/niveles.md`. Ideas de otros cooperativos, ya resumidas en formato propio: `docs/referencia-coop.md`; no hace falta volver a ver los videos. `levels/orden.json` agrupa los de campaña en mundos, por dificultad.
- Con n jugadores no se tiene que poder ganar con n - 1, en ningún nivel (`node tools/sin-uno.js`): cómo se logra, en `docs/niveles.md`. Tampoco solo (`node tools/solo.js`), y la lámpara va alta, con `crece`, para que haga falta una torre. Para pensar uno, el skill `level-design`; para construirlo, `crear-nivel`.
- Un mundo con `"piloto": true` en `levels/orden.json` es de prueba: siempre abierto, sin logros ni medallas, y no cuenta para la campaña. Sus niveles llevan plan de bots y tiempo como los demás.
- Un mundo con `coleccion` va en esa colección del selector, como piloto. En "Clásicos" manda el parecido con el original sobre la regla de n - 1, y lo que se supone para más jugadores se anota en `docs/clasicos/mundo-N.md`. Los doce mundos ya están en los índices: para hacer uno, leer antes `docs/clasicos/como-hacer-un-mundo.md` y seguirlo entero.
- Con `modo` (`sinfin` o `duelo`) quedan fuera de la campaña; se prueban aparte.
- Cada nivel nuevo de campaña necesita su plan de bots en `tests/planes/<mundo>.ts`, completarse con 2, 3, 5 y 8 jugadores y su tiempo de medalla (`node tools/tiempos.js`). Sin plan o sin tiempo, la prueba falla.
