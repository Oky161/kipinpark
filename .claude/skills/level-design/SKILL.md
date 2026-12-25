---
name: level-design
description: Diseñar niveles de TukiPark que diviertan y hagan pensar, con un problema para resolver entre todos, accidentes graciosos y tensión. Usar antes de `crear-nivel` cuando se pide un nivel nuevo, y para analizar o rehacer uno que resulta aburrido, lineal o repetido.
---

Este skill decide qué nivel vale la pena hacer. `crear-nivel` lo construye y lo prueba. Todo es original: de otros juegos se aprende cómo se juega, nunca se copian archivos ni textos. El diseño de un nivel de PICO PARK 1 o 2 se puede repetir si el usuario lo pide (ver `docs/decisiones.md`).

## 1. El plan

Es lo primero, y sin esto no hay nivel: ¿qué tienen que pensar antes de moverse? Contestar las cinco.

| Pregunta | Sirve | No sirve |
|---|---|---|
| **Problema**: ¿qué hay que resolver, dicho en una frase? | "Hay una sola caja y hace falta en dos lugares" | "Llegar al final" |
| **A la vista**: ¿se ve entero antes de moverse? | Portal, lámpara, caja y puertas en la misma pantalla | El dato que falta aparece tres pantallas después |
| **Primera idea**: ¿qué va a probar casi todo el mundo, por qué falla y cómo se nota? | "La caja al botón, como siempre: después nadie sale del pozo" | Falla por un salto difícil, o no se entiende por qué |
| **Orden o faltante**: ¿qué pasa si hacen lo mismo en otro orden, o qué no alcanza para todo? | Si bajan antes de tirar la caja, el último no vuelve | Da igual quién va primero |
| **El último**: ¿cómo cruza quien ayudó a los demás? | Le abren desde el otro lado | Se queda y no pasa nada |

- La prueba más rápida: si alguien puede ir siempre para adelante, moviendo lo que encuentra, y termina, no hay plan. Se descarta o se cambia.
- Pensar y ejecutar por separado: si el problema es difícil, los saltos son fáciles, y al revés.
- Equivocarse cuesta poco: la sala se resuelve en menos de un minuto cuando ya se sabe, y se nota enseguida que hay que reiniciar.
- La pista dice qué hay y qué se busca, nunca la solución.
- La solución no tiene que ser única. Si aparece otra que también hay que pensar entre todos, se queda; si se saltea el problema, se tapa.

## 2. La ficha

Contestar en una frase cada una. En una sala para pensar, el accidente y la tensión pueden ser chicos. Las demás filas se responden siempre.

| Pregunta | Sirve | No sirve |
|---|---|---|
| **Emoción**: ¿qué se siente, y en qué momento? | "Pánico: se hunden hacia el rayo mientras uno busca la semilla" | "Aprenden a usar el viento" |
| **Cooperación**: ¿de qué tipo es? (punto 3) | Una sola, bien clara | "Uno aprieta y el resto pasa" |
| **Accidente**: ¿quién arruina a quién, sin querer? | "Quien maneja el aire se pasa y los quema" | "Alguien puede caerse" |
| **Excusa**: ¿qué dice el culpable? | "¡Me gritaron que siguiera!" | "Me distraje" |
| **Tensión**: ¿qué se acaba o se acerca, a la vista de todos? | El ascensor que baja, el piso que se rompe | Un peligro que se cruza cuando uno quiere |
| **Giro**: ¿qué cambia en la segunda mitad con las mismas piezas? | Se invierten los papeles; hay que volver cargados | La misma sala otra vez, más larga |
| **El que espera**: ¿qué hace mientras tanto? | Se queda quieto porque si salta los baja a todos | Mira |
| **Otra vez**: ¿por qué sale distinto cada vez? | Depende de quién quedó en la punta | Siempre se resuelve igual |

**Niveles que presentan una pieza.** No llevan plan ni ficha completa: se entienden sin riesgo y en menos de medio minuto. Igual necesitan cooperación. **Son dos o tres por mundo, no más.** Con esa excusa una vez pasó casi media campaña sin nada que pensar. Si un mundo necesita enseñar más, son dos mundos.

## 3. Tipos de cooperación

Buscar que en un mundo no se repita el mismo tipo dos veces seguidas.

- **Figura**: el grupo hace una forma con sus cuerpos.
- **Papeles**: cada uno hace algo distinto a la vez. Mejor si después se cambian.
- **Fuerza**: hace falta empujar o pesar entre varios.
- **Recurso de todos**: energía, tiempo o lugar que gasta cualquiera.
- **Cadena**: lo que hace uno deja listo al siguiente.
- **A la vez**: todos en el mismo momento. Con margen: por internet hay demora.
- **Información repartida**: uno ve lo que otro necesita saber.
- **Todos o ninguno**: si falla uno, fallan todos. Coopera poco por sí sola: combinarla con otra.

El botón que abre mientras los demás esperan es el recurso más gastado de la campaña. Usarlo solo si sostenerlo es difícil, da miedo o se puede hacer mal.

## 4. Accidentes que dan risa

- Se ve quién fue y qué pasó. Si nadie entiende por qué perdieron, da bronca.
- El culpable estaba tratando de ayudar.
- Lo provocan los cuerpos y las piezas: chocar, saltar de más, soltar antes, no entrar. Nunca una trampa invisible ni el azar.
- Molestar a propósito no tiene que ser la mejor forma de jugar.
- Cuanto más fácil es el accidente, más barato sale: caer y volver, o un nivel corto. Si se reinicia todo, que no se pierda más de medio minuto.
- El accidente pesa sobre el momento, no encierra: nadie puede quedar trabado sin salida. La excepción son las salas para pensar (punto 8).

`docs/niveles.md` pide evitar que se apriete un botón sin querer. Sigue valiendo cuando eso traba el nivel o no se entiende. Si es el accidente elegido en la ficha, se puede, y se anota.

## 5. Forma y mundos

El pasillo de izquierda a derecha (inicio, obstáculos, lámpara, portal) no es la forma por defecto: elegirlo pide un motivo. Otra forma es la **sala**: todo en una pantalla y un solo problema. Va con la regla `"camara": "sala"`. Otras:

- **Torre**: se sube juntos. **Pozo**: se baja.
- **Ida y vuelta**: se pasa dos veces por el mismo lugar, y la segunda pesa más.
- **Dos lados**: el grupo se parte y cada mitad necesita a la otra.
- **Anillo**: se sale y se vuelve al inicio por otro lado.

**Niveles largos con varias mecánicas simples** (decisión del 2026-12-24): mejor uno de tres o cuatro partes que cuatro cortos de una mecánica cada uno. Los siguientes combinan esas mismas mecánicas para ser más difíciles. Cada parte cambia quién hace qué; dos partes iguales sobran. Apuntar a entre 50 y 90 segundos cuando ya se sabe.

**Todos hacen falta en el medio, no al final.** Un botón, una caja o un ascensor "para todos" pegado al portal no cuenta como cooperación.

El ritmo, en ese orden: se entiende sin riesgo, se complica, aparece el giro, un final apretado.

**Un mundo es un tema con giros.** Dos o tres niveles lo presentan; los demás cambian una sola cosa del mismo tema: falta una pieza, el orden se da vuelta, la salida está atrás, se achica el lugar, hay apuro. Uno bien raro cada tanto. Cuando pasa de nueve niveles, se parte en dos.

## 6. De 2 a 8

Pensar el nivel con 2, con 4 y con 8 por separado:
- Con 2, los dos trabajan todo el tiempo.
- Con 8, los que sobran molestan sin querer: ocupan lugar, pesan, empujan. Eso es parte del juego, no un problema a tapar.
- Que un error de uno entre ocho no haga imposible el nivel: ahí conviene caer y volver.

## 7. Se descarta si

- No se puede decir cuál es la primera idea que falla.
- Se puede contar como "uno aprieta, los demás pasan" y nada más.
- Se describe igual que otro nivel, o repite la misma sala. Una segunda sala se queda solo si cambia quién hace qué.
- Es una lista de piezas sueltas: si se pueden cambiar de orden sin que pase nada, no hay nivel.
- Sacando a un jugador del medio no cambia nada.
- Nadie tiene motivos para gritar algo. Escribir tres frases que se dirían jugando: si no salen, falta juego.

De cada tanda, proponer más ideas de las que se van a hacer y quedarse con las mejores.

## 8. Entregar y probar

1. Mostrar la ficha y un boceto del mapa. Decide el usuario.
2. Construirlo con `crear-nivel`. Los niveles a prueba van a un mundo con `piloto: true` ("Pilotos") de `levels/orden.json`, que no cuenta para la campaña ni los logros.
3. Los bots prueban que se puede pasar, no que divierte. Eso se ve solo mirando jugar a personas, sin explicarles nada.
4. Medir la ficha, no darla por hecha. Con un script y los bots: si uno frena o suelta un momento, ¿pasa el accidente que se prometió, y a quién le pasa? Lo que persigue, ¿a cuántas casillas queda? Si jugando perfecto queda lejos y con un error también, no hay tensión.
5. Probar el plan, no solo que se puede pasar: buscar con dos jugadores al azar (`node tools/duo.js`) si alguien llega sin resolver el problema (sin mover la caja, sin girar, sin el escudo). Si se llega, mirar cómo: o es otra buena solución, o es un atajo y se tapa. Que la búsqueda no encuentre nada no demuestra que no exista.
6. Buscar encierros: qué pasa si alguien baja antes, se cae después o se queda del otro lado. Siempre tiene que haber una vuelta, o un banderín de ese lado. En una sala para pensar, quedar trabado puede ser la primera idea que falla: vale si se nota al toque y reiniciar cuesta menos de medio minuto.
7. En la prueba con personas anotar: cuándo se rieron o gritaron, cuándo se callaron, dónde se trabaron, cuántos intentos hicieron, si quisieron repetirlo y si pasó el accidente de la ficha. En las salas, además: qué probaron primero, cuánto discutieron antes de moverse y quién encontró la solución.
8. Con eso, uno de cuatro: queda, se ajusta, se acorta o se saca. Si no dio risa ni tensión en dos pruebas, se saca.

## Para revisar uno que ya existe

Completar la ficha con lo que el nivel hace hoy, no con lo que se quiso hacer. Empezar por el plan: casi siempre es lo que falta. Marcar las filas vacías y proponer el cambio más chico que las llene, en este orden: sacar una pieza para que algo no alcance, dar vuelta el orden, llevarlo a una sala, acortar, darle un accidente, invertir papeles en la segunda mitad. Si hace falta rehacerlo entero, es otro nivel.

Para revisar varios juntos, `docs/revision-niveles.md` tiene el estado de cada uno: actualizarlo. Señales rápidas de que a un nivel le falta juego: la misma sala dos o más veces, tres puertas seguidas de "uno abre", más de un minuto con los bots, o media partida esperando.

Al acortar, quedarse con la primera sala y con la del giro. Después volver a correr `tools/solo.js`: la sala que se sacó podía ser la que obligaba a cooperar. Y si el nivel que se saca tenía el dibujo que explica una mecánica, pasarlo al primero que la usa ahora.
