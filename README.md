# KipinPark

Juego cooperativo original de puzzles y plataformas, de 2 a 8 jugadores. Nadie llega si no llegan todos.

**[Jugar](https://oky161.github.io/kipinpark/)**: creá una sala y pasales el link a tus amigos.

| Acción | Tecla |
|---|---|
| Moverse | A y D |
| Saltar | Espacio |
| Entrar al portal | W |

Las teclas se pueden cambiar en el inicio.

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
