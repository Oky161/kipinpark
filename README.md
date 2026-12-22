# KipinPark

Juego original de puzzles y plataformas multijugador, con foco en crear niveles nuevos con facilidad.

| Carpeta | Para qué |
|---|---|
| `docs/` | Decisiones, mecánicas y formato de niveles |
| `game/` | Código del juego |
| `levels/` | Niveles propios, separados del código |
| `assets/` | Sprites, audio y fuentes propios o con licencia |
| `tools/` | Scripts auxiliares |
| `tests/` | Pruebas de física, mecánicas, niveles y red |

## Jugar

```powershell
npm --prefix game install
npm --prefix game start
```

Abrir http://localhost:8080 y crear una sala. Hace falta internet para armar la sala.

## Dos formas de conectarse

| | Directo | Túnel (pruebas) |
|---|---|---|
| Comando | ninguno: es la versión de GitHub Pages (`npm start` en local) | `npm --prefix game run tunel` |
| La partida viaja | de navegador a navegador | por la PC que corre el comando |
| Sirve para | jugar siempre | probar cambios sin publicar, o cuando una red bloquea el modo directo |

El túnel necesita `cloudflared` (`winget install --id Cloudflare.cloudflared`). Muestra un link público temporal; Ctrl+C lo cierra. Abrirlo solo mientras se juega.

## Publicar

Con el repositorio en GitHub: Settings → Pages → Source → **GitHub Actions**. Cada push a la rama principal prueba y publica el juego.
