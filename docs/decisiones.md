# Decisiones

Tomadas por el usuario el 2026-12-21.

| Tema | Decisión |
|---|---|
| Nombre | KipinPark |
| Plataforma y motor | Navegador; TypeScript + Phaser con física propia |
| Multijugador | Solo online |
| Red | Un jugador es host: su navegador simula la partida |
| Jugadores | 2 a 8; los niveles se adaptan a la cantidad |
| Hosting | GitHub Pages, sin servidor propio; salas por WebRTC con PeerJS (reemplaza a la PC del usuario) |
| Entrada | Sala con código, sin cuentas |
| Desconexión | Se reinicia el nivel |
| Creación de niveles | Solo Claude y archivos; sin editor. Los crean el usuario y Claude |
| Arte | Pixel art original, sin Aseprite ni pixel-plugin (sprites en código) |
| Personajes | Todos iguales; el nivel da las habilidades |
| Primera versión | 5 a 8 mecánicas y 5 niveles; solo campaña |
| Controles | Solo teclado, teclas configurables |
| Destino | Jugar con amigos |
| Git | Repositorio local |
| Mecánicas | A largo plazo, todas las del catálogo |
| REA | No se usa: el juego es original, no una copia |

## Derivadas (elegidas por Claude, revisables)

- El servicio público de PeerJS solo presenta a los jugadores; la partida viaja directo entre navegadores.
- `game/servidor/` queda para probar en local y para el modo túnel, que pidió el usuario para pruebas.
- Códigos de sala de 6 caracteres; host e invitados validan todo lo que reciben.
- Si se va el host, se cierra la sala. Si queda un solo jugador, se vuelve a la sala de espera.
- Quien entra con la partida empezada también reinicia el nivel, para que se readapte.
- Un personaje con otro encima no puede saltar.
