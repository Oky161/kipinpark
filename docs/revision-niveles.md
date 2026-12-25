# Revisión de la campaña

Cómo quedó cada mundo después de rehacerlo con el skill `level-design`, para la 1.13.0. De los 117 niveles que había se fueron 32 y entraron 39: son 124, en 14 mundos. Los bots de prueba terminan todos con 2, 3, 5 y 8 jugadores. **Falta lo que no miden: jugarlos con personas.**

El criterio es el plan: tiene que haber algo que resolver antes de moverse, y una primera idea que parece buena y falla. Cada mundo tiene un tema, dos o tres niveles que lo enseñan y los demás le cambian una sola cosa.

- **Enseña:** presenta una pieza. No se le pide el plan.
- **Para pensar:** nuevo o rehecho con un problema propio.
- **Queda:** ya tenía un problema o una tensión que valía. Entre paréntesis, si se acortó.

| Mundo | Enseña | Para pensar | Queda | Se fue |
|---|---|---|---|---|
| Primeros pasos | Escalón, Ascensor, Puente con tiempo | Un botón de un solo lado, La lámpara del sótano, Debajo del ascensor, Piso prestado | Pisos que se turnan, Ida y vuelta | Desde abajo |
| Cajas y botones | Caja pesada | El botón pide a todos, La lámpara del pozo, Falta uno, Un solo viaje, Abajo está la lámpara, Una sola caja | | Botón de caja, La caja sirve dos veces |
| Caminos | Pisos frágiles, Cintas, Ventiladores | Un banderín de cada lado, Hasta la mitad, Dos puertas, un botón, De una sola mano, Arriba de la balsa | Relevo de aire (acortado) | Puntos de control, Plataforma con botón, Cruce largo, Trasbordo en marcha, Dormidos en la cinta |
| Peligros | Bichos, Cañones, Rayos | Gomosos y erizos, No tocar, Fantasma, Entre dos fuegos, Uno para cada lado | El Rodador | |
| En equipo | Cajas de colores, Cuerda, Mano larga | Uno despierto por vez, Poca energía, Un personaje para todos, El de la cabina, Al mismo paso | Un tuki por el techo | Por turnos, Viaje de a dos, Colgados en rojo |
| Poderes | Dos paredes altas, Escudo, Chicos y grandes, Aleteo | Un hueco chiquito, Tiros por la espalda, Por arriba o por abajo, La caja no sube | Aleteo a oscuras | Poca gravedad, El de arriba entra, Atados en el aire, Muro de dos, Cada tamaño por su lado |
| Pelotas y piezas | Pelota, Ladrillos, A encastrar | El arquero, El puente de ladrillos, La caja y la pelota, La pelota vuelve | Una pieza para todos, El Muro | Una para cada uno, Filas contra reloj, Un lado cada uno, Patear bajo tiros |
| A saltos | Cada uno la suya, Un reloj cada uno | Liviano arriba, pesado abajo, Dos relojes en el camino, Se pasa de largo, Semillas en el aire, Lanzar en pleno vuelo | ¿Quién agarra el reloj?, Largo o corto | Liviano y pesado, Por el aire, Dormir con el reloj andando |
| Cada uno lo suyo | Botas y guantes, Con casco, Con alas | Todos al carro, Un solo par de botas, Puente agrietado, El montacargas | Alas y viento (acortado), Carro a oscuras | Cada uno lo suyo, Lanzar el casco, Frenen a tiempo |
| Patas para arriba | Cuesta arriba, Por el techo, El imán | Hagan pie, Unos arriba, otros abajo, Todos de cabeza, Espinas de los dos lados, Romper el techo | Doble Cara | Mudanza por el techo |
| Sin ayuda | | | Los nueve: su gracia es la puntería, y es la excepción ya decidida | |
| Bajo presión | Semáforo, A oscuras, El tragón | Cámara en movimiento, Contra reloj, Con la caja a cuestas | Que no quede nadie, La cámara no frena (acortado), Correr cuesta | Todo junto |
| Mezclas | | El dueño tiene que crecer, Cargar al dormido, Botas y cuerda, Aterrizar antes de dormir | Escudo a oscuras, De espaldas en la cinta y Cabezazo desde el techo (acortados), Un tuki en cuadro, Carro en la luna | |
| El último tramo | | Barra corta, camino largo, El casco no cruza, Alguien que empuje, Un tuki y dos cajas | Lanzar de cabeza, Techo a ciegas, Atados y empujados (acortado), Lanzados en verde, El Tragón | Pase entre dormidos, Pasar los poderes, El aire es gratis, Cada uno a su puesto |

## 1.14.1: primeras observaciones

Corregido lo señalado hasta 6-1 y lo parecido en el resto: ventiladores, banderines, carteles, anchos de botón, pinchos y lámparas pegadas al portal. **Falta lo de fondo:** 33 niveles piden a todos con el botón del vidrio, y varios más con una caja o un ascensor al final. "Mitad y mitad" muestra cómo sería; si gusta, se rehace mundo por mundo, empezando por "Primeros pasos".

## 1.14.0: con uno menos no se gana

Con uno quieto en el inicio, la persona simulada y los bots no abrieron el portal en ningún nivel de los que tienen persona simulada (3, 4, 5, 6 y 8 jugadores). En los demás lo pide una pieza del mapa (`node tools/uno-menos.js`).

| Cómo piden a todos | Dónde |
|---|---|
| Salir juntos, con caja o ascensor | Los pasillos y todo "Sin ayuda" |
| Vidrio de la lámpara | Casi todas las salas |
| Teclas compartidas | Los de un personaje para todos |
| Lo propio del nivel | "La lámpara del sótano", "De una sola mano", "Que nadie salte", jefes |

"A encastrar" es el menos estricto: quien se queda quieto igual cae como pieza, y estorba más de lo que ayuda.

"Un botón de un solo lado" salió y entró "Que nadie salte". "Poca energía" y "Semillas en el aire" son otros.

## Qué mirar con personas

| Nivel | Qué mirar |
|---|---|
| Dos relojes en el camino, Contra reloj | El tiempo está medido con bots y puede quedar justo |
| El puente de ladrillos | Pide puntería: es el más difícil de ejecutar de los nuevos |
| El montacargas | La plataforma queda arriba 12 segundos |
| Cámara en movimiento | Si la caja cae al pozo hay que reiniciar desde la pausa |
| Cargar al dormido | Si se entiende que hay que turnarse para cargar |
| Unos arriba, otros abajo | Si se entiende qué botón pone cada mitad del puente |
| Alguien que empuje | Puede ser fácil para el último mundo: los bots tardan 14 segundos con 2 |
| Un tuki por el techo, Un tuki en cuadro, Carro en la luna | Quedan por la tensión: no hay mucho que planificar |
| Entre dos fuegos y Tiros por la espalda | Los dos usan el escudo hacia atrás |

"Un lado cada uno" tenía un buen problema, pero llegaba a 158 segundos con 8. Su idea sigue en "La pelota vuelve".

## Qué cambia con la cantidad (1.13.1)

Además de lo que crece y de cuántos empujan: "Puente con tiempo" (puente más largo desde 3), "La lámpara del sótano" (la escalera se reparte en dos botones desde 3), "Un botón de un solo lado" (dos en el botón desde 3 y tres desde 6), "Pisos frágiles" (una casilla frágil más desde 3 y otra desde 5), "Bichos" (un bicho más desde 3 y otro desde 5) y "Rayos" (un rayo más desde 3).

Falta mirar los mundos que siguen a "Peligros". Con 2 y 3 la escalera mide lo mismo, así que `crece` no alcanza para distinguirlos: ahí va `con`.

## Ideas que sobraron

Sin probar, para otra versión.

- **Cajas:** una caja que tapa tiros sobre una cinta. Una sola que primero es escalón y después va al botón del carro. Una en un túnel, que solo vuelve si la empujan desde el otro lado.
- **Caminos:** caminar contra la cinta para quedarse quieto y servir de escalón.
- **Peligros:** una isla entre calaveras a la que se llega desde la cabeza de otro. Un gomoso que camina sobre calaveras.
- **Dormidos:** dormirse sobre un botón, o en la puerta, para que pase el otro grupo. Dormirse en la cinta que lleva al reloj.
- **Poderes:** tiros a dos alturas con un grande de escudo. Dos habilidades en un cuerpo, guardando a quien lleva la otra.
- **Pelotas:** dos dianas y una pelota, que hoy la revisión de niveles no permite. Alguien en un pozo que patea para un lado o para el otro.
- **Saltos:** tres pozos en fila, según quién ataja. Un botón que pone liviano un lado y pesado el otro.
- **Cuerda y semáforo:** bajar a un compañero colgado a buscar la lámpara. Un semáforo casi siempre rojo, eligiendo en qué cinta pararse.
- **Carro:** un solo muro y una isla donde decidir quién se baja.
