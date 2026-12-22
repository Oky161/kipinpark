# Cómo armar los niveles del mega-pack

Común a los prompts 8, 9, 10, 12, 13 y 14. No es un prompt.

**Leer antes:** `docs/mega-pack.md` (el diseño de los niveles propios y las comprobaciones de la sección 2), `docs/niveles.md`, `docs/mecanicas.md`, y dos o tres niveles actuales del mismo mundo con sus planes de bots.

**Por cada nivel**
1. Pasar la idea a un recorrido: dónde empieza, qué se aprende, el giro y el final. La idea central es obligatoria; las medidas son libres.
2. Armar `levels/NN-nombre.json` con el nombre de archivo del diseño. Una vez publicado no se cambia.
3. `nombre` y `pista` cortos: qué hay o qué hacer. Sin chistes ni frases motivacionales.
4. Escribir su plan de bots en `tests/planes/<mundo>.ts` y completarlo con 2, 3, 5 y 8 jugadores.
5. Probar que **no se pueda saltear la idea**: solo, sin cooperar o esquivando la mecánica central.
6. Mirarlo en el navegador: que entre en cuadro, que se entienda, que nada se tape y que los números se lean.

**Que sean buenos, no solo posibles**
- Más largos y exigentes que los actuales del mismo mundo: una dificultad 4 tiene al menos tres momentos distintos.
- Que se note por qué se perdió. Nada mata sin haberse visto antes.
- Nadie espera quieto mucho tiempo: con 8, todos tienen algo para hacer.
- Si un nivel es largo y se puede caer al vacío, poner puntos de control. En "Sin ayuda", nunca.
- No repetir la solución de otro nivel, nuevo o viejo.

**Si una idea no funciona:** cambiar lo mínimo para conservarla. Si no alcanza, pedirle una alternativa al agente `game-designer` (`.claude/agents/game-designer.md`), con las mismas mecánicas y la misma dificultad, y anotar el cambio en la fila del nivel en `docs/mega-pack.md`. No hacer mecánicas nuevas: si parece imprescindible, preguntar.

**Al terminar:** niveles agregados a su mundo en `levels/orden.json`, de más fácil a más difícil. Si el mundo tiene jefe, el jefe queda último. Sumar a `docs/decisiones.md` los niveles nuevos que usan `reaparecer`. Informe final con una tabla: nivel, tiempo del bot con 2 y con 8, y qué cambió del diseño.
