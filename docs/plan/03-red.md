# Prompt 3: canal rápido

Leé `CLAUDE.md` y `docs/plan/README.md` (reglas comunes). Rama propia: `plan/03-red`. Corre a la vez que el prompt 2: tocar solo `game/src/red/`, sus pruebas en `tests/reglas/` y lo mínimo de `game/servidor/` si hiciera falta. No tocar `game/src/cliente/` ni `game/src/sim/`.

## Problema
Las fotos y las teclas van por un canal confiable y ordenado de PeerJS (`p2p.ts`). Si se pierde un paquete, todo lo que sigue espera a que se reenvíe: eso se ve como un tirón. El código no es el cuello de botella; un paso con 8 jugadores tarda 0,07 ms.

## Objetivo
Menos tirones con mala conexión, **sin cambiar cómo se siente el juego**: sin predicción del lado del invitado y con la simulación solo en el host. Esa opción se descartó.

## Qué hacer
1. **Segundo canal**, sin orden ni reenvíos, sobre la misma conexión: PeerJS expone `peerConnection`; `reliable: false` solo saca el orden, no los reenvíos, así que hay que crear el canal nativo (`ordered: false`, `maxRetransmits: 0`). Lo recomendado es uno negociado con identificador fijo en ambos lados.
2. **Fotos por el canal rápido.** Cada una lleva su número y se arma contra la última que el invitado **confirmó**, no contra la última enviada: así una pérdida no rompe las siguientes. Sin confirmación reciente va una entera. Las viejas o de otra partida se descartan.
3. **Teclas por el canal rápido**, con repetición: cada mensaje lleva número y los últimos cambios, y se repite unas veces. Un toque corto nunca se pierde ni se aplica dos veces (`cola.ts` cuida el orden).
4. **Por el canal confiable sigue lo que no puede faltar:** sala, nivel, pausa, vuelta a la sala y la última foto de una partida (victoria, derrota o fin).
5. Si el canal rápido no se abre o se cierra, todo vuelve al confiable, como hoy. El modo túnel sigue igual.
6. Mantener la validación de todo lo que llega, el tamaño máximo y el freno de abusos. Las confirmaciones suman mensajes: revisar el límite de 120 por segundo sin abrir la puerta a abusos.
7. Medir el tamaño de una foto entera (hoy unos 2.600 caracteres) y de una con cambios (unos 200). Achicarlas solo si el resultado lo justifica y sigue siendo simple de validar.
8. `sala.ts` (244 líneas) puede partirse en anfitrión, lector y validación.

## Pruebas
Con una red simulada en `tests/`: 0, 2, 5 y 10 % de pérdida, variación de demora de 0 a 80 ms, paquetes desordenados y repetidos. Comprobar que:
- las fotos que se arman son idénticas a las del host;
- ningún toque se pierde ni se repite;
- con 2 % de pérdida, el peor hueco entre fotos baja respecto de hoy: informar los números de antes y después;
- cambiar de nivel, pausar, entrar con la partida empezada y salir funcionan con pérdidas.

Además, una partida real con dos pestañas en local.

## Listo cuando
- Todo lo anterior bien, con las huellas de `tests/huellas.json` sin cambios y `npm run check`.
- Commit en la rama, sin push ni cambio de versión.
- Informe final: rama, tabla de antes y después, y qué no se pudo probar en una red real.
