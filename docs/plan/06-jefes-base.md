# Prompt 6: base de jefes, El Rodador y El Muro

Leé `CLAUDE.md`, `docs/plan/README.md` (reglas comunes), `docs/mecanicas.md`, `docs/niveles.md` y la sección 3 de `docs/mega-pack.md` completa. Rama propia: `plan/06-jefes-base`. Corre a la vez que el prompt 5, que cambia teclas, desbloqueo y selector: no tocar eso.

## Objetivo
La base común para los cuatro jefes y los dos primeros: `70-el-rodador` (último de "Peligros") y `83-el-muro` (último de "Pelotas y piezas"). Los otros dos los hace el prompt 14 sobre esta base.

## 1. Base
- Objeto `jefe` y campo `fases` según la tabla "Base común en el motor". Un jefe es un archivo de nivel: si algo solo sirve para uno, buscar cómo expresarlo como dato antes de escribir código propio.
- Implementar los ataques y puntos débiles que piden estos dos: `embiste`, `suelta`, `dispara`, `pisar` y `pelota`, incluidos varios ojos con tiempo y volver a poner ladrillos. `validar()` tiene que rechazar los que todavía no existen.
- Regla de muerte `todo` y `fase`. Dejar preparado el lugar para `vidas`, que la agrega el prompt 14. La fase guardada la lleva el host; si alguien entra o se desconecta, el nivel arranca de cero.
- Entre fases: 2 segundos sin peligro, piezas a su lugar y todos al inicio.
- La foto suma solo `jefe` (`null` si no hay), validado en `red/` y mandado como cambios igual que lo demás.
- La cuenta de pasos desde el inicio del nivel sobrevive a las vueltas a la fase: las medallas la van a usar.
- Código en archivos propios, en `sim/sistemas/` y `cliente/dibujo/`.

## 2. Dibujo y sonido
- Minimalista: silueta clara y hasta tres tonos, según el aspecto descripto. Estados `normal`, `avisa`, `ataca` y `mareado`, que se distinguen sin texto.
- El aviso dura al menos 0,8 s. La vida se ve en el propio jefe, como marcas que se apagan. Sin barra ni texto.
- Sonidos sintetizados para aviso, golpe, cambio de fase y derrota del jefe, en la línea de los que hay.

## 3. Los dos niveles
- Dificultad Difícil, pero justa: cada ataque se ve venir. Que se pueda ganar con 2 y que con 8 no dure mucho más ni quede gente sin nada que hacer.
- `nombre` y `pista` simples, según `docs/niveles.md`. Sumarlos al final de su mundo en `levels/orden.json`.

## Pruebas
- Bots que ganan con 2, 3, 5 y 8, en `tests/planes/jefes.ts`.
- Una prueba por regla de muerte, por fase y por ataque; que no se pueda ganar sin cooperar, y que `validar()` rechace jefes mal armados.
- Las huellas de los niveles que ya existían no cambian; si la foto suma `jefe: null`, compararlas sin ese campo.

## Listo cuando
- Pruebas y `npm run check` bien, y los dos jefes jugados en el navegador hasta ganar y hasta perder.
- `docs/mecanicas.md` y `docs/niveles.md` documentan el objeto `jefe` y el campo `fases`.
- Commit en la rama. Informe final: rama, qué cambió respecto del diseño y por qué, cambios para el changelog y capturas de cada fase.
