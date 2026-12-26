# "Clásicos", mundo 7

En los cuatro hay momentos para moverse y momentos para quedarse quietos.

| Nivel | Cómo se resuelve | Qué cambia según cuántos juegan | Distinto de la referencia |
|---|---|---|---|
| 7-1 "Shhh, que duerme" | Una sala con un bicho dormido arriba. Avanzar de a toquecitos, juntar la lámpara y entrar al portal sin despertarlo. Cada uno que entra lo pone rojo: hay que esperar a que se calme | El ruido se suma: cuantos más se mueven a la vez, antes se pone rojo. El mapa no cambia | En el video nunca se despierta: qué pasa ahí es nuestro. La cámara sigue a los personajes; en el video se ve la sala entera |
| 7-2 "Luz azul, luz roja" | Con la azul se mueven todos y con la roja se quedan quietos: ni caer, ni rebotar, ni ir llevado. Subir la escalera, saltar las púas, rebotar hasta la lámpara, empujar la caja grande entre todos hasta la pared, subir uno a la repisa y tirar la caja chica, que es el escalón de los demás | La caja grande pide a todos. Las luces duran igual | La caja grande arranca 3 casillas más a la derecha |
| 7-3 "El ladrón de la lámpara" | Subir todos en el ascensor, rebotar en el gomoso, pasar la planta y frenar al fantasma mirándolo. La lámpara está encerrada en la loma: el fantasma la saca atravesando la pared y la trae colgando. Uno baja y se la quita de un salto | El ascensor pide a todos | El ascensor queda arriba una vez que subió; en el video baja cuando se van. La cámara no se mueve en vertical |
| 7-4 "Sin aliento" | Una barra de todos baja por cada uno que se mueve y sube solo con todos quietos. Pisar a los dos bichos, subir por el resorte, empujar la caja hasta tapar el pozo, tomar la lámpara y bajar al portal | La caja pide a todos. Cuantos más se mueven a la vez, menos dura la barra | En el video la barra baja igual con uno que con todos |

## Decidido por el usuario
- 7-1: el ruido se acumula. Moverse suma y quedarse quieto lo baja; primero se pone rojo, como aviso, y si siguen se despierta (qué pasa entonces, más abajo).
- 7-1: cuenta la suma del ruido de todos, no el del que más hace.
- 7-1: al calmarse sigue rojo un momento (tres cuartos de segundo) antes de volver a violeta. Es solo lo que se ve: el ruido y cuándo se despierta no cambian.
- 7-3: saltar debajo de quien está al borde de una plataforma no lo levanta. Vale en los niveles con `pesa`, como los demás del mundo; en la campaña sigue como siempre.
- 7-2: moverse en rojo reinicia el nivel, y la muerte le suma solo a quien se movió.
- 7-4: vaciar la barra reinicia el nivel.

Después de probarlo (2026-12-25):
- Personajes lisos, con un poco de sombra y nada más, y el bicho dormido más simple.
- 7-2: con la roja mata cualquier movimiento, también el que no se busca: un rebote, una caída, una plataforma o una caja que lleva.
- 7-3: el fantasma es rápido, para que haya que reaccionar si nadie lo mira. El enemigo es un gomoso, que hace rebotar, y no un bicho que muere. La salida va centrada en su plataforma.
- 7-4: la barra se mueve de forma continua, y los bots no gastan hasta que se mueve una persona.

Segunda ronda (2026-12-25):
- 7-1: menos tolerancia. Si se despierta, ataca tan rápido que no se lo esquiva: solo se salva quien ya estaba junto al portal y entra. La cámara va sobre los personajes, sin alejarse.
- 7-2: los gomosos rebotan más.
- 7-3: el fantasma arranca apagado unos momentos, y después se mueve salvo que lo miren.
- 7-4: cada uno que se mueve resta por su cuenta de la barra: dos a la vez, el doble. Una torre cuenta como uno. Reemplaza a "baja siempre igual".
- 7-4: dos enemigos que chocan se dan vuelta, como contra una pared.

## Qué se supuso
- 7-1: en rojo hay un tercio de segundo para frenar. Despierto vuela al más cercano, atraviesa todo y no se vuelve a dormir. La muerte suma a quien alcanza, y reinicia el nivel. Entrar al portal lo pone rojo, pero solo no lo despierta.
- 7-1: estar en el aire también hace ruido, y en 7-4 también gasta.
- 7-2: "rebotan más" son 4,5 casillas de alto, antes 2,6.
- 7-3: el fantasma arranca apagado 1,5 segundos.
- 7-4: una torre es gente parada una encima de otra. Quien salta de arriba de otro ya cuenta aparte.
- 7-2: la primera azul dura 10 segundos; las demás, 13 azul y 7 roja, con 3 de aviso al final de cada una. Son luces para todos, no turnos.
- 7-3: la lámpara robada se saca saltando desde el piso de abajo. Mientras lo miran, el fantasma no baja: hay que darle la espalda para que llegue.
- 7-2: el castigo por cualquier movimiento es una opción del nivel (`todo`), no de todos los semáforos: "115-lanzados-en-verde" se resuelve volando en rojo.
- 7-3: tocar al fantasma o a la planta reinicia el nivel, como en el resto de "Clásicos".
- 7-4: la barra se vacía en 3,8 segundos si se mueve uno solo; con ocho a la vez, en medio segundo. Se llena en 1,7. La muerte suma a los que se movían al vaciarla.
- No había referencia de más de cuatro jugadores: lo que pasa desde 5 es nuestro.

## Los bots
- En 7-1 y 7-4 no arrancan hasta que se mueve una persona, y frenan mucho antes del límite: queda lugar para lo que ella haga.
- En 7-1 entran al portal de a uno, con el bicho calmado entre uno y otro.
- En 7-2 no empiezan un salto si la roja los agarra en el aire, y cruzan las púas de a uno.
- En 7-3 dejan venir al fantasma y lo miran cuando está a unas 5 casillas de alguno. Nadie se para sobre la planta. Si alcanza a alguien que quedó atrás, el de adelante se da vuelta. Baja uno solo a buscar la lámpara.
- En 7-4 dejan de gastar a media barra, para que quede para la persona. Se probó que se turnaran de a tres, y con seis o más no terminaban. Uno pisa a los bichos y los demás esperan sin gastar. No salta si no queda barra para todos los rebotes, y se aparta si uno le viene encima y no lo puede pisar.
- Tiempos de los bots con 2 y con 8: 29 y 113 segundos en 7-1, 48 y 88 en 7-2, 50 y 62 en 7-3, 60 y 132 en 7-4.

## Para los niveles originales
- `dormido`, `planta`, `ladron`, `recarga` y las luces con `aviso` y `primero` sirven en cualquier nivel. También `chocan`, para que los bichos no se atraviesen.
- `recarga` corrige lo que le faltaba a `energia`: con la barra de siempre, quien se queda quieto no ayuda.
