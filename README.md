# TukiPark

Juego cooperativo original de puzzles y plataformas, de 2 a 8 jugadores.

**[Jugar](https://oky161.github.io/tukipark/)**: creá una sala y pasales el link a tus amigos.

| Acción | Tecla |
|---|---|
| Moverse | A y D |
| Saltar, más alto si se mantiene | Espacio |
| Acción: atraer y lanzar a un compañero o dar vuelta la gravedad | E |
| Entrar y salir del portal | Espacio |
| Bajar de un piso fino, soltar una habilidad, soltarse y bajar del vehículo | S |
| Pausa para todos | Escape |

La lámpara cambia de manos al chocar con otro. Las teclas y el volumen se cambian en Configuración, en el inicio.

Hay 117 niveles de campaña en 13 mundos, cuatro de ellos con jefe; el primero de cada mundo está abierto y los demás se abren de a uno. Cada nivel da una medalla según el tiempo, y hay 40 logros para completar. También hay 4 modos sin fin y 5 duelos. En 42 niveles se puede jugar con bots, que agrega el host desde la sala. Ganar en la sala de otro también cuenta para tu progreso.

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
