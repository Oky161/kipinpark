# Prompt 5: tecla Acción, desbloqueo por mundo y selector

Leé `CLAUDE.md`, `docs/plan/README.md` (reglas comunes), `docs/decisiones.md` y `docs/mecanicas.md`. Rama propia: `plan/05-controles`. Corre a la vez que el prompt 6, que agrega los jefes: no tocar nada de jefes ni la foto más de lo necesario.

## 1. Tecla Acción
- Quinta tecla, `Acción`, de fábrica en la E y configurable como las demás. Quien ya cambió sus teclas las conserva; si ya usaba la E para otra cosa, Acción toma una libre.
- **Acción:** atraer y lanzar (regla `mano`) y dar vuelta la gravedad (regla `girar`). **Interactuar (W):** portal, soltar habilidades, bajar del vehículo y bajar rápido en `encastre`.
- Cambia en los niveles que ya usan esas reglas: `28-mano-larga`, `55-todos-de-cabeza` y `61-al-derecho-y-al-reves`. Actualizar su `pista`, los planes de bots y **solo sus huellas**.
- Con `mano` y `girar` juntas, según la situación: si lleva a alguien, lo lanza; si hay alguien enfrente al alcance, lo atrae; si no, gira.
- Se habilitan `mano` + habilidades, `girar` + habilidades y `mano` + `girar`. Actualizar `validar()`. Las demás prohibiciones siguen.
- **Semáforo:** en rojo, Acción hace perder si mueve a alguien (girar, atraer o lanzar), con la misma tolerancia que caminar. Apretarla sin efecto no. Quien ya venía lanzado desde el verde no pierde.
- **`compartido`:** Acción se reparte solo en los niveles que la usan; en los demás, el reparto actual no cambia. Con 2 y 3 jugadores la lleva quien tiene Interactuar; con 4 o más, el cuarto (y el octavo).
- Las teclas viajan en 4 bits: revisar los límites en `red/`, la validación y el cartel de arriba, que muestra las teclas repartidas.
- El README del proyecto suma la tecla a su tabla.

## 2. Desbloqueo por mundo
- El primer nivel de cada mundo está siempre abierto. Dentro del mundo, ganar uno abre el siguiente. Lo ya ganado sigue abierto. Sin fin y duelos, siempre abiertos.
- Sigue mandando el progreso del host, y ganar en la sala de otro cuenta para uno.
- Al ganar el último nivel de un mundo se sigue con el primero del siguiente, como hoy. El texto del nivel cerrado queda "Se abre al ganar el anterior", y "Mundo cerrado" ya no existe.
- Al entrar a la sala, el selector marca el primer nivel sin ganar, como hoy.

## 3. Selector para 9 niveles y 13 mundos
- Grilla de 3 x 3 en la sala. Con 1280 x 720 tienen que entrar los 9 niveles, el nombre, la descripción y el botón Empezar, sin barra de desplazamiento. Hoy entran 6: achicar miniaturas o reacomodar, con el mismo estilo.
- Dejar lugar en cada miniatura para una medalla chica, que agrega el prompt 15.
- Probar con mundos de 4, 6 y 9 niveles, usando niveles de prueba que no se commitean.

## Pruebas
Acción con cada regla y cada mezcla habilitada, el rojo, el reparto en `compartido` con 2 a 8, el desbloqueo por mundo y las teclas guardadas de antes.

## Listo cuando
- Pruebas y `npm run check` bien, y revisado en el navegador: configuración, sala de host e invitado, y los tres niveles que cambian.
- `docs/mecanicas.md` y `docs/niveles.md` al día.
- Commit en la rama. Informe final: rama, cambios para el changelog y lo que no se pudo probar.
