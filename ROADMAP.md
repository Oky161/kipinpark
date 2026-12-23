# Roadmap

Al 2026-12-23, con la 1.12.1 publicada. Las decisiones están en `docs/decisiones.md`, el detalle de cada mecánica en `docs/mecanicas.md` y el registro del último contenido en `docs/mega-pack.md`.

## Dónde estamos

| | |
|---|---|
| Campaña | 117 niveles en 13 mundos, con 4 jefes; el primero de cada mundo está abierto y los demás se abren de a uno |
| Aparte | 4 modos sin fin y 5 duelos |
| Premios | 40 logros y medallas de bronce, plata y oro por tiempo, guardados en cada navegador |
| Jugadores | 2 a 8, online, directo entre navegadores y sin servidor propio. En 42 niveles se puede completar con bots, o jugar solo |
| Mecánicas | todas las del catálogo; no queda ninguna pendiente |
| Pruebas | 1.736, todas bien, en menos de un minuto. Los bots completan la campaña con 2, 3, 5 y 8 |
| Publicación | automática con cada push a `main`, si pasan las pruebas |

**En una frase:** el juego está completo en mecánicas y sólido por dentro. Lo que falta saber es si es divertido y si la dificultad está bien, y eso solo se aprende jugando con gente.

### Lo que está fuerte
- La simulación está separada del dibujo y de la red: por eso se prueba entera sin abrir el navegador.
- Los niveles son datos y se validan al compilar: sumar uno no toca el código.
- La red manda solo lo que cambia (unas 18 veces menos en las pruebas) y valida todo lo que llega.

### Lo que está flojo
- **Dificultad estimada.** El orden de los mundos, los relojes y los márgenes de "Sin ayuda" se ajustaron con bots, no con gente.
- **Niveles nuevos sin probar con gente.** Los 56 de la 1.8.0 a la 1.10.0 los completan los bots, pero nadie midió si se entienden ni si la dificultad está bien. Lo más dudoso: la última fase de "El Tragón".
- **Medallas y logros estimados.** Los límites salen de los bots, y las metas de los récords, de una cuenta. Hay que compararlos con partidas reales.
- **El progreso vive en un navegador.** Si se borran los datos o se cambia de PC, se pierde, ahora también con logros y medallas.
- **Los cortes cuestan caro.** Al que se le corta vuelve al inicio y tiene que entrar de nuevo; si se va el host, se cierra la sala.
- **Dependencia de PeerJS.** Presenta a los jugadores y, si dos redes no se ven, queda su relevo público, sin garantías.

## Lo hecho

| Versión | Fecha | Qué sumó |
|---|---|---|
| Primeras | 21/12 | Juego cooperativo online, conexión directa, modo túnel, colores, puntos de control, sin fin, duelos, pausa y sonidos |
| 1.1 | 21/12 | Menús nuevos, mundos con niveles bloqueados, mismo cuadro para todos |
| 1.3 | 22/12 | Ladrillos, varias pelotas, "Territorio", "Volar atados" y "Encastrar" |
| 1.5 | 22/12 | Nombre TukiPark, más mecánicas y sonidos, configuración |
| 1.6 | 22/12 | Mundos "A saltos", "Cada uno lo suyo" y "Patas para arriba"; salto según cuánto se aprieta, menos consumo de red |
| 1.7 | 22/12 | Mundo "Sin ayuda", movimiento más parejo, silenciar y changelog |
| 1.7.2 | 22/12 | Refactorización de simulación, cliente y pruebas en archivos chicos; canal rápido para fotos y teclas |
| 1.8 | 22/12 | Tecla Acción, primer nivel de cada mundo abierto, selector para 9 niveles y los jefes "El Rodador" y "El Muro" |
| 1.9 | 22/12 | 35 niveles nuevos en los once mundos: 98 en total |
| 1.9.1 | 22/12 | Apodo con número al entrar sin uno y un círculo por mundo en el selector |
| 1.10 | 22/12 | Mundos "Mezclas" y "El último tramo", jefes "Doble Cara" y "El Tragón", 40 logros, medallas por tiempo y reloj chico: 117 niveles |
| 1.11.0 | 22/12 | Bots en la sala en seis niveles, medalla "Práctica" y expulsar |
| 1.11.1 | 22/12 | Agarre con brote, jefes más claros y teclas repartidas en una fila |
| 1.11.3 | 22/12 | Bots en 13 niveles más: arrancan solos y toman el papel que falta |
| 1.11.5 | 23/12 | Bots en 17 niveles más, 36 en total |
| 1.11.6 | 23/12 | Bots en 6 niveles más, 42 en total |
| 1.12.0 | 23/12 | Salto y velocidad nuevos con todos los mapas adaptados, Saltar e Interactuar en una tecla, teclas sorteadas, muertes a la vista, tallos que muestran la habilidad y medallas más exigentes |
| 1.12.1 | 23/12 | Escaleras que crecen con la cantidad, cámara que mantiene junto al grupo, cintas con envión, cañones por nivel, barra nueva con fps y ping, y dibujos que explican las teclas |

### El plan de refactorización, niveles y logros: cumplido

Fueron 16 prompts en 9 pasos. Los prompts se borraron de `docs/plan/` al cerrar y quedan en el historial.

| Paso | Qué se hizo | Publicado en |
|---|---|---|
| 1 a 3 | Refactorización de simulación y cliente, y canal rápido | 1.7.2 |
| 4 y 5 | Tecla Acción, primer nivel de cada mundo abierto y base de jefes | 1.8.0 |
| 6 y 7 | 35 niveles nuevos en los once mundos | 1.9.0 |
| 8 y 9 | Mundos 12 y 13, jefes finales, logros, medallas y documentación | 1.10.0 |

## Lo que sigue

En este orden, salvo que el usuario diga otra cosa. Solo los bots en la sala están decididos.

- **Jugar con gente y ajustar.** Dificultad, medallas y metas de los logros salen de bots: es lo primero.
- **Bots en la sala, el resto de los niveles:** juegan 42 de los 117; los demás avisan que todavía no. La meta es que los jueguen todos. Todo definido en `docs/decisiones.md`.
- **Recompensas de los logros**, cosméticas u otras.
- **Reconexión:** quien se cae vuelve solo a la sala. Postergada. En una prueba de los jefes, a un invitado con la pestaña de fondo se le cortó la conexión una vez; no se investigó.
- **Copiar el progreso a otro navegador** con un código. Con logros y medallas, perderlo va a doler más.
- **Fiesta:** partidas de duelos a varias rondas o por equipos.

## Lo que hoy está descartado

Para retomar algo de esto hay que cambiar la decisión.

| Tema | Hoy |
|---|---|
| Editor de niveles | No: los crean el usuario y Claude |
| Mando, celular e idiomas | No por ahora: solo teclado y en español |
| Predicción del movimiento propio | No: podría corregirse de golpe |
| Música | Por ahora no |
| Varios en una misma PC | No: solo online |
| Cuentas y servidor propio | No |
| Bucles | No |
