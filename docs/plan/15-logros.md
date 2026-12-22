# Prompt 15: logros y medallas

Leé `CLAUDE.md`, `docs/plan/README.md` (reglas comunes), `docs/decisiones.md` y las secciones 4 y 5 de `docs/mega-pack.md`. Rama propia: `plan/15-logros`. Corre a la vez que los prompts 12, 13 y 14, que agregan niveles y jefes: no tocar `levels/*.json` de niveles ni el código de jefes.

## 1. Logros
- Los 40 de la tabla, con sus ids tal cual: quedan guardados y a futuro darán recompensas. No diseñar ni insinuar recompensas.
- La lista es datos; la lógica, un módulo puro, sin pantalla ni red, que recibe fotos y resultados y devuelve el progreso. Las metas de mundo y de campaña se calculan con los niveles que existen.
- Aplicar las "Reglas" de la sección 4: qué es fallar, que valga igual para host e invitados y que los totales se guarden al terminar.
- Los que salen de lo ya ganado y de los récords cuentan lo hecho antes. Un logro conseguido no se pierde aunque después cambie la meta.
- Guardado en una clave nueva del navegador, con número de formato y lectura que aguante datos rotos. No tocar las claves que existen.
- Si el jefe de un logro todavía no está en esta rama, probarlo con datos armados.

## 2. Pantalla Logros
- Botón Logros en el inicio, junto a Configuración, y otro en la sala, para host e invitados. Si empieza la partida, se cierra sola.
- Cada logro muestra título, descripción corta y barra de progreso con su número; en los de meta 1, solo si está hecho. Se distinguen los hechos de los que faltan, y arriba va el total. Primero los más cerca de completarse, después los hechos.
- Mismo estilo que el Changelog: minimalista, con la letra y los marcos propios. Funciona con teclado y se lee a 1280 x 720 con 8 jugadores en la sala.
- Aviso corto al conseguir uno, al terminar el nivel y nunca durante.

## 3. Medallas por tiempo
- Script en `tools/` que corre los bots y escribe `levels/tiempos.json`, con los multiplicadores 1,4, 2 y 3 y los casos especiales de la sección 5. Avisa si un tiempo cambió más de un 10 %. `leerNiveles` no tiene que confundir ese archivo con un nivel.
- Vuelve a correrse en el prompt 16, cuando estén todos los niveles: si a un nivel le falta el tiempo, no muestra medalla y no rompe nada; en la versión publicada no puede faltar ninguno.
- **Reloj:** en los niveles de campaña, el tiempo del intento se ve arriba, chico y apagado. No se puede confundir con el de los niveles con límite, que es grande y hace perder. No va en sin fin ni en duelos.
- Al ganar: tiempo, medalla y cuánto faltó para la siguiente, dentro de la pausa que ya existe entre niveles. Si no alcanza para leerlo, alargarla lo mínimo.
- En el selector, cada nivel ganado muestra su mejor medalla, en el lugar que dejó el prompt 5. Se guardan la mejor medalla y el mejor tiempo.
- Medallas en bronce, plata y oro que se distingan también por la forma, no solo por el color.

## Pruebas
Cada logro: que avance, que se complete, que no cuente dos veces y que no se consiga sin merecerlo. Datos viejos, rotos y vacíos. Medallas con 2 a 8 jugadores, en `compartido` y en jefes con vuelta a la fase.

## Listo cuando
Pruebas y `npm run check` bien; revisado en el navegador como host y como invitado; `docs/logros.md` explica cómo agregar uno y cómo se calculan las medallas; commit en la rama. Informe final: rama, capturas, cambios para el changelog y lo que no se pudo probar.
