# Roadmap

Se ve y se edita desde el panel "Roadmap" de la app (`/roadmap`), que es un espejo de este archivo. Las decisiones están en `docs/decisiones.md`, el detalle de cada mecánica en `docs/mecanicas.md` y el estado de cada nivel en `docs/revision-niveles.md`.

Cada etapa lleva debajo del título su estado (En curso, Sigue, Más adelante, Referencia o Cerrado) y un resumen de una línea. Lo cerrado no se cambia: solo se le agregan líneas.

En lo que sigue, **Pedido** es lo que definió el usuario; **Propuesta**, una idea de Claude sin aprobar; **A definir**, lo que hay que preguntar antes de construir.

## 1.14: probar, pulir y recrear PICO PARK

> **En curso** · Replicar "Clásicos" entero y gran parte de "Clásicos 2", y arreglar lo que salga de probar.

Publicada hasta la 1.14.5: "Clásicos" tiene 8 de sus 12 mundos. Lo próximo es que el usuario pruebe las últimas correcciones; después sigue el mundo 9.

### Subversiones con lo que salga de probar
El usuario probó la 1.14.0 hasta 6-1 y pasó sus observaciones, que se arreglaron en la 1.14.1. De ahí salió la forma que se busca para los niveles: largos, con varias mecánicas simples y todos haciendo falta en el medio, no en un botón al final. "Mitad y mitad" es la muestra, y le gustó.

Qué conviene mirar en los originales, cuando se retomen:
- Los niveles anotados en "Qué mirar con personas", de `docs/revision-niveles.md`.
- La luz chica de cada compañero en los niveles oscuros: si ayuda o si muestra de más.
- "Doble Cara" y "El Muro", que cambiaron de dificultad.
- El vidrio y salir juntos: si se entienden sin explicación y si no cansan de tanto repetirse.
- "Un reloj cada uno" con siete u ocho, donde el tiempo queda justo.

### Los niveles de PICO PARK

**Pedido**
- Recrear todos los niveles del primer juego, en "Clásicos", y después gran parte de los del segundo, en "Clásicos 2". Recién ahí se revisan los originales.
- En la sala, a la derecha de los mundos, un selector de colección: TukiPark, "Clásicos" y "Clásicos 2".
- Lo que todavía no está recreado se muestra igual, como no disponible. Tiene que entenderse que **no existe todavía**, no que se desbloquea jugando. La meta es hacerlos todos.

**De dónde se parte**
- Son 48 niveles, en 12 mundos de 4: hay 32 hechos y faltan 16. Hay una plancha de capturas de cada uno en `referencia-local/` y su resumen en `docs/referencia-coop.md`.
- Casi todos tienen piezas parecidas en TukiPark. Tres pedían una mecánica nueva: 4-3 (sumar cronómetros, ya hecha), 9-2 (laberinto que se inclina) y 10-2 (ascensores según la forma de cada uno).
- Los videos por nivel son de dos jugadores. Qué cambia con más está en `docs/escalado.md`, sacado de uno de cuatro (mundos 1 a 4, 6 a 9, 11 y 12) y uno de seis (1 a 4 y 6). El 5 hay que deducirlo; el 10 es solo para dos.
- Se copia el diseño del nivel. Código, arte, música y textos siguen siendo propios.

Las reglas están en `docs/decisiones.md` y lo que se supuso para 3 a 8, en `docs/clasicos/`.

**Tareas**

- [x] Observaciones de la 1.14.0, probada hasta 6-1, y "Mitad y mitad" (1.14.1)
- [x] Selector de colección, "Próximamente" y mundos 1 y 2, con bots (1.14.2)
- [ ] Que el usuario pruebe de nuevo los mundos 1 a 5, ya corregidos, con lo que cambia según cuántos juegan
- [x] Mundo 3 de "Clásicos", corregido con la primera ronda de observaciones (1.14.3)
- [x] Mundo 4 de "Clásicos", corregido con la primera ronda de observaciones (1.14.3)
- [x] Mundo 5 de "Clásicos", corregido con la primera ronda de observaciones (1.14.3)
- [x] Con 4 jugadores, 1-1, 1-3, 2-4, 3-1, 3-4, 4-1 y 4-3 ajustados al video de cuatro (`docs/escalado.md`) (1.14.3)
- [x] Segunda ronda de observaciones de los mundos 1 a 5: peso de la soga, lámpara al caer, islote de 4-2, reloj de 4-3, sombreado y apodos (1.14.4)
- [x] Mundo 6 de "Clásicos", con las correcciones de probarlo (1.14.5)
- [x] Mundo 7 de "Clásicos", con las correcciones de probarlo (1.14.5)
- [x] Mundo 8 de "Clásicos", con las correcciones de probarlo (1.14.5)
- [x] Tercera ronda de observaciones, mundos 5 a 8, y la cámara que llega hasta el borde de la pantalla en todos los niveles: lista en el frente `observaciones`, sale con la 1.15
- [ ] Que el usuario pruebe de nuevo lo último corregido: 5-1, 5-3, 6-1, 6-2, 7-1 a 7-4, 8-2 a 8-4 y el borde de la cámara
- [ ] Mundos 9 a 12 de "Clásicos"
- [x] Mecánica nueva de 4-3, sumar cronómetros (1.14.3); se prueba con los mundos 1 a 5
- [ ] Las dos mecánicas nuevas que faltan, con sus niveles: 9-2 y 10-2
- [ ] Gran parte de "Clásicos 2"

## Trabajo en paralelo

> **Sigue** · El orquestador ya está activo y los mundos 6, 7 y 8 están juntados. De la tanda 0 falta que el usuario pruebe los mundos 1 a 5.

Cada frente es un chat con su copia y sus archivos reservados. Uno solo toca el motor, y un integrador junta de a uno. El orden, acordado el 2026-12-25:

| Tanda | Motor, uno solo | Al mismo tiempo |
|---|---|---|
| 0. Cierre | Juntar los mundos 6, 7 y 8, de a uno | El usuario prueba los mundos 1 a 5 |
| 1 | Piezas que falten para los mundos 9 a 12, con las nuevas de 9-2 y 10-2 | Círculos, mouse y onda de la 1.15; fichas de "Clásicos 2" y capturas que faltan |
| 2 | Correcciones que salgan de probar | Mundos 9 y 10, después 11 y 12; rueda de gestos de la 1.15 |
| 3 | Piezas de "Clásicos 2" | Logros y prueba de cosméticos de la 1.16; revisión de los originales, por mundo |

- Los cosméticos van después de la rueda: los dos tocan el dibujo de los personajes.
- Los bots que faltan en la campaña van junto con la revisión de los originales, para no hacerlos dos veces.
- El editor queda afuera hasta que esté definido.

- [x] Orquestador armado y probado: reservas, bloqueo al editar, revisión al juntar y turno de pruebas
- [x] Activado el 2026-12-25 en la carpeta principal, con el bloqueo comprobado y sin publicar. Las copias de los mundos 6, 7 y 8 son anteriores y no lo tienen
- [ ] Tanda 0: mundos 6, 7 y 8 juntados (1.14.5); falta que el usuario pruebe los mundos 1 a 5
- [ ] Tanda 1
- [ ] Tanda 2
- [ ] Tanda 3

## Para llevar a los niveles originales

> **Sigue** · Al terminar "Clásicos": revisar los originales con lo aprendido, junto con sus bots, tiempos y diseño.

El motor es uno solo. Hasta terminar "Clásicos" los originales no se tocan; esto es lo que hay que revisar en ellos después, junto con sus bots, tiempos y diseño. Cada mecánica nueva de "Clásicos" se suma acá.

| Qué | Cómo está hoy |
|---|---|
| Volver al último suelo firme al caer al vacío | `"reaparecer": "piso"`, solo en "Clásicos". Los originales usan banderines o reinician |
| No saltar con una caja en la cabeza, y una vez y media arriba de otro que camina | Regla `pesa` |
| Soga con peso, que rebota y arrastra | Regla `mece`. "Atados" y los demás usan la de antes |
| Ascensor que cuenta cajas, que baja con la carga, y velocidad propia de ascensores y plataformas | `cajas`, `baja` y `vel` |
| Piso que no vuelve, de piedra, y resorte que lanza cajas | Reglas `sinVuelta` y `lanzaCajas` |
| Cajas que se empujan en fila y puente que se extiende | Regla `enFila` y `extiende` |
| Cajas de medida propia y con peso, que se empujan también en el aire | `mide`, `corre`, `peso` y regla `empujaEnAire`, del mundo 6 |
| Bicho que se despierta con el ruido y planta | `dormido` y `planta`, del mundo 7 |
| Barra que baja por cada uno que se mueve y se recarga | Regla `recarga`, junto con `energia` |
| Bichos que se dan vuelta al chocar entre ellos | Regla `chocan`, solo en 7-4 |
| Bots que miran qué hace la persona y no se traban si se adelanta | Solo en `bots/clasicos/` |

- [ ] Revisar las paredes con `crece` de la campaña: `altoDeEscalera` supone una torre ancha, y una escalera corrida, cada uno asomado sobre el de abajo, llega más alto con la misma gente
- [ ] Rehacer "Primeros pasos" con lo aprendido: niveles largos, con todos haciendo falta en el medio

## 1.15: comunicación

> **En curso** · Mouse propio, señalar con un clic y rueda de gestos y textos. Con gestos rehechos y modo oscuro. Construido en el frente `gestos`, sin juntar ni publicar; falta que el usuario pruebe la segunda versión.

**Pedido**

| Qué | Detalle |
|---|---|
| Mouse propio | Un puntero personalizado mientras se está dentro del juego |
| Señalar con un clic | Una onda del color del personaje donde se hizo clic |
| Elegir mundo con los círculos | Tocar un círculo lleva a ese mundo; las flechas siguen |
| Rueda de gestos y textos | Abierta mientras se mantiene Tab, con el personaje moviéndose. Pasar el mouse por una mitad abre los 15 emotes (izquierda) o los 8 textos (derecha); al soltar Tab sale el elegido. El clic no hace nada. En la 1.16 se desbloquean más |
| Gestos del personaje | Solo cambia el ojo y lo indispensable, como la lágrima o la lengua: sin poses ni efectos. Son 7: risa, lengua, ojos para arriba, enojo, bostezo, llanto y calavera |
| Textos | ¡Perdón!, ¡Bien!, ¡Gracias!, ¡Ayuda!, ¡Saltá!, Pedilo, Nashe y una cuenta: 3, 2, 1, ¡Vamos! |
| Onda para molestar | Más traslúcida, sin sonido y se puede repetir muy rápido |
| Robots | Chapa más oscura y esquinas recortadas, para que no se pierdan contra el fondo |
| Modo oscuro | En Configuración: cielo de noche con estrellas y menús azules. Las piezas del nivel no cambian |

**Propuesta**
- **La onda la ven todos**, en el mismo punto del nivel. En los niveles oscuros se ve, pero no ilumina.
- **Rueda con Tab**, reasignable como las demás. Una vez abiertos los emotes o los textos, el centro no elige nada: para volver a la primera se suelta Tab y se aprieta de nuevo.
- **Sale en un globo sobre el personaje**, unos segundos, sin tapar el camino ni la barra de tiempo.
- **Con un límite de uso**, para que nadie llene la pantalla. A otros se los silencia solo desde la sala, con el parlante de cada uno: deja de verse y oírse lo que mandan, solo para quien silencia y hasta que uno de los dos salga.
- Por la red viaja solo qué gesto es y de quién, nunca texto libre: no hace falta moderar nada.
- Orden: círculos, mouse y onda, y al final la rueda, que es lo más grande.

**Cómo quedó, a confirmar jugando**
- Anda durante el nivel. En la sala y en la pausa, no. Quien está mirando puede señalar, pero no tiene globo.
- Con un personaje para todos, el globo sale de ese.
- Abrir la rueda no cuenta como moverse: no toca la simulación.
- El globo y la rueda llevan un sonido corto; la onda, ninguno. Los bots no responden.
- La cara vuelve a la normal si el personaje camina; el globo sigue.

**Falta**
- [ ] Que el usuario pruebe la rueda nueva, las caras, los emotes redibujados y el modo oscuro
- [x] Silenciar a otros, solo desde la sala, y botón de Configuración en la sala

## 1.16: personalización

> **Más adelante** · Logros individuales que dan lentes, gorros y tipos de piel.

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

> **Más adelante** · Que los jugadores armen niveles desde el navegador. Sin analizar todavía.

**Pedido:** un editor para que los jugadores hagan niveles desde el navegador. Solo está anotado: se analiza bien más adelante.

**A definir**
- Qué piezas ofrece al principio y cómo se prueba un nivel mientras se arma.
- Cómo se comparten los niveles, si no hay servidor propio: con un código, un archivo o jugándolos en la sala.
- Si tienen que cumplir la regla de que con uno menos no se gana, o alcanza con que se puedan terminar.
- Qué pasa con medallas, logros y bots en esos niveles.
- Cómo se cuidan los textos que escribe la gente, como nombres y pistas.

**A favor:** los niveles ya son datos y tienen revisión automática (`validar.ts`).

## Después: rutas posibles

> **Más adelante** · Ideas de Claude sin aprobar: el resto de "Clásicos 2", conexión firme, mundos nuevos, fiesta y más.

**Propuesta**, suponiendo terminado todo lo de arriba. Nada de esto está decidido; el orden es el recomendado.

| Ruta | Qué sería | Por qué | Antes hay que |
|---|---|---|---|
| 1. El resto de "Clásicos 2" | Lo que quede afuera en la 1.14, de sus 60 niveles | Ya está anunciada en la sala | Conseguir mejor referencia: las capturas dejan huecos. Trae más mecánicas nuevas, vista de arriba incluida |
| 2. Conexión firme | Volver solo a la sala después de un corte y que siga si se va el host | Es lo que más molesta con amigos | Investigar por qué se cortó una pestaña de fondo |
| 3. Mundos propios nuevos | Niveles con lo aprendido: sin tocarse, la suma, la balanza, gravedad para la mitad y aguantar juntos | Devuelve el foco a lo original, con mecánicas recién probadas | Ver cuáles divirtieron en las recreaciones |
| 4. Fiesta | Duelos a varias rondas, por equipos y con tabla | Les da uso a los gestos y a los cosméticos | Sumar algunos duelos |
| 5. Motivos para volver | Desafío del día, el mismo para todos, y carreras contra el fantasma del mejor tiempo propio | Da más vida a los niveles que ya existen | Nada: se puede sin servidor |
| 6. Llegar a más gente | Mando, celular e idiomas | Más amigos pueden entrar | Cambiar la decisión: hoy están descartados |
| 7. Música | Temas propios por mundo | Le falta ambiente | Cambiar la decisión: hoy está descartada |

Sin versión propia, junto con la revisión de los originales: bots en los niveles que faltan y más mundos que cambien según cuántos juegan.

## Dónde estamos

> **Referencia** · Números del juego, lo que está fuerte y lo que está flojo.

Números al 2026-12-25, con la 1.14.5.

| | |
|---|---|
| Campaña | 124 niveles en 14 mundos, con 4 jefes; el primero de cada mundo está abierto y los demás se abren de a uno |
| "Clásicos" | 32 niveles en 8 mundos de 12, todos abiertos, sin medallas ni logros |
| Aparte | 4 modos sin fin, 5 duelos y 4 niveles piloto |
| Premios | 41 logros y medallas de bronce, plata y oro por tiempo, guardados en cada navegador |
| Jugadores | 2 a 8, online, directo entre navegadores y sin servidor propio |
| Bots en la sala | Saben 95 de los 124 niveles de campaña, los 32 de "Clásicos" y "Mitad y mitad"; con ellos se puede jugar solo |
| Cooperación | Con uno menos no se gana, en ningún nivel de la campaña. En "Clásicos" manda el parecido con el original |
| Pruebas | 4.712, todas bien al publicar la 1.14.5, repartidas en 8 partes a la vez. Los bots de prueba completan la campaña con 2, 3, 5 y 8 |
| Publicación | Automática con cada push a `main`, si pasan las pruebas |

### Lo que está fuerte
- La simulación está separada del dibujo y de la red: se prueba entera sin abrir el navegador.
- Los niveles son datos y se validan al compilar: sumar uno no toca el código.
- La red manda solo lo que cambia y valida todo lo que llega.
- La campaña se rehízo para que haya algo que pensar antes de moverse, y se revisó que haga falta cada jugador.

### Lo que está flojo
- **Las últimas correcciones de "Clásicos" están sin probar.** La 1.14.5 salió antes de que el usuario volviera a jugar lo corregido en los mundos 1 a 8.
- **Falta jugarlo con gente.** Dificultad, medallas y metas de logros salen de bots, que dicen si un nivel se puede pasar, no si divierte.
- **Bots incompletos.** Faltan "Sin ayuda", siete de "Pelotas y piezas" y algunos sueltos.
- **Pocos niveles de la campaña cambian con la cantidad.** Se hizo hasta "Peligros"; falta mirar los mundos que siguen.
- **El progreso vive en un navegador.** Si se borran los datos o se cambia de PC, se pierde. Con cosméticos va a doler más.
- **Los cortes cuestan caro.** Al que se le corta tiene que entrar de nuevo; si se va el host, se cierra la sala.
- **Dependencia de PeerJS.** Presenta a los jugadores y, si dos redes no se ven, queda su relevo público, sin garantías.

## Lo hecho

> **Cerrado** · Qué sumó cada versión.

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
| 1.14.1 | 25/12 | Vidrio sólido, botones a medida, bots con más vida, "Mitad y mitad" y salto con W |
| 1.14.2 | 25/12 | Colección "Clásicos" con sus dos primeros mundos, soga elástica, caer al vacío sin perder y bots que se adaptan |
| 1.14.3 | 25/12 | Mundos 3, 4 y 5 de "Clásicos", correcciones de los cinco, siete niveles ajustados para cuatro y personajes de cabeza más cuadrada |
| 1.14.4 | 25/12 | Peso en la soga, islote en "Vuelo en fila", personajes con volumen y arreglos de "Clásicos" |
| 1.14.5 | 25/12 | Mundos 6, 7 y 8 de "Clásicos", con bots, y personajes más lisos |

## Lo que hoy está descartado

> **Cerrado** · Para retomar algo hay que cambiar la decisión.

Para retomar algo de esto hay que cambiar la decisión.

| Tema | Hoy |
|---|---|
| Mando, celular e idiomas | No por ahora: solo teclado y en español. El mouse de la 1.15 es para señalar y elegir, no para mover |
| Predicción del movimiento propio | No: podría corregirse de golpe |
| Música | Por ahora no |
| Varios en una misma PC | No: solo online |
| Cuentas y servidor propio | No |
| Bucles | No |
