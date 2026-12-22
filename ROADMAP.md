# Roadmap

Al 2026-12-22, con la 1.9.0 publicada. Lo hecho es un hecho; **lo que sigue** está decidido y repartido en prompts, salvo la sección "Después". Las decisiones están en `docs/decisiones.md`. El detalle de cada mecánica está en `docs/mecanicas.md`.

## Dónde estamos

| | |
|---|---|
| Campaña | 98 niveles en 11 mundos, con 2 jefes; el primero de cada mundo está abierto y los demás se abren de a uno |
| Aparte | 4 modos sin fin y 5 duelos |
| Jugadores | 2 a 8, online, directo entre navegadores y sin servidor propio |
| Mecánicas | todas las del catálogo; no queda ninguna pendiente |
| Pruebas | 897, todas bien, en menos de un minuto. Los bots completan la campaña con 2, 3, 5 y 8 |
| Publicación | automática con cada push a `main`, si pasan las pruebas |

**En una frase:** el juego está completo en mecánicas y sólido por dentro. Lo que falta saber es si es divertido y si la dificultad está bien, y eso solo se aprende jugando con gente.

### Lo que está fuerte
- La simulación está separada del dibujo y de la red: por eso se prueba entera sin abrir el navegador.
- Los niveles son datos y se validan al compilar: sumar uno no toca el código.
- La red manda solo lo que cambia (unas 18 veces menos en las pruebas) y valida todo lo que llega.

### Lo que está flojo
- **Dificultad estimada.** El orden de los mundos, los relojes y los márgenes de "Sin ayuda" se ajustaron con bots, no con gente.
- **Niveles nuevos sin probar con gente.** Los 35 de la 1.9.0 los completan los bots, pero nadie midió si se entienden ni si la dificultad está bien.
- **El progreso vive en un navegador.** Si se borran los datos o se cambia de PC, se pierde.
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

## Lo que sigue

El paso a paso está en [docs/plan/README.md](docs/plan/README.md) y el diseño del contenido, en [docs/mega-pack.md](docs/mega-pack.md). Versiones esperadas.

### 1. Refactorización (1.7.2, publicada)
- [x] Simulación y pruebas en archivos chicos, con huellas que aseguran que nada cambió.
- [x] Cliente en archivos chicos, comparado con capturas.
- [x] Canal rápido: menos tirones con mala conexión.

### 2. Controles, mundos y primeros jefes (1.8.0, publicada)
- [x] Tecla Acción (E), aparte de Interactuar.
- [x] Primer nivel de cada mundo abierto y selector para 9 niveles.
- [x] Base de jefes, con "El Rodador" y "El Muro".

### 3. Mega-pack, primera tanda (1.9.0, publicada)
- [x] 35 niveles nuevos en los 11 mundos actuales.

### 4. Mundos nuevos, jefes finales y logros (1.10.0)
- [ ] Mundos "Mezclas" y "El último tramo".
- [ ] "Doble Cara" y "El Tragón", con el cierre de la campaña.
- [ ] 40 logros, medallas por tiempo y reloj chico.

Al terminar: 117 niveles en 13 mundos, 4 jefes, 4 modos sin fin y 5 duelos.

## Después

Sin decidir.

- **Jugar con gente y ajustar.** Dificultad, medallas y metas de los logros salen de bots: es lo primero después del pack.
- **Bots en la sala:** decidido, con una prueba chica primero. Todo definido en `docs/decisiones.md`.
- **Recompensas de los logros**, cosméticas u otras.
- **Reconexión:** quien se cae vuelve solo a la sala. Postergada.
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
