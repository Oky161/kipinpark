# KipinPark

Juego original de puzzles y plataformas multijugador, con foco en crear niveles nuevos con facilidad.

| Carpeta | Para qué |
|---|---|
| `docs/` | Decisiones, mecánicas y formato de niveles |
| `game/` | Código del juego y servidor de salas |
| `levels/` | Niveles propios, separados del código |
| `assets/` | Sprites, audio y fuentes propios o con licencia |
| `tools/` | Scripts auxiliares |
| `tests/` | Pruebas de física, mecánicas, niveles y red |

## Jugar

```powershell
npm --prefix game install
npm --prefix game start
```

Abrir http://localhost:8080 y crear una sala. En la misma red, los demás entran con la dirección que muestra la consola.
