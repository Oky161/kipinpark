# TukiPark

Juego cooperativo original de puzzles y plataformas, de 2 a 8 jugadores.

**[Jugar](https://oky161.github.io/tukipark/)**: creá una sala y pasales el link a tus amigos.

| Acción | Tecla |
|---|---|
| Moverse | A y D |
| Saltar, más alto si se mantiene | Espacio |
| Interactuar: portal, habilidades, gravedad y lo que pida el nivel | W |
| Pausa para todos | Escape |

La lámpara cambia de manos al chocar con otro. Las teclas y el volumen se cambian en Configuración, en el inicio.

Hay 61 niveles de campaña en 11 mundos, que se abren de a uno, 4 modos sin fin y 5 duelos. Ganar en la sala de otro también cuenta para tu progreso.

## Correrlo en tu PC

Hace falta [Node.js](https://nodejs.org).

```powershell
npm --prefix game install
npm --prefix game start
```

Queda en http://localhost:8080.

## Modo túnel

Para probar cambios con otros sin publicarlos, o si una red bloquea la conexión directa. La partida pasa por tu PC.

```powershell
winget install --id Cloudflare.cloudflared
npm --prefix game run tunel
```

Muestra un link temporal para compartir. Ctrl+C lo cierra.
