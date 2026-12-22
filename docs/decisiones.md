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
| Textos | Simples y directos; nada cursi |
| Empuje | Cuenta a quien empuja detrás de otro quieto; fuerzas opuestas se anulan |
| Ascensores | Dos versiones según el nivel: baja siempre o queda arriba |
| Muerte | Hay niveles que reinician y niveles donde se reaparece |
| Pisos frágiles | Muestran cuándo van a volver |
| Farol | Desaparece al abrir el portal y se puede pasar entre jugadores |
| Botón de caja | Tiene que quedar claro que es para la caja |
| Paredes | Dos tipos, igual que los ascensores: vuelven al soltar el botón o quedan abiertas |
| Colores | Se eligen en la sala; cada color es de una sola persona |
| Física | Personajes más pesados, saltos más cortos |
| Cámara | Compartida: todos ven lo mismo. Puede haber niveles con otras, incluso en movimiento |

## Derivadas (elegidas por Claude, revisables)

- El servicio público de PeerJS solo presenta a los jugadores; la partida viaja directo entre navegadores.
- `game/servidor/` queda para probar en local y para el modo túnel, que pidió el usuario para pruebas.
- Códigos de sala de 6 caracteres; host e invitados validan todo lo que reciben.
- Si se va el host, se cierra la sala. Si queda un solo jugador, se vuelve a la sala de espera.
- Quien entra con la partida empezada también reinicia el nivel, para que se readapte.
- Un personaje con otro encima no puede saltar.
- Tocar un bicho o un tiro, moverse en rojo, quedar en la niebla o agotar el tiempo tiene el mismo efecto que las espinas; la niebla y el tiempo siempre reinician el nivel.
- Las semillas son compartidas y obligatorias para abrir el portal.
- Con control compartido, si varios tienen la misma tecla alcanza con que uno la apriete.
- Con `reaparecer`, cada uno vuelve a su propio punto de control: si fuera del equipo, morir serviría para saltear partes.
- Se reaparece en los niveles 5, 8, 10, 13, 17 y 18. El ascensor del nivel 3 baja siempre; el del 5 queda arriba.
- El farol se pasa con la tecla de entrar, no por contacto, para que no cambie de manos sin querer.
- La cámara compartida se aleja en vez de frenar a los jugadores en el borde, porque hay niveles donde el grupo se separa.
- La pared vuelve al soltar el botón en los niveles 1 y 4.
- El juego se actualiza solo al abrir la página y al crear o entrar a una sala; si host e invitado tienen versiones distintas, no se juntan y se avisa.
