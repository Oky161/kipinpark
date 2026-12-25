# Roadmap

Al 2026-12-24, con la 1.14.0 publicada. Las decisiones están en `docs/decisiones.md`, el detalle de cada mecánica en `docs/mecanicas.md` y el estado de cada nivel en `docs/revision-niveles.md`.

**El camino:** probar y pulir la 1.14 → recrear los niveles de PICO PARK → 1.15, comunicación → 1.16, personalización → 1.17, editor de niveles.

En lo que sigue, **Pedido** es lo que definió el usuario; **Propuesta**, una idea de Claude sin aprobar; **A definir**, lo que hay que preguntar antes de construir.

## Dónde estamos

| | |
|---|---|
| Campaña | 124 niveles en 14 mundos, con 4 jefes; el primero de cada mundo está abierto y los demás se abren de a uno |
| Aparte | 4 modos sin fin, 5 duelos y 3 niveles piloto |
| Premios | 41 logros y medallas de bronce, plata y oro por tiempo, guardados en cada navegador |
| Jugadores | 2 a 8, online, directo entre navegadores y sin servidor propio |
| Bots en la sala | Saben 95 de los 124 niveles; con ellos se puede jugar solo |
| Cooperación | Con uno menos no se gana, en ningún nivel de la campaña |
| Pruebas | 727, todas bien. Los bots de prueba completan la campaña con 2, 3, 5 y 8 |
| Publicación | Automática con cada push a `main`, si pasan las pruebas |

### Lo que está fuerte
- La simulación está separada del dibujo y de la red: se prueba entera sin abrir el navegador.
- Los niveles son datos y se validan al compilar: sumar uno no toca el código.
- La red manda solo lo que cambia y valida todo lo que llega.
- La campaña se rehízo para que haya algo que pensar antes de moverse, y se revisó que haga falta cada jugador.

### Lo que está flojo
- **Falta jugarlo con gente.** Dificultad, medallas y metas de logros salen de bots, que dicen si un nivel se puede pasar, no si divierte.
- **Bots incompletos.** Faltan "Sin ayuda", siete de "Pelotas y piezas" y algunos sueltos.
- **Pocos niveles cambian con la cantidad.** Se hizo hasta "Peligros"; falta mirar los mundos que siguen.
- **El progreso vive en un navegador.** Si se borran los datos o se cambia de PC, se pierde. Con cosméticos va a doler más.
- **Los cortes cuestan caro.** Al que se le corta tiene que entrar de nuevo; si se va el host, se cierra la sala.
- **Dependencia de PeerJS.** Presenta a los jugadores y, si dos redes no se ven, queda su relevo público, sin garantías.

## Lo hecho

| Versión | Fecha | Qué sumó |
|---|---|---|
| Primeras y 1.1 | 21/12 | Juego cooperativo online, conexión directa, modo túnel, sin fin, duelos, menús y mundos con niveles bloqueados |
| 1.3 a 1.5 | 22/12 | Ladrillos, varias pelotas, "Territorio", "Volar atados", "Encastrar", nombre TukiPark, sonidos y configuración |
| 1.6 y 1.7 | 22/12 | Cuatro mundos más, canal rápido de red, changelog y refactorización en archivos chicos |
| 1.8 y 1.9 | 22/12 | Tecla Acción, "El Rodador", "El Muro" y 35 niveles nuevos |
| 1.10 | 22/12 | "Mezclas", "El último tramo", "Doble Cara", "El Tragón", logros y medallas por tiempo |
| 1.11 | 22 y 23/12 | Bots en la sala, medalla "Práctica", expulsar, agarre con brote y teclas repartidas a la vista |
| 1.12 | 23/12 | Salto y velocidad nuevos, Saltar e Interactuar en una tecla, escaleras que crecen, cámara que mantiene junto al grupo, cajas con peso y explicaciones dibujadas |
| 1.13 | 24/12 | Campaña rehecha con 39 niveles nuevos, mundos "Cajas y botones" y "Pilotos", bots en 95 niveles y niveles que cambian según cuántos juegan |
| 1.14.0 | 24/12 | Con uno menos no se gana, vidrio de la lámpara, salir juntos, "Que nadie salte", jefes más difíciles y niveles rehechos |

## 1.14: probar, pulir y recrear PICO PARK

### Primero: subversiones con lo que salga de probar

El usuario prueba la 1.14.0 y pasa sus observaciones; de ahí salen las 1.14.y. No se empieza lo siguiente hasta arreglarlas.

Qué conviene mirar:
- Los niveles anotados en "Qué mirar con personas", de `docs/revision-niveles.md`.
- La luz chica de cada compañero en los niveles oscuros: si ayuda o si muestra de más.
- "Doble Cara" y "El Muro", que cambiaron de dificultad.
- El vidrio y salir juntos: si se entienden sin explicación y si no cansan de tanto repetirse.
- "Un reloj cada uno" con siete u ocho, donde el tiempo queda justo.

### Última subversión: los niveles de PICO PARK

**Pedido**
- Recrear los niveles del primer juego, y solo de ese.
- En la sala, a la derecha de los mundos, un selector de colección: los originales de TukiPark, los de PICO PARK y los de PICO PARK 2.
- Lo que todavía no está recreado se muestra igual, como no disponible. Tiene que entenderse que **no existe todavía**, no que se desbloquea jugando. La meta es hacerlos todos.

**De dónde se parte**
- Son 48 niveles, en 12 mundos de 4. Hay una plancha de capturas de cada uno en `referencia-local/` y su resumen en `docs/referencia-coop.md`.
- Casi todos tienen piezas parecidas en TukiPark. Tres piden una mecánica nueva: 4-3 (sumar cronómetros), 9-2 (laberinto que se inclina) y 10-2 (ascensores según la forma de cada uno).
- Los videos son de dos jugadores: qué cambia con 3 a 8 hay que deducirlo.
- Se copia el diseño del nivel. Código, arte, música y textos siguen siendo propios.

**Propuesta: el orden**
1. El selector, con las colecciones que faltan a la vista.
2. Un mundo completo, para probar el parecido con el usuario antes de seguir.
3. Los demás mundos que salen con piezas de hoy.
4. Las tres mecánicas nuevas y sus niveles.

**Propuesta: "todavía no existe".** El candado ya significa "se abre al ganar el anterior". Mejor otro dibujo, como un cartel de obra, apagado y con el texto "Próximamente".

**A definir**
- Si un mundo a medio hacer se publica con sus niveles faltantes como no disponibles, o se espera a tenerlo entero.
- Si los niveles se abren de a uno o están todos abiertos.
- Si llevan medallas y logros. Lo decidido hasta hoy es que no cuentan para la campaña.
- Qué manda si el diseño literal deja ganar con uno menos: el parecido o la regla de TukiPark.
- Si los bots de la sala los tienen que saber jugar desde el principio.
- Con qué nombre se muestran las colecciones: el juego es público y PICO PARK es una marca ajena.

## 1.15: comunicación

**Pedido**

| Qué | Detalle |
|---|---|
| Mouse propio | Un puntero personalizado mientras se está dentro del juego |
| Señalar con un clic | Una onda del color del personaje donde se hizo clic |
| Elegir mundo con los círculos | Tocar un círculo lleva a ese mundo; las flechas siguen |
| Rueda de gestos y textos | Con Tab o C, y se elige con las teclas de movimiento de cada uno o con el mouse. En la 1.16 se desbloquean más |

**Propuesta**
- **La onda la ven todos**, en el mismo punto del nivel. En los niveles oscuros se ve, pero no ilumina.
- **Rueda con Tab**, reasignable como las demás: se mantiene, se apunta y al soltar sale. Se apunta con el mouse o con izquierda, derecha, saltar y bajar, que mientras tanto no mueven al personaje. La C queda libre para quien la quiera.
- **Ocho lugares:** cuatro gestos y cuatro textos cortos. Para empezar: risa, susto, enojo y corazón; "¡Acá!", "Esperen", "¡Ahora!" y "Perdón".
- **Sale en un globo sobre el personaje**, unos segundos, sin tapar el camino ni la barra de tiempo.
- **Con un límite de uso**, para que nadie llene la pantalla, y con opción de silenciar a otros.
- Por la red viaja solo qué gesto es y de quién, nunca texto libre: no hace falta moderar nada.
- Orden: círculos, mouse y onda, y al final la rueda, que es lo más grande.

**A definir**
- Si la onda y la rueda andan también en la sala, en la pausa y para quien está mirando.
- De quién sale el globo cuando hay un personaje para todos.
- Si abrir la rueda en un nivel de quedarse quietos es seguro.
- Si los gestos llevan sonido y si los bots responden.

## 1.16: personalización

**Pedido**
- Bastantes logros nuevos, sobre todo individuales. Ejemplo del usuario: entregar la lámpara uno mismo 100 veces.
- Los logros dan recompensas cosméticas: lentes, gorros y tipos de piel.
- Los tipos de piel son acabados, como metálico o mate, y respetan el color de cada uno. No hay colores nuevos.
- También desbloquean gestos y textos de la rueda. No se compra nada: no hay moneda. Cuáles, se decide con la rueda ya hecha.
- Hay que repensar cómo conviven los cosméticos con los sprites y las animaciones de hoy.

### Logros individuales

**Propuesta.** Las metas son un punto de partida.

| Logro | Qué cuenta |
|---|---|
| Entrega a domicilio | Llevar la lámpara al portal 100 veces |
| Buenos reflejos | Agarrar primero la lámpara 100 veces |
| Hombro de oro | Que se te suban encima 300 veces |
| Último escalón | Ser la base de una torre 50 veces |
| Mudanzas | Empujar cajas durante 1.000 casillas |
| De guardia | Sostener botones durante 30 minutos en total |
| Buen brazo | Lanzar a un compañero 100 veces |
| Pescador | Atrapar a alguien con el brote 100 veces |
| Paraguas | Frenar 200 tiros con el escudo |
| Rompetodo | Romper 200 piedras con el casco |
| Cabezazo | Pegarle a la pelota 300 veces |
| A tiempo | Agarrar 50 relojes |
| Intocable | Ganar 25 niveles sin caer uno mismo, aunque caiga otro |
| Después de ustedes | Entrar último al portal 50 veces |
| Maratón | Caminar 20.000 casillas |
| Otra vez | Caer 100 veces |

- Hoy cada navegador cuenta mirando la partida. Para cada logro hay que confirmar que ahí se vea **quién** hizo la acción; si no se ve, hay que mandarlo.
- Evitar metas que den ganas de arruinarle el nivel a otro. "Otra vez" va con meta baja por eso.
- Los que son de repetir necesitan un freno, para que no salgan subiendo y bajando de un botón.

### Cosméticos

**Con qué chocan hoy**

| Parte | Por qué complica |
|---|---|
| Cabeza | El tallo muestra la habilidad y de ahí sale el brote; también van el casco y los compañeros que se paran encima |
| Ojo | Parpadea, duerme y cambia al caer |
| Color | Dice de quién es cada semilla, caja, tecla y bandera |
| Cuerpo | Se agranda, se achica y se da vuelta con la gravedad |
| Bots | Su aspecto metalizado se confunde con una piel metálica |

**Propuesta**
- **Puntos de enganche:** cada pose dice dónde están el ojo y la cabeza, y el cosmético se dibuja ahí, en una capa aparte. Así uno nuevo no obliga a rehacer animaciones.
- **Dos lugares:** cara (lentes) y cabeza (gorros). El gorro deja salir el tallo y se esconde con el casco puesto.
- **Son solo dibujo:** no cambian el tamaño, los choques ni la altura de una torre.
- **Pieles para empezar:** mate, metálica, brillante y perlada, hechas con tonos del mismo color. La metálica, sin placas ni tornillos, para no parecer un bot.
- Mismo estilo que el resto: silueta clara, hasta tres tonos, sin texturas ni contornos.
- Empezar por una prueba con unos lentes, un gorro y una piel, en todas las poses, antes de dibujar más.
- **Guardar el progreso con un código**, para pasarlo a otro navegador, antes o junto con esto: perder cosméticos ganados sería lo peor de la versión.

**A definir**
- Qué recompensa da cada logro, y si los 41 de hoy también dan.
- Si los logros nuevos avanzan con bots en la sala. Hoy no avanza ninguno.
- Si lo ya conseguido entrega su recompensa al actualizar.
- Dónde se elige: en la sala, en el inicio o en una pantalla propia.

## 1.17: editor de niveles

**Pedido:** un editor para que los jugadores hagan niveles desde el navegador. Solo está anotado: se analiza bien más adelante.

**A definir**
- Qué piezas ofrece al principio y cómo se prueba un nivel mientras se arma.
- Cómo se comparten los niveles, si no hay servidor propio: con un código, un archivo o jugándolos en la sala.
- Si tienen que cumplir la regla de que con uno menos no se gana, o alcanza con que se puedan terminar.
- Qué pasa con medallas, logros y bots en esos niveles.
- Cómo se cuidan los textos que escribe la gente, como nombres y pistas.

**A favor:** los niveles ya son datos y tienen revisión automática (`validar.ts`).

## Después: rutas posibles

**Propuesta**, suponiendo terminado todo lo de arriba. Nada de esto está decidido; el orden es el recomendado.

| Ruta | Qué sería | Por qué | Antes hay que |
|---|---|---|---|
| 1. PICO PARK 2 | La tercera colección del selector, 60 niveles | Ya va a estar anunciada en la sala | Conseguir mejor referencia: las capturas dejan huecos. Trae más mecánicas nuevas, vista de arriba incluida |
| 2. Conexión firme | Volver solo a la sala después de un corte y que siga si se va el host | Es lo que más molesta con amigos | Investigar por qué se cortó una pestaña de fondo |
| 3. Mundos propios nuevos | Niveles con lo aprendido: sin tocarse, la suma, la balanza, gravedad para la mitad y aguantar juntos | Devuelve el foco a lo original, con mecánicas recién probadas | Ver cuáles divirtieron en las recreaciones |
| 4. Fiesta | Duelos a varias rondas, por equipos y con tabla | Les da uso a los gestos y a los cosméticos | Sumar algunos duelos |
| 5. Motivos para volver | Desafío del día, el mismo para todos, y carreras contra el fantasma del mejor tiempo propio | Da más vida a los niveles que ya existen | Nada: se puede sin servidor |
| 6. Llegar a más gente | Mando, celular e idiomas | Más amigos pueden entrar | Cambiar la decisión: hoy están descartados |
| 7. Música | Temas propios por mundo | Le falta ambiente | Cambiar la decisión: hoy está descartada |

En paralelo, sin versión propia: bots en los niveles que faltan y más mundos que cambien según cuántos juegan.

## Lo que hoy está descartado

Para retomar algo de esto hay que cambiar la decisión.

| Tema | Hoy |
|---|---|
| Mando, celular e idiomas | No por ahora: solo teclado y en español. El mouse de la 1.15 es para señalar y elegir, no para mover |
| Predicción del movimiento propio | No: podría corregirse de golpe |
| Música | Por ahora no |
| Varios en una misma PC | No: solo online |
| Cuentas y servidor propio | No |
| Bucles | No |
